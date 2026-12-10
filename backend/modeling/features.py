from collections.abc import Mapping, Sequence
from itertools import takewhile


FEATURE_NAMES = (
    "user_prev_attempts",
    "user_prev_acc",
    "user_recent5_acc",
    "user_avg_time_ms",
    "user_hint_rate",
    "kp_prev_attempts",
    "kp_prev_acc",
    "kp_wrong_streak",
    "q_difficulty_level",
    "session_step_index",
    "prev_q_is_correct",
)


def build_pre_attempt_features(
    history: Sequence[Mapping], candidate: Mapping, step_index: int
) -> dict[str, float]:
    """Use completed attempts in chronological order, then the next question's metadata."""
    total = len(history)
    correct = [float(row["is_correct"]) for row in history]
    recent = correct[-5:]
    accuracy = sum(correct) / total if total else 0.5
    kp = candidate["knowledge_point"]
    kp_correct = [flag for row, flag in zip(history, correct) if row["knowledge_point"] == kp]
    return {
        "user_prev_attempts": float(total),
        "user_prev_acc": round(accuracy, 4),
        "user_recent5_acc": round(sum(recent) / len(recent), 4) if recent else 0.5,
        "user_avg_time_ms": round(sum(row["response_time_ms"] for row in history) / total, 2) if total else 25000.0,
        "user_hint_rate": round(sum(row["used_hint"] for row in history) / total, 4) if total else 0.0,
        "kp_prev_attempts": float(len(kp_correct)),
        "kp_prev_acc": round(sum(kp_correct) / len(kp_correct) if kp_correct else accuracy, 4),
        "kp_wrong_streak": float(sum(1 for _ in takewhile(lambda flag: flag == 0, reversed(kp_correct)))),
        "q_difficulty_level": float(candidate["difficulty_level"]),
        "session_step_index": float(step_index),
        "prev_q_is_correct": correct[-1] if correct else 0.5,
    }
