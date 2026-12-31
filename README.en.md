<div align="center">
  <img src="assets/icon.png" alt="HowSure" width="72" />
  <h1>HowSure · 几分把握</h1>
  <p><strong>Adaptive probability practice for Android and the web</strong></p>
  <p>
    <a href="https://github.com/xxxxxx-22/zhilian-learning-app/releases/tag/howsure_v1.2.2"><img src="https://img.shields.io/badge/Android-v1.2.2-154AE7?style=flat-square" alt="Android v1.2.2" /></a>
    <img src="https://img.shields.io/badge/React_Native-0.88-0A1839?style=flat-square" alt="React Native 0.88" />
    <img src="https://img.shields.io/badge/Expo-58-0A1839?style=flat-square" alt="Expo SDK 58" />
    <img src="https://img.shields.io/badge/FastAPI-PocketBase-145890?style=flat-square" alt="FastAPI and PocketBase" />
  </p>
  <p>
    <a href="https://github.com/xxxxxx-22/zhilian-learning-app/releases/download/howsure_v1.2.2/howsure-v1.2.2-release.apk"><strong>Download APK</strong></a> ·
    <a href="http://47.123.3.22:8000">Web demo</a> ·
    <a href="DEVELOPMENT.md">Development guide (中文)</a> ·
    <a href="README.md">简体中文</a>
  </p>
</div>

Two learners can give the same correct answer. One guessed, the other felt certain. HowSure asks how confident they are **before** revealing the result. On eligible questions, it then offers a similar problem or changes one condition to test whether the same reasoning still holds.

<p align="center">
  <a href="assets/screenshots/home.png"><img src="assets/screenshots/home.png" width="31%" alt="Home screen with a branching practice trail" /></a>
  <a href="assets/screenshots/practice.png"><img src="assets/screenshots/practice.png" width="31%" alt="Answer selection and three confidence levels" /></a>
  <a href="assets/screenshots/overview.png"><img src="assets/screenshots/overview.png" width="31%" alt="Cumulative accuracy and performance by confidence" /></a>
</p>

<p align="center">Practice trail · Answer and rate confidence · Learning overview</p>

## Try a round

If you already have the app, install the APK over your existing copy to keep your online history, offline bookmarks and preferences. Finish any offline round first. Its progress lasts only until the app closes.

- **Offline** — Install the [v1.2.2 APK](https://github.com/xxxxxx-22/zhilian-learning-app/releases/download/howsure_v1.2.2/howsure-v1.2.2-release.apk) and tap **开始离线体验**. No account is required. A round includes 12 base questions and up to four follow-ups.
- **Online** — Open **连接在线服务**, enter and test a server address, then sign in with a practice code. You can resume an unfinished session and see why each question was chosen after submitting an answer. The [web demo](http://47.123.3.22:8000) is deployed separately and may run a different version.
- **Review** — A hollow ring marks your current question. Checks and crosses show outcomes, and branches link follow-ups to their base questions. Tap a node in the overview or round summary to revisit your confidence, time spent and follow-up result.

<details>
<summary><strong>More Android screenshots</strong> · Entry, explanations, results, mistakes, formulas and preferences</summary>

<p align="center">
  <a href="assets/screenshots/entry.png"><img src="assets/screenshots/entry.png" width="31%" alt="Offline entry and server setup" /></a>
  <a href="assets/screenshots/feedback.png"><img src="assets/screenshots/feedback.png" width="31%" alt="Answer explanation and a high-confidence error" /></a>
  <a href="assets/screenshots/done.png"><img src="assets/screenshots/done.png" width="31%" alt="Results for base questions, variants and probes" /></a>
</p>

<p align="center">
  <a href="assets/screenshots/review.png"><img src="assets/screenshots/review.png" width="31%" alt="Mistake filters and local drills" /></a>
  <a href="assets/screenshots/formulas.png"><img src="assets/screenshots/formulas.png" width="31%" alt="Conditional probability formulas and common mistakes" /></a>
  <a href="assets/screenshots/profile.png"><img src="assets/screenshots/profile.png" width="31%" alt="Practice preferences and bookmarks" /></a>
</p>

The screenshots show one offline round on an Android emulator. These demonstration answers are separate from the course study below.

</details>

## How practice adapts

Choose an answer, then submit it with **Guess**, **Unsure** or **Sure**. All three controls have equal visual weight to avoid suggesting a preferred response.

| What happened | What happens next |
| --- | --- |
| Correct on a paired question, with low confidence | A variant asks you to apply the same idea in a different setting. |
| Correct on a paired question, with high confidence | A counterexample probe changes a condition and tests the limits of your reasoning. |
| Wrong despite high confidence | The question is flagged for review. With model scoring active, a basic question on the same topic takes priority when available. |

From the fifth question onward, an eligible base question can trigger one follow-up. The session then returns to the main sequence or ends. Topics cover classical probability and events, conditional probability and multiplication, independence versus mutual exclusivity, and expectation and variance.

| Question bank | Base questions | Available follow-ups | Questions per round |
| --- | ---: | ---: | ---: |
| [Offline sample](src/questions.ts) and online demo account | 12 | 8 | 12–16 |
| Online study participants | 24 | 16 | 24–32 |

**Reading the charts** — Each point shows cumulative accuracy across base questions up to that attempt. The chart shows the last 12 such points. The confidence comparison also uses only base questions and displays a dash for unrated groups. Variants and probes have their own breakdowns. Local review drills stay out of practice statistics. Model estimates appear separately and refer to individual questions before an answer is submitted.

## Online selection and grading

The [Expo SDK 58 client](src/App.tsx) shares React Native, TypeScript and `react-native-svg` code between Android and the web. [FastAPI](backend/main.py) handles sign-in, sessions and grading. PocketBase stores the question bank and attempts. The server withholds solutions until submission and grades against a saved snapshot of the question.

- The default `collect_only` mode balances topics and difficulty while keeping paired follow-ups.
- In `auto` mode, the server uses basic questions until a model is loaded and at least four past attempts are available. The model estimates the probability of a correct answer using [11 pre-answer features](backend/modeling/features.py), including previous accuracy, time spent, hint usage, topic-specific errors and question difficulty.
- The [selection rules](backend/modeling/recommendations.py) prioritize paired questions and targeted review. For regular questions, the first half favors an estimated success probability near 70%. The second half favors the median of the candidate pool, as does any step where all available estimates fall below 55%.

<details>
<summary><strong>See one selection decision</strong> · What follows a confident mistake?</summary>

This Android emulator run used a local FastAPI server, the model in this repository and an in-memory store. A confident mistake on question 5 led to a basic question on the same topic. After question 6, expanding the explanation reveals that the model had estimated a 91% chance of answering it correctly.

<p align="center">
  <a href="assets/screenshots/confident-error.png"><img src="assets/screenshots/confident-error.png" width="31%" alt="Question 5 flagged for review" /></a>
  <a href="assets/screenshots/next-question.png"><img src="assets/screenshots/next-question.png" width="31%" alt="Why question 6 returned to a basic example on the same topic" /></a>
  <a href="assets/screenshots/selection-details.png"><img src="assets/screenshots/selection-details.png" width="31%" alt="The estimate for question 6 alongside other available items" /></a>
</p>

</details>

## Course study

Twenty participant accounts completed 21 rounds in `collect_only` mode. The 606 attempts included 504 base questions, 31 variants and 71 probes. Base accuracy was **11.4%** for Guess (4/35), **51.1%** for Unsure (94/184) and **78.3%** for Sure (223/285).

**After 71 confident, correct answers that triggered a counterexample probe, learners missed 29 of those probes.** Keeping the pair connected in the practice trail makes these mismatches visible.

Five-fold cross-validation grouped all rounds from each participant in the same fold. A lower Brier score means a smaller mean squared error between predicted probabilities and actual outcomes.

| Model and dataset | AUC | F1 | Log loss | Brier |
| --- | ---: | ---: | ---: | ---: |
| Training-fold prevalence · All | 0.4190 | 0.7720 | 0.6685 | 0.2375 |
| Difficulty only · All | 0.5829 | 0.7066 | 0.6357 | 0.2223 |
| **Logistic regression · All · 11 features** | **0.7430** | **0.7960** | **0.5769** | **0.1930** |
| Logistic regression · All · 19 features | 0.7237 | 0.7718 | 0.6090 | 0.2031 |
| Logistic regression · Base only · 11 features | 0.7506 | 0.7876 | 0.5676 | 0.1880 |
| Logistic regression · Base only · 19 features | 0.7457 | 0.8006 | 0.5890 | 0.1917 |

On the full dataset, adding confidence history and other features raised the Brier score from 0.1930 to 0.2031. The app uses the `all_11` logistic regression model and applies confidence through follow-up and review rules. The prevalence baseline has a pooled out-of-fold AUC below 0.5 because the training folds have different class proportions.

Five accounts averaged under five seconds per answer, and four used only one confidence level. Recorded time includes the confidence decision. This small course study cannot establish whether follow-ups improve learning outcomes.

[Full evaluation](.zhilian/study/metrics.json) · [Orange 3.41 workflow](backend/modeling/workflow.ows) · [scikit-learn 1.7.2 inference](backend/modeling/inference.py)

## Run locally

Tested with Node.js 24.14. Run the following from the project root to try the offline flow.

```sh
npm ci
npm run web -- --localhost
```

To run the checks, install the backend dependencies as well.

```sh
npm run typecheck
npm test
python -m pip install -r backend/requirements.txt
python -m unittest discover -s tests -v
```

The [development guide](DEVELOPMENT.md) covers Android builds and signing, PocketBase setup, local network testing, practice codes and model reproduction. See [GitHub Releases](https://github.com/xxxxxx-22/zhilian-learning-app/releases) for earlier versions.
