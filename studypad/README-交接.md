# 墨知（MoZhi）· 交接说明

学习软件「墨知」初版源码（英语九年级上册单词背诵 + 默写 + 收藏夹 + 错题本）。

## 包内容

- `studypad-web.tar.gz` — 纯前端源码（33KB）。解压后直接跑：
  ```bash
  tar xzf studypad-web.tar.gz
  cd studypad
  node server.mjs        # http://localhost:5180
  ```
  无构建、无第三方依赖。文件：
  - `index.html`、`css/style.css`
  - `js/main.js` 页面与逻辑、`js/store.js` 本地存储（localStorage）
  - `js/data-part1..4.js` 词库：人教版九年级全一册 14 单元 374 词（含音标/词性/中文/例句）

- `studypad-app.tar.gz` — Capacitor 6 Android 壳工程（已排除 node_modules 与构建产物）。
  ```bash
  tar xzf studypad-app.tar.gz && cd studypad-app
  npx pnpm@9 install     # 或 npm i（本机 npm 缓存 rename 有问题，pnpm 可用）
  npx cap copy android
  cd android && ./gradlew assembleDebug
  ```
  配置：包名 `com.studypad.app`，应用名「墨知」，图标由 `make-icon.mjs` 程序化生成。

## 构建环境注意（容器内已踩过的坑）

- 需要 JDK 17：`/usr/lib/jvm/java-17-openjdk-arm64`
- Android SDK 在 `/root/android/sdk`，已装 `platforms;android-35`、`build-tools;35.0.0`，arm64 原生 `aapt2` 已替换（x86 版在 aarch64 跑不了）
- 上次构建停在：AGP 8.2.1 需要 `build-tools;34.0.0` 与 `platforms;android-34`，sdkmanager 下载时网络中断未完成。重试：
  ```bash
  export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
  export SDK_TEST_BASE_URL=https://mirrors.cloud.tencent.com/AndroidSDK/
  yes | $ANDROID_HOME/cmdline-tools/latest/bin/sdkmanager "platforms;android-34" "build-tools;34.0.0"
  ```
  然后把 arm64 工具拷进 `build-tools/34.0.0`（或改 `android/variables.gradle` 的 compileSdk/targetSdk 为 35）。
- Gradle 8.2.1 已放在 `~/.gradle/wrapper/dists/`；Maven 已配置阿里云镜像（`android/build.gradle`）。
- `~/.gradle/gradle.properties` 里有 `android.aapt2FromMavenOverride` 指向 arm64 aapt2。

## 功能清单（当前版本）

- 首页：已学 / 收藏 / 词库统计，科目入口（英语可用，其余占位）
- 科目页：进度条、背单词 / 默写入口、14 个单元列表
- 背单词：卡片式，轻触显示释义，记住了 / 还不熟；单词旁喇叭用系统 TTS 朗读
- 默写：筛选范围 = 年级 / 单元 / 收藏夹 / 错题本；题型 = 看中文写英文 / 看英文写中文；
  逐行填写，行尾星标即收藏；提交判分，错词列表，支持只练错词；错题本默对一次自动移出
- 数据全部 localStorage，键：`studypad.progress.v1`、`studypad.favorites.v1`、`studypad.wrong.v1`、`studypad.daily.v1`

## 本次优化（2026-12-14）

- 词库修正：去掉 6 条占位/重复/错位数据（`（同上）`、`（此处）`、`mancouch`、`east` 字段错位），去重改为全局，共 374 词
- 默写行改为两行式：提示在上、输入框整行在下，英→中/中→英都不再挤
- 中→英判分更宽容：支持「写任一义项」「带词性前缀」「翻译里的空格/标点」，过短输入只接受完整命中
- 背单词加进度条；点「还不熟」的词会在本组末尾再出现一次（最多重排一轮）
- 背单词 / 默写 / 结果页点击返回回到进入前的页面（不再一律跳科目页）
- 首页新增今日学习统计（学习词数、默写词数、正确数）

## 第二轮体验优化（2026-12-14）

- 首页：今日目标卡片（背词 + 默写合计 15，完成变色）、连续学习天数；有错题时出现错题本入口
- 科目页：未学完时顶部「继续学习」直达下一单元未学词；单元行加进度条；有错题时出现错题本快捷入口
- 单词列表：点单词进详情页（大字号、音标、分词性释义、例句、掌握状态、发音、只看这个词/默写这个词）
- 背单词：支持键盘/外接键盘操作（空格翻面、←/1 还不熟、→/2 记住了）；已掌握标记；多词性释义分行
- 默写：顶部已写计数、输入框自动滚动到中间；有未填项时提交需再点一次确认；结果页错词可点发音
- 设置页：自动朗读开关；导出 / 导入学习记录（JSON）；清除全部学习记录
- 数据：store 新增 `studypad.settings.v1`、`loadStreak`、`loadToday`、`import/exportData`、`clearSaved` 同步清理 daily
- 词库：修正 `east` 的词性与释义顺序

## 第三轮：统一词状态机（2026-12-14）

- 每个词一条记录：`{ stage, streak, ok, bad, dirs, last }`，`stage` 0 未学 / 1 学习中 / 2 熟悉 / 3 已掌握
- 背单词「记住了」→ 1→2；「还不熟」→ 降到 1 并自动进错题本（学习行为与错题本联动）
- 默写答对：`streak+1`，两个方向都答对过且连续 2 次答对 → 3 已掌握；答错 → 降回 1 并进错题本
- 错题本移出规则：只有「已掌握」才移出（不再默对一次就移出）
- 「已学」= `stage >= 1`（默写对过的词也算学过，不再只看背单词）
- 选题优先级：错题本 > 学习中 > 熟悉 > 已掌握 > 未学；未学仍排在最后
- 默写题型新增「混合」并默认：每道题独立方向（约 60% 中→英 / 40% 英→中，两向都会出现）
- 今日统计改为按「不同词数」计，正确率按次数算；学习进度条改按已解决题数，重排不倒退
- 数据迁移：`studypad.progress.v1` 自动折算成 v2；导出/导入兼容 v1 与 v2（v2 带 `version: 2`）
- 清理未使用的 `wordById`、`GRADE`

## 第四轮：背单词筛选 + 发音（2026-12-14）

- 科目页「背单词」现在先进筛选页：范围（年级 / 单元 / 收藏夹 / 错题本）× 要背哪些（全部 / 没掌握 / 没学过）
- 收藏夹里的词现在也能进「背单词」练，不再只能默写
- 发音：Android 壳的 WebView 没有 speechSynthesis，在 `MainActivity` 里加了原生 TTS 桥（`window.AndroidTTS`），
  前端 `speak()` 优先调原生桥，浏览器环境仍走 `speechSynthesis`；没有可用语音时会 toast 提示而不是静默失败
- Android 端 `MainActivity` 使用系统 `TextToSpeech`（en-US），首次调用时若 TTS 未就绪会排队等就绪后再播
