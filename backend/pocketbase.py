"""Server-only access to the PocketBase records used by HowSure."""

import hashlib
import json
import threading
from typing import Any

import httpx


def participant_email(code: str, test_code: str) -> str:
    prefix = "test" if code == test_code else "pilot"
    digest = hashlib.sha256(code.encode()).hexdigest()[:20]
    return f"{prefix}-{digest}@zhilian.test"


def pb_string(value: str) -> str:
    return json.dumps(value, ensure_ascii=False)


class PocketBaseError(RuntimeError):
    def __init__(self, status_code: int):
        super().__init__(f"PocketBase request failed (HTTP {status_code})")
        self.status_code = status_code


class PocketBaseStore:
    def __init__(self, url: str, email: str, password: str, *, client: httpx.Client | None = None):
        self._email = email
        self._password = password
        self._client = client or httpx.Client(base_url=url, timeout=10, trust_env=False)
        self._service_token = ""
        self._auth_lock = threading.Lock()

    def close(self) -> None:
        self._client.close()

    def _request(self, method: str, path: str, *, token: str = "", **kwargs: Any) -> Any:
        headers = {"Authorization": token} if token else None
        try:
            response = self._client.request(method, path, headers=headers, **kwargs)
        except httpx.HTTPError as exc:
            raise PocketBaseError(503) from exc
        if not response.is_success:
            raise PocketBaseError(response.status_code)
        try:
            return response.json()
        except ValueError as exc:
            raise PocketBaseError(502) from exc

    def _password_login(self, collection: str, identity: str, password: str) -> dict:
        return self._request(
            "POST",
            f"/api/collections/{collection}/auth-with-password",
            json={"identity": identity, "password": password},
        )

    def health(self) -> None:
        self._request("GET", "/api/health")

    def login(self, identity: str, password: str) -> dict:
        return self._password_login("users", identity, password)

    def refresh(self, token: str) -> dict:
        return self._request("POST", "/api/collections/users/auth-refresh", token=token)["record"]

    def _admin_token(self, rejected_token: str = "") -> str:
        with self._auth_lock:
            if not self._service_token or self._service_token == rejected_token:
                if not self._email or not self._password:
                    raise PocketBaseError(503)
                self._service_token = self._password_login("_superusers", self._email, self._password)["token"]
            return self._service_token

    def _record_request(self, method: str, path: str, **kwargs: Any) -> Any:
        token = self._admin_token()
        try:
            return self._request(method, path, token=token, **kwargs)
        except PocketBaseError as error:
            if error.status_code not in (401, 403):
                raise
        return self._request(method, path, token=self._admin_token(rejected_token=token), **kwargs)

    def records(self, collection: str, filter: str = "", sort: str = "") -> list[dict]:
        records: list[dict] = []
        page = 1
        while True:
            result = self._record_request(
                "GET",
                f"/api/collections/{collection}/records",
                params={"page": page, "perPage": 200, "filter": filter, "sort": sort},
            )
            records.extend(result["items"])
            if page >= result["totalPages"]:
                return records
            page += 1

    def get(self, collection: str, record_id: str) -> dict:
        return self._record_request("GET", f"/api/collections/{collection}/records/{record_id}")

    def create(self, collection: str, fields: dict) -> dict:
        return self._record_request("POST", f"/api/collections/{collection}/records", json=fields)

    def update(self, collection: str, record_id: str, fields: dict) -> dict:
        return self._record_request("PATCH", f"/api/collections/{collection}/records/{record_id}", json=fields)
