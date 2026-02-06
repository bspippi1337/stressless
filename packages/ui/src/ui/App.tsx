import React, { useEffect, useMemo, useRef, useState } from 'react'
import { apiListPresets, apiLogin, apiMe, apiSavePreset, apiSend, Preset, SendResponse } from './api'
import { connectDiscover, startDiscover, stopDiscover, DiscoverEvent } from './sse'

function cls(...xs: Array<string|false|undefined|null>) {
  return xs.filter(Boolean).join(' ')
}

function nowName() {
  return 'Preset ' + new Date().toISOString().slice(0,19).replace('T',' ')
}

const defaultHeaders = () => [{ k: 'Accept', v: 'application/json' }]

export default function App() {
  const [token, setToken] = useState<string>(() => localStorage.getItem('stressless_token') || '')
  const [user, setUser] = useState<any>(null)

  const [method, setMethod] = useState('GET')
  const [url, setUrl] = useState('https://api.openai.com/v1/models')
  const [body, setBody] = useState('')
  const [authMode, setAuthMode] = useState<'none'|'bearer'|'header'>('none')
  const [authKey, setAuthKey] = useState('X-API-Key')
  const [authValue, setAuthValue] = useState('')
  const [headers, setHeaders] = useState<Array<{k:string,v:string}>>(defaultHeaders())

  const [presets, setPresets] = useState<Preset[]>([])

  const [resp, setResp] = useState<SendResponse | null>(null)
  const [respErr, setRespErr] = useState<string>('')
  const [sending, setSending] = useState(false)

  const [discoverOpen, setDiscoverOpen] = useState(false)
  const [discoverTarget, setDiscoverTarget] = useState('openai.com')
  const [discoverFeed, setDiscoverFeed] = useState<DiscoverEvent[]>([])
  const [discoverMeta, setDiscoverMeta] = useState<Record<string,string>>({})

  const sseStopRef = useRef<null | (() => void)>(null)

  useEffect(() => {
    // connect SSE once
    sseStopRef.current = connectDiscover((ev) => {
      setDiscoverFeed((x) => [ev, ...x].slice(0, 200))
      if (ev.kind === 'suggestion' && ev.meta) setDiscoverMeta(ev.meta)
      if (ev.kind === 'finding' && ev.meta) setDiscoverMeta((m) => ({...m, ...ev.meta}))
    })
    return () => { sseStopRef.current?.() }
  }, [])

  useEffect(() => {
    (async () => {
      try {
        const me = await apiMe(token)
        setUser(me.ok ? me.profile : null)
      } catch { setUser(null) }
    })()
  }, [token])

  useEffect(() => { reloadPresets() }, [])

  async function reloadPresets() {
    try { setPresets(await apiListPresets()) } catch {}
  }

  function collectHeaders(): Record<string,string> {
    const out: Record<string,string> = {}
    for (const h of headers) {
      const k = h.k.trim()
      if (!k) continue
      out[k] = h.v ?? ''
    }
    if (authMode === 'bearer' && authValue.trim()) {
      const v = authValue.trim().startsWith('Bearer ') ? authValue.trim() : 'Bearer ' + authValue.trim()
      out['Authorization'] = v
    }
    if (authMode === 'header' && authKey.trim() && authValue.trim()) {
      out[authKey.trim()] = authValue.trim()
    }
    return out
  }

  async function onSend() {
    setResp(null); setRespErr(''); setSending(true)
    try {
      const data = await apiSend({
        method,
        url,
        headers: collectHeaders(),
        body,
        timeoutMs: 20000
      })
      setResp(data)
    } catch (e:any) {
      setRespErr(e?.message || 'failed')
    } finally {
      setSending(false)
    }
  }

  async function onSavePreset() {
    const name = prompt('Preset name?', nowName())
    if (!name) return
    const p: Preset = {
      name,
      method,
      url,
      body,
      headers: collectHeaders(),
      authMode,
      authKey,
      authValue,
    }
    await apiSavePreset(p)
    await reloadPresets()
    alert('Saved.')
  }

  function onLoadPreset(id: string) {
    const p = presets.find(x => x.id === id)
    if (!p) return
    setMethod(p.method || 'GET')
    setUrl(p.url || '')
    setBody(p.body || '')
    setAuthMode((p.authMode as any) || 'none')
    setAuthKey(p.authKey || 'X-API-Key')
    setAuthValue(p.authValue || '')
    setHeaders(Object.entries(p.headers || {}).map(([k,v]) => ({k, v})) || defaultHeaders())
  }

  async function doLogin() {
    const username = prompt('Username?','pippi') || ''
    if (!username.trim()) return
    const password = prompt('Password? (alpha: anything)') || ''
    const r = await apiLogin(username, password)
    if (!r.ok) { alert(r.error || 'login failed'); return }
    setToken(r.token)
    localStorage.setItem('stressless_token', r.token)
    setUser(r.profile)
  }

  function logout() {
    setToken(''); setUser(null)
    localStorage.removeItem('stressless_token')
  }

  async function discoverStart() {
    setDiscoverFeed([])
    setDiscoverMeta({})
    await startDiscover(discoverTarget)
  }

  function chip(label: string, onClick: () => void) {
    return <button className="chip" onClick={onClick} key={label}>{label}</button>
  }

  const chips = useMemo(() => {
    const m = discoverMeta
    const out: JSX.Element[] = []
    if (m.api_base) out.push(chip('Use API base', () => { setUrl(m.api_base!); setDiscoverOpen(false) }))
    if (m.docs_url) out.push(chip('Open docs', () => window.open(m.docs_url, '_blank')))
    if (m.auth) out.push(chip('Set Bearer auth', () => { setAuthMode('bearer'); setDiscoverOpen(false) }))
    if (m.openapi_source) out.push(chip('Copy OpenAPI source', () => navigator.clipboard.writeText(m.openapi_source!)))
    if (m.openapi_url) out.push(chip('Copy OpenAPI url', () => navigator.clipboard.writeText(m.openapi_url!)))
    return out
  }, [discoverMeta])

  return (
    <div>
      <header className="top">
        <div className="brand">
          <div className="logo">stressless</div>
          <div className="sub">alpha • universal api client</div>
        </div>
        <div className="actions">
          <button className="btn ghost" onClick={() => setDiscoverOpen(true)}>Connect & Discover</button>
          <button className="btn" onClick={onSavePreset}>Save preset</button>
          <select className="select" onChange={(e) => onLoadPreset(e.target.value)} defaultValue="">
            <option value="">Load preset…</option>
            {presets.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          {!user ? (
            <button className="btn primary" onClick={doLogin}>Login</button>
          ) : (
            <button className="btn ghost" onClick={logout}>Logout ({user.username})</button>
          )}
        </div>
      </header>

      <main className="wrap">
        <section className="card">
          <div className="row">
            <select className="select method" value={method} onChange={(e) => setMethod(e.target.value)}>
              {['GET','POST','PUT','PATCH','DELETE','HEAD','OPTIONS'].map(m => <option key={m}>{m}</option>)}
            </select>
            <input className="input url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://api.example.com/v1/..." />
            <button className="btn primary" onClick={onSend} disabled={sending}>{sending ? 'Sending…' : 'Send'}</button>
          </div>

          <div className="grid2">
            <div className="pane">
              <div className="paneTitle">Auth</div>
              <div className="authRow">
                <select className="select" value={authMode} onChange={(e) => setAuthMode(e.target.value as any)}>
                  <option value="none">None</option>
                  <option value="bearer">Bearer token</option>
                  <option value="header">Custom header</option>
                </select>
                <input className="input" value={authKey} onChange={(e) => setAuthKey(e.target.value)} placeholder="Header name (X-API-Key)" />
              </div>
              <input className="input" value={authValue} onChange={(e) => setAuthValue(e.target.value)} placeholder="Token / value" />
              <div className="hint">Alpha: you decide what you save. Keep secrets out of git.</div>
            </div>

            <div className="pane">
              <div className="paneTitle">Headers</div>
              <div className="kv">
                {headers.map((h, i) => (
                  <div className="kvRow" key={i}>
                    <input className="input" value={h.k} onChange={(e) => setHeaders(xs => xs.map((x,ix)=>ix===i?{...x,k:e.target.value}:x))} placeholder="Header" />
                    <input className="input" value={h.v} onChange={(e) => setHeaders(xs => xs.map((x,ix)=>ix===i?{...x,v:e.target.value}:x))} placeholder="Value" />
                    <button className="btn ghost small" onClick={() => setHeaders(xs => xs.filter((_,ix)=>ix!==i))}>Del</button>
                  </div>
                ))}
              </div>
              <button className="btn ghost small" onClick={() => setHeaders(xs => [...xs, {k:'',v:''}])}>+ Header</button>
            </div>
          </div>

          <div className="pane">
            <div className="paneTitle">Body</div>
            <textarea className="textarea" value={body} onChange={(e) => setBody(e.target.value)} placeholder='{"hello":"world"}'></textarea>
            <div className="hint">Body is sent only for non-GET/HEAD requests.</div>
          </div>
        </section>

        <section className="card">
          <div className="row between">
            <div className="paneTitle">Response</div>
            <div className="meta">{resp ? `${resp.status} • ${resp.durationMs}ms` : (respErr ? `Error: ${respErr}` : '–')}</div>
          </div>
          <div className="grid2">
            <div className="pane">
              <div className="paneTitle">Headers</div>
              <pre className="pre">{resp ? JSON.stringify(resp.headers, null, 2) : ''}</pre>
            </div>
            <div className="pane">
              <div className="paneTitle">Body</div>
              <pre className="pre">{resp ? pretty(resp.body, resp.headers) : ''}</pre>
            </div>
          </div>
        </section>
      </main>

      {discoverOpen && (
        <div className="modal" onClick={() => setDiscoverOpen(false)}>
          <div className="modalCard" onClick={(e) => e.stopPropagation()}>
            <div className="row between">
              <div className="paneTitle">Connect & Discover</div>
              <button className="btn ghost" onClick={() => setDiscoverOpen(false)}>Close</button>
            </div>
            <div className="row">
              <input className="input url" value={discoverTarget} onChange={(e)=>setDiscoverTarget(e.target.value)} placeholder="openai.com" />
              <button className="btn primary" onClick={discoverStart}>Start</button>
              <button className="btn danger" onClick={() => stopDiscover()}>Stop</button>
            </div>
            <div className="hint">Hints stream over SSE. Click chips to apply.</div>
            <div className="chips">{chips}</div>
            <div className="pane">
              <div className="paneTitle">Feed</div>
              <div className="feed">
                {discoverFeed.map((ev, idx) => (
                  <div className="feedRow" key={idx}>
                    <div className="pill">{ev.kind}</div>
                    <div>
                      <div>{ev.message}</div>
                      {ev.meta ? <div className="meta">{JSON.stringify(ev.meta)}</div> : null}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function pretty(body: string, headers: Record<string,string>) {
  const ct = (headers?.['Content-Type'] || headers?.['content-type'] || '').toLowerCase()
  if (ct.includes('application/json')) {
    try { return JSON.stringify(JSON.parse(body), null, 2) } catch {}
  }
  try { return JSON.stringify(JSON.parse(body), null, 2) } catch {}
  return body
}
