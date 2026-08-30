import { expect, test } from '@playwright/test'
import { fakeAgent } from './agent'

// Makes the pictures in the README: PICTURES=1 npm run test:browser -- pictures
test.skip(!process.env.PICTURES, 'only when asked')
test.use({ deviceScaleFactor: 2 })

const SHOTS = [
  ['ranking', 'I work at the Texas Capitol. Which 3-bed home under $650,000 is best for me? Also tell me today’s mortgage rates.', 'light'],
  ['together', 'I work downtown and my partner Sam works at Dell in Round Rock. Which 3-bed home under $650,000 suits us both?', 'dark'],
  ['tour', 'Plan a tour of these, leaving from the Texas Capitol at 9:30 am', 'light'],
  ['report', 'Put my saved homes on one page I can print', 'light'],
  ['offer', 'What’s the most I should pay for the first one?', 'light'],
  ['horizon', 'Is it better to rent or buy PL-110?', 'light'],
] as const

for (const [chat, question, scheme] of SHOTS)
  test(chat, async ({ page }, info) => {
    test.skip(info.project.name === 'phone' && chat !== 'together')
    await page.emulateMedia({ colorScheme: scheme })
    await fakeAgent(page, chat, true)
    await page.goto('/')
    await page.getByLabel('Your message').fill(question)
    await page.getByLabel('Your message').press('Enter')
    await expect(page.locator('.message.assistant .block').first()).toBeVisible()
    if (chat === 'horizon') await page.getByLabel('rise 4% a year').check()
    await page.waitForLoadState('networkidle')
    await page.waitForTimeout(800)
    await page.screenshot({ path: `docs/${chat}${info.project.name === 'phone' ? '-phone' : ''}.jpg`, quality: 85 })
  })

test('taste', async ({ page }, info) => {
  test.skip(info.project.name === 'phone')
  await fakeAgent(page, 'ranking', true)
  await page.goto('/')
  await page.getByRole('button', { name: 'What you value' }).click()
  await expect(page.locator('.pair > button')).toHaveCount(2)
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(800)
  await page.screenshot({ path: 'docs/taste.jpg', quality: 85 })
})

test('shared', async ({ page }, info) => {
  test.skip(info.project.name === 'phone')
  await fakeAgent(page, 'shortlist', true)
  await page.goto('/')
  await page.getByRole('button', { name: /^Shared list/ }).click()
  await page.getByRole('heading', { name: 'You disagree' }).evaluate((heading) => heading.scrollIntoView({ block: 'start' }))
  await page.waitForLoadState('networkidle')
  await page.waitForTimeout(800)
  await page.screenshot({ path: 'docs/shared.jpg', quality: 85 })
})
