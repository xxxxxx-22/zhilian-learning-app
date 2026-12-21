from collections import Counter
from hashlib import sha256

from .features import build_extended_features, build_pre_attempt_features


FOLLOWUP_CONFIDENCES = ("guess", "unsure", "sure")


def _feature_builder(model):
    return build_extended_features if getattr(model, "uses_confidence_features", False) else build_pre_attempt_features


def followup_for(last_attempt, questions, done, *, questions_by_id=None):
    """Return the paired variant/probe for a correct step 5+ base attempt, never chaining."""
    if not last_attempt or (last_attempt.get("item_role") or "base") != "base":
        return None
    if last_attempt.get("is_correct") is not True or last_attempt.get("step_index", 0) < 5:
        return None
    confidence = last_attempt.get("confidence")
    if confidence not in FOLLOWUP_CONFIDENCES:
        return None
    lookup = {q["id"]: q for q in questions} if questions_by_id is None else questions_by_id
    anchor = lookup.get(last_attempt["question_id"])
    anchor_code = anchor.get("code") if anchor else None
    if not anchor_code:
        return None
    want_role = "probe" if confidence == "sure" else "variant"
    return next(
        (q for q in questions if q["id"] not in done
         and q.get("item_role") == want_role and q.get("anchor_code") == anchor_code),
        None,
    )


def recommend(mode, history, questions, session_history, step_index, model=None, *, seed="", base_limit=None):
    done = {row["question_id"] for row in session_history}
    questions_by_id = {q["id"]: q for q in questions}
    anchor_codes = {q.get("anchor_code") for q in questions if q.get("anchor_code")}

    followup = followup_for(
        session_history[-1] if session_history else None, questions, done, questions_by_id=questions_by_id
    )
    if followup is not None:
        effective_mode = (
            "collect_only" if mode == "collect_only"
            else ("cold_start" if mode == "cold_start" or model is None or len(history) < 4 else "model_active")
        )
        feature_builder = _feature_builder(model)
        probability = (
            model([feature_builder(history, followup, step_index)])[0]
            if effective_mode == "model_active" else None
        )
        reason = "rule_high_conf_correct_probe" if followup.get("item_role") == "probe" else "rule_low_conf_correct_variant"
        return {
            "question": followup,
            "predicted_prob": probability,
            "decision_reason": reason,
            "mode": effective_mode,
            "candidates": [{"question_id": followup["id"], "knowledge_point": followup["knowledge_point"],
                            "difficulty_level": followup["difficulty_level"], "predicted_prob": probability}],
        }

    base_history = [row for row in session_history if (row.get("item_role") or "base") == "base"]
    if base_limit is not None and len(base_history) >= base_limit:
        return {"question": None, "predicted_prob": None, "decision_reason": "session_complete", "mode": mode,
                "candidates": []}

    eligible = [question for question in questions
                if question["id"] not in done and (question.get("item_role") or "base") == "base"]
    if not eligible:
        return {"question": None, "predicted_prob": None, "decision_reason": "no_candidates", "mode": mode,
                "candidates": []}

    def tie(question):
        return sha256(f"{seed}|{question['id']}".encode()).digest()

    probabilities = [None] * len(eligible)
    if mode == "collect_only":
        bucket_counts = Counter((row["knowledge_point"], row["difficulty_level"]) for row in base_history)
        previous = {row["question_id"] for row in history}
        # Keep the first 4 warmup items off anchor questions when paired follow-ups exist.
        warmup = bool(anchor_codes) and len(session_history) < 4
        chosen = min(eligible, key=lambda q: (
            warmup and (q["difficulty_level"] != 1 or q.get("code") in anchor_codes),
            bucket_counts[q["knowledge_point"], q["difficulty_level"]],
            q["id"] in previous,
            tie(q),
        ))
        reason = "collect_balanced"
    elif mode == "cold_start" or model is None or len(history) < 4:
        mode, reason = "cold_start", "cold_start_rule"
        covered = {row["knowledge_point"] for row in history}
        chosen = min(eligible, key=lambda q: (
            q["difficulty_level"] != 1, q["knowledge_point"] in covered, q.get("code") in anchor_codes, tie(q),
        ))
    else:
        feature_builder = _feature_builder(model)
        feature_rows = [feature_builder(history, q, step_index) for q in eligible]
        probabilities = model(feature_rows)
        scored = list(zip(eligible, probabilities, feature_rows, strict=True))
        last = history[-1]
        guard = [item for item in scored if not last["is_correct"]
                 and item[0]["knowledge_point"] == last["knowledge_point"]
                 and item[0]["difficulty_level"] == 1 and item[2]["kp_wrong_streak"] >= 2]
        optimal = [item for item in scored if 0.55 <= item[1] <= 0.8]
        low = [item for item in scored if item[1] < 0.55]
        if guard:
            chosen, _, _ = min(guard, key=lambda item: (abs(item[1] - 0.55), tie(item[0])))
            reason = "rule_wrong_streak_consolidate"
        elif optimal:
            chosen, _, _ = min(optimal, key=lambda item: (abs(item[1] - 0.68), tie(item[0])))
            reason = "model_optimal_zone"
        elif low:
            chosen, _, _ = min(low, key=lambda item: (item[0]["difficulty_level"], -item[1], tie(item[0])))
            reason = "model_consolidate"
        else:
            chosen, _, _ = min(scored, key=lambda item: (-item[0]["difficulty_level"], item[2]["kp_prev_acc"], tie(item[0])))
            reason = "model_advance"

    candidates = [{"question_id": q["id"], "knowledge_point": q["knowledge_point"],
                   "difficulty_level": q["difficulty_level"], "predicted_prob": p}
                  for q, p in zip(eligible, probabilities, strict=True)]
    return {
        "question": chosen,
        "predicted_prob": probabilities[eligible.index(chosen)],
        "decision_reason": reason,
        "mode": mode,
        "candidates": candidates,
    }
