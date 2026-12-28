# Raport z testów

Badano lokalne kompilacje Next.js w trybie produkcyjnym z PostgreSQL, osobną bazą QA i fikcyjnymi danymi. Końcowa kompilacja, kontrola typów oraz npm test przeszły. ESLint zgłasza 0 błędów i 14 ostrzeżeń, głównie o aktualizacjach stanu w efektach React. Zlecenia QA nie trafiają do bazy podglądu.

## Wydajność strony głównej

Lighthouse 13.9.1, Chromium, http://localhost:3000/, standardowa symulacja mobilna i profil desktop. Wartości prezentowane w zaokrągleniu raportu. Wyższe wyniki w kolumnach punktowych są korzystniejsze. Dla czasu i przesunięć korzystniejsze są niższe wartości.

| Profil | Wydajność | Dostępność | Dobre praktyki | SEO | LCP | CLS | TBT |
|---|---:|---:|---:|---:|---:|---:|---:|
| Telefon 1 | 87 | 100 | 100 | 69 | 2,4 s | 0,001 | 440 ms |
| Telefon 2 | 84 | 100 | 100 | 69 | 2,3 s | 0 | 560 ms |
| Telefon 3 | 84 | 100 | 100 | 69 | 2,3 s | 0,001 | 570 ms |
| Telefon 4 | 88 | 100 | 100 | 69 | 2,3 s | 0,001 | 400 ms |
| Telefon 5 | 79 | 100 | 100 | 69 | 2,3 s | 0,001 | 760 ms |
| Telefon 6 | 76 | 100 | 100 | 69 | 2,5 s | 0,001 | 980 ms |
| Komputer | 99 | 100 | 100 | 69 | 0,9 s | 0,001 | 20 ms |

Mediana mobilna to 84/100, LCP 2,3 s, CLS 0,001 i TBT 565 ms. Próg 90 dla telefonu nie został osiągnięty. Pojedynczy przebieg miał LCP 2,5 s. Zmniejszono font z polskimi znakami z ok. 82 do 5 kB, odroczono kod koszyka i 3D, ograniczono pobieranie tras oraz montowanie zamkniętego menu. Wcześniejsza seria miała medianę 87. Zmiana menu zmniejszyła początkowy HTML, ale nie potwierdzono poprawy czasu blokowania. Wąskim gardłem pozostają długie zadania JavaScript. Następny test powinien objąć profilowanie składników React i urządzenie z niższej półki.

Jedyny niezaliczony punkt SEO w audycie to is-crawlable. Nagłówki, metadane i robots celowo chronią podgląd przed indeksowaniem. Wynik docelowej strony należy zmierzyć po autoryzacji publikacji. Pomiary nie obejmują opóźnień produkcyjnego hostingu i CDN. Nie ma pomiaru INP od prawdziwych użytkowników ani certyfikacji WCAG 2.2 AA.

## Przebiegi i poprawki

| Zakres | Sprawdzony wynik |
|---|---|
| Katalog | Wszystkie 1 769 modeli zwrócone przez API zgodne z migawką. 8 845 ścieżek zdjęć na dysku, 101 próbek porównanych przez HTTP. Wyszukiwanie i podpowiedzi dla 5 906 SKU. Przetestowano ceny jednostek, opakowań, filtry, sortowanie, paginację i brak wyników |
| Odnośniki | 225 różnych ścieżek przed odroczeniem menu, 91 w końcowym HTML wybranych stron i mapie poza wszystkimi kartami. Przycisk otwierania menu i filtry mobilne ponownie sprawdzone. Dwie strony błędu 404, zamknięty panel, blokada feedu i indeksacji działają |
| Wyszukiwanie | Poprawiono mylenie wymiaru z innymi liczbami i ograniczenie zapytania o medale do odpowiedniej kategorii. „Puchar 40 cm” daje 14 modeli, „medal 50 mm” 188, „medal piłka nożna” 30 |
| Koszyk i personalizacja | Podgląd, tabela kilku wariantów, edycja, usuwanie, zapis, pliki logo, eksport i odzyskanie projektu tekstowego. Trzy wiersze z CSV oraz z XLSX. Błąd podglądu logo związany z polityką zasobów poprawiono i powtórzono zamówienie gościa. PDF i SVG zapisane oraz pobrane, wadliwy obraz odrzucony |
| Zestaw | Warianty, zapis i odczyt, dodanie do koszyka. 100 uczestników, 1 500 zł oraz 150 zł budżetu. Zestaw ekonomiczny 810,30 zł bez znakowania i dostawy |
| Konto | Rejestracja, zmiana profilu, wylogowanie i ponowne logowanie, zapis projektu, eksport JSON profilu, treści i historii bez hasła. Hasło zmienione przez lokalny serwer SMTP, ponowne użycie linku i starego hasła odrzucone |
| Zamówienie | Zakup mobilny 50 medali za 275 zł. Serwer odrzucił błędną kwotę, nieaktualną cenę i niedostępny wariant. Przetestowane marża oraz poprawny i niepoprawny kod. Dwa równoczesne żądania z tym samym identyfikatorem dały jeden wpis |
| Płatności | Symulacja odmowy, ponowienia, anulowania, sukcesu i zwrotu. Dwukrotne wysłanie podpisanego webhooka zwrotu pozostawiło jeden stan końcowy |
| Panel | Dostęp bez zalogowania odrzucony. Po logowaniu sprawdzono statystyki, wyszukiwanie katalogu, ceny i zlecenia. Testy logiki objęły role, wersje, import, blokady, historię, archiwizację, CMS i decyzje klienta o projekcie |
| Zasilanie danymi | Pełny import, powtórzenie bez nowych kodów, wycofania powyżej limitu zablokowane. Wymuszona odmowa zapisu pm_sync w oddzielnej bazie przywróciła poprzedni stan. Generator Merchant zwrócił 5 326 pozycji w teście lokalnym. Konwersja do AVIF na próbce 5 plików |
| Awaria i odzyskanie | Niedostępna baza daje katalog bez cen i stanów, API klienta zwraca 503. Kopię QA odtworzono do osobnej bazy i porównano 1 769 modeli, 5 906 SKU, 4 zamówienia testowe, 4 pliki i 1 konto oraz wielkość danych plików |
| Interfejs | Przejrzano zrzuty strony, katalogu, kart, konfiguratora, koszyka, 3D i panelu. Poprawiono m.in. skalę elementów dotykowych, odstępy, kontrast, hierarchię i typografię. Testowano oba obiekty 3D i srebrne wykończenie. Modele są poglądowe |

**Układ**. Silniki Chromium, Firefox i WebKit, szerokości 320, 375, 390, 430, 768, 1024, 1280, 1440, 1920 i 2560 px. Strona główna, dział Puchary, karta 2100, personalizacja, kreator, koszyk, konto, panel. W 240 kombinacjach nie wykryto wyjścia dokumentu poza szerokość ekranu. Nie oznacza to sprawdzenia każdego możliwego stanu. WebKit w Linux nie zastępuje testu Safari na iPhonie. W paczce Widoki są ekrany pustego sklepu i osobnych sesji QA, również z wcześniejszych iteracji tej wersji.

## Powtarzanie

Wymagany Linux ze środowiskiem opisanym w README, Chromium w /usr/bin/chromium, Node 24, Python z playwright i openpyxl, a dla pozostałych przeglądarek odpowiednie biblioteki systemowe oraz `npx playwright install firefox webkit`. Używaj osobnej, jednorazowej bazy lokalnej. Testy składają fikcyjne zamówienia i wprowadzają tymczasowe reguły cenowe. Nie uruchamiaj ich na bazie produkcyjnej ani równolegle z pomiarami. Przerwa 61 s w e2e oddziela grupy żądań ograniczone limitem minutowym.

```sh
npm run check
npm run build
node tests/offline.mjs
node --env-file=.env.local tests/interrupted-import.mjs
node --env-file=.env.local tests/restore-password.mjs
npm start
```

W drugim terminalu przy działającym serwerze wykonaj kolejno poniższe polecenia. Przy limicie żądań zachowaj minutę odstępu między scenariuszami zapisu.

```sh
python3 tests/verify_snapshot.py http://localhost:3000
python3 tests/links.py
npm run e2e
URL=http://localhost:3000 ALL=1 node tests/shots.mjs
python3 tests/tournament.py
(cd test-results && python3 ../tests/browse.py http://localhost:3000 && python3 ../tests/tryumf.py http://localhost:3000 && python3 ../tests/guest.py http://localhost:3000)
CHROME_PATH=/usr/bin/chromium npx lighthouse http://localhost:3000/ --chrome-flags='--headless' --output=json --output-path=test-results/mobile.json
```

tests/tryumf.py bada katalog w lokalnym sklepie. Nie automatyzuje strony hurtowni. Brakuje niezależnego audytu bezpieczeństwa, ręcznych testów czytników ekranu, pełnego przeglądu wszystkich interakcji na urządzeniach, obciążeń produkcyjnych oraz połączeń z usługami zewnętrznymi. Nie uruchamiano rzeczywistych płatności, wysyłek, poczty zewnętrznej, kont analitycznych ani wdrożenia komercyjnego.
