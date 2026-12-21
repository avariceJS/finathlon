const { test, expect } = require('@playwright/test')

const demoProfiles = ['finance', 'informatics']
const grades = ['6-7', '8-9', '10-11']

test.beforeEach(async ({ page }) => {
  await page.route('https://example.supabase.co/**', async route => {
    const table = new URL(route.request().url()).pathname.split('/').pop()
    const rows = {
      site_settings: [
        { key: 'hero', value: { title: 'Платформа викторин', subtitle: 'Старый текст' } },
        { key: 'about', value: { title: 'О фонде', paragraphs: ['Льготы при поступлении'] } },
      ],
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
    for (const [i, suffix] of ['', '_2'].entries()) {
      await expect(page.locator('#season-profiles a').nth(i)).toHaveAttribute(
        'href', 'https://olimp-test.ru/olimpiada2026-2027' + suffix + '/registration',
      )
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
