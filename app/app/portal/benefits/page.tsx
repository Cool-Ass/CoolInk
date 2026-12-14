import Link from "next/link";
import { VOUCHER_TERMS } from "@/lib/voucherRules";
import { prisma } from "@/lib/prisma";
import { formatCoolinkDateTime } from "@/lib/dateTime";
import { redirect } from "next/navigation";
import { getCurrentClient } from "@/lib/clientAuth";
import { getLoyaltyCard } from "@/lib/loyalty";
import LoyaltyCard from "@/components/client/LoyaltyCard";
export const dynamic = "force-dynamic";
export default async function FlowBenefitsPage() {
  const client = await getCurrentClient();
  if (!client) redirect("/app");
  const [card, vouchers] = await Promise.all([
    getLoyaltyCard(client.id),
    prisma.voucher.findMany({
      where: { clientId: client.id },
      select: {
        id: true,
        code: true,
        amountCents: true,
        appliedCents: true,
        validUntil: true,
        redeemedAt: true,
        cancelledAt: true,
        appointment: {
          select: {
            id: true,
            status: true,
            startsAt: true,
            project: { select: { clientId: true, id: true, clientArchivedAt: true } },
          },
        },
      },
      orderBy: { createdAt: "desc" },
    }),
  ]);
  const now = new Date();
  const money = (cents: number) =>
    (cents / 100).toLocaleString("pl-PL", { style: "currency", currency: "PLN" });
  return (
    <div className="studio-page">
      <header>
        <p className="studio-eyebrow">TWOJE KONTO</p>
        <h1 className="studio-page-title">Moje korzyści</h1>
        <p className="studio-page-description">
          Twój program lojalnościowy i nagrody zgodnie z zasadami studia.
        </p>
      </header>
      <LoyaltyCard card={card} />
      <section className="studio-panel space-y-3" aria-labelledby="voucher-heading">
        <h2 id="voucher-heading" className="text-xl font-semibold">
          Moje vouchery
        </h2>
        <p className="text-sm text-ink-grey">{VOUCHER_TERMS}</p>
        {vouchers.map((voucher) => {
          const visit = voucher.appointment;
          const reserved = visit && !["cancelled", "no_show"].includes(visit.status);
          const status = voucher.cancelledAt
            ? "Anulowany"
            : voucher.redeemedAt
              ? "Wykorzystany"
              : reserved
                ? "Przypisany do wizyty"
                : voucher.validUntil < now
                  ? "Wygasł"
                  : "Dostępny";
          return (
            <article className="flow-board-card space-y-2" key={voucher.id}>
              <h3 className="font-semibold">
                {status} · {money(voucher.amountCents)}
              </h3>
              <p className="text-xs text-ink-grey">Ważność do {formatCoolinkDateTime(voucher.validUntil)}</p>
              {voucher.redeemedAt && (
                <p className="text-sm">
                  Rozliczono {money(voucher.appliedCents)} · {formatCoolinkDateTime(voucher.redeemedAt)}
                </p>
              )}
              {visit && visit.project.clientId === client.id && (
                <Link
                  className="studio-secondary-link"
                  href={`/app/portal/projects?project=${visit.project.id}&appointment=${visit.id}${visit.project.clientArchivedAt ? "&archive=1" : ""}`}
                >
                  Sesja · {formatCoolinkDateTime(visit.startsAt)}
                </Link>
              )}
              {status === "Dostępny" && (
                <Link
                  prefetch={false}
                  className="studio-primary-link"
                  href={`/app/portal/calendar?voucher=${encodeURIComponent(voucher.code)}`}
                >
                  Wybierz termin z voucherem
                </Link>
              )}
            </article>
          );
        })}
        <p className="text-sm">
          Masz kod lub zdjęcie vouchera? Dodaj je przy rezerwacji tatuażu po wyborze terminu.
        </p>
        <Link className="studio-secondary-link" href="/app/portal/calendar">
          Sprawdź wolne terminy
        </Link>
      </section>
    </div>
  );
}
