<a id="readme-top"></a>

<div align="center">

[![Version][version-shield]][changelog-anchor]
[![Platform][platform-shield]][dev-guide]
[![Expo][expo-shield]][expo-url]
[![React Native][rn-shield]][rn-url]
[![FastAPI][fastapi-shield]][fastapi-url]
[![PocketBase][pb-shield]][pb-url]
[![Orange3][orange-shield]][orange-url]

</div>

<!-- PROJECT LOGO -->
<br />
<div align="center">
  <img src="assets/icon.png" alt="知练 Logo" width="84" height="84">

  <h1 align="center">知练 · ZhiLian</h1>

  <p align="center">
    面向概率基础学习的自适应移动练习 App · Material 3 × Liquid Glass
    <br />
    <strong>简体中文</strong> · <a href="README.en.md">English</a>
    <br />
    <br />
    <a href="#core-features">核心功能</a>
    &middot;
    <a href="#screenshots">界面预览</a>
    &middot;
    <a href="DEVELOPMENT.md"><strong>运行与部署指南 (DEVELOPMENT.md) »</strong></a>
    &middot;
    <a href="#roadmap">版本路线图</a>
  </p>
</div>

<!-- TABLE OF CONTENTS -->
<details>
  <summary>目录</summary>
  <ol>
    <li>
      <a href="#about-the-project">关于知练</a>
      <ul>
        <li><a href="#built-with">技术栈</a></li>
      </ul>
    </li>
    <li><a href="#core-features">核心功能（v1.0.0）</a></li>
    <li><a href="#screenshots">界面预览</a></li>
    <li><a href="#curriculum">知识点覆盖与题库结构</a></li>
    <li><a href="#getting-started">运行、联调与打包指南</a></li>
    <li><a href="#project-structure">项目结构</a></li>
    <li><a href="#roadmap">版本与路线图</a></li>
    <li><a href="#acknowledgments">致谢</a></li>
  </ol>
</details>

---

<!-- ABOUT THE PROJECT -->
<a id="about-the-project"></a>
## 关于知练

**知练（ZhiLian）** 是一款聚焦 **「概率基础（Probability Basics）」** 的移动端单选练习与学习反馈应用。项目融合 **Material Design 3** 的清晰层级结构、**Ionic** 的紧凑卡片信息节奏与 **Liquid Glass** 通透玻璃质感，针对 Android 真机与 Web 端提供流畅轻量的练习体验。

在架构与实验设计上，知练将**客观学习统计**与**模型预测选题**严格隔离，避免答题前数据泄漏，并把本地巩固重练与正式实验采集记录完全解耦：

- **客观与估计分离**：学习概览明确区分“实际作答统计”与“历史行为模型预测参考”，如实反映练习情况。
- **防泄漏闭环推荐**：仅基于第 $t$ 题之前的作答行为构造 11 项数值特征，结合连错巩固护栏动态决定下一题。
- **开箱即用与灵活联网**：既支持内置 12 道样题离线体验，也可随时在 App 内切换连接局域网或公网服务，无需重新编译 APK。

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

### 技术栈

* [![Expo][expo-shield]][expo-url] — 跨平台构建与资源打包（Expo SDK 58）
* [![React Native][rn-shield]][rn-url] — Android 原生与 Web 统一界面（RN 0.88 + TypeScript）
* [![FastAPI][fastapi-shield]][fastapi-url] — 鉴权会话、判分快照与推荐推理接口
* [![PocketBase][pb-shield]][pb-url] — 轻量本地数据存储与练习码账号隔离
* [![Orange3][orange-shield]][orange-url] — 离线交叉验证评估与 `.pkcls` 在线推理

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<!-- CORE FEATURES -->
<a id="core-features"></a>
## 核心功能（v1.0.0）

- **Material 3 四标签主框架**
  - 采用 **练习 / 错题本 / 概览 / 我的** 底部导航与自定义一致线宽几何图标；进入答题、专项重练或公式全屏页时自动隐藏底栏以保持专注。
- **双模式与运行时服务配置**
  - 默认内置 12 道样题支持离线开箱使用；入口页提供 **「连接在线服务」** 面板，支持一键探测 `/api/health`、识别 Android 局域网回环提示、持久化服务地址与登录态，并在离线预览与在线模式间自由切换。
- **专注答题与精细行为埋点**
  - 自动计时并在**切后台或锁屏时暂停计时**，保证作答耗时真实准确；记录提示查看与选项切换次数，支持 Android 触感震动反馈、隐藏计时器偏好与解析页一键收藏。
- **自适应推荐与透明调试面板**
  - 支持 `collect_only`（知识点 × 难度均衡采集）、`cold_start`（前 4 题基础摸底）与 `model_active`（连错 $\ge 2$ 题触发基础巩固护栏 + `[0.55, 0.80]` 适中挑战区趋近 `0.68`），并在答题页提供可折叠的「推荐详情」面板展示候选池预测概率与选题理由。
- **错题本、收藏夹与本地专项重练**
  - 按「错题本 / 收藏夹 / 全部记录」及 4 大知识点交叉筛选，展开即可回看完整选项对照与解析；支持发起**本地专项巩固重练**，答对后自动标记为`已攻克`并更新角标，且不污染正式采集数据。
- **概率公式与易错点速查**
  - 内置 4 大考点的核心公式（Unicode 原生排版）、常见易错陷阱与例题速览，可在首页快捷入口与「我的」页随时折叠查阅。
- **双卡片学习概览**
  - 「实际表现」展示累计题数、总正确率、近 5 题正确率、平均耗时、**近期 12 题作答走势**、连对纪录、提示/改选率及知识点进度条；「模型估计」使用独立冷蓝卡片展示各知识点最新答题前预测概率参考。

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<!-- SCREENSHOTS -->
<a id="screenshots"></a>
## 界面预览

以下截图均在移动端视口下实机/本地预览截取：

<div align="center">
  <table>
    <tr>
      <td align="center">
        <img src="assets/screenshots/home.png" alt="主题首页" width="220" />
        <br />
        <sub><b>主题首页</b> · 统计条、薄弱提示与快捷入口</sub>
      </td>
      <td align="center">
        <img src="assets/screenshots/practice.png" alt="答题与解析" width="220" />
        <br />
        <sub><b>答题与解析</b> · 错题高亮、解析与一键收藏</sub>
      </td>
      <td align="center">
        <img src="assets/screenshots/review.png" alt="错题本与记录" width="220" />
        <br />
        <sub><b>错题本</b> · 多维筛选、专项重练与解析展开</sub>
      </td>
    </tr>
  </table>
  <table>
    <tr>
      <td align="center">
        <img src="assets/screenshots/overview.png" alt="学习概览" width="220" />
        <br />
        <sub><b>学习概览</b> · 核心指标、近期走势与知识点进度</sub>
      </td>
      <td align="center">
        <img src="assets/screenshots/formulas.png" alt="公式速查" width="220" />
        <br />
        <sub><b>公式速查</b> · 考点公式、易错点与例题速览</sub>
      </td>
    </tr>
  </table>
</div>

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<!-- CURRICULUM -->
<a id="curriculum"></a>
## 知识点覆盖与题库结构

仓库内置 **36 道**概率基础单选题，测试账号与正式试用账号题库严格隔离：

| 知识点编码 | 中文名称 | 核心覆盖内容 |
| :--- | :--- | :--- |
| `classical_prob` | 古典概型与事件运算 | 等可能样本空间、并集容斥公式、不放回抽样 |
| `conditional_prob` | 条件概率与乘法公式 | `P(B\|A)` 定义、缩减样本空间、连续不放回抽样 |
| `independence` | 事件独立性与互斥辨析 | 独立乘法公式、互斥与独立区分、至少发生一次 |
| `expectation_variance` | 期望与方差性质 | 两点分布与离散期望、`E(aX+b)`、`D(aX+b) = a²D(X)` |

- **公开样题（12 题）**：用于离线预览与测试账号（`DEMO-2026`），每个知识点包含 2 道基础题 + 1 道进阶题。
- **正式题库（24 题）**：仅在在线服务为正式试用账号下发；出题接口严格隐藏答案与解析，判分基于服务端会话快照。

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<!-- GETTING STARTED -->
<a id="getting-started"></a>
## 运行、联调与打包指南

为保持本说明简洁聚焦产品能力，**所有环境配置、本地联调、Android APK 打包、正式试用发码、Orange 离线训练接入及自动化测试命令**均已整理至独立操作文档：

👉 **[查看完整开发、部署与实验指南（DEVELOPMENT.md）](DEVELOPMENT.md)**

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<!-- PROJECT STRUCTURE -->
<a id="project-structure"></a>
## 项目结构

```text
├── src/                # React Native 前端界面、主题 Token、状态机、公式速查与本地样题
│   └── ui/             # Material 3 + Liquid Glass 组件库与各功能页面
├── assets/             # 应用图标、自适应图标、启动屏与界面预览截图
├── plugins/            # Expo Android Config Plugin（局域网明文 HTTP 支持）
├── backend/            # FastAPI 服务、PocketBase 迁移脚本与 CLI 管理工具
│   └── modeling/       # 特征构造、数据集导出、Orange 评估工作流与推荐引擎
├── tests/              # TypeScript/Node 前端单元测试与 Python API/模型测试
├── app.json            # Expo 应用配置
├── eas.json            # EAS APK 构建配置
├── README.en.md        # 英文版说明文档
└── DEVELOPMENT.md      # 本地联调、Android 打包、试用采集与 Orange 实验指南
```

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<!-- ROADMAP -->
<a id="roadmap"></a>
## 版本与路线图

<a id="changelog-anchor"></a>
### 当前版本：`v1.0.0`

- [x] 完成概率基础 4 大知识点、36 道题库及测试/试用账号隔离
- [x] Material 3 × Liquid Glass 全套界面重构与 4 标签主框架
- [x] 登录态与服务地址持久化，支持局域网联调与切后台暂停计时
- [x] 错题本、收藏夹、本地专项巩固重练与概率公式易错点速查
- [x] 近期作答走势与连对统计，严格隔离“实际表现”与“模型估计”
- [x] 支持导出可直接安装于 Android 真机的签名 Release APK

### 后续规划（`v1.1+`）

- [ ] 扩充正式采集批次样本并发布真实模型评估对比报告
- [ ] 支持按知识点自定义题量与专项限时测验模式
- [ ] 增加深色模式主题与多主题题库扩展能力

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

---

<!-- ACKNOWLEDGMENTS -->
<a id="acknowledgments"></a>
## 致谢

本项目的界面设计与工程实现参考了以下优秀的开源生态与设计体系：

* [Expo](https://expo.dev/) & [React Native](https://reactnative.dev/)
* [FastAPI](https://fastapi.tiangolo.com/) & [PocketBase](https://pocketbase.io/)
* [Orange Data Mining](https://orangedatamining.com/)
* [Android Compose Samples](https://github.com/android/compose-samples) · [Ionic Framework](https://ionicframework.com/) · [Liquid Glass UI](https://liquidglass.onemorethink.dev/)
* [Best-README-Template](https://github.com/othneildrew/Best-README-Template)

<p align="right">(<a href="#readme-top">返回顶部</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->
[version-shield]: https://img.shields.io/badge/Version-v1.0.0-086356?style=for-the-badge
[platform-shield]: https://img.shields.io/badge/Platform-Android%20%7C%20Web-12806E?style=for-the-badge
[expo-shield]: https://img.shields.io/badge/Expo-58-1B1F23?style=for-the-badge&logo=expo&logoColor=white
[expo-url]: https://expo.dev/
[rn-shield]: https://img.shields.io/badge/React_Native-0.88-20232A?style=for-the-badge&logo=react&logoColor=61DAFB
[rn-url]: https://reactnative.dev/
[fastapi-shield]: https://img.shields.io/badge/FastAPI-0.115+-009688?style=for-the-badge&logo=fastapi&logoColor=white
[fastapi-url]: https://fastapi.tiangolo.com/
[pb-shield]: https://img.shields.io/badge/PocketBase-0.40-B8DBE4?style=for-the-badge&logo=pocketbase&logoColor=102D31
[pb-url]: https://pocketbase.io/
[orange-shield]: https://img.shields.io/badge/Orange3-3.41-FF9800?style=for-the-badge&logo=orange&logoColor=white
[orange-url]: https://orangedatamining.com/
[dev-guide]: DEVELOPMENT.md
