# 墨知（MoZhi）· 交接文档

> 新会话先读本文件，再看 `AGENTS.md` 与项目记忆 `shici-project`。最后更新：2026-12-16。
> 旧版按时间追加的交接历史在 git 里：`git show 22922a7:HANDOVER.md`（或更早提交）。

## 一、当前状态（最重要）

- 应用：**墨知 / MoZhi**（原拾词），纯静态前端 + Capacitor 6 安卓壳；包名 `com.studypad.app`（覆盖安装不丢数据）。
- 版本：`2.1 / versionCode 13`（`main.js` 的 `APP_VERSION_NAME/CODE`、`build.gradle`、`version.json`、`CHANGELOG` 首条一致，单测会检查）。
- 源码：`~/workspace/studypad/`（改这里）；安卓工程：`~/workspace/studypad-app/`（`www/` 与 `android/` 只由脚本同步）。
- APK：`~/workspace/墨知.apk`（v1.9 构建）。v1.9 主要变化：提示条改为深色实底单行、样式去除 color-mix 兼容旧 WebView、选择层原位展开、语法练习接入统计与错题本、听音选义、数学知识点速查、深色模式、按单元重置进度、导出分享、背词滑动、操作保持滚动位置。
- GitHub：`ywsbid/shici`，分支 `main`；远端最新提交 `bcc7ca6`（补齐测试/AGENTS/favicon）。
- **当前工作区有未提交改动**（见文末「待办」）：`AGENTS.md`、`HANDOVER.md`、`README-交接.md`、`studypad/README-交接.md`、`studypad/js/main.js`、`studypad/package.json`、`studypad/package-lock.json`、`studypad/.eslintrc.json`。
- 内容规模：英语 9 单元 777 词（8 个人教 2024 课本单元 + Unit 9 Basic Words 273 词）；数学 6 章 196 题（选择 77 / 填空 119，87 题带 SVG 配图）；英语语法 8 个语法点 56 题；题目生成器 14 个数学模板。数据全部存本机 localStorage，不联网上传（仅「检查更新」会联网读 version.json）。

## 二、目录与模块

| 路径 | 作用 |
|---|---|
| `studypad/` | 前端源码（**改这里**） |
| `studypad/js/main.js` | 页面路由、设置、英语/数学页、错题本、试卷、草稿纸、更新检查、软件介绍（约 4700 行，改前先 grep/读相关段） |
| `studypad/js/store.js` | localStorage 读写、导出/导入、清除记录 |
| `studypad/js/tools.js` | 工具页 UI：随机题目、函数绘图、英语造句（只留 UI，分析在 sentence-check.js） |
| `studypad/js/sentence-check.js` | 英语造句本地分析引擎（`analyzeSentence`/`autoFixSentence`/`posTip`/`patternFor`，纯函数） |
| `studypad/js/question-gen.js` | 通用题目生成器：按学科注册模板，14 个数学模板，带 seed 随机与选项洗牌 |
| `studypad/js/figures.js` | SVG 配图模块：坐标平面刻度、抛物线、反比例、旋转点、圆/弦/圆周角/切线/正多边形/直线与圆 |
| `studypad/js/data-part1..4.js` | 英语课本 8 单元原始词表；`data-part4.js` 汇总去重并生成 `units`（id `u{unit}-{index}`） |
| `studypad/js/data-basic.js` | Unit 9 Basic Words（273 个基础词，含音标/词性/释义/例句） |
| `studypad/js/data-math.js` | `mathUnits`（知识点，界面基本不用）+ `mathQuiz`（6 章 196 题，id 按索引生成 `m{chapter}-q{index}`） |
| `studypad/js/data-grammar.js` | `grammarTopics` 8 个语法点 × 7 题 = 56 题 |
| `studypad/tests/logic.test.mjs` | Node 单测：版本一致、数据完整性、生成器、配图、造句、模块引用 |
| `studypad/tests/e2e.mjs` | Playwright 无头回归（自动起 server + 系统 Chrome，8 步关键流程） |
| `studypad/scripts/sync.mjs` | `npm run sync`：复制源码到 `studypad-app/www/` 并执行 `cap copy android` |
| `studypad/content/` | **加题入口**：`math-questions.json`、`grammar-questions.json`、`words.json`（格式见 `content/README.md`）、`manifest.json`（计数基线） |
| `studypad/scripts/build-content.mjs` / `content-lib.mjs` | `npm run content:build`：校验 content JSON → 生成 `js/data-*-extra.js` + `manifest.json`；`content:check` 只校验；新题只追加到已有题库末尾 |
| `studypad-app/` | Capacitor 6 安卓壳；`MainActivity.java` 的 `AndroidTTS` 桥同时负责 TTS、`openUrl`、`versionName`、`versionCode` |
| `version.json` | 仓库根目录的更新清单：`{versionCode, versionName, notes[], apkUrl, pageUrl}` |
| `AGENTS.md` | 项目规则（新会话会读）：命令、不变量、打包、交互约定、坑 |
| `scripts/push-github.py` | GitHub API 推送脚本（替代常超时的直连 git push，凭据从 git credential helper 读） |
| `README-交接.md` | 简要交接/构建说明 |

## 三、功能与关键实现约定

- **底部 4 Tab**：首页 / 学习 / 试卷 / 我的；`renderTab(id)` 切换，`showTabbar/hideTabbar` 控制显隐；子页用 `setTop(title, sub, backTo)`。
- **返回规则（重要）**：统一“从哪进回哪”。
  - `setTop` 把 `backTo` 存到 `app.backFn`；安卓实体返回键 → `MainActivity.onBackPressed` → `window.__mozhiBack()` → `handleBackAction()`（先关草稿纸/选择层/底部弹层，再调用 `app.backFn`；Tab 根页回首页；首页返回 false 退出）。
  - 设置/关于/导出导入/背景/更新/日志/背词仿写/默写/单词详情/试卷复盘等都带 `backTo` 参数；改页面时不要把返回写死，否则会回错页。
- **多选项统一交互**：一个 `pick-btn` 按钮 + `openPickSheet(title, options, opts)` 底部选择层；已用于数学难度/题型、试卷配置、背词/默写设置、错题筛选/章节、语法单元、设置各项、目标、提醒时间、背景预设、随机题目学科/题型、科目页「年级」按钮等。
- **英语/数学科目页**：单元/章节列表收进一个「年级」按钮（`#enUnitPick` / `#mathChapterPick`），点开选择层选单元/章节；搜索时隐藏 `#unitSection`。
- **学习**：背词四阶段（未学→学习中→熟悉→已掌握），`autoReveal` 默认开启；默写支持中→英/英→中/混合；列表/设置返回保留所选范围与单元（grade 也要保留）。
- **数学**：
  - 章节刷题、搜索（`mathSearchQuery` 保持）、难度/题型筛选、错题复盘 `wrongMode`、应用题解题区 + 草稿纸。
  - 「随机出题」用 `question-gen.js` 现场生成 5/10/15 题；生成题 `generated:true`，**不写入进度/错题/收藏，只计入今日数学**；结果页“再出一组新题”、错题从当前生成列表重取；生成题隐藏收藏星。
  - 随机题目工具数学有「题库随机」与「自动出题」（走同一生成器）。
- **试卷**：数学卷/英语卷，真试卷排版、计时、答题卡、历史回看（`studypad.papers.v1`，最多 15 份）；未完成试卷自动保存（`studypad.paper-draft.v1`，每 10 秒保存计时），退出后首页/试卷页有「继续未完成的试卷」；`paper.backTo` 透传错题复盘来源；开始新卷/错题复盘若已有未完成卷会确认。
- **错题本**：待攻克=`studypad.wrong.v1`，已掌握=`studypad.wrong-done.v1`；`addWrong` 会从 done 移除；列表、已掌握、顶部统计均跟随科目/章节筛选；数学章节筛选列表取待攻克 ∪ 已掌握章节并集，不会因清空某章自动重置。
- **草稿纸** `openDraftPad(item, opts)`：全屏手写/文字；顶部可折叠题目参考区（`options.stem`/`fig`）；手写撤销（`#draftUndo`）、Esc 关闭、Ctrl/Cmd+Z；画布未初始化自动 `fitCanvas`；应用题文字与解题区同步；草稿存 `studypad.drafts.v1` 按题目 id。
- **造句**：`sentence-check.js` 规则按权重排序（语法/语义优先，格式降权），问题带类别标签；`autoFixSentence` 能改代词/主谓一致/people/There have 等。`tools.js` 只调用模块。
- **随机题目工具**：`tools.js` 的 `RANDOM_TASKS` 注册表（英语造句、语法单选、数学题库随机、数学自动出题），学科/题型用 `openPickSheet`。
- **设置**：自动朗读、每日提醒（`scheduleRemindCheck` 定时器）、口音、每日目标、`autoReveal`、字体缩放（`html.style.zoom`，不是 fontSize）、主题色、自定义背景（`#bgLayer` + `html.has-bg`）、导出/导入（设置包含在备份中、背景图不导出、导入保留当前背景）、清除记录（同时清 study/drafts/paper-draft/remind-shown）、关于（版本、软件介绍、检查更新、更新日志）。
- **更新检查**：`renderUpdatePage` 读取 `UPDATE_MANIFEST_URLS`（GitHub raw → jsDelivr），比较原生包版本/版本常量；下载用 `AndroidTTS.openUrl` 打开系统浏览器，网页回退 `window.open`。
- **软件介绍页**：设置 → 关于 → 软件介绍（`renderAbout`），动态统计 777 词 / 9 单元 / 196 题 / 56 语法题 / 14 模板 / 87 图。
- **视觉**：`css/style.css` 末尾有「视觉质感升级」大段覆盖：渐变背景、卡片软阴影、悬浮毛玻璃底部导航（fixed，内容 padding-bottom 92px）、按钮/进度条渐变、按压反馈、弹层动画、`prefers-reduced-motion`。改样式兼容四套主题色和 `html.has-bg`。

## 四、数据结构 / localStorage

- `studypad.libid` = `renjiao-9a-2024-v1`：**不要改**，改了 `useLibrary` 会清空用户数据。
- 进度：`studypad.progress.v2`（`{[id]: {stage, streak, ok, bad, dirs, last}}`）；英语 id `u{unit}-{index}`，数学 id `m{chapter}-q{index}` → **只能末尾追加，不能重排已有题目/单词**。
- 收藏 `studypad.favorites.v1`；错题 `studypad.wrong.v1`；已掌握 `studypad.wrong-done.v1`；每日 `studypad.daily.v2`（近 60 天）；设置 `studypad.settings.v1`；继续学习 `studypad.study.v1`；试卷历史 `studypad.papers.v1`；草稿 `studypad.drafts.v1`；试卷配置 `studypad.paper-config.v1`；未完成试卷 `studypad.paper-draft.v1`。
- `useLibrary` 换词库时清掉 progress/favs/wrong/wrongDone/daily/papers/drafts/paper-config/study/paper-draft；`clearSaved` 清进度/收藏/错题/每日/试卷/草稿/study/paper-config/paper-draft 及 remind-shown（保留设置）。
- 生成题 id 前缀 `gen-math-...`，不进入任何持久化集合。

## 五、开发 / 验证（在 `~/workspace/studypad`）

- 环境：Node v20.20.2（`/usr/local/bin/node`，原系统 Node18 已被软链覆盖）、npm 10.8.2、Python 3.12 + Pillow 10.2、ImageMagick 6.9.12（`convert`）、Java 17、Android SDK（build-tools 34/35、platforms 35）、Chrome `/opt/chrome/chrome-linux-arm64/chrome`、jq 1.7、gh 2.45.0。
- 起本地服务：`node server.mjs`（http://localhost:5180；PRoot 下进程可能被杀，要重启）。
- 改完代码**必须跑**：`npm test`（≈15 秒，顺序：`node --check` 语法 → ESLint → `node --test tests/*.test.mjs` → `node tests/e2e.mjs`）。
  - 只跑单测：`npm run test:unit`；只跑 E2E：`npm run test:e2e`；只跑语法：`npm run check`；只跑 lint：`npm run lint`。
  - E2E 会自动 spawn server（若 5180 已有服务则复用）并使用系统 Chrome。
- 同步到安卓工程（不打包）：`npm run sync`（= 复制 `js/*.js`、`css/style.css`、`index.html` 到 `studypad-app/www/`，再 `npx --yes @capacitor/cli@6 copy android`）。
- 首次新机器：`cd studypad && npm install`（devDeps：`playwright-core@^1.48.2`、`eslint@^8.57.1`）。ESLint 配置在 `studypad/.eslintrc.json`（只查 no-undef/no-dupe/no-unreachable/no-self-assign 等 + unused 警告），当前仅剩 warning。

## 六、打包 / 发布（用户没说打包就不要打包）

```bash
cd ~/workspace/studypad && npm run sync
cd ~/workspace/studypad-app
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
./android/gradlew -p android assembleDebug -x lint --console=plain
cp android/app/build/outputs/apk/debug/app-debug.apk ~/workspace/墨知.apk
# 校验：
/root/android/sdk/build-tools/35.0.0/aapt dump badging ~/workspace/墨知.apk | head -n 1
```

发版还要同步：
1. `studypad/js/main.js`：`APP_VERSION_NAME/CODE` + `CHANGELOG` 首条；
2. `studypad-app/android/app/build.gradle`：`versionName/versionCode`；
3. 根目录 `version.json`：`versionCode/versionName/notes`（与上面一致，单测会抓不一致）；
4. README-交接 / HANDOVER 记录版本；
5. commit 后推送。

**Git / 推送**
- 仓库 `ywsbid/shici`，分支 `main`；直连 `github.com` 常超时，`api.github.com` 可用。
- 本地提交后用：`cd ~/workspace && python3 scripts/push-github.py`（读 git credential helper 的 token，走 blobs → trees(base_tree) → commits → PATCH ref，校验 tree/commit sha 与本地一致后更新远端，并更新本地 `origin/main`）；脚本会逐文件上传、包含删除，重试即可（断连无副作用）。
- `gh` 2.45 已装但未登录（现有 token 缺 `read:org`，`gh auth login --with-token` 失败）；`GH_TOKEN=$(printf "protocol=https\nhost=github.com\n\n" | git credential fill | sed -n 's/^password=//p') gh api user` 可临时用。
- 用户可能用 GitHub API 之外的方式推；推前先 `git status`，别擅自 commit/push（用户明确说“发布/更新/推送”才推）。

## 七、用户偏好 / 交互规范

- 学生用户，人教版 2024 九上；中文、直白、省 token、**不用 emoji**；说“打包”才打包；小改动攒着。
- 喜欢「多选项合并成一个按钮 → 点开底部选择层」；页面返回必须“从哪进回哪”。
- 会发“你去搞 / 你去变强 / 再找找 bug / 更高级 / 你看看 / 加内容”这类开放愿望：按提示词「把许愿翻译成任务」处理（先看项目现状/测试/文档，翻译成具体动作直接做，做完给结论/改动/验证/风险），不要反问“你想做什么”；只在真正取舍时问 1–3 个简短选项。
- 不接受把物理/化学题混进数学题库；数学自编题答案必须核对正确；词库/题库 id 不能重排。
- 视觉偏好：干净、有层次、柔和阴影/渐变、悬浮毛玻璃底栏、背词卡居中质感卡片；不破坏主题色与自定义背景。

## 八、AiCode 环境 / 提示词 / 工具（换助手时留意）

- 当前项目规则 `AGENTS.md`（工作区根）、项目记忆 `shici-project`（已更新为 v1.8 现状与命令）。
- 自定义提示词：`~/.aicode/prompts.custom/` 现有 `.no-builtin` + `00-精简版.md`（三份已合并为这一份，约 6.9KB，含「把许愿翻译成任务」、安全边界、工具/子代理/技能/记忆规则、以及 `{{AICODE_*}}` 动态变量）。改后即时生效。
- 技能 `~/.aicode/skills/`：`android-control`、`auto-test`、`code-review`、`creative-ui-design`、`game-dev`、`game-feel-reference`、`lean-session`、`refactoring`、`systematic-debugging`、`tdd`。
- 子代理 `~/.aicode/agents/`：`explore`、`code-reviewer`、`test-writer`、`ui-designer`、`game-artisan`、`game-designer`、`game-qa`。
- MCP `~/.aicode/mcp.json`：`playwright`（本地 stdio，系统 Chrome）、`context7`（`https://mcp.context7.com/mcp`）、`deepwiki`（`https://mcp.deepwiki.com/mcp`）——后两个是 HTTP，**新会话生效**。
- 工具链备注：npm cache 偶发 ENOENT（PRoot），装包失败可换 `--cache /tmp/npm-cache-xxx` 重试；直连 github.com 易超时，推送用 `scripts/push-github.py`。
- 若换设备/换助手：必须带走/重配 `~/.aicode/prompts.custom/00-精简版.md`、`.no-builtin`、`skills/`、`agents/`、`mcp.json`、记忆 `shici-project`；重新安装 Node 20+、jq、gh、Pillow、ImageMagick；`cd studypad && npm install`；项目本身在 `~/workspace`（`studypad/`、`studypad-app/`、`AGENTS.md`、`version.json`、`scripts/push-github.py`）。

## 九、待办 / 未完成（交接时状态）

1. **未提交改动**（2026-12-16 工具链升级后）：
   - `AGENTS.md`、`HANDOVER.md`、`README-交接.md`、`studypad/README-交接.md`、`studypad/js/main.js`（删掉自赋值 `tools.renderToolsHome = tools.renderToolsHome`）、`studypad/package.json`（engines/node>=20、lint、check/test 脚本、eslint devDep）、`studypad/package-lock.json`、`studypad/.eslintrc.json`（新增）。
   - `studypad/js/main.js` 改动已 `npm run sync` 到 www/android assets；但 APK 仍是改动前的 v1.8。
   - 提交/推送前先跑 `npm test`（已通过）。
2. 可选：重打 v1.8 APK（或下次发版一起）；发版记得更新 `version.json` 并运行 `scripts/push-github.py`。
3. `gh` 登录需要带 `read:org` 的 GitHub token；AiCode App 有 v1.14.0 可更新；GitHub MCP 暂未装（token 缺 scope，现有 gh/API 够用）。
4. 依赖用户决定：是否进一步把 `main.js` 拆模块、是否接联网 AI 做造句语义分析（目前本地规则引擎）。

## 十、版本历史（摘要）

- v1.0：改名墨知、新图标、数学题库/试卷/草稿纸、页面重构。
- v1.1–v1.3：设置增强（字体/主题/背景/口音/目标）、语法复习、工具（函数绘图/造句）、选择层、错题掌握、试卷未完成自动保存。
- v1.4：错题章节筛选、学习报告单元/章节进度、逻辑修复（返回路径、清理逻辑、导出导入设置等）。
- v1.5：设置内检查更新（GitHub version.json + AndroidTTS.openUrl）、视觉质感升级、安卓返回键页内返回、背词自动显示释义修复。
- v1.6：随机题目工具（造句/语法/数学题库随机）、基础词汇 273 个（总 777）、语法题 24→56、字体缩放改 zoom。
- v1.7：通用题目生成器 + figures.js（14 模板，程序配图）、数学「随机出题」/随机题目自动出题、70 道旧题补图。
- v1.9：提示条修复与旧 WebView 兼容；选择层原位展开；语法统计/错题；听音选义；知识点速查；深色模式；按单元重置；导出分享；背词滑动。
- v1.8：配图刻度/已知量增强、草稿纸（题目参考/撤销/Esc/防误触）、错题本已掌握修复与筛选、软件介绍页、造句分析引擎重构。
- 详细历史：`git log --oneline`。
