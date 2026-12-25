import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const home = new URL('../../知擎汽车知识库.html', import.meta.url).href
let browser

before(async () => {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
})

after(async () => {
  await browser?.close()
})

async function open(t) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', e => errors.push('pageerror: ' + e.message))
  page.on('console', m => { if (m.type() === 'error') errors.push('console.error: ' + m.text()) })
  page.setDefaultTimeout(6000)
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  await page.clock.setFixedTime(new Date('2026-12-15T04:00:00Z'))
  await page.goto(home)
  await page.waitForSelector('header')
  return page
}

test('I16 · 检索评测集 db.searchEval 全量通过（无硬编码规则依赖）', async t => {
  const p = await open(t)
  const t0 = Date.now()
  const res = await p.evaluate(() => runSearchEval())
  const ms = Date.now() - t0
  console.log(`search-eval: ${res.passed}/${res.total} passed (${res.rate}%) in ${ms}ms`)
  const failures = res.details.filter(d => !d.ok)
  assert.deepEqual(failures, [], '评测集存在未通过用例: ' + JSON.stringify(failures))
  assert.ok(res.total >= 10 && res.rate === 100)
})

test('I16 · 检索规则 db.dicts.searchRules 热配置与 similarQs 相似问召回', async t => {
  const p = await open(t)
  const out = await p.evaluate(() => {
    // 1. 新增检索规则即时驱动 scored + resolveAnswer
    db.dicts.searchRules.unshift({
      id: 'sr-eval-custom',
      name: '冬季冷态胎压指引',
      pattern: '冷态胎压|冬季胎压标准',
      docId: 108,
      boost: 95,
      route: true,
      enabled: true
    })
    const ruleHit = resolveAnswer('冬季胎压标准怎么给客户解释', { area: '全国' })
    const ruleScore = scored('冷态胎压', { scene: 'ai' })[0]?.a?.id

    // 2. 停用自定义规则后不强制路由
    db.dicts.searchRules[0].enabled = false
    const disabledHit = resolveAnswer('冬季胎压标准怎么给客户解释', { area: '全国' })

    // 3. similarQs 相似问法召回命中
    const targetDoc = doc(108)
    targetDoc.similarQs = [...(targetDoc.similarQs || []), '北方地库掉电快怎么回应']
    const simScored = scored('北方地库掉电快怎么回应', { scene: 'ai' })[0]?.a?.id
    const simResolved = resolveAnswer('北方地库掉电快怎么回应', { area: '全国' })
    return {
      ruleId: ruleHit.id,
      ruleScore,
      disabledRoutedTo108: disabledHit.id === 108,
      simScored,
      simResolvedId: simResolved.id
    }
  })
  assert.equal(out.ruleId, 108)
  assert.equal(out.ruleScore, 108)
  assert.equal(out.disabledRoutedTo108, false)
  assert.equal(out.simScored, 108)
  assert.equal(out.simResolvedId, 108)
})
