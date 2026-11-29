import { useState } from 'react'

type Props = { label: string; question: string; onConfirm: () => void }

/** A destructive action that needs one confirmation. */
export default function ConfirmButton({ label, question, onConfirm }: Props) {
  const [asking, setAsking] = useState(false)
  return (
    <span className="writeoff">
      {asking ? (
        <>
          <span>{question}</span>
          <button
            type="button"
            className="btn danger"
            onClick={() => {
              setAsking(false)
              onConfirm()
            }}
          >
            ยืนยัน
          </button>
          <button type="button" className="btn" onClick={() => setAsking(false)}>
            ยกเลิก
          </button>
        </>
      ) : (
        <button type="button" className="btn danger" onClick={() => setAsking(true)}>
          {label}
        </button>
      )}
    </span>
  )
}
