"""Verify a candidate repaired PCB against the r12 contract and audit the exact change."""
import argparse
import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "cli"))
from check_board import audit, read_board  # noqa: E402


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def compare_expected_change(before, after):
    changed = sorted(pin for pin in before.keys() | after.keys() if before.get(pin) != after.get(pin))
    return changed, sorted((pin, before.get(pin), after.get(pin)) for pin in changed)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--reference", type=Path, default=ROOT / "hardware/optochess-v2-r12/pcb/pcb1.epcb2")
    parser.add_argument("--candidate", type=Path, required=True)
    args = parser.parse_args()
    contract = json.loads((ROOT / "tests/r12.json").read_text(encoding="utf-8"))
    reference, ref_parts, _ = read_board(args.reference)
    candidate, parts, _ = read_board(args.candidate)
    if set(parts) != set(ref_parts) or len(candidate) != 200:
        raise SystemExit("FAIL: component/pin inventory differs from reference")
    errors = audit(candidate, contract)
    changed = [pin for pin in candidate if candidate[pin] != reference[pin]]
    print(f"candidate pins: {len(candidate)}")
    print(f"contract differences: {len(errors)}")
    print(f"pins differing from reference: {','.join(changed) if changed else 'none'}")
    for pin in changed:
        print(f"  {pin}: reference={reference[pin]} candidate={candidate[pin]}")
    print(f"candidate_sha256: {sha256(args.candidate)}")
    if errors:
        for error in errors:
            print(f"  {error}")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
