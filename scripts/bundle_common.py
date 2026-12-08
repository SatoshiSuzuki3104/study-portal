"""Shared deterministic composition of browser compatibility entrypoints."""
def compose(source, template, header, parts):
    result = (source / template).read_text(encoding="utf-8")
    for token, name in parts:
        if result.count(token) != 1:
            raise SystemExit(f"Expected one placeholder: {token}")
        result = result.replace(
            token, (source / name).read_text(encoding="utf-8").rstrip()
        )
    return header + result
