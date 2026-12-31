<a id="dev-top"></a>

> ← 返回项目介绍：[简体中文 README](README.md) · [English README](README.en.md)

# 「几分把握」开发、部署与实验指南（Development & Operations Guide）

本文档汇总 `v1.2.2` 的**本地环境搭建、Android 真机 APK 编译、局域网联调、课程正式试用数据采集，以及 Orange / scikit-learn 模型评估与三层混合推荐上线**操作命令。练习流程、界面截图、阶段 2 实测结果与题库说明见 [README.md](README.md)（[English](README.en.md)）。

---

## 目录

1. [Windows 本地联调](#1-windows-本地联调)
2. [Android 真机 APK 打包与局域网联调](#2-android-真机-apk-打包与局域网联调)
3. [正式试用与数据采集](#3-正式试用与数据采集)
4. [离线消融评估与三层混合推荐接入](#4-离线消融评估与三层混合推荐接入)
5. [自动化检查与测试](#5-自动化检查与测试)
6. [练习足迹的设计取舍](#6-练习足迹的设计取舍)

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
- PocketBase 仅监听回环地址 `127.0.0.1:18090`，FastAPI 默认监听 `127.0.0.1:8000`（未设置 `ZHILIAN_MODE` 时默认运行 `collect_only` 采集模式；如需直接加载仓库内置的阶段 2 模型体验三层混合推荐，见 [第 4 节](#4-离线消融评估与三层混合推荐接入)）。
- `.zhilian/` 下的运行时数据库（`pb_data`）、服务凭据（`service.json`）与个人试用码（`pilot-codes.json`）已在 `.gitignore` 中排除，请保留在本机；仅 `.zhilian/study/` 下的 5 个阶段 2 匿名公开复现产物（`training_data.csv`/`.tab`、`model.pkcls`/`model.pkl`、`metrics.json`）随仓库追踪。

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
   Set-Location ..
   ```

   本版清单为 `versionName 1.2.2`、`versionCode 7`，包名仍为 `com.zhilian.practice`。改名后保留原有的 Expo slug、存储键、服务配置和数据目录，在线练习记录无需迁移。覆盖安装会保留本地收藏与偏好，离线轮次进度仅存于内存中。[GitHub Release](https://github.com/xxxxxx-22/zhilian-learning-app/releases/tag/howsure_v1.2.2) 中的 `howsure-v1.2.2-release.apk` 支持 arm64-v8a 与 armeabi-v7a，沿用上一版的 Android Debug 证书，便于原有 GitHub 试用包覆盖升级。应用商店分发前需单独规划正式签名和升级路径。

   核对本地构建产物的签名时，从项目根目录运行下列命令。覆盖安装需要包名与签名一致，切勿为解决签名冲突直接卸载有本地记录的应用。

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

2. 在手机打开「几分把握」 App，于入口页点击 **「连接在线服务」**，填写 `http://<电脑局域网IP>:8000`（Android 模拟器可填 `http://10.0.2.2:8000`）。
3. 点击 **「测试连接」** 确认当前服务模式，再点 **「使用此服务」**。输入 `DEMO-2026` 或正式试用码，点 **「登录并练习」**。登录态与服务地址保存在手机本地。

<p align="right">(<a href="#dev-top">返回顶部</a>)</p>

---

## 3. 正式试用与数据采集

数据库初始化后，项目维护者可生成独立试用码（重复运行会保留同一批试用码；若后续需在不改动既有账号与作答记录的前提下增量扩容，可加上 `--append` 参数，范围 `1–100`）：

```powershell
# 首次生成 12 个独立试用码
python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' issue --count 12

# 保留原有试用码并安全追加扩容至 20 个
python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' issue --count 20 --append
```

- 将 `.zhilian/pilot-codes.json` 中的试用码分别私下发放给参加者（请勿公开共享整个试用码文件；1 人对应 1 码，每轮 24 道主干题及最多 8 道配对追问）。
- 参加者无需填写姓名、学号或邮箱；App 在线阶段记录作答正误、**必填三档把握度 `confidence`（`guess` / `unsure` / `sure`，空值或旧客户端缺省会被后端 `422` 拦截）**、题目角色 `item_role`（`base` / `variant` / `probe`）与配对锚题 `anchor_question_id`、有效作答耗时（切后台暂停自动剔除）、是否查看提示及选项切换次数。
- 正式数据采集阶段后端默认运行 `collect_only` 模式，按「知识点 × 难度」均衡覆盖主干题（前 4 题避开锚题，第 5 题起答对锚题按信心触发非链式变式/反例探针）；**本地错题重练与收藏操作不会写入后端 `attempts` 表，确保实验样本纯净**。
- 网页端跨域访问需将前端来源写入 `ZHILIAN_CORS_ORIGINS`；若已执行 `npx expo export -p web --output-dir dist-web`（或设置 `ZHILIAN_WEB_DIR`），FastAPI 会自动同源托管静态 Web 端；PocketBase 始终保留在服务端回环地址 `127.0.0.1:18090`。

<p align="right">(<a href="#dev-top">返回顶部</a>)</p>

---

## 4. 离线消融评估与三层混合推荐接入

模型训练与线上推理基于 **Orange `3.41.0`** 与 **scikit-learn `1.7.2`**。仓库 `.zhilian/study/` 目录已内置阶段 1 冻结快照（20 位正式账号、606 条 `collect_only` 作答，`participant_id` 已做加盐 SHA-256 截断匿名化）导出的主训练集 `training_data.{csv,tab}`、双格式上线模型 `model.pkcls` / `model.pkl`（全量预测最大差 `1.72e-15`）及完整消融报告 `metrics.json`，克隆仓库后可直接开箱复现或接入线上推理。

### Orange 可视化工作流与命令行训练 / 消融

- **直接打开 Orange 工作流验证**：用 Orange `3.41` 打开 [backend/modeling/workflow.ows](backend/modeling/workflow.ows)，`文件` 节点已通过相对路径指向 `.zhilian/study/training_data.tab`，`测试与评分` 节点使用 **按特征分组交叉验证（`fold_id`）**，确保同一参与者的所有作答严格落在同一折内。
- **从运行中的本地数据库重新导出并训练 11 维主模型**（同时产出 `.pkcls` 与无头 `.pkl`）：

  ```powershell
  & 'D:/Orange/python.exe' -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' export --output-dir '.zhilian/study'
  & 'D:/Orange/python.exe' -m backend.modeling train --input '.zhilian/study/training_data.tab' --output-dir '.zhilian/study'
  ```

- **从冻结 JSON 快照复现 4 组同折防泄漏消融（`all_11` / `all_ext` / `base_11` / `base_ext`）**：

  ```powershell
  & 'D:/Orange/python.exe' -m backend.modeling ablate --snapshot '.zhilian/cloud-stage1-snapshot/stage1-freeze.json' --output-dir '.zhilian/study'
  ```

  所有特征（11 维基线与 19 维历史信心/角色扩展集）均严格仅基于第 `t` 题之前的已完成历史构造，与线上推理共用 [backend/modeling/features.py](backend/modeling/features.py)。

### 开启线上三层混合推荐闭环（`ZHILIAN_MODE=auto`）

后端 [inference.py](backend/modeling/inference.py) 同时支持轻量无头 `scikit-learn` `.pkl`（`zhilian_sklearn_v1` 包）与 Orange `.pkcls`，加载任一模型后即启用**冷启动摸底 → 信心规则追问/高信心错巩固 → `all_11` 模型打分 + 防漂移护栏 + 中位数相对排序**三层混合推荐，可通过 `GET /api/health` 核验 `"version": "1.2.2"`, `"mode": "auto"`, `"model_loaded": true`：

- **方式 A（推荐 · 轻量无头 `.pkl`，与云端生产一致，零 Qt 依赖）**：

  ```powershell
  python -m pip install -r backend/requirements.txt scikit-learn==1.7.2
  $env:ZHILIAN_MODE = 'auto'
  $env:ZHILIAN_MODEL_PATH = (Resolve-Path '.zhilian/study/model.pkl').Path
  python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' serve
  ```

- **方式 B（使用 Orange 解释器加载 `.pkcls`）**：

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

运行 TypeScript 类型检查、Node 前端单元测试（`20/20`）与 Python 后端/建模单元测试（`13/13`）：

```powershell
npm run typecheck
npm test
python -m unittest discover -s tests -v
```

## 6. 练习足迹的设计取舍

面试演示时可以从一次「主干答对、追问答错」开始，沿着首页、练习、概览和错题本说明三个决定。

- **主干进度如何保持可比**　同样完成 12 道主干题，两位学习者可能各答了 0 道和 4 道追问。[数据整理函数](src/learning.ts)按轮次截取记录，把紧接主干的追问挂到原题上。有锚题编号时再校验编号，避免跨题、跨轮错配。追问保留学习证据，主干进度和把握度对比都使用统一分母口径。
- **如何处理缺失值**　累计曲线只画最近 12 个主干时点，但每一点都用截至该题的全部主干记录计算。某档把握度没有记录时显示「—」，有记录且全错时显示 0%。[单元测试](tests/study.test.mjs)覆盖跨轮、错配、缺失值、零正确率和长历史。
- **为什么复用 SVG**　[足迹组件](src/ui/PracticeTrail.tsx)每行最多展示 12 个主干节点。练习页只显示当前位置附近的一段，复盘页按行展示全轮。使用已有的 `react-native-svg`，让 Android 和 Web 共用几何布局。小节点可以点按，另有上一题、下一题按钮和读屏描述，答对与答错同时用形状和颜色区分。

验收时，先用离线样题触发两类追问，再开第二轮检查历史统计是否保留。在线联调时断开一次提交请求，恢复后点「重试提交」，核对作答只记一次，且解析与选题依据都在提交成功后出现。

<p align="right">(<a href="#dev-top">返回顶部</a> · <a href="README.md">返回简体中文 README</a> · <a href="README.en.md">English README</a>)</p>
