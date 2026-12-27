"""Fetch the public Polish Tryumf catalog with a bounded queue and resumable gzip cache."""

import concurrent.futures as cf
import gzip
import json
import os
import re
import subprocess
import sys
import threading
import time
import urllib.parse
from html import unescape
from pathlib import Path

ROOT = "https://tryumf.com/"
MENU = json.loads(Path(__file__).with_name("tryumf-menu.json").read_text())
SECTIONS = list(dict.fromkeys(
    [path for group in MENU.values() for path in group]
    + ["nowosci-w-sklepie", "bestsellers", "best-price"]
))
CACHE = Path(os.environ.get("TRYUMF_CACHE", ".cache/tryumf"))
CACHE.mkdir(exist_ok=True, parents=True)
lock = threading.Lock()
next_time = 0


def file_for(path):
    return CACHE / (urllib.parse.quote(path, safe="") + ".gz")


def read(path):
    return gzip.decompress(file_for(path).read_bytes()).decode("utf8")


def get(path):
    global next_time
    cache = file_for(path)
    if cache.exists():
        return read(path)
    if (
        not re.fullmatch(r"(?:[A-Za-z0-9._/-]|%[89a-fA-F][a-fA-F0-9])+(?:\?[a-zA-Z0-9_%=&-]+)?", path)
        or ".." in path
        or path.startswith(("search", "client", "/", "contact"))
    ):
        raise ValueError(path)
    for i in range(3):
        with lock:
            if (CACHE / "pause").exists():
                return ""
            if next_time > time.monotonic():
                time.sleep(next_time - time.monotonic())
            next_time = time.monotonic() + max(
                0.43, float(os.getenv("TRYUMF_INTERVAL", "0.75"))
            )
        job = subprocess.run(
            [
                "curl",
                "-sS",
                "--compressed",
                "--max-time",
                "35",
                "-w",
                "%{http_code}",
                ROOT + path,
            ],
            capture_output=True,
        )
        code = job.stdout[-3:].decode("ascii", "ignore")
        if code == "200" and not job.returncode:
            body = job.stdout[:-3]
            if b"</html>" in body or b"</urlset>" in body or b"User-agent:" in body:
                dst = cache.with_suffix(".part")
                dst.write_bytes(gzip.compress(body, compresslevel=2))
                dst.replace(cache)
                return body.decode("utf8")
        if code in ("401", "403", "429"):
            with lock:
                (CACHE / "pause").touch()
            raise RuntimeError(f"{path} HTTP {code}, stop")
        if code in ("404", "301", "302", "410"):
            break
        time.sleep(2**i)
    print("ERROR", path, code, flush=True)
    with lock, open(CACHE / "failed.log", "a") as log:
        print(time.time(), path, code, file=log)
    return ""


def structured(source):
    for s in re.findall(
        r'<script[^>]*type=["\']application/ld\+json[\'"][^>]*>(.*?)</script>',
        source,
        re.S | re.I,
    ):
        try:
            yield json.loads(s)
        except ValueError:
            pass


def section(path):
    src = get(path)
    links = []
    for obj in structured(src):
        if obj.get("@type") == "ItemList":
            links.extend(
                x["url"][len(ROOT) :]
                for x in obj.get("itemListElement", [])
                if isinstance(x,dict) and x.get("url", "").startswith(ROOT)
            )
    pages = {}
    for href in re.findall(r'href="/([^"]*?page=\d+[^"]*)"', src):
        href = unescape(href)
        if href.split("?")[0] != path:
            continue
        match = re.search(r"[?&]page=(\d+)", href)
        if match:
            pages[int(match[1])] = href
    n = max(pages or [1])
    return links, [
        re.sub(r"([?&])page=\d+", lambda m: m[1] + "page=" + str(i), pages[n])
        for i in range(2, n + 1)
    ]


def run():
    import urllib.robotparser

    rp = urllib.robotparser.RobotFileParser()
    rp.parse(get("robots.txt").splitlines())
    source = re.findall(r"<loc>https://tryumf.com/([^<]+)</loc>", get("sitemap_pl.xml"))
    seed = "2100 mmc2040 rp8000 1042-n 9201 mmc5550 2101 gs811-32 w792-pl".split()
    seed = [s for s in seed if s in source]
    seen = set()

    def batch(obj, paths):
        paths = [
            p
            for p in dict.fromkeys(paths)
            if p not in seen and rp.can_fetch("*", ROOT + p)
        ]
        seen.update(paths)
        print("FETCH", obj.__name__, len(paths), "pages", flush=True)
        out = []
        for start in range(0, len(paths), 40):
            if (CACHE / "pause").exists():
                sys.exit(0)
            for result in pool.map(obj, paths[start : start + 40]):
                if obj != get:
                    out.append(result)
            print(
                "CHUNK",
                min(start + 40, len(paths)),
                time.strftime("%H:%M:%S"),
                flush=True,
            )
        return out

    with cf.ThreadPoolExecutor(5) as pool:
        batch(get, seed)
        cats = batch(section, SECTIONS)
        print(
            "Sections",
            [(s, len(u), len(n) + 1) for s, (u, n) in zip(SECTIONS, cats)],
            flush=True,
        )
        batch(get, [u for urls, n in cats for u in urls[:3]])
        pages = batch(section, [link for urls, links in cats for link in links])
        from itertools import zip_longest

        urls = list(
            dict.fromkeys(
                u
                for col in zip_longest(*(urls for urls, n in cats + pages))
                for u in col
                if u
            )
        )
        print("Listing", len(urls), flush=True)
        (CACHE / "listed.json").write_text(json.dumps(urls))
        candidates = [
            u
            for u in source
            if u not in urls
            and re.search(
                r"^(?:[a-z]{0,5}\d|wing|mlv?-|closetome$|dew/stat|ourgift$|promise$|figurka-|tenis-stolowy-z-grawerowaniem-|wr-|wl-|sl-|bl-|bty/|cpx|ps/|boxmedal|plsd|kr-|rfxr/|etui-h|trofeum-|znaczek-|wklejka-|krazek-|tasma-|rura-|podstawka-|shield-pl|disc$|simply$)",
                u,
            )
        ]
        batch(get, candidates)
        batch(get, urls)


if __name__ == "__main__":
    run()
