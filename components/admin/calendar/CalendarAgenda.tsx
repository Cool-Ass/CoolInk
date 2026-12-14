"use client";

import {
  formatCoolinkDateTime,
  formatCoolinkTime,
  coolinkDayRange,
  toCoolinkDateTimeInput,
} from "@/lib/dateTime";
import { shiftStudioDate } from "@/lib/studioWeek";
import { appointmentStatusLabel } from "@/lib/workflowStatus";
import StatusBadge from "@/components/ui/StatusBadge";

type Entry = {
  id: string;
  startsAt: string;
  endsAt: string;
  status: string;
  clientName: string;
  projectTitle: string;
  serviceType: string | null;
};
type Note = {
  id: string;
  startsAt: string;
  endsAt: string;
  label: string;
  detail?: string;
  kind: "available" | "busy" | "event";
  onOpen?: () => void;
};
type Props = {
  day: string;
  appointments: Entry[];
  notes: Note[];
  onDayChange: (day: string) => void;
  onOpen: (id: string) => void;
  onCreate: () => void;
  onManageDay: () => void;
};

export default function CalendarAgenda({
  day,
  appointments,
  notes,
  onDayChange,
  onOpen,
  onCreate,
  onManageDay,
}: Props) {
  const { start, end } = coolinkDayRange(day + "T12:00:00Z");
  const within = (item: { startsAt: string; endsAt: string }) =>
    new Date(item.startsAt) < end && new Date(item.endsAt) > start;
  const visits = appointments.filter(within);
  const items = [
    ...visits.map((visit) => ({
      id: "visit-" + visit.id,
      startsAt: visit.startsAt,
      endsAt: visit.endsAt,
      label: visit.clientName,
      detail: visit.projectTitle,
      kind: "visit" as const,
      status: visit.status,
      onOpen: () => onOpen(visit.id),
    })),
    ...notes
      .filter(within)
      .map((note) => ({ ...note, id: "note-" + note.kind + "-" + note.id, status: undefined })),
  ].sort((a, b) => +new Date(a.startsAt) - +new Date(b.startsAt) || a.id.localeCompare(b.id));
  const span = (item: { startsAt: string; endsAt: string }) =>
    formatCoolinkTime(item.startsAt) + "–" + formatCoolinkTime(item.endsAt);
  return (
    <section data-testid="studio-agenda" aria-label="Plan dnia" className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-label="Poprzedni dzień"
            className="studio-view-switch"
            onClick={() => onDayChange(shiftStudioDate(day, -1))}
          >
            ←
          </button>
          <input
            type="date"
            aria-label="Data planu dnia"
            value={day}
            onChange={(event) => {
              if (/^\d{4}-\d{2}-\d{2}$/.test(event.target.value)) onDayChange(event.target.value);
            }}
            className="studio-input !w-auto"
          />
          <button
            type="button"
            aria-label="Następny dzień"
            className="studio-view-switch"
            onClick={() => onDayChange(shiftStudioDate(day, 1))}
          >
            →
          </button>
          <button
            type="button"
            className="studio-view-switch"
            onClick={() => onDayChange(toCoolinkDateTimeInput(new Date()).slice(0, 10))}
          >
            Dziś
          </button>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="studio-secondary-link" onClick={onManageDay}>
            Ustaw dostępność
          </button>
          <button type="button" className="studio-primary-link" onClick={onCreate}>
            + Zaplanuj wizytę
          </button>
        </div>
      </div>
      <div>
        <h2 className="text-xl font-semibold">
          {formatCoolinkDateTime(day + "T12:00:00Z", { weekday: "long", day: "numeric", month: "long" })}
        </h2>
        <p className="mt-1 text-xs text-ink-grey">
          {visits.length} wizyt · {items.filter((item) => item.kind === "available").length} wolnych
          przedziałów
        </p>
      </div>
      <ol className="space-y-2">
        {items.map((item) => {
          const row = (
            <>
              <span className="block text-xs font-medium text-ink-gold sm:min-w-24">{span(item)}</span>
              <span className="min-w-0 flex-1">
                <span className="block break-words font-semibold">{item.label}</span>
                {item.detail && (
                  <span className="mt-1 block break-words text-xs text-ink-grey">{item.detail}</span>
                )}
              </span>
              {item.status ? (
                <StatusBadge status={item.status}>{appointmentStatusLabel(item.status)}</StatusBadge>
              ) : (
                <span
                  className={item.kind === "available" ? "text-xs text-emerald-300" : "text-xs text-ink-grey"}
                >
                  {item.kind === "available" ? "Wolne" : item.kind === "busy" ? "Blokada" : "Wydarzenie"}
                </span>
              )}
            </>
          );
          return (
            <li key={item.id} className="flow-board-card !p-0">
              {item.onOpen ? (
                <button
                  type="button"
                  className="flex w-full flex-wrap items-center gap-3 p-3 text-left"
                  onClick={item.onOpen}
                >
                  {row}
                </button>
              ) : (
                <div className="flex flex-wrap items-center gap-3 p-3">{row}</div>
              )}
            </li>
          );
        })}
      </ol>
      {!items.length && (
        <p className="rounded-xl border border-dashed border-ink-white/15 p-5 text-sm text-ink-grey">
          Brak wpisów w tym dniu. Możesz zaplanować wizytę lub ustawić dostępność.
        </p>
      )}
      <p className="text-xs text-ink-grey">
        Godziny w strefie Europe/Warsaw. Zmiany terminów i dostępności zapisuje istniejący system z kontrolą
        kolizji.
      </p>
    </section>
  );
}
