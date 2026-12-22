import pickle
import tempfile
import unittest
from pathlib import Path

from backend.main import attempt_view
from backend.modeling.dataset import rows_from_records
from backend.modeling.experiment import compute_analysis_summary
from backend.modeling.features import (
    EXTENDED_FEATURE_NAMES,
    FEATURE_NAMES,
    build_extended_features,
    build_pre_attempt_features,
)
from backend.modeling.inference import load_model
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
        history = [
            record(0, correct=True, point="independence"),
            record(1, correct=True, point="conditional_prob"),
            record(2, point="classical_prob"),
            record(3, point="classical_prob"),
        ]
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

    def test_extended_features_exclude_current_confidence_and_track_role_and_history(self):
        h1 = {**record(0, correct=False), "confidence": "sure", "item_role": "base"}
        h2 = {**record(1, correct=True), "confidence": "unsure", "item_role": "base"}
        h3 = {**record(2, correct=True), "confidence": "sure", "item_role": "variant", "anchor_question_id": "question-1"}
        cand_guess = {**record(3, correct=False), "confidence": "guess", "item_role": "probe"}
        cand_sure = {**record(3, correct=True), "confidence": "sure", "item_role": "probe"}
        f1 = build_extended_features([h1, h2, h3], cand_guess, 4)
        f2 = build_extended_features([h1, h2, h3], cand_sure, 4)
        self.assertEqual(f1, f2)
        self.assertEqual(set(f1.keys()), set(EXTENDED_FEATURE_NAMES))
        self.assertAlmostEqual(f1["user_prev_avg_conf"], round((1.0 + 0.5 + 1.0) / 3, 4))
        self.assertAlmostEqual(f1["user_prev_high_conf_wrong_rate"], round(1 / 3, 4))
        self.assertAlmostEqual(f1["user_prev_low_conf_correct_rate"], round(1 / 3, 4))
        self.assertEqual(f1["prev_q_conf"], 1.0)
        self.assertEqual((f1["q_is_variant"], f1["q_is_probe"]), (0.0, 1.0))
        self.assertEqual(f1["user_prev_followup_acc"], 1.0)

        rows = rows_from_records([h1, h2, h3, cand_guess], include_extended=True)
        self.assertEqual(rows[-1]["confidence"], "guess")
        self.assertEqual(rows[-1]["item_role"], "probe")
        self.assertEqual(rows[-1]["prev_q_conf"], 1.0)

        summary = compute_analysis_summary([h1, h2, h3])
        self.assertEqual(summary["by_role"]["base"]["count"], 2)
        self.assertEqual(summary["by_role"]["variant"]["correct"], 1)
        self.assertEqual(summary["paired_followups"]["unsure_correct_to_variant"]["accuracy"], 1.0)

    def test_sklearn_pkl_bundle_loads_and_routes_extended_features(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "model.pkl"
            bundle = {
                "format": "zhilian_sklearn_v1",
                "feature_names": list(EXTENDED_FEATURE_NAMES),
                "pipeline": _StubClassifier(prob=0.67),
            }
            with path.open("wb") as stream:
                pickle.dump(bundle, stream)
            predictor = load_model(path)
            self.assertTrue(predictor.uses_confidence_features)
            history = [{**record(i, correct=True), "confidence": "sure", "item_role": "base"} for i in range(4)]
            questions = [{"id": "q1", "knowledge_point": "classical_prob", "difficulty_level": 2, "item_role": "base"}]
            res = recommend("model_active", history, questions, [], 5, predictor)
            self.assertEqual((res["mode"], res["predicted_prob"]), ("model_active", 0.67))

    def test_hybrid_strategy_high_conf_miss_guardrails_median_and_tiebreak(self):
        # 1. Single high-confidence miss forces same-KP L1 consolidation.
        hist = [
            {**record(0, correct=True, point="conditional_prob"), "confidence": "sure", "difficulty_level": 1},
            {**record(1, correct=True, point="independence"), "confidence": "sure", "difficulty_level": 1},
            {**record(2, correct=True, point="expectation_variance"), "confidence": "sure", "difficulty_level": 1},
            {**record(3, correct=False, point="classical_prob"), "confidence": "sure", "difficulty_level": 2},
        ]
        pool = [
            {"id": "cp-1", "knowledge_point": "classical_prob", "difficulty_level": 1, "item_role": "base"},
            {"id": "cp-2", "knowledge_point": "classical_prob", "difficulty_level": 2, "item_role": "base"},
            {"id": "in-1", "knowledge_point": "independence", "difficulty_level": 1, "item_role": "base"},
        ]
        r1 = recommend("model_active", hist, pool, hist, 5, lambda _: [0.72, 0.70, 0.70], base_limit=24)
        self.assertEqual((r1["question"]["id"], r1["decision_reason"]), ("cp-1", "rule_high_conf_wrong_consolidate"))

        # 2. Absolute same-KP cap (3) stops a 4th consecutive same-KP item even on high-conf miss.
        streak3 = [
            {**record(0, correct=True, point="independence"), "confidence": "sure", "difficulty_level": 1},
            {**record(1, correct=True, point="classical_prob"), "confidence": "sure", "difficulty_level": 1},
            {**record(2, correct=False, point="classical_prob"), "confidence": "sure", "difficulty_level": 1},
            {**record(3, correct=False, point="classical_prob"), "confidence": "sure", "difficulty_level": 1},
        ]
        r2 = recommend("model_active", streak3, pool, streak3, 5, lambda _: [0.70, 0.70, 0.70], base_limit=24)
        self.assertEqual(r2["question"]["id"], "in-1")

        # 3. After a miss on L1, no-step-up blocks L2; regular KP run=2 forces switching KP.
        miss_l1 = [
            {**record(0, correct=True, point="independence"), "confidence": "sure", "difficulty_level": 1},
            {**record(1, correct=True, point="conditional_prob"), "confidence": "sure", "difficulty_level": 1},
            {**record(2, correct=True, point="classical_prob"), "confidence": "sure", "difficulty_level": 1},
            {**record(3, correct=False, point="classical_prob"), "confidence": "unsure", "difficulty_level": 1},
        ]
        no_l1_same = [
            {"id": "ev-2", "knowledge_point": "expectation_variance", "difficulty_level": 2, "item_role": "base"},
            {"id": "ev-1", "knowledge_point": "expectation_variance", "difficulty_level": 1, "item_role": "base"},
        ]
        r3 = recommend("model_active", miss_l1, no_l1_same, miss_l1, 5, lambda _: [0.70, 0.72], base_limit=24)
        self.assertEqual(r3["question"]["id"], "ev-1")

        # 4. Second half or all-<0.55 pool switches to relative median ranking.
        ok_hist = [*hist[:-1], {**hist[-1], "is_correct": True}]
        r4 = recommend("model_active", ok_hist, pool, ok_hist, 5, lambda _: [0.20, 0.35, 0.50], base_limit=24)
        self.assertEqual((r4["decision_reason"], r4["question"]["id"]), ("model_relative_median", "cp-2"))
        # Second half (len(base_history) >= 12 for base_limit=24) also triggers median even with high probs.
        long_hist = [{**record(i, correct=True, point=["classical_prob", "conditional_prob", "independence", "expectation_variance"][i % 4]),
                      "confidence": "sure", "difficulty_level": 1} for i in range(12)]
        r5 = recommend("model_active", long_hist, pool, long_hist, 13, lambda _: [0.82, 0.68, 0.90], base_limit=24)
        self.assertEqual((r5["decision_reason"], r5["predicted_prob"]), ("model_relative_median", 0.82))

        # 5. Tie-break prefers least-practiced KP in session, then KP with prior high-conf/probe misses.
        tie_hist = [
            {**record(0, correct=False, point="classical_prob"), "confidence": "sure", "item_role": "base", "difficulty_level": 1},
            {**record(1, correct=True, point="conditional_prob"), "confidence": "sure", "item_role": "base", "difficulty_level": 1},
            {**record(2, correct=True, point="independence"), "confidence": "sure", "item_role": "base", "difficulty_level": 1},
            {**record(3, correct=True, point="expectation_variance"), "confidence": "sure", "item_role": "base", "difficulty_level": 1},
        ]
        # Fresh session with prior history: all session_kp_counts are 0, so weak KP (classical_prob) wins tie.
        tie_pool = [
            {"id": "in-2", "knowledge_point": "independence", "difficulty_level": 2, "item_role": "base"},
            {"id": "cp-2", "knowledge_point": "classical_prob", "difficulty_level": 2, "item_role": "base"},
        ]
        r6 = recommend("model_active", tie_hist, tie_pool, [], 1, lambda _: [0.70, 0.70], base_limit=24)
        self.assertEqual((r6["decision_reason"], r6["question"]["id"]), ("model_optimal_zone", "cp-2"))


class _StubClassifier:
    classes_ = [0, 1]

    def __init__(self, prob: float):
        self.prob = prob

    def predict_proba(self, matrix):
        return [[1.0 - self.prob, self.prob] for _ in matrix]
