const pad = (n: number) => String(n).padStart(2, '0')
const localDate = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`

/** Today on this device (YYYY-MM-DD), read once when the app opens. All calculations use it. */
export const APP_DATE = localDate(new Date())

const DAY_MS = 86_400_000

export function isIsoDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const time = Date.parse(value)
  return !Number.isNaN(time) && new Date(time).toISOString().slice(0, 10) === value
}

export function daysUntil(date: string, from: string = APP_DATE): number {
  return Math.round((Date.parse(date) - Date.parse(from)) / DAY_MS)
}

export function clockTime(now: Date = new Date()): string {
  return `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`
}
