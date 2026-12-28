"""Check the local sitemap, STATIC links from the main pages, fallback states and the private preview policy."""
import re
from html.parser import HTMLParser
from urllib.parse import urlsplit
from urllib.request import urlopen
from urllib.error import HTTPError
import xml.etree.ElementTree as ET

root = "http://localhost:3000"
links=set()
class Links(HTMLParser):
    def handle_starttag(self,tag,attrs):
        href = dict(attrs).get("href","")
        if tag=="a" and href.startswith("/") and not href.startswith("//"):
            links.add(href.split("#")[0])

def get(path,status=200):
    try:
        with urlopen(root+path,timeout=30) as response:
            assert response.status == status
            assert "noindex" in response.headers['x-robots-tag']
            return response.read()
    except HTTPError as exc:
        assert exc.code==status,(path,exc.code)
        return b""

assert b'Disallow: /' in get('/robots.txt')
get('/merchant.xml',404)
get('/admin')
get('/nieistniejacy-produkt',404)
get('/produkt/brak-takiego-modelu',404)
get('/api/admin',401)
for path in ('/','/katalog','/produkt/2100','/personalizacja','/kontakt','/blog','/zestaw','/koszyk','/konto'):
    Links().feed(get(path).decode())
sitemap=ET.fromstring(get('/sitemap.xml'))
urls=[urlsplit(el.text).path for el in sitemap.findall('.//{*}loc')]
assert len([url for url in urls if url.startswith('/produkt/')])==1769
links.update(url for url in urls if not url.startswith('/produkt/'))
for path in sorted(links):
    assert re.match(r'^/[^/]*',path)
    get(path)
print(len(links),'odnośników i stron, mapa witryny, blokady indeksacji, 404 i dostęp do panelu OK')
