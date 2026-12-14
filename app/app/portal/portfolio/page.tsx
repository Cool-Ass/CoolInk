import Image from "next/image";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentClient } from "@/lib/clientAuth";
import { imageSource } from "@/lib/imageSource";
import { prisma } from "@/lib/prisma";

export const dynamic = "force-dynamic";

export default async function PortfolioPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  if (!(await getCurrentClient())) redirect("/app");
  const { category } = await searchParams;
  const items = await prisma.portfolioItem.findMany({
    where: { published: true, flashEnabled: false },
    select: { id: true, imageUrl: true, title: true, category: true, description: true },
    orderBy: [{ order: "asc" }, { id: "asc" }],
  });
  const categories = [...new Set(items.flatMap((item) => (item.category ? [item.category] : [])))];
  const filter = category && categories.includes(category) ? category : "";
  return (
    <div className="studio-page">
      <header>
        <p className="studio-eyebrow">INSPIRACJE</p>
        <h1 className="studio-page-title">Portfolio studia</h1>
        <p className="studio-page-description">
          Zobacz nasze realizacje. Przy zgłoszeniu opisz, co Ci się podoba, lub dodaj własne inspiracje do
          projektu.
        </p>
      </header>
      <div className="flex flex-wrap gap-2">
        <Link href="/app/portal/calendar" className="studio-primary-link">
          Umów tatuaż
        </Link>
        <Link href="/app/portal/projects" className="studio-secondary-link">
          Moje projekty i inspiracje
        </Link>
        <Link href="/app/portal/flash" className="studio-secondary-link">
          Wolne wzory Flash
        </Link>
      </div>
      {categories.length > 0 && (
        <nav aria-label="Kategorie prac" className="flex flex-wrap gap-2">
          {["", ...categories].map((value) => (
            <Link
              key={value}
              aria-current={filter === value ? "page" : undefined}
              className={filter === value ? "studio-primary-link" : "studio-secondary-link"}
              href={
                value
                  ? `/app/portal/portfolio?category=${encodeURIComponent(value)}`
                  : "/app/portal/portfolio"
              }
            >
              {value || "Wszystkie"}
            </Link>
          ))}
        </nav>
      )}
      {!items.length && <p className="studio-panel">Studio nie opublikowało jeszcze realizacji.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items
          .filter((item) => !filter || item.category === filter)
          .map((item) => {
            const src = imageSource(item.imageUrl);
            return (
              <article key={item.id} className="studio-panel min-w-0 space-y-3 break-words">
                {src && (
                  <div className="relative aspect-square">
                    <Image
                      src={src}
                      alt={item.title}
                      fill
                      sizes="(max-width: 640px) 100vw, 33vw"
                      className="object-contain"
                    />
                  </div>
                )}
                <h2 className="text-xl font-semibold">{item.title}</h2>
                {item.category && <p className="text-sm text-ink-gold">{item.category}</p>}
                {item.description && <p className="text-sm text-ink-grey">{item.description}</p>}
              </article>
            );
          })}
      </div>
    </div>
  );
}
