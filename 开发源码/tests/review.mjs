import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { readFeishu } from '../../飞书连接器.mjs'
const home = new URL('../../知擎汽车知识库.html', import.meta.url).href
let browser
before(async () => {
  browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || undefined })
})
after(async () => { await browser?.close() })
async function open(t) {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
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

test('技术稿改为联合可见时，客服在发布前不能读取旧稿差异', async t => {
  const p = await open(t)
  await p.evaluate(() => { switchActor('tech'); edit(123) })
  await p.click('[data-a=edTab][data-v=meta]')
  await p.selectOption('[name=scope]', 'joint')
  await p.fill('[name=answer]', '已复核并允许跨组查阅的答复')
  await p.click('details.more-cfg > summary')
  await p.fill('[name=note]', '联合会签')
  await p.click('[data-a=preflight]')
  await p.click('[data-a=submit]')
  await p.evaluate(() => { switchActor('support'); nav('review') })
  assert.equal(await p.locator('[data-a=audit][data-v="123"]').count(), 0)
  assert.equal(await p.evaluate(() => guardAction('audit', 123)), false)
  await p.evaluate(() => { switchActor('tech'); nav('review') })
  await p.click('[data-a=audit][data-v="123"]')
  await p.check('#verified')
  await p.click('[data-a=publish]')
  await p.evaluate(() => switchActor('support'))
  assert.equal(await p.evaluate(() => valid(doc(123))), true)
  assert.equal(await p.evaluate(() => canRead(doc(123).past[0])), false)
})

test('在手机切换身份后，平板和桌面都不得恢复原身份编辑稿', async t => {
  const p = await open(t)
  await p.evaluate(() => { switchActor('tech'); edit(123); preview('phone') })
  const frame = p.frameLocator('#preview iframe')
  await frame.locator('#editor').waitFor()
  await p.frames()[1].evaluate(() => switchActor('support'))
  await p.click('#preview [data-a=preview][data-v=pad]')
  await frame.locator('header').waitFor()
  assert.equal(await frame.locator('#editor').count(), 0)
  await p.click('#preview button[data-a=endPreview]')
  assert.equal(await p.locator('#editor').count(), 0)
  assert.equal(await p.evaluate(() => whoAmI()), 'support')
})

test('写入失败后原版本、发布记录和待审稿保持一致', async t => {
  const p = await open(t)
  await p.evaluate(() => edit(102))
  await p.click('[data-a=edTab][data-v=meta]')
  await p.click('details.more-cfg > summary')
  await p.fill('[name=note]', '校订交付课程')
  await p.click('[data-a=preflight]')
  await p.click('[data-a=submit]')
  await p.click('[data-a=audit][data-v="102"]')
  await p.check('#verified')
  const prior = await p.evaluate(() => {
    largeStore=true
    writeLarge=async () => {throw new Error('fixture: quota')}
    return [doc(102).v, db.stats.pub, db.notices.length, db.securityLog.length]
  })
  await p.evaluate(() => decide(102,true))
  assert.deepEqual(await p.evaluate(() => [doc(102).v, db.stats.pub, db.notices.length, db.securityLog.length]), prior)
  assert.equal(await p.evaluate(() => byId(102)?.status), '待审核')
})

test('拆段继承与课程讲师、学员、对客投影隔离', async t => {
  const p = await open(t)
  const result=await p.evaluate(() => {
    const a=doc(102)
    const restricted={access:'student', parent:['tech']}
    return [blockVisible(a,restricted,'course','tech'),blockVisible(a,restricted,'course','support'),
      blockVisible(a,restricted,'article','tech'),conflicts(a,{access:'support',parent:['tech']}),
      richRead(a,'course','delivery').includes('情景练习'),richRead(a,'course','delivery').includes('讲评提示'),
      richRead(a,'teacher').includes('讲评提示'),/讲评提示|技术复核|客服回访|讲师备注|T-02|C-02/.test(customerPage())]
  })
  assert.deepEqual(result,[true,false,false,true,true,false,true,false])
})
test('飞书链接通过模拟接口校验，无授权或非飞书地址不调用远程接口',async () => {
  const paths=[]
  const fake=async url=>{
    paths.push(url)
    const data=url.includes('get_node')?{node:{obj_type:'docx',obj_token:'test',title:'模拟标题'}}:{content:'示例正文'}
    return Response.json({code:0,data})
  }
  await assert.rejects(readFeishu('https://demo.feishu.cn/docx/test','',fake))
  await assert.rejects(readFeishu('https://example.org/wiki/test','fixture',fake))
  assert.equal(paths.length,0)
  assert.equal((await readFeishu('https://demo.feishu.cn/wiki/test','fixture',fake)).content,'示例正文')
  assert.equal(paths.length,2)
})


test('课件按放映顺序导入，不带出隐藏页、废弃页和讲师备注',async t=>{
  const {zipSync,strToU8}=await import('fflate')
  const slide=(text,hidden=false)=>strToU8(`<sld show="${hidden?0:1}"><p><t>${text}</t></p></sld>`)
  const data=zipSync({
    'ppt/presentation.xml':strToU8('<presentation xmlns:r="urn:rel"><sldIdLst><sldId id="251" r:id="c"/><sldId id="252" r:id="b"/><sldId id="253" r:id="a"/></sldIdLst></presentation>'),
    'ppt/_rels/presentation.xml.rels':strToU8('<Relationships>'+['a','b','c'].map((id,i)=>`<Relationship Id="${id}" Target="slides/slide${i+1}.xml"/>`).join('')+'</Relationships>'),
    'ppt/slides/slide1.xml':slide('最后'),
    'ppt/slides/slide2.xml':slide('隐藏',true),
    'ppt/slides/slide3.xml':slide('开场'),
    'ppt/slides/slide4.xml':slide('未引用'),
    'ppt/notesSlides/notesSlide1.xml':slide('讲师备注')
  })
  const p=await open(t)
  const selected=await p.evaluate(bytes=>slides(Uint8Array.from(bytes),'demo.pptx').map(b=>[b.label,readPlain(b.html)]),[...data])
  assert.deepEqual(selected,[['幻灯片 1','开场'],['幻灯片 3','最后']])
})
test('PDF 指定页面和 HTML 导入后可再编辑，保存与重新打开保留范围',async t=>{
  const p=await open(t)
  const pdfPage=await browser.newPage()
  await pdfPage.setContent('<p style="break-after:page">First</p><p>Second</p>')
  const buffer=await pdfPage.pdf()
  await pdfPage.close()
  await p.click('button[data-a=pickTemplate]')
  await p.click('button[data-a=createWithTpl][data-v=manual]')
  const start=await p.evaluate(()=>pages.length)
  const next=await p.evaluate(()=>db.next)
  await p.click('[data-r=import]')
  await p.setInputFiles('#uploadDoc',{name:'demo.pdf',mimeType:'application/pdf',buffer})
  await p.uncheck('#choices [value="0"]')
  await p.selectOption('#batchRule','support')
  await p.click('[data-import=commit]')
  assert.equal(await p.evaluate(()=>pages.length),start+1)
  assert.match(await p.innerText('#paper'),/Second/)
  await p.click('[data-r=import]')
  await p.click('[data-import=paste]')
  await p.selectOption('#pasteFormat','html')
  await p.fill('#pasteBox','<h1>示例</h1><p>交付资料</p><img src="https://example.org/picture.png">')
  await p.click('[data-import=parse]')
  await p.click('[data-import=commit]')
  await p.locator('#pageList .toc-sec-btn').last().click()
  await p.keyboard.insertText('修订')
  await p.click('[data-a=draft]')
  await p.reload()
  await p.evaluate(id=>edit(id),next)
  assert.deepEqual(await p.evaluate(()=>[pages.at(-2).access,pages.at(-2).source,pages.at(-1).html.includes('修订'),pages.at(-1).html.includes('https://example.org')]),['support','demo.pdf · 第 2 页',true,false])
})
