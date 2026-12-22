from collections import Counter
from hashlib import sha256
from statistics import median

from .features import build_extended_features, build_pre_attempt_features


FOLLOWUP_CONFIDENCES = ("guess", "unsure", "sure")
ZPD_LOW, ZPD_HIGH, ZPD_TARGET = 0.60, 0.80, 0.70
MAX_REGULAR_KP_RUN = 2
MAX_CONSOLIDATE_KP_RUN = 3


def _feature_builder(model):
    return build_extended_features if getattr(model, "uses_confidence_features", False) else build_pre_attempt_features


def _trailing_kp_run(session_history, knowledge_point: str) -> int:
    run = 0
    for row in reversed(session_history):
        if row.get("knowledge_point") != knowledge_point:
            break
        run += 1
    return run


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
        last_kp = last["knowledge_point"]
        last_wrong = not last["is_correct"]
        last_high_conf_wrong = last_wrong and last.get("confidence") == "sure"
        last_diff = last.get("difficulty_level")

        # Count current-session KP exposure and historical weak-KP signals for tie-breaking.
        session_kp_counts = Counter(row.get("knowledge_point") for row in session_history)
        weak_kp_misses = Counter(
            row.get("knowledge_point")
            for row in history
            if (not row["is_correct"] and (row.get("confidence") == "sure" or row.get("item_role") == "probe"))
        )
        session_last_kp = session_history[-1].get("knowledge_point") if session_history else last_kp
        kp_run = _trailing_kp_run(session_history, session_last_kp) if session_history else 0

        def tie_key(item):
            q = item[0]
            return (session_kp_counts[q["knowledge_point"]], -weak_kp_misses[q["knowledge_point"]], tie(q))

        # Layer 2: rule-based consolidation on high-confidence miss or >=2 consecutive KP misses.
        # Allow up to 3 consecutive same-KP items when consolidating; relax cleanly if no L1 remains.
        consolidate_allowed = kp_run < MAX_CONSOLIDATE_KP_RUN or session_last_kp != last_kp
        same_kp_basic = [
            item for item in scored
            if last_wrong and consolidate_allowed
            and item[0]["knowledge_point"] == last_kp
            and item[0]["difficulty_level"] == 1
        ]
        high_conf_guard = same_kp_basic if last_high_conf_wrong else []
        streak_guard = [item for item in same_kp_basic if item[2]["kp_wrong_streak"] >= 2]

        if high_conf_guard:
            chosen, _, _ = min(high_conf_guard, key=lambda item: (abs(item[1] - ZPD_TARGET), tie_key(item)))
            reason = "rule_high_conf_wrong_consolidate"
        elif streak_guard:
            chosen, _, _ = min(streak_guard, key=lambda item: (abs(item[1] - 0.55), tie_key(item)))
            reason = "rule_wrong_streak_consolidate"
        else:
            # Layer 3: model scoring with hard guardrails that relax progressively so pool is never empty.
            pool = scored
            if last_wrong and last_diff is not None:
                no_step_up = [item for item in pool if item[0]["difficulty_level"] <= last_diff]
                if no_step_up:
                    pool = no_step_up
            if kp_run >= MAX_REGULAR_KP_RUN:
                other_kp = [item for item in pool if item[0]["knowledge_point"] != session_last_kp]
                if other_kp:
                    pool = other_kp

            pool_probs = [item[1] for item in pool]
            half_point = max(1, (base_limit if base_limit is not None else 24) // 2)
            use_relative = len(base_history) >= half_point or max(pool_probs) < 0.55
            optimal = [item for item in pool if ZPD_LOW <= item[1] <= ZPD_HIGH]
            low = [item for item in pool if item[1] < ZPD_LOW]

            if use_relative:
                mid = median(pool_probs)
                chosen, _, _ = min(pool, key=lambda item: (abs(item[1] - mid), tie_key(item)))
                reason = "model_relative_median"
            elif optimal:
                chosen, _, _ = min(optimal, key=lambda item: (abs(item[1] - ZPD_TARGET), tie_key(item)))
                reason = "model_optimal_zone"
            elif low:
                chosen, _, _ = min(low, key=lambda item: (item[0]["difficulty_level"], -item[1], tie_key(item)))
                reason = "model_consolidate"
            else:
                chosen, _, _ = min(pool, key=lambda item: (-item[0]["difficulty_level"], item[2]["kp_prev_acc"], tie_key(item)))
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
