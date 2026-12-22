import type { Olympiad } from '@/entities/olympiad'

export const season = {
  label: 'Сезон 2026/27',
  grades: '6–11 классы',
  deadline: '21 января 2027 года',
  hero: {
    title: '«Финатлон» для старшеклассников',
    subtitle:
      'Решайте задачи о деньгах и технологиях. Участие бесплатное, отбор проходит онлайн. Начните с выбора одного или двух профилей.',
  },
  about: {
    title: 'Об олимпиаде',
    paragraphs: [
      'На «Финатлоне» школьники учатся принимать финансовые решения и работать с данными. Например, сравнивают условия вкладов, распознают мошеннические схемы и составляют алгоритмы.',
      'Задания различаются по сложности для трёх групп — 6–7, 8–9 и 10–11 классов. Перед отбором можно потренироваться на демо-тесте своего уровня.',
    ],
  },
}

// The organiser accepts applications through the last day in Moscow.
export function externalRegistrationOpen() {
  return Date.now() < Date.parse('2027-01-22T00:00:00+03:00')
}

export const profiles = [
  {
    key: 'finance',
    title: 'Финансовая грамотность',
    description:
      'Сравните условия кредитов, рассчитайте налог и разберитесь, как защитить свои права при покупке.',
    registration: 'https://olimp-test.ru/olimpiada2026-2027/registration',
  },
  {
    key: 'informatics',
    title: 'Информатика и финтех',
    description:
      'Найдите закономерности в данных и составьте алгоритм, который поможет решить финансовую задачу.',
    registration: 'https://olimp-test.ru/olimpiada2026-2027_2/registration',
  },
]

export const support =
  'Организатор — Национальный институт финансовых рынков и управления. Олимпиаду поддерживают Минфин России, Банк России и Минобрнауки России.'

// Проверяем только тексты главной. Исходные данные других страниц не меняются.
export function allowedOnHome(text: string) {
  const clean = text
    .normalize('NFKC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/<[^>]*>|&nbsp;|[\s\p{P}\u200b-\u200d]+/gu, '')
  return !/фонд|льгот|бви|рсош|без(?:вступительных)?(?:испытаний|экзаменов|егэ)|(?:доп|дополнительн[а-я]*|бонусн[а-я]*|100|сто)балл|переч[не][а-я]*олимпиад|викторин|образовательнаяэкосистема/.test(
    clean,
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

export function getSeasonProfile(item: Olympiad) {
  const match = item.season?.match(/2026[–—/\-\s]+(?:20)?27/)
  if (!match && (item.season?.trim() || item.year !== 2026)) return undefined

  const name = `${item.profileTitle ?? ''} ${item.title}`.toLowerCase()
  if (name.includes('информатик') || name.includes('финтех'))
    return 'informatics'
  if (
    name.includes('финансовая грамотность') ||
    name.includes('финансовой грамотности')
  )
    return 'finance'
  return undefined
}
