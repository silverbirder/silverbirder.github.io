const dayDuration = 86_400_000;
const japanOffset = 9 * 60 * 60 * 1000;

function japanDay(timestamp: number) {
  return Math.floor((timestamp + japanOffset) / dayDuration);
}

export function getPostingDays(publishedDates: readonly string[]) {
  return [
    ...new Set(publishedDates.map((date) => japanDay(Date.parse(date))).filter(Number.isFinite)),
  ];
}

export function countConsecutiveDays(days: readonly number[], now = Date.now()) {
  const posted = new Set(days);
  const today = japanDay(now);
  const start = posted.has(today) ? today : today - 1;
  let count = 0;
  for (let day = start; posted.has(day); day -= 1) {
    count += 1;
  }
  return count;
}
