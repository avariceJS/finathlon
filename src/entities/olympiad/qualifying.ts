import type { MatchingPair, QuestionType } from '@/entities/question-bank/types'

export type QualifyingAnswer = string | number[] | null

export type QualifyingQuestion = {
  number: number
  kind: QuestionType
  prompt: string
  options: string[] | MatchingPair[]
  answer: QualifyingAnswer
}

export type QualifyingTest = {
  status: 'in_progress'
  deadline: string
  serverTime: string
  questions: QualifyingQuestion[]
}

export type QualifyingResponse =
  | QualifyingTest
  | {
      status: 'completed' | 'closed' | 'unavailable' | 'unregistered' | 'saved'
    }
  | { status: 'missing'; numbers: number[] }

export type QualifyingSummary = {
  registration_id: string
  completed: boolean
  score: number | null
  max_score: number | null
}

export function isAnswered(
  question: QualifyingQuestion,
  answer: QualifyingAnswer,
) {
  if (typeof answer === 'string') return Boolean(answer.trim())
  if (!answer?.length) return false
  if (question.kind === 'matching' || question.kind === 'sequence') {
    return answer.length === question.options.length && answer.every(Boolean)
  }
  return true
}
