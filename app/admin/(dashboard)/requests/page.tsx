import FlowProjectsPage from "../projects/page";

export const dynamic = "force-dynamic";

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <FlowProjectsPage searchParams={Promise.resolve({ q, view: "requests" })} />;
}
