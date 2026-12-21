import csv
import json
import math
import pickle
from collections import defaultdict
from pathlib import Path

from .dataset import LABEL, METAS, assign_group_folds, rows_from_records, write_dataset
from .features import EXTENDED_FEATURE_NAMES, FEATURE_NAMES
from .inference import load_model


def _make_sklearn_learners():
    from sklearn.impute import SimpleImputer
    from sklearn.linear_model import LogisticRegression
    from sklearn.naive_bayes import GaussianNB
    from sklearn.pipeline import Pipeline
    from sklearn.preprocessing import StandardScaler
    from sklearn.tree import DecisionTreeClassifier

    return {
        "sklearn_logistic": lambda: Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("scaler", StandardScaler()),
            ("clf", LogisticRegression(C=1.0, max_iter=1000, random_state=0)),
        ]),
        "sklearn_tree": lambda: Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", DecisionTreeClassifier(max_depth=4, min_samples_leaf=5, min_samples_split=10, random_state=0)),
        ]),
        "sklearn_naive_bayes": lambda: Pipeline([
            ("imputer", SimpleImputer(strategy="median")),
            ("clf", GaussianNB()),
        ]),
    }


def _score_predictions(labels, probabilities) -> dict:
    from sklearn import metrics

    return {
        "auc": float(metrics.roc_auc_score(labels, probabilities)),
        "f1": float(metrics.f1_score(labels, probabilities >= 0.5, zero_division=0)),
        "log_loss": float(metrics.log_loss(labels, probabilities, labels=[0, 1])),
        "brier": float(metrics.brier_score_loss(labels, probabilities)),
        "confusion_tn_fp_fn_tp": metrics.confusion_matrix(labels, probabilities >= 0.5, labels=[0, 1]).ravel().tolist(),
    }


def _eval_orange_table(table, expected_features: tuple[str, ...]):
    import Orange
    import numpy as np

    class_var = table.domain.class_var
    if (tuple(var.name for var in table.domain.attributes) != expected_features
            or not all(var.is_continuous for var in table.domain.attributes)
            or class_var is None or class_var.name != LABEL or tuple(class_var.values) != ("0", "1")
            or tuple(var.name for var in table.domain.metas) != METAS):
        raise ValueError("Use the .tab produced by the project exporter with the declared features and metas")
    if not len(table) or not np.isfinite(table.X).all() or not np.isfinite(table.Y).all():
        raise ValueError("Expected finite feature values and a label for each attempt")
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

    orange_learners = {
        "orange_logistic": Orange.classification.LogisticRegressionLearner(
            preprocessors=(Orange.preprocess.Impute(), Orange.preprocess.Normalize()), random_state=0
        ),
        "orange_tree": Orange.classification.TreeLearner(
            max_depth=4, min_samples_leaf=5, min_samples_split=10, sufficient_majority=1.0
        ),
        "orange_naive_bayes": Orange.classification.NaiveBayesLearner(),
    }
    sklearn_factories = _make_sklearn_learners()
    baseline_names = ("prevalence", "difficulty_only")
    all_names = (*baseline_names, *orange_learners, *sklearn_factories)
    predictions = {name: np.full(len(table), np.nan) for name in all_names}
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
        for name, learner in orange_learners.items():
            model = learner(table[train])
            positive = model.domain.class_var.values.index("1")
            predictions[name][test] = model(table[test], model.Probs)[:, positive]
        for name, factory in sklearn_factories.items():
            pipe = factory()
            pipe.fit(table.X[train], labels[train].astype(int))
            pos_idx = list(pipe.classes_).index(1)
            predictions[name][test] = pipe.predict_proba(table.X[test])[:, pos_idx]

    scores = {name: _score_predictions(labels, probs) for name, probs in predictions.items()}
    return orange_learners, sklearn_factories, predictions, scores, fold_values, fold_index, participants, labels


def _save_and_verify_orange(learner, table, path: Path, feature_names: tuple[str, ...]) -> None:
    model = learner(table)
    with path.open("wb") as stream:
        pickle.dump(model, stream)
    predictor = load_model(path)
    probe = predictor([dict(zip(feature_names, table.X[0], strict=True))])
    if len(probe) != 1 or not math.isfinite(probe[0]):
        raise ValueError(f"Saved Orange model failed its inference check: {path}")


def _save_and_verify_sklearn(
    factory, table, path: Path, feature_names: tuple[str, ...], learner_name: str, feature_set: str
) -> None:
    pipe = factory()
    pipe.fit(table.X, table.Y.astype(int))
    bundle = {
        "format": "zhilian_sklearn_v1",
        "feature_set": feature_set,
        "feature_names": list(feature_names),
        "learner": learner_name,
        "pipeline": pipe,
    }
    with path.open("wb") as stream:
        pickle.dump(bundle, stream, protocol=4)
    predictor = load_model(path)
    probe = predictor([dict(zip(feature_names, table.X[0], strict=True))])
    if len(probe) != 1 or not math.isfinite(probe[0]):
        raise ValueError(f"Saved sklearn model failed its inference check: {path}")


def run_experiment(
    input_path: Path, output_dir: Path, *, dataset_source="real", feature_names: tuple[str, ...] = FEATURE_NAMES
) -> dict:
    import Orange
    import sklearn

    table = Orange.data.Table.from_file(str(input_path))
    sources = table.get_column("dataset_source")
    if set(sources) != {dataset_source}:
        raise ValueError(f"Expected only {dataset_source} records in this run")
    orange_learners, sklearn_factories, predictions, scores, fold_values, fold_index, participants, labels = (
        _eval_orange_table(table, feature_names)
    )
    baseline_names = ("prevalence", "difficulty_only")
    orange_winner = min(orange_learners, key=lambda name: scores[name]["brier"])
    sklearn_winner = min(sklearn_factories, key=lambda name: scores[name]["brier"])
    prefix = "smoke_" if dataset_source == "synthetic" else ""
    output_dir.mkdir(parents=True, exist_ok=True)
    report = {
        "dataset_source": dataset_source,
        "feature_count": len(feature_names),
        "participant_count": len(set(participants)),
        "attempt_count": len(table),
        "fold_count": len(fold_values),
        "orange_version": Orange.__version__,
        "scikit_learn_version": sklearn.__version__,
        "scores": scores,
        "selected_learner": orange_winner,
        "selected_sklearn_learner": sklearn_winner,
        "selected_model_beats_both_baselines_on_brier": all(
            scores[orange_winner]["brier"] < scores[name]["brier"] for name in baseline_names
        ),
        "selected_sklearn_beats_both_baselines_on_brier": all(
            scores[sklearn_winner]["brier"] < scores[name]["brier"] for name in baseline_names
        ),
    }
    _save_and_verify_orange(orange_learners[orange_winner], table, output_dir / f"{prefix}model.pkcls", feature_names)
    _save_and_verify_sklearn(
        sklearn_factories[sklearn_winner], table, output_dir / f"{prefix}model.pkl",
        feature_names, sklearn_winner, "extended_19" if feature_names == EXTENDED_FEATURE_NAMES else "baseline_11",
    )
    (output_dir / f"{prefix}metrics.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    with (output_dir / f"{prefix}fold_predictions.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream)
        writer.writerow(["attempt_id", "fold_id", LABEL, *predictions])
        for row, attempt_id in enumerate(table.get_column("attempt_id")):
            writer.writerow([
                attempt_id, fold_values[int(fold_index[row])], int(labels[row]),
                *[probabilities[row] for probabilities in predictions.values()],
            ])
    return report


def compute_analysis_summary(records: list[dict]) -> dict:
    """Summarize role splits, confidence calibration, paired follow-ups, and quality flags."""
    formal = [r for r in records if not r.get("is_test") and r.get("mode") == "collect_only"]

    def stats(rows):
        n = len(rows)
        ok = sum(1 for r in rows if r["is_correct"])
        return {
            "count": n,
            "correct": ok,
            "accuracy": round(ok / n, 4) if n else None,
            "avg_time_ms": round(sum(r["response_time_ms"] for r in rows) / n, 1) if n else None,
            "hint_rate": round(sum(1 for r in rows if r["used_hint"]) / n, 4) if n else None,
        }

    by_role = {
        role: stats([r for r in formal if (r.get("item_role") or "base") == role])
        for role in ("base", "variant", "probe")
    }
    by_confidence = {
        tier: stats([r for r in formal if (r.get("confidence") or "") == tier])
        for tier in ("guess", "unsure", "sure")
    }
    by_role_confidence = {
        role: {
            tier: stats([r for r in formal if (r.get("item_role") or "base") == role and (r.get("confidence") or "") == tier])
            for tier in ("guess", "unsure", "sure")
        }
        for role in ("base", "variant", "probe")
    }

    anchors_by_sess_q = {
        (r["session_id"], r["question_id"]): r
        for r in formal if (r.get("item_role") or "base") == "base"
    }
    paired_groups: dict[str, list[dict]] = defaultdict(list)
    paired_by_kp: dict[str, dict[str, list[dict]]] = defaultdict(lambda: defaultdict(list))
    unmatched = 0
    for r in formal:
        role = r.get("item_role") or "base"
        if role not in ("variant", "probe"):
            continue
        anchor = anchors_by_sess_q.get((r["session_id"], r.get("anchor_question_id") or ""))
        if not anchor:
            unmatched += 1
            continue
        key = f"{anchor.get('confidence') or 'none'}_correct_to_{role}"
        paired_groups[key].append(r)
        paired_by_kp[r["knowledge_point"]][role].append(r)

    per_user: dict[str, list[dict]] = defaultdict(list)
    for r in formal:
        per_user[r["user_id"]].append(r)
    fast_users = sum(
        1 for rows in per_user.values() if sum(r["response_time_ms"] for r in rows) / len(rows) < 5000
    )
    uniform_conf_users = sum(
        1 for rows in per_user.values() if len({r.get("confidence") or "" for r in rows}) == 1
    )
    multi_session_users = sum(1 for rows in per_user.values() if len({r["session_id"] for r in rows}) > 1)
    return {
        "formal_attempt_count": len(formal),
        "participant_count": len(per_user),
        "session_count": len({r["session_id"] for r in formal}),
        "missing_confidence_count": sum(1 for r in formal if not r.get("confidence")),
        "by_role": by_role,
        "by_confidence": by_confidence,
        "by_role_confidence": by_role_confidence,
        "paired_followups": {key: stats(rows) for key, rows in sorted(paired_groups.items())},
        "paired_by_kp": {
            kp: {role: stats(rows) for role, rows in sorted(roles.items())}
            for kp, roles in sorted(paired_by_kp.items())
        },
        "paired_unmatched_count": unmatched,
        "quality_flags": {
            "fast_users_avg_under_5s": fast_users,
            "uniform_confidence_users": uniform_conf_users,
            "multi_session_users": multi_session_users,
        },
    }


def run_ablation(records: list[dict], output_dir: Path) -> dict:
    """Export 4 aligned datasets under a single participant-grouped fold split and compare models."""
    import Orange
    import sklearn

    output_dir.mkdir(parents=True, exist_ok=True)
    all_ext_rows = rows_from_records(records, source="real", include_extended=True)
    folds = assign_group_folds(all_ext_rows)
    if folds < 2:
        raise ValueError("Need at least 2 valid participant-grouped folds for ablation")
    fold_map = {row["participant_id"]: row["fold_id"] for row in all_ext_rows}
    all_11_rows = rows_from_records(records, source="real", include_extended=False)
    base_11_rows = [dict(row) for row in all_11_rows if row["item_role"] == "base"]
    base_ext_rows = [dict(row) for row in all_ext_rows if row["item_role"] == "base"]

    configs = (
        ("all_11", "training_data", all_11_rows, FEATURE_NAMES),
        ("all_ext", "training_data_ext", all_ext_rows, EXTENDED_FEATURE_NAMES),
        ("base_11", "training_data_base", base_11_rows, FEATURE_NAMES),
        ("base_ext", "training_data_base_ext", base_ext_rows, EXTENDED_FEATURE_NAMES),
    )

    conditions = {}
    tables = {}
    orange_pool = {}
    sklearn_pool = {}
    for key, prefix, rows, fnames in configs:
        tab_path, n_folds = write_dataset(rows, output_dir, prefix=prefix, feature_names=fnames, fold_map=fold_map)
        table = Orange.data.Table.from_file(str(tab_path))
        tables[key] = (table, fnames)
        o_learners, s_factories, preds, scores, fold_vals, fold_idx, participants, labels = (
            _eval_orange_table(table, fnames)
        )
        orange_pool[key] = o_learners
        sklearn_pool[key] = s_factories
        best_o = min(o_learners, key=lambda name: scores[name]["brier"])
        best_s = min(s_factories, key=lambda name: scores[name]["brier"])
        conditions[key] = {
            "tab_path": str(tab_path),
            "feature_count": len(fnames),
            "attempt_count": len(table),
            "participant_count": len(set(participants)),
            "fold_count": n_folds,
            "scores": scores,
            "best_orange": best_o,
            "best_sklearn": best_s,
            "best_orange_beats_baselines_brier": all(
                scores[best_o]["brier"] < scores[b]["brier"] for b in ("prevalence", "difficulty_only")
            ),
            "best_sklearn_beats_baselines_brier": all(
                scores[best_s]["brier"] < scores[b]["brier"] for b in ("prevalence", "difficulty_only")
            ),
        }
        with (output_dir / f"fold_predictions_{key}.csv").open("w", encoding="utf-8", newline="") as stream:
            writer = csv.writer(stream)
            writer.writerow(["attempt_id", "fold_id", LABEL, *preds])
            for idx, attempt_id in enumerate(table.get_column("attempt_id")):
                writer.writerow([
                    attempt_id, fold_vals[int(fold_idx[idx])], int(labels[idx]),
                    *[probs[idx] for probs in preds.values()],
                ])

    # Choose online model by lowest 5-fold grouped CV Brier across all_11 and all_ext.
    orange_candidates = [
        (conditions[ck]["scores"][ln]["brier"], ck, ln)
        for ck in ("all_11", "all_ext") for ln in orange_pool[ck]
    ]
    _, best_o_cond, best_o_learner = min(orange_candidates)
    best_o_table, best_o_fnames = tables[best_o_cond]
    _save_and_verify_orange(orange_pool[best_o_cond][best_o_learner], best_o_table, output_dir / "model.pkcls", best_o_fnames)

    sklearn_candidates = [
        (conditions[ck]["scores"][ln]["brier"], ck, ln)
        for ck in ("all_11", "all_ext") for ln in sklearn_pool[ck]
    ]
    _, best_s_cond, best_s_learner = min(sklearn_candidates)
    best_s_table, best_s_fnames = tables[best_s_cond]
    _save_and_verify_sklearn(
        sklearn_pool[best_s_cond][best_s_learner], best_s_table, output_dir / "model.pkl",
        best_s_fnames, best_s_learner, best_s_cond,
    )

    # Also save an explicit baseline-11 Orange model if extended won, for workflow consistency.
    if best_o_cond != "all_11":
        b11_best = conditions["all_11"]["best_orange"]
        _save_and_verify_orange(orange_pool["all_11"][b11_best], tables["all_11"][0], output_dir / "model_base11.pkcls", FEATURE_NAMES)

    # Default metrics.json tracks the winning condition alongside full ablation comparison.
    analysis = compute_analysis_summary(records)
    report = {
        "dataset_source": "real",
        "orange_version": Orange.__version__,
        "scikit_learn_version": sklearn.__version__,
        "fold_count": folds,
        "selected_orange": {
            "condition": best_o_cond,
            "learner": best_o_learner,
            "feature_count": len(best_o_fnames),
            "metrics": conditions[best_o_cond]["scores"][best_o_learner],
            "beats_both_baselines_brier": all(
                conditions[best_o_cond]["scores"][best_o_learner]["brier"]
                < conditions[best_o_cond]["scores"][b]["brier"]
                for b in ("prevalence", "difficulty_only")
            ),
            "model_path": str(output_dir / "model.pkcls"),
        },
        "selected_sklearn": {
            "condition": best_s_cond,
            "learner": best_s_learner,
            "feature_count": len(best_s_fnames),
            "metrics": conditions[best_s_cond]["scores"][best_s_learner],
            "beats_both_baselines_brier": all(
                conditions[best_s_cond]["scores"][best_s_learner]["brier"]
                < conditions[best_s_cond]["scores"][b]["brier"]
                for b in ("prevalence", "difficulty_only")
            ),
            "model_path": str(output_dir / "model.pkl"),
        },
        "conditions": conditions,
        "analysis": analysis,
    }
    (output_dir / "metrics.json").write_text(json.dumps(report, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    (output_dir / "analysis_summary.json").write_text(json.dumps(analysis, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return report
