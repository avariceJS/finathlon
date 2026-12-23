import type { AboutSetting } from '@/shared/api/site-settings'
import { season } from '@/shared/config/home-season'
import { resources } from '@/shared/config/olympiad-links'
import { Container } from '@/shared/ui/container/Container'
import styles from './SeasonProfiles.module.css'

const reasons = [
  [
    'Бесплатное участие',
    'Зарегистрироваться и пройти отбор можно онлайн из любого региона.',
  ],
  [
    'Задания для 6–11 классов',
    'Для 6–7, 8–9 и 10–11 классов подготовлены задания разной сложности.',
  ],
  [
    'Два профиля',
    'Выберите «Финансовую грамотность» или «Информатику и финтех». Можно пройти отбор по обоим профилям.',
  ],
]

const facts = [
  ['22-й', 'сезон олимпиады'],
  ['70 000+', 'участников ежегодно'],
  ['6–11', 'классы'],
  ['3', 'ведомства поддерживают проект'],
]

export function AboutSeason({ about }: { about: AboutSetting }) {
  return (
    <Container>
      <section id="about-season" className={styles.block}>
        <h2>{about.title}</h2>
        <div className={styles.facts}>
          {facts.map(([value, description]) => (
            <div key={value}>
              <strong>{value}</strong>
              {description}
            </div>
          ))}
        </div>
        <div className={styles.intro}>
          {about.paragraphs.map((text) => (
            <p key={text}>{text}</p>
          ))}
        </div>
        <h3 className={styles.why}>Почему стоит участвовать в «Финатлоне»</h3>
        <div className={styles.reasons}>
          {reasons.map(([title, text]) => (
            <article key={title}>
              <h4>{title}</h4>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
    </Container>
  )
}

// Сроки из календарного плана XXII сезона. MeetUp проходит после соревнований.
const milestones = [
  [
    '1 сентября 2026 года',
    'Регистрация и отбор',
    'Заполните анкету и пройдите онлайн-тест до ' +
      season.deadline +
      ' включительно.',
  ],
  [
    '25 января 2027 года',
    'Итоги отбора',
    'Узнайте, прошли ли вы в финал по выбранному профилю.',
  ],
  [
    '15 февраля – 10 марта 2027 года',
    'Очный финал',
    'Финалисты решают задачи и разбирают практические ситуации в региональных центрах.',
  ],
  [
    'До 15 апреля 2027 года',
    'Итоги финала',
    'Посмотрите результаты заключительного этапа олимпиады.',
  ],
]

export function SeasonStages() {
  return (
    <section className={styles.block} id="season-stages">
      <div className={styles.stageHeading}>
        <h2>Этапы олимпиады</h2>
        <a href={resources.calendar}>Календарный план (PDF)</a>
      </div>
      <p>
        Для обоих профилей предусмотрены онлайн-отбор и очный финал. Даты на
        сезон 2026/27 предварительные.
      </p>
      <ol className={styles.timeline}>
        {milestones.map(([date, title, text]) => (
          <li key={date}>
            <span>{date}</span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
      <div className={styles.after}>
        <a href={resources.results}>Результаты олимпиады по годам</a>
        <a href={resources.meetup}>Финатлон MeetUp</a>
      </div>
    </section>
  )
}

const topics = [
  {
    title: 'Что вы узнаете',
    text: 'На примерах из жизни вы научитесь планировать покупки и защищать свои права.',
    links: [['Памятка участника', resources.memo]],
  },
  {
    title: 'Финансовая грамотность',
    text: 'Личный бюджет, налоги, вклады и риски. Разберитесь, как сравнивать предложения банков.',
    links: [['Материалы Минфина', resources.ministry]],
  },
  {
    title: 'Информатика и финтех',
    text: 'Как с помощью данных, алгоритмов и программирования решать финансовые задачи.',
    links: [['Дополнительные материалы', resources.practice]],
  },
  {
    title: 'Материалы для подготовки',
    text: 'Потренируйтесь на заданиях прошлых лет и посмотрите разборы сложных тем.',
    links: [
      ['Задания', resources.materials],
      ['Видеолекции', resources.lectures],
    ],
  },
]

export function MoreInformation() {
  return (
    <section className={styles.block} id="more-information">
      <h2>Дополнительная информация</h2>
      <div className={styles.topics}>
        {topics.map(({ title, text, links }) => (
          <article key={title}>
            <h3>{title}</h3>
            <p>{text}</p>
            <div>
              {links.map(([label, url]) => (
                <a key={url} href={url}>
                  {label}
                </a>
              ))}
            </div>
          </article>
        ))}
      </div>
    </section>
  )
}
