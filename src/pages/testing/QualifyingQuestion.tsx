import {
  type QualifyingAnswer,
  type QualifyingQuestion,
} from '@/entities/olympiad/qualifying'
import type { MatchingPair, QuestionType } from '@/entities/question-bank/types'
import { Select } from '@/shared/ui/select/Select'
import { TextField } from '@/shared/ui/text-field/TextField'

import styles from './TestingPage.module.css'

const instructions: Record<QuestionType, string> = {
  single_choice: 'Выберите один правильный ответ.',
  multiple_choice:
    'Выберите все правильные ответы. Правильным может быть один или несколько вариантов.',
  matching: 'Выберите соответствующий вариант для каждого пункта.',
  sequence: 'Расположите пункты в правильном порядке.',
  short_answer: 'Введите ответ. При проверке учитываются регистр и пробелы.',
}

export function QuestionCard({
  question,
  value,
  disabled,
  missing,
  onChange,
}: {
  question: QualifyingQuestion
  value: QualifyingAnswer
  disabled: boolean
  missing: boolean
  onChange: (value: QualifyingAnswer) => void
}) {
  const { number, kind, options, prompt } = question
  const indices = Array.isArray(value) ? value : []
  const matching = kind === 'matching'
  const choices = matching
    ? (options as MatchingPair[]).map((pair) => pair.right)
    : (options as string[])

  return (
    <fieldset
      id={`question-${number}`}
      className={`${styles.question} ${missing ? styles.missing : ''}`}
      disabled={disabled}
    >
      <legend className={styles.visuallyHidden}>Задание {number}</legend>
      <p className={styles.questionNumber} aria-hidden="true">
        Задание {number}
      </p>
      <h2 className={styles.prompt}>{prompt}</h2>
      <p className={styles.instruction}>{instructions[kind]}</p>
      {missing && <p className={styles.missingLabel}>Заполните это задание.</p>}
      <div className={styles.responses}>
        {kind === 'short_answer' ? (
          <TextField
            label="Ваш ответ"
            value={typeof value === 'string' ? value : ''}
            maxLength={2000}
            onChange={(event) => onChange(event.target.value)}
          />
        ) : matching || kind === 'sequence' ? (
          <div className={styles.pairs}>
            {choices.map((_, index) => (
              <Select
                key={index}
                label={
                  matching
                    ? (options[index] as MatchingPair).left
                    : `Позиция ${index + 1}`
                }
                placeholder="Выберите вариант"
                value={String(indices[index] || '')}
                options={choices.map((label, choice) => ({
                  label,
                  value: String(choice + 1),
                }))}
                onChange={(event) => {
                  const selected = Number(event.target.value)
                  onChange(
                    choices.map((_, row) =>
                      row === index
                        ? selected
                        : indices[row] === selected
                          ? 0
                          : (indices[row] ?? 0),
                    ),
                  )
                }}
              />
            ))}
          </div>
        ) : (
          choices.map((label, index) => {
            const option = index + 1
            return (
              <label className={styles.option} key={option}>
                <input
                  type={kind === 'single_choice' ? 'radio' : 'checkbox'}
                  name={`answer-${number}`}
                  checked={indices.includes(option)}
                  onChange={(event) =>
                    onChange(
                      kind === 'single_choice'
                        ? [option]
                        : event.target.checked
                          ? [...indices, option]
                          : indices.filter((item) => item !== option),
                    )
                  }
                />
                <span>{label}</span>
              </label>
            )
          })
        )}
      </div>
    </fieldset>
  )
}
