# Puchary i Medale · raport z wdrożenia testowego

[Sklep](https://pucharymedalesklep.vercel.app) · [Panel pracowni](https://pucharymedalesklep.vercel.app/admin) · [Kod na GitHubie](https://github.com/sportowemedale-cmyk/pucharymedalesklep) · [Instrukcja obsługi](./README.md) · [Kolejność dalszych prac](./TODO.md)

**Wersja publiczna służy wyłącznie do testów.** Można wyszukać produkt, spersonalizować go, ułożyć zestaw na zawody, sprawdzić koszyk i zapisać zlecenie TEST. Nie dochodzi do zawarcia umowy, pobrania pieniędzy ani przekazania zlecenia do realizacji. Używaj fikcyjnych danych także w treści graweru, nazwie wydarzenia i uwagach.

## Jak obejrzeć sklep w kilka minut

1. Na [stronie głównej](https://pucharymedalesklep.vercel.app) wpisz `2100B` i wybierz wynik. Na [karcie wariantu](https://pucharymedalesklep.vercel.app/produkt/2100?sku=2100B) zmień rozmiar, otwórz personalizację i dodaj napis.
2. Dodaj produkt do koszyka. Sprawdź zmianę napisu, powielanie i ilości. Otwórz [konfigurator zestawu](https://pucharymedalesklep.vercel.app/zestaw), ustaw dwie kategorie wiekowe, wybierz „Na galę” i dodaj dyplomy.
3. Zapisz zamówienie testowe. W tej samej przeglądarce otwórz [historię gościa](https://pucharymedalesklep.vercel.app/konto). Po zalogowaniu do panelu odszukaj numer TEST w sekcji **Zlecenia**.
4. W panelu można dodać opis projektu. W historii gościa można go zaakceptować lub poprosić o poprawki. Logo z podglądu nie trafia do pracowni.

## Wdrożenie i dane

- **GOTOWE I PRZETESTOWANE** — aplikacja Next.js 16.5.3, React, TypeScript, App Router, CSS i Next Image. Adres Vercel odpowiada przez HTTPS. Sklep korzysta z oferty Tryumf.
- **GOTOWE I PRZETESTOWANE** — katalog bazowy jest odczytywany na serwerze z `catalog.json`. Prywatny Vercel Blob przechowuje dwa oddzielne dokumenty ze zmianami katalogu i szkicami zleceń. Przy zapisie aplikacja kontroluje wersję dokumentu. Obowiązuje limit 500 szkiców łącznie, 30 na gościa i 16 MB na dokument. Koszyk, ulubione i zapisany zestaw pozostają na urządzeniu.
- **ZAIMPLEMENTOWANE — WYMAGA TESTÓW** — migracje SQL dla magazynu dokumentów i schematu handlowego sprawdzone lokalnie w PGlite. Weryfikacja schematu wykazała 41 tabel. PostgreSQL nie jest podłączony do Vercel. Przejście na relacyjne zamówienia, migracja danych i testy równoczesnych zapisów są przed nami.
- **WYMAGA KONFIGURACJI** — publikacja odbyła się bezpośrednio przez Vercel. GitHub zawiera gałęzie `main` i `feat/tryumf-store`. Automatycznych wdrożeń po zmianach w GitHubie nie włączono. Dotychczasowa strona firmy i rekordy DNS pozostały bez zmian.

## Katalog Tryumf

[Oferta sklepu](https://pucharymedalesklep.vercel.app/katalog) odzwierciedla polską witrynę [Tryumf](https://tryumf.com/) z 27 grudnia 2026 r. Zestawienie liczy każdą kartę w jej głównym dziale. Nawigacja pozwala też znaleźć ten sam produkt w innych pasujących kategoriach, kolekcjach, dyscyplinach i na wyprzedaży.

| Dział główny | Karty | Warianty |
|---|---:|---:|
| Puchary | 335 | 2 117 |
| Medale | 404 | 1 885 |
| Statuetki | 282 | 660 |
| Statuetki szklane | 208 | 528 |
| Akcesoria | 162 | 235 |
| Figurki | 189 | 220 |
| Wstążki | 164 | 164 |
| Dyplomy | 11 | 75 |
| Trofea | 14 | 22 |
| **Razem** | **1 769** | **5 906** |

- Dostawca podaje ceny brutto i netto dla 5 904 wariantów, w tym 352 sprzedawanych w opakowaniach handlowych. Nieaktywne warianty 9261B-K i 9261C-K nie mają ceny. Stan magazynowy i ceny są danymi z dnia odczytu.
- 8 845 plików WebP obejmuje zdjęcia główne, ujęcia poszczególnych wariantów oraz fotografie serii. Osiem wariantów nie ma indywidualnej fotografii. Dla HG42, 9261B-K i 9261C-K dostępna jest fotografia modelu. Cztery krążki D9 w wersji COLOR i BUTTON/(1-99) nie mają zdjęcia w źródle.
- 217 kart prowadzi do odpowiednich modeli z usługą. 283 warianty mają odnośnik do pasującego etui. [Przykład M65](https://pucharymedalesklep.vercel.app/produkt/m65?sku=M65A) pokazuje oba przejścia.
- Aktualizacje w panelu są zapisywane pod osobną ścieżką `pracownia/tryumf1/catalog.json` w prywatnym Vercel Blob. Dotychczasowe szkice pozostają w archiwum klienta.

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

- Powtórzenie importu z zapisanego odczytu dało identyczne pliki JSON i CSV. Po wdrożeniu porównano wszystkie 1 769 kart wraz z wariantami na Vercel i 101 plików zdjęć z lokalnymi kopiami. Sprawdzono także liczbę kart w 12 kategoriach i kolekcjach.
- Na stronie publicznej sprawdzono wyszukiwanie, ulubione, koszyk, filtry mobilne, zmianę wariantu, galerie i zestawy na zawody. Próbne wysłanie zamówienia testowano lokalnie.

- Porównano 5 904 komplety cen, jednostek i stanów z kartami dostawcy. Zweryfikowano unikalność 5 906 kodów w CSV i dekodowanie 8 845 plików WebP.
- Test wyszukiwania sprawdza wszystkie kody w wynikach i podpowiedziach, w tym symbole z ukośnikiem i znakiem plus. Testy przeglądarkowe obejmują porównywanie modeli, zamawianie różnych rozmiarów razem, przejście do personalizacji i z powrotem, zmianę zdjęcia, wybór opakowania, powiększenie galerii oraz mobilne filtry ceny i koloru.
- Lokalnie przeszły testy ulubionych, filtrowania, sortowania, paginacji, konfiguratora zestawów, personalizacji, zamówienia testowego, wyceny i historii gościa.
- Przeszły testy importu CSV, ról panelu, kontroli TypeScript i kompilacji produkcyjnej. ESLint zgłasza 12 ostrzeżeń i 0 błędów.

## Obsługa, decyzje i koszty

Prywatny klucz właściciela wklej na stronie panelu. Po zakończeniu wyloguj się. Zmiany treści i cen są widoczne na publicznej stronie. [Instrukcja](./README.md) opisuje obsługę, format CSV, ponowne pobranie danych, wdrożenie i późniejszą zmianę domeny. [Lista prac](./TODO.md) zawiera zależności i warunki uruchomienia.

Przed rozpoczęciem sprzedaży trzeba potwierdzić VAT, zasady naliczania dopłat, dostępność, terminy, zasady B2B, sposoby dostawy i zwrotów, operatora płatności, nadawcę wiadomości oraz zasady przetwarzania danych. Potrzebna będzie decyzja o planie hostingowym, budżecie, finalnej domenie i terminie startu.

W tej wersji nie uruchomiono płatnych usług. Przy zachowaniu bezpłatnych limitów **dodatkowy abonament za testy wynosi 0 zł miesięcznie**. [Vercel Hobby](https://vercel.com/docs/plans/hobby) jest przeznaczony do użytku osobistego, niekomercyjnego. Przed wykorzystaniem handlowym należy wybrać odpowiedni plan. Budżet produkcyjny obejmie [hosting i wykorzystanie zasobów](https://vercel.com/pricing), bazę z kopiami, przechowywanie plików, pocztę oraz prowizje i dostawy według umów. Brak podstaw do podania jednej kwoty bez wolumenu i ofert.
