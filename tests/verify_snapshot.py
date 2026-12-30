"""Compare the public snapshot and photos before manual overrides or stock updates."""

import concurrent.futures
import json
from pathlib import Path
import subprocess
import sys
import urllib.parse

ROOT = Path(__file__).resolve().parents[1]


def public_models():
    # Keep one source of truth for products offered after a supplier import.
    command = [
        str(ROOT / "node_modules" / ".bin" / "tsx"),
        "-e",
        "import {publicOffer} from './lib/publicOffer';"
        "import {readFileSync} from 'node:fs';"
        "const raw=JSON.parse(readFileSync('catalog.json','utf8'));"
        "process.stdout.write(JSON.stringify(publicOffer(raw)))",
    ]
    return json.loads(subprocess.check_output(command, cwd=ROOT))


def verify(base):
    def fetch(path):
        return subprocess.check_output(
            ["curl", "-fsSL", "--compressed", "--max-time", "35", "--retry", "2", base + path]
        )

    def compare_models(batch):
        # The API returns all variants of a model for any single matching SKU.
        query = urllib.parse.urlencode(
            {"skus": ",".join(p["variants"][0]["sku"] for p in batch)}
        )
        result = json.loads(fetch("/api/products?" + query))["products"]
        actual = {p["id"]: p for p in result}
        assert len(result) == len(actual) == len(batch), query
        for model in batch:
            assert actual.get(model["id"]) == model, model["id"]
        return len(batch)

    def compare_photo(path):
        assert path.startswith("/produkty/") and ".." not in path, path
        data = (ROOT / "public" / path.lstrip("/")).read_bytes()
        assert data and fetch(path) == data, path
        return 1

    models = public_models()
    photos = set()
    required = set()
    for model in models:
        photos.update([model.get("cover"), *model.get("family", [])])
        for option in model["variants"]:
            photos.update([option["image"], *option.get("images", [])])
            if model["category"] == "Dyplomy" or option["sku"] in {"RP3015", "ME001/S-LUX", "3163B"}:
                required.update([option["image"], *option.get("images", [])])
    sample = set(sorted(filter(None, photos))[::95]) | required
    assert json.loads(fetch("/api/products"))["count"] == len(models)
    batches = [models[j:j + 80] for j in range(0, len(models), 80)]
    with concurrent.futures.ThreadPoolExecutor(4) as pool:
        print("Zgodne modele", sum(pool.map(compare_models, batches)), flush=True)
        print("Zgodne pliki zdjęć", sum(pool.map(compare_photo, sorted(sample))), flush=True)


if __name__ == "__main__":
    verify(sys.argv[1].rstrip("/") if len(sys.argv) > 1 else "http://127.0.0.1:3000")
