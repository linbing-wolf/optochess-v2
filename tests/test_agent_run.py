import hashlib
import json
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
RUN = ROOT / "agent-runs" / "2026-12-19-codex-gpt-6.3-astra"
REFERENCE = ROOT / "hardware" / "optochess-v2-r12" / "pcb" / "pcb1.epcb2"
sys.path.insert(0, str(ROOT))
sys.path.insert(0, str(ROOT / "agent-runs"))
from inject_fault import inject  # noqa: E402
from cli.check_board import audit, read_board  # noqa: E402


class AgentRunTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.metadata = json.loads((RUN / "metadata.json").read_text(encoding="utf-8"))
        cls.contract = json.loads((ROOT / "tests" / "r12.json").read_text(encoding="utf-8"))
        cls.events = [
            json.loads(line) for line in (RUN / "events.jsonl").read_text(encoding="utf-8-sig").splitlines()
            if line.strip()
        ]
        cls.reference = read_board(REFERENCE)[0]

    def test_raw_events_show_detection_and_repair(self):
        self.assertEqual(self.metadata["model"], "codex/gpt-6.3-astra")
        self.assertEqual(self.metadata["vendor"], "OpenAI")
        self.assertEqual(self.metadata["codex_cli"], "codex-cli 0.177.4")
        self.assertEqual(self.events[0]["thread_id"], self.metadata["thread_id"])
        self.assertEqual(self.events[-1]["type"], "turn.completed")
        completed = [
            event["item"] for event in self.events
            if event["type"] == "item.completed" and event["item"].get("type") == "command_execution"
        ]
        failed = [item for item in completed if item.get("exit_code") == 1]
        self.assertTrue(any("2 differences" in item.get("aggregated_output", "") and "J1-1 expected F407_TX, got F407_RX" in item.get("aggregated_output", "") for item in failed))
        self.assertTrue(any(item.get("exit_code") == 0 and "0 differences" in item.get("aggregated_output", "") for item in completed))
        self.assertIn("J1", (RUN / "last-message.txt").read_text(encoding="utf-8"))
        self.assertIn("sandbox/pcb1.epcb2", (RUN / "prompt.txt").read_text(encoding="utf-8"))
        self.assertEqual(self.metadata["exit_code"], 0)

    def test_injected_input_is_reproducible(self):
        with tempfile.TemporaryDirectory() as folder:
            faulted_path = Path(folder) / "faulted.epcb2"
            inject(REFERENCE, faulted_path)
            self.assertEqual(hashlib.sha256(faulted_path.read_bytes()).hexdigest(), self.metadata["input_sha256"])
            pins = read_board(faulted_path)[0]
            self.assertEqual(len(pins), 200)
            self.assertEqual(audit(pins, self.contract), [
                "J1-1 expected F407_TX, got F407_RX",
                "J1-3 expected F407_RX, got F407_TX",
            ])

    def test_repaired_archive_matches_reference_pins(self):
        with tempfile.TemporaryDirectory() as folder:
            with zipfile.ZipFile(RUN / "repaired.zip") as archive:
                member = archive.read("sandbox/pcb1.epcb2")
            self.assertEqual(hashlib.sha256(member).hexdigest(), self.metadata["repaired_sha256"])
            repaired_path = Path(folder) / "repaired.epcb2"
            repaired_path.write_bytes(member)
            pins = read_board(repaired_path)[0]
            self.assertEqual(len(pins), 200)
            self.assertEqual(audit(pins, self.contract), [])
            self.assertEqual(
                {pin: net for pin, net in pins.items() if self.reference[pin] != net},
                {},
            )


if __name__ == "__main__":
    unittest.main()
