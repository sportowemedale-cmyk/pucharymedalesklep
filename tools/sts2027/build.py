import collections
import json
import re
from pathlib import Path

from inventory import (
    T,
    add,
    cap,
    center,
    clip,
    images,
    items,
    nums,
    pic,
    region,
    size,
    tables,
    text,
    zl,
)

motifs = {
    "BAS": "Koszykówka",
    "FIR": "Straż pożarna",
    "CHE": "Szachy",
    "FIS": "Wędkarstwo",
    "KAR": "Karate",
    "RUN": "Biegi",
    "TEN": "Tenis",
    "SWI": "Pływanie",
    "SOC": "Piłka nożna",
    "VOL": "Siatkówka",
    "HAN": "Piłka ręczna",
    "TAB": "Tenis stołowy",
    "PIK": "Wędkarstwo",
    "PIKE": "Wędkarstwo",
    "CARP": "Wędkarstwo",
    "MUS": "Muzyka",
}
colors = {
    "G": "złoty",
    "S": "srebrny",
    "B": "brązowy",
    "WH": "biały",
    "BK": "czarny",
    "BL": "niebieski",
    "R": "czerwony",
    "GN": "zielony",
    "W": "biały",
    "Y": "żółty",
    "OR": "pomarańczowy",
    "PK": "różowy",
    "PUR": "fioletowy",
    "RD": "czerwony",
}


def groupkey(item):
    return (round(item[1] / 20), item[0])


def imagebyid(i, ref):
    return pic(next(img for img in images(i, 0, 0) if img[0] == ref))


def code(t):
    return t.replace(" ", "").replace("…", "...").strip()


def mi(s):
    return re.sub(r"\s*/\s*", " / ", s)


for i in [*range(6, 132), *range(144, 212)]:
    if i in (46, 47, 48, 49):
        continue
    tabs = sorted(tables(i), key=groupkey)
    if not tabs:
        continue
    if i == 15:
        tabs.reverse()
    if i <= 131:
        ims = sorted(images(i, 199, 155), key=lambda a: (round(a[2] / 17), a[1]))
        if i == 79:
            ims = ims[:1]
        assert len(ims) == len(tabs)
    for j, (l, y, r, d, lid, lines) in enumerate(tabs):
        rows = []
        sport = None
        new = False
        if i <= 131:
            raw_sku = lines[0][0][2]
            ident = (
                raw_sku.replace("A-N", "-N")
                if i == 8
                else re.sub("[-/]?[A-L]$", "", raw_sku)
            )
            a, x0, y0, x1, y1, *_ = ims[j]
            photo = pic(ims[j])
            nearby = region(i, x0 - 4, y0 - 2, x1 + 5, y1 + 4)
            new = any("NEW" in v[2] for v in nearby)
            # Photograph placed alongside this table in print.
            last = lines[-1][-1][1]
            extra = text(region(i, l - 17, last + 6, r + 30, last + 34))
            mat = next(
                (
                    mi(a)
                    for a in extra
                    if re.search("metal|plastik|marmur|drewno|odlew", a, re.IGNORECASE)
                ),
                "",
            )
            emb = next((a.split(" ", 1)[-1] for a in extra if "emblemat" in a), "")
            sport = (
                motifs.get(re.sub(r"\d", "", ident.split("/")[-1]))
                if "/" in ident
                else None
            )
            cat = "Puchary"
            sub = (
                "Z motywem dyscypliny"
                if sport
                else "Metalowe"
                if "metal" in mat
                else "Plastikowe"
                if "plastik" in mat
                else "Sportowe"
            )
            name = ("Puchar" if not sport else "Puchar · " + sport) + " " + ident
            if i == 40:
                name = "Puchar z przykrywką " + ident
            desc = (
                "Cena nie obejmuje tabliczki ani emblematu."
                if i != 25 or j != 1
                else "Figurki plastikowe ze zdjęcia w cenie. Miejsce na dodatkową figurkę w podstawie."
            )
        else:
            if i >= 147:
                col = int(r > 300)
                idx = round((y - 224) / 255)
                left = (28 if i % 2 else 14) + col * 281
                top = 30 + idx * 255.3
                a = region(i, left, top, left + 275, top + 77)
                sport = next(
                    (
                        cap(t)
                        for x1, y1, t, s, f, b in a
                        if s == 10 and f == "BoldItalic"
                    ),
                    None,
                )
                ident = "".join(
                    code(t)
                    for x1, y1, t, s, f, b in a
                    if f == "BlackItalic" and s >= 10
                )
                if not ident or not sport:
                    print("NO INFO", i, j, ident, sport, text(a))
                    ident = ident or lines[0][0][2]
                    sport = sport or "Uniwersalne"
                mat = mi(
                    " ".join(
                        t for x1, y1, t, s, f, b in a if f == "Regular" and 6 < s <= 10
                    )
                )
                new = any("NEW" in v[2] for v in a)
                ims = [
                    v
                    for v in images(i, 23, 55)
                    if left <= (v[1] + v[3]) / 2 < left + 274
                    and top <= (v[2] + v[4]) / 2 < top + 250
                ]
                if not ims:
                    print("no photo", i, j)
                else:
                    photo = pic(max(ims, key=lambda a: (a[3] - a[1]) * (a[4] - a[2])))
            else:
                ident = lines[0][0][2]
                sport = next(
                    motifs[key] for key in ["SOC", "VOL", "BAS"] if key in ident
                )
                mat = "2 × metal 2 mm / marmur / odlew"
                new = True
                photo = imagebyid(
                    i, 11164 if i == 144 else [11132, 11134, 11133, 11135][j]
                )
            cat = "Statuetki"
            sub = (
                "Odlewane"
                if mat == "odlew"
                else "Szklane"
                if "szkło" in mat
                else "Metalowe"
                if "metal" in mat
                else "Plastikowe"
                if "plastik" in mat
                else "Tematyczne"
            )
            name = (
                ("Statuetka · " + sport if sport != "Uniwersalne" else "Statuetka")
                + " "
                + ident
            )
            if sport == "Uniwersalne":
                sport = None
            desc = "Cena nie obejmuje tabliczki ani emblematu."
            emb = ""
        for cells in lines:
            vals = text(cells)
            if i > 146 and len(vals) == 4 and vals[1] in ("/BK", "BK"):
                vals = [vals[0] + vals[1], *vals[2:]]
            assert len(vals) == 3 + d + lid, (i, vals)
            sku, h, price = code(vals[0]), vals[1].replace(" ", ""), vals[2 + int(d)]
            wide = any(t[2] == "szerokość" for t in region(i, l, y - 6, r, y + 6))
            sp = size(
                h if "x" not in h else "", vals[2] if d and not wide else "", mat, emb
            )
            if wide:
                sp["Szerokość [cm]"] = vals[2]
            if "x" in h:
                sp["Wymiary [cm]"] = h
            colour = (
                colors.get(sku[-1])
                if not (
                    sku.endswith(("-B", "/B"))
                    and any(code(c[0][2]) == sku[:-1] + "A" for c in lines)
                )
                and sku[-2:] in ["-G", "-S", "-B", "/G", "/S", "/B"]
                else None
            )
            if colour:
                sp["Kolor"] = colour
            label = h + " cm" + (" · " + colour if colour else "")
            if i == 40:
                sp["Przykrywka"] = "w zestawie"
            if lid:
                rows.append(
                    (
                        sku,
                        label + " · bez przykrywki",
                        price,
                        {**sp, "Przykrywka": "bez przykrywki"},
                    )
                )
                rows.append(
                    (
                        sku + "-K",
                        label + " · z przykrywką",
                        vals[-1],
                        {**sp, "Przykrywka": "w zestawie"},
                        {"symbol": sku},
                    )
                )
            else:
                rows.append((sku, label, price, sp))
        p = add(
            i,
            cat,
            ident,
            name.replace("...", ""),
            sub,
            photo,
            rows,
            sport=sport,
            desc=desc,
            new=new,
        )
        if ident == "RE021":
            for place, v in enumerate(p["variants"], 1):
                v["label"] = str(place) + ". miejsce · 10 cm"
                v["_image"] = imagebyid(i, 6082 - place)
        if i < 132 and len(tabs) == 2 and tabs[0][1] > 500 and tabs[1][1] > 500:
            sm = [
                img
                for img in images(i, 25, 70)
                if img[2] > 500
                and 180 < img[1] < 380
                and img[3] - img[1] < 108
                and int(img[1] > 300) == j
            ]
            if len(sm) == 1:
                p["_second"] = pic(sm[0])

print(
    "totals",
    len(items),
    sum(len(p["variants"]) for p in items),
    collections.Counter(
        p["category"]
        for p in items
        if "Materiał produktu" not in p["variants"][0]["specs"]
    ),
)

# Custom series
for i, key, title, cat, ref, pattern in [
    (47, "7243-cus", "Puchar Simply Custom 7243", "Puchary", 13098, "7243-"),
    (49, "7249-cus", "Puchar Disc Custom 7249", "Puchary", 13028, "7249/"),
    (140, "9297-cus", "Statuetka Crest Custom 9297", "Statuetki", 11250, "9297/"),
    (141, "wing-wm-cus", "Statuetka Wing Custom", "Statuetki", 11224, "WING-WM/"),
    (142, "cpx", "Trofeum Connect+ Plexi", "Trofea", 11210, "CPX"),
    (143, "vl-cus", "Trofeum V-Line Custom", "Trofea", 11187, "VL-"),
    (143, "ag1-12-cus", "Trofeum Amber Custom", "Trofea", 11187, "AG1-12/"),
]:
    rows = []
    for x, y, t, s, f, r in T(i):
        sku = code(t)
        if not sku.startswith(pattern) or y < 525 or "CUSTOM" in sku or "..." in sku:
            continue
        ar = sorted(region(i, r, y - 3, x + 282, y + 3), key=lambda a: a[0])
        ns = [
            t.strip("*")
            for tok in text(ar)
            for t in tok.split()
            if nums(t.strip("*")) or re.fullmatch(r"\d+x\d+", t)
        ]
        if i == 142:
            dim, h, g, price = ns[:4]
            m = "plexi / " + ("marmur" if "M" in sku else "plastik")
            opts = {"minQty": 10}
            sp = {**size(h, "", m), "Maks. wymiary plexi [cm]": dim, "Grubość [cm]": g}
            label = h + " cm · " + m
        else:
            n = 4 if i == 143 else 3
            h = ns[0]
            prices = ns[2:6] if i == 143 else ns[1:4]
            assert len(prices) == n, (i, sku, ns)
            price = prices[0]
            opts = {"tiers": [[a, zl(b)] for a, b in zip([1, 10, 25, 50], prices)]}
            sp = size(h, "", "szkło / marmur" if i == 143 else "plastik / marmur")
            if i == 143:
                sp["Grubość [cm]"] = ns[1]
            label = h + " cm"
        rows.append((sku, label, price, sp, opts))
    print("Custom", i, [(v[0], v[2], v[4].get("tiers")) for v in rows][:1], len(rows))
    add(
        i,
        cat,
        key,
        title,
        "Na zamówienie",
        imagebyid(i, ref),
        rows,
        desc="Projekt 84,90 zł"
        + (" (gratis powyżej 100 szt.)" if i in (142, 143) else "")
        + ". Zmiana imion lub nazw "
        + ("2,50" if i == 142 else "6,20")
        + " zł/szt. Cena nie obejmuje tabliczki. Realizacja w 5 dni roboczych od zatwierdzenia projektu."
        + (" Minimum 10 szt. jednego wzoru." if i == 142 else ""),
    )
# Glass trophy price matrices
styles = [
    ("", "Bez zdobienia"),
    ("GR", "Grawer"),
    ("GF", "Grawer z farbą"),
    ("UV", "Nadruk"),
    ("UVGF", "Nadruk, grawer i farba"),
]


def glassrows(sku, spec, prices, n=0):
    chosen = (
        styles
        if len(prices) == 5
        else [styles[0], styles[2]]
        if len(prices) == 2
        else styles[: len(prices)]
    )
    return [
        (
            sku + ("-" + suffix if suffix else ""),
            (spec.get("Wymiary [cm]", "") + " cm · " if n else "") + label,
            amt,
            {**spec, "Wykończenie": label},
            {"symbol": sku},
        )
        for (suffix, label), amt in zip(chosen, prices)
    ]


for i in range(216, 232):
    for j, (x, y, t, *_) in enumerate(
        t for t in T(i) if t[2] in ("Symbol produktu", "Symbol")
    ):
        if i == 231 and j > 0:
            continue
        im = next(v for v in images(i, 235, 150) if abs(v[2] - 19 - 261 * j) < 10)
        side = [s for s in region(i, x + 44, y - 7, x + 200, y + 199) if s[0] >= x + 42]
        syms = (
            " ".join(s[2] for s in side if s[1] < y + 10).replace("GS ", "GS").split()
        )
        if i == 227:
            syms = ["GS" + a.replace("GS", "") for a in syms[-3:]]
        if syms[0] == "KR":
            syms = ["KR" + a for a in syms[-6:]]
        m = len(syms)
        dim = " ".join(s[2] for s in side if y + 10 < s[1] < y + 35).split()
        if syms[0] == "KR2020":
            dim = [a[2:4] + "×" + str(int(a[2:4]) - 1) + ",5" for a in syms]
        thick = " ".join(s[2] for s in side if y + 37 < s[1] < y + 51).split()
        if m == 1:
            thick = [" ".join(thick)]
        amounts = [
            w
            for s in side
            if y + 55 < s[1] < y + 170
            for w in s[2].split()
            if nums(w) and "," in w
        ]
        assert (
            m == len(dim) == len(thick)
            and len(amounts) % m == 0
            and len(amounts) // m in [2, 3, 5]
        ), (i, j, syms, dim, thick, amounts)
        rows = []
        cases = [w.strip("()") for a in side for w in a[2].split() if "H28" in w]
        for k, sku in enumerate(syms):
            sp = {
                "Materiał produktu": "szkło",
                "Wymiary [cm]": dim[k],
                "Grubość [cm]": thick[k],
                "Etui": "w cenie"
                if "gratis" in text(side)
                else ("opcjonalne " + cases[k] if k < len(cases) else "opcjonalne"),
            }
            rows.extend(glassrows(sku, sp, amounts[k::m], m > 1))
        ident = syms[0] if m == 1 else syms[0] + "-" + syms[-1]
        add(
            i,
            "Trofea",
            ident,
            "Trofeum szklane " + (syms[0] if m == 1 else syms[0] + " – " + syms[-1]),
            "Szklane",
            pic(im),
            rows,
            desc="Projekt graficzny 84,90 zł. Grawer na etui 22,00 zł. Cena graweru z farbą obejmuje jeden kolor, kolejny kosztuje 7,00 zł. Nadruk obejmuje jedną płaszczyznę, kolejna kosztuje 49,00 zł.",
        )
for i, ref, model, mat, h, prices in [
    (
        231,
        5196,
        ["50163/T-G", "50162/T-G", "50161/T-G"],
        "plastik",
        [14, 13, 12],
        ["14,3", "11,0", "9,5"],
    ),
    (
        231,
        5197,
        ["PS150/BL/G", "PS130/BL/G", "PS110/BL/G"],
        "plastik",
        [15, 13, 10],
        ["13,8", "9,1", "7,2"],
    ),
    (
        232,
        5175,
        ["TROF1C-A/GR", "TROF1C-B/GR", "TROF1C-C/GR"],
        "MDF / metal",
        [23, 20, 18],
        ["97,7", "92,0", "88,1"],
    ),
    (
        232,
        5176,
        ["TROF1A", "TROF1B", "TROF1C"],
        "MDF",
        [23, 20, 18],
        ["63,3", "60,0", "57,2"],
    ),
]:
    add(
        i,
        "Trofea",
        model[0],
        "Trofeum "
        + model[0].replace("50163", "5016").replace("PS150", "PS1").replace("-A", ""),
        "Plastikowe" if i == 231 else "MDF",
        imagebyid(i, ref),
        [
            (a, str(b) + " cm", c, size(str(b), "", mat))
            for a, b, c in zip(model, h, prices)
        ],
        desc="Cena bez tabliczki i emblematu."
        if i == 231
        else ("Z nadrukiem na blaszce." if ref == 5175 else "Cena bez zdobienia."),
    )
add(
    233,
    "Akcesoria",
    "h28-bk",
    "Etui z pianką do trofeów",
    "Etui",
    imagebyid(233, 5151),
    [
        (sku, dim + " cm", price, {"Wymiary [cm]": dim, "Kolor": "czarny"})
        for sku, dim, price in [
            ("H283/BK", "31 × 39", "105"),
            ("H282/BK", "21 × 30", "76,9"),
            ("H281/BK", "25 × 25", "73,5"),
        ]
    ],
)
# Medals
sports = {
    248: ["Agility"] + ["Biegi"] * 6 + ["Gokart"],
    249: [
        "Karate",
        "Karate",
        "Karnawał",
        "Kolarstwo",
        "Koszykówka",
        "Koszykówka",
        "Koszykówka",
        "Kręgle",
    ],
    250: ["Lekkoatletyka", "Lekkoatletyka", "Łucznictwo"] + ["Piłka nożna"] * 5,
    251: ["Piłka nożna"] * 8,
    252: ["Piłka nożna"] * 3 + ["Piłka ręczna"] * 4 + ["Pływanie"],
    253: ["Pływanie"] * 4 + ["Straż pożarna"] * 2 + ["Siatkówka"] * 2,
    254: [
        "Siatkówka",
        "Siatkówka",
        "Siatkówka",
        "Siatkówka",
        "Strzelectwo",
        "Szachy",
        "Szachy",
        "Szachy",
    ],
    255: [
        "Szachy",
        "Taniec",
        "Tenis stołowy",
        "Tenis stołowy",
        "Wędkarstwo",
        "Wędkarstwo",
        "Zapasy",
        "Zima",
    ],
    256: ["Zjazd narciarski"],
}
for i in range(240, 257):
    for k in range(8 if i < 256 else 1):
        left = (28 if i % 2 else 14) + 278 * (k % 2) if i < 256 else 161
        top = 32 + 193.3 * (k // 2)
        cell = region(i, left, top - 5, left + 275, top + 180)
        syms = [
            w for s in cell if abs(s[1] - top) < 5 for w in s[2].split() if "/" in w
        ]
        assert len(syms) in (1, 3), (i, k, text(cell))
        ident = syms[0].split("/")[0]
        syms = [ident + t if t.startswith("/") else t for t in syms]
        assert all(t.split("/")[0] == ident for t in syms), (i, k, syms)
        sport = sports[i][k] if i in sports else None
        vals = [
            s[2] for s in cell if abs(s[1] - top - 169) < 4 and center(s) < left + 190
        ]
        assert len(vals) == 3, (i, k, vals, text(cell))
        dim, g, price = vals
        sp = {"Wymiary [cm]" if "x" in dim else "Średnica [cm]": dim, "Grubość [cm]": g}
        if "emblemat" in text(cell):
            emb = next(
                (
                    s[2]
                    for s in cell
                    if 190 < center(s) - left < 230 and nums(s[2]) and s[1] > top + 149
                ),
                None,
            )
            if emb:
                sp["Emblemat"] = emb + " mm"
        rows = []
        for sku in syms:
            c = colors[sku[-1]]
            rows.append(
                (sku, c.capitalize() + " · " + dim + " cm", price, {**sp, "Kolor": c})
            )
        photo = clip(left + 2, top + 6, left + 272, top + 139)
        desc = (
            "Cena nie obejmuje emblematu. Grawer laserowy w medalu 5,50 zł, na laminacie 4,50 zł."
            + (" Nadruk kolorowy 5,00 zł." if not ident.startswith("MD") else "")
        )
        prod = add(
            i,
            "Medale",
            ident,
            "Medal " + ("· " + sport + " " if sport else "") + ident,
            "Tematyczne" if sport else "Uniwersalne",
            photo,
            rows,
            sport=sport,
            desc=desc,
            new="NEW 2027" in text(cell),
        )
        for j in (238, 239):
            if ident in text(T(j)):
                prod["catalogPages"] = [j - 2, i - 2]
for ident, dim, g, ref, amounts in [
    ("GM7010", "7", "1", 2639, ["33,7", "61,3", "81,9", "78,3", "127,2"]),
    ("CM002", "8", "0,8", 2638, ["54", "81,5", "104,9", "101", "153,4"]),
]:
    add(
        256,
        "Medale",
        ident,
        "Medal szklany " + ident,
        "Szklane",
        imagebyid(256, ref),
        glassrows(
            ident,
            {**size("", dim, "szkło"), "Grubość [cm]": g, "Etui": "w cenie"},
            amounts,
        ),
    )
add(
    256,
    "Akcesoria",
    "h1",
    "Etui na medal H1",
    "Etui",
    imagebyid(256, 2643),
    [
        (
            "H1/" + col,
            c,
            "6,7",
            {
                "Wymiary [cm]": "12 × 9 × 2",
                "Średnica medalu [cm]": "5 / 6 / 7",
                "Kolor": c,
            },
            {"_image": imagebyid(256, ref)},
        )
        for col, c, ref in [("BL", "Niebieskie", 2643), ("RD", "Czerwone", 2642)]
    ],
)
# Emblems and ribbons
for k in range(2):
    rows = []
    for ident, dim, price in (
        [("D3", "2,5", "2,50"), ("D4", "5", "5")]
        if not k
        else [("D6", "2,5", "3,5"), ("D7", "5", "7"), ("D8", "3,8", "5,25")]
    ):
        for c in "GSBW" if k else "GSB":
            col = colors[c] + (" szczotkowany" if k and c in "GS" else "")
            rows.append(
                (
                    ident + "-" + c,
                    dim + " cm · " + col,
                    price,
                    {**size("", dim, "aluminium" if k else "laminat"), "Kolor": col},
                    {"symbol": ident},
                )
            )
    add(
        257,
        "Akcesoria",
        rows[0][0][:2] + ("-D4" if not k else "-D8"),
        "Emblemat personalizowany z " + ("aluminium" if k else "laminatu"),
        "Emblematy",
        clip(149, 66 + 101 * k, 359, 135 + 101 * k),
        rows,
        desc="Realizacja na indywidualne zamówienie, minimum 2 dni robocze.",
    )
for s in T(257):
    a = s[2]
    if not re.fullmatch(r"A\d+(?:/[GSB])?", a):
        continue
    x, y = center(s), s[1]
    add(
        257,
        "Akcesoria",
        "emblemat-" + a,
        "Emblemat aluminiowy " + a,
        "Emblematy",
        clip(x - 24, y - 62, x + 24, y - 12),
        [
            (
                key + "-" + a,
                key + " · " + dim + " cm",
                price,
                {**size("", dim, "aluminium"), "Wzór": a},
                {"symbol": key + " · " + a},
            )
            for key, dim, price in [("D1", "2,5", "0,85"), ("D2", "5", "1,65")]
        ],
    )
for key, w, price in [
    ("V8", "1,1", "1,35"),
    ("V2", "2,2", "2,20"),
    ("V3", "2", "2,20"),
    ("V42", "2,2", "3,10"),
    ("V10", "2,2", "2,90"),
]:
    rows = []
    for s in T(258):
        x, y, a = center(s), s[1], s[2]
        if not (50 < y < 530 or 635 < y < 770) or "NEW" in a:
            continue
        if y > 635:
            if key != "V3":
                continue
            img = clip(x - 34, y + 5, x + 34, y + 30)
        else:
            if (
                key == "V3"
                or (a.startswith("V") and not a.startswith(key + "/"))
                or (not a.startswith("V") and key not in ["V2", "V8"])
            ):
                continue
            width = 22 if y > 480 or a.startswith("V") else 28
            img = clip(x - width, y + 4, x + width, y + (69 if y < 480 else 67))
        sku = a if a.startswith("V") else key + "/" + a
        desc = colors.get(a, a).capitalize() if a in colors else a
        rows.append(
            (
                sku,
                desc + " · " + w + " cm",
                price,
                {"Szerokość [cm]": w, "Wzór": a},
                {"_image": img},
            )
        )
    print(key, len(rows))
    add(
        258,
        "Akcesoria",
        key,
        "Wstążka " + ("szyta " if key == "V3" else "z karabińczykiem ") + key,
        "Wstążki",
        rows[0][-1]["_image"],
        rows,
    )
for i, key, name, c, ref, desc in [
    (
        134,
        "CUSTOM",
        "Trofeum według projektu",
        "Trofea",
        11315,
        "Indywidualny kształt i materiał, od szkła i metalu po drewno, marmur i pleksi. Możliwe ażury i druk 3D.",
    ),
    (
        259,
        "WSTAZKA",
        "Wstążka sublimacyjna",
        "Akcesoria",
        1927,
        "Wielokolorowy nadruk na poliestrowej taśmie. Realizacja od 6 dni roboczych po zatwierdzeniu projektu.",
    ),
    (
        259,
        "SMYCZ",
        "Smycz sublimacyjna",
        "Akcesoria",
        1929,
        "Wielokolorowy nadruk na poliestrowej taśmie. Realizacja od 6 dni roboczych po zatwierdzeniu projektu.",
    ),
    (
        260,
        "ODLEW",
        "Medal odlewany Custom",
        "Medale",
        1923,
        "Kształt na zamówienie, także ażurowy. Możliwe elementy obrotowe, puzzle lub żywica. Realizacja od 4 tygodni.",
    ),
    (
        266,
        "ECOCAST",
        "Medal EcoCast",
        "Medale",
        1806,
        "Odlew z tłoczeniem i patyną w antycznym złocie, srebrze lub brązie. Własny kontur. Realizacja od 2 tygodni.",
    ),
    (
        268,
        "FUSIONFORM",
        "Medal FusionForm",
        "Medale",
        1789,
        "Medal stalowy z przestrzennymi wycięciami i kolorowym drukiem 3D. Realizacja od kilkunastu dni roboczych.",
    ),
    (
        272,
        "LASERCUT",
        "Medal LaserCut",
        "Medale",
        1748,
        "Stal cięta laserem z kolorowym nadrukiem 3D. Możliwe ażury i łączenie z plexi. Realizacja od tygodnia.",
    ),
]:
    rows = (
        [("CUSTOM-" + key, "Własny projekt", None, {}, {"symbol": "Własny projekt"})]
        if i != 259
        else [
            (
                "CUSTOM-" + key + "-" + v,
                "900 × " + v + " mm",
                None,
                {"Wymiary [mm]": "900 × " + v},
                {"symbol": "Własny projekt"},
            )
            for v in ["20", "25"]
        ]
    )
    add(
        i,
        c,
        key,
        name,
        "Na zamówienie",
        imagebyid(i, ref),
        rows,
        desc=desc,
        new=i in (266, 268),
    )
for j, (sku, dim, prices) in enumerate(
    [
        ("MC5050", "50", [None] * 3),
        ("MC7070", "70", [None] * 3),
        ("MC9090", "90", [None] * 3),
        ("MC6001", "70", ["10,2", "13,8", "16,1"]),
        ("MC6002", "70", ["14,3", "17,8", "20,8"]),
        ("MC6003", "60 × 65", ["11,9", "15,5", "18,4"]),
        ("MC6004", "60 × 66", ["13,1", "16,6", "19,6"]),
        ("MC6005", "45 × 80", ["14,3", "17,8", "20,8"]),
    ]
):
    x = 28 + 137 * (j % 4)
    y = 76 + 197 * (j // 4)
    rows = []
    for k, (label, printing) in enumerate(
        [
            ("Standard", "płaski UV"),
            ("Standard Plus", "wypukły UV"),
            ("Premium", "płaski UV + plexi lub sklejka"),
        ]
    ):
        for col, colour in zip(
            ["AG", "AS", "AB", "WH", "BK"],
            ["antyczne złoto", "antyczne srebro", "antyczny brąz", "biały", "czarny"],
        ):
            rows.append(
                (
                    sku + ["-STD", "-PLUS", "-PREM"][k] + "-" + col,
                    label + " · " + colour,
                    prices[k],
                    {
                        "Nadruk": printing,
                        "Wymiary [mm]": dim,
                        "Grubość [mm]": "2",
                        "Wstążka": "V3",
                        "Kolor": colour,
                    },
                    {"symbol": sku, "minQty": 25 if not k else 50},
                )
            )
    add(
        277,
        "Medale",
        sku,
        "Medal z wstążką " + sku,
        "Q-medals",
        clip(x, y, x + 132, y + 112),
        rows,
        new=j < 3,
        desc="Komplet z wstążką V3. Projekt i przygotowanie produkcji po 84,90 zł, od 250 szt. gratis. Zmiana imion lub nazw 2,50 zł/szt., druga strona 3,20 zł/szt. Realizacja w 5 dni roboczych od zatwierdzenia projektu, ze wstążką sublimacyjną w 6 dni.",
    )
# Plaques, presentation cases and components
dims = [
    "38×30,5",
    "33×26,5",
    "30,5×23",
    "25,5×20",
    "23×18",
    "20×15",
    "18×13",
    "16,5×11,5",
]
cases = ["BTY1912", "BTY1810", "BTY1709", "BTY1608"]
for i, key, ref, backs in [
    (280, "HG255", 1469, "złoto szczotkowane jasne lub ciemne"),
    (280, "HG265", 1470, "srebro szczotkowane, błyszczące lub biel"),
    (281, "HG15", 1411, "złoty lub srebrny laminat"),
]:
    rows = []
    for k, (dim, price) in enumerate(
        zip(dims, ["483,4", "348,4", "235,6", "168,2", "128", "94,8", "64,7", "47"])
    ):
        sku = key + str(7 - k) + "/G"
        sp = {
            "Wymiary [cm]": dim,
            "Materiał produktu": "podkład lakierowany / "
            + ("blaszka" if i == 280 else "laminat"),
            "Tło": backs,
        }
        rows.append((sku, dim + " cm · bez etui", price, {**sp, "Etui": "brak"}))
        if 2 <= k <= 5:
            rows.append(
                (
                    sku + "-ETUI",
                    dim + " cm · z etui",
                    ["309", "233,9", "190", "151,9"][k - 2],
                    {
                        **sp,
                        "Etui": cases[k - 2] + " (czerwone, zielone lub niebieskie)",
                    },
                    {"symbol": sku},
                )
            )
    add(
        i,
        "Dyplomy",
        key,
        "Dyplom z " + ("nadrukiem " if i == 280 else "grawerem ") + key,
        "Na podkładzie",
        imagebyid(i, ref),
        rows,
        desc="Kolor tła i ewentualnego etui wpisz w uwagach do zamówienia.",
    )
add(
    281,
    "Dyplomy",
    "ds154",
    "Dyplom szklany w etui DS154",
    "Szklane",
    imagebyid(281, 1413),
    glassrows(
        "DS154",
        {
            "Wymiary [cm]": "20 × 25",
            "Grubość [cm]": "0,8",
            "Etui": "BTY1810/R/R w cenie",
        },
        [None, "191,4", "222,4", "246,2", "311,2"],
    )[1:],
)
for key, ref, pairs in [
    ("EX15", 1346, [("EX15" + str(7 - k), v) for k, v in enumerate(dims)]),
    (
        "TE",
        1351,
        [("TE-159CC", "26×20"), ("TE-251CC", "24×18,5"), ("TE-225CC", "22×17")],
    ),
]:
    add(
        282,
        "Dyplomy",
        key,
        "Podkład MDF " + key,
        "Podkłady",
        imagebyid(282, ref),
        [
            (a, b + " cm", None, {"Wymiary [cm]": b, "Materiał produktu": "MDF"})
            for a, b in pairs
        ],
    )
add(
    282,
    "Dyplomy",
    "kl20",
    "Podkład MDF KL20",
    "Podkłady",
    imagebyid(282, 1348),
    [
        (
            "KL20",
            "20 × 4 × 4 cm",
            "23,80",
            {"Wymiary [cm]": "20 × 4 × 4", "Materiał produktu": "MDF"},
        )
    ],
    desc="Cena bez laminatu.",
)
for colour, label, ref in [
    ("R/R", "czerwone", 1343),
    ("GN", "zielone", 1344),
    ("BL", "niebieskie", 1345),
]:
    add(
        282,
        "Akcesoria",
        "BTY-" + colour,
        "Etui welurowe do dyplomu · " + label,
        "Etui",
        imagebyid(282, ref),
        [
            (
                key + "/" + colour,
                dims[k + 2] + " cm · EX15" + str(5 - k),
                price,
                {
                    "Wymiary etui [cm]": dim,
                    "Miejsce na podkład [cm]": dims[k + 2],
                    "Kolor": label,
                },
            )
            for k, (key, dim, price) in enumerate(
                zip(
                    cases,
                    ["35,5×30×4", "30,5×24,5×4", "27,5×22×4", "25×20×4"],
                    ["134,9", "112", "103,1", "92,2"],
                )
            )
        ],
    )
for key, ref, pairs in [
    (
        "PLSD",
        1190,
        [
            ("PLSD8", "20×15", "11,60"),
            ("PLSD6", "15×11", "5,2"),
            ("PLSD4", "10×7", "3,8"),
        ],
    ),
    ("PS9555", 1191, [("PS9555", "9,5×9,5", "7,42")]),
]:
    add(
        283,
        "Akcesoria",
        key,
        "Stojak do dyplomu " + key,
        "Stojaki",
        imagebyid(283, ref),
        [
            (a, b + " cm", c, {"Wymiary [cm]": b, "Materiał produktu": "plastik"})
            for a, b, c in pairs
        ],
    )
for n, (col, c) in enumerate(
    zip("GSBW", ["złoto szczotkowane", "srebro szczotkowane", "brąz", "biel połysk"])
):
    x = 300 + 150 * (n % 2)
    y = 350 + 250 * (n // 2)
    if n < 2:
        add(
            283,
            "Akcesoria",
            "blaszka-" + col,
            "Blaszka Colour Touch · " + c.split()[0],
            "Blaszki",
            clip(x, 70, x + 119, 198),
            [
                (
                    "G" + t + "/" + col,
                    dim + " mm",
                    None,
                    {"Wymiary [mm]": dim, "Grubość [mm]": "0,5", "Kolor": c.split()[0]},
                )
                for t, dim in zip(["54", "49", "48"], ["73×27", "62×25", "49×18"])
            ],
        )
    add(
        283,
        "Akcesoria",
        "SR-" + col,
        "Krążek sublimacyjny · " + c,
        "Sublimacja",
        clip(x + 10, y - 2, x + 109, y + 88),
        [
            (
                "SR" + d + "/" + col,
                d + " mm",
                v,
                {"Średnica [mm]": d, "Grubość [mm]": "0,5", "Kolor": c},
            )
            for d, v in zip(["70", "50", "38", "25"], ["1,25", "1,17", "0,92", "0,59"])
        ],
    )
add(
    283,
    "Akcesoria",
    "p-s",
    "Papier sublimacyjny A4",
    "Sublimacja",
    imagebyid(283, 1189),
    [
        (
            "P-S",
            "A4 · cena za arkusz",
            "1,09",
            {"Format": "A4", "Opakowanie": "100 arkuszy"},
            {"minQty": 100, "qtyStep": 100},
        )
    ],
    desc="Cena za jeden arkusz. Sprzedaż w opakowaniach po 100 arkuszy.",
)
for k, (key, c) in enumerate(
    zip(
        [
            "GT600/G/1-N",
            "GT600/G/2-N",
            "GT600/WH-N",
            "GT600/S/1-N",
            "GT600/S/3-N",
            "GT600/B-N",
            "LAM.IN/G",
            "LAM.IN/S",
        ],
        [
            "jasne złoto szczotkowane",
            "ciemne złoto szczotkowane",
            "biel",
            "srebro szczotkowane",
            "srebro błyszczące",
            "brąz",
            "złoty",
            "srebrny",
        ],
    )
):
    x = 23 + 191 * (k % 3)
    y = 94 + 216 * (k // 3)
    lam = k >= 6
    dim = "600 × 1200" if lam else "300 × 600"
    add(
        284,
        "Akcesoria",
        key,
        ("Laminat wewnętrzny " if lam else "Blacha sublimacyjna · ") + c,
        "Laminaty" if lam else "Sublimacja",
        imagebyid(284, 1067 + k - 6) if lam else clip(x, y, x + 166, y + 120),
        [
            (
                key,
                dim + " mm",
                "239,9" if lam else "36,1",
                {
                    "Wymiary [mm]": dim,
                    "Grubość [mm]": "0,6" if lam else "0,5",
                    "Kolor": c,
                },
            )
        ],
    )
# Bases and figures
mm = "metryczny 6 mm"
inch = "calowy ¼″"
for j, col in enumerate(("G", "BK", "WH")):
    rows = []
    for n, (letter, h, v) in enumerate(
        zip("ABC", ["25", "20", "16"], ["54,9", "42,9", "34,9"])
    ):
        im = next(
            a
            for a in images(286, 45, 95)
            if abs(a[1] - [108, 211, 301][n]) < 7 and abs(a[4] - 293 - j * 231) < 7
        )
        rows.append(
            (
                "S690" + letter + "/" + col,
                h + " cm",
                v,
                {**size(h, "4,5", "marmur / plastik / marmur"), "Gwint": mm},
                {"_image": pic(im)},
            )
        )
    add(
        286,
        "Figurki",
        "s690-" + col,
        "Postument S690/" + col,
        "Postumenty",
        rows[0][-1]["_image"],
        rows,
    )
add(
    287,
    "Figurki",
    "9297-BK",
    "Postument 9297/BK",
    "Postumenty",
    imagebyid(287, 893),
    [
        (
            "9297/BK/" + a,
            h + " cm",
            v,
            {**size(h, "", "plastik / marmur"), "Gwint": mm},
            {"_image": imagebyid(287, ref)},
        )
        for a, h, v, ref in zip(
            "ABC", ["10", "8,5", "7,5"], ["18,9", "16,9", "14,9"], [893, 894, 895]
        )
    ],
)
for k, (key, mat, pairs) in enumerate(
    [
        (
            "S680",
            "plastik / marmur",
            [("S680A", "12", "23,5"), ("S680B", "11", "22"), ("S680C", "10", "20,5")],
        ),
        ("S600", "marmur", [("S600.", "3", "9,5")]),
        ("S700", "marmur", [("S700.", "3", "9,5")]),
        ("S760", "plastik", [("S760.", "5,5", "11,9")]),
    ]
):
    x = 29 + 139.5 * k
    add(
        293,
        "Figurki",
        key,
        "Postument " + key,
        "Postumenty",
        imagebyid(293, 463 + k),
        [(a, h + " cm", v, {**size(h, "", mat), "Gwint": inch}) for a, h, v in pairs],
    )
for i in range(287, 299):
    for n in range(8 if i in (287, 293) else 0, 16):
        left = (28 if i % 2 else 14) + 139.6 * (n % 4)
        top = 29 + 194.5 * (n // 4)
        a = region(i, left - 1, top - 6, left + 131, top + 187)
        head = [s for s in a if s[1] < top + 6 and s[3] == 8]
        if not head:
            continue
        sku = code("".join(s[2] for s in head if s[4] == "BlackItalic"))
        sport = cap(" ".join(s[2] for s in head if s[4] == "BoldItalic"))
        assert sku and sport, (i, n, head)
        prices = [s for s in a if top + 160 < s[1] and s[0] > left + 80 and nums(s[2])]
        assert prices, (i, n, text(a))
        rows = []
        for s in prices:
            cells = [w[2] for w in a if abs(w[1] - s[1]) < 3 and w[0] < s[0]]
            key = cells.pop(0) if len(prices) > 1 else sku
            assert 1 <= len(cells) <= 2 and nums(cells[0]), (i, n, text(a))
            h = cells[0]
            em = cells[1] + " cm" if len(cells) == 2 else ""
            sp = {**size(h, "", "plastik", em), "Pręt": mm if i < 293 else inch}
            if key.endswith(("/G", "/S", "/B")):
                sp["Kolor"] = colors[key[-1]]
            rows.append((key, h + " cm", s[2], sp))
        ims = [
            v
            for v in images(i, 20, 40)
            if left < (v[1] + v[3]) / 2 < left + 130
            and top < (v[2] + v[4]) / 2 < top + 145
            and v[0] not in (97, 456)
        ]
        photo = (
            pic(ims[0])
            if len(ims) == 1
            else clip(left + 1, top + 5, left + 127, top + 144)
        )
        if sport == "Uniwersalne":
            sport = None
        add(
            i,
            "Figurki",
            sku,
            "Figurka " + ("· " + sport + " " if sport else "") + sku.replace("...", ""),
            "Pręt " + (mm if i < 293 else inch),
            photo,
            rows,
            sport=sport,
            new="NEW 2027" in text(a),
        )
print(
    "figures",
    sum(
        len(p["variants"])
        for p in items
        if p["category"] == "Figurki" and p["subcategory"] != "Postumenty"
    ),
)
Path("rawitems.json").write_text(json.dumps(items, ensure_ascii=False))
