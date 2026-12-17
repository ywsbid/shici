# 墨知（MoZhi）· 交接说明

学习软件「墨知」：纯静态前端 + Capacitor 6 安卓壳，数据全部存本机 localStorage。

当前版本 **2.19 / versionCode 18**。内容规模：英语 9 单元 777 词、数学 6 章 239 题（自动出题 51 模板）、语法 8 点 88 题、化学 7 单元 40 题、语文/物理资料 43/30 条。

**完整交接先读 `HANDOVER.md`，项目规则读 `AGENTS.md`，加题格式读 `studypad/content/README.md`。**

## 目录

| 路径 | 作用 |
|---|---|
| `studypad/` | 前端源码（改这里） |
| `studypad-app/` | Capacitor 6 安卓壳（`www/` 与 android assets 由 `npm run sync` 生成） |
| `墨知.apk` | 构建好的安装包 |
| `HANDOVER.md` | 完整交接文档（当前状态、模块、命令、发布、坑） |
| `AGENTS.md` | 项目规则与数据不变量 |
| `version.json` | App 检查更新清单 |
| `scripts/push-github.py` | GitHub API 推送脚本（直连超时时使用） |

## 本地运行

```bash
cd studypad
node server.mjs   # http://localhost:5180
```

## 测试

```bash
cd studypad
npm test          # 语法 + ESLint + 单测 + Playwright E2E
```

## 同步与打包

```bash
cd studypad && npm run sync
cd ../studypad-app
export JAVA_HOME=/usr/lib/jvm/java-17-openjdk-arm64 ANDROID_HOME=/root/android/sdk
./android/gradlew -p android assembleDebug -x lint --console=plain
cp android/app/build/outputs/apk/debug/app-debug.apk ~/workspace/墨知.apk
```

没明确要求不要打包、不要推送 GitHub；注意 `downloads/` 等无关文件不要提交。
