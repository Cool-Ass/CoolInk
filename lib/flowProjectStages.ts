/** Presentation only: never mutates persisted project status. */
export const FLOW_STAGES = [
  { id: "inbox", label: "Nowe zgłoszenia", statuses: ["inquiry", "reviewing"] },
  {
    id: "waiting",
    label: "Ustalanie szczegółów",
    statuses: ["awaiting_client", "date_proposed", "awaiting_confirmation", "awaiting_deposit", "accepted"],
  },
  { id: "ready", label: "Gotowe do sesji", statuses: ["confirmed", "scheduled", "designing"] },
  { id: "active", label: "W realizacji", statuses: ["in_progress", "awaiting_next_session"] },
  { id: "finished", label: "Zakończone", statuses: ["completed", "cancelled"] },
  { id: "unknown", label: "Do weryfikacji", statuses: [] },
] as const;
export type FlowStage = (typeof FLOW_STAGES)[number]["id"];
export function flowStage(status: string): FlowStage {
  return FLOW_STAGES.find((stage) => (stage.statuses as readonly string[]).includes(status))?.id ?? "unknown";
}
export function flowProjectHref(clientId: string, projectId: string) {
  return `/admin/clients/${encodeURIComponent(clientId)}?view=projects&project=${encodeURIComponent(projectId)}`;
}
