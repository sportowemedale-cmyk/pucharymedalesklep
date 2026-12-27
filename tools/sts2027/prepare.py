import collections
import csv
import hashlib
import json
from pathlib import Path

from inventory import T, clip, images, pic, region, text

ps = json.loads(Path("rawitems.json").read_text())
byid = {}
skus = {}
for p in ps:
    i = p["catalogPage"] + 2
    if p.get("sport") == "Pożarnictwo":
        p["sport"] = "Straż pożarna"
    if p.get("sport") == "Karate /judo":
        p["sport"] = "Karate / Judo"
    if p["id"].startswith(("7243-", "7249-")) and i not in (47, 49):
        p["catalogPages"] = sorted(
            {44 if p["id"].startswith("7243") else 46, p["catalogPage"]}
        )
        if i > 145:
            p["category"] = "Puchary"
            p["subcategory"] = "Z motywem dyscypliny"
            p["name"] = p["name"].replace("Statuetka", "Puchar")
            p["description"] = (
                "Cena obejmuje tarczę z grafiką. Tabliczka jest dodatkowo płatna."
            )
    if i == 49:
        p["catalogPages"] = [47, 139]
    if i == 143:
        p["_image"] = (
            clip(2, 197, 302, 455) if p["id"] == "vl-cus" else clip(303, 197, 594, 455)
        )
    if i in (140, 141, 49):
        p["description"] += " Dwie części do samodzielnego montażu."
    if 240 <= i <= 256 and p["_image"][0] == "clip":
        _, x, y, r, b = p["_image"]
        ims = sorted(
            [
                a
                for a in images(i, 21, 34)
                if a[0] != 1551
                and x < (a[1] + a[3]) / 2 < r
                and y < (a[2] + a[4]) / 2 < b
            ],
            key=lambda a: a[1],
        )
        if len(ims) == 5:
            ims.pop(2)
        if len(ims) == 6:
            ims = [ims[k] for k in (0, 2, 4, 5)]
        if len(ims) == 4 and len(p["variants"]) == 3 and ims[-1][1] - ims[1][1] > 75:
            for v, im in zip(p["variants"], ims[1:]):
                v["_image"] = pic(im)
        if ims and ims[0][3] - ims[0][1] > 240:
            p["_image"] = pic(ims[0])
    if i == 257 and p["id"].startswith("emblemat-"):
        _, x, y, r, b = p["_image"]
        ims = [
            a
            for a in images(i, 32, 32)
            if a[0] != 1551 and x < (a[1] + a[3]) / 2 < r and y < (a[2] + a[4]) / 2 < b
        ]
        if len(ims) == 1:
            p["_image"] = pic(ims[0])
    if i == 258:
        for v in p["variants"]:
            _, x, y, r, b = v["_image"]
            ims = [
                a
                for a in images(i, 22, 10)
                if a[0] != 1551
                and x < (a[1] + a[3]) / 2 < r
                and y < (a[2] + a[4]) / 2 < b
            ]
            if len(ims) == 1:
                v["_image"] = pic(ims[0])
        p["_image"] = p["variants"][0]["_image"]
    if i == 134 or i in [260, 266, 268, 272]:
        nextGroup = {134: 140, 260: 266, 266: 268, 268: 272, 272: 276}[i]
        p["catalogPages"] = list(range(i - 2, nextGroup - 2))
    if i == 277:
        _, x, y, r, b = p["_image"]
        ims = [
            a
            for a in images(i, 30, 30)
            if a[0] != 1551 and x < (a[1] + a[3]) / 2 < r and y < (a[2] + a[4]) / 2 < b
        ]
        if len(ims) == 1:
            p["_image"] = pic(ims[0])
        p["catalogPages"] = [274, 275]
    if 216 <= i <= 231 and p["subcategory"] == "Szklane":
        first = p["variants"][0]
        if "NEW 2027" in text(T(i)):
            im = next(a for a in images(i, 0, 0) if p["_image"][1] == a[0])
            if any("NEW" in w[2] for w in region(i, 0, im[2] - 10, 600, im[4] + 10)):
                p["isNew"] = True
    if i == 231 and p["subcategory"] == "Plastikowe":
        for v in p["variants"]:
            v["specs"]["Emblemat"] = {
                "PS150/BL/G": "50 / 41 / 25 mm",
                "PS130/BL/G": "41 / 25 mm",
                "PS110/BL/G": "25 mm",
            }.get(v["sku"], "50 mm")
    if i == 257 and p["id"].startswith("emblemat-"):
        motif = p["variants"][0]["specs"]["Wzór"]
        if motif.endswith(("/G", "/S", "/B")):
            for v in p["variants"]:
                v["specs"]["Kolor"] = {"G": "złoty", "S": "srebrny", "B": "brązowy"}[
                    motif[-1]
                ]
    if p["id"] == "9311-g":
        p["id"] = "9311"
    if p["id"] in byid:
        old = byid[p["id"]]
        old["catalogPages"] = sorted(
            set(old.get("catalogPages", [old["catalogPage"]]) + [p["catalogPage"]])
        )
        if not old.get("sport") and p.get("sport"):
            old["sport"] = p["sport"]
        if old["category"] != p["category"]:
            old["alsoIn"] = [p["category"]]
        if p["_image"] != old["_image"]:
            old["_second"] = p["_image"]
    else:
        old = byid[p["id"]] = p
    for v in p["variants"]:
        if v["sku"] in skus:
            assert skus[v["sku"]]["price"] == v["price"]
            continue
        skus[v["sku"]] = v
        if old != p:
            old["variants"].append(v)
res = []
refs = {}
for p in byid.values():

    def url(im, page=p["catalogPage"] + 2):
        ref = [page] + im[1:] if im[0] == "clip" else im
        key = hashlib.sha1(str(ref).encode()).hexdigest()[:12] + ".webp"
        refs[key] = ref
        return "/sts27/" + key

    main = url(p.pop("_image"))
    second = url(p.pop("_second")) if "_second" in p else None
    for v in p["variants"]:
        v["image"] = url(v.pop("_image")) if "_image" in v else main
        if v["image"] != main and (p["category"] == "Medale"):
            v["images"] = [v["image"], main]
        elif second:
            v["images"] = [v["image"], second]
        if v["price"] is None and not v["sku"].startswith("CUSTOM-"):
            v["availability"] = "Cena telefoniczna"
    res.append(p)
assert len(skus) == sum(len(p["variants"]) for p in res)
assert all(len(p["catalogPages"]) > 1 for p in res if "catalogPages" in p)
print(
    "catalog",
    len(res),
    len(skus),
    len(refs),
    len([v for v in skus.values() if v["price"] is not None]),
)
print(collections.Counter(p["category"] for p in res))
Path("photos.json").write_text(json.dumps(refs))
Path("catalog.json").write_text(
    json.dumps(res, separators=(",", ":"), ensure_ascii=False)
)
with open("Katalog-STS-2027.csv", "w", encoding="utf-8-sig", newline="") as f:
    w = csv.writer(f, delimiter=";")
    w.writerow(
        [
            "Dział",
            "Nazwa",
            "Symbol w katalogu",
            "Identyfikator wariantu w sklepie",
            "Opcja",
            "Cena jednostkowa PLN",
            "Minimum",
            "Wielokrotność",
            "Ceny ilościowe PLN",
            "Strony katalogu",
            "Adres w sklepie",
        ]
    )
    from urllib.parse import quote

    def amount(n):
        return f"{n / 100:.2f}".replace(".", ",")

    for p in res:
        for v in p["variants"]:
            w.writerow(
                [
                    p["category"],
                    p["name"],
                    v.get("symbol", v["sku"]),
                    v["sku"],
                    v["label"],
                    amount(v["price"])
                    if v["price"] is not None
                    else v.get("availability", "Wycena indywidualna"),
                    v.get("minQty", 1),
                    v.get("qtyStep", 1),
                    " / ".join(
                        "od " + str(q) + " szt. po " + amount(n)
                        for q, n in v.get("tiers", [])
                    ),
                    ", ".join(map(str, p.get("catalogPages", [p["catalogPage"]]))),
                    "https://pucharymedalesklep.vercel.app/produkt/"
                    + p["id"]
                    + "?sku="
                    + quote(v["sku"], safe=""),
                ]
            )
