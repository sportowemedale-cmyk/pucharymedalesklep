"""Convert the private 2026 retail XLSX and XML inputs to data for partner-catalog.ts."""

from pathlib import Path
import json
import re
import sys
import zipfile
import xml.etree.ElementTree as ET


def export(book, xml, target):
    target.mkdir(mode=0o700, parents=True, exist_ok=True)
    by_code = {}
    for product in ET.parse(xml).getroot().findall("Product"):
        fields = {e.tag: (e.text or "").strip() for e in product.iter() if len(e) == 0}
        sku = fields["Item"]
        if sku in by_code:
            for field in ("ItemDesc", "Price", "GTIN", "ImageID"):
                if by_code[sku].get(field) != fields.get(field):
                    raise ValueError(f"Niezgodne warianty {sku}")
        by_code[sku] = fields
    with zipfile.ZipFile(book) as z:
        def sheet(name):
            item = z.getinfo(name)
            if item.file_size > 32_000_000:
                raise ValueError("Przekroczony rozmiar danych")
            return ET.fromstring(z.read(item))
        shared = ["".join(el.itertext()) for el in sheet("xl/sharedStrings.xml")]
        rows = sheet("xl/worksheets/sheet1.xml").findall(".//{*}row")
        data = {}
        for row in rows[2:]:
            record = {}
            for cell in row.findall("{*}c"):
                value = cell.findtext("{*}v")
                if value:
                    col = re.sub(r"\d", "", cell.get("r"))
                    record[col] = shared[int(value)] if cell.get("t") == "s" else value
            if "A" in record:
                data[record["A"]] = record
    if {re.sub(r"^(\d+)\.0$", r"\1", sku) for sku in data} != set(by_code):
        raise ValueError("Różne listy produktów")
    for filename, records in (("xml", by_code), ("excel", data)):
        (target / (filename + ".json")).write_text(json.dumps(records, ensure_ascii=False))
    print("Zgodne kody", len(by_code))


if __name__ == "__main__":
    export(*(Path(arg) for arg in sys.argv[1:]))
