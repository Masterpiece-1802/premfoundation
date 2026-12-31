#!/usr/bin/env python3
"""Prem Foundation CI Integrity Suite — JS syntax, HTML balance, assets, SEO, JSON-LD, i18n, filters."""
import glob
import json
import os
import re
import subprocess
import sys
import xml.etree.ElementTree as ET
from collections import Counter
from html.parser import HTMLParser

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}
ERRORS = []


class TagChecker(HTMLParser):
    def __init__(self):
        super().__init__()
        self.stack = []
        self.errs = []

    def handle_starttag(self, tag, attrs):
        t = tag.lower()
        if t not in VOID:
            self.stack.append((t, self.getpos()[0]))

    def handle_endtag(self, tag):
        t = tag.lower()
        if t in VOID:
            return
        if self.stack and self.stack[-1][0] == t:
            self.stack.pop()
        else:
            idx = next((i for i in range(len(self.stack) - 1, -1, -1) if self.stack[i][0] == t), None)
            if idx is None:
                self.errs.append(f"Unexpected </{t}> line {self.getpos()[0]}")
            else:
                self.errs.append(f"Unclosed {self.stack[idx+1:]} before </{t}> line {self.getpos()[0]}")
                self.stack = self.stack[:idx]


def main():
    html_files = sorted(
        f for f in glob.glob(os.path.join(ROOT, "*.html"))
        if os.path.basename(f) != "googleb31ea3b1d9a7de81.html"
    )
    site_pages = [f for f in html_files if os.path.basename(f) != "404.html"]

    # 1. JS syntax check (js/ and functions/)
    js_files = sorted(
        glob.glob(os.path.join(ROOT, "js", "*.js"))
        + glob.glob(os.path.join(ROOT, "functions", "**", "*.js"), recursive=True)
        + [os.path.join(ROOT, "sw.js")]
    )
    for jf in js_files:
        if not os.path.exists(jf):
            continue
        r = subprocess.run(["node", "--check", jf], capture_output=True, text=True)
        if r.returncode != 0:
            ERRORS.append(f"JS syntax error in {os.path.relpath(jf, ROOT)}: {r.stderr.strip()}")
    print(f"[OK] JS syntax checked: {len(js_files)} files")

    # 2. HTML balance, escaped meta quotes, missing assets (case-sensitive), JSON-LD validity
    i18n_keys = set()
    for hp in html_files:
        fn = os.path.basename(hp)
        txt = open(hp, encoding="utf-8").read()

        # Tag balance
        c = TagChecker()
        c.feed(txt)
        if c.stack:
            c.errs.append(f"Unclosed at EOF: {c.stack}")
        for e in c.errs:
            ERRORS.append(f"HTML balance {fn}: {e}")

        # No escaped quotes in <meta>
        if re.search(r'<meta[^>]*\\"', txt):
            ERRORS.append(f"Escaped quote in <meta> tag in {fn}")

        # No hardcoded admin PIN leaked in public HTML/JS
        if "101080" in txt:
            ERRORS.append(f"Hardcoded admin PIN found in {fn}")

        # Case-sensitive local path existence
        for m in re.finditer(r'(?:src|href|poster|data-doc-preview|data-lb-src)="(/[a-zA-Z0-9_.\-/%\u0900-\u097F]+)"', txt):
            rel = m.group(1).split("?")[0].split("#")[0].lstrip("/")
            if not rel or rel.startswith("api/"):
                continue
            if not any(rel.startswith(p) for p in ("images/", "videos/", "documents/", "certificates/", "css/", "js/", "fonts/", "data/")):
                continue
            full = os.path.join(ROOT, rel)
            if not os.path.exists(full):
                ERRORS.append(f"Missing asset in {fn}: /{rel}")
                continue
            cur = ROOT
            for part in rel.split("/"):
                if part not in os.listdir(cur):
                    ERRORS.append(f"Case mismatch in {fn}: /{rel} (segment '{part}')")
                    break
                cur = os.path.join(cur, part)

        # JSON-LD syntax
        for lm in re.finditer(r'<script type="application/ld\+json">(.*?)</script>', txt, re.S):
            try:
                json.loads(lm.group(1))
            except Exception as exc:
                ERRORS.append(f"Invalid JSON-LD in {fn}: {exc}")

        if fn != "404.html":
            for m in re.finditer(r'data-i18n(?:-[a-z]+)?="([^"]+)"', txt):
                i18n_keys.add(m.group(1))
    print(f"[OK] HTML/assets/JSON-LD checked: {len(html_files)} pages")

    # 3. No hardcoded PIN in js/
    for jf in glob.glob(os.path.join(ROOT, "js", "*.js")):
        if "101080" in open(jf, encoding="utf-8").read():
            ERRORS.append(f"Hardcoded admin PIN found in {os.path.relpath(jf, ROOT)}")

    # 4. XML sitemap + JSON data validity + new required assets
    for jf in ("manifest.webmanifest", "images/site.webmanifest", "data/doc-previews.json", "data/search-index.json"):
        p = os.path.join(ROOT, jf)
        if not os.path.exists(p):
            ERRORS.append(f"Missing required file: {jf}")
        else:
            try:
                json.load(open(p, encoding="utf-8"))
            except Exception as exc:
                ERRORS.append(f"Invalid JSON in {jf}: {exc}")
    for rf in ("llms.txt", "admin.html", "js/admin.js", "js/search.js", "js/share.js", "css/fa.min.css", "functions/api/admin/inquiries.js", "workers/mailer/index.js"):
        if not os.path.exists(os.path.join(ROOT, rf)):
            ERRORS.append(f"Missing required file: {rf}")
    # Verify zero leftover Firebase references on migrated pages/scripts
    for nf in ("index.html", "updates.html", "js/updates.js", "js/index.js"):
        if "firebase" in open(os.path.join(ROOT, nf), encoding="utf-8").read().lower():
            ERRORS.append(f"Leftover Firebase reference found in {nf}")
    # Verify zero leftover external Font Awesome or Bootstrap CSS CDN references
    for hp in html_files:
        fn = os.path.basename(hp)
        htxt = open(hp, encoding="utf-8").read()
        if "cdnjs.cloudflare.com/ajax/libs/font-awesome" in htxt:
            ERRORS.append(f"External cdnjs Font Awesome still linked in {fn}")
        if "cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" in htxt:
            ERRORS.append(f"External jsDelivr Bootstrap CSS still linked in {fn}")
    try:
        tree = ET.fromstring(open(os.path.join(ROOT, "sitemap.xml"), "rb").read())
        locs = [el.text for el in tree.iter() if el.tag.endswith("loc")]
        print(f"[OK] sitemap.xml valid: {len(locs)} URLs")
    except Exception as exc:
        ERRORS.append(f"Invalid sitemap.xml: {exc}")

    # 5. i18n HI/MR completeness
    node_script = r"""
const fs = require('fs'), vm = require('vm');
const root = process.argv[1];
const sandbox = {
  document: {
    documentElement: { lang: 'en', setAttribute() {}, classList: { add(){}, remove(){}, contains(){ return false; } } },
    querySelectorAll() { return []; }, querySelector() { return null; }, getElementById() { return null; },
    addEventListener() {}, dispatchEvent() {}, readyState: 'loading',
    head: { appendChild() {} },
    body: { classList: { add(){}, remove(){}, contains(){ return false; } }, setAttribute(){} },
    createElement() { return { style: {}, classList: { add(){} }, setAttribute(){}, appendChild(){} }; }
  },
  localStorage: { getItem() { return null; }, setItem() {} },
  navigator: { language: 'en' }, location: { search: '', pathname: '/', hash: '', protocol: 'https:', hostname: 'premfoundation.co.in' },
  console, setTimeout, clearTimeout, addEventListener() {}, dispatchEvent() {},
  CustomEvent: function(t,o){ this.type=t; this.detail=o&&o.detail; },
  MutationObserver: function(){ this.observe=function(){}; this.disconnect=function(){}; },
  Event: function(t){ this.type=t; },
  Promise
};
sandbox.window = sandbox; sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(root + '/js/i18n.js', 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(root + '/js/i18n-pages.js', 'utf8'), sandbox);
console.log(JSON.stringify({ hi: Object.keys(sandbox.PF_I18N.hi), mr: Object.keys(sandbox.PF_I18N.mr) }));
"""
    r = subprocess.run(["node", "-e", node_script, ROOT], capture_output=True, text=True)
    if r.returncode != 0:
        ERRORS.append(f"i18n check failed: {r.stderr.strip()}")
    else:
        d = json.loads(r.stdout.strip().splitlines()[-1])
        hi_k, mr_k = set(d["hi"]), set(d["mr"])
        miss_hi = sorted(k for k in i18n_keys if k not in hi_k)
        miss_mr = sorted(k for k in i18n_keys if k not in mr_k)
        if miss_hi:
            ERRORS.append(f"Missing HI i18n keys ({len(miss_hi)}): {miss_hi[:10]}")
        if miss_mr:
            ERRORS.append(f"Missing MR i18n keys ({len(miss_mr)}): {miss_mr[:10]}")
        print(f"[OK] i18n checked: HTML={len(i18n_keys)}, HI={len(hi_k)}, MR={len(mr_k)}")

    # 6. projects.html filter pill counts match actual cards
    proj = open(os.path.join(ROOT, "projects.html"), encoding="utf-8").read()
    cards = re.findall(r'data-project-cats="([^"]*)"', proj)
    cat_c = Counter()
    for c in cards:
        for pt in c.split():
            cat_c[pt.lower()] += 1
    cat_c["all"] = len(cards)
    for m in re.finditer(r'data-proj-filter="([^"]+)"[^>]*>.*?class="pf-filter-count">(\d+)</span>', proj, re.S):
        flt, shown = m.group(1).lower(), int(m.group(2))
        if cat_c.get(flt, 0) != shown:
            ERRORS.append(f"projects.html pill '{flt}' shows {shown}, actual {cat_c.get(flt, 0)}")
    print(f"[OK] projects.html filters verified: {len(cards)} cards")

    if ERRORS:
        print("\nFAILURES:")
        for e in ERRORS:
            print("  -", e)
        sys.exit(1)
    print("\nALL CHECKS PASSED (0 errors)!")


if __name__ == "__main__":
    main()
