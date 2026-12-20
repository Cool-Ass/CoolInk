import FlowProjectsPage from "../projects/page";

export const dynamic = "force-dynamic";

export default async function RequestsPage({ searchParams }: { searchParams: Promise<{ q?: string; filter?: string }> }) {
  const { q, filter } = await searchParams;
  return <FlowProjectsPage searchParams={Promise.resolve({ q, filter, view: "requests" })} />;
}
