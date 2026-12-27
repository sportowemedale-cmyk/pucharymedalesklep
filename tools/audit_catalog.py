"""Validate the public snapshot and preview a non-destructive update to the base file."""

from __future__ import annotations

import argparse
import copy
import datetime as dt
import json
import re
from collections import Counter
from pathlib import Path
from urllib.parse import urlparse

from extract import dump
from fetch import CACHE, ROOT

CATEGORIES = {
    "Akcesoria",
    "Puchary",
    "Medale",
    "Statuetki",
    "Trofea",
    "Dyplomy",
    "Figurki",
}


def validate(products, *, fresh=True):
    ids, owners = set(), {}
    if not isinstance(products, list) or not products:
        raise ValueError("Brak produktów.")
    for p in products:
        pid = p["id"]
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{0,159}", pid) or pid in ids:
            raise ValueError(f"Błędny lub powtórzony identyfikator {pid}.")
        ids.add(pid)
        if (
            p["category"] not in CATEGORIES
            or not p["name"].strip()
            or not p["variants"]
        ):
            raise ValueError(f"Brak nazwy, wariantów lub błędna kategoria {pid}.")
        if fresh and not p["source"].startswith(ROOT):
            raise ValueError(f"Źródło spoza katalogu {pid}.")
        for v in p["variants"]:
            sku = v["sku"].upper()
            if (
                not sku.strip()
                or sku in owners
                or sku.startswith("SYMBOL:")
                or "," in sku
            ):
                raise ValueError(f"Niepoprawny lub powtórzony symbol {sku}.")
            if fresh and v["price"] is not None:
                raise ValueError(f"Niepotwierdzona cena detaliczna {sku}.")
            if fresh and not v["source"].startswith(ROOT):
                raise ValueError(f"Źródło wariantu spoza katalogu {sku}.")
            if v.get("price") is not None and (
                type(v["price"]) is not int or v["price"] <= 0
            ):
                raise ValueError(f"Cena poza zakresem {sku}.")
            if not v["label"].strip() or not isinstance(v["specs"], dict):
                raise ValueError(f"Nieprawidłowa etykieta lub parametry {sku}.")
            for resource in [v["image"], *v.get("images", [])]:
                if not resource:
                    continue
                url = urlparse(resource)
                if fresh and (
                    url.scheme != "https"
                    or url.netloc != "b.assecobs.com"
                    or not url.path.startswith("/_img/tryumf/")
                ):
                    raise ValueError(f"Niedozwolony adres zdjęcia {sku}.")
            owners[sku] = pid
    return owners


def merge(before, incoming):
    """Update supplier fields. Preserve approved prices, local copy and rows absent from the source."""
    owners = validate(before, fresh=False) if before else {}
    new_owners = validate(incoming)
    existing = {p["id"]: p for p in before}
    result = []
    updates = []
    moved = {
        key: [owners[key], pid]
        for key, pid in new_owners.items()
        if key in owners and owners[key] != pid
    }
    if moved:
        raise ValueError(
            "Zmiana powiązań SKU wymaga ręcznego przeglądu: " + str(moved)[:1000]
        )
    for next_p in incoming:
        p = copy.deepcopy(next_p)
        prev = existing.pop(p["id"], None)
        if prev is None:
            result.append(p)
            continue
        for key in ("description", "featured"):
            if key in prev:
                p[key] = prev[key]
        old = {v["sku"].upper(): v for v in prev["variants"]}
        for v in p["variants"]:
            previous = old.pop(v["sku"].upper(), None)
            if not previous:
                continue
            for key in ("price", "net", "vat", "ean"):
                if key in previous:
                    v[key] = previous[key]
            if not v["image"]:
                v["image"] = previous["image"]
            if previous != v:
                updates.append(v["sku"])
        p["variants"].extend(old.values())
        result.append(p)
    result.extend(existing.values())
    validate(result, fresh=False)
    return result, {
        "newSku": sorted(set(new_owners) - set(owners)),
        "modifiedSku": sorted(updates),
        "missingSkuKept": sorted(set(owners) - set(new_owners)),
    }


def summarize(products):
    all_v = [v for p in products for v in p["variants"]]
    return {
        "models": len(products),
        "skus": len(all_v),
        "categories": dict(Counter(p["category"] for p in products)),
        "retailPrices": sum(v["price"] is not None for v in all_v),
        "missingPhotos": [v["sku"] for v in all_v if not v["image"]],
        "sports": len(set(p["sport"] for p in products if p.get("sport"))),
        "new": sum(bool(p.get("isNew")) for p in products),
        "bestsellers": sum(bool(p.get("bestseller")) for p in products),
        "lastRecord": max((p.get("updated", "") for p in products), default=""),
    }


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--base", type=Path, default=Path("catalog.json"))
    parser.add_argument("--input", type=Path, default=Path("catalog.next.json"))
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    base = json.loads(args.base.read_text()) if args.base.is_file() else []
    incoming = json.loads(args.input.read_text())
    merged, diff = merge(base, incoming)
    report = json.loads((CACHE / "report.json").read_text())
    public = summarize(merged)
    issues = []
    if report["errors"] or report["skipped_count"]:
        issues.append("Pominięte rekordy lub błędy odczytu.")
    if report["listingOnly"]:
        issues.append("Część modeli ma dane tylko z listingu.")
    if report["products"] != len(incoming) or report["skus"] != sum(
        len(p["variants"]) for p in incoming
    ):
        issues.append("Plik i raport dotyczą różnych przebiegów.")
    if len(incoming) < len(base) * 0.9:
        issues.append("Spadek liczby modeli przekracza 10%.")
    if len(diff["missingSkuKept"]) > max(5, int(public["skus"] * 0.1)):
        issues.append("Istotny ubytek wariantów w źródle.")
    if (CACHE / "pause").exists():
        issues.append("Pobieranie wstrzymane.")
    if not (CACHE / "listed.json").is_file():
        issues.append("Brak listy kart źródłowych.")
    dump(CACHE / "preview.json", {"summary": public, "warnings": issues, **diff})
    print(
        json.dumps(
            {**public, "warnings": issues, **{k: len(v) for k, v in diff.items()}},
            ensure_ascii=False,
            indent=2,
        )
    )
    if args.apply:
        if issues:
            raise SystemExit("Zablokowano nadpisanie. Sprawdź raport i źródło.")
        backup = dt.datetime.now(dt.timezone.utc).strftime("%Y%m%dT%H%M%S%fZ")
        if base:
            dump(CACHE / f"backup-{backup}.json", base)
        dump(args.base, merged)
        print(f"Zaktualizowano {args.base}.")


if __name__ == "__main__":
    main()
