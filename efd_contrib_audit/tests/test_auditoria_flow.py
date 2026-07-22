from __future__ import annotations

import tempfile
import unittest
from pathlib import Path

from efd_contrib_audit.services import AuditoriaService, IcmsService, RegistroParser, SpedReader
from efd_contrib_audit.services.auditoria_service import (
    STATUS_DIFERENCA_COBERTA,
    STATUS_DIFERENCA_NAO_JUSTIFICADA,
    STATUS_ICMS_JA_TRATADO,
)
from efd_contrib_audit.utils.logger import setup_logger


class AuditoriaFlowTestCase(unittest.TestCase):
    def _write_temp_sped(self, content: str) -> Path:
        tmp = tempfile.NamedTemporaryFile("w", delete=False, encoding="latin-1", suffix=".txt")
        tmp.write(content)
        tmp.flush()
        tmp.close()
        return Path(tmp.name)

    def test_status_icms_ja_tratado(self) -> None:
        content = "\n".join(
            [
                "|0000|015|0||0|20260101|20260131|EMPRESA|12345678000199||",
                "|M600|100000,00|0|80000,00|0|0|0|0|0|0|0|0|0|0|",
                "|M620|1|100,00|AJ001|DOC01|Exclusao ICMS Tema 69 STF|",
            ]
        )
        sped_file = self._write_temp_sped(content)
        logger = setup_logger(Path(tempfile.gettempdir()) / "test_auditoria.log")
        parser = RegistroParser(logger)
        parse_result = parser.parse(SpedReader(sped_file).iter_lines())
        auditoria = AuditoriaService(logger, IcmsService())
        contribs, alertas = auditoria.auditar(parse_result.contribuicoes)

        self.assertEqual(contribs[0].status, STATUS_ICMS_JA_TRATADO)
        self.assertEqual(len(alertas), 0)

    def test_status_diferenca_coberta(self) -> None:
        content = "\n".join(
            [
                "|0000|015|0||0|20260101|20260131|EMPRESA|12345678000199||",
                "|M200|100000,00|0|90000,00|0|0|0|0|0|0|0|0|0|0|",
            ]
        )
        sped_file = self._write_temp_sped(content)
        logger = setup_logger(Path(tempfile.gettempdir()) / "test_auditoria.log")
        parser = RegistroParser(logger)
        parse_result = parser.parse(SpedReader(sped_file).iter_lines())
        icms_service = IcmsService()
        icms_service._values = {"2026-01": 10000.0}  # noqa: SLF001 - fixture controlada
        auditoria = AuditoriaService(logger, icms_service)
        contribs, alertas = auditoria.auditar(parse_result.contribuicoes)

        self.assertEqual(contribs[0].status, STATUS_DIFERENCA_COBERTA)
        self.assertEqual(len(alertas), 0)

    def test_status_diferenca_nao_justificada(self) -> None:
        content = "\n".join(
            [
                "|0000|015|0||0|20260101|20260131|EMPRESA|12345678000199||",
                "|M200|100000,00|0|90000,00|0|0|0|0|0|0|0|0|0|0|",
            ]
        )
        sped_file = self._write_temp_sped(content)
        logger = setup_logger(Path(tempfile.gettempdir()) / "test_auditoria.log")
        parser = RegistroParser(logger)
        parse_result = parser.parse(SpedReader(sped_file).iter_lines())
        icms_service = IcmsService()
        icms_service._values = {"2026-01": 2000.0}  # noqa: SLF001 - fixture controlada
        auditoria = AuditoriaService(logger, icms_service)
        contribs, alertas = auditoria.auditar(parse_result.contribuicoes)

        self.assertEqual(contribs[0].status, STATUS_DIFERENCA_NAO_JUSTIFICADA)
        self.assertGreater(contribs[0].base_remanescente, 0.0)
        self.assertEqual(len(alertas), 1)


if __name__ == "__main__":
    unittest.main()

