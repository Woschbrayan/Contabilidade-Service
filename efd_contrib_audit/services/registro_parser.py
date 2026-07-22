from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from typing import Iterable

from efd_contrib_audit.models import AjusteContribuicao, ContribuicaoConsolidada, DetalheContribuicao
from efd_contrib_audit.services.ajuste_service import AjusteService
from efd_contrib_audit.services.sped_reader import SpedLine

DATE_8_DIGITS = re.compile(r"^\d{8}$")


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

        m200_ctx: ContribuicaoConsolidada | None = None
        m600_ctx: ContribuicaoConsolidada | None = None

        for line in source:
            try:
                if line.registro == "0000":
                    periodo = self._extract_periodo(line) or periodo
                    continue

                if line.registro == "M200":
                    if m200_ctx:
                        contribuicoes.append(m200_ctx)
                    m200_ctx = self._parse_consolidado(line, "M200", periodo)
                    continue

                if line.registro == "M600":
                    if m600_ctx:
                        contribuicoes.append(m600_ctx)
                    m600_ctx = self._parse_consolidado(line, "M600", periodo)
                    continue

                if m200_ctx and line.registro not in {"M210", "M220"}:
                    contribuicoes.append(m200_ctx)
                    m200_ctx = None

                if m600_ctx and line.registro not in {"M610", "M620"}:
                    contribuicoes.append(m600_ctx)
                    m600_ctx = None

                if line.registro == "M210" and m200_ctx:
                    m200_ctx.detalhes.append(self._parse_detalhe(line, "M210"))
                elif line.registro == "M610" and m600_ctx:
                    m600_ctx.detalhes.append(self._parse_detalhe(line, "M610"))
                elif line.registro == "M220" and m200_ctx:
                    ajuste = self._parse_ajuste(line, "M220")
                    m200_ctx.ajustes.append(self.ajuste_service.enrich(ajuste))
                elif line.registro == "M620" and m600_ctx:
                    ajuste = self._parse_ajuste(line, "M620")
                    m600_ctx.ajustes.append(self.ajuste_service.enrich(ajuste))
            except Exception as exc:  # pragma: no cover - blindagem operacional
                invalid_lines += 1
                self.logger.warning(
                    "Falha ao processar linha %s (%s): %s",
                    line.line_number,
                    line.registro,
                    exc,
                )

        if m200_ctx:
            contribuicoes.append(m200_ctx)
        if m600_ctx:
            contribuicoes.append(m600_ctx)

        for item in contribuicoes:
            item.total_ajustes_reducao = self.ajuste_service.total_reducao(item.ajustes)
            item.ajuste_icms_encontrado = any(adj.ajuste_icms for adj in item.ajustes)

        return ParseResult(
            contribuicoes=contribuicoes,
            periodo_referencia=periodo,
            invalid_lines=invalid_lines,
        )

    def _parse_consolidado(
        self,
        line: SpedLine,
        registro: str,
        periodo: str,
    ) -> ContribuicaoConsolidada:
        receita_bruta = parse_sped_decimal(line.field(2))
        if registro == "M200":
            base = parse_sped_decimal(line.field(4))
        else:
            base = parse_sped_decimal(line.field(4))

        diferenca = receita_bruta - base
        return ContribuicaoConsolidada(
            periodo=periodo,
            registro=registro,
            receita_bruta=receita_bruta,
            base_calculo=base,
            diferenca_base=diferenca,
        )

    def _parse_detalhe(self, line: SpedLine, registro: str) -> DetalheContribuicao:
        return DetalheContribuicao(
            registro=registro,
            cst=line.field(2),
            aliquota=parse_sped_decimal(line.field(4)),
            vl_rec_brt=parse_sped_decimal(line.field(5)),
            vl_bc_cont=parse_sped_decimal(line.field(6)),
            vl_cont_apur=parse_sped_decimal(line.field(8)),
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
        dt_ini = dates[0]
        return f"{dt_ini[:4]}-{dt_ini[4:6]}"

