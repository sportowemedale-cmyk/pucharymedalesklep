"""Reproduce the 2027 data in an isolated staging directory with PyMuPDF 1.26.6."""

import argparse
import hashlib
import json
import subprocess
import sys
from pathlib import Path

parser = argparse.ArgumentParser()
parser.add_argument("source", type=Path)
parser.add_argument("--data-only", action="store_true")
args = parser.parse_args()
source = args.source.resolve(strict=True)
if (
    hashlib.sha256(source.read_bytes()).hexdigest()
    != "0ee4883c202e9958de4cb8bebd42437f485766f0918528b5ebc09e2ed87aa52f"
):
    raise SystemExit(
        "Importer wymaga oryginalnego wydania STS 2027. Sprawdź układ stron przed zmianą źródła."
    )
scripts = Path(__file__).resolve().parent
stage = scripts.parents[1] / ".cache" / "sts2027"
stage.mkdir(parents=True, exist_ok=True)
for step in ("inspectpdf", "build", "prepare", "verify"):
    subprocess.run(
        [sys.executable, scripts / (step + ".py"), source], cwd=stage, check=True
    )
if not args.data_only:
    subprocess.run(
        [sys.executable, scripts / "extract.py", source], cwd=stage, check=True
    )
    subprocess.run(["node", scripts / "images.mjs"], cwd=stage, check=True)
    for name in json.loads((stage / "photos.json").read_text()):
        assert (stage / "sts27" / name).stat().st_size > 0
print("Zapisano pliki w", stage)
