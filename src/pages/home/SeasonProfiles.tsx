import type { Olympiad } from '@/entities/olympiad'
import { getRegistrationState } from '@/entities/olympiad/registration'
import {
  externalRegistrationOpen,
  allowedOnHome,
  getSeasonProfile,
  profiles,
} from '@/shared/config/home-season'
import { sanitizeRichText } from '@/shared/lib/richText'
import { Button } from '@/shared/ui/button/Button'
import { Container } from '@/shared/ui/container/Container'

import styles from './SeasonProfiles.module.css'

export function SeasonProfiles({
  olympiads,
  isLoading,
}: {
  olympiads: Olympiad[] | null
  isLoading: boolean
}) {
  const published = (olympiads ?? []).filter(
    (item) => item.isPublished && item.status === 'published',
  )

  const external = olympiads?.length === 0 && externalRegistrationOpen()

  return (
    <Container>
      <section
        id="season-profiles"
        className={styles.block}
        aria-labelledby="season-profiles-heading"
      >
        <h2 id="season-profiles-heading">Профили олимпиады</h2>
        {external && (
          <p>
            Анкеты и личный кабинет участника находятся на сайте олимпиады
            olimp-test.ru.
          </p>
        )}
        {!isLoading && !olympiads && (
          <p role="alert">Не удалось загрузить профили. Обновите страницу.</p>
        )}
        <div className={styles.grid}>
          {profiles.map(({ key, title, description, registration }) => {
            const matches = published.filter(
              (item) => getSeasonProfile(item) === key,
            )
            const item =
              matches.find((entry) => getRegistrationState(entry) === 'open') ??
              matches[0]
            const state = item && getRegistrationState(item)
            const details =
              item?.richContent && allowedOnHome(item.richContent)
                ? sanitizeRichText(item.richContent)
                : ''
            return (
              <article className={styles.card} key={key}>
                <h3>{title}</h3>
                <p>{description}</p>
                {details && (
                  <details className={styles.profileDetails}>
                    <summary>Подробнее об олимпиаде</summary>
                    <div dangerouslySetInnerHTML={{ __html: details }} />
                  </details>
                )}
                {!external && state !== 'open' ? (
                  <>
                    <Button disabled>Зарегистрироваться</Button>
                    {!isLoading && olympiads && (
                      <p>
                        {state === 'upcoming'
                          ? 'Регистрация ещё не открылась.'
                          : state === 'closed' || !externalRegistrationOpen()
                            ? 'Регистрация завершена.'
                            : 'Регистрация по этому профилю пока недоступна.'}
                      </p>
                    )}
                  </>
                ) : (
                  <Button
                    {...(item
                      ? {
                          to: `/registration?profile=${encodeURIComponent(item.id)}`,
                        }
                      : { href: registration })}
                    aria-label={`Зарегистрироваться — ${title}`}
                  >
                    Зарегистрироваться
                  </Button>
                )}
              </article>
            )
          })}
        </div>
      </section>
    </Container>
  )
}
