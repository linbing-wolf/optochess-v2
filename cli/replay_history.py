"""Recheck two committed PCB files and the local design without changing HEAD."""
import json
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

from check_board import BOARD, ROOT, audit, read_board

BEFORE = "498721f013903673893491580c77097ca10c4271"
AFTER = "6374daff5c04d7c46435428c1a3da0021189a49c"


def historical_pins(revision, folder):
    source = f"{revision}:{BOARD.relative_to(ROOT).as_posix()}"
    result = subprocess.run(["git", "show", source], cwd=ROOT, capture_output=True)
    if result.returncode:
        raise SystemExit(f"Cannot read {source}. Use a full Git clone or git fetch --unshallow.")
    target = folder / f"{revision}.epcb2"
    target.write_bytes(result.stdout)
    return read_board(target)[0]


def run():
    contract = json.loads((ROOT / "tests/r12.json").read_text(encoding="utf-8"))
    with TemporaryDirectory(dir=ROOT) as folder:
        before = historical_pins(BEFORE, Path(folder))
        after = historical_pins(AFTER, Path(folder))
    current = read_board(BOARD)[0]
    for name, pins, expected in [(BEFORE[:7], before, 22), (AFTER[:7], after, 0), ("local", current, 0)]:
        errors = audit(pins, contract)
        print(f"{name}: {len(pins)} pins, {len(errors)} differences")
        for error in errors:
            print(" ", error)
        if len(errors) != expected:
            raise SystemExit(f"{name}: expected {expected} differences")
    moved = {}
    for pin, net in before.items():
        if pin.startswith("JP") and net != "-" and after.get(pin) != net:
            targets = [key for key in after if key.startswith("JP") and after[key] == net]
            if len(targets) != 1 or before.get(targets[0]) != "-" or after.get(pin) != "-":
                raise SystemExit(f"Ambiguous move for {pin}")
            moved[pin] = targets[0]
            print(f"{net}: {pin} -> {targets[0]}")
    changed = {pin for pin in before.keys() | after.keys() if before.get(pin) != after.get(pin)}
    debug = {"JP2-19", "JP2-32", "J16-1", "J16-2", "J16-3", "J16-4"}
    if len(moved) != 8 or changed != set(moved) | set(moved.values()) | debug:
        raise SystemExit("Unexpected change outside the eight moves and debug interface")
    print("Verified 8 moved nets and 6 debug interface changes")


if __name__ == "__main__":
    run()
