"use client";

export default function TimePicker({
  value,
  onChange
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  let hour24 = 9;
  let minute = 0;
  if (value) {
    const [h, m] = value.split(":").map(Number);
    if (!isNaN(h)) hour24 = h;
    if (!isNaN(m)) minute = m;
  }
  const isPM = hour24 >= 12;
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;

  function update(newHour12: number, newMinute: number, newIsPM: boolean) {
    let h24 = newHour12 % 12;
    if (newIsPM) h24 += 12;
    onChange(`${h24.toString().padStart(2, "0")}:${newMinute.toString().padStart(2, "0")}`);
  }

  return (
    <div className="flex gap-1.5">
      <select value={hour12} onChange={(e) => update(parseInt(e.target.value), minute, isPM)} className="border border-droply-border rounded-xl px-2 py-2 text-sm text-droply-espresso">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((h) => (<option key={h} value={h}>{h}</option>))}
      </select>
      <select value={minute} onChange={(e) => update(hour12, parseInt(e.target.value), isPM)} className="border border-droply-border rounded-xl px-2 py-2 text-sm text-droply-espresso">
        {Array.from({ length: 60 }, (_, i) => i).map((m) => (<option key={m} value={m}>{m.toString().padStart(2, "0")}</option>))}
      </select>
      <select value={isPM ? "PM" : "AM"} onChange={(e) => update(hour12, minute, e.target.value === "PM")} className="border border-droply-border rounded-xl px-2 py-2 text-sm text-droply-espresso">
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  );
}
