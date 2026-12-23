import { publicTextAllowed } from '@/shared/config/public-content'
import type { Program } from '@/entities/program'
import { Button } from '@/shared/ui/button/Button'
import { Card } from '@/shared/ui/card/Card'
import { Container } from '@/shared/ui/container/Container'
import { PageHeader } from '@/shared/ui/page-header/PageHeader'

import styles from './ProgramDetails.module.css'

export function ProgramDetails({ program }: { program: Program }) {
  const allowed = (text: string) =>
    publicTextAllowed(text) && !/викторин|форум/i.test(text)
  const highlights = program.highlights.filter(allowed)
  return (
    <>
      <PageHeader
        eyebrow="Мероприятия"
        title={
          allowed(program.title)
            ? program.title
            : program.slug === 'olympiad'
              ? 'Олимпиада'
              : 'Финатлон MeetUp'
        }
        description={allowed(program.summary) ? program.summary : undefined}
        actions={
          <Button to="/events" variant="secondary">
            Все мероприятия
          </Button>
        }
      />
      <Container>
        <Card className={styles.card}>
          {program.description &&
            allowed(program.description) &&
            program.description !== program.summary && (
              <p>{program.description}</p>
            )}
          {highlights.length > 0 && (
            <ul>
              {highlights.map((point) => (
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
            {program.slug === 'meetup' && (
              <Button to="/news/finatlon-meetup-2026">Итоги MeetUp 2026</Button>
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
