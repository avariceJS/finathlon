import { FaqSection } from '@/widgets/faq'
import { OlympiadsSection } from '@/widgets/olympiads'
import { DEFAULT_CONTACTS_SETTING } from '@/shared/api/site-settings'
import { Link } from 'react-router'
import {
  allowedOnHome,
  support,
  homeCopy,
  getSeasonProfile,
} from '@/shared/config/home-season'
import { Footer } from '@/widgets/footer'
import { Header } from '@/widgets/header'
import { HeroSection } from '@/widgets/hero'
import { SeasonGuide } from './SeasonGuide'
import { SeasonProfiles } from './SeasonProfiles'
import { DemoStartSection } from '@/pages/demo-test/DemoStartSection'
import { Container } from '@/shared/ui/container/Container'
import { PageLayout } from '@/shared/ui/page-layout/PageLayout'
import { Spinner } from '@/shared/ui/spinner/Spinner'
import { useHomeData } from './useHomeData'
import styles from './SeasonProfiles.module.css'

export function HomePage() {
  const { data, isLoading, error } = useHomeData()
  const { hero, about } = homeCopy(data.hero, data.about)
  const contacts =
    data.contacts.email === 'finatlon@fin.ru'
      ? DEFAULT_CONTACTS_SETTING
      : data.contacts
  const faqs = data.faqs.filter(
    (item) =>
      item.isPublished && allowedOnHome(item.question + ' ' + item.answer),
  )
  const olympiads = (data.olympiads ?? []).filter(
    (item) =>
      !getSeasonProfile(item) &&
      allowedOnHome(
        [
          item.title,
          item.profileTitle,
          item.description,
          item.season,
          item.richContent,
        ].join(' '),
      ),
  )
  const news = data.news
    .filter((item) => item.isPublished && allowedOnHome(item.title))
    .slice(0, 3)

  return (
    <PageLayout
      header={<Header />}
      footer={<Footer contacts={contacts} />}
      contentClassName={styles.main}
    >
      <HeroSection hero={hero} />
      <SeasonProfiles olympiads={data.olympiads} isLoading={isLoading} />
      <div className={styles.practice}>
        <DemoStartSection />
      </div>
      <SeasonGuide />
      <Container>
        <section className={styles.partners} id="home-partners">
          <div>
            <h2>Организаторы и партнёры</h2>
            <p>{support}</p>
          </div>
          <Link to="/partners">Все организаторы и партнёры →</Link>
        </section>
        <section className={styles.block}>
          <h2>{about.title}</h2>
          {about.paragraphs.map((text, index) => (
            <p key={index}>{text}</p>
          ))}
        </section>
        {(isLoading || error || news.length > 0) && (
          <section className={styles.block}>
            <div className={styles.row}>
              <h2>Новости</h2>
              <Link to="/news">Все новости →</Link>
            </div>
            {isLoading && <Spinner label="Загружаем новости..." />}
            {error && (
              <p role="status">
                Не удалось загрузить часть данных. Обновите страницу позднее.
              </p>
            )}
            {news.map((item) => (
              <Link
                key={item.id}
                className={styles.story}
                to={`/news/${item.slug}`}
              >
                {item.title}
              </Link>
            ))}
          </section>
        )}
      </Container>
      <OlympiadsSection olympiads={olympiads} />
      {faqs.length > 0 && <FaqSection items={faqs} />}
    </PageLayout>
  )
}
