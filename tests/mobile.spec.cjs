const { test, expect } = require('@playwright/test')

const title = 'Финансовая олимпиада: подготовка, участие и возможности для школьников'
const documentSections = [
  { id: 'olympiad', title: 'Олимпиада', slug: 'olympiad', parent_id: null },
  { id: 'season', title: 'Текущий сезон', slug: 'season', parent_id: 'olympiad' },
  { id: 'profile', title: 'Первый профиль', slug: 'profile', parent_id: 'season' },
]
const fixture = {
  news: [{ id: '1', slug: 'test-news', title, summary: 'Материалы для участников.', content: 'Новости олимпиады.', cover_url: '/banner.jpg', author_name: 'Финатлон', published_at: '2026-09-01T00:00:00Z', is_published: true }],
  programs: [{ id: '1', slug: 'test-program', title, summary: 'Участие в олимпиаде.', description: 'Описание.', highlights: ['Для школьников'], cta_label: 'Участвовать', cta_href: '/events', sort_order: 1, is_published: true }],
  partners: [{ id: '1', name: 'Организатор олимпиады', description: 'Поддержка участников.', logo_url: '/logoreg.png', website_url: null, kind: 'partner', sort_order: 1, is_published: true }],
  documents: [
    { id: '1', title: 'Положение об олимпиаде', description: 'Правила участия.', category: 'general', file_url: '/banner.jpg', sort_order: 1, is_published: true },
    { id: '2', title: 'Регламент первого профиля', section_id: 'profile', file_url: 'https://example.com/regulation.pdf', sort_order: 1, is_published: true },
  ],
  document_sections: documentSections,
  stats: [{ id: '1', metric_key: 'participants', value_text: '70 000+', label: 'участников', sort_order: 1, is_published: true }],
  timeline_events: [{ id: '1', title: 'Регистрация участников', date_label: 'Сентябрь', event_year: 2026, accent: 'blue', sort_order: 1, is_published: true }],
  faqs: [{ id: '1', question: 'Как принять участие?', answer: 'Зарегистрируйтесь.', sort_order: 1, is_published: true }],
}

test.beforeEach(async ({ page }) => {
  await page.route('https://example.supabase.co/**', async (route) => {
    const name = new URL(route.request().url()).pathname.split('/').pop()
    const rows = fixture[name] || []
    const single = route.request().headers().accept?.includes('application/vnd.pgrst.object')
    await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(single ? rows[0] || null : rows) })
  })
})

for (const width of [320, 390, 768]) {
  test(`public pages fit ${width}px with content`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 700 })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    for (const path of ['/', '/news', '/news/test-news', '/events', '/partners', '/documents', '/privacy', '/terms']) {
      await page.goto(path)
      await expect(page.locator('footer')).toBeVisible()
      if (path === '/' || path === '/news') await expect(page.getByText(title).first()).toBeVisible()
      const brokenImages = await page.locator('img').evaluateAll(images => images.filter(image => image.complete && image.naturalWidth === 0).map(image => image.src))
      expect(brokenImages, path).toEqual([])
      expect(await page.evaluate(() => document.documentElement.scrollWidth), path).toBeLessThanOrEqual(width + 1)
      expect(errors, path).toEqual([])
      if (path === '/' && width === 390) await page.screenshot({ path: testInfo.outputPath('homepage.png'), fullPage: true })
    }
  })
}

test('short screen menu scrolls and its links work', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 240 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Меню' }).click()
  const link = page.getByRole('navigation', { name: 'Мобильная навигация' }).getByRole('link', { name: 'Документы' })
  await link.scrollIntoViewIfNeeded()
  await link.click()
  await expect(page).toHaveURL(/\/documents$/)
})

test('the mobile documents menu opens nested sections and preserves older cards', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 600 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Меню' }).click()
  const navigation = page.getByRole('navigation', { name: 'Мобильная навигация' })
  await navigation.getByRole('button', { name: 'Разделы документов' }).click()
  await navigation.getByRole('link', { name: 'Первый профиль' }).click()

  await expect(page).toHaveURL('/documents#profile')
  for (const section of documentSections) {
    await expect(page.getByRole('button', { name: section.title, exact: true })).toHaveAttribute('aria-expanded', 'true')
  }
  const regulation = page.getByRole('article').filter({ hasText: 'Регламент первого профиля' })
  await expect(regulation.getByRole('link', { name: 'Открыть' })).toHaveAttribute('href', 'https://example.com/regulation.pdf')
  await expect(page.getByRole('heading', { name: 'Положение об олимпиаде' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321)
})

test('sign-in fits on a phone and opens the olympiad registration page', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-22T10:00:00Z'))
  await page.setViewportSize({ width: 320, height: 400 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Войти', exact: true }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('Логин или email').fill('test@example.com')
  expect(await dialog.locator('input').first().evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeGreaterThanOrEqual(16)
  await dialog.getByRole('tab', { name: 'Регистрация' }).click()
  await expect(page).toHaveURL('/registration')
  await expect(dialog).toHaveCount(0)
  await expect(page.getByRole('link', {name:'Финансовая грамотность'})).toHaveAttribute('href','https://olimp-test.ru/olimpiada2026-2027/registration')
  await expect(page.getByRole('link', {name:'Информатика и финтех'})).toHaveAttribute('href','https://olimp-test.ru/olimpiada2026-2027_2/registration')
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
})

test('only sections with usable files appear in the menu and the catalogue', async ({ page }) => {
  await page.route('https://example.supabase.co/rest/v1/document_sections*', route =>
    route.fulfill({ json: [...documentSections, { id: 'empty', title: 'Пустая папка', slug: 'empty', parent_id: 'season' }] }))
  await page.route('https://example.supabase.co/rest/v1/documents*', route =>
    route.fulfill({ json: [...fixture.documents,
      { id: '3', section_id: 'empty', title: 'Нет вложения', file_url: null },
      { id: '4', title: 'Нет адреса', file_url: '   ' },
      { id: '5', title: 'Загруженный файл', category: 'general', file_path: 'file.pdf' },
    ] }))
  await page.goto('/documents#profile')
  await expect(page.getByText('Регламент первого профиля')).toBeVisible()
  await expect(page.getByText('Загруженный файл')).toBeVisible()
  await expect(page.getByText(/Пустая папка|Нет вложения|Нет адреса|Файл скоро/)).toHaveCount(0)
  await page.getByRole('button', { name: 'Разделы документов' }).click()
  await expect(page.getByRole('link', { name: 'Первый профиль' })).toBeVisible()
  await expect(page.getByText('Пустая папка')).toHaveCount(0)
})

test('program links have distinct details and a route back to the catalogue', async ({ page }) => {
  await page.route('https://example.supabase.co/rest/v1/programs*', route =>
    route.fulfill({ json: ['olympiad', 'forum'].map(slug => ({
      ...fixture.programs[0], id: slug, title: slug, slug, cta_href: '/events/' + slug,
    })) }))
  await page.goto('/events')
  await page.locator('a[href="/events/olympiad"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('olympiad')
  await page.getByRole('link', { name: 'Все мероприятия' }).click()
  await page.locator('a[href="/events/forum"]').click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('forum')
  await page.goto('/events/unknown')
  await expect(page.getByText('Мероприятие не найдено')).toBeVisible()
})

test('news removes a repeated lead and makes a Rutube address clickable', async ({ page }) => {
  const url = 'https://rutube.ru/video/abc/'
  const article = { ...fixture.news[0], content: fixture.news[0].summary + '\n\nСмотреть видео на Rutube: ' + url }
  await page.route('https://example.supabase.co/rest/v1/news*', route =>
    route.fulfill({ json: [article] }))
  await page.goto('/news/test-news')
  await expect(page.getByText(article.summary)).toHaveCount(1)
  await expect(page.getByRole('link', { name: 'Смотреть на Rutube' })).toHaveAttribute('href', url)
})

for (const width of [320, 390, 768, 1440]) {
  test('public resources are reachable through the footer at ' + width + 'px', async ({ page }) => {
    await page.setViewportSize({ width, height: 844 })
    await page.goto('/')
    for (const [path, heading] of [
      ['/how-to-participate', 'Как участвовать в олимпиаде'],
      ['/preparation', 'Подготовка к олимпиаде'],
      ['/results', 'Результаты олимпиады'],
      ['/about', 'О проекте'],
    ]) {
      await page.locator('footer a[href="' + path + '"]').click()
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(heading)
      await expect(page.getByRole('heading', { level: 1 })).toBeInViewport()
      await expect(page.locator('main a').first()).toBeVisible()
      await expect(page.locator('footer a[href="/documents"]')).toHaveCount(1)
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    }
  })
}
