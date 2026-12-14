import { requireAdminPage } from "@/lib/adminPage";
import { prisma } from "@/lib/prisma";
import TeamManager from "@/components/admin/TeamManager";

export const dynamic = "force-dynamic";

export default async function TeamPage() {
  const admin = await requireAdminPage("settings.manage");
  const members = await prisma.adminUser.findMany({
    select: { id: true, name: true, email: true, role: true, mfaEnabled: true, updatedAt: true },
    orderBy: [{ name: "asc" }, { email: "asc" }],
  });
  return (
    <div className="studio-page">
      <header>
        <p className="studio-eyebrow">COOLINK FLOW · STUDIO</p>
        <h1 className="studio-page-title">Zespół</h1>
        <p className="studio-page-description">
          Konta zespołu i dostęp do pracy w studio. Zmiana roli kończy dotychczasowe sesje tej osoby.
        </p>
      </header>
      <TeamManager
        currentAdminId={admin.id}
        members={members.map((member) => ({ ...member, updatedAt: member.updatedAt.toISOString() }))}
      />
    </div>
  );
}
