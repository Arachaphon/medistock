import { useState } from 'react'

type Item<T> = { id: T; label: string; icon: string }

type Props<T> = {
  /** Tiles under the banner, left to right. */
  items: Item<T>[]
  /** The banner button. */
  onEnter: () => void
  onSelect: (id: T) => void
}

/** Simulated LINE rich menu with the bar that folds it away. */
export default function RichMenu<T extends string>({ items, onEnter, onSelect }: Props<T>) {
  const [open, setOpen] = useState(true)

  return (
    <div className="richmenu">
      {open && (
        <div className="richmenu-panel">
          <button className="richmenu-banner" onClick={onEnter}>
            <strong>MEDICSTOCK</strong>
            <span>เข้าสู่ระบบ →</span>
          </button>
          <div className="richmenu-tiles">
            {items.map((item) => (
              <button key={item.id} onClick={() => onSelect(item.id)}>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d={item.icon} />
                </svg>
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="richmenu-bar">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 6h18v12H3zM7 10h0m3 0h0m4 0h0m3 0h0M8 14h8" />
        </svg>
        <button aria-expanded={open} onClick={() => setOpen((value) => !value)}>
          เมนู {open ? '▾' : '▴'}
        </button>
      </div>
    </div>
  )
}
