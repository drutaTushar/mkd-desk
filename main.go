package main

import (
	"embed"
	"net/http"
	"path/filepath"
	"strings"

	"github.com/wailsapp/wails/v2"
	"github.com/wailsapp/wails/v2/pkg/options"
	"github.com/wailsapp/wails/v2/pkg/options/assetserver"
)

//go:embed all:frontend/dist
var assets embed.FS

// localFileHandler serves local filesystem files at /_local_/<absolute-path>.
// This lets the markdown viewer embed images from user doc directories.
type localFileHandler struct{}

func (h *localFileHandler) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	const prefix = "/_local_"
	if !strings.HasPrefix(r.URL.Path, prefix) {
		http.NotFound(w, r)
		return
	}
	rawPath := strings.TrimPrefix(r.URL.Path, prefix)
	clean := filepath.Clean(rawPath)
	http.ServeFile(w, r, clean)
}

func main() {
	app := NewApp()

	err := wails.Run(&options.App{
		Title:     "MKD Desk",
		Width:     1280,
		Height:    800,
		MinWidth:  800,
		MinHeight: 600,
		AssetServer: &assetserver.Options{
			Assets:  assets,
			Handler: &localFileHandler{},
		},
		BackgroundColour: &options.RGBA{R: 255, G: 255, B: 255, A: 1},
		OnStartup:        app.startup,
		Bind: []interface{}{
			app,
		},
	})

	if err != nil {
		println("Error:", err.Error())
	}
}
