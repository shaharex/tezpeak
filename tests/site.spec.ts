import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const sections = ['education', 'travel', 'media', 'trade']

async function complete(page: Page) {
  await page.locator('#direction').selectOption('education')
  await page.locator('#name').fill('Example student')
  await page.locator('#reply').fill('student@example.org')
  await page.locator('#message').fill('Which programmes should I look at?')
  await page.locator('#consent').check()
}

test('one book with four chapters, twelve steps and working enquiry shortcuts', async ({page}) => {
  await page.goto('/')
  await expect(page.locator('h1')).toContainText('Study in China')
  await expect(page.locator('.reader canvas')).toHaveCount(1)
  await page.locator('.lead [data-service]').click()
  await expect(page.locator('#direction')).toHaveValue('education')
  await page.locator('#message').fill('Keep this note')
  for (const section of sections) {
    await page.locator('footer a[href="#' + section + '"]').click()
    const chapter = page.locator('#' + section)
    await expect(chapter).toBeInViewport()
    await expect(page.locator('.chapter:visible')).toHaveCount(1)
    await expect.poll(() => chapter.locator('img').evaluateAll(imgs => imgs.every(i => (i as HTMLImageElement).naturalWidth > 0))).toBe(true)
    const stops = chapter.locator('summary')
    await expect(stops).toHaveCount(3)
    for (const i of [1,2,0]) {
      await stops.nth(i).click()
      await expect(chapter.locator('details[open]')).toHaveCount(1)
      await expect(chapter.locator('details p').nth(i)).toBeVisible()
    }
    await chapter.locator('[data-service]').click()
    await expect(page.locator('#direction')).toHaveValue(section)
    await expect(page.locator('#message')).toHaveValue('Keep this note')
    await expect(page.locator('.header-contact')).toBeInViewport()
  }
})
test('narrow layouts, menu and keyboard navigation', async ({page}) => {
  await page.goto('/')
  for (const width of [320, 360, 390, 760, 950, 1024]) {
    await page.setViewportSize({width, height: 760})
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect(page.locator('.header-contact')).toBeInViewport({ ratio: 1 })
  }
  await page.setViewportSize({width: 360, height: 740})
  await page.locator('.menu').click()
  await expect(page.locator('nav')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.locator('nav')).toBeHidden()
  await page.locator('.menu').click()
  await page.locator('nav [href="#media"]').click()
  await expect(page.locator('#media')).toBeInViewport()
  await expect(page.locator('nav')).toBeHidden()
})
test('reduced motion and weak devices keep every section usable', async ({page}) => {
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/')
  await expect(page.locator('.reader')).not.toHaveClass(/rendered/)
  await page.locator('.lead a[href="#education"]').click()
  await expect(page.locator('#education')).toBeInViewport()
  await page.emulateMedia({reducedMotion:'no-preference'})
  await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency',{value: 2}))
  await page.reload()
  await expect(page.locator('.reader')).not.toHaveClass(/rendered/)
  await page.locator('.header-contact').click()
  await expect(page.locator('#direction')).toBeInViewport()
})
test('one wheel gesture per page, including reverse and exit to About', async ({page}) => {
  await page.goto('/')
  const reader = page.locator('.reader')
  await expect(reader).toHaveClass(/ready/)
  for (const [delta, target] of [[80,1],[85,2],[-82,1],[80,2],[80,3],[80,4]]) {
    await page.waitForTimeout(230)
    await reader.evaluate((root,delta) => {
      for (let i=0; i<8; i++) root.dispatchEvent(new WheelEvent('wheel',{deltaY:delta,bubbles:true,cancelable:true}))
    },delta)
    await expect(reader).toHaveAttribute('data-page',String(target))
    await expect(page.locator('.chapter:visible')).toHaveCount(1)
  }
  await page.locator('.book-nav .next').click()
  await expect(page.locator('#about')).toBeInViewport()
})
test('page turns, controls, direct links and keyboard navigation', async ({page}) => {
  await page.goto('/#travel')
  const reader = page.locator('.reader')
  await expect(reader).toHaveAttribute('data-page','2')
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('#media')).toBeVisible()
  await page.locator('.previous').click()
  await expect(page.locator('#travel')).toBeVisible()
  await page.locator('.next').click()
  await expect(page.locator('#media')).toBeVisible()
  await page.locator('header .logo').click()
  await expect(page.locator('.cover')).toBeVisible()
})
test('WebGL renders the turn and the animation preference persists', async ({page,browserName}) => {
  test.skip(browserName !== 'chromium', 'GPU integration is tested with Chrome')
  await page.addInitScript(() => Object.defineProperty(navigator,'hardwareConcurrency',{value:8}))
  await page.goto('/')
  const reader = page.locator('.reader')
  await expect(reader).toHaveClass(/rendered/,{timeout:12000})
  await page.locator('.cover').click()
  await expect(reader).toHaveClass(/flipping/)
  await expect(reader).toHaveAttribute('data-page','1')
  await page.mouse.move(640,380)
  await page.mouse.wheel(0,230)
  await expect(reader).toHaveClass(/flipping/)
  await expect(reader).toHaveAttribute('data-page','2')
  await expect(reader).toHaveClass(/rendered/)
  await page.locator('#motion').click()
  await expect(reader).not.toHaveClass(/rendered/)
  await page.reload()
  await expect(page.locator('#motion')).toHaveAttribute('aria-pressed','false')
})
test('missing 3D bundle still allows chapter selection and enquiries', async ({page}) => {
  await page.route('**/book3d*.js',route=>route.abort())
  await page.goto('/')
  await page.locator('.cover').click()
  await expect(page.locator('#education')).toBeVisible()
  await expect(page.locator('.reader')).not.toHaveClass(/rendered/)
  await page.locator('#education [data-service]').click()
  await expect(page.locator('#direction')).toHaveValue('education')
})
test('clicking each 3D object opens its step and updates the caption', async ({page,browserName}) => {
  test.skip(browserName !== 'chromium', 'Geometry picking is tested in desktop Chrome')
  await page.goto('/#education')
  await expect(page.locator('.reader')).toHaveClass(/has-model/,{timeout:12000})
  // Points on the geometry, away from the numbered HTML buttons.
  const hits = [
    [[.49,.52],[.277,.73],[.667,.736]],
    [[.38,.45],[.445,.65],[.56,.7]],
    [[.261,.663],[.437,.47],[.707,.69]],
    [[.285,.691],[.515,.49],[.612,.749]],
  ]
  for (const [i,section] of sections.entries()) {
    if (i) await page.locator('.book-nav .next').click()
    const chapter = page.locator('#'+section)
    const stage = chapter.locator('.stage')
    await expect(stage).toBeVisible()
    const rect = (await stage.boundingBox())!
    for (const j of [1,2,0]) {
      const [x,y] = hits[i][j]
      const pin = stage.locator('.pin').nth(j)
      const position = {x:x*rect.width,y:y*rect.height}
      await expect(stage.evaluate((el,point) => {
        const box = el.getBoundingClientRect()
        return document.elementFromPoint(box.left+point.x,box.top+point.y) === el
      },position)).resolves.toBe(true)
      await stage.click({position})
      await expect(chapter.locator('details p').nth(j)).toBeVisible()
      await expect(pin).toHaveAttribute('aria-pressed','true')
      await expect(chapter.locator('.model-caption')).toHaveText((await pin.getAttribute('data-tip'))!)
    }
    await chapter.locator('summary').nth(1).click()
    await expect(stage.locator('.pin').nth(1)).toHaveAttribute('aria-pressed','true')
    await stage.locator('.pin').nth(2).press('Enter')
    await expect(chapter.locator('details p').nth(2)).toBeVisible()
  }
})
test('the mobile scene works without landscape images or automatic motion', async ({page, browserName}) => {
  test.skip(browserName !== 'webkit','Mobile WebKit has a touch screen')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.route('**/art/**',route=>route.abort())
  await page.goto('/#travel')
  await expect(page.locator('.reader')).toHaveClass(/has-model/,{timeout:12000})
  for (const id of ['travel','media','trade']) {
    if (id !== 'travel') await page.locator('.book-nav .next').tap()
    const chapter = page.locator('#'+id)
    await expect(chapter.locator('.stage')).toBeInViewport({ratio:1})
    for (const i of [2,1,0]) {
      await chapter.locator('.pin').nth(i).tap()
      await expect(chapter.locator('details p').nth(i)).toBeVisible()
      await expect(chapter.locator('.pin[aria-pressed=true]')).toHaveCount(1)
    }
  }
})
test('rotating the model moves the anchors without changing chapters or selecting a step', async ({page,browserName}) => {
  test.skip(browserName !== 'chromium', 'Pointer dragging is tested in desktop Chrome')
  await page.emulateMedia({reducedMotion:'reduce'})
  await page.goto('/#education')
  await expect(page.locator('.reader')).toHaveClass(/has-model/,{timeout:12000})
  const stage = page.locator('#education .stage')
  const pin = stage.locator('button').nth(1)
  const before = await pin.getAttribute('style')
  const {x,y,width,height} = (await stage.boundingBox())!
  await page.mouse.move(x+.5*width,y+.7*height)
  await page.mouse.down()
  await page.mouse.move(x+.27*width,y+.7*height,{steps:5})
  await page.mouse.up()
  await expect(pin).not.toHaveAttribute('style',before!)
  await expect(page.locator('#education')).toBeVisible()
  await expect(page.locator('#education details').first()).toHaveAttribute('open','')
  await pin.click()
  await expect(page.locator('#education details p').nth(1)).toBeVisible()
})
test('preview validates contact and consent locally and preserves channel values', async ({page}) => {
  const posts: string[] = []
  page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()) })
  await page.goto('/#contact')
  const button = page.locator('#enquiry button')
  await button.click()
  await expect(page.locator('#direction')).toBeFocused()
  await complete(page)
  await page.locator('#consent').uncheck()
  await page.locator('#reply').fill('bad-email')
  await button.click()
  await expect(page.locator('#reply')).toHaveAttribute('aria-invalid', 'true')
  await expect(page.locator('#consent')).toHaveAttribute('aria-invalid', 'true')
  await page.locator('[value=messenger]').check()
  await page.locator('#reply').fill('WeChat sample')
  await page.locator('[value=email]').check()
  await expect(page.locator('#reply')).toHaveValue('bad-email')
  await page.locator('[value=messenger]').check()
  await expect(page.locator('#reply')).toHaveValue('WeChat sample')
  await page.locator('#consent').check()
  await button.click()
  await expect(page.locator('#enquiry [role=status]')).toContainText('No details were sent')
  expect(posts).toEqual([])
})
test('an unconfirmed response keeps the form and a retry reuses the ID', async ({page}) => {
  const ids: string[] = []
  await page.route('https://example.org/submit', async route => {
    const form = new URLSearchParams(route.request().postData()!)
    const id = form.get('id')!
    ids.push(id)
    await route.fulfill({headers:{'Access-Control-Allow-Origin':'*'},json:{ok:true, id:ids.length === 1 ? 'incorrect' : id}})
  })
  await page.goto('/#contact')
  await page.locator('#enquiry').evaluate((form: HTMLFormElement) => {
    form.dataset.live = 'true'
    form.action = 'https://example.org/submit'
  })
  await complete(page)
  const button = page.locator('#enquiry button')
  await button.click()
  await expect(page.locator('#enquiry [role=status]')).toContainText('couldn’t confirm')
  await expect(page.locator('#reply')).toHaveValue('student@example.org')
  await button.click()
  await expect(page.locator('.receipt')).toBeVisible()
  expect(ids).toHaveLength(2)
  expect(ids[0]).toBeTruthy()
  expect(ids[1]).toBe(ids[0])
  await page.locator('.receipt button').click()
  await expect(page.locator('#name')).toHaveValue('')
})
test('the static page has one readable copy of every section without scripts', async ({browser}) => {
  const page = await browser.newPage({javaScriptEnabled:false})
  await page.goto('/')
  await expect(page.locator('.chapter')).toHaveCount(4)
  await expect(page.locator('.reader')).not.toHaveClass(/rendered/)
  await page.locator('.header-contact').click()
  await expect(page.locator('#contact')).toBeInViewport()
  await page.close()
})
test('no WCAG A/AA violations reported by axe', async ({page}) => {
  await page.goto('/')
  await page.locator('.lead a[href="#education"]').click()
  await expect(page.locator('#education')).toBeVisible()
  const { violations } = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(violations.map(v => [v.id, v.nodes.map(n => n.target)])).toEqual([])
})
