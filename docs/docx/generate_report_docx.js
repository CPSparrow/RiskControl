const fs = require('fs');
const path = require('path');
const {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  LevelFormat,
  Packer,
  PageOrientation,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} = require('docx');

const ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_INPUT = path.join(ROOT, 'docs', 'project', '汇报.md');
const DEFAULT_OUTPUT = path.join(__dirname, '健康保险理赔风控系统设计汇报.docx');

function parseArgs(argv) {
  const options = {
    input: DEFAULT_INPUT,
    output: DEFAULT_OUTPUT,
  };

  for (let i = 2; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === '--input' && argv[i + 1]) {
      options.input = path.resolve(argv[i + 1]);
      i += 1;
      continue;
    }
    if (arg === '--output' && argv[i + 1]) {
      options.output = path.resolve(argv[i + 1]);
      i += 1;
      continue;
    }
    if (arg === '--help' || arg === '-h') {
      options.help = true;
    }
  }

  return options;
}

function isBlockStart(line) {
  return (
    line.startsWith('```') ||
    line.startsWith('|') ||
    line.startsWith('- ') ||
    /^\d+\.\s+/.test(line) ||
    /^#{1,6}\s+/.test(line) ||
    /^!\[[^\]]*\]\([^)]*\)$/.test(line)
  );
}

function parseMarkdown(text) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const rawLine = lines[i];
    const line = rawLine.trim();
    if (!line) {
      i += 1;
      continue;
    }

    if (/^<!--/.test(line)) {
      const buffer = [rawLine];
      i += 1;
      while (i < lines.length && !lines[i].includes('-->')) {
        buffer.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        buffer.push(lines[i]);
        i += 1;
      }
      blocks.push({ type: 'comment', content: buffer.join('\n') });
      continue;
    }

    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      i += 1;
      const buffer = [];
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        buffer.push(lines[i]);
        i += 1;
      }
      if (i < lines.length) {
        i += 1;
      }
      blocks.push({ type: 'code', lang, content: buffer.join('\n').trimEnd() });
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() });
      i += 1;
      continue;
    }

    if (/^!\[[^\]]*\]\([^)]*\)$/.test(line)) {
      blocks.push({ type: 'image', markdown: line });
      i += 1;
      continue;
    }

    if (line.startsWith('|')) {
      const rows = [];
      while (i < lines.length && lines[i].trim().startsWith('|')) {
        rows.push(lines[i].trim());
        i += 1;
      }

      const parsedRows = [];
      rows.forEach((row, index) => {
        const cells = row.slice(1, -1).split('|').map((cell) => cell.trim());
        if (index === 1 && cells.every((cell) => /^:?-{3,}:?$/.test(cell))) {
          return;
        }
        parsedRows.push(cells);
      });

      blocks.push({ type: 'table', rows: parsedRows });
      continue;
    }

    if (/^\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'olist', items });
      continue;
    }

    if (line.startsWith('- ')) {
      const items = [];
      while (i < lines.length && lines[i].trim().startsWith('- ')) {
        items.push(lines[i].trim().slice(2).trim());
        i += 1;
      }
      blocks.push({ type: 'ulist', items });
      continue;
    }

    const buffer = [line];
    i += 1;
    while (i < lines.length) {
      const next = lines[i].trim();
      if (!next) {
        i += 1;
        break;
      }
      if (isBlockStart(next) || /^<!--/.test(next)) {
        break;
      }
      buffer.push(next);
      i += 1;
    }

    blocks.push({ type: 'paragraph', text: buffer.join(' ') });
  }

  return blocks;
}

function splitInline(text) {
  return text
    .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
    .filter(Boolean)
    .map((chunk) => {
      if (chunk.startsWith('`') && chunk.endsWith('`')) {
        return { type: 'code', text: chunk.slice(1, -1) };
      }
      if (chunk.startsWith('**') && chunk.endsWith('**')) {
        return { type: 'bold', text: chunk.slice(2, -2) };
      }
      return { type: 'text', text: chunk };
    });
}

function inlineRuns(text, options = {}) {
  const runs = [];
  for (const part of splitInline(text)) {
    if (part.type === 'code') {
      runs.push(
        new TextRun({
          text: part.text,
          font: 'Consolas',
          size: 20,
          shading: { type: ShadingType.CLEAR, fill: 'F1F3F5', color: 'auto' },
        }),
      );
      continue;
    }

    if (part.text) {
      runs.push(
        new TextRun({
          text: part.text,
          font: options.font || '宋体',
          size: options.size || 24,
          bold: !!options.bold || part.type === 'bold',
        }),
      );
    }
  }

  return runs.length ? runs : [new TextRun('')];
}

function codeParagraph(line, options = {}) {
  return new Paragraph({
    shading: { type: ShadingType.CLEAR, fill: options.fill || 'F5F5F5' },
    indent: { left: 360, right: 360 },
    spacing: { after: 40, line: 280 },
    children: [new TextRun({ text: line || ' ', font: 'Consolas', size: options.size || 18 })],
  });
}

function buildTable(block) {
  const cols = Math.max(...block.rows.map((row) => row.length));
  const totalWidth = 9360;
  const baseWidth = Math.floor(totalWidth / cols);
  const columnWidths = Array.from({ length: cols }, (_, index) =>
    index === cols - 1 ? totalWidth - baseWidth * (cols - 1) : baseWidth,
  );
  const border = { style: BorderStyle.SINGLE, size: 1, color: 'B7C9D6' };

  return new Table({
    width: { size: totalWidth, type: WidthType.DXA },
    columnWidths,
    rows: block.rows.map(
      (row, rowIndex) =>
        new TableRow({
          children: Array.from({ length: cols }).map(
            (_, colIndex) =>
              new TableCell({
                width: { size: columnWidths[colIndex], type: WidthType.DXA },
                borders: { top: border, bottom: border, left: border, right: border },
                shading: rowIndex === 0 ? { fill: 'D9EAF7', type: ShadingType.CLEAR } : undefined,
                margins: { top: 80, bottom: 80, left: 120, right: 120 },
                children: [
                  new Paragraph({
                    children: inlineRuns(row[colIndex] || '', {
                      font: rowIndex === 0 ? '黑体' : '宋体',
                      bold: rowIndex === 0,
                      size: 22,
                    }),
                  }),
                ],
              }),
          ),
        }),
    ),
  });
}

function buildDocument(markdownText) {
  const blocks = parseMarkdown(markdownText);
  const children = [];
  const numberingConfig = [];
  let orderedListIndex = 1;
  let unorderedListIndex = 1;

  for (const block of blocks) {
    if (block.type === 'heading') {
      const levelMap = {
        1: HeadingLevel.HEADING_1,
        2: HeadingLevel.HEADING_2,
        3: HeadingLevel.HEADING_3,
        4: HeadingLevel.HEADING_4,
      };
      children.push(
        new Paragraph({
          heading: levelMap[Math.min(block.level, 4)] || HeadingLevel.HEADING_4,
          children: inlineRuns(block.text, {
            font: '黑体',
            bold: true,
            size: block.level === 1 ? 36 : block.level === 2 ? 30 : 26,
          }),
        }),
      );
      continue;
    }

    if (block.type === 'paragraph') {
      children.push(
        new Paragraph({
          spacing: { after: 180, line: 360 },
          children: inlineRuns(block.text, { font: '宋体', size: 24 }),
        }),
      );
      continue;
    }

    if (block.type === 'image') {
      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 180, after: 60 },
          children: [new TextRun({ text: '图片占位（未嵌入图片内容）', font: '黑体', size: 20 })],
        }),
      );
      children.push(codeParagraph(block.markdown, { fill: 'F8FAFC', size: 20 }));
      continue;
    }

    if (block.type === 'comment') {
      for (const line of block.content.split(/\r?\n/)) {
        children.push(codeParagraph(line, { fill: 'F8FAFC', size: 18 }));
      }
      continue;
    }

    if (block.type === 'olist') {
      const reference = `report-numbers-${orderedListIndex}`;
      orderedListIndex += 1;
      numberingConfig.push({
        reference,
        levels: [
          {
            level: 0,
            format: LevelFormat.DECIMAL,
            text: '%1.',
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
          },
        ],
      });
      for (const item of block.items) {
        children.push(
          new Paragraph({
            numbering: { reference, level: 0 },
            spacing: { after: 120, line: 360 },
            children: inlineRuns(item, { font: '宋体', size: 24 }),
          }),
        );
      }
      continue;
    }

    if (block.type === 'ulist') {
      const reference = `report-bullets-${unorderedListIndex}`;
      unorderedListIndex += 1;
      numberingConfig.push({
        reference,
        levels: [
          {
            level: 0,
            format: LevelFormat.BULLET,
            text: '•',
            alignment: AlignmentType.LEFT,
            style: { paragraph: { indent: { left: 720, hanging: 360 } } },
          },
        ],
      });
      for (const item of block.items) {
        children.push(
          new Paragraph({
            numbering: { reference, level: 0 },
            spacing: { after: 120, line: 360 },
            children: inlineRuns(item, { font: '宋体', size: 24 }),
          }),
        );
      }
      continue;
    }

    if (block.type === 'table') {
      children.push(
        new Paragraph({
          spacing: { before: 120, after: 120 },
          children: [new TextRun({ text: ' ', size: 4 })],
        }),
      );
      children.push(buildTable(block));
      continue;
    }

    if (block.type === 'code') {
      for (const line of block.content.split(/\r?\n/)) {
        children.push(codeParagraph(line));
      }
    }
  }

  return new Document({
    creator: '阿莱娜',
    title: '健康保险理赔风控系统设计汇报',
    description: '基于 docs/project/汇报.md 生成，图片内容留空并保留 Markdown 原文。',
    numbering: { config: numberingConfig },
    styles: {
      default: {
        document: { run: { font: '宋体', size: 24, color: '111111' } },
      },
      paragraphStyles: [
        {
          id: 'Heading1',
          name: 'Heading 1',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: 36, bold: true, font: '黑体' },
          paragraph: { spacing: { before: 240, after: 180 }, outlineLevel: 0 },
        },
        {
          id: 'Heading2',
          name: 'Heading 2',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: 30, bold: true, font: '黑体' },
          paragraph: { spacing: { before: 200, after: 140 }, outlineLevel: 1 },
        },
        {
          id: 'Heading3',
          name: 'Heading 3',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: 26, bold: true, font: '黑体' },
          paragraph: { spacing: { before: 160, after: 100 }, outlineLevel: 2 },
        },
        {
          id: 'Heading4',
          name: 'Heading 4',
          basedOn: 'Normal',
          next: 'Normal',
          quickFormat: true,
          run: { size: 24, bold: true, font: '黑体' },
          paragraph: { spacing: { before: 140, after: 80 }, outlineLevel: 3 },
        },
      ],
    },
    sections: [
      {
        properties: {
          page: {
            size: { width: 12240, height: 15840, orientation: PageOrientation.PORTRAIT },
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        children,
      },
    ],
  });
}

async function main() {
  const options = parseArgs(process.argv);
  if (options.help) {
    process.stdout.write(
      [
        '用法：',
        '  node docs/docx/generate_report_docx.js [--input 输入 Markdown] [--output 输出 DOCX]',
        '',
        '默认读取 docs/project/汇报.md，图片内容留空，并在文档中保留图片 Markdown 原文。',
      ].join('\n'),
    );
    return;
  }

  const markdownText = fs.readFileSync(options.input, 'utf8');
  const document = buildDocument(markdownText);
  const buffer = await Packer.toBuffer(document);
  fs.writeFileSync(options.output, buffer);
  process.stdout.write(`已生成：${options.output}\n`);
}

main().catch((error) => {
  process.stderr.write(`${error.stack || error}\n`);
  process.exit(1);
});
