export type DiscoverEvent = {
  kind: string
  message: string
  meta?: Record<string,string>
  time: string
}

export function connectDiscover(onEvent: (ev: DiscoverEvent) => void) {
  const es = new EventSource('/api/discover/events')
  es.onmessage = (m) => {
    try { onEvent(JSON.parse(m.data)) } catch {}
  }
  return () => es.close()
}

export async function startDiscover(target: string) {
  const res = await fetch('/api/discover/start', {
    method: 'POST',
    headers: {'Content-Type':'application/json'},
    body: JSON.stringify({target})
  })
  if (!res.ok) throw new Error(await res.text())
}

export async function stopDiscover() {
  await fetch('/api/discover/stop', { method:'POST' })
}
