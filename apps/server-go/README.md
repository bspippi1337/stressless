# server-go

Go backend providing:
- `/api/send` proxy request (CORS-safe for UI)
- `/api/presets` save/load presets
- `/api/discover/*` SSE discovery hints
- `/api/auth/login` (dummy alpha login)
- `/api/auth/me` check session

Run:
```bash
go run ./cmd/server
```
