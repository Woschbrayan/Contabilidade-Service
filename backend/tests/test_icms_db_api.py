from __future__ import annotations

import json
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from backend import icms_db_api as api


class IcmsDbApiTestCase(unittest.TestCase):
    def setUp(self) -> None:
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        api.CFG.db_path = Path(folder.name) / "test.db"
        api.bootstrap_db()
        api.ApiHandler.log_message = lambda *args: None
        server = ThreadingHTTPServer(("127.0.0.1", 0), api.ApiHandler)
        self.base = f"http://127.0.0.1:{server.server_port}"
        threading.Thread(target=server.serve_forever, daemon=True).start()
        self.addCleanup(server.server_close)
        self.addCleanup(server.shutdown)

    def call(self, path: str, body: bytes | None = None) -> tuple[int, dict]:
        try:
            with urlopen(Request(self.base + path, data=body), timeout=5) as response:
                return response.status, json.load(response)
        except HTTPError as error:
            return error.code, json.load(error)

    def upsert(self, values: list) -> tuple[int, dict]:
        return self.call("/api/icms-values/upsert", json.dumps({"clientId": "c1", "values": values}).encode())

    def test_saves_updates_and_filters_periods(self) -> None:
        self.upsert([{"period": "2025-01", "totalIcms": 10}, {"period": "2025-02", "totalIcms": 20}])
        self.upsert([{"period": "2025-01", "totalIcms": 15.5}])

        self.assertEqual(self.call("/api/icms-values/c1")[1]["values"], {"2025-01": 15.5, "2025-02": 20.0})
        self.assertEqual(self.call("/api/icms-values/c1?periods=2025-02")[1]["values"], {"2025-02": 20.0})
        self.assertEqual(self.call("/api/icms-values/other")[1]["values"], {})

    def test_skips_invalid_values(self) -> None:
        _, body = self.upsert([{"period": "2025-13", "totalIcms": 1}, {"period": "2025-01", "totalIcms": "nan"}, "x"])

        self.assertEqual(body["upserted"], 0)

    def test_refuses_invalid_bodies(self) -> None:
        for body in (b"{", b"[1]", b"\xff"):
            self.assertEqual(self.call("/api/icms-values/upsert", body)[0], 400)

    def test_health_does_not_reveal_paths(self) -> None:
        self.assertEqual(self.call("/health"), (200, {"ok": True}))


if __name__ == "__main__":
    unittest.main()
