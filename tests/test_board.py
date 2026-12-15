import json
import unittest
from pathlib import Path

from cli.check_board import BOARD, audit, differences, read_board


class BoardTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.pins, cls.parts, _ = read_board(BOARD)
        cls.contract = json.loads(Path(__file__).with_name("r12.json").read_text("utf-8"))

    def test_baseline(self):
        self.assertEqual(set(self.parts), set(self.contract))
        self.assertEqual(len(self.pins), 200)
        self.assertEqual(sum(len(row.split()) for row in self.contract.values()), 200)
        self.assertEqual(audit(self.pins, self.contract), [])
        self.assertEqual(audit(self.pins | {"J16-5": "-"}, self.contract), ["J16-5 unexpected -"])

    def test_swap(self):
        swapped = self.pins | {"J1-1": self.pins["J1-3"], "J1-3": self.pins["J1-1"]}
        self.assertEqual(differences(swapped, self.contract), [
            "J1-1 expected F407_TX, got F407_RX",
            "J1-3 expected F407_RX, got F407_TX",
        ])

    def test_missing_nc(self):
        incomplete = self.pins.copy()
        del incomplete["J16-1"]
        self.assertEqual(differences(incomplete, self.contract), ["J16-1 expected -, got MISSING"])
