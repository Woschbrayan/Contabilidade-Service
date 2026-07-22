from __future__ import annotations

import re
import unicodedata

ICMS_STRONG_PATTERNS = ("exclusao icms", "tema 69", "stf")
ICMS_GENERIC_PATTERN = "icms"
ICMS_NEGATION_REGEX = re.compile(r"\bsem icms\b|\bnao\b.{0,16}\bicms\b")


def normalize_text(value: str) -> str:
    if not value:
        return ""
    nfkd = unicodedata.normalize("NFKD", value)
    no_accents = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    return re.sub(r"\s+", " ", no_accents).strip().lower()


def contem_padrao_icms(*values: str) -> bool:
    text = normalize_text(" ".join(v for v in values if v))
    if any(pattern in text for pattern in ICMS_STRONG_PATTERNS):
        return True
    if ICMS_NEGATION_REGEX.search(text):
        return False
    return ICMS_GENERIC_PATTERN in text

