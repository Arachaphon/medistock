import { APP_DATE } from './date.ts'
import { expiryRows, lowRows } from './report.ts'
import type { Message, MessageBody, Section, State } from './types.ts'

export const SUMMARY_LIMIT = 5
export const ROUND_TIME = '08:00'

export type SendResult = { state: State; sent: Message[]; note: string }

const section = <T>(items: T[]): Section<T> => ({ items: items.slice(0, SUMMARY_LIMIT), total: items.length })

function deliver(state: State, body: MessageBody, time: string): { state: State; sent: Message[] } {
  const message: Message = {
    ...body,
    id: `msg-${state.messages.length + 1}`,
    date: APP_DATE,
    time,
    recipients: [...state.recipients],
  }
  return { state: { ...state, messages: [...state.messages, message] }, sent: [message] }
}

const noRecipient = (state: State): SendResult => ({
  state,
  sent: [],
  note: 'ยังไม่ได้เลือกผู้รับ จึงไม่ได้ส่งข้อความ',
})

/** Simulated 08:00 round: one card of low, near-expiry and expired stock, sent every time. */
export function runDailyRound(state: State): SendResult {
  if (state.recipients.length === 0) return noRecipient(state)
  const expiry = expiryRows(state)
  const body: MessageBody = {
    kind: 'daily',
    low: section(lowRows(state)),
    near: section(expiry.filter((item) => item.tier !== 'expired')),
    expired: section(expiry.filter((item) => item.tier === 'expired')),
  }
  return { ...deliver(state, body, ROUND_TIME), note: 'ส่งการ์ดเตือนประจำวันแล้ว' }
}

/** A message is visible only to a currently selected recipient who also received it. */
export function visibleMessages(state: State): Message[] {
  const user = state.currentUser
  if (!user || !state.recipients.includes(user)) return []
  return state.messages.filter((m) => m.recipients.includes(user))
}
