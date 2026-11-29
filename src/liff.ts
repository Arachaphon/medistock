import type { ExpiryItem } from './domain/types.ts'

const TIMEOUT_MS = 4000

/** True inside the LINE app when its QR reader can be used. */
export async function canScanWithLine(): Promise<boolean> {
  try {
    const { default: liff } = await import('@line/liff')
    return liff.isInClient() && liff.isApiAvailable('scanCodeV2')
  } catch {
    // Not initialised, so LINE's reader is not an option.
    return false
  }
}

/** Opens the LINE QR reader. Returns null if nothing was read. */
export async function scanWithLine(): Promise<string | null> {
  const { default: liff } = await import('@line/liff')
  const result = await liff.scanCodeV2()
  return result.value
}

/** Asks the server to send these lots to the Official Account's friends. Throws a message to show the user. */
export async function sendExpiry(items: ExpiryItem[]): Promise<void> {
  const { default: liff } = await import('@line/liff')
  const idToken = import.meta.env.LIFF_ID && liff.isLoggedIn() ? liff.getIDToken() : null
  if (!idToken) throw new Error('ส่งได้เมื่อเปิดแอปใน LINE เท่านั้น')
  const response = await fetch('/api/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` },
    body: JSON.stringify({ items }),
  })
  if (response.ok) return
  const reply = await response.json().catch(() => null)
  throw new Error(reply?.error ?? `ส่งไม่สำเร็จ (${response.status})`)
}

/** Starts the LINE MINI App SDK. The app still opens if no LIFF ID is set or LINE cannot be reached. */
export async function initLiff(): Promise<void> {
  const liffId: string | undefined = import.meta.env.LIFF_ID
  if (!liffId) return
  const start = import('@line/liff').then(({ default: liff }) => liff.init({ liffId }))
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, TIMEOUT_MS))
  await Promise.race([start, timeout]).catch((error) => console.warn('LIFF init failed', error))
}
