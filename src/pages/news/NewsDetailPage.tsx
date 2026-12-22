import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router'

import type { NewsArticle } from '@/entities/news'
import { newsApi, siteSettingsApi, type ContactsSetting } from '@/shared/api'
import { DEFAULT_CONTACTS_SETTING } from '@/shared/api/site-settings'
import { formatDate } from '@/shared/lib/format'
import { Alert } from '@/shared/ui/alert/Alert'
import { Button } from '@/shared/ui/button/Button'
import { Container } from '@/shared/ui/container/Container'
import { EmptyState } from '@/shared/ui/empty-state/EmptyState'
import { PageLayout } from '@/shared/ui/page-layout/PageLayout'
import { Spinner } from '@/shared/ui/spinner/Spinner'
import { Footer } from '@/widgets/footer'
import { Header } from '@/widgets/header'

import styles from './NewsDetailPage.module.css'

function NewsParagraph({ text }: { text: string }) {
  const match = text.match(
    /^Смотреть видео на Rutube:\s*(https:\/\/rutube\.ru\/(?:video|play\/embed)\/\S+)$/i,
  )
  if (match)
    return (
      <Button href={match[1]} target="_blank" rel="noopener noreferrer">
        Смотреть на Rutube
      </Button>
    )
  return <p>{text}</p>
}

export function NewsDetailPage() {
  const { slug } = useParams()
  const [article, setArticle] = useState<NewsArticle | null>(null)
  const [contacts, setContacts] = useState<ContactsSetting>(
    DEFAULT_CONTACTS_SETTING,
  )
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!slug) return
    let cancelled = false
    setIsLoading(true)
    setError(null)

    Promise.all([
      newsApi.getNewsBySlug(slug),
      siteSettingsApi.fetchSiteSettings(),
    ])
      .then(([newsRes, settingsRes]) => {
        if (cancelled) return
        setArticle(newsRes.data)
        if (settingsRes.data) setContacts(settingsRes.data.contacts)
        setError(newsRes.error ?? settingsRes.error)
        setIsLoading(false)
      })
      .catch((err) => {
        if (cancelled) return
        setError(err instanceof Error ? err.message : String(err))
        setIsLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [slug])

  return (
    <PageLayout header={<Header />} footer={<Footer contacts={contacts} />}>
      <Container>
        <div className={styles.breadcrumbs}>
          <Link to="/news">← Все новости</Link>
        </div>

        {error ? (
          <Alert variant="error" title="Ошибка">
            {error}
          </Alert>
        ) : null}

        {isLoading ? (
          <Spinner label="Загружаем материал..." />
        ) : !article ? (
          <EmptyState
            title="Новость не найдена"
            description="Возможно, материал ещё не опубликован или ссылка устарела."
            actions={<Button to="/news">К списку новостей</Button>}
          />
        ) : (
          <article className={styles.article}>
            <header className={styles.head}>
              <p className={styles.date}>{formatDate(article.publishedAt)}</p>
              <h1 className={styles.title}>{article.title}</h1>
              {article.summary ? (
                <p className={styles.summary}>{article.summary}</p>
              ) : null}
              {article.authorName ? (
                <p className={styles.author}>Автор: {article.authorName}</p>
              ) : null}
            </header>

            {article.coverUrl ? (
              <img
                key={article.coverUrl}
                src={article.coverUrl}
                onError={(event) => {
                  event.currentTarget.hidden = true
                }}
                alt=""
                className={styles.cover}
              />
            ) : null}

            {article.content ? (
              <div className={styles.body}>
                {article.content
                  .split(/\n\n+/)
                  .map((p) => p.trim())
                  .filter(
                    (p, i) => p && (i !== 0 || p !== article.summary.trim()),
                  )
                  .map((text, index) => (
                    <NewsParagraph key={index} text={text} />
                  ))}
              </div>
            ) : null}
            {article.slug === 'olympiad-results-21' && (
              <Button to="/results">Списки победителей и призёров</Button>
            )}
            {article.slug === 'finatlon-meetup-2026' && (
              <Button to="/events/meetup">О программе MeetUp</Button>
            )}
            {article.slug === 'forum-final-2026' && (
              <Button to="/news/forum-results-2026">Итоги IX форума</Button>
            )}
            {article.slug === 'forum-results-2026' && (
              <Button to="/events/forum">О форуме</Button>
            )}
            {[
              'olympiad-extension-2026',
              'finatlon-otkryvaet-registratsiyu-2026',
            ].includes(article.slug) && (
              <Button to="/how-to-participate">
                Как участвовать в олимпиаде
              </Button>
            )}
          </article>
        )}
      </Container>
    </PageLayout>
  )
}
