"""Format first-party source, verify equivalence, and prevent new naming debt."""

import argparse
import ast
import difflib
from collections import Counter
import json
from pathlib import Path
import subprocess
import sys

ROOT = Path(__file__).resolve().parents[1]
BASELINE = ROOT / "docs" / "naming-baseline.json"
GENERATED = {"world500.js", "world-encyclopedia.js", "portal4.js", "world500-catalog.js"}


def run(argv, *, capture=False, allowed=(0,)):
    result = subprocess.run(
        argv,
        cwd=ROOT,
        text=True,
        encoding="utf-8",
        capture_output=capture,
        check=False,
    )
    if result.returncode not in allowed:
        if capture:
            print(result.stderr, file=sys.stderr)
        raise SystemExit(f"Command failed ({result.returncode}): {argv[:3]}")
    return result.stdout if capture else None


def tracked_sources():
    files = run(["git", "ls-files", "-z"], capture=True).split("\0")
    paths = [p for p in files if p and p not in GENERATED and "/vendor/" not in p]
    return (
        sorted(p for p in paths if p.endswith(".py")),
        sorted(p for p in paths if p.endswith((".js", ".cjs", ".mjs"))),
        sorted(p for p in paths if p.endswith(".css")),
    )


def python_ast(path):
    tree = ast.parse((ROOT / path).read_text(encoding="utf-8"), type_comments=True)
    for node in ast.walk(tree):
        if isinstance(node, ast.TypeIgnore):
            node.lineno = 0
    return ast.dump(tree, include_attributes=False)


def naming_violations(py, js):
    counts = Counter()
    raw = run(
        ["ruff", "check", "--select", "N", "--output-format", "json", *py],
        capture=True,
        allowed=(0, 1),
    )
    for item in json.loads(raw):
        path = Path(item["filename"]).resolve().relative_to(ROOT).as_posix()
        counts[(path, item["code"], item["message"])] += 1
    raw = run(
        ["node", "node_modules/eslint/bin/eslint.js", "--format", "json", *js],
        capture=True,
        allowed=(0, 1),
    )
    for result in json.loads(raw):
        path = Path(result["filePath"]).resolve().relative_to(ROOT).as_posix()
        for item in result["messages"]:
            if item.get("fatal") or not item.get("ruleId"):
                raise SystemExit(f"ESLint parser failure: {path}: {item['message']}")
            counts[(path, item["ruleId"], item["message"])] += 1
    return counts


def check_naming(py, js, write_baseline):
    current = naming_violations(py, js)
    if write_baseline:
        if BASELINE.exists():
            raise SystemExit("Refusing to overwrite an existing naming baseline")
        data = [
            {"path": p, "rule": r, "message": m, "count": n}
            for (p, r, m), n in sorted(current.items())
        ]
        BASELINE.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    else:
        data = json.loads(BASELINE.read_text(encoding="utf-8"))
        prior = Counter({(x["path"], x["rule"], x["message"]): x["count"] for x in data})
        added = current - prior
        if added:
            for (path, rule, message), count in sorted(added.items()):
                print(f"{path}: {rule} {message} (+{count})")
            raise SystemExit("New naming violations; fix names instead of expanding the baseline")
    print(f"Naming audit: {sum(current.values())} existing exceptions in {len(current)} groups")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument("--check", action="store_true")
    mode.add_argument("--format", action="store_true")
    parser.add_argument("--initialize-baseline", action="store_true")
    args = parser.parse_args()
    if args.initialize_baseline and not args.format:
        parser.error("Baseline initialization requires --format")
    py, js, css = tracked_sources()
    print(f"Scope: {len(py)} Python, {len(js)} JavaScript, {len(css)} CSS", flush=True)
    prettier = ["node", "node_modules/prettier/bin/prettier.cjs"]
    if args.format:
        before = {path: python_ast(path) for path in py}
        run(["ruff", "format", *py])
        for path in py:
            if python_ast(path) != before[path]:
                raise SystemExit(f"Python AST changed: {path}")
        # Prettier can require a second pass for a legacy member chain in paper.js.
        # Independently compare its original and final JS syntax trees, then
        # demand idempotence and Prettier's semantic check on the settled output.
        original = (ROOT / "paper.js").read_text(encoding="utf-8")
        run([*prettier, "--debug-check", *[p for p in js if p != "paper.js"], *css])
        run([*prettier, "--write", *js, *css])
        run([*prettier, "--write", "paper.js"])
        result = subprocess.run(
            ["node", "scripts/verify_paper_ast.mjs"],
            cwd=ROOT,
            text=True,
            encoding="utf-8",
            input=original,
            check=False,
        )
        if result.returncode:
            raise SystemExit("paper.js AST changed")
        run([*prettier, "--debug-check", "paper.js"])
        for name in ("build_world.py", "build_encyclopedia.py", "build_study.py"):
            run([sys.executable, "scripts/" + name, "--write"])
    run(["ruff", "format", "--check", *py])
    try:
        run([*prettier, "--check", *js, *css])
    except SystemExit:
        # Temporary branch diagnostic. Keep the quality gate failing.
        target = "frontend/encyclopedia/encyclopedia.template.js"
        before = (ROOT / target).read_text(encoding="utf-8")
        after = run([*prettier, target], capture=True)
        print(
            "".join(
                difflib.unified_diff(
                    before.splitlines(keepends=True),
                    after.splitlines(keepends=True),
                    fromfile="before",
                    tofile="formatted",
                    n=2,
                )
            ),
            flush=True,
        )
        raise
    check_naming(py, js, args.initialize_baseline)


if __name__ == "__main__":
    main()
