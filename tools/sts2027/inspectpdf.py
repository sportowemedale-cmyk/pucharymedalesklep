import json
import sys
from pathlib import Path

import fitz

doc = fitz.open(sys.argv[1])
out = {}
for i, p in enumerate(doc, 1):
    t = []
    for block in p.get_text(
        "dict", flags=fitz.TEXTFLAGS_DICT & ~fitz.TEXT_PRESERVE_IMAGES
    )["blocks"]:
        for l in block["lines"]:
            for s in l["spans"]:
                val = s["text"].strip()
                if val:
                    t.append(
                        [
                            round(s["origin"][0], 1),
                            round(s["origin"][1], 1),
                            val,
                            round(s["size"], 1),
                            s["font"].split("-")[-1],
                            round(s["bbox"][2], 1),
                        ]
                    )
    ims = [
        [int(a[0]), *[round(f, 1) for f in r], a[2], a[3], a[1]]
        for a in p.get_images()
        if a[2] > 50 and a[3] > 45
        for r in p.get_image_rects(a[0])
        if r.width > 22 and r.height > 23
    ]
    out[i] = {"t": sorted(t, key=lambda z: (round(z[1]), z[0])), "im": ims}
    if i % 10 == 0:
        print(i, flush=True)
Path("raw.json").write_text(json.dumps(out, ensure_ascii=False))
