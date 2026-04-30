package main

import (
	"context"
	"encoding/json"
	"os"
	"path/filepath"
	"sort"
	"strings"

	wailsruntime "github.com/wailsapp/wails/v2/pkg/runtime"
)

// App is the main application struct bound to the Wails runtime.
type App struct {
	ctx     context.Context
	cfgPath string
	config  Config
}

// Config is the persistent application configuration.
type Config struct {
	DocRoots []DocRoot `json:"docRoots"`
}

// DocRoot represents a configured documentation directory.
type DocRoot struct {
	Path string `json:"path"`
	Name string `json:"name"`
}

// FileNode represents a file or directory in the navigation tree.
type FileNode struct {
	Name        string     `json:"name"`
	Path        string     `json:"path"`
	IsDirectory bool       `json:"isDirectory"`
	Children    []FileNode `json:"children,omitempty"`
}

func NewApp() *App {
	return &App{}
}

func (a *App) startup(ctx context.Context) {
	a.ctx = ctx
	a.cfgPath = configFilePath()
	a.loadConfig()
}

func configFilePath() string {
	cfgDir, err := os.UserConfigDir()
	if err != nil {
		home, _ := os.UserHomeDir()
		cfgDir = filepath.Join(home, ".config")
	}
	appDir := filepath.Join(cfgDir, "mkd-desk")
	_ = os.MkdirAll(appDir, 0755)
	return filepath.Join(appDir, "config.json")
}

func (a *App) loadConfig() {
	a.config = Config{DocRoots: []DocRoot{}}
	data, err := os.ReadFile(a.cfgPath)
	if err != nil {
		return
	}
	_ = json.Unmarshal(data, &a.config)
	if a.config.DocRoots == nil {
		a.config.DocRoots = []DocRoot{}
	}
}

func (a *App) saveConfig() {
	data, _ := json.MarshalIndent(a.config, "", "  ")
	_ = os.WriteFile(a.cfgPath, data, 0644)
}

// GetDocRoots returns all configured documentation roots.
func (a *App) GetDocRoots() []DocRoot {
	return a.config.DocRoots
}

// AddDocRoot adds a directory as a documentation root with an optional display name.
// If name is empty, the directory's base name is used.
func (a *App) AddDocRoot(path string, name string) {
	for _, r := range a.config.DocRoots {
		if r.Path == path {
			return
		}
	}
	if name == "" {
		name = filepath.Base(path)
	}
	a.config.DocRoots = append(a.config.DocRoots, DocRoot{
		Path: path,
		Name: name,
	})
	a.saveConfig()
}

// RemoveDocRoot removes a documentation root by path.
func (a *App) RemoveDocRoot(path string) {
	filtered := a.config.DocRoots[:0]
	for _, r := range a.config.DocRoots {
		if r.Path != path {
			filtered = append(filtered, r)
		}
	}
	a.config.DocRoots = filtered
	a.saveConfig()
}

// GetFileTree returns the markdown file tree for a root directory.
func (a *App) GetFileTree(rootPath string) []FileNode {
	nodes, _ := scanDirectory(rootPath)
	return nodes
}

func scanDirectory(dir string) ([]FileNode, error) {
	entries, err := os.ReadDir(dir)
	if err != nil {
		return nil, err
	}

	var dirs, files []os.DirEntry
	for _, e := range entries {
		name := e.Name()
		if strings.HasPrefix(name, ".") || name == "node_modules" {
			continue
		}
		if e.IsDir() {
			dirs = append(dirs, e)
		} else if strings.HasSuffix(strings.ToLower(name), ".md") {
			files = append(files, e)
		}
	}

	sort.Slice(dirs, func(i, j int) bool {
		return strings.ToLower(dirs[i].Name()) < strings.ToLower(dirs[j].Name())
	})
	sort.Slice(files, func(i, j int) bool {
		return strings.ToLower(files[i].Name()) < strings.ToLower(files[j].Name())
	})

	var nodes []FileNode
	for _, e := range dirs {
		fullPath := filepath.Join(dir, e.Name())
		children, _ := scanDirectory(fullPath)
		if len(children) > 0 {
			nodes = append(nodes, FileNode{
				Name:        e.Name(),
				Path:        fullPath,
				IsDirectory: true,
				Children:    children,
			})
		}
	}
	for _, e := range files {
		nodes = append(nodes, FileNode{
			Name: e.Name(),
			Path: filepath.Join(dir, e.Name()),
		})
	}

	return nodes, nil
}

// ReadFile reads a file and returns its content as a string.
func (a *App) ReadFile(path string) (string, error) {
	data, err := os.ReadFile(path)
	if err != nil {
		return "", err
	}
	return string(data), nil
}

// OpenDirectoryDialog opens a native directory picker and returns the chosen path.
func (a *App) OpenDirectoryDialog() string {
	path, _ := wailsruntime.OpenDirectoryDialog(a.ctx, wailsruntime.OpenDialogOptions{
		Title: "Select Documentation Root",
	})
	return path
}
