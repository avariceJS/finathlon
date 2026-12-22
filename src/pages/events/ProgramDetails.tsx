import type { Program } from '@/entities/program'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { Container } from '@/shared/ui/container/Container'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'

import styles from './ProgramDetails.module.css'

export function ProgramDetails({ program }: { program: Program }) {
  return (
    <>
      <PageHeader
        eyebrow="Мероприятия"
        title={program.title}
        description={program.summary}
        actions={
          <Button to="/events" variant="secondary">
            Все мероприятия
          </Button>
        }
      />
      <Container>
        <Card className={styles.card}>
          {program.description && program.description !== program.summary && (
            <p>{program.description}</p>
          )}
          {program.highlights.length > 0 && (
            <ul>
              {program.highlights.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
          {program.slug === 'meetup' && (
            <div className={styles.photos}>
              <img
                src="/materials/meetup-team.jpg"
                alt="Участники одной из команд Финатлон MeetUp"
              />
              <img
                src="/materials/meetup-group.jpg"
                alt="Участники встречи MeetUp в актовом зале"
              />
            </div>
          )}
          <div className={styles.links}>
            {program.slug === 'olympiad' && (
              <>
                <Button to="/how-to-participate">Как участвовать</Button>
                <Button to="/preparation" variant="secondary">
                  Подготовка
                </Button>
                <Button to="/documents" variant="secondary">
                  Документы
                </Button>
                <Button to="/results" variant="secondary">
                  Результаты
                </Button>
              </>
            )}
            {program.slug === 'forum' && (
              <>
                <Button href="https://finatlonforum.ru/">Сайт форума</Button>
                <Button to="/news/forum-results-2026" variant="secondary">
                  Итоги IX форума
                </Button>
              </>
            )}
            {program.slug === 'meetup' && (
              <Button to="/news/finatlon-meetup-2026">Итоги MeetUp 2026</Button>
            )}
            {program.slug === 'quiz' && (
              <Button to="/preparation">Материалы для подготовки</Button>
            )}
            <Button to="/news" variant="secondary">
              Новости проекта
            </Button>
          </div>
        </Card>
      </Container>
    </>
  )
}
