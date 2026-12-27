"""Compose concise Polish copy solely from attributes shared by all selected variants."""

import re
from decimal import Decimal

OBJECTS = {
    "Puchary": "pucharu",
    "Statuetki": "statuetki",
    "Dyplomy": "dyplomu",
    "Trofea": "trofeum",
    "Figurki": "figurki",
    "Medale": "medalu",
}


def polish(number):
    value = format(number, "f")
    if "." in value:
        value = value.rstrip("0").rstrip(".")
    return value.replace(".", ",")


def describe(product):
    variants = [v["specs"] for v in product["variants"]]
    category = product["category"]
    sub = product["subcategory"]

    def common(key):
        values = {v.get(key) for v in variants}
        return next(iter(values)) if len(values) == 1 else None

    def numeric(key, factor=1):
        values = []
        for v in variants:
            raw = v.get(key, "")
            if not re.fullmatch(r"\d+(?:[.,]\d+)?", raw):
                return []
            value = Decimal(raw.replace(",", ".")) * factor
            if value <= 0:
                return []
            values.append(value)
        return sorted(set(values))

    name = OBJECTS.get(category, "modelu")
    descriptions = []
    if category == "Medale":
        diameters = numeric("Średnica [cm]", 10)
        rear = common("Średnica emblematu tył [mm]")
        if len(diameters) == 1:
            descriptions.append(f"Średnica medalu wynosi {polish(diameters[0])} mm.")
        if rear and rear.isdigit():
            descriptions.append(
                f"Na rewersie przewidziano miejsce na emblemat o średnicy {rear} mm."
            )
        if common("Pasujące wstążki") == "Wstążki 11 mm, Wstążki 22 mm":
            descriptions.append(
                "Do tego modelu pasują wstążki o szerokości 11 lub 22 mm."
            )
        elif common("Pasujące wstążki") == "Wstążki V3":
            descriptions.append("Do medalu dobierz wstążkę z serii V3.")
    elif category == "Akcesoria" and sub == "Wstążki":
        widths = numeric("Szerokość [cm]", 10)
        if len(widths) == 1:
            what = (
                "Wstążka poliestrowa"
                if common("Materiał produktu") == "poliester"
                else "Wstążka"
            )
            descriptions.append(
                f"{what} o szerokości {polish(widths[0])} mm. Przed wyborem sprawdź szerokość uchwytu w medalu."
            )
    elif category != "Akcesoria":
        heights = numeric("Wysokość [cm]")
        widths = numeric("Szerokość [cm]")
        if len(heights) == 1 and len(widths) == 1:
            descriptions.append(
                f"Wysokość {name} wynosi {polish(heights[0])} cm, a szerokość {polish(widths[0])} cm."
            )
        elif len(heights) == 1:
            descriptions.append(f"Wysokość {name} wynosi {polish(heights[0])} cm.")
        elif len(heights) > 1:
            descriptions.append(
                f"W zależności od wariantu wysokość {name} wynosi od {polish(heights[0])} do {polish(heights[-1])} cm."
            )
        base = common("Materiał podstawy")
        material = {
            "marmur": "marmuru",
            "plastik": "tworzywa sztucznego",
            "tworzywo sztuczne": "tworzywa sztucznego",
            "szkło": "szkła",
            "drewno": "drewna",
        }.get(base)
        if material:
            descriptions.append(
                "Podstawę wykonano ze szkła."
                if material == "szkła"
                else f"Podstawę wykonano z {material}."
            )
        case = common("Pasuje do etui")
        if case and re.fullmatch("[A-Za-z0-9/-]+", case):
            descriptions.append(f"Do tego modelu pasuje etui {case}.")
        plate = common("Wymiar tabliczki [mm]")
        if plate and re.fullmatch(r"\d+x\d+", plate):
            descriptions.append(f"Wymiary tabliczki to {plate.replace('x', ' × ')} mm.")
        elif all(v.get("Wymiar tabliczki [mm]") for v in variants):
            descriptions.append(
                "Przed przygotowaniem napisu sprawdź wymiary tabliczki przy wybranym wariancie."
            )
        if category == "Figurki":
            thread = {
                '1/4"': "gwintem ¼ cala",
                "Figurki - pręt metryczny 6mm": "prętem metrycznym 6 mm",
            }.get(common("Typ gwintu"))
            if thread:
                descriptions.append(f"Dobierz podstawę zgodną z {thread}.")
    return " ".join(descriptions)
