# Start backend + UI (Windows PowerShell)
Start-Process -NoNewWindow -FilePath "go" -ArgumentList "run", "./apps/server-go/cmd/server"
Start-Sleep -Seconds 1
Set-Location "packages/ui"
npm install
npm run dev
