import csv
import json
import math
import pickle
from pathlib import Path

from .dataset import LABEL, METAS
from .features import FEATURE_NAMES
from .inference import load_model


def run_experiment(input_path: Path, output_dir: Path, *, dataset_source="real") -> dict:
    import Orange
    import numpy as np
    import sklearn
    from sklearn import metrics

    table = Orange.data.Table.from_file(str(input_path))
    class_var = table.domain.class_var
    if (tuple(var.name for var in table.domain.attributes) != FEATURE_NAMES
            or not all(var.is_continuous for var in table.domain.attributes)
            or class_var is None or class_var.name != LABEL or tuple(class_var.values) != ("0", "1")
            or tuple(var.name for var in table.domain.metas) != METAS):
        raise ValueError("Use the .tab produced by the project exporter with exactly the declared features")
    if not len(table) or not np.isfinite(table.X).all() or not np.isfinite(table.Y).all():
        raise ValueError("Expected finite feature values and a label for each attempt")
    sources = table.get_column("dataset_source")
    if set(sources) != {dataset_source}:
        raise ValueError(f"Expected only {dataset_source} records in this run")
    fold_values = table.domain["fold_id"].values
    if len(fold_values) < 2 or "unassigned" in fold_values:
        raise ValueError("Need holdout folds with multiple participants and both labels in each training set")
    fold_index = table.get_column("fold_id")
    participants = table.get_column("participant_id")
    labels = table.Y
    if not np.isfinite(fold_index).all() or set(fold_index) != set(range(len(fold_values))):
        raise ValueError("Each record must have a valid fold")
    for user in set(participants):
        if not user or len(set(fold_index[participants == user])) != 1:
            raise ValueError("A participant must belong to exactly one fold")

    learners = {
        "orange_logistic": Orange.classification.LogisticRegressionLearner(
            preprocessors=(Orange.preprocess.Impute(), Orange.preprocess.Normalize()), random_state=0
        ),
        "orange_tree": Orange.classification.TreeLearner(max_depth=4, min_samples_leaf=5, min_samples_split=10,
                                                       sufficient_majority=1.0),
        "orange_naive_bayes": Orange.classification.NaiveBayesLearner(),
    }
    baseline_names = ("prevalence", "difficulty_only")
    predictions = {name: np.full(len(table), np.nan) for name in (*baseline_names, *learners)}
    difficulty = table.get_column("q_difficulty_level")
    for index, _ in enumerate(fold_values):
        test = fold_index == index
        train = ~test
        if len(set(labels[train])) != 2:
            raise ValueError("Each training fold must contain both correct and incorrect attempts")
        base_rate = (labels[train].sum() + 1) / (train.sum() + 2)
        predictions["prevalence"][test] = base_rate
        for level in set(difficulty[test]):
            level_train = train & (difficulty == level)
            predictions["difficulty_only"][test & (difficulty == level)] = (
                labels[level_train].sum() + 2 * base_rate
            ) / (level_train.sum() + 2)
        for name, learner in learners.items():
            model = learner(table[train])
            positive = model.domain.class_var.values.index("1")
            predictions[name][test] = model(table[test], model.Probs)[:, positive]

    scores = {}
    for name, probability in predictions.items():
        scores[name] = {
            "auc": float(metrics.roc_auc_score(labels, probability)),
            "f1": float(metrics.f1_score(labels, probability >= 0.5, zero_division=0)),
            "log_loss": float(metrics.log_loss(labels, probability, labels=[0, 1])),
            "brier": float(metrics.brier_score_loss(labels, probability)),
            "confusion_tn_fp_fn_tp": metrics.confusion_matrix(labels, probability >= 0.5, labels=[0, 1]).ravel().tolist(),
        }
    winner = min(learners, key=lambda name: scores[name]["brier"])
    prefix = "smoke_" if dataset_source == "synthetic" else ""
    output_dir.mkdir(parents=True, exist_ok=True)
    report = {
        "dataset_source": dataset_source,
        "participant_count": len(set(participants)),
        "attempt_count": len(table),
        "fold_count": len(fold_values),
        "orange_version": Orange.__version__,
        "scikit_learn_version": sklearn.__version__,
        "scores": scores,
        "selected_learner": winner,
        "selected_model_beats_both_baselines_on_brier": all(scores[winner]["brier"] < scores[name]["brier"]
                                                           for name in baseline_names),
    }
    model_path = output_dir / f"{prefix}model.pkcls"
    with model_path.open("wb") as stream:
        pickle.dump(learners[winner](table), stream)
    predictor = load_model(model_path)
    probe = predictor([dict(zip(FEATURE_NAMES, table.X[0], strict=True))])
    if len(probe) != 1 or not math.isfinite(probe[0]):
        raise ValueError("Saved Orange model failed its inference check")
    (output_dir / f"{prefix}metrics.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    with (output_dir / f"{prefix}fold_predictions.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(["attempt_id", "fold_id", LABEL, *predictions])
        for row, attempt_id in enumerate(table.get_column("attempt_id")):
            writer.writerow([attempt_id, fold_values[int(fold_index[row])], int(labels[row]),
                             *[probabilities[row] for probabilities in predictions.values()]])
    return report
