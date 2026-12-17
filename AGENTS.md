# 墨知（MoZhi）项目规则

纯静态前端 + Capacitor 6 安卓壳的学习 App：英语（人教 2024 九上，9 单元 777 词）+ 数学（6 章 239 题 + 压轴例题 19 道）+ 英语语法（8 点 88 题）+ 化学（7 单元 87 知识点 / 40 题）+ 语文/物理资料速查（43 / 30 条）。数据全部存本机 localStorage。

## 目录与模块
- `studypad/`：前端源码（**改这里**）
  - `js/main.js`：页面、路由、设置、错题本、试卷、草稿纸等（较大，改前先 grep/读相关段）
  - `js/store.js`：localStorage 读写与导出导入
  - `js/tools.js`：工具页 UI（函数绘图、英语造句、随机题目）
  - `js/sentence-check.js`：英语造句分析引擎（纯函数，可单测）
  - `js/question-gen.js`：通用题目生成器（按学科注册模板，51 个数学模板 / 11 个预设入口）
  - `js/word-problem.js`：数学应用题答案解析与判断引擎
  - `js/chem-check.js`、`chem-keypoints.js`、`chem-reactor.js`：化学简答自动判断、要点数据、反应配平
  - `js/pron-check.js`、`pron-audio.js`：发音跟读评分与音频分析
  - `js/data-chemistry.js`、`data-arts.js`：化学题库与语文/物理资料数据
  - `js/figures.js`：SVG 配图模块（坐标刻度、圆、抛物线等）
  - `js/data-part1..4.js`、`data-basic.js`、`data-math.js`、`data-grammar.js`：原有题库数据（**不要直接往里加新题**；化学/语文/物理也可直接补对应 data 文件，注意 id 只能末尾追加）
  - `js/data-math-extra.js`、`data-grammar-extra.js`、`data-words-extra.js`、`data-math-examples-extra.js`：由 `content/*.json` 自动生成，勿手改
  - `content/`：加题入口（`math-questions.json` / `grammar-questions.json` / `words.json`、`manifest.json`、`README.md` 格式说明）
  - `tests/logic.test.mjs`（单测）、`tests/e2e.mjs`（Playwright 无头回归）、`scripts/sync.mjs`、`scripts/build-content.mjs`（内容构建）
  - `scripts/content-lib.mjs`：内容校验与 extra 生成逻辑
- `studypad-app/`：安卓壳（`www/`、`android/` 均由脚本同步，不手改）
- `version.json`：App 内「检查更新」读取的清单（在仓库根目录）
- `HANDOVER.md` / `README-交接.md`：详细交接

## 开发命令（在 `~/workspace/studypad` 下）
- 环境：Node 20+（当前 v20.20.2）、Python 3.12 + Pillow、ImageMagick、jq、gh 已装。
- 起本地服务：`node server.mjs`（http://localhost:5180）
- 默认**不要**在每次改完代码后跑测试（用户嫌慢又费钱）：写完直接汇报即可；只有用户明确要求验证，或打包 / 发布前，才跑 `npm test`。
  - `npm test` 顺序：语法检查 → ESLint → 单测 → Playwright 无头 E2E；按需单跑：`npm run test:unit` / `npm run test:e2e` / `npm run check` / `npm run lint`
- 图像处理工具：`convert`（ImageMagick）、`python3 -c "from PIL import Image"`。
- 同步到安卓工程（不打包）：`npm run sync`
- **加题 / 加词**：改 `content/*.json`（格式见 `studypad/content/README.md`）→ `npm run content:build` → `npm test`；`npm run content:check` 只校验不写。不要直接改 `js/data-*.js`。

## 数据 / 逻辑不变量
- id 规则：英语 `u{unit}-{index}`、数学 `m{chapter}-q{index}`、语法 `g{topic}-q{index}`、化学 `c{unit}-q{index}`、语文 `cn-*`、物理 `ph-*`。**只能追加到末尾，不要调整已有顺序**；否则用户进度错位。数学/语法/单词新题一律走 `content/*.json` + `npm run content:build`，脚本只会追加。
- 题库总数写死在 `content/manifest.json`（由 content:build 生成），单测用它核对，改 JSON 后忘了 build 会挂。
- `studypad.libid` 保持 `renjiao-9a-2024-v1`，改了会清空用户数据。
- `APP_VERSION_NAME/CODE`（main.js）、`build.gradle`、`version.json`、`CHANGELOG` 首条必须一致（单测会检查）。
- 数学题库不能混入物理/化学等跨学科内容；自编题答案必须正确。
- 生成题（`generated:true`）不写入进度/错题/收藏，只计今日数学。
- 做题入口默认「没做过的优先」：数学章节/随机、化学单元/综合、语法练习、英语背词顺序都先出新题再复习；状态筛选显式选择时按筛选范围出题。
- 化学/语法详情页不直接平铺题目列表：科目主页/语法点页只放要点与入口，题目列表在独立页（`renderChemQuestionList` / `renderGrammarQuestionList`）。

## 版本号规则（用户明确要求）
发布时按本次更新内容量定版本号，不再随意编号：
- **补丁位（x.y.z）**：零散小修复、文案/样式微调、少量 bug 修复，如 2.15.0 → 2.15.1
- **次位（x.y+1）**：新增完整功能模块、成批明显改动、一次较大体验改版，如 2.15.0 → 2.16.0
- **主位（x+1.0）**：大改版或数据结构不兼容变动，如 2.x → 3.0.0
- 同步更新 `APP_VERSION_NAME/CODE`、`build.gradle`、`version.json`、`CHANGELOG` 首条、`package.json`。

## 打包 / 发布（用户明确说打包再打包）
```bash
cd ~/workspace/studypad && npm run sync
cd ../studypad-app
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
./android/gradlew -p android assembleDebug -x lint --console=plain
cp android/app/build/outputs/apk/debug/app-debug.apk ~/workspace/墨知.apk
```
- 发版时同步改 `version.json` 的 versionCode/versionName/notes，并推 GitHub `main`（直连 github 常超时，本地提交后运行 `python3 ~/workspace/scripts/push-github.py`，走 API blobs → trees(base_tree) → commits → PATCH ref）。
- 没说打包就不要打包；小改动攒着。

## 交互 / 风格约定
- 用户偏好：中文、直白、省 token、不用 emoji。
- 多选项统一「按钮 → 底部选择层」（`openPickSheet`）。
- 返回遵循“从哪进回哪”（`setTop(title, sub, backTo)` / `app.backFn`）。
- 视觉变量在 `css/style.css` 的 `:root`，末尾有主题色、自定义背景、紧凑样式覆盖；改动注意兼容 `html.has-bg` 和四套主题色。
- 草稿纸 `openDraftPad`：可折叠看题、手写撤销、Esc 关闭、草稿存 `studypad.drafts.v1`。
- 错题本：待攻克=`wrong`，已掌握=`wrong-done`，筛选与统计保持一致。
- 答题交互：选择题支持 A-D / 1-4 与回车下一题；答完自动滚到反馈；`.quiz-next-wrap` 悬浮下一题、`.list-start-wrap` 普通流式按钮不遮挡列表；选项用 `::after` 显示「正确答案 / 你的选择」。
- 各科状态筛选统一用 `.status-filter-card` / `.status-chips` / `.status-chip`。

## 已知坑
- 改了 `studypad/` 不同步 `www/`，APK 仍是旧前端；用 `npm run sync`。
- 容器直连 github.com 不稳；api.github.com 可用。
- PRoot 下本地 server 进程可能被杀，用 `node server.mjs` 重新起。
- 无头 Chrome：`/opt/chrome/chrome-linux-arm64/chrome`（E2E 已配置）。
- 新会话先读 `HANDOVER.md`（完整交接）和项目记忆 `shici-project`；历史版本看 `git log`。
