import { calendarYears, seasonalPeriods } from '../../lib/seasonal-calendar';

export const GET = () =>
  Response.json(Object.fromEntries(calendarYears.map((year) => [year, seasonalPeriods(year)])));
