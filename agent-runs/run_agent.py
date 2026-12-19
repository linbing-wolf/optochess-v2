"""Reproduce the non-interactive Codex fault-repair run in an isolated copy."""
import argparse
import hashlib
import json
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "agent-runs"))
from inject_fault import inject  # noqa: E402


def sha256(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--workdir", type=Path, default=ROOT / "work" / "agent-rerun")
    parser.add_argument("--model", default="codex/gpt-6.3-astra")
    parser.add_argument("--codex", default="codex")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    workdir = args.workdir.resolve()
    workspace = workdir / "workspace"
    if workspace.exists():
        raise SystemExit(f"Refusing to overwrite {workspace}; choose a new --workdir")
    (workspace / "cli").mkdir(parents=True)
    (workspace / "tests").mkdir()
    (workspace / "sandbox").mkdir()
    shutil.copy2(ROOT / "cli" / "check_board.py", workspace / "cli" / "check_board.py")
    shutil.copy2(ROOT / "tests" / "r12.json", workspace / "tests" / "r12.json")
    prompt_path = ROOT / "agent-runs" / "fault-task.md"
    prompt = prompt_path.read_text(encoding="utf-8")
    (workdir / "prompt.txt").write_text(prompt, encoding="utf-8")
    input_pcb = workspace / "sandbox" / "pcb1.epcb2"
    inject(ROOT / "hardware" / "optochess-v2-r12" / "pcb" / "pcb1.epcb2", input_pcb)
    metadata = {
        "model": args.model,
        "codex_cli": "codex-cli 0.177.4" if not args.dry_run else "dry-run",
        "input_sha256": sha256(input_pcb),
    }
    if args.dry_run:
        print(json.dumps(metadata, ensure_ascii=False, indent=2))
        return
    codex_path = shutil.which(args.codex) or args.codex
    command = [
        codex_path, "exec", "-m", args.model, "--ephemeral", "--skip-git-repo-check",
        "-s", "workspace-write", "-C", str(workspace), "--json",
        "-o", str(workdir / "last-message.txt"),
    ]
    with (workdir / "events.jsonl").open("wb") as events, (workdir / "stderr.txt").open("wb") as errors:
        proc = subprocess.run(command, input=prompt.encode("utf-8"), cwd=workspace, stdout=events, stderr=errors)
    (workdir / "command.txt").write_text(" ".join(command) + "\n", encoding="utf-8")
    metadata["exit_code"] = proc.returncode
    verification = subprocess.run(
        [sys.executable, str(ROOT / "agent-runs" / "verify_repair.py"), "--candidate", str(input_pcb)],
        capture_output=True, text=True, encoding="utf-8",
    )
    (workdir / "verify.txt").write_text(verification.stdout + verification.stderr, encoding="utf-8")
    metadata["verify_exit_code"] = verification.returncode
    (workdir / "metadata.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(verification.stdout, end="")
    raise SystemExit(0 if proc.returncode == 0 and verification.returncode == 0 else 1)


if __name__ == "__main__":
    main()
