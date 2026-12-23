import { publicTextAllowed } from './public-content'
import type { Olympiad } from '@/entities/olympiad'

export const season = {
  label: 'Сезон 2026/27',
  grades: '6–11 классы',
  deadline: '21 января 2027 года',
  hero: {
    title: '«Финатлон» для старшеклассников',
    subtitle:
      'Решайте задачи, связанные с финансами и технологиями. Участие бесплатное, отбор проходит онлайн. Начните с выбора одного или двух профилей.',
  },
  about: {
    title: 'Об олимпиаде',
    paragraphs: [
      'На «Финатлоне» школьники учатся принимать финансовые решения и работать с данными. Например, сравнивают условия вкладов, распознают мошеннические схемы и составляют алгоритмы.',
      'Задания различаются по сложности для трёх групп — 6–7, 8–9 и 10–11 классов. Перед отбором можно потренироваться на демо-тесте своего уровня.',
    ],
  },
}

export const profiles = [
  {
    key: 'finance',
    title: 'Финансовая грамотность',
    description:
      'Сравните условия кредитов, рассчитайте налог и разберитесь, как защитить свои права при покупке.',
  },
  {
    key: 'informatics',
    title: 'Информатика и финтех',
    description:
      'Найдите закономерности в данных и составьте алгоритм, который поможет решить финансовую задачу.',
  },
]

export const support =
  'Организатор — Национальный институт финансовых рынков и управления. Олимпиаду поддерживают Минфин России, Банк России и Минобрнауки России.'

export function allowedOnHome(text: string) {
  return (
    publicTextAllowed(text) &&
    !/фонд|викторин|форум|образовательная экосистема/i.test(text)
  )
}

export function homeCopy(hero: typeof season.hero, about: typeof season.about) {
  const validHero =
    /финатлон/i.test(hero.title) &&
    /старшеклассник/i.test(hero.title) &&
    hero.subtitle.trim() &&
    allowedOnHome(hero.title + ' ' + hero.subtitle)
  const validAbout =
    /олимпиад/i.test(about.title) &&
    about.paragraphs.some((p) => p.trim()) &&
    allowedOnHome([about.title, ...about.paragraphs].join(' '))
  return {
    hero: validHero ? hero : season.hero,
    about: validAbout ? about : season.about,
  }
}

export function getSeasonProfile(
  item: Pick<Olympiad, 'season' | 'year' | 'title' | 'profileTitle'>,
) {
  const match = item.season?.match(/2026[–—/\-\s]+(?:20)?27/)
  if (!match && (item.season?.trim() || String(item.year)) !== '2026')
    return undefined

  const name = (item.profileTitle?.trim() || item.title).toLowerCase()
  if (
    name.includes('информатик') ||
    name.includes('финтех') ||
    name.includes('цифровые финансовые технологии')
  )
    return 'informatics'
  if (
    name.includes('финансовая грамотность') ||
    name.includes('финансовой грамотности')
  )
    return 'finance'
  return undefined
}
