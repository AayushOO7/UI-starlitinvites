'use client'

import { useCallback, useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { QrCode } from '@/components/qr-code'
import './code-gate.css'

type State = 'loading' | 'signed-out' | 'setup' | 'code' | 'done'

const call = (path: string, init?: RequestInit) => fetch(`/api/staff/two-step${path}`, { credentials: 'include', cache: 'no-store', ...init })

/**
 * Between the password and the admin. The real lock is on the server (cms/access.ts): without the
 * code every list, page and button behind this screen is closed anyway.
 */
export function CodeGate({ children }: { children: React.ReactNode }) {
  const atLogin = /^\/admin\/(login|logout|create-first-user)/.test(usePathname())
  const [state, setState] = useState<State>('loading')
  const [setup, setSetup] = useState<{ secret: string; link: string } | null>(null)
  const [code, setCode] = useState('')
  const [problem, setProblem] = useState('')
  const [busy, setBusy] = useState(false)

  const look = useCallback(async () => {
    setProblem('')
    try {
      const { state } = (await (await call('')).json()) as { state: State }
      setState(state)
      if (state === 'setup') setSetup(await (await call('/start', { method: 'POST' })).json())
    } catch {
      setProblem('No connection. Check your internet, then try again.')
    }
  }, [])

  // asked again after each login, never while moving around inside
  useEffect(() => {
    if (atLogin) setState('loading')
    else void look()
  }, [atLogin, look])

  if (atLogin || state === 'done' || state === 'signed-out') return children
  if (state === 'loading') {
    return (
      <main className="gate">
        <p role="status">{problem || 'one moment…'}</p>
        {problem && <button className="gate-button" onClick={look}>try again</button>}
      </main>
    )
  }

  const send = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setProblem('')
    try {
      const res = await call('/confirm', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) })
      // a full load: the pages behind were drawn for somebody without a code
      if (res.ok) return window.location.reload()
      setProblem(((await res.json()) as { message?: string }).message ?? 'That didn’t work. Try again.')
      setCode('')
    } catch {
      setProblem('No connection. Check your internet, then try again.')
    }
    setBusy(false)
  }

  const signOut = async () => {
    await fetch('/api/staff/logout', { method: 'POST', credentials: 'include' }).catch(() => {})
    window.location.assign('/admin/login')
  }

  return (
    <main className="gate">
      <form onSubmit={send} className="gate-card">
        <h1>{state === 'setup' ? 'protect your login' : 'enter your code'}</h1>
        {state === 'setup' ? (
          <>
            <ol>
              <li>Install <b>Google Authenticator</b> on your phone (or use any app like it).</li>
              <li>In the app tap <b>+</b>, then scan this square.</li>
              <li>Type the 6 numbers the app shows.</li>
            </ol>
            {setup && (
              <>
                <div className="gate-qr"><QrCode value={setup.link} /></div>
                <details>
                  <summary>on this phone? add it by hand</summary>
                  <p>In the app choose “enter a setup key”, and paste:</p>
                  <code>{setup.secret.match(/.{1,4}/g)?.join(' ')}</code>
                </details>
              </>
            )}
          </>
        ) : (
          <p>Open your authenticator app and type the 6 numbers next to <b>Starlit Invites</b>.</p>
        )}
        <label htmlFor="gate-code">6-digit code</label>
        <input id="gate-code" value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} inputMode="numeric" autoComplete="one-time-code" autoFocus={state === 'code'} aria-describedby="gate-problem" aria-invalid={!!problem} />
        <p id="gate-problem" role="alert">{problem}</p>
        <button className="gate-button" disabled={busy || code.length !== 6}>{busy ? 'checking…' : 'continue'}</button>
        <button type="button" className="gate-link" onClick={() => void signOut()}>sign out</button>
        {state === 'code' && <p className="gate-small">Lost your phone? An owner can let you set it up again.</p>}
      </form>
    </main>
  )
}
