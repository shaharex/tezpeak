import { test, expect, type Page } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
import en from '../src/i18n/en'

const trade = en.services.trade

async function showBook(page:Page) {
  await page.goto('/prototype')
  await expect(page.locator('.trade-book')).toHaveClass(/bound/, { timeout:12000 })
  await expect(page.locator('canvas')).toBeVisible()
  await expect(page.locator('h1')).toHaveText(trade.name)
  await expect(page.locator('.impression p')).toHaveText(trade.intro)
}

test('the spread unfolds with scroll and folds back, with one Trade tag at a time', async ({page,isMobile})=>{
  await showBook(page)
  const pins = page.locator('.marker')
  const tags = page.locator('.tag:visible')
  await expect(pins.first()).toBeHidden()
  const chimney = () => pins.nth(1).evaluate(button => parseFloat(button.style.top))
  const start = await chimney()
  await page.evaluate(()=>window.scrollTo(0,(document.documentElement.scrollHeight-innerHeight)/2))
  await expect.poll(chimney).toBeLessThan(start-10)
  await expect(pins.first()).toBeHidden()
  await page.evaluate(()=>window.scrollTo(0,document.documentElement.scrollHeight))
  for(const [i,item] of trade.items.entries()){
    const pin = pins.nth(i)
    await expect(pin).toBeInViewport()
    if (isMobile) await pin.tap()
    else await pin.click()
    await expect(tags).toHaveCount(1)
    await expect(tags.locator('p')).toHaveText(item.detail)
    await expect(tags.locator('h2')).toHaveText(item.title)
    await expect(page.locator('.marker[aria-expanded=true]')).toHaveCount(1)
    if(isMobile) await expect.poll(()=>tags.evaluate(el=>Math.abs(el.getBoundingClientRect().bottom-innerHeight))).toBeLessThan(1)
  }
  await page.keyboard.press('Escape')
  await expect(tags).toHaveCount(0)
  await expect(pins.last()).toBeFocused()
  await pins.first().press('Enter')
  await expect(tags).toHaveCount(1)
  await page.evaluate(()=>window.scrollTo(0,0))
  await expect(tags).toHaveCount(0)
  await expect.poll(chimney).toBeCloseTo(start,0)
  await page.locator('.unfold').click()
  await expect(pins.first()).toBeVisible()
  await page.locator('.sourcing').click()
  await expect(page.locator('#direction')).toHaveValue('trade')
  await page.locator('.inquiry .dismiss').click()
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(pins.first()).toBeVisible()
})

test('reduced motion opens directly and the sourcing action preselects Trade', async ({page})=>{
  await page.emulateMedia({reducedMotion:'reduce'})
  await showBook(page)
  await expect(page.locator('.marker')).toHaveCount(3)
  await expect(page.locator('.unfold')).toBeHidden()
  await page.locator('.marker').first().click()
  await expect(page.locator('.tag:visible button')).toBeVisible()
  await page.locator('.tag:visible button').click()
  await page.getByRole('link',{name:trade.action}).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  await expect(page.locator('#direction')).toHaveValue('trade')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await expect(page.locator('.sourcing')).toBeFocused()
})

test('drag rotates only within the reading angle and does not select a step', async ({page,browserName})=>{
  test.skip(browserName!=='chromium','Exercise mouse dragging on desktop')
  await page.emulateMedia({reducedMotion:'reduce'})
  await showBook(page)
  const pin = page.locator('.marker').first()
  await expect(pin).toBeVisible()
  const x = () => pin.evaluate(el=>el.getBoundingClientRect().left)
  const initial = await x()
  await page.mouse.move(650,390)
  await page.mouse.down()
  await page.mouse.move(100,390,{steps:5})
  await expect.poll(x).not.toBe(initial)
  const edge = await x()
  await page.mouse.move(10,390)
  await page.mouse.up()
  await expect.poll(x).toBe(edge)
  await expect(page.locator('.tag:visible')).toHaveCount(0)
  await pin.click()
  await expect(page.locator('.tag:visible p')).toHaveText(trade.items[0].detail)
})

test('loss of the WebGL context restores readable copy and working contact',async ({page,browserName})=>{
  test.skip(browserName!=='chromium','Simulate GPU context loss in Chrome')
  await page.emulateMedia({reducedMotion:'reduce'})
  await showBook(page)
  await page.locator('canvas').evaluate(el=>el.dispatchEvent(new Event('webglcontextlost')))
  await expect(page.locator('.tag:visible')).toHaveCount(3)
  await expect(page.locator('.impression')).toBeInViewport()
  await page.locator('.sourcing').click()
  await expect(page.locator('#direction')).toHaveValue('trade')
})

test('without WebGL every step is still available',async ({page})=>{
  await page.addInitScript(()=>{
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype,'getContext',{value:function(type:string,...args:unknown[]){
      return type.startsWith('webgl') ? null : Reflect.apply(original,this,[type,...args])
    }})
  })
  await page.goto('/prototype')
  await expect(page.locator('.tag:visible')).toHaveCount(3)
  await expect(page.locator('canvas')).toBeHidden()
  await expect(page.locator('.tag p')).toHaveText(trade.items.map(item=>item.detail))
  await page.locator('.sourcing').click()
  await expect(page.locator('#direction')).toHaveValue('trade')
})

test('the open book and its tags have accessible controls', async ({page,browserName})=>{
  test.skip(browserName!=='chromium','Check the open spread with axe in Chrome')
  await page.emulateMedia({reducedMotion:'reduce'})
  await showBook(page)
  await page.locator('.marker').nth(1).click()
  const {violations} = await new AxeBuilder({page}).withTags(['wcag2a','wcag2aa','wcag21a','wcag21aa']).analyze()
  expect(violations.map(v=>[v.id,v.nodes.map(n=>n.target)])).toEqual([])
})
