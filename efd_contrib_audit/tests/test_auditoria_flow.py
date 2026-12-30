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
                "|0000|006|0|||01012026|31012026|EMPRESA|12345678000199||",
                "|M600|0|0|0|0|0|0|0|0|0|0|0|0|",
                "|M610|51|100000,00|80000,00|0|0|80000,00|3|0|0|2400,00|0|0|0|0|2400,00|",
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
                "|0000|006|0|||01012026|31012026|EMPRESA|12345678000199||",
                "|M200|0|0|0|0|0|0|0|0|0|0|0|0|",
                "|M205|08|810902|650,00|",
                "|M210|51|100000,00|100000,00|0|10000,00|90000,00|0,65|0|0|585,00|0|0|0|0|585,00|",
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
                "|0000|006|0|||01012026|31012026|EMPRESA|12345678000199||",
                "|M200|0|0|0|0|0|0|0|0|0|0|0|0|",
                "|M205|08|810902|650,00|",
                "|M210|51|100000,00|100000,00|0|10000,00|90000,00|0,65|0|0|585,00|0|0|0|0|585,00|",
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

    def test_soma_varios_detalhes_e_aceita_o_leiaute_antigo(self) -> None:
        sped_file = self._write_temp_sped(
            "\n".join(
                [
                    "|0000|006|0|||01122018|31122018|EMPRESA|12345678000199|SP|",
                    "|M200|0|0|0|0|0|0|0|0|0|0|0|0|",
                    "|M210|51|1000,00|900,00|0,65|0|0|5,85|0|0|0|0|5,85|",
                    "|M210|52|500,00|400,00|0,65|0|0|2,60|0|0|0|0|2,60|",
                ]
            )
        )
        logger = setup_logger(Path(tempfile.gettempdir()) / "test_auditoria.log")
        item = RegistroParser(logger).parse(SpedReader(sped_file).iter_lines()).contribuicoes[0]

        self.assertEqual(item.periodo, "2018-12")
        self.assertEqual((item.receita_bruta, item.base_calculo, item.diferenca_base), (1500.0, 1300.0, 200.0))


if __name__ == "__main__":
    unittest.main()

