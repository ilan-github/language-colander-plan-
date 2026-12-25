"""Convert docs/*.md to styled HTML pages next to the markdown files.

Usage: python scripts/build_docs.py (converts every .md under docs/, including subfolders)
"""
import re
from pathlib import Path

import markdown

DOCS = Path(__file__).resolve().parent.parent / "docs"
SKIP = {"lean-canvas.md"}  # has a hand-built HTML layout, paths relative to docs/

CSS = """
  body { font-family: Georgia, "Times New Roman", serif; max-width: 900px; margin: 1.5rem auto; padding: 0 1rem; color: #222; line-height: 1.5; background: #fdfaf4; }
  h1 { margin-bottom: .2rem; }
  h2 { border-bottom: 2px solid #b8472f; padding-bottom: .2rem; margin-top: 2rem; color: #7a2a1a; }
  h3 { color: #7a2a1a; }
  a { color: #b8472f; }
  table { border-collapse: collapse; width: 100%; margin: .6rem 0; font-size: .9rem; }
  th, td { text-align: left; padding: .35rem .6rem; border-bottom: 1px solid #ddd; vertical-align: top; }
  th { color: #7a2a1a; }
  code { background: #f7efe0; padding: 0 .25rem; border-radius: 3px; }
  pre { background: #f7efe0; padding: .8rem; border-radius: 4px; overflow-x: auto; }
  pre code { background: none; padding: 0; }
  @media print { body { background: #fff; } }
"""

TEMPLATE = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<style>{css}</style>
</head>
<body>
{body}
</body>
</html>
"""


def build(md_path: Path) -> Path:
    text = md_path.read_text(encoding="utf-8")
    body = markdown.markdown(text, extensions=["tables", "fenced_code"])
    body = re.sub(r'href="([^":]+)\.md(#[^"]*)?"', r'href="\1.html\2"', body)
    match = re.search(r"^#\s+(.+)$", text, re.MULTILINE)
    title = match.group(1) if match else md_path.stem
    out = md_path.with_suffix(".html")
    out.write_text(TEMPLATE.format(title=title, css=CSS, body=body), encoding="utf-8")
    return out


if __name__ == "__main__":
    for path in sorted(DOCS.rglob("*.md")):
        if path.relative_to(DOCS).as_posix() not in SKIP:
            print("wrote", build(path).relative_to(DOCS).as_posix())
