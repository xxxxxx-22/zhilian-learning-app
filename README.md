# 知练

知练是一个概率基础练习 App。在线版由 Expo、FastAPI 和 PocketBase 组成，Orange 用于离线训练与评估。仓库附带 36 道题，其中 12 道公开样题用于本地预览和测试账号，24 道正式题只由在线服务下发给试用账号。

## 项目目录

- `src/` 放前端界面、接口客户端、练习逻辑和预览题库。
- `assets/` 放 App 使用的图片。
- `backend/` 放 FastAPI 服务、PocketBase 迁移和 Orange 训练工具。
- `tests/` 放前端、API 和模型测试。
- `docs/` 放[工程与实验落地方案](docs/工程与实验落地方案.md)。

## Windows 本地联调

在普通 Windows PowerShell 中从仓库根目录运行。示例使用本机已有的 PocketBase 0.40.4，可改成自己的可执行文件路径。

```powershell
python -m pip install -r backend/requirements.txt
python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' init
python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' serve
```

初始化只操作项目下的 `.zhilian/pb_data`。PocketBase 监听 `127.0.0.1:18090`，FastAPI 监听 `127.0.0.1:8000`。`.zhilian` 含服务凭据和个人试用码，应留在本机。

另开 PowerShell 启动前端。网页打开后使用 `DEMO-2026` 登录。相同账号可继续未完成的练习，提交每道题后会在概览里看到实际统计。

```powershell
npm ci
$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:8000'
npm run web
```

运行 `npm run web` 时如果没有设置 `EXPO_PUBLIC_API_URL`，打开的是现有的离线样题预览。

## 正式试用

数据库初始化后，项目维护者可准备 12 个独立试用码。重复运行会保留同一批试用码。不要共享整个试用码文件。

```powershell
python -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' issue --count 12
```

将 `.zhilian/pilot-codes.json` 中的试用码分别私下发给各位参加者，说明此次为课程试用。App 会记录是否答对、耗时、是否查看提示以及选项切换次数。用一位参加者对应一个试用码，每人答完一轮 24 题。试用环节可让参加者自愿开始与退出，无需填写姓名、学号或邮箱。正式阶段使用默认 `collect_only`，按知识点与难度覆盖选题。

同一局域网内试用时，在普通 Windows 环境为 FastAPI 指定可从手机访问的主机地址，并将前端的 `EXPO_PUBLIC_API_URL` 指向这台电脑的局域网地址。在网页端，还需将该网页的来源写入 `ZHILIAN_CORS_ORIGINS`。远程试用需提供可访问的 HTTPS 入口。PocketBase 始终保留在服务端回环地址。

首轮可先请 2–3 人走一遍，记录实际用时、题目歧义、未完成率和提交失败情况。正式收集结束后冻结数据。若样本过少或缺少某类结果，保留原始现象并在报告注明。

## Orange 评估与接入

训练与推理使用 Orange 3.41.0、scikit-learn 1.7.2。下面的解释器路径是本机已有的 Orange 安装。导出时项目 PocketBase 必须在运行。

```powershell
& 'D:/Orange/python.exe' -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' export --output-dir '.zhilian/study'
& 'D:/Orange/python.exe' -m backend.modeling train --input '.zhilian/study/training_data.tab' --output-dir '.zhilian/study'
```

导出会排除测试账号，只输出正式采集阶段的样本。每一行特征来自该题之前的作答，答对与否是标签。`training_data.tab` 为 Orange 标注了目标列、数值特征和元数据。打开 [Orange 工作流](backend/modeling/workflow.ows)，在 File 节点选择该文件，核对 Test & Score 使用 **Cross validation by feature**，分组列为 `fold_id`。每位参加者仅在一个折里。工作流带 ROC 和混淆矩阵；命令行训练额外输出两条概率基线、Brier、对数损失、每行的折外预测和 `model.pkcls`。

采集完成且模型通过评估后，让 FastAPI 在包含相同 Orange 版本的解释器中运行，设置 `ZHILIAN_MODE=auto` 与 `ZHILIAN_MODEL_PATH` 指向正式生成的模型。在同一历史和候选集合下比较纯规则与模型选题，记录两种模式选择的题目及理由；另测两次连错是否触发巩固逻辑。页面显示的是模型估计的本次答对概率。

```powershell
& 'D:/Orange/python.exe' -m pip install --target '.zhilian/orange-runtime' -r backend/requirements.txt
$env:PYTHONPATH = (Resolve-Path '.zhilian/orange-runtime').Path
$env:ZHILIAN_MODE = 'auto'
$env:ZHILIAN_MODEL_PATH = (Resolve-Path '.zhilian/study/model.pkcls').Path
& 'D:/Orange/python.exe' -m backend.manage --pocketbase 'D:/pocketbase/pocketbase.exe' serve
```

还没有正式样本时，可以验证训练及反序列化路径。

```powershell
& 'D:/Orange/python.exe' -m backend.modeling smoke --output-dir '.zhilian/model-smoke'
```

这个命令只生成带 `smoke_` 前缀的合成产物。期末报告使用真实批次的导出和折外指标，分别说明采集规模、基线差异、推荐案例，以及学习效果仍待验证的部分。

## 检查

```powershell
npm run typecheck
npm test
python -m unittest discover -s tests -v
```
