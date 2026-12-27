# Puchary i Medale

[Sklep testowy](https://pucharymedalesklep.vercel.app) · [Panel](https://pucharymedalesklep.vercel.app/admin) · [Stan wdrożenia](./PROJECT_STATUS.md) · [Dalsze prace](./TODO.md)

Projekt na Vercel Hobby służy wyłącznie do testów. Wpisuj fikcyjne dane. Serwis nie służy do przyjmowania rzeczywistych zamówień ani płatności. Przejście na docelowy hosting, formalności i funkcje sprzedażowe wymagają oddzielnego wdrożenia.

## Praca w panelu

1. Otwórz /admin i wklej prywatny klucz właściciela. Klucz przekazano właścicielowi poza repozytorium. Sesja administratora trwa 4 godziny. Po pracy wyloguj się. Zmiana ADMIN_TOKEN na nowy, losowy sekret i ponowne wdrożenie unieważniają poprzedni dostęp. Pozostałe role są opcjonalne i wymagają osobnych, różnych kluczy.
2. W sekcji **Produkty** wyszukaj symbol. Wybierz model i konkretny wariant. Sprawdź etykietę, zdjęcie i cenę brutto. Puste pole pozostawia opcję zapytania. Możesz wyróżnić model, zablokować import lub przenieść go do archiwum. Zmiany testowe są widoczne na publicznej stronie po odświeżeniu.
3. W **Import CSV** wybierz plik UTF-8 z separatorem średnikowym. Do zmiany cen wystarczą kolumny `sku` oraz `retail_gross_pln`. W przekazanym osobno pliku do weryfikacji uzupełnij drugą kolumnę tylko dla potwierdzonych cen detalicznych brutto PLN za właściwą jednostkę. Program pomija kolumnę z kwotami orientacyjnymi i pozostałe kolumny pomocnicze. Pozostawienie pustej ceny nie kasuje dotychczasowej. W arkuszu ustaw kolumnę SKU jako tekst.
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

Skrypty testów przeglądarkowych używają Python Playwright oraz Chromium z /usr/bin/chromium. Uruchom w oddzielnym katalogu na zrzuty, z aktywnym lokalnym serwerem testowym na porcie 3000. Skrypt guest.py zapisuje testowe zlecenia lokalnie. Oba skrypty zapisują zrzuty w bieżącym katalogu. Środowisko testowe musi mieć dostęp HTTPS do b.assecobs.com.

```sh
python -m pip install playwright
mkdir -p test-results
(cd test-results && python ../tests/browse.py && python ../tests/guest.py)
```

## Aktualizacja publicznego katalogu Tryumf

Na serwerze kod czyta catalog.json i nakłada zmiany z magazynu. Właściciel potwierdził uprawnienie do korzystania ze zdjęć. Dla niezależnych wdrożeń sprawdź własne uprawnienia. Importer korzysta z publicznych pozycji oraz parametrów. Nie loguje się do systemu partnera. Przed następnym pobraniem sprawdź zakres upoważnienia, aktualne zasady dostawcy i robots.txt. Gdy pojawi się oficjalny feed, preferuj dane zatwierdzone dla partnera.

```sh
python -m pip install lxml
export TRYUMF_CACHE=".cache/aktualizacja-$(date +%Y%m%d)"
python tools/fetch.py
python tools/extract.py
python tools/audit_catalog.py
```

Wznów ten sam przebieg z tym samym katalogiem cache. Do nowej aktualizacji użyj nowego katalogu. Importer wstrzymuje pobieranie przy 401, 403 lub 429. Sprawdź podstawę odmowy przed jakimkolwiek wznowieniem. Porównaj report.json, preview.json, failed.log i katalog pomocniczy catalog.next.json. Obserwuj liczbę SKU, kolor, grupowanie wersji, kompletność zdjęć i jednostkę handlową. Poniższe polecenia wykonaj dopiero po ocenie różnic.

```sh
python tools/audit_catalog.py --apply
npm test
npm run build
```

Tryb apply wykonuje lokalny backup, pozostawia brakujące pozycje i zatwierdzone ceny, sprawdza duże spadki i zapisuje catalog.json. Po weryfikacji zmian wykonaj commit i wdrożenie. Pełne nadpisania modelu w panelu mają pierwszeństwo, więc porównaj je z nową wersją bazy. Plik orientacyjnych kwot powstaje w katalogu nadrzędnym cache. Nigdy nie publikuj go w repozytorium. Porównanie właścicielskie można wygenerować poza repozytorium poleceniem `python tools/review_prices.py .cache/tryumf-orientacyjne.json ../Tryumf-do-weryfikacji.csv`.

Automatyzacja CSV wymaga zatwierdzonego źródła HTTPS w TRYUMF_RETAIL_CSV_URL i losowego CRON_SECRET. Po testach można skonfigurować Vercel Cron dla `/api/admin?sync=1` raz dziennie. Endpoint rozpoznaje nagłówek Authorization Bearer ustawiany przez Vercel. Nie aktywowano harmonogramu ani nie zatwierdzono żadnego źródła cen.

## Dane i publikacja

Wersja testowa korzysta z prywatnego Vercel Blob. Zmiany katalogu i szkice mają oddzielne obiekty z kontrolą wersji. Ograniczenia testowe wynoszą 500 szkiców łącznie, 30 na gościa oraz 16 MB na dokument. Brak podłączenia magazynu oznacza tryb odczytu. Do utrzymania systemu poza testami potrzebne będą kopie zapasowe, polityka retencji i monitoring. Wariant PostgreSQL wymaga uruchomienia db/001_storage.sql przed ustawieniem DATABASE_URL. Skrypt db/002_commerce.sql przygotowuje strukturę przyszłej bazy relacyjnej. Przeniesienie zapisów z Blob i przejście na tabele commerce to odrębne zadania.

Wdrożenie wykonano bezpośrednio przez API Vercel. Projekt pucharymedalesklep przyjmuje standardową kompilację Next.js. Repozytorium zawiera pełny catalog.json. Kolejne zmiany wymagają ponownego wdrożenia, ponieważ automatyczne powiązanie GitHub z Vercel nie zostało włączone.

## Docelowa domena

Utrzymaj tymczasowy adres z PUBLIC_INDEX=no. Po przygotowaniu sprzedaży, przeniesieniu na plan dopuszczający handel i wyraźnej decyzji właściciela dodaj wybraną domenę w ustawieniach projektu. Zapisz dotychczasowe rekordy, sprawdź pocztę i TTL. Ustaw NEXT_PUBLIC_SITE_URL na pełny docelowy adres HTTPS bez końcowego ukośnika. Zmień tylko wymagane rekordy hosta sklepu według Vercel, zweryfikuj TLS i przygotuj przekierowania dawnych ścieżek. Włącz PUBLIC_INDEX=yes dopiero na zatwierdzonym hoście po sprawdzeniu adresów kanonicznych, ochrony panelu, mapy i robots.txt. Zadbaj, by tymczasowy host nadal pozostawał poza indeksem. Obecnego DNS nie zmieniono.
