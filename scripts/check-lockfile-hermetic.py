#!/usr/bin/env python3
"""Check that package-lock.json is hermetic-complete.

Every non-link packages["node_modules/*"] entry must have both
`resolved` and `integrity` for offline (Konflux/Hermeto) builds.

Exit 0 if complete, 2 if missing — do not generate artifact on failure.
"""

import json
import sys
from pathlib import Path


def check(path: str | Path) -> tuple[int, int, list[str]]:
    data = json.loads(Path(path).read_text())
    # Support both file path and stdin temp file
    packages = data.get("packages", {})
    total = 0
    missing = 0
    offenders: list[str] = []
    for key, entry in packages.items():
        if not key.startswith("node_modules/"):
            continue
        if entry.get("link"):
            continue
        total += 1
        if not entry.get("resolved") or not entry.get("integrity"):
            missing += 1
            offenders.append(key)
    return total, missing, offenders


def main() -> None:
    target = sys.argv[1] if len(sys.argv) > 1 else "package-lock.json"
    # Support process substitution / temp files
    if target == "-":
        import tempfile, os

        content = sys.stdin.read()
        with tempfile.NamedTemporaryFile(mode="w", suffix=".json", delete=False) as f:
            f.write(content)
            target = f.name

    try:
        total, missing, offenders = check(target)
    except FileNotFoundError:
        print(f"File not found: {target}", file=sys.stderr)
        sys.exit(2)
    except json.JSONDecodeError as e:
        print(f"Invalid JSON in {target}: {e}", file=sys.stderr)
        sys.exit(2)

    result = {"total": total, "missing": missing, "offenders": offenders[:20]}
    print(json.dumps(result, indent=2))

    if missing:
        print(f"\nHermetic check FAILED: {missing}/{total} packages missing resolved/integrity", file=sys.stderr)
        for o in offenders[:20]:
            print(f"  - {o}", file=sys.stderr)
        if len(offenders) > 20:
            print(f"  ... and {len(offenders) - 20} more", file=sys.stderr)
        sys.exit(2)
    else:
        print(f"Hermetic check PASSED: {total}/{total} packages have resolved+integrity")


if __name__ == "__main__":
    main()
