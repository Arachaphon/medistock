import { Fragment, useEffect, useRef, useState, type ReactNode } from 'react'
import { visibleMessages } from '../domain/alerts.ts'
import type { ExpiryItem, LowItem, Message, Section, State } from '../domain/types.ts'
import type { SectionId } from '../pages/ReportPage.tsx'

/** Shown as link text only. The button opens a page in this app and never leaves it. */
const LINK_BASE = 'https://liff.line.me/medicstock-demo'

type BlockProps<T> = {
  title: string
  data: Section<T>
  line: (item: T) => string
  link: string
  onOpen: () => void
}

function Block<T>({ title, data, line, link, onOpen }: BlockProps<T>) {
  return (
    <section>
      <h5>{title}</h5>
      {data.total === 0 ? (
        <p>ไม่มีรายการ</p>
      ) : (
        <ul>
          {data.items.map((item) => (
            <li key={line(item)}>- {line(item)}</li>
          ))}
        </ul>
      )}
      {data.total > data.items.length && <small>และอีก {data.total - data.items.length} รายการ</small>}
      <button className="chat-link" onClick={onOpen}>
        {LINK_BASE}/{link}
      </button>
    </section>
  )
}

const lowLine = (i: LowItem) => `${i.sku} ${i.name} เหลือ ${i.usable}/${i.reorderPoint}`

const expiryLine = (i: ExpiryItem) =>
  `${i.sku} ${i.lot} ${i.days < 0 ? `เกินมา ${-i.days} วัน` : `อีก ${i.days} วัน`}`

type CardProps = { message: Message; name: string; onOpenReport: (section: SectionId) => void }

function Card({ message, name, onOpenReport }: CardProps) {
  return (
    <article className="card message" data-kind={message.kind}>
      <p>
        สวัสดีคุณ {name}
        <br />
        เริ่มวันใหม่แล้ว อย่าลืมตรวจสต็อก
      </p>
      <Block
        title="⚠️ สินค้าใกล้หมด"
        data={message.low}
        line={lowLine}
        link="low"
        onOpen={() => onOpenReport('low')}
      />
      <Block
        title="⏳ สินค้าใกล้หมดอายุ"
        data={message.near}
        line={expiryLine}
        link="expiry"
        onOpen={() => onOpenReport('expiry')}
      />
      <Block
        title="⛔ หมดอายุแล้ว"
        data={message.expired}
        line={expiryLine}
        link="expired"
        onOpen={() => onOpenReport('expiry')}
      />
    </article>
  )
}

const dayLabel = (date: string) =>
  new Date(`${date}T00:00:00`).toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' })

function Header({ onClose }: { onClose: () => void }) {
  return (
    <header className="line-header">
      <button className="line-back" aria-label="ปิดแชต" onClick={onClose}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M15 5l-7 7 7 7" />
        </svg>
      </button>
      <div className="line-title">
        <h2>
          Medicstock <span className="line-tag">จำลอง</span>
        </h2>
        <small>ตอบกลับอัตโนมัติ</small>
      </div>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zm5 12l5 5" />
      </svg>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 6h16M4 12h16M4 18h16" />
      </svg>
    </header>
  )
}

/** Mirrors the notice LINE shows on accounts that are not verified. Reopening the chat brings it back. */
function Warning() {
  const [shown, setShown] = useState(true)
  if (!shown) return null
  return (
    <div className="line-warning">
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3l10 18H2L12 3zm0 7v5m0 3h0" />
      </svg>
      <p>บัญชีนี้ไม่ได้เป็นบัญชีรับรอง โปรดตรวจสอบให้มั่นใจก่อนให้ข้อมูลส่วนบุคคลหรือทำธุรกรรมใดๆ</p>
      <button aria-label="ปิดคำเตือน" onClick={() => setShown(false)}>
        ✕
      </button>
    </div>
  )
}

type Props = {
  state: State
  onClose: () => void
  onOpenReport: (section: SectionId) => void
  /** The rich menu pinned under the messages. */
  menu: ReactNode
}

export default function ChatScreen({ state, onClose, onOpenReport, menu }: Props) {
  const messages = visibleMessages(state)
  const latest = useRef<HTMLDivElement>(null)
  const isRecipient = !!state.currentUser && state.recipients.includes(state.currentUser)

  // Like LINE, open at the newest message so a new low-stock alert is in view.
  useEffect(() => {
    latest.current?.scrollIntoView({ block: 'end' })
  }, [messages.length])

  return (
    <div className="line">
      <Header onClose={onClose} />
      <Warning />
      <div className="chat">
        {!isRecipient && <p className="empty">ชื่อนี้ไม่ได้ถูกเลือกเป็นผู้รับการแจ้งเตือน</p>}
        {isRecipient && messages.length === 0 && <p className="empty">ยังไม่มีข้อความ</p>}
        {messages.map((m, i) => (
          <Fragment key={m.id}>
            {m.date !== messages[i - 1]?.date && <p className="day">{dayLabel(m.date)}</p>}
            <div ref={i === messages.length - 1 ? latest : undefined} className="bubble">
              <img className="bot-avatar" src="/logo-icon.png" alt="" />
              <Card message={m} name={state.currentUser ?? ''} onOpenReport={onOpenReport} />
              <time>{m.time}</time>
            </div>
          </Fragment>
        ))}
      </div>
      {menu}
    </div>
  )
}
