# stressless (alpha)

Monorepo for **Stressless**: a universal API client with:
- **Go backend** (proxy + presets + SSE discovery + auth helpers)
- **React UI** (request builder, presets, discover, login)
- **Desktop**: Tauri (macOS/Linux/Windows) using the same UI
- **Windows native**: WinUI 3 + WebView2 wrapper (separate app)
- **Android**: Capacitor wrapper (WebView) using the same UI

This is an **early alpha**, but the core API client works.

## Quick start (dev)
### 1) Run backend
```bash
cd apps/server-go
go run ./cmd/server
```

### 2) Run UI (dev server)
```bash
cd packages/ui
npm install
npm run dev
```
UI will talk to backend at `http://127.0.0.1:8080`.

## Build overview
- Backend binary: `apps/server-go`
- Web UI: `packages/ui`
- Desktop (Tauri): `apps/desktop-tauri`
- Android (Capacitor): `apps/android-capacitor`
- Windows native (WinUI3): `apps/windows-native-winui3`

## Security note
- `apps/server-go/data/presets.json` is **gitignored** by default.
- In alpha, auth tokens can be used per-request. Avoid committing secrets.

## Repo name
Target repo: `bspippi1337/stressless`
