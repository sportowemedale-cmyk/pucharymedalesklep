# Puchary i Medale

[Sklep testowy](https://pucharymedalesklep.vercel.app) · [Panel](https://pucharymedalesklep.vercel.app/admin) · [Stan wdrożenia](./PROJECT_STATUS.md) · [Dalsze prace](./TODO.md)

Projekt na Vercel Hobby służy wyłącznie do testów. Wpisuj fikcyjne dane. Serwis nie służy do przyjmowania rzeczywistych zamówień ani płatności. Przejście na docelowy hosting, formalności i funkcje sprzedażowe wymagają oddzielnego wdrożenia.

## Praca w panelu

1. Otwórz /admin i wklej prywatny klucz właściciela. Klucz przekazano właścicielowi poza repozytorium. Sesja administratora trwa 4 godziny. Po pracy wyloguj się. Zmiana ADMIN_TOKEN na nowy, losowy sekret i ponowne wdrożenie unieważniają poprzedni dostęp. Pozostałe role są opcjonalne i wymagają osobnych, różnych kluczy.
2. W sekcji **Produkty** wyszukaj symbol. Wybierz model i konkretny wariant. Sprawdź etykietę, zdjęcie i cenę brutto. Puste pole pozostawia opcję zapytania. Możesz wyróżnić model, zablokować import lub przenieść go do archiwum. Zmiany testowe są widoczne na publicznej stronie po odświeżeniu.
3. W **Import CSV** wybierz plik UTF-8 z separatorem średnikowym. Do zmiany cen wystarczą kolumny `sku` oraz `retail_gross_pln`. Przed zmianą cen pobierz aktualny eksport z panelu. Pozostawienie pustej ceny nie kasuje dotychczasowej. W arkuszu ustaw kolumnę SKU jako tekst.
4. Najpierw porównaj podgląd, liczbę zmian, brakujące pozycje i ostrzeżenia. Sprawdź źródło cen przed zaznaczeniem potwierdzenia. Odchylenie powyżej 30% wymaga dodatkowego potwierdzenia. Duplikaty, ujemne ceny oraz błędy blokują import. Rozdziel duże pliki na partie do 3 MB. Panel oferuje eksport katalogu i historię zmian cen.
5. W **Zlecenia** znajdziesz wpisy TEST, treści grawerów, uwagi i daty. Otwórz zlecenie, żeby przypisać pracownika, wpisać koszty, status dostawy i opis kolejnej wersji projektu. Klient testowy w tej samej przeglądarce może zatwierdzić propozycję lub poprosić o zmianę na /konto. Możesz wydrukować kartę do PDF. Nie są wysyłane e-maile.
6. W **Treści** zmienisz główny tytuł, wprowadzenie, komunikat w pasku informacyjnym, dopisek na stronie kontaktowej i pytania FAQ. Pozostałe teksty są w kodzie.

## Uruchomienie lokalne i testy

Node.js 24, npm, Next.js z App Router i TypeScript. Przed pierwszym uruchomieniem skonfiguruj lokalny plik według .env.example. Do prób bez zewnętrznej bazy ustaw PM_FILE_TESTS=1 i własny jednorazowy ADMIN_TOKEN. Ten tryb działa wyłącznie poza Vercel i zapisuje dane tymczasowo pod .next. Nie używaj prawdziwych danych klientów.

```sh
npm ci
npm test
npm run typecheck
npm run lint
npm run build
npm start
```

Skrypty testów przeglądarkowych używają Python Playwright oraz Chromium z /usr/bin/chromium. Uruchom w oddzielnym katalogu na zrzuty, z aktywnym lokalnym serwerem testowym na porcie 3000. Skrypt guest.py zapisuje testowe zlecenia lokalnie. Skrypty browse.py i guest.py zapisują zrzuty w bieżącym katalogu.

```sh
python -m pip install playwright
mkdir -p test-results
(cd test-results && python ../tests/browse.py && python ../tests/guest.py && python ../tests/tryumf.py http://127.0.0.1:3000)
```

Przed zmianami ręcznymi w panelu polecenie `python tests/verify_snapshot.py http://127.0.0.1:3000` porówna wszystkie karty na działającym serwerze z lokalnym plikiem danych oraz sprawdzi wybrane fotografie. Jako argument można też podać adres wdrożenia.

## Katalog Tryumf

[Oferta](https://pucharymedalesklep.vercel.app/katalog) pochodzi z polskiej wersji [Tryumf](https://tryumf.com/). Import z 27 grudnia 2026 r. obejmuje 1 769 kart i 5 906 wariantów. Źródłami są publiczne strony, menu kategorii, mapa witryny i galerie. Plik `catalog.json` zawiera dane, a `public/produkty` zawiera zdjęcia. Nie trzeba po raz kolejny pobierać oferty, żeby uruchomić sklep.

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

## Dane i publikacja

Wersja testowa korzysta z prywatnego Vercel Blob. Zmiany katalogu i szkice mają oddzielne obiekty z kontrolą wersji. Ograniczenia testowe wynoszą 500 szkiców łącznie, 30 na gościa oraz 16 MB na dokument. Brak podłączenia magazynu oznacza tryb odczytu. Do utrzymania systemu poza testami potrzebne będą kopie zapasowe, polityka retencji i monitoring. Wariant PostgreSQL wymaga uruchomienia db/001_storage.sql przed ustawieniem DATABASE_URL. Skrypt db/002_commerce.sql przygotowuje strukturę przyszłej bazy relacyjnej. Przeniesienie zapisów z Blob i przejście na tabele commerce to odrębne zadania.

Wdrożenie wykonano bezpośrednio przez API Vercel. Projekt pucharymedalesklep przyjmuje standardową kompilację Next.js. Repozytorium zawiera pełny catalog.json. Kolejne zmiany wymagają ponownego wdrożenia, ponieważ automatyczne powiązanie GitHub z Vercel nie zostało włączone.

## Docelowa domena

Utrzymaj tymczasowy adres z PUBLIC_INDEX=no. Po przygotowaniu sprzedaży, przeniesieniu na plan dopuszczający handel i wyraźnej decyzji właściciela dodaj wybraną domenę w ustawieniach projektu. Zapisz dotychczasowe rekordy, sprawdź pocztę i TTL. Ustaw NEXT_PUBLIC_SITE_URL na pełny docelowy adres HTTPS bez końcowego ukośnika. Zmień tylko wymagane rekordy hosta sklepu według Vercel, zweryfikuj TLS i przygotuj przekierowania dawnych ścieżek. Włącz PUBLIC_INDEX=yes dopiero na zatwierdzonym hoście po sprawdzeniu adresów kanonicznych, ochrony panelu, mapy i robots.txt. Zadbaj, by tymczasowy host nadal pozostawał poza indeksem. Obecnego DNS nie zmieniono.
