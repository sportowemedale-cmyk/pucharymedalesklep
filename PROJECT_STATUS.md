# Puchary i Medale · raport z wdrożenia testowego

[Sklep](https://pucharymedalesklep.vercel.app) · [Panel pracowni](https://pucharymedalesklep.vercel.app/admin) · [Kod na GitHubie](https://github.com/sportowemedale-cmyk/pucharymedalesklep) · [Instrukcja obsługi](./README.md) · [Kolejność dalszych prac](./TODO.md)

**Wersja publiczna służy wyłącznie do testów.** Można wyszukać produkt, spersonalizować go, ułożyć zestaw na zawody, sprawdzić koszyk i zapisać zlecenie TEST. Nie dochodzi do zawarcia umowy, pobrania pieniędzy ani przekazania zlecenia do realizacji. Używaj fikcyjnych danych także w treści graweru, nazwie wydarzenia i uwagach.

## Jak obejrzeć sklep w kilka minut

1. Na [stronie głównej](https://pucharymedalesklep.vercel.app) wpisz `2100B` i wybierz wynik. Na [karcie wariantu](https://pucharymedalesklep.vercel.app/produkt/2100?sku=2100B) zmień rozmiar, otwórz personalizację i dodaj napis.
2. Dodaj produkt do koszyka. Sprawdź zmianę napisu, powielanie i ilości. Otwórz [konfigurator zestawu](https://pucharymedalesklep.vercel.app/zestaw), ustaw dwie kategorie wiekowe, wybierz „Na galę” i dodaj dyplomy.
3. Zapisz zamówienie testowe. W tej samej przeglądarce otwórz [historię gościa](https://pucharymedalesklep.vercel.app/konto). Po zalogowaniu do panelu odszukaj numer TEST w sekcji **Zlecenia**.
4. W panelu można dodać opis projektu. W historii gościa można go zaakceptować lub poprosić o poprawki. Logo z podglądu nie trafia do pracowni.

## Wdrożenie i dane

- **GOTOWE I PRZETESTOWANE** — aplikacja Next.js 16.5.3, React, TypeScript, App Router, CSS i Next Image. Adres Vercel odpowiada przez HTTPS. Aktualizacja STS 2027 ma status READY na Vercel pod stałym adresem sklepu.
- **GOTOWE I PRZETESTOWANE** — katalog bazowy jest odczytywany na serwerze z `catalog.json`. Prywatny Vercel Blob przechowuje dwa oddzielne dokumenty ze zmianami katalogu i szkicami zleceń. Przy zapisie aplikacja kontroluje wersję dokumentu. Obowiązuje limit 500 szkiców łącznie, 30 na gościa i 16 MB na dokument. Koszyk, ulubione i zapisany zestaw pozostają na urządzeniu.
- **ZAIMPLEMENTOWANE — WYMAGA TESTÓW** — migracje SQL dla magazynu dokumentów i schematu handlowego sprawdzone lokalnie w PGlite. Weryfikacja schematu wykazała 41 tabel. PostgreSQL nie jest podłączony do Vercel. Przejście na relacyjne zamówienia, migracja danych i testy równoczesnych zapisów są przed nami.
- **WYMAGA KONFIGURACJI** — publikacja odbyła się bezpośrednio przez Vercel. GitHub zawiera gałęzie `main` i `feat/sts-2027`. Automatycznych wdrożeń po zmianach w GitHubie nie włączono. Dotychczasowa strona firmy i rekordy DNS pozostały bez zmian.

## Katalog STS Medale 2027

Źródłem oferty, cen oraz wszystkich zdjęć produktowych jest [wydanie STS Medale 2027](https://publuu.com/flip-book/681722/2753567). Każdy model prowadzi do odpowiedniej strony w Publuu. W filtrach wpisuje się numer drukowany. Zestawienie obejmuje unikatowe karty po połączeniu powtarzanych tabel.

| Dział główny | Karty | Warianty |
|---|---:|---:|
| Puchary | 302 | 2 029 |
| Statuetki | 328 | 592 |
| Medale | 143 | 511 |
| Trofea | 54 | 406 |
| Dyplomy | 7 | 52 |
| Figurki | 175 | 188 |
| Akcesoria | 100 | 323 |
| **Razem** | **1 109** | **4 101** |

- W 4 030 wariantach jest podana cena. 62 opcje mają w źródle oznaczenie „tel.”, a 9 dotyczy realizacji według projektu bez stałego cennika. Wszystkie są dostępne do zapytania.
- Warianty obejmują różne rozmiary, wykończenia, kolory oraz zestawy z etui lub przykrywką. Dla 18 wariantów obowiązują ceny zależne od ilości. Oddzielne identyfikatory sklepu rozróżniają opcje ze wspólnym symbolem katalogowym.
- Wykorzystano 1 606 plików WebP z PDF. Zdjęcie grupowe może przedstawiać kilka rozmiarów lub wariantów obok siebie. Każdy wariant ma przypisane zdjęcie.
- Przy czterech niezgodnościach na stronie 237 przyjęto parametry z kart szczegółowych. Dotyczy to MD8060 ze strony 250, MD8062 ze strony 251, MD8063 ze strony 252 i MD8064 ze strony 253. Ceny obu wystąpień są jednakowe.
- Dodatkowe prace projektowe, dopłaty specjalne, wysyłka i dostępność wymagają potwierdzenia przez pracownię. Katalog nie przekazuje bieżących stanów magazynowych.
- Zmiany katalogu w Vercel Blob mają oddzielną ścieżkę `pracownia/sts27/catalog.json`. Poprzednie szkice pozostają w archiwum klienta. Nowy koszyk jest oddzielony od poprzedniego asortymentu.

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
| SEO techniczne | GOTOWE I PRZETESTOWANE | Metadane, dane strukturalne, [mapa sklepu](https://pucharymedalesklep.vercel.app/sitemap.xml), [robots.txt](https://pucharymedalesklep.vercel.app/robots.txt) i celowa blokada indeksowania wersji testowej. |
| Sprzedaż, płatności, wysyłka, e-maile | NIEZAIMPLEMENTOWANE | Brak rozliczenia, pobrania, płatności online, automatycznej wyceny przewozu, etykiet, śledzenia, fakturowania i wysyłania powiadomień. Płatności odłożono zgodnie z decyzją właściciela. |
| Konta, B2B i produkcja | NIEZAIMPLEMENTOWANE | Brak rejestracji, resetu hasła, kont firmowych, konwersji wyceny na sprzedaż, przesyłania grafik do pracowni, importu XLSX, obsługi PDF/SVG oraz akceptacji pliku graficznego. |
| Marketing i rozbudowa treści | NIEZAIMPLEMENTOWANE | Brak pełnego CMS, bloga, zweryfikowanych recenzji, programów rabatowych, reklam i analityki. Skrypty opcjonalne są wyłączone. Brak granularnych ustawień zgód. |

## Kontrola jakości

- Ponowny import PDF odtworzył identyczny katalog i zestawienie CSV. Testy lokalne sprawdzają każdy identyfikator, cenę lub oznaczenie wyceny, progi, minima, wielokrotności i ścieżki zdjęć.
- Porównano wszystkie 1 109 kart na Vercel wraz z wariantami z lokalnym plikiem danych. Pobrano i porównano próbkę 30 plików zdjęć.
- W przeglądarce na Vercel sprawdzono łączenie strony katalogu z limitem ceny, dopłatę za przykrywkę, zmianę stawki w koszyku, opakowania, Q-medals, pozycje wyceniane telefonicznie, wybór wstążek i kolor medalu.
- Lokalnie przeszły testy wyszukiwarki, ulubionych, filtrowania, sortowania, paginacji, konfiguratora zestawów, personalizacji, zamówienia testowego, wyceny i historii gościa.
- Przeszły testy importu CSV, ról panelu, kontroli TypeScript i kompilacji produkcyjnej. ESLint zgłasza 12 ostrzeżeń i 0 błędów.

## Obsługa, decyzje i koszty

Prywatny klucz właściciela wklej na stronie panelu. Po zakończeniu wyloguj się. Zmiany treści i cen są widoczne na publicznej stronie. [Instrukcja](./README.md) opisuje obsługę, format CSV, ponowne pobranie danych, wdrożenie i późniejszą zmianę domeny. [Lista prac](./TODO.md) zawiera zależności i warunki uruchomienia.

Przed rozpoczęciem sprzedaży trzeba potwierdzić VAT, zasady naliczania dopłat, dostępność, terminy, zasady B2B, sposoby dostawy i zwrotów, operatora płatności, nadawcę wiadomości oraz zasady przetwarzania danych. Potrzebna będzie decyzja o planie hostingowym, budżecie, finalnej domenie i terminie startu.

W tej wersji nie uruchomiono płatnych usług. Przy zachowaniu bezpłatnych limitów **dodatkowy abonament za testy wynosi 0 zł miesięcznie**. [Vercel Hobby](https://vercel.com/docs/plans/hobby) jest przeznaczony do użytku osobistego, niekomercyjnego. Przed wykorzystaniem handlowym należy wybrać odpowiedni plan. Budżet produkcyjny obejmie [hosting i wykorzystanie zasobów](https://vercel.com/pricing), bazę z kopiami, przechowywanie plików, pocztę oraz prowizje i dostawy według umów. Brak podstaw do podania jednej kwoty bez wolumenu i ofert.
