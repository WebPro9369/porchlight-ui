import { expect, test, type Page } from '@playwright/test'
import { fakeAgent } from './agent'

const phone = (page: Page) => page.viewportSize()!.width < 720

async function go(page: Page, name: string | RegExp) {
  if (phone(page)) await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('button', { name }).click()
}

async function ask(page: Page, text: string) {
  await page.getByLabel('Your message').fill(text)
  await page.getByLabel('Your message').press('Enter')
}

test.beforeEach(({ page }) => {
  page.on('pageerror', (error) => {
    throw error
  })
})

test('a ranking shows its steps, reranks with the dials and explains itself', async ({ page }) => {
  const sent = await fakeAgent(page)
  await page.goto('/')
  await ask(page, 'Which home is best for me?')
  const ranking = page.locator('.ranking')
  await expect(ranking.getByRole('listitem').first()).toBeVisible()
  await expect(page.getByRole('list', { name: 'Steps' })).toContainText('Rank the homes')
  await expect(ranking).toContainText('of 100 tests')

  const first = await ranking.locator('.cover').first().textContent()
  await ranking.getByRole('slider', { name: /An hour is worth/ }).fill('80')
  await expect(ranking.locator('.cover').first()).not.toHaveText(first!)
  expect(sent.find((s) => s.path === '/rank')!.body).toMatchObject({ hour_value: 80 })
  await ranking.getByRole('button', { name: 'Reset' }).click()
  await expect(ranking.locator('.cover').first()).toHaveText(first!)

  await page.getByText('How this was made').click()
  await expect(page.locator('.spans')).toContainText('Rank homes')
})

test('homes for two show what each person gives up', async ({ page }) => {
  await fakeAgent(page, 'together')
  await page.goto('/')
  await ask(page, 'Which suits us both?')
  await expect(page.getByRole('heading', { name: 'For you and Sam' })).toBeVisible()
  await expect(page.getByText('Fairest split')).toHaveCount(1)
})

test('rent or buy changes with the price growth', async ({ page }) => {
  await fakeAgent(page, 'horizon')
  await page.goto('/')
  await ask(page, 'Rent or buy?')
  await expect(page.locator('.block .tip')).toContainText('Renting costs less')
  await page.getByLabel('rise 4% a year').check()
  await expect(page.locator('.block .tip')).toContainText('13 years')
})

test('the offer dials ask the agent again and keep the same alternative', async ({ page }) => {
  const sent = await fakeAgent(page, 'offer')
  await page.goto('/')
  await ask(page, 'What is the most I should pay?')
  const card = page.locator('.block.offer')
  await expect(card).toContainText('up to $')
  await expect(card).toContainText('better for you')
  await expect(card).toContainText('It isn’t its market value')
  const before = await card.getByLabel('If you paid').inputValue()
  await card.getByLabel('If you paid').press('End')
  await expect(card).toContainText('$120 a month worse')
  await expect(card).toContainText('best of the homes shown last')
  const request = sent.filter((s) => s.path === '/offer').at(-1)!
  expect(request.body!.against).toHaveLength(1)
  expect(Number(request.body!.price)).toBeGreaterThan(Number(before))
  await card.getByRole('button', { name: 'Reset' }).click()
  await expect(card).toContainText('better for you')
})

test('a tour can be changed, ticked off and copied', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  const sent = await fakeAgent(page, 'tour')
  await page.goto('/')
  await ask(page, 'Plan a tour of these')
  const card = page.locator('.block.tour')
  const stops = card.locator('.stops > li')
  await expect(stops.first()).toBeVisible()
  const count = await stops.count()
  expect(count).toBeGreaterThan(2)
  await expect(page.locator('.stop-pin')).toHaveCount(count)
  await stops.first().getByRole('checkbox').first().check()
  await card.getByRole('button', { name: /^Leave out/ }).last().click()
  await expect(stops).toHaveCount(count - 1)
  await expect(page.locator('.stop-pin')).toHaveCount(count - 1)
  await expect(stops.first().getByRole('checkbox').first()).toBeChecked()
  await expect(card.locator('.left-out')).toContainText('you took it out')
  await card.getByLabel('Start').fill('13:00')
  await expect(card.locator('h3')).toContainText('1:00 pm')
  expect(sent.filter((s) => s.path === '/tour').at(-1)!.body).toMatchObject({ begin: 780, start: 'Texas Capitol' })
  await card.getByRole('button', { name: /^Add / }).click()
  await expect(stops).toHaveCount(count)
  await card.getByRole('button', { name: 'Copy as text' }).click()
  await expect(card.getByRole('button', { name: 'Copied' })).toBeVisible()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toContain('[ ] ')
  await card.getByRole('button', { name: 'Reset' }).click()
  await expect(card.locator('h3')).toContainText('9:30 am')
})

test('a shared list hides the other vote until you vote', async ({ page }) => {
  const sent = await fakeAgent(page, 'shortlist')
  await page.goto('/')
  await go(page, /^Shared list/)
  await expect(page.getByRole('heading', { name: 'You and Sam' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'You disagree' })).toBeVisible()
  const row = page.locator('.shared-home').filter({ hasText: 'Vote to see it' })
  await expect(row).toHaveCount(1)
  await expect(row.locator('.ballot')).toHaveCount(0)
  const address = (await row.locator('.rank-top .link').textContent())!
  const mine = page.locator('.shared-home').filter({ hasText: address })
  await mine.getByLabel(/^Comment on/).fill('Closer to work')
  await mine.getByRole('button', { name: 'Yes', exact: true }).click()
  await expect(mine.locator('.ballot')).toHaveText('Sam: Yes')
  await expect(mine.getByLabel(/^Comment on/)).toHaveValue('Closer to work') // Moving to another group keeps what was typed.
  await mine.getByRole('button', { name: 'Post' }).click()
  await expect(mine.locator('.comments')).toContainText('Closer to work')
  expect(sent.find((s) => s.path.endsWith('/vote'))!.body).toEqual({ vote: 'yes' })
  await page.getByRole('button', { name: 'Leave this list' }).click()
  await page.getByRole('button', { name: 'Leave', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Decide with someone' })).toBeVisible()
})

test('a list is started and its link lets someone in', async ({ page }) => {
  const sent = await fakeAgent(page)
  await page.goto('/')
  await go(page, /^Shared list/)
  await page.getByLabel('Your first name').fill('Alex')
  await page.getByRole('button', { name: 'Start a shared list' }).click()
  await page.getByRole('button', { name: 'Make a link' }).click()
  const link = await page.getByLabel('Invite link').inputValue()
  expect(link).toContain('#join=')

  await page.goto(link) // Only the part after the # changes, so the page isn't loaded again.
  await expect(page.getByRole('heading', { name: 'Alex wants to choose a home with you' })).toBeVisible()
  await page.getByLabel('Your first name').fill('Sam')
  await page.getByRole('button', { name: 'Join the list' }).click()
  await expect(page.locator('.shared-home').first()).toBeVisible()
  expect(page.url()).not.toContain('join')
  expect(sent.every((s) => !s.path.includes('secret-invite'))).toBe(true)
})

test('an old invite says so and lets you carry on', async ({ page }) => {
  await fakeAgent(page)
  await page.goto('/#join=used-up')
  await expect(page.getByRole('alert')).toContainText('Ask for a new link')
  await page.getByRole('button', { name: 'Continue without it' }).click()
  await expect(page.getByRole('heading', { name: 'Decide with someone' })).toBeVisible()
})

test('the saved homes fit on one page to download', async ({ page }) => {
  const sent = await fakeAgent(page, 'report')
  await page.goto('/')
  await go(page, 'Decision report')
  await expect(page.locator('.hint')).toContainText('save at least two')
  await page.getByRole('main').getByRole('button', { name: 'Browse homes' }).click()
  await page.locator('.card .save').first().click()
  await page.locator('.card .save').nth(1).click()
  await go(page, 'Decision report')
  const report = page.locator('.report')
  await expect(report).toContainText('comes out best of')
  await expect(report).toContainText('What would change the answer')
  const started = page.waitForEvent('download')
  await report.getByRole('button', { name: 'Download as a PDF' }).click()
  expect((await started).suggestedFilename()).toMatch(/^porchlight-report-\d{4}-\d\d-\d\d\.pdf$/)
  expect(sent.find((s) => s.path === '/report.pdf')!.body!.homes).toEqual([])
})

test('a report in the chat can be downloaded too, and says so when that fails', async ({ page }) => {
  await fakeAgent(page, 'report')
  let homes: string[] = []
  await page.route('**/v1/report.pdf', (route) => {
    if (route.request().method() === 'OPTIONS') return route.fallback()
    homes = route.request().postDataJSON().homes
    return route.fulfill({ status: 422, headers: { 'Access-Control-Allow-Origin': '*' }, json: { detail: 'A report compares homes.' } })
  })
  await page.goto('/')
  await ask(page, 'Put my saved homes on one page I can print')
  await page.locator('.report').getByRole('button', { name: 'Download as a PDF' }).click()
  await expect(page.locator('.report').getByRole('alert')).toContainText('A report compares homes')
  expect(homes).toHaveLength(5)
})

test('choices teach the agent and can be forgotten', async ({ page }) => {
  const sent = await fakeAgent(page)
  await page.goto('/')
  await go(page, 'What you value')
  await expect(page.locator('.learned, .taste .block')).toContainText('No choices yet')
  await page.locator('.pair > button').first().click()
  await expect(page.getByText('An hour of your time')).toBeVisible()
  const { chosen, over } = sent.find((s) => s.path === '/choices')!.body!
  expect(chosen).not.toBe(over)
  await page.getByRole('button', { name: 'Forget my choices' }).click()
  await expect(page.getByText('No choices yet')).toBeVisible()
})

test('priorities keep two people apart', async ({ page }) => {
  const sent = await fakeAgent(page)
  await page.goto('/')
  await go(page, 'Your priorities')
  await page.getByRole('button', { name: 'Add a partner' }).click()
  await page.getByLabel('Their name').fill('Sam')
  await page.getByLabel('Name', { exact: true }).fill('Office')
  await page.getByLabel('Landmark or neighborhood').fill('the Domain')
  await page.getByLabel('Pool').check()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByRole('dialog')).toBeHidden()
  const saved = sent.find((s) => s.method === 'PUT' && s.path === '/profile')!.body as Record<string, any>
  expect(saved.partner).toMatchObject({ name: 'Sam', wishes: ['pool'], hour_value: null })
  expect(saved.partner.places[0]).toMatchObject({ name: 'Office', where: 'The Domain' })
  expect(saved.wishes).toEqual([])
})

test('a listing opens, saves and stays open for questions', async ({ page }) => {
  const sent = await fakeAgent(page)
  await page.goto('/')
  await go(page, 'Browse homes')
  await page.locator('.card .save').first().click()
  await page.locator('.card .cover').first().click()
  await expect(page.locator('.home-panel')).toBeVisible()
  expect(sent.some((s) => s.method === 'PUT' && s.path.startsWith('/saved/'))).toBe(true)
})

test('the page says when the agent is not running', async ({ page }) => {
  await page.route('http://127.0.0.1:8100/**', (route) => route.abort())
  await page.goto('/')
  await expect(page.getByRole('alert')).toContainText('Can’t reach the agent'.replace('’', "'"))
})

for (const scheme of ['light', 'dark'] as const)
  test(`nothing runs off the side in ${scheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    for (const chat of ['ranking', 'together', 'horizon', 'offer', 'tour', 'report', 'shortlist'] as const) {
      await page.unrouteAll({ behavior: 'ignoreErrors' })
      await fakeAgent(page, chat)
      await page.goto('/')
      await ask(page, 'Hello')
      await expect(page.locator('.message.assistant .block').first()).toBeVisible()
      const over = await page.evaluate(() => document.querySelector('.messages')!.scrollWidth - document.querySelector('.messages')!.clientWidth)
      expect(over).toBeLessThanOrEqual(0)
      await page.screenshot({ path: `test-results/${test.info().project.name}-${chat}-${scheme}.png` })
    }
    await go(page, /^Shared list/)
    await expect(page.locator('.shared-home').first()).toBeVisible()
    expect(await page.evaluate(() => document.querySelector('.page')!.scrollWidth - document.querySelector('.page')!.clientWidth)).toBeLessThanOrEqual(0)
    await page.screenshot({ path: `test-results/${test.info().project.name}-shared-${scheme}.png` })
  })

test('a public copy says what happens to messages and when it has run out of answers', async ({ page }) => {
  await fakeAgent(page, 'ranking', false, true)
  await page.goto('/')
  const note = page.locator('.note')
  await expect(note).toContainText('sent to Anthropic')
  await expect(note).toContainText('deleted 7 days after')
  await expect(note).toBeInViewport({ ratio: 1 })
  await ask(page, 'Which home is best for me?')
  await expect(page.getByRole('alert')).toContainText('all the answers it can today')
  await expect(page.getByLabel('Your message')).toBeEnabled()
  await go(page, 'Browse homes')
  await expect(page.locator('.cards').first()).toBeVisible()
})

test('a private copy shows no notice', async ({ page }) => {
  await fakeAgent(page)
  await page.goto('/')
  await expect(page.getByLabel('Your message')).toBeVisible()
  await expect(page.locator('.note')).toHaveCount(0)
})
