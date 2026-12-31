#!/usr/bin/env python3
"""Ping IndexNow (Bing, DuckDuckGo, Yandex, Seznam, Naver) for all URLs in sitemap.xml."""
import json
import os
import urllib.request
import xml.etree.ElementTree as ET

KEY = "e7f4b2a91c8d30654e2a9b7c1d8f3e40"
HOST = "premfoundation.co.in"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

tree = ET.parse(os.path.join(ROOT, "sitemap.xml"))
urls = [el.text.strip() for el in tree.iter() if el.tag.endswith("loc") and el.text]

payload = {
    "host": HOST,
    "key": KEY,
    "keyLocation": f"https://{HOST}/{KEY}.txt",
    "urlList": urls,
}
req = urllib.request.Request(
    "https://api.indexnow.org/IndexNow",
    data=json.dumps(payload).encode("utf-8"),
    headers={"Content-Type": "application/json; charset=utf-8"},
    method="POST",
)
with urllib.request.urlopen(req, timeout=20) as resp:
    print(f"IndexNow HTTP {resp.status} — submitted {len(urls)} URLs")
