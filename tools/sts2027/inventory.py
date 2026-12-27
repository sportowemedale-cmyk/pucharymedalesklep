import json
import re
import unicodedata
from decimal import Decimal
from pathlib import Path

src = {int(i): p for i, p in json.loads(Path("raw.json").read_text()).items()}


def T(i):
    return src[i]["t"]


def images(i, minw=25, minh=28):
    res = []
    for v in src[i]["im"]:
        _a, x, y, r, b, _iw, _ih, _m = v
        if r - x > minw and b - y > minh and v not in res:
            res.append(v)
    return res


def center(t):
    return (t[0] + t[-1]) / 2


def region(i, x0, y0, x1, y1):
    return sorted(
        [s for s in T(i) if x0 <= center(s) < x1 and y0 <= s[1] < y1],
        key=lambda s: (round(s[1] / 4), s[0]),
    )


def text(rows):
    return [z[2] for z in rows]


def nums(s):
    return bool(re.fullmatch(r"\d+([.,]\d+)?", s))


def zl(s):
    return (
        None
        if s in ["tel.", None, "tel"]
        else int(Decimal(str(s).strip(" *").replace(",", ".")) * 100)
    )


def slug(s):
    return re.sub(
        "[^a-z0-9]+",
        "-",
        unicodedata.normalize("NFKD", s.lower().replace("ł", "l"))
        .encode("ascii", "ignore")
        .decode(),
    ).strip("-")


def size(h="", d="", m="", e=""):
    return {
        k: v
        for k, v in zip(
            ["Wysokość [cm]", "Średnica [cm]", "Materiał produktu", "Emblemat"],
            [h, d, m, e],
        )
        if v
    }


def cap(t):
    return t.capitalize().replace("Mma", "MMA").replace("Mdf", "MDF")


items = []


def add(i, cat, ident, name, sub, photo, rows, *, sport=None, desc=None, new=False):
    assert rows, (i, ident)
    p = {
        "id": slug(ident),
        "name": name,
        "category": cat,
        "subcategory": sub,
        "variants": [],
        "catalogPage": i - 2,
        "source": "https://publuu.com/flip-book/681722/2753567/page/" + str(i),
        "_image": photo,
    }
    if sport:
        p["sport"] = sport
    if desc:
        p["description"] = desc
    if new:
        p["isNew"] = True
    for sku, label, price, specs, *option in rows:
        p["variants"].append(
            dict(
                sku=sku,
                label=label or sku,
                price=zl(price),
                specs=specs,
                **(option[0] if option else {}),
            )
        )
    items.append(p)
    return p


def pic(a):
    return ["img", a[0], a[-1]]


def clip(x, y, r, b):
    return ["clip", *[round(c, 1) for c in (x, y, r, b)]]


def tables(i):
    for s in T(i):
        x, y, t, _fs, _f, _r = s
        if (
            t != ("cena z" if i == 40 else "cena")
            or y > 800
            or (
                i == 24
                and x
                in [
                    a[0]
                    for a in T(i)
                    if a[2] == "cena" and a[0] > 165 and not 490 < a[0] < 512
                ]
            )
        ):
            continue
        head = region(i, x - 170, y - 4, x + 50, y + 9)
        sym = [o for o in head if o[2].lower() == "symbol"]
        if not sym:
            print("NO SYMBOL", i, x, y)
            continue
        x0 = sym[-1][0]
        heading = region(i, x0 - 4, y - 4, x + 46, y + 9)
        lid = i == 24 or ("cena z" in text(heading) and i != 40)
        hasd = any(a in text(heading) for a in ["średnica", "szerokość"])
        lines = []
        for row in region(i, x - 6, y + 9, x + 19, min(y + 223, 801)):
            _a, b, w, _sz, ff, _z = row
            if not (
                nums(w)
                and ("," in w or ff.startswith("Bold"))
                and abs(b - y) < (26 + 14.2 * len(lines)) + 6
            ):
                continue
            cells = sorted(
                region(i, x0 - 7, b - 3.5, x + (47 if lid else 18), b + 3.5),
                key=lambda v: v[0],
            )
            cells = [c for c in cells if c[3] >= 6 and c[3] <= 12 or c == row]
            lines.append(cells)
        yield (x0, y, x, hasd, lid, lines)
