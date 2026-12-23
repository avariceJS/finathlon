import { useEffect, useState } from 'react'
import { useParams } from 'react-router'

import type { Program } from '@/entities/program'
import { SeasonCatalogue } from './SeasonCatalogue'
import {
  programsApi,
  siteSettingsApi,
  type ContactsSetting,
} from '@/shared/api'
import { DEFAULT_CONTACTS_SETTING } from '@/shared/api/site-settings'
import { Alert } from '@/shared/ui/alert/Alert'
import { Button } from '@/shared/ui/button/Button'
import { Container } from '@/shared/ui/container/Container'
import { EmptyState } from '@/shared/ui/empty-state/EmptyState'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { PageLayout } from '@/shared/ui/page-layout/PageLayout'
import { Spinner } from '@/shared/ui/spinner/Spinner'
import { Footer } from '@/widgets/footer'
import { Header } from '@/widgets/header'

import { ProgramDetails } from './ProgramDetails'

export function EventsPage() {
  const { slug } = useParams()
  const [programs, setPrograms] = useState<Program[]>([])
  const [contacts, setContacts] = useState<ContactsSetting>(
    DEFAULT_CONTACTS_SETTING,
  )
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    Promise.all([
      programsApi.listPrograms(),
      siteSettingsApi.fetchSiteSettings(),
    ])
      .then(([programsRes, settingsRes]) => {
        if (cancelled) return
        setPrograms(programsRes.data ?? [])
        if (settingsRes.data) setContacts(settingsRes.data.contacts)
        setError(programsRes.error ?? null)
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
  }, [])

  const program = programs.find(
    (item) =>
      item.slug === slug &&
      item.isPublished &&
      ['olympiad', 'meetup'].includes(item.slug),
  )

  return (
    <PageLayout header={<Header />} footer={<Footer contacts={contacts} />}>
      {!slug && (
        <PageHeader
          eyebrow="Мероприятия"
          title="Олимпиады по годам"
          description="Текущий сезон и результаты олимпиад прошлых лет."
        />
      )}

      {slug && error && (
        <Container>
          <Alert variant="error" title="Ошибка загрузки">
            {error}
          </Alert>
        </Container>
      )}

      {!slug ? (
        <SeasonCatalogue />
      ) : isLoading ? (
        <Container>
          <Spinner label="Загружаем мероприятия..." />
        </Container>
      ) : error ? null : program ? (
        <ProgramDetails program={program} />
      ) : (
        <Container>
          <EmptyState
            title="Мероприятие не найдено"
            actions={<Button to="/events">Все мероприятия</Button>}
          />
        </Container>
      )}
    </PageLayout>
  )
}
