import { test, expect } from '@playwright/test'
for (const lang of ['ar', 'en'])
  test('compact navigation and credit ' + lang, async ({ page }) => {
    for (const width of [360, 1440]) {
      await page.setViewportSize({ width, height: 820 })
      await page.goto('/' + lang)
      await expect(page.locator('.show .stage')).toHaveCount(1)
      await expect(page.locator('.show .pager, .show .photo-hero')).toHaveCount(0)
      await expect(page.locator('[data-mascot] img[src="/mascot.webp"]')).toBeVisible()
      await expect(page.locator('[data-mascot] canvas')).toHaveCount(0)
      const footer = page.getByRole('contentinfo')
      await expect(footer).toContainText('created by eng. marwan elhusseiny')
      await page.evaluate(() => document.fonts.ready)
      expect(await footer.evaluate((e) => e.getBoundingClientRect().height)).toBeLessThan(
        width < 500 ? 255 : 210,
      )
      if (width < 500) {
        await footer.locator('summary').first().click()
        await expect(footer.locator('details a').first()).toBeVisible()
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
      await page.goto('http://localhost:3001/' + lang)
      await expect(page.getByText('created by eng. marwan elhusseiny')).toBeVisible()
      const password = page.locator('input[autocomplete=current-password]')
      await page.getByTestId('reveal').click()
      await expect(password).toHaveAttribute('type', 'text')
      await page.getByTestId('reveal').click()
      await expect(password).toHaveAttribute('type', 'password')
    }
  })
