<div align="center">
  <img src="assets/icon.png" alt="HowSure" width="72" />
  <h1>几分把握 · HowSure</h1>
  <p><strong>一款会根据答题把握度追问的概率练习应用</strong></p>
  <p>
    <a href="https://github.com/xxxxxx-22/zhilian-learning-app/releases/tag/howsure_v1.2.2"><img src="https://img.shields.io/badge/Android-v1.2.2-154AE7?style=flat-square" alt="Android v1.2.2" /></a>
    <img src="https://img.shields.io/badge/React_Native-0.88-0A1839?style=flat-square" alt="React Native 0.88" />
    <img src="https://img.shields.io/badge/Expo-58-0A1839?style=flat-square" alt="Expo SDK 58" />
    <img src="https://img.shields.io/badge/FastAPI-PocketBase-145890?style=flat-square" alt="FastAPI and PocketBase" />
  </p>
  <p>
    <a href="https://github.com/xxxxxx-22/zhilian-learning-app/releases/download/howsure_v1.2.2/howsure-v1.2.2-release.apk"><strong>下载 Android 安装包</strong></a> ·
    <a href="http://47.123.3.22:8000">网页演示</a> ·
    <a href="DEVELOPMENT.md">开发与部署</a> ·
    <a href="README.en.md">English</a>
  </p>
</div>

**这题，你有几分把握？** 同样答对一道题，有人靠猜，有人确信自己懂了。选好答案后，先点一下自己的把握度，再看正误。遇到配有追问的题目，系统会据此换个问法，或改一个条件，看看原来的思路还能不能用。

<p align="center">
  <a href="assets/screenshots/home.png"><img src="assets/screenshots/home.png" width="31%" alt="练习首页，主干题和追问分支" /></a>
  <a href="assets/screenshots/practice.png"><img src="assets/screenshots/practice.png" width="31%" alt="选择答案并按把握度提交" /></a>
  <a href="assets/screenshots/overview.png"><img src="assets/screenshots/overview.png" width="31%" alt="主干正确率走势和把握度对比" /></a>
</p>

<p align="center">练习首页　·　按把握度提交　·　学习概览</p>

## 试一轮

从旧版升级时，直接覆盖安装即可。在线记录、离线收藏和个人偏好会保留。离线练习进度只在本次运行期间有效，建议先完成当前一轮。

- **离线体验**　安装 [v1.2.2 APK](https://github.com/xxxxxx-22/zhilian-learning-app/releases/download/howsure_v1.2.2/howsure-v1.2.2-release.apk)，点「开始离线体验」。无需账号，包含 12 道主干题，一轮最多追加 4 道追问。
- **在线练习**　展开「连接在线服务」，填入服务地址并测试连接，用练习码登录。在线会话可断点续练，提交后可查看「为什么练这题」。[网页演示](http://47.123.3.22:8000) 独立部署，界面版本可能与 APK 不同。
- **回看足迹**　空心圆表示当前位置，勾和叉表示答题结果，分支连接追问。点按「学习概览」或「本轮结果」里的节点，可以回看该题的把握度、用时和追问结果。

<details>
<summary><strong>更多 Android 截图</strong>　入口、答后解析、本轮结果、错题本、公式与偏好</summary>

<p align="center">
  <a href="assets/screenshots/entry.png"><img src="assets/screenshots/entry.png" width="31%" alt="离线入口和在线服务配置" /></a>
  <a href="assets/screenshots/feedback.png"><img src="assets/screenshots/feedback.png" width="31%" alt="作答反馈与值得复查标记" /></a>
  <a href="assets/screenshots/done.png"><img src="assets/screenshots/done.png" width="31%" alt="主干题、巩固变式和反例探针的分项结果" /></a>
</p>

<p align="center">
  <a href="assets/screenshots/review.png"><img src="assets/screenshots/review.png" width="31%" alt="错题筛选和专项重练" /></a>
  <a href="assets/screenshots/formulas.png"><img src="assets/screenshots/formulas.png" width="31%" alt="条件概率公式与易错点" /></a>
  <a href="assets/screenshots/profile.png"><img src="assets/screenshots/profile.png" width="31%" alt="本地练习偏好和收藏统计" /></a>
</p>

截图来自 Android 模拟器上的同一轮离线练习。图中的作答数据仅用于演示，和下文的课程实验分开统计。

</details>

## 练习怎样调整

选择答案后，点「纯靠猜测」「不太确定」或「很有把握」提交。三个选项使用相同的颜色和尺寸，避免在提交前暗示哪档更好。

| 作答情况 | 接下来会发生什么 |
| --- | --- |
| 答对配对题，把握不高 | 进入巩固变式，换个情境再用一次同样的方法。 |
| 答对配对题，很有把握 | 进入反例探针，检查改变条件后原结论是否仍成立。 |
| 很有把握却答错 | 错题本标为「值得复查」。在线模型启用时，优先找同考点的基础题巩固。 |

从第 5 题起，满足条件的主干题最多触发一次追问。答完追问即回到主干或结束本轮。四个考点分别为古典概型与事件运算、条件概率与乘法公式、独立与互斥、期望与方差。

| 题库 | 主干题 | 备选追问 | 每轮实际题数 |
| --- | ---: | ---: | ---: |
| [离线样题](src/questions.ts)及在线演示账号 | 12 | 8 | 12–16 |
| 正式试用码 | 24 | 16 | 24–32 |

**读懂概览**　主干正确率按全部主干作答累计，折线显示最近 12 个主干答题时点。把握度对比也只统计主干题，未选过的档位显示「—」。变式和探针分别列出，错题本里的专项重练不计入正式作答。模型估计单独展示，表示作答前对某一道题的预测。

## 在线选题与判分

[Expo SDK 58 客户端](src/App.tsx) 使用 React Native、TypeScript 和 `react-native-svg`，同一份界面运行在 Android 和 Web。[FastAPI](backend/main.py) 管理练习码、会话与判分，PocketBase 保存题库和记录。在线出题时隐藏答案和解析，提交时按服务端保存的题目快照判分。

- 默认的 `collect_only` 尽量均衡分配考点和难度，保留配对追问。
- 开启 `auto` 后，模型未加载或历史作答少于 4 次时，先按规则安排基础题。可用模型会根据[作答前的 11 项特征](backend/modeling/features.py)估计答对概率，包含历史正确率、用时、提示使用、连续错题和当前题目难度。
- [推荐策略](backend/modeling/recommendations.py)优先处理追问和同考点巩固。常规选题前半程优先接近 70% 预计正确率的题，后半程或所有可选题的预测都低于 55% 时，优先接近候选中位数的题。

<details>
<summary><strong>看一次真实选题过程</strong>　很有把握却答错，下一题会怎样变？</summary>

这组截图使用 Android 模拟器、本地 FastAPI 和仓库中的模型，作答保存在临时内存里。第 5 题选择「很有把握」却答错了，第 6 题就回到同一考点的基础题。答完第 6 题再展开依据，可以看到模型在作答前给这道题的预测正确率为 91%。

<p align="center">
  <a href="assets/screenshots/confident-error.png"><img src="assets/screenshots/confident-error.png" width="31%" alt="第 5 题答错并标记为值得复查" /></a>
  <a href="assets/screenshots/next-question.png"><img src="assets/screenshots/next-question.png" width="31%" alt="第 6 题答对，说明为何回到同一考点的基础题" /></a>
  <a href="assets/screenshots/selection-details.png"><img src="assets/screenshots/selection-details.png" width="31%" alt="第 6 题的预测正确率与其他可选题" /></a>
</p>

</details>

## 课程实验

20 个正式账号完成 21 轮练习，共有 606 条 `collect_only` 作答，其中主干题 504 条、变式 31 条、探针 71 条。主干题按把握度分组后，选择「纯靠猜测」「不太确定」「很有把握」时的正确率分别为 **11.4%**（4/35）、**51.1%**（94/184）和 **78.3%**（223/285）。

**71 次很有把握地答对配对题后，仍有 29 次答错了紧随其后的反例。** 这也是练习足迹保留主干与追问之间连线的原因。

使用按参与者分组的五折交叉验证，同一人的不同轮次放在同一折。Brier 分数越低，预测概率与实际结果的平均平方误差越小。

| 模型与数据范围 | AUC | F1 | Log loss | Brier |
| --- | ---: | ---: | ---: | ---: |
| 训练折正确率基线 · 全部 | 0.4190 | 0.7720 | 0.6685 | 0.2375 |
| 仅难度基线 · 全部 | 0.5829 | 0.7066 | 0.6357 | 0.2223 |
| **逻辑回归 · 全部 · 11 项特征** | **0.7430** | **0.7960** | **0.5769** | **0.1930** |
| 逻辑回归 · 全部 · 19 项特征 | 0.7237 | 0.7718 | 0.6090 | 0.2031 |
| 逻辑回归 · 仅主干 · 11 项特征 | 0.7506 | 0.7876 | 0.5676 | 0.1880 |
| 逻辑回归 · 仅主干 · 19 项特征 | 0.7457 | 0.8006 | 0.5890 | 0.1917 |

覆盖全部题型时，加入历史把握度等特征后 Brier 从 0.1930 升到 0.2031，因此选用 `all_11` 逻辑回归，把握度继续用于追问和复查规则。表中 AUC 合并各折的折外预测计算，各训练折正确率不同，常数基线的合并 AUC 会偏离 0.5。

样本中有 5 个账号平均用时不足 5 秒，4 个账号一直选择同一档把握度。用时包含判断把握度的时间。上述观察限于本次课程样本，无法据此判断追问是否提高了学习成绩。

[完整评估指标](.zhilian/study/metrics.json) · [Orange 3.41 工作流](backend/modeling/workflow.ows) · [scikit-learn 1.7.2 推理](backend/modeling/inference.py)

## 本地运行

本项目用 Node.js 24.14 验证通过，在项目根目录执行以下命令即可体验离线流程。

```sh
npm ci
npm run web -- --localhost
```

安装后端依赖后可运行全部检查。

```sh
npm run typecheck
npm test
python -m pip install -r backend/requirements.txt
python -m unittest discover -s tests -v
```

[开发与部署指南](DEVELOPMENT.md) 包含 Android 打包与签名、PocketBase 初始化、局域网联调、试用码管理及模型复现步骤。历史版本见 [GitHub Releases](https://github.com/xxxxxx-22/zhilian-learning-app/releases)。
