# 墨知（MoZhi）· 交接文档

> 新对话开始先读这个文件，再动手。最后更新：2026-12-15 01:20（待打包含未同步的体验修复详见末尾）。

## 一句话

`~/workspace` 里是一个学习 App「墨知」：**英语**（人教版 2024 九年级上册单词）+ **数学**（同册题库）两个科目。
纯静态前端 + Capacitor 6 安卓壳，最新 APK 在 `~/workspace/墨知.apk`。

## 目录结构

| 路径 | 作用 |
|---|---|
| `~/workspace/studypad/` | **前端源码（改这里）**：`index.html`、`css/style.css`、`js/main.js`（~2280 行）、`js/store.js`、`js/data-part1..4.js`（英语词库）、`js/data-math.js`（数学题库）、`server.mjs` |
| `~/workspace/studypad-app/` | Capacitor 6 安卓壳（`www/` 是前端副本，`android/` 是原生工程） |
| `~/workspace/墨知.apk` | 最新构建好的安装包（发用户用这个） |
| `~/workspace/shici-site/` | 之前做给 GitHub Pages / 网盘分享用的下载页 + `shici.apk`（未真正使用） |
| `~/workspace/HANDOVER.md` | 本文件 |

## 当前数据

- **英语**：人教版（2024）九年级上册，**8 单元 504 词**（`data-part1..4.js`），其中 169 词有例句（其余源数据本身没有例句）。字段：`[en, ph, pos, cn, ex, exCn]`；id 规则 `u{单元}-{序号}`。
- **数学**：人教版（2024）九年级上册，**6 章 182 题**（`data-math.js` 的 `mathQuiz`）
  - 类型：choice / fill；标签 tag：应用题 18、几何 17（带图形）、新定义、趣味、数学史
  - 新加 **`fig` 字段**：内联 SVG 字符串（`<svg viewBox="0 0 220 150">`，线/字用 `currentColor`），几何题在刷题页、试卷、错题本、收藏夹、结果页都会渲染（`.q-fig`）
  - 几何题分布：第 26 章 1、第 28 章 5、第 29 章 7、第 30 章 4（全部 tag='几何'，题干/答案/分步解析已核对）
  - 应用题 18 题的 explain 已改为多行分步解（解：… 答：…，`.qf-explain`/`.wb-explain` 已开 `white-space: pre-wrap`）
  - 题型字段：
    - `{ type:'choice', stem, options[4], answer:'A'-'D', explain, level, tag?, fig? }`
    - `{ type:'fill', stem, answers:[多种可接受写法], explain, level, tag?, fig? }`
  - 题 id 是**按索引**生成的：`m{章}-q{第几题}`（`mathAllQuestions()`）。**改题库时不要调整已有题目顺序**，否则用户进度会错位；新题一律**追加**到数组末尾。
  - 注意：**题库里不能出现物理/化学等跨学科内容**（用户提过“写着写着给我物理题”）。自编题的答案必须确认正确。
- `mathUnits`（52 个知识点）在 `data-math.js` 里还保留着，但数学界面用的是 `mathQuiz` 题库（`SUBJECTS.math.units` 由 `normalizeMathQuizUnits(mathQuiz)` 生成，仅用于首页/统计的数量）。

## 架构要点（改代码前必读）

- **布局**：底部导航 4 个 Tab（首页/学习/试卷/我的），`index.html` 里的 `#tabbar`；`app.tab` 记录当前 Tab；`renderTab(id)` 切 Tab；`setTop()` 开头会 `hideTabbar()`，Tab 根页渲染完调 `showTabbar(id)` 显示；子页面需要返回 Tab 根的用 `backToTab()`。沉浸页（背词/默写/刷题/试卷考试）自动无底部栏。
  - 首页 `renderHome`；学习 `renderSubjects`；试卷 `renderPaperSetup`；我的 `renderMe`；子页：科目页 `renderSubject`/`renderMathSubject`、`renderStats`、`renderSettings`、`renderWrongBook(backTo)`、`renderFavBook(backTo)`（默认 `backToTab`，从首页/我的/数学页进入时显式传回对应页面，返回落点可预测）。
  - 数学科目页本轮：进度 -> 主按钮 `#mathStart`（有上次章节且当前难度下有题则继续，否则按当前难度随机 10 题；文案随难度变为「开始刷题 · 常规」）-> 「练习与工具」卡（试卷模式/错题本/收藏题）-> 搜索 -> 难度 `#levelSeg` 分段按钮（原滑块已隐藏）-> 章节列表（统一显示「对 x/y」与 `ok>0` 进度）；刷题结果页错题用 `.result-stem`，主按钮优先「只重做错题」。
  - 数学错题复盘：`mathApplyResult` 存 `explain/tag/fig/chapter`；`mathWrongItemHtml(r,i)` 渲染错题（题干+图+标签+答案+解析）；`renderMathResult` 结果页标题在 `wrongMode` 时为「错题复盘」、错题带解析；`renderMathQuestion` 在 `wrongMode` 时顶栏「错题重练」+「错题复盘」标签；错题本数学列表带提示 `.wrong-tip`，重练/结果「只重做错题」都保留 `chapter` 与 `wrongMode:true`，返回 `renderWrongBook(backTo)`。
  - 全局布局逻辑约定：一个页面只保留一个主操作（`.btn.primary`），辅助入口放卡片/列表；首页与学习 Tab 都展示科目录口，数学科目页负责真正开始刷题；从子页返回使用显式 `backTo` 而非盲回当前 Tab。
- **试卷模式**：`renderPaperSetup`（数学卷：章节多选/题量 10·15·20/难度三段；英语卷：范围 全年级·按单元多选·收藏夹·错题本 / 题量 / 混合·中→英·英→中）→ `makePaperFromCfg` → `startPaper` → `renderPaperQuestion`（**整张真试卷样式**：白纸卷头（标题/题量满分/姓名班级得分）+ 分大题（数学 一、选择题 二、填空题；英语 一、英译中 二、中译英，`buildMathPaper`/`makePaperFromCfg` 已排好序），全卷同一页滚动、CSS `.exam-paper`/`.paper-q`/`.paper-opt`/`.paper-input`/`.paper-foot`；答案存 `app.paper.answers`，底部粘性栏：计时器 + 已答数 + 答题卡 + 交卷，数学额外带符号快捷栏插入最后聚焦的输入框；`openPaperSheet` 答题卡浮层点题号滚动定位到 `#pq-i`）→ `submitPaper` 统一判分（数学走 `judgeMathFill`/选项比对 + `applyMathOutcome`，英语走 `judgeWord` + `markDictation`，错题/进度/今日统计都同步）→ `renderPaperResult`（错题+解析，只重做错题/再来一套；`opt.fresh=false` 是历史回看）。历史存 `studypad.papers.v1`（`loadPapers`/`addPaper`，最多 15 份，导出/导入包含）。`applyMathOutcome` 是从原 `mathApplyResult` 拆出来的共用写入函数，刷题和试卷都用它。
- **多科目**：`SUBJECTS = { en, math }`；`curSubjectId` 全局变量，`subject()` / `allWords()` / `curUnits()` / `unitName(u)` 按当前科目取数据。
  - 英语流程：`renderSubject` → `renderStudySetup` → `renderStudy` → `renderStudyDone`；`renderDictateSetup` → `startDictationBatch` / `renderDictation` → `renderResult`
  - 数学流程：`renderMathSubject` → `startMathQuiz` → `renderMathQuestion` → `renderMathResult`
  - **英语专用函数入口会强制 `curSubjectId = 'en'`**（之前加过，别删）；点数学卡片时设 `'math'` 再进 `renderMathSubject`。
- **首页**是“中立”的：两个开始按钮（`#startToday` 背词 / `#startTodayMath` 刷数学题）、三格统计（英语已学 / 数学做对 / 总题词）、错题本入口、收藏夹入口、科目卡片。
  - `pickTodayWords()` 用**英语**词库；`restoreStudy()` 也只用英语词库（“继续上次学”的队列只存英语）。
- **错题本 / 收藏按科目前缀区分**：数学题 id 以 `m` 开头，英语 `u` 开头。用 `wrongIdsOf(sid)` / `wrongCountOf(sid)` / `favIdsOf` / `favCountOf`（默认取 `curSubjectId`）。
  - `renderWrongBook()` = 错题本预览页（英语错词 + 数学错题列表 + 各自“开始重练”按钮）；`renderFavBook()` = 收藏夹预览页（英语）。
- **本地存储**（`js/store.js`，localStorage）：
  - `studypad.progress.v2`：`{ [id]: { stage(0-3), streak, ok, bad, dirs, last } }`
  - `studypad.favorites.v1` / `studypad.wrong.v1`：id 数组（英+数混存）
  - `studypad.daily.v2`：`{ 'YYYY-MM-DD': { learned:[], dictated:[], correct, total, math, mathOk } }`
  - `studypad.settings.v1`：`{ autoSpeak, dictateBatch, dictateMode, dailyGoal, mathLevel, mathLastChapter }`
  - `studypad.study.v1`：上次学习队列（继续上次学）
  - `studypad.papers.v1`：最近试卷记录（新→旧，最多 15 份，含错题明细，可回看）
  - `studypad.libid`：词库指纹 `renjiao-9a-2024-v1` —— **`useLibrary()` 发现指纹变了会清空用户所有数据**，如果只是改题库/加题不要动这个指纹；换词库才改。
- store 关键导出：`loadProgress, markLearned, markDictation, markWeak, snapshotRecord, restoreRecord, undoWrong, addWrong, removeWrong, saveProgressRecord, markMathDone, loadFavorites, toggleFavorite, loadWrong, loadToday, loadStreak, loadRecentDays, loadSettings, loadDailyGoal, saveSettings, exportData, importData, clearSaved, setTotalWords, useLibrary, loadStudyState, saveStudyState, clearStudyState`
- **数学填空判分**：`normalizeMathAnswer` / `answerKeys` / `judgeMathFill`（宽容：空格、全半角、−/-、x= 前缀、多答案逗号/或、分数、坐标、0.2 与 20% 等）。数学做题支持键盘（A-D 选、Enter 下一题），注意 `onKey` 里先判断 `e.defaultPrevented`（否则输入框回车会跳题）。
- **发音**：`speak()` 优先在线真人音 `https://dict.youdao.com/dictvoice?type=2&audio=<词>`（需联网），失败回退 Android 原生 TTS（`studypad-app/android/.../MainActivity.java` 里的 `AndroidTTS` JS 接口，注入后 reload 才生效）/ `speechSynthesis`。**原生接口不要动**。
- **页面渲染约定**：`el(html)` 建元素、`setTop(title, sub, backTo)` 顶栏、`show(node, {noScroll})` 挂到 `#views`、`resetCleanups()` 在每次渲染开头清上一页的 document 级监听（`app.cleanups.push(...)`）。

## 构建 / 打包（重点，容易踩坑）

1. 改完前端**必须**同步两份：
   ```bash
   cd ~/workspace
   cp studypad/js/*.js studypad-app/www/js/
   cp studypad/css/style.css studypad-app/www/css/
   cp studypad/index.html studypad-app/www/index.html
   cd studypad-app && npx --yes @capacitor/cli@6 copy android
   ```
   ⚠️ 不执行 `cap copy android` 的话 APK 里仍是旧前端（`android/app/src/main/assets/public/` 才是打包源）。
2. 打包：
   ```bash
   cd ~/workspace/studypad-app
   export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
   ./android/gradlew -p android assembleDebug -x lint --console=plain     # ~30s
   cp android/app/build/outputs/apk/debug/app-debug.apk ~/workspace/墨知.apk
   ```
   之后用 `sendFile` 把 `~/workspace/墨知.apk` 发给用户。
3. 打包前可 `md5sum android/app/src/main/assets/public/js/main.js ~/workspace/studypad/js/main.js` 核对。
4. **用户要求：不要每次小改动都打包**——攒一批、或用户说打包时再打。
5. 环境已就绪：compileSdk/targetSdk 35、`buildToolsVersion "35.0.0"`（`android/variables.gradle`、`android/app/build.gradle`、`android/build.gradle` 改过）；`node_modules` 已用 `npx pnpm@9 install` 装好；Gradle 依赖已缓存。

## 网络（容器里 DNS 被 seccomp 拦了）

- `curl`/`node` 直接解析域名会失败（`Could not resolve host`），但 UDP 直查 DNS 正常。
- 现成工具：`python3 /tmp/dnsfix.py 域名1 域名2` —— 用 UDP 查 223.5.5.5 并写进 `/etc/hosts`（若 `/tmp` 被清，可照这个思路重写：UDP 查 A 记录 → 追加 hosts）。
- `/etc/hosts` 已加过：registry.npmjs.org、registry.npmmirror.com、julebu.co、dict.youdao.com、zy.21cnjy.com、m.21cnjy.com、www.51jiaoxi.com、github.com 等。
- 英语词库原始来源：`https://julebu.co/learn/textbook/renjiao/9a/unit-{n}/`（页面 + `_payload.json`）。

## 本地测试

- 起服务：`cd ~/workspace/studypad && node server.mjs` → http://localhost:5180 （**经常会被杀，挂了就重启**；`curl -s -o /dev/null -w '%{http_code}' http://localhost:5180/` 检查）。
- 无头浏览器：`/opt/chrome/chrome-linux-arm64/chrome` + CDP。`/tmp/sp/` 下有写过脚本（`cdp.mjs` 极简 CDP 客户端 + 各种 `*.mjs` 测试脚本），但 `/tmp` 可能不持久；核心做法：起 chrome `--headless --no-sandbox --remote-debugging-port=...`，用 CDP `Runtime.evaluate` 操作 DOM + `Page.captureScreenshot` 截图，`viewImage` 看。
- 有截图审阅习惯：改完页面截几张图看一眼。

## 已完成功能（别重复做）

**英语**：首页今日目标（可调 10/15/20/30/50）/连续天数；科目页（进度、继续学习、背单词、默写、错题本、搜索、单元进度）；单词列表（点击进详情、星标、底部固定「背本单元/默写本单元」）；单词详情（音标/词性/释义/例句/状态/发音/只看这个词/默写这个词）；背词卡片（显示释义→记住了/还不熟、撤销上一词、进度条、键盘空格/←→、还不熟重排队尾、继续上次学、完成页显示「记住了 X 个，还不熟 Y 次」）；默写（设置页：范围=年级/单元/收藏夹/错题本、题型=混合/中→英/英→中、每批题量 5/10/20/全部；逐题作答+反馈+解析+不会看答案；结果页、只练错词、再来一批）；收藏夹预览页；错题本预览页；学习报告（两科、近 7 天柱状图，全 0 显示「近 7 天还没有学习记录」）；设置（自动朗读、导出/导入、清除记录）。

**布局 / 试卷模式**：底部导航（首页/学习/试卷/我的）；首页重做（问候 + 今日目标 + 2×2 快捷格：背今日词/默写/刷数学题/试卷 + 科目进度卡 + 错题/收藏直达）；学习 Tab（科目卡 + 更多科目）；我的 Tab（连续天数/已学/做对 + 学习报告/错题本/收藏夹/设置）；试卷 Tab + 考试页 + 答题卡浮层 + 结果页 + 历史回看（数学/英语两种卷，详见上面架构要点）。

**数学**：科目页（进度、继续刷题、试卷模式入口、错题本、**收藏题入口**、搜索（题干/选项/答案/解析/标签，填空也可搜）、**难度滑块** 全部/基础/常规/进阶/挑战、章节列表）；**做题工具（大胆作答）**：每道数学题（刷题页右上「草稿纸」按钮 / 应用题「全屏」按钮；试卷每题下「草稿纸」链接 + 底部栏「草稿」按屏幕中间那道题）都能打开 `openDraftPad(item, opts)`：全屏横线草稿纸，顶部「手写/文字」切换，手写 canvas 支持画笔/橡皮/清空（`item.__draft.strokes` 存归一化坐标点，重开重绘），文字模式（应用题与页面「解：」区双向同步 `q.work`/`p.works[i]`；其他题为草稿不判分）；不写 localStorage，关闭即丢（仅本次会话）。

**应用题**（tag='应用题' 的填空）：题干下是带横线的多行「解：」书写区（`#workInput`，自动增高，不判分、提交后保留，刷题暂存 `app.mathQuiz.work`）+ 另起一行「答：」最终答案（按最终答案判分）；试卷里同样有解题区（存 `app.paper.works`）；刷题页右上角**收藏星标**、结果页/顶栏返回按来源回（首页今日刷题→首页、错题本→错题本、收藏夹→收藏夹）；错题本每题带解析；收藏夹页含「英语单词」+「数学题」两区（练这些题）；刷题页（选择题选项 / 填空题输入框 + **快捷符号键 `² ³ √ % / ( ) − x`**（光标处插入）+ Enter 提交 + 键盘 A-D/Enter、不会看答案、反馈+解析、下一题、结果页：正确率/错题/只重做错题/再做一遍）；今天刷题入口（首页）；应用题题干是完整情景题（无“______”）、答题区有「答：」前缀；标签显示在题干上方。

## 用户偏好 / 注意

- 用户是学生（人教版 2024 九上），用安卓手机装 APK 试用；中文交流。
- 喜欢简洁直白的回复，**省 token**；嫌每次小改动就打包麻烦（攒着一起打）。
- 之前抱怨过：「错题本点进去直接做题，得有预览」「应用题不像应用题」「全选择题不行，要多元题型、能打字」「词库不是课本的」「物理题混进数学」「点发音没声音」。
- 表情符号：回复里不用 emoji。
- 用户说过“我也能拍题给你”，但最后给了个参考库 docx（`~/workspace/.aicode/attachments/九年级上册数学_题型与难度参考库.docx`，里面是题型/难度说明与示例）。

## 本轮体验修复（源码已完成、浏览器回归通过，APK 未重新打包）

- 首页目标：`loadToday()` 新增 `enDone`（learned 与 dictated 的 id 并集去重）；`done = enDone + math`。首页用 `enDone` 算英语剩余，CTA 文案区分「还差 N 项（英语还差 M 词）· 背本组 X 词或刷数学」；英语没有可背的词时引导去刷数学。
- 默写：`startDictationBatch(..., fixedDirs)` / `startDictation(..., fixedDirs)` 支持保留原题方向；结果页「只练错词」和单题点击都传入每题原方向，不再重新随机。
- 数学应用：提交后显示自己写的解题过程（`.work-saved`），回车可进下一题（`advanceMath`）；`onKey` 对 input/textarea 输入不重复处理；学习卡片 `busy` 在每次渲染重置防连点；键盘监听只对 `Element` 调 `closest`。
- 试卷：配置 `persistCfg()` 在每次变更及首次进入时写入 `studypad.paper-config.v1`，切 Tab/刷新后保留；英语题都有「播放发音」，输入框聚焦滚动、Enter 跳下一个输入框/交卷。
- 草稿：`openDraftPad` 按题 id 读写 `studypad.drafts.v1`（`loadDrafts/saveDraft`，空草稿清理），与 `q.work` 分开；导出/导入包含 drafts；`clearSaved` 同时清空草稿和试卷配置。
- 视觉/交互未做大 overhaul：目前首页 CTA 文字较长，在 420px 宽度会换行（待调短文案或减字号）；错题本「开始重练数学错题」目前仍是即时判分刷题，不是整卷复盘，可下一批考虑改走试卷模式。

## 最近一轮功能优化（首页任务/错题本分组/数学标签筛选，未打包）

- 首页「今日任务」`task-queue` 三张顺序卡：`#taskLearn`（背单词，显示今天已学/还差）、`#taskMath`（刷数学题，目标与已做）、`#taskWrong`（复习错题，英语/数学待攻克数）；完成态 `.done`；`.task-card/.task-no/.task-body/.task-title/.task-meta/.task-state` 样式在 style.css。
- 错题本：`store.js` 新增 `studypad.wrong-done.v1`（`loadWrongDone/markWrongDone/restoreWrongDone`），`refreshStats()` 同步 `app.wrongDone`；`renderWrongBook` 顶部 `.wrong-summary` 显示待攻克/已掌握，每行新增「已掌握」`.wrong-review-btn` 与已掌握区的「移回待攻克」`.wrong-restore-btn`；`markWrongDone` 直接从待攻克列表删并记录 done，`restoreWrongDone` 移回；导出/导入包含 `wrongDone`，`clearSaved` 清空。
- 数学页：新增题型 `#tagChips`（全部/应用题/几何/新定义/趣味/数学史），与难度 `#levelSeg` 联合筛选章节计数、`#mathStart` 随机池与文案（「开始刷题 · 全部 · 几何」）；选标签时 `#mathStart` 不走上次章节，直接按标签随机。

## 最近一轮功能优化 2（错题一致性/背词顺序/每日提醒，未打包）

- 错题状态一致性：`store.addWrong` 会把该 id 从 `studypad.wrong-done.v1` 移除，避免同一题同时出现在待攻克和已掌握。
- 英语背词「学习顺序」（`studyOrder` 设置，默认 review）：`startStudy` 在非 random 时按 错题本 → 学习中 → 熟悉 → 未学 → 已掌握 分桶后桶内随机；`renderStudySetup` 新增 `#orderSeg`（优先复习未掌握 / 随机）。
- 每日学习提醒：设置项 `remindEnabled` / `remindTime`（默认 20:00）；`maybeRemindStudy()` 在首页渲染时调用：开启且已到时间且今天 `today.done==0` 时首次提示（toast + 若 `Notification` 已授权则发通知），用 `studypad.remind-shown` 记录当天已提示；`renderSettings` 新增 `#remindSwitch` 与 `#remindTime`（`.remind-time` 样式），开启时尝试 `Notification.requestPermission()`。

## 最近一轮界面归类布局（未打包）

- 首页 `renderHome` 重排：今日目标卡（主按钮只负责当前差的项，文案「背今天的 N 个词 / 刷今天的 N 道数学题 / 今日目标已完成」）→ 继续上次 →「学习」科目网格（`subjectGridHtml`：英语/数学 百分比卡）→「练习」卡（刷数学题 `#taskMath` / 默写 `#quickDict` / 试卷 `#quickPaper`）→「错题与收藏」（`#taskWrong` / `#favEntryHome`，有数据才渲染，监听用 `?.`）；旧 `.task-queue` 三卡已取消。
- 学习 Tab `renderSubjects`：顶部 `.learn-summary` 三格（今日学词/今日数学/连续天数）+ 同一套 `subjectGridHtml` 科目卡 + 更多科目。
- 数学页筛选归组：`.filter-panel#mathFilters` 内 难度 `#levelSeg` → 题型 `#tagChips` → 搜索 `#mathSearch`；搜索时隐藏整个 `mathFilters`，清空恢复。
- 全局视觉：选中态统一绿色系（`.chip.on` 绿色；`.tabbar .tab` 11px）；`.topbar` 56px、`.section-label` 24px、`.card + .card` 12px、`.row` 13/15px；新增 `.learn-summary`、`.filter-panel` 样式。

## 最近一轮界面归类布局 2（已打包）

- 英语科目页 `renderSubject`：在模式卡下加「练习工具」节标题，试卷模式/错题本归入其卡；搜索/单元保持后续。
- 默写设置 `renderDictateSetup`：摘要显示当前题型（中→英/英→中/混合），切换题型时重绘摘要。
- 设置页 `renderSettings`：移除重复的「错题本」行和底部重复返回按钮，流程统一用顶栏返回；学习组只留自动朗读、每日提醒。
- 错题本已掌握区：每行加 `.wrong-subj`「英/数」标签，区分英数混排。

## 最近一轮：语法复习 / 工具 / 背词范围合并（已打包）

- **英语语法复习**：新增 `js/data-grammar.js`（`grammarTopics` 8 个语法点：现在完成时、一般过去与现在完成、被动语态、宾语从句、定语从句、情态动词、条件状语从句、used to；每个有 points 要点 + quiz 选择题）。英语科目页「练习工具」卡新增 `#grammarEntry` → `renderGrammarList` → `renderGrammarTopic` → `renderGrammarQuiz` → `renderGrammarResult`；样式 `.grammar-card/.grammar-point-list/.grammar-stem`。
- **工具**：新增 `js/tools.js` 的 `mountTools(api)`（与 main 解耦，main 注入 el/esc/setTop/show/toast/app/chev/backToTab）；首页「练习」卡新增 `#quickTools` → `renderToolsHome` → `renderGraphTool`（函数绘图：canvas 画坐标网格和曲线，输入实时重绘，公式转 JS 编译 `compileExpr`，支持 `^` `sin cos tan sqrt π` 等、最多 5 条函数、拖动平移、滚轮/双指缩放、重置视图；样式 `.graph-*`）。后续新工具只需往 `TOOLS` 数组加项。
- **背词/默写范围合并**：`renderStudySetup`/`renderDictateSetup` 的 `scope` 从「年级+单元」合并为「年级 / 单元」一个入口，默认选 Unit 1；点 `#scopePick` 弹 `.unit-sheet` 单元选择层（全部单元 + 8 个单元，`openUnitPicker`）；选中后 `state.source` 为 `unit`/`grade`；开始按钮名按 unit 显示。样式 `.scope-pick`、`.unit-pick-row/.up-badge/.up-list`。

## 最近一轮：分组/选择层/函数快捷键盘（已打包）

- 首页分区：学习（科目卡）/ 练习（刷数学题/默写单词/试卷模式）/ 工具（函数绘图）/ 错题与收藏；工具从「练习」拆出。
- 点击选择层：新增通用 `pick-btn/.pick-row/.pick-sheet/.pick-option`（数学页 `#pickLevel/#pickTag` 弹底部选择层；试卷配置 `pickChapters/pickCount/pickLevel` 与 `pickScope/pickEnCount/pickMode/pickUnits` 也改 pick 按钮；多选用 `.pick-done` 完成；`openPickSheet` 在 renderPaperSetup 内）。
- 函数绘图快捷键：`#graphKeys .fill-key`（x ^2 ^3 √ π sin( cos( tan( abs( + − × ÷ ( ) ⌫），插入到最后聚焦的输入框光标处；`compileExpr` 支持 e；`.graph-keys` 横向滚动。

## 最近一轮：精简界面 + 英语造句工具（已打包）

- 精简：style.css 末尾有一大段「精简紧凑调整」覆盖（面板 pad 16、圆角 14/10、topbar 46、行/按钮/卡距/首页卡/学习卡片/试题/考试纸面等全面收紧），只缩视觉不改内容；功能数量不变。
- 英语造句工具：`tools.js` 新增 `renderSentenceTool`（目标词可从单词库随机/输入，默认随机取一词；输入句子后本地规则检查：包含目标词（含简单屈折）、至少 4 词、首字母大写、句末标点、空格规范；100 分制检查清单 + 单词解析（词性、释义、用法提示、词库参考例句）+ `posTip`）。`TOOLS` 数组新增 `{id:'sentence', name:'英语造句'}`；`mountTools` 返回 `items`，首页「工具」卡改为从 `tools.items` 动态渲染，点击直接开对应工具；main 向 mountTools 传 `words()` 取得词库。样式 `.sentence-*/.sw-*/.sp-*`。

## 最近一轮：选择层叠加 + 造句解析升级（已打包）

- 全局选择层：`openPickSheet(title, options, opts)` / `closePickSheets()` / `openStudyScopeSheet(state, onPicked)`（含二级「按单元」→ 选单元）；选项支持 `on/desc/more/keepOpen/onToggle`，opts 支持 `multi/onChange/onClose`。
- 背词设置 renderStudySetup / 默写设置 renderDictateSetup：原来 seg/chips 全部换为 pick-row + `#pickScope/#pickOnly/#pickSize/#pickOrder` 等按钮（范围二级叠层选单元）；错题本加 `#wbPickFilter`（全部/英语/数学，模块变量 `wrongBookFilter`）；语法复习列表加 `#grammarUnitPick`（模块变量 `grammarUnitFilter`）。
- 英语造句解析升级：analyzeSentence 新增主谓一致（he/she/it + are/原形）、be + 动词原形、a/an 冠词、中文标点/中文、重复词、very like 等检查；COMMON_VERBS 兜底词库外常用动词；100 分制扣分（error -18 / warn -8）；输出句式与时态判断（type/tense）、逐词词性 token（用词库标注）、参考句型 patternFor、目标词解析；样式 `.sentence-check.warn/.sp-structure/.sp-tokens/.sp-token/.pick-sheet-head/.pick-close/.po-more`。

## 造句评判再加强（tools.js，未打包）

- 新检查：名词/表语缺限定词（is hand → 需 a/an/the 或复数）、`A is B` 语义不成立（如 My finger is hand → 建议 My finger is part of my hand.）、表语名词缺冠词、one of + 复数、数字+可数名词复数、人称代词 I 大写、缺谓语动词、learn knowledge / open the light 等中式表达。
- 常用名词表 COMMON_NOUNS + UNCOUNTABLE，isNoun/pluralOf 助手；analyzeSentence 支持 `be + (冠词)? 名词` 语义检查。
- 新增 `autoFixSentence` 生成【参考修改】：修正大小写、标点、空格、a/an、主谓一致、be+原形→进行时、复数、very like 语序、turn on/off 等；UI 新增 `.sentence-fix/.sf-text/.sf-hint`。

## 最近一轮：设置扩充 / 数学搜索保持 / 跳过按钮（已打包）

- 设置新增两项（均用 `openPickSheet` 选择层）：`accentRow` 英语发音口音（美式/英式，settings.accent: us|uk，`speakOnline` 有道 type=1/2、`speakFallback` en-GB/en-US）；`goalRow` 每日目标（10/15/20/30/50 项，settings.dailyGoal）。
- 数学搜索修复：模块变量 `mathSearchQuery` 保存输入，`renderMathSubject` 初次渲染回填并重新触发搜索，从题目返回后搜索结果不丢。
- 跳过按钮：数学刷题 `#quizJump`（不记成绩直接下一题）；英语背词卡 `#studyJump`（不记成绩下一词）；默写 `#jump`（不记成绩下一题）；语法练题 `#grammarJump`。
- 样式：`.row-value`（设置右侧当前值）、`.sentence-fix/.sf-text/.sf-hint`（上一轮造句参考修改）。

## 改名与新设置（已打包 墨知.apk）

- 全站改名：应用名由「拾词 / Study Pad」改为 **「墨知 / MoZhi」**（`main.js` 顶栏、通知、`index.html`/`shici-site` 标题、`strings.xml` app_name/title_activity_main、`capacitor.config.json` appName、`package.json` description、`HANDOVER.md`/`README-交接.md`）。包名 `com.studypad.app` 未变（避免覆盖安装丢失数据）；APK 文件名改为 `~/workspace/墨知.apk`。
- 新图标：`studypad-app/make-icon.mjs` 重写为「展开书页 + 金色星星」（不指单一学科，以后各科复用），生成所有 mipmap 与 `studypad-app/icon-512.png`。用法：`node make-icon.mjs "$PWD/android/app/src/main"`。
- 设置页新增「界面」组：字体大小 `fontScale`（0.9/1/1.15/1.3，`applyAppearance()` 设 `html` fontSize 16*scale）、主题色 `theme`（green/blue/amber/red，`document.documentElement.dataset.theme`，`style.css` 末尾 `:root[data-theme=...]` 覆盖颜色）；「学习」组新增「背词自动显示释义」`autoReveal`（关闭则背词卡先隐藏释义、点一下显示；`startStudy`/`restoreStudy` 初始 revealed 取反）。启动时调用 `applyAppearance()`。

## 待办 / 可继续的方向

- 用户提过「更多科目」：语文/物理/化学（首页有占位「更多科目」）。
- 英语词库还有 335 个词没有例句（源数据没有）。
- 数学题库可继续扩充（尤其新定义/数学史/趣味类，用户喜欢这类“创造性”题）。
- 数学题 id 按索引生成，后续若要增删/排序需改成稳定 id（或注意只在末尾追加）。

---

## 交接更新（2026-12-15 21:40）

### 重要：软件已改名
- 应用名：**墨知 / MoZhi**（原「拾词 / Study Pad」）。包名仍 `com.studypad.app`（覆盖安装不丢数据）。
- 最新 APK：`~/workspace/墨知.apk`（旧 `拾词.apk` 已弃用；GitHub 上旧的 `拾词.apk` 还在远端，未删）。
- 图标：`studypad-app/make-icon.mjs` → 绿底圆角 + 展开书页 + 金色星；改图标后跑 `node make-icon.mjs "$PWD/android/app/src/main"`。
- 名字出现在：`main.js` 顶栏/通知、`studypad/index.html`、`shici-site/index.html`、`strings.xml`（app_name/title_activity_main）、`capacitor.config.json` appName、`studypad/package.json`。

### 当前功能（在之前基础上新增）
- **设置页**：学习（自动朗读、每日提醒+时间、英语发音美/英、每日目标、背词自动显示释义 `autoReveal`）、界面（字体大小 `fontScale` 0.9/1/1.15/1.3、主题色 `theme` green/blue/amber/red、自定义背景 `bgImage`+`bgOpacity`，`applyAppearance()` 启动时应用；`#bgLayer` 固定底层，`html.has-bg` 下卡片半透明）、数据（导出/导入/清除）。
- **工具**（首页「工具」卡，从 `tools.items` 动态渲染）：`js/tools.js`
  - 函数绘图：canvas 坐标系，输入 `x^2-4` 等实时绘制，最多 5 条函数，拖动/滚轮/双指缩放，`#graphKeys` 符号快捷键（x ^2 ^3 √ π sin( cos( tan( abs( + − × ÷ ( ) ⌫）。
  - 英语造句：目标词（随机/输入/词库查找），本地规则评判（用上目标词、≥4 词、首字母大写、句末标点、空格、中文标点、主谓一致、be+原形、a/an、复数、one of、I 大写、中式表达、缺谓语、A is B 语义），100 分制 + 检查清单 + 参考修改 `autoFixSentence` + 逐词词性 + 句型/时态 + 目标词解析。
- **英语语法复习**：`js/data-grammar.js` 8 个语法点（要点+3 题）；英语科目页 `#grammarEntry` → `renderGrammarList`（单元筛选）→ `renderGrammarTopic` → `renderGrammarQuiz` → `renderGrammarResult`。
- **选择层**（全局）：`openPickSheet(title, options, opts)` / `closePickSheets()` / `openStudyScopeSheet()`，支持单选、多选、`keepOpen` 叠层；已用于：数学难度/题型、试卷配置（章节/题量/难度/范围/单元/题型）、背词设置（范围/要背/每组/顺序）、默写设置（范围/题型/每批）、错题本筛选、语法单元、设置（口音/目标/字号/主题）。
- **错题本**：待攻克 / 已掌握分组，手动「已掌握」「移回待攻克」；`studypad.wrong-done.v1`；`addWrong` 时从已掌握移除。
- **跳过按钮**：数学 `#quizJump`、背词 `#studyJump`、默写 `#jump`、语法 `#grammarJump`（不计成绩）。
- **数学**：`#mathStart` 主操作、难度+题型 pick、搜索词 `mathSearchQuery` 返回后保留、标签筛选、结果页错题带解析、错题复盘 `wrongMode`。
- **首页**分区：今日目标 → 继续上次 → 学习（科目卡）→ 练习 → 工具 → 错题与收藏。
- **学习 Tab**：`.learn-summary` 三格 + 科目卡。
- **精简紧凑样式**：style.css 末尾一大段覆盖（pad 16、字号、圆角、间距变小）。
- **试卷**：真试卷纸面排版（分大题、答题卡、粘性底栏、符号键盘、计时）。

### 构建 / 打包（照旧，务必同步）
```bash
cd ~/workspace
cp studypad/js/*.js studypad-app/www/js/ && cp studypad/css/style.css studypad-app/www/css/ && cp studypad/index.html studypad-app/www/index.html
cd studypad-app && npx --yes @capacitor/cli@6 copy android
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
./android/gradlew -p android assembleDebug -x lint --console=plain
cp android/app/build/outputs/apk/debug/app-debug.apk ~/workspace/墨知.apk   # 注意文件名已改 墨知.apk
```
用户要求：**没说打包就不要打包**。

### Git / GitHub
- 仓库：`https://github.com/ywsbid/shici`，分支 `main`，远程 `origin` 已配置。
- 本地分支已设上游 `origin/main`（`git config branch.main.remote origin` / `merge refs/heads/main`）。
- 直连 `github.com:443` 在容器里不稳定（常超时）；`api.github.com` 通。推送可用 GitHub API 脚本（blobs → trees(base_tree) → commits → PATCH ref）。
- 上次状态：远端 `main` 最新提交是 API 创建的（内容=本地 `42dcf2b`），本地仍 `ahead 1`。远端还有旧的 `拾词.apk` 未删。token 曾在对话里出现，建议用户撤销重发。
- 用户手机上 Git 工具可能报「连接远程仓库失败或超时」——建议换网络或开 App 设置「运行环境 → 网络代理」后推送。

### 其他已知点
- 微信只能发 9 图；整套实机截图在 `/tmp/sp/promo/`（01-home … 20-settings），未做 P 图。
- 图片预览模糊是聊天压缩，原图清晰。

## 更新日志页面 + www 同步（2026-12-15，未打包）

- `studypad/js/main.js` 顶部新增 `CHANGELOG`（v1.1 2026-12-15 / v1.0 2026-12-14），`renderChangelog()` 页面；「我的」页设置卡新增 `#meChangelog`「更新日志」入口；样式 `.changelog-*` 在 style.css 末尾（含 has-bg 半透明）。
- `studypad-app/android/app/build.gradle` 版本号改为 `versionCode 2 / versionName 1.1`。
- **同步**：`studypad/` 已同步到 `studypad-app/www/` 并执行 `cap copy android`（此前 www/安卓 assets 缺「自定义背景」）。下次打包会包含背景与更新日志。
- 核实：英语 504 词无重复（id/英文均唯一）；335 词缺例句、99 词缺音标、28 词缺词性。首页 CTA/说明在 420px 宽度不换行，未改样式。
- `README-交接.md` 已重写为当前准确信息。
- 未执行 Git 提交/推送，未打包 APK。

## 数学题库扩充（2026-12-15，v1.2，未打包）

- `studypad/js/data-math.js` 各章末尾追加 14 题（原有题目顺序未动，id 不变）：新定义 5、数学史 4、趣味 4、应用题 1；全部附分步解析。
  - 新题：对称方程（m=2）、九章算术户高（9.6 尺）、药品降价（20%）、原点抛物线（m=−1）、抛球最高点（20m）、九章算术直田（长多阔 12 步）、反比例矩形面积（k=12）、反比例过点（m=−3）、正方形最小旋转对称角（90°）、钟面分针旋转（6）、墨经圆与弦心距（3）、圆桌桌布（2.6m）、同心圆交切弦长（8）、九章算术圆材直径（26 寸）。
- 题库现共 196 题：选择 77 / 填空 119；标签：应用题 19、几何 17、趣味 12、新定义 10、数学史 6、无标签 132；每章 57/33/19/21/45/21。
- `CHANGELOG` 加 v1.2 条；安卓 `versionCode 3 / versionName 1.2`；README 同步 196 题。

## 功能性改进：试卷未完成自动保存（2026-12-15，v1.3，未打包）

- `store.js` 新增 `studypad.paper-draft.v1`：`loadPaperDraft/savePaperDraft/clearPaperDraft`；导出/导入/清除记录包含它。
- `main.js`：`startPaper` 及作答输入/选项/解题区/草稿文字变化时调用 `persistPaperDraft()`（保存题 id、方向、答案、解题过程、已用时间、配置）；退出考试弹窗改为「作答已自动保存，可在试卷页继续」。
- 试卷配置页顶部出现「继续未完成的试卷」卡片（显示卷名/已答/用时，按钮「继续作答」/「放弃」）；`resumePaperDraft()` 按 id 重建题目并恢复答案、解题区与计时。
- 新建试卷若已有未完成试卷会二次确认并放弃旧存档；交卷后 `clearPaperDraft()`。
- 验证：headless 完成开始→作答→退出→继续→交卷/放弃全流程，草稿键正确增删，恢复后答案与已答数一致，无控制台报错。

## 功能与逻辑增强（2026-12-15，v1.4，未打包）

- 首页：有未完成试卷时显示「继续未完成的试卷」入口（`#resumePaperHome`）。
- 错题本数学：新增「试卷式复盘」按钮（`#wbMathPaper`，整卷 `startPaper`，自动保存可续），保留「直接重练」。
- 学习报告：近 7 天柱子可点击，显示 `#dayDetail`（日期、新学词、默写次数/正确率、数学题数/正确率）。
- 单词详情：新增「加入/移出错题本」「标记已掌握」「移回学习中」（`toWrong/toMastered/toLearning`）。
- 逻辑修复：
  - `clearSaved` 补清 `studypad.study.v1` 和 `studypad.remind-shown`（之前清除记录后首页仍显示「继续上次学」）。
  - `useLibrary` 换词库时补清 wrongDone/papers/drafts/paper-config/study/paper-draft。
  - `exportData` 增加 `settings`（不含体积大的 `bgImage`）；`importData` 合并设置、保留当前背景图、清空过期 study 状态；导入页导入后重应用外观并重排提醒定时器。
  - 试卷计时每 10 秒把已用时写进未完成试卷存档。
  - 每日提醒：`scheduleRemindCheck()` 按设定时间定时触发，启动/设置变更/导入后重排（不再只在首页渲染时检查）。
- 验证：新功能点与逻辑项均通过 headless 实测（含导出导入设置、清除/换库清理、提醒开关、错题复盘、首页续卷入口），无控制台报错。

## 设置内「检查更新」（2026-12-15，v1.5，未打包）

- `version.json`（仓库根目录，随源码推到 GitHub main）：`{ versionCode, versionName, notes[], apkUrl, pageUrl }`。以后发版更新这里的版本/说明，并把新的 `墨知.apk` 推到仓库根目录（同名覆盖）。
- `main.js`：
  - 版本常量 `APP_VERSION_NAME='1.5' / APP_VERSION_CODE=6`（与 build.gradle 保持一致）；安卓端优先读原生 `AndroidTTS.versionName()/versionCode()`。
  - 更新源 `UPDATE_MANIFEST_URLS`：GitHub raw → jsDelivr，8 秒超时依次尝试。
  - 设置页新增「关于」：当前版本、`#updateRow`「检查更新」→ `renderUpdatePage()`、`#logRow` 更新日志。
  - 检查页自动检查，显示检查中/已是最新/发现新版本（版本号+说明+下载按钮）/失败可重试；下载用 `AndroidTTS.openUrl` 调起系统浏览器，网页环境回退 `window.open`。
- `MainActivity.java` 的 `AndroidTTS` 桥新增 `openUrl(url)`、`versionName()`、`versionCode()`；原 TTS 方法未动。
- ⚠️ 该功能依赖 `version.json` 和最新 `墨知.apk` 已在 GitHub 仓库 main 分支；未推送前检查会失败或显示旧版本（远端现有 墨知.apk 是旧构建）。
- 验证：`node --check`；无头浏览器 mock 三种检查结果验证页面与按钮；`./gradlew compileDebugJavaWithJavac` 编译 Java；同步 www/安卓 assets。

## 逻辑修复：背词自动显示释义 + 安卓返回键（2026-12-15，并入 v1.5，未打包）

- 修复 `autoReveal` 逻辑相反：`startStudy/restoreStudy/next/跳过/撤销` 统一用 `app.settings.autoReveal !== false`（默认开=直接显示释义；关=先隐藏，点卡片/按钮显示）；之前条件写成 `=== false` 且切下一词固定隐藏。
- 安卓实体返回键：`MainActivity.onBackPressed()` 调 `window.__mozhiBack()`，返回 `true` 则消费，否则走系统返回。
  - `main.js` 新增 `handleBackAction()`：优先关草稿纸/选择层/答案卡/目标层，其次调 `app.backFn`（`setTop` 传入的返回回调），Tab 根页回首页，首页返回 `false` 退出。
- 验证：headless 测了自动显示开/关、下一词、弹层关闭、子页/Tab/首页返回、首页返回 false；Java 编译通过。

## 视觉与操作手感升级（2026-12-15，并入 v1.5，未打包）

- `style.css` 末尾追加「视觉质感升级」大段：柔和径向渐变背景、卡片统一软阴影（`--shadow-1/2`）、图标徽章渐变、主按钮渐变+高光+投影、进度条渐变柔光、今日目标卡渐变+氛围光、悬浮毛玻璃底部导航（`position:fixed` 胶囊 + 内容底距 92px）、输入框聚焦高亮、弹层背景虚化与上滑动画、Toast 毛玻璃、按压反馈（行/科目卡/选项/chip/按钮）与过渡动效、`prefers-reduced-motion` 降级。
- 背词卡 `.word-card` 改为居中渐变质感卡片（最小高度、圆角 24、柔光装饰、揭示上浮动画）。
- 兼容主题色（全部用 `--accent/--accent-soft` 派生）和自定义背景（`html.has-bg` 半透明覆盖保持）。
- 验证：headless 截图检查首页/学习/背词/背词隐藏态/答题/我的/设置/弹层/蓝色主题；无横向溢出、无控制台报错。

## 打包与推送记录（2026-12-15）

- v1.5 已打包：`~/workspace/墨知.apk`（3.82MB，versionName 1.5 / versionCode 6）。
- 已推送 GitHub `main`：commit `6f8458e`（检查更新、试卷续做、逻辑修复、视觉升级、version.json、新 墨知.apk）。
- 旧 `拾词.apk` 已从仓库删除（本地文件仍在，已被 .gitignore 忽略）。
- 直连 github.com 仍超时，本次用 GitHub API（blobs → trees(base_tree) → commits → PATCH ref）推送；本地 main 与 origin/main 已对齐。

## 错题章节筛选 + 报告单元/章节进度（2026-12-15，v1.6，未打包）

- 错题本：`mathWrongChapter` 模块变量；顶部加 `#wbMathChapterPick`（只在有数学错题时显示），按章节筛选数学待攻克错题；「直接重练」「试卷式复盘」都只作用于当前筛选结果；章节在重练后失效自动回到全部。
- 学习报告：新增「单元掌握」「章节掌握」两段（14 行），英语按单元显示已学/已掌握/百分比，数学按章显示做过/做对过/百分比；样式 `.unit-detail-card/.unit-detail-row/.unit-pct`。
- 细节：`.detail-ph:empty { display:none }`。
- 版本：本地 `APP_VERSION 1.6 / code 7`、`build.gradle 1.6 / 7`、更新日志加 v1.6；**`version.json` 仍保持 1.5**（远端 APK 还是 v1.5，等打包 v1.6 时一起更新推送，避免检查更新误导）。
- 验证：headless 测了报告 14 行与章节数据、错题本两章筛选后数量/按钮文案、直接重练题数、无横向溢出、无报错；截图确认排版。www/安卓 assets 已同步。

## 字体缩放修复 + 语法题扩充 + 随机题目工具（2026-12-15，v1.6，未打包）

- **字体大小修复**：原 `applyAppearance()` 只改 `html fontSize`，而样式全是固定 px 所以无效。改为 `document.documentElement.style.zoom = String(scale)`，实测 1.15/1.3 整页缩放正常、无横向溢出（420 宽）。
- **语法题扩充**：`data-grammar.js` 8 个语法点各加 4 题，3→7 题/点，共 24→56 题；重写为 JSON 格式导出（`export const grammarTopics = [...]`）。
- **随机题目工具**（`tools.js`）：
  - `TOOLS` 新增 `{ id:'random', name:'随机题目' }`（首页工具卡自动出现）。
  - `renderRandomTool()`：学科 chips（全部/英语/数学）+「随机出一题」+ 题型列表；`RANDOM_TASKS` 注册表可继续加学科/题型。
  - 已接入：英语造句（复用 `renderSentenceTool({fromRandom:true})`，返回回到随机题目页）、语法单选（`renderRandomGrammarQuestion()` 从 56 题随机抽，答题+解析+再来一题）、数学题库随机（主注入 `api.startRandomMath`，从 196 题随机抽一题走原刷题页）。
  - `mountTools` 返回 `renderRandomTool`；main 传入 `startRandomMath`。
- 版本沿用 1.6/code 7；`version.json` 仍 1.5（远端 APK 是 v1.5，打包 v1.6 时再一起更新推送）。
- 验证：headless 测了字号切换保存与 zoom、随机题目各入口与返回、语法随机答题/再来一题、数学随机题返回随机页、语法列表 7 题、无报错；www/安卓 assets 已同步。

## 英语词库扩充基础词（2026-12-15，v1.6，未打包）

- 新增 `studypad/js/data-basic.js`：`unitsBasic = [{ unit: 9, title: 'Basic Words', words: [...] }]`，273 个基础常用词，全部含音标/词性/释义/例句（如 mother、friend、breakfast、weather、happy、because、between 等）；与现有 504 词去重后（put/live 被全局去重过滤）总词库 **777 词**（8 个课本单元 + Unit 9 基础词）。
- `data-part4.js` 引入 `unitsBasic` 并拼到 `all` 最后；现有单元 id 不变（u1-0…不变），`studypad.libid` 保持 `renjiao-9a-2024-v1` 不动，旧进度不丢。
- 造句/默写/背词/搜索/词库统计都会自动包含新词。
- 更新日志 v1.6 加词库条目；shici-site 文案与 README 改为「504 词 + 基础词汇 273 词」。
- 验证：词库 9 单元 777 词、id/en 均唯一、Unit 9 无缺例句；headless 测单元列表 9 个、Unit 9 单词列表与造句查词。
- 顺带修复造句语义误判：新增基础词后「My mother is a teacher.」会被误判 A is B 不成立；现在表语前有限定词（a/an/the/my…）时跳过该语义否定，缺限定词仍正常提示。

## 统一「按钮 → 底部选择层」（2026-12-15，并入 v1.6，未打包）

- 首页每日目标 `openGoalPicker`：由旧 chips 弹层改为 `openPickSheet` 列表（10/15/20/30/50 项 + 描述）。
- 设置「提醒时间」：`<input type=time>` 改为 `#remindTimeRow` 按钮，点开 `openPickSheet` 选择 06:00–23:30 每半小时 + 00:00（37 项，当前时间置顶兜底）。
- 自定义背景：`#bgPresets` chips 改为 `#bgPresetPick` 选择按钮，弹出「无背景 / 预设 1–6」，`onClose` 后刷新预览与标签（相册图片显示「相册图片」）。
- 随机题目：学科 chips + 题型列表改为 `#randomSubjectPick` / `#randomTypePick` 两个选择按钮（`api.openPickSheet` 由 main 注入），保留随机出题按钮；切换学科时自动重置不匹配的题型过滤。
- 验证：headless 点击验证目标/提醒时间/背景预设/随机题目学科题型选择与返回，无报错；截图确认排版。

## 科目页单元/章节收进「年级」按钮（2026-12-15，并入 v1.6，未打包）

- 英语科目页：去掉平铺的 `#unitList` 行，改为 `#unitSection` 内「年级」`pick-btn #enUnitPick`（值：九年级上册 · 选择单元）；点击 `openPickSheet('九年级上册 · 选择单元', ...)` 列出 9 个单元（类型/词数/已学进度），选中 `renderWordList(u)`。搜索仍隐藏/恢复 `#unitSection`。
- 数学科目页：去掉平铺的 `#mathChapters`，改为「年级」`#mathChapterPick`（值动态显示 `九年级上册 · N 题`，随难度/题型筛选更新）；点开 `openPickSheet('九年级上册 · 选择章节', ...)` 列出 6 章（题数/做对数/当前题型），选中走 `startMathQuiz(qs, '第 X 章 · 难度')`；搜索隐藏/恢复 `#unitSection`。
- 验证：headless 测英语 9 单元选择→Unit 9（273 词）、返回、搜索隐藏恢复；数学 6 章选择→第 25 章刷题、返回、搜索隐藏恢复；无报错，截图确认排版。

## 返回路径修复（2026-12-15，并入 v1.6，未打包）

- 统一“从哪进回哪”：
  - `renderSettings(backTo)`：首页设置按钮传入 `renderHome`，我的页用默认 `renderMe`；设置内选择层 onClose、清除记录后都保留 backTo。
  - 设置子页 `renderExport/renderImport/renderBackgroundPicker/renderUpdatePage(settingsBack)`、`renderChangelog(backTo)` 全部沿用进入链，返回/保存/导入后回原设置页，再返回回到进入设置前的页面。
  - `renderStudySetup(initialSource, backTo, initialUnit)` / `renderDictateSetup(...)`：返回默认仍科目页；收藏夹 `favStudy/favDict` 传 `renderFavBook(backTo)`；错题本 `wbEnStart` 传 `renderWrongBook(backTo)`；首页 `quickDict` 传 `renderHome`；开始学习/默写后返回 setup 时保留 backTo 与所选单元。
  - `renderWordDetail(w, unit, backTo)`：默认回词表；搜索结果进入传 `renderSubject`，并新增 `enSearchQuery` 保留搜索词，返回仍是搜索结果。
  - 试卷：`paper.backTo` 透传（错题本“试卷式复盘”）；考试退出、结果页返回/再来一套/只重做错题都回原入口；历史回看仍回试卷页。
- 验证：headless 测首页→设置/默写、我的→设置、我的→收藏夹→背词设置、首页→错题本→英语默写设置/数学试卷复盘→退出/交卷、英语搜索→单词详情、单元选择→学习→返回保留 Unit 2、设置→背景→设置→首页，全部符合预期，无报错。

## v1.6 打包与推送（2026-12-15）

- 版本：`versionName 1.6 / versionCode 7`；`version.json` 已更新为 1.6（notes 汇总本轮功能），检查更新在 v1.5 设备上会提示新版。
- 本地版本常量 `APP_VERSION_NAME 1.6 / APP_VERSION_CODE 7`、`build.gradle`、`version.json` 一致。
- 已同步 `www/` 与安卓 assets 并打包到 `~/workspace/墨知.apk`。

## 通用题目生成器 + 数学配图（2026-12-15，v1.7，未打包）

- 新增 `studypad/js/figures.js`：SVG 配图模块（220x150，currentColor）：`figParabola/figHyperbola/figPointRotation/figCircleChord/figInscribedAngle/figDiameterTriangle/figTangent/figSector/figRegularPolygon/figLineCircle`。
- 新增 `studypad/js/question-gen.js`：通用题目生成器，`generatorRegistry`（按学科注册模板，`registerQuestionGenerator`）、`createRng(seed)`、`generateQuestions({subject,count,seed,level,tags})`、`generateMathQuestions()`；内置 14 个数学模板（二次方程求根/判别式/已知根、二次函数对称轴/顶点/最值、反比例函数求 k/求值、垂径、圆周角、切线、旋转坐标、直线与圆位置、正多边形中心角），生成 choice/fill + 解析 + 程序配图，id 为 `gen-<subject>-<tpl>-<hash>`。
- App 接入：数学科目页「练习」卡新增 `#mathGen`“随机出题”（5/10/15 题选择层）→ `startGeneratedMathQuiz()`；`startMathQuiz` 支持 `generated`；生成题不写入进度/错题/收藏（`applyMathOutcome` 只 `markMathDone`），答案卡隐藏收藏星；结果页“再出一组新题”、错题重试从当前生成列表取题。随机题目工具数学新增「自动出题」任务（`api.startRandomMathGenerated`，5 题）。
- 旧题库补图：用同一套 figures.js 给 data-math.js 中 70 道旧题注入 SVG（ch26 21、ch27 7、ch28 6、ch29 26、ch30 10），196 题中 87 题带图；已有图不覆盖，题干/选项/答案/解析不变（完整性校验通过）。
- 版本：本地 `APP_VERSION 1.7 / code 8`、`build.gradle 1.7 / 8`；`version.json` 保持 1.6（待打包 v1.7 时更新）。
- 验证：生成器 5 组 seed 各 14 题（选择/填空/配图/选项唯一性）通过；headless 测数学随机出题 10 题→答题→结果→再出一组、进度/错题隔离、随机题目自动出题、旧题配图渲染，无报错；截图确认配图清晰。

## v1.7 打包与推送（2026-12-15）

- 版本：`versionName 1.7 / versionCode 8`；`version.json` 已更新为 1.7（含本轮生成器与配图说明），本地 `APP_VERSION` / `build.gradle` / `version.json` 一致。
- 已同步 `www/` 与安卓 assets，打包到 `~/workspace/墨知.apk`（3.88MB）。
- 新增文件：`studypad/js/figures.js`、`studypad/js/question-gen.js`。

## 配图数据增强（2026-12-15，v1.8，未打包）

- `figures.js` 升级：
  - 坐标平面 `plane()` 按 x/y 各自的 nice step 画网格、轴刻度与数字（跳过 0，标 O），不再只有两条裸坐标轴。
  - `figHyperbola(k,{point})`：标注已知点 (x,y) 与虚线引导；`figPointRotation` 标注 A(x,y)（不标答案 A′ 坐标）；`figCircleChord({r,chord})` 标 OA=r、AB=弦长（不标答案 d）；`figTangent({leg,r})` 标 PA、OA；`figInscribedAngle({inscribed})` 标已知圆周角；`figLineCircle({relation,r,d})` 标 d、r 并画交点；`figRegularPolygon` 画两条半径与中心角弧（不泄露数值）。
  - 修正 `figInscribedAngle` 的 A/B/C 位置（A、B 在下半圆，C 在顶部）。
- `question-gen.js` 各模板传入已知数据给配图（反比例求 k 传已知点，垂径/切线/圆周角/直线与圆传已知量）。
- 题库中由脚本生成的 70 题配图全部用新 figures.js 重新生成（保留原有 17 题专用图），仍为 196 题 / 87 题带图。
- 版本：本地 `APP_VERSION 1.8 / code 9`、`build.gradle 1.8 / 9`；`version.json` 仍保持 1.7（待打包 v1.8 时更新）。
- 验证：node 校验生成器与题库结构；headless 渲染 6 张样例配图检查刻度数字/标注清晰、无重叠；生成题与题库配图均正常。

## 草稿纸便利性增强（2026-12-15，并入 v1.8，未打包）

- 草稿纸顶栏下新增可折叠「题目」参考区（`details#draftRef`）：显示题干（prettyMath）与配图（有 fig 时），可展开/收起；刷题页与试卷页打开草稿纸时传入 `stem`/`fig`。
- 手写工具条新增「↶ 撤销」（`#draftUndo`，按笔迹栈出栈重绘，无笔迹时禁用）；画笔/橡皮/清空不变。
- 桌面键盘：Esc 关闭草稿纸、Ctrl/Cmd+Z 撤销；关闭时移除监听。
- 修复：草稿纸打开时刷题页 `onKey` 不再响应 A-D/Enter（之前会误答后面的题）；应用题草稿纸现在也会载入已保存的手写笔迹（之前 `getText` 会跳过 loadDrafts）；画布未初始化时指针事件不再报错。
- 验证：headless 测开草稿→参考区题目+图→手写 2 笔→撤销→按键不误答→Esc 关闭→重开恢复笔迹与撤销状态→折叠参考区→关闭后正常答题，无报错；截图确认排版。

## 错题本「已掌握」修复（2026-12-15，并入 v1.8，未打包）

- 修复崩溃：`renderWrongBook` 在 `wrongBookFilter === 'en'`（只看英语）时数学列表 `#wbMathList` 不存在，但 `mathQs.length > 0` 仍执行 `list.after(tip)` 抛 TypeError，导致切换筛选/点「已掌握」后页面不刷新。改为判空。
- 「已掌握」列表跟随筛选：`wrongBookFilter` 只看英语/数学时只显示对应科目；`mathWrongChapter` 章节筛选同时作用于数学已掌握列表；空状态给出“当前筛选下没有已掌握的错题”。
- 章节筛选不再在最后一道待攻克错题被归档后自动重置：章节列表取待攻克 ∪ 已掌握的章节并集，选项描述改为「待攻克 X 题 · 已掌握 Y 题」。
- 验证：headless 测只看英语→已掌握操作/移回待攻克、只看数学→第 25 章→标记已掌握→章节筛选保留且已掌握只显示第 25 章，无报错。

## 又一批 bug 修复（2026-12-15，并入 v1.8，未打包）

- 错题本顶部统计（待攻克/已掌握）改为跟随当前科目/章节筛选，避免“只看英语却显示总数”的错觉。
- 背词/默写设置：选择「全部单元（九年级上册）」开始后返回设置，之前会退回 Unit 1；现在 `renderStudySetup/renderDictateSetup` 识别 `grade` 来源并在返回时保留。
- 错题本「试卷式复盘」若已有未完成试卷，会先确认是否放弃，避免静默覆盖存档（与试卷页新建试卷一致）。
- 验证：headless 测错题本各筛选下统计/列表一致、背词与默写选择全部单元→开始→返回保持全部单元、字号 1.3 下草稿纸手写正常，无报错。

## 软件介绍页「关于墨知」（2026-12-15，并入 v1.8，未打包）

- 设置 → 关于新增 `#aboutRow`「软件介绍」，指向 `renderAbout(settingsBack)`（返回沿用设置页的 backTo 链）。
- 页面内容：品牌头图卡（墨知 MoZhi / 口号 / 无登录无广告数据存本机标签 / 版本号）、这是什么、内容规模（动态取 777 词 / 9 单元 / 196 题 / 56 语法题）、功能一览（英/数/试卷/工具/报告/设置）、内部系统（科目与题库 / 通用题目生成器 / 学习与判分 / 数据与备份 / 界面系统 / 更新检查）、使用小提示、页脚。
- 动态数据：`getGenerators('math')` 模板数 14、题库带图数 87 等均从当前数据计算。
- 验证：设置→软件介绍打开正常，统计/系统说明数字动态正确，无横向溢出、无报错；首页→设置→软件介绍→返回设置→返回首页链路正常；截图检查排版。

## 英语造句分析引擎重构（2026-12-15，并入 v1.8，未打包）

- 新增 `studypad/js/sentence-check.js`：独立本地规则引擎，`analyzeSentence(sentence, word, words)` / `autoFixSentence(...)` / `posTip` / `patternFor`；tools.js 改为调用模块，删除内联分析代码。
- 规则按权重排序：语法/语义优先，格式最后；问题带类别（语法/语义/结构/搭配/格式）与权重；分数 100 起扣权重。
  - 新增：反身代词作主语（herself is ... → 主语用 she）；people/children 等复数名词与 is/was 单复数不一致；复数主语 + 单数 be（People is → are）；单数主语 + 复数表语（She is students）；句首宾格代词作主语（Me/Him/Her...）；介词后主格用宾格（with she → with her）；be 动词多余（I am agree → I agree）；There have；a/an + 复数名词；by foot / discuss about。
  - 格式类（少写大写、句末标点、中文标点、空格、重复词）降权为 warn；3 词句子从“错误：句子太短”调整为“内容偏短”提示。
- 参考修改增强：反身代词改主格、people 单复数、主格/宾格、并列主语 Me and my friend → My friend and I、There have → There is/are、a people → a person、She is students → She is a student、I am agree → I agree 等；「herself is people」→「She is a person.」。
- 造句 UI：问题标题前显示类别标签（`.sc-cat`），参考修改提示改为“句意仍需自己确认”。
- 目标词为反身代词时，`posTip` 给出专门用法提示与参考句。
- 验证：node 用例覆盖 15+ 句（含原截图 herself is people、People is friendly、Me and my friend、I am agree、There have 等），headless 实测造句页得分 34、问题按语法→格式排序、参考修改 She is a person.，无报错。
- 说明：本地规则已覆盖常见中学语法错误；更开放的语义判断仍需联网 AI（需 API/服务端支持，本次未接入）。

## v1.8 打包与推送（2026-12-15）

- 版本：`versionName 1.8 / versionCode 9`；`version.json` 更新为 1.8（说明覆盖配图、草稿纸、错题本、软件介绍、造句引擎等）。
- 已同步 `www/` 与安卓 assets，打包到 `~/workspace/墨知.apk`（3.90MB）。
- 新增文件：`studypad/js/sentence-check.js`。

## 开发工具链补强（2026-12-16，不改 App 功能，未打包/未推送）

- 新增 `~/workspace/AGENTS.md`：项目结构、开发命令、数据不变量、发布流程、交互约定与已知坑。
- `studypad/` 新增可重复自动化测试：
  - `tests/logic.test.mjs`（node --test）：版本号四处一致、英语 777 词/数学 196 题/87 图/语法 56 题数据完整性、题目生成器 14 模板、配图刻度/标注、造句分析 15+ 用例、模块引用完整性。
  - `tests/e2e.mjs`（playwright-core + 系统 Chrome）：自动起服务，覆盖 Tab、设置→关于→返回、造句、随机出题隔离、草稿纸、错题本筛选、试卷自动保存/续做/交卷，并断言无控制台错误。
  - `scripts/sync.mjs`：`npm run sync` = 复制 js/css/html 到 www + `cap copy android`。
- `package.json` 增加脚本：`npm test` / `npm run test:unit` / `test:e2e` / `check` / `sync`；devDependency `playwright-core@^1.48.2`；`version` 改为 `1.8.0`。
- `index.html` 加内联 SVG favicon，消除浏览器 favicon 404。
- `studypad/node_modules/` 加入 `.gitignore`。
- 验证：`npm run sync`、`npm test` 全过（8 项单测 + 8 步 E2E，约 15s）。
