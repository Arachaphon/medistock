// Vercel Cron: sends the daily reminder to every friend of the LINE Official Account (see vercel.json).
// Vercel calls this with "Authorization: Bearer <CRON_SECRET>", so nobody else can trigger a broadcast.

const BROADCAST_URL = 'https://api.line.me/v2/bot/message/broadcast'

export function buildMessage(liffId) {
  return {
    type: 'text',
    text: [
      'สวัสดีทีมคลังเวชภัณฑ์ เริ่มวันใหม่แล้ว อย่าลืมตรวจสต็อกนะ',
      '⚠️ ตรวจสินค้าใกล้หมด',
      '⏳ ตรวจสินค้าใกล้หมดอายุ',
      'กดดูได้เลย:',
      `https://miniapp.line.me/${liffId}?tab=report&section=low`,
    ].join('\n'),
  }
}

export default async function handler(req, res) {
  const { CRON_SECRET: secret, LINE_CHANNEL_ACCESS_TOKEN: token, LIFF_ID: liffId } = process.env
  if (!secret || !token || !liffId) return res.status(500).json({ error: 'ยังตั้งค่าเซิร์ฟเวอร์ไม่ครบ' })
  if (req.headers.authorization !== `Bearer ${secret}`) return res.status(401).json({ error: 'ไม่มีสิทธิ์' })

  const response = await fetch(BROADCAST_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify({ messages: [buildMessage(liffId)] }),
  })
  if (response.ok) return res.status(200).json({ ok: true })

  const reply = await response.json().catch(() => null)
  const error = `LINE ${response.status}: ${String(reply?.message ?? '').slice(0, 200)}`
  console.error(error)
  return res.status(502).json({ error })
}
