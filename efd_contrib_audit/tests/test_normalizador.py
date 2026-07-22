from __future__ import annotations

import unittest

from efd_contrib_audit.utils.normalizador import contem_padrao_icms, normalize_text


class NormalizadorTestCase(unittest.TestCase):
    def test_normalize_text_remove_acentos(self) -> None:
        self.assertEqual(normalize_text("Exclusão  ICMS"), "exclusao icms")

    def test_detecta_padrao_icms_case_insensitive(self) -> None:
        self.assertTrue(contem_padrao_icms("tema 69 stf"))
        self.assertTrue(contem_padrao_icms("Ajuste EXCLUSÃO ICMS"))
        self.assertFalse(contem_padrao_icms("Ajuste sem ICMS"))
        self.assertFalse(contem_padrao_icms("Ajuste sem relacao"))


if __name__ == "__main__":
    unittest.main()

