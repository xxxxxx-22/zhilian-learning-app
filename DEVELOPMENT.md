<a id="dev-top"></a>

> ← 返回项目介绍：[简体中文 README](README.md) · [English README](README.en.md)

# 知练开发、部署与实验指南（Development & Operations Guide）

本文档汇总**本地环境搭建、Android 真机 APK 编译、局域网联调、课程正式试用数据采集，以及 Orange 模型评估与闭环上线**的操作命令。练习流程、界面截图与题库说明见 [README.md](README.md)（[English](README.en.md)）。

---

## 目录

1. [Windows 本地联调](#1-windows-本地联调)
2. [Android 真机 APK 打包与局域网联调](#2-android-真机-apk-打包与局域网联调)
3. [正式试用与数据采集](#3-正式试用与数据采集)
4. [Orange 离线评估与闭环接入](#4-orange-离线评估与闭环接入)
5. [自动化检查与测试](#5-自动化检查与测试)

---

## 1. Windows 本地联调

在普通 Windows PowerShell 中从仓库根目录运行。以下示例使用本机 PocketBase 0.40.4，可替换为你的实际可执行文件路径。

### 启动后端（PocketBase + FastAPI）

```powershell
python -m pip install -r backend/requirements.txt
python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' init
python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' serve
```

- 初始化会在项目下的 `.zhilian/pb_data` 中创建公开题库（12 道主干题、8 道备选追问）、正式题库（24 道主干题、16 道备选追问）和测试账号 `DEMO-2026`。
- PocketBase 仅监听回环地址 `127.0.0.1:18090`，FastAPI 默认监听 `127.0.0.1:8000`。
- `.zhilian/` 包含服务凭据与个人试用码，已在 `.gitignore` 中排除，请保留在本机。

### 启动前端 Web 预览

另开一个 PowerShell 窗口启动前端：

```powershell
npm ci
$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:8000'
npm run web -- --localhost
```

- 网页打开后使用 `DEMO-2026` 登录即可进入在线联调流（相同账号可断点续练，提交后可在「概览」页查看实时统计与「错题本」记录）。
- 未设置 `EXPO_PUBLIC_API_URL`、未保存服务地址且未使用同源后端时，点 **「开始离线体验」** 即可练习 12 道主干题及最多 4 道追问。也可在入口页展开 **「连接在线服务」** 填写服务地址。

<p align="right">(<a href="#dev-top">返回顶部</a>)</p>

---

## 2. Android 真机 APK 打包与局域网联调

### 方式 A：本机 Gradle 编译 Release APK

1. **基础环境要求**
   - **JDK 21**（如 `C:\Program Files\Java\jdk-21`）
   - **Android SDK**（含 `cmdline-tools/latest`、`platform-tools`、`platforms/android-35` / `android-36` / `android-37.0`、`build-tools/35.0.1` / `36.0.0` / `37.0.0`、`ndk/27.1.12297006` 与 `cmake/3.22.1`）

2. **生成原生工程并配置 `local.properties`**

   ```powershell
   $env:ANDROID_HOME = 'D:\Android\android-sdk'
   $env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
   $env:EXPO_NO_TELEMETRY = '1'
   npx expo prebuild --platform android --clean --no-install
   ```

   确认 `android/local.properties` 指向你的 SDK 目录（例如 `sdk.dir=D\:\\Android\\android-sdk`）。仓库已通过 [withAndroidCleartextTraffic.cjs](plugins/withAndroidCleartextTraffic.cjs) 为正式 APK 自动注入 `android:usesCleartextTraffic="true"`，允许手机在局域网内直接访问 `http://` 后端。

3. **Windows 中文用户名与 `MAX_PATH` 规避要点**
   - 若 Windows 用户名包含中文字符，Gradle Worker 与 C++ `prefab` 临时批处理脚本会受系统编码影响；编译前请将 `GRADLE_USER_HOME`、`TEMP`、`TMP` 设为纯英文路径（如 `D:\Android\gradle-home` 与 `D:\Android\temp`）。
   - 若仓库路径较深导致 `ninja.exe` 触发 Windows 260 字符 `MAX_PATH` 限制，可在 `android/app/build.gradle` 的 `android.defaultConfig` 中设置 `externalNativeBuild { cmake { arguments "-DCMAKE_OBJECT_PATH_MAX=240" } }`，并在 `android.externalNativeBuild.cmake` 中指定短路径 `buildStagingDirectory = file("D:/c")`。

4. **编译并验证签名 APK**

   ```powershell
   $env:ANDROID_HOME = 'D:\Android\android-sdk'
   $env:JAVA_HOME = 'C:\Program Files\Java\jdk-21'
   $env:GRADLE_USER_HOME = 'D:\Android\gradle-home'
   $env:TEMP = 'D:\Android\temp'
   $env:TMP = 'D:\Android\temp'
   $env:NODE_ENV = 'production'
   Set-Location android
   .\gradlew.bat assembleRelease --no-daemon '-PreactNativeArchitectures=arm64-v8a,armeabi-v7a'
   ```

   编译产物位于 `android\app\build\outputs\apk\release\app-release.apk`，可使用 `apksigner` 校验签名后直接拷贝至手机安装（或通过 `adb install -r` 安装）：

   ```powershell
   & 'D:\Android\android-sdk\build-tools\36.0.0\apksigner.bat' verify --print-certs android\app\build\outputs\apk\release\app-release.apk
   ```

### 方式 B：EAS 云端构建 APK

仓库根目录已提供 [eas.json](eas.json)，其中 `preview` 与 `production` 均已配置 `"buildType": "apk"`，登录 Expo 账号后可直接云端出包：

```powershell
eas build -p android --profile preview
```

### 手机端连接电脑局域网后端

1. 确保手机与电脑处于**同一 Wi-Fi**，在电脑仓库根目录监听局域网地址启动服务：

   ```powershell
   python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' serve --host 0.0.0.0
   ```

2. 在手机打开知练 App，于入口页点击 **「连接在线服务」**，填写 `http://<电脑局域网IP>:8000`（Android 模拟器可填 `http://10.0.2.2:8000`）。
3. 点击 **「测试连接」** 确认当前服务模式，再点 **「使用此服务」**。输入 `DEMO-2026` 或正式试用码，点 **「登录并练习」**。登录态与服务地址保存在手机本地。

<p align="right">(<a href="#dev-top">返回顶部</a>)</p>

---

## 3. 正式试用与数据采集

数据库初始化后，项目维护者可生成 12 个独立试用码（重复运行会保留同一批试用码，请勿公开共享整个试用码文件）：

```powershell
python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' issue --count 12
```

- 将 `.zhilian/pilot-codes.json` 中的试用码分别私下发放给参加者（1 人对应 1 码，每轮 24 道主干题及最多 8 道追问）。
- 参加者无需填写姓名、学号或邮箱；App 在线阶段记录答对情况、作答耗时（含切后台暂停剔除）、是否查看提示及选项切换次数。
- 正式数据采集阶段后端默认运行 `collect_only` 模式，按「知识点 × 难度」均衡覆盖选题；**本地错题重练与收藏操作不会写入后端 `attempts` 表，确保实验样本纯净**。
- 网页端跨域访问需将前端来源写入 `ZHILIAN_CORS_ORIGINS`；公网远程试用建议配置 HTTPS 反向代理，PocketBase 始终保留在服务端回环地址 `127.0.0.1:18090`。

<p align="right">(<a href="#dev-top">返回顶部</a>)</p>

---

## 4. Orange 离线评估与闭环接入

模型训练与线上推理基于 Orange 3.41.0 与 scikit-learn 1.7.2。导出前请确保本项目 PocketBase 正在运行：

```powershell
& 'D:/Orange/python.exe' -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' export --output-dir '.zhilian/study'
& 'D:/Orange/python.exe' -m backend.modeling train --input '.zhilian/study/training_data.tab' --output-dir '.zhilian/study'
```

- **严格防泄漏口径**：导出自动排除测试账号，仅保留正式采集记录；每行 11 个数值特征均严格基于该题作答之前的历史记录生成，与线上推理共用同一特征构造逻辑。
- **Orange 可视化工作流**：打开 [backend/modeling/workflow.ows](backend/modeling/workflow.ows)，在 `File` 节点选择 `.zhilian/study/training_data.tab`，核对 `Test & Score` 使用 **Cross validation by feature**（按 `fold_id` 分组，确保每位参加者仅落在单个折内）。命令行脚本还会额外输出两条概率基线、Brier Score、LogLoss、折外预测与 `model.pkcls`。
- **开启模型推荐闭环**：当模型评估通过后，在包含相同 Orange 版本的解释器中设置 `ZHILIAN_MODE=auto` 与 `ZHILIAN_MODEL_PATH` 启动服务：

  ```powershell
  & 'D:/Orange/python.exe' -m pip install --target '.zhilian/orange-runtime' -r backend/requirements.txt
  $env:PYTHONPATH = (Resolve-Path '.zhilian/orange-runtime').Path
  $env:ZHILIAN_MODE = 'auto'
  $env:ZHILIAN_MODEL_PATH = (Resolve-Path '.zhilian/study/model.pkcls').Path
  & 'D:/Orange/python.exe' -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' serve
  ```

- **无正式样本时的合成烟雾验证**：

  ```powershell
  & 'D:/Orange/python.exe' -m backend.modeling smoke --output-dir '.zhilian/model-smoke'
  ```

  该命令仅生成带 `smoke_` 前缀的合成产物用于验证训练与反序列化链路，不得混入正式报告样本。

<p align="right">(<a href="#dev-top">返回顶部</a>)</p>

---

## 5. 自动化检查与测试

```powershell
npm run typecheck
npm test
python -m unittest discover -s tests -v
```

<p align="right">(<a href="#dev-top">返回顶部</a> · <a href="README.md">返回简体中文 README</a> · <a href="README.en.md">English README</a>)</p>
