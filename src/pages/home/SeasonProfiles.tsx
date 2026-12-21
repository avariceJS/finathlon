import type { Olympiad } from '@/entities/olympiad'
import { getRegistrationState } from '@/entities/olympiad/registration'
import { allowedOnHome, getSeasonProfile, profiles } from '@/shared/config/home-season'
import { sanitizeRichText } from '@/shared/lib/richText'
import { Button } from '@/shared/ui/button/Button'
import { Container } from '@/shared/ui/container/Container'

import styles from './SeasonProfiles.module.css'

export function SeasonProfiles({
  olympiads,
  isLoading,
}: {
  olympiads: Olympiad[]
  isLoading: boolean
}) {
  const published = olympiads.filter(
    (item) => item.isPublished && item.status === 'published',
  )

  return (
    <Container>
      <section
        id="season-profiles"
        className={styles.block}
        aria-labelledby="season-profiles-heading"
      >
        <h2 id="season-profiles-heading">Профили олимпиады</h2>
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
                {isLoading || (state && state !== 'open') ? (
                  <>
                    <Button disabled>Зарегистрироваться</Button>
                    {!isLoading && (
                      <p>
                        {state === 'upcoming'
                          ? 'Регистрация ещё не открылась.'
                          : 'Регистрация завершена.'}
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
