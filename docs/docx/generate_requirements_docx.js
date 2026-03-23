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
const DEFAULT_INPUT = path.join(ROOT, 'docs', 'project', '02-需求分析文档.md');
const DEFAULT_OUTPUT = path.join(__dirname, '02-需求分析文档-预览版.docx');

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

function parseMarkdown(text) {
  const lines = text.split(/\r?\n/);
  const blocks = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i].trim();
    if (!line) {
      i += 1;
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
      i += 1;
      blocks.push({ type: 'code', lang, content: buffer.join('\n').trimEnd() });
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      blocks.push({ type: 'heading', level: heading[1].length, text: heading[2].trim() });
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
      if (
        next.startsWith('```') ||
        next.startsWith('|') ||
        next.startsWith('- ') ||
        /^\d+\.\s+/.test(next) ||
        /^#{1,6}\s+/.test(next)
      ) {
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
    .split(/(`[^`]+`)/g)
    .filter(Boolean)
    .map((chunk) => {
      if (chunk.startsWith('`') && chunk.endsWith('`')) {
        return { type: 'code', text: chunk.slice(1, -1) };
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
    } else if (part.text) {
      runs.push(
        new TextRun({
          text: part.text,
          font: options.font || '宋体',
          size: options.size || 24,
          bold: !!options.bold,
        }),
      );
    }
  }

  return runs.length ? runs : [new TextRun('')];
}

function buildDocument(markdownText) {
  const blocks = parseMarkdown(markdownText);
  const children = [];
  const numberingConfig = [];
  let figureIndex = 1;
  let tableIndex = 1;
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

    if (block.type === 'olist') {
      const reference = `doc-numbers-${orderedListIndex}`;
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
      const reference = `doc-bullets-${unorderedListIndex}`;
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
      const cols = Math.max(...block.rows.map((row) => row.length));
      const totalWidth = 9360;
      const colWidth = Math.floor(totalWidth / cols);
      const border = { style: BorderStyle.SINGLE, size: 1, color: 'B7C9D6' };

      children.push(
        new Paragraph({
          alignment: AlignmentType.CENTER,
          spacing: { before: 120, after: 120 },
          children: [new TextRun({ text: `表 ${tableIndex}`, font: '黑体', size: 20 })],
        }),
      );

      children.push(
        new Table({
          width: { size: totalWidth, type: WidthType.DXA },
          columnWidths: Array(cols).fill(colWidth),
          rows: block.rows.map(
            (row, rowIndex) =>
              new TableRow({
                children: Array.from({ length: cols }).map(
                  (_, colIndex) =>
                    new TableCell({
                      width: { size: colWidth, type: WidthType.DXA },
                      borders: { top: border, bottom: border, left: border, right: border },
                      shading:
                        rowIndex === 0
                          ? { fill: 'D9EAF7', type: ShadingType.CLEAR }
                          : undefined,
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
        }),
      );
      tableIndex += 1;
      continue;
    }

    if (block.type === 'code') {
      if ((block.lang || '').toLowerCase() === 'mermaid') {
        children.push(
          new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 180, after: 60 },
            children: [new TextRun({ text: `图 ${figureIndex} Mermaid 图占位（预览版）`, font: '黑体', size: 20 })],
          }),
        );
        children.push(
          new Paragraph({
            border: {
              top: { style: BorderStyle.SINGLE, size: 1, color: 'AAB7C4' },
              bottom: { style: BorderStyle.SINGLE, size: 1, color: 'AAB7C4' },
              left: { style: BorderStyle.SINGLE, size: 1, color: 'AAB7C4' },
              right: { style: BorderStyle.SINGLE, size: 1, color: 'AAB7C4' },
            },
            shading: { type: ShadingType.CLEAR, fill: 'F8FAFC' },
            spacing: { before: 120, after: 80, line: 320 },
            indent: { left: 240, right: 240 },
            children: [
              new TextRun({
                text: '当前脚本默认跳过 Mermaid 实际渲染，正式版可在此基础上替换为图片插入。',
                font: '宋体',
                size: 22,
              }),
            ],
          }),
        );

        const previewLines = block.content.split(/\r?\n/).slice(0, 16);
        for (const line of previewLines) {
          children.push(
            new Paragraph({
              shading: { type: ShadingType.CLEAR, fill: 'F5F5F5' },
              indent: { left: 360, right: 360 },
              spacing: { after: 40, line: 280 },
              children: [new TextRun({ text: line || ' ', font: 'Consolas', size: 18 })],
            }),
          );
        }

        if (block.content.split(/\r?\n/).length > 16) {
          children.push(
            new Paragraph({
              spacing: { after: 180 },
              children: [new TextRun({ text: '……', font: '宋体', size: 22 })],
            }),
          );
        }

        figureIndex += 1;
        continue;
      }

      for (const line of block.content.split(/\r?\n/)) {
        children.push(
          new Paragraph({
            shading: { type: ShadingType.CLEAR, fill: 'F5F5F5' },
            indent: { left: 360, right: 360 },
            spacing: { after: 60, line: 300 },
            children: [new TextRun({ text: line || ' ', font: 'Consolas', size: 20 })],
          }),
        );
      }
    }
  }

  return new Document({
    creator: '阿莱娜',
    title: '健康保险理赔风控系统需求分析文档（预览版）',
    description: '基于 Markdown 生成的 DOCX 预览版，默认跳过 Mermaid 图片嵌入。',
    numbering: {
      config: numberingConfig,
    },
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
        '  node docs/docx/generate_requirements_docx.js [--input 输入 Markdown] [--output 输出 DOCX]',
        '',
        '默认会生成预览版 DOCX，并跳过 Mermaid 图片渲染。',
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
