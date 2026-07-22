from __future__ import annotations

from dataclasses import dataclass


@dataclass(slots=True)
class AjusteContribuicao:
    registro: str
    tp_aj: str
    vl_aj: float
    cod_aj: str
    num_doc: str
    descr_aj: str
    ajuste_icms: bool = False

    @property
    def eh_reducao(self) -> bool:
        return self.tp_aj == "0"

    @property
    def eh_acrescimo(self) -> bool:
        return self.tp_aj == "1"

