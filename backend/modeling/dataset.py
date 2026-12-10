import csv
from collections import defaultdict
from hashlib import sha256
from pathlib import Path

from .features import FEATURE_NAMES, build_pre_attempt_features


LABEL = "is_correct"
METAS = ("participant_id", "session_id", "question_id", "attempt_id", "dataset_source", "fold_id")
COLUMNS = (*FEATURE_NAMES, LABEL, *METAS)
FOLD_SEED = 37


def participant_key(value: str) -> str:
    return sha256(f"zhilian-participant|{value}".encode()).hexdigest()[:20]


def rows_from_records(records, *, source="real"):
    """Apply the online feature builder before adding each completed attempt to its history."""
    histories = defaultdict(list)
    rows = []
    include_test = source == "synthetic"
    for record in sorted(records, key=lambda row: (row["created"], row["id"])):
        if record["is_test"] is not include_test:
            continue
        history = histories[record["user_id"]]
        if record["mode"] == "collect_only":
            rows.append({
                **build_pre_attempt_features(history, record, record["step_index"]),
                LABEL: "1" if record["is_correct"] else "0",
                "participant_id": participant_key(record["user_id"]),
                "session_id": record["session_id"],
                "question_id": record["question_id"],
                "attempt_id": record["id"],
                "dataset_source": source,
                "fold_id": "unassigned",
            })
        history.append(record)
    return rows


def assign_group_folds(rows) -> int:
    import numpy as np
    from sklearn.model_selection import StratifiedGroupKFold

    participants = [row["participant_id"] for row in rows]
    targets = np.array([int(row[LABEL]) for row in rows])
    for count in range(min(5, len(set(participants)), sum(targets == 1), sum(targets == 0)), 1, -1):
        cv = StratifiedGroupKFold(n_splits=count, shuffle=True, random_state=FOLD_SEED)
        split = list(cv.split(np.zeros(len(rows)), targets, participants))
        if any(len(set(targets[train])) != 2 or not len(test) for train, test in split):
            continue
        for fold, (_, indices) in enumerate(split, 1):
            for index in indices:
                rows[index]["fold_id"] = f"fold_{fold}"
        return count
    return 0


def write_dataset(rows: list[dict], directory: Path, *, prefix: str = "training_data") -> tuple[Path, int]:
    if not rows:
        raise ValueError("No eligible collection attempts were found")
    folds = assign_group_folds(rows)
    directory.mkdir(parents=True, exist_ok=True)
    with (directory / f"{prefix}.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=COLUMNS)
        writer.writeheader()
        writer.writerows(rows)
    path = directory / f"{prefix}.tab"
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, delimiter="\t", lineterminator="\n")
        writer.writerow(COLUMNS)
        writer.writerow([*["c"] * len(FEATURE_NAMES), "0 1", *["string"] * (len(METAS) - 1), "d"])
        writer.writerow([*[""] * len(FEATURE_NAMES), "class", *["meta"] * len(METAS)])
        writer.writerows([row[key] for key in COLUMNS] for row in rows)
    return path, folds
