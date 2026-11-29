import type { Dispatch, SetStateAction } from 'react'
import type { State } from '../domain/types.ts'

export type PageProps = {
  state: State
  setState: Dispatch<SetStateAction<State>>
  notify: (text: string) => void
}
