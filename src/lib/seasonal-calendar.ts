const tokyoDate = new Intl.DateTimeFormat('en-US', {
  timeZone: 'Asia/Tokyo',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
});

// Start and end are inclusive, encoded as month * 100 + day.
const fixedSeasons = [
  { season: 'new-year', start: 101, end: 107 },
  { season: 'spring', start: 325, end: 415 },
  { season: 'rain', start: 606, end: 630 },
  { season: 'tanabata', start: 701, end: 707 },
  { season: 'rain', start: 708, end: 719 },
  { season: 'summer', start: 720, end: 831 },
  { season: 'halloween', start: 1025, end: 1031 },
  { season: 'autumn', start: 1115, end: 1130 },
  { season: 'christmas', start: 1201, end: 1225 },
] as const;

type CalendarEvent = 'setsubun' | 'moon';
export type Season = (typeof fixedSeasons)[number]['season'] | CalendarEvent;

// National Astronomical Observatory of Japan, Gregorian dates in JST (MMDD).
// Setsubun: https://eco.mtk.nao.ac.jp/koyomi/yoko/index.html
// From 2028: https://eco.mtk.nao.ac.jp/cgi-bin/koyomi/cande/phenomena_sy.cgi?year=2028
// Harvest moon: https://eco.mtk.nao.ac.jp/koyomi/wiki/C3E6BDA9A4CECCBEB7EEA4C8A4CF.html
const eventsByYear: Partial<Record<number, Record<CalendarEvent, number>>> = {
  2019: { setsubun: 203, moon: 913 },
  2020: { setsubun: 203, moon: 1001 },
  2021: { setsubun: 202, moon: 921 },
  2022: { setsubun: 203, moon: 910 },
  2023: { setsubun: 203, moon: 929 },
  2024: { setsubun: 203, moon: 917 },
  2025: { setsubun: 202, moon: 1006 },
  2026: { setsubun: 203, moon: 925 },
  2027: { setsubun: 203, moon: 915 },
  2028: { setsubun: 203, moon: 1003 },
  2029: { setsubun: 202, moon: 922 },
  2030: { setsubun: 203, moon: 912 },
  2031: { setsubun: 203, moon: 1001 },
  2032: { setsubun: 203, moon: 919 },
};
const millisecondsPerDay = 86_400_000;
const daysBeforeEvent = 6;

export function seasonForDate(date = new Date()): Season | undefined {
  const parts = tokyoDate.formatToParts(date);
  const year = Number(parts.find(({ type }) => type === 'year')?.value);
  const month = Number(parts.find(({ type }) => type === 'month')?.value);
  const day = Number(parts.find(({ type }) => type === 'day')?.value);
  const monthDay = month * 100 + day;
  const events = eventsByYear[year];
  if (events) {
    const dateValue = Date.UTC(year, month - 1, day);
    for (const event of ['setsubun', 'moon'] as const) {
      const end = events[event];
      const daysUntilEvent =
        (Date.UTC(year, Math.floor(end / 100) - 1, end % 100) - dateValue) / millisecondsPerDay;
      if (daysUntilEvent >= 0 && daysUntilEvent <= daysBeforeEvent) return event;
    }
  }
  return fixedSeasons.find(({ start, end }) => monthDay >= start && monthDay <= end)?.season;
}

export function seasonalPeriods(year: number) {
  const periods: { season: Season; start: string; end: string }[] = [];
  const day = new Date(Date.UTC(year, 0, 1));
  let previous: Season | undefined;
  while (day.getUTCFullYear() === year) {
    const season = seasonForDate(day);
    const date = day.toISOString().slice(5, 10);
    const last = periods.at(-1);
    if (season && last && season === previous) last.end = date;
    else if (season) periods.push({ season, start: date, end: date });
    previous = season;
    day.setUTCDate(day.getUTCDate() + 1);
  }
  return periods;
}

export const calendarYears = Object.keys(eventsByYear).map(Number);
