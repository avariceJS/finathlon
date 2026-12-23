import { Link } from 'react-router'
import { seasons } from '@/shared/config/seasons'
import { season } from '@/shared/config/home-season'
import { Container } from '@/shared/ui/container/Container'
import styles from './SeasonCatalogue.module.css'

export function SeasonCatalogue() {
  return (
    <Container>
      <section className={styles.current}>
        <div>
          <span>Текущий сезон</span>
          <h2>XXII олимпиада · 2026/27</h2>
          <p>
            Выберите «Финансовую грамотность», «Информатику и финтех» или оба
            профиля.
          </p>
          <p>Регистрация и онлайн-отбор до {season.deadline} включительно.</p>
          <div className={styles.links}>
            <Link to="/events/olympiad">Об олимпиаде</Link>
            <Link to="/registration">Перейти к регистрации</Link>
          </div>
        </div>
        <img src="/season-v7/poster.webp" alt="" />
      </section>
      <section className={styles.archive}>
        <h2>Прошедшие олимпиады</h2>
        <div className={styles.grid}>
          {seasons.map(([year, winners, prize]) => (
            <article key={year}>
              <h3>{year}</h3>
              <div className={styles.links}>
                <a href={winners}>
                  {prize ? 'Победители' : 'Победители и призёры'}
                </a>
                {prize && <a href={prize}>Призёры</a>}
              </div>
            </article>
          ))}
        </div>
      </section>
    </Container>
  )
}
