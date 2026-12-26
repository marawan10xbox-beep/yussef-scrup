import { test, expect } from '@playwright/test'
import sharp from 'sharp'
for (const lang of ['ar', 'en'])
  test(lang + ' wordmark and navigation stay stable through a search interaction', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto('/' + lang)
    await page.evaluate(() => document.fonts.ready)
    const header = page.locator('header').first()
    const capture = async () =>
      sharp(await header.screenshot({ animations: 'disabled' }))
        .removeAlpha()
        .raw()
        .toBuffer()
    // Compare the same keyboard focus state on both sides of the interaction.
    const search = header.getByRole('button', { name: lang === 'ar' ? 'بحث' : 'Search', exact: true })
    await page.keyboard.press('Tab')
    await search.focus()
    await expect(search).toBeFocused()
    const before = await capture()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('searchbox')).toBeFocused()
    await page.keyboard.press('Escape')
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(search).toBeFocused()
    const after = await capture()
    expect(after.length).toBe(before.length)
    expect(
      before.reduce((n, v, i) => n + Number(Math.abs(v - after[i]) > 12), 0) / before.length,
    ).toBeLessThan(0.015)
  })
