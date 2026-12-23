export const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const SHORT_WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function parts(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = (new Date(Date.UTC(year, month - 1, day)).getUTCDay() + 6) % 7;
  return { year, day, month: MONTHS[month - 1], weekday };
}

/** "28 Dec 2026" */
export function formatDate(date: string): string {
  const p = parts(date);
  return `${p.day} ${p.month} ${p.year}`;
}

/** "Tue 29 Dec 2026, 10:00" */
export function formatWhen(date: string, startTime: string): string {
  return `${SHORT_WEEKDAYS[parts(date).weekday]} ${formatDate(date)}, ${startTime}`;
}

/** "Tuesday 29 Dec" */
export function formatDayHeading(date: string): string {
  const p = parts(date);
  return `${WEEKDAYS[p.weekday]} ${p.day} ${p.month}`;
}

export function formatRange(startDate: string, endDate: string): string {
  return startDate === endDate ? formatDate(startDate) : `${formatDate(startDate)} to ${formatDate(endDate)}`;
}

/** Local calendar date as YYYY-MM-DD, `offset` days from today. */
export function localDate(offset = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}
