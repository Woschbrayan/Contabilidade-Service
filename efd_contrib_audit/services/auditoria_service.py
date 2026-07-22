from __future__ import annotations

import json
import logging
from dataclasses import asdict
from pathlib import Path

from efd_contrib_audit.models import AlertaTributario, ContribuicaoConsolidada
from efd_contrib_audit.services.icms_service import IcmsService

STATUS_ICMS_JA_TRATADO = "ICMS_JA_TRATADO"
STATUS_DIFERENCA_COBERTA = "DIFERENCA_COBERTA_PELO_ICMS"
STATUS_DIFERENCA_NAO_JUSTIFICADA = "DIFERENCA_NAO_JUSTIFICADA"


class AuditoriaService:
    def __init__(self, logger: logging.Logger, icms_service: IcmsService) -> None:
        self.logger = logger
        self.icms_service = icms_service

    def auditar(self, contribuicoes: list[ContribuicaoConsolidada]) -> tuple[list[ContribuicaoConsolidada], list[AlertaTributario]]:
        alertas: list[AlertaTributario] = []

        for contrib in contribuicoes:
            self.logger.info(
                "Auditoria %s periodo=%s receita=%.2f base=%.2f diferenca=%.2f",
                contrib.registro,
                contrib.periodo,
                contrib.receita_bruta,
                contrib.base_calculo,
                contrib.diferenca_base,
            )

            if contrib.ajuste_icms_encontrado:
                contrib.status = STATUS_ICMS_JA_TRATADO
                contrib.base_remanescente = 0.0
                self.logger.info(
                    "Registro %s periodo=%s com ajuste de ICMS identificado; confronto externo ignorado.",
                    contrib.registro,
                    contrib.periodo,
                )
                continue

            icms_externo = self.icms_service.buscar_icms_modulo_externo(contrib.periodo)
            contrib.icms_encontrado = icms_externo

            diferenca = max(contrib.diferenca_base, 0.0)
            if icms_externo >= diferenca:
                contrib.status = STATUS_DIFERENCA_COBERTA
                contrib.base_remanescente = 0.0
                continue

            contrib.status = STATUS_DIFERENCA_NAO_JUSTIFICADA
            contrib.base_remanescente = diferenca - icms_externo
            alertas.append(
                AlertaTributario(
                    periodo=contrib.periodo,
                    registro=contrib.registro,
                    codigo="ALERTA_BASE_REMANESCENTE",
                    mensagem="Diferenca de base nao justificada pelo ICMS",
                )
            )

        return contribuicoes, alertas

    def exportar_relatorios(
        self,
        output_dir: Path,
        contribuicoes: list[ContribuicaoConsolidada],
        alertas: list[AlertaTributario],
    ) -> tuple[Path, Path]:
        import pandas as pd

        output_dir.mkdir(parents=True, exist_ok=True)

        records = [
            {
                "Periodo": c.periodo,
                "Registro": c.registro,
                "Receita Bruta": c.receita_bruta,
                "Base de Calculo": c.base_calculo,
                "Diferenca": c.diferenca_base,
                "ICMS Encontrado": c.icms_encontrado,
                "Base Remanescente": c.base_remanescente,
                "Total Ajustes Reducao": c.total_ajustes_reducao,
                "Status": c.status,
            }
            for c in contribuicoes
        ]
        df = pd.DataFrame.from_records(records)
        csv_file = output_dir / "relatorio_auditoria.csv"
        df.to_csv(csv_file, index=False, encoding="utf-8-sig")

        json_file = output_dir / "relatorio_auditoria.json"
        payload = {
            "contribuicoes": [asdict(c) for c in contribuicoes],
            "alertas": [asdict(a) for a in alertas],
        }
        json_file.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")

        return csv_file, json_file

