# windows-native-winui3 (scaffold)

A native Windows wrapper (WinUI 3 + WebView2) that loads the Stressless UI.

Alpha scaffold notes:
- Create WinUI 3 Desktop app in Visual Studio
- Add WebView2 and load either:
  - remote UI URL, or
  - local UI served by a bundled backend
- Spawn bundled backend exe on startup (then WebView points to http://127.0.0.1:8080)

This folder is scaffold-only in 0.1.0-alpha.
