import { useEffect, useState } from 'react'
import ChatScreen from './components/ChatScreen.tsx'
import { Disclaimer } from './components/common.tsx'
import RichMenu from './components/RichMenu.tsx'
import UserPicker from './components/UserPicker.tsx'
import { runDailyRound } from './domain/alerts.ts'
import { APP_DATE } from './domain/date.ts'
import { parseDeepLink, type Tab } from './domain/deeplink.ts'
import { canManageUsers, isStockStaff } from './domain/permissions.ts'
import { loadState, saveState } from './domain/storage.ts'
import { chooseUser } from './domain/users.ts'
import type { State } from './domain/types.ts'
import IssuePage from './pages/IssuePage.tsx'
import ReceivePage from './pages/ReceivePage.tsx'
import ReportPage, { type SectionId } from './pages/ReportPage.tsx'
import SettingsPage from './pages/SettingsPage.tsx'
import StockPage from './pages/StockPage.tsx'

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'stock', label: 'คงเหลือ', icon: 'M4 7l8-4 8 4v10l-8 4-8-4V7zm0 0l8 4 8-4M12 11v10' },
  { id: 'receive', label: 'รับเข้า', icon: 'M12 3v12m0 0l-5-5m5 5l5-5M4 21h16' },
  { id: 'issue', label: 'เบิก', icon: 'M12 15V3m0 0L7 8m5-5l5 5M4 21h16' },
  { id: 'report', label: 'รายงาน', icon: 'M5 21V10m7 11V3m7 18v-7' },
  { id: 'settings', label: 'ตั้งค่า', icon: 'M4 6h10m4 0h2M4 12h2m4 0h10M4 18h12m4 0h0M16 4v4M8 10v4M18 16v4' },
]

const MENU_TABS = TABS.filter((t) => t.id === 'receive' || t.id === 'issue' || t.id === 'report')

function canOpen(state: State, tab: Tab): boolean {
  if (tab === 'settings') return canManageUsers(state)
  if (tab === 'receive' || tab === 'report') return isStockStaff(state)
  return true
}

export default function App() {
  const [state, setState] = useState<State>(loadState)
  const [deepLink] = useState(() => parseDeepLink(window.location.search))
  const [tab, setTab] = useState<Tab>(deepLink.tab ?? 'stock')
  const [reportSection, setReportSection] = useState(deepLink.section)
  const [chatOpen, setChatOpen] = useState(false)
  const [pickerOpen, setPickerOpen] = useState(false)
  const [toast, setToast] = useState<{ text: string; key: number } | null>(null)

  useEffect(() => saveState(state), [state])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 3000)
    return () => clearTimeout(timer)
  }, [toast])

  const notify = (text: string) => setToast({ text, key: Date.now() })

  const activeTab: Tab = canOpen(state, tab) ? tab : 'stock'

  const openTab = (next: Tab, section?: SectionId) => {
    setTab(next)
    setReportSection(section)
    setChatOpen(false)
  }

  const dailyRound = () => {
    const result = runDailyRound(state)
    setState(result.state)
    notify(result.note)
  }

  const pageProps = { state, setState, notify }

  return (
    <div className="stage">
      <aside className="demo-panel" aria-label="ปุ่มช่วย Demo">
        <h1>
          <img className="demo-logo" src="/logo.png" alt="MediStock" />
        </h1>
        <p>แชตจำลอง · วันที่ในแอป {APP_DATE}</p>
        <button className="btn primary" onClick={dailyRound}>
          จำลองรอบ 08:00
        </button>
      </aside>

      <main className="phone">
        {chatOpen ? (
          <ChatScreen
            state={state}
            onClose={() => setChatOpen(false)}
            onOpenReport={(section) => openTab('report', section)}
            menu={
              <RichMenu
                items={MENU_TABS.filter((t) => canOpen(state, t.id))}
                onEnter={() => openTab('stock')}
                onSelect={(id) => openTab(id)}
              />
            }
          />
        ) : (
          <>
            <header className="topbar">
              <img className="topbar-logo" src="/logo-icon.png" alt="MediStock" />
              <button className="user-chip" onClick={() => setPickerOpen(true)}>
                <span className="avatar">{state.currentUser?.slice(0, 1) ?? '?'}</span>
                <span>
                  <small>ผู้ใช้</small>
                  {state.currentUser ?? 'เลือกชื่อ'}
                </span>
              </button>
              <button className="chat-button" onClick={() => setChatOpen(true)}>
                แชต LINE (จำลอง)
              </button>
            </header>

            <div className="screen" key={activeTab}>
              {activeTab === 'stock' && (
                <>
                  <Disclaimer />
                  <StockPage {...pageProps} />
                </>
              )}
              {activeTab === 'receive' && <ReceivePage {...pageProps} />}
              {activeTab === 'issue' && <IssuePage {...pageProps} />}
              {activeTab === 'report' && <ReportPage {...pageProps} initialSection={reportSection} />}
              {activeTab === 'settings' && <SettingsPage {...pageProps} />}
            </div>

            <nav className="bottom-nav">
              {TABS.filter((t) => canOpen(state, t.id)).map((t) => (
                <button key={t.id} className={activeTab === t.id ? 'active' : ''} onClick={() => openTab(t.id)}>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d={t.icon} />
                  </svg>
                  {t.label}
                </button>
              ))}
            </nav>
          </>
        )}

        {toast && (
          <div className="toast" role="status" key={toast.key}>
            {toast.text}
          </div>
        )}

        {(pickerOpen || !state.currentUser) && (
          <UserPicker
            users={state.users}
            current={state.currentUser}
            onClose={() => setPickerOpen(false)}
            onChoose={(name) => {
              setState((s) => chooseUser(s, name))
              setPickerOpen(false)
            }}
          />
        )}
      </main>
    </div>
  )
}
