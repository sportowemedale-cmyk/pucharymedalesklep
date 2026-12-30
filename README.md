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
python tests/purchase.py http://127.0.0.1:3000
python tests/addons.py http://127.0.0.1:3000
```

Przed zmianami ręcznymi w panelu polecenie `python tests/verify_snapshot.py http://127.0.0.1:3000` porówna wszystkie karty na działającym serwerze z lokalnym plikiem danych oraz sprawdzi wybrane fotografie. Jako argument można też podać adres wdrożenia.

## Aktualizacja oferty

[Oferta](https://pucharymedalesklep.vercel.app/katalog) zawiera 1 869 kart z 6 116 symbolami. Wersja bazowa pochodzi z 29 grudnia 2026 r. W pliku `catalog.json` kwoty są w groszach. Cena opakowania odnosi się do jednej jednostki handlowej, a w panelu kwoty podaje się w złotych. Identyfikator wariantu zachowuje ukośniki oraz znak plus.

### Codzienna synchronizacja

- Vercel Cron wywołuje `GET /api/partner` raz dziennie w godzinie 05 UTC. Hobby może przesunąć wykonanie w obrębie tej godziny. Właściciel może też użyć przycisku „Odśwież ofertę” w przeglądzie panelu. Widoczne są czas odczytu źródła, liczby symboli i historia operacji.
- Używane sekrety produkcyjne to `TRYUMF_USER`, `TRYUMF_PASS`, `CRON_SECRET` oraz istniejący prywatny magazyn. Dostawca udostępnił zwykły FTP. Podczas testu serwer odrzucił negocjację TLS. Po udostępnieniu FTPS lub SFTP przez dostawcę zmień transport i dane dostępowe. Nie umieszczaj plików wejściowych ani haseł w publicznym repozytorium.
- Import pobiera wyłącznie pięć wskazanych plików z katalogu DANE. Dopasowanie następuje po symbolu oraz identyfikatorze magazynowym. Zduplikowane wiersze z wielu stron katalogu nie sumują stanu. Wykorzystywana jest cena detaliczna brutto, zgodna z kwotą netto i VAT. Dla kodu kreskowego pierwszeństwo ma GTIN z GETIN. Dostępność pochodzi z `stany_mag.csv`. Przy wartości co najmniej 100 sklep pokazuje dostępność bez sugerowania dokładnej liczby.
- Aktualizacja obsługuje ceny, stany, kody i dodawanie kart. Zablokowane modele pozostają bez zmian. Brakująca cena nie usuwa ostatniej potwierdzonej wartości. Produkty poza aktualnym wykazem pozostają w ofercie z dostępnością wymagającą potwierdzenia. Symbol bez karty, nazwy i ceny nie tworzy nowej pozycji. Zdjęcia i szczegółowe parametry dodaje się z kolejnych katalogów.
- Odrzucenie niespójnego pliku, zmiana podczas pobierania lub przekroczenie limitu odchylenia ceny o 30% wstrzymuje publikację całej partii. Ostatni poprawny zestaw pozostaje dostępny. Zapisy cen i stanów są wersjonowane razem z katalogiem w prywatnym magazynie. Ręczne korekty cen, które mają pozostać bez zmian, zabezpiecz blokadą importu.

### Ponowne przygotowanie katalogu bazowego

Pliki wejściowe trzymaj w oddzielnym katalogu roboczym poza repozytorium. Do odtworzenia importu użyj bazowego `catalog.json` z wersji 826a15e jako `base.json`, pięciu plików z FTP, katalogu `photos` z zatwierdzonymi plikami WebP i mapy `pics.json` przypisującej SKU do lokalnych ścieżek zdjęć. W poleceniu podaj rzeczywistą datę modyfikacji pliku stanów z serwera w UTC. Przed zamianą bazy porównaj nowy plik z aktualnym katalogiem i historią zmian panelu.

```sh
python tools/partner-files.py /dane/Katalog_2026.xlsx /dane/Katalog.xml /dane
npx tsx tools/partner-catalog.ts /dane 2026-12-29T16:45:03.000Z catalog.next.json
npx tsx tools/partner-test.ts /dane
python tests/help.py http://127.0.0.1:3000
```

Skrypt porównuje zestawy symboli i pobiera ceny z XML w przypadku komórek zapisanych w Excelu jako daty. Testy liczebności dotyczą odczytu z 29 grudnia 2026 r. Test `verify_snapshot.py` porównuje dokładną treść plików, więc stosuj go przed pierwszą synchronizacją, która może zmienić stany i daty. Wersje statyczne w poprzednich gałęziach pozostają w archiwum.

### Formularz wiadomości

W sekcji FAQ i na stronie kontaktowej testowe zgłoszenia trafiają do prywatnej skrzynki właściciela. Zakładka „Wiadomości” pozwala otworzyć odpowiedź w programie pocztowym albo usunąć zgłoszenie. Sklep nie wysyła automatycznych wiadomości. Wersja testowa ma limit 200 zgłoszeń. Skrzynka dopuszcza do 30 zgłoszeń w 10 minut i do 3 z jednego adresu. W panelu treści edytujesz pytania w układzie `pytanie | odpowiedź`. Widoczne są maksymalnie cztery.

## Dane i publikacja

Wersja testowa korzysta z prywatnego Vercel Blob. Zmiany katalogu i szkice mają oddzielne obiekty z kontrolą wersji. Ograniczenia testowe wynoszą 500 szkiców łącznie, 30 na gościa oraz 16 MB na dokument. Brak podłączenia magazynu oznacza tryb odczytu. Do utrzymania systemu poza testami potrzebne będą kopie zapasowe, polityka retencji i monitoring. Wariant PostgreSQL wymaga uruchomienia db/001_storage.sql i db/003_contacts.sql przed ustawieniem DATABASE_URL. Skrypt db/002_commerce.sql przygotowuje strukturę przyszłej bazy relacyjnej. Przeniesienie zapisów z Blob i przejście na tabele commerce to odrębne zadania.

Wdrożenie wykonano bezpośrednio przez API Vercel. Projekt pucharymedalesklep przyjmuje standardową kompilację Next.js. Repozytorium zawiera pełny catalog.json. Kolejne zmiany wymagają ponownego wdrożenia, ponieważ automatyczne powiązanie GitHub z Vercel nie zostało włączone.

## Docelowa domena

Utrzymaj tymczasowy adres z PUBLIC_INDEX=no. Po przygotowaniu sprzedaży, przeniesieniu na plan dopuszczający handel i wyraźnej decyzji właściciela dodaj wybraną domenę w ustawieniach projektu. Zapisz dotychczasowe rekordy, sprawdź pocztę i TTL. Ustaw NEXT_PUBLIC_SITE_URL na pełny docelowy adres HTTPS bez końcowego ukośnika. Zmień tylko wymagane rekordy hosta sklepu według Vercel, zweryfikuj TLS i przygotuj przekierowania dawnych ścieżek. Włącz PUBLIC_INDEX=yes dopiero na zatwierdzonym hoście po sprawdzeniu adresów kanonicznych, ochrony panelu, mapy i robots.txt. Zadbaj, by tymczasowy host nadal pozostawał poza indeksem. Obecnego DNS nie zmieniono.
