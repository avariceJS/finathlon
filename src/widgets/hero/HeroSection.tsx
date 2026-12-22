import { Link } from 'react-router'
import { Container } from '@/shared/ui/container/Container'
import { season } from '@/shared/config/home-season'
import type { HeroSetting } from '@/shared/api'
import styles from './HeroSection.module.css'

export function HeroSection({ hero }: { hero: HeroSetting }) {
  return (
    <section className={styles.hero}>
      <Container className={styles.inner}>
        <div>
          <p className={styles.eyebrow}>
            Всероссийская олимпиада · {season.grades}
          </p>
          <h1 className={styles.title}>
            {hero.title.replace(
              'для старшеклассников',
              'для\u00a0старшеклассников',
            )}
          </h1>
          <p className={styles.subtitle}>{hero.subtitle}</p>
          <div className={styles.actions}>
            <a href="#season-guide">Как участвовать ↓</a>
            <a href="#demo-test">Демо-тест</a>
          </div>
        </div>
        <aside className={styles.calendar}>
          <span>{season.label}</span>
          <strong>{season.deadline}</strong>
          <p>Последний день регистрации и отборочного тура</p>
          <Link to="/documents">Документы сезона →</Link>
        </aside>
      </Container>
    </section>
  )
}
