# DOCX 生成说明

这里保留了当前可复用的 Markdown -> DOCX 生成脚本，方便后续手动执行。

## 当前脚本

- `generate_requirements_docx.js`
  - 作用：把 `docs/project/02-需求分析文档.md` 转成可预览的 `.docx`
  - 当前能力：标题、段落、编号列表、无序列表、表格、行内代码、中文字体样式
  - 当前限制：默认跳过 Mermaid 的真实图片渲染，改为“占位说明 + 源码片段”

## 手动执行

在仓库根目录执行：

```bash
node docs/docx/generate_requirements_docx.js
```

自定义输入输出路径：

```bash
node docs/docx/generate_requirements_docx.js \
  --input docs/project/02-需求分析文档.md \
  --output docs/docx/02-需求分析文档-预览版.docx
```

## 本次尝试的经验总结

### 1. 不使用 `pandoc` 也能生成 DOCX

- 直接使用 `docx` npm 包即可生成结构化 Word 文档。
- 对标题、列表、表格、基础样式的控制比较直接，适合定制化输出。

### 2. Mermaid 是当前最不稳定的环节

- 本地方案尝试了 `@mermaid-js/mermaid-cli`。
- 依赖已经可以通过 npm 安装，但执行时需要浏览器运行库。
- 当前环境报错缺少 `libgbm.so.1`，导致 `mmdc` 无法真正启动浏览器渲染。

典型报错：

```text
error while loading shared libraries: libgbm.so.1: cannot open shared object file
```

### 3. 外部 Mermaid 渲染可作为兜底，但不够稳定

- 尝试过 Mermaid Ink 作为远程渲染兜底。
- 有时能成功拿到 SVG，有时会遇到 `403`、`503`、超时或连接被关闭。
- 这说明它更适合作为临时辅助，不适合当作稳定生产链路。

### 4. 当前更稳妥的策略

- 先把正文、表格和样式生成出来，确保文档主体可看。
- Mermaid 图暂时用占位块保留位置，避免整个文档生成失败。
- 等后续环境补齐浏览器依赖后，再把 Mermaid 占位替换成真实图片。

## 后续建议

- 如果要稳定生成 Mermaid 图片，优先补齐 `mmdc` 所需系统库，而不是继续依赖外部在线渲染。
- 如果只是先看排版，继续用当前预览脚本就够了。
- 如果后续要扩展到更多 Markdown 文档，可以把脚本再抽成通用 CLI。
