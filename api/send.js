// Sends the expiry list from the user's device to every friend of the LINE Official Account.
// The caller proves who they are with a LIFF ID token, and only the LINE user IDs in LINE_SENDER_IDS may send.

const VERIFY_URL = 'https://api.line.me/oauth2/v2.1/verify'
const BROADCAST_URL = 'https://api.line.me/v2/bot/message/broadcast'

// 15 lines per section with these field limits stays under LINE's 5,000-character text limit.
const MAX_LINES = 15
const MAX_FIELD = { sku: 12, name: 40, lot: 20, expiry: 10 }
const MAX_ITEMS = 500

// One line per item, so a typed product name cannot add lines to the message.
const clean = (item, key) => item[key].replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ').slice(0, MAX_FIELD[key])

const isItem = (item) =>
  !!item && ['sku', 'name', 'lot', 'expiry'].every((key) => typeof item[key] === 'string') && Number.isInteger(item.days)

function section(title, items) {
  if (items.length === 0) return [title, 'ไม่มีรายการ']
  const lines = items.slice(0, MAX_LINES).map((i) => {
    const when = i.days < 0 ? `เกินมา ${-i.days} วัน` : `เหลือ ${i.days} วัน`
    return `- ${clean(i, 'sku')} ${clean(i, 'name')} Lot ${clean(i, 'lot')} หมดอายุ ${clean(i, 'expiry')} (${when})`
  })
  const rest = items.length - lines.length
  return [title, ...lines, ...(rest > 0 ? [`และอีก ${rest} รายการ`] : [])]
}

/** Returns the LINE message, or null if the list is empty or malformed. */
export function buildExpiryMessage(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > MAX_ITEMS || !items.every(isItem)) return null
  const sorted = [...items].sort((a, b) => a.days - b.days)
  return {
    type: 'text',
    text: [
      ...section('⛔ หมดอายุแล้ว', sorted.filter((i) => i.days < 0)),
      '',
      ...section('⏳ ใกล้หมดอายุ', sorted.filter((i) => i.days >= 0)),
    ].join('\n'),
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'ใช้ได้เฉพาะ POST' })
  const { LINE_CHANNEL_ACCESS_TOKEN: token, LIFF_ID: liffId, LINE_SENDER_IDS: senders } = process.env
  if (!token || !liffId) return res.status(500).json({ error: 'ยังตั้งค่าเซิร์ฟเวอร์ไม่ครบ' })

  const idToken = /^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1]
  if (!idToken) return res.status(401).json({ error: 'กรุณาเปิดแอปใน LINE' })

  // A LIFF ID starts with the ID of the channel that issues its ID tokens.
  const verified = await fetch(VERIFY_URL, {
    method: 'POST',
    body: new URLSearchParams({ id_token: idToken, client_id: liffId.split('-')[0] }),
  })
  if (!verified.ok) return res.status(401).json({ error: 'ยืนยันตัวตนไม่สำเร็จ ปิดแล้วเปิดแอปใน LINE ใหม่' })
  const { sub: userId } = await verified.json()

  // An empty list allows nobody. The reply shows the caller their own ID so the owner can add it.
  const allowed = (senders ?? '').split(',').map((id) => id.trim()).filter(Boolean)
  if (!allowed.includes(userId)) return res.status(403).json({ error: `บัญชีนี้ไม่มีสิทธิ์ส่ง (userId: ${userId})` })

  const message = buildExpiryMessage(req.body?.items)
  if (!message) return res.status(400).json({ error: 'ไม่มีรายการให้ส่ง หรือข้อมูลไม่ถูกต้อง' })

  const response = await fetch(BROADCAST_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ messages: [message] }),
  })
  if (response.ok) return res.status(200).json({ ok: true })

  const reply = await response.json().catch(() => null)
  const error = `LINE ${response.status}: ${String(reply?.message ?? '').slice(0, 200)}`
  console.error(error)
  return res.status(502).json({ error })
}
