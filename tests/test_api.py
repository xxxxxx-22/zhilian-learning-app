"""Practice flow checks without a running PocketBase process."""

import copy
import json
import re
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import httpx
from fastapi.testclient import TestClient

from backend import manage
from backend.main import Settings, create_app
from backend.pocketbase import PocketBaseError, PocketBaseStore, participant_email


class MemoryStore:
    def __init__(self):
        topics = ("classical_prob", "conditional_prob", "independence", "expectation_variance")
        self.collections = {name: {} for name in ("questions", "sessions", "attempts", "users")}
        for index in range(36):
            self.create("questions", {
                "code": f"q{index:02}", "topic": "probability_basics", "knowledge_point": topics[index % 4],
                "difficulty_level": 1 if index % 12 < 8 else 2, "stem": f"Sample {index}",
                "options": {"A": "0", "B": "1/2", "C": "3/4", "D": "1"}, "hint_text": "Think",
                "correct_option": "B", "explanation": "Snapshot feedback", "is_sample": index < 12,
            })
        for code, name in [("DEMO-2026", "测试学员"), ("pilot-code-long-enough", "试用 01")]:
            self.create("users", {"name": name, "email": participant_email(code, "DEMO-2026"), "password": code})

    def login(self, email, password):
        for user in self.collections["users"].values():
            if (user["email"], user["password"]) == (email, password):
                return {"token": user["id"], "record": user}
        raise PocketBaseError(400)

    def refresh(self, token):
        if token not in self.collections["users"]:
            raise PocketBaseError(401)
        return self.get("users", token)

    def records(self, collection, filter="", sort=""):
        rows = list(self.collections[collection].values())
        for field, expected in re.findall(r'(\w+)=("(?:[^"\\]|\\.)*"|true|false)', filter):
            rows = [row for row in rows if row.get(field, "") == json.loads(expected)]
        for key in reversed(sort.split(",")):
            if key:
                rows.sort(key=lambda row: row.get(key.lstrip("-"), ""), reverse=key.startswith("-"))
        return copy.deepcopy(rows)

    def get(self, collection, record_id):
        try:
            return copy.deepcopy(self.collections[collection][record_id])
        except KeyError as exc:
            raise PocketBaseError(404) from exc

    def create(self, collection, fields):
        count = len(self.collections[collection]) + 1
        record_id = f"{count:015d}"
        record = {**fields, "id": record_id, "created": f"2026-12-10 12:00:{count:02d}.000Z"}
        self.collections[collection][record_id] = copy.deepcopy(record)
        return copy.deepcopy(record)

    def update(self, collection, record_id, fields):
        self.collections[collection][record_id].update(copy.deepcopy(fields))
        return self.get(collection, record_id)


class PracticeApiTests(unittest.TestCase):
    def setUp(self):
        self.store = MemoryStore()
        self.client = TestClient(create_app(Settings(), store=self.store))
        self.addCleanup(self.client.close)

    def authenticate(self, code="DEMO-2026"):
        login = self.client.post("/api/login", json={"code": code})
        self.assertEqual(login.status_code, 200, login.text)
        return {"Authorization": f"Bearer {login.json()['token']}"}

    @staticmethod
    def answer(item, option="B", confidence="unsure"):
        payload = {
            "step_index": item["step_index"], "question_id": item["question"]["id"], "selected_option": option,
            "response_time_ms": 2500, "used_hint": True, "option_change_count": 2,
        }
        if confidence is not ...:
            payload["confidence"] = confidence
        return payload

    def test_practice_resume_scoring_retry_and_user_isolation(self):
        self.assertEqual(self.client.post("/api/sessions").status_code, 401)
        self.assertEqual(self.client.post("/api/login", json={"code": "unknown"}).status_code, 401)
        headers = self.authenticate(" DEMO-2026 ")
        pilot = self.authenticate("pilot-code-long-enough")

        start = self.client.post("/api/sessions", headers=headers).json()
        self.assertEqual((start["total"], start["mode"]), (12, "collect_only"))
        self.assertEqual(self.client.post("/api/sessions", headers=headers).json(), start)
        pilot_start = self.client.post("/api/sessions", headers=pilot).json()
        self.assertEqual(pilot_start["total"], 24)
        self.assertFalse(self.store.get("questions", pilot_start["next"]["question"]["id"])["is_sample"])
        self.assertTrue(self.store.get("questions", start["next"]["question"]["id"])["is_sample"])
        session_url = f"/api/sessions/{start['session_id']}"
        next_url, submit_url = f"{session_url}/next", f"{session_url}/submit"
        self.assertEqual(self.client.get(next_url, headers=pilot).status_code, 404)

        first = start["next"]
        self.assertEqual(self.client.get(next_url, headers=headers).json(), first)
        self.assertNotIn("correct_option", first["question"])
        self.assertNotIn("explanation", first["question"])
        submitted = self.answer(first)
        self.assertEqual(self.client.post(submit_url, headers=pilot, json=submitted).status_code, 404)
        self.assertEqual(self.client.post(submit_url, headers=headers, json={**submitted, "step_index": 2}).status_code, 409)
        self.assertEqual(self.client.post(submit_url, headers=headers, json={**submitted, "response_time_ms": -1}).status_code, 422)

        # Edits during practice cannot alter the already displayed question's grading.
        self.store.update("questions", submitted["question_id"], {"correct_option": "A", "explanation": "Edited"})
        response = self.client.post(submit_url, headers=headers, json=submitted)
        self.assertEqual(response.status_code, 200, response.text)
        scored = response.json()
        self.assertEqual((scored["correct_option"], scored["explanation"]), ("B", "Snapshot feedback"))
        self.assertTrue(scored["attempt"]["is_correct"])
        self.assertTrue(scored["attempt"]["used_hint"])
        self.assertIsNone(scored["attempt"]["predicted_prob"])
        self.assertEqual(scored["attempt"]["session_id"], start["session_id"])

        for step in range(2, 13):
            item = self.client.get(next_url, headers=headers).json()
            self.assertEqual(item["step_index"], step)
            self.assertTrue(self.store.get("questions", item["question"]["id"])["is_sample"])
            response = self.client.post(submit_url, headers=headers, json=self.answer(item))
            self.assertEqual(response.status_code, 200, response.text)
        self.assertIsNone(self.client.get(next_url, headers=headers).json()["question"])
        self.assertEqual(self.client.post(submit_url, headers=headers, json=submitted).json(), scored)
        self.assertEqual(self.client.post(submit_url, headers=headers, json={**submitted, "selected_option": "A"}).status_code, 409)

        history = self.client.get("/api/history", headers=headers).json()["attempts"]
        self.assertEqual([attempt["step_index"] for attempt in history], list(range(1, 13)))
        self.assertEqual(len({attempt["question_id"] for attempt in history}), 12)
        self.assertTrue(all(row["is_test"] for row in self.store.records("attempts")))
        self.assertEqual(self.client.get("/api/history", headers=pilot).json()["attempts"], [])
        self.assertNotEqual(self.client.post("/api/sessions", headers=headers).json()["session_id"], start["session_id"])

    def test_confidence_and_extra_followup_extend_round_past_base_limit(self):
        # Mark one sample base question as an anchor with both a variant and a probe.
        anchor = self.store.records("questions", filter="is_sample=true", sort="code")[-1]
        self.store.create("questions", {
            "code": f"{anchor['code']}-p", "topic": "probability_basics",
            "knowledge_point": anchor["knowledge_point"], "difficulty_level": 2,
            "stem": "Probe", "options": {"A": "0", "B": "1", "C": "2", "D": "3"},
            "hint_text": "H", "correct_option": "B", "explanation": "E",
            "is_sample": True, "item_role": "probe", "anchor_code": anchor["code"],
        })
        headers = self.authenticate("DEMO-2026")
        start = self.client.post("/api/sessions", headers=headers).json()
        self.assertEqual(start["total"], 12)
        sid = start["session_id"]
        seen = []
        current = start["next"]
        while current["question"] is not None:
            res = self.client.post(
                f"/api/sessions/{sid}/submit", headers=headers,
                json={**self.answer(current, "B"), "confidence": "sure"},
            )
            self.assertEqual(res.status_code, 200, res.text)
            body = res.json()
            self.assertEqual(body["attempt"]["confidence"], "sure")
            seen.append(body["attempt"])
            current = self.client.get(f"/api/sessions/{sid}/next", headers=headers).json()
        self.assertEqual(len(seen), 13)
        self.assertEqual(sum(1 for a in seen if a["item_role"] == "base"), 12)
        probes = [a for a in seen if a["item_role"] == "probe"]
        self.assertEqual(len(probes), 1)
        self.assertEqual(probes[0]["anchor_question_id"], anchor["id"])
        # New submissions omitting confidence or sending null are rejected (422) so v1.0.0 clients cannot pollute data.
        start2 = self.client.post("/api/sessions", headers=headers).json()
        sid2 = start2["session_id"]
        first2 = start2["next"]
        self.assertEqual(
            self.client.post(f"/api/sessions/{sid2}/submit", headers=headers, json=self.answer(first2, "B", ...)).status_code,
            422,
        )
        self.assertEqual(
            self.client.post(f"/api/sessions/{sid2}/submit", headers=headers, json=self.answer(first2, "B", None)).status_code,
            422,
        )
        self.assertEqual(
            self.client.post(f"/api/sessions/{sid2}/submit", headers=headers, json=self.answer(first2, "B", "invalid")).status_code,
            422,
        )
        self.assertEqual(len(self.store.records("attempts", filter=f'session_id="{sid2}"')), 0)
        # Legacy already-stored attempts with empty confidence still read as null and allow matching replay.
        user_id = self.store.get("sessions", sid2)["user_id"]
        self.store.create("attempts", {
            "session_id": sid2, "user_id": user_id, "is_test": True,
            "question_id": first2["question"]["id"], "knowledge_point": first2["question"]["knowledge_point"],
            "difficulty_level": first2["question"]["difficulty_level"], "step_index": 1,
            "selected_option": "B", "is_correct": True, "response_time_ms": 2500,
            "used_hint": True, "option_change_count": 2, "confidence": "", "item_role": "base",
            "anchor_question_id": "", "has_prediction": False, "predicted_prob": 0,
            "decision_reason": "collect_balanced", "mode": "collect_only",
            "feedback": {"correct_option": "B", "explanation": "Snapshot feedback", "next_role": "base", "session_complete": False},
        })
        replay = self.client.post(f"/api/sessions/{sid2}/submit", headers=headers, json=self.answer(first2, "B", None))
        self.assertEqual(replay.status_code, 200, replay.text)
        self.assertIsNone(replay.json()["attempt"]["confidence"])
        self.assertEqual(
            self.client.post(f"/api/sessions/{sid2}/submit", headers=headers, json=self.answer(first2, "B", "guess")).status_code,
            409,
        )

    def test_zero_probability_remains_distinct_from_no_prediction(self):
        headers = self.authenticate()
        question = next(iter(self.store.collections["questions"].values()))
        with patch("backend.modeling.recommend", return_value={
            "question": question, "predicted_prob": 0.0, "decision_reason": "model_consolidate",
            "mode": "model_active", "candidates": [],
        }):
            start = self.client.post("/api/sessions", headers=headers).json()
        response = self.client.post(
            f"/api/sessions/{start['session_id']}/submit", headers=headers, json=self.answer(start["next"])
        )
        self.assertEqual(response.status_code, 200, response.text)
        self.assertEqual(response.json()["attempt"]["predicted_prob"], 0.0)


class PocketBaseClientTests(unittest.TestCase):
    def test_refreshes_expired_service_token_and_paginates(self):
        logins = []

        def respond(request: httpx.Request):
            if request.url.path.endswith("auth-with-password"):
                logins.append(json.loads(request.content))
                return httpx.Response(200, json={"token": f"token-{len(logins)}"})
            if request.headers.get("Authorization") == "token-1":
                return httpx.Response(403)
            page = int(request.url.params["page"])
            return httpx.Response(200, json={"items": [{"id": str(page)}], "totalPages": 2})

        with httpx.Client(base_url="http://localhost:8090", transport=httpx.MockTransport(respond)) as client:
            store = PocketBaseStore("http://localhost:8090", "operator@example.com", "fake-password", client=client)
            self.assertEqual(store.records("attempts", filter="is_test=false", sort="created,id"), [{"id": "1"}, {"id": "2"}])
        self.assertEqual(len(logins), 2)


class ManageCodesTests(unittest.TestCase):
    def test_issue_codes_appends_without_modifying_existing_codes(self):
        with tempfile.TemporaryDirectory() as tmp:
            state = Path(tmp)
            cfg = state / "service.json"
            codes = state / "pilot-codes.json"
            cfg.write_text(json.dumps({"email": "a@b.c", "password": "pw"}), encoding="utf-8")
            with patch.object(manage, "CONFIG", cfg), patch.object(manage, "PILOT_CODES", codes), \
                 patch.object(manage, "provision") as prov:
                manage.issue_codes("pb", 12)
                original = json.loads(codes.read_text(encoding="utf-8"))
                self.assertEqual(len(original), 12)
                with self.assertRaises(SystemExit):
                    manage.issue_codes("pb", 20)
                with self.assertRaises(SystemExit):
                    manage.issue_codes("pb", 10, append=True)
                manage.issue_codes("pb", 20, append=True)
                expanded = json.loads(codes.read_text(encoding="utf-8"))
                self.assertEqual(len(expanded), 20)
                self.assertEqual(expanded[:12], original)
                self.assertEqual(expanded[12]["name"], "试用学员 13")
                self.assertEqual(expanded[19]["name"], "试用学员 20")
                self.assertEqual(prov.call_count, 2)
