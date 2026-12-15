"""A reversible fault injection in memory, with no writes to the project."""
import json

from check_board import BOARD, ROOT, audit, read_board


def run():
    pins, parts, _ = read_board(BOARD)
    contract = json.loads((ROOT / "tests/r12.json").read_text(encoding="utf-8"))
    print(f"PCB1  /  {len(parts)} components  /  {len(pins)} pins")
    for label, expected in [("A", 0), ("B", 2), ("C", 0)]:
        if label != "A":
            pins["J1-1"], pins["J1-3"] = pins["J1-3"], pins["J1-1"]
        errors = audit(pins, contract)
        print(f"{label}   J1-1 {pins['J1-1']}   J1-3 {pins['J1-3']}   diff={len(errors)}")
        for error in errors:
            print(f"    {error}")
        if len(errors) != expected:
            raise SystemExit("Unexpected result")


if __name__ == "__main__":
    run()
