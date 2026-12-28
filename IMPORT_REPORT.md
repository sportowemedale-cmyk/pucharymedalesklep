# Import Tryumf

Wczytano do PostgreSQL 1769 z 1769 wykrytych modeli, 5906 wariantów, 9 głównych kategorii (12 działów z powiązaniami). Liczba lokalnych unikalnych zdjęć w danych wynosi 8845. Ścieżki sprawdzone na dysku. Bez duplikatów kodów i identyfikatorów.

Bez ceny całego modelu – 0, bez ceny wariantu – 2. Bez zdjęcia modelu – 5. Warianty bez zdjęcia własnego (8) – 9261B-K, 9261C-K, HG42, D9/B/COLOR, D9/S/COLOR, D9/G/COLOR, D9/W/COLOR, BUTTON/(1-99). Wycofania względem poprzedniej bazy – 0. Szczegóły w pm_sync.

Źródło danych to lokalna migawka. Zapis bazy nie potwierdza bieżącej dostępności ani aktualności cennika. Ceny netto nie zastępują detalicznych. Porównanie ze źródłem opisano w [raporcie](RESEARCH.md).

## Zasięg i kontrola

Źródłem jest katalog z repozytorium z 27 grudnia 2026 r. Weryfikacja obejmuje pełny plik. Pierwsze uruchomienie dla czystego podglądu dodało 5 906 SKU. Kolejna próba wykazała 0 nowych SKU, 0 zmian cen oraz 0 wycofań. Wczytano wszystkie rekordy pliku. Odsetek pokrycia aktualnej oferty Tryumf pozostaje nieznany.

| Kategoria podstawowa | Modele |
|---|---:|
| Medale | 404 |
| Puchary | 335 |
| Statuetki | 282 |
| Statuetki szklane | 208 |
| Figurki | 189 |
| Wstążki | 164 |
| Akcesoria | 162 |
| Trofea | 14 |
| Dyplomy | 11 |
| **Łącznie** | **1 769** |

Pozostałe działy są przekrojami oferty. Produkt może należeć do kilku grup. Pola ceny brutto, netto i VAT są obecne dla 5 904 wariantów. Bez ceny pozostają 9261B-K i 9261C-K, dla których można poprosić o wycenę. Modele bez zdjęć to cztery krążki D9 w odmianach B, S, G i W z końcówką /COLOR oraz BUTTON/(1-99). Warianty ze zdjęciem własnym obejmują 5 898 pozycji. 2 142 z nich mają dodatkowe pole galerii. Wpisy bez zdjęć nie dostały przypisanych podobnych produktów.

Każdy SKU ma opis dostępności i adres źródłowy, 5 117 osobną datę stanu, 149 status „Brak”. Parametry techniczne są zapisane dla 5 897 SKU. 1 553 modele mają opis. Brakuje EAN i kompletnych warunków realizacji. Oznaczenie „ponad 100” nie określa dokładnego stanu. Stan z migawki nie jest rezerwacją magazynową.

## Wyjątki i dane do pozyskania

- Po okresowym HTTP 403 odczytano polską stronę, kartę 2100B i mapę. Przy kolejnych żądaniach ponownie wystąpił błąd 403. Zatrzymano pobieranie. Mapę porównano w [analizie](RESEARCH.md).
- Do uruchomienia integracji partnerskiej potrzebny jest oficjalny adres feedu lub dokumentacja API, autoryzacja w magazynie sekretów, próbka i definicja danych, limity, harmonogram, identyfikatory modelu i SKU, zasady wycofań, pole ceny detalicznej brutto PLN, VAT, opakowania, aktualizacja stanów oraz prawa do dalszej dystrybucji materiałów do kanałów reklamowych. Nie przesyłaj danych logowania pocztą ani w repozytorium.
- Po potwierdzeniu formatu porównaj sześć adresów spoza mapy, pozostałe adresy mapy i kartę każdego brakującego wariantu. Dopiero wtedy wykonaj nowy pełny import. Importer nadpisuje bieżący raport, więc archiwizuj rozstrzygnięcia i wersje przed kolejną synchronizacją.
