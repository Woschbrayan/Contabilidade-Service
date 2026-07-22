from __future__ import annotations

import json
from pathlib import Path


class IcmsService:
    """
    Adapter simples para modulo externo de ICMS.
    Entrada padrao: JSON {"YYYY-MM": valor_icms}.
    """

    def __init__(self, source_file: Path | None = None) -> None:
        self._values: dict[str, float] = {}
        if source_file:
            self._values = self._load(source_file)

    def _load(self, source_file: Path) -> dict[str, float]:
        if not source_file.exists():
            return {}
        raw = json.loads(source_file.read_text(encoding="utf-8"))
        values: dict[str, float] = {}
        for key, value in raw.items():
            try:
                values[str(key)] = float(value)
            except (TypeError, ValueError):
                continue
        return values

    def buscar_icms_modulo_externo(self, periodo: str) -> float:
        return self._values.get(periodo, 0.0)

