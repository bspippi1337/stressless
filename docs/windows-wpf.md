# Windows WPF packaging notes (alpha)

## Dev
- Backend: `go run ./apps/server-go/cmd/server`
- UI: `npm run dev` in `packages/ui`
- WPF loads `http://127.0.0.1:5173` by default and can spawn backend with `go run ...`.

## Ship
Recommended:
1) Build UI:
   - `cd packages/ui && npm i && npm run build`
2) Copy `packages/ui/dist` to `apps/server-go/web-dist/`
3) Build backend:
   - `cd apps/server-go && go build -o bin/stressless-server.exe ./cmd/server`
4) Set `apps/windows-wpf/Stressless.Wpf/appsettings.json`:
   - Backend.Command: `bin\stressless-server.exe`
   - Backend.Args: `[]`
   - Ui.Url: `http://127.0.0.1:8080`
5) Publish WPF:
   - `dotnet publish apps/windows-wpf/Stressless.Wpf/Stressless.Wpf.csproj -c Release`
