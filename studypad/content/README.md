# 加题 / 加词说明

以后要加题，只改这个目录里的 JSON，不改 `js/data-*.js`，也不用手动改 id 和测试里的数字。

## 一次加题的步骤

1. 把新题追加到下面三个文件之一（格式见下）：
   - `math-questions.json`：数学题
   - `grammar-questions.json`：英语语法题
   - `words.json`：英语单词
2. 在 `studypad` 目录运行：

   ```bash
   npm run content:build
   ```

   会先校验；有错会逐条列出并且不写任何文件。通过后自动生成
   `js/data-*-extra.js` 和 `content/manifest.json`，并打印新增/总数。
3. 跑一遍测试：`npm test`。

> 只想检查格式、不写文件：`npm run content:check`。
> 加完题后要同步到安卓工程再 `npm run sync`（打包时也会带入）。

## 给 AI 的加题指令（可直接复制）

```
加题请走内容流水线：把新题按 content/README.md 的 JSON 格式追加到
studypad/content/math-questions.json（或 grammar-questions.json / words.json），
然后运行 cd studypad && npm run content:build && npm test。
不要直接改 js/data-*.js，不要插到已有题目前面（只能追加到末尾）。
```

## 数学题 `math-questions.json`

数组，一行一题，按顺序追加到对应章节末尾。`chapter` 填现有章节号 25–30；新章节额外加 `chapterTitle`。

选择题（有 `options` 时 `type` 可省略）：

```json
{
  "chapter": 25,
  "type": "choice",
  "stem": "方程 x² − 3x + 2 = 0 的两个根是（ ）",
  "options": ["1 和 2", "−1 和 −2", "2 和 3", "0 和 2"],
  "answer": "A",
  "explain": "因式分解得 (x − 1)(x − 2) = 0，所以 x₁ = 1，x₂ = 2。",
  "level": 1,
  "tag": "应用题"
}
```

填空题（有 `answers` 时 `type` 可省略；`answers` 可写多个可接受答案）：

```json
{
  "chapter": 25,
  "type": "fill",
  "stem": "方程 x² = 9 的正数解是 x = ______",
  "answers": ["3"],
  "explain": "开方得 x = ±3，正数解是 3。",
  "level": 1
}
```

字段说明：
- `level`：1 基础 / 2 常规 / 3 进阶 / 4 挑战；不写默认 1。
- `tag`：可选，只能是 `应用题` / `几何` / `新定义` / `趣味` / `数学史`（不写就没有题型标签）。
- `answer`：选择题必须是 `"A"`–`"D"`；`options` 必须 4 个且互不重复。
- `explain`：必填。
- 配图（可选）二选一：

```json
"fig": { "fn": "figParabola", "args": [{ "a": 1, "b": -2, "c": -3 }] }
```

```json
"figSvg": "<svg xmlns=\"http://www.w3.org/2000/svg\" viewBox=\"0 0 220 150\">...</svg>"
```

`fig.fn` 可用的画图函数（都在 `js/figures.js`）：`figParabola`、`figHyperbola`、
`figPointRotation`、`figCircleChord`、`figInscribedAngle`、`figDiameterTriangle`、
`figTangent`、`figSector`、`figRegularPolygon`、`figLineCircle`。
`args` 就是传给该函数的参数数组（不写默认 `[]`）。

## 语法题 `grammar-questions.json`

数组；给已有语法点加题，用 `topic` 指定语法点 id（现有 `g1`–`g8`）：

```json
{
  "topic": "g1",
  "stem": "She ______ English for three years.",
  "options": ["learns", "learned", "has learned", "is learning"],
  "answer": "C",
  "explain": "for three years 表示持续到现在，用现在完成时 has learned。"
}
```

一次加多题可以用 `questions` 数组：

```json
{
  "topic": "g1",
  "questions": [
    { "stem": "...", "options": ["...", "...", "...", "..."], "answer": "A", "explain": "..." },
    { "stem": "...", "options": ["...", "...", "...", "..."], "answer": "B", "explain": "..." }
  ]
}
```

新建一个语法点（id 用 `g` + 数字，不能和已有的重复）：

```json
{
  "newTopic": {
    "id": "g9",
    "title": "宾语从句",
    "unit": "Unit 9",
    "points": ["要点一", "要点二"]
  },
  "quiz": [
    { "stem": "...", "options": ["...", "...", "...", "..."], "answer": "A", "explain": "..." }
  ]
}
```

## 单词 `words.json`

数组，一条一个词（`unit` 填已有单元 1–9）：

```json
{
  "unit": 9,
  "en": "coffee",
  "ph": "/ˈkɔːfi/",
  "pos": "n.",
  "cn": "咖啡",
  "ex": "I drink coffee every morning.",
  "exCn": "我每天早上喝咖啡。"
}
```

- 英文全库唯一（不区分大小写）；`en` 和 `cn` 必填。
- Unit 9 是基础词，`ph` / `pos` / `ex` / `exCn` 必须齐全；其他单元可以留空。
- 也可以按单元批量写：

```json
{ "unit": 9, "words": [["coffee", "/ˈkɔːfi/", "n.", "咖啡", "I drink coffee every morning.", "我每天早上喝咖啡。"]] }
```

## 会自动检查什么

- 数学：题干/解析必填、选项 4 个且不重复、答案 A–D、填空答案非空、`level` 1–4、`tag` 合法、题干不与已有题重复、配图函数存在且能生成 `<svg>...</svg>`、新章节必须给 `chapterTitle`。
- 语法：选项 4 个且不重复、答案 A–D、题干/解析必填且不重复、`topic` 存在（或先声明 `newTopic`）。
- 单词：英文不与已有词重复、`unit` 存在、Unit 9 字段齐全。
- 测试里会用 `content/manifest.json` 核对总数；如果改了 JSON 忘了 `content:build`，`npm test` 会失败并提示。


## 压轴例题 `math-examples.json`

真题高难 / 几何大题（多问题、证明题）不适合做自动判分，单独放这个文件，在 App 的 数学 → 压轴例题 里展示：

```json
{
  "id": "T01",
  "source": "2025山东中考",
  "chapter": "二次函数",
  "level": "极高",
  "stem": "y=x(x-a)+(x-a)(x-b)+x(x-b)，a≠b。(1)… (2)… (3)…",
  "answer": "答案要点……",
  "note": "代数推理/参数",
  "fig": { "fn": "figParabolaRich", "args": [{ "a": 3, "b": -6, "c": 0, "intercepts": false }] }
}
```

- `id` 唯一；`chapter`（如 二次函数 / 圆 / 旋转…）用于筛选；`level` 只能是 `中 / 中高 / 高 / 极高`；`stem`、`answer` 必填。
- 可选 `figureDesc`（图形描述）、`note`（备注）、`fig` / `figSvg`（配图，规则同数学题）。
- 新增的进阶配图函数：`figParabolaRich`（顶点/对称轴/交点/已知点/直线）、`figHyperbolaRich`（双支/直线/交点）、`figCustom`（用点线圆文字拼自定义图）以及若干几何/旋转预设（`figG1_TangentDiameter` 等）。
