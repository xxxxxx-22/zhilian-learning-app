import csv
from collections import defaultdict
from hashlib import sha256
from pathlib import Path

from .features import EXTENDED_FEATURE_NAMES, FEATURE_NAMES, build_extended_features


LABEL = "is_correct"
METAS = (
    "participant_id", "session_id", "question_id", "attempt_id", "dataset_source",
    "confidence", "item_role", "anchor_question_id", "fold_id",
)
COLUMNS = (*FEATURE_NAMES, LABEL, *METAS)
EXTENDED_COLUMNS = (*EXTENDED_FEATURE_NAMES, LABEL, *METAS)
FOLD_SEED = 37


def participant_key(value: str) -> str:
    return sha256(f"zhilian-participant|{value}".encode()).hexdigest()[:20]


def rows_from_records(records, *, source="real", include_extended=False):
    """Apply the online feature builder before adding each completed attempt to its history."""
    histories = defaultdict(list)
    rows = []
    include_test = source == "synthetic"
    names = EXTENDED_FEATURE_NAMES if include_extended else FEATURE_NAMES
    for record in sorted(records, key=lambda row: (row["created"], row["id"])):
        if record["is_test"] is not include_test:
            continue
        history = histories[record["user_id"]]
        if record["mode"] == "collect_only":
            features = build_extended_features(history, record, record["step_index"])
            rows.append({
                **{key: features[key] for key in names},
                LABEL: "1" if record["is_correct"] else "0",
                "participant_id": participant_key(record["user_id"]),
                "session_id": record["session_id"],
                "question_id": record["question_id"],
                "attempt_id": record["id"],
                "dataset_source": source,
                "confidence": record.get("confidence") or "",
                "item_role": record.get("item_role") or "base",
                "anchor_question_id": record.get("anchor_question_id") or "",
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


def write_dataset(
    rows: list[dict],
    directory: Path,
    *,
    prefix: str = "training_data",
    feature_names: tuple[str, ...] = FEATURE_NAMES,
    fold_map: dict[str, str] | None = None,
) -> tuple[Path, int]:
    if not rows:
        raise ValueError("No eligible collection attempts were found")
    if fold_map is not None:
        for row in rows:
            row["fold_id"] = fold_map[row["participant_id"]]
        folds = len(set(row["fold_id"] for row in rows) - {"unassigned"})
    else:
        folds = assign_group_folds(rows)
    columns = (*feature_names, LABEL, *METAS)
    directory.mkdir(parents=True, exist_ok=True)
    with (directory / f"{prefix}.csv").open("w", encoding="utf-8", newline="") as stream:
        writer = csv.DictWriter(stream, fieldnames=columns)
        writer.writeheader()
        writer.writerows({key: row[key] for key in columns} for row in rows)
    path = directory / f"{prefix}.tab"
    types = [*["c"] * len(feature_names), "0 1", *["string"] * (len(METAS) - 1), "d"]
    roles = [*[""] * len(feature_names), "class", *["meta"] * len(METAS)]
    with path.open("w", encoding="utf-8", newline="") as stream:
        writer = csv.writer(stream, delimiter="\t", lineterminator="\n")
        writer.writerow(columns)
        writer.writerow(types)
        writer.writerow(roles)
        writer.writerows([row[key] for key in columns] for row in rows)
    return path, folds
