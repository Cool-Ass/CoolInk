import { redirect } from "next/navigation";
import { getCurrentClient } from "@/lib/clientAuth";
import { getLoyaltyCard } from "@/lib/loyalty";
import LoyaltyCard from "@/components/client/LoyaltyCard";
export const dynamic = "force-dynamic";
export default async function FlowBenefitsPage() {
  const client = await getCurrentClient(); if (!client) redirect("/app");
  const card = await getLoyaltyCard(client.id);
  return <div className="studio-page"><header><p className="studio-eyebrow">TWOJE KONTO</p><h1 className="studio-page-title">Moje korzyści</h1><p className="studio-page-description">Twój program lojalnościowy i nagrody zgodnie z zasadami studia.</p></header><LoyaltyCard card={card} /></div>;
}
