<a id="readme-top"></a>

<div align="center">

[![Version][version-shield]][changelog-anchor]
[![Platform][platform-shield]][releases-url]
[![Expo][expo-shield]][expo-url]
[![React Native][rn-shield]][rn-url]
[![SVG][svg-shield]][svg-url]
[![FastAPI][fastapi-shield]][fastapi-url]
[![PocketBase][pb-shield]][pb-url]
[![Orange3][orange-shield]][orange-url]

<br />

<a href="#screenshots">
  <img src="assets/icon.png" alt="知练 ZhiLian 应用图标" width="92" height="92" />
</a>

<h1>知练 · ZhiLian</h1>

<p>
  <strong>面向概率基础学习的自适应移动练习与学习分析应用</strong>
  <br />
  暖纸钴蓝插画风视觉体系 · 三档把握度校准 · 非链式配对追问 · 防泄漏自适应推荐闭环
</p>

<p>
  <strong>简体中文</strong> &nbsp;·&nbsp; <a href="README.en.md">English</a>
</p>

<p>
  <a href="#screenshots">界面全景</a>
  &nbsp;&middot;&nbsp;
  <a href="#architecture">闭环架构</a>
  &nbsp;&middot;&nbsp;
  <a href="#core-features">核心能力</a>
  &nbsp;&middot;&nbsp;
  <a href="#curriculum">题库与考点</a>
  &nbsp;&middot;&nbsp;
  <a href="DEVELOPMENT.md"><strong>开发部署指南 »</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/xxxxxx-22/zhilian-learning-app/releases"><strong>下载 APK</strong></a>
</p>

</div>

---

<!-- TABLE OF CONTENTS -->
<details>
  <summary><strong>📑 目录导航（点击展开 / 收起）</strong></summary>

  1. [项目定位与设计原则](#about-the-project)
     - [为什么这样设计](#design-pillars)
     - [技术栈一览](#built-with)
  2. [界面全景预览（9 屏实录）](#screenshots)
  3. [自适应练习与追问闭环架构](#architecture)
  4. [核心功能与 v1.1.2 升级亮点](#core-features)
  5. [知识点覆盖与题库结构](#curriculum)
  6. [快速开始与部署入口](#getting-started)
  7. [项目结构](#project-structure)
  8. [版本历程与后续规划](#roadmap)
</details>

---

<a id="about-the-project"></a>
## 🎯 项目定位与设计原则

**知练（ZhiLian）** 是一款聚焦 **「概率基础（Probability Basics）」** 的移动端单选练习、元认知校准与学习分析应用，面向 **Android 真机** 与 **Web 端** 提供统一体验。在全新的 `v1.1.2` 前端视觉体系中，项目采用 **暖纸白画布（`#FEFAF2`）× 钴蓝主色（`#1E49E7`）× 亮黄高亮（`#FFDA38`）** 与定制矢量插画，让每一道概率题的阅读、信心自评与复盘都清晰无干扰。

> [!IMPORTANT]
> **研究级数据隔离原则**：知练在架构层面将 **客观作答表现** 与 **机器学习预测参考** 严格分离，所有特征仅基于第 `t` 题之前的历史行为构造，彻底杜绝答题前数据泄漏；同时，本地错题重练与收藏巩固**永不写入**正式实验 `attempts` 表，保障采集样本纯净。

<a id="design-pillars"></a>
### 为什么这样设计

<div align="center">

| 设计支柱 | 核心机制 | 解决的教学 / 实验痛点 |
| :--- | :--- | :--- |
| **⚖️ 中立把握度埋点** | 选答后直接点按同等视觉权重的 `纯靠猜测` / `不太确定` / `很有把握` 提交 | 消除颜色或按钮权重诱导，在展示正误前采集真实元认知信心 |
| **🧭 非链式配对追问** | 前 4 题热身避开锚题；第 5 题起答对锚题按信心触发 **巩固变式** 或 **反例探针** | 识别“蒙对”与“虚假把握”，且主干题计数封顶、不无限滚雪球 |
| **📊 客观与估计分离** | 概览页拆分为 **实际表现**（主干/变式/探针分列）与 **模型估计** 独立卡片 | 避免不同追问分配拉偏横向正确率对比，同时可直观核对模型校准度 |
| **🔌 开箱即用 + 运行时切服** | 离线内置 20 道完整样题；同源 Web 自动联网；App 内随时切换局域网/公网服务 | 零配置即可体验完整流程，局域网联调与课程正式试用无需重新打包 APK |

</div>

<a id="built-with"></a>
### 技术栈一览

| 层级 | 核心技术 | 版本 / 角色说明 |
| :--- | :--- | :--- |
| **移动与 Web 前端** | [![Expo][expo-shield]][expo-url] [![React Native][rn-shield]][rn-url] [![SVG][svg-shield]][svg-url] | Expo SDK `58` + React Native `0.88` + TypeScript `6.0` + `react-native-svg` 矢量图标与数据环 |
| **后端 API 服务** | [![FastAPI][fastapi-shield]][fastapi-url] | Python FastAPI 鉴权会话、防泄漏判分快照、推荐决策与健康探测 |
| **数据持久层** | [![PocketBase][pb-shield]][pb-url] | 轻量嵌入式 PocketBase `0.40`（仅监听回环地址），练习码账号与题库严格隔离 |
| **建模与评估** | [![Orange3][orange-shield]][orange-url] | Orange `3.41` + scikit-learn `1.7.2` 分组交叉验证（按 `fold_id`）与 `.pkcls` 在线推理 |

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<a id="screenshots"></a>
## 📱 界面全景预览（`v1.1.2` 新版视觉）

所有截图均采自移动端视口（`390 × 844`），完整覆盖从启动、练习、即时校准到错题复盘与数据概览的核心闭环：

<div align="center">
  <table>
    <tr>
      <td align="center" width="33%">
        <img src="assets/screenshots/entry.png" alt="启动入口页" width="230" />
        <br />
        <sub><b>启动入口</b> · 原创插画、模式标签与运行时切服</sub>
      </td>
      <td align="center" width="33%">
        <img src="assets/screenshots/home.png" alt="练习首页" width="230" />
        <br />
        <sub><b>练习首页</b> · 快捷入口与四大考点进度直达</sub>
      </td>
      <td align="center" width="33%">
        <img src="assets/screenshots/practice.png" alt="答题与把握度直交" width="230" />
        <br />
        <sub><b>专注答题</b> · 提示展开与三档等权把握度提交</sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="33%">
        <img src="assets/screenshots/feedback.png" alt="即时解析与值得复查" width="230" />
        <br />
        <sub><b>判分与校准</b> · 自动滚至解析、收藏与「值得复查」</sub>
      </td>
      <td align="center" width="33%">
        <img src="assets/screenshots/review.png" alt="错题本与专项重练" width="230" />
        <br />
        <sub><b>错题本</b> · 考点网格筛选、值得复查与筛选重练</sub>
      </td>
      <td align="center" width="33%">
        <img src="assets/screenshots/overview.png" alt="学习概览与环形图" width="230" />
        <br />
        <sub><b>学习概览</b> · SVG 正确率环、分题型统计与走势</sub>
      </td>
    </tr>
  </table>
</div>

<details>
  <summary><strong>🖼️ 展开更多界面截图（本轮完成页 · 公式速查 · 个人与偏好）</strong></summary>
  <br />
  <div align="center">
    <table>
      <tr>
        <td align="center" width="33%">
          <img src="assets/screenshots/done.png" alt="本轮完成结算页" width="230" />
          <br />
          <sub><b>本轮结算</b> · 主干 / 变式 / 探针分列与一键复盘</sub>
        </td>
        <td align="center" width="33%">
          <img src="assets/screenshots/formulas.png" alt="公式与易错点速查" width="230" />
          <br />
          <sub><b>公式速查</b> · 2×2 考点切换、核心公式、易错点与例题</sub>
        </td>
        <td align="center" width="33%">
          <img src="assets/screenshots/profile.png" alt="我的与练习偏好" width="230" />
          <br />
          <sub><b>我的</b> · 账号统计、计时/震动偏好与折叠公式表</sub>
        </td>
      </tr>
    </table>
  </div>
</details>

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<a id="architecture"></a>
## 🧭 自适应练习与追问闭环架构

下面的流程展示了知练从选答、把握度提交、服务端防泄漏判分到非链式追问与本地巩固隔离的完整闭环：

```mermaid
flowchart LR
    A["出题引擎<br/>(collect_only / cold_start / model_active)"] --> B["专注答题页<br/>选答 · 计时(切后台暂停) · 提示/改选记录"]
    B --> C["三档等权把握度直交<br/>纯靠猜测 / 不太确定 / 很有把握"]
    C --> D["服务端判分与快照<br/>记录 attempt + 11 维防泄漏历史特征"]
    D --> E{"判分与信心路由"}
    E -- "答错 + 很有把握" --> F["标记「值得复查」<br/>同步入错题本"]
    E -- "第 5 题起 · 锚题答对<br/>且低/中把握" --> G["追问 · 巩固变式<br/>(每轮至多 1 次)"]
    E -- "第 5 题起 · 锚题答对<br/>且很有把握" --> H["追问 · 反例探针<br/>(每轮至多 1 次)"]
    E -- "常规主干题 / 追问后" --> A
    G --> A
    H --> A
    F -. "不污染正式 attempts 表" .-> I["本地错题本 & 专项巩固重练<br/>答对标为「已攻克」"]
```

<div align="center">

| 推荐模式 | 适用阶段 | 核心选题策略 | 非链式追问 |
| :--- | :--- | :--- | :---: |
| `collect_only` | 阶段 1 正式数据采集（默认） | 按「知识点 × 难度」均衡覆盖主干题 | ✅ 第 5 题起启用 |
| `cold_start` | 模型开启后的前 4 题 | 基础摸底并避开锚题，积累初始历史特征 | ➖ 热身阶段关闭 |
| `model_active` | 接入 Orange `.pkcls` 后 | 连错 `>= 2` 触发基础巩固护栏，否则在 `[0.55, 0.80]` 挑战区趋近 `0.68` | ✅ 第 5 题起启用 |

</div>

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<a id="core-features"></a>
## ✨ 核心功能与 `v1.1.2` 升级亮点

> [!NOTE]
> **`v1.1.2` 为前端全面升级版本**（Android `versionCode: 4`）：与 `v1.1.1` 线上后端 API 及 PocketBase 数据表完全兼容，无任何数据库迁移。由于新增了原生依赖 `react-native-svg`，Android 用户需下载新版 APK 覆盖安装。

### `v1.1.1` → `v1.1.2` 前端架构变化一览

```diff
- 视觉体系：青绿 Liquid Glass 透明玻璃层、AmbientCanvas 背景与浮动滑块底栏
+ 视觉体系：暖纸白 (#FEFAF2) × 钴蓝 (#1E49E7) × 亮黄 (#FFDA38) 插画风 + 贴底指示条导航
- 图标与图表：纯 View 拼装几何图标，无图形化正确率环
+ 图标与图表：接入 react-native-svg，全套矢量图标 + 4 枚彩色考点插画 + SVG 主干正确率环
- 首页与公式：静态快捷入口，公式页需进入后手动切换
+ 首页与公式：首页直出四大考点进度条（未练直达对应公式，已练直达对应记录，高信心错题直达复查）
- 错题本与答题：ScrollView 全量渲染、专项重练忽略当前筛选；Practice/Drill 代码大量重复
+ 错题本与答题：FlatList 虚拟列表、专项重练联动当前筛选；抽离共享 StudyPage/QuestionBody，净精简 2,000+ 行
```

### 六大核心模块

- **🎨 暖纸钴蓝插画风与四标签框架**
  - 四标签贴底导航（**练习 / 错题本 / 概览 / 我的**）带实时待攻克角标；进入答题、专项重练或公式全屏页时自动隐藏底栏保持沉浸；Web 端自动适配居中移动视口与 `:focus-visible` 键盘焦点环。
- **🔌 双模式运行与免重打包切服**
  - 无后端时一键点击 **「开始离线体验」** 即可练习完整 20 题样题流（12 主干 + 8 追问）；同源托管 Web 自动连接；入口页展开 **「连接在线服务」** 即可探测 `/api/health`、校验局域网/模拟器回环提示并持久化服务地址与登录态。
- **🧠 专注答题与三档中立把握度**
  - 选答后以同等视觉权重的三档按钮直交提交；切后台或锁屏自动暂停计时；记录提示查看与改选次数；支持 Android 触感震动与隐藏计时器偏好；展开提示或提交判分后自动平滑滚至内容起点；**「推荐详情」** 仅在提交后按需展开，杜绝锚定偏差。
- **📚 错题本、收藏夹与筛选联动重练**
  - 基于 `FlatList` 支持 **「错题 / 收藏 / 全部」**、**考点折叠网格** 与 **「值得复查」** 交叉筛选；**专项重练 / 重练收藏** 直接针对当前筛选出的题目开练，答对自动标为 `已攻克`（再次答错自动回退），且全程不污染后端实验记录。
- **📐 概率公式与易错点速查**
  - 内置 4 大考点核心公式（Unicode 数学排版）、常见易错陷阱与例题速览；支持从首页考点卡片精准跳转目标考点，也可在「我的」页内折叠查阅。
- **📈 双卡片学习概览**
  - **实际表现**：顶部以 SVG 环形图突出 **主干题正确率**，并列拆清 **主干 / 变式 / 探针** 答对数与比例，附带近 5 题正确率、平均耗时、连对纪录、最近 12 题作答走势及各考点信心/追问统计（点按考点直达错题本筛选）。
  - **模型估计**：独立冷蓝卡片展示各考点最新一次答题前的模型预测概率参考与选题理由。

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<a id="curriculum"></a>
## 📖 知识点覆盖与题库结构

仓库内置 **60 道**概率基础单选题（**36 道主干题 + 24 道配对追问题**），测试账号与正式试用账号题库严格物理隔离：

| 知识点编码 | 中文名称 | 核心覆盖内容 | 公开样题（主干 + 追问） | 正式题库（主干 + 追问） |
| :--- | :--- | :--- | :---: | :---: |
| `classical_prob` | 古典概型与事件运算 | 等可能样本空间、并集容斥公式、不放回抽样 | 3 + 2 | 6 + 4 |
| `conditional_prob` | 条件概率与乘法公式 | `P(B\|A)` 定义、缩减样本空间、连续不放回抽样 | 3 + 2 | 6 + 4 |
| `independence` | 事件独立性与互斥辨析 | 独立乘法公式、互斥与独立区分、至少发生一次 | 3 + 2 | 6 + 4 |
| `expectation_variance` | 期望与方差性质 | 两点分布与离散期望、`E(aX+b)`、`D(aX+b) = a²D(X)` | 3 + 2 | 6 + 4 |
| **合计** | **4 大核心考点** | **每考点配对 1–2 组变式 + 反例探针锚题** | **12 + 8（每轮 12–16 题）** | **24 + 16（每轮 24–32 题）** |

- **公开样题（20 题）**：用于离线体验与 `DEMO-2026` 测试账号，每考点包含 2 道基础 + 1 道进阶（含 1 道锚题）及 2 道配对追问。
- **正式题库（40 题）**：仅在在线服务面向正式试用码下发；出题接口严格隐藏正确答案与解析，判分统一基于服务端会话快照。

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<a id="getting-started"></a>
## 🚀 快速开始与部署入口

> [!TIP]
> **零后端秒级预览**：只需 `npm ci && npm run web -- --localhost` 即可在浏览器点击 **「开始离线体验」** 走完完整前端功能（含 12 道主干题与最多 4 道追问、错题本、公式速查与学习概览）。

```powershell
# 1. 前端离线体验（无需启动后端）
npm ci
npm run web -- --localhost

# 2. 自动化检查与全量单测（TypeScript + Node + Python）
npm run typecheck
npm test
python -m unittest discover -s tests -v
```

完整的 **PocketBase + FastAPI 本地联调、Android Release APK 本机编译与 EAS 打包、局域网真机连接、正式试用发码、以及 Orange 3.41 离线评估与闭环上线** 命令，请查阅独立运维文档：

👉 **[查看完整开发、部署与实验指南（DEVELOPMENT.md）][dev-guide]**

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<a id="project-structure"></a>
## 🗂️ 项目结构

<details open>
  <summary><strong>展开 / 折叠仓库目录树</strong></summary>

```text
zhilian-learning-app/
├── src/                      # React Native 前端源码（TypeScript）
│   ├── App.tsx               # 离线 / 在线双应用壳、导航状态与 Web 键盘焦点样式
│   ├── config.ts             # 运行时服务地址规范化、回环识别与持久化存储
│   ├── learning.ts           # 学习统计聚合、主干/追问口径拆分与值得复查计算
│   ├── online.ts             # 在线 API 客户端与断点续练状态机
│   ├── practice.ts           # 本地练习状态机（含非链式追问与切后台计时暂停）
│   ├── study.ts              # 错题本、收藏夹、本地专项重练与偏好持久化
│   ├── questions.ts          # 公开样题（12 主干 + 8 追问）
│   ├── formulas.ts           # 4 大考点公式、易错点与例题数据
│   └── ui/                   # 暖纸钴蓝插画风组件库、SVG 图标与全套页面
├── assets/                   # 应用图标、自适应图标、启动屏、主题插画与 9 屏截图
├── plugins/                  # Expo Android Config Plugin（局域网明文 HTTP 支持）
├── backend/                  # FastAPI 服务、PocketBase 迁移脚本与 CLI 管理工具
│   └── modeling/             # 11 维防泄漏特征构造、导出脚本、Orange 工作流与推荐引擎
├── tests/                    # Node 前端单元测试（18 项）+ Python API/模型测试（10 项）
├── app.json                  # Expo 清单与 Android 打包配置
├── eas.json                  # EAS APK 构建配置
├── DEVELOPMENT.md            # 本地联调、Android 编译、试用采集与 Orange 指南
├── README.md                 # 简体中文说明文档
└── README.en.md              # English README
```

</details>

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<a id="roadmap"></a>
## 🗺️ 版本历程与后续规划

<a id="changelog-anchor"></a>
### 当前版本：`v1.1.2`（前端重设计与体验升级）

- [x] **暖纸钴蓝插画风视觉重构**：全面替换 Liquid Glass，推出新应用图标、自适应图标、启动屏与原创概率主题插画，精简 `src/ui/` 逾 2,000 行代码
- [x] **接入 `react-native-svg`**：以矢量 SVG 重写全套导航/交互图标与四大考点定制插画，学习概览新增主干正确率环形图 `AccuracyRing`
- [x] **首页与跨页动线打通**：首页直接呈现四大考点进度条（未练直达对应公式，已练直达对应记录），新增「值得复查」横幅直达入口；修复切回错题本时旧筛选预设残留
- [x] **答题与错题本核心升级**：抽离共享 `StudyPage` / `QuestionBody` 复用；展开提示与提交解析自动滚动定位；错题本改用 `FlatList` 且专项重练支持跟随筛选结果；补齐 Web 端键盘焦点环与空格键选答
- [x] **9 屏新版截图与双语文档同步**：刷新全套移动端截图、压缩插画体积 80%、清理旧版冗余素材

<details>
  <summary><strong>📜 查看历史版本记录（v1.1.1 · v1.1.0 · v1.0.0）</strong></summary>

#### `v1.1.1`
- [x] **消除信心测量干扰**：三档把握度按钮统一为同等视觉权重；「推荐详情」改为仅在提交后展开
- [x] **拆分正确率口径**：首页、本轮完成页与学习概览以主干题正确率为主指标，并列展示主干 / 变式 / 探针明细
- [x] **拦截旧版空信心提交**：后端强制新提交 `confidence` 非空（缺省返回 `422`），保留历史 `null` 兼容
- [x] **支持试用码增量扩容**：`backend.manage issue --append` 原子追加 1–100 个试用码
- [x] **状态与离线规则修复**：统一「值得复查」去重口径；再次答错自动清除本地 `已攻克`；对齐离线第 5 题起追问

#### `v1.1.0`
- [x] 新增三档把握度直交提交与高信心答错「值得复查」标记及筛选
- [x] 题库扩充至 60 题（+24 道配对变式/反例探针追问题），离线样题同步对齐
- [x] 上线非链式追问路由（前 4 题热身避开锚题、第 5 题起触发、每轮每题至多 1 次、主干封顶）
- [x] 新增 PocketBase 迁移 `1796867500_add_confidence_and_followups.js`，修复同源 Web 自动连接与 `/api/health` 版本号

#### `v1.0.0`
- [x] 完成概率基础 4 大知识点、36 道题库及测试/试用账号隔离
- [x] 四标签主框架、持久化登录与运行时服务地址配置、切后台暂停计时
- [x] 错题本、收藏夹、本地专项巩固重练、概率公式易错点速查与签名 Release APK 链路

</details>

### 后续规划（`v1.2+`）

- [ ] 完成阶段 1 正式采集，输出配对追问统计与把握度防泄漏消融评估报告
- [ ] 支持按知识点自定义题量与专项限时测验模式
- [ ] 探索深色主题配色与更多数学专题题库扩展

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<!-- REFERENCE LINKS & BADGES -->
[version-shield]: https://img.shields.io/badge/Version-v1.1.2-1E49E7?style=for-the-badge
[platform-shield]: https://img.shields.io/badge/Platform-Android%20%7C%20Web-141B33?style=for-the-badge&logo=android&logoColor=FFDA38
[expo-shield]: https://img.shields.io/badge/Expo-58-141B33?style=for-the-badge&logo=expo&logoColor=white
[rn-shield]: https://img.shields.io/badge/React_Native-0.88-1E49E7?style=for-the-badge&logo=react&logoColor=white
[svg-shield]: https://img.shields.io/badge/RN_SVG-15.16-FFDA38?style=for-the-badge&logo=svg&logoColor=141B33
[fastapi-shield]: https://img.shields.io/badge/FastAPI-0.115+-067353?style=for-the-badge&logo=fastapi&logoColor=white
[pb-shield]: https://img.shields.io/badge/PocketBase-0.40-145890?style=for-the-badge&logo=pocketbase&logoColor=white
[orange-shield]: https://img.shields.io/badge/Orange3-3.41-F5BA19?style=for-the-badge&logo=orange&logoColor=141B33

[changelog-anchor]: #changelog-anchor
[dev-guide]: DEVELOPMENT.md "开发、部署与实验指南"
[releases-url]: https://github.com/xxxxxx-22/zhilian-learning-app/releases "GitHub Releases 下载页"
[expo-url]: https://expo.dev/ "Expo 官网"
[rn-url]: https://reactnative.dev/ "React Native 官网"
[svg-url]: https://github.com/software-mansion/react-native-svg "react-native-svg"
[fastapi-url]: https://fastapi.tiangolo.com/ "FastAPI 官网"
[pb-url]: https://pocketbase.io/ "PocketBase 官网"
[orange-url]: https://orangedatamining.com/ "Orange Data Mining"
