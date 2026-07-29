"use client";

import { useState, useMemo } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

type CalEvent = { date: string; label: string; type: "open" | "close" | "pickup" | "custom" };

const TYPE_COLORS: Record<CalEvent["type"], string> = {
  open: "bg-droply-successBg text-droply-success",
  close: "bg-droply-warningBg text-droply-warning",
  pickup: "bg-droply-lightPink text-droply-pink",
  custom: "bg-droply-cream text-droply-brown",
};

export default function CalendarClient({ events }: { events: CalEvent[] }) {
  const [viewDate, setViewDate] = useState(new Date());
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();

  const eventsByDate = useMemo(() => {
    const map = new Map<string, CalEvent[]>();
    for (const e of events) {
      if (!map.has(e.date)) map.set(e.date, []);
      map.get(e.date)!.push(e);
    }
    return map;
  }, [events]);

  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const firstWeekday = new Date(year, month, 1).getDay();
  const monthLabel = viewDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const todayStr = new Date().toISOString().slice(0, 10);

  const cells: (number | null)[] = [...Array(firstWeekday).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-serif text-2xl font-bold text-droply-espresso">Calendar</h1>
        <div className="flex items-center gap-3">
          <button onClick={() => setViewDate(new Date(year, month - 1, 1))} className="w-8 h-8 rounded-full border border-droply-border flex items-center justify-center text-droply-brown">
            <ChevronLeft size={16} />
          </button>
          <p className="font-semibold text-droply-espresso w-36 text-center">{monthLabel}</p>
          <button onClick={() => setViewDate(new Date(year, month + 1, 1))} className="w-8 h-8 rounded-full border border-droply-border flex items-center justify-center text-droply-brown">
            <ChevronRight size={16} />
          </button>
          <button onClick={() => setViewDate(new Date())} className="text-xs font-semibold text-droply-pink ml-2">Today</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-3 mb-4 text-xs">
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-droply-success" />Drop opens</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-droply-warning" />Drop closes</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-droply-pink" />Pickup</span>
        <span className="flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full bg-droply-brown" />Custom order due</span>
      </div>

      <div className="bg-white rounded-panel border border-droply-border overflow-hidden">
        <div className="grid grid-cols-7 bg-droply-cream text-droply-muted text-xs font-semibold">
          {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
            <div key={d} className="px-2 py-2 text-center">{d}</div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((day, i) => {
            if (day === null) return <div key={i} className="min-h-[90px] border-t border-r border-droply-border bg-droply-cream/30" />;
            const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
            const dayEvents = eventsByDate.get(dateStr) ?? [];
            const isToday = dateStr === todayStr;
            return (
              <div key={i} className="min-h-[90px] border-t border-r border-droply-border p-1.5">
                <p className={`text-xs mb-1 ${isToday ? "w-5 h-5 rounded-full bg-droply-pink text-white flex items-center justify-center font-bold" : "text-droply-muted"}`}>{day}</p>
                <div className="space-y-0.5">
                  {dayEvents.slice(0, 3).map((e, j) => (
                    <p key={j} className={`text-[10px] px-1.5 py-0.5 rounded truncate ${TYPE_COLORS[e.type]}`} title={e.label}>{e.label}</p>
                  ))}
                  {dayEvents.length > 3 && <p className="text-[10px] text-droply-muted">+{dayEvents.length - 3} more</p>}
                </div>
              </div>
            );
          })}
        </div>
      </div>
      {events.length === 0 && (
        <p className="text-droply-muted text-sm mt-4 text-center">No dates yet — drop dates and custom order due dates will show up here automatically.</p>
      )}
    </div>
  );
}
