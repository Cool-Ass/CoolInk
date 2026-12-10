export const PRIVACY_POLICY_SLUG = "polityka-prywatnosci";
export const PRIVACY_POLICY_VERSION = 2;
export const PRIVACY_POLICY_UPDATED_AT = "10 grudnia 2026 r.";

export const PRIVACY_POLICY_HTML = `
<h2>1. Administrator danych</h2>
<p>Administratorem danych osobowych jest CoolInk Tattoo Studio Patryk Kulawiak, al. Konstytucji 3 Maja 10, 65-001 Zielona Góra, NIP 9291747664. Kontakt w sprawach prywatności: kontakt@coolinktattoo.pl.</p>
<h2>2. Jakie dane i po co przetwarzamy</h2>
<p>Przetwarzamy dane kontaktowe, dane konta, informacje o projekcie tatuażu, wizytach, płatnościach, wiadomościach i przesłanych inspiracjach w celu odpowiedzi na zapytanie, przygotowania projektu, zawarcia i wykonania umowy, obsługi wizyty, rozliczeń, bezpieczeństwa usługi oraz obrony przed roszczeniami.</p>
<p>Dane szczególnej kategorii, w tym informacje o zdrowiu wymagane przed zabiegiem, są przetwarzane wyłącznie wtedy, gdy jest to konieczne i na podstawie wyraźnej zgody lub innej właściwej podstawy prawnej.</p>
<h2>3. Podstawy prawne</h2>
<p>Podstawą przetwarzania jest wykonanie umowy lub działania przed jej zawarciem, obowiązki prawne administratora, prawnie uzasadniony interes obejmujący bezpieczeństwo, obsługę komunikacji i dochodzenie roszczeń, a w przypadkach wymaganych prawem — zgoda.</p>
<h2>4. Odbiorcy i dostawcy</h2>
<p>Dane mogą być powierzane dostawcom hostingu i infrastruktury, w szczególności Vercel i Supabase, dostawcom kalendarza i uwierzytelniania, księgowości oraz podmiotom wspierającym utrzymanie systemu. Zakres danych jest ograniczany do niezbędnego minimum.</p>
<h2>5. Okres przechowywania</h2>
<p>Dane przechowujemy przez czas obsługi zapytania i realizacji usług, a następnie przez okres wymagany przez przepisy podatkowe i rachunkowe oraz do upływu terminów dochodzenia lub obrony roszczeń. Konto klienta może zostać usunięte na żądanie, z wyjątkiem danych, które musimy zachować na podstawie prawa.</p>
<h2>6. Prawa osoby</h2>
<p>Masz prawo dostępu do danych, ich sprostowania, usunięcia lub ograniczenia przetwarzania, przenoszenia danych, wniesienia sprzeciwu oraz cofnięcia zgody bez wpływu na zgodność wcześniejszego przetwarzania. Możesz też wnieść skargę do Prezesa Urzędu Ochrony Danych Osobowych.</p>
<h2>7. Dobrowolność i bezpieczeństwo</h2>
<p>Podanie danych jest dobrowolne, ale niezbędne do utworzenia konta, kontaktu i realizacji wizyty. Stosujemy kontrolę dostępu, szyfrowane połączenia, prywatne pliki klienta, rejestrowanie akceptacji dokumentów i zabezpieczenia przed nadużyciami.</p>
<h2>8. Pliki cookie i powiadomienia</h2>
<p>Serwis używa niezbędnych plików cookie do logowania i bezpieczeństwa. Powiadomienia push są opcjonalne i uruchamiane dopiero po zgodzie w przeglądarce; można je wyłączyć w ustawieniach urządzenia lub w koncie klienta.</p>
<h2>9. Logowanie Google i Google Calendar w aplikacji CoolInk</h2>
<p>CoolInk to aplikacja CoolInk Tattoo Studio do obsługi kont klientów, projektów i rezerwacji. Logowanie przez Google jest opcjonalne. Za pośrednictwem Supabase otrzymujemy identyfikator konta Google, adres e-mail i podstawowe dane profilu, takie jak imię i nazwisko. Wykorzystujemy je do uwierzytelnienia i połączenia z właściwym profilem klienta. Samo logowanie klienta nie udostępnia nam jego kalendarza.</p>
<p>Osobna integracja Google Calendar jest włączana przez uprawnioną obsługę studia po udzieleniu zgody Google. Odczytujemy listę kalendarzy, aby umożliwić wybór kalendarza wizyt i źródeł zajętości. W wybranych kalendarzach odczytujemy wydarzenia, ich identyfikatory, tytuły, terminy i stan aktualizacji. Zapisujemy informacje potrzebne do synchronizacji i oznaczania zajętych terminów w panelu studia. Dostęp do wydarzeń pozwala również tworzyć, aktualizować i usuwać powiązane wpisy wizyt w wybranym kalendarzu Google.</p>
<p>Do Google Calendar przekazujemy termin wizyty, tytuł wydarzenia i ewentualną lokalizację. Eksport ma ogólny opis; rozmowy, zdjęcia inspiracji, podpisane zgody i informacje zdrowotne pozostają w CoolInk. Dane Google służą do logowania i obsługi kalendarza. Nie sprzedajemy ich, nie wykorzystujemy do reklam ani do trenowania modeli sztucznej inteligencji.</p>
<p>Dane konta i synchronizacji są przechowywane w infrastrukturze Supabase oraz przetwarzane przez serwer aplikacji w Vercel. Dostęp ma uprawniona obsługa i dostawcy niezbędni do działania tych funkcji. Połączenia są szyfrowane, token odświeżania Google Calendar jest szyfrowany przed zapisem, a dostęp do panelu i danych podlega kontroli uprawnień.</p>
<p>Dostęp Google można cofnąć w ustawieniach konta Google. Obsługa studia może także odłączyć integrację w ustawieniach CoolInk: zatrzymuje to synchronizację i usuwa lokalny token. Odłączenie nie usuwa automatycznie zapisanych wcześniej wizyt ani wydarzeń z Google Calendar. W sprawie usunięcia konta, danych pobranych z Google lub kopii wydarzeń skontaktuj się z administratorem pod adresem wskazanym w punkcie 1; klient może też złożyć wniosek w swoim koncie. Dane potrzebne do realizacji usługi, rozliczeń lub obrony roszczeń podlegają zasadom retencji z punktu 5. Kopie zapasowe wygasają zgodnie z okresem ich przechowywania.</p>
<h2>10. Zmiany polityki</h2>
<p>Istotne zmiany otrzymają nowy numer wersji. W przypadku zmian wymagających ponownej akceptacji poprosimy o nią w koncie klienta.</p>`;
