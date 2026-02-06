export type Preset = {
  id?: string
  name: string
  method: string
  url: string
  headers: Record<string,string>
  body: string
  authMode?: 'none'|'bearer'|'header'
  authKey?: string
  authValue?: string
  updatedAt?: string
}

export type SendResponse = {
  ok: boolean
  error?: string
  status: number
  statusText: string
  durationMs: number
  headers: Record<string,string>
  body: string
}

export async function apiLogin(username: string, password: string) {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({username, password})
  })
  return res.json()
}

export async function apiMe(token: string) {
  const res = await fetch('/api/auth/me', {
    headers: token ? {'Authorization': 'Bearer ' + token} : {}
  })
  return res.json()
}

export async function apiListPresets(): Promise<Preset[]> {
  const res = await fetch('/api/presets')
  return res.json()
}

export async function apiSavePreset(p: Preset) {
  const res = await fetch('/api/presets', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(p)
  })
  return res.json()
}

export async function apiSend(req: {
  method: string
  url: string
  headers: Record<string,string>
  body: string
  timeoutMs: number
}): Promise<SendResponse> {
  const res = await fetch('/api/send', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify(req)
  })
  if (!res.ok) throw new Error(await res.text())
  return res.json()
}
