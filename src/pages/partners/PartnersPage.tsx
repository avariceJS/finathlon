import { publicTextAllowed } from '@/shared/config/public-content'
import { useEffect, useState } from 'react'

import type { CouncilMember } from '@/entities/council'
import type { Partner } from '@/entities/partner'
import {
  councilApi,
  partnersApi,
  siteSettingsApi,
  type ContactsSetting,
} from '@/shared/api'
import { DEFAULT_CONTACTS_SETTING } from '@/shared/api/site-settings'
import { Alert } from '@/shared/ui/alert/Alert'
import { Container } from '@/shared/ui/container/Container'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'
import { PageLayout } from '@/shared/ui/page-layout/PageLayout'
import { Section } from '@/shared/ui/section/Section'
import { Spinner } from '@/shared/ui/spinner/Spinner'
import { Footer } from '@/widgets/footer'
import { Header } from '@/widgets/header'

import styles from './PartnersPage.module.css'

export function PartnersPage() {
  const [organizers, setOrganizers] = useState<Partner[]>([])
  const [partners, setPartners] = useState<Partner[]>([])
  const [council, setCouncil] = useState<CouncilMember[]>([])
  const [contacts, setContacts] = useState<ContactsSetting>(
    DEFAULT_CONTACTS_SETTING,
  )
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false

    Promise.all([
      partnersApi.listPartners({ kind: 'organizer' }),
      partnersApi.listPartners({ kind: 'partner' }),
      councilApi.listCouncil(),
      siteSettingsApi.fetchSiteSettings(),
    ])
      .then(([organizersRes, partnersRes, councilRes, settingsRes]) => {
        if (cancelled) return
        setOrganizers(
          (organizersRes.data ?? []).filter((item) =>
            publicTextAllowed(item.name, item.description),
          ),
        )
        setPartners(
          (partnersRes.data ?? []).filter((item) =>
            publicTextAllowed(item.name, item.description),
          ),
        )
        setCouncil(
          (councilRes.data ?? []).filter((item) =>
            publicTextAllowed(item.fullName, item.title, item.bio),
          ),
        )
        if (settingsRes.data) setContacts(settingsRes.data.contacts)
        setError(
          organizersRes.error ??
            partnersRes.error ??
            councilRes.error ??
            settingsRes.error,
        )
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

  const isMedia = (item: Partner) =>
    /^информационный партнёр/i.test(item.description)
  const groups = [
    { id: 'organizers', title: 'Организаторы', items: organizers },
    {
      id: 'media',
      title: 'Информационные партнёры',
      items: partners.filter(isMedia),
    },
    {
      id: 'partners',
      title: 'Партнёры',
      items: partners.filter((item) => !isMedia(item)),
    },
  ].filter((group) => group.items.length)
  return (
    <PageLayout header={<Header />} footer={<Footer contacts={contacts} />}>
      <PageHeader
        eyebrow="Партнёры"
        title="Организаторы, партнёры и совет"
        description="Финатлон поддерживают ведущие вузы, банки и медиа. Совет проекта — эксперты с международным опытом."
      />

      <Container>
        {error ? (
          <Alert variant="error" title="Ошибка загрузки">
            {error}
          </Alert>
        ) : null}
      </Container>

      {isLoading ? (
        <Container>
          <Spinner label="Загружаем партнёров..." />
        </Container>
      ) : (
        <>
          <Container>
            <nav aria-label="На странице" className={styles.index}>
              {groups.map((group) => (
                <a key={group.id} href={'#' + group.id}>
                  {group.title}
                </a>
              ))}
              {council.length > 0 && (
                <a href="#council">Попечительский совет</a>
              )}
              <a href="/documents#olympiad-2026-2027">
                Организаторы в регионах
              </a>
            </nav>
          </Container>
          {groups.map((group) => (
            <Section
              key={group.id}
              id={group.id}
              title={group.title}
              className={styles.group}
            >
              <div className={styles.partnersGrid}>
                {group.items.map((item) => (
                  <PartnerCard key={item.id} partner={item} />
                ))}
              </div>
            </Section>
          ))}
          {council.length > 0 && (
            <Section
              id="council"
              className={styles.group}
              title="Попечительский совет"
            >
              <div className={styles.councilGrid}>
                {council.map((member) => (
                  <article key={member.id} className={styles.councilCard}>
                    {member.photoUrl && (
                      <div className={styles.photo}>
                        <img
                          loading="lazy"
                          src={member.photoUrl}
                          alt={member.fullName}
                        />
                      </div>
                    )}
                    <h3 className={styles.councilName}>{member.fullName}</h3>
                    {member.title ? (
                      <p className={styles.councilTitle}>{member.title}</p>
                    ) : null}
                    {member.bio ? (
                      <p className={styles.councilBio}>{member.bio}</p>
                    ) : null}
                  </article>
                ))}
              </div>
            </Section>
          )}
        </>
      )}
    </PageLayout>
  )
}

function PartnerCard({ partner }: { partner: Partner }) {
  const card = (
    <article className={styles.partnerCard}>
      {partner.logoUrl && (
        <div className={styles.partnerLogo}>
          <img loading="lazy" src={partner.logoUrl} alt="" />
        </div>
      )}
      <h3 className={styles.partnerName}>{partner.name}</h3>
      {partner.description ? (
        <p className={styles.partnerDescription}>{partner.description}</p>
      ) : null}
    </article>
  )

  if (partner.websiteUrl) {
    return (
      <a
        href={partner.websiteUrl}
        target="_blank"
        rel="noreferrer"
        className={styles.partnerLink}
      >
        {card}
      </a>
    )
  }
  return card
}
