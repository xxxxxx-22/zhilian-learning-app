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

CONFIDENCE_EXTRA_FEATURE_NAMES = (
    "user_prev_avg_conf",
    "user_prev_high_conf_wrong_rate",
    "user_prev_low_conf_correct_rate",
    "prev_q_conf",
    "kp_prev_avg_conf",
    "q_is_variant",
    "q_is_probe",
    "user_prev_followup_acc",
)

EXTENDED_FEATURE_NAMES = (*FEATURE_NAMES, *CONFIDENCE_EXTRA_FEATURE_NAMES)

CONFIDENCE_SCORES = {"guess": 0.0, "unsure": 0.5, "sure": 1.0}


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


def build_extended_features(
    history: Sequence[Mapping], candidate: Mapping, step_index: int
) -> dict[str, float]:
    """Extend the 11 baseline features with strictly pre-attempt confidence and item-role signals."""
    base = build_pre_attempt_features(history, candidate, step_index)
    rated = [
        (row, CONFIDENCE_SCORES[row["confidence"]])
        for row in history
        if row.get("confidence") in CONFIDENCE_SCORES
    ]
    rated_count = len(rated)
    avg_conf = sum(score for _, score in rated) / rated_count if rated_count else 0.5
    high_wrong = sum(1 for row, _ in rated if row["confidence"] == "sure" and not row["is_correct"])
    low_correct = sum(
        1 for row, _ in rated if row["confidence"] in ("guess", "unsure") and row["is_correct"]
    )
    kp = candidate["knowledge_point"]
    kp_rated = [score for row, score in rated if row["knowledge_point"] == kp]
    last_conf = history[-1].get("confidence") if history else None
    followups = [float(row["is_correct"]) for row in history if row.get("item_role") in ("variant", "probe")]
    role = candidate.get("item_role") or "base"
    return {
        **base,
        "user_prev_avg_conf": round(avg_conf, 4),
        "user_prev_high_conf_wrong_rate": round(high_wrong / rated_count, 4) if rated_count else 0.0,
        "user_prev_low_conf_correct_rate": round(low_correct / rated_count, 4) if rated_count else 0.0,
        "prev_q_conf": CONFIDENCE_SCORES[last_conf] if last_conf in CONFIDENCE_SCORES else 0.5,
        "kp_prev_avg_conf": round(sum(kp_rated) / len(kp_rated) if kp_rated else avg_conf, 4),
        "q_is_variant": 1.0 if role == "variant" else 0.0,
        "q_is_probe": 1.0 if role == "probe" else 0.0,
        "user_prev_followup_acc": round(sum(followups) / len(followups) if followups else base["user_prev_acc"], 4),
    }
