"""Owner-only comparison, never include the resulting CSV in a web deployment."""
import csv,json,sys
from pathlib import Path
if len(sys.argv)!=3:
    raise SystemExit('review_prices.py kwoty.json /folder-poza-repo/przeglad.csv')
values=json.loads(Path(sys.argv[1]).read_text())
dest=Path(sys.argv[2]).resolve()
if Path.cwd().resolve() in dest.parents:
    raise SystemExit('Zapisz plik poza repozytorium.')
products=json.loads(Path('catalog.json').read_text())
with dest.open('w',encoding='utf-8-sig',newline='') as handle:
    out=csv.writer(handle,delimiter=';')
    out.writerow(['sku','retail_gross_pln','orientacyjna_brutto_pln_za_sztuke','nazwa','wariant','kategoria','data_pobrania','zdjecie','zrodlo'])
    for p in products:
        for v in p['variants']:
            n=values.get(v['sku'])
            price=f'{n//100},{n%100:02d}' if n else ''
            row=[v['sku'],'',price,p['name'],v['label'],p['category'],p['updated'][:10],v['image'],v['source']]
            out.writerow(["'"+s if s.startswith(('=','+','-','@','\t','\r')) else s for s in row])
with dest.open(encoding='utf-8-sig') as handle:
    rows=list(csv.DictReader(handle,delimiter=';'))
    assert len({r['sku'] for r in rows})==sum(len(p['variants']) for p in products)
    assert not any(r['retail_gross_pln'] for r in rows)
    print(len(rows),sum(bool(r['orientacyjna_brutto_pln_za_sztuke']) for r in rows))
