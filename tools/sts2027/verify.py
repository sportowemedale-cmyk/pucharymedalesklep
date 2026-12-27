"""Cross-check repeated prices, page coverage, identifiers and option prices against PDF text."""

import collections
import json
from pathlib import Path

from inventory import T, nums, zl

products = json.loads(Path("catalog.json").read_text())
variants = [v for p in products for v in p["variants"]]
assert len({p["id"] for p in products}) == len(products) == 1109
assert len({v["sku"] for v in variants}) == len(variants) == 4101
assert len([v for v in variants if v["price"] is not None]) == 4030
for i in range(1, 301):
    on_page = [
        p for p in products if i - 2 in p.get("catalogPages", [p["catalogPage"]])
    ]
    if any("cena" in s[2].lower() and s[1] < 800 for s in T(i)) and i != 236:
        assert on_page, i
    tokens = [tok.strip(" *") for s in T(i) if s[1] < 800 for tok in s[2].split()]
    money = collections.Counter(zl(t) for t in tokens if nums(t))
    if 6 <= i <= 131 or 140 <= i <= 211 or 216 <= i <= 233 or 280 <= i <= 298:
        prices = collections.Counter(
            v["price"] for p in on_page for v in p["variants"] if v["price"] is not None
        )
        if i not in (46, 48, 284, 283, 282, 286, 141):
            assert not prices - money, (i, prices - money)
        assert not set(prices) - set(money), (i, set(prices) - set(money))
        for p in on_page:
            for v in p["variants"]:
                for _, price in v.get("tiers", []):
                    assert price in money, (i, price)
    if 238 <= i <= 258 or i == 277:
        for p in on_page:
            for v in p["variants"]:
                if v["price"] is not None:
                    assert v["price"] in money, (i, v["sku"], v["price"])
    if 6 <= i <= 131 or 140 <= i <= 211 or 287 <= i <= 298:
        bold = collections.Counter(
            zl(t)
            for x, y, t, s, f, z in T(i)
            if s in (7, 8, 9) and f == "BoldItalic" and nums(t) and "," in t
        )
        tiers = collections.Counter(
            price
            for p in on_page
            for v in p["variants"]
            for _, price in v.get("tiers", [])[1:]
        )
        assert not bold - prices - tiers, (i, bold - prices - tiers)
for i, n in [(44, 10), (46, 16), (236, 6), (237, 11)]:
    assert sum(i in p.get("catalogPages", [p["catalogPage"]]) for p in products) == n
print("Zweryfikowano zakres stron i ceny w tabelach źródłowych.")
