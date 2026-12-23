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
  <img src="assets/icon.png" alt="ZhiLian App Icon" width="92" height="92" />
</a>

<h1>ZhiLian · 知练</h1>

<p>
  <strong>Adaptive Mobile Practice &amp; Learning-Analytics App for Probability Basics</strong>
  <br />
  Warm Paper &amp; Cobalt Illustrated UI · Neutral Confidence Calibration · Non-Chaining Follow-Ups · Leakage-Free ML Loop
</p>

<p>
  <a href="README.md">简体中文</a> &nbsp;·&nbsp; <strong>English</strong>
</p>

<p>
  <a href="#screenshots">Screenshots</a>
  &nbsp;&middot;&nbsp;
  <a href="#architecture">Architecture</a>
  &nbsp;&middot;&nbsp;
  <a href="#core-features">Features</a>
  &nbsp;&middot;&nbsp;
  <a href="#curriculum">Curriculum</a>
  &nbsp;&middot;&nbsp;
  <a href="DEVELOPMENT.md"><strong>Dev &amp; Deploy Guide »</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="http://47.123.3.22:8000"><strong>Live Web</strong></a>
  &nbsp;&middot;&nbsp;
  <a href="https://github.com/xxxxxx-22/zhilian-learning-app/releases"><strong>Download APK</strong></a>
</p>

</div>

---

<!-- TABLE OF CONTENTS -->
<details>
  <summary><strong>📑 Table of Contents (click to expand / collapse)</strong></summary>

  1. [About The Project](#about-the-project)
     - [Design Pillars](#design-pillars)
     - [Built With](#built-with)
  2. [Visual Showcase (All 9 Screens)](#screenshots)
  3. [Adaptive Practice & 3-Layer Hybrid Loop](#architecture)
  4. [Stage 2 Modeling & Calibration Results](#results)
  5. [Key Features & v1.2.0 Highlights](#core-features)
  6. [Curriculum & Question Bank](#curriculum)
  7. [Quick Start & Deployment](#getting-started)
  8. [Project Structure](#project-structure)
  9. [Version History & Roadmap](#roadmap)
</details>

---

<a id="about-the-project"></a>
## 🎯 About The Project

**ZhiLian (知练)** is a mobile multiple-choice practice, metacognitive calibration, and learning-analytics app tailored to **Probability Basics**, delivering a unified experience across **real Android devices** and **Web**. `v1.1.2` introduced the **Warm Cream (`#FEFAF2`) × Cobalt Blue (`#1E49E7`) × Golden Yellow (`#FFDA38`)** illustrated design system via `react-native-svg`; `v1.2.0` ships the live ML model trained on **606 formal pilot attempts** and the **3-layer hybrid recommendation strategy**.

> [!IMPORTANT]
> **Research-Grade Data Isolation**: ZhiLian strictly separates **objective performance metrics** from **ML-estimated probabilities**. All 11 numerical features are computed solely from attempts *prior* to question `t` to eliminate pre-attempt data leakage, and local review drills **never write** to the formal backend `attempts` table.

<a id="design-pillars"></a>
### Design Pillars

<div align="center">

| Pillar | Core Mechanism | Pedagogical / Experimental Problem Solved |
| :--- | :--- | :--- |
| **⚖️ Neutral Confidence Capture** | Direct submit via 3 equal-weight tiers: `Guess` / `Unsure` / `Sure` | Eliminates visual anchoring and records honest self-confidence before grading |
| **🧭 Non-Chaining Follow-Ups** | 4-step warmup off anchors; step 5+ anchor hits trigger a **Variant** or **Probe** | Separates lucky guesses from overconfident misconceptions while capping base round length |
| **📊 Objective vs. Estimated Split** | Overview isolates **Actual Performance** (base / variant / probe) from **Model Estimates** | Keeps cross-learner accuracy fair despite differing follow-ups and makes calibration inspectable |
| **🔌 Offline-Ready + Runtime Switching** | 20 built-in offline sample items; same-origin Web auto-connect; in-app server switcher | Zero-config preview out of the box, plus LAN/public switching without rebuilding the APK |

</div>

<a id="built-with"></a>
### Built With

| Layer | Technologies | Version / Responsibility |
| :--- | :--- | :--- |
| **Mobile & Web UI** | [![Expo][expo-shield]][expo-url] [![React Native][rn-shield]][rn-url] [![SVG][svg-shield]][svg-url] | Expo SDK `58` + React Native `0.88` + TypeScript `6.0` + `react-native-svg` icons & accuracy ring |
| **Backend API** | [![FastAPI][fastapi-shield]][fastapi-url] | Python FastAPI session auth, server-side grading snapshots, adaptive routing & `/api/health` |
| **Persistence** | [![PocketBase][pb-shield]][pb-url] | Local-first PocketBase `0.40` bound to loopback only, isolating participant codes and banks |
| **ML & Evaluation** | [![Orange3][orange-shield]][orange-url] | Orange `3.41` (`.pkcls` GUI workflow) + headless scikit-learn `1.7.2` (`.pkl` cloud serving, max parity diff `1.72e-15`) |

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<a id="screenshots"></a>
## 📱 Visual Showcase (`v1.1.2` Redesigned UI)

Captured directly in the mobile viewport (`390 × 844`), covering the full flow from launch and calibration to mistake drills and analytics:

<div align="center">
  <table>
    <tr>
      <td align="center" width="33%">
        <img src="assets/screenshots/entry.png" alt="Entry Screen" width="230" />
        <br />
        <sub><b>Entry</b> · Custom illustration, mode pill &amp; server switcher</sub>
      </td>
      <td align="center" width="33%">
        <img src="assets/screenshots/home.png" alt="Home Screen" width="230" />
        <br />
        <sub><b>Home</b> · Quick shortcuts &amp; 4-topic progress jumpers</sub>
      </td>
      <td align="center" width="33%">
        <img src="assets/screenshots/practice.png" alt="Practice Screen" width="230" />
        <br />
        <sub><b>Practice</b> · Hint toggle &amp; 3 neutral confidence buttons</sub>
      </td>
    </tr>
    <tr>
      <td align="center" width="33%">
        <img src="assets/screenshots/feedback.png" alt="Feedback and Calibration" width="230" />
        <br />
        <sub><b>Feedback</b> · Auto-scroll explanation, bookmark &amp; Worth Reviewing</sub>
      </td>
      <td align="center" width="33%">
        <img src="assets/screenshots/review.png" alt="Mistake Notebook" width="230" />
        <br />
        <sub><b>Mistake Notebook</b> · Topic grid, Worth Reviewing &amp; filtered drills</sub>
      </td>
      <td align="center" width="33%">
        <img src="assets/screenshots/overview.png" alt="Learning Overview" width="230" />
        <br />
        <sub><b>Overview</b> · SVG accuracy ring, role breakdown &amp; recent trend</sub>
      </td>
    </tr>
  </table>
</div>

<details>
  <summary><strong>🖼️ More Screens (Round Completion · Formula Reference · Profile &amp; Preferences)</strong></summary>
  <br />
  <div align="center">
    <table>
      <tr>
        <td align="center" width="33%">
          <img src="assets/screenshots/done.png" alt="Round Completion Summary" width="230" />
          <br />
          <sub><b>Round Summary</b> · Base / Variant / Probe breakdown &amp; review CTA</sub>
        </td>
        <td align="center" width="33%">
          <img src="assets/screenshots/formulas.png" alt="Formula Quick Reference" width="230" />
          <br />
          <sub><b>Formula Reference</b> · 2×2 topic tabs, formulas, pitfalls &amp; example</sub>
        </td>
        <td align="center" width="33%">
          <img src="assets/screenshots/profile.png" alt="Profile and Preferences" width="230" />
          <br />
          <sub><b>Profile</b> · Account counters, timer/haptics toggles &amp; formula accordion</sub>
        </td>
      </tr>
    </table>
  </div>
</details>

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<a id="architecture"></a>
## 🧭 Adaptive Practice & 3-Layer Hybrid Loop

The diagram below shows how selection, pre-grading confidence capture, server snapshots, the **3-layer hybrid recommender**, and isolated local drills fit together (the ML model scores base candidates; confidence rules trigger follow-ups and high-confidence-miss consolidation):

```mermaid
flowchart LR
    A["3-Layer Hybrid Engine<br/>Cold Start / Confidence Rules / all_11 + Guardrails"] --> B["Focused Practice<br/>Select · Timer (pauses in bg) · Hint/Switch telemetry"]
    B --> C["3-Tier Neutral Submit<br/>Guess / Unsure / Sure"]
    C --> D["Server Grading & Snapshot<br/>Persist attempt + 11 pre-attempt features"]
    D --> E{"Grading & Confidence Router"}
    E -- "Wrong + Sure" --> F["Flag 'Worth Reviewing'<br/>& force same-topic L1"]
    E -- "Step >= 5 · Anchor Hit<br/>+ Guess / Unsure" --> G["Variant Follow-Up<br/>(max 1x per anchor)"]
    E -- "Step >= 5 · Anchor Hit<br/>+ Sure" --> H["Counterexample Probe<br/>(max 1x per anchor)"]
    E -- "Regular base / post-followup" --> A
    G --> A
    H --> A
    F -. "Isolated from formal attempts" .-> I["Local Notebook & Consolidation Drill<br/>Mark cleared items Mastered"]
```

<div align="center">

| Layer / Mode | Trigger | Selection & Guardrail Policy | Non-Chaining Follow-Ups |
| :--- | :--- | :--- | :---: |
| `collect_only` | Stage 1 formal collection | Balanced coverage across knowledge point × difficulty (first 4 off anchors) | ✅ Active from step 5 |
| **Layer 1** `cold_start` | `< 4` prior attempts | 1 `L1` non-anchor base item per topic to populate initial features | ➖ Disabled during warmup |
| **Layer 2** Confidence Rules | Post-warmup priority | Step 5+ anchor hits trigger **Variant / Probe**; **high-conf miss** or wrong-streak `>= 2` forces same-topic `L1` (consolidate cap `<= 3`) | ✅ Primary trigger |
| **Layer 3** `model_active` | With `.pkl` / `.pkcls` loaded | No step-up after miss + regular topic streak `<= 2`; first half targets `0.70` in `[0.60, 0.80]`; second half or `max(p̂) < 0.55` uses **candidate median**; tie-breaks by least-seen topic → high-conf/probe weak topic → hash | ✅ Returns to base |

</div>

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<a id="results"></a>
## 📊 Stage 2 Modeling & Calibration Results

Evaluated on the frozen Stage 1 snapshot (**20 formal accounts, 21 completed rounds, 606 `collect_only` attempts**; excluding `DEMO-2026` and external data; `0` missing confidence labels) with a shared **5-fold participant-grouped CV** (`StratifiedGroupKFold`, `random_state=37`) across Orange `3.41` and scikit-learn `1.7.2`:

| Condition (Rows / Features) | Model | AUC | F1 | LogLoss | **Brier** | Confusion `[TN, FP, FN, TP]` |
| :--- | :--- | :---: | :---: | :---: | :---: | :--- |
| `all_11` (606 / 11) | `prevalence` baseline | 0.4190* | 0.7720 | 0.6685 | 0.2375 | `[0, 225, 0, 381]` |
| `all_11` (606 / 11) | `difficulty_only` baseline | 0.5829 | 0.7066 | 0.6357 | 0.2223 | `[55, 170, 80, 301]` |
| **`all_11` (deployed)** | **Logistic Regression** | **0.7430** | **0.7960** | **0.5769** | **0.1930** | **`[119, 106, 59, 322]`** |
| `all_ext` (606 / 19, +prior conf/role) | Logistic Regression | 0.7237 | 0.7718 | 0.6090 | 0.2031 | `[119, 106, 75, 306]` |
| `base_11` (504 base / 11) | Logistic Regression | **0.7506** | 0.7876 | **0.5676** | **0.1880** | `[93, 90, 54, 267]` |
| `base_ext` (504 base / 19) | Logistic Regression | 0.7457 | **0.8006** | 0.5890 | 0.1917 | `[104, 79, 54, 267]` |

- **Strong confidence calibration** (base items, `N=504`): `Guess` **`11.4%`** (4/35) → `Unsure` **`51.1%`** (94/184) → `Sure` **`78.3%`** (223/285).
- **Correct base ≠ boundary mastery** (paired follow-ups, `0` unmatched): `Unsure` hit → Variant **`55.2%`** (16/29); **`Sure` hit → Counterexample Probe `59.2%`** (42/71, i.e. **`40.8%`** missed).
- **Honest model selection**: Adding 8 leakage-free prior-confidence/role features hurt small-sample Brier by `+0.0101` (collinearity & 4 single-tier raters), so **`all_11` Logistic Regression** was deployed (`-0.0445` Brier vs. prevalence, `-0.0293` vs. difficulty), while confidence drives the **hybrid rule layer**.

> [!WARNING]
> **Small-Sample & Methodological Caveats**: *`prevalence` reports pooled out-of-fold AUC (Orange `Test and Score` displays `0.500` for `Constant`).* Across the 20 accounts, 5 averaged `< 5s`/item, 4 rated every item `Sure`, and 1 completed 2 rounds (all retained in the 606-row split and grouped by `user_id`); `response_time_ms` includes confidence selection time; immediate item-level feedback can cause mild confidence drift. Results demonstrate course-scale end-to-end feasibility rather than strong generalization.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<a id="core-features"></a>
## ✨ Key Features & `v1.2.0` Highlights

> [!NOTE]
> **`v1.2.0` (Android `versionCode: 5`) ships the live Stage 2 model and 3-layer hybrid recommendation engine**, unifying frontend and backend versions at `1.2.0` with localized labels for the two new decision reasons (`高信心答错 · 基础巩固` / `相对中位匹配`). Try the [live Web app](http://47.123.3.22:8000) or grab the latest APK from [Releases](https://github.com/xxxxxx-22/zhilian-learning-app/releases/tag/zhilian_v1.2.0) (same V2 signature for in-place upgrades).

### `v1.1.1` → `v1.1.2` Frontend Architecture Diff

```diff
- Visual system: Teal Liquid Glass translucent cards, AmbientCanvas backdrop & floating sliding-thumb dock
+ Visual system: Warm Cream (#FEFAF2) × Cobalt (#1E49E7) × Gold (#FFDA38) illustrated UI + anchored bottom tab bar
- Icons & charts: Hand-assembled React Native View shapes, no circular accuracy chart
+ Icons & charts: Native react-native-svg icon set + 4 custom illustrated TopicIcons + SVG AccuracyRing
- Home & formulas: Static shortcuts; formula screen always opened at default topic
+ Home & formulas: Live 4-topic cards on Home (unpracticed -> matching formula, practiced -> matching log, high-conf misses banner)
- Review & practice: ScrollView list, global drill button, duplicated Practice/Drill card code
+ Review & practice: Virtualized FlatList, filter-aware drills, shared StudyPage/QuestionBody primitives (-2,000+ net LOC)
```

### Core Capabilities

- **🎨 Illustrated Warm-Paper & Cobalt Four-Tab Shell**
  - Anchored 4-tab bar (**Practice / Mistakes / Overview / Profile**) with a live pending-mistakes badge; automatically hides during active practice, drills, and full-screen formula lookup; desktop Web centers cleanly in a `580px` mobile frame with `:focus-visible` keyboard rings.
- **🔌 Dual Mode & Zero-Rebuild Server Switching**
  - Launch straight into **Offline Preview** (12 base + 8 paired follow-up items) with no backend; same-origin hosted Web auto-connects; expand **Connect Online Server** on the entry screen to probe `/api/health`, detect Android loopback hints, and persist server URLs and sessions.
- **🧠 Focused Practice & Neutral 3-Tier Confidence**
  - Pick an option and submit directly via equal-weight **Guess / Unsure / Sure** buttons; pauses the per-question timer when backgrounded or screen-locked; tracks hint opens and option switches; supports Android haptics and optional timer hiding; smoothly auto-scrolls to hints and explanations; reveals the **Recommendation Details** drawer only after submission.
- **📚 Mistake Notebook, Bookmarks & Filtered Local Drills**
  - Powered by `FlatList`, cross-filtering **Mistakes / Bookmarks / All**, a collapsible **4-topic grid**, and **Worth Reviewing**; **Topic Drill / Drill Bookmarks** runs exclusively on the active filtered subset, marking cleared items as `Mastered` (and automatically reverting on future misses) without touching formal backend records.
- **📐 Probability Formula & Pitfall Quick Reference**
  - Structured Unicode formulas, common traps, and worked examples for all 4 topics, deep-linkable directly from Home topic cards or expandable inside Profile.
- **📈 Dual-Card Learning Overview**
  - **Actual Performance**: leads with an SVG **Base Accuracy Ring** and splits **Base / Variant / Probe** counts and rates, plus recent 5-item accuracy, average latency, current/best streaks, a 12-item outcome strip, and per-topic confidence/follow-up breakdowns (tap any practiced topic to jump straight to its records).
  - **Model Estimates**: distinct cool-blue card showing each topic's latest pre-attempt predicted probability and selection rationale.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<a id="curriculum"></a>
## 📖 Curriculum & Question Bank

The repository includes **60** Probability Basics multiple-choice items (**36 base + 24 paired follow-ups**) with strict isolation between test and formal pilot accounts:

| Code | Topic | Core Coverage | Public Sample (Base + Follow-Up) | Formal Pilot (Base + Follow-Up) |
| :--- | :--- | :--- | :---: | :---: |
| `classical_prob` | Classical Probability & Events | Finite equiprobable spaces, inclusion-exclusion, sampling without replacement | 3 + 2 | 6 + 4 |
| `conditional_prob` | Conditional Probability & Multiplication | `P(B\|A)` definition, reduced sample space, sequential sampling | 3 + 2 | 6 + 4 |
| `independence` | Independence & Mutual Exclusivity | Independent product rule, distinguishing mutual exclusivity vs. independence, at-least-once | 3 + 2 | 6 + 4 |
| `expectation_variance` | Expectation & Variance Properties | Bernoulli & discrete expectation, `E(aX+b)`, `D(aX+b) = a²D(X)` | 3 + 2 | 6 + 4 |
| **Total** | **4 Core Topics** | **1–2 paired variant + counterexample anchors per topic** | **12 + 8 (12–16 / round)** | **24 + 16 (24–32 / round)** |

- **Public Sample Bank (20 items)**: Used offline and by the `DEMO-2026` test account (2 basic + 1 advanced base items per topic, including 1 anchor each, plus 8 follow-ups).
- **Formal Pilot Bank (40 items)**: Served exclusively online to pilot codes; question endpoints never expose answers or explanations before grading against server snapshots.

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<a id="getting-started"></a>
## 🚀 Quick Start & Deployment

> [!TIP]
> **Live Web / Zero-Backend Preview**: Open [http://47.123.3.22:8000](http://47.123.3.22:8000) directly (switch to system browser if blocked in WeChat) or download the `v1.2.0` APK from [Releases](https://github.com/xxxxxx-22/zhilian-learning-app/releases); for local offline preview, run `npm ci && npm run web -- --localhost` and click **Start Offline Preview** (12 base + up to 4 follow-up items).

```powershell
# 1. Instant offline Web preview (no backend needed)
npm ci
npm run web -- --localhost

# 2. Typecheck & full automated test suite (TypeScript + Node + Python)
npm run typecheck
npm test
python -m unittest discover -s tests -v
```

For **PocketBase + FastAPI local debugging, Android Release APK Gradle/EAS builds, LAN device setup, pilot-code issuance, and Orange 3.41 offline evaluation & serving**, see the dedicated operations guide:

👉 **[Development, Deployment & Experiment Guide (DEVELOPMENT.md)][dev-guide]**

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<a id="project-structure"></a>
## 🗂️ Project Structure

<details open>
  <summary><strong>Expand / collapse repository layout</strong></summary>

```text
zhilian-learning-app/
├── src/                      # React Native frontend (TypeScript)
│   ├── App.tsx               # Offline/Online shells, tab navigation & Web focus-visible CSS
│   ├── config.ts             # Runtime server URL normalization, loopback checks & persistence
│   ├── learning.ts           # Attempt summaries, base/follow-up split & Worth Reviewing metrics
│   ├── online.ts             # Online API client & resumable session state machine
│   ├── practice.ts           # Offline practice state machine (non-chaining follow-ups & pause timer)
│   ├── study.ts              # Mistake notebook, bookmarks, local drill reducer & preferences
│   ├── questions.ts          # Built-in sample bank (12 base + 8 follow-ups)
│   ├── formulas.ts           # 4-topic formulas, pitfalls & worked examples
│   └── ui/                   # Illustrated Warm-Paper & Cobalt UI kit, SVG icons & screens
├── assets/                   # App icon, adaptive icon, splash icon, mascot art & 9 screenshots
├── plugins/                  # Expo Android Config Plugin (cleartext LAN HTTP support)
├── backend/                  # FastAPI server, PocketBase migrations & CLI manager
│   └── modeling/             # 11/19-feature builders, ablation exporter, .pkcls/.pkl loader & hybrid recommender
├── .zhilian/study/           # Tracked Stage 2 dataset (606 rows), .pkcls/.pkl models & ablation metrics
├── tests/                    # Node unit tests (18) + Python API & modeling tests (13)
├── app.json                  # Expo manifest & Android configuration
├── eas.json                  # EAS APK build profiles
├── DEVELOPMENT.md            # Local dev, Android APK build, pilot study & Orange guide
├── README.md                 # Simplified Chinese README
└── README.en.md              # English README
```

</details>

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<a id="roadmap"></a>
## 🗺️ Version History & Roadmap

<a id="changelog-anchor"></a>
### Current Release: `v1.2.0` (Live Stage 2 Model & 3-Layer Hybrid Recommender)

- [x] **Stage 2 Modeling & 4-Condition Ablation**: Trained and evaluated Orange `3.41` + sklearn `1.7.2` on the frozen `606`-attempt snapshot; deployed `all_11` Logistic Regression (`AUC 0.7430 / Brier 0.1930`, `.pkcls` vs `.pkl` parity `1.72e-15`)
- [x] **Headless `.pkl` Inference**: Added `zhilian_sklearn_v1` bundle loading in `inference.py` (zero Qt dependency) and switched cloud serving to `mode: "auto"`
- [x] **3-Layer Hybrid Recommendation Strategy**: Added single high-conf-miss `L1` consolidation, no-step-up + topic streak `2/3` guardrails, `[0.60, 0.80] → 0.70` ZPD target, late/low-score candidate-median ranking, and least-seen → weak-topic tie-breaking
- [x] **Version & Label Sync**: Unified frontend/backend version at `v1.2.0` (`versionCode: 5`) with localized reason labels; saved Orange Chinese workflow `workflow.ows`; test suite expanded to `18/18` JS + `13/13` Python

<details>
  <summary><strong>📜 Previous Releases (v1.1.2 · v1.1.1 · v1.1.0 · v1.0.0)</strong></summary>

#### `v1.1.2`
- [x] **Warm-Paper & Cobalt Illustrated Redesign**: Replaced Liquid Glass with high-contrast cream/cobalt/gold styling, refreshed app/adaptive/splash icons and original mascot artwork, trimming over 2,000 net LOC across `src/ui/`
- [x] **Native `react-native-svg` Integration**: Rebuilt all UI icons and 4 custom topic illustrations in vector SVG, plus a new SVG `AccuracyRing` in Learning Overview
- [x] **End-to-End Navigation Shortcuts**: Added live 4-topic cards on Home (unpracticed → formula deep link, practiced → filtered records) and a high-confidence-miss jump banner; cleared stale `reviewPreset` state on tab switch
- [x] **Practice & Mistake Notebook Upgrades**: Extracted shared `StudyPage` / `QuestionBody` primitives; auto-scroll to hints and explanations; switched Mistake Notebook to `FlatList` with filter-aware drills; added Web `:focus-visible` rings and Spacebar option selection
- [x] **9-Screen Gallery & Bilingual Docs**: Updated all mobile screenshots, compressed hero art by ~80%, and removed unused legacy assets

#### `v1.1.1`
- [x] **Eliminated confidence rating bias**: equalized visual weight across all 3 confidence buttons and deferred the recommendation drawer to post-submit only
- [x] **Comparable accuracy breakdown**: Home, completion, and Overview lead with base-question accuracy and split base / variant / probe stats
- [x] **Blocked legacy null-confidence writes**: backend enforces non-null `confidence` on new submissions (`422` upgrade prompt) while keeping legacy `null` reads compatible
- [x] **Incremental pilot-code expansion**: `backend.manage issue --append` (1–100) atomically adds codes without disturbing existing accounts
- [x] **State & offline parity fixes**: unified deduplicated Worth Reviewing counts, cleared `masteredIds` on subsequent misses, and aligned offline mode to step 5+ follow-ups

#### `v1.1.0`
- [x] 3-tier confidence direct-submit (`guess` / `unsure` / `sure`) with Worth Reviewing tagging and filtering
- [x] Expanded bank to 60 items (+24 paired variant/probe follow-ups) with offline parity
- [x] Non-chaining follow-up routing (4-step warmup off anchors, step 5+ triggers, once per anchor per round, capped base count)
- [x] Added PocketBase migration `1796867500_add_confidence_and_followups.js`, fixed same-origin Web auto-connect, and exposed `version` on `/api/health`

#### `v1.0.0`
- [x] 4 Probability Basics topics, 36 questions, and strict test/pilot isolation
- [x] 4-tab navigation, persistent sessions, runtime server config, and background timer pause
- [x] Mistake Notebook, Bookmarks, local consolidation drills, Formula Reference, and signed Android APK pipeline

</details>

### Planned (`v1.3+`)

- [ ] Expand independent real-learner sample size (50+) and test `log(1+x)` dampening on count features against OOD saturation
- [ ] Add delayed-feedback assessment mode for A/B comparison against immediate-feedback practice
- [ ] Split option-selection latency from confidence-confirmation latency; add custom timed drills, dark theme, and more math topics

<p align="right">(<a href="#readme-top">back to top</a>)</p>

---

<!-- REFERENCE LINKS & BADGES -->
[version-shield]: https://img.shields.io/badge/Version-v1.2.0-1E49E7?style=for-the-badge
[platform-shield]: https://img.shields.io/badge/Platform-Android%20%7C%20Web-141B33?style=for-the-badge&logo=android&logoColor=FFDA38
[expo-shield]: https://img.shields.io/badge/Expo-58-141B33?style=for-the-badge&logo=expo&logoColor=white
[rn-shield]: https://img.shields.io/badge/React_Native-0.88-1E49E7?style=for-the-badge&logo=react&logoColor=white
[svg-shield]: https://img.shields.io/badge/RN_SVG-15.16-FFDA38?style=for-the-badge&logo=svg&logoColor=141B33
[fastapi-shield]: https://img.shields.io/badge/FastAPI-0.115+-067353?style=for-the-badge&logo=fastapi&logoColor=white
[pb-shield]: https://img.shields.io/badge/PocketBase-0.40-145890?style=for-the-badge&logo=pocketbase&logoColor=white
[orange-shield]: https://img.shields.io/badge/Orange3-3.41-F5BA19?style=for-the-badge&logo=orange&logoColor=141B33

[changelog-anchor]: #changelog-anchor
[dev-guide]: DEVELOPMENT.md "Development, Deployment & Experiment Guide"
[releases-url]: https://github.com/xxxxxx-22/zhilian-learning-app/releases "GitHub Releases"
[expo-url]: https://expo.dev/ "Expo"
[rn-url]: https://reactnative.dev/ "React Native"
[svg-url]: https://github.com/software-mansion/react-native-svg "react-native-svg"
[fastapi-url]: https://fastapi.tiangolo.com/ "FastAPI"
[pb-url]: https://pocketbase.io/ "PocketBase"
[orange-url]: https://orangedatamining.com/ "Orange Data Mining"
