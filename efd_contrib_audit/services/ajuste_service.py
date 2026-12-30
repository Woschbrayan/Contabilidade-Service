from __future__ import annotations

from efd_contrib_audit.models import AjusteContribuicao
from efd_contrib_audit.utils import contem_padrao_icms


class AjusteService:
    @staticmethod
    def enrich(ajuste: AjusteContribuicao) -> AjusteContribuicao:
        ajuste.ajuste_icms = contem_padrao_icms(ajuste.cod_aj, ajuste.descr_aj)
        return ajuste

    @staticmethod
    def total_reducao(ajustes: list[AjusteContribuicao]) -> float:
        # M215/M615 reduzem a base, que ja chega ajustada; aqui entram so os da contribuicao.
        return sum(a.vl_aj for a in ajustes if a.eh_reducao and a.registro in {"M220", "M620"})

