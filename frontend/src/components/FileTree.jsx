import { useState, useEffect } from 'react'
import { GetFileTree } from '../../wailsjs/go/main/App'
import './FileTree.css'

export default function FileTree({ rootPath, onFileSelect, selectedFile }) {
  const [nodes, setNodes] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setLoading(true)
    GetFileTree(rootPath)
      .then(tree => setNodes(tree || []))
      .finally(() => setLoading(false))
  }, [rootPath])

  if (loading) {
    return <div className="tree-loading">Loading...</div>
  }

  if (nodes.length === 0) {
    return <div className="tree-empty">No markdown files found</div>
  }

  return (
    <div className="file-tree">
      <NodeList nodes={nodes} onFileSelect={onFileSelect} selectedFile={selectedFile} depth={0} />
    </div>
  )
}

function NodeList({ nodes, onFileSelect, selectedFile, depth }) {
  return (
    <ul className="node-list">
      {nodes.map(node => (
        <NodeItem
          key={node.path}
          node={node}
          onFileSelect={onFileSelect}
          selectedFile={selectedFile}
          depth={depth}
        />
      ))}
    </ul>
  )
}

function NodeItem({ node, onFileSelect, selectedFile, depth }) {
  const [expanded, setExpanded] = useState(false)
  const indent = depth * 16 + 22

  if (node.isDirectory) {
    return (
      <li className="tree-node tree-dir">
        <div
          className="node-label"
          style={{ paddingLeft: indent }}
          onClick={() => setExpanded(e => !e)}
        >
          <svg
            className={`node-chevron ${expanded ? 'open' : ''}`}
            width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"
          >
            <polyline points="9 18 15 12 9 6"/>
          </svg>
          <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" className="node-icon dir-icon">
            <path d="M10 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V8c0-1.1-.9-2-2-2h-8l-2-2z"/>
          </svg>
          <span className="node-name">{node.name}</span>
        </div>
        {expanded && node.children && node.children.length > 0 && (
          <div className="tree-children" style={{ '--guide-x': (indent + 6 + 5) + 'px' }}>
            <NodeList
              nodes={node.children}
              onFileSelect={onFileSelect}
              selectedFile={selectedFile}
              depth={depth + 1}
            />
          </div>
        )}
      </li>
    )
  }

  const isActive = selectedFile === node.path
  const displayName = node.name.replace(/\.md$/i, '')

  return (
    <li className={`tree-node tree-file ${isActive ? 'active' : ''}`}>
      <div
        className="node-label"
        style={{ paddingLeft: indent + 14 }}
        onClick={() => onFileSelect(node.path)}
        title={node.name}
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="node-icon file-icon">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14 2 14 8 20 8"/>
        </svg>
        <span className="node-name">{displayName}</span>
      </div>
    </li>
  )
}
