import { Link } from 'react-router'
import { Container } from '@/shared/ui/container/Container'
import { season } from '@/shared/config/home-season'
import styles from './SeasonProfiles.module.css'

export function SeasonGuide() {
  return (
    <Container>
      <section id="season-guide" className={styles.block}>
        <h2>Как участвовать</h2>
        <ol className={styles.steps}>
          <li>
            <h3>Выберите профиль</h3>
            <p>Заполните отдельную анкету для каждого выбранного профиля.</p>
            <a href="#season-profiles">К анкетам ↑</a>
          </li>
          <li>
            <h3>Пройдите отбор</h3>
            <p>
              Зарегистрируйтесь и решите задания онлайн до {season.deadline}{' '}
              включительно.
            </p>
          </li>
          <li>
            <h3>Узнайте результат</h3>
            <p>
              Проверьте результаты отбора. Финал пройдёт очно в региональных
              центрах.
            </p>
            <Link to="/results">Результаты →</Link>
          </li>
        </ol>
      </section>
    </Container>
  )
}
