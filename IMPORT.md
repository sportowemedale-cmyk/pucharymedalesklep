# Zasilanie katalogu

Oferta pochodzi z polskiej wersji [Tryumf](https://tryumf.com/). Import z 27 grudnia 2026 r. obejmuje 1 769 kart i 5 906 wariantów. Źródłami są publiczne strony, menu kategorii, mapa witryny i galerie. Plik `catalog.json` zawiera dane, a `public/produkty` zawiera zdjęcia. Nie trzeba po raz kolejny pobierać oferty, żeby uruchomić sklep.

- `sku` wskazuje konkretny wariant. Wielkość liter, znaki plus i ukośniki mają znaczenie dla identyfikacji i eksportu.
- W pliku `price` oznacza grosze brutto, `net` grosze netto, a `pack` cenę za jedną jednostkę handlową. Wielkość opakowania znajdziesz w parametrach wariantu. W panelu ceny wpisuje się w złotych.
- Dostępność i ceny dotyczą momentu odczytu. Przed przyjęciem zamówienia trzeba potwierdzić je u dostawcy. Automatyczna synchronizacja jest wyłączona.
- `source` prowadzi do karty dostawcy. Pola `image` i `images` dotyczą wybranego wariantu, a `cover` i `family` serii. Powiązania z usługami i pasującymi etui korzystają z identyfikatorów lokalnych kart.

### Aktualizacja danych

Do przygotowania nowego odczytu użyj oddzielnej kopii projektu, Pythona 3.12, curl i zależności Node. Ustaw nowe, puste katalogi docelowe dla nowej wersji. Pobieranie korzysta z pamięci podręcznej i można je wznowić. Sprawdź najpierw, czy menu w `tools/tryumf-menu.json` oraz układ kart produktów nadal odpowiadają witrynie. Przejrzyj błędy z `failed.log`, braki w pliku `tryumf-missing-galleries.json`, liczbę modeli, wariantów, ceny opakowań oraz zmiany dostępności przed zastąpieniem obecnych danych. W razie ograniczenia dostępu skrypt przerywa pobieranie.

```sh
python -m pip install lxml Pillow
export TRYUMF_CACHE=.cache/nowy/katalog TRYUMF_IMAGES=.cache/nowy/zdjecia
export REPORT=.cache/nowy/Asortyment-Tryumf.csv
python tools/fetch.py
python tools/tryumf_store.py
python tools/tryumf_galleries.py --fetch
python tools/tryumf_store.py
python tools/pack_tryumf.py
npm test
```

Drugie przeliczenie danych uwzględnia aktualizacje stanów z kart poszczególnych wariantów. Do odtworzenia istniejącego zapisu z kompletem stron i zdjęć można pominąć `fetch.py` i uruchomić `tryumf_galleries.py` bez `--fetch`. Plik CSV służy do porównania sklepu ze źródłem i zawiera odnośniki do zdjęć. W panelu używaj eksportu z panelu. Testy liczebności są oparte na ostatnim sprawdzonym odczycie. Zmiany liczebności wymagają kontroli. Poprzedni import STS jest archiwalny.


## Zasilanie PostgreSQL

1. Uruchom import w osobnym procesie Node z dostępem do prywatnego katalogu mediów. Przed zmianami zrób kopię. Do nowego odczytu ustaw TRYUMF_SNAPSHOT na plik zgodny ze strukturą catalog.json. Dane z innego formatu wymagają mapowania kolumn i jednostek. Nigdy nie mapuj ceny zakupu do price.
2. `npm run import` porównuje kody i ceny, sprawdza duplikaty oraz ścieżki zdjęć bez zapisu. Sprawdź raport, źródło PLN, datę, kody nowych modeli, opakowania i wycofania. Pusty plik, zmiana modelu SKU i ubytek ponad 5% wariantów blokują pełne zastosowanie. Nie uruchamiaj dwóch pełnych zadań jednocześnie.
3. `npm run import -- --apply` inicjuje schemat, a następnie w transakcji aktualizuje katalog i pm_sync. Brakujące modele tracą widoczność, stare warianty w tabeli źródłowej są usuwane, historia zleceń pozostaje. Ręczne kopie edytowanych kart mają pierwszeństwo, więc porównaj je z nowymi wariantami i wycofaniami. Po przerwaniu uruchom tę samą wersję ponownie. Kopie stron po stronie importera Python pozwalają wznowić pobieranie.
4. Po zapisie sprawdź IMPORT_REPORT.md, pm_sync, dziennik zadania i przykładowe karty. Zachowuj raporty poza historią publiczną. Błędy wejścia przed transakcją trafiają do dziennika procesu. Zaktualizuj zatwierdzoną kopię awaryjną catalog.json i zasoby razem. Baza ma pierwszeństwo. Podczas awarii baza cen pozostaje niedostępna.
5. Do zmian przyrostowych użyj panelu i pliku maksymalnie 3 MB. Minimalny nagłówek to `sku;retail_gross_pln`. Możliwe są też product_id, name, category, subcategory, label, image, availability, ean, sport i description. Dla nowych produktów używaj pełnych danych z eksportu wzorcowego. Pusta cena w aktualizacji nie kasuje istniejącej. Brak SKU w częściowym CSV nie wycofuje produktu.
6. Harmonogram jest wyłączony. Dopiero po potwierdzeniu nagłówków i danych ustaw TRYUMF_RETAIL_CSV_URL na zaufany endpoint HTTPS bez przekierowań i dodaj osobny CRON_SECRET. Zewnętrzny harmonogram może wywołać GET /api/admin?sync=1 z nagłówkiem Authorization Bearer zawierającym sekret. Uruchom najpierw podgląd w panelu. Obserwuj logi i wstrzymaj zadanie po zmianie schematu, blokadzie albo błędzie źródła. Ten mechanizm służy wyłącznie do małych aktualizacji. Dla pełnej synchronizacji użyj oddzielnego zadania z punktów 1–4.

## Materiały

W bazowej historii Git jest 8 845 WebP. Kolejne zdjęcia są ignorowane przez Git. Przed wdrożeniem przenieś zasoby do własnego magazynu z zachowaniem ścieżek /produkty/. Wskaż jego adres HTTPS bez końcowego ukośnika w PRODUCT_MEDIA_ORIGIN. Reguła Next.js obsługuje wtedy te adresy przez zewnętrzny magazyn. Nowy import nadal wymaga lokalnej kopii do walidacji. Przy budowaniu paczki wdrożeniowej wyłącz public/produkty dopiero po sprawdzeniu magazynu. Nie kasuj historii współdzielonego repozytorium.

`npm run media` przygotowuje dodatkowe wersje AVIF w .cache/media. Ponowienie pomija gotowe pliki. MEDIA_DIR i MEDIA_LIMIT sterują ścieżką i liczbą. Ustaw negocjację formatu i Vary na Accept po stronie magazynu lub CDN. Do tego czasu sklep podaje lokalne WebP.

### Galeria nagród Tryumf

Na stronie głównej są cztery zdjęcia, a na stronie `/realizacje` i w widoku powiększenia jest osiem. Kafelki otwierają zdjęcia, podpisy prowadzą do kategorii. Zdjęcia producenta są przechowywane lokalnie w `public/tryumf`. W panelu treści można podmienić pierwsze cztery obrazy. Test galerii i FAQ na uruchomionej stronie wykonuje `node tests/gallery.mjs`.

| Plik | Oryginał Tryumf |
| --- | --- |
| galeria/smoki.webp | [Medale-Tryumf-przykladowa-realizacja-2.jpg](https://medal.tryumf.com/wp-content/uploads/2021/02/Medale-Tryumf-przykladowa-realizacja-2.jpg) |
| mob1.webp | [trio-trophies-embla.webp](https://b.assecobs.com/accounts/tryumf/stock/subpages/home-logged/trio-trophies-embla.webp) |
| mob0.webp | [statuetki-embla-hero.webp](https://b.assecobs.com/accounts/tryumf/stock/subpages/home-logged/statuetki-embla-hero.webp) |
| galeria/drakens.webp | [statuetki-na-zamowienie-drakens-ilawa.webp](https://trofeadlaciebie.pl/wp-content/uploads/2023/03/statuetki-na-zamowienie-drakens-ilawa.webp) |
| galeria/polmaraton.webp | [Sniezny-Polmaraton-pod-Gorke-3.jpg](https://medal.tryumf.com/wp-content/uploads/2021/03/Sniezny-Polmaraton-pod-Gorke-3.jpg) |
| galeria/litery.webp | [Medale-Tryumf-przykladowa-realizacja-1.jpg](https://medal.tryumf.com/wp-content/uploads/2021/02/Medale-Tryumf-przykladowa-realizacja-1.jpg) |
| galeria/azur.webp | [Medale-Tryumf-przykladowa-realizacja-3.jpg](https://medal.tryumf.com/wp-content/uploads/2021/02/Medale-Tryumf-przykladowa-realizacja-3.jpg) |
| galeria/piramida.webp | [Medale-Tryumf-przykladowa-realizacja-9.jpg](https://medal.tryumf.com/wp-content/uploads/2021/02/Medale-Tryumf-przykladowa-realizacja-9.jpg) |
