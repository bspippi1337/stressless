# UAC Opus 1 (early alpha)

A **working API client** you can run anywhere with **Go + a browser**.

It is intentionally small and hackable:
- Request builder (method + URL + headers + body)
- Auth helpers (Bearer + custom header)
- Send via Go backend (avoids browser CORS pain)
- Response viewer (status + headers + body + timing)
- Presets (save/load) stored as JSON on disk (`data/presets.json`)
- “Connect & Discover” (SSE) for hints (includes `openai.com` rule)

## Run
```bash
go run ./cmd/uac
```
Open: http://127.0.0.1:8080

## Build (optional)
```bash
go build ./cmd/uac
./uac
```

## Notes
- Presets can include headers. **Do not commit** secrets. `.gitignore` excludes `data/presets.json`.
- This is an alpha. Expect sharp edges and fun noises.
