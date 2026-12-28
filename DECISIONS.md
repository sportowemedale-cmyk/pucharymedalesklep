# Decyzje
- Zachowujemy istniejący Next.js, TypeScript strict, PostgreSQL, walidację Zod, polskie dane i importery. Katalog ze źródeł publicznych z 27.12 jest materiałem wejściowym. Weryfikacja online częściowa (okresowe błędy HTTP 403). PDF 2026 nie zastępuje źródła cen wariantów. Bez obchodzenia dostępu.
- Wizualizacje kategorii i kampanii są ilustracjami. Karty produktów pokazują odrębne zdjęcia dostawcy. Nie przypisujemy ilustracji konkretnym SKU ani pracowni jako realizacji.
- Wszystkie zamówienia z tej wersji mają oznaczenie TEST. Brak rzeczywistych obciążeń i zmian istniejącego wdrożenia. Nie publikujemy na komercyjnie niedozwolonym planie.
- Podgląd ma osobną, czystą bazę. Dane testów automatycznych zostają w bazie QA. Odzyskiwanie hasła sprawdzono za pomocą lokalnego serwera SMTP. Do realnej wysyłki potrzebna jest właściwa usługa.
- Na stronie startowej priorytet ma czytelność i czas pierwszego obrazu. WebGL pobieramy po wyborze 3D. Obiekty przedstawiają kategorię. Dokładne odwzorowanie każdego SKU wymaga dokumentacji lub plików modeli od dostawcy.
- Opłaty są w groszach. Sprzedawca decyduje o marżach, stawce personalizacji, kosztach przewoźników i promocjach. Ręczne korekty modelu mają pierwszeństwo. Weryfikacja dostępności przy zapisie nie rezerwuje stanu.
- PUBLIC_INDEX=no, Merchant oraz identyfikatory analityczne wyłączone. Wyjątki w ocenie SEO są jawne w raporcie. Plan wdrożeniowy zakłada zachowanie hosta www, dopóki właściciel nie zdecyduje inaczej.
- Nie udostępniamy nowych commitów w publicznym repozytorium. Materiał do przeniesienia zawiera ZIP i pakiet Git względem 826a15e. Wcześniej śledzone pliki produktów pozostają w archiwum roboczym. Nowe zdjęcia kierujemy poza Git.
