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
