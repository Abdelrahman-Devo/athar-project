import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import type { Store } from './types'

interface Ctx { store: Store; version: number; bump: () => void }
const C = createContext<Ctx | null>(null)

export function DataProvider({ store, children }: { store: Store; children: ReactNode }) {
  const [version, setVersion] = useState(0)
  const bump = useCallback(() => setVersion(v => v + 1), [])
  const value = useMemo(() => ({ store, version, bump }), [store, version, bump])
  return <C.Provider value={value}>{children}</C.Provider>
}

export function useData(): Ctx {
  const c = useContext(C)
  if (!c) throw new Error('DataProvider مفقود')
  return c
}
export const useStore = (): Store => useData().store

export interface Query<T> { data: T | undefined; loading: boolean; error: string | null }

/** يجلب البيانات ويعيد الجلب عند تغيّر النسخة (بعد أي حفظ) أو المعاملات. */
export function useQuery<T>(fn: (s: Store) => Promise<T>, deps: unknown[] = []): Query<T> {
  const { store, version } = useData()
  const [state, setState] = useState<Query<T>>({ data: undefined, loading: true, error: null })
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => {
    let live = true
    fnRef.current(store)
      .then(data => { if (live) setState({ data, loading: false, error: null }) })
      .catch((e: unknown) => { if (live) setState(s => ({ ...s, loading: false, error: e instanceof Error ? e.message : 'تعذر التحميل' })) })
    return () => { live = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [store, version, ...deps])
  return state
}
