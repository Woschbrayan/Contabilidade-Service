from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from typing import Iterable

from efd_contrib_audit.models import AjusteContribuicao, ContribuicaoConsolidada, DetalheContribuicao
from efd_contrib_audit.services.ajuste_service import AjusteService
from efd_contrib_audit.services.sped_reader import SpedLine

DATE_8_DIGITS = re.compile(r"^\d{8}$")

# M210/M610 tem 16 campos (com REG) para fatos a partir de 01/01/2019 e 13 antes disso.
CAMPOS_LEIAUTE_2019 = 16

PAI_POR_REGISTRO = {
    "M210": "M200",
    "M215": "M200",
    "M220": "M200",
    "M610": "M600",
    "M615": "M600",
    "M620": "M600",
}


def parse_sped_decimal(value: str) -> float:
    if not value:
        return 0.0
    normalized = value.strip().replace(".", "").replace(",", ".")
    try:
        return float(normalized)
    except ValueError:
        return 0.0


@dataclass(slots=True)
class ParseResult:
    contribuicoes: list[ContribuicaoConsolidada]
    periodo_referencia: str
    invalid_lines: int


class RegistroParser:
    def __init__(self, logger: logging.Logger) -> None:
        self.logger = logger
        self.ajuste_service = AjusteService()

    def parse(self, source: Iterable[SpedLine]) -> ParseResult:
        contribuicoes: list[ContribuicaoConsolidada] = []
        periodo = ""
        invalid_lines = 0

        atual: ContribuicaoConsolidada | None = None

        for line in source:
            try:
                registro = line.registro
                if registro == "0000":
                    periodo = self._extract_periodo(line) or periodo
                    atual = None
                elif registro in {"M200", "M600"}:
                    atual = ContribuicaoConsolidada(periodo=periodo, registro=registro)
                    contribuicoes.append(atual)
                elif registro in PAI_POR_REGISTRO:
                    if atual is None or atual.registro != PAI_POR_REGISTRO[registro]:
                        invalid_lines += 1
                        self.logger.warning("Linha %s (%s) sem registro pai.", line.line_number, registro)
                    elif registro in {"M210", "M610"}:
                        atual.somar(self._parse_detalhe(line, registro))
                    else:
                        atual.ajustes.append(self.ajuste_service.enrich(self._parse_ajuste(line, registro)))
            except Exception as exc:  # pragma: no cover - blindagem operacional
                invalid_lines += 1
                self.logger.warning(
                    "Falha ao processar linha %s (%s): %s",
                    line.line_number,
                    line.registro,
                    exc,
                )

        for item in contribuicoes:
            item.total_ajustes_reducao = self.ajuste_service.total_reducao(item.ajustes)
            item.ajuste_icms_encontrado = any(adj.ajuste_icms for adj in item.ajustes)

        return ParseResult(
            contribuicoes=contribuicoes,
            periodo_referencia=periodo,
            invalid_lines=invalid_lines,
        )

    def _parse_detalhe(self, line: SpedLine, registro: str) -> DetalheContribuicao:
        leiaute_2019 = len(line.fields) + 1 >= CAMPOS_LEIAUTE_2019
        return DetalheContribuicao(
            registro=registro,
            cod_cont=line.field(2),
            vl_rec_brt=parse_sped_decimal(line.field(3)),
            vl_bc_cont=parse_sped_decimal(line.field(7 if leiaute_2019 else 4)),
            aliquota=parse_sped_decimal(line.field(8 if leiaute_2019 else 5)),
            vl_cont_apur=parse_sped_decimal(line.field(11 if leiaute_2019 else 8)),
        )

    def _parse_ajuste(self, line: SpedLine, registro: str) -> AjusteContribuicao:
        return AjusteContribuicao(
            registro=registro,
            tp_aj=line.field(2),
            vl_aj=parse_sped_decimal(line.field(3)),
            cod_aj=line.field(4),
            num_doc=line.field(5),
            descr_aj=line.field(6),
        )

    def _extract_periodo(self, line: SpedLine) -> str:
        dates = [f for f in line.fields if DATE_8_DIGITS.match(f)]
        if len(dates) < 2:
            return ""
        # As datas do SPED usam DDMMAAAA.
        dt_ini = dates[0]
        return f"{dt_ini[4:]}-{dt_ini[2:4]}"

