# Puchary i Medale

Sklep z polskim katalogiem Tryumf i pracownią personalizacji. W tym wydaniu działają zamówienia testowe. Używaj fikcyjnych danych i osobnego hasła. Żaden status TEST nie potwierdza przelewu ani przyjęcia zlecenia do produkcji.

## Szybki start na Linux x64

Uruchom jako zwykły użytkownik z Node.js 24 i npm, w nowym katalogu bez pliku `.env.local`.

```sh
npm ci
npm run pg
npm run import -- --apply
npm run dev
```

Otwórz [sklep lokalny](http://localhost:3000), [panel](http://localhost:3000/admin) lub [kreator](http://localhost:3000/zestaw). Lokalny PostgreSQL zapisuje dane w `.cache/postgres`. Polecenie `npm run pg` tworzy też prywatny plik `.env.local`. Przy kolejnym starcie wystarczą `npm run pg` i `npm run dev`. Do testu wersji zoptymalizowanej zamiast serwera deweloperskiego użyj `npm run build` i `npm start`. Na Mac, Windows i hostingu przygotuj PostgreSQL zgodnie z [instrukcją](DEPLOYMENT.md).

## Instrukcja dla pracowni

1. **Dostęp**. Wklej w /admin wartość ADMIN_TOKEN bez nazwy pola. Użyj klucza właściwego dla danego środowiska. Właściciel ma pełny dostęp, podobnie jak kierownik. Osobne klucze ograniczają personel do zleceń, produkcji lub treści. Sesja trwa do czterech godzin. Wyloguj się po pracy. Rotacja klucza i restart unieważniają sesję danej roli.
2. **Przegląd**. Sprawdź liczbę i wartości symulacji, najczęstsze pozycje i stan danych. Suma szkiców i zamówień testowych nie przedstawia obrotu firmy.
3. **Produkty**. Wyszukaj SKU z ukośnikiem i znakami plus. Wybierz model oraz wariant. Przed zapisem sprawdź nazwę, opis, etykietę wariantu, dostępność, obraz i cenę brutto. Puste pole ceny uruchamia wycenę. Zaznacz blokadę przy własnej cenie. Archiwizacja ukrywa kartę. Wyróżnienie kieruje model do polecanych. Po zmianie sprawdź kartę w nowej zakładce. Przy konflikcie wersji odśwież panel i porównaj zmiany.
4. **Ceny i dostawa**. Wartości pieniężne wpisuj w PLN. Marżę licz od ceny sprzedaży. Przykładowe wpisy to `Puchary|10` i `2100|5`. Wygrywa model, potem kategoria, na końcu ustawienie globalne. Przy blokadzie importu marża jest pomijana. Rabat kodowy i ilościowy nie sumują się, obowiązuje korzystniejszy. Sprawdź zaokrąglenie i obniżkę przed zapisem. Uzupełnij wyłącznie zatwierdzone opłaty. Brak stawki personalizacji lub przewoźnika wymaga wyceny. Bezpłatny odbiór jest założeniem testowym.
5. **Import CSV**. Pobierz eksport, zachowaj SKU jako tekst. Wybierz plik UTF-8 z separatorem średnikowym. Przejrzyj podgląd, potwierdź pochodzenie cen i odchylenia powyżej 30%. Sprawdź historię. [Szczegóły synchronizacji](IMPORT.md).
6. **Zlecenia**. Otwórz TEST, sprawdź napisy, ilości, pliki, płatność testową i termin. Dodaj notatkę, pracownika i status. Wpisz opis wersji projektu. Klient na /konto może zaakceptować wersję lub poprosić o korektę. Dołączone pliki dostępne są uprawnionym pracownikom. Pobierz dane lub wydrukuj kartę do PDF. Nie wystawia to faktury.
7. **Treści**. Wybierz stronę, wpisz tekst i zapisz. Początek treści zasila opis SEO. Edytuj też baner, zdjęcie główne, galerię, godziny, FAQ i uzupełnienie kontaktu. Wskaż istniejące pliki. Główne dane rejestrowe, adres e-mail, telefon i dane strukturalne są również w kodzie. Przed zmianą sprawdź lib/common.ts, app/layout.tsx, app/page.tsx, components/Footer.tsx i components/Info.tsx.
8. **Personalizacja**. Na karcie wybierz tryb Personalizacja. Plik CSV lub XLSX do 100 000 bajtów powinien mieć po jednym napisie w wierszu, bez nagłówka, do 250 wierszy i 100 znaków na wiersz. Zmień zaznaczoną pozycję, aby obejrzeć podgląd. Inna dedykacja wymaga oddzielnej pozycji. Na koncie zapisuje się tekst. Logo dołącz osobno do zlecenia. Podgląd nie stanowi wzoru do produkcji.

## Dokumentacja

[Stan projektu](PROJECT_STATUS.md) · [Lista uruchomieniowa](TASKS.md) · [Decyzje](DECISIONS.md) · [Źródła i porównanie](RESEARCH.md) · [Raport importu](IMPORT_REPORT.md) · [Testy](QA_REPORT.md) · [Konfiguracja i przywracanie](DEPLOYMENT.md) · [Historia starszej wersji](HISTORY.md)
