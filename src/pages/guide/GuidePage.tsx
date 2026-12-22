import { useEffect, useState, type PropsWithChildren } from 'react'
import { Link } from 'react-router'

import { DEFAULT_CONTACTS_SETTING, siteSettingsApi } from '@/shared/api'
import { Card } from '@/shared/ui/card/Card'
import { Container } from '@/shared/ui/container/Container'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { PageLayout } from '@/shared/ui/page-layout/PageLayout'
import { Footer } from '@/widgets/footer'
import { Header } from '@/widgets/header'

import styles from './GuidePage.module.css'

type GuideProps = PropsWithChildren<{ title: string; description: string }>

function Guide({ title, description, children }: GuideProps) {
  const [contacts, setContacts] = useState(DEFAULT_CONTACTS_SETTING)
  useEffect(() => {
    void siteSettingsApi
      .fetchSiteSettings()
      .then(({ data }) => {
        if (data) setContacts(data.contacts)
      })
      .catch(() => setContacts(DEFAULT_CONTACTS_SETTING))
  }, [])
  return (
    <PageLayout header={<Header />} footer={<Footer contacts={contacts} />}>
      <PageHeader
        eyebrow="Финатлон для старшеклассников"
        title={title}
        description={description}
      />
      <Container>
        <div className={styles.grid}>{children}</div>
      </Container>
    </PageLayout>
  )
}

function Topic({ title, children }: PropsWithChildren<{ title: string }>) {
  return (
    <Card as="section" className={styles.topic}>
      <h2>{title}</h2>
      {children}
    </Card>
  )
}

const uploads = 'https://fin-olimp.ru/wp-content/uploads/'
const materials = 'https://fin-olimp.ru/o-proekte/materials/'
const archive = 'https://fin-olimp.ru/results/'

export function ParticipationPage() {
  return (
    <Guide
      title="Как участвовать в олимпиаде"
      description="Участие бесплатное. К олимпиаде приглашаются школьники 6–11 классов и студенты СПО."
    >
      <Topic title="1. Выберите профиль">
        <p>
          Финансовая грамотность охватывает личный бюджет, экономику и защиту
          прав потребителей. На информатике и финтехе вы будете анализировать
          данные и решать финансовые задачи с помощью алгоритмов.
        </p>
        <Link to="/preparation">Программы и задания по профилям</Link>
      </Topic>
      <Topic title="2. Заполните анкету">
        <p>
          Можно участвовать в обоих профилях. Когда запись открыта, подайте
          отдельную заявку на каждый профиль. Проверьте адрес электронной почты
          и сохраните данные для входа.
        </p>
        <Link to="/registration">Проверить доступность регистрации</Link>
      </Topic>
      <Topic title="3. Пройдите отбор онлайн">
        <p>
          Откройте личный кабинет на том сайте, где заполняли анкету. Проверьте
          выбранный профиль и сроки этапа.
        </p>
        <Link to="/account/olympiads">Мои профили на этом сайте</Link>
        <a href="https://olimp-test.ru/">Кабинет на olimp-test.ru</a>
      </Topic>
      <Topic title="4. Уточните место финала">
        <p>
          Заключительный этап проходит очно в региональных центрах. Если
          получили приглашение, сверьте дату и адрес своей площадки.
        </p>
        <Link to="/documents#olympiad-2026-2027">Документы сезона 2026/27</Link>
        <Link to="/results">Результаты прошлых сезонов</Link>
      </Topic>
    </Guide>
  )
}

export function PreparationPage() {
  return (
    <Guide
      title="Подготовка к олимпиаде"
      description="Начните с программы своего профиля на 2026/27 учебный год. Затем выберите уровень по классу и попробуйте задания прошлых лет."
    >
      <Topic title="Финансовая грамотность">
        <p>
          Планирование бюджета, налоги, страхование, инвестиции и права
          потребителей финансовых услуг.
        </p>
        <a href={uploads + 'prog22_1.pdf'}>Программа профиля 1 · PDF</a>
        <a href={uploads + 'literatura2026_1.pdf'}>
          Литература по финансовой грамотности · PDF
        </a>
      </Topic>
      <Topic title="Информатика и финтех">
        <p>
          Финансовая математика, статистика, программирование и
          исследовательские проекты с данными.
        </p>
        <a href={uploads + 'prog22_2.pdf'}>Программа профиля 2 · PDF</a>
        <a href={uploads + 'literatura_2026_2.pdf'}>
          Литература по информатике · PDF
        </a>
      </Topic>
      <Topic title="Задания прошлых лет">
        <a href={materials + 'otbor21/'}>2025/26 · Отборочный этап</a>
        <a href={materials + 'final21/'}>2025/26 · Заключительный этап</a>
        <a href={uploads + 'criteria21.pdf'}>
          2025/26 · Оценивание заданий · PDF
        </a>
        <a href={materials + 'otbor20/'}>2024/25 · Отборочный этап</a>
        <a href={materials + 'zadaniya-finala-20-j-olimpiady/'}>
          2024/25 · Финал
        </a>
        <a href={materials}>Полный архив учебных материалов</a>
      </Topic>
      <Topic title="Видеолекции и статьи">
        <a href="https://fin-olimp.ru/o-proekte/videolektsii/ustanovochnye-lektsii/">
          Установочные лекции
        </a>
        <a href="https://fin-olimp.ru/o-proekte/videolektsii/lektsii-po-podgotovke-k-olimpiade/">
          Разбор подготовки к олимпиаде
        </a>
        <a href="https://fin-olimp.ru/o-proekte/videolektsii/lektsii-po-provedeniyu-olimpiady/">
          Как проходит олимпиада
        </a>
        <a
          href={
            materials +
            'dopolnitelnye-materialy/inflyatsiya-ofitsialnaya-i-lichnaya/'
          }
        >
          Официальная и личная инфляция
        </a>
        <a
          href={
            materials +
            'dopolnitelnye-materialy/klyuchevaya-stavka-tsb-rf-dlya-chego-nuzhna-pochemu-menyaetsya-i-na-chto-vliyaet/'
          }
        >
          Как работает ключевая ставка
        </a>
        <a href={materials + 'dopolnitelnye-materialy/'}>
          Все дополнительные материалы
        </a>
      </Topic>
      <Topic title="Материалы Минфина России">
        <a href="https://finuch.ru/">
          Электронный учебник по финансовой грамотности
        </a>
        <a href="https://моифинансы.рф/materials/internet-kurs-osnovy-finansovoj-gramotnosti-v-srede-yaklass/">
          Курс «Основы финансовой грамотности»
        </a>
        <a href="https://моифинансы.рф/estafeta/moi-pervye-dengi/">
          Мои первые деньги
        </a>
      </Topic>
      <Topic title="Что дальше">
        <a href="https://fin-olimp.ru/proforientatsiya/">
          Предметы и направления подготовки в вузах
        </a>
        <Link to="/how-to-participate">Памятка участника</Link>
        <Link to="/documents">Документы олимпиады</Link>
      </Topic>
    </Guide>
  )
}

const seasons = [
  ['2025/26', uploads + 'victori21.pdf', uploads + 'prizer21.pdf'],
  ['2024/25', archive + 'win20/', archive + 'prize20/'],
  ['2023/24', archive + 'win19/', archive + 'prize19/'],
  ['2022/23', archive + 'win18/', archive + 'prize18/'],
  ['2021/22', archive + 'win17/', archive + 'prize17/'],
  ['2020/21', archive + 'win16/', archive + 'prize16/'],
  ['2019/20', archive + 'win15/', archive + 'prize15/'],
  ['2018/19', uploads + 'win_prize_2018-1019.pdf', null],
  ['2017/18', archive + 'win13/', archive + 'prize13/'],
] as const

export function ResultsPage() {
  return (
    <Guide
      title="Результаты олимпиады"
      description="Выберите учебный год. Официальные списки победителей и призёров открываются на сайте олимпиады."
    >
      <Topic title="Дипломы и критерии">
        <a href={archive + 'diploms_2025-2026/'}>Дипломы за 2025/26 год</a>
        <a href={uploads + 'stat21.pdf'}>
          Статистика участия за 2025/26 год · PDF
        </a>
        <Link to="/documents#criteria-archive">Критерии прошлых сезонов</Link>
      </Topic>
      {seasons.map(([year, winners, prize]) => (
        <Topic key={year} title={year}>
          <div className={styles.row}>
            <a href={winners}>
              {prize ? 'Победители' : 'Победители и призёры'}
              {winners.endsWith('.pdf') && ' · PDF'}
            </a>
            {prize && (
              <a href={prize}>Призёры{prize.endsWith('.pdf') && ' · PDF'}</a>
            )}
          </div>
        </Topic>
      ))}
    </Guide>
  )
}

export function AboutPage() {
  return (
    <Guide
      title="О проекте"
      description="«Финатлон» объединяет школьников, студентов и наставников. На олимпиаде участники решают практические задачи, на форуме и MeetUp представляют исследования и командные проекты."
    >
      <Topic title="История и география">
        <p>
          В 2004 году Институт фондового рынка и управления начал проект
          «Финансовый рынок детям». В его основе была всероссийская викторина
          для старшеклассников. В 2010 году она стала олимпиадой.
        </p>
        <p>
          Отбор проходит онлайн, финал принимают региональные площадки по всей
          России.
        </p>
        <a href={uploads + 'organizatory_v_regionah.pdf'}>
          Организаторы в регионах · PDF
        </a>
        <img
          src="/materials/history.jpg"
          alt="Участники олимпиады решают задания в аудитории"
        />
      </Topic>
      <Topic title="Развитие проекта">
        <p>
          «Молодёжная финансовая инициатива» объединяет олимпиаду, волонтёрское
          движение и знакомство с профессиями финансового рынка.
        </p>
        <a href={uploads + '2017/01/volonterstvo.pdf'}>
          Волонтёрское движение · PDF
        </a>
        <a href={uploads + '2017/01/vvedenie_v_prof.pdf'}>
          Введение в профессию · PDF
        </a>
        <Link to="/events/meetup">Проектная работа на MeetUp</Link>
        <Link to="/news/bashkortostan-2025">
          Репортаж с финала в Башкортостане
        </Link>
        <a href="https://fin-olimp.ru/o-proekte/smi-o-nas/">
          Архив публикаций в СМИ
        </a>
      </Topic>
      <Topic title="Отзывы и благодарности">
        <blockquote>
          «Участвую с детьми не первый год и каждый раз удивляюсь чему-то
          новому».
        </blockquote>
        <p>Из отзывов о финале олимпиады</p>
        <a href="https://www.fin-olimp.ru/wp-content/uploads/pgniu.pdf">
          Благодарность Пермского университета · PDF
        </a>
        <a href="https://www.fin-olimp.ru/wp-content/uploads/mou32saransk.pdf">
          Благодарность школы № 32 Саранска · PDF
        </a>
      </Topic>
      <Topic title="Партнёрам и спонсорам">
        <p>
          Организации могут поддержать региональные встречи и награждение
          финалистов. Чтобы обсудить формат участия, свяжитесь с командой
          олимпиады.
        </p>
        <Link to="/partners">Организаторы, партнёры и совет</Link>
        <a href="mailto:olimpiada@ifru.ru">olimpiada@ifru.ru</a>
        <a href="https://fin-olimp.ru/rekvizity/">Реквизиты «ФинПотребСоюза»</a>
      </Topic>
    </Guide>
  )
}
