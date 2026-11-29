import { isIsoDate } from './date.ts'
import { SEED_LOTS } from './seed.ts'

const PREFIX = 'MS1'

export type QrData = { sku: string; lot: string; expiry: string }

export function formatQr({ sku, lot, expiry }: QrData): string {
  return [PREFIX, sku, lot, expiry].join('|')
}

export function parseQr(text: string): QrData | null {
  const parts = text.trim().split('|')
  if (parts.length !== 4) return null
  const [prefix, sku, lot, expiry] = parts.map((p) => p.trim())
  if (prefix !== PREFIX || !sku || !lot || !isIsoDate(expiry)) return null
  return { sku: sku.toUpperCase(), lot: lot.toUpperCase(), expiry }
}

/** New lot used to test receiving. It is not part of the seeded stock. */
export const NEW_LOT_QR: QrData = { sku: 'MED-001', lot: 'L001C', expiry: '2028-02-28' }

/** Sample set used by the printable stickers. */
export const QR_SET: QrData[] = [...SEED_LOTS.map(({ sku, lot, expiry }) => ({ sku, lot, expiry })), NEW_LOT_QR].sort(
  (a, b) => a.sku.localeCompare(b.sku) || a.lot.localeCompare(b.lot),
)
