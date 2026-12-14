import Link from "next/link";
import ServiceSlots from "@/components/admin/ServiceSlots";
import { requireAdminPage } from "@/lib/adminPage";
import { hasAdminPermission } from "@/lib/adminPermissions";
import { coolinkDayRange, toCoolinkDateTimeInput } from "@/lib/dateTime";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function ServicesPage() {
  const admin = await requireAdminPage("operations.manage");
  const now = new Date();
  const [slots, settings] = await Promise.all([
    prisma.availableSlot.findMany({
      where: { endsAt: { gt: now } },
      select: {
        id: true,
        startsAt: true,
        endsAt: true,
        description: true,
        title: true,
        icon: true,
        color: true,
        isPublic: true,
      },
      orderBy: { startsAt: "asc" },
    }),
    prisma.siteSetting.findMany({
      where: { key: { in: ["calendar_default_free_start", "calendar_default_free_end"] } },
      select: { key: true, value: true },
    }),
  ]);
  const time = (key: string, fallback: string) => {
    const value = settings.find((item) => item.key === key)?.value;
    return value && /^([01]\d|2[0-3]):[0-5]\d$/.test(value) ? value : fallback;
  };
  return (
    <div className="studio-page">
      <header>
        <p className="studio-eyebrow">OFERTA STUDIA</p>
        <h1 className="studio-page-title">Usługi i terminy</h1>
        <p className="studio-page-description">
          Tutaj ustalasz godziny dla klientów. W kalendarzu sprawdzisz, które z nich są jeszcze wolne po
          uwzględnieniu wizyt, blokad i przerw.
        </p>
      </header>
      <div className="flex flex-wrap gap-2">
        <Link href="/admin/calendar" className="studio-secondary-link">
          Kalendarz wizyt
        </Link>
        {hasAdminPermission(admin.role, "content.manage") && (
          <Link href="/admin/portfolio" className="studio-secondary-link">
            Portfolio i wzory Flash
          </Link>
        )}
        {hasAdminPermission(admin.role, "settings.manage") && (
          <Link href="/admin/settings?category=studio" className="studio-secondary-link">
            Style tatuażu
          </Link>
        )}
      </div>
      <ServiceSlots
        tomorrow={toCoolinkDateTimeInput(coolinkDayRange(now).end).slice(0, 10)}
        start={time("calendar_default_free_start", "10:00")}
        end={time("calendar_default_free_end", "18:00")}
        slots={slots.map((slot) => ({
          ...slot,
          startsAt: slot.startsAt.toISOString(),
          endsAt: slot.endsAt.toISOString(),
        }))}
      />
    </div>
  );
}
