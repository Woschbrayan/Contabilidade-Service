from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path
from typing import Iterator


@dataclass(slots=True)
class SpedLine:
    line_number: int
    registro: str
    fields: list[str]
    raw: str

    def field(self, number: int) -> str:
        """
        Retorna o campo pelo indice da documentacao SPED.
        Ex.: campo 2 -> fields[0], campo 4 -> fields[2].
        """
        index = number - 2
        if index < 0 or index >= len(self.fields):
            return ""
        return self.fields[index]


class SpedReader:
    def __init__(self, file_path: Path) -> None:
        self.file_path = file_path

    def iter_lines(self) -> Iterator[SpedLine]:
        with self.file_path.open("r", encoding="latin-1", errors="replace") as handle:
            for line_number, raw_line in enumerate(handle, start=1):
                raw = raw_line.strip()
                if not raw:
                    continue
                if "|" not in raw:
                    continue

                parts = [p.strip() for p in raw.split("|")]
                if len(parts) < 2:
                    continue

                if parts[0] == "":
                    registro = parts[1].upper()
                    fields = parts[2:]
                else:
                    registro = parts[0].upper()
                    fields = parts[1:]

                # Remove lixo final de delimitador.
                while fields and fields[-1] == "":
                    fields.pop()

                yield SpedLine(
                    line_number=line_number,
                    registro=registro,
                    fields=fields,
                    raw=raw,
                )

