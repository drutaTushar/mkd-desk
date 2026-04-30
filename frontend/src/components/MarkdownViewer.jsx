import { useEffect, useRef, useMemo } from 'react'
import { Marked } from 'marked'
import hljs from 'highlight.js'
import 'highlight.js/styles/github.css'
import './MarkdownViewer.css'

// Parse with default marked — no custom renderer to avoid API compat issues
const markedInstance = new Marked()

function resolveLocalPath(baseDir, src) {
  if (!src || src.startsWith('http://') || src.startsWith('https://') || src.startsWith('data:') || src.startsWith('/_local_')) {
    return src
  }
  const abs = src.startsWith('/') ? src : baseDir + '/' + src
  const parts = abs.split('/').reduce((acc, seg) => {
    if (seg === '..') acc.pop()
    else if (seg !== '.') acc.push(seg)
    return acc
  }, [])
  return '/_local_' + parts.join('/')
}

export default function MarkdownViewer({ content, baseDir, breadcrumb, onFileSelect }) {
  const containerRef = useRef(null)

  const html = useMemo(() => {
    try {
      return markedInstance.parse(content)
    } catch (err) {
      return `<p class="render-error">Render error: ${err.message}</p>`
    }
  }, [content])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    // 1. Syntax-highlight all code blocks
    el.querySelectorAll('pre code').forEach(block => {
      hljs.highlightElement(block)
    })

    // 2. Wrap <pre> in .code-wrapper and inject copy button
    el.querySelectorAll('pre').forEach(pre => {
      if (pre.parentElement?.classList.contains('code-wrapper')) return
      const wrapper = document.createElement('div')
      wrapper.className = 'code-wrapper'
      pre.parentNode.insertBefore(wrapper, pre)
      wrapper.appendChild(pre)

      const btn = document.createElement('button')
      btn.className = 'copy-btn'
      btn.title = 'Copy'
      btn.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect x="9" y="9" width="13" height="13" rx="2"/>
        <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>
      </svg>`
      wrapper.insertBefore(btn, pre)

      btn.onclick = () => {
        const code = pre.querySelector('code')
        navigator.clipboard.writeText(code?.textContent || '').then(() => {
          btn.classList.add('copied')
          setTimeout(() => btn.classList.remove('copied'), 2000)
        })
      }
    })

    // 3. Fix local image paths
    el.querySelectorAll('img').forEach(img => {
      const src = img.getAttribute('src')
      const resolved = resolveLocalPath(baseDir, src)
      if (resolved !== src) img.src = resolved
    })

    // 4. Wrap tables for horizontal scroll
    el.querySelectorAll('table').forEach(table => {
      if (table.closest('.table-wrapper')) return
      const wrapper = document.createElement('div')
      wrapper.className = 'table-wrapper'
      table.parentNode.insertBefore(wrapper, table)
      wrapper.appendChild(table)
    })

    // 5. Add id + anchor link to each heading
    el.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h => {
      const raw = h.textContent || ''
      const id = raw.toLowerCase().trim().replace(/[^\w\s-]/g, '').replace(/\s+/g, '-')
      h.id = id

      if (!h.querySelector('.anchor')) {
        const anchor = document.createElement('a')
        anchor.className = 'anchor'
        anchor.href = '#' + id
        anchor.textContent = '#'
        h.insertBefore(anchor, h.firstChild)
      }
    })

    // 6. Mermaid (CDN script in index.html)
    if (window.mermaid) {
      el.querySelectorAll('pre code.language-mermaid').forEach(async (codeEl, i) => {
        const source = codeEl.textContent || ''
        const wrapper = codeEl.closest('pre')
        if (!wrapper) return
        try {
          window.mermaid.initialize({ startOnLoad: false, theme: 'default', securityLevel: 'loose' })
          const id = `mermaid-${Date.now()}-${i}`
          const { svg } = await window.mermaid.render(id, source)
          const div = document.createElement('div')
          div.className = 'mermaid-block'
          div.innerHTML = svg
          wrapper.parentNode?.replaceChild(div, wrapper.closest('.code-wrapper') || wrapper)
        } catch (_) {
          // leave as code block on error
        }
      })
    }
  }, [html, baseDir])

  function handleClick(e) {
    const link = e.target.closest('a')
    if (!link) return
    const href = link.getAttribute('href')
    if (!href) return

    if (href.startsWith('#')) {
      e.preventDefault()
      const target = document.getElementById(href.slice(1))
      if (target) target.scrollIntoView({ behavior: 'smooth' })
      return
    }

    if (href.startsWith('http://') || href.startsWith('https://')) return

    // Internal markdown link
    e.preventDefault()
    const abs = href.startsWith('/') ? href : baseDir + '/' + href
    const resolved = abs.split('/').reduce((acc, seg) => {
      if (seg === '..') acc.pop()
      else if (seg !== '.') acc.push(seg)
      return acc
    }, []).join('/')
    const final = resolved.startsWith('/') ? resolved : '/' + resolved
    const withExt = final.match(/\.[a-zA-Z]+$/) ? final : final + '.md'
    if (onFileSelect) onFileSelect(withExt)
  }

  return (
    <div className="markdown-viewer">
      {breadcrumb && (
        <nav className="breadcrumb">
          <span className="bc-root">{breadcrumb.rootName}</span>
          {breadcrumb.parts.map((part, i) => {
            const isLast = i === breadcrumb.parts.length - 1
            const label = isLast ? part.replace(/\.md$/i, '') : part
            return (
              <span key={i} className="bc-segment">
                <span className="bc-sep">›</span>
                <span className={isLast ? 'bc-current' : 'bc-part'}>{label}</span>
              </span>
            )
          })}
        </nav>
      )}
      <div
        ref={containerRef}
        className="markdown-body"
        dangerouslySetInnerHTML={{ __html: html }}
        onClick={handleClick}
      />
    </div>
  )
}
