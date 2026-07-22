from __future__ import annotations

import argparse
import sys
from pathlib import Path

from efd_contrib_audit.services import AuditoriaService, IcmsService, RegistroParser, SpedReader
from efd_contrib_audit.utils import setup_logger


def build_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        prog="efd_contrib_audit",
        description="Motor de auditoria para EFD Contribuicoes (M200/M600).",
    )
    parser.add_argument("--sped-file", required=True, type=Path, help="Caminho do .txt da EFD Contribuicoes")
    parser.add_argument(
        "--icms-file",
        type=Path,
        default=None,
        help="JSON com valores de ICMS por periodo (YYYY-MM -> valor)",
    )
    parser.add_argument(
        "--output-dir",
        type=Path,
        default=Path("output_auditoria"),
        help="Diretorio de saida para CSV/JSON/log",
    )
    return parser.parse_args()


def main() -> int:
    args = build_args()
    args.output_dir.mkdir(parents=True, exist_ok=True)
    logger = setup_logger(args.output_dir / "logs_processamento.log")

    if not args.sped_file.exists():
        logger.error("Arquivo SPED nao encontrado: %s", args.sped_file)
        return 1

    logger.info("Iniciando processamento do arquivo %s", args.sped_file)
    reader = SpedReader(args.sped_file)
    parser = RegistroParser(logger)
    parse_result = parser.parse(reader.iter_lines())

    logger.info(
        "Parsing concluido: contribuicoes=%d invalid_lines=%d periodo=%s",
        len(parse_result.contribuicoes),
        parse_result.invalid_lines,
        parse_result.periodo_referencia or "N/A",
    )

    icms_service = IcmsService(args.icms_file)
    auditoria_service = AuditoriaService(logger, icms_service)
    contribuicoes, alertas = auditoria_service.auditar(parse_result.contribuicoes)
    csv_file, json_file = auditoria_service.exportar_relatorios(args.output_dir, contribuicoes, alertas)

    logger.info("Relatorios gerados: %s | %s", csv_file, json_file)
    logger.info("Total de alertas: %d", len(alertas))
    return 0


if __name__ == "__main__":
    sys.exit(main())

