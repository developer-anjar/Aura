export function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export function isPastDate(date: string | null): boolean {
  return date !== null && date < todayUtc();
}
