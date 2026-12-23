/** Local-calendar dates as YYYY-MM-DD. Arithmetic goes through UTC so DST never shifts a day. */
export const toKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const today = () => toKey(new Date());
export const dayNum = (key: string) => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 86400000); };
export const fromNum = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10);
export const addDays = (key: string, n: number) => fromNum(dayNum(key) + n);
export const diffDays = (a: string, b: string) => dayNum(b) - dayNum(a);
export const localDate = (key: string) => { const [y, m, d] = key.split('-').map(Number); return new Date(y, m - 1, d); };
export const fmtDay = (key: string, o: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric' }) => localDate(key).toLocaleDateString(undefined, o);
export function relDay(key: string) {
  const d = diffDays(today(), key);
  return d === 0 ? 'Today' : d === -1 ? 'Yesterday' : d === 1 ? 'Tomorrow' : fmtDay(key, { weekday: 'short', month: 'short', day: 'numeric' });
}
/** Monday-first week containing the date. */
export function weekOf(key: string) { const dow = (localDate(key).getDay() + 6) % 7; const s = addDays(key, -dow); return Array.from({ length: 7 }, (_, i) => addDays(s, i)); }
export const fmtHour = (h: number) => { const d = new Date(2000, 0, 1, h); return d.toLocaleTimeString(undefined, { hour: 'numeric' }); };
