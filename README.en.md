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
    <li><a href="#core-features">Key Features (v1.1.1)</a></li>
    <li><a href="#screenshots">Screenshots</a></li>
    <li><a href="#curriculum">Curriculum &amp; Question Bank</a></li>
    <li><a href="#getting-started">Development &amp; Deployment</a></li>
    <li><a href="#project-structure">Project Structure</a></li>
    <li><a href="#roadmap">Version &amp; Roadmap</a></li>
  </ol>
</details>

---

<!-- ABOUT THE PROJECT -->
<a id="about-the-project"></a>
## About The Project

**ZhiLian (知练)** is a mobile multiple-choice practice and learning-analytics app focused on **Probability Basics**. Built with **Material Design 3** structural clarity, **Ionic**-inspired compact card ergonomics, and **Liquid Glass** translucent depth, it targets real Android devices as well as Web preview.

The architecture strictly isolates **objective performance statistics** from **ML-estimated correctness probabilities**, prevents pre-attempt data leakage, and keeps local review drills separated from formal experiment collection data:

- **Objective vs. Estimated Separation**: Overview separates factual accuracy and latency from model-predicted probability estimates.
- **Leakage-Free Recommendation & Follow-Ups**: 11 pre-attempt numerical features are computed strictly from attempts *before* question $t$, paired with rule guardrails and non-chaining follow-ups keyed on pre-grading confidence.
- **Offline Out-of-the-Box + Runtime Server Config**: Works offline immediately with 20 built-in sample questions (12 base + 8 variant/probe), auto-connects on same-origin hosted Web builds, or switches to any LAN/public backend at runtime without rebuilding the APK.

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
## Key Features (v1.1.1)

- **Liquid Glass Redesign & Four-Tab Shell**
  - Redesigned across `src/ui/` with zero new native dependencies: dual-lens Liquid Glass surfaces and ambient backdrop, a floating sliding-thumb bottom bar (**Practice / Mistakes / Overview / Profile**), consistent-stroke geometric icons, and reduced-motion support; automatically hides during active practice, drills, and full-screen formula lookup.
- **Dual Mode & Runtime Server Configuration**
  - Ships with 12 base sample questions and 8 paired variant/probe items for instant offline use; same-origin Web builds served by FastAPI auto-connect automatically; includes an expandable **"Connect Online Server"** panel with `/api/health` probing (including `v1.1.1` version reporting), Android loopback-IP hints, persistent server URLs, and persistent login sessions across restarts.
- **Focused Practice & 3-Tier Confidence Telemetry**
  - After picking an option, tap **"Guess / Unsure / Sure"** directly to submit (all three tiers share equal visual weight to avoid rating bias) and capture confidence *before* grading; high-confidence wrong answers are flagged **"Worth Reviewing"**; the per-question timer **pauses while backgrounded or screen-locked**, tracking hint usage and option switches alongside Android haptics, optional timer hiding, and bookmarking. Progress separates `base x / N` from follow-up badges without incrementing the base counter during follow-ups.
- **Adaptive Selection, Non-Chaining Follow-Ups & Debug Panel**
  - Supports `collect_only` (balanced coverage across knowledge point × difficulty), `cold_start` (first 4 baseline questions), and `model_active` (wrong-streak consolidation guardrail when $\ge 2$ consecutive misses occur + `[0.55, 0.80]` optimal zone targeting `0.68`).
  - Enables **non-chaining follow-ups** in both `collect_only` and `model_active`: the first 4 warmup steps avoid anchors and never trigger follow-ups; starting at step 5, answering an anchor correctly triggers a **variant** on low/medium confidence (`guess` / `unsure`) or a **counterexample probe** on high confidence (`sure`), served at most once per round and always returning to a base item afterward. The expandable recommendation drawer is shown **only after submission** so predicted probabilities never anchor self-ratings.
- **Mistake Notebook, Bookmarks & Local Drills**
  - Filterable across **Mistakes / Bookmarks / All**, the **"Worth Reviewing"** high-confidence-wrong filter, and all 4 knowledge points with full expandable option breakdowns and explanations; run **local consolidation drills** that mark cleared mistakes as mastered without polluting backend study records.
- **Probability Formula & Pitfall Quick Reference**
  - Structured Unicode formulas, common traps, and worked examples for all 4 topics, accessible from both the Home quick-action grid and Profile tab.
- **Dual-Card Learning Overview**
  - **Actual Performance** leads with **base-question accuracy** and breaks out **base / variant / probe** counts and rates separately (keeping cross-learner comparisons fair despite differing follow-ups), alongside recent accuracy, average time, a **12-question recent outcome trend**, current/best streaks, hint & option-change rates, and per-topic confidence, follow-up, and progress bars (tapping a topic jumps straight to the matching Mistake Notebook filter); **Model Estimates** renders a distinct cool-blue card for pre-attempt predicted probabilities.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- SCREENSHOTS -->
<a id="screenshots"></a>
## Screenshots

Captured directly from the running mobile viewport (currently showing `v1.0.0` screenshots; updated `v1.1.0` captures pending real-device walkthrough):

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

The repository includes **60** Probability Basics multiple-choice questions (36 base + 24 paired follow-up items) with strict test/pilot isolation:

| Code | Topic | Core Coverage |
| :--- | :--- | :--- |
| `classical_prob` | Classical Probability & Events | Finite equiprobable spaces, inclusion-exclusion, sampling without replacement |
| `conditional_prob` | Conditional Probability & Multiplication | `P(B\|A)` definition, reduced sample space, sequential sampling |
| `independence` | Independence & Mutual Exclusivity | Independent product rule, distinguishing mutual exclusivity vs. independence, at-least-once |
| `expectation_variance` | Expectation & Variance Properties | Bernoulli & discrete expectation, `E(aX+b)`, `D(aX+b) = a²D(X)` |

- **Public Sample Bank (20 items)**: Available offline and for the `DEMO-2026` test account — 12 base items (2 basic + 1 advanced per topic, including 1 anchor each) plus 8 paired follow-ups (4 variants + 4 probes); a round completes all 12 base items (**12–16 items** total).
- **Formal Pilot Bank (40 items)**: Served exclusively to online pilot accounts — 24 base items (6 per topic, including 2 anchors each) plus 16 paired follow-ups (8 variants + 8 probes); a round completes all 24 base items (**24–32 items** total). Question endpoints never leak answers or explanations prior to submission.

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
### Current Release: `v1.1.1`

- [x] **Eliminated confidence rating bias**: equalized visual weight across all 3 confidence buttons (removed the standout gradient/shadow on "Sure") and moved the recommendation drawer to post-submit only
- [x] **Comparable accuracy breakdown**: Home, completion, and Overview screens lead with **base-question accuracy** and display separate **base / variant / probe** counts and percentages
- [x] **Blocked legacy null-confidence writes**: backend requires non-null `confidence` on all new submissions (`422` upgrade prompt) while keeping legacy `null` history reads and replays compatible
- [x] **Incremental pilot-code expansion**: `backend.manage issue --append` (1–100) atomically appends new codes while keeping existing codes and accounts intact
- [x] **State & offline parity fixes**: unified deduplicated "Worth Reviewing" counts across Home/Overview/Mistakes, cleared local `masteredIds` on subsequent misses, and aligned offline mode to step 5+ follow-ups with non-anchor warmup items

### Previous Release: `v1.1.0`

- [x] 3-tier confidence direct-submit (`guess` / `unsure` / `sure`) with "Worth Reviewing" tagging and filtering for high-confidence misses
- [x] Expanded bank to 60 items (+24 paired variant/probe follow-ups), with offline sample parity
- [x] Non-chaining follow-up routing (4-step warmup off anchors, step 5+ triggers, once per round, capped base count)
- [x] Zero-dependency Liquid Glass UI redesign, Overview → Mistake Notebook cross-tab jump, and `nᵏ` formula formatting fix
- [x] Added PocketBase migration `1796867500_add_confidence_and_followups.js` (nullable `confidence` preserving legacy attempts), fixed same-origin Web auto-connect, and exposed `version` on `/api/health`

### Previous Release: `v1.0.0`

- [x] 4 Probability Basics topics, 36 questions, and strict test/pilot isolation
- [x] Material 3 × Liquid Glass UI overhaul with 4-tab navigation
- [x] Persistent login session, runtime server configuration, and background timer pause
- [x] Mistake Notebook, Bookmarks, local consolidation drills, and Formula Quick Reference
- [x] Recent 12-item outcome timeline, streaks, and separated Actual vs. Model Overview cards
- [x] Signed standalone Android Release APK build pipeline

### Planned (`v1.2+`)

- [ ] Stage 1 pilot collection, paired follow-up statistics, and leakage-free confidence ablation report
- [ ] Updated `v1.1.0` device screenshots
- [ ] Custom topic/length timed quiz mode
- [ ] Dark theme support and multi-topic question bank expansion

<p align="right">(<a href="#readme-top">back to top</a>)</p>

<!-- MARKDOWN LINKS & IMAGES -->
[version-shield]: https://img.shields.io/badge/Version-v1.1.1-086356?style=for-the-badge
[changelog-anchor]: #changelog-anchor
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
