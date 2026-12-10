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
  <img src="assets/icon.png" alt="ZhiLian Logo" width="84" height="84">

  <h1 align="center">ZhiLian · 知练</h1>

  <p align="center">
    Adaptive Mobile Practice App for Probability Basics · Material 3 × Liquid Glass
    <br />
    <a href="README.md">简体中文</a> · <strong>English</strong>
    <br />
    <br />
    <a href="#core-features">Features</a>
    &middot;
    <a href="#screenshots">Screenshots</a>
    &middot;
    <a href="DEVELOPMENT.md"><strong>Development &amp; Deployment Guide (DEVELOPMENT.md) »</strong></a>
    &middot;
    <a href="#roadmap">Roadmap</a>
  </p>
</div>

<!-- TABLE OF CONTENTS -->
<details>
  <summary>Table of Contents</summary>
  <ol>
    <li>
      <a href="#about-the-project">About The Project</a>
      <ul>
        <li><a href="#built-with">Built With</a></li>
      </ul>
    </li>
    <li><a href="#core-features">Key Features (v1.0.0)</a></li>
    <li><a href="#screenshots">Screenshots</a></li>
    <li><a href="#curriculum">Curriculum &amp; Question Bank</a></li>
    <li><a href="#getting-started">Development &amp; Deployment</a></li>
    <li><a href="#project-structure">Project Structure</a></li>
    <li><a href="#roadmap">Version &amp; Roadmap</a></li>
    <li><a href="#acknowledgments">Acknowledgments</a></li>
  </ol>
</details>

---

<!-- ABOUT THE PROJECT -->
<a id="about-the-project"></a>
## About The Project

**ZhiLian (知练)** is a mobile multiple-choice practice and learning-analytics app focused on **Probability Basics**. Built with **Material Design 3** structural clarity, **Ionic**-inspired compact card ergonomics, and **Liquid Glass** translucent depth, it targets real Android devices as well as Web preview.

The architecture strictly isolates **objective performance statistics** from **ML-estimated correctness probabilities**, prevents pre-attempt data leakage, and keeps local review drills separated from formal experiment collection data:

- **Objective vs. Estimated Separation**: Overview separates factual accuracy and latency from model-predicted probability estimates.
- **Leakage-Free Recommendation Loop**: 11 pre-attempt numerical features are computed strictly from attempts *before* question $t$, paired with rule guardrails.
- **Offline Out-of-the-Box + Runtime Server Config**: Works offline immediately with 12 built-in sample questions, or connects to any LAN/HTTPS backend at runtime without rebuilding the APK.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

### Built With

* [![Expo][expo-shield]][expo-url] — Cross-platform bundling and native Android prebuild (Expo SDK 58)
* [![React Native][rn-shield]][rn-url] — Unified Android & Web UI (RN 0.88 + TypeScript)
* [![FastAPI][fastapi-shield]][fastapi-url] — Session auth, grading snapshots, and recommendation API
* [![PocketBase][pb-shield]][pb-url] — Local-first data persistence and isolated participant accounts
* [![Orange3][orange-shield]][orange-url] — Offline grouped cross-validation and `.pkcls` inference

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- CORE FEATURES -->
<a id="core-features"></a>
## Key Features (v1.0.0)

- **Material 3 Four-Tab Shell**
  - Clean bottom navigation (**Practice / Mistakes / Overview / Profile**) with consistent-stroke geometric icons; automatically hides during active practice, drills, and full-screen formula lookup.
- **Dual Mode & Runtime Server Configuration**
  - Ships with 12 sample questions for instant offline use; includes an expandable **"Connect Online Server"** panel with `/api/health` probing, Android loopback-IP hints, persistent server URLs, and persistent login sessions across app restarts.
- **Focused Practice & Behavioral Telemetry**
  - Automatic per-question timer that **pauses while backgrounded or screen-locked**, tracking hint usage and option switches accurately; includes Android haptic vibration feedback, optional timer hiding, and one-tap question bookmarking.
- **Adaptive Selection & Transparent Debug Panel**
  - Supports `collect_only` (balanced coverage across knowledge point × difficulty), `cold_start` (first 4 baseline questions), and `model_active` (wrong-streak consolidation guardrail when $\ge 2$ consecutive misses occur + `[0.55, 0.80]` optimal zone targeting `0.68`), with an expandable candidate-score debug drawer.
- **Mistake Notebook, Bookmarks & Local Drills**
  - Filterable across **Mistakes / Bookmarks / All Attempts** and all 4 knowledge points with full expandable option breakdowns and explanations; run **local consolidation drills** that mark cleared mistakes as mastered without polluting backend study records.
- **Probability Formula & Pitfall Quick Reference**
  - Structured Unicode formulas, common traps, and worked examples for all 4 topics, accessible from both the Home quick-action grid and Profile tab.
- **Dual-Card Learning Overview**
  - **Actual Performance** shows total/recent accuracy, average time, a **12-question recent outcome trend**, current/best streaks, hint & option-change rates, and per-topic progress bars; **Model Estimates** renders a distinct cool-blue card for pre-attempt predicted probabilities.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- SCREENSHOTS -->
<a id="screenshots"></a>
## Screenshots

Captured directly from the running mobile viewport:

<div align="center">
  <table>
    <tr>
      <td align="center">
        <img src="assets/screenshots/home.png" alt="Home Screen" width="220" />
        <br />
        <sub><b>Home</b> · Live stats, weak-topic hint &amp; quick actions</sub>
      </td>
      <td align="center">
        <img src="assets/screenshots/practice.png" alt="Practice &amp; Explanation" width="220" />
        <br />
        <sub><b>Practice</b> · Verdict highlights, explanation &amp; bookmark</sub>
      </td>
      <td align="center">
        <img src="assets/screenshots/review.png" alt="Mistake Notebook" width="220" />
        <br />
        <sub><b>Mistake Notebook</b> · Filters, drill CTA &amp; review card</sub>
      </td>
    </tr>
  </table>
  <table>
    <tr>
      <td align="center">
        <img src="assets/screenshots/overview.png" alt="Learning Overview" width="220" />
        <br />
        <sub><b>Overview</b> · KPI grid, recent trend &amp; topic bars</sub>
      </td>
      <td align="center">
        <img src="assets/screenshots/formulas.png" alt="Formula Quick Reference" width="220" />
        <br />
        <sub><b>Formulas</b> · Core formulas, pitfalls &amp; worked example</sub>
      </td>
    </tr>
  </table>
</div>

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- CURRICULUM -->
<a id="curriculum"></a>
## Curriculum & Question Bank

The repository includes **36** Probability Basics multiple-choice questions with strict test/pilot isolation:

| Code | Topic | Core Coverage |
| :--- | :--- | :--- |
| `classical_prob` | Classical Probability & Events | Finite equiprobable spaces, inclusion-exclusion, sampling without replacement |
| `conditional_prob` | Conditional Probability & Multiplication | `P(B\|A)` definition, reduced sample space, sequential sampling |
| `independence` | Independence & Mutual Exclusivity | Independent product rule, distinguishing mutual exclusivity vs. independence, at-least-once |
| `expectation_variance` | Expectation & Variance Properties | Bernoulli & discrete expectation, `E(aX+b)`, `D(aX+b) = a²D(X)` |

- **Public Sample Bank (12 items)**: Available offline and for the `DEMO-2026` test account (2 basic + 1 advanced per topic).
- **Formal Pilot Bank (24 items)**: Served exclusively to online pilot accounts; question endpoints never leak answers or explanations prior to submission.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- GETTING STARTED -->
<a id="getting-started"></a>
## Development & Deployment

To keep this README focused on product capabilities, **all local setup instructions, Android APK build steps, LAN debugging, pilot code issuance, Orange model training/serving, and automated checks** live in a dedicated guide:

👉 **[Development, Deployment & Experiment Guide (DEVELOPMENT.md)](DEVELOPMENT.md)**

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- PROJECT STRUCTURE -->
<a id="project-structure"></a>
## Project Structure

```text
├── src/                # React Native UI, design tokens, state machines, formula guides & sample bank
│   └── ui/             # Material 3 + Liquid Glass primitives and screens
├── assets/             # App icon, adaptive icon, splash icon & UI screenshots
├── plugins/            # Expo Android Config Plugin (cleartext LAN HTTP support)
├── backend/            # FastAPI server, PocketBase migrations & CLI manager
│   └── modeling/       # Feature builder, dataset exporter, Orange workflow & recommender
├── tests/              # TypeScript/Node unit tests & Python API/modeling tests
├── app.json            # Expo app manifest & Android config
├── eas.json            # EAS APK build profiles
├── README.md           # Simplified Chinese README
└── DEVELOPMENT.md      # Local dev, Android APK build, pilot study & Orange guide
```

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- ROADMAP -->
<a id="roadmap"></a>
## Version & Roadmap

<a id="changelog-anchor"></a>
### Current Release: `v1.0.0`

- [x] 4 Probability Basics topics, 36 questions, and strict test/pilot isolation
- [x] Material 3 × Liquid Glass UI overhaul with 4-tab navigation
- [x] Persistent login session, runtime server configuration, and background timer pause
- [x] Mistake Notebook, Bookmarks, local consolidation drills, and Formula Quick Reference
- [x] Recent 12-item outcome timeline, streaks, and separated Actual vs. Model Overview cards
- [x] Signed standalone Android Release APK build pipeline

### Planned (`v1.1+`)

- [ ] Real pilot batch evaluation report and cross-validated model comparison
- [ ] Custom topic/length timed quiz mode
- [ ] Dark theme support and multi-topic question bank expansion

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- ACKNOWLEDGMENTS -->
<a id="acknowledgments"></a>
## Acknowledgments

* [Expo](https://expo.dev/) & [React Native](https://reactnative.dev/)
* [FastAPI](https://fastapi.tiangolo.com/) & [PocketBase](https://pocketbase.io/)
* [Orange Data Mining](https://orangedatamining.com/)
* [Android Compose Samples](https://github.com/android/compose-samples) · [Ionic Framework](https://ionicframework.com/) · [Liquid Glass UI](https://liquidglass.onemorethink.dev/)
* [Best-README-Template](https://github.com/othneildrew/Best-README-Template)

<p align="right">(<a href="#readme-top">back to top</a>)</p>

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
