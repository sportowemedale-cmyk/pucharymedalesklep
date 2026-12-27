"""Publish public snapshot and spreadsheet, using locally cached WebP where available."""
import hashlib, csv, json, os, shutil
from pathlib import Path
from urllib.parse import quote
from fetch import CACHE

source=CACHE.parent/'tryumf-snapshot.json'
products=json.loads(source.read_text())
galleries=json.loads((CACHE.parent/'tryumf-galerie.json').read_text())
photos=Path(os.environ.get('TRYUMF_IMAGES','.cache/products'))
output=Path('public/produkty')
output.mkdir(exist_ok=True,parents=True)
local=set()
cdn=set()
def image(url):
    if not url:return ''
    name=hashlib.sha256(url.encode()).hexdigest()[:16]+'.webp'
    if (photos/name).is_file() and (photos/name).stat().st_size:
        if not (output/name).is_file() or (output/name).stat().st_size!=(photos/name).stat().st_size:
            temp=(output/name).with_suffix('.part')
            shutil.copyfile(photos/name,temp)
            temp.replace(output/name)
        local.add(url)
        return '/produkty/'+name
    cdn.add(url)
    return url

def fmt(value):return ('%.2f'%(value/100)).replace('.',',') if value else ''
with Path(os.getenv('REPORT','Asortyment-Tryumf.csv')).open('w',encoding='utf-8-sig',newline='') as f:
    writer=csv.writer(f,delimiter=';')
    writer.writerow(['Kod','Produkt','Wariant','Kategoria','Rodzaj','Cena netto PLN','Cena brutto PLN','Jednostka','Zawartość opakowania','VAT %','Dostępność w dniu odczytu','Odczyt stanu UTC','Sklep','Źródło','Zdjęcie źródłowe','Pozostałe zdjęcia wariantu','Zdjęcia serii'])
    for p in products:
        family=p.get('family',[])
        if p.get('cover'):p['cover']=image(p['cover'])
        if family:p['family']=[image(x) for x in family]
        for v in p['variants']:
            gallery=list(dict.fromkeys([*v.get('images',[]),*galleries.get(v['sku'],[])]))
            writer.writerow([v['sku'],v.get('title',p['name']),v['label'],p['category'],p['subcategory'],fmt(v.get('net')),fmt(v['price']),'JH' if v.get('pack') else 'szt.',v['specs'].get('Opakowanie',''),v.get('vat'),v['availability'],v.get('stockAt',p['updated']),'https://pucharymedalesklep.vercel.app/produkt/'+p['id']+'?sku='+quote(v['sku'],safe=''),v['source'],v['image'],' | '.join(gallery),' | '.join(family)])
            v['image']=image(v['image'])
            if gallery:v['images']=[image(x) for x in gallery]
print('Zdjęcia lokalne',len(local),'CDN',len(cdn))
assert not cdn, 'Brak lokalnych zdjęć'
Path('catalog.json').write_text(json.dumps(products,ensure_ascii=False,separators=(',',':'))+'\n')
