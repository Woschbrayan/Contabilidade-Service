#!/usr/bin/env python3
from __future__ import annotations

import json
import math
import os
import re
import sqlite3
from dataclasses import dataclass
from datetime import datetime, timezone
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import parse_qs, urlparse


MAX_BODY_BYTES = 1_000_000
PERIOD = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")


@dataclass(slots=True)
class Config:
    host: str
    port: int
    db_path: Path


def load_config() -> Config:
    host = os.getenv("ICMS_DB_HOST", "0.0.0.0")
    port = int(os.getenv("ICMS_DB_PORT", "8787"))
    db_path = Path(os.getenv("ICMS_DB_PATH", "backend/data/icms_audit.db")).resolve()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    return Config(host=host, port=port, db_path=db_path)


CFG = load_config()


def conn() -> sqlite3.Connection:
    con = sqlite3.connect(CFG.db_path)
    con.row_factory = sqlite3.Row
    return con


def bootstrap_db() -> None:
    with conn() as con:
        con.execute(
            """
            CREATE TABLE IF NOT EXISTS icms_period_values (
              client_id TEXT NOT NULL,
              period TEXT NOT NULL,
              total_icms REAL NOT NULL,
              source_run_id TEXT,
              updated_at TEXT NOT NULL,
              PRIMARY KEY (client_id, period)
            )
            """
        )
        con.execute("CREATE INDEX IF NOT EXISTS idx_icms_client ON icms_period_values (client_id)")


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class ApiHandler(BaseHTTPRequestHandler):
    server_version = "IcmsDbApi/1.0"

    def _set_headers(self, status: int = 200, content_type: str = "application/json; charset=utf-8") -> None:
        self.send_response(status)
        self.send_header("Content-Type", content_type)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Methods", "GET,POST,OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()

    def _write_json(self, payload: object, status: int = 200) -> None:
        self._set_headers(status)
        self.wfile.write(json.dumps(payload, ensure_ascii=False).encode("utf-8"))

    def _read_json_body(self) -> dict:
        length = int(self.headers.get("Content-Length", "0"))
        if length <= 0:
            return {}
        if length > MAX_BODY_BYTES:
            raise ValueError("body too large")
        raw = self.rfile.read(length).decode("utf-8")
        payload = json.loads(raw) if raw else {}
        if not isinstance(payload, dict):
            raise ValueError("payload must be an object")
        return payload

    def do_OPTIONS(self) -> None:  # noqa: N802
        self._set_headers(204, "text/plain; charset=utf-8")

    def do_GET(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path == "/health":
            self._write_json({"ok": True})
            return

        if parsed.path.startswith("/api/icms-values/"):
            client_id = parsed.path.rsplit("/", 1)[-1].strip()
            if not client_id:
                self._write_json({"error": "client_id inválido"}, HTTPStatus.BAD_REQUEST)
                return

            qs = parse_qs(parsed.query)
            periods_q = qs.get("periods", [""])[0]
            period_filter = [x.strip() for x in periods_q.split(",") if x.strip()]

            with conn() as con:
                if period_filter:
                    placeholders = ",".join("?" for _ in period_filter)
                    rows = con.execute(
                        f"""
                        SELECT period, total_icms, source_run_id, updated_at
                        FROM icms_period_values
                        WHERE client_id = ? AND period IN ({placeholders})
                        """,
                        [client_id, *period_filter],
                    ).fetchall()
                else:
                    rows = con.execute(
                        """
                        SELECT period, total_icms, source_run_id, updated_at
                        FROM icms_period_values
                        WHERE client_id = ?
                        """,
                        [client_id],
                    ).fetchall()

            values = {row["period"]: float(row["total_icms"]) for row in rows}
            entries = [
                {
                    "period": row["period"],
                    "totalIcms": float(row["total_icms"]),
                    "sourceRunId": row["source_run_id"],
                    "updatedAt": row["updated_at"],
                }
                for row in rows
            ]
            self._write_json({"clientId": client_id, "values": values, "entries": entries})
            return

        self._write_json({"error": "Not Found"}, HTTPStatus.NOT_FOUND)

    def do_POST(self) -> None:  # noqa: N802
        parsed = urlparse(self.path)
        if parsed.path != "/api/icms-values/upsert":
            self._write_json({"error": "Not Found"}, HTTPStatus.NOT_FOUND)
            return

        try:
            payload = self._read_json_body()
        except (ValueError, UnicodeDecodeError):
            self._write_json({"error": "JSON inválido"}, HTTPStatus.BAD_REQUEST)
            return

        client_id = str(payload.get("clientId", "")).strip()
        values = payload.get("values", [])
        source_run_id = str(payload.get("sourceRunId", "")).strip() or None

        if not client_id:
            self._write_json({"error": "clientId obrigatório"}, HTTPStatus.BAD_REQUEST)
            return
        if not isinstance(values, list):
            self._write_json({"error": "values deve ser lista"}, HTTPStatus.BAD_REQUEST)
            return

        ts = now_iso()
        upserted = 0
        with conn() as con:
            for item in values:
                if not isinstance(item, dict):
                    continue
                period = str(item.get("period", "")).strip()
                try:
                    total_icms = float(item.get("totalIcms", 0))
                except (TypeError, ValueError):
                    continue
                if not PERIOD.match(period) or not math.isfinite(total_icms):
                    continue
                con.execute(
                    """
                    INSERT INTO icms_period_values (client_id, period, total_icms, source_run_id, updated_at)
                    VALUES (?, ?, ?, ?, ?)
                    ON CONFLICT(client_id, period) DO UPDATE SET
                      total_icms = excluded.total_icms,
                      source_run_id = excluded.source_run_id,
                      updated_at = excluded.updated_at
                    """,
                    [client_id, period, total_icms, source_run_id, ts],
                )
                upserted += 1

        self._write_json({"ok": True, "clientId": client_id, "upserted": upserted})


def main() -> None:
    bootstrap_db()
    server = ThreadingHTTPServer((CFG.host, CFG.port), ApiHandler)
    print(f"[icms-db-api] running at http://{CFG.host}:{CFG.port} db={CFG.db_path}")
    server.serve_forever()


if __name__ == "__main__":
    main()

