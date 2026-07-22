from __future__ import annotations

from dataclasses import dataclass


@dataclass(slots=True)
class AlertaTributario:
    periodo: str
    registro: str
    codigo: str
    mensagem: str

