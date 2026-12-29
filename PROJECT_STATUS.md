# Puchary i Medale · stan przekazania

**Działa sklep w trybie testowym. Sprzedaż produkcyjna jest wyłączona.** Punkt wyjścia to 826a15e w sportowemedale-cmyk/pucharymedalesklep. Gałąź wersji testowej to feature/sklep-premium. Historia poprzedniej wersji jest w [archiwum](HISTORY.md). Nie zmieniano GitHub main, planu Vercel, DNS, działającej strony ani istniejących danych klientów.

Dostępny jest prywatny podgląd w środowisku roboczym na porcie 3000 z automatycznym wznowieniem po wybudzeniu. Nowy lokalny PostgreSQL ma 1 769 modeli, 5 906 wariantów i w chwili przekazania pustą historię klientów, plików i zamówień. Stałe testy wykonuj na kopii. Klucz właściciela jest oddzielony od kodu i nie trafia do Git.

| Obszar | Stan |
|---|---|
| Sklep | Next.js, TypeScript, PostgreSQL, strony marki, katalog, wyszukiwanie, filtry, porównanie, warianty i ulubione |
| Nagrody | Dwa obiekty 3D, studio napisów, CSV/XLSX, projekty, pliki, kreator z trzema poziomami cen, koszyk i wycena |
| Zamówienia | Konto i gość, checkout, przeliczenie serwerowe, symulator płatności, historia i akceptacja projektu. Bez obciążenia i rezerwacji |
| Pracownia | Role panelu, ceny, rabaty, edycja kart i wybranych treści, zlecenia oraz import CSV. Zdjęcia wskazuje się ścieżkami |
| Hurtownia | Wczytano kompletny zapis z 27.12.2026. Aktualność oraz pełny zasięg wymagają potwierdzenia partnera |
| Jakość | Build i testy lokalne zaliczone. 14 ostrzeżeń ESLint. Telefon poniżej założonego progu wydajności. Brak danych terenowych |
| Wdrożenie | Przygotowano CI, vercel.json, konfigurację, eksport mediów, kopie i instrukcje. Brak publikacji |

Następny etap obejmuje uzgodnienie feedu, rozdzielenie produkcyjnych transakcji od TEST, wybór i wdrożenie operatorów oraz odbiór formalny i techniczny. [Lista prac](TASKS.md), [instrukcja](README.md), [wdrożenie](DEPLOYMENT.md), [kontrola jakości](QA_REPORT.md), [raport danych](IMPORT_REPORT.md), [porównanie](RESEARCH.md).
