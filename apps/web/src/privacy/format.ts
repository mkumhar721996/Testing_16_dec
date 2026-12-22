const MS_PER_DAY = 24 * 60 * 60 * 1000;

export const formatDate = (iso: string) =>
  new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

export const addDays = (iso: string, days: number) =>
  new Date(new Date(iso).getTime() + days * MS_PER_DAY).toISOString();

export const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
