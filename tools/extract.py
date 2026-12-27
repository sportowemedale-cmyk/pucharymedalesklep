"""Transform cached public product facts into the shop catalog. Prices require independent confirmation."""

import datetime as dt
import gzip
import json
import os
import re
import unicodedata
from collections import Counter
from decimal import Decimal
from pathlib import Path
from urllib.parse import unquote, urljoin

from fetch import CACHE, ROOT, SECTIONS, structured
from lxml import html
from product_copy import describe

SPORTS = "piłka nożna|piłka ręczna|badminton|biegi|boks|golf|hokej|jeździectwo|kajakarstwo|kolarstwo|koszykówka|lekkoatletyka|łyżwiarstwo|moto sporty|narciarstwo|pływanie|siatkówka|sporty walki|strzelectwo|tenis stołowy|tenis ziemny|triathlon|żeglarstwo|bilard|dart|kręgle|szachy|taniec|wędkarstwo|karate|judo|gimnastyka|zapasy|sporty zimowe|bieganie|kulturystyka|e-sport|łyżwiarstwo|futsal|siatkówka plażowa"
COLORS = r"\b(złot[yae]|srebrn[yae]|brązow[yae]|złoto-\w+|srebrno-\w+|czarn[yae]|czerwon[yae]|niebiesk[ia]|zielon[yae])\b"
TOP = "2100 mmc5550 m65 ag1-12/ath hg15 f24 v8-bk 2101 1077 9201 8366 1064 mmc1132-z-usluga".split()


def slug(s):
    return re.sub(
        r"[^a-z0-9]+",
        "-",
        unicodedata.normalize("NFKD", s.lower().replace("ł", "l"))
        .encode("ascii", "ignore")
        .decode(),
    ).strip("-")


def text(el):
    return " ".join(el.text_content().split()) if el is not None else ""


def at(el, path):
    items = el.xpath(path)
    return items[0] if items else None


def attrs(el):
    out = {}
    if el is None:
        return out
    for li in el.xpath(".//li[@data-attribute-id]"):
        key = text(at(li, './/*[@class="abs-list-label"]')).strip(": ")
        vals = [text(v) for v in li.xpath('.//*[@class="htmlAttributeValue"]')]
        value = ", ".join(v for v in vals if v and not v.startswith("Zobacz"))
        if key and value and len(value) <= 170 and key not in ("Symbol", "Usługi"):
            out[key] = value
    return out


def money(el):
    if m := re.search(r"([0-9 ]+,\d\d) zł brutto", text(el)):
        return int(100 * Decimal(m[1].replace(" ", "").replace(",", ".")))


def clean(s):
    s = (
        " ".join(s.split())
        .replace(" z z ", " z ")
        .replace("Figruka", "Figurka")
        .replace("aluminowa", "aluminiowa")
        .replace("czerowne", "czerwone")
    )
    s = re.sub(
        r"\s*[-–,]?\s*PRODUKCJA (?:DO )?\d+ DNI(?: ROBOCZYCH)?", "", s, flags=re.I
    )
    s = re.sub(r"\b(srebrno|złoto)\s*[-–]\s*", r"\1-", s, flags=re.I)
    s = re.sub(r"\s+[-–]\s+", " – ", s).strip(" -–")
    if " – " in s:
        a, z = s.split(" – ", 1)
        if z.isupper() and len(z) > 4:
            s = a + " – " + z.lower()
    return s[0].upper() + s[1:] if s else s


def classify(name, crumbs):
    n = name.lower()
    if n.startswith("medal ") or "Medale z usługą" in crumbs:
        return "Medale"
    if n.startswith("statuetka "):
        return "Statuetki"
    if n.startswith("trofeum "):
        return "Trofea"
    if n.startswith("figurka "):
        return "Figurki"
    if n.startswith(
        (
            "etui",
            "element",
            "stopka",
            "wklejka",
            "wstążka",
            "wstążki",
            "emblemat",
            "postument",
            "podstaw",
            "taśma",
            "złączka",
            "łącznik",
            "pokrywka",
            "przykrywka",
            "naklejka",
            "blacha",
        )
    ):
        return "Akcesoria"
    for pattern, cat in [
        (r"\bpuchar", "Puchary"),
        (r"\bmedal\b", "Medale"),
        (r"\bstatuetk", "Statuetki"),
        (r"\bfigur", "Figurki"),
        (r"\bdyplom", "Dyplomy"),
        (r"\btrofe", "Trofea"),
    ]:
        if re.search(pattern, n):
            return cat
    return {
        "PUCHARY": "Puchary",
        "MEDALE": "Medale",
        "STATUETKI": "Statuetki",
        "STATUETKI SZKLANE": "Statuetki",
        "DYPLOMY": "Dyplomy",
    }.get(crumbs[0], "Akcesoria")


def classify_sub(name, category, crumbs, spec):
    n = name.lower()
    if category == "Akcesoria" and n.startswith(
        ("znaczek", "krążek", "rura ", "taśma ", "podstawka")
    ):
        return "Pozostałe"
    if category == "Akcesoria" and n.startswith(
        ("element", "stopka", "dekiel", "przykrywka", "złączka")
    ):
        return "Elementy"
    if n.startswith("wstąż"):
        return "Wstążki"
    if n.startswith("etui"):
        return "Etui"
    if n.startswith(("emblemat", "wklejka")):
        return "Emblematy i wklejki"
    if n.startswith(("postument", "podstaw")):
        return "Podstawy i postumenty"
    if category == "Figurki":
        if "odlewan" in n:
            return "Odlewane"
        if "plastikow" in n:
            return "Plastikowe"
        return "Pozostałe"
    if category == "Puchary":
        if "plastikow" in n:
            return "Plastikowe"
        if "metalow" in n:
            return "Metalowe"
    if category in ["Trofea", "Statuetki", "Dyplomy"]:
        for k, v in [
            ("szklan", "Szklane"),
            ("drew", "Drewniane"),
            ("plastikow", "Plastikowe"),
            ("akrylow", "Akrylowe"),
            ("metalow", "Metalowe"),
            ("odlewan", "Odlewane"),
        ]:
            if (
                k in n
                or k == "szklan"
                and "szkło" in spec.get("Materiał produktu", "").lower()
            ):
                return v
    if category == "Medale" and "z usługą" in crumbs[-1].lower():
        return "Z usługą"
    if "wyprzedażowe" in crumbs[-1].lower():
        return "Pozostałe"
    return crumbs[-1] if crumbs[-1] != crumbs[0] else crumbs[0].capitalize()


def format_label(sku, name, spec):
    parts = []
    if h := spec.get("Wysokość [cm]"):
        parts.append(h + " cm")
    elif d := spec.get("Średnica [cm]"):
        parts.append("Ø " + d + " cm")
    if c := spec.get("Kolor"):
        parts.append(c)
    method = name.lower()
    if "laminacie" in method:
        parts.append("grawer na laminacie")
    elif "bezpośrednim" in method:
        parts.append("grawer bezpośredni")
    elif "druk luxorjet" in method:
        parts.append("LuxorJet")
    elif "grawer" in method or "nadruk" in method:
        if "nadruk" in method:
            parts.append("LuxorJet" if "luxorjet" in method else "nadruk")
        if "grawer" in method:
            parts.append("grawer z farbą" if "farb" in method else "grawer")
    if "karton" in name.lower():
        parts.append("karton")
    elif "przykrywką" in name.lower():
        parts.append("z przykrywką")
    elif "rozklejoną" in name.lower():
        parts.append("podstawa osobno")
    elif "z etui" in name.lower():
        parts.append("z etui")
    return " · ".join(parts) or sku


def parse(src, path, stamp, private, skipped, seen):
    crumbs = next(
        (
            [it.get("name", "") for it in o.get("itemListElement", [])]
            for o in structured(src)
            if o.get("@type") == "BreadcrumbList"
        ),
        [],
    )
    section = src[src.find("<main") : src.rfind("</main>")]
    if not section or "abs-product-page-header" not in section:
        return
    root = html.fromstring(section)
    title = clean(text(at(root, ".//h1")) or (crumbs[-1] if crumbs else ""))
    crumbs = crumbs[1:-1] or ["Akcesoria"]
    shared = attrs(at(root, './/*[@class="abs-product-header-details"]'))
    shared_base = dict(shared)
    variants = []
    tags = set()
    elements = root.xpath('.//*[@class="variant-product"]')
    gallery = [
        urljoin(ROOT, url.split("?")[0]) + "?org_if_sml=1&w=768"
        for url in root.xpath('.//*[@id="lightSlider"]//img/@src')
        if url.startswith("//b.assecobs.com/_img/tryumf/")
    ]
    for el in elements or [root]:
        sku = (
            text(at(el, './/*[@class="abs-catalog-index"]'))
            .removeprefix("Symbol:")
            .strip()
        )
        if not elements:
            for row in el.xpath(
                './/*[@id="variantsFormId"]//div[contains(@class,"variant-section")]'
            ):
                field = text(at(row, "./div/div[1]")).strip(": ")
                value = text(at(row, ".//option[@selected]"))
                if field == "Symbol":
                    sku = value
                elif field and value:
                    shared[field] = value
            if not sku:
                from urllib.parse import parse_qs, urlsplit

                link = at(el, './/a[contains(@href,"/contact?")]/@href') or ""
                sku = parse_qs(urlsplit(link).query).get("catalogindex", [""])[0]
        label = clean(text(at(el, ".//h3"))) if elements else title
        label = label or title
        img = at(el, ".//img/@src") or ""
        if not sku or not label:
            skipped.append((path, sku, "missing SKU or name", img))
            continue
        if sku in seen:
            skipped.append((path, sku, "duplicate SKU"))
            continue
        seen.add(sku)
        img = (
            urljoin(ROOT, img.split("?")[0]) + "?org_if_sml=1&w=768"
            if img.startswith(
                ("//b.assecobs.com/_img/tryumf/", "https://b.assecobs.com/_img/tryumf/")
            )
            else ""
        )
        specs = {**shared, **attrs(el)}
        if (
            re.search(r"\b(srebrno|złoto) [a-ząćęłńóśźż]+", label.lower())
            and "Kolor" not in specs
        ):
            specs["Kolor"] = re.search(
                r"\b(?:srebrno|złoto) [a-ząćęłńóśźż]+", label.lower()
            )[0].replace(" ", "-")
        if "Kolor" not in specs and (m := re.search(r"w kolorze (złoty|srebrny|brązowy)m\b",label.lower())):
            specs["Kolor"]=m[1]
        if "Kolor" not in specs and (m := re.search(COLORS, label.lower())):
            specs["Kolor"] = m[0]
        if title != label or len(elements) > 1:
            specs["Wariant"] = label
        if "Kolor" in specs:
            color = specs["Kolor"].lower()
            specs["Kolor"] = re.sub(
                r"(złot|srebrn|brązow|czarn|czerwon|zielon|biał|różow|fioletow|granatow|żółt|grafitow)[ae]$",
                r"\1y",
                color,
            ).replace("niebieska", "niebieski")
        if "Materiał podstawy" in specs:
            specs["Materiał podstawy"] = specs["Materiał podstawy"].lower()
        source = urljoin(ROOT, at(el, ".//a[h3]/@href") or path)
        v = {
            "sku": sku,
            "price": None,
            "image": img,
            "label": format_label(sku, label, specs),
            "specs": specs,
            "source": source,
        }
        stock = text(at(el, './/*[@class="stock-name"]'))
        label_for_stock = {
            "Dostępne": "W magazynie dostawcy",
            "Średnio": "W magazynie dostawcy",
            "Mało": "Mały zapas u dostawcy",
            "Brak": "Brak u dostawcy",
            "Na zamówienie": "Na zamówienie",
            "Końcówka asortymentu": "Końcówka asortymentu",
        }
        if stock in label_for_stock:
            date = dt.datetime.fromisoformat(stamp).strftime("%d.%m.%Y")
            v["availability"] = f"{label_for_stock[stock]} ({date})"
        if img in gallery and len(gallery) > 1:
            v["images"] = [x for x in gallery if x != img]
        box = at(el, './/*[contains(@class,"abs-item-price-box")]')
        unit = (
            text(at(box, './/*[@class="abs-price-unit"]')).strip("/ ")
            if box is not None
            else ""
        )
        gross = None
        if unit == "szt":
            gross = money(box)
        elif unit == "JH":
            specs["Opakowanie"] = "Jednostka handlowa – liczba sztuk do potwierdzenia"
            if "karton" not in label.lower():
                v["label"] += " · opakowanie zbiorcze"
            if re.search(r"za 1 szt\b", text(box)):
                gross = money(at(box, './/*[@class="abs-item-price-gross"]'))
        if gross:
            private[sku] = gross
        tags.update(text(e) for e in el.xpath('.//*[@class="abs-label"]'))
        variants.append(v)
    # A few public cards use a choice control and expose only one matching set
    # of parameters. Preserve each explicit SKU and never guess parameter combinations.
    if not elements:
        for option in root.xpath(
            './/select[@id="value-variant-24"]/option[not(@selected)]'
        ):
            extra = text(option)
            if (
                extra
                and extra not in seen
                and re.fullmatch(r"[a-zA-Z0-9_./()\-]+", extra)
            ):
                seen.add(extra)
                variants.append(
                    {
                        "sku": extra,
                        "price": None,
                        "image": "",
                        "label": extra,
                        "source": ROOT + path,
                        "specs": dict(shared_base),
                    }
                )
    if not variants:
        return
    variants.sort(key=lambda v: not v["image"])
    cat = classify(title, crumbs)
    sub = classify_sub(title, cat, crumbs, shared)
    context = " ".join([shared.get("Dyscyplina", ""), title, *crumbs]).lower()
    sport = next(
        (
            x
            for x in sorted(SPORTS.split("|"), key=len, reverse=True)
            if re.search(r"\b" + x + r"\b", context)
        ),
        "",
    )
    if sport == "bieganie":
        sport = "biegi"
    if len({v["specs"].get("Kolor", "") for v in variants}) > 1:
        title = (
            " ".join(re.sub(COLORS, "", title, flags=re.I).split())
            .replace(" – – ", " – ")
            .strip(" –")
        )
        title = re.sub(r" [GSB]$", "", title)
    if cat == "Medale" and len(variants) > 1 and "z usługą" in sub.lower():
        if " – " in title:
            title = "Medal z personalizacją – " + title.split(" – ")[1]
        else:
            title = "Medal z personalizacją"
        if d := variants[0]["specs"].get("Średnica [cm]"):
            if all(
                v["specs"].get("Średnica [cm]") == d for v in variants
            ) and re.fullmatch(r"\d+(?:[,\.]\d+)?", d):
                mm = format(Decimal(d.replace(",", ".")) * 10, "f")
                title += f" · {mm.removesuffix('.0').replace('.', ',')} mm"
    if title.isupper() and len(title) > 15:
        title = (
            title.capitalize().replace("-button", "– Button").replace("56mm", "56 mm")
        )
    if not title:
        return
    item = {
        "id": slug(path),
        "name": title,
        "category": cat,
        "subcategory": sub,
        "source": ROOT + path,
        "variants": variants,
        "updated": stamp,
    }
    if description := describe(item):
        item["description"] = description
    if sport:
        item["sport"] = sport.capitalize()
    if "Nowości" in tags:
        item["isNew"] = True
    if "Bestseller" in tags:
        item["bestseller"] = True
    return item


def dump(path, obj):
    file = Path(path)
    tmp = file.with_suffix(".tmp")
    tmp.write_text(json.dumps(obj, ensure_ascii=False, separators=(",", ":")) + "\n")
    tmp.replace(file)


def listings(files):
    # Preserve supplier SKU where only the category record has been retrieved yet.
    products = {}
    for file in files:
        path = unquote(file.stem)
        if path.split("?")[0] not in SECTIONS:
            continue
        src = gzip.decompress(file.read_bytes()).decode()
        root = html.fromstring(src[src.find("<main") : src.rfind("</main>")])
        stamp = dt.datetime.fromtimestamp(
            file.stat().st_mtime, dt.timezone.utc
        ).isoformat(timespec="seconds")
        for el in root.xpath('//*[contains(@class,"abs-layout-product-gallery")]'):
            key = (at(el, ".//h3/a/@href") or "").lstrip("/")
            img = at(el, ".//img/@src") or ""
            name = clean((at(el, ".//img/@alt") or "").removeprefix("Zdjęcie "))
            sku = (
                text(at(el, './/*[@class="abs-catalog-index"]'))
                .removeprefix("Symbol:")
                .strip()
            )
            crumbs = [
                path.split("?")[0].upper(),
                text(at(el, './/*[@class="abs-product-category"]')),
            ]
            if (
                key in products
                or not key
                or not img.startswith("//b.assecobs.com/_img/tryumf/")
                or not name
                or not sku
            ):
                continue
            cat = classify(name, crumbs)
            sub = classify_sub(name, cat, crumbs, {}) or cat
            v = {
                "sku": sku,
                "price": None,
                "image": urljoin(ROOT, img),
                "label": sku,
                "specs": {},
                "source": ROOT + key,
            }
            item = {
                "id": slug(key),
                "name": name,
                "category": cat,
                "subcategory": sub,
                "source": ROOT + key,
                "variants": [v],
                "updated": stamp,
            }
            sport = next(
                (
                    x
                    for x in sorted(SPORTS.split("|"), key=len, reverse=True)
                    if re.search(r"\b" + x + r"\b", (name + " " + crumbs[-1]).lower())
                ),
                "",
            )
            if sport:
                item["sport"] = "Biegi" if sport == "bieganie" else sport.capitalize()
            tags = {text(e) for e in el.xpath('.//*[@class="abs-label"]')}
            if "Nowości" in tags:
                item["isNew"] = True
            if "Bestseller" in tags:
                item["bestseller"] = True
            products[key] = item
    return products


def main():
    data = []
    seen = set()
    ids = set()
    private = {}
    skipped = []
    other = []
    errors = []
    files = sorted(
        CACHE.glob("*.gz"),
        key=lambda f: (
            (TOP.index(unquote(f.stem)) if unquote(f.stem) in TOP else 100),
            f.stem,
        ),
    )
    for file in files:
        path = unquote(file.stem)
        if "?" in path or path in SECTIONS or path.endswith((".xml", ".txt")):
            continue
        stamp = dt.datetime.fromtimestamp(
            file.stat().st_mtime, dt.timezone.utc
        ).isoformat(timespec="seconds")
        try:
            src = gzip.decompress(file.read_bytes()).decode()
            obj = parse(src, path, stamp, private, skipped, seen)
            if obj:
                if obj["id"] in ids:
                    obj["id"] += "-" + slug(obj["variants"][0]["sku"])
                ids.add(obj["id"])
                data.append(obj)
            else:
                other.append(path)
        except Exception as e:
            errors.append((path, repr(e)))
    fallback = []
    listed = listings(files)
    for path, obj in listed.items():
        sku = obj["variants"][0]["sku"]
        if sku in seen or obj["id"] in ids:
            continue
        seen.add(sku)
        ids.add(obj["id"])
        data.append(obj)
        fallback.append(path)
    data.sort(key=lambda item: not item["variants"][0]["image"])
    out = Path(os.getenv("OUTPUT", "catalog.next.json"))
    if data and not errors:
        dump(out, data)
    dump(CACHE.parent / "tryumf-orientacyjne.json", private)
    report = {
        "products": len(data),
        "listed": len(listed),
        "listingOnly": len(fallback),
        "skus": len(seen),
        "categories": dict(Counter(o["category"] for o in data)),
        "missingImages": sum(not v["image"] for i in data for v in i["variants"]),
        "indications": len(private),
        "new": sum(bool(o.get("isNew")) for o in data),
        "bestsellers": sum(bool(o.get("bestseller")) for o in data),
        "skipped_count": len(skipped),
        "other_count": len(other),
        "errors": errors,
    }
    print(report)
    dump(
        CACHE / "report.json",
        {**report, "skipped": skipped, "other": other, "fallback": fallback},
    )


if __name__ == "__main__":
    main()
