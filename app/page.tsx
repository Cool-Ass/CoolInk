import type { Metadata } from "next";
import Link from "next/link";
import ModuleRenderer from "@/components/ModuleRenderer";
import PublicAdminBar from "@/components/admin/PublicAdminBar";
import { getSiteContent } from "@/lib/content";
import { getPublicNavLinks } from "@/lib/nav";
import { getPublishedPortfolioWorks } from "@/lib/portfolio";
import { defaultHomepageModules, type Module } from "@/lib/modules";
import { parseModules } from "@/lib/pageModules";
import { getPublicCalendarData } from "@/lib/publicCalendar";
import { getMaintenanceMode } from "@/lib/maintenance";
import { getCurrentAdmin } from "@/lib/auth";
import { ensureEditableHomepage } from "@/lib/homepage";
import { siteThemeStyle } from "@/lib/siteTheme";
import { getPublishedSystemModules } from "@/lib/systemPages";

// Content is admin-editable, so this page must always read the current
// database state rather than being frozen at build time.
export const dynamic = "force-dynamic";

export async function generateMetadata(): Promise<Metadata> {
  const maintenanceEnabled = await getMaintenanceMode();
  if (!maintenanceEnabled || (await getCurrentAdmin())) return {};

  return {
    title: "Zapraszam wkrótce | CoolInk Tattoo Studio",
    description: "CoolInk Tattoo Studio — strona jest właśnie dopracowywana.",
    robots: { index: false, follow: false },
  };
}

export default async function Home() {
  const maintenanceEnabled = await getMaintenanceMode();
  const admin = maintenanceEnabled ? await getCurrentAdmin() : null;
  if (maintenanceEnabled && !admin) {
    const content = await getSiteContent();
    const navLinks = await getPublicNavLinks(content.navigation);
    const maintenanceModules = await getPublishedSystemModules("maintenance", content, navLinks);
    return <>
      <ModuleRenderer modules={maintenanceModules} globals={{ theme: content.theme }} />
      <section style={siteThemeStyle(content.theme)} className="bg-ink-black px-6 py-10 text-ink-grey" aria-labelledby="about-app">
        <div className="mx-auto max-w-3xl space-y-4 text-sm leading-relaxed">
          <h2 id="about-app" className="text-xl text-ink-white">CoolInk — aplikacja CoolInk Tattoo Studio</h2>
          <p>CoolInk umożliwia klientom studia w Zielonej Górze umawianie wizyt, przeglądanie swoich projektów, przesyłanie inspiracji i rozmowę ze studiem. Konto klienta działa podczas przygotowywania nowej strony studia.</p>
          <p>Opcjonalne logowanie przez Google służy do rozpoznania Twojego konta. Osobna integracja Google Calendar, dostępna dla uprawnionej obsługi studia, synchronizuje terminy wizyt i zajętość wybranych kalendarzy.</p>
          <nav aria-label="Informacje o aplikacji" className="flex flex-wrap gap-6 text-ink-gold">
            <Link href="/app" className="underline underline-offset-4">Przejdź do konta klienta</Link>
            <Link href="/polityka-prywatnosci" className="underline underline-offset-4">Polityka prywatności</Link>
          </nav>
        </div>
      </section>
    </>;
  }

  const [homepage, content, works, calendar] = await Promise.all([
    ensureEditableHomepage(),
    getSiteContent(),
    getPublishedPortfolioWorks(),
    getPublicCalendarData(),
  ]);
  const navLinks = await getPublicNavLinks(content.navigation);
  const [headerModules, footerModules] = await Promise.all([getPublishedSystemModules("header", content, navLinks), getPublishedSystemModules("footer", content, navLinks)]);

  const modules: Module[] =
    homepage && homepage.status === "published" && homepage.publishedModules
      ? parseModules(homepage.publishedModules)
      : defaultHomepageModules();

  return (
    <main style={siteThemeStyle(content.theme)} className="public-site relative">
      <PublicAdminBar pageId={homepage?.id} />
      {maintenanceEnabled && admin && (
        <aside className="fixed bottom-4 left-1/2 z-[100] flex w-[calc(100%-2rem)] max-w-xl -translate-x-1/2 flex-col gap-3 border border-amber-400/50 bg-ink-black/95 px-4 py-3 text-ink-white shadow-2xl backdrop-blur sm:flex-row sm:items-center sm:justify-between" aria-label="Tryb budowy">
          <p className="text-[13px] leading-relaxed text-amber-100">
            <strong className="tracking-[0.08em] text-amber-300">TRYB BUDOWY AKTYWNY</strong>
            <span className="block text-ink-grey">Klienci widzą ekran „Zapraszam wkrótce”.</span>
          </p>
          <Link href={homepage ? `/admin/pages/${homepage.id}` : "/admin/pages"} className="shrink-0 border border-ink-gold px-4 py-2.5 text-center text-[12px] tracking-[0.08em] text-ink-gold transition-colors hover:bg-ink-gold hover:text-ink-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink-gold">
            EDYTUJ STRONĘ
          </Link>
        </aside>
      )}
      <ModuleRenderer modules={headerModules} globals={{ theme: content.theme }} />
      <ModuleRenderer
        modules={modules}
        portfolioWorks={works}
        globals={{
          instagramUrl: content.brand.instagramUrl,
          facebookUrl: content.brand.facebookUrl,
          contact: content.contact,
          calendar,
          theme: content.theme,
        }}
      />
      <ModuleRenderer modules={footerModules} globals={{ theme: content.theme }} />
    </main>
  );
}
