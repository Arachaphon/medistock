import { useState } from 'react'
import { Disclaimer } from './common.tsx'

type Props = {
  users: string[]
  current: string | null
  onChoose: (name: string) => void
  onClose: () => void
}

export default function UserPicker({ users, current, onChoose, onClose }: Props) {
  const [name, setName] = useState('')
  return (
    <div className="overlay" role="dialog" aria-label="เลือกผู้ใช้">
      <div className="sheet">
        <div className="sheet-head">
          <h3>ใครเป็นผู้ทำรายการ</h3>
          {current && (
            <button className="link" onClick={onClose}>
              ปิด
            </button>
          )}
        </div>
        <Disclaimer />
        <div className="sheet-list">
          {users.map((u) => (
            <button key={u} className={`btn user-option ${u === current ? 'primary' : ''}`} onClick={() => onChoose(u)}>
              {u}
            </button>
          ))}
          <form
            className="inline-form"
            onSubmit={(e) => {
              e.preventDefault()
              if (name.trim()) onChoose(name)
            }}
          >
            <input
              className="input"
              placeholder="ไม่มีชื่อ? กรอกชื่อใหม่"
              aria-label="ชื่อใหม่"
              maxLength={40}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button className="btn primary" disabled={!name.trim()}>
              ใช้ชื่อนี้
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
