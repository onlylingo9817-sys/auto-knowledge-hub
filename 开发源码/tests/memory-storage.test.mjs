import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const HTML_PATH = path.resolve(__dirname, '../../知擎汽车知识库.html')
const htmlUrl = new URL('../../知擎汽车知识库.html', import.meta.url).href
const BLOCKED_TEXT = '无法读取工作区，原数据已保留。请检查浏览器存储。'

let browser
before(async () => {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
})
after(async () => { await browser?.close() })

function watchErrors(page) {
  const errors = []
  page.on('pageerror', e => errors.push(e.message))
  return errors
}

async function assertMemoryShell(page) {
  await page.waitForSelector('header')
  await page.waitForSelector('#memoryBanner')
  const info = await page.evaluate(() => ({
    memoryOnly: typeof memoryOnly !== 'undefined' ? memoryOnly : false,
    storageError: typeof storageError !== 'undefined' ? storageError : true,
    localFlag: typeof local !== 'undefined' ? local : true,
    bannerText: document.getElementById('memoryBanner')?.textContent || ''
  }))
  assert.equal(info.memoryOnly, true, '禁存储环境下 memoryOnly 应为 true')
  assert.equal(info.storageError, false, '禁存储环境不应置 storageError')
  assert.equal(info.localFlag, false, '纯内存模式 local 应为 false')
  assert.ok(!info.bannerText.includes(BLOCKED_TEXT), '不得显示阻断报错文案')
  assert.ok(/[一-龥]/.test(info.bannerText), '提示条应为中文')
  assert.ok(info.bannerText.includes('本地存储') && info.bannerText.includes('下载到本地'), '提示条应说明存储禁用与下载到本地')
}

test('A1 场景A：localStorage getter 抛 SecurityError 时纯内存启动、提示条可关闭且交互无异常', async t => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors = watchErrors(page)
  t.after(async () => { await context.close(); assert.deepEqual(errors, []) })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Access is denied for this document.', 'SecurityError') }
    })
  })
  await page.goto(htmlUrl)
  await assertMemoryShell(page)

  const saveRes = await page.evaluate(() => {
    const r = save()
    return { r, revision: db.revision, appLen: document.getElementById('app').innerHTML.length }
  })
  assert.equal(saveRes.r, false, 'memoryOnly 下 save() 返回 false')
  assert.ok(saveRes.appLen > 1000, '页面正常渲染')

  await page.click('#memoryBannerClose')
  assert.equal(await page.locator('#memoryBanner').count(), 0, '点击关闭后提示条收起')
  await page.evaluate(() => render(true))
  assert.equal(await page.locator('#memoryBanner').count(), 0, '重新渲染后本次会话不再反复弹出提示条')

  await page.click('header [data-a="switchModule"][data-v="gov"]')
  await page.waitForSelector('header')
  await page.evaluate(() => { nav('lib'); })
  await page.waitForSelector('main')
  await page.evaluate(() => { readDoc(102) })
  await page.waitForSelector('.article')
  await page.evaluate(() => switchActor('hq'))
  assert.equal(await page.evaluate(() => whoAmI()), 'hq')
})

test('A2 场景A：localStorage setItem/getItem 抛 SecurityError 时纯内存编辑不回滚、切 Tab/筛选/角色切换无异常', async t => {
  for (const mode of ['setItem', 'getItem']) {
    const context = await browser.newContext({ viewport: { width: 1280, height: 860 } })
    const page = await context.newPage()
    const errors = watchErrors(page)
    await page.addInitScript(m => {
      const origGet = Storage.prototype.getItem
      Storage.prototype.setItem = function () { throw new DOMException('Denied', 'SecurityError') }
      if (m === 'getItem') {
        Storage.prototype.setItem = function () {}
        Storage.prototype.getItem = function () { throw new DOMException('Denied', 'SecurityError') }
      } else {
        Storage.prototype.getItem = origGet
      }
    }, mode)
    await page.goto(htmlUrl)
    await assertMemoryShell(page)

    const editResult = await page.evaluate(() => {
      const before = db.notices.length
      const r = commitWorkflow(() => { recordNotice('纯内存测试消息', 101, 'home') }, () => {})
      return { ok: r, added: db.notices.length - before, persisted: (() => { try { return localStorage.getItem(primaryKey) } catch { return null } })() }
    })
    assert.equal(editResult.ok, true, mode + ' 下 commitWorkflow 不应因 save 返回 false 回滚')
    assert.equal(editResult.added, 1, mode + ' 下内存数据修改应保留')

    await page.click('header [data-a="switchModule"][data-v="workhub"]')
    await page.evaluate(() => { nav('lib'); view.tab = '全部'; render(); })
    await page.evaluate(() => { globalSearch(); closeModal(); })
    await page.evaluate(() => switchActor('support'))
    await page.evaluate(() => { edit(102); })
    await page.waitForSelector('#editor, main')
    assert.deepEqual(errors, [], mode + ' 模式不得出现未捕获异常')
    await context.close()
  }
})

test('B 场景B：存储可用但存档为损坏 JSON 或非法结构时保留阻断保护且原键值不被覆盖', async t => {
  const badPayloads = [
    '{broken-json',
    JSON.stringify({ hello: 'world', docs: 'not-array' }),
    JSON.stringify(null)
  ]
  for (const bad of badPayloads) {
    const context = await browser.newContext()
    const page = await context.newPage()
    const errors = watchErrors(page)
    await page.addInitScript(raw => {
      localStorage.clear()
      localStorage.setItem('mi.auto.fusion.202612.v7', raw)
    }, bad)
    await page.goto(htmlUrl)
    await page.waitForFunction(expected => document.getElementById('app')?.textContent === expected, BLOCKED_TEXT)
    const state = await page.evaluate(k => ({
      storageError, memoryOnly, headerCount: document.querySelectorAll('header').length, stored: localStorage.getItem(k)
    }), 'mi.auto.fusion.202612.v7')
    assert.equal(state.storageError, true)
    assert.equal(state.memoryOnly, false)
    assert.equal(state.headerCount, 0, '阻断时不应渲染应用导航')
    assert.equal(state.stored, bad, '原存储键值必须保持原样未被覆盖')
    assert.deepEqual(errors, [])
    await context.close()
  }
})

test('C 场景C：checkLegacy 等辅助存储调用在禁存储环境下不抛错', async t => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const errors = watchErrors(page)
  t.after(async () => { await context.close(); assert.deepEqual(errors, []) })
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() { throw new DOMException('Access is denied', 'SecurityError') }
    })
  })
  await page.goto(htmlUrl)
  await assertMemoryShell(page)
  const res = await page.evaluate(async () => {
    checkLegacy()
    workspacePanel()
    await previewLegacy()
    await importLegacy()
    await switchWorkspace()
    return true
  })
  assert.equal(res, true)

  await page.evaluate(() => { storageAvailable = true; memoryOnly = false; checkLegacy() })
  assert.deepEqual(errors, [])
})

test('沙箱 iframe（sandbox="allow-scripts" 无 allow-same-origin）模拟云盘在线预览实测', async t => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors = watchErrors(page)
  t.after(async () => { await context.close(); assert.deepEqual(errors, []) })

  const html = fs.readFileSync(HTML_PATH, 'utf8')
  await page.setContent('<!doctype html><html><body style="margin:0"><iframe id="cloud" sandbox="allow-scripts" style="width:100vw;height:100vh;border:0"></iframe></body></html>')
  await page.evaluate(src => { document.getElementById('cloud').srcdoc = src }, html)

  const frame = page.frames().find(f => f.parentFrame() === page.mainFrame())
  assert.ok(frame, '应找到沙箱子框架')
  await frame.waitForSelector('header', { timeout: 15000 })
  await frame.waitForSelector('#memoryBanner')

  const first = await frame.evaluate(() => ({
    bodyText: document.body.innerText.slice(0, 2000),
    appHasError: document.getElementById('app')?.textContent === '无法读取工作区，原数据已保留。请检查浏览器存储。',
    bannerVisible: !!document.getElementById('memoryBanner')?.offsetHeight,
    bannerRect: document.getElementById('memoryBanner').getBoundingClientRect().toJSON(),
    headerRect: document.querySelector('header').getBoundingClientRect().toJSON(),
    bannerRight: document.getElementById('memoryBanner').getBoundingClientRect().right
  }))
  assert.equal(first.appHasError, false, '沙箱预览不得显示无法读取工作区')
  assert.ok(first.bodyText.includes('工作台'), '首屏正常渲染工作台内容')
  assert.ok(first.bannerVisible, '顶部纯内存提示条可见')
  assert.ok(first.bannerRect.bottom <= first.headerRect.top + 1, '提示条位于导航上方流式布局，不遮挡导航')
  assert.ok(first.bannerRight <= 1440, '桌面端提示条不横向溢出')

  await frame.locator('header [data-a="switchModule"][data-v="gov"]').click()
  await frame.waitForTimeout(150)
  await frame.evaluate(() => { nav('lib'); readDoc(102) })
  await frame.waitForSelector('.article')
  await frame.evaluate(() => { switchActor('hq'); nav('config') })
  await frame.waitForTimeout(150)
  assert.equal(await frame.locator('#memoryBanner').count(), 1, '切换 Tab/页面后提示条仍在（尚未关闭）')

  await frame.locator('#memoryBannerClose').click()
  assert.equal(await frame.locator('#memoryBanner').count(), 0, '提示条可关闭')
  await frame.evaluate(() => { nav('home'); render() })
  assert.equal(await frame.locator('#memoryBanner').count(), 0, '关闭后导航与重绘不再弹出')

  await page.setViewportSize({ width: 390, height: 844 })
  await frame.waitForTimeout(100)
  const mobile = await frame.evaluate(() => {
    const b = document.getElementById('memoryBanner')
    return { has: !!b }
  })
  assert.equal(mobile.has, false)
  await frame.evaluate(() => { memoryBannerClosed = false; render() })
  await frame.waitForSelector('#memoryBanner')
  const mLayout = await frame.evaluate(() => {
    const r = document.getElementById('memoryBanner').getBoundingClientRect()
    const hr = document.querySelector('header').getBoundingClientRect()
    return { left: r.left, right: r.right, bottom: r.bottom, headerTop: hr.top, vw: innerWidth, docW: document.documentElement.scrollWidth }
  })
  assert.ok(mLayout.left >= 0 && mLayout.right <= 390.5, '390 移动端提示条完整可见不溢出')
  assert.ok(mLayout.bottom <= mLayout.headerTop + 1, '移动端提示条不遮挡顶部导航')
  assert.deepEqual(errors, [], '沙箱 iframe 全流程 pageerror 必须为 0')
})

test('R2-persistReview 纯内存模式下 saveDraft 草稿/提交、publishMinorFast、decide 退回均不回滚且无误报', async t => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors = watchErrors(page)
  t.after(async () => { await context.close(); assert.deepEqual(errors, []) })
  await page.addInitScript(() => {
    const origGet = Storage.prototype.getItem
    Storage.prototype.setItem = function () { throw new DOMException('Denied', 'SecurityError') }
    Storage.prototype.getItem = origGet
  })
  await page.goto(htmlUrl)
  await assertMemoryShell(page)

  // 1. saveDraft(false) 保存草稿
  await page.evaluate(() => edit(102))
  await page.waitForSelector('#editor')
  const draftRes = await page.evaluate(async () => {
    const beforeRev = db.revision
    await saveDraft(false)
    const rec = byId(102)
    return {
      exists: !!rec, status: rec?.status, finishedEdit: window.finishedEdit === true,
      revDelta: db.revision - beforeRev, viewP: view.p, viewTab: view.tab,
      toastText: document.getElementById('toast')?.textContent || '',
      savingReview, inert: document.getElementById('app').inert || document.getElementById('overlay').inert,
      stillThereAfterRender: (render(true), byId(102)?.status)
    }
  })
  assert.equal(draftRes.exists, true, '保存草稿后必须留在 db.review 内存中')
  assert.equal(draftRes.status, '草稿')
  assert.equal(draftRes.stillThereAfterRender, '草稿')
  assert.equal(draftRes.finishedEdit, true, '纯内存保存草稿不应被误判为失败中断')
  assert.ok(draftRes.revDelta >= 1, 'save() 内存态应递增版本')
  assert.equal(draftRes.viewP, 'manage')
  assert.equal(draftRes.toastText, '草稿已保存')
  assert.ok(!draftRes.toastText.includes('本地写入失败'))
  assert.equal(draftRes.savingReview, false)
  assert.equal(draftRes.inert, false, 'inert 锁必须在 finally 中释放')

  // 2. saveDraft(true) 提交审核（走真实 preflight + submit 动作）
  await page.evaluate(() => edit(102))
  await page.waitForSelector('#editor')
  await page.click('[data-a="preflight"]')
  await page.fill('.modal [name="submitNote"]', '纯内存提交审核说明')
  await page.evaluate(() => handle('submit'))
  const submitRes = await page.evaluate(() => ({
    status: byId(102)?.status, note: byId(102)?.note, viewP: view.p,
    toastText: document.getElementById('toast')?.textContent || '', inert: document.getElementById('app').inert
  }))
  assert.equal(submitRes.status, '待审核', '提交审核应留在 db.review 内存中')
  assert.equal(submitRes.note, '纯内存提交审核说明')
  assert.equal(submitRes.viewP, 'review')
  assert.equal(submitRes.toastText, '已进入分级审核队列')
  assert.equal(submitRes.inert, false)

  // 3. decide(id, false) 审核退回（填真实审核意见后点击退回按钮）
  await page.evaluate(() => audit(102))
  await page.waitForSelector('.modal textarea[name="opinion"]')
  await page.fill('.modal textarea[name="opinion"]', '纯内存退回：请补充依据来源')
  await page.click(`.modal [data-a="reject"][data-v="102"]`)
  await page.waitForFunction(() => byId(102)?.status === '已退回')
  const rejectRes = await page.evaluate(() => ({
    status: byId(102)?.status, reason: byId(102)?.reason,
    toastText: document.getElementById('toast')?.textContent || '',
    savingReview, inert: document.getElementById('app').inert || document.getElementById('overlay').inert
  }))
  assert.equal(rejectRes.status, '已退回')
  assert.equal(rejectRes.reason, '纯内存退回：请补充依据来源')
  assert.equal(rejectRes.toastText, '已退回负责人，需从首节点重审')
  assert.equal(rejectRes.savingReview, false)
  assert.equal(rejectRes.inert, false)

  // 4. publishMinorFast 免审直发
  await page.evaluate(() => edit(102))
  await page.waitForSelector('#editor')
  await page.click('[data-a="preflight"]')
  await page.fill('.modal [name="submitNote"]', '纯内存免审直发说明')
  const pubBefore = await page.evaluate(() => ({ v: doc(102).v, pub: db.stats.pub }))
  await page.evaluate(() => handle('publishMinorFast'))
  const fastRes = await page.evaluate(oldV => ({
    v: doc(102).v, oldV, status: doc(102).status, pubDelta: db.stats.pub, inReview: !!byId(102),
    finishedEdit: window.finishedEdit === true, toastText: document.getElementById('toast')?.textContent || '',
    savingReview, inert: document.getElementById('app').inert || document.getElementById('overlay').inert
  }), pubBefore.v)
  assert.notEqual(fastRes.v, fastRes.oldV, '免审直发后 doc(102) 版本必须更新且不回滚')
  assert.equal(fastRes.status, '已发布')
  assert.equal(fastRes.inReview, false, '发布后应从待审列表移除')
  assert.equal(fastRes.finishedEdit, true)
  assert.ok(fastRes.toastText.startsWith('轻量修订已直接发布'), `免审直发成功 toast 异常：${fastRes.toastText}`)
  assert.ok(!fastRes.toastText.includes('本地写入失败'))
  assert.equal(fastRes.savingReview, false)
  assert.equal(fastRes.inert, false)
})

test('R2-persistReview 非纯内存模式写入失败仍回滚并提示失败', async t => {
  const context = await browser.newContext()
  const page = await context.newPage()
  const errors = watchErrors(page)
  t.after(async () => { await context.close(); assert.deepEqual(errors, []) })
  await page.goto(htmlUrl)
  await page.waitForSelector('header')
  const res = await page.evaluate(async () => {
    const before = db.notices.length
    const snapshot = JSON.stringify(db)
    const origSave = save
    save = async () => false
    try {
      const ok = await persistReview(JSON.parse(snapshot))
      return { ok, before, after: db.notices.length, toastText: document.getElementById('toast').textContent, inert: document.getElementById('app').inert, savingReview }
    } finally { save = origSave }
  })
  assert.equal(res.ok, false)
  assert.equal(res.after, res.before, '非纯内存写入失败时原回滚逻辑不变')
  assert.equal(res.toastText, '本地写入失败，本次修改未生效。')
  assert.equal(res.inert, false)
  assert.equal(res.savingReview, false)
})

test('R2-沙箱 iframe 下 saveDraft 保存草稿与 decide 审核退回真实链路不回滚', async t => {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await context.newPage()
  const errors = watchErrors(page)
  t.after(async () => { await context.close(); assert.deepEqual(errors, []) })

  const html = fs.readFileSync(HTML_PATH, 'utf8')
  await page.setContent('<!doctype html><html><body style="margin:0"><iframe id="cloud" sandbox="allow-scripts" style="width:100vw;height:100vh;border:0"></iframe></body></html>')
  await page.evaluate(src => { document.getElementById('cloud').srcdoc = src }, html)

  const frame = page.frames().find(f => f.parentFrame() === page.mainFrame())
  await frame.waitForSelector('header', { timeout: 15000 })
  await frame.evaluate(() => edit(102))
  await frame.waitForSelector('#editor')
  await frame.evaluate(() => saveDraft(false))
  const draft = await frame.evaluate(() => ({ status: byId(102)?.status, toast: document.getElementById('toast')?.textContent }))
  assert.equal(draft.status, '草稿')
  assert.equal(draft.toast, '草稿已保存')

  await frame.evaluate(() => edit(102))
  await frame.waitForSelector('#editor')
  await frame.locator('[data-a="preflight"]').click()
  await frame.locator('.modal [name="submitNote"]').fill('沙箱内提交审核')
  await frame.evaluate(() => handle('submit'))
  const submitted = await frame.evaluate(() => ({ status: byId(102)?.status, toast: document.getElementById('toast')?.textContent }))
  assert.equal(submitted.status, '待审核')
  assert.equal(submitted.toast, '已进入分级审核队列')

  await frame.evaluate(() => audit(102))
  await frame.locator('.modal textarea[name="opinion"]').fill('沙箱退回意见')
  await frame.locator(`.modal [data-a="reject"][data-v="102"]`).click()
  await frame.waitForFunction(() => byId(102)?.status === '已退回')
  const rejected = await frame.evaluate(() => ({
    status: byId(102)?.status, reason: byId(102)?.reason,
    toast: document.getElementById('toast')?.textContent,
    inert: document.getElementById('app').inert || document.getElementById('overlay').inert
  }))
  assert.equal(rejected.status, '已退回')
  assert.equal(rejected.reason, '沙箱退回意见')
  assert.equal(rejected.toast, '已退回负责人，需从首节点重审')
  assert.equal(rejected.inert, false)
  assert.deepEqual(errors, [], '沙箱 iframe persistReview 链路 pageerror 必须为 0')
})
