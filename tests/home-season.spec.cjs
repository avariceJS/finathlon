const { test, expect } = require('@playwright/test')

const demoProfiles = ['finance', 'informatics']
const grades = ['6-7', '8-9', '10-11']

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-01-21T20:59:59Z'))
  await page.route('https://example.supabase.co/**', async route => {
    const table = new URL(route.request().url()).pathname.split('/').pop()
    const rows = {
      site_settings: [
        { key: 'hero', value: { title: 'Платформа викторин', subtitle: 'Старый текст' } },
        { key: 'about', value: { title: 'О фонде', paragraphs: ['Льготы при поступлении'] } },
      ],
      olympiads: ['Финансовая грамотность','Информатика и финтех'].map((title,i)=>({
        id: 'profile-'+i,title, season: '2026/27',is_published:true, status:'published',registration_open:true,
      })),
      news: [
        { id: '1', slug: 'test', title: 'Итоги этапа', is_published: true },
        { id: '2', slug: 'old', title: 'БВИ и дополнительные баллы', is_published: true },
      ],
    }
    await route.fulfill({ json: rows[table] || [] })
  })
})

for (const width of [320, 390, 768, 1440]) {
  test('Главная сезона при ширине ' + width, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 })
    await page.goto('/')
    await expect(page.getByText('Итоги этапа')).toBeVisible()
    await expect(page.locator('h1')).toHaveText('«Финатлон» для старшеклассников')
    await expect(page.locator('body')).not.toContainText(/льгот|фонд|БВИ|дополнительные баллы|РСОШ|викторин/i)
    await expect(page.locator('#season-profiles a')).toHaveCount(2)
    for (const i of [0,1]) {
      await expect(page.locator('#season-profiles a').nth(i)).toHaveAttribute(
        'href', '/registration?profile=profile-' + i,
      )
    }
    for (const label of await page.locator('#season-profiles a span').all()) {
      await expect(label).toHaveCSS('color', 'rgb(255, 255, 255)')
    }
    await expect(page.locator('#demo-test select')).toHaveCount(2)
    await page.locator('header img').evaluate(img => img.decode())
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width)
    await page.screenshot({ fullPage: true, path: testInfo.outputPath('home-' + width + '.png') })
    await page.locator('a[href="#season-guide"]').click()
    await expect(page.locator('#season-guide h2')).toBeInViewport()
    await page.locator('#home-partners a').click()
    await expect(page).toHaveURL(/\/partners$/)
  })
}

for (const profile of demoProfiles) {
  for (const group of grades) {
    test('Демо ' + profile + ' ' + group, async ({ page }) => {
      await page.goto('/')
      await page.locator('#demo-test select[name="profile"]').selectOption(profile)
      await page.locator('#demo-test select[name="grades"]').selectOption(group)
      await page.locator('#demo-test button[type="submit"]').click()
      await expect(page).toHaveURL('/demo-test?profile=' + profile + '&grades=' + group)
    })
  }
}

test('Registration errors never send a participant to another site', async ({ page }) => {
  await page.route('**/rest/v1/olympiads*', route => route.fulfill({ status: 400, json: { message: 'unavailable' } }))
  await page.goto('/')
  await expect(page.locator('#season-profiles [role="alert"]')).toBeVisible()
  await expect(page.locator('#season-profiles a')).toHaveCount(0)
  await page.goto('/registration')
  await expect(page.getByText('Не удалось загрузить профили олимпиады')).toBeVisible()
  await expect(page.locator('a[href*="olimp-test.ru"]')).toHaveCount(0)
})

test('Empty profiles after midnight Moscow time do not reopen external registration', async ({ page }) => {
  await page.route('**/rest/v1/olympiads*', route=>route.fulfill({json:[]}))
  await page.clock.setFixedTime(new Date('2027-01-21T21:00:00Z'))
  await page.goto('/')
  await expect(page.getByText('Регистрация по этому профилю пока недоступна.')).toHaveCount(2)
  await expect(page.locator('#season-profiles a')).toHaveCount(0)
  await page.goto('/registration')
  await expect(page.getByText('Сейчас нет открытой регистрации')).toBeVisible()
})

test('A published closed profile never falls back to an external form', async ({ page }) => {
  await page.route('**/rest/v1/olympiads*', route => route.fulfill({ json: [{
    id: 'finance', title: 'Финансовая грамотность', season: '2026/27',
    status: 'published', is_published: true, registration_open: false,
  }] }))
  await page.goto('/')
  await expect(page.getByText('Регистрация завершена.')).toBeVisible()
  await expect(page.locator('#season-profiles a')).toHaveCount(0)
  await page.goto('/registration')
  await expect(page.getByText('Сейчас нет открытой регистрации')).toBeVisible()
})
