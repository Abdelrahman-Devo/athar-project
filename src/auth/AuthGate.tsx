import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createClient, type SupabaseClient } from '@supabase/supabase-js'
import { loadConfig, type AppConfig } from '../data/config'
import { createCloudStore } from '../data/cloudStore'
import { createLocalStore } from '../data/localStore'
import { DataProvider } from '../data/DataContext'
import type { Store } from '../data/types'
import { Splash } from '../ui/kit'
import AuthScreen from './AuthScreen'

type Phase = { t: 'boot' } | { t: 'error'; msg: string } | { t: 'local' } | { t: 'cloud'; cfg: AppConfig }
type Session = { t: 'loading' } | { t: 'out' } | { t: 'recovery' } | { t: 'in'; userId: string; email: string }

export interface SessionApi { signOut: () => Promise<void>; email: string | null }
let api: SessionApi = { signOut: async () => {}, email: null }
export const getSessionApi = (): SessionApi => api

/** يقرر الوضع (محلي/سحابي)، ويحمي التطبيق خلف تسجيل الدخول في الوضع السحابي. */
export default function AuthGate({ children }: { children: (store: Store) => ReactNode }) {
  const [phase, setPhase] = useState<Phase>({ t: 'boot' })
  useEffect(() => {
    loadConfig().then(cfg => setPhase(cfg ? { t: 'cloud', cfg } : { t: 'local' }))
      .catch((e: unknown) => setPhase({ t: 'error', msg: e instanceof Error ? e.message : 'خطأ في الإعداد' }))
  }, [])

  if (phase.t === 'boot') return <Splash />
  if (phase.t === 'error') return <div className="center-screen"><p role="alert">{phase.msg}</p></div>
  if (phase.t === 'local') return <LocalGate>{children}</LocalGate>
  return <CloudGate cfg={phase.cfg}>{children}</CloudGate>
}

function LocalGate({ children }: { children: (s: Store) => ReactNode }) {
  const store = useMemo(createLocalStore, [])
  api = { signOut: async () => {}, email: null }
  return <DataProvider store={store}>{children(store)}</DataProvider>
}

function CloudGate({ cfg, children }: { cfg: AppConfig; children: (s: Store) => ReactNode }) {
  const sb: SupabaseClient = useMemo(() => createClient(cfg.supabaseUrl, cfg.supabaseKey, { auth: { flowType: 'pkce', persistSession: true, autoRefreshToken: true } }), [cfg])
  const [session, setSession] = useState<Session>({ t: 'loading' })

  useEffect(() => {
    sb.auth.getSession().then(({ data }) => {
      setSession(prev => prev.t === 'recovery' ? prev : data.session ? { t: 'in', userId: data.session.user.id, email: data.session.user.email ?? '' } : { t: 'out' })
    })
    const { data: sub } = sb.auth.onAuthStateChange((event, s) => {
      if (event === 'PASSWORD_RECOVERY') setSession({ t: 'recovery' })
      else if (s) setSession(prev => prev.t === 'recovery' ? prev : { t: 'in', userId: s.user.id, email: s.user.email ?? '' })
      else setSession({ t: 'out' })
    })
    return () => sub.subscription.unsubscribe()
  }, [sb])

  const userId = session.t === 'in' ? session.userId : null
  const store = useMemo(() => (userId ? createCloudStore(sb, userId) : null), [sb, userId])
  api = { signOut: async () => { await sb.auth.signOut() }, email: session.t === 'in' ? session.email : null }

  if (session.t === 'loading') return <Splash />
  if (session.t === 'out' || session.t === 'recovery' || !store) return <AuthScreen sb={sb} recovery={session.t === 'recovery'} onRecovered={() => { void sb.auth.getSession().then(({ data }) => setSession(data.session ? { t: 'in', userId: data.session.user.id, email: data.session.user.email ?? '' } : { t: 'out' })) }} />
  return <DataProvider store={store}>{children(store)}</DataProvider>
}
