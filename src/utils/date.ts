export function getLocalDateKey(input: string | Date = new Date()): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getLastNDaysKeys(days: number): Array<{ key: string; label: string; isToday: boolean }> {
  const today = new Date();
  const list: Array<{ key: string; label: string; isToday: boolean }> = [];
  for (let i = days - 1; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = getLocalDateKey(d);
    const label = i === 0 ? 'Today' : d.toLocaleDateString(undefined, { weekday: 'short' });
    list.push({ key, label, isToday: i === 0 });
  }
  return list;
}
