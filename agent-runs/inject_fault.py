"""Copy the r12 main PCB and swap J1 pins 1/3 on the Raspberry Pi UART."""
import argparse
import json
from pathlib import Path


def final_records(lines):
    latest = {}
    for index, line in enumerate(lines):
        if "||" not in line:
            continue
        head_text, _ = line.split("||", 1)
        try:
            head = json.loads(head_text)
        except json.JSONDecodeError:
            continue
        if head.get("type") == "PAD_NET":
            key = head["id"]
            if key not in latest or head["ticket"] >= latest[key][0]:
                latest[key] = (head["ticket"], index)
    return {ticket_index[1] for ticket_index in latest.values()}


def component_ids(lines):
    attrs = {}
    components = {}
    for line in lines:
        if "||" not in line:
            continue
        head_text, payload = line.split("||", 1)
        try:
            head = json.loads(head_text)
        except json.JSONDecodeError:
            continue
        payload = payload.strip().rstrip("|")
        if not payload:
            continue
        body = json.loads(payload)
        if head.get("type") == "COMPONENT":
            components[head["id"]] = body
        elif head.get("type") == "ATTR" and body and body.get("key") == "Designator":
            attrs.setdefault(body["parentId"], {})[body["key"]] = body.get("value")
    refs = {iid: attrs.get(iid, {}).get("Designator") for iid in components}
    return {iid: ref for iid, ref in refs.items() if ref}


def inject(source: Path, target: Path):
    text = source.read_text(encoding="utf-8-sig")
    lines = text.splitlines(keepends=True)
    finals = final_records(lines)
    refs = component_ids(lines)
    targets = {}
    for ref in ("J1", "JP1", "R1"):
        matches = [iid for iid, name in refs.items() if name == ref]
        if len(matches) != 1:
            raise ValueError(f"Expected one component {ref}, got {matches}")
        targets[ref] = matches[0]
    wanted = {targets["J1"]: {"1": "F407_TX", "3": "F407_RX"}}
    changed = set()
    output = []
    for index, line in enumerate(lines):
        if index in finals and "||" in line:
            head_text, payload = line.split("||", 1)
            head = json.loads(head_text)
            key = json.loads(head["id"])
            if key[1] in wanted and key[2] in wanted[key[1]]:
                newline = "\n" if line.endswith("\n") else ""
                body_text = payload.strip().rstrip("|")
                body = json.loads(body_text)
                old = body["padNet"]
                expected = wanted[key[1]][key[2]]
                if old != expected:
                    raise ValueError(f"Unexpected net on {key[1]} pin {key[2]}: {old}")
                body["padNet"] = {"F407_TX": "F407_RX", "F407_RX": "F407_TX"}[old]
                head_text = head_text.replace(f'"ticket":{head["ticket"]}', f'"ticket":{head["ticket"] + 1}', 1)
                output.append(head_text + "||" + json.dumps(body, ensure_ascii=False, separators=(",", ":")) + "|" + newline)
                changed.add(key[2])
                continue
        output.append(line)
    if changed != {"1", "3"}:
        raise ValueError(f"Expected to swap J1 pins 1 and 3, changed {changed}")
    target.write_text("".join(output), encoding="utf-8", newline="\n")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("target", type=Path)
    args = parser.parse_args()
    inject(args.source, args.target)
