"""Rebuild retail test snapshot from cached Polish Tryumf pages. No partner prices."""
from pathlib import Path
import datetime as dt
import json, re
from collections import Counter
from urllib.parse import urljoin
from extract import clean, parse, text, at, dump, money, TOP
from fetch import section, ROOT, CACHE, read, file_for
from lxml import html

menu=json.loads(Path(__file__).with_name('tryumf-menu.json').read_text())
names={'statuetki-szklane':'Statuetki szklane','katalog-2027':'Katalog 2027','puchary':'Puchary','dyplomy':'Dyplomy','statuetki':'Statuetki','medale':'Medale','elementy-i-akcesoria':'Akcesoria','wyprzedazowe':'Wyprzedaż','produkty-z-usluga':'Produkty z usługą'}
sections={}
for path in dict.fromkeys([s for group in menu.values() for s in group]+['nowosci-w-sklepie','bestsellers','best-price']):
    sections[path]=[]
    if file_for(path).exists():
        items,pages=section(path)
        sections[path]=list(dict.fromkeys(items+sum([section(pg)[0] for pg in pages if file_for(pg).exists()],[])))
        missing=[pg for pg in pages if not file_for(pg).exists()]
        if missing:print('Brak stron',path,len(missing))
listed=set(x for group in sections.values() for x in group)
paths=set(re.findall(r'<loc>https://tryumf.com/(.*?)</loc>',read('sitemap_pl.xml')))|listed
stamp=lambda path:dt.datetime.fromtimestamp(file_for(path).stat().st_mtime,dt.timezone.utc).isoformat(timespec='seconds')
rows=[]
seen=set()
skipped=[]
ids=set()
def amount(box,mode):
    m=re.search(r'([\d ]+,\d\d) zł '+mode,text(box))
    return int(m[1].replace(' ','').replace(',','')) if m else None

def stock(el):
    title=text(at(el,'.//*[@class="stock-name"]'))
    state=text(at(el,'.//*[@class="stock-info"]'))
    return title,re.sub(r'\(\s*(.*?)\s*\)',r'(\1)',state or title)

for path in sorted(paths,key=lambda x:(TOP.index(x) if x in TOP else 100,x)):
    if not file_for(path).exists():continue
    src=read(path)
    if 'abs-product-page-header' not in src[src.find('<main'):src.rfind('</main>')]:continue
    item=parse(src,path,stamp(path),{},skipped,seen)
    if not item:continue
    assert item['id'] not in ids, path
    ids.add(item['id'])
    root=html.fromstring(src[src.find('<main'):src.rfind('</main>')])
    gallery=list(dict.fromkeys(urljoin(ROOT,url.split('?')[0])+'?org_if_sml=1&w=768'
        for url in root.xpath('.//*[@id="lightSlider"]//img/@src')
        if url.startswith(('//b.assecobs.com/_img/tryumf/','//static.connector-b2b.com/img/tryumf/'))))
    if gallery:
        item['cover']=gallery[0]
        if all(v['image']!=gallery[0] for v in item['variants']):
            item['family']=gallery
    els=root.xpath('.//*[@class="variant-product"]')
    bysku={text(at(el,'.//*[@class="abs-catalog-index"]')).removeprefix('Symbol:').strip():el for el in els}
    for v in item['variants']:
        sku=v['sku']
        if not els and sku!=item['variants'][0]['sku']:
            v['availability']='Wariant nieaktywny'
            v['stock']='Brak'
            continue
        el=bysku[sku] if els else root
        box=at(el,'.//*[contains(@class,"abs-item-price-box")]')
        unit=text(at(box,'.//*[@class="abs-price-unit"]')).strip('/ ')
        assert unit in ('szt','JH'),(sku,unit)
        v['net']=amount(box,'netto')
        v['price']=money(box)
        rate=re.search(r'(\d+)% VAT',text(box))
        if rate:v['vat']=int(rate[1])
        assert v['net'] and v['price'],sku
        if unit=='JH':
            v['pack']=True
            per=at(box,'.//*[@class="abs-item-price-gross"]')
            v['pieceGross']=money(per)
            base=amount(at(box,'.//*[@class="abs-item-price-net"]'),'netto')
            size=round(v['net']/base) if base else None
            if size and size*base==v['net'] and size>1:
                v['specs']['Opakowanie']=str(size)+' szt.'
                v['label']=v['label'].replace('opakowanie zbiorcze','karton '+str(size)+' szt.')
            else:v['specs']['Opakowanie']='Jednostka handlowa (JH)'
        v['stock'],v['availability']=stock(el)
        v['title']=text(at(el,'.//h3')) or text(at(root,'.//h1'))
    if len(item['variants'])==1:
        item['name']=clean(item['variants'][0]['title']) or item['name']
    elif path=='9261-k':
        item['name']='Puchar plastikowy srebrno-niebieski'
    if len(item['variants'])>1:
        item['name']=re.sub(r' w kolorze (?:złotym|srebrnym|brązowym)\b','',item['name'],flags=re.I)
        if any('grawer' in v.get('title','').lower() for v in item['variants']):
            item['name']=re.sub(r' – (?:druk|z nadrukiem kolorowym) Luxorjet','',item['name'],flags=re.I)
            item['name']=re.sub(r'z nadrukiem kolorowym Luxorjet','z personalizacją',item['name'],flags=re.I)
    for attr in root.xpath('.//li[@data-attribute-id]'):
        if text(attr).startswith('Usługi'):
            for href in attr.xpath('.//a/@href'):
                link=urljoin(ROOT,href)
                if link.startswith(ROOT) and link!=item['source']:
                    item['serviceSource']=link
    # Newer snapshots from a variant page also contain stock for its siblings.
    sources={v['source'][len(ROOT):] for v in item['variants']}
    cached=[k for k in sources if file_for(k).exists()]
    if cached:
        latest=max(cached,key=lambda k:file_for(k).stat().st_mtime)
        if stamp(latest)>item['updated']:
            fresh=read(latest)
            main=html.fromstring(fresh[fresh.find('<main'):fresh.rfind('</main>')])
            by_code={v['sku']:v for v in item['variants']}
            for row in main.xpath('.//*[@class="variant-product"]'):
                key=text(at(row,'.//*[@class="abs-catalog-index"]')).removeprefix('Symbol:').strip()
                if key in by_code:
                    v=by_code[key]
                    if stock(row)[0]:
                        v['stock'],v['availability']=stock(row)
                        v['stockAt']=stamp(latest)

    groups={}
    for s,n in names.items():
        subs=[t for k,t in menu[s].items() if k!=s and path in sections[k]]
        if s=='statuetki':subs=[t.removeprefix('Statuetki ').capitalize() if t.startswith('Statuetki ') else t for t in subs]
        if path in sections[s]:groups[n]=subs
    if item['subcategory']=='Wstążki' or path in sections['wstazki']:
        groups['Wstążki']=[t for t in groups.get('Akcesoria',[]) if t.startswith('Wstążki ') and t!='Wstążki']
    if path in sections['figurki-plastikowe'] or item['category']=='Figurki':
        groups['Figurki']=[t for t in groups.get('Akcesoria',[]) if 'pręt' in t.lower() or 'gwint' in t.lower()]
    cat=next((x for x in ['Wstążki','Figurki','Statuetki szklane','Statuetki','Puchary','Dyplomy','Medale','Akcesoria'] if x in groups and (x!='Medale' or item['category']!='Akcesoria')),item['category'])
    if cat=='Trofea' and item['subcategory']=='Szklane':cat='Statuetki szklane'
    item['category']=cat
    if not groups.get(cat):groups[cat]=[item['subcategory']]
    item['subcategory']=groups[cat][0]
    item['groups']=groups
    item['alsoIn']=[s for s in groups if s!=cat]
    sports=[t for k,t in menu['trofea-sportowe'].items() if k!='trofea-sportowe' and path in sections[k]]
    if sports:
        item['sports']=sports
        item['sport']=sports[0]
    if path in sections['best-price']:item['bestPrice']=True
    if path in sections['nowosci-w-sklepie']:item['isNew']=True
    if path in sections['bestsellers']:item['bestseller']=True
    item['order']={n:sections[s].index(path) for s,n in names.items() if path in sections[s]}
    rows.append(item)
by_source={p['source']:p for p in rows}
by_code={v['sku']:p for p in rows for v in p['variants']}
for p in rows:
    service=by_source.get(p.pop('serviceSource',None))
    if service:p['serviceId']=service['id']
    for v in p['variants']:
        case=by_code.get(v['specs'].get('Pasuje do etui'))
        if case:v['caseId']=case['id']
print('Z usługą',sum('serviceId' in p for p in rows),'Etui',sum('caseId' in v for p in rows for v in p['variants']))
print('Brakujące', listed-set(p['source'][len(ROOT):] for p in rows),skipped[:5])
print('Karty',len(rows),len(seen),Counter(p['category'] for p in rows))
print('Sekcje',[(n,len(sections[s]),sum(n in p['groups'] for p in rows)) for s,n in names.items()])
print('Stany',Counter(v.get('stock') for p in rows for v in p['variants']))
print('JH',Counter(v['specs']['Opakowanie'] for p in rows for v in p['variants'] if v.get('pack')))
print('Zdjęcia',sum(not v['image'] for p in rows for v in p['variants']))
assert len(seen)>=5906 and not skipped and not listed-set(p['source'][len(ROOT):] for p in rows)
dump(CACHE.parent/'tryumf-snapshot.json',rows)
