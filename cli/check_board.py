"""Read a Pro PCB document and check named pad nets against an interface contract."""
import argparse
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BOARD = ROOT / "hardware/optochess-v2-r12/pcb/pcb1.epcb2"


def read_board(path):
    records = {}
    active = False
    for line in path.read_text(encoding="utf-8-sig").splitlines():
        if not line.strip():
            continue
        head, payload = line.split("||", 1)
        header = json.loads(head)
        kind = header["type"]
        if kind == "DOCHEAD":
            active = json.loads(payload.rstrip("|"))["docType"] == "PCB"
            continue
        if not active or kind not in {"ATTR", "PAD_NET", "COMPONENT", "LINE", "VIA"}:
            continue
        key = kind, header["id"]
        ticket = header["ticket"]
        if key not in records or ticket >= records[key][0]:
            records[key] = ticket, json.loads(payload.rstrip("|") or "null")
    attrs = {}
    for (kind, key), (_, body) in records.items():
        if kind == "ATTR" and body:
            attrs.setdefault(body["parentId"], {})[body["key"]] = body.get("value")
    pins = {}
    parts = {}
    lines = []
    for (kind, key), (_, body) in records.items():
        if not body:
            continue
        if kind == "COMPONENT":
            ref = attrs[key]["Designator"]
            if ref in parts:
                raise ValueError(f"Duplicate designator {ref}")
            parts[ref] = body, attrs[key]
        if kind == "PAD_NET":
            _, parent, pin, pad = json.loads(key)
            name = f"{attrs[parent]['Designator']}-{pin}"
            net = body.get("padNet") or "-"
            if pins.setdefault(name, net) != net:
                raise ValueError(f"Conflicting pads at {name} ({pad})")
        if kind == "LINE" and body.get("netName"):
            lines.append(body)
    if not pins:
        raise ValueError("Missing PCB pad records")
    return pins, parts, lines


def differences(pins, contract):
    errors = []
    for ref, nets in contract.items():
        for index, expected in enumerate(nets.split(), 1):
            if expected == "*":
                continue
            pin = f"{ref}-{index}"
            actual = pins.get(pin, "MISSING")
            if actual != expected:
                errors.append(f"{pin} expected {expected}, got {actual}")
    return errors


def audit(pins, contract):
    expected = {f"{ref}-{number}" for ref, row in contract.items()
                for number in range(1, len(row.split()) + 1)}
    return differences(pins, contract) + [
        f"{pin} unexpected {pins[pin]}" for pin in sorted(pins.keys() - expected)
    ]


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("pcb", nargs="?", type=Path, default=BOARD)
    parser.add_argument("--contract", type=Path, default=ROOT / "tests/r12.json")
    parser.add_argument("--partial", action="store_true", help="Ignore pins not listed in the contract")
    args = parser.parse_args()
    pins, parts, lines = read_board(args.pcb)
    contract = json.loads(args.contract.read_text(encoding="utf-8"))
    if not contract or not all(value.split() for value in contract.values()):
        parser.error("Empty contract")
    errors = differences(pins, contract) if args.partial else audit(pins, contract)
    print(f"{len(parts)} components / {len(pins)} logical pins / {len(errors)} differences")
    for error in errors:
        print(error)
    raise SystemExit(int(bool(errors)))
