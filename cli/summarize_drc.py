import json

path = (
    "C:/Users/linbing/Documents/LCEDA-Pro/projects/"
    "optochess-v2/pcb-drc.json"
)
with open(path, encoding="utf-8") as handle:
    groups = json.load(handle)
for group in groups:
    total = 0
    for subgroup in group.get("list", []):
        total += subgroup.get("count", len(subgroup.get("list", [])))
    print(f"{group['name']}: {total}")
    for subgroup in group.get("list", []):
        for violation in subgroup.get("list", []):
            first = violation.get("obj1", {}).get("suffix", "?")
            second = violation.get("obj2", {}).get("suffix", "?")
            position = violation.get("pos", {})
            print(
                f"  {subgroup['name']}: {first} -> {second} "
                f"at {position.get('x')}, {position.get('y')}"
            )
