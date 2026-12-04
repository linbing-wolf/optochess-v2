from __future__ import annotations

import re
import unittest
from pathlib import Path


ROOT = Path(__file__).resolve().parents[1]
CASES = ROOT / "hardware" / "optochess-v2-uart-cases"


def parse_protel2(path: Path) -> dict[str, set[str]]:
    lines = path.read_text(encoding="utf-8-sig").splitlines()
    nets: dict[str, set[str]] = {}
    index = 0
    while index < len(lines) - 1:
        if lines[index].strip() != "(":
            index += 1
            continue
        name_index = index + 1
        while name_index < len(lines) and not lines[name_index].strip():
            name_index += 1
        if name_index >= len(lines):
            break
        name = lines[name_index].strip()
        if name == "(" or name.startswith("{"):
            index += 1
            continue
        cursor = name_index + 1
        if cursor < len(lines) and lines[cursor].strip() == "(":
            cursor += 1
        endpoints: set[str] = set()
        while cursor < len(lines) and lines[cursor].strip() not in {")", "}"}:
            token = lines[cursor].strip().split()
            if token and re.fullmatch(r"[A-Za-z0-9_.]+-\d+", token[0]):
                endpoints.add(token[0])
            cursor += 1
        nets[name] = endpoints
        index = cursor + 1
    return nets


class UartCasesTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.a = parse_protel2(CASES / "case-A" / "uart-A.net")
        cls.a_reopened = parse_protel2(CASES / "case-A" / "uart-A-reopened.net")
        cls.b = parse_protel2(CASES / "uart-b.net")
        cls.c = parse_protel2(CASES / "uart-c.net")

    def test_case_a_expected_endpoints(self) -> None:
        self.assertEqual(self.a["F407_TX"], {"J1-1", "R1-2", "D1-1"})
        self.assertEqual(self.a["GND"], {"J1-2", "JP2-2", "D1-3"})
        self.assertEqual(self.a["F407_RX"], {"J1-3", "R2-2", "D1-2"})
        self.assertEqual(self.a["PB10_USART3_TX"], {"JP2-26", "R1-1"})
        self.assertEqual(self.a["PB11_USART3_RX"], {"JP2-27", "R2-1"})

    def test_case_a_reopen_is_stable(self) -> None:
        self.assertEqual(self.a, self.a_reopened)

    def test_case_b_only_swaps_connector_pins(self) -> None:
        self.assertEqual(self.b["F407_TX"], {"J1-3", "R1-2", "D1-1"})
        self.assertEqual(self.b["F407_RX"], {"J1-1", "R2-2", "D1-2"})
        changed = {
            net
            for net in self.a.keys() | self.b.keys()
            if self.a.get(net, set()) != self.b.get(net, set())
        }
        self.assertEqual(changed, {"F407_TX", "F407_RX"})

    def test_case_c_restores_case_a(self) -> None:
        self.assertEqual(self.a, self.c)


if __name__ == "__main__":
    unittest.main()

