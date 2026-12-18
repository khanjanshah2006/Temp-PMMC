// Days are kept as text, like "2026-12-23", so no time zone can shift them.
const at = (day: string) => new Date(`${day}T12:00`);
const text = (date: Date, timeZone?: string) => date.toLocaleDateString("sv-SE", { timeZone }); // Sweden writes 2026-12-23

export const today = () => text(new Date(), "Asia/Kolkata");

export const format = (day: string, options: Intl.DateTimeFormatOptions) => at(day).toLocaleDateString("en-GB", options);

/** "Wed 23 December", and "Sat 6 December 2025" when it is not this year. */
export const longDate = (day: string) =>
  `${format(day, { weekday: "short" })} ${format(day, { day: "numeric", month: "long", year: day.slice(0, 4) === today().slice(0, 4) ? undefined : "numeric" })}`;

export const daysBetween = (from: string, to: string) => Math.round((+at(to) - +at(from)) / 864e5);

/** Every day from one to another. */
export const daysFrom = (from: string, to: string) =>
  Array.from({ length: daysBetween(from, to) + 1 }, (_, i) => {
    const date = at(from);
    date.setDate(date.getDate() + i);
    return text(date);
  });

/** The first day of the month that many months later, or earlier. */
export function addMonths(day: string, months: number) {
  const date = at(`${day.slice(0, 7)}-01`);
  date.setMonth(date.getMonth() + months);
  return text(date);
}

/** The weeks of a month, Monday first, filled up with days of the months around it. */
export function monthWeeks(day: string) {
  const date = at(addMonths(day, 0));
  const end = addMonths(day, 1);
  date.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const weeks: string[][] = [];
  while (text(date) < end) {
    weeks.push(Array.from({ length: 7 }, () => {
      const shown = text(date);
      date.setDate(date.getDate() + 1);
      return shown;
    }));
  }
  return weeks;
}
