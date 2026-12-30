from __future__ import annotations

from dataclasses import dataclass, field

from .ajuste import AjusteContribuicao


@dataclass(slots=True)
class DetalheContribuicao:
    registro: str
    cod_cont: str
    vl_rec_brt: float
    vl_bc_cont: float
    aliquota: float
    vl_cont_apur: float


@dataclass(slots=True)
class ContribuicaoConsolidada:
    periodo: str
    registro: str
    receita_bruta: float = 0.0
    base_calculo: float = 0.0
    diferenca_base: float = 0.0
    detalhes: list[DetalheContribuicao] = field(default_factory=list)
    ajustes: list[AjusteContribuicao] = field(default_factory=list)
    ajuste_icms_encontrado: bool = False
    status: str = ""
    icms_encontrado: float = 0.0
    base_remanescente: float = 0.0
    total_ajustes_reducao: float = 0.0

    def somar(self, detalhe: DetalheContribuicao) -> None:
        """Receita e base vem dos registros M210/M610, nao do M200/M600."""
        self.detalhes.append(detalhe)
        self.receita_bruta += detalhe.vl_rec_brt
        self.base_calculo += detalhe.vl_bc_cont
        self.diferenca_base = self.receita_bruta - self.base_calculo

