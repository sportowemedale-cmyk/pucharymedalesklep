# Puchary i Medale · raport z wdrożenia testowego

[Sklep](https://pucharymedalesklep.vercel.app) · [Panel pracowni](https://pucharymedalesklep.vercel.app/admin) · [Kod na GitHubie](https://github.com/sportowemedale-cmyk/pucharymedalesklep) · [Instrukcja obsługi](./README.md) · [Kolejność dalszych prac](./TODO.md)

**Wersja publiczna służy wyłącznie do testów.** Można wyszukać produkt, spersonalizować go, ułożyć zestaw na zawody, sprawdzić koszyk i zapisać zlecenie TEST. Nie dochodzi do zawarcia umowy, pobrania pieniędzy ani przekazania zlecenia do realizacji. Używaj fikcyjnych danych także w treści graweru, nazwie wydarzenia i uwagach.

## Jak obejrzeć sklep w kilka minut

1. Na [stronie głównej](https://pucharymedalesklep.vercel.app) wpisz `2100B` i wybierz wynik. Na [karcie wariantu](https://pucharymedalesklep.vercel.app/produkt/2100?sku=2100B) zmień rozmiar, otwórz personalizację i dodaj napis.
2. Dodaj produkt do koszyka. Sprawdź zmianę napisu, powielanie i ilości. Otwórz [konfigurator zestawu](https://pucharymedalesklep.vercel.app/zestaw), ustaw dwie kategorie wiekowe, wybierz „Na galę” i dodaj dyplomy.
3. Zapisz zamówienie testowe. W tej samej przeglądarce otwórz [historię gościa](https://pucharymedalesklep.vercel.app/konto). Po zalogowaniu do panelu odszukaj numer TEST w sekcji **Zlecenia**.
4. W panelu można dodać opis projektu. W historii gościa można go zaakceptować lub poprosić o poprawki. Logo z podglądu nie trafia do pracowni.

## Wdrożenie i dane

- **GOTOWE I PRZETESTOWANE** — aplikacja Next.js 16.5.3, React, TypeScript, App Router, CSS i Next Image. Adres Vercel odpowiada przez HTTPS. Wdrożenie `dpl_2L23MgxvSmV94rcaxBpXwhS5m7Ku` ma stan READY. Kod aplikacji odpowiada [wersji a17bcce](https://github.com/sportowemedale-cmyk/pucharymedalesklep/commit/a17bcce9c5b31d84f6271125831ae622b175f2fb). Dokumentacja i skrypty testów przeglądarkowych zostały dodane osobno.
- **GOTOWE I PRZETESTOWANE** — katalog bazowy jest odczytywany na serwerze z `catalog.json`. Prywatny Vercel Blob przechowuje dwa oddzielne dokumenty ze zmianami katalogu i szkicami zleceń. Przy zapisie aplikacja kontroluje wersję dokumentu. Obowiązuje limit 500 szkiców łącznie, 30 na gościa i 16 MB na dokument. Koszyk, ulubione i zapisany zestaw pozostają na urządzeniu.
- **ZAIMPLEMENTOWANE — WYMAGA TESTÓW** — migracje SQL dla magazynu dokumentów i schematu handlowego sprawdzone lokalnie w PGlite. Weryfikacja schematu wykazała 41 tabel. PostgreSQL nie jest podłączony do Vercel. Przejście na relacyjne zamówienia, migracja danych i testy równoczesnych zapisów są przed nami.
- **WYMAGA KONFIGURACJI** — publikacja odbyła się bezpośrednio przez Vercel. GitHub zawiera gałęzie `main` i `feat/sklep`. Automatycznych wdrożeń po zmianach w GitHubie nie włączono. Dotychczasowa strona firmy i rekordy DNS pozostały bez zmian.

## Katalog z Tryumf

| Grupa | Modele |
|---|---:|
| Puchary | 316 |
| Medale | 404 |
| Statuetki | 326 |
| Trofea | 182 |
| Dyplomy | 8 |
| Figurki | 175 |
| Akcesoria | 358 |
| **Łącznie w 7 kategoriach** | **1 769** |

**GOTOWE I PRZETESTOWANE** — importer pobrał dane z polskich stron kategorii i mapy [Tryumf](https://tryumf.com/). Zestaw obejmuje 1 726 kart odnalezionych na listach oraz 43 dodatkowe modele. W katalogu jest **5 906 unikalnych SKU**. Przy przetwarzaniu zapisanych kart nie wykryto błędów. Pięć stron nie zawierało kart produktów, a osiem sprawdzanych adresów przy pobieraniu zwróciło 404. Liczby opisują uzyskany zbiór. Kompletność względem niepublicznej oferty partnera pozostaje niepotwierdzona.

- 1 763 modele mają co najmniej jedno zdjęcie. W 5 898 wariantach zapisano adres fotografii. Braki dotyczą 9261B-K, 9261C-K, HG42, D9/B/COLOR, D9/S/COLOR, D9/G/COLOR, D9/W/COLOR i BUTTON/(1-99). Właściciel potwierdził zgodę na zdjęcia. Większość kart korzysta ze zdjęć z serwera dostawcy. Nie sprawdzono każdego pliku z osobna.
- 1 553 modele mają opisy utworzone na podstawie parametrów. Oznaczenia źródłowe obejmują 230 nowości i 16 bestsellerów. Dane magazynowe odzwierciedlają moment pobrania oznaczony w katalogu datą 27.12.2026. Termin i dostępność wymagają potwierdzenia.
- Nazwa, logo, dane kontaktowe i informacja o partnerstwie pochodzą z [witryny firmy](https://www.pucharymedale.com). Adres pracowni to ul. Gagarina 100, 44-268 Jastrzębie-Zdrój. Do kontaktu podano 667 281 723 i biuro.stsmedia@gmail.com. Galeria pełni funkcję inspiracji. Nie dodano fikcyjnych opinii ani promocji.

**WYMAGA DANYCH OD WŁAŚCICIELA** — potwierdzone ceny detaliczne mają **0 modeli i 0 wariantów**. [Informacja prawna Tryumf](https://tryumf.com/informacje-prawne) określa kwoty ze strony jako orientacyjne. Dla 5 904 SKU udało się zebrać takie kwoty, dla dwóch brak kwoty. Nie można potwierdzić zgodności cen detalicznych. Karty pokazują „Zapytaj o cenę” lub „Do wyceny”. Nie ma fikcyjnych zer ani narzutów. Koszt zestawu i porównanie z budżetem zależą od potwierdzonych cen.

W osobnym pliku do weryfikacji znajdują się wszystkie SKU i linki źródłowe. Do publikacji służy wyłącznie druga kolumna `retail_gross_pln` z zatwierdzoną kwotą brutto w PLN. Nieuzupełniony arkusz dał w podglądzie importu 5 906 wierszy, 0 zmian i 0 błędów. Arkusz i klucz właściciela pozostają poza repozytorium.

**ZABLOKOWANE PRZEZ BRAK DOSTĘPU** — brak uwierzytelnionego źródła partnerskiego Tryumf z potwierdzonymi cenami, aktualnymi stanami i pełną listą SKU. **WYMAGA KONFIGURACJI** — przygotowano obsługę synchronizacji CSV. Adres zatwierdzonego źródła, sekret i harmonogram pozostają nieustawione. Obecnie aktualizacje wykonuje się ręcznie.

## Funkcje i sprawdzone adresy

Status odnosi się do zakresu podanego w danym wierszu. Test wersji publicznej obejmował także odpowiedzi HTTP stron informacyjnych.

| Obszar | Status | Zakres |
|---|---|---|
| [Strona główna](https://pucharymedalesklep.vercel.app/) i [dyscypliny](https://pucharymedalesklep.vercel.app/dyscypliny) | GOTOWE I PRZETESTOWANE | Nawigacja desktopowa i mobilna, slajdy, kategorie, wyszukiwarka, polecane produkty, dyscypliny, FAQ i kontakt. |
| [Katalog](https://pucharymedalesklep.vercel.app/katalog) | GOTOWE I PRZETESTOWANE | Wyszukiwanie po SKU i nazwie, sugestie, filtry wariantów, sortowanie, stronicowanie, szybki podgląd, parametry w adresie. |
| [Produkt](https://pucharymedalesklep.vercel.app/produkt/2100) i [ulubione](https://pucharymedalesklep.vercel.app/ulubione) | GOTOWE I PRZETESTOWANE | Zmiana wariantu, zdjęcia, parametry, podobne produkty i zapis ulubionych w przeglądarce. |
| [Personalizacja](https://pucharymedalesklep.vercel.app/personalizacja) i edytor na karcie | GOTOWE I PRZETESTOWANE | Tekst, krój, wyrównanie, osobne napisy z CSV i lokalny podgląd logo JPG lub PNG. Podgląd jest poglądowy. |
| [Zestaw na zawody](https://pucharymedalesklep.vercel.app/zestaw) | GOTOWE I PRZETESTOWANE | Trzy propozycje, zmiana wyróżnień i ilości, kategorie wiekowe, dodatki, zapis, ponowne otwarcie i przeniesienie do koszyka. |
| [Koszyk](https://pucharymedalesklep.vercel.app/koszyk) | GOTOWE I PRZETESTOWANE | Koszyk boczny i pełny, edycja, ilość, powielenie, odtworzenie i ponowne sprawdzenie danych produktu przez serwer. |
| [Zamówienie TEST](https://pucharymedalesklep.vercel.app/zamowienie), [wycena](https://pucharymedalesklep.vercel.app/wycena), [oferta dla firm i klubów](https://pucharymedalesklep.vercel.app/dla-firm-i-klubow), [historia](https://pucharymedalesklep.vercel.app/konto) | GOTOWE I PRZETESTOWANE | Zapis próbny, historia gościa w tej samej przeglądarce z ciasteczkiem HttpOnly na 30 dni. Na serwer trafiają ustawienia, napisy, uwagi i szczegóły wydarzenia. Dane kontaktowe formularza i plik logo nie są przesyłane. |
| [Panel](https://pucharymedalesklep.vercel.app/admin) | GOTOWE I PRZETESTOWANE | Logowanie kluczem właściciela, katalog, archiwizacja, eksport i import CSV z podglądem, blokady, historia cen, wybrane treści strony i FAQ, szkice, statusy, akceptacja kolejnych wersji opisu projektu. |
| Organizacja pracowni | ZAIMPLEMENTOWANE — WYMAGA TESTÓW | Przypisanie pracownika, terminy i koszty, karta pracy oraz druk zestawu do PDF z przeglądarki. Potrzebne próby pracowników i kontrola wydruków. |
| Dodatkowe role panelu | WYMAGA KONFIGURACJI | Uprawnienia przetestowane w kodzie. Do dostępu na Vercel trzeba nadać osobne klucze. |
| [Kontakt](https://pucharymedalesklep.vercel.app/kontakt), [dostawa i płatności](https://pucharymedalesklep.vercel.app/dostawa-i-platnosci), [regulamin](https://pucharymedalesklep.vercel.app/regulamin), [prywatność](https://pucharymedalesklep.vercel.app/polityka-prywatnosci), [zwroty](https://pucharymedalesklep.vercel.app/zwroty), [reklamacje](https://pucharymedalesklep.vercel.app/reklamacje), [dostępność](https://pucharymedalesklep.vercel.app/dostepnosc) | WYMAGA DANYCH OD WŁAŚCICIELA | Strony działają. Warunki sprzedaży i dokumenty są robocze, wymagają uzgodnienia z firmą i kontroli prawnej. |
| SEO techniczne | GOTOWE I PRZETESTOWANE | Metadane, dane strukturalne, [mapa z 1 783 adresami](https://pucharymedalesklep.vercel.app/sitemap.xml), [robots.txt](https://pucharymedalesklep.vercel.app/robots.txt) i celowa blokada indeksowania wersji testowej. |
| Sprzedaż, płatności, wysyłka, e-maile | NIEZAIMPLEMENTOWANE | Brak rozliczenia, pobrania, płatności online, automatycznej wyceny przewozu, etykiet, śledzenia, fakturowania i wysyłania powiadomień. Płatności odłożono zgodnie z decyzją właściciela. |
| Konta, B2B i produkcja | NIEZAIMPLEMENTOWANE | Brak rejestracji, resetu hasła, kont firmowych, konwersji wyceny na sprzedaż, przesyłania grafik do pracowni, importu XLSX, obsługi PDF/SVG oraz akceptacji pliku graficznego. |
| Marketing i rozbudowa treści | NIEZAIMPLEMENTOWANE | Brak pełnego CMS, bloga, zweryfikowanych recenzji, programów rabatowych, reklam i analityki. Skrypty opcjonalne są wyłączone. Brak granularnych ustawień zgód. |

## Kontrola jakości

- Na Vercel **35 z 35 sprawdzeń HTTP** dało przewidywany wynik. Sprawdzono m.in. każdą kategorię, dwa produkty, obraz strony głównej, wyszukanie 2100B, mapę, odmowę dostępu do API panelu bez sesji (401) i brakującą stronę (404). Sprawdzono także dostęp właściciela i odczyt próbnego zlecenia.
- Playwright na Vercel przeszedł od wyszukania SKU do wariantu, ulubionych, filtrowania, sortowania, drugiej strony, podglądu i odtworzenia zestawu z ośmioma pozycjami w koszyku. Sprawdzono menu i filtry mobilne. W teście przeglądarkowym bez logowania pominięto ostrzeżenia certyfikatów środowiska pośredniczącego. Odrębne kontrole HTTP korzystały z weryfikacji TLS.
- Lokalnie w Chromium sprawdzono personalizację CSV i JPG, zapis i edycję, powielanie, zamówienie TEST, zapytanie, historię i izolację dwóch gości. Na badanych ekranach nie stwierdzono poziomego przewijania przy 320, 360, 375, 390, 430, 768, 1024, 1280, 1440 i 1920 px. Dwadzieścia przekazanych zrzutów pochodzi z lokalnego uruchomienia. Liczby zleceń na zrzutach panelu dotyczą danych testowych.
- Przeszły testy katalogu, importu i uprawnień, kontrola TypeScript oraz kompilacja produkcyjna. ESLint wykazał 0 błędów i 12 ostrzeżeń. Nie przeprowadzono pełnego audytu WCAG, testów obciążeniowych ani prób na wszystkich rzeczywistych urządzeniach.
- Lighthouse 13.9.1 w profilu mobilnym na lokalnej kompilacji strony głównej wykazał **95/100 wydajności, 100/100 dostępności, 100/100 dobrych praktyk i 69/100 SEO**. FCP wyniósł 0,9 s, LCP 1,5 s, CLS 0,001 i TBT 260 ms. W równoległym przebiegu wydajność wyniosła 84/100, LCP 2,0 s, CLS 0 i TBT 610 ms. Wynik SEO uwzględnia wyłączenie indeksowania. Brak danych rzeczywistych klientów i pomiaru INP w terenie.
- Usunięto błąd HTTP 500 listy produktów, przekazując do komponentów zwykłe dane. Ograniczono przesunięcie układu strony głównej, zawężając ekran ładowania do katalogu i nadając priorytet zdjęciu otwierającemu. Oddzielono kolumnę cen zatwierdzonych od kwot orientacyjnych i przetestowano import pustej kolumny.

## Obsługa, decyzje i koszty

Prywatny klucz właściciela wklej na stronie panelu. Po zakończeniu wyloguj się. Zmiany treści i cen są widoczne na publicznej stronie. [Instrukcja](./README.md) opisuje obsługę, format CSV, ponowne pobranie danych, wdrożenie i późniejszą zmianę domeny. [Lista prac](./TODO.md) zawiera zależności i warunki uruchomienia.

Właściciel musi ustalić ceny i jednostki sprzedaży, VAT, dopłaty, minima, terminy, zasady B2B, sposoby dostawy i zwrotów, operatora płatności, nadawcę wiadomości oraz zasady przetwarzania danych. Potrzebna będzie decyzja o planie hostingowym, budżecie, finalnej domenie i terminie startu.

W tej wersji nie uruchomiono płatnych usług. Przy zachowaniu bezpłatnych limitów **dodatkowy abonament za testy wynosi 0 zł miesięcznie**. [Vercel Hobby](https://vercel.com/docs/plans/hobby) jest przeznaczony do użytku osobistego, niekomercyjnego. Przed wykorzystaniem handlowym należy wybrać odpowiedni plan. Budżet produkcyjny obejmie [hosting i wykorzystanie zasobów](https://vercel.com/pricing), bazę z kopiami, przechowywanie plików, pocztę oraz prowizje i dostawy według umów. Brak podstaw do podania jednej kwoty bez wolumenu i ofert.
