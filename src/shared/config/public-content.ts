// The public UI may receive legacy CMS copy. Keep originals available to editors.
export function publicTextAllowed(...fields: (string | null | undefined)[]) {
  const normalized = fields
    .join(' ')
    .normalize('NFKC')
    .toLowerCase()
    .replace(/ё/g, 'е')
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;|&#160;/g, ' ')
  if (/(^|[^а-я])б[. ]?в[. ]?и([^а-я]|$)/.test(normalized)) return false
  const clean = normalized.replace(/[\s\p{P}\u200b-\u200d]+/gu, '')
  return !/льгот|без(?:вступительн[а-я]+)?(?:испытаний|экзаменов|егэ)|(?:доп|дополнительн[а-я]*|бонусн[а-я]*|100|сто)балл|переч(?:ень|н[яюеи]|нем)олимпиад|(?:преимуществ|особ[а-я]*прав)[а-я]{0,20}(?:поступлен|прием)/.test(
    clean,
  )
}
