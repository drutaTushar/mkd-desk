import { useState, useRef, useEffect } from 'react'
import FileTree from './FileTree'
import { AddDocRoot, RemoveDocRoot, GetDocRoots, OpenDirectoryDialog } from '../../wailsjs/go/main/App'
import './Sidebar.css'

const MIN_WIDTH = 160
const MAX_WIDTH = 600

export default function Sidebar({ docRoots, onDocRootsChange, onFileSelect, selectedFile, onToggle }) {
  const [width, setWidth] = useState(() => {
    const saved = localStorage.getItem('mkd-sidebar-width')
    return saved ? Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, parseInt(saved, 10))) : 260
  })
  const [expandedRoots, setExpandedRoots] = useState({})
  const [pendingAdd, setPendingAdd] = useState(null)
  const nameInputRef = useRef(null)
  const dragging = useRef(false)
  const dragStart = useRef({ x: 0, width: 0 })

  // Persist width to localStorage
  useEffect(() => {
    localStorage.setItem('mkd-sidebar-width', String(width))
  }, [width])

  // Document-level drag listeners — set up once
  useEffect(() => {
    function onMouseMove(e) {
      if (!dragging.current) return
      const delta = e.clientX - dragStart.current.x
      setWidth(Math.max(MIN_WIDTH, Math.min(MAX_WIDTH, dragStart.current.width + delta)))
    }
    function onMouseUp() {
      if (!dragging.current) return
      dragging.current = false
      document.body.style.userSelect = ''
      document.body.style.cursor = ''
    }
    document.addEventListener('mousemove', onMouseMove)
    document.addEventListener('mouseup', onMouseUp)
    return () => {
      document.removeEventListener('mousemove', onMouseMove)
      document.removeEventListener('mouseup', onMouseUp)
    }
  }, [])

  function onDragHandleMouseDown(e) {
    e.preventDefault()
    dragging.current = true
    dragStart.current = { x: e.clientX, width }
    document.body.style.userSelect = 'none'
    document.body.style.cursor = 'col-resize'
  }

  useEffect(() => {
    if (pendingAdd) nameInputRef.current?.focus()
  }, [pendingAdd])

  async function handlePickFolder() {
    const path = await OpenDirectoryDialog()
    if (!path) return
    const basename = path.split('/').filter(Boolean).pop() || path
    setPendingAdd({ path, name: basename })
  }

  async function handleConfirmAdd(e) {
    e.preventDefault()
    if (!pendingAdd) return
    const name = pendingAdd.name.trim() || pendingAdd.path.split('/').filter(Boolean).pop()
    await AddDocRoot(pendingAdd.path, name)
    const updated = await GetDocRoots()
    onDocRootsChange(updated || [])
    setExpandedRoots(prev => ({ ...prev, [pendingAdd.path]: true }))
    setPendingAdd(null)
  }

  function handleCancelAdd() {
    setPendingAdd(null)
  }

  async function handleRemoveRoot(e, path) {
    e.stopPropagation()
    await RemoveDocRoot(path)
    const updated = await GetDocRoots()
    onDocRootsChange(updated || [])
  }

  function toggleRoot(path) {
    setExpandedRoots(prev => ({ ...prev, [path]: !prev[path] }))
  }

  return (
    <aside className="sidebar" style={{ width, minWidth: width, maxWidth: width }}>
      <div className="sidebar-header">
        <span className="sidebar-title">MKD Desk</span>
        <div className="sidebar-header-actions">
          <button className="icon-btn" onClick={handlePickFolder} title="Add documentation folder">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
          </button>
          <button className="icon-btn" onClick={onToggle} title="Hide sidebar (Ctrl+B)">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <rect x="3" y="3" width="18" height="18" rx="2"/>
              <line x1="9" y1="3" x2="9" y2="21"/>
            </svg>
          </button>
        </div>
      </div>

      {pendingAdd && (
        <form className="add-name-form" onSubmit={handleConfirmAdd}>
          <div className="add-name-path" title={pendingAdd.path}>
            {pendingAdd.path}
          </div>
          <input
            ref={nameInputRef}
            className="add-name-input"
            type="text"
            placeholder="Display name"
            value={pendingAdd.name}
            onChange={e => setPendingAdd(p => ({ ...p, name: e.target.value }))}
            onKeyDown={e => e.key === 'Escape' && handleCancelAdd()}
          />
          <div className="add-name-actions">
            <button type="button" className="cancel-btn" onClick={handleCancelAdd}>Cancel</button>
            <button type="submit" className="confirm-btn">Add</button>
          </div>
        </form>
      )}

      <div className="sidebar-body">
        {docRoots.length === 0 && !pendingAdd ? (
          <div className="sidebar-empty">
            <p>No folders added yet.</p>
            <button className="add-first-btn" onClick={handlePickFolder}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                <line x1="12" y1="5" x2="12" y2="19"/>
                <line x1="5" y1="12" x2="19" y2="12"/>
              </svg>
              Add Folder
            </button>
          </div>
        ) : (
          docRoots.map(root => (
            <div key={root.path} className="root-section">
              <div
                className={`root-header ${expandedRoots[root.path] ? 'expanded' : ''}`}
                onClick={() => toggleRoot(root.path)}
              >
                <svg
                  className={`chevron ${expandedRoots[root.path] ? 'open' : ''}`}
                  width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
                >
                  <polyline points="9 18 15 12 9 6"/>
                </svg>
                <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" className="folder-icon">
                  <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
                </svg>
                <span className="root-name" title={root.path}>{root.name}</span>
                <button
                  className="remove-btn"
                  onClick={(e) => handleRemoveRoot(e, root.path)}
                  title="Remove folder"
                >
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18"/>
                    <line x1="6" y1="6" x2="18" y2="18"/>
                  </svg>
                </button>
              </div>

              {expandedRoots[root.path] && (
                <FileTree
                  rootPath={root.path}
                  onFileSelect={onFileSelect}
                  selectedFile={selectedFile}
                />
              )}
            </div>
          ))
        )}
      </div>

      {/* Drag handle on the right edge */}
      <div className="resize-handle" onMouseDown={onDragHandleMouseDown} />
    </aside>
  )
}
