# Puchary i Medale · raport z wdrożenia testowego

[Sklep](https://pucharymedalesklep.vercel.app) · [Panel pracowni](https://pucharymedalesklep.vercel.app/admin) · [Kod na GitHubie](https://github.com/sportowemedale-cmyk/pucharymedalesklep) · [Instrukcja obsługi](./README.md) · [Kolejność dalszych prac](./TODO.md)

**Wersja publiczna służy wyłącznie do testów.** Można wyszukać produkt, spersonalizować go, ułożyć zestaw na zawody, sprawdzić koszyk i zapisać zlecenie TEST. Nie dochodzi do zawarcia umowy, pobrania pieniędzy ani przekazania zlecenia do realizacji. Używaj fikcyjnych danych także w treści graweru, nazwie wydarzenia i uwagach.

## Produkt dnia i dodatki

- W [Popularnych nagrodach](https://pucharymedalesklep.vercel.app/#popularne-nagrody) sklep wyróżnia jeden z ośmiu modeli pucharów według daty w Warszawie. Pokazuje dostępne wysokości z ceną i zdjęciem. Po przejściu do szczegółów wybrana wysokość ma już ustawioną jedną sztukę.
- Po dodaniu [medali](https://pucharymedalesklep.vercel.app/produkt/mmc30050) koszyk proponuje brakujące wstążki. Sprawdza zgodność z mocowaniem i uwzględnia wstążki w komplecie. Jeśli katalog nie podaje mocowania, sklep pokazuje kontakt z pracownią i odnośnik do katalogu wstążek.
- Napis kosztuje **10 zł brutto za każdy puchar z tekstem**, również przy zakupie w opakowaniach. Tekst wspólny i osobne nazwiska na tym samym pucharze oznaczają jedną opłatę. Samo otwarcie edytora, pusta treść, logo lub uwagi nie doliczają opłaty za napis. Logo i projekty indywidualne wymagają osobnej wyceny.
- Na [modelu 2100](https://pucharymedalesklep.vercel.app/produkt/2100) wybierz zestaw na podium, następnie „Dodaj napis” i „Wstaw miejsca I, II i III”. Suma wzrośnie o 30 zł. „Bez napisów” usuwa dopłatę. Serwer sprawdza aktualny koszt przy zapisie zamówienia testowego.

## Jak obejrzeć sklep w kilka minut

1. Na [stronie głównej](https://pucharymedalesklep.vercel.app) wpisz `2100B` i wybierz wynik. Na [karcie wariantu](https://pucharymedalesklep.vercel.app/produkt/2100?sku=2100B) zmień rozmiar, otwórz personalizację i dodaj napis.
2. Dodaj produkt do koszyka. Sprawdź zmianę napisu, powielanie i ilości. Otwórz [konfigurator zestawu](https://pucharymedalesklep.vercel.app/zestaw), ustaw dwie kategorie wiekowe, wybierz „Na galę” i dodaj dyplomy.
3. Zapisz zamówienie testowe. W tej samej przeglądarce otwórz [historię gościa](https://pucharymedalesklep.vercel.app/konto). Po zalogowaniu do panelu odszukaj numer TEST w sekcji **Zlecenia**.
4. W panelu można dodać opis projektu. W historii gościa można go zaakceptować lub poprosić o poprawki. Logo z podglądu nie trafia do pracowni.

## Wdrożenie i dane

- **GOTOWE I PRZETESTOWANE** — aplikacja Next.js 16.5.3, React, TypeScript, App Router, CSS i Next Image. Adres Vercel odpowiada przez HTTPS. Sklep korzysta z oferty Tryumf.
- **GOTOWE I PRZETESTOWANE** — katalog bazowy jest odczytywany na serwerze z `catalog.json`. Prywatny Vercel Blob przechowuje oddzielne dokumenty ze zmianami katalogu, wiadomościami i szkicami zleceń. Przy zapisie aplikacja kontroluje wersję dokumentu. Obowiązuje limit 500 szkiców łącznie, 30 na gościa i 16 MB na dokument. Koszyk, ulubione i zapisany zestaw pozostają na urządzeniu.
- **ZAIMPLEMENTOWANE — WYMAGA TESTÓW** — migracje SQL dla magazynu dokumentów i schematu handlowego sprawdzone lokalnie w PGlite. Weryfikacja schematu wykazała 41 tabel. PostgreSQL nie jest podłączony do Vercel. Przejście na relacyjne zamówienia, migracja danych i testy równoczesnych zapisów są przed nami.
- **WYMAGA KONFIGURACJI** — publikacja odbyła się bezpośrednio przez Vercel. GitHub zawiera gałęzie `main` i `feat/tryumf-store`. Automatycznych wdrożeń po zmianach w GitHubie nie włączono. Dotychczasowa strona firmy i rekordy DNS pozostały bez zmian.

## Oferta i synchronizacja

W dniu 29 grudnia 2026 r. połączono dotychczasowe karty z magazynem i cennikami dostawcy, katalogiem XML, arkuszem XLSX i zdjęciami z Dysku Google. Każdy model jest liczony w jednym głównym dziale. Nawigacja pozwala też odnaleźć ten sam produkt w innych kategoriach.

| Dział główny | Karty | Warianty |
|---|---:|---:|
| Puchary | 342 | 2 140 |
| Medale | 434 | 1 964 |
| Statuetki | 283 | 661 |
| Statuetki szklane | 210 | 536 |
| Akcesoria | 217 | 329 |
| Figurki | 192 | 223 |
| Wstążki | 164 | 164 |
| Dyplomy | 13 | 77 |
| Trofea | 14 | 22 |
| **Razem** | **1 869** | **6 116** |

- W XML i arkuszu było po 4 533 unikalnych symboli. Na FTP były dodatkowo trzy puchary 7264. Łącznie 4 536 wariantów ma stan od dostawcy. Pierwsze wywołanie na Vercel zakończyło się pomyślnie. Harmonogram i ręczne odświeżanie opisano w instrukcji.
- 4 504 warianty mają detaliczne ceny FTP, 32 ceny uzupełniono z XML. 351 cen w Excelu zapisano jako daty. Ceny pochodzą z cenników i XML. Wcześniejsze ceny pozostawiono dla 1 578 wariantów z dostępnością do potwierdzenia. Dwa wyłączone warianty 9261B-K i 9261C-K są bez ceny. Sam wykaz stanów zawiera też 813 symboli bez kart produktów.
- Sklep ma 8 944 lokalne pliki zdjęć. Brak potwierdzonego zdjęcia dla 11 symboli z serii D9/W/COLOR, 7264, AG1-12/CUS, VL/CUS i GT600/G. Na kartach tych produktów klient widzi informację o braku fotografii.
- [FAQ](https://pucharymedalesklep.vercel.app/#faq) zawiera cztery rozwijane odpowiedzi i formularz. Na [stronie kontaktu](https://pucharymedalesklep.vercel.app/kontakt) działa ten sam formularz. Wyłącznie właściciel ma dostęp do skrzynki.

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

- Po synchronizacji sprawdzono 1 869 kart wraz z wariantami i 135 plików zdjęć na Vercel. Różnice względem zapisu bazowego obejmowały tylko odczyt czasu i sześć zmian dostępności.
- Testy sprawdziły wszystkie 6 116 kodów SKU. W publicznym sklepie sprawdzono też wyszukiwanie po GTIN, katalog, urządzenia mobilne, galerie, wybór rozmiarów i opakowań, porównanie, ulubione, personalizację, zestawy, koszyk, FAQ i walidację formularzy.
- Lokalne testy obejmują zapis zgłoszeń, uprawnienia skrzynki, usuwanie, limity, import CSV i synchronizację. Wykonano kontrolę TypeScript i kompilację na Vercel. ESLint zgłasza 12 ostrzeżeń i 0 błędów.

## Obsługa, decyzje i koszty

Prywatny klucz właściciela wklej na stronie panelu. Po zakończeniu wyloguj się. Zmiany treści i cen są widoczne na publicznej stronie. [Instrukcja](./README.md) opisuje obsługę, format CSV, ponowne pobranie danych, wdrożenie i późniejszą zmianę domeny. [Lista prac](./TODO.md) zawiera zależności i warunki uruchomienia.

Przed rozpoczęciem sprzedaży trzeba potwierdzić VAT, zasady naliczania dopłat, dostępność, terminy, zasady B2B, sposoby dostawy i zwrotów, operatora płatności, nadawcę wiadomości oraz zasady przetwarzania danych. Potrzebna będzie decyzja o planie hostingowym, budżecie, finalnej domenie i terminie startu.

W tej wersji nie uruchomiono płatnych usług. Przy zachowaniu bezpłatnych limitów **dodatkowy abonament za testy wynosi 0 zł miesięcznie**. [Vercel Hobby](https://vercel.com/docs/plans/hobby) jest przeznaczony do użytku osobistego, niekomercyjnego. Przed wykorzystaniem handlowym należy wybrać odpowiedni plan. Budżet produkcyjny obejmie [hosting i wykorzystanie zasobów](https://vercel.com/pricing), bazę z kopiami, przechowywanie plików, pocztę oraz prowizje i dostawy według umów. Brak podstaw do podania jednej kwoty bez wolumenu i ofert.
