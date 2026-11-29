const TIMEOUT_MS = 4000

/** Opens the LINE QR reader. Returns null if nothing was read. */
export async function scanQr(): Promise<string | null> {
  const { default: liff } = await import('@line/liff')
  const result = await liff.scanCodeV2()
  return result.value
}

/** Starts the LINE MINI App SDK. The app still opens if no LIFF ID is set or LINE cannot be reached. */
export async function initLiff(): Promise<void> {
  const liffId: string | undefined = import.meta.env.LIFF_ID
  if (!liffId) return
  const start = import('@line/liff').then(({ default: liff }) => liff.init({ liffId }))
  const timeout = new Promise<void>((resolve) => setTimeout(resolve, TIMEOUT_MS))
  await Promise.race([start, timeout]).catch((error) => console.warn('LIFF init failed', error))
}
