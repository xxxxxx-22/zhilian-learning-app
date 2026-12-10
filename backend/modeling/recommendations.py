from collections import Counter
from hashlib import sha256

from .features import build_pre_attempt_features


def recommend(mode, history, questions, session_history, step_index, model=None, *, seed=""):
    done = {row["question_id"] for row in session_history}
    eligible = [question for question in questions if question["id"] not in done]
    if not eligible:
        return {"question": None, "predicted_prob": None, "decision_reason": "no_candidates", "mode": mode,
                "candidates": []}

    def tie(question):
        return sha256(f"{seed}|{question['id']}".encode()).digest()

    probabilities = [None] * len(eligible)
    if mode == "collect_only":
        bucket_counts = Counter((row["knowledge_point"], row["difficulty_level"]) for row in session_history)
        previous = {row["question_id"] for row in history}
        chosen = min(eligible, key=lambda q: (bucket_counts[q["knowledge_point"], q["difficulty_level"]],
                                               q["id"] in previous, tie(q)))
        reason = "collect_balanced"
    elif mode == "cold_start" or model is None or len(history) < 4:
        mode, reason = "cold_start", "cold_start_rule"
        covered = {row["knowledge_point"] for row in history}
        chosen = min(eligible, key=lambda q: (q["difficulty_level"] != 1, q["knowledge_point"] in covered, tie(q)))
    else:
        feature_rows = [build_pre_attempt_features(history, q, step_index) for q in eligible]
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
