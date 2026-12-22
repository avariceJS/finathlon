import { useEffect, useRef, useState } from 'react'

import {
  isAnswered,
  type QualifyingAnswer,
  type QualifyingTest,
} from '@/entities/olympiad/qualifying'
import { qualifyingTest } from '@/shared/api/olympiad'
import { Alert } from '@/shared/ui/alert/Alert'
import { Button } from '@/shared/ui/button/Button'
import { Modal } from '@/shared/ui/modal/Modal'

import { QuestionCard } from './QualifyingQuestion'
import styles from './TestingPage.module.css'

export function QualifyingForm({
  profileId,
  test,
  onCompleted,
}: {
  profileId: string
  test: QualifyingTest
  onCompleted: () => void
}) {
  const [answers, setAnswers] = useState(() =>
    Object.fromEntries(
      test.questions.map(({ number, answer }) => [number, answer]),
    ),
  )
  const [saving, setSaving] = useState(0)
  const [failed, setFailed] = useState<number[]>([])
  const [missing, setMissing] = useState<number[]>([])
  const [confirming, setConfirming] = useState(false)
  const [finishing, setFinishing] = useState(false)
  const [expired, setExpired] = useState(false)
  const [deadline, setDeadline] = useState(test.deadline)
  const [error, setError] = useState('')
  const queue = useRef(Promise.resolve())
  const revisions = useRef(new Map<number, number>())
  const deadlineAt = useRef(0)
  const answered = test.questions.filter((q) =>
    isAnswered(q, answers[q.number]),
  ).length

  useEffect(() => {
    deadlineAt.current =
      performance.now() +
      Date.parse(test.deadline) -
      Date.parse(test.serverTime)
    let active = true
    let checking = false
    let timer: ReturnType<typeof setTimeout>
    const schedule = () => {
      clearTimeout(timer)
      timer = setTimeout(
        check,
        Math.max(1000, Math.min(30000, deadlineAt.current - performance.now())),
      )
    }
    const check = async () => {
      if (checking) return
      checking = true
      if (performance.now() >= deadlineAt.current) setExpired(true)
      try {
        const { data } = await qualifyingTest(profileId, 'open')
        if (!active) return
        if (data?.status === 'completed') {
          onCompleted()
          return
        }
        if (data?.status === 'in_progress') {
          deadlineAt.current =
            performance.now() +
            Date.parse(data.deadline) -
            Date.parse(data.serverTime)
          setDeadline(data.deadline)
          setExpired(false)
        }
      } catch {
        // Retry on the next deadline check or when the connection returns.
      } finally {
        checking = false
        if (active) schedule()
      }
    }
    schedule()
    window.addEventListener('focus', check)
    window.addEventListener('online', check)
    return () => {
      active = false
      clearTimeout(timer)
      window.removeEventListener('focus', check)
      window.removeEventListener('online', check)
    }
  }, [profileId, onCompleted, test.deadline, test.serverTime])

  function save(number: number, value: QualifyingAnswer) {
    if (expired || finishing) return
    const revision = (revisions.current.get(number) ?? 0) + 1
    revisions.current.set(number, revision)
    setAnswers((previous) => ({ ...previous, [number]: value }))
    setMissing((previous) => previous.filter((item) => item !== number))
    setSaving((count) => count + 1)

    queue.current = queue.current.then(async () => {
      try {
        if (revisions.current.get(number) !== revision) return
        const normalized =
          (typeof value === 'string' && !value.trim()) ||
          (Array.isArray(value) && !value.length)
            ? null
            : value
        const { data, error: saveError } = await qualifyingTest(
          profileId,
          'save',
          { number, value: normalized },
        )
        if (data?.status === 'completed') onCompleted()
        else if (saveError || data?.status !== 'saved')
          throw new Error('answer_not_saved')
        if (revisions.current.get(number) === revision) {
          setFailed((previous) => previous.filter((item) => item !== number))
        }
      } catch {
        if (revisions.current.get(number) === revision) {
          setFailed((previous) =>
            previous.includes(number) ? previous : [...previous, number],
          )
        }
      } finally {
        setSaving((count) => count - 1)
      }
    })
  }

  function showMissing(numbers: number[]) {
    setMissing(numbers)
    setError('Ответьте на все задания. Пропущенные задания выделены.')
    document
      .getElementById(`question-${numbers[0]}`)
      ?.scrollIntoView({ block: 'center' })
  }

  function requestFinish() {
    setError('')
    const unanswered = test.questions
      .filter((q) => !isAnswered(q, answers[q.number]))
      .map((q) => q.number)
    if (unanswered.length) showMissing(unanswered)
    else setConfirming(true)
  }

  async function finish() {
    setConfirming(false)
    setFinishing(true)
    try {
      const { data } = await qualifyingTest(profileId, 'finish')
      if (data?.status === 'completed') onCompleted()
      else if (data?.status === 'missing') showMissing(data.numbers)
      else setError('Не удалось завершить тестирование. Попробуйте ещё раз.')
    } catch {
      setError('Не удалось завершить тестирование. Попробуйте ещё раз.')
    } finally {
      setFinishing(false)
    }
  }

  return (
    <div className={styles.assessment}>
      <aside className={styles.sidebar} aria-label="Прогресс тестирования">
        <div className={styles.progress}>
          <h2>Прогресс</h2>
          <label htmlFor="test-progress">
            Отвечено {answered} из {test.questions.length}
          </label>
          <progress
            id="test-progress"
            value={answered}
            max={test.questions.length}
          />
        </div>
        <nav className={styles.navigation} aria-label="Задания">
          {test.questions.map((question) => {
            const number = question.number
            const status = missing.includes(number)
              ? 'missing'
              : isAnswered(question, answers[number])
                ? 'answered'
                : 'unanswered'
            return (
              <a
                key={number}
                href={`#question-${number}`}
                data-status={status}
                aria-label={`Задание ${number}${status === 'answered' ? ', есть ответ' : status === 'missing' ? ', пропущено' : ''}`}
              >
                {number}
              </a>
            )
          })}
        </nav>
        <div className={styles.testMeta}>
          <p>
            Отбор открыт до{' '}
            <time dateTime={deadline}>
              {new Intl.DateTimeFormat('ru-RU', {
                dateStyle: 'short',
                timeStyle: 'short',
                timeZone: 'Europe/Moscow',
              }).format(new Date(deadline))}{' '}
              МСК
            </time>
          </p>
          <p role="status" data-save-state={failed.length ? 'error' : 'normal'}>
            {saving > 0
              ? 'Сохраняем изменения…'
              : failed.length
                ? 'Есть несохранённые ответы'
                : 'Ответы сохранены'}
          </p>
        </div>
      </aside>

      <div className={styles.questions}>
        {expired && (
          <Alert variant="info">
            Время отбора истекло. Проверяем состояние тестирования.
          </Alert>
        )}
        {test.questions.map((question) => (
          <div className={styles.questionBlock} key={question.number}>
            <QuestionCard
              question={question}
              value={answers[question.number]}
              disabled={expired || finishing || confirming}
              missing={missing.includes(question.number)}
              onChange={(value) => save(question.number, value)}
            />
            {failed.includes(question.number) && (
              <Alert variant="error">
                <p>Ответ на задание {question.number} не сохранён.</p>
                <Button
                  size="sm"
                  variant="secondary"
                  disabled={expired}
                  onClick={() =>
                    save(question.number, answers[question.number])
                  }
                >
                  Повторить сохранение
                </Button>
              </Alert>
            )}
          </div>
        ))}
        {error && <Alert variant="error">{error}</Alert>}
        <div className={styles.finish}>
          <Button
            size="lg"
            disabled={expired || finishing || saving > 0 || failed.length > 0}
            onClick={requestFinish}
          >
            {finishing ? 'Завершаем тестирование…' : 'Завершить тестирование'}
          </Button>
        </div>
      </div>
      <Modal
        className={styles.confirmDialog}
        isOpen={confirming && !expired}
        onClose={() => setConfirming(false)}
      >
        <div className={styles.confirmBody}>
          <div className={styles.confirmText}>
            <h2>Завершить тестирование?</h2>
            <p>
              После отправки изменить ответы или пройти тест повторно будет
              нельзя.
            </p>
          </div>
          <div className={styles.confirmActions}>
            <Button variant="secondary" onClick={() => setConfirming(false)}>
              Вернуться к заданиям
            </Button>
            <Button onClick={finish}>Подтвердить отправку</Button>
          </div>
        </div>
      </Modal>
    </div>
  )
}
