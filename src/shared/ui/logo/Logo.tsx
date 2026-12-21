import { Link } from 'react-router'

import styles from './Logo.module.css'

type LogoProps = {
  to?: string
  className?: string
  olympiadOn?: 'light' | 'dark'
}

export function Logo({ to = '/', className, olympiadOn }: LogoProps) {
  if (olympiadOn) {
    return (
      <Link
        to={to}
        className={`${styles.logo} ${className ?? ''}`}
        aria-label="Олимпиада «Финатлон» — главная страница"
      >
        <img
          className={styles.olympiadImage}
          src={`${import.meta.env.BASE_URL}finatlon-olympiad-${olympiadOn}-bg.svg`}
          alt=""
          width={174}
          height={48}
        />
      </Link>
    )
  }

  return (
    <Link to={to} className={`${styles.logo} ${className ?? ''}`} aria-label="Финатлон">
      <span className={styles.mark}>
        <span className={styles.markRed} />
        <span className={styles.markBlue} />
      </span>
      <span className={styles.text}>Финатлон</span>
    </Link>
  )
}
