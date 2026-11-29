import type { SectionId } from '../pages/ReportPage.tsx'

const TAB_IDS = ['stock', 'receive', 'issue', 'report', 'settings'] as const
const SECTION_IDS: readonly SectionId[] = ['stock', 'issued', 'low', 'expiry']

export type Tab = (typeof TAB_IDS)[number]
export type DeepLink = { tab?: Tab; section?: SectionId }

/** Reads where to open from the page URL. LIFF may wrap the original query in `liff.state`. */
export function parseDeepLink(search: string): DeepLink {
  let params = new URLSearchParams(search)
  const wrapped = params.get('liff.state')
  if (wrapped) params = new URLSearchParams(wrapped.slice(wrapped.indexOf('?') + 1))
  return {
    tab: TAB_IDS.find((id) => id === params.get('tab')),
    section: SECTION_IDS.find((id) => id === params.get('section')),
  }
}
