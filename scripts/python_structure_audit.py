"""Read-only Python module and duplicate-body candidates at an immutable Git commit."""

import argparse
import ast
from collections import defaultdict
import json
from pathlib import Path, PurePosixPath
import re
import subprocess

ROOT = Path(__file__).resolve().parents[1]


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def selected(path):
    parts = PurePosixPath(path).parts
    return (
        parts[0] in {"world_backend", "scripts"}
        and path.endswith(".py")
        and not any(part.startswith("test_") for part in parts)
        and "tests" not in parts
        and "vendor" not in parts
    )


def module_name(path):
    parts = list(PurePosixPath(path).with_suffix("").parts)
    if parts[-1] == "__init__":
        parts.pop()
    return ".".join(parts)


def import_names(node, package):
    if isinstance(node, ast.Import):
        return [alias.name for alias in node.names], True
    if node.level:
        parts = package.split(".") if package else []
        if node.level > len(parts):
            return [], False
        prefix = ".".join(parts[: len(parts) - node.level + 1])
        base = ".".join(filter(None, (prefix, node.module)))
    else:
        base = node.module or ""
    names = [base] if base else []
    names.extend(
        ".".join(filter(None, (base, alias.name))) for alias in node.names if alias.name != "*"
    )
    return names, not node.level


def reachable(edges, start):
    seen = set()
    pending = list(edges[start])
    while pending:
        node = pending.pop()
        if node not in seen:
            seen.add(node)
            pending.extend(edges[node] - seen)
    return seen


def cycle_groups(edges):
    reach = {path: reachable(edges, path) for path in edges}
    remaining = set(edges)
    groups = []
    while remaining:
        path = min(remaining)
        group = {other for other in reach[path] if path in reach[other]}
        if group:
            groups.append(sorted(group))
        remaining -= group | {path}
    return groups


def analyze(sources):
    modules = defaultdict(set)
    for path in sources:
        modules[module_name(path)].add(path)
    edges = {path: set() for path in sources}
    duplicates = defaultdict(list)
    ambiguous = []
    for path, source in sorted(sources.items()):
        tree = ast.parse(source, filename=path)
        module = module_name(path)
        package = module if path.endswith("/__init__.py") else module.rpartition(".")[0]
        for node in ast.walk(tree):
            if isinstance(node, (ast.Import, ast.ImportFrom)):
                names, allow_local = import_names(node, package)
                for name in names:
                    targets = set(modules.get(name, ()))
                    if allow_local and package:
                        targets.update(modules.get(package + "." + name, ()))
                    targets.discard(path)
                    if len(targets) > 1:
                        ambiguous.append(
                            {"path": path, "line": node.lineno, "targets": sorted(targets)}
                        )
                    edges[path].update(targets)
            if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
                body = list(node.body)
                if (
                    body
                    and isinstance(body[0], ast.Expr)
                    and isinstance(body[0].value, ast.Constant)
                    and isinstance(body[0].value.value, str)
                ):
                    body = body[1:]
                if sum(1 for item in body for _ in ast.walk(item)) < 30:
                    continue
                fingerprint = tuple(ast.dump(item, include_attributes=False) for item in body)
                duplicates[fingerprint].append(
                    {"path": path, "line": node.lineno, "function": node.name}
                )
    inbound = {target for targets in edges.values() for target in targets}
    groups = [locations for locations in duplicates.values() if len(locations) > 1]
    return {
        "module_count": len(sources),
        "edge_count": sum(map(len, edges.values())),
        "import_candidates": {path: sorted(targets) for path, targets in edges.items()},
        "ambiguous_imports": ambiguous,
        "possible_cycles": cycle_groups(edges),
        "no_inbound_static_import": sorted(set(edges) - inbound),
        "duplicate_body_candidates": groups,
        "scope": (
            "Static Python candidates only: conditional/dynamic imports, entrypoints, "
            "external consumers, argument differences and runtime reachability are unverified. "
            "No candidate proves dead code or safe deletion."
        ),
    }


def reference_kind(path):
    if path.startswith(".github/workflows/") and path.endswith((".yml", ".yaml")):
        return "workflow"
    if path == "world_backend/collector_registry.json":
        return "collector_registry"
    if path.endswith((".sh", ".ps1", ".bat", ".cmd")):
        return "shell"
    if path.endswith(".py"):
        return "python_literal"
    return None


def entrypoint_evidence(sources, references, candidates):
    """Report lexical evidence, never prove that a command actually runs."""
    basename_counts = defaultdict(int)
    for path in sources:
        basename_counts[PurePosixPath(path).name] += 1
    evidence = []
    for path in sorted(candidates):
        basename = PurePosixPath(path).name
        full = re.compile(r"(?<![\w.-])" + re.escape(path) + r"(?![\w./-])")
        bare = re.compile(r"(?<![\w./-])" + re.escape(basename) + r"(?![\w./-])")
        hits = []
        for origin, content in sorted(references.items()):
            kind = reference_kind(origin)
            if origin == path or kind is None:
                continue
            for number, line in enumerate(content.splitlines(), 1):
                if full.search(line):
                    match = "path"
                elif basename_counts[basename] == 1 and bare.search(line):
                    match = "unique_basename"
                else:
                    continue
                hits.append({"path": origin, "line": number, "kind": kind, "match": match})
        tree = ast.parse(sources[path], filename=path)
        has_main_guard = any(
            isinstance(node, ast.If)
            and isinstance(node.test, ast.Compare)
            and isinstance(node.test.left, ast.Name)
            and node.test.left.id == "__name__"
            and len(node.test.ops) == 1
            and isinstance(node.test.ops[0], ast.Eq)
            and len(node.test.comparators) == 1
            and isinstance(node.test.comparators[0], ast.Constant)
            and node.test.comparators[0].value == "__main__"
            for node in tree.body
        )
        evidence.append({"path": path, "main_guard": has_main_guard, "literal_references": hits})
    return evidence


def snapshot(ref):
    sha = git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    paths = git("ls-tree", "-r", "--name-only", "-z", sha).decode().split("\0")
    sources = {
        path: git("show", sha + ":" + path).decode("utf-8")
        for path in sorted(paths)
        if path and selected(path)
    }
    report = analyze(sources)
    references = {
        path: sources[path] if path in sources else git("show", sha + ":" + path).decode("utf-8")
        for path in sorted(paths)
        if path and reference_kind(path) is not None
    }
    report["entrypoint_evidence"] = entrypoint_evidence(
        sources, references, report["no_inbound_static_import"]
    )
    return {"commit": sha, **report}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD")
    args = parser.parse_args()
    print(json.dumps(snapshot(args.ref), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
