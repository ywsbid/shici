# 墨知（MoZhi）· 交接说明

学习软件「墨知」：英语（人教版 2024 九年级上册 8 单元 504 词 + 基础词汇 273 词）+ 数学（同册 6 章 196 题）。
纯静态前端 + Capacitor 6 安卓壳，数据保存在本机 localStorage，不上传。

## 目录

| 路径 | 作用 |
|---|---|
| `studypad/` | 前端源码（改这里）：`index.html`、`css/style.css`、`js/main.js`、`js/store.js`、`js/tools.js`、`js/data-part1..4.js`、`js/data-basic.js`、`js/data-math.js`、`js/figures.js`、`js/question-gen.js`、`js/sentence-check.js`、`js/data-grammar.js`、`server.mjs` |
| `studypad-app/` | Capacitor 6 安卓壳；`www/` 是前端副本，`android/` 是原生工程 |
| `墨知.apk` | 构建好的安装包（发用户用这个） |
| `HANDOVER.md` | 完整交接文档（当前状态、架构、命令、发布、待办；**先读这个**） |
| `scripts/push-github.py` | GitHub API 推送脚本（直连 git 常超时时使用） |
| `shici-site/` | 早期下载页（页面里的 `shici.apk` 是旧版，未再维护） |

## 功能概览

- 首页：今日目标、继续上次、学习科目卡、练习（刷数学题/默写/试卷）、工具（随机题目、函数绘图、英语造句）、错题与收藏。
- 英语：背单词、默写、收藏、错题本、语法复习（8 个语法点 56 题）、造句工具。
- 数学：选择/填空/应用题/几何（内联 SVG 图），难度与题型筛选、草稿纸、错题复盘。
- 试卷模式：数学卷 / 英语卷，真试卷纸面排版、计时、答题卡、历史回看；未完成试卷自动保存可继续。
- 设置：自动朗读、每日提醒、口音、每日目标、字体大小、主题色、自定义背景、背词自动显示释义、导出/导入/清除。
- 「我的」页含更新日志（`main.js` 的 `CHANGELOG` + `renderChangelog`）；设置页「关于」含当前版本、检查更新、更新日志入口。

## 本地运行

```bash
cd ~/workspace/studypad
node server.mjs        # http://localhost:5180
```

## 构建 / 打包

```bash
cd ~/workspace
cp studypad/js/*.js studypad-app/www/js/
cp studypad/css/style.css studypad-app/www/css/
cp studypad/index.html studypad-app/www/index.html
cd studypad-app && npx --yes @capacitor/cli@6 copy android
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
./android/gradlew -p android assembleDebug -x lint --console=plain
cp android/app/build/outputs/apk/debug/app-debug.apk ~/workspace/墨知.apk
```

注意：
- 不执行 `cap copy android` 的话 APK 里仍是旧前端。
- 包名 `com.studypad.app`，版本 `versionName 2.1 / versionCode 13`（见 `android/app/build.gradle`）。
- 用户要求：没说打包就不要打包。

## 发版 / 检查更新

- 设置 → 关于 → 「检查更新」读取仓库 main 分支的 `version.json`：
  `{ versionCode, versionName, notes[], apkUrl, pageUrl }`。
- 每次打包后发版：① 改 `android/app/build.gradle` 版本号；② 改 `studypad/js/main.js` 的 `APP_VERSION_NAME/APP_VERSION_CODE` 和 `CHANGELOG`；③ 更新根目录 `version.json` 的版本与说明；④ 把新的 `墨知.apk` 和 `version.json` 推到 GitHub main（直连超时时用 `cd ~/workspace && python3 scripts/push-github.py`）。
- 下载按钮调系统浏览器打开 `apkUrl`，覆盖安装不会丢学习记录。
- 设置页设置项含“当前版本 / 检查更新 / 更新日志”。

## 数据与存储

- 词库指纹 `studypad.libid = renjiao-9a-2024-v1`，变了会清空用户数据，只改题/加题不要动。
- 数学题 id 按 `m{章}-q{索引}` 生成，改题库只在末尾追加，不要调整已有顺序。
- 主要存储键：`studypad.progress.v2`、`studypad.favorites.v1`、`studypad.wrong.v1`、`studypad.wrong-done.v1`、`studypad.daily.v2`、`studypad.settings.v1`、`studypad.study.v1`、`studypad.papers.v1`、`studypad.drafts.v1`、`studypad.paper-config.v1`、`studypad.paper-draft.v1`。
- 更多细节见 `HANDOVER.md`。

## 测试与开发工具
- 改完代码在 `studypad/` 下跑：`npm test`（单测 + Playwright E2E，约 15 秒）；`npm run check` 语法；`npm run sync` 同步 www 和安卓 assets。
- 首次在新机器需 `cd studypad && npm install`（`playwright-core`、`eslint`，使用系统 Chrome `/opt/chrome/chrome-linux-arm64/chrome`）；需要 Node 20+。
- 详细规范见根目录 `AGENTS.md`。
