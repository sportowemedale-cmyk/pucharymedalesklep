import json
import os
import sys
from pathlib import Path

import fitz

doc = fitz.open(sys.argv[1])
out = Path("sts27")
out.mkdir(exist_ok=True)
Path("imgs").mkdir(exist_ok=True)
for idx, (name, ref) in enumerate(json.loads(Path("photos.json").read_text()).items()):
    path = "imgs/" + name + ".png"
    if (out / name).is_file() or os.path.isfile(path):
        continue
    if ref[0] == "img":
        _, xref, mask = ref
        pix = fitz.Pixmap(doc, xref)
        if pix.colorspace.n != 3:
            pix = fitz.Pixmap(fitz.csRGB, pix)
        if mask:
            m = fitz.Pixmap(doc, mask)
            if m.width == pix.width and m.height == pix.height:
                pix = fitz.Pixmap(pix, m)
            else:
                print("diff mask", name)
    else:
        pix = doc[ref[0] - 1].get_pixmap(
            matrix=fitz.Matrix(3, 3), clip=fitz.Rect(*ref[1:])
        )
    pix.save(path)
    if idx % 200 == 0:
        print("export", idx, flush=True)
