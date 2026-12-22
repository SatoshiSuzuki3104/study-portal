#!/usr/bin/env python3
"""Validate NEXUS individual item pack against the current repository. No network or secrets."""

import argparse, datetime as dt, json, re, sys
from collections import Counter
from pathlib import Path
import subprocess
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET
from jsonschema import Draft202012Validator
from PIL import Image

HERE = Path(__file__).resolve().parent
BASE = Path("assets/world-encyclopedia")
ID = re.compile(r"^[A-Z]+\.\d+$")
BAD_TEX = re.compile(
    r"\\(?:require|href|url|html\w*|class|style|cssId|unicode|includegraphics|input|def|gdef|edef|newcommand|renewcommand|catcode|csname|let)\b",
    re.I,
)


class ContractValidationError(ValueError):
    pass


# Keep the previous import name for external validation clients.
Invalid = ContractValidationError


def need(test, msg):
    if not test:
        raise ContractValidationError(msg)


def pairs(items):
    out = {}
    for k, v in items:
        need(k not in out, "duplicate JSON key: " + k)
        out[k] = v
    return out


def load(p, limit=2_000_000):
    need(p.is_file() and not p.is_symlink(), f"missing or symlink: {p}")
    need(p.stat().st_size <= limit, f"oversized JSON: {p}")
    return json.loads(
        p.read_text(encoding="utf-8"),
        object_pairs_hook=pairs,
        parse_constant=lambda x: (_ for _ in ()).throw(
            ContractValidationError("invalid JSON constant " + x)
        ),
    )


def schema(p, v):
    errs = list(Draft202012Validator(load(HERE / p)).iter_errors(v))
    need(
        not errs,
        "\n".join("/".join(map(str, e.absolute_path)) + ": " + e.message for e in errs[:10]),
    )


def https(u, host=None):
    v = urlsplit(u)
    return (
        v.scheme == "https"
        and bool(v.hostname)
        and not v.username
        and not v.password
        and (not host or v.hostname == host)
    )


def valid_date(s):
    return bool(dt.date.fromisoformat(s))


def tex(s):
    need(len(s) <= 8192 and not BAD_TEX.search(s), "unsupported or unsafe LaTeX: " + s[:100])


def prose(s):
    need(
        not re.search(r"<\s*/?\s*(?:script|iframe|object|embed|html|img|svg|a|div)\b", s, re.I),
        "HTML not allowed in authored text",
    )
    parts = re.findall(r"\\\((.*?)\\\)|\\\[(.*?)\\\]", s, re.S)
    for a, b in parts:
        tex(a or b)
    rest = re.sub(r"\\\((.*?)\\\)|\\\[(.*?)\\\]", "", s, flags=re.S)
    need(not re.search(r"\\[()\[\]]", rest), "unmatched LaTeX delimiter")


def asset(path):
    need(path.is_file() and not path.is_symlink(), "missing figure: " + str(path))
    need(path.stat().st_size <= 10_000_000, "oversized figure: " + str(path))
    if path.suffix == ".svg":
        raw = path.read_bytes()
        need(
            not re.search(rb"<!DOCTYPE|<!ENTITY|<\?xml-stylesheet", raw, re.I),
            "unsafe SVG declaration: " + str(path),
        )
        node = ET.fromstring(raw)
        need(
            node.tag == "{http://www.w3.org/2000/svg}svg" and bool(node.get("viewBox")),
            "SVG must have viewBox: " + str(path),
        )
        for x in node.iter():
            tag = x.tag.split("}")[-1].lower()
            need(
                tag
                not in {
                    "script",
                    "foreignobject",
                    "iframe",
                    "object",
                    "embed",
                    "style",
                    "animate",
                    "set",
                    "animatetransform",
                    "animatemotion",
                },
                "unsafe SVG element: " + tag,
            )
            for k, v in x.attrib.items():
                key = k.split("}")[-1].lower()
                need(not key.startswith("on"), "SVG event attribute")
                if key in {"href", "src"}:
                    need(v.startswith("#"), "external SVG reference")
                need(
                    not re.search(r"url\(\s*[\'\"]?[^#\s]", v, re.I)
                    and not re.search(r"javascript:|@import|expression\s*\(", v, re.I),
                    "unsafe SVG CSS/reference",
                )
    else:
        with Image.open(path) as im:
            need(
                im.format
                == {".png": "PNG", ".jpg": "JPEG", ".jpeg": "JPEG", ".webp": "WEBP"}[path.suffix],
                "image format mismatch",
            )
            need(im.width * im.height <= 40_000_000, "oversized image dimensions")
            im.verify()


def legacy_revision(repo, mid):
    b = repo / BASE
    m = load(b / "manifest.json")["items"].get(mid, {})
    if not m.get("file"):
        return 0
    f = b / m["file"]
    return load(f)["items"][mid]["revision"]


def check_depth(entry):
    depth = entry.get("learning_depth")
    if "learning_depth" not in entry:
        return
    sections = entry["article"]["sections"]
    figures = entry["article"]["figures"]
    refs = {ref["id"] for ref in entry["references"]}

    def chapter(ref):
        chapters = sections[ref["tab"]]
        need(ref["index"] < len(chapters), "depth chapter index out of range")
        selected = chapters[ref["index"]]
        need(selected["title"] == ref["title"], "depth chapter title mismatch")
        return selected

    for level in ("L1", "L2"):
        item = depth[level]
        for paragraph in item["paragraphs"]:
            prose(paragraph)
        need(set(item["figures"]) <= figures.keys(), "unknown depth figure")
        need(set(item["refs"]) <= refs, "unknown depth reference")
        for ref in item["chapters"]:
            chapter(ref)
    for ref in depth["L3"]["chapters"]:
        selected = chapter(ref)
        indexes = [block["index"] for block in ref["blocks"]]
        need(len(set(indexes)) == len(indexes), "duplicate depth block")
        for block in ref["blocks"]:
            i = block["index"]
            need(i < len(selected["blocks"]), "depth block index out of range")
            need(selected["blocks"][i]["type"] == block["type"], "depth block type mismatch")


def check(repo, pack=None):
    cat = load(repo / "world500_catalog.json")
    metrics = {m["id"]: m for m in cat["metrics"]}
    need(len(metrics) == len(cat["metrics"]), "duplicate master IDs")
    html = (repo / "技術資格 Study Portal Ver.2.6.html").read_text(encoding="utf-8")
    qual = dict(re.findall(r"Q\('([^']+)','([^']+)'", html))
    src = pack or repo
    b = src / BASE
    items = list((b / "items").glob("*.json"))
    statuses = list((b / "status").glob("*.json"))
    need(bool(items), "no item files")
    need({p.stem for p in items} == {p.stem for p in statuses}, "item/status pairs mismatch")
    touched = {p.stem for p in items}
    allowed = set()
    results = []
    if pack:
        for p in pack.rglob("*"):
            need(not p.is_symlink(), "symlink in pack: " + str(p))
            if not p.is_file():
                continue
            rel = p.relative_to(pack)
            parts = rel.parts
            need(
                len(parts) >= 4 and parts[:2] == BASE.parts,
                "shared/unrelated file in pack: " + str(rel),
            )
            k = parts[2]
            need(
                (
                    k in ("items", "status")
                    and len(parts) == 4
                    and rel.suffix == ".json"
                    and rel.stem in touched
                )
                or (k == "figures" and len(parts) == 5 and parts[3] in touched)
                or (
                    k == "notes"
                    and len(parts) == 5
                    and parts[3] in touched
                    and parts[4] in ("CHANGELOG.md", "VALIDATION.md", "INSTALL.md")
                ),
                "forbidden pack file: " + str(rel),
            )
    for p in sorted(items):
        mid = p.stem
        need(ID.fullmatch(mid) and mid in metrics, "unknown metric: " + mid)
        m = metrics[mid]
        v = load(p)
        schema("item.schema.json", v)
        need(
            list(v["items"]) == [mid] and v["category"] == m["category"],
            "wrapper ID/category mismatch: " + mid,
        )
        e = v["items"][mid]
        meta = load(b / "status" / p.name, 4096)
        schema("status.schema.json", meta)
        need(
            e["metric_id"] == mid == meta["metric_id"]
            and e["title_ja"] == m["name"] == meta["title_ja"]
            and e["unit"] == m["unit"] == meta["unit"],
            "master ID/name/unit mismatch: " + mid,
        )
        need(
            e["revision"] == meta["revision"] and e["content_status"] == meta["status"],
            "status/revision mismatch: " + mid,
        )
        minimum = legacy_revision(repo, mid)
        existing = repo / BASE / "items" / p.name
        if pack and existing.is_file():
            minimum = max(minimum, load(existing)["items"][mid]["revision"])
        need(e["revision"] > minimum, "revision must exceed " + str(minimum) + ": " + mid)
        need(
            valid_date(e["updated_at"]) and valid_date(e["wikipedia"]["checked_at"]), "invalid date"
        )
        w = e["wikipedia"]
        for lang in ("ja", "en"):
            if w[lang]:
                need(https(w[lang]["url"], lang + ".wikipedia.org"), "invalid Wikipedia URL")
        for k in ("summary", "scope", "difference"):
            prose(w[k])
        refs = {x["id"] for x in e["references"]}
        need(len(refs) == len(e["references"]), "duplicate reference IDs")
        for x in e["references"]:
            need(https(x["url"]) and valid_date(x["checked_at"]), "invalid reference: " + x["id"])
        for x in e["related_metrics"]:
            need(x["id"] in metrics, "unknown related metric: " + x["id"])
        for x in e["qualifications"]:
            need(x["id"] in qual, "unknown qualification ID: " + x["id"])
        a = e["article"]
        fs = a["figures"]
        check_depth(e)
        count = 0
        quiz = 0
        chars = 0
        for f in fs.values():
            rel = Path(f["path"])
            owner = f.get("shared_from", mid)
            need(rel.parts[:2] == ("figures", owner), "cross-ID figure reference: " + mid)
            if "shared_from" in f:
                need(
                    owner != mid and any(x["id"] == owner for x in e["related_metrics"]),
                    "unrelated shared figure owner: " + mid,
                )
                owner_path = b / "items" / (owner + ".json")
                if pack and not owner_path.exists():
                    owner_path = repo / BASE / "items" / owner_path.name
                owner_figures = load(owner_path)["items"][owner]["article"]["figures"]
                need(
                    any(
                        x["path"] == f["path"] and "shared_from" not in x
                        for x in owner_figures.values()
                    ),
                    "shared figure is not registered by its owner: " + f["path"],
                )
            fp = b / rel
            if pack and not fp.is_file():
                fp = repo / BASE / rel
            asset(fp)
            allowed.add(BASE / rel)
            if f.get("original_url"):
                need(
                    https(f["original_url"])
                    and all(f.get(k) for k in ("author", "license"))
                    and isinstance(f.get("modified"), bool),
                    "incomplete external image attribution",
                )
        for tab in a["sections"].values():
            for sec in tab:
                need(set(sec["refs"]) <= refs, "unknown chapter reference: " + sec["title"])
                for block in sec["blocks"]:
                    t = block["type"]
                    if t in ("text", "key"):
                        prose(block["text"])
                        chars += len(block["text"])
                    elif t == "math":
                        tex(block["latex"])
                        prose(block["note"])
                        count += 1
                    elif t == "figure":
                        need(block["id"] in fs, "missing figure ID: " + block["id"])
                    elif t == "quiz":
                        prose(block["question"])
                        prose(block["answer"])
                        quiz += 1
                    elif t == "simulation":
                        need(mid == "WX.01", "simulation only allowed for WX.01")
        if pack:
            for fp in (b / "figures" / mid).glob("*"):
                need(
                    fp.is_file() and fp.relative_to(pack) in allowed,
                    "unreferenced/invalid extra figure: " + str(fp),
                )
        results.append(
            {
                "id": mid,
                "revision": e["revision"],
                "status": meta["status"],
                "characters_text_key": chars,
                "math_blocks": count,
                "figures": len(fs),
                "quizzes": quiz,
                "references": len(refs),
            }
        )
    return results


def audit_ledger(repo):
    paths = [
        BASE.as_posix(),
        "world_backend/encyclopedia_contract",
        "world500_catalog.json",
        "world_encyclopedia_status.csv",
    ]

    def git(*args):
        return subprocess.check_output(["git", "-C", str(repo), *args], text=True).strip()

    revision = git("rev-parse", "HEAD")
    need(
        not git("status", "--porcelain", "--untracked-files=all", "--", *paths),
        "commit the encyclopedia audit inputs before recording their Git revision",
    )
    individual = check(repo)
    current_ids = {item["id"] for item in individual}
    catalog = {m["id"]: m for m in load(repo / "world500_catalog.json")["metrics"]}
    base = repo / BASE
    manifest = load(base / "manifest.json")["items"]
    need(set(manifest) <= catalog.keys(), "legacy manifest includes an unknown metric")
    legacy = []
    for metric_id, source in sorted(manifest.items()):
        if metric_id in current_ids or not source.get("file"):
            continue
        file = source["file"]
        need(Path(file).name == file, "invalid legacy article path: " + metric_id)
        entry = load(base / file)["items"][metric_id]
        need(
            entry["metric_id"] == metric_id and entry["unit"] == catalog[metric_id]["unit"],
            "legacy ID/unit mismatch: " + metric_id,
        )
        legacy.append(
            {"id": metric_id, "revision": entry["revision"], "status": entry["content_status"]}
        )
    need(
        git("rev-parse", "HEAD") == revision
        and not git("status", "--porcelain", "--untracked-files=all", "--", *paths),
        "encyclopedia audit inputs moved during the audit",
    )
    return {
        "commit": revision,
        "catalog_count": len(catalog),
        "without_content_count": len(catalog) - len(individual) - len(legacy),
        "individual": {
            "count_by_status": dict(Counter(x["status"] for x in individual)),
            "items": individual,
        },
        "legacy_only": {
            "count_by_status": dict(Counter(x["status"] for x in legacy)),
            "items": legacy,
        },
        "source_review": "not_assessed",
    }


if __name__ == "__main__":
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--repo", type=Path, required=True)
    mode = ap.add_mutually_exclusive_group()
    mode.add_argument("--pack", type=Path)
    mode.add_argument("--audit-ledger", action="store_true")
    a = ap.parse_args()
    try:
        repo = a.repo.resolve()
        data = (
            audit_ledger(repo)
            if a.audit_ledger
            else {"items": check(repo, a.pack.resolve() if a.pack else None)}
        )
        print(
            json.dumps(
                {
                    "result": "PASS",
                    **data,
                    "limitations": "Structural checks only; not scientific, source or rendering verification.",
                },
                ensure_ascii=False,
                indent=2,
            )
        )
    except Exception as e:
        print("FAIL: " + str(e), file=sys.stderr)
        sys.exit(1)
