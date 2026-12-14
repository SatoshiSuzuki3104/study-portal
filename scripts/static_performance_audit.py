"""Read-only static asset and precache inventory from an immutable Git commit."""

import argparse
from collections import Counter
import json
from pathlib import Path
import re
import subprocess
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def blob_sizes(raw):
    result = {}
    for record in raw.decode("utf-8").split("\0"):
        if not record:
            continue
        metadata, path = record.split("\t", 1)
        mode, kind, _sha, size = metadata.split()
        if kind == "blob" and mode in ("100644", "100755"):
            result[path] = int(size)
    return result


def precache_paths(source):
    entry = re.search(r"^const ENTRY = '([^']+)';$", source, re.M)
    assets = re.search(r"^const ASSETS = \[(.*?)\];$", source, re.M | re.S)
    if entry is None or assets is None:
        raise ValueError("Unsupported service-worker precache declaration")
    result = []
    urls = set()
    for token in assets.group(1).split(","):
        token = token.strip()
        if not token:
            continue
        if token == "ENTRY":
            url = entry.group(1)
        elif re.fullmatch(r"'[^'\\]+'", token):
            url = token[1:-1]
        else:
            raise ValueError("Unsupported precache expression: " + token)
        parsed = urlsplit(url)
        path = unquote(parsed.path.removeprefix("./"))
        if (
            not url.startswith("./")
            or parsed.scheme
            or parsed.netloc
            or parsed.fragment
            or not path
            or any(part in ("", ".", "..") for part in path.split("/"))
            or "\\" in path
            or url in urls
        ):
            raise ValueError("Invalid or duplicate precache URL: " + url)
        urls.add(url)
        result.append((url, path))
    if not result:
        raise ValueError("Empty precache declaration")
    return result


def inventory(sizes, source):
    precache = []
    for url, path in precache_paths(source):
        if path not in sizes:
            raise ValueError("Precache target missing from tracked files: " + path)
        precache.append({"url": url, "path": path, "bytes": sizes[path]})
    groups = Counter()
    for path, size in sizes.items():
        if path.startswith("assets/world-icons/"):
            group = "world_icons"
        elif path.startswith("assets/world-encyclopedia/items/"):
            group = "encyclopedia_items"
        else:
            group = "other"
        groups[group] += size
    return {
        "tracked_file_count": len(sizes),
        "tracked_bytes": sum(sizes.values()),
        "workflow_count": sum(
            bool(re.fullmatch(r"\.github/workflows/[^/]+\.ya?ml", path)) for path in sizes
        ),
        "group_bytes": dict(sorted(groups.items())),
        "precache_entry_count": len(precache),
        "precache_bytes": sum(item["bytes"] for item in precache),
        "precache": precache,
        "largest_files": [
            {"path": path, "bytes": size}
            for path, size in sorted(sizes.items(), key=lambda item: (-item[1], item[0]))[:20]
        ],
    }


def snapshot(ref):
    sha = git("rev-parse", "--verify", "--end-of-options", ref + "^{commit}").decode().strip()
    sizes = blob_sizes(git("ls-tree", "-r", "-l", "-z", sha))
    source = git("show", sha + ":sw.js").decode("utf-8")
    return {
        "commit": sha,
        "scope": "Uncompressed tracked bytes and declared precache; not network or runtime memory.",
        **inventory(sizes, source),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--ref", default="HEAD")
    args = parser.parse_args()
    print(json.dumps(snapshot(args.ref), ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
