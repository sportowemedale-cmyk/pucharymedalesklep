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

Skrypty testów przeglądarkowych używają Python Playwright oraz Chromium z /usr/bin/chromium. Uruchom w oddzielnym katalogu na zrzuty, z aktywnym lokalnym serwerem testowym na porcie 3000. Skrypt guest.py zapisuje testowe zlecenia lokalnie. Oba skrypty zapisują zrzuty w bieżącym katalogu.

```sh
python -m pip install playwright
mkdir -p test-results
(cd test-results && python ../tests/browse.py && python ../tests/guest.py && python ../tests/sts2027.py http://127.0.0.1:3000)
```

## Katalog STS Medale 2027

[Oferta](https://pucharymedalesklep.vercel.app/katalog) pochodzi z [katalogu STS Medale 2027](https://publuu.com/flip-book/681722/2753567). Plik `catalog.json` zawiera 1 109 kart z 4 101 opcjami. Zdjęcia w `public/sts27` wyodrębniono z PDF udostępnionego przez właściciela. W panelu ceny podstawowe podaje się w złotych. Aplikacja przechowuje kwoty w groszach. Opcje różniące się przykrywką, etui, kolorem lub zdobieniem mają własny identyfikator `sku`. Pole `symbol` pozwala wyświetlić wspólny symbol z tabeli. Pole `catalogPage` wskazuje numer wydrukowany w rogu strony, a `catalogPages` także pozostałe wystąpienia.

Przy zmianie ilości koszyk i serwer stosują `tiers` do pojedynczej pozycji. Pierwszą stawką jest cena podstawowa. Pozostałe przedziały są zapisane bezpośrednio w danych. Ręczna zmiana ceny w panelu dotyczy stawki podstawowej. Obowiązują też minimum `minQty` i wielokrotność `qtyStep`. Pozycje z telefonicznym ustaleniem kwoty lub indywidualnym projektem mają `price: null`. Zakres dodatkowych usług opisano na kartach produktów. Wycena pracowni obejmuje dodatkowe prace i dostawę.

Importer rozpoznaje konkretny układ oryginalnego PDF `2027_cover_STS medale_PL.pdf`. Wymaga Pythona 3.12, PyMuPDF 1.26.6 oraz zależności Node projektu. Do odtworzenia danych w wydzielonym katalogu użyj następujących poleceń.

```sh
python -m pip install PyMuPDF==1.26.6
python tools/sts2027/generate.py "/ścieżka/2027_cover_STS medale_PL.pdf"
npm test
```

Wyniki znajdziesz w `.cache/sts2027`. Opcja `--data-only` pomija ponowne kodowanie zdjęć. Importer sprawdza plik źródłowy, obecność pozycji na stronach cennika, powtórzenia i kwoty w tabelach. Po weryfikacji skopiuj nową wersję `catalog.json` oraz odpowiednie obrazy z `sts27` do `public/sts27`. Zestawienie `Katalog-STS-2027.csv` służy do sprawdzania cen, minimalnych ilości i linków. Do edycji w panelu używaj eksportu z panelu. Dotychczasowe skrypty dla strony Tryumf są archiwalne. Automatyczny import zewnętrzny pozostaje wyłączony.

## Dane i publikacja

Wersja testowa korzysta z prywatnego Vercel Blob. Zmiany katalogu i szkice mają oddzielne obiekty z kontrolą wersji. Ograniczenia testowe wynoszą 500 szkiców łącznie, 30 na gościa oraz 16 MB na dokument. Brak podłączenia magazynu oznacza tryb odczytu. Do utrzymania systemu poza testami potrzebne będą kopie zapasowe, polityka retencji i monitoring. Wariant PostgreSQL wymaga uruchomienia db/001_storage.sql przed ustawieniem DATABASE_URL. Skrypt db/002_commerce.sql przygotowuje strukturę przyszłej bazy relacyjnej. Przeniesienie zapisów z Blob i przejście na tabele commerce to odrębne zadania.

Wdrożenie wykonano bezpośrednio przez API Vercel. Projekt pucharymedalesklep przyjmuje standardową kompilację Next.js. Repozytorium zawiera pełny catalog.json. Kolejne zmiany wymagają ponownego wdrożenia, ponieważ automatyczne powiązanie GitHub z Vercel nie zostało włączone.

## Docelowa domena

Utrzymaj tymczasowy adres z PUBLIC_INDEX=no. Po przygotowaniu sprzedaży, przeniesieniu na plan dopuszczający handel i wyraźnej decyzji właściciela dodaj wybraną domenę w ustawieniach projektu. Zapisz dotychczasowe rekordy, sprawdź pocztę i TTL. Ustaw NEXT_PUBLIC_SITE_URL na pełny docelowy adres HTTPS bez końcowego ukośnika. Zmień tylko wymagane rekordy hosta sklepu według Vercel, zweryfikuj TLS i przygotuj przekierowania dawnych ścieżek. Włącz PUBLIC_INDEX=yes dopiero na zatwierdzonym hoście po sprawdzeniu adresów kanonicznych, ochrony panelu, mapy i robots.txt. Zadbaj, by tymczasowy host nadal pozostawał poza indeksem. Obecnego DNS nie zmieniono.
