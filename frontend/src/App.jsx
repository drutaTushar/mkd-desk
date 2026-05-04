import { useState, useEffect, useCallback } from 'react'
import Sidebar from './components/Sidebar'
import MarkdownViewer from './components/MarkdownViewer'
import { GetDocRoots, ReadFile } from '../wailsjs/go/main/App'
import './App.css'

function computeBreadcrumb(docRoots, filePath) {
  if (!filePath) return null
  for (const root of docRoots) {
    if (filePath === root.path || filePath.startsWith(root.path + '/')) {
      const relative = filePath.slice(root.path.length + 1)  // e.g. "api/auth.md"
      const parts = relative.split('/').filter(Boolean)
      return { rootName: root.name, parts }
    }
  }
  return null
}

export default function App() {
  const [docRoots, setDocRoots] = useState([])
  const [selectedFile, setSelectedFile] = useState(null)
  const [fileContent, setFileContent] = useState(null)
  const [baseDir, setBaseDir] = useState('')
  const [sidebarVisible, setSidebarVisible] = useState(true)

  useEffect(() => {
    GetDocRoots().then(roots => setDocRoots(roots || []))
  }, [])

  const toggleSidebar = useCallback(() => setSidebarVisible(v => !v), [])

  useEffect(() => {
    function onKey(e) {
      if ((e.ctrlKey || e.metaKey) && e.key === 'b') {
        e.preventDefault()
        toggleSidebar()
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [toggleSidebar])

  async function handleFileSelect(filePath) {
    try {
      const content = await ReadFile(filePath)
      setSelectedFile(filePath)
      setFileContent(content)
      const lastSlash = filePath.lastIndexOf('/')
      setBaseDir(lastSlash > 0 ? filePath.substring(0, lastSlash) : '')
    } catch (err) {
      console.error('Failed to read file:', err)
    }
  }

  const breadcrumb = computeBreadcrumb(docRoots, selectedFile)

  return (
    <div className="app">
      {sidebarVisible && (
        <Sidebar
          docRoots={docRoots}
          onDocRootsChange={setDocRoots}
          onFileSelect={handleFileSelect}
          selectedFile={selectedFile}
          onToggle={toggleSidebar}
        />
      )}
      <main className="app-content">
        {!sidebarVisible && (
          <button className="sidebar-reveal-btn" onClick={toggleSidebar} title="Show sidebar (Ctrl+B)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <line x1="9" y1="3" x2="9" y2="21"/>
            </svg>
          </button>
        )}
        {fileContent !== null ? (
          <MarkdownViewer
            content={fileContent}
            baseDir={baseDir}
            breadcrumb={breadcrumb}
            onFileSelect={handleFileSelect}
          />
        ) : (
          <div className="welcome">
            <div className="welcome-inner">
              <svg className="welcome-icon" width="56" height="56" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10 9 9 9 8 9"/>
              </svg>
              <h2>MKD Desk</h2>
              <p>Add a documentation folder from the sidebar to get started.</p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
