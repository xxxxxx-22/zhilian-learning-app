"""Authenticated practice flow backed by PocketBase."""

import os
import re
import threading
from contextlib import asynccontextmanager
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path
from typing import Annotated, Literal

from fastapi import Depends, FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, Field, StrictBool, StrictInt

from backend.pocketbase import PocketBaseError, PocketBaseStore, participant_email, pb_string


APP_VERSION = "1.2.2"
TOPIC = "probability_basics"
AUTH_ERROR = "试用码无效或登录已过期。"
SERVICE_ERROR = "作答服务暂时无法连接数据存储，请重试。"
SESSION_NOT_FOUND = "没有找到该练习。"
STALE_QUESTION = "题目已更新，请重新获取当前题。"
CONFIDENCE_REQUIRED = "请升级至最新版「几分把握」或改用网页端后再提交（缺少把握度）。"
PUBLIC_QUESTION_FIELDS = (
    "id", "code", "topic", "knowledge_point", "difficulty_level", "item_role", "anchor_code",
    "stem", "options", "hint_text",
)
PUBLIC_ATTEMPT_FIELDS = (
    "session_id", "question_id", "knowledge_point", "step_index", "selected_option", "is_correct",
    "response_time_ms", "used_hint", "option_change_count", "decision_reason", "mode",
)


@dataclass(frozen=True)
class Settings:
    pb_url: str = "http://127.0.0.1:18090"
    pb_email: str = ""
    pb_password: str = ""
    test_code: str = "DEMO-2026"
    mode: str = "collect_only"
    model_path: str = ""
    cors_origins: tuple[str, ...] = ()
    web_dir: str = ""

    @classmethod
    def from_env(cls) -> "Settings":
        return cls(
            pb_url=os.getenv("PB_URL", cls.pb_url),
            pb_email=os.getenv("PB_SUPERUSER_EMAIL", ""),
            pb_password=os.getenv("PB_SUPERUSER_PASSWORD", ""),
            test_code=os.getenv("ZHILIAN_TEST_CODE", cls.test_code).strip(),
            mode=os.getenv("ZHILIAN_MODE", cls.mode),
            model_path=os.getenv("ZHILIAN_MODEL_PATH", ""),
            cors_origins=tuple(
                origin.strip() for origin in os.getenv("ZHILIAN_CORS_ORIGINS", "").split(",") if origin.strip()
            ),
            web_dir=os.getenv("ZHILIAN_WEB_DIR", "").strip(),
        )


class Login(BaseModel):
    code: str = Field(min_length=1, max_length=128)


class Submit(BaseModel):
    step_index: StrictInt = Field(ge=1)
    question_id: str = Field(pattern=r"^[a-z0-9]{15}$")
    selected_option: Literal["A", "B", "C", "D"]
    response_time_ms: StrictInt = Field(ge=0, le=86_400_000)
    used_hint: StrictBool
    option_change_count: StrictInt = Field(ge=0, le=100_000)
    confidence: Literal["guess", "unsure", "sure"] | None = None


def timestamp() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%d %H:%M:%S.%f")[:-3] + "Z"


def display_name(user: dict) -> str:
    return user.get("name") or ("测试学员" if user.get("email", "").startswith("test-") else "试用学员")


def attempt_view(record: dict, question: dict | None = None) -> dict:
    attempt = {field: record[field] for field in PUBLIC_ATTEMPT_FIELDS}
    attempt["predicted_prob"] = record["predicted_prob"] if record["has_prediction"] else None
    attempt["confidence"] = record.get("confidence") or None
    attempt["item_role"] = record.get("item_role") or "base"
    attempt["anchor_question_id"] = record.get("anchor_question_id") or None
    # Review snapshot of an already-submitted attempt; never used for unanswered questions.
    feedback = record.get("feedback") or {}
    attempt["difficulty_level"] = record.get("difficulty_level", 1)
    attempt["created"] = record.get("created", "")
    attempt["correct_option"] = feedback.get("correct_option")
    attempt["explanation"] = feedback.get("explanation")
    if question is not None:
        attempt["stem"] = question.get("stem", "")
        attempt["options"] = question.get("options")
        attempt["hint_text"] = question.get("hint_text", "")
    return attempt


def next_view(pending: dict, *, base_completed: int = 0, followup_completed: int = 0) -> dict:
    question = pending["question"]
    public_question = None if question is None else {
        field: (question.get(field) or "base") if field == "item_role" else question.get(field, "")
        for field in PUBLIC_QUESTION_FIELDS
    }
    return {
        **{key: pending[key] for key in ("step_index", "predicted_prob", "decision_reason", "mode", "candidates")},
        "base_completed": base_completed,
        "followup_completed": followup_completed,
        "question": public_question,
    }


class PracticeService:
    def __init__(self, settings: Settings, store: PocketBaseStore):
        self.settings = settings
        self.store = store
        self.model = None
        self.lock = threading.Lock()

    def authenticate(self, code: str) -> dict:
        code = code.strip()
        if not code:
            raise HTTPException(401, AUTH_ERROR)
        try:
            result = self.store.login(participant_email(code, self.settings.test_code), code)
        except PocketBaseError as error:
            if error.status_code not in (400, 401, 403):
                raise
            raise HTTPException(401, AUTH_ERROR) from error
        return {"token": result["token"], "name": display_name(result["record"])}

    def user(self, token: str) -> dict:
        try:
            user = self.store.refresh(token)
        except PocketBaseError as error:
            if error.status_code not in (400, 401, 403):
                raise
            raise HTTPException(401, AUTH_ERROR) from error
        # PocketBase hides emails on some collection configurations.
        return user if user.get("email") else self.store.get("users", user["id"])

    def history(self, user: dict) -> list[dict]:
        return self.store.records("attempts", filter=f'user_id={pb_string(user["id"])}', sort="created,id")

    def _questions(self, is_test: bool) -> list[dict]:
        sample = "true" if is_test else "false"
        return self.store.records("questions", filter=f"topic={pb_string(TOPIC)} && is_sample={sample}", sort="code,id")

    def _open_session(self, user_id: str) -> dict | None:
        rows = self.store.records(
            "sessions",
            filter=f'user_id={pb_string(user_id)} && topic={pb_string(TOPIC)} && ended_at=""',
            sort="-started_at,-id",
        )
        return rows[0] if rows else None

    def _session(self, session_id: str, user_id: str) -> dict:
        if not re.fullmatch(r"[a-z0-9]{15}", session_id):
            raise HTTPException(404, SESSION_NOT_FOUND)
        try:
            session = self.store.get("sessions", session_id)
        except PocketBaseError as error:
            if error.status_code != 404:
                raise
            raise HTTPException(404, SESSION_NOT_FOUND) from error
        if session["user_id"] != user_id:
            raise HTTPException(404, SESSION_NOT_FOUND)
        return session

    def _session_attempts(self, session: dict) -> list[dict]:
        return self.store.records(
            "attempts", filter=f'session_id={pb_string(session["id"])}', sort="step_index"
        )

    def _mode(self, history: list[dict]) -> str:
        if self.settings.mode == "collect_only":
            return "collect_only"
        return "model_active" if self.model is not None and len(history) >= 4 else "cold_start"

    def _finish(self, session: dict) -> None:
        if not session.get("ended_at"):
            self.store.update("sessions", session["id"], {"ended_at": timestamp(), "pending": None})

    def start(self, user: dict) -> dict:
        with self.lock:
            session = self._open_session(user["id"])
            questions = None
            if session is None:
                is_test = user["email"].startswith("test-")
                questions = self._questions(is_test)
                if not questions:
                    raise HTTPException(409, "概率基础题库还没有可用题目。")
                base_count = sum(1 for q in questions if (q.get("item_role") or "base") == "base")
                try:
                    session = self.store.create("sessions", {
                        "user_id": user["id"], "topic": TOPIC,
                        "mode": self._mode(self.history(user)), "is_test": is_test,
                        "limit_count": min(12 if is_test else 24, base_count or len(questions)), "started_at": timestamp(),
                    })
                except PocketBaseError as error:
                    if error.status_code not in (400, 409):
                        raise
                    session = self._open_session(user["id"])
                    if session is None:
                        raise
            next_question = self._next(session, user, questions=questions)
            return {
                "session_id": session["id"], "mode": next_question["mode"],
                "total": session["limit_count"], "next": next_question,
            }

    def next(self, session_id: str, user: dict) -> dict:
        with self.lock:
            return self._next(self._session(session_id, user["id"]), user)

    def _next(self, session: dict, user: dict, *, questions: list[dict] | None = None) -> dict:
        session_history = self._session_attempts(session)
        step_index = len(session_history) + 1
        base_completed = sum(1 for row in session_history if (row.get("item_role") or "base") == "base")
        followup_completed = len(session_history) - base_completed
        closed = {
            "question": None, "predicted_prob": None, "decision_reason": "session_complete",
            "mode": session["mode"], "step_index": step_index,
            "base_completed": base_completed, "followup_completed": followup_completed, "candidates": [],
        }
        if session.get("ended_at"):
            self._finish(session)
            return closed

        pending = session.get("pending")
        if pending and pending["step_index"] == step_index:
            return next_view(pending, base_completed=base_completed, followup_completed=followup_completed)

        from backend.modeling import recommend

        history = self.history(user)
        result = recommend(
            self._mode(history), history, self._questions(session["is_test"]) if questions is None else questions,
            session_history, step_index, self.model, seed=session["id"], base_limit=session["limit_count"],
        )
        if result["question"] is None:
            self._finish(session)
            return closed

        pending = {**result, "step_index": step_index}
        self.store.update("sessions", session["id"], {"pending": pending, "mode": result["mode"]})
        return next_view(pending, base_completed=base_completed, followup_completed=followup_completed)

    def _submitted(self, session: dict, record: dict, answer: Submit) -> dict:
        if (record["question_id"] != answer.question_id
                or record["selected_option"] != answer.selected_option
                or (record.get("confidence") or None) != answer.confidence):
            raise HTTPException(409, STALE_QUESTION)
        if record["feedback"].get("session_complete", answer.step_index == session["limit_count"]):
            self._finish(session)
        return {"attempt": attempt_view(record), **record["feedback"]}

    def submit(self, session_id: str, user: dict, answer: Submit) -> dict:
        with self.lock:
            session = self._session(session_id, user["id"])
            attempts = self._session_attempts(session)
            existing = next((attempt for attempt in attempts if attempt["step_index"] == answer.step_index), None)
            if existing is not None:
                return self._submitted(session, existing, answer)
            if answer.confidence is None:
                raise HTTPException(422, CONFIDENCE_REQUIRED)

            pending = session.get("pending")
            if (session.get("ended_at") or not pending or pending["step_index"] != answer.step_index
                    or pending["question"]["id"] != answer.question_id
                    or answer.step_index != len(attempts) + 1):
                raise HTTPException(409, STALE_QUESTION)

            from backend.modeling import followup_for

            question = pending["question"]
            probability = pending["predicted_prob"]
            item_role = question.get("item_role") or "base"
            is_correct = answer.selected_option == question["correct_option"]
            questions = self._questions(session["is_test"])
            anchor_question_id = ""
            if item_role != "base":
                anchor_code = question.get("anchor_code")
                anchor_q = next((q for q in questions if anchor_code and q.get("code") == anchor_code), None)
                anchor_question_id = anchor_q["id"] if anchor_q else next(
                    (row["question_id"] for row in reversed(attempts) if (row.get("item_role") or "base") == "base"),
                    "",
                )
            done = {row["question_id"] for row in attempts} | {question["id"]}
            followup = followup_for(
                {"question_id": question["id"], "step_index": answer.step_index,
                 "is_correct": is_correct, "confidence": answer.confidence, "item_role": item_role},
                questions, done,
            )
            base_done_after = sum(1 for row in attempts if (row.get("item_role") or "base") == "base") + (
                1 if item_role == "base" else 0
            )
            has_more_base = base_done_after < session["limit_count"] and any(
                q["id"] not in done and (q.get("item_role") or "base") == "base" for q in questions
            )
            next_role = followup["item_role"] if followup else ("base" if has_more_base else None)
            feedback = {
                "correct_option": question["correct_option"],
                "explanation": question["explanation"],
                "next_role": next_role,
                "session_complete": next_role is None,
            }
            payload = {**answer.model_dump(), "confidence": answer.confidence or ""}
            try:
                record = self.store.create("attempts", {
                    **payload,
                    "session_id": session_id, "user_id": user["id"], "is_test": session["is_test"],
                    "knowledge_point": question["knowledge_point"], "difficulty_level": question["difficulty_level"],
                    "item_role": item_role, "anchor_question_id": anchor_question_id,
                    "is_correct": is_correct,
                    "has_prediction": probability is not None,
                    "predicted_prob": 0 if probability is None else probability,
                    "decision_reason": pending["decision_reason"], "mode": pending["mode"], "feedback": feedback,
                })
            except PocketBaseError as error:
                if error.status_code not in (400, 409):
                    raise
                record = next((row for row in self._session_attempts(session)
                               if row["step_index"] == answer.step_index), None)
                if record is None:
                    raise
            return self._submitted(session, record, answer)


def create_app(settings: Settings | None = None, store: PocketBaseStore | None = None) -> FastAPI:
    settings = settings or Settings.from_env()
    if settings.mode not in ("collect_only", "auto"):
        raise ValueError("ZHILIAN_MODE must be collect_only or auto")
    service = PracticeService(settings, store or PocketBaseStore(settings.pb_url, settings.pb_email, settings.pb_password))

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        try:
            if settings.mode == "auto" and settings.model_path:
                from backend.modeling import load_model

                service.model = load_model(settings.model_path)
            yield
        finally:
            if store is None:
                service.store.close()

    app = FastAPI(title="几分把握", version=APP_VERSION, lifespan=lifespan)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=list(settings.cors_origins),
        allow_origin_regex=r"^http://(?:localhost|127\.0\.0\.1)(?::\d+)?$",
        allow_methods=["GET", "POST"], allow_headers=["Authorization", "Content-Type"],
    )
    bearer = HTTPBearer(auto_error=False)

    @app.exception_handler(PocketBaseError)
    async def pocketbase_error(request: Request, error: PocketBaseError) -> JSONResponse:
        return JSONResponse({"detail": SERVICE_ERROR}, status_code=503, headers={"Cache-Control": "no-store"})

    @app.exception_handler(RequestValidationError)
    async def invalid_request(request: Request, error: RequestValidationError) -> JSONResponse:
        return JSONResponse({"detail": "提交内容格式不正确。"}, status_code=422)

    @app.middleware("http")
    async def prevent_api_caching(request: Request, call_next):
        response = await call_next(request)
        if request.url.path.startswith("/api/"):
            response.headers["Cache-Control"] = "no-store"
        return response

    def current_user(credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer)]) -> dict:
        if credentials is None:
            raise HTTPException(401, AUTH_ERROR)
        return service.user(credentials.credentials)

    @app.get("/api/health")
    def health() -> dict:
        service.store.health()
        return {"status": "ok", "version": APP_VERSION, "mode": settings.mode, "model_loaded": service.model is not None}

    @app.post("/api/login")
    def login(request: Login) -> dict:
        return service.authenticate(request.code)

    @app.post("/api/sessions")
    def start(user: Annotated[dict, Depends(current_user)]) -> dict:
        return service.start(user)

    @app.get("/api/sessions/{session_id}/next")
    def next_question(session_id: str, user: Annotated[dict, Depends(current_user)]) -> dict:
        return service.next(session_id, user)

    @app.post("/api/sessions/{session_id}/submit")
    def submit(session_id: str, answer: Submit, user: Annotated[dict, Depends(current_user)]) -> dict:
        return service.submit(session_id, user, answer)

    @app.get("/api/history")
    def history(user: Annotated[dict, Depends(current_user)]) -> dict:
        rows = service.history(user)
        questions_by_id = (
            {q["id"]: q for q in service.store.records("questions", filter=f"topic={pb_string(TOPIC)}")}
            if rows else {}
        )
        return {
            "attempts": [attempt_view(row, questions_by_id.get(row["question_id"])) for row in rows],
            "name": display_name(user),
        }

    web_root = Path(settings.web_dir) if settings.web_dir else Path(__file__).resolve().parents[1] / "dist-web"
    if (web_root / "index.html").is_file():
        app.mount("/", StaticFiles(directory=str(web_root), html=True), name="web")

    return app


app = create_app()
