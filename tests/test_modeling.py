import unittest

from backend.main import attempt_view
from backend.modeling.dataset import rows_from_records
from backend.modeling.features import FEATURE_NAMES, build_pre_attempt_features
from backend.modeling.recommendations import recommend


def record(index, *, player="player", correct=False, mode="collect_only", test=False, point="classical_prob"):
    return {
        "id": f"attempt-{index}", "created": f"2000-01-01T00:00:{index:02}Z", "user_id": player,
        "session_id": "session", "question_id": f"question-{index}", "knowledge_point": point,
        "difficulty_level": 1, "step_index": index + 1, "is_correct": correct,
        "response_time_ms": 8000, "used_hint": True, "mode": mode, "is_test": test,
    }


class ModelingTest(unittest.TestCase):
    def test_export_uses_only_prior_attempts_for_features(self):
        first = record(0, correct=True)
        second = record(1, mode="cold_start")
        third = record(3, correct=True)
        rows = rows_from_records([third, record(2, test=True), second, record(4, player="someone"), first])
        self.assertEqual([row["attempt_id"] for row in rows], ["attempt-0", "attempt-3", "attempt-4"])
        self.assertEqual(rows[0]["user_prev_attempts"], 0)
        self.assertEqual(rows[0]["user_avg_time_ms"], 25000)
        expected = build_pre_attempt_features([first, second], third, third["step_index"])
        self.assertEqual({name: rows[1][name] for name in FEATURE_NAMES}, expected)
        self.assertEqual(rows[1]["prev_q_is_correct"], 0)
        self.assertEqual(rows[1]["is_correct"], "1")
        self.assertEqual(rows[2]["user_prev_attempts"], 0)

    def test_collection_covers_every_available_point_and_level_before_repeat(self):
        questions = [{"id": f"{point}-{level}-{n}", "knowledge_point": point, "difficulty_level": level}
                     for point in ["p1", "p2", "p3", "p4"] for level in (1, 2) for n in range(3)]
        history = []
        for step in range(1, 9):
            result = recommend("collect_only", history, questions, history, step, seed="session-a")
            chosen = result["question"]
            self.assertIsNone(result["predicted_prob"])
            history.append({**chosen, "question_id": chosen["id"]})
        self.assertEqual(len({(row["knowledge_point"], row["difficulty_level"]) for row in history}), 8)

    def test_model_guardrail_overrides_optimal_probability_after_two_wrong_answers(self):
        history = [record(0, correct=True), record(1, correct=True), record(2), record(3)]
        questions = [{"id": "basic", "knowledge_point": "classical_prob", "difficulty_level": 1},
                     {"id": "challenge", "knowledge_point": "independence", "difficulty_level": 2}]
        result = recommend("model_active", history, questions, history, 5, lambda _: [0.40, 0.68])
        self.assertEqual(result["question"]["id"], "basic")
        self.assertEqual(result["decision_reason"], "rule_wrong_streak_consolidate")
        self.assertEqual(result["predicted_prob"], 0.40)
        result = recommend("model_active", history[:-1], questions, [], 1, lambda _: self.fail("premature prediction"))
        self.assertEqual(result["mode"], "cold_start")

    def test_followup_routing_handles_variant_probe_warmup_and_no_chaining(self):
        points = ("classical_prob", "conditional_prob", "independence", "expectation_variance")
        questions = [
            {"id": f"{p}-b1", "code": f"{p}-1", "knowledge_point": p, "difficulty_level": 1, "item_role": "base"}
            for p in points
        ] + [
            {"id": f"{p}-a", "code": f"{p}-a", "knowledge_point": p, "difficulty_level": 2, "item_role": "base"}
            for p in points
        ] + [
            {"id": "cp-v", "code": "cp-v", "knowledge_point": "classical_prob", "difficulty_level": 2,
             "item_role": "variant", "anchor_code": "classical_prob-a"},
            {"id": "cp-p", "code": "cp-p", "knowledge_point": "classical_prob", "difficulty_level": 2,
             "item_role": "probe", "anchor_code": "classical_prob-a"},
        ]
        # Warmup (steps 1..4) stays off anchors and picks basic questions first.
        warmup_hist = []
        for step in range(1, 5):
            res = recommend("collect_only", warmup_hist, questions, warmup_hist, step, seed="s1")
            q = res["question"]
            self.assertEqual((q["item_role"], q["difficulty_level"]), ("base", 1))
            warmup_hist.append({**q, "question_id": q["id"], "step_index": step, "is_correct": True, "confidence": "sure"})
        # Non-high confidence correct on anchor -> variant (both collect_only and model_active).
        anchor_row = {
            "question_id": "classical_prob-a", "knowledge_point": "classical_prob", "difficulty_level": 2,
            "item_role": "base", "step_index": 5, "is_correct": True, "confidence": "unsure",
            "response_time_ms": 5000, "used_hint": False,
        }
        v_res = recommend("collect_only", [*warmup_hist, anchor_row], questions, [*warmup_hist, anchor_row], 6)
        self.assertEqual((v_res["question"]["id"], v_res["decision_reason"]), ("cp-v", "rule_low_conf_correct_variant"))
        # High confidence correct on anchor -> probe, with predicted_prob in model_active.
        sure_row = {**anchor_row, "confidence": "sure"}
        p_res = recommend(
            "model_active",
            [{**r, "response_time_ms": 5000, "used_hint": False} for r in warmup_hist] + [sure_row],
            questions, [*warmup_hist, sure_row], 6, lambda _: [0.62],
        )
        self.assertEqual((p_res["question"]["id"], p_res["decision_reason"], p_res["predicted_prob"]),
                         ("cp-p", "rule_high_conf_correct_probe", 0.62))
        # High confidence wrong or follow-up itself never triggers another follow-up.
        wrong_row = {**anchor_row, "is_correct": False, "confidence": "sure"}
        w_res = recommend("collect_only", [*warmup_hist, wrong_row], questions, [*warmup_hist, wrong_row], 6)
        self.assertEqual(w_res["question"]["item_role"], "base")
        chain_row = {**v_res["question"], "question_id": "cp-v", "step_index": 6, "is_correct": True, "confidence": "sure"}
        c_res = recommend("collect_only", [*warmup_hist, anchor_row, chain_row], questions,
                          [*warmup_hist, anchor_row, chain_row], 7)
        self.assertEqual(c_res["question"]["item_role"], "base")
        # base_limit stops after all base questions once no follow-up is pending.
        done_res = recommend("collect_only", [*warmup_hist, anchor_row, chain_row], questions,
                             [*warmup_hist, anchor_row, chain_row], 7, base_limit=5)
        self.assertIsNone(done_res["question"])

    def test_attempt_view_includes_review_snapshot_when_question_provided(self):
        rec = {
            **record(0, correct=False),
            "selected_option": "A",
            "option_change_count": 1,
            "decision_reason": "collect_balanced",
            "has_prediction": False,
            "predicted_prob": 0,
            "feedback": {"correct_option": "B", "explanation": "Because 2/6 = 1/3."},
        }
        q = {
            "stem": "Sample stem",
            "options": {"A": "1/6", "B": "1/3", "C": "1/2", "D": "2/3"},
            "hint_text": "Count outcomes > 4",
        }
        view = attempt_view(rec, q)
        self.assertEqual(view["correct_option"], "B")
        self.assertEqual(view["explanation"], "Because 2/6 = 1/3.")
        self.assertEqual(view["stem"], "Sample stem")
        self.assertEqual(view["options"]["B"], "1/3")
        self.assertIsNone(view["predicted_prob"])
