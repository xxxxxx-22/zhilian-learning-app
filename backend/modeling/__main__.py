import argparse
import json
import os
from datetime import UTC, datetime, timedelta
from pathlib import Path
from random import Random

from .dataset import rows_from_records, write_dataset
from .experiment import run_ablation, run_experiment


def synthetic_records():
    rng = Random(37)
    points = ("classical_prob", "conditional_prob", "independence", "expectation_variance")
    start = datetime(2000, 1, 1, tzinfo=UTC)
    for player in range(8):
        for offset in range(24):
            level = 1 + offset // len(points) % 2
            probability = 0.55 + player * 0.047 - (level - 1) * 0.24
            yield {
                "id": f"synthetic-{player}-{offset:02}",
                "created": (start + timedelta(seconds=player * 10000 + offset * 25)).isoformat(),
                "user_id": f"synthetic-{player}",
                "session_id": f"synthetic-session-{player}",
                "question_id": f"synthetic-question-{offset:02}",
                "knowledge_point": points[offset % len(points)],
                "step_index": offset + 1,
                "difficulty_level": level,
                "is_correct": rng.random() < probability,
                "response_time_ms": rng.randint(4000, 55000),
                "used_hint": rng.random() > probability,
                "mode": "collect_only",
                "is_test": True,
            }


def export_attempts(output_dir: Path) -> dict:
    from backend.pocketbase import PocketBaseStore

    email = os.environ.get("PB_SUPERUSER_EMAIL")
    password = os.environ.get("PB_SUPERUSER_PASSWORD")
    if not email or not password:
        raise ValueError("Set PB_SUPERUSER_EMAIL and PB_SUPERUSER_PASSWORD before exporting")
    store = PocketBaseStore(os.environ.get("PB_URL", "http://127.0.0.1:18090"), email, password)
    try:
        records = store.records("attempts", filter="is_test = false", sort="created,id")
    finally:
        store.close()
    rows = rows_from_records(records)
    path, folds = write_dataset(rows, output_dir)
    return {"dataset_source": "real", "path": str(path), "attempt_count": len(rows), "fold_count": folds}


def main() -> None:
    parser = argparse.ArgumentParser(description="Export study attempts and evaluate Orange probability models")
    subparsers = parser.add_subparsers(dest="command", required=True)
    for command in ("export", "train", "ablate", "smoke"):
        task = subparsers.add_parser(command)
        task.add_argument("--output-dir", required=True, type=Path)
        if command == "train":
            task.add_argument("--input", required=True, type=Path, help="training_data.tab from export")
        if command == "ablate":
            task.add_argument("--snapshot", required=True, type=Path, help="Frozen JSON snapshot containing attempts")
    args = parser.parse_args()
    try:
        if args.command == "export":
            result = export_attempts(args.output_dir)
        elif args.command == "train":
            result = run_experiment(args.input, args.output_dir)
        elif args.command == "ablate":
            payload = json.loads(args.snapshot.read_text(encoding="utf-8"))
            records = [
                {
                    **row,
                    "is_test": bool(row.get("is_test")),
                    "is_correct": bool(row.get("is_correct")),
                    "used_hint": bool(row.get("used_hint")),
                }
                for row in payload["attempts"]
            ]
            result = run_ablation(records, args.output_dir)
        else:
            rows = rows_from_records(synthetic_records(), source="synthetic")
            path, _ = write_dataset(rows, args.output_dir, prefix="smoke_training_data")
            result = run_experiment(path, args.output_dir, dataset_source="synthetic")
    except (OSError, ValueError) as exc:
        parser.exit(1, f"{exc}\n")
    print(json.dumps(result, indent=2))


if __name__ == "__main__":
    main()
