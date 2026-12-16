# 墨知（MoZhi）项目规则

纯静态前端 + Capacitor 6 安卓壳的学习 App：英语（人教 2024 九上，9 单元 777 词）+ 数学（6 章 196 题）+ 英语语法（8 点 56 题）。数据全部存本机 localStorage。

## 目录与模块
- `studypad/`：前端源码（**改这里**）
  - `js/main.js`：页面、路由、设置、错题本、试卷、草稿纸等（较大，改前先 grep/读相关段）
  - `js/store.js`：localStorage 读写与导出导入
  - `js/tools.js`：工具页 UI（函数绘图、英语造句、随机题目）
  - `js/sentence-check.js`：英语造句分析引擎（纯函数，可单测）
  - `js/question-gen.js`：通用题目生成器（按学科注册模板，14 个数学模板）
  - `js/figures.js`：SVG 配图模块（坐标刻度、圆、抛物线等）
  - `js/data-part1..4.js`、`data-basic.js`、`data-math.js`、`data-grammar.js`：题库数据
  - `tests/logic.test.mjs`（单测）、`tests/e2e.mjs`（Playwright 无头回归）、`scripts/sync.mjs`
- `studypad-app/`：安卓壳（`www/`、`android/` 均由脚本同步，不手改）
- `version.json`：App 内「检查更新」读取的清单（在仓库根目录）
- `HANDOVER.md` / `README-交接.md`：详细交接

## 开发命令（在 `~/workspace/studypad` 下）
- 起本地服务：`node server.mjs`（http://localhost:5180）
- 改完代码**必须**跑：`npm test`（顺序：数据/逻辑单测 → Playwright 无头 E2E，约 15 秒）
  - 只跑单测：`npm run test:unit`；只跑 E2E：`npm run test:e2e`
  - 语法检查：`npm run check`
- 同步到安卓工程（不打包）：`npm run sync`

## 数据 / 逻辑不变量
- 英语词库 id 为 `u{unit}-{index}`，数学题 id 为 `m{chapter}-q{index}`（按索引）：**只能追加到末尾，不要调整已有顺序**；否则用户进度错位。
- `studypad.libid` 保持 `renjiao-9a-2024-v1`，改了会清空用户数据。
- `APP_VERSION_NAME/CODE`（main.js）、`build.gradle`、`version.json`、`CHANGELOG` 首条必须一致（单测会检查）。
- 数学题库不能混入物理/化学等跨学科内容；自编题答案必须正确。
- 生成题（`generated:true`）不写入进度/错题/收藏，只计今日数学。

## 打包 / 发布（用户明确说打包再打包）
```bash
cd ~/workspace/studypad && npm run sync
cd ../studypad-app
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
./android/gradlew -p android assembleDebug -x lint --console=plain
cp android/app/build/outputs/apk/debug/app-debug.apk ~/workspace/墨知.apk
```
- 发版时同步改 `version.json` 的 versionCode/versionName/notes，并推 GitHub `main`（直连 github 常超时，可用 GitHub API：blobs → trees(base_tree) → commits → PATCH ref）。
- 没说打包就不要打包；小改动攒着。

## 交互 / 风格约定
- 用户偏好：中文、直白、省 token、不用 emoji。
- 多选项统一「按钮 → 底部选择层」（`openPickSheet`）。
- 返回遵循“从哪进回哪”（`setTop(title, sub, backTo)` / `app.backFn`）。
- 视觉变量在 `css/style.css` 的 `:root`，末尾有主题色、自定义背景、紧凑样式覆盖；改动注意兼容 `html.has-bg` 和四套主题色。
- 草稿纸 `openDraftPad`：可折叠看题、手写撤销、Esc 关闭、草稿存 `studypad.drafts.v1`。
- 错题本：待攻克=`wrong`，已掌握=`wrong-done`，筛选与统计保持一致。

## 已知坑
- 改了 `studypad/` 不同步 `www/`，APK 仍是旧前端；用 `npm run sync`。
- 容器直连 github.com 不稳；api.github.com 可用。
- PRoot 下本地 server 进程可能被杀，用 `node server.mjs` 重新起。
- 无头 Chrome：`/opt/chrome/chrome-linux-arm64/chrome`（E2E 已配置）。
- 更多细节与历史记录看 `HANDOVER.md`（新会话先读文末交接更新）和项目记忆 `shici-project`。
