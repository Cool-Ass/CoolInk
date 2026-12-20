export const requestFilters = [
  ["all", "Wszystkie"],
  ["new", "Nowe"],
  ["review", "W opracowaniu"],
  ["proposal", "Terminy"],
  ["deposit", "Zadatki"],
  ["contact", "Formularze"],
] as const;

export function requestFilter(input: unknown) {
  return requestFilters.find(([id]) => id === input)?.[0] ?? "all";
}

type Request = {
  status: string;
  depositAssignedAppointmentId: string | null;
  depositStatus: string;
  depositAmount: number | null;
  appointments: { status: string; depositStatus: string }[];
};

// Apply only to visible projects and unexpired appointments from the inbox query.
export function matchesRequest(project: Request, filter: ReturnType<typeof requestFilter>) {
  switch (filter) {
    case "all":
      return true;
    case "contact":
      return false;
    case "new":
      return project.status === "inquiry";
    case "review":
      return ["reviewing", "awaiting_client", "accepted"].includes(project.status);
    case "proposal":
      return (
        ["date_proposed", "awaiting_confirmation"].includes(project.status) ||
        project.appointments.some((visit) => ["requested", "proposed"].includes(visit.status))
      );
    case "deposit":
      return (
        project.status === "awaiting_deposit" ||
        (!project.depositAssignedAppointmentId &&
          ["awaiting", "paid"].includes(project.depositStatus) &&
          (project.depositAmount ?? 0) > 0) ||
        project.appointments.some(
          (visit) => visit.depositStatus === "awaiting" && !["cancelled", "no_show"].includes(visit.status),
        )
      );
  }
}
