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
    const click = async (a,v) => {
      if (a === 'pickTemplate' && v == null) {
        const loc = p.locator('header [data-a="pickTemplate"]:visible, main [data-a="newDirectCanvas"]:visible').first();
        if (await loc.count()) return loc.click();
        return p.evaluate(() => handle('pickTemplate'));
      }
      return p.locator('[data-a="'+a+'"]'+(v == null ? '' : '[data-v="'+v+'"]')).first().click();
    }
    await run(p,click)

  })
}

const BASE_WORK_PAGES = ['home','ai','lib','models','compare','coach','mySignoff','learn','tasks']
const EXPECTED_ROLE_PAGES = {
  hq: [...BASE_WORK_PAGES,'manage','review','vehAdmin','catalogCfg','signoff','access','ticket','kbConfig','trainHome','kp','projects','storeCoach','stats','trainConfig'],
  regional: [...BASE_WORK_PAGES,'signoff','access','ticket','trainHome','kp','projects','storeCoach','stats'],
  manager: [...BASE_WORK_PAGES,'signoff','access','ticket','trainHome','kp','projects','storeCoach','stats'],
  tech: [...BASE_WORK_PAGES,'manage','review','vehAdmin','signoff','access','ticket','trainHome','kp','projects','storeCoach','stats'],
  support: [...BASE_WORK_PAGES,'manage','review','vehAdmin','signoff','access','ticket','trainHome','kp','projects','storeCoach','stats'],
  sales: [...BASE_WORK_PAGES],
  testdrive: [...BASE_WORK_PAGES],
  dcc: [...BASE_WORK_PAGES],
  delivery: [...BASE_WORK_PAGES],
  service: [...BASE_WORK_PAGES],
  parts: [...BASE_WORK_PAGES]
}

check('对照 A · 11 种身份权限矩阵精确匹配期望并可渲染（防越权）', async p => {
  const { actual, cfgCheck, legacyCheck } = await p.evaluate(() => {
    const out = {}
    const cfg = {}
    const legacy = {}
    for(const role of Object.keys(roles)){
      nav('home')
      switchActor(role)
      out[role] = []
      for(const m of TOP_MODULES) for(const [pg] of m.items) if(maySeePage(pg)){
        nav(pg)
        if(view.p !== pg || !$('main')?.innerText.trim()) throw new Error(role + ' / ' + pg)
        out[role].push(pg)
      }
      cfg[role] = maySeePage('config')
      if(cfg[role]){
        nav('config')
        if(view.p !== 'config' || !$('main')?.innerText.trim()) throw new Error(role + ' / config')
      }
      // 校验已收敛的旧路由 topics / publish / training 权限拦截不削弱
      legacy[role] = {
        topics: maySeePage('topics'),
        publish: maySeePage('publish'),
        training: maySeePage('training')
      }
    }
    return { actual: out, cfgCheck: cfg, legacyCheck: legacy }
  })
  assert.deepEqual(actual, EXPECTED_ROLE_PAGES)
  for(const role of Object.keys(EXPECTED_ROLE_PAGES)){
    assert.equal(cfgCheck[role], role === 'hq', `全局设置 config 仅总部可见: ${role}`)
    const isOwn = ['hq','tech','support'].includes(role)
    const isMgmtOrOwn = ['hq','regional','manager','tech','support'].includes(role)
    assert.equal(legacyCheck[role].publish, isOwn, `旧路由 publish 仅维护者可见: ${role}`)
    assert.equal(legacyCheck[role].topics, isMgmtOrOwn, `旧路由 topics 仅管理与维护者可见: ${role}`)
    assert.equal(legacyCheck[role].training, isMgmtOrOwn, `旧路由 training 仅管理与维护者可见: ${role}`)
  }
  const total = Object.values(actual).reduce((s,a)=>s+a.length, 0)
  console.log('  '+total + ' 个角色与页面组合精确匹配独立期望矩阵（含全局设置与旧路由鉴权）')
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
    await p.evaluate(() => { switchActor('hq');nav('projects',{sub:'approve'}) })
    await click('approveEnroll','EN-02-'+key)
    await p.reload()
    assert.equal(await p.evaluate(() => db.enrollments.find(x=>x.id==='EN-02').status),state)
  })
}

check('R02 · 店长本店报名审批放行且跨店越权硬拦截（Item 48 B-12）', async (p, click) => {
  const r = await p.evaluate(() => {
    switchActor('manager')
    const prj = db.projects.find(x => x.id === 'PRJ-01')
    db.enrollments.unshift({ id: 'EN-MGR-OWN', projId: prj.id, person: 0, name: '陈晓', pos: '零售顾问', city: '上海', status: '待审批', cls: '', signed: false, score: null, grad: false, at: today(), actions: [] })
    const ownEn = db.enrollments.find(x => x.id === 'EN-MGR-OWN')
    const ownAllowed = enrollmentAllowed(ownEn, prj, 'ok') && enrollmentInScope(ownEn)
    enrollmentChange('EN-MGR-OWN', 'ok')
    const ownAfter = ownEn.status
    const crossEn = db.enrollments.find(x => x.id === 'EN-02')
    const crossScope = enrollmentInScope(crossEn)
    const crossAllowed = enrollmentAllowed(crossEn, prj, 'ok')
    enrollmentChange('EN-02', 'ok')
    return { ownAllowed, ownAfter, crossScope, crossAllowed, crossAfter: crossEn.status }
  })
  assert.deepEqual(r, { ownAllowed: true, ownAfter: '已通过', crossScope: false, crossAllowed: false, crossAfter: '待审批' })
})

check('R03 · 变更必签依据时，未编辑的默认摘要应随之更新', async (p,click) => {
  await p.evaluate(() => nav('signoff'))
  await click('openSignCreate')
  await p.selectOption('form[data-f=createSignoff] [name=kbId]','102')
  assert.ok(await p.evaluate(() => $('form[data-f=createSignoff] [name=summary]').value === doc(102).answer))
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
  await click('switchReviewerIdentity',111)
  while (await p.locator('[data-a=advanceApprovalStep]').count()) {
    await click('advanceApprovalStep',111)
  }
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
  await p.evaluate(()=>{db.person=0;save();render()})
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
  await p.click('[data-a=toggleCreateDd]')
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
  switchActor('hq')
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
  db.actor='sales';db.person=0
  const s=myPendingSignoffs()[0]
  const state=()=>[e().status,db.signLogs.length,db.attemptLog.length,db.notices.length,db.revision]
  const before=state()
  await enrollmentChange('EN-02','ok')
  db.actor='sales';db.person=0;await confirmSign(s.id);db.actor='hq';db.person=10
  openDiagModal('KP-P01')
  const f=Object.fromEntries(diagnostic.items.map(({q})=>['dq_'+q.id,String(q.ans)]))
  await submitDiag(f)
  const same=JSON.stringify(before)===JSON.stringify(state())
  writeLarge=original
  await submitDiag(f);db.actor='sales';db.person=0;await confirmSign(s.id);db.actor='hq';db.person=10;await enrollmentChange('EN-02','ok')
  return [same,e().status,db.signLogs.length-before[1],db.attemptLog.length]
 }),[true,'已通过',1,1])
})

check('R13 / F01 · CSV 全不选、单选、写入失败和重试',async p=>{
 await p.evaluate(()=>nav('manage'))
 await p.click('[data-a=toggleCreateDd]');await p.click('[data-r=start]');await p.click('[data-import=sampleCsv]')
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
 await p.evaluate(()=>{dirty=false;openSignCreateModal(101)})
 await p.fill('form[data-f=createSignoff] [name=summary]','手写内容')
 await p.selectOption('form[data-f=createSignoff] [name=kbId]','102')
 assert.deepEqual(await p.evaluate(()=>[$('form[data-f=createSignoff] [name=kbId]').value,$('form[data-f=createSignoff] [name=summary]').value]),['101','手写内容'])
})

check('R05 · KB-102 换版，已完成单保留当时步骤，在途单要求重新核验',async p=>{
 const result=await p.evaluate(async()=>{
  const a=doc(102),old=a.steps[0]
  switchActor('delivery')
  handle('course','2');handle('readCourse','2');quiz({q0:'2'})
  handle('practice','2')
  saveBlock({resolve:'1',text:'已核实差异'})
  task().done=a.steps.map((_,i)=>i);finishDelivery()
  switchActor('hq')
  edit(102)
  const original=pages.find(b=>b.kind==='steps')
  original.html='<ol><li>新版第一项</li><li>新版第二项</li></ol>'
  await saveDraft(true)
  db.person=11
  audit(102)
  while($('[data-a=advanceApprovalStep]'))handle('advanceApprovalStep','102')
  $('#verified').checked=true
  await decide(102,true);closeModal()
  switchActor('delivery')
  nav('check',{practice:2})
  const prior=$('main').innerText.includes(old.split('｜')[0])
  student(classOf(2)).exercise={tasks:[],ix:1,v:'3.0',who:'本人提车',note:'在途训练单',block:'',done:[0,1],events:['培训模拟单 · 仅供实操']}
  nav('check',{practice:2})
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
 await click('switchReviewerIdentity','101')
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
 await p.evaluate(()=>edit(101))
 await p.evaluate(()=>{$('#editor [name=answer]').value='新一代 SU7 核心口径已更新（Major 验证）'})
 await click('preflight')
 await click('submit')
 await click('audit','101')
 await click('switchReviewerIdentity','101')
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

check('U05 · 导入仅预览 vs 转为手工编辑 + 正文红线话术同步 + AI 隔离与统一预览前置鉴权',async(p,click)=>{
 // 1. 导入演示 PDF 讲义（含受限技术页）-> 直接进入仅预览模式（不显示富文本工具栏）
 await p.evaluate(()=>nav('manage'))
 await p.click('[data-a=toggleCreateDd]')
 await p.click('[data-r=start]')
 await p.click('[data-import=samplePdf]')
 await p.click('[data-import=commit]')
 assert.equal(await p.evaluate(()=>view.data?.contentMode),'import')
 assert.equal(await p.locator('#paper').count(),0)
 assert.equal(await p.locator('.imp-pv-sec').count(),3)
 // 2. AI 帮我填读取公开页，严禁读取受限第 3 页「低温标定参数」，填好独立摘要与属性
 await click('aiAutofillAll')
 const filled=await p.evaluate(()=>({
  answer:$('#editor [name=answer]').value,
  redline:getDraft().redline,
  cars:getDraft().cars,
  positions:getDraft().positions,
  simLen:(view.data.similarQs||[]).length
 }))
 assert.ok(filled.answer.includes('902 km'))
 assert.ok(!filled.answer.includes('低温标定参数'))
 assert.ok(filled.redline.includes('严禁'))
 assert.ok(filled.cars.includes('新一代 SU7')&&filled.cars.includes('YU7'))
 assert.ok(filled.simLen>=3)
 // 3. 转为手工编辑并快捷加入「对客话术」正文标题，保存后自动同步提取到 a.say
 p.once('dialog',d=>d.accept())
 await click('convertImportToManual')
 assert.equal(await p.evaluate(()=>view.data?.contentMode),'manual')
 assert.equal(await p.locator('#paper .ProseMirror').count(),1)
 await p.evaluate(()=>addSpecialSectionToBody('say'))
 await p.evaluate(()=>{
  const s=pages.find(b=>isSayHeading(b.label))
  if(s)s.html='<p>门店实车配有热泵空调，欢迎预约试驾体验真实表现。</p>'
  view.data.blocks=pages
 })
 assert.ok(await p.evaluate(()=>getDraft().say.includes('欢迎预约试驾')))
 // 4. 统一预览：显示隐藏节占位，AI 搜问测试前置鉴权拦截受限词
 await click('openUnifiedPreview')
 await p.selectOption('#pvActor','sales')
 assert.match(await p.locator('.modal').innerText(),/此节对当前身份不可见.*仅技术/)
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

check('U06 · 电子发票 AI 防乱码脱敏提取 & 知识点与知识编辑/阅读解耦',async(p,click)=>{
 await p.evaluate(()=>nav('manage'))
 await p.click('[data-a=toggleCreateDd]')
 await p.click('[data-r=start]')
 await p.click('[data-import=sampleInvoice]')
 await p.click('[data-import=commit]')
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
 // 编辑页右栏默认展开并支持关联知识点入口，阅读页保持纯净，知识点中心维护全量绑定
 assert.equal(await p.locator('#edField_kps [data-a=pickDocKpModal]').count(),1)
 await p.evaluate(()=>{dirty=false;readDoc(101)})
 assert.equal(await p.locator('.kp-mount-box,[data-a=manageDocKp]').count(),0)
 await p.evaluate(()=>nav('kp',{kpId:'KP-P01',kpTab:'std'}))
 assert.equal(await p.locator('[data-a=bindKpDocsModal]').count(),1)
})

check('U07 · 精简导入弹窗、编辑页、预览与提交弹窗界面无禁用术语',async(p,click)=>{
 const banRe=/(活源|素材|\bsources\b|密级|6\s*档|S[0-5]\b|6\s*态|AI\s*一键补齐|体裁路由|OCR\s*熔断|compatVersions|权限\s*5\s*合\s*1|粒度|多体系)/
 const standaloneCode=/\b(KP|KB)\b/
 const checkVisible=async(loc,label)=>{
  const txt=await p.evaluate(sel=>{
   const el=document.querySelector(sel)
   if(!el)return ''
   const clone=el.cloneNode(true)
   clone.querySelectorAll('#paper .ProseMirror, .imp-pv-list, #edCommentsBox, input, textarea').forEach(x=>x.remove())
   return clone.innerText.replace(/(?:KB|KP)-[A-Za-z0-9]+/g,'')
  },loc)
  assert.ok(!banRe.test(txt),`${label} 含禁用术语: ${txt.match(banRe)?.[0]}`)
  assert.ok(!standaloneCode.test(txt),`${label} 含未转白话的缩写: ${txt.match(standaloneCode)?.[0]}`)
 }
 await p.evaluate(()=>openSlimImportModal())
 await checkVisible('.modal','精简导入弹窗')
 await p.locator('.modal [data-a=close]').first().click()
 await click('pickTemplate')
 await checkVisible('#editor','编辑页')
 await click('openTemplateGallery')
 await click('applyTplFromGallery','builtin:sop')
 await p.evaluate(()=>{
  view.data=getDraft();view.data.title='术语扫描测试SOP';view.data.cars=['全车系'];view.data.positions=['交付专员']
  pages[1].html='<ol><li>步骤一：核对订单</li></ol>';view.data.blocks=pages;render(true)
 })
 await click('openUnifiedPreview')
 await checkVisible('.modal','统一预览')
 await p.locator('.modal [data-a=close]').first().click()
 await click('preflight')
 await checkVisible('.modal','提交审核弹窗')
})

check('U08 · 顶栏直达编辑画布、精简导入弹窗零重复项、自动推荐类型与不留空草稿机制',async(p,click)=>{
 await p.evaluate(()=>nav('manage'))
 const beforeCount=await p.evaluate(()=>db.review.length)
 await p.locator('.tree-add-btn[data-a="pickTemplateInFolder"][data-v="deliv-pdi"]').click({force:true})
 assert.equal(await p.evaluate(()=>$('#editor [name=folder]').value),'deliv-pdi')
 assert.equal(await p.evaluate(()=>db.review.length),beforeCount)
 // 未做任何修改直接返回，不弹窗且不留空草稿
 await click('edReturnBack')
 assert.equal((await p.evaluate(()=>[view.p,db.review.length]))[1],beforeCount)
 // 顶栏「新建知识」直达编辑画布，不弹巨型前置表
 await click('pickTemplate')
 assert.equal(await p.locator('#editor').count(),1)
 assert.equal(await p.locator('#newKnowledgeModal').count(),0)
 assert.equal(await p.locator('.ed-starter-strip').count(),1)
 // 未做任何修改直接返回，不弹窗且不留空草稿
 await click('edReturnBack')
 assert.equal((await p.evaluate(()=>[view.p,db.review.length]))[1],beforeCount)
 // 打开精简导入弹窗：移除目录/场景/权威度/知识类型重复项，载入演示 PDF 自动推荐 SOP 并直入只读预览态
 await p.evaluate(()=>openSlimImportModal())
 assert.equal(await p.locator('#newModalFolder,input[data-k=newSceneChk],[data-a=pickNewAuthority],[data-a=pickNewTpl]').count(),0)
 await click('newModalDemoPdf')
 assert.equal(await p.evaluate(()=>newModalState.recommendedTpl),'sop')
 await click('startNewDoc')
 assert.equal(await p.evaluate(()=>view.data?.contentMode),'import')
 assert.equal(await p.locator('#paper').count(),0)
 assert.equal(await p.locator('.imp-pv-sec').count(),3)
 // 快速录 QA 直达手工录入页
 await p.evaluate(()=>{dirty=false;nav('manage')})
 await click('toggleCreateDd')
 await click('newQa')
 assert.equal((await p.evaluate(()=>[view.p,tplOf(view.data).id,view.data?.contentMode])).join(':'),'edit:qa:manual')
})

check('U09 · 手工录入切换类型、权限继承、城市贴士/红线/话术并入正文同步与单步撤销',async(p,click)=>{
 await p.evaluate(()=>edit(null,{tpl:'sop',title:'切换与正文同步测试',blocks:[
  freshPage('<p>准备身份证</p>','前置条件与准备'),
  freshPage('<p>内部故障原因说明</p>','异常处理','demo','tech'),
  freshPage('<p>严禁口头承诺固定利率。</p>','合规红线'),
  freshPage('<p>您好，金融方案请以小程序实时试算为准。</p>','对客话术'),
  freshPage('<p>上海：需核对当期置换补贴窗口</p>','城市差异贴士')
 ]}))
 // 正文标题自动同步提取到红线、话术、城市贴士字段
 const synced=await p.evaluate(()=>{const d=getDraft();return [d.redline,d.say,d.regionNotes?.['上海']]})
 assert.deepEqual(synced,['严禁口头承诺固定利率。','您好，金融方案请以小程序实时试算为准。','需核对当期置换补贴窗口'])
 // 切换知识类型并继承严格范围锁
 await click('toggleTypeMenu')
 await click('pickSwitchType','policy')
 assert.match(await p.locator('#switchTypeModal').innerText(),/继承「仅技术」范围/)
 await click('confirmSwitchType')
 assert.equal(await p.evaluate(()=>tplOf(view.data).id),'policy')
 assert.equal(await p.evaluate(()=>pages.find(b=>b.label==='例外条款与红线')?.access),'tech')
 // 单步撤销恢复为 SOP
 await p.evaluate(()=>richAction('undo'))
 assert.equal(await p.evaluate(()=>tplOf(view.data).id),'sop')
})

check('U10 · 扫描页待校对图片预览兜底、引用飞书顶部展示与一键同步更新',async(p,click)=>{
 // 1. 无文本扫描页 PDF -> 导入仅预览并展示扫描件待核对原图，不污染 AI 摘要
 const pdfPage=await browser.newPage()
 await pdfPage.setContent('<div style="width:280px;height:140px;background:#fef3c7;border:2px solid #f59e0b"></div>')
 const scanBuf=await pdfPage.pdf()
 await pdfPage.close()
 await p.evaluate(()=>nav('manage'))
 await p.click('[data-a=toggleCreateDd]')
 await p.click('[data-r=start]')
 await p.setInputFiles('#uploadDoc',{name:'scan.pdf',mimeType:'application/pdf',buffer:scanBuf})
 await p.click('[data-import=commit]')
 assert.equal(await p.locator('.imp-pv-img img').count(),1)
 assert.match(await p.locator('.imp-pv-sec').innerText(),/扫描件 · 待核对/)
 // 2. 导入飞书演示快照 -> 顶部来源条清晰展示引用飞书 + 点击一键同步最新快照
 await p.evaluate(()=>{dirty=false;nav('manage')})
 await p.click('[data-a=toggleCreateDd]')
 await p.click('[data-r=start]')
 await p.click('[data-import=link]')
 await p.click('[data-import=loadDemoFeishu]')
 await p.click('[data-import=commit]')
 assert.match(await p.locator('.ed-src-banner.is-feishu').innerText(),/引用飞书文档/)
 await click('syncImportedFeishu')
 assert.match(await p.locator('.imp-pv-list').innerText(),/暴雨积水路段规避/)
})

check('U11 · 生效时间与失效时间维护、顶部状态展露与定时待生效发布拦截',async(p,click)=>{
 await p.evaluate(()=>edit(null,{tpl:'policy',folder:'sales-fin',title:'2027 一月金融贴息预配置',answer:'2027 年 1 月 10 日起执行低息补贴，不可与大客户折扣叠加。',ref:'2027商政通知',blocks:[
  freshPage('<p>2027 年 1 月 10 日起执行低息补贴政策。</p>','政策口径与门槛'),
  freshPage('<p>不可与线下大客户折扣叠加</p>','例外条款与红线')
 ]}))
 // 1. 失效早于生效时强阻断校验
 await p.fill('#editor [name=start]','2027-01-10')
 await p.fill('#editor [name=end]','2027-01-05')
 await p.evaluate(()=>updateReadinessPillOnly())
 assert.match(await p.locator('#edReadinessBadge').innerText(),/还差/)
 await click('toggleReadinessPop')
 assert.match(await p.locator('#edReadinessPop').innerText(),/失效时间不能早于生效时间/)
 // 2. 修正为未来定时生效 -> 顶部摘要芯片高亮展示，发布进入「待生效」队列且不进入一线检索
 await p.fill('#editor [name=end]','2027-02-28')
 assert.match(await p.locator('.ed-meta-chips').innerText(),/2027-01-10 ~ 2027-02-28（待生效）/)
 const newId=await p.evaluate(()=>db.next)
 await click('preflight')
 await click('submit')
 await click('audit',String(newId))
 await click('switchReviewerIdentity',String(newId))
 while(await p.locator('[data-a=advanceApprovalStep]').count()){
  await click('advanceApprovalStep',String(newId))
 }
 await p.check('#verified')
 await click('publish',String(newId))
 assert.equal(await p.evaluate(id=>docStatusLabel(doc(id)),newId),'待生效')
 assert.equal(await p.evaluate(id=>valid(doc(id)),newId),false)
 await p.evaluate(id=>readDoc(id),newId)
 assert.match(await p.locator('#toast').innerText(),/将于 2027-01-10 生效/)
})

check('U12 · 右栏 4 组默认全展开无「更多设置」折叠、含关联知识点与摘要提取、标题卡片置顶正文上方',async(p,click)=>{
 await p.evaluate(()=>edit(null,{tpl:'qa',folder:'prod-su7',title:'布局验证QA'}))
 // 不存在旧收起抽屉、「更多设置」折叠按钮、城市贴士(0)、来源记录与独立适用岗位字段
 assert.equal(await p.locator('#edAutoGroup,#edMoreGroup,#edMorePropsBody,[data-a=toggleEdMoreProps],#edField_regionNotes,#edField_sourceRecords,#edField_positions').count(),0)
 assert.equal(await p.locator('#customPosBox').isVisible(),false)
 assert.match(await p.locator('#scopeReach').innerText(),/默认全员适用/)
 // 全部 4 组重要字段默认直接可见，无需展开折叠
 assert.equal(await p.locator('#editor [name=folder]').isVisible(),true)
 assert.equal(await p.locator('#edField_cars').isVisible(),true)
 assert.equal(await p.locator('#edField_kps').isVisible(),true)
 assert.equal(await p.locator('#editor [name=answer]').isVisible(),true)
 assert.equal(await p.locator('#newSimQ').isVisible(),true)
 assert.equal(await p.locator('#editor [name=start]').isVisible(),true)
 assert.equal(await p.locator('#editor [name=end]').isVisible(),true)
 assert.equal(await p.locator('#editor [name=ref]').isVisible(),true)
 // 标题与元信息卡片位于富文本编辑器正上方
 const order=await p.evaluate(()=>{
  const s=$('.ed-title-card').getBoundingClientRect().top
  const r=$('.writing-flow').getBoundingClientRect().top
  return s<r
 })
 assert.equal(order,true)
})

check('U13 · 实时还差 N 项徽标、跳转定位与敏感信息说明放行记入审计',async(p,click)=>{
 await p.evaluate(()=>edit(null,{tpl:'qa',folder:'prod-su7',cars:[],positions:[],title:'实时校验测试',blocks:[freshPage('<p>联系测试手机 13812345678</p>','核心回答与对客段落')]}))
 assert.match(await p.locator('#edReadinessBadge').innerText(),/还差/)
 await click('toggleReadinessPop')
 await click('exemptPiiPrompt')
 await p.fill('.modal [name=reason]','测试虚构示例手机号')
 await p.click('.modal button.primary')
 assert.ok(await p.evaluate(()=>db.securityLog.some(l=>l.label.includes('敏感号码示例数据放行'))))
 assert.ok(!await p.evaluate(()=>getReadinessChecks(getDraft()).some(c=>c.id==='C12')))
})

check('U16 · 二次编辑各状态、修订模式实时影响预判、放弃修订、撤回与归档恢复',async(p,click)=>{
 // 1. 已发布 KB-101 点编辑进入修订模式
 await p.evaluate(()=>edit(101))
 assert.match(await p.locator('#edRevBar').innerText(),/修订中 · 基于 v2\.1/)
 await p.fill('#editor [name=answer]','新一代 SU7 核心口径变更（测试影响面）')
 await p.evaluate(()=>updateRevBarDom())
 assert.match(await p.locator('#edRevBar').innerText(),/核心改版/)
 await click('openRevImpactDrawer')
 assert.match(await p.locator('.modal').innerText(),/下游影响范围/)
 await p.locator('.modal [data-a=close]').first().click()
 // 放弃修订不破坏线上版本
 await click('toggleEdMore')
 p.once('dialog',d=>d.accept())
 await click('abandonRevision')
 assert.equal(await p.evaluate(()=>doc(101).v),'2.1')
 // 2. 已归档恢复为草稿
 await p.evaluate(()=>{doc(105).archived=true})
 await p.evaluate(()=>edit(105))
 assert.match(await p.locator('.modal').innerText(),/恢复为草稿/)
 await click('restoreArchived','105')
 assert.equal(await p.evaluate(()=>view.p),'edit')
 // 3. 待审核未开始批注可撤回并修改
 await p.evaluate(()=>edit(126))
 await click('preflight')
 await click('submit')
 await p.evaluate(()=>edit(126))
 assert.match(await p.locator('.modal').innerText(),/撤回并修改/)
 await click('withdrawPendingToDraft','126')
 assert.equal((await p.evaluate(()=>[view.p,byId(126).status])).join(':'),'edit:草稿')
})

check('U17 · 审核退回意见贴到段落旁、回复与标记已解决回传审核页',async(p,click)=>{
 await p.evaluate(()=>edit(101))
 await click('preflight')
 await click('submit')
 await click('audit','101')
 await p.locator('[data-a=addAuditComment]').first().click()
 await p.fill('#auditCmBody','请核实 19 英寸轮毂描述')
 await click('saveAuditComment','101:0')
 await p.fill('.modal textarea[name=opinion]','按段落批注修改后重提')
 await click('reject','101')
 await p.evaluate(()=>edit(101))
 assert.match(await p.locator('#editor').innerText(),/已退回 · 1 条意见待处理/)
 assert.match(await p.locator('#edCommentsBox').innerText(),/请核实 19 英寸轮毂描述/)
 await p.locator('[data-a=resolveReviewComment][data-v="0"]').click()
 await click('preflight')
 await click('submit')
 await click('audit','101')
 assert.match(await p.locator('.modal').innerText(),/已解决/)
})

check('U18 · 跨角色编辑占用提示与只读另存为我的草稿',async(p,click)=>{
 await p.evaluate(()=>{switchActor('tech');edit(125)})
 await p.evaluate(()=>{switchActor('support');edit(125)})
 assert.match(await p.locator('#editor').innerText(),/正在编辑/)
 assert.equal(await p.evaluate(()=>!!view.data.readOnly),true)
 await click('saveAsMyDraft')
 assert.equal((await p.evaluate(()=>[view.data.readOnly,view.data.authorRole])).join(':'),'false:support')
})

check('U19 · 谁能看与适用岗位合一：默认可见即适用，仅指定岗位可见彻底隐藏非适用岗位',async(p,click)=>{
 await p.evaluate(()=>{
  switchActor('hq')
  edit(null,{tpl:'qa',folder:'prod-su7',title:'试驾专属保密SOP口径',answer:'仅试驾专员可执行的封闭场地绕桩测试指引。',cars:['新一代 SU7'],ref:'试驾安全规范 v2'})
 })
 // 1. 切换「仅指定岗位可见」显示岗位勾选框，全不选触发 C04
 await p.selectOption('#editor [name=aclTier]','custom_pos')
 assert.equal(await p.locator('#customPosBox').isVisible(),true)
 await p.evaluate(()=>{
  document.querySelectorAll('#cas_edPos input[type=checkbox]').forEach(el=>{el.checked=false})
  const firstItem=document.querySelector('#cas_edPos input[data-cas-item]')
  if(firstItem)firstItem.dispatchEvent(new Event('change',{bubbles:true}))
 })
 assert.ok(await p.evaluate(()=>getReadinessChecks(getDraft()).some(c=>c.id==='C04')))
 // 2. 只勾选「试驾专员」后保存并验证预览 & AI 搜问拦截「零售顾问」
 await p.evaluate(()=>{
  const td=document.querySelector('#cas_edPos input[name="pos_试驾专员"]')
  if(td){td.checked=true;td.dispatchEvent(new Event('change',{bubbles:true}))}
 })
 assert.match(await p.locator('#scopeReach').innerText(),/仅 1 个指定岗位.*1 人可见（其他岗位不可见）/)
 assert.equal(await p.locator('#edMetaAclText').innerText(),'仅限 试驾专员')
 assert.deepEqual(await p.evaluate(()=>getDraft().positions),['试驾专员'])
 assert.ok(!await p.evaluate(()=>getReadinessChecks(getDraft()).some(c=>c.id==='C04')))
 await click('openUnifiedPreview')
 await p.selectOption('#pvActor','sales')
 assert.match(await p.locator('.modal').innerText(),/整篇不可见/)
 await p.selectOption('#pvActor','testdrive')
 assert.match(await p.locator('.modal').innerText(),/封闭场地绕桩测试指引/)
 await click('pvTab','probe')
 await p.selectOption('#pvProbeActor','sales')
 await p.fill('#pvProbeQ','封闭场地绕桩')
 await click('runPvProbe')
 assert.match(await p.locator('#pvProbeBox').innerText(),/前置鉴权拦截/)
 await p.selectOption('#pvProbeActor','testdrive')
 await click('runPvProbe')
 assert.match(await p.locator('#pvProbeBox').innerText(),/封闭场地绕桩测试指引/)
 await p.locator('.modal [data-a=close]').first().click()
 // 3. 直接发布后在真实检索库中按角色过滤：零售顾问搜不到，试驾专员可查
 await p.evaluate(()=>{
  const d=getDraft()
  d.id=991;d.v='1.0';d.status='已发布';d.date=today();d.start=today();d.blocks=[freshPage('<p>封闭场地绕桩限速 50 km/h。</p>','核心回答与对客段落')]
  db.docs.unshift(d);save();dirty=false
 })
 assert.equal(await p.evaluate(()=>{switchActor('sales');return [whoAmI(),live().some(d=>d.id===991)].join(':')}),'sales:false')
 assert.equal(await p.evaluate(()=>{switchActor('testdrive');return [whoAmI(),live().some(d=>d.id===991)].join(':')}),'testdrive:true')
 await p.evaluate(()=>{db.docs=db.docs.filter(d=>d.id!==991);switchActor('hq');dirty=false})
})

check('U20 · 知识应用场景隔离、三档权威度 AI 优先排序与经验禁转对客卡片',async(p,click)=>{
 // 1. 直达编辑画布并在展开的右栏勾选应用场景与权威度
 await p.evaluate(()=>switchActor('hq'))
 await click('pickTemplate')
 await p.locator('#edField_scenes input[name=scene_ai]').uncheck()
 await p.locator('#edField_scenes input[name=scene_retail_topic]').check()
 await p.selectOption('#editor [name=authority]','experience')
 assert.deepEqual(await p.evaluate(()=>getDraft().scenes),['retail_topic','study'])
 assert.equal(await p.evaluate(()=>getDraft().authority),'experience')
 // 2. 未勾选「一线 AI 搜问」在预览 AI 测试中被场景隔离；经验类不可转对客卡片
 await p.fill('#editor [name=title]','3月销冠高转化复盘专题')
 await p.fill('#editor [name=answer]','先算权益账再邀约周末试驾复看')
 await click('openUnifiedPreview')
 await p.selectOption('#pvActor','external')
 assert.match(await p.locator('.modal').innerText(),/一线实战经验.*不可直接转为对外客户卡片/)
 await click('pvTab','probe')
 await p.fill('#pvProbeQ','周末试驾复看')
 await click('runPvProbe')
 assert.match(await p.locator('#pvProbeBox').innerText(),/未勾选「一线 AI 搜问」/)
 await p.locator('.modal [data-a=close]').first().click()
 // 3. 右栏全不选应用场景触发 C13
 await p.evaluate(()=>{
  document.querySelectorAll('#edField_scenes input[type=checkbox]').forEach(el=>{el.checked=false})
  const first=document.querySelector('#edField_scenes input[type=checkbox]')
  if(first)first.dispatchEvent(new Event('change',{bubbles:true}))
 })
 assert.ok(await p.evaluate(()=>getReadinessChecks(getDraft()).some(c=>c.id==='C13')))
 await p.evaluate(()=>{dirty=false})
 // 4. AI 搜问严格按场景隔离并按权威度置顶官方知识，经验知识标明参考
 const rankCheck=await p.evaluate(()=>{
  switchActor('sales')
  const topicHits=scored('破局打法',{scene:'ai'}).map(x=>x.a.id)
  const libTopics=scored('',{scene:'retail_topic'}).map(x=>x.a.id)
  const trialRank=scored('试驾',{scene:'ai'}).map(x=>[x.a.id,authorityOf(x.a)])
  const expAns=resolveAnswer('销冠实战案例 周末试驾邀约开场白',{area:'全国'})
  return {has130InAi:topicHits.includes(130),has130InTopicLib:libTopics.includes(130),firstTrialAuth:trialRank[0]?.[1],expAnsId:expAns.id}
 })
 assert.equal(rankCheck.has130InAi,false)
 assert.equal(rankCheck.has130InTopicLib,true)
 assert.equal(rankCheck.firstTrialAuth,'official')
 assert.equal(rankCheck.expAnsId,131)
 await p.evaluate(()=>{ask('销冠实战案例 周末试驾邀约开场白')})
 assert.match(await p.locator('#thread').innerText(),/一线实战经验参考/)
 await p.evaluate(()=>{switchActor('hq')})
})

check('U21 · 学习项目实绑学堂 KB 知识、多形式组卷（选库/导入/依内容生成）与消费去向回溯',async(p,click)=>{
 await p.evaluate(()=>openProjectForm({kps:['KP-S01']}))
 assert.equal(await p.evaluate(()=>view.p),'projectForm')
 await p.fill('[name=pf_name]','3月销冠打法赋能与通关专项')
 // 1. 学习磁贴绑定学堂知识 KB-130
 await click('pfTile','0:0')
 await p.locator('[data-a=pfLearnPick][data-v="0:0:130"]').check()
 assert.match(await p.locator('.pf-tile-grid').innerText(),/学堂内容 · 已选/)
 // 切清河大学展示课号再切回保留已选 KB
 await click('pfNodeRel','0:0:清河大学课程')
 assert.equal(await p.locator('[data-pf-node="0:0:extCourseId"]').count(),1)
 await click('pfNodeRel','0:0:学堂内容')
 assert.ok(await p.evaluate(()=>pfDraft.modules[0].nodes[0].docIds.includes(130)))
 // 2. 考试磁贴：批量导入 2 题 + 根据学习内容生成题目，同步存进全局 KP 题库
 const qBefore=await p.evaluate(()=>db.diagQuestions.length)
 await click('pfTile','0:2')
 await click('pfPaperMode','0:2:import')
 await click('pfPaperSampleImport','0:2')
 await click('pfPaperDoImport','0:2')
 assert.equal(await p.evaluate(()=>db.diagQuestions.length),qBefore+2)
 await click('pfPaperMode','0:2:generate')
 await click('pfPaperDoGen','0:2')
 assert.ok(await p.evaluate(()=>pfDraft.modules[0].nodes[2].genDrafts.length>=1))
 await click('pfPaperCommitGen','0:2')
 assert.ok(await p.evaluate(qb=>db.diagQuestions.length>qb+2,qBefore))
 // 3. 发布项目后，知识阅读详情页反显关联学习项目去向
 await click('submitProjectForm')
 const prj=await p.evaluate(()=>db.projects[0])
 assert.ok(prj.learnDocIds.includes(130))
 assert.ok(prj.paperQIds.length>=3)
 await p.evaluate(()=>readDoc(130))
 assert.match(await p.locator('.split').innerText(),/3月销冠打法赋能与通关专项/)
})

check('U22 · 飞书风格高级编辑器：高亮块/折叠面板/图文混排/可视化流程图与表格冻结',async(p,click)=>{
 await click('pickTemplate')
 await click('openTemplateGallery')
 await click('applyTplFromGallery','builtin:sop')
 await p.fill('#editor [name=title]','飞书风格高级富文本演练 SOP')
 await p.selectOption('#editor [name=folder]','deliv-pdi')
 await p.fill('#editor [name=answer]','测试飞书块级排版、流程图与图文环绕能力。')
 // 填写标准步骤内容以满足 SOP 防空校验，并将光标放到第 1 节插入飞书内容块
 await p.evaluate(()=>{
  const s=pages.find(b=>b.kind==='steps'||b.label==='标准操作步骤')
  if(s){s.html='<ol><li><strong>核对材料</strong>：现场核对订单与身份证件。</li></ol>';rt.commands.setContent(blocksToUnifiedHtml(pages))}
  focusSectionInEditor(0,true)
 })
 // 1. 通过插入块菜单插入高亮提示块与折叠面板
 await p.click('#feishuInsBtn')
 await p.locator('#feishuSlashMenu [data-slash-idx="0"]').click()
 assert.equal(await p.locator('#paper [data-type="feishu-callout"]').count(),1)
 await p.click('#feishuInsBtn')
 await p.locator('#feishuSlashMenu [data-slash-idx="1"]').click()
 assert.equal(await p.locator('#paper [data-type="feishu-toggle"]').count(),1)
 // 2. 插入左图右文混排块（含示例 PNG 与可编辑文字）
 await p.click('#feishuInsBtn')
 await p.locator('#feishuSlashMenu [data-slash-idx="3"]').click()
 assert.equal(await p.locator('#paper [data-type="feishu-columns"][data-layout="left-img"]').count(),1)
 assert.equal(await p.locator('#paper [data-type="feishu-columns"] img').count(),1)
 // 3. 打开流程图设计器并插入 SVG 流程图 + 表格
 await p.click('[data-r="flowchart"]')
 await p.locator('#fcDesSaveBtn').click()
 assert.equal(await p.locator('#paper [data-type="feishu-flowchart"] svg').count(),1)
 await p.click('[data-r="table"]')
 assert.equal(await p.locator('#paper table').count(),1)
 // 4. 提交审核（AI 自动总结）并验证 4 级差异化审批流推进与阅读渲染
 await click('preflight')
 const autoSum=await p.inputValue('.modal [name=submitNote]')
 assert.match(autoSum,/AI 变更总结/)
 await click('submit')
 const newId=await p.evaluate(()=>db.review[0].id)
 await click('audit',String(newId))
 assert.equal(await p.locator('.modal .flow-stepper .flow-step').count(),4)
 await click('switchReviewerIdentity',String(newId))
 await click('advanceApprovalStep',String(newId))
 assert.equal(await p.evaluate(id=>byId(id).approvalStep,newId),2)
 while(await p.locator('[data-a=advanceApprovalStep]').count()){
  await click('advanceApprovalStep',String(newId))
 }
 await p.check('#verified')
 await click('publish',String(newId))
 await p.evaluate(id=>readDoc(id),newId)
 assert.equal(await p.locator('.article [data-type="feishu-flowchart"] svg').count(),1)
 assert.equal(await p.locator('.article .fc-tbl-scroll table').count(),1)
 assert.equal(await p.locator('.article [data-type="feishu-toggle"] .fc-toggle-rd-hd').count(),1)
})

check('U23 · 目录责权继承、分级审批防自审、AI自动总结与左右Diff、运营通晒与任务核验',async(p,click)=>{
 // 1. 目录责权配置：一级继承二级与覆盖
 await p.evaluate(()=>nav('catalogCfg'))
 await click('editDirRule','prod')
 await p.selectOption('[name=owner]','林主编（总部运营负责人）')
 assert.equal(await p.evaluate(()=>dirRuleOf('prod-su7').owner),'林主编（总部运营负责人）')
 assert.equal(await p.evaluate(()=>dirRuleOf('prod-su7').inherited),true)
 // 2. 修订 KB-101，验证 AI 自动总结变更 + 左右对照 Diff + 禁止自审拦截
 await p.evaluate(()=>edit(101))
 await p.fill('#editor [name=answer]','2026 年 3 月新一代 SU7 实测 CLTC 续航统一按 720-902 km 宣讲。')
 await click('openRevDiffDrawer')
 assert.equal(await p.locator('.modal .sbs-wrap .diff-add,.modal .sbs-wrap .diff-del').count()>0,true)
 await p.locator('.modal [data-a=close]').first().click()
 await click('preflight')
 const autoNote=await p.inputValue('.modal [name=submitNote]')
 assert.match(autoNote,/摘要结论/)
 await click('submit')
 await click('audit','101')
 assert.equal(await p.locator('.modal .flow-stepper .flow-step').count(),2)
 // 真实登录身份自审拦截（已移除假下拉 #auditReviewerPick）
 assert.equal(await p.locator('#auditReviewerPick').count(),0)
 assert.equal(await p.locator('#auditSelfBlockWarn').isVisible(),true)
 await p.check('#verified')
 await click('publish','101')
 assert.equal(await p.evaluate(()=>byId(101)?.status),'待审核')
 // 切换为其他目录审核人身份即可顺利发布
 await click('switchReviewerIdentity','101')
 assert.equal(await p.locator('#auditSelfBlockWarn').count(),0)
 await p.check('#verified')
 await click('publish','101')
 assert.match(await p.evaluate(()=>doc(101).note),/摘要结论/)
 // 验证版本记录左右对比
 await p.evaluate(()=>versions(101))
 assert.equal(await p.locator('.modal .sbs-wrap').count(),1)
 await p.locator('.modal [data-a=close]').first().click()
 // 3. 知识运营通晒看板与导出按钮 + 75% 查重预警 + 任务到人核验
 await p.evaluate(()=>nav('stats',{statSub:'kbops'}))
 assert.match(await p.locator('main').innerText(),/周度知识运营与部门通晒看板/)
 assert.equal(await p.locator('[data-a=exportKbOpsCsv]').count(),1)
 await p.evaluate(()=>{edit(null,{title:'新一代 SU7 参数与配置对比说明'})})
 assert.match(await p.locator('#editor').innerText(),/相似/)
 await p.evaluate(()=>{dirty=false;nav('signoff')})
 await click('openSignCreate')
 await p.selectOption('[name=kind]','task')
 await p.fill('[name=title]','【任务】本周展厅试驾红线晨会核验')
 await p.locator('[data-f=createSignoff] button.primary').click()
 const taskId=await p.evaluate(()=>db.signoffs[0].id)
 await p.evaluate(()=>{switchActor('sales')})
 await p.evaluate(id=>openSignRead(id),taskId)
 await p.fill('[name=deliverable]','已完成门店试驾红线宣贯与签字确认')
 await p.locator('[data-f=submitTaskSignoff] button.primary').click()
 await p.evaluate(()=>{switchActor('hq');nav('signoff')})
 await p.locator(`[data-a=verifyTaskOk][data-v^="${taskId}:"]`).click()
 assert.equal(await p.evaluate(id=>db.signLogs.some(l=>l.signId===id),taskId),true)
})

check('U24 · 重构版目录与标签：完整目录树、单一继承开关、300+ 岗位级联选择器与标签管理',async(p,click)=>{
 await p.evaluate(()=>nav('catalogCfg'))
 // 1. 默认进入左树右详工作台，无重复快捷卡片，直接点选二级目录可内联改名与跨一级移动
 assert.equal(await p.locator('.cat-workbench .cat-tree-pane').count(),1)
 assert.equal(await p.locator('.zones').count(),0)
 await click('editDirRule','prod-su7')
 await p.fill('.cat-inspector [name=dirName]','SU7 全系专题')
 await p.locator('[data-f=saveDirRule] button[type=submit]').click()
 assert.equal(await p.evaluate(()=>folderShort('prod-su7')),'SU7 全系专题')
 // 2. 跨一级移动二级目录
 await p.evaluate(()=>moveChildFolder('prod-yu7','sales'))
 assert.equal(await p.evaluate(()=>flatFolders().find(f=>f.id==='prod-yu7')?.parent),'sales')
 // 3. 新增一级目录
 await click('newPrimaryFolderModal')
 await p.fill('[data-f=addPrimaryFolder] [name=name]','智能生态专区')
 await p.locator('[data-f=addPrimaryFolder] button.primary').click()
 assert.ok(await p.evaluate(()=>catalogTree().some(g=>g.name==='智能生态专区')))
 // 4. 二级目录切换为独立配置 + 使用 300+ 岗位级联穿梭选择器配置查阅与编写权限
 await click('editDirRule','prod-su7')
 assert.equal(await p.evaluate(()=>dirRuleOf('prod-su7').inherited),true)
 await click('enableDirCustomRule','prod-su7')
 assert.equal(await p.evaluate(()=>dirRuleOf('prod-su7').inherited),false)
 await click('openPosPicker','prod-su7|view')
 assert.equal(await p.locator('.pos-picker-wrap').count(),1)
 assert.ok(await p.evaluate(()=>ORG_TOTAL_POS>=300))
 await click('ppClearAll')
 await click('ppChannel','销售')
 await click('ppToggleCh','销售')
 await click('ppConfirm')
 assert.equal(await p.evaluate(()=>dirRuleOf('prod-su7').viewScopeObj.channels.includes('销售')),true)
 assert.ok(await p.evaluate(()=>dirRuleOf('prod-su7').viewPositions.includes('零售顾问')))
 // 5. 自定义 4 级标签树 + 岗位权限反查页签（无车型页、无同步按钮）
 await click('cfgTab','tags')
 assert.equal(await p.locator('.tag-tree-node').count()>10,true)
 await click('selectTagNode','t-mkt-26-su7')
 await p.fill('[data-f=addInlineChildTag] [name=childName]','试驾对比口径')
 await p.locator('[data-f=addInlineChildTag] button[type=submit]').click()
 assert.ok(await p.evaluate(()=>findTagNode('t-mkt-26-su7').node.children.some(c=>c.name==='试驾对比口径')))
 await click('cfgTab','pos')
 assert.equal(await p.locator('.cms-table tbody tr').count(),15)
})
