import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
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

function check(name, run) {
  test(name, async t => {
    const p = await open(t)
    await p.setViewportSize({width:1660,height:960})
    const click = (a,v) => p.locator('[data-a="'+a+'"]'+(v == null ? '' : '[data-v="'+v+'"]')).first().click()
    await run(p,click)

  })
}

const BASE_WORK_PAGES = ['home','ai','lib','models','work','learn','coach']
const EXPECTED_ROLE_PAGES = {
  hq: [...BASE_WORK_PAGES,'manage','review','catalogCfg','signoff','access','ticket','trainHome','topics','kp','publish','projects','training','stats','config'],
  manager: [...BASE_WORK_PAGES,'signoff','access','ticket','trainHome','topics','kp','projects','training','stats'],
  tech: [...BASE_WORK_PAGES,'manage','review','signoff','access','ticket','trainHome','topics','kp','publish','projects','training','stats'],
  support: [...BASE_WORK_PAGES,'manage','review','signoff','access','ticket','trainHome','topics','kp','publish','projects','training','stats'],
  sales: [...BASE_WORK_PAGES,'access'],
  testdrive: [...BASE_WORK_PAGES,'access'],
  dcc: [...BASE_WORK_PAGES,'access'],
  delivery: [...BASE_WORK_PAGES,'access'],
  service: [...BASE_WORK_PAGES,'access'],
  parts: [...BASE_WORK_PAGES,'access']
}

check('对照 A · 10 种身份权限矩阵精确匹配期望并可渲染（防越权）', async p => {
  const actual = await p.evaluate(() => {
    const out = {}
    for(const role of Object.keys(roles)){
      nav('home')
      switchActor(role)
      out[role] = []
      for(const m of TOP_MODULES) for(const [pg] of m.items) if(maySeePage(pg)){
        nav(pg)
        if(view.p !== pg || !$('main')?.innerText.trim()) throw new Error(role + ' / ' + pg)
        out[role].push(pg)
      }
    }
    return out
  })
  assert.deepEqual(actual, EXPECTED_ROLE_PAGES)
  const total = Object.values(actual).reduce((s,a)=>s+a.length, 0)
  console.log('  '+total + ' 个角色与页面组合精确匹配独立期望矩阵')
})

check('对照 B · 检索高亮能显示正文命中，并按分节范围过滤', async p => {
  const facts = await p.evaluate(() => {
    switchActor('sales')
    search('共同查看清单')
    const hit = !!$('#orig-102 .hit-hl')
    const hidden = !fullDocText(doc(102)).includes('T-02')
    nav('home')
    switchActor('tech')
    return [hit,hidden,fullDocText(doc(102)).includes('T-02')]
  })
  assert.deepEqual(facts,[true,true,true])
})

check('R01 · 在技术稿中切换客服后，旧编辑器应卸载', async (p,click) => {
  await p.evaluate(() => { switchActor('tech'); edit(123) })
  await click('roleDialog')
  await click('switchActor','support')
  assert.deepEqual(await p.evaluate(() => [whoAmI(),!!$('#editor')]), ['support',false])
})

for(const [key,state] of [['ok','已通过'],['wait','候补']]){
  check('R02 · EN-02 应进入'+state, async (p,click) => {
    await p.evaluate(() => { switchActor('manager');nav('projects',{sub:'approve'}) })
    await click('approveEnroll','EN-02-'+key)
    await p.reload()
    assert.equal(await p.evaluate(() => db.enrollments.find(x=>x.id==='EN-02').status),state)
  })
}

check('R03 · 变更必签依据时，未编辑的默认摘要应随之更新', async (p,click) => {
  await p.evaluate(() => nav('signoff'))
  await click('openSignCreate')
  await p.selectOption('.modal [name=kbId]','102')
  assert.ok(await p.evaluate(() => $('.modal [name=summary]').value === doc(102).answer))
})

check('R03 · 技术稿发布后不能把技术摘要预填到无关的其他知识上', async (p,click) => {
  await p.evaluate(() => {switchActor('tech');edit(123)})
  await click('preflight')
  await click('submit')
  await click('audit','123')
  if (!await p.locator('#alsoSign').isVisible() || !await p.locator('#alsoSign').isEnabled()) return
  await p.check('#verified')
  await p.check('#alsoSign')
  await click('publish','123')
  const mismatch = await p.evaluate(() => {
    const f = $('[data-f=createSignoff]')
    return !!f && f.elements.kbId.value !== '123' && f.elements.summary.value === doc(123).answer
  })
  assert.equal(mismatch,false)
})

check('R04 · 20 寸轮毂回答应符合问题指定车型，引用可在原文区找到', async p => {
  const mismatches = await p.evaluate(() =>
    ['YU7','第一代 SU7','SU7 Ultra'].flatMap(m=>{
      search(m+' 选装 20 寸轮毂续航')
      const a=doc(view.ans.id)
      return a && (!docMatchesCar(a,m)||!$('#orig-'+a.id)) ? [m+' → KB-'+a.id] : []
    }))
  assert.deepEqual(mismatches,[])
})

check('R05 · 修订并发布 SOP 后，不应同时显示已替换的旧步骤与新步骤', async (p,click) => {
  const old = await p.evaluate(() => {
    edit(111)
    return doc(111).steps[0].split('｜')[1]
  })
  await p.evaluate(() => {
    const html = rt.getHTML().replace(/<ol>[\s\S]*?<\/ol>/, '<p>先核验工单，再分类转派给当日审核人。</p>')
    rt.commands.setContent(html)
  })
  await click('preflight')
  await click('submit')
  await click('audit',111)
  await p.check('#verified')
  await click('publish',111)
  await p.evaluate(() => readDoc(111))
  const text = await p.innerText('article')
  assert.match(text,/先核验工单/)
  assert.ok(!text.includes(old),'仍显示旧步骤 '+old)
})

check('R06 · 待上架的演练不能通过知识详情开始', async (p,click) => {
  await p.evaluate(() => {switchActor('sales');readDoc(104)})
  const btn = p.locator('[data-a=startCoach][data-v="DR-05"]')
  if(await btn.isVisible()) await click('startCoach','DR-05')
  assert.equal(await p.locator('[data-f=coach]').count(),0)
})

check('R06 · 提醒通知不能让学员进入待上架课程', async p => {
  await p.evaluate(() => nav('training'))
  const remind=p.locator('[data-a=remind][data-v="5"]')
  if(!await remind.isVisible() || !await remind.isEnabled())return
  await remind.click()
  await p.evaluate(() => {switchActor('testdrive');nav('inbox')})
  const msg=p.locator('[data-a=notice]').filter({hasText:'试驾合规'})
  if(await msg.count())await msg.first().click()
  assert.equal(await p.evaluate(()=>view.p==='course'&&view.id===5&&!!$('[data-a=readCourse]')),false)
})

check('R07 · KB-101 熔断后，学员诊断测应排除 DQ-1', async (p,click) => {
  await p.evaluate(() => {
    confirmRecall({id:101,reason:'模拟知识撤回'})
    switchActor('sales')
    nav('learn')
  })
  await click('openDiag')
  assert.equal(await p.locator('[name=dq_DQ-1]').count(),0)
})

check('R08 · 针对已有错题完成满分复测后，应自动核销对应补训', async (p,click) => {
  await p.evaluate(() => {switchActor('sales');nav('learn')})
  await click('openDiag')
  await p.evaluate(() => {
    const form=$('[data-f=submitDiag]')
    for(const id of form.elements.qids.value.split(',')){
      const q=db.diagQuestions.find(x=>x.id===id)
      form.elements['dq_'+id].value=String(q.ans)
    }
    form.requestSubmit()
  })
  const result = await p.evaluate(() => [
    db.readiness[0].scores['KP-P01'],db.readiness[0].scores['KP-S01'],
    ...db.remedials.filter(r=>['RM-01','RM-02'].includes(r.id)).map(r=>r.done)
  ])
  assert.deepEqual(result,[100,100,true,true])
})

check('R09 · 一线点击学知识或刷题，应留在所选知识点的学习路径', async (p,click) => {
  await p.evaluate(() => {switchActor('sales');nav('learn')})
  await click('openKp','KP-P01')
  assert.notEqual(await p.evaluate(()=>view.p),'home')
})

check('R10 · 课程解绑后，知识点详情与绑定清单应一致', async (p,click) => {
  await p.evaluate(()=>nav('kp',{kpId:'KP-D01',kpTab:'course'}))
  await click('bindKpCoursesModal','KP-D01')
  await p.locator('button[data-lk-toggle="c:2"]').click()
  await click('lkSave')
  await p.reload()
  const fact=await p.evaluate(()=>[
    classOf(2).kps.includes('KP-D01'),
    kpAssets('KP-D01').cls.some(c=>c.id===2)
  ])
  assert.deepEqual(fact,[false,false])
})

check('R11 · 从第二个挂载点开始诊断，应更新本次所测知识点', async (p,click) => {
  await p.evaluate(()=>nav('kp',{kpId:'KP-P02',kpTab:'q'}))
  await click('bindKpQsModal','KP-P02')
  await p.locator('.lk-info[data-lk-toggle="DQ-1"]').click()
  await click('lkSave')
  await click('openDiag','KP-P02')
  await p.check('[name=dq_DQ-1][value="0"]')
  await p.locator('[data-f=submitDiag] button.primary').click()
  assert.equal(await p.evaluate(()=>db.readiness[db.person].scores['KP-P02']),100)
})

check('R12 · 新发必签任务后，手机分屏应显示最新待签数', async (p,click) => {
  await click('splitPreview')
  const phone=p.frameLocator('#splitDock iframe')
  await phone.locator('.signbanner').waitFor()
  await p.evaluate(()=>{nav('signoff');openSignCreateModal(101)})
  await p.locator('[data-f=createSignoff] button.primary').click()
  const count=await p.evaluate(()=>myPendingSignoffs().length)
  const latest=phone.locator('.signbanner').filter({hasText:count+' 项'})
  await latest.waitFor({timeout:1500}).catch(()=>{})
  assert.ok((await phone.locator('.signbanner').innerText()).includes(count+' 项'))
})

check('R13 · CSV 取消勾选后应同步更新导入数且不抛异常', async p => {
  await p.evaluate(()=>nav('manage'))
  await p.click('[data-r=start]')
  await p.click('[data-import=sampleCsv]')
  await p.uncheck('#choices input[value="0"]')
  assert.match(await p.innerText('[data-import=commitCsv]'),/1/)
})

check('R14 · 店长在培训工作台上的发布能力应与上架发布页一致', async (p,click) => {
  await p.evaluate(()=>{switchActor('manager');nav('trainHome')})
  if(await p.evaluate(()=>maySeePage('publish')))return
  const button=p.locator('[data-a=togglePubClass][data-v="5"]')
  if(await button.isVisible() && await button.isEnabled())await click('togglePubClass','5')
  assert.equal(await p.evaluate(()=>classOf(5).published),false)
})

check('R15 · 备件专员的岗位诊断至少应包含一道本岗位题', async (p,click) => {
  await p.evaluate(()=>{switchActor('parts');nav('learn')})
  await click('openDiag')
  const matches=await p.evaluate(()=>{
    const keys=db.kps.filter(k=>k.positions.includes(myPosName())).map(k=>k.id)
    const ids=$('[name=qids]').value.split(',')
    return db.diagQuestions.filter(q=>ids.includes(q.id) && keys.includes(q.kp)).map(q=>q.id)
  })
  assert.ok(matches.length>0)
})

check('R16 · 客服修订自己的 KB-124 时，模板不应自动插入冲突的技术专属章节', async p => {
  await p.evaluate(()=>{switchActor('support');edit(124)})
  assert.equal(await p.evaluate(()=>richInvalid(getDraft())),false)
})

check('R17 · 总部指派补训后，目标学员应收到消息或在学习页看到任务', async p => {
  await p.evaluate(()=>{
    addRem({person:'9',kp:'KP-B01',src:'错题专项',reason:'复测到店沟通',due:today()})
    switchActor('parts')
    nav('learn')
  })
  assert.ok(await p.evaluate(()=>
    db.notices.some(n=>noticeVisible(n)&&n.text.includes('补训任务')&&n.text.includes('KP-B01')) ||
    $('main').innerText.includes('复测到店沟通')
  ))
})

check('R02 · 候补递补、分班、签到、考核有序且幂等',async p=>{
 const got=await p.evaluate(()=>{
  const e=db.enrollments.find(x=>x.id==='EN-02')
  const apply=(a,v)=>enrollmentChange(e.id,a,v)
  switchActor('manager')
  apply('wait');apply('assign','华北 1 班（北京朝阳）')
  apply('ok');apply('ok');apply('sign')
  apply('assign',db.projects[0].classes[1]);apply('grade','92')
  const before=[e.signed,e.score]
  db.person=e.person
  apply('sign');apply('sign');apply('grade','101');apply('grade','79')
  const repeat=e.grad
  apply('grade','88');apply('grade','100')
  return [before,repeat,e.grad,e.score,e.cls,e.actions.map(x=>x.action)]
 })
 assert.deepEqual(got,[[false,null],false,true,88,'华北 1 班（北京朝阳）',['wait','ok','assign','sign','grade','grade']])
})

check('R04 · 正例、排序、原文跳转和代际澄清',async(p,click)=>{
 for(const suffix of ['20寸轮毂','选装 20 英寸轮毂']){
  await p.evaluate(s=>{search('新一代 SU7 '+s);view.sort='最多浏览';render()},suffix)
  assert.equal(await p.evaluate(()=>view.ans.id),126)
  await click('jumpOrig',126)
  assert.equal(await p.locator('#orig-126 .origexpand').count(),1)
 }
 assert.equal(await p.evaluate(()=>resolveAnswer('SU7 续航').clarify),true)
})

check('R06 · 上架生效、下架阻止续练，旧提醒失效',async p=>{
 assert.deepEqual(await p.evaluate(()=>{
  const d=drillById('DR-05'),c=classOf(5)
  toggleAsset(d,false);toggleAsset(c,false);handle('remind','5')
  switchActor('testdrive')
  const n=db.notices.find(x=>x.course===5&&x.person===7)
  const ready=noticeVisible(n)&&canStudy(c)
  switchActor('sales');startCoach(d.id)
  const r=db.sessions[view.session]
  d.published=false;submitCoach({message:'已有练习记录不能再提交'})
  c.published=false;switchActor('testdrive')
  return [ready,r.answers.length,noticeVisible(n),canStudy(c)]
 }),[true,0,false,false])
})

check('R07 / R08 · 组卷后换版、缺考、重复交卷与实操隔离',async p=>{
 const facts=await p.evaluate(()=>{
  switchActor('sales')
  const answers=()=>Object.fromEntries(diagnostic.items.map(({q})=>['dq_'+q.id,String(q.ans)]))
  openDiagModal('KP-P01')
  const v=doc(101).v
  doc(101).v='9.0';submitDiag(answers())
  const stale=db.attemptLog.length
  doc(101).v=v
  db.remedials.push({...db.remedials[0],id:'practice',src:'实操回炉'})
  openDiagModal('KP-P01')
  submitDiag({})
  const missing=db.attemptLog.length
  const good=answers()
  submitDiag(good);submitDiag(good)
  return [stale,missing,db.attemptLog.length,db.remedials.filter(r=>r.evidence).map(r=>r.id),db.readiness[0].scores['KP-S01']]
 })
 assert.deepEqual(facts,[0,0,1,['RM-01'],75])
})

check('R12 · 手机端以林悦签收 KB-102，桌面仅收到一次回执',async(p,click)=>{
 await p.evaluate(()=>{db.person=1;save();render()})
 await click('splitPreview')
 const phone=p.frameLocator('#splitDock iframe')
 await phone.locator('header').waitFor()
 const before=await p.evaluate(()=>myPendingSignoffs().length)
 await p.evaluate(()=>{nav('signoff');openSignCreateModal(102)})
 await p.click('[data-f=createSignoff] button.primary')
 assert.match(await phone.locator('.signbanner').innerText(),new RegExp((before+1)+' 项'))
 await phone.locator('header [data-a=roleDialog]').click()
 await phone.locator('[data-a=switchActor][data-v=delivery]').click()
 await phone.locator('.signbanner [data-a=openSignRead]').click()
 await phone.locator('[data-a=confirmSign]').click()
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>[myPendingSignoffs().length,db.signLogs.filter(l=>l.signId===db.signoffs[0].id).map(l=>l.name)]),[before,['林悦']])
})

check('E01 · 空 SOP 暂存后重开仍不能只凭模板提审',async(p,click)=>{
 await p.evaluate(()=>edit(null,{tpl:'sop',title:'空模板测试',ref:'核验来源'}))
 await click('draft')
 await p.evaluate(()=>edit(db.review[0].id))
 await click('preflight')
 assert.equal(await p.locator('[data-a=submit]').count(),0)
 assert.deepEqual(await p.evaluate(()=>[getDraft().answer,getDraft().steps]),['',[]])
})

check('F01 · 审批、签收、诊断写入失败不提交，恢复后一次入账',async p=>{
 assert.deepEqual(await p.evaluate(async()=>{
  const original=writeLarge
  largeStore=true;writeLarge=async()=>{throw Error('模拟容量不足')}
  const e=()=>db.enrollments.find(x=>x.id==='EN-02')
  const s=myPendingSignoffs()[0]
  const state=()=>[e().status,db.signLogs.length,db.attemptLog.length,db.notices.length,db.revision]
  const before=state()
  await enrollmentChange('EN-02','ok')
  db.actor='sales';await confirmSign(s.id);db.actor='hq'
  openDiagModal('KP-P01')
  const f=Object.fromEntries(diagnostic.items.map(({q})=>['dq_'+q.id,String(q.ans)]))
  await submitDiag(f)
  const same=JSON.stringify(before)===JSON.stringify(state())
  writeLarge=original
  await submitDiag(f);db.actor='sales';await confirmSign(s.id);db.actor='hq';await enrollmentChange('EN-02','ok')
  return [same,e().status,db.signLogs.length-before[1],db.attemptLog.length]
 }),[true,'已通过',1,1])
})

check('R13 / F01 · CSV 全不选、单选、写入失败和重试',async p=>{
 await p.evaluate(()=>nav('manage'))
 await p.click('[data-r=start]');await p.click('[data-import=sampleCsv]')
 const commit=p.locator('[data-import=commitCsv]')
 for(const input of await p.locator('#choices input').all())await input.uncheck()
 assert.equal(await commit.isDisabled(),true)
 await p.check('#choices input[value="1"]')
 const before=await p.evaluate(()=>{largeStore=true;writeLarge=async()=>{throw Error('模拟写入失败')};return [db.next,db.review.length]})
 await commit.click()
 assert.deepEqual(await p.evaluate(()=>[db.next,db.review.length]),before)
 await p.evaluate(()=>{largeStore=false})
 await commit.click()
 await p.reload()
 assert.deepEqual(await p.evaluate(()=>[db.next,db.review.length]),before.map(n=>n+1))
})

for(const large of [false,true])check('U01 · 独立迁移、课程映射、回读与切回 '+(large?'IndexedDB':'小数据'),async p=>{
 await p.evaluate(async large=>{
  const old=window.getState()
  old.permissionsV1=true;delete old.permissionsV5
  old.docs=old.docs.filter(a=>a.id<126)
  old.classes=old.classes.filter(c=>c.id!==5)
  old.classes.forEach(c=>{if(c.id>5)c.id--})
  const legacy=old.classes.find(c=>c.id===5)
  legacy.role='技术';legacy.progress={4:{read:true,attempts:[[0]],passed:today()}}
  old.notices.push({text:'技术课提醒',course:5,person:4})
  old.review.unshift({...structuredClone(doc(102)),id:130,title:'旧版草稿',status:'草稿'})
  db.review.unshift({...structuredClone(doc(102)),id:130,title:'新版草稿',status:'草稿'})
  save()
  const raw=JSON.stringify(old)
  if(large){
   await new Promise((resolve,reject)=>{
    const r=indexedDB.open('zq-knowledge-content-v4',1)
    r.onupgradeneeded=()=>r.result.createObjectStore('workspace')
    r.onsuccess=()=>{
     const t=r.result.transaction('workspace','readwrite')
     t.objectStore('workspace').put(raw,oldKey)
     t.oncomplete=()=>{r.result.close();resolve()};t.onabort=reject
    }
    r.onerror=reject
   })
  }
  localStorage.setItem(oldKey,large?'{"largeKB":true}':raw)
  await previewLegacy()
 },large)
 assert.match(await p.innerText('.modal'),/KB-130/)
 await p.click('[data-a=legacyImport]')
 await p.waitForFunction(()=>typeof key!=='undefined'&&key===copyKey&&!!document.querySelector('header'))
 await p.reload()
 await p.waitForSelector('header')
 assert.deepEqual(await p.evaluate(()=>[byId(130).title,byId(130).blocks[1].access,classOf(5).k,classOf(6).k,classOf(6).progress[4].attempts,db.notices.at(-1).course,db.classes.length]),['旧版草稿','tech',127,123,[[0]],6,7])
 await p.evaluate(()=>{nav('config',{cfgSub:'data'})})
 await p.click('[data-a=workspaceSwitch]')
 await p.waitForFunction(()=>typeof key!=='undefined'&&key===primaryKey&&!!document.querySelector('header'))
 assert.deepEqual(await p.evaluate(()=>[byId(130).title,!!localStorage.getItem(oldKey),!!localStorage.getItem(copyKey)]),['新版草稿',true,true])
})


check('U01 · 旧库损坏、迁移写入失败均保留原工作区',async p=>{
 assert.deepEqual(await p.evaluate(async()=>{
  const snapshot=localStorage.getItem(primaryKey)
  localStorage.setItem(oldKey,'{"largeKB":true}')
  await previewLegacy()
  const bad=legacyPreview===null
  const raw=JSON.stringify({...db,permissionsV1:true,classes:db.classes.slice(0,4)})
  localStorage.setItem(oldKey,raw)
  await previewLegacy()
  const kb=kbStore
  kbStore=async()=>{throw Error('空间不足')}
  await importLegacy()
  kbStore=kb
  return [bad,localStorage.getItem(primaryKey)===snapshot,localStorage.getItem(oldKey)===raw,localStorage.getItem(workspaceChoice),localStorage.getItem(copyKey)]
 }),[true,true,true,null,null])
})

check('R07 · 复核题目与演练后才可恢复，旧答卷与旧课程保留',async(p,click)=>{
 const initial=await p.evaluate(()=>{
  const a=doc(101)
  a.v='2.2';a.trainReviewPending=true
  nav('ticket')
  handle('clearReviewFlag',101)
  newDiagQModal('KP-P01','DQ-1')
  return [reviewAssets(a).pending,a.trainReviewPending,assetCurrent(db.diagQuestions[0])]
 })
 assert.deepEqual(initial,[3,true,false])
 await p.click('[data-f=addDiagQ] button.primary')
 await p.evaluate(()=>newDrillModal('KP-P01','DR-01'))
 await p.click('[data-f=saveDrill] button.primary')
 assert.deepEqual(await p.evaluate(()=>[reviewAssets(doc(101)).pending,drillById('DR-01').published,db.diagQuestions[0].v,classOf(1).v]),[1,false,'2.2','2.1'])
})

check('R17 · 催办仅本人可见，错答不能核销，达标后只关本人任务',async p=>{
 assert.deepEqual(await p.evaluate(()=>{
  addRem({person:'9',kp:'KP-B01',src:'错题专项',reason:'复测到店沟通',due:today()})
  const r=db.remedials[0]
  handle('remindRem',r.id)
  const count=()=>db.notices.filter(n=>noticeVisible(n)&&n.recipient===9).length
  switchActor('sales');const other=count()
  switchActor('parts');const own=count()
  openDiagModal(r.kp);submitDiag({'dq_DQ-9':'0'})
  const failed=r.done
  openDiagModal(r.kp);submitDiag({'dq_DQ-9':'1'})
  return [other,own,failed,r.done,!!r.evidence,db.remedials.find(x=>x.id==='RM-03').done]
 }),[0,2,false,true,true,false])
})


check('R08 · 交付实操回炉只认新训练单，保留历史与真实业务单',async p=>{
 assert.deepEqual(await p.evaluate(()=>{
  const original=JSON.stringify(db.orders)
  const assign=()=>addRem({person:'1',kp:'KP-D01',src:'实操回炉',reason:'交付复测',due:today()})
  const complete=()=>{
   handle('practice','2')
   finishDelivery()
   saveBlock({resolve:'1',text:'已核实差异'})
   task().done=doc(102).steps.map((_,i)=>i)
   finishDelivery()
  }
  assign()
  switchActor('delivery');handle('course','2');handle('readCourse','2');quiz({q0:'2'})
  const examOnly=db.remedials[0].done
  complete()
  const first=db.remedials[0].evidence
  switchActor('hq');assign();switchActor('delivery');handle('course','2')
  const pending=!db.remedials[0].done&&!!$('[data-a=practice]')
  complete()
  const second=db.remedials[0].evidence
  return [examOnly,!!first,pending,!!second&&first!==second,student(classOf(2)).pastExercises.length,JSON.stringify(db.orders)===original]
 }),[false,true,true,true,1,true])
})

check('R01 / R03 · 取消离开保留未保存输入，取消切换来源保留手写摘要',async p=>{
 await p.evaluate(()=>edit(111))
 await p.fill('#editor [name=answer]','未保存的流程结论')
 await p.evaluate(()=>switchActor('support'))
 assert.deepEqual(await p.evaluate(()=>[whoAmI(),getDraft().answer]),['hq','未保存的流程结论'])
 await p.evaluate(()=>openSignCreateModal(101))
 await p.fill('.modal [name=summary]','手写内容')
 await p.selectOption('.modal [name=kbId]','102')
 assert.deepEqual(await p.evaluate(()=>[$('.modal [name=kbId]').value,$('.modal [name=summary]').value]),['101','手写内容'])
})

check('R05 · KB-102 换版，已完成单保留当时步骤，在途单要求重新核验',async p=>{
 const result=await p.evaluate(async()=>{
  const a=doc(102),old=a.steps[0],fin=db.orders[0],open=db.orders[1]
  nav('check',{order:fin.id})
  fin.done=a.steps.map((_,i)=>i);finishDelivery()
  edit(102)
  const original=pages.find(b=>b.kind==='steps')
  original.html='<ol><li>新版第一项</li><li>新版第二项</li></ol>'
  await saveDraft(true)
  audit(102);$('#verified').checked=true
  await decide(102,true);closeModal()
  nav('check',{order:fin.id})
  const prior=$('main').innerText.includes(old.split('｜')[0])
  nav('check',{order:open.id})
  return [prior,!!$('[data-a=renewList]'),doc(102).steps,active(classOf(2)),doc(102).blocks.some(b=>b.access==='tech')]
 })
 assert.deepEqual(result,[true,true,['新版第一项','新版第二项'],false,true])
})


check('R06 / R07 / R12 · 分屏课程下架与必签撤回后立即清除旧内容',async(p,click)=>{
 await click('splitPreview')
 const phone=p.frameLocator('#splitDock iframe')
 const child=p.frames().find(frame=>frame.name()==='zq-split')
 await phone.locator('header').waitFor()
 await phone.locator('[data-a=go][data-v=learn]').click().catch(async()=>{
 await child.evaluate(()=>nav('learn'))
 })
 await child.evaluate(()=>nav('course',{id:1}))
 assert.equal(await phone.locator('h2').count(),1)
 await p.evaluate(()=>toggleAsset(classOf(1),false))
 await phone.getByText('当前学员或知识版本已变化').waitFor()
 await child.evaluate(()=>{toggleAsset(classOf(1),false);nav('signoff');openSignRead('SG-01')})
 await phone.locator('.modal').waitFor()
 await p.evaluate(()=>confirmRecall({id:122,reason:'分屏回归验证'}))
 await phone.locator('.modal').waitFor({state:'detached'})
 assert.equal(await phone.getByText('必签依据已变更，请重新打开任务').count(),1)
})

check('V01 · 轻量修订 (Minor) 不触发课程/考题/演练/对外卡片级联雪崩',async(p,click)=>{
 await p.evaluate(()=>edit(101))
 assert.equal(await p.evaluate(()=>getDraft().v),'2.1')
 await p.evaluate(()=>{
  $('#newSimQ').value='新版SU7选车怎么挑'
  $('[data-a=addSimilarQ]').click()
 })
 await click('preflight')
 await click('submit')
 await click('audit','101')
 assert.equal(await p.locator('.modal input[name=changeLevel]:checked').inputValue(),'minor')
 await p.check('#verified')
 await click('publish','101')
 const fact=await p.evaluate(()=>[
  doc(101).v,
  (doc(101).compatVersions||[]).includes('2.1'),
  !!release(doc(101)),
  !!doc(101).trainReviewPending,
  active(classOf(1)),
  assetCurrent(db.diagQuestions.find(q=>q.id==='DQ-1')),
  assetCurrent(drillById('DR-01'))
 ])
 assert.deepEqual(fact,['2.1.1',true,true,false,true,true,true])
})

check('V02 · 核心改版 (Major) 递增版本并触发关联资产待复核与外卡停用',async(p,click)=>{
 await p.evaluate(()=>{edit(101);$('#editor [name=answer]').value='新一代 SU7 核心口径已更新（Major 验证）'})
 await click('preflight')
 await click('submit')
 await click('audit','101')
 assert.equal(await p.locator('.modal input[name=changeLevel]:checked').inputValue(),'major')
 await p.check('#verified')
 await click('publish','101')
 const fact=await p.evaluate(()=>[
  doc(101).v,
  (doc(101).compatVersions||[]).length,
  !!release(doc(101)),
  !!doc(101).trainReviewPending,
  active(classOf(1)),
  assetCurrent(db.diagQuestions.find(q=>q.id==='DQ-1')),
  assetCurrent(drillById('DR-01'))
 ])
 assert.deepEqual(fact,['2.2',0,false,true,false,false,false])
})

check('A01 · 总部运营与零售顾问陈晓的学员档案彻底隔离',async(p,click)=>{
 const beforeSales=await p.evaluate(()=>structuredClone(db.readiness[0]))
 await p.evaluate(()=>{nav('learn');openDiagModal('KP-P01')})
 await p.evaluate(()=>{
  const f=$('[data-f=submitDiag]')
  for(const id of f.elements.qids.value.split(',')){
   const q=db.diagQuestions.find(x=>x.id===id)
   f.elements['dq_'+id].value=String(q.ans)
  }
  f.requestSubmit()
 })
 const after=await p.evaluate(()=>({
  hqPerson:db.person,
  hqPos:current()[1],
  hqScore:db.readiness[db.person]?.scores?.['KP-P01'],
  salesReadiness:db.readiness[0]
 }))
 assert.equal(after.hqPerson,10)
 assert.equal(after.hqPos,'总部运营')
 assert.equal(after.hqScore,100)
 assert.deepEqual(after.salesReadiness,beforeSales)
})

check('U02 · 统一单框编辑器自动识别标题并支持悬浮锁 Popover 标题维度控权',async p=>{
 await p.evaluate(()=>edit(101))
 const headCount=await p.locator('#pageList .toc-sec-item').count()
 assert.ok(headCount>=2)
 await p.locator('#pageList [data-sec-pop-open="1"]').click({force:true})
 await p.locator('#secPermPop [data-sec-pick="1:tech"]').click()
 const fact=await p.evaluate(()=>[
  pages[1].access,
  $('#headBadges .head-badge-pill[data-value="1"]')?.getAttribute('data-sec-badge')
 ])
 assert.deepEqual(fact,['tech','仅技术'])
})

check('U03 · 独立全页新建学习项目（含类型联动与线下报名分班）可发布落地',async(p,click)=>{
 await p.evaluate(()=>openProjectForm())
 assert.equal(await p.evaluate(()=>view.p),'projectForm')
 await click('pfType','新人训')
 await p.fill('[name=pf_name]','2026 冬季新人认证全页测试营')
 await click('submitProjectForm')
 const created=await p.evaluate(()=>db.projects[0])
 assert.equal(created.name,'2026 冬季新人认证全页测试营')
 assert.equal(created.type,'新人训')
 assert.equal(created.hasOffline,true)
 assert.equal(created.signup,'报名制')
})

check('U04 · 员工 5 维双圈能力雷达在人员大盘、个人档案与我的学习正常渲染',async(p,click)=>{
 await p.evaluate(()=>nav('stats',{statSub:'people'}))
 assert.ok(await p.locator('.radar-box svg polygon').count()>=5)
 await click('openPerson','0')
 assert.ok(await p.locator('.modal .radar-box svg polygon').count()>=5)
 await p.locator('.modal [data-a=close]').click()
 await p.evaluate(()=>{switchActor('sales');nav('learn')})
 assert.ok(await p.locator('.radar-box svg polygon').count()>=5)
})

check('U05 · Editor v3 多源混排 + 6 档唯一密级 + AI 防受限泄密 + 统一大屏预览与前置鉴权搜问',async(p,click)=>{
 await click('pickTemplate')
 await click('createWithTpl','manual')
 // 1. 唯一 6 档密级开关联动对客话术区
 assert.equal(await p.locator('#sayZone.is-hidden').count(),0)
 await p.selectOption('[name=aclTier]','staff_int')
 assert.equal(await p.locator('#sayZone.is-hidden').count(),1)
 await p.selectOption('[name=aclTier]','staff_pub')
 assert.equal(await p.locator('#sayZone.is-hidden').count(),0)
 // 2. 同篇混挂 PDF + 飞书 + HTML 三种异构素材不互斥
 await p.evaluate(()=>{loadSourceSample('file');loadSourceSample('feishu');loadSourceSample('html')})
 assert.equal(await p.locator('.src-card').count(),3)
 assert.equal(await p.locator('iframe.html-sandbox').count(),1)
 // 3. AI 一键补齐基于公开正文+公开素材，严格隔离技术受限页
 await click('aiAutofillAll')
 const filled=await p.evaluate(()=>({
  answer:$('#editor [name=answer]').value,
  redline:$('#editor [name=redline]').value,
  cars:getDraft().cars,
  positions:getDraft().positions,
  simLen:(view.data.similarQs||[]).length
 }))
 assert.ok(filled.answer.includes('902 km'))
 assert.ok(!filled.answer.includes('低温标定参数'))
 assert.ok(filled.redline.includes('严禁'))
 assert.ok(filled.cars.includes('新一代 SU7')&&filled.cars.includes('YU7'))
 assert.ok(filled.simLen>=3)
 // 4. 统一预览随时直达（无需填完必填项），含受限占位框与 AI 搜问前置鉴权
 await click('openUnifiedPreview')
 await p.selectOption('#pvActor','sales')
 assert.match(await p.locator('.modal').innerText(),/仅技术.*已隐藏/)
 await click('pvTab','probe')
 await p.selectOption('#pvProbeActor','sales')
 await p.fill('#pvProbeQ','低温标定参数')
 await click('runPvProbe')
 assert.match(await p.locator('#pvProbeBox').innerText(),/权限隔离|已拦截/)
 await p.fill('#pvProbeQ','奇怪的口语新问法')
 await click('runPvProbe')
 await p.locator('[data-a=probeAddSimQ]').click()
 assert.ok(await p.evaluate(()=>view.data.similarQs.includes('奇怪的口语新问法')))
})

check('U06 · 电子发票 AI 防 OCR 直灌 & 推荐岗位→知识点 6 态动态联动与冲突硬拦截',async(p,click)=>{
 // 1. 电子发票体裁路由：自然语言摘要 + 脱敏隐藏票号 + 不误抓“不得涂改”成红线
 await p.evaluate(()=>{edit(null,{tpl:'manual',blocks:[freshPage('<p></p>','正文内容')]});loadSourceSample('invoice')})
 await click('aiAutofillAll')
 const inv=await p.evaluate(()=>({
  answer:$('#editor [name=answer]').value,
  redline:getDraft().redline,
  hint:view.data.aiHint
 }))
 assert.match(inv.answer,/电子发票.*归档件/)
 assert.ok(inv.answer.includes('****'))
 assert.ok(!inv.answer.includes('销售方信息统一社会信用代码'))
 assert.equal(inv.redline,'')
 assert.match(inv.hint,/电子发票/)
 // 2. 推荐岗位→KP 6 态联动：切到仅技术专员进入 S1；绑 KP-P01 后去零售切交付进入 S5 冲突并硬拦截提审
 await p.evaluate(()=>{
  view.data=getDraft()
  view.data.title='岗位联动冲突校验测试文档'
  view.data.ref='测试规范'
  view.data.positions=['技术专员']
  view.data.kps=[]
  render(true)
 })
 assert.match(await p.locator('#kpDynamicBox').innerText(),/暂未启用通用知识点体系/)
 await p.evaluate(()=>{
  view.data.positions=['交付专员']
  view.data.kps=['KP-P01']
  render(true)
 })
 assert.match(await p.locator('#kpDynamicBox').innerText(),/岗位与知识点冲突/)
 await click('preflight')
 assert.equal(await p.locator('.modal').count(),0)
 await click('fixKpRemoveConflict')
 assert.deepEqual(await p.evaluate(()=>view.data.kps),[])
 await click('preflight')
 assert.equal(await p.locator('.modal').count(),1)
})
