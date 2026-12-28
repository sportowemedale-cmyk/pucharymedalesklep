# Lista prac i decyzji przed sprzedażą

## Wykonane w środowisku roboczym

- [x] Analiza projektu, KRS, strony firmy, części dostępnych materiałów Tryumf i innych sklepów.
- [x] Migracja dostępnego katalogu, walidacja, historia, mechanizm aktualizacji i raport.
- [x] Strona marki, karty produktów, przeglądarka modeli 3D, nawigacja i kreator.
- [x] Koszyk, personalizacja, konto, panel, ceny, zlecenia, zdarzenia symulatora.
- [x] Próby w trzech silnikach, zrzuty, Lighthouse, awaria bazy, wycofanie importu i odzyskanie kopii.
- [x] Instrukcje, lokalne commity, workflow CI i konfiguracja hostingu.

## Decyzje i materiały właściciela

- [ ] Uzyskać oficjalny feed lub API oraz potwierdzenie praw do kanałów sprzedażowych. Lista potrzebnych pól w IMPORT_REPORT.md.
- [ ] Potwierdzić kontakt, godziny, autorskie realizacje, partnerstwo, profile i opinie przed publikacją.
- [ ] Zatwierdzić ceny, marże, podatki, koszt personalizacji, progi rabatów, czas i zasady akceptacji projektów oraz wysyłki i odbioru.
- [ ] Wybrać operatora płatności, przewoźników, hosting komercyjny, magazyn obrazów i dokumentów, pocztę oraz wystawianie dokumentów. Uzgodnić budżet.
- [ ] Uzyskać weryfikację prawną regulaminu, płatności, reklamacji, odstąpień i wyjątków przy personalizacji, historii cen przy obniżkach, ochrony danych i cookies, dostępności, informacji o producentach i bezpieczeństwie produktów. Ustalić podstawy przetwarzania, retencję i umowy powierzenia.
- [ ] Zdecydować o publikacji kodu, domenie i terminie przełączenia po odbiorze.

## Prace techniczne do odbioru produkcyjnego

- [ ] Dopasować oficjalne pola do importera, wykonać pełne porównanie źródła, sprawdzić wyjątki i przetestować harmonogram z monitorowaniem zmian i błędów.
- [ ] Oddzielić sprzedaż od trybu TEST, dodać transakcyjny cykl realizacji i rezerwacji zapasów, zweryfikować statusy płatności w sandboxie operatora, podłączyć przewoźników, dokumenty i pocztę. Usunąć symulator z docelowej ścieżki.
- [ ] Przenieść obrazy poza Git i sprawdzić magazyn. Dla prywatnych plików zapewnić skanowanie, izolację i usuwanie osieroconych załączników. Przetestować pełną ścieżkę od pliku źródłowego do akceptacji produkcyjnej.
- [ ] Uzupełnić rozproszone ograniczenia żądań, imienne dostępy pracowników z MFA, monitoring, rotację sekretów, audyt, procedury dostępu i usuwania danych. Ustawić automatyczne kopie szyfrowane poza maszyną i test odtworzenia.
- [ ] Zoptymalizować JS mobilny, usunąć ostrzeżenia, sprawdzić urządzenia i czytniki ekranu, obciążenie i bezpieczeństwo. Uzupełnić pomiary po rzeczywistym ruchu, w tym INP.
- [ ] Uruchomić CI w zatwierdzonym repozytorium i testy odbiorowe na docelowym środowisku. Sprawdzić metadane, URL i przekierowania, analitykę po zgodzie oraz feed Merchant. Utrzymać noindex na wszystkich podglądach.
- [ ] Dopiero po zgodzie przygotować rekordy, TLS, plan wycofania i przełączenie domeny. Sprawdzić płatności, pocztę, widoczność i błędy po starcie.
