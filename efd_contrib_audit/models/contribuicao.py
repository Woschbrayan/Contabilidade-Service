from __future__ import annotations

from dataclasses import dataclass, field

from .ajuste import AjusteContribuicao


@dataclass(slots=True)
class DetalheContribuicao:
    registro: str
    cst: str
    aliquota: float
    vl_rec_brt: float
    vl_bc_cont: float
    vl_cont_apur: float


@dataclass(slots=True)
class ContribuicaoConsolidada:
    periodo: str
    registro: str
    receita_bruta: float
    base_calculo: float
    diferenca_base: float
    detalhes: list[DetalheContribuicao] = field(default_factory=list)
    ajustes: list[AjusteContribuicao] = field(default_factory=list)
    ajuste_icms_encontrado: bool = False
    status: str = ""
    icms_encontrado: float = 0.0
    base_remanescente: float = 0.0
    total_ajustes_reducao: float = 0.0

