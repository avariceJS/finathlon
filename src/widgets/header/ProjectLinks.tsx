import { Link } from 'react-router'
import { useEffect, useRef } from 'react'
import { projectLinks, projectMenus } from '@/shared/config/olympiad-links'
import styles from './Header.module.css'

export function ProjectLinks({ onNavigate }: { onNavigate: () => void }) {
  const panel = useRef<HTMLDivElement>(null)

  function navigate() {
    panel.current?.querySelector('details[open]')?.removeAttribute('open')
    onNavigate()
  }

  useEffect(() => {
    function closeOutside(event: Event) {
      const target = event.target
      if (!(target instanceof Node)) return
      panel.current?.querySelectorAll('details[open]').forEach((item) => {
        if (!item.contains(target)) item.removeAttribute('open')
      })
    }
    document.addEventListener('click', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('click', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [])

  return (
    <div
      className={styles.projectLinks}
      ref={panel}
      onKeyDown={(event) => {
        if (event.key !== 'Escape') return
        const current = panel.current?.querySelector('details[open]')
        current?.removeAttribute('open')
        current?.querySelector('summary')?.focus()
      }}
    >
      {projectMenus.map(({ title, links }) => (
        <details key={title}>
          <summary>{title}</summary>
          <div className={styles.dropdownMenu}>
            {links.map(([label, href]) => (
              <Link key={href} to={href} onClick={navigate}>
                {label}
              </Link>
            ))}
          </div>
        </details>
      ))}
      {projectLinks.map(([label, href]) => (
        <Link key={href} to={href} onClick={navigate}>
          {label}
        </Link>
      ))}
    </div>
  )
}
