"use client";

import { useState } from "react";
import { CALENDAR_AVAILABLE_COLOR, CONSULTATION_SLOT_TITLE, isConsultationSlot } from "@/lib/calendarHub";
import { formatCoolinkDateTime, formatCoolinkTime, localDateTimeToIso } from "@/lib/dateTime";
import CalendarItemEditor, { type CalendarEditorItem } from "@/components/admin/calendar/CalendarItemEditor";

type Slot = {
  id: string;
  title: string | null;
  startsAt: string;
  endsAt: string;
  description: string | null;
  color: string;
  icon: string | null;
  isPublic: boolean;
};

export default function ServiceSlots({
  slots,
  tomorrow,
  start,
  end,
}: {
  slots: Slot[];
  tomorrow: string;
  start: string;
  end: string;
}) {
  const [editor, setEditor] = useState<CalendarEditorItem | null>(null);
  const [day, setDay] = useState(tomorrow);
  function create(consultation: boolean) {
    if (!day) return;
    setEditor({
      kind: consultation ? "consultation" : "freeTerm",
      title: consultation ? CONSULTATION_SLOT_TITLE : "",
      startsAt: localDateTimeToIso(`${day}T${consultation ? "09:00" : start}`),
      endsAt: localDateTimeToIso(`${day}T${consultation ? "09:30" : end}`),
      color: CALENDAR_AVAILABLE_COLOR,
      isPublic: true,
    });
  }

  return (
    <>
      <label className="block max-w-sm text-sm">
        Dzień nowego terminu
        <input
          type="date"
          className="studio-input mt-2"
          value={day}
          onChange={(event) => setDay(event.target.value)}
        />
      </label>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        {[false, true].map((consultation) => {
          const list = slots.filter((slot) => isConsultationSlot(slot) === consultation);
          const title = consultation ? "Konsultacje" : "Sesje tatuażu";
          return (
            <section key={title} aria-label={title} className="studio-panel space-y-3">
              <h2 className="text-xl font-semibold">
                {title} · {list.length}
              </h2>
              <button
                type="button"
                className="studio-primary-link"
                disabled={!day}
                onClick={() => create(consultation)}
              >
                {consultation ? "Dodaj konsultację" : "Dodaj termin tatuażu"}
              </button>
              {list.map((slot) => (
                <button
                  key={slot.id}
                  type="button"
                  className="flow-board-card block w-full text-left text-sm hover:border-ink-gold"
                  onClick={() => setEditor({ ...slot, kind: consultation ? "consultation" : "freeTerm" })}
                >
                  <span className="block font-medium">
                    {formatCoolinkDateTime(slot.startsAt)} – {formatCoolinkTime(slot.endsAt)}
                  </span>
                  <span className="mt-1 block break-words text-xs text-ink-grey">
                    {slot.title || "Tatuaż"} · {slot.isPublic ? "Publiczny" : "Wewnętrzny"} · Edytuj
                  </span>
                </button>
              ))}
              {!list.length && <p className="text-sm text-ink-grey">Brak zaplanowanych terminów.</p>}
            </section>
          );
        })}
      </div>
      {editor && <CalendarItemEditor item={editor} onClose={() => setEditor(null)} />}
    </>
  );
}
