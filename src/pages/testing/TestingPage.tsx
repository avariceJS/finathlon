import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation, useParams } from 'react-router'

import type { QualifyingResponse } from '@/entities/olympiad/qualifying'
import type { RegistrationOlympiad } from '@/entities/olympiad'
import { olympiadApi, siteSettingsApi } from '@/shared/api'
import { qualifyingTest } from '@/shared/api/olympiad'
import { DEFAULT_CONTACTS_SETTING } from '@/shared/api/site-settings'
import { useAuth } from '@/shared/auth'
import { Alert } from '@/shared/ui/alert/Alert'
import { Button } from '@/shared/ui/button/Button'
import { Container } from '@/shared/ui/container/Container'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { PageLayout } from '@/shared/ui/page-layout/PageLayout'
import { Spinner } from '@/shared/ui/spinner/Spinner'
import { Footer } from '@/widgets/footer'
import { Header } from '@/widgets/header'

import { QualifyingForm } from './QualifyingForm'
import styles from './TestingPage.module.css'

function ProfileTest({
  profileId,
  userId,
}: {
  profileId: string
  userId: string
}) {
  const nextId = useLocation().state?.nextProfileId
  const [nextProfile, setNextProfile] = useState<RegistrationOlympiad | null>(
    null,
  )
  const [profile, setProfile] = useState<RegistrationOlympiad | null>(null)
  const [test, setTest] = useState<QualifyingResponse | null>(null)
  const [error, setError] = useState(false)
  const [retry, setRetry] = useState(0)
  const [contacts, setContacts] = useState(DEFAULT_CONTACTS_SETTING)
  const completionHeading = useRef<HTMLHeadingElement>(null)
  const completed = test?.status === 'completed'
  useEffect(() => {
    if (!completed) return
    window.scrollTo({ top: 0, behavior: 'instant' })
    completionHeading.current?.focus({ preventScroll: true })
  }, [completed])
  const onCompleted = useCallback(() => setTest({ status: 'completed' }), [])

  useEffect(() => {
    let active = true
    olympiadApi.listMyRegistrations(userId).then((res) => {
      if (!active) return
      setNextProfile(
        res.data?.find(
          (item) => item.profileId === nextId && !item.qualifying?.completed,
        )?.profile ?? null,
      )
      setProfile(
        res.data?.find((item) => item.profileId === profileId)?.profile ?? null,
      )
    })
    siteSettingsApi.fetchSiteSettings().then(({ data }) => {
      if (active && data) setContacts(data.contacts)
    })
    return () => {
      active = false
    }
  }, [profileId, userId, nextId])

  useEffect(() => {
    let active = true
    qualifyingTest(profileId, 'open').then(({ data, error }) => {
      if (!active) return
      setError(Boolean(error || !data))
      if (data) setTest(data)
    })
    return () => {
      active = false
    }
  }, [profileId, retry])

  let body
  if (error) {
    body = (
      <div className={styles.stack}>
        <Alert variant="error">Не удалось загрузить тестирование.</Alert>
        <Button
          onClick={() => {
            setError(false)
            setRetry((current) => current + 1)
          }}
        >
          Попробовать ещё раз
        </Button>
      </div>
    )
  } else if (test === null) {
    body = <Spinner label="Загружаем тестирование…" />
  } else if (test.status === 'in_progress') {
    body = (
      <QualifyingForm
        profileId={profileId}
        test={test}
        onCompleted={onCompleted}
      />
    )
  } else if (test.status === 'completed') {
    body = (
      <section className={styles.completion} aria-live="polite">
        <Alert variant="success">
          <h2 ref={completionHeading} tabIndex={-1}>
            Тестирование завершено
          </h2>
          <p>
            Ваши ответы сохранены. Результаты будут доступны в личном кабинете
            после публикации организаторами.
          </p>
        </Alert>
        {nextProfile && (
          <Button to={`/testing/${nextProfile.id}`} size="lg">
            Следующий тест · {nextProfile.profileTitle}
          </Button>
        )}
        <Button
          to="/account/olympiads"
          size="lg"
          variant={nextProfile ? 'secondary' : 'primary'}
        >
          Перейти в личный кабинет
        </Button>
      </section>
    )
  } else if (test.status === 'unregistered') {
    body = (
      <div className={styles.stack}>
        <Alert variant="warning" title="Вы не зарегистрированы на этот профиль">
          Заполните анкету, чтобы зарегистрироваться.
        </Alert>
        <div className={styles.actions}>
          <Button to={`/registration?profile=${profileId}`}>
            Зарегистрироваться
          </Button>
        </div>
      </div>
    )
  } else {
    body = (
      <div className={styles.stack}>
        <Alert
          variant="info"
          title={
            test.status === 'closed'
              ? 'Отборочный этап завершён'
              : 'Тестирование пока недоступно'
          }
        >
          Ваша регистрация сохранена в личном кабинете.
        </Alert>
        <div className={styles.actions}>
          <Button to="/account/olympiads">Перейти в личный кабинет</Button>
        </div>
      </div>
    )
  }

  return (
    <PageLayout header={<Header />} footer={<Footer contacts={contacts} />}>
      <PageHeader
        eyebrow={profile ? 'Отборочное тестирование' : 'Олимпиада'}
        title={profile?.profileTitle ?? 'Отборочное тестирование'}
        description={
          profile ? `${profile.olympiadTitle} · ${profile.season}` : undefined
        }
      />
      <Container className={styles.container}>
        {test?.status === 'in_progress' && !error ? (
          body
        ) : (
          <div className={styles.state}>{body}</div>
        )}
      </Container>
    </PageLayout>
  )
}

export function TestingPage() {
  const { profileId = '' } = useParams()
  const { user } = useAuth()
  if (!user) return null
  return (
    <ProfileTest
      key={`${user.id}/${profileId}`}
      userId={user.id}
      profileId={profileId}
    />
  )
}
