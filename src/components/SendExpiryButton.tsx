import { useState } from 'react'
import { sendExpiry } from '../liff.ts'
import type { ExpiryItem } from '../domain/types.ts'
import { Alert } from './common.tsx'
import ConfirmButton from './ConfirmButton.tsx'

type Result = { tone: 'success' | 'error'; text: string }

export default function SendExpiryButton({ items }: { items: ExpiryItem[] }) {
  const [sending, setSending] = useState(false)
  const [result, setResult] = useState<Result | null>(null)

  if (items.length === 0) return null

  const send = async () => {
    setSending(true)
    setResult(null)
    try {
      await sendExpiry(items)
      setResult({ tone: 'success', text: 'ส่งรายการเข้า LINE แล้ว' })
    } catch (error) {
      setResult({ tone: 'error', text: error instanceof Error ? error.message : 'ส่งไม่สำเร็จ' })
    } finally {
      setSending(false)
    }
  }

  return (
    <>
      {sending ? (
        <p className="hint">กำลังส่ง…</p>
      ) : (
        <ConfirmButton
          label="ส่งรายการหมดอายุเข้า LINE"
          question="ส่งรายการหมดอายุและใกล้หมดอายุจากเครื่องนี้ถึงเพื่อนทุกคนของ LINE OA?"
          onConfirm={send}
        />
      )}
      {result && <Alert tone={result.tone}>{result.text}</Alert>}
    </>
  )
}
