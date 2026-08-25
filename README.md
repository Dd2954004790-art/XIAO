# 《晓》 —— 周期计划 Android 应用

一款帮助用户制定并坚持周期计划的 Android 应用。创建 1–361 天的计划、每天多个时间段安排、到期全屏弹窗提醒、励志语句、统计与个性化设置。

## 技术栈

- **前端**：React 18 + TypeScript + Vite + TailwindCSS v3.4
- **状态**：Zustand（`persist` + 自定义 IndexedDB 适配器）
- **日期**：date-fns
- **打包**：Capacitor 6（Android 专属）
- **数据**：IndexedDB（`xiao-app` 库）+ Capacitor Preferences（通知调度 / 轻量冗余）
- **原生**：自定义插件 `XiaoNotification`（AlarmManager 精确调度 + 全屏 Intent + WorkManager + 开机恢复）

## 项目结构

```
PLAN APP/
├── public/assets/                 # 图片预留位（占位图，路径固定，直接替换同名文件即可）
│   ├── app_icon.png
│   ├── background_default.jpg
│   └── background_1.jpg … background_5.jpg
├── android/                       # Capacitor Android 工程 + 原生插件/Receiver/Worker
├── scripts/generate-placeholders.mjs  # 占位图生成脚本
└── src/
    ├── types/       # 数据模型
    ├── store/       # Zustand store（计划 / 设置 / 励志语句）
    ├── lib/         # 存储、日期、通知调度、权限、背景解析
    ├── hooks/       # 前后台监听 / 通知点击 / 提醒调度
    ├── components/  # 布局 / 今日 / 计划 / 统计 / 设置 / 全屏提醒 / UI
    └── pages/       # 今日 / 计划 / 统计 / 设置
```

## 本地开发（浏览器预览）

```bash
npm install
npm run dev          # 浏览器打开 http://localhost:5173
```

> 浏览器模式可完整验证计划增删改、今日时间轴、完成标记、统计日历、设置、备份导入导出、励志语句管理、弹窗 UI（设置 → 开发者选项 → 测试全屏弹窗）。

## 打包为 APK

### 前置条件

打包 Android 需要 **JDK 17** 与 **Android SDK（Android Studio 自带）**。本机若未安装，请先：

1. 安装 [Android Studio](https://developer.android.com/studio)（内含 JDK 17 + SDK）。
2. 设置环境变量 `JAVA_HOME`（指向 JDK 17）与 `ANDROID_HOME`（指向 SDK 目录）。

> 生成代码、`cap sync`、`cap add` 只需 Node，无需 JDK；只有最终 Gradle 构建需要 JDK + SDK。

### 步骤

```bash
npm run build        # 编译 TS + 打包前端产物到 dist/
npm run cap:sync     # 同步前端产物到 android/ 并更新原生插件
npm run cap:open:android   # 在 Android Studio 中打开工程
```

然后在 Android Studio 中点击 `Build > Build Bundle(s)/APK(s) > Build APK(s)`，或用命令行：

```bash
cd android
./gradlew assembleDebug      # Windows 下为 gradlew.bat assembleDebug
```

## 安装到手机

### 方式一：adb 调试安装（推荐，需开启 USB 调试）

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
```

手机开启「开发者选项 → USB 调试」并连接电脑后执行。

### 方式二：APK 侧载安装

1. 把 `android/app/build/outputs/apk/debug/app-debug.apk` 传到手机（微信/网盘/USB 均可）。
2. 点击安装时，系统会提示「允许安装未知来源应用」，到对应来源（如文件管理器）里打开开关。
3. 返回继续安装。

### 方式三：Android Studio Run 安装

1. `npm run cap:open:android` 打开工程。
2. 手机 USB 连接并开启调试，Studio 识别到设备后点击工具栏 **Run ▶**。

### 方式四：应用商店发布（签名打包）

1. 生成签名密钥（只需一次）：

   ```bash
   keytool -genkey -v -keystore xiao-release.keystore -alias xiao -keyalg RSA -keysize 2048 -validity 10000
   ```

2. 在 `android/app/build.gradle` 的 `android {}` 内配置 `signingConfigs` 并在 `release` 引用。
3. 打包：

   ```bash
   cd android
   ./gradlew assembleRelease      # 产出签名 release APK
   ./gradlew bundleRelease         # 产出 AAB（应用商店用）
   ```

### 产物路径

| 类型 | 路径 |
| --- | --- |
| Debug APK | `android/app/build/outputs/apk/debug/app-debug.apk` |
| Release APK（签名后） | `android/app/build/outputs/apk/release/app-release.apk` |
| 应用商店 AAB | `android/app/build/outputs/bundle/release/app-release.aab` |

## 替换图片

所有图片路径固定，**直接替换同名文件即可，无需改代码**：

- `public/assets/app_icon.png` — 应用图标（512×512 以上）
- `public/assets/background_default.jpg` — 默认主背景
- `public/assets/background_1.jpg` … `background_5.jpg` — 5 张内置可选背景

替换后重新 `npm run cap:sync` 生效。生成正式应用图标（各分辨率 mipmap + 自适应图标）可执行：

```bash
npx @capacitor/assets generate --android
```

（首次会安装 `@capacitor/assets`，按提示选择源图标 `public/assets/app_icon.png`。）

## 通知与提醒机制（Android 原生）

- **滚动调度**：启动时 / 跨天时，汇总所有进行中计划未来 **14 天** 的时间段，写入 Preferences 并交给原生 **AlarmManager** 精确调度（避免 361 天全量通知超限）。
- **前台**：到点直接渲染全屏提醒弹窗（不可划掉，按钮固定文案「我一定要执行我的计划」）。
- **后台 / 锁屏**：高优先级通知；已授权「全屏通知」则直接全屏弹出，否则点击通知进入弹窗。
- **无人值守补位**：**WorkManager** 每 24 小时重建一次调度，**开机 / 应用更新**后由 `BootReceiver` 恢复，保证 App 被杀后仍能提醒。
- **点击通知路由**：无论冷启动还是后台，点击通知都会打开 App 并弹出对应提醒。

### 需要的权限（首次启动会引导）

- 通知（`POST_NOTIFICATIONS`，Android 13+）
- 精确闹钟（`SCHEDULE_EXACT_ALARM`，Android 12+）
- 全屏通知（`USE_FULL_SCREEN_INTENT`，Android 14+）
- 开机自启（`RECEIVE_BOOT_COMPLETED`）、震动（`VIBRATE`）

> **国内 ROM 差异**：小米 / 华为 / OPPO 等对「全屏通知」「自启动」「后台运行」限制不一。实现策略为「授权则全屏，否则降级为高优先级通知 + 点击进入」。设置 → 开发者选项可一键打开各授权页；部分机型还需手动到系统「应用启动管理」开启自启动、到「电池」设为「无限制」，否则杀后台后可能延迟提醒。

## 数据备份

所有数据保存在本机 IndexedDB。设置 → 备份支持 **导出 JSON**（下载文件）与 **导入 JSON**。建议创建首个计划后定期导出备份，避免换机或清理数据时丢失。
