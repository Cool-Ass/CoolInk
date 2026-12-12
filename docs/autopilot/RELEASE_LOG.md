# Rejestr wydań i rollback

## 2026-12-12 — przywrócenie synchronizacji Google Calendar

- Po odnowieniu uprawnień tego samego konta i ponownym pobraniu listy kalendarzy
  zachowano wybrany kalendarz. Ponowienie sześciu zaległych eksportów opróżniło
  kolejkę. Po odświeżeniu panelu nadal było 0 oczekujących zmian.
- [Eksport Google](https://github.com/Cool-Ass/CoolInk/actions/runs/48915744254)
  oraz [monitoring odzyskiwania](https://github.com/Cool-Ass/CoolInk/actions/runs/48915747785)
  zakończyły się powodzeniem po ręcznym uruchomieniu na main.
- Pełna synchronizacja o 02:57 CET dała 20 importów i 25 eksportów.
  Są to liczniki przetwarzania. Panel stanu po odświeżeniu wskazuje sukces
  Kalendarza i monitoringu. Błąd z 11 grudnia pozostał w historii.
- Google zatwierdził markę i opublikowano ją na ekranie zgody.
  Oddzielna weryfikacja uprawnień Kalendarza pozostaje otwarta.
  Formularz zawiera szkic uzasadnienia. Do zapisu brakuje filmu na YouTube.
- Na karcie klienta potwierdzono dostępność blokowania konta i przejścia
  do usuwania danych. Nie wykonano żadnej z tych operacji.

## 2026-12-10 — PR68, produkcja coolinktattoo.studio

- Zgoda: SECURITY-RELEASE-20261210 w DECISIONS oraz jawne polecenie właściciela
  poprawienia audytu i wdrożenia bez dodatkowego zatwierdzania commitów.
- Main `6dedd0d7afef1d3eebf96ab5eb961ead672c6ba1`, Vercel
  `EUyv5zAH2jNEio1EcVLdAmZfx17B` / cool-7bsi2e68x-cool-ass.vercel.app.
  Ręczna promocja około13:38UTC, Current Production: coolinktattoo.studio.
- Exact-branch [CI48555930228](https://github.com/Cool-Ass/CoolInk/actions/runs/48555930228)
  i exact-main [CI48556957648](https://github.com/Cool-Ass/CoolInk/actions/runs/48556957648)
  SUCCESS:712 unit,30 desktop/mobile E2E, izolowane testy bazy/HTTP/RLS,
  lint/types/build, audit produkcyjnych zależności0, gitleaks i CodeQL.
- Wdrożono MFA/session revocation, prywatny push, enforced nonce CSP,
  silniejszy Storage guard, zależności oraz integracje domeny studio.
  Właściciel ma blokowanie/odblokowanie i wejście do usuwania z karty klienta.
  Usunięto wpisywanie frazy i identyfikatora kopii; retencja, ocena zakresu,
  uprawnienia, audyt, CAS i blokada równoczesnego wykonania pozostają.
- Migracje20261208010000 i20261208020000 zastosowane, potwierdzone SELECT
  w produkcyjnym _prisma_migrations. Nie usuwano danych klientów.
- Przed merge: [backup48553316713](https://github.com/Cool-Ass/CoolInk/actions/runs/48553316713)
  i [restore48553938563](https://github.com/Cool-Ass/CoolInk/actions/runs/48553938563) SUCCESS.
  Po promocji backup48558586445 i48618677406 SUCCESS, z zaszyfrowaną
  konfiguracją runtime pobraną przez apex bez staged override.
- Restore48559152979 odtworzył bazę/Auth/pliki, lecz nie przeszedł logout:
  izolowana bramka nie obsługiwała nowej ścieżki lokalnego wylogowania.
  [PR70](https://github.com/Cool-Ass/CoolInk/pull/70) naprawia wyłącznie test,
  potwierdza także odrzucenie replay. Branch CI48667597549 SUCCESS po ponowieniu
  przejściowej awarii startu lokalnego Supabase; żaden test nie został pominięty.
  [Drill48667595546](https://github.com/Cool-Ass/CoolInk/actions/runs/48667595546)
  SUCCESS z zapisanego backup48618677406: Auth/client login, admin MFA,
  sesje,21 prywatnych obiektów, HTTP project/chat media i odmowa IDOR.
- PR70 scalony jako `06f83e909e5d8f5e6e64b3b8af93519f0b06bdbf`.
  [Exact-main CI48669289223](https://github.com/Cool-Ass/CoolInk/actions/runs/48669289223)
  oraz [pełny main restore48669289247](https://github.com/Cool-Ass/CoolInk/actions/runs/48669289247)
  SUCCESS. Monitoring odzyskiwania48669626119 i48705183688 SUCCESS;
  naprawa testu aktywna w automatyzacji. Nie pozostawiono nieudanego drill
  jako jedynego dowodu odzyskiwania nowej wersji.
- Smoke13:38 i22:55UTC: public200, chronione API401, enforced CSP,
  X-Powered-By nieobecny, polityka v2 i metatag Google obecne.
  Przeglądarka home i login bez błędów. Kontrola12h po wznowieniu:
  strony home/app/login/policy0% błędów; worker Google nadal503.
  Last15min o23:08UTC:10 wywołań, Error0%, Timeout0%; to okno po wznowieniu,
  nie deklaracja ciągłej obserwacji podczas przerwy czatu.
- Google Search Console potwierdził własność. Oba OAuth clients i callback
  kalendarza skonfigurowane; OAuth In Production. Weryfikacja marki Google
  nadal nieukończona: dodatkowy przegląd wymaga uzasadnienia i filmu.
  Nie złożono niekompletnego wniosku. Calendar worker48558591935 nadal
  GOOGLE_EXPORT_QUEUE_STALE:6 EXPORT_FAILED; wymagane logowanie właściciela
  do CoolInk do dalszej diagnostyki. Nie uznano odszyfrowania tokenu za dowód
  działającego połączenia Google.
- Dodatkowe granice: Vercel2FA wymaga właściciela; Supabase Leaked Password
  Protection wymaga płatnego planu; redirect starej.pl niepotwierdzony.
  Nie kupowano usług, nie osłabiano autoryzacji i nie usuwano starych callbacków.
- Poprzedni artefakt `ZwVRSG76SG5rkFkPNhz96TaCNMj4` / aeb236d jest rollbackiem
  kodu; mocniejsze kompatybilne funkcje bazy pozostają. Bez restore produkcji.
  Rollback niewykonany. Publiczna aplikacja pozostaje6dedd0d; PR70 aktualizuje
  automat odzyskiwania na main, nie wymaga promocji nowego kodu aplikacji.

## 2026-10-09 — PR45, publikacja01:36:32UTC /03:36:32CEST

- Zgoda: https://github.com/Cool-Ass/CoolInk/pull/45#issuecomment-6072201812.
- Exact-head ce329048c76950d5971b3e8fa24be00493eb45c7 CI37868152072 SUCCESS;
  squash main413ca66f3e4127b301ef19d32c7e82ba5407f86e CI37869186349 SUCCESS.
  Oba cykle verify/backup-snapshot/CodeQL, oba statusy Vercel SUCCESS.
- Ręczna promocja DbPbNeVnckttDDw2A7w9nMUo1Yz8,
  cool-9gr1anr4i-cool-ass.vercel.app; Current Domains www.coolinktattoo.pl.
  Auto-assign Disabled, żadnego bypass gate ani nowych migracji.
- Alarm przypomnień rozwiązany dopiero późniejszym sukcesem, historia zachowana;
  recovery wyjaśnia opóźnienie bez osłabienia2h; Google loguje allowlistę kodów.
  Minimalny patch Next/eslint16.3.8; produkcyjny audit0 w CI.
- Staged home działał w browser SSO; shell200 był login redirect, nie app smoke.
  Staged API browser blocked, nie obchodzono blokady. CI authorization PASS.
- Produkcja smoke po promocji i01:52UTC: /,/app,/admin/login200;
  /api/admin/announcements401 bez sesji. Bez fixtures i ręcznych sync.
- Obserwacja01:36:32–01:52UTC PASS: baseline68/0%Error/0%Timeout/256msCPU P75;
  końcowe Production Last15min84/0%/0%/13ms. Dane obecne.
- Dowody lokalne poza repo: artifacts/pr45-production-2026-10-09.png,
  artifacts/pr45-observation-2026-10-09.png.
- Istniejący Google queue1/EXPORT_FAILED1 pozostaje osobnym zadaniem;
  ten pakiet nie naprawia przyczyny integracji i nie rotuje OAuth/sekretów.
- Rollback c304744f61660037ce0932ac2fbb06af29c1a0f0,
  25GuxXsM8cc9zNY22EybLzVvKEXA, tylko kod, bez restore; niewykonany.

## 2026-10-06 — PR40, publikacja 02:56:43 CEST / 00:56:43 UTC

- Zakres: obrys/cień tekstu w sekcji Tekst; obraz jako dekoracyjna nakładka
  widgetów/kolumn/sekcji z kryciem, fit, pozycją i repeat; przezroczysta ramka
  widgetu Obraz. Bez zmian uploadu, auth, bazy lub płatności.
- Zgoda właściciela: https://github.com/Cool-Ass/CoolInk/pull/40#issuecomment-6006361951.
- Pierwsza regresja37393590877 wykazała scroll-origin w istniejącym teście drag
  po dodaniu wysokiego fixture obrazu;9b44b46 resetuje scroll przed pomiarem.
  Nie pominięto ani nie osłabiono żadnej asercji. Następna regresja PASS.
- Exact-head9b44b46 CI37394486798 oraz exact-mainad434aa CI37395584488 SUCCESS:
  verify/E2E, audit, gitleaks, CodeQL, izolowana baza/HTTP i backup-snapshot.
- Vercel8BydWbL4snRywt6f1fjkEvBTAScW, cool-o7basf33p-cool-ass.vercel.app,
  ręczna promocja na www.coolinktattoo.pl / cool-ink.vercel.app.
- Auto-assign Custom Production Domains nadal Disabled; brak produkcyjnych fixture.
- Pierwszy smoke: home/app/admin-login200, chronione API kalendarza/lojalności401.
- Obserwacja PASS: pierwszy smoke00:57:09UTC; przerwana i wznowiona rano.
  Świeże Production Last15min05:56–06:11UTC Error0%/Timeout0%; końcowy smoke
  home/app/admin-login200 i chronione API401. Nie deklarujemy ciągłej obserwacji nocy.
- Dowód: artifacts/pr40-production-2026-10-06.png (poza repo, exact SHA/domains).
- Rollback8a9431e/fLYEoVMDMxwLS9B7iDeRuSJDdJAX bez restore danych, niewykonany.

## 2026-10-06 — PR39, publikacja 01:37:35 CEST / 2026-10-05 23:37:35 UTC

- Zakres UI-only: wspólny kompaktowy inspector i globalne style, prowadnice
  px/drag/kąt/duplikacja, sesje od najnowszej, wspólny formularz rozliczenia
  i edycja dat w kalendarzu z zachowaniem czasu trwania wizyty.
- Zgoda właściciela: COMPACT-WORKFLOW-20261005,
  https://github.com/Cool-Ass/CoolInk/pull/39#issuecomment-6001879191.
- PR39 exact-head88e9ba1: CI37367158121 attempt2 SUCCESS. Awaria runnerów
  blokowała attempt1; nie pominięto ani nie osłabiono żadnych bramek.
- Normalny merge: `8a9431ed9d26cb285f38fb47393d2e708092d47d`.
  Exact-main CI37388586456 SUCCESS: verify/E2E/security/backup-snapshot.
- Vercel `fLYEoVMDMxwLS9B7iDeRuSJDdJAX`, `cool-d1658zr1e-cool-ass.vercel.app`;
  ręczna promocja na www.coolinktattoo.pl / cool-ink.vercel.app.
  Auto-assign Custom Production Domains Disabled ponownie potwierdzone.
- Smoke readonly: /, /app, /admin/login, /app/terminy HTTP200;
  /api/admin/calendar-snapshot i /api/admin/settings/loyalty HTTP401 bez sesji.
- Bez sesji /admin przekierowuje do /admin/login, a /app/terminy oraz
  /app/portal/calendar do /app; HTTP200 po redirect nie jest dowodem dostępu
  do prywatnego kalendarza. Istniejąca sesja klienta w przeglądarce otworzyła
  kalendarz z nagłówkiem październik2026 i załadowanym logo, bez poziomego
  overflow. Admin wymaga ponownego logowania; nie omijano MFA.
- CI: 83 pliki testowe PASS i wszystkie4 scenariusze browser E2E PASS.
- Obserwacja PASS,23:38:30–23:54:07UTC, ponad15min; Production, Last15min,
  Error0%/Timeout0%. Odświeżane metryki i końcowy readonly smoke PASS.
- Wydanie zakończone i zweryfikowane. Bez incydentu/rollbacku; lease zwolniony.
  Osobny branch ai/release-pr39-evidence zawiera wyłącznie dowody Markdown,
  nie zmienia promowanego SHA ani aplikacji.
- Bez migracji, mutujących smoke produkcji, zmian zasad finansowych i auth.
- Rollback: poprzedni publiczny202c8f1 /CXSorzy7faJTyhSr2PNCPynFVXRS,
  bez restore danych. Wpis dowodowy nie zmienia SHA promowanej aplikacji.

## 2026-10-03 — audyt i wspólny UI, publikacja 09:44:42 UTC

- Zgody: AUDIT-20260930, HOSTING-GATE-20261002, CONFIG-ESCROW,
  AUDIT-FINAL-20261003; nie zgoda na usunięcie konkretnego klienta/restore produkcji.
- PR26 integruje pakiety audytu/UI; PR37/38 naprawiają rzeczywistą granicę
  Vercel OIDC i proxy podpisanego monitoringu, bez ogólnego bypassu mutacji.
- SHA `202c8f122c9bf4422846fe4a8a0d909152477c79`, Vercel
  `CXSorzy7faJTyhSr2PNCPynFVXRS`, www.coolinktattoo.pl / cool-ink.vercel.app.
  Ręczna promocja po exact-main CI37113405016 SUCCESS,
  backup37113478046 SUCCESS i saved-artifact full/private restore37113647881 SUCCESS.
  Źródłowy backup bezpośrednio przed migracjami37110145516 SUCCESS.
  Migracje: google_export_outbox20261002010000,
  privacy_execution_guard20261003050000, forward-only correction20261003081000.
- Wdrożone: wspólne compact admin/client UI i kalendarz, ręczny status ZAJĘTY,
  hero builder, poprawki security/recovery/privacy/Google outbox/płatności/czatu.
  Private Blob wyłącznie Production; CMS public store i izolowane testy oddzielne.
- Probe37113476751: trwały alarm właściciela potwierdzony, oczekiwany failure.
  Normalny publiczny monitoring37114086817 SUCCESS, Google37114185152 SUCCESS.
  Codzienny sealed runtime backup włączony przez BACKUP_RUNTIME_CONFIG=true.
- Smoke: public200, niezalogowane chronione API401, machine cronGET405,
  portal/kalendarz klienta i logo działają; konstrukcyjny home zachowany.
- Obserwacja: PASS,09:44:42–10:00:19UTC, ponad15min; Error0%/Timeout0%.
  Wynik wydania: wdrożone i zweryfikowane. Brak rollbacku/incydentu.
  Historyczne propozycje20/22/24/25 zamknięto dopiero po potwierdzeniu,
  że dokładne head SHA są przodkami promowanego main; gałęzi nie usuwano.
- Poprzedni publiczny deploymentCLvFkq1DdLDNfdKqaQeccqU1nyPX (`ed85fb8`).
  Przygotowany zgodny rollback: e370bd1 /9HVf5Ank4G9bCbarKSEzXkGiANfk,
  bez kasowania kolejek, plików, kluczy czy odtwarzania bazy. Rollback niewykonany.
- Pełne dowody i granice: [AUDIT_CHECKPOINT](AUDIT_CHECKPOINT.md).
  Dalszy wpis dokumentacyjny nie zmienia promowanego SHA ani obrazu aplikacji.


## 2026-09-30 — bootstrap Autopilot v1 (dokumentacja)

- Baza: `56fe9a3151b2a339f76b94cae85dd66dc15a4ac6`; branch `ai/autopilot-v1`.
- Zakres: osiem nowych plików Markdown; bez zmian aplikacji, workflow i danych.
- Zgoda: jawne zlecenie właściciela na dodanie i push dokumentacji; ADR-001.
- Identyfikator commitu: commit dodający ten wpis, widoczny w historii Git.
- Walidacja: PASS — kontrola diff/whitespace, dokładnie osiem nowych plików
  Markdown i wszystkie lokalne linki. CI nowego SHA sprawdzane osobno.
- Deployment aplikacji / production smoke: nie wykonano w bootstrapie.
- Rollback: revert commitu dokumentacyjnego; nie wymaga restore bazy.

## Potwierdzone informacje historyczne (nie nowe wdrożenia)

- PR #16 / `56fe9a3`: uprawnienia kalendarza i archiwalne rezerwacje.
  [Quality and security zakończone success](https://github.com/Cool-Ass/CoolInk/actions/runs/36642707311).
- PR #15 / `fd23140`: porównywanie liczby rekordów niezależnie od collation.
- PR #14 / `1390d74`: tooling PostgreSQL 17 i korekty backup/restore.
- [Backup success](https://github.com/Cool-Ass/CoolInk/actions/runs/36552750345)
  dla `fd23140`; nie dowodzi dzisiejszej świeżości ani udanego restore drill.

Każde następne wydanie: data UTC, zadanie/ryzyko, commit/PR, zgoda, wszystkie
CI/E2E/security run URL, backup gate (lub uzasadnione N/A), deployment ID/URL,
poprzednia wersja, smoke i obserwacja, wynik, rollback (czas, powód, wersja,
wynik ponownego smoke), link do incydentu. Bez dowodu oznacz UNKNOWN/PENDING.
