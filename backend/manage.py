"""Set up the project-local database and run the two local services."""

import argparse
import hashlib
import json
import os
import secrets
import subprocess
import sys
import time
from pathlib import Path

import httpx

from backend.pocketbase import participant_email


ROOT = Path(__file__).resolve().parents[1]
STATE = ROOT / ".zhilian"
PB_URL = "http://127.0.0.1:18090"
API_PORT = 8000
DEMO_CODE = "DEMO-2026"
CONFIG = STATE / "service.json"
PILOT_CODES = STATE / "pilot-codes.json"
MIGRATIONS = ROOT / "backend" / "pb_migrations"

PROVISION_USERS = """migrate((app) => {
  const collection = app.findCollectionByNameOrId('users');
  for (const entry of JSON.parse($os.getenv('ZHILIAN_PROVISION_USERS'))) {
    let existing;
    try { existing = app.findAuthRecordByEmail('users', entry.email); } catch (_) {}
    if (existing) continue;
    const user = new Record(collection);
    user.set('email', entry.email);
    user.set('name', entry.name);
    user.set('password', entry.code);
    user.set('verified', true);
    app.save(user);
  }
});
"""


def write_private_json(path: Path, value: dict | list) -> None:
    """Atomically replace a private JSON file without exposing partial writes."""
    path.parent.mkdir(parents=True, exist_ok=True)
    tmp = path.with_suffix(f"{path.suffix}.tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "w", encoding="utf-8") as file:
            json.dump(value, file, ensure_ascii=False, indent=2)
            file.write("\n")
        os.replace(tmp, path)
    except BaseException:
        tmp.unlink(missing_ok=True)
        raise


def pb_command(binary: str, migrations: Path = MIGRATIONS) -> list[str]:
    return [binary, "--dir", str(STATE / "pb_data"), "--migrationsDir", str(migrations)]


def read_config() -> dict:
    if not CONFIG.exists():
        raise SystemExit("请先运行 backend.manage init。")
    return json.loads(CONFIG.read_text(encoding="utf-8"))


def provision(binary: str, participants: list[dict]) -> None:
    users = [{**row, "email": participant_email(row["code"], DEMO_CODE)} for row in participants]
    payload = json.dumps(users, ensure_ascii=True)
    key = hashlib.sha256(payload.encode()).hexdigest()[:16]
    directory = STATE / "provision" / key
    directory.mkdir(parents=True, exist_ok=True)
    (directory / f"1796867400_users_{key}.js").write_text(PROVISION_USERS, encoding="utf-8")
    subprocess.run(
        [*pb_command(binary, directory), "migrate", "up"],
        env={**os.environ, "ZHILIAN_PROVISION_USERS": payload}, check=True,
    )


def initialize(binary: str) -> None:
    if not CONFIG.exists():
        write_private_json(CONFIG, {"email": "service@zhilian.test", "password": secrets.token_urlsafe(32)})
    settings = read_config()
    subprocess.run([*pb_command(binary), "migrate", "up"], check=True)
    result = subprocess.run(
        [*pb_command(binary), "superuser", "upsert", settings["email"], settings["password"]],
        capture_output=True, check=False,
    )
    if result.returncode:
        raise SystemExit("PocketBase 服务账号初始化失败。请检查数据库目录和 PocketBase 版本。")
    provision(binary, [{"name": "测试学员", "code": DEMO_CODE}])


def issue_codes(binary: str, count: int, *, append: bool = False) -> None:
    if not 1 <= count <= 100:
        raise SystemExit("试用码数量需在 1 到 100 之间。")
    read_config()
    if not PILOT_CODES.exists():
        write_private_json(PILOT_CODES, [
            {"name": f"试用学员 {index:02d}", "code": secrets.token_urlsafe(18)}
            for index in range(1, count + 1)
        ])
    participants = json.loads(PILOT_CODES.read_text(encoding="utf-8"))
    previous = len(participants)
    if count < previous:
        raise SystemExit(f"已有 {previous} 个试用码，不能缩减为 {count} 个。请保留现有批次及其作答记录。")
    if count > previous:
        if not append:
            raise SystemExit(f"已有 {previous} 个试用码；如需保留原码并扩容至 {count} 个，请加 --append 参数。")
        participants.extend(
            {"name": f"试用学员 {index:02d}", "code": secrets.token_urlsafe(18)}
            for index in range(previous + 1, count + 1)
        )
        write_private_json(PILOT_CODES, participants)
    provision(binary, participants)
    if count > previous:
        print(f"已保留原有 {previous} 个试用码并追加至 {count} 个，试用码保存在 {PILOT_CODES}。")
    else:
        print(f"已准备 {count} 个试用账号，试用码保存在 {PILOT_CODES}。")


def service_env() -> dict:
    settings = read_config()
    return {
        **os.environ, "PB_URL": PB_URL, "PB_SUPERUSER_EMAIL": settings["email"],
        "PB_SUPERUSER_PASSWORD": settings["password"], "ZHILIAN_TEST_CODE": DEMO_CODE,
    }


def serve(binary: str, host: str) -> int:
    env = service_env()
    database = subprocess.Popen([*pb_command(binary), "serve", "--http=127.0.0.1:18090"], cwd=ROOT)
    api = None
    try:
        with httpx.Client(trust_env=False, timeout=1) as client:
            deadline = time.monotonic() + 12
            while database.poll() is None and time.monotonic() < deadline:
                try:
                    if client.get(f"{PB_URL}/api/health").is_success:
                        break
                except httpx.RequestError:
                    time.sleep(0.25)
            else:
                raise SystemExit("本机 PocketBase 无法访问。请检查端口 18090 和本机回环连接权限。")
        api = subprocess.Popen(
            [sys.executable, "-m", "uvicorn", "backend.main:app", "--host", host, "--port", str(API_PORT)],
            cwd=ROOT, env=env,
        )
        while api.poll() is None and database.poll() is None:
            time.sleep(0.3)
        return api.returncode if api.returncode is not None else 1
    except KeyboardInterrupt:
        return 0
    finally:
        for process in (api, database):
            if process is not None and process.poll() is None:
                process.terminate()
                process.wait(timeout=5)


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--pocketbase", required=True, help="PocketBase 可执行文件路径")
    commands = parser.add_subparsers(dest="command", required=True)
    commands.add_parser("init", help="创建独立数据库、题库和测试账号")
    issue = commands.add_parser("issue", help="准备独立的正式试用码")
    issue.add_argument("--count", type=int, default=12, metavar="N", help="目标试用码总数（1-100）")
    issue.add_argument("--append", action="store_true", help="保留现有试用码并安全追加至 --count")
    export = commands.add_parser("export", help="从当前项目数据库导出正式试用记录")
    export.add_argument("--output-dir", type=Path, required=True)
    start = commands.add_parser("serve", help="运行 PocketBase 和 FastAPI")
    start.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()
    binary = str(Path(args.pocketbase).resolve(strict=True))
    if args.command == "init":
        initialize(binary)
    elif args.command == "issue":
        issue_codes(binary, args.count, append=args.append)
    elif args.command == "export":
        return subprocess.call(
            [sys.executable, "-m", "backend.modeling", "export", "--output-dir", str(args.output_dir.resolve())],
            cwd=ROOT, env=service_env(),
        )
    else:
        return serve(binary, args.host)
    return 0


if __name__ == "__main__":
    sys.exit(main())
