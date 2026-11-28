"""Unified lint, format (Black), typecheck, data-integrity, and test harness.

Run from the repo root:
    uv run --with black --with ruff python scripts/check.py
    uv run --with black --with ruff python scripts/check.py --fix
"""

from __future__ import annotations

import argparse
import shutil
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PORTAL = ROOT / "portal"
PY_TARGETS = ["data", "scripts"]


def find_npm() -> str:
    for candidate in ("npm.cmd", "npm"):
        found = shutil.which(candidate)
        if found:
            return found
    sys.exit("npm not found on PATH.")


def run_step(label: str, cmd: list[str], cwd: Path = ROOT) -> bool:
    print(f"\n==> {label}")
    print(f"    $ {' '.join(cmd)}")
    res = subprocess.run(cmd, cwd=cwd)
    if res.returncode != 0:
        print(f"FAIL: {label} (exit {res.returncode})")
        return False
    print(f"PASS: {label}")
    return True


def main() -> int:
    parser = argparse.ArgumentParser(description="Run lint, Black, typecheck, and tests.")
    parser.add_argument(
        "--fix",
        action="store_true",
        help="Format Python files with Black and apply safe Ruff fixes before checking.",
    )
    parser.add_argument(
        "--skip-portal",
        action="store_true",
        help="Only run Python + data checks.",
    )
    args = parser.parse_args()

    ok = True
    if args.fix:
        ok &= run_step("Black format", [sys.executable, "-m", "black", *PY_TARGETS])
        ok &= run_step("Ruff fix", [sys.executable, "-m", "ruff", "check", "--fix", *PY_TARGETS])
    else:
        ok &= run_step("Black check", [sys.executable, "-m", "black", "--check", *PY_TARGETS])
        ok &= run_step("Ruff lint", [sys.executable, "-m", "ruff", "check", *PY_TARGETS])

    ok &= run_step("Data manifest check", [sys.executable, "data/check_data.py"])

    if not args.skip_portal:
        npm = find_npm()
        ok &= run_step("Portal TypeScript typecheck", [npm, "run", "typecheck"], cwd=PORTAL)
        ok &= run_step("Portal ESLint", [npm, "run", "lint"], cwd=PORTAL)
        ok &= run_step("Portal logic tests", [npm, "test"], cwd=PORTAL)

    print("\n" + ("ALL CHECKS PASSED" if ok else "SOME CHECKS FAILED"))
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())
