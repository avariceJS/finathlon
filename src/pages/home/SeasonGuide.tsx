import { Link } from 'react-router'
import { Container } from '@/shared/ui/container/Container'
import { season } from '@/shared/config/home-season'
import styles from './SeasonProfiles.module.css'

export function SeasonGuide() {
  return (
    <Container>
      <section
        id="season-guide"
        className={[styles.block, styles.guide].join(' ')}
      >
        <h2>Как участвовать</h2>
        <ol className={styles.steps}>
          <li>
            <h3>Выберите профиль</h3>
            <p>
              Можно выбрать один профиль или зарегистрироваться сразу на оба.
            </p>
            <a href="#season-profiles">К профилям</a>
          </li>
          <li>
            <h3>Заполните анкету и пройдите отбор</h3>
            <p>
              Когда регистрация открыта, подайте заявку на сайте. Сразу после
              отправки анкеты пройдите онлайн-тест до {season.deadline}{' '}
              включительно.
            </p>
          </li>
          <li>
            <h3>Дождитесь окончания отборочного этапа</h3>
            <p>
              После отбора организаторы объявят проходной балл, опубликуют
              результаты и сообщат даты и адреса площадок финала.
            </p>
            <Link to="/how-to-participate">Памятка участника</Link>
          </li>
        </ol>
      </section>
    </Container>
  )
}
