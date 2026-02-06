# Windows WPF (native wrapper)

This is a **native Windows** wrapper for Stressless using **WPF + WebView2**.

What it does:
- Starts the Stressless backend (Go) as a child process (optional)
- Loads the UI in WebView2 from:
  - backend static (`http://127.0.0.1:8080`) if you built UI into backend, or
  - UI dev server (`http://127.0.0.1:5173`) for development

## Prereqs
- Windows 10/11
- .NET 8 SDK
- WebView2 Runtime (usually already installed; if not, install Microsoft Edge WebView2 Runtime)

## Build
Open `Stressless.Wpf.sln` in Visual Studio and hit Run.

## Configure
Edit `appsettings.json`:
- `Backend.Start`: true/false
- `Backend.Command`: command to run (e.g. `go`)
- `Backend.Args`: args array (e.g. `["run","./apps/server-go/cmd/server"]`)
- `Ui.Url`: URL to load in WebView2

## Notes
For a "real" shipping build you typically:
- compile backend to `apps/server-go/bin/stressless-server.exe`
- set `Backend.Command` to that exe (relative path)
- bake UI build into backend `web-dist/`
