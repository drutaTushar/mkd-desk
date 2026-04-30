# mkd-desk

Desktop markdown documentation viewer built with Wails v2 + React — architecture and key decisions

**Architecture:**
- Go backend handles: config persistence (`~/.config/mkd-desk/config.json`), file tree scanning, native folder picker, local file serving via custom HTTP handler at `/_local_/<absolute-path>`
- React frontend: two-panel layout — 260px sidebar (doc roots + file trees) + content area (markdown viewer)
- `marked` v12 + `highlight.js` v11 for markdown rendering, one `Marked` instance per render (not global state)
- Mermaid loaded async from CDN in `index.html`

**Key structs (Go):** `DocRoot{Path,Name}`, `FileNode{Name,Path,IsDirectory,Children}`

**Key Go methods exposed to frontend:** `GetDocRoots`, `AddDocRoot`, `RemoveDocRoot`, `GetFileTree`, `ReadFile`, `OpenDirectoryDialog`

**Image handling:** Go's `localFileHandler` serves local filesystem files at `/_local_/`; the markdown renderer resolves relative image paths to absolute and prepends `/_local_`

**How to apply:** When extending the app, check `app.go` for Go methods, `frontend/src/components/` for React components, and `wailsjs/go/models.ts` for the auto-generated type models.

**Build:**
- Dev: `wails dev` (in mkd-desk/)
- Production: `wails build` → binary at `build/bin/mkd-desk`
- Wails v2.12.0, Go 1.23, Node v22
