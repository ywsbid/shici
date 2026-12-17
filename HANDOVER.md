# 墨知（MoZhi）· 交接文档

> 新会话先读本文件，再读 `AGENTS.md` 与 `studypad/content/README.md`。最后更新：2026-12-17。

## 一、当前状态

- 应用：**墨知 / MoZhi**，纯静态前端 + Capacitor 6 安卓壳；包名 `com.studypad.app`，覆盖安装保留数据。
- 版本：**2.19 / versionCode 18**（`studypad/js/main.js` 的 `APP_VERSION_NAME/CODE`、`studypad-app/android/app/build.gradle`、`version.json`、`CHANGELOG` 首条、`package.json` 一致，单测检查）。
- 源码：`studypad/`（**改这里**）；安卓壳：`studypad-app/`（`www/` 与 `android/app/src/main/assets/public` 只由 `npm run sync` 生成，不手改）。
- APK：`~/workspace/墨知.apk`（2.19 已构建过；之后 main 又有未打包改动，见下）。
- GitHub：`ywsbid/shici`，分支 `main`。
- **2.19 之后 main 分支新增但尚未重新打包的改动**：
  - 四科做题入口筛选（英语按状态练；数学/化学/语法 没做过/做过/错题/做对过/收藏）
  - 做题页面交互优化（选中/正确答案标签、答完自动滚动到反馈、底部悬浮下一题、A-D / 1-4 / 回车快捷键、输入自动聚焦、化学 Ctrl+Enter）
  - 默认优先新题：数学章节/随机、化学单元/综合、语法练习、英语背词顺序都先出新题，再做旧题/复习
  - 页面布局整理：化学科目主页不再平铺整单元题目，改为独立「按题号/状态挑题」页面；语法点详情页同理，题目列表单独一页
  - 语法答题开始记录每题进度（用于状态筛选）；英语造句记录与学习报告统计；随机题目增加化学随机/化学简答
- 内容规模（`content/manifest.json` 为准）：
  - 英语：9 单元 **777 词**（课本 8 单元 + Basic Words 273）
  - 数学：6 章 **239 题**（带图 96）+ 压轴例题 **19 道** + 自动出题 **51 个模板 / 11 个入口**
  - 英语语法：8 个语法点 **88 题**
  - 化学：7 单元 87 条知识点 + **40 题**（24 选择 + 16 简答/实验/计算 card）
  - 语文资料 **43 条**（古诗文 22 / 名著 5 / 文言实词虚词 6 / 现代文阅读 4 / 写作语言 3 / 易错字词成语 3）
  - 物理资料 **30 条**（热学 5 / 电学 9 / 电与磁 4 / 实验专题 8 / 公式速查 4）
  - 历史、道法：仅规划占位，未开放；语文/物理为只读资料速查，不写进度

## 二、目录与模块

| 路径 | 作用 |
|---|---|
| `studypad/js/main.js` | 页面与路由、各科科目页、做题交互、筛选、错题本、试卷、草稿纸、设置、学习报告、软件介绍（约 7500 行，改前先 grep/读相关段） |
| `studypad/js/store.js` | localStorage 读写、导出导入、各记录 key（含 `studypad.sentence.v1`） |
| `studypad/js/tools.js` | 工具页 UI：随机题目、函数绘图、英语造句、化学反应用等 |
| `studypad/js/sentence-check.js` | 英语造句分析引擎（纯函数） |
| `studypad/js/word-problem.js` | 数学应用题答案解析与判断引擎（单位/百分数/中文数字/分数/多小问/合理值） |
| `studypad/js/chem-check.js` / `chem-keypoints.js` | 化学简答自动判断引擎与要点数据 |
| `studypad/js/chem-reactor.js` | 化学式解析、方程式配平、反应知识库 |
| `studypad/js/pron-check.js` / `pron-audio.js` | 英语发音跟读评分与音频分析 |
| `studypad/js/question-gen.js` | 通用题目生成器（数学 51 模板，11 个预设） |
| `studypad/js/figures.js` | SVG 配图模块 |
| `studypad/js/data-arts.js` | 语文/物理资料数据（id 前缀 `cn-` / `ph-`） |
| `studypad/js/data-chemistry.js` | 化学单元、知识点、题库 |
| `studypad/js/data-part1..4.js`、`data-basic.js` | 英语原始词表，汇总 `/ 去重生成 units，id `u{unit}-{index}` |
| `studypad/js/data-math.js`、`data-grammar.js` | 数学原始题库（id `m{chapter}-q{index}`）、语法原始题库（id `g{topic}-q{index}`） |
| `studypad/js/data-*-extra.js` | 由 `content/*.json` 自动生成，**勿手改** |
| `studypad/content/` | 加题入口：`math-questions.json`、`grammar-questions.json`、`words.json`、`manifest.json`、`README.md` |
| `studypad/scripts/build-content.mjs` / `content-lib.mjs` | 校验 JSON、追加生成 extra、更新 manifest |
| `studypad/scripts/sync.mjs` | `npm run sync` 复制到安卓工程并执行 `cap copy android` |
| `studypad/tests/logic.test.mjs` | Node 单测（当前 24 项） |
| `studypad/tests/e2e.mjs` | Playwright 无头 E2E（当前 12 步） |
| `studypad-app/` | Capacitor 6 安卓工程 |
| `version.json` | 根目录更新清单（检查更新读取） |
| `AGENTS.md` | 项目规则，新会话必读 |
| `scripts/push-github.py` | GitHub API 推送脚本（直连 github 常超时） |
| `README-交接.md` | 简要构建说明 |

## 三、数据结构与不变量

- `studypad.libid` = `renjiao-9a-2024-v1`，**不能改**，否则清空用户数据。
- ID 规则：英语 `u{unit}-{index}`、数学 `m{chapter}-q{index}`、语法 `g{topic}-q{index}`、化学 `c{unit}-q{index}`、语文 `cn-*`、物理 `ph-*`。**只能末尾追加，不能重排或插入已有位置**，否则用户进度错位。
- 加题/加词必须走：改 `studypad/content/*.json` → `npm run content:build` → `npm test`；不要直接改 `js/data-*-extra.js` 或 `content/manifest.json`。`content:check` 只校验不写。
- 题库总数由 `content/manifest.json` 固定，单测用它核对；改 JSON 后忘了 build 单测会挂。
- localStorage：`studypad.progress.v2`、`favorites.v1`、`wrong.v1`、`wrong-done.v1`、`daily.v2`、`settings.v1`、`study.v1`、`papers.v1`、`drafts.v1`、`paper-config.v1`、`paper-draft.v1`、`pron.v1`、`focus.v1`、`sentence.v1`、`libid`。
- 生成题 `generated:true`（id 前缀 `gen-math-`）不写进度/错题/收藏，只计今日数学。
- 化学/数学/语法/英语做题入口的「优先新题」逻辑不要改回按原顺序：默认先出没做过的，状态筛选显式选择时再按选择范围出题。

## 四、做题模式与交互约定（当前实现）

- 统一答题反馈：正确项显示「正确答案」标签，错选项显示「你的选择」；反馈显示正确答案全文和解析。
- 答完自动滚动到 `.quiz-feedback`；「下一题」使用 `.quiz-next-wrap` 悬浮底部；题目列表页用普通流式 `.list-start-wrap`，避免悬浮按钮遮挡题目。
- 键盘：选择题 A-D / 1-4 选择，答完回车下一题；草稿纸打开时不触发。
- 化学简答：Ctrl/Cmd+Enter 检查；答错可再改或「我答对了」；数学填空回车提交。
- 状态筛选：
  - 英语科目页：按状态练（没学过/学习中/已掌握/错题/收藏），点一下直接开始对应词表
  - 数学科目页：筛选面板在开始刷题之前；支持状态 + 难度 + 题型 + 搜索联动
  - 化学：科目主页点「按题号 / 状态挑题」进独立页筛选；主页只保留入口与概览
  - 语法：列表与语法点详情可筛状态；语法点详情点「按题号挑题」进独立页
- 返回始终「从哪进回哪」：`setTop(title, sub, backTo)`；子页不要写死返回。

## 五、开发命令（在 `~/workspace/studypad`）

- 环境：Node 20+（当前 v20.20.2）、Python 3.12 + Pillow、ImageMagick、Java 17、Android SDK、Chrome `/opt/chrome/chrome-linux-arm64/chrome`。
- 起本地服务：`node server.mjs`（http://localhost:5180；PRoot 下进程可能被终止，需要重启）。
- 用户规则：**默认改完不自动跑测试/打包**；只有在用户明确要求验证、或打包/发布前才跑。
  - `npm test`：`node --check` → ESLint → 单测 → Playwright E2E
  - 单跑：`npm run check` / `npm run lint` / `npm run test:unit` / `npm run test:e2e` / `npm run content:check`
- 同步：`npm run sync`（改了 `studypad/` 不同步，APK 仍是旧前端）
- `content:build` 后记得同步跑单测核对 manifest。

## 六、版本号与发布

版本号按内容量：
- 补丁位 `x.y.z`：零散小修、文案/样式微调、少量 bug 修复
- 次位 `x.y+1`：新增完整功能模块、成批明显改动、一次较大体验改版
- 主位 `x+1.0`：大改版或数据结构不兼容

发布时同步修改：`js/main.js` 的 `APP_VERSION_NAME/CODE` 与 `CHANGELOG` 首条、`studypad-app/android/app/build.gradle`、`version.json`、`studypad/package.json` 与 `package-lock.json`。

打包（用户明确说打包再做）：

```bash
cd ~/workspace/studypad && npm run sync
cd ~/workspace/studypad-app
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
./android/gradlew -p android assembleDebug -x lint --console=plain
cp android/app/build/outputs/apk/debug/app-debug.apk ~/workspace/墨知.apk
/root/android/sdk/build-tools/35.0.0/aapt dump badging ~/workspace/墨知.apk | head -1
```

推送 GitHub（直连常超时）：

```bash
cd ~/workspace
git add -A
git commit -m "..."
python3 scripts/push-github.py
```

不要提交 `downloads/`、`node_modules/`、构建中间产物、无关截图、凭据。

## 七、已知坑

- `npm run sync` 可能出现 Capacitor 匿名统计交互提示，选 `n` 即可。
- 改了 `studypad/` 必须 sync 才会进 APK。
- 直连 github.com 不稳定；用 `scripts/push-github.py`。
- E2E 偶然出现选项 `element is not stable` 超时，重跑即可；频繁出现再查动画/滚动。
- 新会话先读 `AGENTS.md`、本文件、`content/README.md`；历史看 `git log`。
- 用户偏好：中文、直白、省 token、不用 emoji；多选项统一底部选择层；视觉改动兼容四套主题和 `html.has-bg`，不要用 `color-mix()`。
- 多步骤任务优先拆子代理并行；规范见全局技能 `subagent-delegation`。
