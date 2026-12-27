"""Read each variant's own public gallery and cache product photographs as WebP."""
import argparse
import concurrent.futures as cf
import hashlib
from io import BytesIO
import json
import os
from pathlib import Path
import subprocess
import threading
import time
from urllib.parse import urljoin

from lxml import html
from PIL import Image
from fetch import CACHE, ROOT, file_for, get, read

out = Path(os.environ.get("TRYUMF_IMAGES", ".cache/products"))
out.mkdir(exist_ok=True, parents=True)
snapshot = CACHE.parent / "tryumf-snapshot.json"
prefixes = ("//b.assecobs.com/_img/tryumf/","//static.connector-b2b.com/img/tryumf/")
stop = threading.Event()


def photo_path(url):
    return out / (hashlib.sha256(url.encode()).hexdigest()[:16] + ".webp")


def cache_photo(url):
    file = photo_path(url)
    if stop.is_set() or (file.is_file() and file.stat().st_size):
        return
    if not any(url.startswith("https:"+prefix) for prefix in prefixes):
        raise ValueError(url)
    for size in (url, url.replace("org_if_sml=1", "org_if_sml=0"), url.split("?")[0]):
        time.sleep(0.15)
        result = subprocess.run(
            ["curl", "-sS", "--max-time", "25", "-w", "%{http_code}", size],
            capture_output=True,
        )
        code = result.stdout[-3:]
        if code in [b"403", b"429", b"401"]:
            stop.set()
            raise RuntimeError(f"HTTP {code}, stop")
        if code == b"200" and not result.returncode:
            try:
                with Image.open(BytesIO(result.stdout[:-3])) as im:
                    im.thumbnail((900, 900))
                    temp = file.with_suffix(".tmp")
                    im.save(temp, format="WEBP", quality=89, method=4)
                    temp.replace(file)
                return
            except OSError:
                continue
    print("Błąd zdjęcia", url, flush=True)


def get_gallery(v, path):
    src = read(path)
    main = src[src.find("<main"):src.rfind("</main>")]
    if not main:
        return None
    root = html.fromstring(main)
    pics = list(dict.fromkeys(
        urljoin(ROOT, i.split("?")[0]) + "?org_if_sml=1&w=768"
        for i in root.xpath('//*[@id="lightSlider"]//img/@src') if i.startswith(prefixes)
    ))
    if v["image"] not in pics:
        print("Sprawdź zgodność zdjęć", v["sku"], path, flush=True)
        return None
    return [i for i in pics if i != v["image"]]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--fetch", action="store_true", help="Fetch uncached public variant pages.")
    parser.add_argument("--watch", action="store_true", help="Process an ongoing import as more pages arrive.")
    parser.add_argument("--metadata", action="store_true", help="Build index without downloading images.")
    args = parser.parse_args()
    products = json.loads(snapshot.read_text())
    variants = [v for p in products for v in p["variants"]]
    pending = {v["sku"]: (v, v["source"][len(ROOT):]) for p in products for v in p["variants"]
               if not v.get("images") and v["image"] and v["source"] != p["source"] and v["image"] != p.get("cover")}
    pictures = {}
    seen = set()
    with cf.ThreadPoolExecutor(6) as pool:
        if args.fetch:
            list(pool.map(get, dict.fromkeys(path for v,path in pending.values() if not file_for(path).exists())))
        while True:
            for sku, (v, path) in list(pending.items()):
                if file_for(path).exists():
                    extra = get_gallery(v, path)
                    if extra:
                        pictures[sku] = extra
                    del pending[sku]
            target = CACHE.parent / "tryumf-galerie.json"
            tmp = target.with_suffix(".tmp")
            tmp.write_text(json.dumps(pictures, ensure_ascii=False))
            tmp.replace(target)
            links = {x for v in variants for x in [v["image"], *v.get("images", [])] if x}
            links.update(x for p in products for x in p.get("family", []))
            links.update(x for photos in pictures.values() for x in photos)
            todo = [url for url in links - seen if not photo_path(url).is_file() or not photo_path(url).stat().st_size]
            print(time.strftime("%X"), "fotografie", len(links), "dodatkowe galerie",len(pictures),
                  "pozostało stron", len(pending), "do pobrania",len(todo), flush=True)
            if todo and not args.metadata:
                for _ in pool.map(cache_photo,todo):
                    if stop.is_set():
                        return
            seen.update(links)
            if not args.watch or not pending or (CACHE/"pause").exists() or (CACHE/"end-watch").exists():
                break
            if len(todo) < 15:
                time.sleep(15)
    missing = [v["source"] for v, _ in pending.values()]
    (CACHE.parent / "tryumf-missing-galleries.json").write_text(json.dumps(missing))
    if not args.metadata:
        assert all(photo_path(url).is_file() and photo_path(url).stat().st_size for url in links), "Nie wszystkie pliki są zapisane lokalnie"


if __name__ == "__main__":
    main()
