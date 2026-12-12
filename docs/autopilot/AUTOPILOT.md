# CoolInk Autopilot v1 — pamięć i runbook

## Checkpoint — SECURITY-RELEASE-20261210

- Aktualizacja z 12 grudnia zastępuje wcześniejszy alarm Kalendarza.
  Sześć eksportów obsłużono, kolejka jest pusta. Pełna synchronizacja
  i monitoring przeszły. Google zatwierdził markę i została opublikowana.
  Do oceny zakresów Google wymaga filmu. Szczegóły w RELEASE_LOG.

- Aktualizacja11 grudnia: PR70 scalony jako06f83e9; exact-main CI48669289223,
  pełny restore48669289247 z zapisanego backup48618677406 i monitoring
  odzyskiwania48669626119/48705183688 SUCCESS. Wcześniejszy błąd testu logout
  opisany poniżej został rozwiązany. Publiczny pakiet6dedd0d pozostaje wdrożony;
  Google oraz Vercel2FA nadal wymagają udziału właściciela, patrz RELEASE_LOG.

- PR68 wdrożony ręcznie na https://coolinktattoo.studio około 13:38 UTC:
  main `6dedd0d7afef1d3eebf96ab5eb961ead672c6ba1`, Vercel
  `EUyv5zAH2jNEio1EcVLdAmZfx17B`. Zgoda SECURITY-RELEASE-20261210.
  Exact-branch CI48555930228 i exact-main CI48556957648 SUCCESS.
- Backup przed wydaniem48553316713 i pełny restore48553938563 SUCCESS.
  Po wydaniu backup48558586445 SUCCESS, ale restore48559152979 FAILED
  na client-logout: izolowana bramka GoTrue odrzucała nową ścieżkę
  POST /logout?scope=local. Baza/Auth, liczniki i21 obiektów mediów PASS.
- Naprawa dotyczy wyłącznie izolowanego testu odzyskiwania. Pozwala na dokładny
  local logout do istniejącego loopback GoTrue, odrzuca pozostałe ścieżki
  i sprawdza odrzucenie ponownie użytego cookie. Nie osłabia aplikacji.
  Pełny drill zapisanego artefaktu wymagany przed uznaniem odzyskiwania za PASS.
- Produkcyjne migracje20261208010000 i20261208020000 potwierdzone odczytem SQL.
  Smoke13:38 i22:55 UTC: strony200, chronione API401, CSP enforced,
  brak X-Powered-By, publiczna polityka v2 i metatag Google obecne.
- Google Search Console: własność domeny potwierdzona. OAuth In Production,
  nowe origin/callback zapisane; weryfikacja marki nadal blokowana przez Google,
  dodatkowe sprawdzenie wymaga uzasadnienia zakresów i filmu demonstracyjnego.
  Nie wysłano niekompletnego wniosku. Calendar worker48558591935:
  GOOGLE_EXPORT_QUEUE_STALE,6 EXPORT_FAILED; przyczyna dostępu niepotwierdzona.
  Wymagane logowanie właściciela do aplikacji, nie samo zalogowanie do Google.
- Nie wykonano usuwania danych klientów, restore produkcji ani zakupu usług.
  Rollback: poprzedni artefakt ZwVRSG76SG5rkFkPNhz96TaCNMj4 / aeb236d,
  zgodne mocniejsze funkcje bazy pozostają; rollback niewykonany.

## Checkpoint — WAITLIST-INTEGRITY-20261013

- VERIFYING PR55, root run01a1334a-fc98-7bc2-ad41-7a20cdb15d13, ai/waitlist-integrity-20261013, baseab52372, initial coded24b0c0.
- MEDIUM: existing waitlist race fixes; no migration/auth/financial rule changes. Scope, audit A–H, tests and rollback: [autopilot-state](../autopilot-state.md).
- Local worker inventory checked; no second active CoolInk task or open waitlist PR. No production writes, merge or deployment authorized by this run.
- Local520 tests/types/lint/build/audit PASS; no local isolated credentials. CI38342933533 passed security/DB/HTTP but concurrent-offer browser test returned2x500. Bounded transaction acquisition/lifetime fix a084e4d is in CI38344206175; expiry reconciles manual admin status changes in the final follow-up. Full exact-head rerun required. No merge/promotion; see state for details.

## Checkpoint — VISIT-DEPOSITS-20261013

- VERIFYING / WAITING_APPROVAL, jeden root Worker, ai/visit-deposits, base9ebb598.
  Lease2026-10-12 22:48UTC do23:45UTC. Właściciel zatwierdził podgląd
  „okej jest super. wdrażamy”: gotówka pierwsza, BLIK drugi, ikony copy,
  edytowalne instrukcje i opcjonalna informacja o gotówce.
- HIGH: zadatek konkretnej wizyty, addytywne pola Appointment, bez usuwania
  starych pól projektu i automatycznego backfill. Jednorazowe ręczne przypisanie
  starego zadatku przez finance admina, bez zmiany kwoty/statusu i z audytem.
  Finalny commit i zakres migracji wymagają zgody przed merge/build produkcyjnym.
- Plan: unit/API walidacja kwot, uprawnień, niezależności sesji, przypisania;
  typecheck/lint, izolowane migracje i desktop/mobile E2E, exact-head/main gates.
  Świeży backup i restore proof przed produkcyjną migracją.
- Implementacja: lokalnie485 unit PASS, typecheck PASS, lint0 errors (15 istniejących
  img warnings); schema validate PASS, browser/script syntax i diff check PASS.
  CI dodaje izolowany test addytywnej migracji, zachowania legacy, explicit assign,
  niezależności sesji, retencji i desktop/mobile payment/settings E2E.
  Retencja obejmuje nowe zadatki; bez automatycznych kasowań lub wykonania
  wniosku na produkcji. Żadnej zmiany danych produkcyjnych w tej sesji.
- Następnie PR/exact-head CI; pending final SHA approval przed merge/build
  produkcyjnym. Vercel Preview nie migruje wspólnej bazy, więc izolowane CI
  potwierdza nowe pola przed migracją; nie testować finansowych zapisów na produkcji.
  Rollback kodu9ebb598/gnJqbQAKw1fyysnKFT3e4wzwNLj1 zgodny ze starymi
  zachowanymi polami, ale po użyciu nowego modelu wymaga wstrzymania zmian
  zadatków i uzgodnienia UI odczytu nowych wpisów; bez down/restore danych.

## Checkpoint — BLIK-PHONE-20261012

- WAITING_APPROVAL / VERIFYING, jeden root Worker, ai/blik-phone-deposit, base f0b27bd;
  lease 2026-10-11 22:30–23:25UTC. Poprzedni PR52 merged i promowany
  11Oct02:01UTC; obserwacja tamtej sesji została przerwana, nie deklarować DONE.
- Właściciel wybrał BLIK na telefon i podał numer odbiorcy w bieżącym czacie.
  Wyłącznie instrukcja w koncie klienta dla ustalonego oczekującego zadatku,
  kopiowanie numeru/kwoty/tytułu; klient wykonuje przelew w aplikacji banku.
  Studio nadal ręcznie potwierdza wpływ istniejącym formularzem.
- MEDIUM UI; ostrożnościowo finalna zgoda na SHA przed publikacją instrukcji
  odbiorcy (kontekst płatności). Bez bank API, kodów BLIK, automatycznego paid,
  migracji, mutacji finansowych, nowych uprawnień, sekretów lub zależności.
- Kryteria: poprawny odbiorca i istniejąca kwota PLN; brak CTA dla zapłaconych,
  zwróconych, anulowanych, zakończonych i konsultacji; copy success/failure;
  home + szczegóły tego samego projektu. Unit/types/lint i izolowane E2E,
  pełne exact-head/main gates; rollback kodu f0b27bd bez restore.
- Lokalnie16 unit PASS, typecheck PASS, targeted lint0errors (1 istniejące img
  warning), browser spec syntax i diff check PASS. Izolowane desktop/mobile E2E
  dodane: home/detail/paid hide, copy success/denial, status DB bez zmiany.
  Pełne exact-head CI wymagane. Lease zwolniony podczas oczekiwania na zgodę.
- Aktualna produkcja znana:4Ky4Yr1QDHqhLV3w3uYKwPaFKJeU/f0b27bd.
  Nie ponawiać jej promocji w ramach tego zadania.

## Checkpoint — STUDIO-WORKSPACE-20261010

- VERIFYING03:06UTC root ai/studio-workspace, base121b63e; lease do04:00UTC.
- Lokalnie typecheck/lint0errors i42 targeted testy PASS; pełne CI wymagane.
  Dodane izolowane desktop/mobile E2E: tydzień/miesiąc, workspace dokumenty/
  rozmowa/rozliczenie bez zapisu, szerokości sekcji i Finanse.
- MEDIUM: właściciel zlecił resztę propozycji „Studio” w bieżącym czacie.
  Tydzień/miesiąc kalendarza, potwierdzane przenoszenie, jeden drawer wizyty
  z istniejącym rozliczeniem, dane klienta i komunikacja w kontekście,
  finanse jako odczyt istniejących rozliczeń, następna czynność klienta,
  wolne miejsca i szerokości pulpitu, spójna nawigacja i powierzchnie.
- Bez migracji, zmian zasad finansowych/auth/sekretów/monitoringu.
  Zapisy wyłącznie istniejącymi endpointami i uprawnieniami.
- Exact-head/main CI3jobs, oba Vercel, izolowane E2E i manual promotion;
  smoke200/401 oraz15min obserwacji przed DONE.
- Rollback121b63e/AFr8yMzZPgBLEvDtksarXUwGMkVw code-only, bez restore.

## Checkpoint — STUDIO-WORKFLOW-20261010

- VERIFYING: jeden root Worker, ai/studio-workflow-cleanup, base d3a6ec0.
  Lease do01:15UTC, 10Oct; nie uruchamiać równoległego Workera.
- MEDIUM, zgoda właściciela w bieżącym czacie: „zezwalam na zmiany.
  Daj znać jak wdrożysz na produkcję” dla wskazanego kierunku UX.
- Zakres: kategorie kolejki i daty wizyt, monitoring tylko w ustawieniach,
  masonry sekcji bez pustych rzędów, narzędzia układu w trybie dostosowania,
  prośby z datą w dzwonku oraz boczny panel edycji/rozliczenia wizyty.
  Bez migracji, zmian autoryzacji, sekretów, harmonogramów i reguł płatności.
  Monitoring nadal działa; jego progi i backend pozostają bez zmian.
- Lokalnie typy i10 targeted testów PASS; pełne exact-head/main CI,
  izolowane E2E desktop/mobile i oba konteksty Vercel wymagane.
- Kryteria: zgłoszenia według terminu, oddzielne kontynuacje i rozliczenia,
  brak technicznych alarmów/liczników w kolejce, daty w powiadomieniach,
  niezależne wysokości sekcji, deeplink do właściwej wizyty i Escape/focus.
- Publikacja ręczna dopiero po bramkach; rollback code-only d3a6ec0 /
  HTg3pxqKhH3pRTVnokSFsicGDGhV. Bez produkcyjnych fixtures/restore.

## Checkpoint — CLIENT-WORKFLOW-MEDIA-20261009

- IMPLEMENTING: jeden root Worker, ai/client-workflow-media-fixes, base a2ca37c.
  Poprzedni pakiet MODULE-HEALTH jest DONE na produkcji a2ca37c; dowody
  i obserwacja 03:04–03:20 UTC na ai/release-health-production-evidence/0eb598b.
- Zakres: źródło pozyskania w danych klienta zamiast projektu; pojedynczy
  zestaw pieczątek w nagłówku; kohorta kont online bez wizyty/projektu;
  niezależna wysokość i rozwijanie kart mediów.
- HIGH RISK: addytywne Client.leadSource; deterministyczny backfill źródła
  z najstarszego znanego projektu. Nie usuwa starej kolumny projektu.
  registeredAt wycofane przed merge: brak zmian logowania, Auth lub dat w bazie.
  Rejestracje to readonly agregat Auth, również konta bez profilu/pierwszego logowania.
  Brak zmian płatności, OAuth i sekretów.
- Rejestracje: prawdziwa data Auth, nie createdAt kontaktu CRM ani publicznie
  edytowalna wiadomość. Wykluczone kontakty bez konta i profile z wnioskiem
  prywatności. Segmenty zachodzą na siebie; wyjaśnione w kartach.
- Walidacja: targeted unit/API, typecheck/lint, nowe izolowane scenariusze E2E
  dla mediów, edycji źródła i pojedynczego progresu; pełne exact-head/main CI.
  Lokalny typecheck PASS; targeted unit/API PASS, lint bez błędów (istniejące
  ostrzeżenie img w ProjectManager). SQL migracji sprawdzany na izolowanym
  schemacie z rollbackiem w CI; brak lokalnych/produkcyjnych operacji DB.
- Przed skutkiem produkcyjnym: osobny PR, zgoda właściciela na finalny commit
  i zakres migracji, backup gate. Bez produkcyjnych fixtures, db:push lub restore.
  PR50: pytanie dla 91bf0cf nie dotyczy nowego head; wymagane odświeżenie zgody
  po finalnej walidacji uproszczonego zakresu.
- Rollback kodu: a2ca37c / EViPBuRL8pDg56oVmKubJqXEmy4a.
  Kolumnę i przeniesione wartości zachować; nie wykonywać destructive down.
  Po promocji smoke i co najmniej 15 min obserwacji.

## Checkpoint — MODULE-HEALTH-20261009

- VERIFYING02:26UTC, jeden root Worker ai/release-pr48-evidence, MEDIUM;
  lease do03:30UTC. Owner approval PR48 comment6072874486 dla d3677f6.
  Exact-head CI37873680806 wszystkie3jobs SUCCESS, oba Vercel SUCCESS.
  Squash main d8e33ab46fc2c199e11af5d47e69d96739971271; exact-main gate
  wymagany przed promocją. Produkcja nadal413ca66. Bez nowych sync/fixture.
  Main CI nie powstał: squash message odziedziczył [skip ci] z poprzedniego
  docs-only commitu. Bez bypass i bez force/amend. LOW RISK docs-only follow-up
  prowadzi finalny artefakt przez nowe exact-head/main gates; kod aplikacji
  identyczny z zatwierdzonym PR48. Vercel d8e33ab Ready, ale nie promowany.
- Diagnoza produkcji: Google queue0, lastSyncedAt09Oct03:58:16CEST;
  ręczny endpoint zapisuje connection.lastSyncedAt, nie operational.reminders.success.
  Recovery37872966801 SUCCESS02:06:32UTC; świeży dashboard nie pokazuje już
  alarmu monitoringu, wciąż pokazuje dawny wspólny błąd08Oct10:18CEST.
- Nowe niezależne audit receipts operational.google_calendar_sync,
  reminders_worker i recovery_monitor, osobne success/failure/codes/timestamps.
  Recovery canonical internal.recoveryMonitor i próg2h bez zmian.
- Google wyjątek nie blokuje przypomnień; częściowy sync nie leczy alarmu.
  Legacy combined failure bez przypisywania modułu; nowe statusy nie wygasają24h.
- Plan: targeted isolation/manual/receipt/recovery tests, types/lint, exactCI;
  osobny PR i zgoda właściciela na finalny commit przed merge/promocją.
  Rollback413ca66/DbPbNeVnckttDDw2A7w9nMUo1Yz8, code-only, bez restore.
- Lokalnie89 plików/402 testy PASS; types i targeted lint PASS. Finalny headCI
  oraz zgoda właściciela nadal wymagane; lease zwolniony podczas oczekiwania.

## Checkpoint — 2026-10-09 OPERATIONAL-ALERTS-20261009

- DONE 01:52 UTC, jeden root Worker, lease zwolniony, IDLE.
  Właściciel zatwierdził PR45 i patch16.3.8: comment6072201812.
  Exact-headce32904 CI37868152072 wszystkie3jobs SUCCESS, oba Vercel SUCCESS.
  Squash main413ca66; exact-main CI37869186349 wszystkie3jobs SUCCESS.
  Staged Production DbPbNeVnckttDDw2A7w9nMUo1Yz8/cool-9gr1anr4i Ready;
  dokładny main413ca66 potwierdzony w Vercel.
  Staged home zweryfikowany w browser (Vercel SSO). Shell200 to redirect na
  Vercel login, nie dowód smoke aplikacji. StagedAPI zablokowane przez browser;
  nie obchodzono blokady. HTTP authorization gates w CI pozostają wymagane.
  Auto-Assign Custom Production Domains Disabled; ręczna promocja01:36UTC,
  Current Domains www.coolinktattoo.pl potwierdzone na artefakcie413ca66.
  Pierwszy produkcyjny smoke home/app/admin-login200, protected API401.
  Obserwacja01:36:32–01:52UTC PASS. Końcowy readonly smoke200/401;
  Production Last15min84 wywołania, Error0%, Timeout0%, CPU P75 13ms.
  Dowody artifacts/pr45-production-2026-10-09.png oraz pr45-observation-2026-10-09.png.
  Poniższe WAITING_APPROVAL/BLOCKED to historyczne checkpointy, nie aktualny stan PR45.
  Readonly baseline home/app/admin-login200, protected API401; Production
  Last15min invocations68, Error0%, Timeout0%, CPU P75 256ms.
  Zalogowany właściciel: settings Google queue1, EXPORT_FAILED1, oldest08Oct16:23CEST;
  last sync07Oct18:37CEST. Bez ręcznych produkcyjnych sync/zmian tokenów.

- Jeden root Worker, ai/operational-alert-recovery, MEDIUM.
- Alarm przypomnień rozwiązuje późniejszy sukces; historia pozostaje.
  Raport recovery pokazuje czas ostatniego wyniku bez zmiany limitu2h.
- Worker Google loguje tylko allowlistowany kod odpowiedzi, nigdy pełną treść.
  Run37852622723 i37816270356 HTTP503; dokładna przyczyna niepotwierdzona.
- Targeted14 tests, typecheck i targeted lint PASS dla pierwszej poprawki.
  CI37867395337 FAIL audit Next16.3.6. Minimalny patch Next/eslint16.3.8
  (GHSA-cjq9-62q9-8jv4 i powiązane advisory) przygotowany; targeted14 i audit0 PASS.
  PR45: nowy exact-head CI wymagany. Bez zmian auth, danych klientów,
  migracji, OAuth, sekretów i harmonogramów. Bez ręcznych produkcyjnych jobów.
- Publikacja wymaga zgody na finalny commit i exact-head/main gates.
  Browser działa po restarcie. Vercel dostępny; Hobby przechowuje tylko1h logów,
  wcześniejsze503 poza zakresem. Panel CoolInk wymaga logowania/MFA właściciela.
  WAITING_APPROVAL: PR45+minimalny patch16.3.8; pytanie w czacie. Lease zwolniony.
  Nie deklarować naprawy integracji ani wdrożenia. Rollback: c304744 bez restore.

Zasady nadrzędne: [AUTOPILOT_RULES](../../AUTOPILOT_RULES.md).

## Aktualny checkpoint — 2026-10-06 22:20 UTC / 2026-10-07 00:20 CEST

- VERIFYING23:23UTC, lease do00:15UTC: CI37545093262 desktop komunikaty PASS
  (format/emoji/upload/render/dismiss/bell/CMS). 64px realistyczny fixture działa;
  1px AVIF nie dekoduje się w Chromium. Nie zmieniać formatów całej aplikacji.
  Desktop loyalty test trafił na dwa zagnieżdżone summary; selektor teraz wskazuje
  bezpośredni nagłówek szczegółów. Asercje open/focus/overflow zostają bez zmian.
  Usunięto verbose diagnostykę, pozostawiono raw/optimized200 + decode asercje.

- FIXING23:00UTC, lease do23:55UTC: CI37542058239 potwierdził raw i optimized
  HTTP200, ale browser naturalWidth0. Dodana wyłącznie diagnostyka dekodowania
  bajtów i publicznych requestfailed, bez trace/cookies/prywatnych mediów.
  Nie obniżono asercji; brak merge/promocji. Lokalny Windows Turbopack/font błąd
  nie występuje w CI Linux (build PASS), nie zmieniać fontów w tym pakiecie.

- FIXING od22:33UTC, lease do23:30UTC: CI37539805825 potwierdził format/emoji/upload,
  lecz runtime public upload nie ładuje się (naturalWidth0). Next static public
  inventory nie zawiera plików utworzonych po starcie. Dynamiczny fallback
  wyłącznie zarejestrowanych publicznych UUID.webp; bez prywatnych zdjęć/zmian
  uploadu lub uprawnień. Zachowana pełna asercja dekodowania obrazu E2E.

- FIXING: CI37538433323 zatrzymany na zmiennej etykiecie kontrolowanego textarea.
  Artefakt browser-report potwierdza poprawny markup; dodatkowy error oznacza
  jedynie zatrzymanie po pierwszym błędzie, nie błąd cleanup. Stałe aria-label
  i deterministyczne zaznaczenie prawdziwego tekstu przed formatowaniem.
  Types/build/unit/audit/RLS PASS; pełny exact-head browser cykl nadal wymagany.

- VERIFYING od22:05UTC, jeden root Worker, lease do23:00UTC. Właściciel
  zatwierdził „tak” oba pakiety i sharp0.35.5 po pełnych testach; dowód
  https://github.com/Cool-Ass/CoolInk/pull/43#issuecomment-6026311085.
- PR42 c6f33ab włączony do PR43, jeden finalny head/main cykl, jedna promocja.
  Stary PR42 zamknąć jako zastąpiony dopiero po sukcesie rollup.
- Minimalny sharp0.35.4→0.35.5 plus jego @img/libvips; npm production audit0,
  bez audit fix --force lub szerokiej aktualizacji. Produkcja nadalfe857c0.

- WAITING_APPROVAL, jeden root Worker ai/announcement-rich-content, lease
  zwolniony przed oczekiwaniem na właściciela. ANNOUNCEMENT-RICH-20261007 MEDIUM.
- Zlecenie: różne formatowania, emoji i obrazy w komunikatach. Text-only markup
  bez HTML execution,32 emoji,4 publiczne media z opisami, upload/picker/preview.
  Backend sprawdza Media, retry obejmuje format/obrazy; żadnej zmiany auth/upload/RLS.
- Typecheck i targeted lint PASS,11 announcement unit tests PASS, node check
  browser spec PASS. Dodana E2E desktop/mobile regresja format/emoji/upload/render,
  jeszcze niewykonana. Nie twierdzić, że cały E2E przeszedł.
- Publikację blokuje GHSA-wq5f-xc86-pv6w sharp0.35.4; minimalny patch0.35.5
  poza zakresem poprzedniej zgody. Wymagane zatwierdzenie rozszerzonego pakietu,
  osobny PR, pełne exact-head/main gates i ręczna promocja.
- PR42 c6f33ab: kółka pieczątek przy nazwie, lokalne types/lint PASS; CI37537167381
  backup/codeql PASS, verify FAIL na sharp audit. Brak merge lub promocji.
- Produkcja PR41 fe857c0/GFN7yZMAwGvcyxa47o61kYAu94kH, promocja07:44UTC,
  smoke07:44:22/08:00:19UTC i ponad15min obserwacji PASS. Dowody PR41
  https://github.com/Cool-Ass/CoolInk/pull/41#issuecomment-6012028861,
  docs-only commit27a4992, ai/release-pr41-evidence. Nie publikować evidence SHA.
- Rollbackfe857c0 bez restore, bez produkcyjnych kampanii testowych. Stary kod
  pokazuje rich znaczniki jako tekst i nie obrazy: wyłączyć nowe komunikaty
  przed ewentualnym rollbackiem. Docelowo brak zmiany zasad płatności/pieczątek.

## Historyczny checkpoint — 2026-10-06 06:55 UTC / 08:55 CEST

- FIXING, jeden root Worker ai/client-announcements, lease do07:50UTC.
- Właściciel zatwierdził PR41 w czacie: „Zatwierdzam”. Publikacja po testach.
- CI37423946945: CodeQL/backup PASS; verify wykrył503 przy publikacji silent
  w nowej browser regresji. Nie scalono ani nie promowano niesprawnego pakietu.
- Zdiagnozować transakcję publikacji, poprawić bez rozszerzenia zakresu, ponowić
  exact-head gates. Produkcja nadalad434aa.
- c18468e/CI37426601486: silent publikacja i persistent dismiss PASS; techniczny
  page.request dostał401 poza browserowym transportem ciasteczek sesji. Test fan-out
  i disable używa teraz browser fetch jak UI, bez zmiany auth lub asercji.
- 7af2fc4/CI37427861146: nowe komunikaty/CMS desktop i mobile PASS (5/6
  scenariuszy), istniejący test mobile Escape wysłał klawisz przed rAF autofocus
  popoveru. Dodano oczekiwanie na focus dialogu przed Escape; zachowano asercję
  przywrócenia focusu. Bez zmian buildera. Nowy exact-head CI wymagany.

## Historyczny checkpoint — 2026-10-06 06:35 UTC / 08:35 CEST

- WAITING_APPROVAL, PR41 https://github.com/Cool-Ass/CoolInk/pull/41.
- Exact-head7385b7846e4e7b248a9d5958aa8d7ef1221a8c4a; CI37423946945 trwa
  (verify/typecheck, CodeQL analyze, backup concurrent writes). Vercel primary
  pending, pomocniczy success. Nie jest to jeszcze wynik wszystkich bramek.
- Poprzedni CI37423741671 zatrzymał się na npm audit; source-map-js1.2.2
  naprawia advisory. Zero production lock audit; pozostałe zależności bez zmian.
- Zgoda w czacie poproszona na komunikaty i spójność CMS; zakres obejmuje też
  wymagany minimalny security patch opisany w PR komentarzu6010716930.
- Brak merge/promocji PR41; produkcja nadalad434aa. Nie wysłano komunikatów
  do realnych klientów. Lease zwolniony podczas oczekiwania na właściciela.
- Następny krok: decyzja właściciela + wszystkie exact-head checks, normalmerge,
  wszystkie exact-main checks, ręczna promocja, readonly smoke i15min obserwacji.
- Ten lokalny checkpoint jest własną zmianą dokumentacyjną, jeszcze bez commita;
  nie generować nowego SHA aplikacji tylko po to, by zapisać status CI.

## Historyczny checkpoint — 2026-10-06 06:29 UTC / 08:29 CEST

- VERIFYING, ai/client-announcements, jeden root Worker, lease do07:12UTC.
- MEDIUM: nowe komunikaty (silent/dzwonek, expiry, dismiss, disable, UUID retry)
  oraz wspólna prezentacja Pages/Portfolio/Media i formularzy CMS.
- Brak migracji, rozszerzenia RBAC, wysyłek zewnętrznych lub zmian płatności.
  Limity100 komunikatów/5000 dzwonków; istniejący privacy cleanup usuwa markery.
- 10 ukierunkowanych testów PASS; typecheck i lint zmienionego zakresu PASS.
  Nowe izolowane browser regresje desktop/mobile czekają na exact CI.
- CI37423741671 zatrzymany na nowym advisory GHSA-68fv-2mgg-jv7q:
  source-map-js1.2.1. Minimalny lockfile patch do1.2.2; production lock audit0.
  Bez force update lub obniżenia bramek. Nowy exact SHA wymaga wszystkich checks.
- PR40 zakończony; nowy zakres wymaga osobnego PR i zgody właściciela przed
  merge/promocją. Rollbackad434aa/8BydWbL4snRywt6f1fjkEvBTAScW bez restore.

## Historyczny checkpoint — 2026-10-06 06:12 UTC / 08:12 CEST

- PR40 DONE: końcowy readonly smoke home/app/admin-login200, chronione API401.
- Obserwacja została przerwana po pierwszym smoke i wznowiona rano; nie jest
  to ciągły monitoring nocy. Świeże Production Last15min 05:56–06:11UTC:
  Error0%/Timeout0%. Produkcyjny deployment ad434aa pozostaje bez zmian.
- Nowy zakres MEDIUM: komunikaty admina w panelu klienta (opcjonalny dzwonek,
  zamknięcie przez klienta i wyłączenie przez admina) oraz spójność Pages,
  Portfolio i Media z istniejącymi tokenami studio. Bez wysyłania kampanii.
- Jeden root Worker; lease do07:12UTC. Osobny PR, zgoda przed publikacją.

## Historyczny checkpoint — 2026-10-06 00:58 UTC / 02:58 CEST

- OBSERVING, jeden root Worker, ai/release-pr40-evidence, lease do01:18UTC.
- PR40 scalony po zatwierdzeniu rozszerzonego zakresu przez właściciela:
  https://github.com/Cool-Ass/CoolInk/pull/40#issuecomment-6006361951.
- Exact-head9b44b46 CI37394486798 i exact-mainad434aa CI37395584488 SUCCESS:
  verify/E2E/security/backup; Vercel obu projektów SUCCESS.
- Ręczna promocja00:56:43UTC, Vercel8BydWbL4snRywt6f1fjkEvBTAScW,
  cool-o7basf33p-cool-ass.vercel.app, www.coolinktattoo.pl / cool-ink.vercel.app.
- Start smoke/obserwacji00:57:09UTC. Home/app/admin-login200, chronione API401.
  Auto-assign Custom Production Domains nadal Disabled. Bez fixture produkcyjnych.
- Rollback8a9431e/fLYEoVMDMxwLS9B7iDeRuSJDdJAX bez restore. Następny krok:
  minimum15min obserwacji, końcowy smoke i zamknięcie RELEASE_LOG.
- Po wdrożeniu właściciel zlecił „zajmij się powiadomieniem”; brak jednoznacznego
  wskazania rodzaju/usterki. Pytanie w czacie, nie zmieniać niczego na domysł.

## Historyczny checkpoint — 2026-10-06 00:23 UTC / 02:23 CEST

- VERIFYING, jeden root Worker ai/text-effects-group, lease do01:18UTC.
- PR40 rozszerzony na żądanie właściciela: obraz jako nakładka tła oraz
  przezroczyste tło widgetu Obraz. MEDIUM, zgoda przed merge/publikacją wymagana.
- Nakładka wspólna dla widgetów/kolumn/sekcji, obraz + kolor, krycie, fit,
  pozycja i repeat; nie zasłania interakcji ani nie zmienia krycia treści.
- Upload już zachowuje alpha; test rzeczywistych pikseli PNG/WebP PASS.
  Usunięto wymuszony charcoal z ramki wczytanego obrazu; placeholder bez zmian.
- 13 ukierunkowanych testów PASS, typecheck i lint bez błędów. Browser regresje
  obejmują overlay w canvasie/public i przezroczystą ramkę. Nowe exact CI wymagane;
  wcześniejsze CI37391982666 SUCCESS dotyczy wyłącznie afc347c, nie nowego zakresu.
- Produkcja nadal8a9431e/fLYEoVMDMxwLS9B7iDeRuSJDdJAX, ten sam rollback bez restore.

## Historyczny checkpoint — 2026-10-06 00:03 UTC / 02:03 CEST

- VERIFYING, jeden root Worker, ai/text-effects-group, lease do00:58UTC.
- TEXT-GROUP-20261006, LOW: właściciel wskazał błędny osobny wiersz
  „Obrys i cień tekstu” i zlecił poprawkę. Przeniesiono go do istniejącego
  PanelSection Tekst bez zmiany wartości, stylowania ani mechanizmu popoverów.
- Dodano browser regresję rodzica, zwijania, otwierania i Escape/focus.
  Lint zmienionych plików i typecheck PASS. Exact CI/E2E/security obowiązkowe.
- Publiczny8a9431e/fLYEoVMDMxwLS9B7iDeRuSJDdJAX pozostaje bez zmian.
  Rollback tego UI-only pakietu: ten sam deployment, bez restore danych.
- Włączono wyłącznie dowodową dokumentację poprzedniego wydania PR39
  z osobnego brancha; nie ponawiać jego publikacji/testów jako nowego zadania.
- Następny krok: PR poprawki, exact checks, normal merge i ręczna promocja.

## Zakończony checkpoint — 2026-10-06 01:54 CEST / 2026-10-05 23:54 UTC

- IDLE, PR39 opublikowany i zweryfikowany; lease zwolniony, bez drugiego Workera.
- PR39 scalony po zgodzie właściciela i CI37367158121 attempt2 SUCCESS.
- Exact-main `8a9431ed9d26cb285f38fb47393d2e708092d47d`, CI37388586456
  SUCCESS: verify/E2E, gitleaks, CodeQL i backup-snapshot.
- Vercel `fLYEoVMDMxwLS9B7iDeRuSJDdJAX`, `cool-d1658zr1e-cool-ass.vercel.app`,
  promocja 2026-10-05 23:37:35 UTC na www.coolinktattoo.pl / cool-ink.vercel.app.
- Readonly smoke: home, klient, admin/login, terminy HTTP200; chronione API
  kalendarza i ustawień lojalności HTTP401 bez sesji. Error Rate0%.
- Auto-assign Custom Production Domains nadal Disabled po promocji.
- Brak migracji, produkcyjnych fixture, zmian zasad płatności lub uprawnień.
- Obserwacja PASS,23:38:30–23:54:07UTC, ponad15min; Production Error0%/Timeout0%,
  końcowy readonly smoke PASS. Kalendarz istniejącej sesji klienta i logo
  renderują się poprawnie; admin wymaga logowania, MFA nie omijano.
- Rollback202c8f1/CXSorzy7faJTyhSr2PNCPynFVXRS bez restore; niewykonany.
- Następny krok: rutynowy monitoring, bez ponownego wdrażania tego pakietu.
  Osobny dokumentacyjny branch ai/release-pr39-evidence nie jest SHA aplikacji.
- Dowody operacyjne: https://github.com/Cool-Ass/CoolInk/pull/39.

## Historyczny checkpoint — 2026-10-05 19:40 UTC

- VERIFYING, jeden root Worker, branch `ai/compact-controls-workflow`, lease do20:35UTC.
- Zakres nowego żądania właściciela: kompaktowy inspector całego buildera,
  prowadnice px/drag/kąt/duplikacja, sesje od najnowszej i wspólny ekran rozliczenia.
- MEDIUM: zmiany prezentacji/workflow. Bez zmian reguł finansowych, endpointów,
  schematu, uprawnień, produkcyjnych danych lub sekretów. Wdrożenie wymaga
  dokładnego SHA CI/E2E/security i ręcznej promocji; nie deklarowano publikacji.
- Bazowy publiczny main202c8f1. Dotychczasowy audyt pozostaje zakończony.
- PR39 zatwierdzony przez właściciela „Tak, opublikuj po testach”. Lokalne
  typecheck/lint i36 ukierunkowanych testów PASS. CI37365802883/37366246658
  oczekują na runner; nie anulować. Dokładna najnowsza wersja wymaga nowych checks.
- 20:00UTC: potwierdzona publiczna awaria przydzielania GitHub-hosted runnerów,
  https://www.githubstatus.com/ (incydent od19:11UTC). CodeQL pierwszego PR run
  SUCCESS, verify/backup-snapshot queued; nie pomijać bramek ani anulować izolacji.
- Edycja początku wizyty zachowuje jej dotychczasowy czas; edycja końca niezależna.
  Globalny motyw nie podmienia kolorów chrome inspektora (kontrast UI).
- Kalendarz: edycja dat/czasu w tym samym modalu i przejście do tej wizyty
  w rozliczeniach; URL otwiera wyłącznie formularz dla server-eligible wizyty,
  nie zatwierdza płatności/rabatu i nie rozszerza uprawnień.
- Main schedule37302779331: scanner wykrył synthetic SESSION_SECRET fixture
  tests/privateBlobUploads.test.ts:26/92d053a, nie produkcyjny sekret;
  nie zmieniano scanner policy ani kluczy. Nowe exact-SHA checks są obowiązkowe.
- Następny krok: exact CI/E2E/security PR39, merge po bramkach, staged main
  i ręczna promocja; nadal publiczny202c8f1, bez nowego wdrożenia.

## Zakończony checkpoint — 2026-10-03 10:00:19 UTC

| Pole | Stan |
|---|---|
| Status | IDLE — pakiet audytu opublikowany i zweryfikowany; poniższe checkpointy są historyczne |
| Worker / lease | Ten sam root Worker, ai/audit-recovery-proxy. Zadanie zakończone; lease zwolniony, bez drugiego Workera |
| Publiczna wersja | main202c8f122c9bf4422846fe4a8a0d909152477c79; VercelCXSorzy7faJTyhSr2PNCPynFVXRS, promocja09:44:42UTC na www.coolinktattoo.pl i cool-ink.vercel.app |
| Dowody | Exact-main CI37113405016, sealed backup37113478046, saved-artifact/private full restore37113647881, public recovery37114086817 i Google worker37114185152 SUCCESS; szczegóły w AUDIT_CHECKPOINT/RELEASE_LOG |
| Obserwacja | Ponad15min do10:00:19UTC, Production Error0%/Timeout0%, public smoke PASS; ręczny ZAJĘTY poprawny także u klienta |
| Następny krok | Rutynowy monitoring/backlog. Nie powtarzać zakończonych pakietów ani controlled alarm probe bez nowej reprodukcji. Brak rzeczywistej osoby wybranej do erasure; AI/social odroczone |
| Publikacja / rollback | Auto-assign Custom Production Domains Disabled ponownie potwierdzone po promocji. Kolejne wersje wymagają ręcznej promocji po testach. Zgodny rollback e370bd1/9HVf5Ank4G9bCbarKSEzXkGiANfk, nie restore bazy |
| Backup | BACKUP_RUNTIME_CONFIG=true, codzienna kopia obejmuje sealed runtime bez rotacji; CONFIG_ESCROW_DEPLOYMENT_URL nie ustawiono, więc canonical production endpoint |

## Historyczny checkpoint startowy — 2026-09-30

| Pole | Stan |
|---|---|
| Status | VERIFYING — PR26/37 merged; exact signed recovery proxy boundary correction, no public promotion |
| Aktywne zadanie / run / lease | Ten sam Worker; ai/audit-recovery-proxy, 2026-10-03 09:20 UTC, lease do 10:15 UTC. PR26/37 merged main9b2c4a0. Main e370bd1 CI37110618285 and full restore37111133653 SUCCESS. Monitor probe37112411773 reached application but proxy returned403: added exact verified recovery identity boundary plus regression. Vercel original Backup rule unchanged; separate Production-only recovery and Google rules pin immutable main subject and exact workflow_ref, no secrets/protection disable/paid plan. No public promotion/customer erasure. |
| Zbadana baza main | `eb6ff7637e0fa01681b5c1f774b8170a47e29286` / staged cool-m49mvi8je-cool-ass.vercel.app Ready, domains assignment Skipped. Trusted encrypted backup 37035132250 SUCCESS, includes current runtime keys without rotation. |
| Następny krok | 92d053a exact CI37097019891 SUCCESS; private project/chat HTTP restore37097029884 SUCCESS from trusted backup37093068451, original private refs0/fixtures documented. Branch readonly backup37097031422 SUCCESS:10 objects/3 stores, artifact11264383863,digest9cddee694d501f498a33631c39a89a2a0202afa66d71d35425a1e8e40738f93e. New Private/FRA1 store_rV1Oa03Q3jg8NzRm connected Production-only under PRIVATE_BLOB prefix; GitHub secret saved; public CMS/test stores unchanged, no paid plan. Next: finish A10 separately confirmed execution and verify A14 monitor/delivery. No main merge/domain promotion. Fresh trusted main backup required immediately before outbox migration. |
| Auto-deploy gotowy | Auto-assign Custom Production Domains Disabled. Bez rotacji kluczy, restore/usuwania produkcji lub promocji nowej aplikacji. |
| Scheduler co 5 godzin | Wspomniany w przekazanym kontekście, niezweryfikowany w tej sesji; nie utworzono ani nie zmieniono harmonogramu |

## Kontynuacja 2026-10-02 01:11 UTC

- 02:00 UTC: readonly preflight `backup.yml` na `ai/audit-sync-outbox` / `255564a`, zakres AUDIT-20260930 i CONFIG-ESCROW-20261002: osobny zaszyfrowany dump auth/storage + liczniki w tym samym snapshot. Nie jest escrow kluczy runtime i nie zamyka A01; żadnego restore produkcji. Planowane wywołanie workflow_dispatch; wynik zostanie zapisany po zakończeniu.
- Wynik: backup 36953435073 SUCCESS, artefakt 11205131031, sha256 zip 3ac696716677d83ad278128f50adbee53d2447adb8a9cb9ecbce62bfce98ac76, 2026-10-02 02:00:15 UTC. Planowane audit_preflight offline tego dokładnego run/SHA, bez produkcyjnych połączeń i bez osłabienia publikacji.
- Preflight restore 36953847856 FAIL (brak kompatybilnych ról/platformowych rozszerzeń w pustym PostgreSQL). Naprawa tworzy NOLOGIN/NOSUPERUSER role i standardowe rozszerzenia tylko w coolink_restore. [Restore 36954184397 SUCCESS](https://github.com/Cool-Ass/CoolInk/actions/runs/36954184397), 2fdc9e6: odczyt zapisanego zaszyfrowanego artefaktu, public + auth/storage i zgodność wszystkich liczników. To nie dowodzi logowania Auth, odzyskania konfiguracji runtime/kluczy ani uruchomienia aplikacji po DR; A01 pozostaje otwarte.
- UI 36953049714: desktop klient/admin i mobile klient PASS; mobile admin FAIL — Nawigator domyślnie otwarty zasłaniał bibliotekę. Naprawiono start zamknięty w 18e238c, dodano regresję braku overlay. Wspólny modal: poprawiony Shift+Tab i współdzielona blokada scrolla; lokalnie testy mechanizmu i hero PASS. Najnowszy dokładny SHA nadal wymaga pełnego CI/E2E; żadnej promocji.

- PR #26 integruje niewdrożone PR #19–25. Dodano backoff (attempts/nextAttemptAt/lastError), widoczność wieku kolejki i typów błędów, przypięcie Actions do zweryfikowanych SHA.
- CI `36949088616`: typy, unit tests, build, secret scan, CodeQL i backup-snapshot PASS; izolowany test outbox nie wystartował przez brak wymaganego description w fixture. Poprawka `1edfb07`; CI `36949449852` trwa, bez anulowania pracy izolowanej bazy.
- A14 częściowo: błędy cron/retencji nie są już fałszywym sukcesem; 503 + eventId, alarm admin push i jawna informacja, jeśli alarmu nie doręczono. Test kontrolowanego błędu lokalnie PASS; rzeczywiste doręczenie produkcyjne niezweryfikowane.
- A17: pomiar 20 odczytów czatu i p95 dodany do desktop/mobile E2E; wynik nie jest jeszcze dostępny i nie stanowi pomiaru produkcji.
- A09: przygotowano workflow konsumenta co 10 min, ograniczony czas/batch, bez stałego sekretu. Weryfikacja GitHub OIDC issuer/audience/RS256/age, niezmiennych ID repo/właściciela, main i dokładnego workflow; jeden zapis WebhookReceipt na run attempt chroni replay. Preview odrzucane. Repo potwierdzone publiczne; Fluid Compute Vercel włączone. Testy nowych granic dostępu PASS; faktyczne wywołanie produkcyjne dopiero po promocji.
- Nadal otwarte: A01 pełny DR Auth/config/private media i faktyczne logowanie; A10 pełna obsługa wniosków prywatności; A14 alarm wieku backup/restore/kolejki i dowód doręczenia. Brak nowego wdrożenia produkcyjnego.
- A01 preflight: odczyt Supabase potwierdził brak Auth users w `jqjwdpasbvdopvxvgnwq`; `kqqqhasawqodikpzjemy` niedostępny w aktualnej organizacji UI. Przygotowano `2e8319a`: readonly backup z istniejącym DATABASE_DIRECT_URL oraz wyłącznie zagregowanym sprawdzeniem zgodności UUID klientów i auth.users w tym samym snapshot. Planowany workflow_dispatch backup.yml na `ai/audit-sync-outbox`, bez mutacji/restore produkcji, na podstawie AUDIT-20260930. Ten branchowy artefakt nie zastępuje zaufanego backupu main wymaganego przed migracją.
- Wynik preflight: [backup 36950568443 SUCCESS](https://github.com/Cool-Ass/CoolInk/actions/runs/36950568443), 2026-10-02 01:23 UTC, `2e8319a`. W bazie źródłowej 32 Auth users; wszystkie 22 powiązane profile CRM mają zgodny UUID w auth.users. Zweryfikowano 10 obiektów mediów. Artefakt `11204301306`, sha256 zip `303524c3217751cde293a568c6d1e3e73e32e361b451552bb99022304c230148`. Dump nadal public-only, nie jest pełnym odtworzeniem Auth/config.
- Nowa granica uprawnień: klucze MFA/Google zapisane jako nieodczytywalne Secret Vercel, brak ich w obecnym backupie. Pełne A01 wymaga uzgodnionego zaszyfrowanego escrow bieżących wartości (bez rotacji), nie dodano endpointu eksportującego sekrety ani nie ujawniono wartości. Prośba o zgodę na ten rozszerzony mechanizm w bieżącym czacie.

Repo zawiera Next.js/React, Prisma/PostgreSQL, panel admina, PWA klienta,
rezerwacje, prywatne media i integrację Google Calendar. Źródła:
[README](../../README.md), [package.json](../../package.json).
Nie zmieniono logiki aplikacji, workflow ani ustawień hostingu.
Istniejący [vercel.json](../../vercel.json) uruchamia migracje przed buildem
przez [migrateDeploy.mjs](../../scripts/migrateDeploy.mjs). To wymaga sprawdzenia
backup gate i pending migrations przed przyszłą promocją aplikacji; sam plik
nie potwierdza aktualnej konfiguracji automatycznych deployów hostingu.

## Mapa pamięci

- [BACKLOG](BACKLOG.md): priorytety, właściciel zadania, kryteria odbioru.
- [DECISIONS](DECISIONS.md): ADR, zgody i ich ograniczenia.
- [RELEASE_LOG](RELEASE_LOG.md): zmiany, dowody, wdrożenia i rollback.
- [WEEKLY_AUDIT](WEEKLY_AUDIT.md): kontrola operacyjna i terminy.
- [MARKET_WATCH](MARKET_WATCH.md): źródła i hipotezy rozwoju.
- [INCIDENTS](INCIDENTS.md): incydenty, działania i wnioski.

## Cykl i wznowienie

1. Fetch main; odczytaj zasady, checkpoint, backlog, decyzje, ostatnie wydania
   i otwarte incydenty. Sprawdź otwarte PR i przebiegi zanim powtórzysz operację.
2. Jeden aktywny Worker na repo. Scheduler musi zapewnić mutex/concurrency;
   wpis w Markdown sam nie jest blokadą. Bez potwierdzonej wyłączności nie
   wykonuj mutacji. Zapisz run ID, zadanie, branch, SHA, czas UTC, lease (do 60 min),
   ostatnią zakończoną operację, dowody i następny krok w tym checkpointcie.
   Odświeżaj lease przed wygaśnięciem. Wygasły lease wymaga najpierw sprawdzenia,
   czy poprzedni proces/PR/deploy nadal działa; nie przejmuj go w ciemno.
3. Wybierz najwyższy wykonalny priorytet, utwórz branch `ai/*`, określ ryzyko
   i kryteria odbioru. Zapisz WORKING. Incydent ma pierwszeństwo.
4. Wykonaj małą zmianę, przejdź do VERIFYING, zbierz wyniki na tym samym SHA.
   Nowy commit unieważnia wcześniejsze wyniki dla promocji.
5. LOW może być promowany po bramkach. MEDIUM/HIGH przechodzi do
   WAITING_APPROVAL z konkretnym PR, skutkami i planem wycofania.
6. Po zakończeniu zapisz wynik, backlog, decyzje/release i następny krok; IDLE.
   Przy przerwaniu zachowaj checkpoint w zdalnym branchu/PR. Po wznowieniu
   porównaj go z rzeczywistym stanem GitHub/hostingu, nie powtarzaj deployu ślepo.

| Status | Znaczenie / wyjście |
|---|---|
| IDLE | Brak pracy w toku; wybór zadania → WORKING |
| WORKING | Implementacja → VERIFYING, BLOCKED lub WAITING_APPROVAL |
| VERIFYING | Walidacja; błąd → WORKING/BLOCKED; sukces i wymagane zgody → publikacja, potem IDLE |
| WAITING_APPROVAL | Zapisana prośba o zgodę; zgoda na zakres/SHA → WORKING lub VERIFYING |
| BLOCKED | Brak dostępu, dowodu lub zależności; zapisz powód i warunek odblokowania |
| INCIDENT | Potwierdzona awaria/ryzyko dla produkcji; procedura incydentu, następnie VERIFYING i IDLE |

## Walidacja i promocja

Istniejący [Quality and security](../../.github/workflows/security.yml) obejmuje
`npm ci`, audit high/critical produkcyjnych zależności, lint, typecheck, Vitest,
build, gitleaks, CodeQL, izolowane RLS/IDOR/role oraz HTTP smoke admina i klienta.
Wymaga sekretów `DRY_RUN_*`; ich brak jest błędem, nie pominięciem.
Przed uruchomieniem testów sprawdź skrypty i izolację ich docelowej bazy.

E2E przed promocją musi dodatkowo potwierdzić w odizolowanym środowisku:
logowanie/wylogowanie i role; rezerwację oraz anulowanie; odrzucenie rezerwacji
archiwalnego projektu; draft/publikację CMS; dostęp do mediów; Google Calendar
bez uprawnienia; krytyczną ścieżkę klienta na mobile. Zapisz scenariusz, środowisko,
SHA, wynik i artefakt. Istniejące HTTP smoke nie dowodzą pełnego browser E2E;
w package.json nie ma osobnej komendy browser E2E. Luka blokuje auto-deploy.

Przed promocją sprawdź aktualny main, reguły branchy, wymagane checks, zgody,
target hostingu i przypisanie artefaktu do SHA. Jeśli hosting publikuje main
przed CI, najpierw uzgodnij i wdroż bramkę w osobnym zatwierdzonym zadaniu.
Nie omijaj ochrony branchy ani nie używaj force-push.

Dokumentację waliduj lokalnie przez diff/whitespace, kompletność, linki względne
i zgodność odwołań z repo. Pełny build lokalny nie jest konieczny dla samych
plików Markdown; nie zwalnia to automatycznej promocji aplikacji z bramek.

## Backup gate przed zmianami danych

1. Określ dane, środowisko, zmianę, utratę dopuszczalną przez właściciela i plan
   odtworzenia; uzyskaj zgodę HIGH RISK. Zidentyfikuj bazę i wszystkie magazyny.
2. Wymagaj udanego świeżego backupu sprzed operacji (maks. 24 h; przy migracji
   lub usuwaniu wykonaj backup bezpośrednio przed zmianą). Zapisz run URL,
   czas, środowisko, identyfikator artefaktu i sumę, bez sekretów/dumpa w repo.
3. Potwierdź dostęp do zaszyfrowanego artefaktu i klucza oraz możliwość odczytu,
   zgodność tabel CoolInk, kompletność mediów i aktualny udany restore drill
   (maks. 90 dni oraz ponownie po zmianie formatu/schema/toolingu).
4. Przy aktywnych zapisach zapewnij zatwierdzony spójny snapshot/quiescence;
   sam dump i osobno policzone rekordy nie dowodzą spójności punktu w czasie.
5. Brak któregokolwiek dowodu → BLOCKED. Nie odtwarzaj danych na produkcję bez
   osobnej zgody obejmującej utratę zapisów od czasu backupu.

Źródła: [backup](../../.github/workflows/backup.yml),
[restore drill](../../.github/workflows/restore-drill.yml). Backup ma harmonogram
codzienny 03:23 UTC i retencję artefaktu 90 dni; restore kwartalny 04:41 UTC
1 stycznia/kwietnia/lipca/października. Harmonogram nie jest dowodem sukcesu.

## Production smoke i rollback

Po promocji zapisz deployment ID/URL, SHA, poprzedni dobry deployment i czas UTC.
Sprawdź stronę główną, publiczną podstronę CMS, logowanie admina/klienta,
odmowę dostępu niezalogowanemu do chronionych zasobów i ładowanie mediów.
Obserwuj błędy/5xx przez co najmniej 15 minut wobec baseline. Nie uruchamiaj
skryptów tworzących fixture na produkcji; mutujące smoke wymagają odrębnie
zatwierdzonego konta testowego i planu sprzątania. Brak dostępu do monitoringu
oznacza niezweryfikowane wdrożenie, nie sukces.

Nowe 5xx, naruszenie dostępu lub niedziałająca krytyczna ścieżka → INCIDENT,
zatrzymanie kolejnych deployów i powrót do poprzedniego sprawdzonego artefaktu
zatwierdzoną procedurą hostingu. Wcześniej sprawdź zgodność kodu ze schematem.
Jeśli brak bezpiecznego planu, eskaluj do właściciela zamiast improwizować.
Po rollbacku ponów smoke i zapisz rezultat w RELEASE_LOG oraz INCIDENTS.
