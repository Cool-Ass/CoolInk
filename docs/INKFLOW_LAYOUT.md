# CoolInk Flow i układ INKFLOW

Punktem odniesienia był interaktywny prototyp INKFLOW, widoki studia i klienta. Poniższe porównanie dotyczy wersji CoolInk Flow po PR #72 i zmian w PR #73.

| Obszar | CoolInk Flow po PR #72 | Układ według INKFLOW w PR #73 |
| --- | --- | --- |
| Nawigacja | Moduły do codziennej pracy przeplatały się z usługami i ustawieniami. Studio na telefonie wymagało rozwinięcia menu. | Sześć głównych operacji otwiera listę studia. Portal ma osobne grupy „Twój tatuaż” i „Twoje konto”. Na telefonie w obu panelach cztery skróty i „Więcej” są stale dostępne. |
| Nagłówek | Dane konta zajmowały górny pasek. Klient szukał projektu w zakładce z tatuażami. | Pasek wskazuje bieżący moduł. Profil jest w stopce nawigacji. Wyszukiwanie klienta obejmuje moduły i własne projekty poza archiwum. W obu panelach działa Ctrl lub Cmd + K. |
| Dzień studia | Cztery liczniki spraw, osobny przycisk dostosowania i rozbudowana kolejka. | Karty prowadzą do dnia, nowych zgłoszeń, rozliczeń i projektów. Plan dnia sąsiaduje z grupami spraw wymagających decyzji. Widok wszystkich i filtry zachowują daty, priorytety i działania. Suwaki obok „Nowa wizyta” otwierają personalizację. |
| Zgłoszenia i projekty | Oba widoki używały tej samej tablicy. | Zgłoszenia mają wiersze z datą, statusem i działaniami, oddzielne filtry formularzy, propozycji i zadatków. Projekt może wymagać jednocześnie odpowiedzi i sprawdzenia zadatku. Tablica projektów pokazuje sesje i wycenę dla uprawnionych osób. |
| Klient | Zadania, wizyty, karta i odnośniki tworzyły długą listę. | Pierwsza karta wskazuje kolejne działanie, wizytę, aktywny projekt lub początek rezerwacji. Pod nią są postęp i zadania, dalej rozmowy, korzyści i wpłaty. Przy wizycie są odnośniki do zgód, zadatków i kontaktu. |
| Powtarzalne elementy | Różne rozmiary przycisków, przełączników, kart i nagłówków. | Wspólna typografia systemowa, karty z delikatną ramką, zaokrąglenia, inicjały, czytelne stany i ikonografia. Złoto CoolInk wskazuje aktywne elementy. Kolory semantyczne uzupełniają tekst statusu. |

## Reguły produkcyjne

- Dane pochodzą z aktywnej sesji i istniejących zapytań. Przełączanie ról, przykładowe dane, płatności i podpisy z demonstracji pozostają poza aplikacją.
- Do nowych zgłoszeń wliczamy projekty w stanie `inquiry` i nieprzeczytane formularze. Kliknięcie licznika otwiera ten sam zakres. Aktualny stan archiwum i wygasłe oferty nadal podlegają filtrom widoczności.
- Wpłaty oznaczają sumę nieunieważnionych rozliczeń wizyt. Studio widzi ostatnie 30 dni przy uprawnieniu do finansów. Pozostałe role widzą liczbę spraw. Klient widzi sumę własnych rozliczeń. Osobne zadatki pozostają na stronie płatności.
- Postęp dotyczy ukończonych sesji tatuażu. Przy przedziale używamy górnej granicy i pokazujemy cały przedział. Bez szacunku widoczna jest liczba ukończonych sesji. Zapełnienie paska nie zmienia statusu projektu.
- Rezerwacja zaczyna się od faktycznie dostępnego terminu. Formularz dopasowuje etapy do zgód i rodzaju wizyty. Nadal obsługuje kontynuacje, konsultacje, Flash, listę rezerwową i odzyskanie szkicu.
- Zachowane są oryginalne logo z CMS, paleta CoolInk, moduły dodatkowe, indywidualne układy i dotychczasowe API. Wydanie nie wymaga migracji.
