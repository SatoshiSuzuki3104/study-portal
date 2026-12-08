"""Local, offline MathJax and content checks. Chromium + playwright required."""

from pathlib import Path
import json, re, xml.etree.ElementTree as ET
from playwright.sync_api import sync_playwright

r = Path(__file__).resolve().parents[1]
b = r / "assets/world-encyclopedia"
e = json.loads((b / "WX.01.json").read_text())["items"]["WX.01"]
sections = e["article"]["sections"]
assert len(sections) == 4
fs = [x["latex"] for t in sections.values() for s in t for x in s["blocks"] if x["type"] == "math"]
assert len(fs) == 21
refs = {x["id"] for x in e["references"]}
assert len(refs) == 20
assert all(set(s["refs"]) <= refs for t in sections.values() for s in t)
for fig in e["article"]["figures"].values():
    p = b / fig["path"]
    svg = ET.parse(p).getroot()
    assert svg.tag.endswith("svg") and svg.get("viewBox")
    assert not any(x.tag.endswith("script") for x in svg.iter())
assert len(e["article"]["figures"]) == 9
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path="/usr/bin/chromium", args=["--no-sandbox"])
    page = browser.new_page()
    page.set_content('<div id="target"></div>')
    page.evaluate(
        "window.MathJax={loader:{load:[]},tex:{packages:['base','ams'],maxBuffer:8192,maxMacros:1000},svg:{fontCache:'none'},options:{enableAssistiveMml:false,enableMenu:false},startup:{typeset:false}}"
    )
    page.add_script_tag(path=str(b / "vendor/mathjax/tex-svg-full.js"))
    page.evaluate("MathJax.startup.promise")
    result = page.evaluate(
        """async fs=>{let out=[];for(let f of fs){let n=await MathJax.tex2svgPromise(f);out.push({svg:!!n.querySelector('svg'),err:n.querySelector('[data-mml-node=merror]')?.getAttribute('data-mjx-error')||null})}return out}""",
        fs
        + [
            r"\int_0^1 x^2\,\mathrm dx",
            r"\begin{pmatrix}1&2\\3&4\end{pmatrix}",
            r"\log x",
            r"\begin{cases}x+y=2\\x-y=0\end{cases}",
        ],
    )
    assert all(x["svg"] and not x["err"] for x in result), result
    browser.close()
print("PASS: 21 article equations and 4 additional syntax cases; 20 reference IDs; 9 SVG documents")
