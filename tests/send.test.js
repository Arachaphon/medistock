import { afterEach, describe, expect, it, vi } from 'vitest'
import handler, { buildExpiryMessage } from '../api/send.js'

const item = (days, extra) => ({ sku: 'MED-001', name: 'ถุงมือ', lot: 'L1', expiry: '2026-12-01', days, ...extra })

async function call({ sender = 'U1', senders = 'U1', auth = 'Bearer id-token', body = { items: [item(2)] } } = {}) {
  vi.stubEnv('LINE_CHANNEL_ACCESS_TOKEN', 'test-token')
  vi.stubEnv('LIFF_ID', '123-abc')
  vi.stubEnv('LINE_SENDER_IDS', senders)
  const fetch = vi.fn(async () => ({ ok: true, json: async () => ({ sub: sender }) }))
  vi.stubGlobal('fetch', fetch)
  const res = { status: vi.fn(() => res), json: vi.fn() }
  await handler({ method: 'POST', headers: { authorization: auth }, body }, res)
  return { status: res.status.mock.calls[0][0], fetch }
}

const broadcasts = (fetch) => fetch.mock.calls.filter(([url]) => url.endsWith('/broadcast'))

afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

describe('send expiry list', () => {
  it('broadcasts for an allowed sender', async () => {
    const { status, fetch } = await call()
    expect(status).toBe(200)
    expect(broadcasts(fetch)).toHaveLength(1)
  })

  it('never broadcasts without a token, an allowed sender, or a valid list', async () => {
    const cases = [
      [{ auth: '' }, 401],
      [{ sender: 'U2' }, 403],
      [{ senders: '' }, 403],
      [{ body: { items: [] } }, 400],
      [{ body: { items: [{ sku: 'x' }] } }, 400],
    ]
    for (const [options, expected] of cases) {
      const { status, fetch } = await call(options)
      expect(status).toBe(expected)
      expect(broadcasts(fetch)).toHaveLength(0)
    }
  })

  it('splits expired from near, keeps one line per item and fits one LINE message', () => {
    const long = 'ก'.repeat(200)
    const many = Array.from({ length: 100 }, (_, i) =>
      item(i - 50, { sku: long, name: `a\nb${long}`, lot: long, expiry: long }),
    )
    const { text } = buildExpiryMessage(many)
    expect(text).toContain('หมดอายุแล้ว')
    expect(text).toContain('และอีก 35 รายการ')
    expect(text).not.toContain('a\nb')
    expect(text.length).toBeLessThanOrEqual(5000)
  })
})
