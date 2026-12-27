# Dalsze prace nad sklepem

Stan wyjściowy opisuje [raport](./PROJECT_STATUS.md). Polecenia wdrożeniowe, format CSV i procedura zmiany domeny są w [instrukcji](./README.md). Zachować oddzielne środowisko testowe, aktualną domenę firmową i blokadę indeksowania testów.

## P0 · Przed rozpoczęciem sprzedaży

| Zadanie i kryterium ukończenia | Zależności | Status |
|---|---|---|
| 1. Porównać SKU z oficjalnym źródłem partnera Tryumf. Sprawdzić stany, jednostki, VAT, minima, archiwizację, terminy i ceny detaliczne. Wyjaśnić 8 adresów 404 oraz 8 brakujących zdjęć. | Uprawniony eksport lub dostęp partnerski i opis pól | ZABLOKOWANE PRZEZ BRAK DOSTĘPU |
| 2. Zatwierdzić ceny brutto w CSV, dopłaty za technikę i liczbę znaków, progi i pakowanie. Porównać podgląd importu z cennikiem, jednostką i wariantem. Wyłączyć zakup pozycji niepotwierdzonych. | Cennik właściciela lub potwierdzenie od dostawcy | WYMAGA DANYCH OD WŁAŚCICIELA |
| 3. Wybrać plan dopuszczający handel, bazę, region, retencję, budżet i usługodawców. Rozdzielić testy od produkcji i ograniczyć dostęp pracowników. | Decyzja o kosztach i dostępy do usług | WYMAGA DANYCH OD WŁAŚCICIELA |
| 4. Przejść z dokumentów testowych na transakcje PostgreSQL. Obsłużyć równoległe aktualizacje, ponowienie zapisu, kopie zapasowe, odtwarzanie, dziennik operacji i monitoring. Oddzielić próbne zlecenia od prawdziwych. | 3, sprawdzone migracje lokalne | NIEZAIMPLEMENTOWANE |
| 5. Uzgodnić dane sprzedawcy, podwykonawców, zasady zwrotów i reklamacji, podstawy RODO, GPSR, dostępność, obowiązki przy obniżkach, fakturowanie i KSeF. Zatwierdzić dokumenty przed przyjmowaniem danych klientów. | 2 i 3, weryfikacja prawna i księgowa | WYMAGA DANYCH OD WŁAŚCICIELA |
| 6. Wdrożyć rzeczywisty koszyk i zamówienie z obliczeniami na serwerze, potwierdzeniem dostępności, dostawą, danymi nabywcy, fakturą, potwierdzeniem obowiązku zapłaty i obsługą anulowania. | 1–5 | NIEZAIMPLEMENTOWANE |
| 7. Podłączyć uzgodnionego operatora płatności, testy potwierdzeń, odmów, powtórzeń i zwrotów. Włączyć tryb rzeczywisty po osobnej decyzji o sprzedaży. | 6, wybór operatora, umowa i klucze testowe | NIEZAIMPLEMENTOWANE |
| 8. Podłączyć metody dostawy, stawki, odbiór, etykiety, śledzenie i obsługę przesyłek gabarytowych. | Cennik, reguły pakowania, przewoźnicy i tokeny | NIEZAIMPLEMENTOWANE |
| 9. Dodać e-maile transakcyjne, weryfikację domeny nadawcy, rejestr dostarczenia i ponowienia. | Nadawca, usługa pocztowa i zatwierdzone szablony | NIEZAIMPLEMENTOWANE |
| 10. Ustalić typy personalizacji dla każdego SKU. Dodać prywatny zapis plików, kontrolę typów, dostęp tylko uprawnionych osób, wersje projektu graficznego, zgodę i usuwanie plików po ustalonym okresie. | 2–5, 9, specyfikacja pracowni | NIEZAIMPLEMENTOWANE |
| 11. Sprawdzić role pracowników, wydruki, urządzenia fizyczne, czytniki ekranu i klawiaturę. Usunąć ostrzeżenia ESLint. Przeprowadzić testy wydajności i obsługi awarii na docelowych usługach. | 3–10, próbne zlecenia w środowisku testowym | ZAIMPLEMENTOWANE — WYMAGA TESTÓW |
| 12. Po zatwierdzeniu sprzedaży wykonać kopię, wdrożyć zatwierdzoną wersję, ustawić domenę, TLS i przekierowania. Sprawdzić pocztę oraz możliwość powrotu do poprzedniej strony. Włączyć indeksację tylko właściwej domeny. | 1–11, decyzja o starcie i dostęp do DNS | WYMAGA KONFIGURACJI |

## P1 · Obsługa katalogu, klientów i pracowni

- [ ] **WYMAGA KONFIGURACJI** — podłączyć zatwierdzone źródło CSV i harmonogram po P0.1–2. Zweryfikować próbny raport, blokady, historię cen i reakcję na brak danych. Przy zmianie katalogu bazowego porównać ręczne nadpisania.
- [ ] **NIEZAIMPLEMENTOWANE** — po otrzymaniu dokumentacji partnera dodać cykliczne aktualizacje stanów i zdjęć, raport odrzuconych rekordów, alerty oraz wycofanie importu. Zweryfikować pełną listę adresów zdjęć. Uzgodnić lokalne przechowywanie materiałów.
- [ ] **NIEZAIMPLEMENTOWANE** — uzupełnić brakujące opisy na podstawie specyfikacji, dostępne EAN, kompatybilność dodatków, dane producenta i ustawienia graweru. Rozwinąć filtry po uzupełnieniu informacji.
- [ ] **NIEZAIMPLEMENTOWANE** — po P0.4–5 i P0.9 dodać konta klientów, odzyskiwanie dostępu, adresy, historię zamówień i powtórzenie zakupu. Wdrożyć indywidualne logowanie personelu z dodatkowym uwierzytelnieniem.
- [ ] **NIEZAIMPLEMENTOWANE** — po P0.6 i P0.9 dodać ofertę B2B z ważnością, PDF, rabatami, akceptacją i konwersją w zamówienie. Po P0.10 dodać obsługę dodatkowych formatów grafik, arkuszy oraz kolejkę produkcyjną.
- [ ] **WYMAGA KONFIGURACJI** — po rozdzieleniu środowisk połączyć repozytorium z Vercel, włączyć testy przed scaleniem i próbne wdrożenia bez dostępu do danych sprzedaży.

## P2 · Rozwój treści i promocji

- [ ] **WYMAGA DANYCH OD WŁAŚCICIELA** — pozyskać opisy i zdjęcia udokumentowanych realizacji, zgodę na publikację oraz autentyczne recenzje z określonym sposobem weryfikacji.
- [ ] **NIEZAIMPLEMENTOWANE** — rozwinąć CMS, poradniki, promocje z właściwą historią cen, zarządzanie kategoriami i materiały dla organizatorów.
- [ ] **NIEZAIMPLEMENTOWANE** — po zatwierdzeniu zasad prywatności dodać szczegółowe zgody, ich wycofanie, analitykę i wybrane kanały marketingowe. Po uruchomieniu domeny sprawdzić indeksowanie, dane strukturalne oraz rzeczywiste Core Web Vitals.

Przy weryfikacji dokumentów uwzględnić wskazówki UOKiK o [wyjątkach od odstąpienia](https://prawakonsumenta.uokik.gov.pl/prawo-odstapienia-od-umowy/wylaczenia-prawa-do-odstapienia/), [reklamacji](https://prawakonsumenta.uokik.gov.pl/reklamacja/niezgodnosc/) i [obniżkach cen](https://prawakonsumenta.uokik.gov.pl/prawo-do-informacji/informacje-o-obnizkach-cen/), [ustawę o dostępności](https://api.sejm.gov.pl/eli/acts/DU/2024/731/text.pdf) oraz [informacje o KSeF](https://ksef.podatki.gov.pl/).
