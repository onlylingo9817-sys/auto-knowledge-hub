const current=()=>people[db.person]||people[0]
function initialOps(){
 return {person:10,classes:[
  {id:1,k:101,kp:'KP-P01',kps:['KP-P01'],v:'2.1',published:true,featured:true,title:'展厅接待 · SU7 续航与选装怎么讲',role:'全员',due:'2026-12-18',questions:[
   ['客户说「SU7 Pro 能跑多远？」第一步怎么做？',['确认是第一代还是新一代，再核对轮胎','直接回答 902 km','按提车日期判断代际'],0,'同名配置跨代参数不同，先识别适用的参数表。'],
   ['客户选装了 20 英寸轮毂，能承诺 902 km 吗？',['可以，所有 Pro 都相同','不承诺，核对具体选装配置和工况','直接套用标准版参数'],1,'19 英寸钻石轮毂长续航胎有对应条件，标称续航也不等于实际里程。']],progress:{1:{read:true,attempts:[[1,1],[0,1]],passed:'2026-12-13'},2:{read:true,attempts:[[0,0]]}}},
  {id:2,k:102,kp:'KP-D01',kps:['KP-D01'],v:'3.0',published:true,featured:false,title:'交付实操 · 验车与异常阻断',role:'交付专员',practice:true,due:'2026-12-17',questions:[['随车附件和清单不一致，如何处理？',['先签收再查','只在聊天里提醒','记录异常并暂停签收，复核解决结果'],2,'有异议时先登记并跟进，只在确认无误后完成交付。']],progress:{}},
  {id:3,k:103,kp:'KP-A01',kps:['KP-A01'],v:'1.2',published:true,featured:false,title:'服务接待 · OTA 推送答疑',role:'服务顾问',due:'2026-12-18',questions:[['某车还未收到升级通知，应该怎么回应？',['承诺周五收到','核对代际、配置和软件版本，查对应官方通知','只看同车型的社交平台截图'],1,'功能发布和该车实际收到推送是两件事。']],progress:{}},
  {id:4,k:106,kp:'KP-D02',kps:['KP-D02'],v:'2.3',published:true,featured:false,title:'交车带教 · 手机钥匙开通',role:'交付专员',due:'2026-12-15',questions:[['需要验证身份时谁来操作？',['车主本人','专员代收验证码','让同行人员代办'],0,'车主在本人设备上完成操作。']],progress:{}},
  {id:5,k:127,kp:'KP-T01',kps:['KP-T01'],v:'1.2',published:false,featured:false,title:'试驾合规 · 三核一签与智驾红线',role:'试驾专员',due:'2026-12-19',questions:[['客户忘带驾照原件但手机有照片，能否发车试驾？',['可以，拍照留底即可','坚决暂缓发车，必须核验有效驾照原件并签协议','让同事坐在副驾即可'],1,'试驾发车必须三核一签，严禁无原件发车。']],progress:{}}
 ],focus:-1}
}
const classOf=id=>db.classes.find(c=>c.id==id)
const roleMatch=(role,pos)=>role=='全员'||pos==role||pos.includes(role)||role.includes(pos)
const members=c=>people.map((x,i)=>i).filter(i=>people[i][1]!=='总部运营'&&people[i][1]!=='区域培训老师'&&personAllows(doc(c.k),i)&&(!c.roster||c.roster.includes(i))&&roleMatch(c.role,people[i][1]))
const active=c=>c&&!c.retired&&allows(c.sourceScope||'staff')&&valid(doc(c.k))&&verCompatible(doc(c.k),c.v)
const student=(c,i=db.person)=>c.progress[i]||{attempts:[]}
const mine=()=>db.classes.filter(canStudy)
const pendingCourses=()=>mine().filter(c=>!student(c).passed)
const learningStatus=p=>p.passed?tag('已通过','teal'):p.exam?tag('待实操','purple'):p.attempts.length?tag('待重练','orange'):p.read?tag('学习中','blue'):tag('待学习')
function learnerInRegion(idx){
 const p=people[idx],rg=(typeof myRegion==='function'?myRegion():'')
 if(!p||!rg)return false
 if(p[3]==='全国')return false
 return p[3]===rg||(typeof cityToRegion==='function'&&cityToRegion(p[3])===rg)
}
function learnerOptions(){
 const all=people.map((x,i)=>({idx:i,label:x[0]+' · '+x[1]}))
 if(isHQ())return all
 if(isManager())return all.filter(o=>managerStores().includes(people[o.idx][2]))
 if(isRegional())return all.filter(o=>learnerInRegion(o.idx))
 return []
}
function ensureLearnerInScope(){
 if(isHQ())return
 const p=people[db.person]
 if(isManager()&&(!p||!managerStores().includes(p[2]))){
  const fb=roles.manager?.[2]
  if(fb!=null&&people[fb]){db.person=fb;save()}
 }else if(isRegional()&&(!p||!learnerInRegion(db.person))){
  const fb=roles.regional?.[2]
  if(fb!=null&&people[fb]){db.person=fb;save()}
 }
}
const learnerControl=()=>{
 if(!(isHQ()||isManager()||isRegional()))return tag(current()[0]+' · '+current()[1],'blue')
 const rawList=learnerOptions()
 const q=norm(view.learnerFilter||'')
 const cur=+db.person
 const list=q?rawList.filter(o=>{
  const p=people[o.idx]||[]
  const eid=typeof empIdFor==='function'?empIdFor(o.idx):''
  return o.idx===cur||norm(o.label+' '+eid+' '+(p[2]||'')+' '+(p[3]||'')).includes(q)
 }):rawList
 return `<span class="learner-ctrl-wrap"><input type="search" class="learner-filter-inp" data-k="learnerFilter" value="${esc(view.learnerFilter||'')}" placeholder="筛姓名/工号/门店" aria-label="搜索切换学员"><select aria-label="切换演示学员" data-k="person">${list.map(o=>{
  const eid=typeof empIdFor==='function'?empIdFor(o.idx):''
  return `<option value="${o.idx}" ${o.idx===cur?'selected':''}>${esc(o.label)}${eid?' · '+esc(eid):''}</option>`
 }).join('')}</select></span>`
}
function dueWarnTag(due,done){if(done||!due)return '';const d=Math.ceil((Date.parse(due)-Date.parse(today()))/864e5);return d<0?tag('已逾期','red'):d<=1?tag('即将逾期 · ≤1天','red'):''}

function courseQuestions(c){
 if(!c)return []
 if(!c.useLocalQuestions){
  const unified=(db.diagQuestions||[]).filter(q=>q.kb===c.k&&q.reviewStatus!=='pending'&&assetCurrent(q))
  if(unified.length)return unified.map(q=>[q.q,q.opts,q.ans,q.why,q.id,typeof qTypeOf==='function'?qTypeOf(q):'single'])
 }
 return (c.questions||[]).map(q=>q)
}

function calcReadiness(personIdx=db.person){
 const rec=db.readiness?.[personIdx]
 if(!rec||!Object.keys(rec.scores||{}).length)return {val:null,items:[]}
 const items=Object.entries(rec.scores).map(([kid,val])=>{
  const kp=db.kps.find(k=>k.id==kid)
  return {kid,kp,val,pass:val>=(kp?.passScore||80)}
 }).filter(x=>x.kp)
 const val=items.length?Math.round(items.reduce((s,x)=>s+x.val,0)/items.length):null
 return {val,items,takenAt:rec.takenAt}
}

function myLearningTodoSummary(personIdx=db.person){
 const idx=+personIdx
 const isSelf=idx===+db.person
 const signoffs=isSelf
  ?(typeof myPendingSignoffs==='function'?myPendingSignoffs():[])
  :(typeof statsRequiredSignoffs==='function'?statsRequiredSignoffs(idx).filter(s=>!(db.signLogs||[]).some(l=>l.signId===s.id&&+l.person===idx)):[])
 const remedials=(db.remedials||[]).filter(r=>+r.person===idx&&!r.done)
 const openOk=p=>typeof projectOpen==='function'?projectOpen(p):p.status==='进行中'&&(!p.due||p.due>=today())
 const activeProjs=(db.projects||[]).filter(p=>{
  if(!openOk(p))return false
  const en=(db.enrollments||[]).find(e=>e.projId===p.id&&+e.person===idx&&e.status!=='已取消')
  return !!(en&&en.status==='已通过'&&!en.grad)
 })
 const courses=db.classes.filter(c=>{
  if(!active(c)||c.published===false)return false
  if(isSelf)return canStudy(c)&&!student(c,idx).passed
  const r=typeof roleAt==='function'?roleAt(idx):whoAmI()
  return allows(c.sourceScope||'staff',r)&&members(c).includes(idx)&&!student(c,idx).passed
 })
 const learnOnlyTotal=remedials.length+activeProjs.length
 const strongTotal=signoffs.length+learnOnlyTotal
 const allTotal=strongTotal+courses.length
 return {signoffs,remedials,activeProjs,courses,pendingCourses:courses,learnOnlyTotal,strongTotal,allTotal}
}

function resolveClassScheduleInfo(proj,clsName=''){
 if(!proj)return null
 const list=(db.trainingSchedules||[]).filter(s=>s&&s.status!=='已取消'&&s.projId===proj.id)
 if(!list.length)return null
 const cn=String(clsName||'').trim()
 const clean=s=>String(s||'').replace(/[\s（）()]/g,'')
 const cleanCn=clean(cn)
 const core=cn.split(/[（(]/)[0].trim()
 const coreClean=clean(core)
 const mLoc=cn.match(/[（(]([^）)]+)[）)]/)
 const loc=(mLoc?mLoc[1]:'').trim()
 const projClasses=Array.isArray(proj.classes)?proj.classes:[]
 const fmt=matched=>{
  const lec=(db.lecturers||[]).find(l=>l.id===matched.lecturerId)
  const resNames=(matched.resourceIds||[]).map(rid=>(db.resources||[]).find(r=>r.id===rid)).filter(Boolean).map(r=>r.name)
  const start=matched.startDate||'',end=matched.endDate||''
  return {
   id:matched.id,
   title:matched.title||'',
   dateRange:start+(end&&end!==start?' ~ '+end:''),
   location:resNames[0]||matched.store||'',
   store:matched.store||'',
   lecturer:lec?lec.name:'',
   status:matched.status||''
  }
 }
 if(!cn)return (projClasses.length<=1&&list.length===1)?fmt(list[0]):null
 // 1. 排期显式指定了「对应项目班次」(className)：仅精确匹配该班次，绝不跨班兜底
 const bound=list.filter(s=>s.className&&String(s.className).trim())
 if(bound.length){
  const exact=bound.find(s=>clean(s.className)===cleanCn)
  return exact?fmt(exact):null
 }
 const cityConflict=s=>{
  if(!loc||!s.store)return false
  return !String(s.store).includes(loc)&&!cn.includes(String(s.store))
 }
 // 2. 未绑定班次时，排期标题明确包含完整班名或班次核心名（如「华东 1 班」）且城市不冲突
 const byTitle=list.find(s=>{
  const t=clean(s.title)
  if(!t)return false
  if(cleanCn&&t.includes(cleanCn))return !cityConflict(s)
  if(coreClean&&coreClean.length>=3&&t.includes(coreClean))return !cityConflict(s)
  return false
 })
 if(byTitle)return fmt(byTitle)
 // 3. 班次括号内地点/门店与承办门店明确一致（且标题未显式指向其他班号）
 const numOf=x=>{const m=String(x||'').match(/(\d+)\s*班/);return m?m[1]:''}
 const myNum=numOf(cn)
 const byStore=list.find(s=>{
  if(!s.store)return false
  if(!((loc&&s.store.includes(loc))||cn.includes(s.store)))return false
  const sNum=numOf(s.title)
  if(myNum&&sNum&&myNum!==sNum)return false
  return true
 })
 if(byStore)return fmt(byStore)
 // 4. 单班项目 + 仅 1 条排期且门店/城市无冲突时才可关联（退役 list.length===1 盲兜底）
 if(projClasses.length===1&&list.length===1&&!cityConflict(list[0]))return fmt(list[0])
 return null
}

function formatClassScheduleLine(proj,clsName){
 if(!clsName)return ''
 const info=resolveClassScheduleInfo(proj,clsName)
 if(!info)return `<div class="learn-sched-line is-pending"><small class="muted">分班：${esc(clsName)} · 时间地点待教务通知</small></div>`
 const parts=[
  info.dateRange?`📅 ${esc(info.dateRange)}`:'',
  info.location?`📍 ${esc(info.location)}`:'',
  info.lecturer?`👤 讲师：${esc(info.lecturer)}`:''
 ].filter(Boolean)
 return `<div class="learn-sched-line"><small>${parts.join(' · ')}</small></div>`
}

function learnSearchFormHtml(key,placeholder,val){
 const v=String(val||'')
 return `<span class="learn-search-wrap${v?' has-clear':''}"><input type="search" class="learn-search-inp" data-k="${esc(key)}" value="${esc(v)}" placeholder="${esc(placeholder)}" aria-label="${esc(placeholder)}">${v?`<button type="button" class="inline-clear" data-a="clearLearnSearch" data-v="${esc(key)}" aria-label="清空搜索">×</button>`:''}</span>`
}

function openLearnerProjDetailModal(pid){
 const p=(db.projects||[]).find(x=>x.id===pid)
 if(!p)return toast('未找到该学习项目')
 const en=(db.enrollments||[]).find(e=>e.projId===p.id&&e.person===db.person&&e.status!=='已取消')||null
 const wPos=en&&en.status==='候补'?(typeof waitlistPos==='function'?waitlistPos(en):0):0
 const statusText=!en?'暂未报名':en.status==='候补'?`候补 #${wPos}`:en.status==='取消待审'?'取消待审（取消申请审核中）':en.status==='待审批'?'待审批（等待审批人确认）':en.grad?'已结业':en.status
 const pr=en&&typeof projProgress==='function'?projProgress(en):{readDocs:[],drills:[]}
 const readSet=new Set((pr.readDocs||[]).map(Number))
 const docs=(p.learnDocIds||[]).map(id=>({id:+id,a:doc(id)}))
 const docListHtml=docs.length?docs.map(({id,a},i)=>{
  const readable=a&&typeof canRead==='function'?canRead(a):!!a
  const title=a?(readable?a.title:'受限资料 · 按参训权限开放'):'原资料已下架，待总部更新'
  return `<div class="row wrap" style="padding:5px 0;border-bottom:1px dashed #eef2f7;gap:6px;align-items:center"><small class="muted">${i+1}.</small><span style="flex:1;min-width:160px">${esc(title)}</span>${a&&readSet.has(+id)?tag('已读','teal'):tag('待读','orange')}</div>`
 }).join(''):'<p class="muted" style="margin:4px 0">本项目未配置指定必学资料篇目</p>'
 const examEnabled=p.nodeConfig?.examEnabled!==false
 const passScore=typeof projExamPassScore==='function'?projExamPassScore(p):(db.cfg?.passScore||80)
 const examLine=!examEnabled?'本项目未开启在线考试（以线下考核/带教检核为准）':`在线考试及格线 ${passScore} 分${p.nodeConfig?.retake!=null?` · 允许补考 ${p.nodeConfig.retake} 次`:''}${(p.paperQIds||[]).length?` · 试卷 ${p.paperQIds.length} 题`:(p.kps||[]).length?' · 按关联知识点抽题':''}`
 const drillIds=typeof projectRequiredDrillIds==='function'?projectRequiredDrillIds(p):[]
 const drillLine=drillIds.length?`必填情景演练 ${drillIds.length} 个（已完成 ${drillIds.filter(id=>(pr.drills||[]).includes(id)).length} 个）`:'无指定演练剧本篇目'
 const goalText=p.goal?.name?`${p.goal.name}：目标 ${p.goal.target}${p.goal.unit||'%'}（训前基线 ${p.goal.base}${p.goal.unit||'%'}）`:'按项目培养要求完成课程学习与岗位能力通关'
 const clsList=(p.classes||[]).filter(c=>typeof c==='string')
 const signNote=p.hasOffline?(p.classPub?`签到方式：${p.signMode||'按项目通知'} · 需完成线下签到`:'线下班次待开放签到（classPub 未开放）'):'纯线上项目 · 无需线下签到'
 const bodyHtml=`
  <div class="summary" style="margin-top:0"><div class="between wrap" style="gap:8px"><div><b>当前审批状态：${esc(statusText)}</b>${en?.at?`<p style="margin:4px 0 0;font-size:12px">申请 / 参训日期：${esc(en.at)}${en.cls?' · 我的班次：'+esc(en.cls):''}</p>`:''}${en?.cancelReason?`<p style="margin:4px 0 0;font-size:12px">取消原因：${esc(en.cancelReason)}</p>`:''}</div>${en?.grad?tag('已结业','teal'):en?tag(en.status,en.status==='已通过'?'teal':'orange'):tag('未报名','gray')}</div></div>
  <div class="subcard" style="margin-top:10px"><b style="font-size:13px">基本信息与周期</b><p class="muted" style="margin:4px 0 0">项目周期：${esc(p.start||'—')} ~ ${esc(p.due||'—')} · 类型：${esc(p.type||'学习项目')}${p.sub?' / '+esc(p.sub):''}</p><p style="margin:4px 0 0">学习目标：${esc(goalText)}</p></div>
  <div class="subcard" style="margin-top:10px"><b style="font-size:13px">必学资料清单（${docs.length} 篇）</b><div style="margin-top:4px">${docListHtml}</div></div>
  <div class="subcard" style="margin-top:10px"><b style="font-size:13px">考核与结业要求</b><ul style="margin:6px 0 0;padding-left:18px;line-height:1.8;font-size:12.5px"><li>${esc(examLine)}</li><li>必学资料：${docs.length?`${docs.length} 篇需全部完成阅读（当前已读 ${docs.filter(d=>readSet.has(d.id)).length}/${docs.length}）`:'无指定篇目'}</li><li>${esc(drillLine)}</li><li>${esc(p.hasOffline?(p.classPub?'线下签到：需完成签到后计入结业条件':'线下签到：待开放签到'):'线下签到：无需线下签到')}；全部条件达标后自动结业</li></ul></div>
  <div class="subcard" style="margin-top:10px"><b style="font-size:13px">班次与签到说明</b><p class="muted" style="margin:4px 0 0">${clsList.length?`项目班次：${esc(clsList.join('、'))}`:'暂未公布班次'}${en?.cls?` · 我的分班：${esc(en.cls)}`:''}</p><p style="margin:4px 0 0;font-size:12.5px">${esc(signNote)}${en?.status==='已通过'&&p.hasOffline?` · ${en.signed?'已签到':'未签到'}`:''}</p>${en?.cls&&typeof formatClassScheduleLine==='function'?formatClassScheduleLine(p,en.cls):''}</div>
  <div class="row spacing" style="justify-content:flex-end;margin-bottom:0"><button type="button" class="primary" data-a="close">关闭</button></div>`
 openModal('学习项目详情 · '+p.name,bodyHtml,true)
 return true
}


function kpDomainGroupsOf(personIdx){
 const idx=+personIdx
 const all=typeof personPositionKpMapOf==='function'?personPositionKpMapOf(idx):[]
 const st=['all','weak','gap_practice','untested','passed'].includes(view.kpMapStatus)?view.kpMapStatus:'all'
 const lv=['all','redline','core','elective'].includes(view.kpMapLevel)?view.kpMapLevel:'all'
 const q=norm(String(view.kpMapQ||'').trim())
 const isFiltered=st!=='all'||lv!=='all'||!!q
 const filtered=all.filter(x=>{
  if(st==='passed'&&!x.cogPassed)return false
  else if(st==='gap_practice'&&!x.hasPracticeGap)return false
  else if(st!=='all'&&st!=='passed'&&st!=='gap_practice'&&x.masteryState!==st)return false
  if(lv!=='all'&&x.level!==lv)return false
  if(q&&!norm(`${x.id} ${x.name} ${x.domain}`).includes(q))return false
  return true
 })
 const domOrder=[],domItems=new Map(),fullDom=new Map()
 all.forEach(x=>{if(!fullDom.has(x.domain))fullDom.set(x.domain,[]);fullDom.get(x.domain).push(x)})
 filtered.forEach(x=>{if(!domItems.has(x.domain)){domItems.set(x.domain,[]);domOrder.push(x.domain)}domItems.get(x.domain).push(x)})
 return {all,filtered,groups:domOrder.map(d=>({domain:d,items:domItems.get(d),fullItems:fullDom.get(d)||[]})),st,lv,q,isFiltered}
}

function kpRowUrgencyRank(x){
 if(x.masteryState==='weak')return x.level==='redline'?0:1
 if(x.hasPracticeGap)return x.level==='redline'?1:2
 if(x.masteryState==='untested')return x.level==='redline'?2:3
 return 4
}

function kpDomainEffectiveOpenOf(domain){
 const ctx=kpDomainGroupsOf(+db.person)
 const g=ctx.groups.find(x=>x.domain===domain)
 const isMob=typeof window!=='undefined'&&window.innerWidth<=760
 const base=ctx.isFiltered||(!isMob&&(g?g.items.some(x=>x.masteryState==='weak'||x.hasPracticeGap):false))
 const toggled=view.kpDomainToggled||{}
 return Object.prototype.hasOwnProperty.call(toggled,domain)?!!toggled[domain]:base
}

function kpPositionFullMapHtml(idx){
 const idxN=+idx
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const ctx=kpDomainGroupsOf(idxN)
 const {all,filtered,st,lv,q,isFiltered}=ctx
 const stCount={all:all.length,weak:0,gap_practice:0,untested:0,passed:0}
 all.forEach(x=>{
  if(x.masteryState==='weak')stCount.weak++
  else if(x.masteryState==='untested')stCount.untested++
  else if(x.cogPassed)stCount.passed++
  if(x.hasPracticeGap)stCount.gap_practice++
 })
 const stChips=[['all',`全部 (${stCount.all})`],['weak',`待补强 (${stCount.weak})`],['gap_practice',`${fl?'学考已过·开口待练':'知行断层'} (${stCount.gap_practice})`],['untested',`未测评 (${stCount.untested})`],['passed',`已达标 (${stCount.passed})`]]
 const lvChips=[['all','全部等级'],['redline','红线必过'],['core','核心必备'],['elective','进阶选修']]
 const ladderSummaryHtml=typeof posLadderCardHtml==='function'?posLadderCardHtml(idxN,{selfMode:true,embedded:true}):''
 const tenureInfo=typeof personTenureInfo==='function'?personTenureInfo(idxN):null
 const diagBtnLabel=tenureInfo?.days!=null&&tenureInfo.days<90?'新人岗前首测':'按需自测 / 查漏补缺'
 const filterBar=`<div class="kp-map-filterbar">
  <div class="row wrap kp-filter-row" style="gap:6px">${stChips.map(([k,lbl])=>`<button type="button" class="kp-filter-chip chip${st===k?' is-active':''}" data-a="setKpMapStatus" data-v="${k}" aria-pressed="${st===k?'true':'false'}">${esc(lbl)}</button>`).join('')}</div>
  <div class="row wrap kp-filter-row" style="gap:6px">
   <small class="muted" style="font-weight:600">等级</small>
   ${lvChips.map(([k,lbl])=>`<button type="button" class="kp-level-chip chip${lv===k?' is-active':''}" data-a="setKpMapLevel" data-v="${k}" aria-pressed="${lv===k?'true':'false'}">${lbl}</button>`).join('')}
   <span class="kp-search-slot" style="margin-left:auto">${learnSearchFormHtml('kpMapQ',fl?'搜知识点名称 / 能力域':'搜 KP 编号 / 名称 / 能力域',view.kpMapQ)}</span>
   ${isFiltered?btn('clearKpMapFilters','清除筛选','x','link blueText slim',''):''}
  </div>
 </div>`
 const groupsHtml=ctx.groups.map(g=>{
  const isOpen=kpDomainEffectiveOpenOf(g.domain)
  const itemsSorted=[...g.items].sort((a,b)=>kpRowUrgencyRank(a)-kpRowUrgencyRank(b)||String(a.id).localeCompare(String(b.id)))
  const passedN=itemsSorted.filter(x=>x.cogPassed).length
  const redFailed=g.fullItems.filter(x=>x.level==='redline'&&x.masteryState==='weak').length
  const redUntested=g.fullItems.filter(x=>x.level==='redline'&&x.masteryState==='untested').length
  const wN=g.fullItems.filter(x=>x.masteryState==='weak').length
  const gapN=g.fullItems.filter(x=>x.hasPracticeGap).length
  const moreMap=view.kpDomainMore||{}
  const moreOpen=!!moreMap[g.domain]
  const shown=moreOpen?itemsSorted:itemsSorted.slice(0,8)
  const restN=Math.max(0,itemsSorted.length-8)
  const rowsHtml=shown.map(x=>{
   const cx=typeof learnCorpusKpCardExtra==='function'?learnCorpusKpCardExtra(idxN,x.id):null
   const evKey=idxN+'|'+x.id
   const levelBadge=x.level==='redline'?tag('红线','red'):x.level==='elective'?tag('选修','gray'):tag('核心','blue')
   const statusBadge=x.cogPassed
    ?(x.hasPracticeGap?tag('认知已达标','teal')+tag(fl?'学考已过 · 开口待练':'知行断层','orange'):tag('认知已达标','teal')+(cx?.diag.quad==='pending_corpus'?tag('待实战抽检','gray'):''))
    :x.masteryState==='weak'
     ?(cx?.diag.quad==='gap_basic'?tag(fl?'知识与实战均待加强':'基础薄弱','orange'):tag('认知待补强','orange')+tag('待实战抽检','gray'))
     :tag('未学习·未测评','gray')
   const corpusTag=cx?.sig&&cx.diag.isDemoSlot?`<span class="corpus-slot-chip">外部语料分析（示例）</span>`:''
   const dispBadge=cx?.sig?.disputeStatus==='accepted'?tag('已采纳','teal'):cx?.sig?.disputeStatus==='rejected'?tag('已驳回','orange'):cx?.sig?.disputeStatus==='pending'?tag('复核中','purple'):''
   const barColor=x.cogPassed?'#0cad8f':x.cog==null?'#cbd5e1':x.cog>=65?'#ed8b2d':'#d94342'
   const pct=x.cog!=null?Math.max(0,Math.min(100,x.cog)):0
   const scoreLine=x.cog!=null?`认知 ${x.cog} 分 / 达标线 ${x.passScore} 分`:`尚未测评 · 达标线 ${x.passScore} 分`
   const hasDiag=typeof diagnosticItems==='function'&&diagnosticItems(x.id,{targetPerson:idxN}).length>0
   const evBtn=cx&&cx.hasEvidence?`<button type="button" class="link blueText" data-a="toggleCorpusEv" data-v="${esc(evKey)}">${cx.evOpen?'收起依据':'看依据'}</button>`:''
   const dispBtn=cx?.sig&&!cx.sig.disputeStatus?`<button type="button" class="link muted" data-a="toggleCorpusDispute" data-v="${esc(evKey)}">标记误判</button>`:''
   const kpDrill=(db.drills||[]).find(d=>(typeof availableCase==='function'?availableCase(d):d.published!==false)&&(d.kps||[]).includes(x.id))
   let acts=''
   if(x.masteryState==='untested'){
    acts=hasDiag?btn('openDiag','开始自测','gauge','primary slim',x.id)+btn('openKp','看原文','book-open','outline slim',x.id):btn('openKp','先看原文','book-open','outline slim',x.id)
   }else if(x.masteryState==='weak'){
    acts=btn('openDiag','本点复测','gauge','primary slim',x.id)+btn('openKp','看原文','book-open','outline slim',x.id)+evBtn+dispBtn
   }else if(x.hasPracticeGap){
    const drillBtn=kpDrill?btn('startCoach','去情景演练','messages-square','primary slim',kpDrill.id):btn('goCoachKp','去情景演练','messages-square','primary slim',x.id)
    acts=drillBtn+btn('openKp','看原文','book-open','outline slim',x.id)+evBtn+dispBtn
   }else{
    acts=btn('openKp','复习原文','book-open','outline slim',x.id)+(hasDiag?btn('openDiag','再测巩固','refresh-cw','link blueText',x.id):'')
   }
   return `<div class="record corpus-kp-row" data-kp-row="${esc(x.id)}" data-mstate="${x.masteryState}" data-practice-gap="${x.hasPracticeGap?'1':'0'}" style="padding:10px 0;flex-direction:column;align-items:stretch;gap:6px">
    <div class="corpus-kp-head">
     <div class="row wrap" style="gap:6px;min-width:0;flex:1">${levelBadge}${statusBadge}${corpusTag}${dispBadge}<b style="font-size:13px">${fl?esc(x.name):`${esc(x.id)} · ${esc(x.name)}`}</b></div>
     <div class="row wrap corpus-kp-acts" style="gap:6px;flex:none">${acts}</div>
    </div>
    <div class="between wrap" style="gap:10px;align-items:center">
     <div class="progress" style="margin:0;flex:1;min-width:120px"><i style="width:${pct}%;background:${barColor}"></i></div>
     <small class="muted" style="margin:0;white-space:nowrap">${esc(scoreLine)}</small>
    </div>
    ${cx?cx.evHtml+cx.dispHtml:''}
   </div>`
  }).join('')
  const moreBtn=itemsSorted.length>8?`<div style="padding:6px 0 2px;text-align:center">${btn('toggleKpDomainMore',moreOpen?'收起多余项 ▴':`展开更多 (剩余 ${restN} 条)`,'',moreOpen?'link muted slim':'outline slim',g.domain)}</div>`:''
  return `<div class="kp-domain-group${isOpen?' is-open':''}" data-domain="${esc(g.domain)}" data-open="${isOpen?'1':'0'}">
   <button type="button" class="kp-domain-head" data-a="toggleKpDomain" data-v="${esc(g.domain)}" aria-expanded="${isOpen?'true':'false'}">
    <span class="row wrap" style="gap:8px;align-items:center;min-width:0">${ic(isOpen?'chevron-down':'chevron-right',16)}<b style="font-size:13.5px">${esc(g.domain)}</b><small class="muted">认知已达标 ${passedN} / ${itemsSorted.length}</small></span>
    <span class="row wrap" style="gap:5px;align-items:center">${redFailed?tag(`含 ${redFailed} 条红线待补强`,'red'):''}${redUntested?tag(`含 ${redUntested} 条红线待初评`,'gray'):''}${wN?tag(`${wN} 项待补强`,'orange'):''}${gapN?tag(`${gapN} 项${fl?'开口待练':'知行断层'}`,'orange'):''}</span>
   </button>
   <div class="kp-domain-body" ${isOpen?'':'hidden'}>${rowsHtml}${moreBtn}</div>
  </div>`
 }).join('')
 const bodyHtml=!all.length
  ?'<p class="muted" style="padding:10px 0">本岗位暂未配置启用中的知识点。</p>'
  :!filtered.length
   ?'<p class="muted" style="padding:10px 0">没有符合当前筛选条件的知识点，可点击上方「清除筛选」查看全部。</p>'
   :groupsHtml
 return `<div class="subcard learn-kp-map-card spacing">
  <div class="between wrap" style="gap:8px;margin-bottom:10px">
   <div class="row wrap" style="gap:8px;align-items:center"><b style="font-size:14.5px">🎯 知识点掌握度 · 岗位知识点全貌</b><span class="pos-cap">共 ${all.length} 个</span><span class="muted" style="font-size:12px">显示 ${filtered.length} 个</span></div>
   ${btn('openDiag',diagBtnLabel,'refresh-cw','outline slim')}
  </div>
  ${ladderSummaryHtml}
  ${filterBar}
  <div class="kp-domain-list">${bodyHtml}</div>
 </div>`
}

function learnMistakeBookHtml(idx){
 const idxN=+idx
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const isMob=typeof window!=='undefined'&&window.innerWidth<=760
 const pageSize=isMob?1:4
 const kpLbl=k=>fl&&(typeof kpDisplayName==='function')?kpDisplayName(k,'知识点'):(k||'知识点')
 const list=(db.mistakes?.[idxN]||[])
 const openList=list.filter(m=>!m.fixed),fixedList=list.filter(m=>m.fixed)
 const tab=view.misTab==='fixed'?'fixed':'open'
 const base=tab==='fixed'?fixedList:openList
 const kpCounts=new Map()
 base.forEach(m=>{const k=m.kp||'知识点';kpCounts.set(k,(kpCounts.get(k)||0)+1)})
 const kpCur=view.misKp&&view.misKp!=='all'&&kpCounts.has(view.misKp)?view.misKp:'all'
 const q=norm(String(view.misQ||'').trim())
 const filtered=base.filter(m=>{
  if(kpCur!=='all'&&(m.kp||'知识点')!==kpCur)return false
  if(!q)return true
  const dq=db.diagQuestions.find(x=>x.id==m.qid),a=doc(m.kb)
  return norm(`${m.kp||''} ${kpLbl(m.kp)} ${dq?.q||''} ${a?.say||''} ${a?.title||''}`).includes(q)
 })
 const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize))
 const pg=Math.min(Math.max(1,parseInt(view.misPg,10)||1),totalPages)
 const pageItems=filtered.slice((pg-1)*pageSize,pg*pageSize)
 const kpOpts=`<option value="all" ${kpCur==='all'?'selected':''}>全部知识点</option>${[...kpCounts.keys()].map(k=>`<option value="${esc(k)}" ${kpCur===k?'selected':''}>${esc(kpLbl(k))}（${kpCounts.get(k)}）</option>`).join('')}`
 const rowsHtml=pageItems.map(m=>{
  const dq=db.diagQuestions.find(x=>x.id==m.qid),a=doc(m.kb)
  const mKey=m.qid+'|'+m.kp
  if(!dq||!questionFor(dq,m.kp)||dq.kb!==m.kb)return `<div class="record learn-mis-row" data-mis-key="${esc(mKey)}" data-kp="${esc(m.kp||'')}" style="padding:10px 0;align-items:flex-start;gap:10px"><div style="min-width:0;flex:1 1 240px"><div class="row wrap" style="gap:6px">${tag(kpLbl(m.kp),'purple')}${tag('依据待复核','orange')}<b>${esc(dq?.q||'原关联题库或依据已变更')}</b></div><small class="muted">${fl?'原引用知识已更新，请查看最新知识或定向复测':`原引用 KB-${esc(m.kb)} 已更新，请查看最新知识或定向复测`}</small></div><div class="row wrap" style="gap:6px;flex:none">${btn('openMistakes','查看','check','light slim',mKey)}${btn('openDiag','定向复测','refresh-cw','outline slim',m.kp||'')}</div></div>`
  return `<div class="record learn-mis-row" data-mis-key="${esc(mKey)}" data-kp="${esc(m.kp||'')}" style="padding:10px 0;align-items:flex-start;gap:10px"><div style="min-width:0;flex:1 1 240px"><div class="row wrap" style="gap:6px">${tag(kpLbl(m.kp),'purple')}${m.fixed?tag('已巩固','teal'):tag('未巩固','red')}<b style="font-size:13px">${esc(dq?.q||'知识点错题')}</b></div>${a?.say?`<p class="tipinline" style="margin:6px 0 0">💬 金牌话术：${esc(a.say)}</p>`:''}</div><div class="row wrap" style="gap:6px;flex:none">${btn('openMistakes',m.fixed?'再练':'重练','check','light slim',mKey)}${a?btn('doc','原文','book-open','link blueText',a.id):''}</div></div>`
 }).join('')
 const emptyHtml=`<p class="muted" style="padding:12px 0;margin:0">${filtered.length===0&&base.length>0?'未找到匹配的错题，可调整筛选或关键字。':tab==='fixed'?'暂无已巩固历史错题，答对巩固的题目会自动归档到这里。':'错题本已清空 🎉 随堂小测、认证考核或复测中答错的题目会自动沉淀于此。'}</p>`
 const pager=filtered.length>pageSize?`<div class="learn-mis-pager between wrap" style="gap:8px;margin-top:8px;padding-top:10px;border-top:1px solid #eef2f7">
  <small class="muted">共 ${filtered.length} 条 · 每页 ${pageSize} 条</small>
  <div class="row wrap" style="gap:8px;align-items:center"><button type="button" class="outline slim" data-a="setMisPg" data-v="${pg-1}" ${pg<=1?'disabled':''}>上一页</button><span class="muted">·</span><span style="font-size:12.5px">第 ${pg} / ${totalPages} 页</span><span class="muted">·</span><button type="button" class="outline slim" data-a="setMisPg" data-v="${pg+1}" ${pg>=totalPages?'disabled':''}>下一页</button></div>
 </div>`:''
 return `<div class="subcard learn-mis-card spacing" data-mis-tab="${tab}">
  <div class="between wrap" style="gap:8px;margin-bottom:10px">
   <div class="row wrap" style="gap:8px;align-items:center"><b style="font-size:14.5px">📕 我的错题本与金牌话术</b><small class="muted" style="font-size:12px">共 ${base.length} 条</small></div>
   ${openList.length?btn('openMistakes','一键逐题巩固','circle-play','primary slim',''):''}
  </div>
  <div class="row wrap" style="gap:8px;align-items:center;margin-bottom:10px">
   <div class="row wrap" style="gap:6px">
    <button type="button" class="kp-filter-chip chip${tab==='open'?' is-active':''}" data-a="setMisTab" data-v="open">未巩固 (${openList.length})</button>
    <button type="button" class="kp-filter-chip chip${tab==='fixed'?' is-active':''}" data-a="setMisTab" data-v="fixed">已巩固历史 (${fixedList.length})</button>
   </div>
   <select class="mis-kp-sel" data-k="misKp" aria-label="按知识点筛选错题" style="max-width:210px;padding:5px 9px;font-size:12.5px">${kpOpts}</select>
   ${learnSearchFormHtml('misQ',fl?'搜题干 / 话术 / 知识点':'搜题干 / 话术 / KP',view.misQ)}
  </div>
  <div class="learn-mis-list">${rowsHtml||emptyHtml}</div>
  ${pager}
 </div>`
}

function learning(){
 ensureLearnerInScope()
 const todoSum=myLearningTodoSummary(db.person)
 const pendSigns=todoSum.signoffs
 const myOpenRems=todoSum.remedials
 const myProjs=todoSum.activeProjs
 const pending=todoSum.courses.length
 const rdy=calcReadiness(db.person)
 const radar=personRadarItems(db.person),concave=radar.filter(x=>x.gap)
 const radarAllUntested=radar.length>0&&radar.every(x=>x.untested)
 const allMyMistakes=(db.mistakes?.[db.person]||[]).filter(m=>!m.fixed)
 const scopeOk=p=>typeof projectScopeMatch==='function'?projectScopeMatch(p,db.person):(p.positions||[]).includes(current()[1])
 const openOk=p=>typeof projectOpen==='function'?projectOpen(p):p.status==='进行中'&&(!p.due||p.due>=today())

 // 全部参训/报名记录按状态分层（不漏候补 / 待审批 / 取消待审 / 待开班 / 已结业 / 已截止）
 const myEnrollRecords=(db.enrollments||[])
  .filter(e=>+e.person===+db.person&&e.status!=='已取消')
  .map(e=>({en:e,p:(db.projects||[]).find(x=>x.id===e.projId)}))
  .filter(x=>x.p)
 const activeEnrollRecs=myEnrollRecords.filter(x=>openOk(x.p)&&x.en.status==='已通过'&&!x.en.grad)
 const pendingEnrollRecs=myEnrollRecords.filter(x=>['待审批','候补','取消待审'].includes(x.en.status))
 const doneEnrollRecs=myEnrollRecords.filter(x=>x.en.grad||!openOk(x.p))

 const rawOpenRecs=(db.projects||[]).filter(p=>{
  if(!openOk(p)||!scopeOk(p)||p.signup==='指派制')return false
  return !db.enrollments.some(e=>e.projId===p.id&&e.person===db.person&&e.status!=='已取消')
 })
 const openQ=norm(view.learnOpenQ||'')
 const openRecs=openQ?rawOpenRecs.filter(p=>norm(p.name+' '+(p.sub||'')+' '+(p.type||'')+' '+((p.positions||[]).join(' '))).includes(openQ)):rawOpenRecs

 const myTodoCount=todoSum.strongTotal
 const allMineCourses=mine()
 const passedCoursesCount=allMineCourses.filter(c=>student(c).passed).length
 const courseFilter=view.learnCourseFilter||'all'
 const courseQ=norm(view.learnCourseQ||'')
 const filteredCourses=allMineCourses.filter(c=>{
  const st=student(c)
  if(courseFilter==='pending'&&st.passed)return false
  if(courseFilter==='passed'&&!st.passed)return false
  if(courseQ&&!norm(c.title+' '+(c.kp||'')+' '+(c.role||'')+' KB-'+c.k).includes(courseQ))return false
  return true
 })
 const archivedCourses=db.classes.filter(c=>canRead(doc(c.k))&&allows(c.sourceScope||'staff')&&members(c).includes(db.person)&&(c.progress[db.person]?.passed||!active(c)&&c.progress[db.person]))

 const isMobLearn=typeof window!=='undefined'&&window.innerWidth<=760
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const defaultLearnTab=isMobLearn?'todo':'all'
 const learnTab=['all','todo','projects','courses','profile','reads'].includes(view.learnTab)?view.learnTab:defaultLearnTab
 const showTab=k=>learnTab==='all'||learnTab===k
 if(view.learnSub==='ability'){
  return typeof statsPersonPageHtml==='function'?statsPersonPageHtml(whoAmI(),null,{selfMode:true,targetIdx:+db.person}):empty('能力明细模块加载中')
 }

 // HQ/管理视角默认选中总部运营账号（无一线待办）时的轻引导
 const isHqAccount=(isHQ()||isRegional()||isManager())&&(current()[1]==='总部运营'||+db.person===10)
 let hqBannerHtml=''
 if(isHqAccount){
  const candIdx=people.findIndex((x,i)=>i===3&&x[1]!=='总部运营'&&x[1]!=='区域培训老师')
  const demoIdx=candIdx>=0?candIdx:people.findIndex(x=>x[1]!=='总部运营'&&x[1]!=='区域培训老师')
  const demoPerson=demoIdx>=0?people[demoIdx]:null
  hqBannerHtml=demoPerson?`<div class="panel learn-hq-guide"><div class="between wrap" style="gap:10px"><div class="row wrap" style="gap:8px">${ic('info',16,'blueText')}<span>当前为总部视角，默认无一线参训项目与补训；可一键切换一线学员体验完整学练闭环。</span></div>${btn('switchLearnDemo',`切换为${esc(demoPerson[1])}体验（${esc(demoPerson[0])}）`,'arrow-right','primary slim',String(demoIdx))}</div></div>`:''
 }

 const renderActiveProjCard=p=>{
  const en=db.enrollments.find(e=>e.projId==p.id&&e.person==db.person&&e.status!=='已取消')
  const allLearnDocs=(p.learnDocIds||[]).map(doc).filter(Boolean)
  const learnDocs=allLearnDocs.filter(d=>valid(d)&&effective(d)&&!d.recalled)
  const removedDocs=allLearnDocs.filter(d=>!learnDocs.includes(d))
  const pr=typeof projProgress==='function'?projProgress(en):{readDocs:[],extDone:[],drills:[]}
  const readSet=new Set((pr.readDocs||[]).map(Number))
  const removedHtml=removedDocs.length?`<div class="warn" style="margin-top:4px;padding:6px 9px;font-size:12px">原资料已下架，待总部更新（${removedDocs.length} 篇）</div>`:''
  const readCount=learnDocs.filter(d=>readSet.has(d.id)).length
  const docLinks=learnDocs.length?`<div class="learn-doc-list" style="margin-top:6px"><small class="muted">资料已读 ${readCount}/${learnDocs.length} 篇</small>${learnDocs.map(d=>{
   if(readSet.has(d.id))return `<div class="learn-doc-row is-read"><span class="learn-doc-title">${tag('已读','teal')}<span>${esc(d.title)}</span></span>${btn('doc','回看','book-open','link blueText slim',d.id)}</div>`
   return `<div class="learn-doc-row"><span class="learn-doc-title">${tag('待读','orange')}<span>${esc(d.title)}</span></span><div class="row" style="gap:6px;flex:none">${btn('doc','查看','book-open','link blueText slim',d.id)}${btn('markProjDocRead','标记已读','check','outline slim',p.id+'|'+d.id)}</div></div>`
  }).join('')}</div>`:''
  const drillIds=(p.nodeConfig?.drillIds||[]).length?p.nodeConfig.drillIds:(p.nodeConfig?.modules||[]).flatMap(m=>m.nodes||[]).filter(n=>n.k==='drill').flatMap(n=>n.drillIds||[])
  const drillSet=new Set(pr.drills||[])
  const drillLinks=drillIds.length?`<div class="row wrap" style="gap:6px;margin-top:6px"><small class="muted">演练完成 ${drillIds.filter(id=>drillSet.has(id)).length}/${drillIds.length} 个：</small>${drillIds.map(id=>{const d=(db.drills||[]).find(x=>x.id===id);if(!d)return tag('剧本已下架','gray');return drillSet.has(id)?tag('已完成 '+d.title.slice(0,12),'teal'):btn('startProjDrill',esc(d.title),'messages-square','outline slim',p.id+'|'+d.id)}).join('')}</div>`:''
  const extCourses=(p.extCourses||[]).length?p.extCourses:(p.nodeConfig?.modules||[]).flatMap(m=>m.nodes||[]).filter(n=>n.k==='learn'&&n.rel==='清河大学课程').map(n=>({id:n.extCourseId||'',url:n.extCourseUrl||''}))
  const extDone=new Set(pr.extDone||[])
  const extLinks=extCourses.length?`<div class="row wrap" style="gap:6px;margin-top:6px"><small class="muted">外部课：</small>${extCourses.map(c=>{const done=extDone.has(c.id||'external');return `${c.url?`<a class="link blueText" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.id||'清河大学课程')}</a>`:tag(c.id||'清河大学课程','blue')}${done?tag('已完成','teal'):btn('markProjExtDone','确认已完成学习','check','outline slim',p.id)}`}).join('')}</div>`:''
  const practiceNodes=(p.nodeConfig?.modules||[]).flatMap(m=>m.nodes||[]).filter(n=>['practice','check'].includes(n.k)&&n.rel!=='无')
  const practiceHtml=practiceNodes.length?`<div class="row wrap" style="gap:6px;margin-top:6px"><small class="muted">任务要求：</small>${practiceNodes.map(n=>tag(`${n.name} · ${n.rule||'按要求完成并提交检核'}`,en.grad?'teal':'orange')).join('')}</div>`:''
  const stageStrip=p.type==='新人训'&&p.stages?.length?`<div class="row wrap" style="gap:6px;margin-top:6px">${p.stages.map(s=>tag(`${s.name}→${s.gate}`,'blue')).join('')}${p.maxSignupAttempts?tag(`已报 ${personAttempts(p.id,db.person)}/${p.maxSignupAttempts} 次`,'gray'):''}</div>`:''
  const waitClassNote=p.hasOffline&&!en?.cls?(p.classPub?'已通过 · 等待分班':'已通过 · 待总部开放班次'):''
  const schedHtml=en?.cls?formatClassScheduleLine(p,en.cls):''
  return `<div class="record learn-proj-record"><div style="min-width:0;flex:1"><div class="row wrap" style="gap:6px">${tag('我的参训任务','blue')}${statusTag(en.grad?'已闭环':en.status)}<b>${esc(p.name)}</b>${p.hasOffline?tag('含线下班次','purple'):''}${dueWarnTag(p.due,en?.grad)}</div><p class="muted">截止 ${esc(p.due)}${waitClassNote?' · '+waitClassNote:''}${en?.cls?' · 分班：'+esc(en.cls):''}${en?.score!=null?' · 成绩 '+en.score+' 分':''}</p>${schedHtml}${stageStrip}${removedHtml}${docLinks}${drillLinks}${extLinks}${practiceHtml}</div><div class="row wrap">${learnerEnrollment(en,p)}${btn('openLearnerProjDetail','项目详情','arrow-up-right','link blueText slim',p.id)}</div></div>`
 }

 const renderPendingEnrollCard=({en,p})=>{
  const isWait=en.status==='候补'
  const wPos=isWait&&typeof waitlistPos==='function'?waitlistPos(en):0
  const stTag=isWait?tag('候补'+(wPos?' #'+wPos:''),'orange'):en.status==='取消待审'?tag('取消待审','orange'):tag('待审批','blue')
  const meta=[
   p.due?`截止 ${esc(p.due)}`:'',
   en.at?`申请日 ${esc(en.at)}`:'',
   en.cancelReason?`取消原因：${esc(en.cancelReason)}`:'',
   en.note?`备注：${esc(en.note)}`:''
  ].filter(Boolean).join(' · ')
  return `<div class="record learn-proj-record"><div style="min-width:0;flex:1"><div class="row wrap" style="gap:6px">${stTag}${tag(p.sub||p.type||'学习项目','gray')}<b>${esc(p.name)}</b></div><p class="muted">${meta||'等待区域 / 总部老师审批'}</p></div><div class="row wrap">${learnerEnrollment(en,p)}${btn('openLearnerProjDetail','项目详情','arrow-up-right','link blueText slim',p.id)}</div></div>`
 }


 const renderDoneEnrollCard=({en,p})=>{
  const stTag=en.grad?tag('已结业','teal'):tag(!openOk(p)?'已截止':en.status,'gray')
  const meta=[
   en.score!=null?`成绩 ${en.score} 分`:'',
   en.gradAt?`结业于 ${esc(en.gradAt)}`:(en.signedAt?`签到于 ${esc(en.signedAt)}`:''),
   p.due?`截止 ${esc(p.due)}`:''
  ].filter(Boolean).join(' · ')
  return `<div class="record" style="padding:8px 0"><div style="min-width:0;flex:1"><div class="row wrap" style="gap:6px">${stTag}<b>${esc(p.name)}</b>${en.cls?tag(en.cls,'gray'):''}</div><p class="muted">${meta||'已完成或已归档'}</p></div><div class="row">${en.grad&&en.score!=null?tag('结业通过','teal'):''}</div></div>`
 }

 const todoSplitHint=pending?`<small class="muted" style="margin-left:4px">强待办 ${myTodoCount} 项 · 必修课 ${pending} 门</small>`:''
 const todayMustHtml=section(`今日必做 ${myTodoCount?tag(myTodoCount+' 项待完成','orange'):tag('今日学习任务已清零 ✓','teal')} ${todoSplitHint}`,
  myTodoCount?(
   `<div class="column" style="gap:8px">`+
   (pendSigns.length?`<div class="learn-sync-hint">${ic('refresh-cw',13,'blueText')}<span>与左侧「我的必签」实时同步，任一处签收即核销。</span></div>`:'')+
   pendSigns.map(s=>{
    const quizKp=typeof signoffQuizKp==='function'?signoffQuizKp(s):''
    const qItems=typeof diagnosticItems==='function'?diagnosticItems(quizKp,{miniCount:3,kbId:s?.kbId||0,source:'signoff_quiz'}):[]
    const qHint=qItems.length?`阅读口径与红线后完成 ${qItems.length} 题随堂小测`:'阅读口径与红线后确认已知悉'
    return `<div class="record"><div><div class="row wrap" style="gap:6px">${tag('必签新政','red')}<b>${esc(s.title)}</b>${dueWarnTag(s.due,false)}</div><p class="muted">截止 ${esc(s.due)} · ${qHint}</p></div>${btn('openSignRead','立即签收','badge-check','primary slim',s.id)}</div>`
   }).join('')+
   myOpenRems.map(r=>{
    const c=typeof practicalClassForRem==='function'?practicalClassForRem(r):null
    const hasDiag=diagnosticItems(r.kp).length>0
    const dr=r.src==='情景陪练'?(db.drills||[]).find(d=>(typeof availableCase==='function'?availableCase(d):d.published!==false)&&(d.kps||[]).includes(r.kp)):null
    const action=r.src==='实操回炉'
     ?(c?btn('course','进入实操课','clipboard-check','primary slim',c.id):(hasDiag?btn('openDiag','定向复测','gauge','primary slim',r.kp):tag('等待实操课','gray')))
     :r.src==='情景陪练'
      ?(dr?btn('startCoach','去情景陪练','messages-square','primary slim',dr.id):btn('goCoachKp','去情景陪练','messages-square','primary slim',r.kp))
      :btn('openDiag','定向复测','gauge','primary slim',r.kp)
    const remKpLabel=fl&&(typeof kpDisplayName==='function')?kpDisplayName(r.kp):r.kp
    const remReason=fl&&(typeof cleanFrontlineText==='function')?cleanFrontlineText(r.reason):r.reason
    return `<div class="record"><div><div class="row wrap" style="gap:6px">${tag('补训核销','orange')}${tag(remKpLabel,'purple')}<b>${esc(r.src)}</b>${dueWarnTag(r.due,r.done)}</div><p class="muted">${esc(remReason)} · ${esc(r.due)} 截止</p></div>${action}</div>`
   }).join('')+
   myProjs.map(renderActiveProjCard).join('')+
   `</div>`
  ):`<div class="between wrap" style="gap:10px;padding:4px 0"><div class="row" style="gap:8px">${ic('check-circle-2',20,'blueText')}<span>今日学习任务已清零 ✓，可随时体验情景演练或查漏补缺。</span></div><div class="row" style="gap:6px">${go('coach','情景演练','messages-square','light slim')}${btn('openDiag','查漏补缺测','gauge','outline slim')}</div></div>`,
  canCoachManage()?go('storeCoach','门店入店辅导 →','building-2','link blueText'):'',
  'learn-today-card'
 )

 // 「我的项目」全状态视图（进行中 / 待审批·候补·取消待审 / 已结业·已截止）
 const projFilter=['all','active','pending','done'].includes(view.learnProjFilter)?view.learnProjFilter:'all'
 const gradCount=doneEnrollRecs.filter(x=>x.en.grad).length
 const myProjStatusSummary=`<div class="learn-summary-strip"><span>进行中 <b>${activeEnrollRecs.length}</b></span><span>待审 / 候补 <b>${pendingEnrollRecs.length}</b></span><span>已结业 <b>${gradCount}</b></span><span>已截止/归档 <b>${doneEnrollRecs.length-gradCount}</b></span><span>必修课已通 <b>${passedCoursesCount}/${allMineCourses.length}</b></span></div>`
 const myProjFilterBar=`<div class="row wrap" style="gap:6px;margin-bottom:10px">${[['all',`全部 (${myEnrollRecords.length})`],['active',`进行中 (${activeEnrollRecs.length})`],['pending',`审批/候补 (${pendingEnrollRecs.length})`],['done',`已结业/截止 (${doneEnrollRecs.length})`]].map(([k,lbl])=>btn('learnProjFilter',lbl,'','chip '+(projFilter===k?'selected':''),k)).join('')}</div>`
 const myProjBodyHtml=myEnrollRecords.length?(
  `<div class="column" style="gap:8px">`+
  ((projFilter==='all'||projFilter==='active')&&activeEnrollRecs.length?`<div class="learn-proj-group">${learnTab==='projects'?activeEnrollRecs.map(x=>renderActiveProjCard(x.p)).join(''):`<small class="muted" style="display:block;margin-bottom:4px">进行中 / 待完成：${activeEnrollRecs.length} 项（已同步在上方「今日必做」展示，点击可快速推进资料、演练与签到）</small>`}</div>`:'')+
  ((projFilter==='all'||projFilter==='pending')&&pendingEnrollRecs.length?`<div class="learn-proj-group"><div class="muted" style="font-size:12px;font-weight:600;margin-bottom:4px">审批 / 候补 / 取消待审（${pendingEnrollRecs.length}）</div>${pendingEnrollRecs.map(renderPendingEnrollCard).join('')}</div>`:'')+
  ((projFilter==='all'||projFilter==='done')&&doneEnrollRecs.length?(
   projFilter==='done'||learnTab==='projects'
    ?`<div class="learn-proj-group"><div class="muted" style="font-size:12px;font-weight:600;margin-bottom:4px">已结业 / 已截止（${doneEnrollRecs.length}）</div>${doneEnrollRecs.map(renderDoneEnrollCard).join('')}</div>`
    :`<details class="panel coach-fold" style="margin:0"><summary>已结业 / 已截止项目（${doneEnrollRecs.length} 项 · 结业 ${gradCount} 项）</summary><div class="coach-fold-body">${doneEnrollRecs.map(renderDoneEnrollCard).join('')}</div></details>`
  ):'')+
  `</div>`
 ):'<p class="muted">暂无参训报名记录，可从下方「开放报名推荐」一键报名。</p>'
 const myAllProjsHtml=section(`我的项目 · 全状态进度`,myProjStatusSummary+myProjFilterBar+myProjBodyHtml,`<small class="muted">含进行中 / 待开班 / 待审批 / 候补 #N / 取消待审 / 已结业</small>`,'learn-myprojs-card')

 const openRecsHtml=(rawOpenRecs.length)?section(`开放报名推荐 (${openRecs.length}${rawOpenRecs.length!==openRecs.length?'/'+rawOpenRecs.length:''})`,
  (rawOpenRecs.length>=3?`<div class="between wrap" style="gap:8px;margin-bottom:8px">${learnSearchFormHtml('learnOpenQ','搜项目名称/分类/岗位',view.learnOpenQ)}</div>`:'')+
  (openRecs.length?`<div class="column" style="gap:8px">${openRecs.map(p=>{
   const leftSeat=p.quota>0?Math.max(0,p.quota-formalSeatCount(p.id)):null
   const seatTag=p.quota>0?(leftSeat>0?tag(`剩余 ${leftSeat}/${p.quota} 席`,'teal'):tag('席位已满 · 可候补','orange')):tag('不限席位','gray')
   const modeTag=p.hasOffline?tag('含线下班次','purple'):tag('纯线上 / 先报名后分班','blue')
   return `<div class="record"><div><div class="row wrap" style="gap:6px">${tag('可报名','teal')}${tag(p.sub||p.type||'未分类','orange')}${seatTag}${modeTag}<b>${esc(p.name)}</b>${dueWarnTag(p.due,false)}</div><p class="muted">截止 ${esc(p.due)} · 覆盖 ${esc((p.positions||[]).join('、'))} · ${esc(p.goal?.name||'')}</p></div><div class="row">${learnerEnrollment(db.enrollments.find(e=>e.projId===p.id&&e.person===db.person&&e.status!=='已取消'),p)}</div></div>`
  }).join('')}</div>`:'<p class="muted">未找到匹配的开放报名项目，请调整搜索关键词。</p>'),
  `<small class="muted">仅展示当前开放且匹配你岗位 / 区域的报名制项目</small>`):''

 const myReadCount=typeof personReadHistoryRows==='function'&&typeof canViewLearnReads==='function'&&canViewLearnReads(+db.person)?personReadHistoryRows(db.person).length:0
 const segTabItems=isMobLearn?[
  ['todo','今日待办',myTodoCount?String(myTodoCount):''],
  ['projects','我的项目',myEnrollRecords.length?String(myEnrollRecords.length):''],
  ['profile','能力档案',rdy.val!=null?rdy.val+'分':'未测'],
  ['reads','阅读记录',myReadCount?String(myReadCount):''],
  ['courses','错题与必修',(pending+allMyMistakes.length)?String(pending+allMyMistakes.length):''],
  ['all','全部概览','']
 ]:[
  ['all','全部概览',''],
  ['todo','今日待办',myTodoCount?String(myTodoCount):''],
  ['projects','我的项目',myEnrollRecords.length?String(myEnrollRecords.length):''],
  ['courses','必修与错题',(pending+allMyMistakes.length)?String(pending+allMyMistakes.length):''],
  ['profile','能力档案',rdy.val!=null?rdy.val+'分':'未测'],
  ['reads','阅读记录',myReadCount?String(myReadCount):'']
 ]
 const segNavHtml=`<div class="learn-seg-bar" role="tablist" aria-label="我的学习视图切换">${segTabItems.map(([k,lbl,cnt])=>`<button type="button" role="tab" aria-selected="${learnTab===k?'true':'false'}" class="learn-seg-btn${learnTab===k?' is-active':''}" data-a="learnTab" data-v="${k}">${lbl}${cnt?`<span class="learn-seg-cnt">${esc(cnt)}</span>`:''}</button>`).join('')}</div>`

 const selfComp=typeof personComplianceOf==='function'?personComplianceOf(db.person):null
 const selfPScore=typeof personPracticeScoreOf==='function'?personPracticeScoreOf(db.person):null
 const selfGrowth=typeof selfGrowthMetaOf==='function'?selfGrowthMetaOf(selfPScore,rdy.val):{label:'暂无实战结果',tone:'gray'}
 const selfSummaryStrip=`<div class="learn-self-summary between wrap" style="gap:8px;margin-bottom:10px"><div class="row wrap" style="gap:6px;align-items:center">${selfComp&&typeof complianceBadgeHtml==='function'?complianceBadgeHtml(selfComp):''}${tag(selfGrowth.label,selfGrowth.tone)}<small class="muted">${selfPScore!=null?`我的实战分 ${selfPScore} 分 · `:''}仅看本人成长与匿名基准对比</small></div>${btn('openSelfAbility','查看我的完整能力明细','arrow-up-right','primary slim','')}</div>`
 const learnTenure=typeof personTenureInfo==='function'?personTenureInfo(db.person):null
 const isNewHireLearner=learnTenure?.days!=null&&learnTenure.days<90
 const learnDiagBtnLabel=isNewHireLearner?'新人岗前首测':'按需自测 / 查漏补缺'
 const profileHtml=section('我的能力档案 · 5 维双圈雷达与匿名基准',
  selfSummaryStrip+
  (radarAllUntested?`<div class="summary learn-untested-banner" style="margin-bottom:10px"><div class="between wrap" style="gap:8px"><span>尚未完成能力测评，以下各维度如实标注为「未测评」，不展示默认假分。</span>${btn('openDiag',isNewHireLearner?'立即新人岗前首测':'按需自测 / 查漏补缺','gauge','primary slim')}</div></div>`:'')+
  `<div class="radar-grid">${renderDualRadarSvg(radar,{w:280,h:240,r:82,corpusLegend:true,baseLabel:personBaselineInfo(db.person,'national').label})}${dimScoreTableHtml(radar,'目标线',{compliance:selfComp})}</div>`+
  (concave.length?`<div class="warn" style="margin-top:10px">${fl?`实战提醒：<b>${esc(concave.map(c=>c.label).join('、'))}</b> 学考已过、实战待练，建议立即开展情景演练巩固开口表达。`:`凹角预警：<b>${esc(concave.map(c=>c.label).join('、'))}</b> 理论已过关但实战开口得分偏低，建议立即开展情景演练。`}${go('coach','去情景演练 →','','link blueText')}</div>`:'')+
  (typeof personEvalIssuesPanelHtml==='function'?personEvalIssuesPanelHtml(db.person,{isSelf:true}):'')
 )

 const kpFullMapHtml=(learnTab==='all'||learnTab==='profile')?kpPositionFullMapHtml(db.person):''
 const mistakesOnlyHtml=learnTab==='courses'?learnMistakeBookHtml(db.person):''
 const misCardInProfile=(learnTab==='all'||learnTab==='profile')?learnMistakeBookHtml(db.person):''

 const coursesFilterBar=allMineCourses.length>=2?`<div class="between wrap" style="gap:8px;margin-bottom:8px"><div class="row wrap" style="gap:6px">${[['all',`全部 (${allMineCourses.length})`],['pending',`待学 (${pending})`],['passed',`已通过 (${passedCoursesCount})`]].map(([k,lbl])=>btn('learnCourseFilter',lbl,'','chip '+(courseFilter===k?'selected':''),k)).join('')}</div>${allMineCourses.length>=3?learnSearchFormHtml('learnCourseQ',fl?'搜课程标题':'搜课程标题/KP',view.learnCourseQ):''}</div>`:''
 const coursesHtml=section(`📚 推荐场景必修课 ${pending?tag(pending+' 门待学','blue'):tag('已全部通过','teal')}`,
  coursesFilterBar+(filteredCourses.map(c=>{
   const p=student(c),qs=courseQuestions(c),refDoc=doc(c.k)
   const kpBadge=c.kp?tag(fl&&(typeof kpDisplayName==='function')?kpDisplayName(c.kp):c.kp,'purple'):''
   const refInfo=fl?(refDoc?.title?`依据《${esc(refDoc.title.slice(0,18))}》`:'依据最新版'):`KB-${c.k} v${c.v}`
   return `<div class="record"><div>${row(learningStatus(p),'<b>'+esc(c.title)+'</b>',kpBadge)}<p>${c.role} · ${qs.length} 道题${c.practice?' + 模拟交付实操':''} · ${refInfo} · ${c.due} 截止 ${dueWarnTag(c.due,p.passed)}</p></div>${btn('course',p.passed?'复习':p.exam?'去实操':p.attempts.length?'错题重练':'开始学习','book-open','light',c.id)}</div>`
  }).join('')||empty(allMineCourses.length?'无匹配课程':'暂无必修课'))
 )
 const archivedHtml=`<details class="panel coach-fold"><summary>🎓 历史学习档案（${archivedCourses.length} 门 · 换版旧成绩永久留档）</summary><div class="coach-fold-body">${archivedCourses.map(c=>`<div class="record"><div><b>${esc(c.title)} · v${c.v}</b><p>${student(c).attempts.length} 次作答 · ${student(c).passed||'未通过'}</p></div>${active(c)?tag('当前有效','teal'):tag('历史版本留档')}</div>`).join('')||'<p class="muted">完成的课程与历史版本成绩会永久保存在这里，知识换版不会清空。</p>'}</div></details>`

 return pageHead('我的学习',`${current()[0]}（${current()[1]}）· ${rdy.val!=null?'岗位就绪度 '+rdy.val+' 分':(isNewHireLearner?'待完成新人首测':'暂未测评')} · 强待办 ${myTodoCount} 项${pending?' · 必修课 '+pending+' 门':''}。`,row(learnerControl(),btn('openDiag',learnDiagBtnLabel,'gauge','outline'),go('coach','情景演练','messages-square','primary')),'learn-page-head')+
 hqBannerHtml+
 segNavHtml+
 (showTab('todo')?todayMustHtml:'')+
 (showTab('projects')?myAllProjsHtml+openRecsHtml:'')+
 ((learnTab==='all'||learnTab==='profile')?profileHtml+kpFullMapHtml+misCardInProfile:'')+
 (learnTab==='reads'&&(typeof learnReadHistoryTabHtml==='function')?learnReadHistoryTabHtml(db.person):'')+
 (learnTab==='courses'?mistakesOnlyHtml:'')+
 (showTab('courses')?coursesHtml+archivedHtml:'')
}

function coursePage(){
 const c=classOf(view.id)
 if(!canStudy(c))return empty('当前学员或知识版本已变化','请返回学习中心查看最新任务。',go('learn','我的学习','','primary'))
 const a=doc(c.k),p=student(c),qs=courseQuestions(c),last=p.attempts.at(-1)
 const isCrsRight=(qTuple,val)=>{
  const tp=qTuple[5]||(Array.isArray(qTuple[2])?'multi':'single')
  return typeof isQAnswerCorrect==='function'?isQAnswerCorrect({qType:tp,ans:qTuple[2],opts:qTuple[1]},val):(val==qTuple[2])
 }
 const score=last?.filter((x,j)=>qs[j]&&isCrsRight(qs[j],x)).length||0
 const fromUnified=!c.useLocalQuestions&&(db.diagQuestions||[]).some(q=>q.kb===c.k&&q.reviewStatus!=='pending'&&assetCurrent(q))
 const brief=section('01　阅读依据',`<h2>${esc(a.title)}</h2>${a.redline?`<div class="redline-box"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}<div class="summary">${esc(a.answer)}</div>${steps(a)}${richRead(a,'course',roleAt(db.person))}${c.material?`<div class="privateHandout">${row(ic('shield-check'),'<b>限定讲义</b>',tag('仅本期指派学员','purple'))}<p class="pre">${esc(c.material)}</p><small>${current().slice(0,3).join(' · ')}　·　仅供培训，不得外传</small></div>`:''}${row(btn('doc','查看完整原文','book-open','outline',a.id),!p.read?btn('readCourse','已读，开始答题','check','primary',c.id):tag('已读','teal'))}`)
 const test=section('02　场景判断'+(fromUnified?' '+tag('统一题库同步','teal'):''),!p.read?'<p class="muted">请先读完知识依据，确认已读后解锁题目。</p>':`<form data-f="quiz">${qs.map(([title,opts,right,why,_id,qTp],j)=>{
  const tp=qTp||(Array.isArray(right)?'multi':'single')
  const isMulti=tp==='multi'
  const lastVal=last?.[j]
  const rowOk=last&&isCrsRight(qs[j],lastVal)
  const pickedSet=new Set(Array.isArray(lastVal)?lastVal.map(Number):(lastVal!=null?[+lastVal]:[]))
  const rightSet=new Set(Array.isArray(right)?right.map(Number):[+right])
  const tpBadge=typeof qTypeLabel==='function'&&tp!=='single'?tag(qTypeLabel({qType:tp,ans:right}),qTypeTagColor({qType:tp,ans:right}))+' ':''
  return `<div class="question"><h4>${j+1}. ${tpBadge}${esc(title)}</h4>${opts.map((o,k)=>{
   const chk=pickedSet.has(k)
   const cls=last&&chk?(rightSet.has(k)?'correct':'incorrect'):''
   return `<label class="choice ${cls}"><input type="${isMulti?'checkbox':'radio'}" name="q${j}" value="${k}" ${p.exam||rowOk?'disabled':''} ${chk?'checked':''}>${esc(o)}</label>`
  }).join('')}${last?`<p class="explain">${rowOk?'回答正确':'上次选择有误'} · ${esc(why)}</p>`:''}</div>`
 }).join('')}${!p.exam?`<button class="primary">${last?'重新提交错题':'提交答案'}</button>`:tag('已全部答对','teal')}</form>`)
 return pageHead(esc(c.title),`${current().slice(0,3).join(' · ')}　/　KB-${c.k} v${c.v}　/　${c.due} 截止`,learningStatus(p))+
 `<div class="split"><div class="column">${brief}${test}${c.practice?section('03　交付实操',`<p>在独立训练单内完成验车、处理附件异常并勾选清单。不会影响真实业务单。</p>${p.exam&&(!p.passed||practiceTasks(c).length)?btn('practice','打开训练清单','clipboard-check','primary spacing',c.id):tag(p.passed?'实操已通过':'答题全对后解锁',p.passed?'teal':'gray')}`):''}</div><div class="column">${section('本次要求',`<p>${qs.length} 道场景题全部正确${c.practice?'，并独立完成一次模拟交付':''}。答错可查原文并重试，保留首次作答。</p><div class="divider"></div>${last?'<h3>最近成绩　'+score+' / '+qs.length+'</h3><p>已提交 '+p.attempts.length+' 次</p>':''}${p.passed?'<div class="speech">已于 '+p.passed+' 通过</div>':''}${row(go('learn','学习记录','award','light'),btn('fb','反馈内容','message-square-plus','outline',c.k))}`)}</div></div>`
}

function quiz(f,fd){
 if(!canStudy(classOf(view.id))||!student(classOf(view.id)).read)return toast("课程或学员已变化")
 const c=classOf(view.id),p=student(c),qs=courseQuestions(c),last=p.attempts.at(-1)||[]
 const isCrsRight=(q,val)=>{
  const tp=q[5]||(Array.isArray(q[2])?'multi':'single')
  return typeof isQAnswerCorrect==='function'?isQAnswerCorrect({qType:tp,ans:q[2],opts:q[1]},val):(val==q[2])
 }
 const result=qs.map((q,i)=>{
  if(last[i]!=null&&isCrsRight(q,last[i]))return last[i]
  const isMulti=(q[5]==='multi'||Array.isArray(q[2]))
  if(isMulti){
   const arr=fd?fd.getAll('q'+i).map(Number).filter(Number.isInteger).sort((a,b)=>a-b):(f['q'+i]!=null?[+f['q'+i]]:[])
   return arr.length?arr:-1
  }
  return f['q'+i]==null?-1:+f['q'+i]
 })
 if(result.includes(-1))return toast('还有题目没有作答')
 return commitWorkflow(()=>{
  p.attempts.push(result);p.exam=result.every((v,i)=>isCrsRight(qs[i],v))
  if(p.exam&&!c.practice)p.passed=today()
  const kps=linkedKps(c)
  const score=Math.round(100*result.filter((v,i)=>isCrsRight(qs[i],v)).length/Math.max(1,qs.length))
  const ready=db.readiness[db.person]??={scores:{}}
  ready.takenAt=today()
  kps.forEach(kp=>{
   const th=db.kps.find(k=>k.id===kp)?.passScore??db.cfg?.passScore??80
   db.attemptLog.push({id:'crs-'+c.id+'-'+Date.now()+'/'+kp,person:db.person,kp,position:current()[1],startedAt:today(),at:today(),items:[{id:c.id,k:c.k,v:c.v,ok:p.exam}],tasks:[],score,threshold:th,passed:p.exam})
   if(p.exam)ready.scores[kp]=Math.max(ready.scores[kp]||0,score)
  })
 },()=>{
  render(true);toast(!p.exam?'请查看解析，重新回答错题':p.passed?'课程已通过，学习记录与就绪度已更新':'答题通过，请继续完成实操')
  if(p.exam&&c.practice)$('[data-a="practice"]')?.scrollIntoView({block:'center'})
 })
}

const COACH_STAGES=['摸底中','现场辅导','30天陪跑','已结项']
const COACH_CHECKS=[
 {k:'tel2h',label:'线索 2H 内首触回访',cat:'运营与合规',defTag:'电话2H回访',defTitle:'线索留资 2H 内首触回访率拉齐至 95%+'},
 {k:'media',label:'新媒体蓝V与内容合规',cat:'运营与合规',defTag:'新媒体蓝V/合规',defTitle:'整改门店抖音/小红书蓝V认证与留资引导'},
 {k:'map',label:'高德/百度地图点亮与评价',cat:'运营与合规',defTag:'地图点亮与评价',defTitle:'核对地图定位点亮并及时回复低分评价'},
 {k:'greet',label:'展厅接待与探需规范',cat:'能力与话术',defKp:'KP-P01',defTitle:'强化展厅接待探需与核心车型卖点讲解'},
 {k:'drive',label:'试驾三核一签与路线安全',cat:'能力与话术',defKp:'KP-T01',defTitle:'规范试驾发车三核一签与辅助驾驶边界交代'},
 {k:'huddle',label:'每日 10 分钟晨会执行',cat:'管理与意愿',defTag:'晨会执行固化',defTitle:'恢复每日 10 分钟晨会匿名投票与 60 秒对练'}
]
const COACH_CHECKS_BY_TYPE={
 experience:COACH_CHECKS,
 integrated:[
  {k:'tel2h',label:'线索 2H 内首触回访',cat:'运营与合规',defTag:'电话2H回访',defTitle:'线索留资 2H 内首触回访率拉齐至 95%+'},
  {k:'greet',label:'展厅接待与探需规范',cat:'能力与话术',defKp:'KP-S03',defTitle:'强化展厅接待六步探需与卖点讲解'},
  {k:'drive',label:'试驾三核一签与路线安全',cat:'能力与话术',defKp:'KP-T01',defTitle:'规范试驾发车三核一签与辅助驾驶边界交代'},
  {k:'pdi',label:'交付六步验车与异常阻断',cat:'能力与话术',defKp:'KP-D01',defTitle:'严格执行交付六步验车，异议必暂停签收'},
  {k:'eta',label:'售后环检与备件 ETA 预警',cat:'运营与合规',defKp:'KP-B01',defTitle:'规范接车环检拍照留痕与备件超 24H 预警'},
  {k:'huddle',label:'每日 10 分钟晨会执行',cat:'管理与意愿',defKp:'KP-O01',defTitle:'恢复每日 10 分钟晨会匿名投票与 60 秒对练'}
 ],
 delivery:[
  {k:'pdi',label:'PDI 六步验车与异常阻断',cat:'能力与话术',defKp:'KP-D01',defTitle:'严格执行交付六步验车，缺件/漆面异议暂停签收'},
  {k:'docid',label:'本人/委托/单位资料核对',cat:'运营与合规',defKp:'KP-D01',defTitle:'规范三类交付主体证件与委托授权书核验'},
  {k:'plate',label:'临牌/保险生效与发票核对',cat:'运营与合规',defKp:'KP-D03',defTitle:'确认交强险生效及发票证件信息零差错再放行'},
  {k:'delay',label:'交付延期改约沟通口径',cat:'能力与话术',defKp:'KP-D04',defTitle:'落实“事实+方案+下次同步时间”延期沟通标准'},
  {k:'keychg',label:'数字钥匙与家充预期管理',cat:'能力与话术',defKp:'KP-D02',defTitle:'车主本人操作数字钥匙授权，禁代收验证码'},
  {k:'peak',label:'高峰期交车排班与动线',cat:'管理与意愿',defKp:'KP-D05',defTitle:'优化批量交付期错峰预约与整备协同动线'}
 ],
 service:[
  {k:'walk',label:'接车环检拍照留痕',cat:'运营与合规',defKp:'KP-A02',defTitle:'接车环检全角度拍照留痕，防止赔付争议'},
  {k:'quote',label:'工单预估确认与一次修复',cat:'能力与话术',defKp:'KP-A02',defTitle:'严禁未经确认擅自增项，交车前完成复测'},
  {k:'eta',label:'备件 ETA 更新与 24H 预警',cat:'运营与合规',defKp:'KP-B01',defTitle:'加急备件延误超 24H 主动同步节点与安抚'},
  {k:'warr',label:'三包索赔临界天数预警',cat:'运营与合规',defKp:'KP-B01',defTitle:'临近三包退换节点提前上报升级协同'},
  {k:'hv',label:'高压电下电与绝缘防护',cat:'运营与合规',defKp:'KP-A03',defTitle:'严格执行高压下电、验电、上锁挂牌作业红线'},
  {k:'huddle',label:'每日 10 分钟晨会执行',cat:'管理与意愿',defKp:'KP-O01',defTitle:'开展售后早会案例复盘与盲区提报'}
 ],
 bodyshop:[
  {k:'walk',label:'事故接车环检与定损核对',cat:'运营与合规',defKp:'KP-A04',defTitle:'核对事故定损单与拆检差异，透明同步客户'},
  {k:'tow',label:'新能源救援拖车安全指引',cat:'能力与话术',defKp:'KP-A04',defTitle:'严禁普通牵引硬拖，规范官方救援引导'},
  {k:'eta',label:'钣喷备件 ETA 与 24H 预警',cat:'运营与合规',defKp:'KP-B01',defTitle:'规范钣喷件调拨 ETA 更新与超期预警'},
  {k:'hv',label:'高压电安全隔离与防护具',cat:'运营与合规',defKp:'KP-A03',defTitle:'严格执行高压安全隔离与绝缘防护穿戴'},
  {k:'ehs',label:'危废台账与环保合规',cat:'运营与合规',defKp:'KP-A03',defTitle:'规范废漆渣/废电池/废油分类入库与危废台账'},
  {k:'huddle',label:'安全早会与红线宣贯',cat:'管理与意愿',defKp:'KP-O01',defTitle:'每日早会强调 EHS 环保与工位安全红线'}
 ]
}
function coachChecksForStore(storeOrType){
 if(!storeOrType)return COACH_CHECKS
 if(COACH_CHECKS_BY_TYPE[storeOrType])return COACH_CHECKS_BY_TYPE[storeOrType]
 const meta=typeof storeMetaOf==='function'?storeMetaOf(storeOrType):null
 const tp=meta?.storeType||'experience'
 return COACH_CHECKS_BY_TYPE[tp]||COACH_CHECKS
}
function checkItemState(st){
 if(!st)return 'unchecked'
 if(st.status==='ok'||st.status==='bad'||st.status==='unchecked')return st.status
 return st.bad?'bad':'ok'
}
function setCheckStateObj(c,ck,state){
 c.checks||={}
 const prev=c.checks[ck]||{}
 c.checks[ck]={status:state,bad:state==='bad',note:prev.note||''}
}
function aggregatePersonDiagnosis(idx,store=''){
 const p=people[idx]
 if(!p)return {hasData:false,score:null,sources:[],weakTags:[],rdyVal:null,fieldAvg:null,mistakeCnt:0,openRemCnt:0,logCnt:0,manualCnt:0}
 const sources=[],weakTags=[],seenWeak=new Set()
 const pushWeak=(kp,label,src,score=null)=>{
  const key=(kp||'')+'|'+label
  if(!label||seenWeak.has(key))return
  seenWeak.add(key)
  weakTags.push({kp:kp||'',label,src,score})
 }
 // 1. 线上学考 / 诊断分 (db.readiness)
 const rdy=calcReadiness(idx)
 if(rdy.val!=null){
  sources.push('学考')
  rdy.items.filter(x=>!x.pass).sort((a,b)=>a.val-b.val).forEach(x=>{
   pushWeak(x.kid,`${x.kp.name}（${x.val}分）`,'学考',x.val)
  })
 }
 // 2. 实战开口 / 录音陪练分 (db.fieldScores)
 const fs=db.fieldScores?.[idx]
 let fieldAvg=null
 if(fs&&Object.keys(fs).length){
  const dims=evalDimsOf()
  const vals=dims.map(d=>({d,v:fs[d.dk]})).filter(x=>x.v!=null)
  if(vals.length){
   sources.push('实战')
   fieldAvg=Math.round(vals.reduce((s,x)=>s+x.v,0)/vals.length)
   vals.filter(x=>x.v<(x.d.target||76)).sort((a,b)=>a.v-b.v).slice(0,2).forEach(x=>{
    pushWeak(x.d.kps?.[0]||'',`${x.d.name}实战偏低（${x.v}分）`,'实战',x.v)
   })
  }
 }
 // 3. 错题本与在途补训 (db.mistakes / db.remedials)
 const activeMis=(db.mistakes?.[idx]||[]).filter(m=>!m.fixed)
 const openRems=(db.remedials||[]).filter(r=>r.person===idx&&!r.done)
 if(activeMis.length||openRems.length){
  sources.push('错题/补训')
  activeMis.forEach(m=>{
   const kpObj=(db.kps||[]).find(k=>k.id===m.kp)
   pushWeak(m.kp,kpObj?`${kpObj.name}错题未巩固`:`${m.kp}错题未巩固`,'错题')
  })
  openRems.forEach(r=>{
   const kpObj=(db.kps||[]).find(k=>k.id===r.kp)
   pushWeak(r.kp,`${kpObj?kpObj.name:r.kp}（${r.src}待核销）`,'补训')
  })
 }
 // 4. 本店巡店观察 + 培训老师手工标注短板 (db.storeCoaching / db.personWeakNotes)
 const logs=(db.storeCoaching||[]).filter(s=>s.target&&s.target.includes(p[0])&&(!store||s.store===store))
 if(logs.length){
  sources.push('巡店')
  logs.forEach(s=>{
   const txt=s.customSub||s.subPoint||s.obs.slice(0,22)
   pushWeak(s.kp||'',txt,'巡店')
  })
 }
 const manuals=(db.personWeakNotes?.[idx]||[])
 if(manuals.length){
  sources.push('老师标注')
  manuals.forEach(w=>{
   const txt=w.subPoint&&w.note?`${w.subPoint}：${w.note}`:(w.subPoint||w.note||'现场薄弱项')
   pushWeak(w.kp||'',txt,'老师标注')
  })
 }
 const scoreParts=[rdy.val,fieldAvg].filter(v=>v!=null)
 const score=scoreParts.length?Math.round(scoreParts.reduce((a,b)=>a+b,0)/scoreParts.length):null
 return {
  hasData:sources.length>0,
  score,
  sources,
  weakTags,
  rdyVal:rdy.val,
  fieldAvg,
  mistakeCnt:activeMis.length,
  openRemCnt:openRems.length,
  logCnt:logs.length,
  manualCnt:manuals.length
 }
}
const COACH_OPS_TAGS={
 '运营与合规':['电话2H回访','新媒体蓝V/合规','地图点亮与评价','展厅明检与动线','试驾路线与协议'],
 '管理与意愿':['晨会执行固化','店长/主管日常带教','内训师机制落地','员工1on1心声跟进']
}
const DEFAULT_KP_SUBS={
 'KP-P01':['一代/新一代配置混淆','20寸轮毂续航衰减口径','冬季低温续航异议应对','CLTC 标称与实测边界'],
 'KP-P02':['YU7 前备箱/空间场景讲车','Ultra 轮胎与碳翼续航组合','家庭选车竞品对比话术'],
 'KP-S01':['过期金融政策禁言拦截','地补名额与开票窗口核对','改配对原权益/排期影响','客户观望等改款促单'],
 'KP-T01':['驾照原件三核一签把关','严禁说“自动驾驶/脱手”','报备路线与极限驾驶禁令','试驾邀约时段二选一'],
 'KP-D01':['缺件/漆面异常暂停签收','本人/委托/单位资料区分','交付延期改约沟通口径'],
 'KP-D02':['严禁代收验证码/替输密码','蓝牙与NFC钥匙类型区分','家充勘察与物业增容预期'],
 'KP-A01':['OTA 灰度推送不承诺日期','App 离线弱网排查三步法','跨品牌手机互联边界'],
 'KP-B01':['超 24H 延误提前预警协同','严禁无物流支撑承诺到货日','临近三包天数节点上报'],
 'KP-O01':['晨会 10 分钟不点名考核','公共群客户隐私脱敏规范','盲区/错题闭环提报']
}
function ensureCoachData(){
 (db.kps||[]).forEach(k=>{if(!Array.isArray(k.subPoints))k.subPoints=[...(DEFAULT_KP_SUBS[k.id]||[])]})
 if(!Array.isArray(db.storeCases)){
  db.storeCases=initial().storeCases
 }else if(db.storeCases.length<4){
  const have=new Set(db.storeCases.map(c=>c.id))
  initial().storeCases.forEach(c=>{if(!have.has(c.id))db.storeCases.push(c)})
 }
 return db.storeCases
}
function kpSubOptionsHtml(kpId,selected=''){
 if(!kpId)return `<option value="" selected>未选 KP，可直接填现场新问题</option>`
 const kp=(db.kps||[]).find(k=>k.id===kpId)
 const subs=kp?.subPoints||DEFAULT_KP_SUBS[kpId]||[]
 return `<option value="" ${!selected?'selected':''}>不限 / 直接填现场新问题</option>`+subs.map(s=>`<option value="${esc(s)}" ${selected===s?'selected':''}>${esc(s)}</option>`).join('')
}
function kpSearchPickerHtml(id,selectedKpId='',weakKpId=''){
 const kps=db.kps||[]
 const sel=kps.find(k=>k.id===selectedKpId)
 const weak=weakKpId?kps.find(k=>k.id===weakKpId):null
 const domains=[...new Set(kps.map(k=>k.domain||'其他'))]
 const optBtn=(k,badge='')=>`<button type="button" class="kpp-opt ${k.id===selectedKpId?'is-sel':''}" data-kpp-pick="${esc(id)}|${esc(k.id)}" data-kpp-label="${esc(k.id+' '+k.name+' '+(k.domain||''))}"><span class="kpp-code">${esc(k.id)}</span><span class="kpp-name">${esc(k.name)}</span>${badge?`<span class="kpp-badge">${badge}</span>`:''}</button>`
 return `<div class="kpp-wrap" data-kpp-id="${esc(id)}"><input type="hidden" name="kp" value="${esc(selectedKpId)}"><div class="kpp-trig" data-kpp-toggle="${esc(id)}" tabindex="0"><span class="kpp-val ${sel?'':'muted'}">${sel?esc(sel.id+' · '+sel.name):'暂不关联主知识点 / 待定（点击搜索）'}</span><span class="kpp-acts"><button type="button" class="kpp-clr" data-kpp-clear="${esc(id)}" title="清空关联" ${sel?'':'hidden'}>×</button>${ic('chevron-down',14)}</span></div><div class="kpp-pop" id="kpp_${esc(id)}" hidden><div class="kpp-search">${ic('search',14)}<input type="text" data-kpp-q="${esc(id)}" placeholder="搜 KP 编号、名称或能力域（支持 100+ 知识点）…" autocomplete="off"></div><div class="kpp-list"><button type="button" class="kpp-opt kpp-none ${!selectedKpId?'is-sel':''}" data-kpp-pick="${esc(id)}|" data-kpp-label="暂不关联主知识点 待定 不选"><span class="kpp-name">暂不关联主知识点（待定 / 仅记现场新问题）</span></button>${weak?`<div class="kpp-grp" data-kpp-grp="推荐"><div class="kpp-grp-hd">推荐 · 当前人员最弱项</div>${optBtn(weak,'薄弱项')}</div>`:''}${domains.map(dom=>{const list=kps.filter(k=>(k.domain||'其他')===dom);return `<div class="kpp-grp" data-kpp-grp="${esc(dom)}"><div class="kpp-grp-hd">${esc(dom)}（${list.length}）</div>${list.map(k=>optBtn(k)).join('')}</div>`}).join('')}</div></div></div>`
}
function caseDueState(c){
 if(c.stage==='已结项')return 'closed'
 if(!c.dueDate)return 'ok'
 const d=Math.ceil((Date.parse(c.dueDate)-Date.parse(today()))/864e5)
 return d<0?'overdue':d<=7?'soon':'ok'
}
function storeComplianceSummary(storeName){
 const s=(storeName||'').trim()
 let red=0,yellow=0,hasVirtual=false
 if(!s)return {red,yellow,hasVirtual}
 people.forEach((p,idx)=>{
  if(p[2]!==s||p[1]==='总部运营'||p[1]==='区域培训老师')return
  if(typeof isNoStorePerson==='function'&&isNoStorePerson(idx))hasVirtual=true
  if(typeof personComplianceOf==='function'){
   const c=personComplianceOf(idx)
   if(c?.level==='red')red++
   else if(c?.level==='yellow')yellow++
  }
 })
 return {red,yellow,hasVirtual}
}
function storeComplianceHintHtml(storeName){
 const sum=storeComplianceSummary(storeName)
 const parts=[]
 if(sum.hasVirtual)parts.push(tag('线上直管中心（非实体店）','purple'))
 if(sum.red||sum.yellow)parts.push(tag(`合规：红 ${sum.red} / 黄 ${sum.yellow}`,sum.red?'red':'orange'))
 else parts.push('<small class="muted">合规正常</small>')
 return `<div class="row wrap" style="gap:4px;margin-top:3px">${parts.join('')}</div>`
}
function storeStaffFor(storeName){
 const s=(storeName||'').trim()
 const all=people.filter(p=>p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 const targetIsVirtual=typeof isNoStorePerson==='function'&&s&&people.some((p,i)=>p[2]===s&&isNoStorePerson(i))
 const hit=s?all.filter(p=>p[2]===s&&(targetIsVirtual||!(typeof isNoStorePerson==='function'&&isNoStorePerson(p)))):[]
 return hit.length?hit:all
}
function storeStaffOptionsHtml(storeName){
 return storeStaffFor(storeName).map(p=>`<option value="${esc(p[0]+'（'+p[1]+'）')}">`).join('')
}
function storeStaffChipsHtml(storeName,currentTarget=''){
 const s=(storeName||'').trim()
 const hit=s?people.filter(p=>p[2]===s&&p[1]!=='总部运营'&&p[1]!=='区域培训老师'):[]
 if(!hit.length)return ''
 return `<div class="row wrap" style="gap:6px;margin-top:6px"><small class="muted">本店员工快选：</small>${hit.map(p=>{const label=`${p[0]}（${p[1]}）`;return `<button type="button" class="chip ${currentTarget===label?'selected':''}" data-a="pickCoachStaff" data-v="${esc(label)}" style="font-size:12px;padding:3px 9px">${esc(p[0])} · ${esc(p[1])}</button>`}).join('')}</div>`
}
function storeCoachPage(){
 ensureCoachData()
 const scMain=view.scMain==='daily'?'daily':'coach'
 const casesList=(db.storeCases||[]).filter(coachingInScope)
 const coachList=(db.storeCoaching||[]).filter(coachingInScope)
 const activeCase=scMain==='coach'&&view.caseId?casesList.find(c=>c.id===view.caseId):null
 if(activeCase){
  return pageHead('门店辅导 · '+activeCase.store,'4 步完成单店辅导：1. 摸底诊断 → 2. 定整改项 → 3. 30 天陪跑 → 4. 结项汇报。',btn('openCoachCase','返回门店列表','arrow-left','outline',''))+
  renderCoachCaseDetail(activeCase)
 }
 const mainTabsBar=`<div class="panel sub-nav-bar"><div class="between wrap" style="gap:8px"><div class="tabs">${[
  ['coach',`入店辅导档案 (${casesList.filter(c=>c.stage!=='已结项').length} 在途)`],
  ['daily','日常带教与晨会']
 ].map(([k,l])=>btn('scMain',l,'',scMain===k?'chosen':'',k)).join('')}</div><small class="muted">${scMain==='daily'?'管理场景课程、每日 10 分钟投屏晨会带教与学员演练点评':'重辅导走「30 天入店辅导」按阶段闭环，日常巡店走「巡店随手记」随手归档'}</small></div></div>`

 if(scMain==='daily'){
  return pageHead('门店辅导','统一管理门店 30 天入店辅导档案、巡店观察、10 分钟晨会带教与演练点评。',row(go('learn','学员视角','book-marked','outline'),isOwner()?btn('buildCourse','创建课程','plus','primary'):''))+
  regionScopeBarHtml()+
  mainTabsBar+
  trainingContentHtml()
 }

 const activeCount=casesList.filter(c=>c.stage!=='已结项').length
 const warnCount=casesList.filter(c=>{const s=caseDueState(c);return s==='overdue'||s==='soon'}).length
 const closedCases=casesList.filter(c=>c.stage==='已结项')
 const closedMet=closedCases.filter(c=>(c.metric?.current||0)>=(c.metric?.target||1)).length
 const metRate=closedCases.length?Math.round(100*closedMet/closedCases.length)+'%':'—'
 const scTab=view.scTab||'cases'

 let tabBody=''
 if(scTab==='cases'){
  const isMgr=typeof isManager==='function'&&isManager()
  const stageFilter=view.caseStage||'active'
  const regionFilter=isMgr?'全部':(view.caseRegion||'全部')
  const provFilter=isMgr?'全部':(view.caseProvince||'全部')
  const cityFilter=isMgr?'全部':(view.caseCity||'全部')
  const chFilter=isMgr?'全部':(view.caseChannel||'全部')
  const stTypeFilter=isMgr?'全部':(view.caseStoreType||'全部')
  const ownerFilter=view.caseOwner||'全部'
  const alertFilter=view.caseAlert||'全部'
  const mineOnly=!!view.caseMine
  const viewMode=view.caseView||'table'
  const q=norm(view.caseQ||'')
  const meName=roles[whoAmI()]?.[0]||''

  const caseMeta=c=>typeof storeMetaOf==='function'?storeMetaOf(c.store):{region:'',province:'',channel:'direct',storeType:'experience'}
  const regions=['全部',...new Set(casesList.map(c=>caseMeta(c).region).filter(Boolean))]
  const provs=['全部',...new Set(casesList.map(c=>c.province||caseMeta(c).province).filter(Boolean))]
  const cities=['全部',...new Set(casesList.map(c=>c.city).filter(Boolean))]
  const owners=['全部',...new Set(casesList.map(c=>c.owner).filter(Boolean))]

  const filtCases=casesList.filter(c=>{
   const cm=caseMeta(c)
   if(stageFilter==='active'&&c.stage==='已结项')return false
   if(stageFilter!=='active'&&stageFilter!=='all'&&c.stage!==stageFilter)return false
   if(mineOnly&&c.owner!==meName)return false
   if(regionFilter!=='全部'&&cm.region!==regionFilter)return false
   if(provFilter!=='全部'&&(c.province||cm.province)!==provFilter)return false
   if(cityFilter!=='全部'&&c.city!==cityFilter)return false
   if(chFilter!=='全部'&&cm.channel!==chFilter)return false
   if(stTypeFilter!=='全部'&&cm.storeType!==stTypeFilter)return false
   if(ownerFilter!=='全部'&&c.owner!==ownerFilter)return false
   if(alertFilter==='临期或逾期'){const ds=caseDueState(c);if(ds!=='overdue'&&ds!=='soon')return false}
   if(alertFilter==='已达标'&&!((c.metric?.current||0)>=(c.metric?.target||1)))return false
   if(alertFilter==='未达标'&&((c.metric?.current||0)>=(c.metric?.target||1)))return false
   if(q&&!norm(c.id+c.store+c.city+(c.province||'')+c.owner+c.stage+(c.metric?.name||'')+(c.pdcas||[]).map(p=>p.title+(p.kp||'')+(p.subPoint||'')+(p.customSub||'')).join('')).includes(q))return false
   return true
  })
  const pgCases=paginate(filtCases,'casePg',10)

  const stageTabs=[
   ['active',`进行中（在途 ${activeCount}）`],
   ['摸底中',`摸底中 (${casesList.filter(c=>c.stage==='摸底中').length})`],
   ['现场辅导',`现场辅导 (${casesList.filter(c=>c.stage==='现场辅导').length})`],
   ['30天陪跑',`30天陪跑 (${casesList.filter(c=>c.stage==='30天陪跑').length})`],
   ['已结项',`已结项（历史归档 ${closedCases.length}）`],
   ['all',`全部 (${casesList.length})`]
  ]

  const caseContent=filtCases.length?(viewMode==='table'?`<div class="tblwrap"><table class="cms-table resp-card-table store-coach-cases-table"><thead><tr><th>门店与城市</th><th style="width:96px">当前阶段</th><th style="width:145px">负责老师</th><th style="width:168px">辅导周期</th><th style="width:195px">核心指标变化</th><th style="width:82px">整改项</th><th style="width:82px">补训完成</th><th style="width:118px;text-align:right">操作</th></tr></thead><tbody>${pgCases.slice.map(c=>{
   const m=c.metric||{},pdcas=c.pdcas||[],doneP=pdcas.filter(x=>x.done).length,rems=caseDispatchedRems(c),doneR=rems.filter(r=>r.done).length
   const stColor=c.stage==='已结项'?'teal':c.stage==='30天陪跑'?'blue':c.stage==='现场辅导'?'orange':'gray'
   const ds=caseDueState(c),met=(m.current||0)>=(m.target||1)
   const dueBadge=ds==='overdue'?tag('已逾期','red'):ds==='soon'?tag('临期≤7天','orange'):''
   return `<tr><td data-lbl="门店与城市"><b>${esc(c.store)}</b><div class="muted" style="font-size:12px">${esc(c.city||'')} · ${esc(c.id)}</div>${storeComplianceHintHtml(c.store)}</td><td data-lbl="当前阶段">${tag(c.stage,stColor)}</td><td data-lbl="负责老师"><span style="font-size:13px">${esc(c.owner)}</span></td><td data-lbl="辅导周期"><div style="font-size:12.5px">${esc(c.startDate)} ~ ${esc(c.dueDate)}</div>${dueBadge?`<div style="margin-top:3px">${dueBadge}</div>`:''}</td><td data-lbl="核心指标变化"><div style="font-size:12px" class="muted">${esc(m.name||'核心指标')}</div><div><b>${m.base}${m.unit} → <span style="color:${met?'#0cad8f':'#f35d13'}">${m.current}${m.unit}</span></b> <small class="muted">/ ${m.target}${m.unit}</small> ${met?tag('已达标','teal'):''}</div></td><td data-lbl="整改项"><b>${doneP}/${pdcas.length}</b></td><td data-lbl="补训完成"><b>${rems.length?doneR+'/'+rems.length:'未派发'}</b></td><td style="text-align:right" data-lbl="操作"><div class="row" style="justify-content:flex-end;gap:6px">${btn('openCoachCase','进入档案','arrow-right','primary slim',c.id)}</div></td></tr>`
  }).join('')}</tbody></table></div>${pgCases.barHtml}`:`<div class="catalog">${pgCases.slice.map(c=>{
   const m=c.metric||{},pdcas=c.pdcas||[],doneP=pdcas.filter(x=>x.done).length,rems=caseDispatchedRems(c),doneR=rems.filter(r=>r.done).length
   const badN=coachChecksForStore(c.store).filter(ch=>checkItemState(c.checks?.[ch.k])==='bad').length
   const stColor=c.stage==='已结项'?'teal':c.stage==='30天陪跑'?'blue':c.stage==='现场辅导'?'orange':'gray'
   const ds=caseDueState(c)
   return `<section class="panel"><div class="between wrap" style="gap:6px"><div class="row" style="gap:6px">${tag(c.stage,stColor)}${tag(c.city||'','gray')}${ds==='overdue'?tag('已逾期','red'):ds==='soon'?tag('临期','orange'):''}</div><small class="muted">${esc(c.startDate)} ~ ${esc(c.dueDate)}</small></div><h3 style="margin:8px 0 4px">${esc(c.store)}</h3><p class="muted" style="font-size:12.5px;margin-bottom:6px">负责：${esc(c.owner)} · 摸底异常 ${badN} 项</p><div style="margin-bottom:10px">${storeComplianceHintHtml(c.store)}</div><div class="subcard" style="padding:10px 12px;margin-bottom:10px"><div class="between"><small class="muted">${esc(m.name||'核心指标')}</small><b>${m.base}${m.unit} → <span style="color:${m.current>=m.target?'#0cad8f':'#f35d13'}">${m.current}${m.unit}</span></b></div><small class="muted">目标 ${m.target}${m.unit} · 本区均值 ${m.regionAvg}${m.unit}</small></div><div class="between muted" style="font-size:12.5px;margin-bottom:10px"><span>整改达成：<b>${doneP}/${pdcas.length}</b></span><span>补训完成：<b>${rems.length?doneR+'/'+rems.length:'未派发'}</b></span></div><div class="row" style="gap:6px">${btn('openCoachCase','进入辅导档案','arrow-right','primary slim',c.id)}${btn('coachSummaryModal','复盘摘要','file-text','outline slim',c.id)}</div></section>`
  }).join('')}</div>${pgCases.barHtml}`):empty('当前筛选条件下暂无门店辅导档案',canCoachManage()?btn('newCoachCaseModal','新建门店辅导','plus','primary'):'')

  const caseOrgFilters=isMgr
   ?managerScopeBadgeHtml()
   :`${pick('caseRegion',regions.map(v=>v==='全部'?'全部大区':v),regionFilter==='全部'?'全部大区':regionFilter,'大区')}${pick('caseProvince',provs.map(v=>v==='全部'?'全部省份':v),provFilter==='全部'?'全部省份':provFilter,'省份')}${pick('caseCity',cities.map(v=>v==='全部'?'全部城市':v),cityFilter==='全部'?'全部城市':cityFilter,'城市')}<select aria-label="渠道筛选" data-k="caseChannel"><option value="全部" ${chFilter==='全部'?'selected':''}>全部渠道</option><option value="direct" ${chFilter==='direct'?'selected':''}>直营门店</option><option value="authorized" ${chFilter==='authorized'?'selected':''}>授权经销</option></select><select aria-label="门店类型" data-k="caseStoreType"><option value="全部" ${stTypeFilter==='全部'?'selected':''}>全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}" ${stTypeFilter===k?'selected':''}>${esc(v.label)}</option>`).join('')}</select>`
  const caseFilterDirty=mineOnly||(!isMgr&&(regionFilter!=='全部'||provFilter!=='全部'||cityFilter!=='全部'||chFilter!=='全部'||stTypeFilter!=='全部'))||ownerFilter!=='全部'||alertFilter!=='全部'||!!q
  tabBody=section('30 天入店辅导台账',
   `<p class="muted" style="margin:-4px 0 12px;font-size:13px">点「进入档案」按阶段一步步推进；重辅导进这里跟 30 天，日常巡店抽查请切到「巡店随手记」。</p>`+
   `<div class="row wrap" style="gap:6px;margin-bottom:12px">${stageTabs.map(([k,l])=>btn('caseStage',l,'','chip '+(stageFilter===k?'selected':''),k)).join('')}</div>`+
   `<div class="between wrap" style="gap:8px;margin-bottom:12px"><div class="row wrap" style="gap:8px">${btn('toggleCaseMine','只看我负责的','','chip '+(mineOnly?'selected':''))}${caseOrgFilters}${pick('caseOwner',owners.map(v=>v==='全部'?'全部老师':v),ownerFilter==='全部'?'全部老师':ownerFilter,'负责老师')}${pick('caseAlert',['全部状态','临期或逾期','已达标','未达标'],alertFilter==='全部'?'全部状态':alertFilter,'达标/预警')}<form class="inlineform${view.caseQ?' has-clear':''}" data-f="caseSearch">${input('q',view.caseQ||'','搜门店、编号、老师或改进项')}${view.caseQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="caseQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form>${caseFilterDirty?btn('resetCaseFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><div class="row" style="gap:4px">${btn('caseView','表格','','chip '+(viewMode==='table'?'selected':''),'table')}${btn('caseView','卡片','','chip '+(viewMode==='card'?'selected':''),'card')}</div></div>`+
   caseContent
  )
 }else{
  const logCat=view.logCat||'全部'
  const logQ=norm(view.logQ||'')
  const filtLogs=coachList.filter(s=>{
   if(logCat!=='全部'&&(s.cat||'能力与话术')!==logCat)return false
   if(logQ&&!norm(s.store+s.target+s.obs+s.action+(s.kp||'')+(s.subPoint||'')+(s.customSub||'')).includes(logQ))return false
   return true
  })
  const pgLogs=paginate(filtLogs,'logPg',10)
  tabBody=section('巡店随手记（日常巡店 / 听录音 / 单人带教）',
   `<p class="muted" style="margin:-4px 0 12px;font-size:13px">随时记录一线亮点或失误，不必先建 30 天项目；若该门店有在途辅导档案，会自动归档同步。</p>`+
   `<div class="between wrap" style="gap:8px;margin-bottom:12px"><div class="row wrap" style="gap:6px">${['全部','能力与话术','运营与合规','管理与意愿'].map(c=>btn('logCat',c,'','chip '+(logCat===c?'selected':''),c)).join('')}</div><div class="row" style="gap:8px"><form class="inlineform" data-f="logSearch">${input('q',view.logQ||'','搜门店、姓名、观察或 KP')}<button aria-label="搜索">${ic('search')}</button></form>${canCoachManage()?btn('addCoachLogModal','+ 记一条观察','plus','primary slim'):''}</div></div>`+
   (pgLogs.slice.length?`<div class="tblwrap"><table class="cms-table resp-card-table store-coach-logs-table"><thead><tr><th>门店 / 辅导对象</th><th style="width:175px">问题分类与定位</th><th>现场观察与改进动作</th><th style="width:88px">状态</th><th style="width:130px;text-align:right">操作</th></tr></thead><tbody>${pgLogs.slice.map(s=>`<tr><td data-lbl="门店 / 辅导对象"><b>${esc(s.store)}</b><div class="muted" style="font-size:12px">${esc(s.target)} · ${esc(s.date)}</div></td><td data-lbl="问题分类与定位"><div class="row wrap" style="gap:4px">${tag(s.cat||'能力与话术',coachCatColor(s.cat||'能力与话术'))}${s.kp?tag(s.kp,'purple'):''}</div>${s.subPoint?`<small class="muted" style="display:block;margin-top:3px">细项：${esc(s.subPoint)}</small>`:s.customSub?`<small style="display:block;margin-top:3px;color:#b45309">新问题：${esc(s.customSub)}</small>`:''}</td><td data-lbl="现场观察与改进动作"><div>${esc(s.obs)}</div><div class="muted" style="font-size:12px;margin-top:3px">改进：${esc(s.action)}</div></td><td data-lbl="状态">${tag(s.status,s.status=='优秀示范'?'teal':s.status=='待复查'?'orange':'blue')}</td><td style="text-align:right" data-lbl="操作"><div class="row" style="justify-content:flex-end;gap:4px">${canCoachManage()?btn('editCoachLog','编辑','pencil-line','outline slim',s.id):''}${btn('viewCoachLog','详情','eye','outline slim',s.id)}</div></td></tr>`).join('')}</tbody></table></div>${pgLogs.barHtml}`:empty('暂无符合条件的随手观察记录',canCoachManage()?btn('addCoachLogModal','+ 记一条观察','plus','primary'):''))
  )
 }

 return pageHead('门店辅导','重辅导走「30 天入店辅导」按阶段闭环，日常巡店走「巡店随手记」随手归档，并支持日常晨会带教。',row(canCoachManage()?btn('addCoachLogModal','快速记观察','notebook-pen','light'):'',canCoachManage()?btn('newCoachCaseModal','新建门店辅导','plus','primary'):''))+
 regionScopeBarHtml()+
 mainTabsBar+
 `<div class="case-kpi3"><section class="panel"><div class="muted">当前在途门店</div><h1>${activeCount} <small class="muted" style="font-size:14px;font-weight:500">家</small></h1><small class="muted">默认仅展示在途，历史已结项自动归档</small></section><section class="panel"><div class="muted">临期 / 逾期预警</div><h1 style="color:${warnCount?'#d94342':''}">${warnCount} <small class="muted" style="font-size:14px;font-weight:500">家</small></h1><small class="muted">30 天陪跑已逾期或 7 天内到期</small></section><section class="panel"><div class="muted">已结项达标率</div><h1 style="color:#0cad8f">${metRate}</h1><small class="muted">${closedMet} / ${closedCases.length} 家结项门店达成核心指标目标</small></section></div>`+
 `<div class="panel" style="padding:12px 16px"><div class="between wrap" style="gap:8px"><div class="row" style="gap:8px">${btn('scTab',`30 天入店辅导 (${casesList.length})`,'building-2','chip '+(scTab==='cases'?'selected':''),'cases')}${btn('scTab',`巡店随手记 (${coachList.length})`,'notebook-pen','chip '+(scTab==='logs'?'selected':''),'logs')}</div><small class="muted">${scTab==='cases'?'按门店建档跟踪 30 天过程指标与整改清单':'平时巡店听录音随手记，自动关联对应门店'}</small></div></div>`+
 tabBody
}
function collectUnadoptedSubs(kpId){
 ensureCoachData()
 const kp=(db.kps||[]).find(k=>k.id===kpId)
 const existing=new Set(kp?.subPoints||[])
 const map=new Map()
 const add=(txt,src)=>{const t=(txt||'').trim();if(!t||existing.has(t))return;const cur=map.get(t)||{text:t,count:0,stores:new Set()};cur.count++;if(src)cur.stores.add(src);map.set(t,cur)}
 ;(db.storeCases||[]).forEach(c=>(c.pdcas||[]).forEach(p=>{if(p.kp===kpId&&p.customSub)add(p.customSub,c.store)}))
 ;(db.storeCoaching||[]).forEach(s=>{if(s.kp===kpId&&s.customSub)add(s.customSub,s.store)})
 return [...map.values()].map(x=>({text:x.text,count:x.count,stores:[...x.stores]})).sort((a,b)=>b.count-a.count)
}
function caseDispatchedRems(c){
 const ids=new Set((c.pdcas||[]).flatMap(p=>p.dispatchedIds||[]))
 return (db.remedials||[]).filter(r=>ids.has(r.id))
}
function coachCatColor(cat){return cat==='能力与话术'?'purple':cat==='运营与合规'?'orange':'blue'}

const STAGE_LABELS={'摸底中':'1. 摸底诊断','现场辅导':'2. 定整改项','30天陪跑':'3. 30天陪跑','已结项':'4. 结项汇报'}
function renderCoachCaseDetail(c){
 const viewStage=(view.caseViewStage&&COACH_STAGES.includes(view.caseViewStage))?view.caseViewStage:c.stage
 const allStorePeople=people.map((p,idx)=>({p,idx})).filter(({p})=>p[2]===c.store&&p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 const managers=allStorePeople.filter(({p})=>p[1]==='门店店长')
 const frontline=allStorePeople.filter(({p})=>p[1]!=='门店店长')
 const staffDiags=frontline.map(item=>({...item,diag:aggregatePersonDiagnosis(item.idx,c.store)}))
 const noDataCount=staffDiags.filter(x=>!x.diag.hasData).length
 const staffPosFilter=view.caseStaffPos||'全部岗位'
 const staffWeakOnly=!!view.caseStaffWeakOnly
 const posList=['全部岗位',...new Set(staffDiags.map(x=>x.p[1]))]
 const filteredStaff=staffDiags.filter(x=>(staffPosFilter==='全部岗位'||x.p[1]===staffPosFilter)&&(!staffWeakOnly||x.diag.weakTags.length>0))

 const rems=caseDispatchedRems(c),remDone=rems.filter(r=>r.done).length,remOpen=rems.filter(r=>!r.done)
 const pdcas=c.pdcas||[],pdDone=pdcas.filter(x=>x.done).length
 const caseChecks=coachChecksForStore(c.store)
 const badChecks=caseChecks.filter(ch=>checkItemState(c.checks?.[ch.k])==='bad')
 const okChecks=caseChecks.filter(ch=>checkItemState(c.checks?.[ch.k])==='ok')
 const uncheckedChecks=caseChecks.filter(ch=>checkItemState(c.checks?.[ch.k])==='unchecked')
 const logs=(db.storeCoaching||[]).filter(s=>s.caseId===c.id||s.store===c.store)
 const m=c.metric||{name:'排程试驾率',unit:'%',base:0,w2:0,current:0,target:100,regionAvg:0}
 const revVals=(c.reviews||[]).map(rv=>Number(rv.val)||0)
 const maxV=Math.max(m.base||0,m.w2||0,m.current||0,m.target||0,m.regionAvg||0,...revVals,1)
 const delta=+(m.current-m.base).toFixed(1),met=(m.current||0)>=(m.target||1)
 const barRow=(label,val,color,sub='')=>`<div class="bar row" style="margin:6px 0"><span style="width:108px;font-size:12.5px">${esc(label)}${sub?`<small class="muted" style="display:block;font-size:10.5px">${esc(sub)}</small>`:''}</span><div class="progress"><i style="width:${Math.min(100,Math.round(100*(val||0)/maxV))}%;background:${color}"></i></div><b style="min-width:56px;text-align:right">${val}${m.unit}</b></div>`

 const multiWeekBars=()=>{
  const revs=c.reviews||[]
  const rows=[barRow('入店前基线',m.base,'#98a2b3',c.startDate||'')]
  if(revs.length){
   revs.forEach((rv,i)=>{
    const isLast=i===revs.length-1
    rows.push(barRow(rv.week||`W${i+1} 复盘`,rv.val,isLast?(met?'#0cad8f':'#f35d13'):'#2b6fe0',rv.date||''))
   })
  }else{
   rows.push(barRow('当前最新值',m.current,met?'#0cad8f':'#f35d13'))
  }
  rows.push(barRow('目标值',m.target,'#0cad8f','30天目标'))
  rows.push(barRow('本区均值',m.regionAvg,'#64748b','参考标尺'))
  return rows.join('')
 }

 const stageGuideMap={
  '摸底中':{
   txt:`<b>第 1 步（摸底诊断）：</b>对 6 项常规标准逐一核查（正常 ${okChecks.length} · 异常 ${badChecks.length} · 未检 ${uncheckedChecks.length}），结合下方「个人能力档案」四源聚合结果补充现场短板，完成后进入第 2 步定整改项。`,
   cta:canCoachManage()&&c.stage==='摸底中'?btn('advanceCaseStage','完成摸底，进入定整改项 →','','primary slim',c.id+'|现场辅导'):''
  },
  '现场辅导':{
   txt:`<b>第 2 步（定整改项）：</b>把本次最要紧的问题定成 1～3 条整改任务（已定 ${pdcas.length}/3 条），支持编辑/删除及派发线上补训，确认后开启 30 天陪跑。`,
   cta:canCoachManage()&&c.stage==='现场辅导'?btn('advanceCaseStage','确认整改项，开启 30 天陪跑 →','','primary slim',c.id+'|30天陪跑'):''
  },
  '30天陪跑':{
   txt:`<b>第 3 步（30 天陪跑）：</b>每周记录一次真实指标并追踪多周走势（当前 ${m.current}${m.unit} / 目标 ${m.target}${m.unit}），盯紧整改验收与补训核销，准备收口时前往第 4 步填写结项汇报。`,
   cta:canCoachManage()&&c.stage==='30天陪跑'?btn('viewCaseStage','前往第 4 步结项汇报 →','','primary slim',c.id+'|已结项'):''
  },
  '已结项':{
   txt:c.stage==='已结项'
    ?`<b>第 4 步（已正式结项）：</b>30 天指标对比与整改成果已归档，可沉淀优秀示范案例或对未达标门店转续期陪跑。`
    :`<b>第 4 步（结项汇报草稿）：</b>请核对 30 天数据与店长反馈，可先「保存汇报草稿」不改变当前阶段，确认无误后点击「确认正式结项」。`,
   cta:canCoachManage()&&c.stage!=='已结项'?btn('advanceCaseStage','确认正式结项','check-check','primary slim',c.id+'|已结项'):''
  }
 }
 const guide=stageGuideMap[viewStage]||stageGuideMap['摸底中']
 const mgrHtml=managers.length
  ?managers.map(({p,idx})=>`<button type="button" class="person-chip" data-a="openPerson" data-v="${idx}" style="font-size:12px">${esc(p[0])}（店长）</button>`).join(' ')
  :`<span>${esc(c.manager||'门店店长')}</span>`

 const stageBar=`<div class="panel" style="padding:14px 18px"><div class="between wrap" style="gap:10px"><div class="row wrap" style="gap:8px"><b style="font-size:16px">${esc(c.store)}</b>${tag(c.city||'','gray')}${tag('当前阶段：'+c.stage,c.stage==='已结项'?'teal':'orange')}<small class="muted">负责：${esc(c.owner)} · 周期 ${esc(c.startDate)} ~ ${esc(c.dueDate)} · 本店带教配合人/店长：${mgrHtml}</small></div><div class="row wrap" style="gap:6px">${COACH_STAGES.map((st,i)=>{const activeIdx=COACH_STAGES.indexOf(c.stage);const isActual=st===c.stage,isViewing=st===viewStage;const cls=isViewing?'selected':i<activeIdx?'teal':'';return btn('viewCaseStage',(STAGE_LABELS[st]||st)+(isActual?' · 当前':''),'','chip '+cls,c.id+'|'+st)}).join('')}</div></div>${viewStage!==c.stage?`<div class="summary" style="margin:10px 0 0;padding:8px 12px;font-size:12.5px"><div class="between wrap" style="gap:8px"><span>👀 正在预览「<b>${esc(STAGE_LABELS[viewStage]||viewStage)}</b>」视图（不会修改本店实际阶段 <b>${esc(c.stage)}</b>）</span>${btn('viewCaseStage','回到当前阶段（'+c.stage+'）','','link blueText',c.id+'|'+c.stage)}</div></div>`:''}<div class="coach-guide-bar"><div class="coach-guide-txt">${guide.txt}</div><div class="row" style="gap:6px;flex-shrink:0">${guide.cta}</div></div></div>`

 const checkGrid=section(`01 · 门店 6 项常规体检（正常 ${okChecks.length} · 异常 ${badChecks.length} · 未检 ${uncheckedChecks.length}）`,
  `<div class="coach-check-list">${caseChecks.map(ch=>{
   const stObj=c.checks?.[ch.k]||{}
   const st=checkItemState(stObj)
   const converted=pdcas.some(p=>p.fromCheck===ch.k||(ch.defTitle&&p.title===ch.defTitle)||(ch.defTag&&p.tag===ch.defTag))
   const stBadge=st==='bad'?tag('异常','red'):st==='ok'?tag('正常','teal'):tag('未检','gray')
   const pdcaAction=converted
    ?tag('已加入整改 ✓','teal')
    :(canCoachManage()?(pdcas.length<3?btn('checkToPdca','+ 加入整改清单','','light slim',c.id+'|'+ch.k):tag('已达 3 项上限','orange')):'')
   return `<div class="coach-check-row is-${st}"><div class="between wrap" style="gap:8px"><div class="row wrap" style="gap:8px">${stBadge}<b style="font-size:13.5px">${esc(ch.label)}</b>${tag(ch.cat,coachCatColor(ch.cat))}</div>${canCoachManage()?`<div class="coach-seg" role="group" aria-label="${esc(ch.label)}"><button type="button" class="coach-seg-btn ${st==='ok'?'on-ok':''}" data-a="setCaseCheck" data-v="${esc(c.id+'|'+ch.k+'|ok')}">正常</button><button type="button" class="coach-seg-btn ${st==='bad'?'on-bad':''}" data-a="setCaseCheck" data-v="${esc(c.id+'|'+ch.k+'|bad')}">异常</button></div>`:stBadge}</div>${st==='bad'?`<div class="coach-check-bad-box"><div class="between wrap" style="gap:8px">${canCoachManage()?`<input type="text" class="check-note-inp" style="flex:1;min-width:220px" data-check-note="${esc(c.id)}|${esc(ch.k)}" value="${esc(stObj.note||'')}" placeholder="填写具体异常现象（失焦自动保存）">`:`<small class="muted">${esc(stObj.note||'已标异常')}</small>`}<div class="row" style="gap:6px">${pdcaAction}</div></div></div>`:''}</div>`
  }).join('')}</div>`,
  canCoachManage()&&uncheckedChecks.length?btn('markUncheckedOk',`未检项一键标正常 (${uncheckedChecks.length})`,'check-check','outline slim',c.id):''
 )

 const srcTagColor=s=>s==='学考'?'blue':s==='实战'?'teal':s==='老师标注'?'orange':s==='巡店'?'purple':'red'
 const staffSnap=section(`02 · 门店一线人员诊断与薄弱项（${frontline.length} 人 · 自动聚合个人能力档案${noDataCount?` · ${noDataCount} 人待摸底`:' · 全员有画像'}）`,
  frontline.length?`<div class="between wrap" style="gap:8px;margin-bottom:10px"><div class="row wrap" style="gap:6px">${posList.map(pos=>btn('caseStaffPos',pos,'','chip '+(staffPosFilter===pos?'selected':''),pos)).join('')}${btn('toggleCaseStaffWeak','仅看有薄弱项','','chip '+(staffWeakOnly?'selected':''))}</div><small class="muted">数据自动拉取自个人能力档案（学考 / 实战 / 错题补训 / 巡店观察），支持培训老师手工增改并双向同步</small></div>`+
  (filteredStaff.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:175px">一线员工 / 岗位</th><th style="width:165px">综合诊断与数据来源</th><th>识别到的薄弱项（多源聚合 + 老师标注）</th><th style="width:270px;text-align:right">操作</th></tr></thead><tbody>${filteredStaff.map(({p,idx,diag})=>{
   const scoreTag=diag.score!=null?tag(diag.score+' 分',diag.score>=(db.cfg?.passScore||80)?'teal':'orange'):(diag.hasData?tag('已有观察/补训','blue'):tag('待摸底','gray'))
   const srcHtml=diag.sources.map(s=>`<span class="tag ${srcTagColor(s)}" style="font-size:10.5px;padding:1px 6px">${esc(s)}</span>`).join(' ')
   const weakHtml=diag.weakTags.length
    ?`<div class="row wrap" style="gap:5px">${diag.weakTags.slice(0,4).map(w=>`<span class="coach-weak-pill">${w.kp?`<b>${esc(w.kp)}</b> `:''}${esc(w.label)} <em>${esc(w.src)}</em></span>`).join('')}${diag.weakTags.length>4?`<small class="muted">+${diag.weakTags.length-4} 项</small>`:''}</div>`
    :`<small class="muted">${diag.hasData?'近 30 天能力档案无明显薄弱项，可按现场观察手工标注':'暂无近 30 天能力档案数据，建议发起 5 分钟摸底测'}</small>`
   const topWeakKp=diag.weakTags.find(w=>w.kp)?.kp||''
   return `<tr><td><button type="button" class="person-chip" data-a="openPerson" data-v="${idx}">${esc(p[0])}</button><div class="muted" style="font-size:11.5px;margin-top:2px">${esc(p[1])} · 入职 ${p[4]} 天</div></td><td><div class="row wrap" style="gap:4px">${scoreTag}${srcHtml}</div>${diag.rdyVal!=null||diag.fieldAvg!=null?`<div class="muted" style="font-size:11px;margin-top:3px">${diag.rdyVal!=null?'学考 '+diag.rdyVal+'分':''}${diag.rdyVal!=null&&diag.fieldAvg!=null?' · ':''}${diag.fieldAvg!=null?'实战 '+diag.fieldAvg+'分':''}</div>`:''}</td><td>${weakHtml}</td><td style="text-align:right"><div class="row wrap" style="justify-content:flex-end;gap:5px">${canCoachManage()?`${btn('editPersonWeakModal','标短板/编辑','pencil-line','outline slim',c.id+'|'+idx)}${!diag.hasData?btn('dispatchPersonDiag','发摸底测','send','primary slim',c.id+'|'+idx):btn('newRemForPerson','派补训','plus','light slim',idx+(topWeakKp?'|'+topWeakKp:''))}${btn('startDiagForPerson','现场代测','gauge','outline slim',c.id+'|'+idx)}`:''}</div></td></tr>`
  }).join('')}</tbody></table></div>`:empty('当前筛选条件下暂无一线员工')):
  '<p class="muted">该门店暂无绑定一线示例员工，仍可正常开展体检、整改与 30 天陪跑记录。</p>',
  canCoachManage()&&frontline.length?btn('dispatchStoreDiag',noDataCount?`通知 ${noDataCount} 位空白员工做摸底测`:'一键全店复测摸底','gauge','light slim',c.id):''
 )

 const pdcaSec=section(`本店整改清单（已完成 ${pdDone} / ${pdcas.length} · 每次最多盯 3 件事）`,
  (pdcas.length?pdcas.map((p,idx)=>{
   const pRems=(db.remedials||[]).filter(r=>(p.dispatchedIds||[]).includes(r.id))
   const pDoneR=pRems.filter(r=>r.done).length
   const kpObj=p.kp?db.kps.find(k=>k.id===p.kp):null
   return `<div class="record" style="align-items:flex-start"><div style="flex:1"><div class="row wrap" style="gap:6px">${canCoachManage()?btn('togglePdcaDone',p.done?'✓ 已验收':'整改中','','chip '+(p.done?'selected':''),c.id+'|'+p.id):tag(p.done?'已验收':'整改中',p.done?'teal':'orange')}${tag(p.cat,coachCatColor(p.cat))}${p.cat==='能力与话术'&&p.kp?tag(p.kp,'purple'):p.tag?tag(p.tag,'gray'):''}${p.subPoint?tag('细项：'+p.subPoint,'blue'):''}${p.customSub?tag('现场新问题：'+p.customSub,'orange'):''}<b>${idx+1}. ${esc(p.title)}</b></div><div class="muted" style="margin-top:6px;font-size:13px"><b>谁来改：</b>${esc(p.owner||'门店店长')} · <b>验收日：</b>${esc(p.due||c.dueDate)}</div><div class="muted" style="margin-top:3px;font-size:13px"><b>怎么改：</b>${esc(p.action||'持续跟进')}</div>${kpObj?`<small class="muted" style="display:block;margin-top:4px">关联知识点：${esc(kpObj.id+' · '+kpObj.name)}${pRems.length?` · 线上补训已完成 ${pDoneR}/${pRems.length} 人`:''}</small>`:''}</div><div class="row wrap" style="gap:6px">${p.cat==='能力与话术'&&p.kp&&canCoachManage()?btn('dispatchPdca',pRems.length?'追加派补训':'派发线上补训','send','light slim',c.id+'|'+p.id):''}${canCoachManage()?btn('editPdcaModal','编辑','pencil-line','outline slim',c.id+'|'+p.id):''}${canCoachManage()?btn('delPdca','删除','trash-2','link err',c.id+'|'+p.id):''}${p.kp?btn('openKp','看知识点','arrow-up-right','outline slim',p.kp):''}</div></div>`
  }).join(''):empty('还没有定整改项','点右上角「+ 新增整改项」，或在上方摸底异常行里点「+ 加入整改清单」')),
  canCoachManage()?(pdcas.length<3?btn('addPdcaModal','+ 新增整改项','plus','primary slim',c.id):tag('已满 3 项 · 聚焦优先','orange')):''
 )

 const followSec=`<div class="twocol">`+
  section(`30 天核心指标多周走势与周复盘`,`<div class="between wrap" style="margin-bottom:8px"><b>${esc(m.name)}</b><small class="muted">目标 ${m.target}${m.unit} · 本区均值 ${m.regionAvg}${m.unit}</small></div>${multiWeekBars()}<div class="divider"></div><div class="between wrap" style="margin-bottom:8px"><b>线上补训完成：${rems.length?`${remDone} / ${rems.length} 人已完成`:'暂未派发'}</b>${remOpen.length&&canCoachManage()?btn('remindCaseTasks',c.lastRemindDate===today()?'今日已催办 ('+remOpen.length+'人)':'催办未完成 ('+remOpen.length+'人)','bell','outline slim',c.id):''}</div>${(c.reviews||[]).length?(c.reviews||[]).map(rv=>`<div class="subcard" style="margin-top:8px"><div class="between"><b>${esc(rv.week)}</b><small class="muted">${esc(rv.date)} · 指标 ${rv.val}${m.unit}</small></div><p style="margin-top:4px;font-size:13px">${esc(rv.note)}</p></div>`).join(''):'<p class="muted">暂无周复盘，点右上角每周更新一次最新指标。</p>'}`,canCoachManage()?btn('addWeekReviewModal','+ 记周复盘/更新指标','plus','primary slim',c.id):'')+
  section(`门店随手观察记录 (${logs.length})`,logs.length?logs.map(s=>`<div class="record"><div><div class="row wrap" style="gap:6px">${tag(s.cat||'能力与话术',coachCatColor(s.cat||'能力与话术'))}${s.kp?tag(s.kp,'purple'):''}${s.subPoint?tag(s.subPoint,'blue'):s.customSub?tag('新问题：'+s.customSub,'orange'):''}<b>${esc(s.target)}</b><small class="muted">${esc(s.date)}</small></div><p style="margin-top:4px">${esc(s.obs)}</p><small class="muted">动作：${esc(s.action)}</small></div><div class="row" style="gap:4px">${canCoachManage()?btn('editCoachLog','编辑','pencil-line','outline slim',s.id):''}${btn('viewCoachLog','详情','eye','outline slim',s.id)}</div></div>`).join(''):'<p class="muted">巡店或听录音时点右上角「+ 记一条观察」，会自动沉淀在这里。</p>',canCoachManage()?btn('addCoachLogModal','+ 记一条观察','plus','outline slim','|'+c.id):'')+
 `</div>`

 const fold=(summary,inner)=>`<details class="coach-fold"><summary>${summary}</summary><div class="coach-fold-body">${inner}</div></details>`

 if(viewStage==='摸底中'){
  return stageBar+checkGrid+staffSnap+fold(`已加入的整改项（${pdcas.length}/3）与随手观察（${logs.length} 条）`,pdcaSec+followSec)
 }
 if(viewStage==='现场辅导'){
  return stageBar+pdcaSec+fold(`查看摸底记录：异常 ${badChecks.length} 项 · 正常 ${okChecks.length} 项 · 一线人员 ${frontline.length} 人`,checkGrid+staffSnap)+fold(`30 天指标与随手观察（当前 ${m.current}${m.unit} · 观察 ${logs.length} 条）`,followSec)
 }
 if(viewStage==='30天陪跑'){
  return stageBar+followSec+pdcaSec+fold(`查看入店摸底记录（异常 ${badChecks.length} 项 · 一线人员 ${frontline.length} 人）`,checkGrid+staffSnap)
 }
 const txt=buildCoachSummaryText(c)
 const closedSummary=section(c.stage==='已结项'?'结项复盘总结报告（30 天成效已归档）':'结项复盘汇报（草稿预览 · 确认后正式结项）',
  `<div class="case-kpi3" style="margin-bottom:14px"><div class="subcard"><small class="muted">${esc(m.name)}</small><h2 style="margin:6px 0 2px">${m.base}${m.unit} → <span style="color:${met?'#0cad8f':'#f35d13'}">${m.current}${m.unit}</span></h2><small style="color:${delta>=0?'#0cad8f':'#d94342'}">${delta>=0?'+':''}${delta}${m.unit} · 目标 ${m.target}${m.unit} ${met?'（已达标 ✓）':'（未达标）'}</small></div><div class="subcard"><small class="muted">整改项完成</small><h2 style="margin:6px 0 2px">${pdDone} / ${pdcas.length}</h2><small class="muted">门店核心整改清单验收情况</small></div><div class="subcard"><small class="muted">线上补训完成率</small><h2 style="margin:6px 0 2px">${rems.length?Math.round(100*remDone/rems.length)+'%':'—'}</h2><small class="muted">${rems.length?`${remDone} / ${rems.length} 人已完成`:'本次未派发线上补训'}</small></div></div>`+
  `<div class="twocol"><div><h4 style="margin-bottom:8px">多周指标变化与复盘轨迹</h4>${multiWeekBars()}${(c.reviews||[]).map(rv=>`<div class="subcard" style="margin-top:8px"><div class="between"><b>${esc(rv.week)}</b><small class="muted">${esc(rv.date)} · ${rv.val}${m.unit}</small></div><p style="margin-top:4px;font-size:13px">${esc(rv.note)}</p></div>`).join('')}</div><div><h4 style="margin-bottom:8px">店长 / 操盘手结项反馈</h4><form data-f="saveCoachSummary"><input type="hidden" name="caseId" value="${esc(c.id)}"><input type="hidden" name="mode" value="draft">${area('managerFeedback',c.managerFeedback||'','记录门店对本次 30 天辅导的真实反馈与下阶段诉求',4)}<div class="row wrap spacing">${btn('copy','一键复制汇报文本','copy','outline slim',txt)}${canCoachManage()?`<button type="submit" class="outline slim">保存汇报草稿</button>`:''}${canCoachManage()&&c.stage!=='已结项'?btn('confirmCloseCoachCase','确认正式结项','check-check','primary slim',c.id):''}</div></form>${c.stage==='已结项'&&canCoachManage()?`<div class="subcard spacing" style="margin-bottom:0"><b>结项后闭环动作</b><div class="row wrap" style="gap:8px;margin-top:8px">${btn('promoteCoachShowcase',c.showcaseSaved?'已沉淀示范案例 ✓':'沉淀优秀示范案例','award','light slim',c.id)}${!met?btn('extendCoachCase','未达标转续期陪跑 (+14天)','refresh-cw','outline slim',c.id):btn('extendCoachCase','如需复盘可重新开启陪跑','refresh-cw','outline slim',c.id)}</div></div>`:''}</div></div>`,
  c.stage==='已结项'?(met?tag('已达标结项 ✓','teal'):tag('已结项归档','orange')):tag('待确认结项（当前仍在 '+c.stage+'）','blue')
 )
 return stageBar+closedSummary+fold(`历史过程明细：整改清单（${pdDone}/${pdcas.length}）· 摸底体检（异常 ${badChecks.length} 项）· 随手观察（${logs.length} 条）`,pdcaSec+checkGrid+staffSnap+followSec)
}

function editPersonWeakModal(caseId,personIdx){
 const idx=+personIdx,p=people[idx]
 if(!p)return
 if(!canCoachManage()||(typeof personInScope==='function'&&!personInScope(idx)))return toast('目标人员不在当前管理范围')
 const list=db.personWeakNotes?.[idx]||[]
 const kpOpts=(db.kps||[]).map(k=>`<option value="${esc(k.id)}">${esc(k.id)} · ${esc(k.name)}</option>`).join('')
 openModal(`编辑薄弱项 / 标注现场短板 · ${p[0]}（${p[1]}）`,
  `<p class="muted" style="margin-top:0">标注内容将双向同步至该员工的「个人能力档案」（来源标为「入店辅导标注」），便于后续一键派发补训。</p>`+
  (list.length?`<div class="subcard spacing" style="margin-top:0"><b>已标注短板 (${list.length})</b>${list.map(w=>`<div class="between wrap" style="gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid var(--line)"><div class="row wrap" style="gap:6px">${w.kp?tag(w.kp,'purple'):''}<b>${esc(w.subPoint||w.note||'现场薄弱项')}</b>${w.note&&w.subPoint?`<small class="muted">· ${esc(w.note)}</small>`:''}<small class="muted">（${esc(w.by||'')} ${esc(w.at||'')}）</small></div>${btn('delPersonWeakNote','移除','','link err',idx+'|'+w.id+'|'+(caseId||''))}</div>`).join('')}</div>`:'')+
  `<form data-f="savePersonWeakNote"><input type="hidden" name="personIdx" value="${idx}"><input type="hidden" name="caseId" value="${esc(caseId||'')}">`+
  `<div class="twocol">${field('关联知识点（选填）',`<select name="kp" data-k="weakKpPick"><option value="">暂不关联知识点</option>${kpOpts}</select>`)}${field('高频易错细项（选填）',`<select name="subPoint" id="weakSubSel"><option value="">直接手写现场短板说明</option></select>`)}</div>`+
  `${field('现场短板说明 *',area('note','','例如：客户追问冬季高速续航时直接给口头承诺，缺少工况与轮毂条件核对',3))}`+
  `<div class="modal-foot"><button type="button" class="outline" data-a="close">关闭</button><button class="primary">保存并同步至个人能力档案</button></div></form>`,true)
}
function savePersonWeakNote(f){
 const idx=+f.personIdx,p=people[idx]
 if(!p)return
 if(!canCoachManage()||(typeof personInScope==='function'&&!personInScope(idx)))return toast('目标人员不在当前管理范围')
 const note=(f.note||'').trim(),subPoint=(f.subPoint||'').trim()
 if(!note&&!subPoint)return toast('请选择易错细项或填写现场短板说明')
 db.personWeakNotes||={}
 db.personWeakNotes[idx]||=[]
 db.personWeakNotes[idx].unshift({
  id:'WN-'+Date.now().toString(36).slice(-5),
  kp:f.kp||'',
  subPoint,
  note,
  by:roles[whoAmI()]?.[0]||'培训老师',
  at:today(),
  caseId:f.caseId||''
 })
 save();closeModal();render(true);toast(`已为 ${p[0]} 标注薄弱项并同步至个人能力档案`)
}

function trainingContentHtml(){
 ensureCoachData()
 const sub=(view.trSub==='review')?'review':'courses',q=norm(view.trQ||'')
 const courses=db.classes.filter(c=>courseOwner(c)&&active(c)),pending=db.classes.filter(c=>courseOwner(c)&&!active(c)&&!c.retired),list=courses.flatMap(c=>members(c).filter(personInScope).map(i=>student(c,i))),n=list.length,passed=list.filter(p=>p.passed).length,tried=list.filter(p=>p.attempts.length),first=courses.reduce((sum,c)=>{const qs=courseQuestions(c);return sum+members(c).filter(i=>personInScope(i)&&student(c,i).attempts[0]?.every((v,j)=>qs[j]&&v==qs[j][2])).length},0)
 const sharedCount=coaching().filter(r=>r.shared&&personInScope(r.person)).length
 const cards=[['有效场景课',courses.length+' 门'],['已完成任务',passed+' / '+n],['首考一次通过率',(tried.length?Math.round(100*first/tried.length)+'%':'—')],['待点评演练',sharedCount+' 份']]
 const tabs=[['courses',`场景课程与晨会 (${courses.length})`],['review',`学员演练点评 (${sharedCount})`]]
 let body=''
 if(sub=='courses'){
  const filt=courses.filter(c=>!q||norm(c.title+c.role+(c.kp||'')).includes(q))
  const pg=paginate(filt,'trPg',10)
  body=(pending.length?section('来源已变更 · 待复核课程',pending.map(c=>`<div class="record"><div><b>${esc(c.title)}</b><p>引用 KB-${c.k} v${c.v} · ${valid(doc(c.k))?'现为 v'+doc(c.k).v:'来源已停用'}，历史成绩已保留。</p></div>${valid(doc(c.k))&&isOwner()?btn('renewCourse','复核并复训','refresh-cw','light',c.id):go('manage','查看来源','','outline')}</div>`).join('')):'')+
  section('场景课程与 10 分钟晨会带教',`<div class="between wrap" style="margin-bottom:12px"><small class="muted">供店长/内训师每日 09:30 一键投屏晨会、抽查名单错题与跟进未完成人员</small><form class="inlineform" data-f="trSearch">${input('q',view.trQ||'','搜索课程名称或岗位')}<button aria-label="搜索">${ic('search')}</button></form></div>`+(pg.slice.length?pg.slice.map(c=>{let peopleIds=members(c).filter(personInScope),ok=peopleIds.filter(i=>student(c,i).passed).length
   return `<div class="record"><div><div class="row"><b>${esc(c.title)}</b>${tag(c.published===false?'待上架':'已上架',c.published===false?'orange':'teal')}${tag(c.role,'blue')}${c.kp?tag(c.kp,'purple'):''}${c.practice?tag('含实操','purple'):''}</div><p>KB-${c.k} v${c.v} · ${c.due} 截止 · ${ok}/${peopleIds.length} 已通过</p><div class="progress"><i style="width:${100*ok/Math.max(1,peopleIds.length)}%"></i></div></div>${row(c.published===false?'':btn('showSlide','晨会带教','circle-play','light slim',c.id+'-0'),btn('roster','名单与错题','chart-column-big','outline slim',c.id),c.published===false?tag('待上架'):ok<peopleIds.length?btn('remind','提醒未完成','bell','outline slim',c.id):peopleIds.length?tag('全员完成','teal'):tag('已收回','gray'))}</div>`}).join('')+pg.barHtml:empty('暂无匹配课程')))
 }else{
  body=section('学员提交的演练点评',coachHistory(true),go('coach','进入演练库','arrow-up-right','link blueText'))
 }
 return `<div class="kpis">${cards.map(([k,v])=>`<section class="panel"><div class="muted">${k}</div><h1>${v}</h1></section>`).join('')}</div>`+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('trSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}
function training(){
 view.scMain='daily'
 return storeCoachPage()
}

function viewCoachLog(id){
 const s=db.storeCoaching.find(x=>x.id==id)
 if(!s)return
 if(typeof coachStoreInScope==='function'&&!coachStoreInScope(s.store))return toast('仅可查看当前管理范围内门店的观察记录')
 const kp=s.kp?db.kps.find(k=>k.id==s.kp):null
 openModal('入店辅导观察详情 · '+s.id,`<div class="row wrap spacing">${tag(s.status,s.status=='优秀示范'?'teal':s.status=='待复查'?'orange':'blue')}${tag(s.cat||'能力与话术',coachCatColor(s.cat||'能力与话术'))}${s.kp?tag(s.kp,'purple'):''}<small class="muted">${esc(s.date)} · ${esc(s.by)}</small></div><h4>${esc(s.store)} · ${esc(s.target)}</h4>${kp?`<p class="muted">主知识点：${esc(kp.id+' · '+kp.name)}${s.subPoint?' · 细项：'+esc(s.subPoint):''}${s.customSub?' · 现场新问题：'+esc(s.customSub):''}</p>`:(s.customSub?`<p class="muted">现场新问题：${esc(s.customSub)}</p>`:'')}<div class="summary spacing"><b>现场观察记录</b><p>${esc(s.obs)}</p></div><div class="speech spacing"><b>带教与改进动作</b><p>${esc(s.action)}</p></div><div class="row wrap spacing">${canCoachManage()?btn('editCoachLog','编辑','pencil-line','outline slim',s.id):''}${s.status!='优秀示范'?btn('coachLogStatus','标为已跟进','check','light slim',s.id+':已跟进'):''}${s.status!='待复查'?btn('coachLogStatus','标为待复查','clock-3','outline slim',s.id+':待复查'):''}${s.caseId?btn('openCoachCase','打开门店档案','building-2','outline slim',s.caseId):''}${s.kp?btn('openKp','查看知识点','arrow-up-right','outline slim',s.kp):''}</div>`)
}

function addCoachLogModal(arg=''){
 ensureCoachData()
 if(!canCoachManage())return toast('当前角色无权记录门店观察')
 const raw=String(arg||'')
 const existing=raw.startsWith('edit:')?(db.storeCoaching||[]).find(x=>x.id===raw.slice(5)):null
 if(existing&&typeof coachStoreInScope==='function'&&!coachStoreInScope(existing.store))return toast('无权编辑当前管理范围外门店的观察记录')
 const [personIdx='',caseId='']=existing?['',existing.caseId||'']:raw.split('|')
 const p=!existing&&personIdx!==''&&people[+personIdx]?people[+personIdx]:null
 if(p&&typeof personInScope==='function'&&!personInScope(+personIdx))return toast('目标人员不在当前管理范围')
 const targetCase=caseId?(db.storeCases||[]).find(c=>c.id===caseId):null
 const rdy=p?calcReadiness(+personIdx):null
 const weakKp=rdy?.items?.slice().sort((a,b)=>a.val-b.val)[0]?.kid||db.kps.find(k=>p&&k.positions.includes(p[1]))?.id||''
 const initCat=existing?.cat||'能力与话术'
 const initKp=existing?(existing.kp||''):(p?weakKp:'')
 const initSub=existing?.subPoint||''
 const initCustom=existing?.customSub||''
 const initDate=existing?.date||today()
 const initStore=existing?existing.store:(p?p[2]:(targetCase?.store||''))
 const initTarget=existing?existing.target:(p?`${p[0]}（${p[1]}）`:'')
 const allStores=[...new Set([...(db.storeCases||[]).map(c=>c.store),...people.filter(x=>x[1]!=='总部运营'&&x[1]!=='区域培训老师').map(x=>x[2])].filter(Boolean))].filter(st=>typeof coachStoreInScope!=='function'||coachStoreInScope(st))
 const title=existing?`编辑入店观察 · ${existing.id}`:(p?`快速记观察 · ${p[0]}`:'快速记一条入店观察')
 openModal(title,`<form data-f="addCoachLog"><input type="hidden" name="editId" value="${esc(existing?.id||'')}"><input type="hidden" name="caseId" value="${esc(caseId)}"><datalist id="coachStoreList">${allStores.map(st=>`<option value="${esc(st)}">`).join('')}</datalist><datalist id="coachTargetList">${storeStaffOptionsHtml(initStore)}</datalist><div class="twocol">${field('门店名称 *',`<input name="store" list="coachStoreList" data-k="coachLogStore" value="${esc(initStore)}" placeholder="选择或输入门店，如：上海静安体验店" autocomplete="off">`)}${field('辅导对象（姓名与岗位）*',`<input name="target" list="coachTargetList" value="${esc(initTarget)}" placeholder="选择或输入姓名与岗位，如：陈晓（零售顾问）" autocomplete="off">`)}</div><div id="coachStaffChips">${storeStaffChipsHtml(initStore,initTarget)}</div><div class="twocol">${field('观察日期 *',input('date',initDate,'','date'))}${field('结论标签',select('status',['已跟进','待复查','优秀示范'],existing?.status||'已跟进'))}</div>${field('问题类型（非知识类不强绑 KP）',`<select name="cat" data-k="coachCat">${['能力与话术','运营与合规','管理与意愿'].map(x=>`<option value="${x}" ${x===initCat?'selected':''}>${x}</option>`).join('')}</select>`)}<div id="coachKpWrap" class="modal-group" ${initCat==='能力与话术'?'':'hidden'}><div class="twocol">${field('主知识点 (KP · 选填，支持搜索)',kpSearchPickerHtml('coachLogKp',initKp,weakKp))}${field('高频易错细项（选填）',`<select name="subPoint" id="coachSubSel">${kpSubOptionsHtml(initKp,initSub)}</select>`)}</div>${field('若细项未覆盖或暂不选 KP，直接写一句「现场新问题」',input('customSub',initCustom,'例如：高架试驾前未提前说明 HAD 接管边界'))}</div>${field('现场观察记录 *',area('obs',existing?.obs||'','记录接待/交付/试驾中的亮点或失误点',3))}${field('后续带教与改进动作 *',area('action',existing?.action||'','例如：晨会 60 秒对练强化话术卡、指派复训',2))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">${existing?'保存修改':'保存并归入门店档案'}</button></div></form>`)
}
function saveCoachLog(f){
 ensureCoachData()
 if(!canCoachManage())return toast('当前角色无权记录门店观察')
 const store=String(f.store||'').trim()
 if(!store||!String(f.obs||'').trim())return toast('请填写门店和现场观察记录')
 if(typeof coachStoreInScope==='function'&&!coachStoreInScope(store))return toast('当前角色仅可记录本店 / 本大区门店观察')
 if(f.editId){
  const cur=(db.storeCoaching||[]).find(x=>x.id===f.editId)
  if(cur&&typeof coachStoreInScope==='function'&&!coachStoreInScope(cur.store))return toast('无权修改当前管理范围外门店的观察记录')
 }
 if(f.caseId){
  const linked=(db.storeCases||[]).find(c=>c.id===f.caseId)
  if(linked&&typeof coachStoreInScope==='function'&&!coachStoreInScope(linked.store))return toast('无权关联当前管理范围外门店的辅导档案')
 }
 const matchedCase=(f.caseId&&(db.storeCases||[]).find(c=>c.id===f.caseId))||(db.storeCases||[]).find(c=>c.store===store&&c.stage!=='已结项')
 const hitP=people.find(p=>p[2]===store)
 const isCap=(f.cat||'能力与话术')==='能力与话术'
 const logCity=(typeof storeCityInferred==='function'?storeCityInferred(store):'')||matchedCase?.city||hitP?.[3]||'上海'
 const payload={
  caseId:matchedCase?.id||'',store,city:logCity,
  target:f.target.trim()||'门店员工',
  cat:f.cat||'能力与话术',kp:isCap?(f.kp||''):'',subPoint:isCap&&f.kp?(f.subPoint||''):'',customSub:isCap?(f.customSub||'').trim():'',
  date:f.date||today(),obs:f.obs.trim(),action:f.action.trim()||'持续跟进',status:f.status
 }
 if(f.editId){
  const cur=(db.storeCoaching||[]).find(x=>x.id===f.editId)
  if(cur){Object.assign(cur,payload);save();closeModal();render(true);return toast('已更新入店观察 '+cur.id)}
 }
 db.storeCoaching.unshift({
  id:nextSeqId(db.storeCoaching,'SC-'),
  by:roles[whoAmI()][0],
  ...payload
 })
 save();closeModal();render(true);toast(matchedCase?`观察记录已保存并归入「${matchedCase.store}」档案`:'入店辅导记录已保存')
}
function newCoachCaseModal(){
 ensureCoachData()
 if(!canCoachManage())return toast('当前角色无权新建门店辅导档案')
 const allKnownStores=[...new Set([
  ...people.filter((p,i)=>p[1]!=='总部运营'&&p[1]!=='区域培训老师'&&personInScope(i)).map(p=>p[2]),
  ...(db.storeCases||[]).map(c=>c.store),
  '武汉光谷体验中心','重庆观音桥体验店','天津万象城体验店'
 ].filter(st=>st&&(typeof coachStoreInScope!=='function'||coachStoreInScope(st))))]
 const activeMap=new Map((db.storeCases||[]).filter(c=>c.stage!=='已结项').map(c=>[c.store,c]))
 const defStore=allKnownStores.find(s=>!activeMap.has(s))||allKnownStores[0]||(isManager()?(managerStores()[0]||''):'上海静安体验店')
 const dupCase=activeMap.get(defStore)
 const cityPool=[...new Set([
  ...AREAS.filter(a=>a!=='全国'),
  ...(db.stores||[]).map(s=>s.city),
  ...(db.storeCases||[]).map(c=>c.city),
  ...people.map(p=>p[3]),
  '武汉','重庆','天津','苏州','南京','宁波','长沙','郑州','沈阳','合肥','福州','厦门','济南','青岛','昆明','贵阳','南宁','太原','石家庄','长春','哈尔滨','兰州'
 ].filter(Boolean))]
 const defCity=(typeof storeCityInferred==='function'?storeCityInferred(defStore):'')||people.find(p=>p[2]===defStore)?.[3]||'上海'
 const cityOpts=[...new Set([defCity,...cityPool].filter(Boolean))]
 openModal('新建门店 30 天入店辅导档案',`<form data-f="saveNewCoachCase">${field('搜索过滤门店（支持店名/城市）',`<input type="search" data-k="coachCaseStoreQ" placeholder="输入关键词快速筛选门店下拉…" autocomplete="off">`)}<div class="twocol">${field('选择门店 *',`<select name="storePick" data-k="coachCaseStorePick">${allKnownStores.map(st=>{const m=typeof storeMetaOf==='function'?storeMetaOf(st):null;const tp=m&&typeof storeTypeShort==='function'?storeTypeShort(m.storeType):'';return `<option value="${esc(st)}" ${st===defStore?'selected':''}>${esc(st)}${tp?' · '+esc(tp):''}${activeMap.has(st)?'（已有在途档案）':''}</option>`}).join('')}<option value="__custom__">+ 输入其他新门店…</option></select>`)}${field('所在城市 *',select('city',cityOpts,defCity))}</div><div id="coachCustomStoreWrap" hidden>${field('自定义门店名称 *',`<input type="text" name="customStore" data-k="coachCustomStore" value="" placeholder="如：杭州西湖银泰体验店">`)}</div><div id="coachDupWarn" class="warn" style="margin:0 0 10px" ${dupCase?'':'hidden'}>${dupCase?`<div class="between wrap" style="gap:8px"><span>⚠️ <b>${esc(dupCase.store)}</b> 已有在途辅导档案（${esc(dupCase.id)} · ${esc(dupCase.stage)}），建议直接进入原档案避免重复建档。</span>${btn('openCoachCase','一键进入现有档案 →','','light slim',dupCase.id)}</div>`:''}</div><div class="modal-group">${field('核心过程目标指标 *',select('metricName',['排程试驾率','试驾→锁单率','留资2H首触率','一次验车无差错率','HAD试驾质检达标率'],'排程试驾率'))}<div class="twocol">${field('入店前基线 (%)',input('base','28','','number'))}${field('30 天目标值 (%)',input('target','40','','number'))}</div>${field('同城/本区优秀店参考均值 (%)',input('regionAvg','35','','number'))}</div><div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">创建档案并进入摸底</button></div></form>`)
}
function saveNewCoachCase(f){
 ensureCoachData()
 if(!canCoachManage())return toast('当前角色无权新建门店辅导档案')
 const store=(f.storePick==='__custom__'?(f.customStore||''):(f.storePick||f.store||'')).trim()
 if(!store)return toast('请选择或填写门店名称')
 if(typeof coachStoreInScope==='function'&&!coachStoreInScope(store))return toast('当前角色仅可为本店 / 本大区门店建档')
 const dup=(db.storeCases||[]).find(c=>c.store===store&&c.stage!=='已结项')
 if(dup)return toast(`「${store}」已有在途档案 ${dup.id}（${dup.stage}），请直接进入原档案继续辅导`)
 const id='CASE-'+String(db.storeCases.length+1).padStart(2,'0')
 const base=+f.base||25,target=+f.target||40,regionAvg=+f.regionAvg||35
 const dueDate=new Date(Date.parse(today())+30*864e5).toISOString().slice(0,10)
 const checks={};coachChecksForStore(store).forEach(ch=>{checks[ch.k]={status:'unchecked',bad:false,note:''}})
 const mgr=people.find(p=>p[2]===store&&p[1]==='门店店长')?.[0]||'门店店长'
 const inferredCity=(typeof storeCityInferred==='function'?storeCityInferred(store):'')||people.find(p=>p[2]===store)?.[3]||String(f.city||'').trim()||'上海'
 db.storeCases.unshift({id,store,city:inferredCity,province:typeof cityToProvince==='function'?cityToProvince(inferredCity):'',owner:roles[whoAmI()][0],manager:mgr,stage:'摸底中',startDate:today(),dueDate,metric:{name:f.metricName||'排程试驾率',unit:'%',base,w2:base,current:base,target,regionAvg},checks,pdcas:[],reviews:[],managerFeedback:''})
 save();closeModal();view.caseViewStage='摸底中';if(view.p!=='storeCoach')return nav('storeCoach',{caseId:id});view.caseId=id;render(true);toast('已创建门店辅导档案 '+id+'（6 项体检默认未检）')
}
function addPdcaModal(caseId,preset={}){
 ensureCoachData()
 const c=(db.storeCases||[]).find(x=>x.id===caseId)
 if(!c)return
 const editing=preset.editId?(c.pdcas||[]).find(x=>x.id===preset.editId):null
 if(!editing&&(c.pdcas||[]).length>=3)return toast('每次入店建议最多聚焦 3 个改进项，请先完成或调整现有项')
 const src=editing||preset
 const cat=src.cat||'能力与话术',kpId=src.kp||''
 const isCap=cat==='能力与话术'
 const opsTags=COACH_OPS_TAGS[cat]||COACH_OPS_TAGS['运营与合规']
 openModal(editing?'编辑门店整改项':'新增门店整改项（最多 3 项，盯紧落地）',`<form data-f="saveAddPdca"><input type="hidden" name="caseId" value="${esc(caseId)}"><input type="hidden" name="editId" value="${esc(editing?.id||'')}"><input type="hidden" name="fromCheck" value="${esc(src.fromCheck||'')}">${field('问题分类（先分流，非知识类不绑 KP）*',`<select name="cat" data-k="coachCat">${['能力与话术','运营与合规','管理与意愿'].map(x=>`<option value="${x}" ${x===cat?'selected':''}>${x}</option>`).join('')}</select>`)}<div id="coachKpWrap" class="modal-group" ${isCap?'':'hidden'}><div class="twocol">${field('主知识点 (KP · 选填，支持搜索)',kpSearchPickerHtml('pdcaKp',kpId,''))}${field('高频易错细项（选填）',`<select name="subPoint" id="coachSubSel">${kpSubOptionsHtml(kpId,src.subPoint||'')}</select>`)}</div>${field('若预设细项未覆盖或暂不选 KP，手写一句「现场新问题」',input('customSub',src.customSub||'','系统会汇总给总部按频次沉淀，不卡死提交'))}</div><div id="coachTagWrap" class="modal-group" ${isCap?'hidden':''}>${field('运营 / 管理标签',`<select name="tag" id="coachTagSel">${opsTags.map(t=>`<option value="${esc(t)}" ${t===src.tag?'selected':''}>${esc(t)}</option>`).join('')}</select>`)}</div>${field('① 要改什么问题（1 句话说清）*',input('title',src.title||'','例如：展厅顾问把冬季续航与 20 寸轮毂口径讲准'))}<div class="twocol">${field('② 谁负责改',input('owner',src.owner||c.manager||'门店店长'))}${field('计划哪天验收',input('due',src.due||new Date(Date.parse(today())+10*864e5).toISOString().slice(0,10),'','date'))}</div>${field('③ 具体怎么改 / 怎么验收 *',area('action',src.action||'','例如：晨会 60 秒对练 + 抽查 3 组录音，全部过关即验收',2))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">${editing?'保存修改':'加入门店整改清单'}</button></div></form>`)
}
function saveAddPdca(f){
 const c=(db.storeCases||[]).find(x=>x.id===f.caseId)
 if(!c||!f.title.trim())return toast('请填写改进目标')
 if(!canCoachManage()||(typeof coachStoreInScope==='function'&&!coachStoreInScope(c.store)))return toast('当前角色无权维护该门店整改项')
 const isCap=f.cat==='能力与话术'
 const payload={fromCheck:f.fromCheck||'',cat:f.cat,kp:isCap?(f.kp||''):'',subPoint:isCap?(f.subPoint||''):'',customSub:isCap?(f.customSub||'').trim():'',tag:isCap?'':(f.tag||''),title:f.title.trim(),owner:(f.owner||'门店店长').trim(),action:(f.action||'持续跟进').trim(),due:f.due||c.dueDate}
 if(f.editId){
  const cur=(c.pdcas||[]).find(x=>x.id===f.editId)
  if(cur){Object.assign(cur,payload);save();closeModal();render(true);return toast('已保存整改项修改')}
 }
 c.pdcas.push({id:'PD-'+Date.now().toString(36).slice(-4),...payload,done:false,dispatchedIds:[]})
 save();closeModal();render(true);toast('已加入门店整改清单')
}
function dispatchPdcaModal(caseId,pdcaId){
 const c=(db.storeCases||[]).find(x=>x.id===caseId),p=c?.pdcas?.find(x=>x.id===pdcaId)
 if(!c||!p||!p.kp)return
 const kp=db.kps.find(k=>k.id===p.kp)
 const staff=people.map((x,i)=>({x,i})).filter(({x})=>x[2]===c.store&&x[1]!=='总部运营'&&x[1]!=='区域培训老师')
 const pool=staff.length?staff:people.map((x,i)=>({x,i})).filter(({x,i})=>x[1]!=='总部运营'&&x[1]!=='区域培训老师'&&personInScope(i))
 openModal('一键派发补训任务 · '+p.kp,`<p class="muted" style="margin-bottom:14px">将直接向选中员工的「我的学习」下发补训任务，完成后自动回传本门店辅导档案。</p><form data-f="confirmDispatchPdca"><input type="hidden" name="caseId" value="${esc(caseId)}"><input type="hidden" name="pdcaId" value="${esc(pdcaId)}"><div class="modal-group"><div class="field"><span>选择派发对象（${esc(c.store)}）*</span><div class="checkgrid">${pool.map(({x,i})=>`<label class="chkchip"><input type="checkbox" name="dp_${i}" ${!kp||kp.positions.includes(x[1])?'checked':''}>${esc(x[0])} · ${esc(x[1])}</label>`).join('')}</div></div></div><div class="twocol">${field('截止日期',input('due',p.due||new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),'','date'))}${field('任务说明',input('reason',`[入店辅导] ${p.subPoint||p.customSub||p.title}`))}</div><div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">确认派发补训</button></div></form>`)
}
function confirmDispatchPdca(f,formEl){
 const c=(db.storeCases||[]).find(x=>x.id===f.caseId),p=c?.pdcas?.find(x=>x.id===f.pdcaId)
 if(!c||!p)return
 if(!canCoachManage()||(typeof coachStoreInScope==='function'&&!coachStoreInScope(c.store)))return toast('当前角色无权向该门店派发补训')
 const picked=[...formEl.querySelectorAll('input[name^="dp_"]:checked')].map(el=>+el.name.slice(3))
 if(!picked.length)return toast('请至少选择 1 位派发对象')
 if(typeof personInScope==='function'&&!picked.every(i=>personInScope(i)))return toast('派发对象不在当前管理范围')
 const hasPracticeCourse=db.classes.some(cl=>cl.practice&&!cl.retired&&linkedKps(cl).includes(p.kp))
 const remSrc=hasPracticeCourse?'实操回炉':'入店辅导补训'
 p.dispatchedIds||=[]
 picked.forEach(idx=>{
  const id=nextSeqId(db.remedials,'RM-')
  const r={id,person:idx,kp:p.kp,src:remSrc,reason:(f.reason||p.title).trim(),due:f.due||today(),done:false,doneAt:''}
  r.targets=remTargets(r).filter(t=>assetCurrent(t)&&personAllows(doc(t.kb??t.k),idx))
  if(remSrc==='实操回炉')r.targets=r.targets.filter(t=>classOf(t.id)?.published!==false).slice(0,1)
  db.remedials.unshift(r)
  p.dispatchedIds.push(id)
  if(typeof syncRemedialTask==='function')syncRemedialTask(r)
  db.notices.unshift({text:`入店辅导派练 · ${p.kp} · ${r.reason}`,recipient:idx,page:'learn'})
 })
 save();closeModal();render(true);toast(`已向 ${picked.length} 人下发${remSrc}任务，可在档案实时追踪核销`)
}
function addWeekReviewModal(caseId){
 const c=(db.storeCases||[]).find(x=>x.id===caseId)
 if(!c)return
 const nextIdx=(c.reviews||[]).length+1
 const nextW=`W${nextIdx} 周复盘`
 openModal('记录周复盘与更新过程指标 · '+c.store,`<form data-f="saveWeekReview"><input type="hidden" name="caseId" value="${esc(caseId)}"><div class="twocol">${field('复盘周次',input('week',nextW))}${field(`最新 ${c.metric.name} (${c.metric.unit}) *`,input('val',String(c.metric.current),'','number'))}</div>${field('本周变化与下一步纠偏 *',area('note','','例如：2H首触已达标，本周重点盯试驾前 HAD 边界口头提醒',3))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">保存复盘并刷新多周走势</button></div></form>`)
}
function saveWeekReview(f){
 const c=(db.storeCases||[]).find(x=>x.id===f.caseId)
 if(!c||!f.note.trim())return toast('请填写复盘内容')
 if(!canCoachManage()||(typeof coachStoreInScope==='function'&&!coachStoreInScope(c.store)))return toast('当前角色无权维护该门店周复盘')
 const val=+f.val
 c.reviews||=[]
 if(!Number.isNaN(val)){
  if(c.reviews.length===0)c.metric.w2=val
  c.metric.current=val
 }
 c.reviews.push({week:(f.week||`W${c.reviews.length+1} 周复盘`).trim(),date:today(),val:c.metric.current,note:f.note.trim()})
 save();closeModal();render(true);toast('周复盘已保存，已保留历次多周趋势')
}
function buildCoachSummaryText(c){
 const m=c.metric||{},pdcas=c.pdcas||[],doneP=pdcas.filter(x=>x.done).length,rems=caseDispatchedRems(c),doneR=rems.filter(r=>r.done).length
 const delta=+(m.current-m.base).toFixed(1)
 return `【入店辅导复盘摘要】${c.store}（${c.city}）\n周期：${c.startDate} ~ ${c.dueDate}｜阶段：${c.stage}｜负责：${c.owner}\n1. 核心指标（${m.name}）：${m.base}${m.unit} → ${m.current}${m.unit}（${delta>=0?'+':''}${delta}${m.unit}，目标 ${m.target}${m.unit}，本区均值 ${m.regionAvg}${m.unit}）\n2. 聚焦改进项（达成 ${doneP}/${pdcas.length}）：\n${pdcas.map((p,i)=>`   ${i+1}. [${p.done?'已达成':'跟进中'}][${p.cat}${p.kp?'/'+p.kp:''}] ${p.title}${p.subPoint?'（细项：'+p.subPoint+'）':p.customSub?'（新问题：'+p.customSub+'）':''}`).join('\n')||'   暂无'}\n3. 派练/补训核销：${rems.length?`${doneR}/${rems.length} 已完成`:'无派发'}\n4. 店长反馈：${c.managerFeedback||'待补充'}`
}
function coachSummaryModal(caseId){
 const c=(db.storeCases||[]).find(x=>x.id===caseId)
 if(!c)return
 const m=c.metric||{},pdcas=c.pdcas||[],doneP=pdcas.filter(x=>x.done).length,rems=caseDispatchedRems(c),doneR=rems.filter(r=>r.done).length
 const delta=+(m.current-m.base).toFixed(1),txt=buildCoachSummaryText(c)
 openModal('入店辅导复盘与结项 · '+c.store,`<div class="kpis" style="grid-template-columns:repeat(3,1fr)"><div class="subcard"><small class="muted">${esc(m.name)}</small><b>${m.base}${m.unit} → ${m.current}${m.unit}</b><small style="color:${delta>=0?'#0cad8f':'#d94342'}">${delta>=0?'+':''}${delta}${m.unit}（本区均值 ${m.regionAvg}${m.unit}）</small></div><div class="subcard"><small class="muted">整改项完成</small><b>${doneP} / ${pdcas.length}</b><small class="muted">聚焦核心项</small></div><div class="subcard"><small class="muted">派练核销率</small><b>${rems.length?Math.round(100*doneR/rems.length)+'%':'—'}</b><small class="muted">${doneR}/${rems.length} 已完成</small></div></div><form data-f="saveCoachSummary" class="spacing"><input type="hidden" name="caseId" value="${esc(c.id)}"><input type="hidden" name="mode" value="draft">${field('店长 / 操盘手反馈',area('managerFeedback',c.managerFeedback||'','记录门店对本次辅导的反馈与下阶段诉求',2))}<div class="row wrap spacing">${btn('copy','一键复制汇报文本','copy','outline',txt)}${canCoachManage()?`<button type="submit" class="outline">保存汇报草稿</button>`:''}${canCoachManage()&&c.stage!=='已结项'?btn('confirmCloseCoachCase','确认正式结项','check-check','primary',c.id):''}</div></form>`,true)
}
function saveCoachSummary(f){
 const c=(db.storeCases||[]).find(x=>x.id===f.caseId)
 if(!c)return
 if(!canCoachManage()||(typeof coachStoreInScope==='function'&&!coachStoreInScope(c.store)))return toast('当前角色无权维护该门店结项汇报')
 c.managerFeedback=(f.managerFeedback||'').trim()
 if(f.mode==='close'){
  c.stage='已结项'
  view.caseViewStage='已结项'
  save();closeModal();render(true);return toast('已完成正式结项归档')
 }
 save();closeModal();render(true);toast('已保存汇报草稿（当前阶段保持「'+c.stage+'」不变）')
}

function roster(id){
 const c=classOf(id),qs=courseQuestions(c)
 openModal('学习明细 · '+c.title,instructorPanel(c)+members(c).map(i=>{const p=student(c,i);return `<div class="record"><div><b>${people[i].slice(0,3).join(' · ')}</b><p>提交 ${p.attempts.length} 次 · ${p.passed||'未通过'}</p></div>${row(learningStatus(p),canCoachManage()?btn('asPerson','体验学员视角','arrow-right','link blueText',i):'')}</div>`}).join('')+'<h3 class="spacing">首次作答分析</h3>'+qs.map((q,j)=>{let attempts=members(c).map(i=>student(c,i).attempts[0]).filter(Boolean),misses=attempts.filter(x=>x[j]!=q[2]);return `<div class="summary"><b>${esc(q[0])}</b><p>${attempts.length} 人作答，${misses.length} 人答错</p>${q[1].map((v,i)=>`<p>${attempts.filter(x=>x[j]==i).length} 人 · ${esc(v)} ${i==q[2]?tag('正确','teal'):''}</p>`).join('')}${misses.length?btn('trainFeedback','提交讲解改进建议','message-square-plus','outline spacing',id+'-'+j):''}</div>`}).join(''),true)
}

function courseQBlockHtml(j,q=['',['','',''],0,''],canDel=false){
 const [title,o,ans,why]=q
 return `<div class="course-q-item" data-cq-idx="${j}"><div class="divider"></div><div class="between"><b>情境题 <span class="cq-num">${j+1}</span></b>${canDel?`<button type="button" class="link err" data-a="delCourseQ" data-v="${j}">删除此题</button>`:''}</div>${field('题干 *',input('title'+j,title,'填写一个门店常见问题'))}${o.map((s,i)=>field('选项 '+'ABC'[i],input('o'+j+i,s))).join('')}${field('正确选项',select('right'+j,['A','B','C'],'ABC'[ans]))}${field('解析与依据',area('why'+j,why,'为什么这样处理？',2))}</div>`
}
function buildCourse(k,renew,kpId){
 const prev=classOf(renew)
 const viewKp=kpId||(view.p==='kp'?(view.kpId||''):'')
 const curKpObj=viewKp?db.kps.find(x=>x.id===viewKp):null
 const allDocs=live().filter(canEdit)
 const kpDocs=curKpObj?allDocs.filter(d=>(d.kps||[]).includes(curKpObj.id)||d.kp===curKpObj.id||(Array.isArray(curKpObj.docs)&&curKpObj.docs.includes(d.id))):[]
 const a=(prev?doc(prev.k):doc(k))||kpDocs[0]||allDocs[0]
 if(!valid(a)||!canEdit(a))return toast('请先选择可维护的有效知识')
 const qs=prev?.questions||[['',['','',''],0,'']]
 const baseSel=prev?.kps||(prev?.kp?[prev.kp]:null)||(viewKp?[viewKp]:a.kps)||[]
 const selSet=new Set(baseSel)
 if(viewKp)selSet.add(viewKp)
 const otherDocs=allDocs.filter(d=>!kpDocs.some(x=>x.id===d.id))
 const docOpts=prev
  ?`<option data-version="${esc(a.v)}" value="${a.id}" selected>KB-${a.id} · ${esc(a.title)} · v${a.v}</option>`
  :(kpDocs.length?`<optgroup label="本知识点已挂载知识">${kpDocs.map(d=>`<option data-version="${esc(d.v)}" value="${d.id}" ${d.id==a.id?'selected':''}>KB-${d.id} · ${esc(d.title)} · v${d.v}</option>`).join('')}</optgroup>`:'')+
    (otherDocs.length?`<optgroup label="其他可维护知识">${otherDocs.map(d=>`<option data-version="${esc(d.v)}" value="${d.id}" ${d.id==a.id?'selected':''}>KB-${d.id} · ${esc(d.title)} · v${d.v}</option>`).join('')}</optgroup>`:'')
 openModal(prev?'复核新版并重新指派':'创建场景必修课',`<form data-f="makeCourse" class="build-course-form">
 <input type="hidden" name="renew" value="${renew||''}"><input type="hidden" name="fromKp" value="${esc(viewKp)}">
 <section class="panel" style="padding:14px;margin-bottom:12px">
  <h4 style="margin:0 0 6px">1. 课程与依据知识</h4>
  ${field('知识依据',`<select name="k" data-k="courseDoc">${docOpts}</select>`)}
  <div class="summary" id="sampleSource">${esc(a.answer||'')}${(a.steps||[]).length?`<p>${esc(a.steps.join('　'))}</p>`:''}</div>
  ${field('课程名称',input('title',prev?.title||a.title))}
  <div class="twocol">${field('指派岗位',select('role',['全员',...ALL_POS_NAMES],prev?.role||(a.scope=='tech'?'技术专员':a.scope=='support'?'客服专员':a.positions?.[0]||'全员')))}${field('截止日期',input('due',new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),'','date'))}</div>
 </section>
 <section class="panel" style="padding:14px;margin-bottom:12px">
  <div class="between wrap" style="margin-bottom:8px;gap:8px"><b>2. 关联知识点（可多选${viewKp?` · 已默认勾选当前 ${esc(viewKp)}`:''}）</b><input type="search" data-k="courseKpQ" placeholder="搜索 KP 编号或名称…" aria-label="搜索关联知识点" style="max-width:240px;padding:5px 10px;font-size:12.5px"></div>
  <div class="checkgrid" id="buildCourseKpGrid">${db.kps.map(kp=>`<label class="chkchip" data-bckp-q="${esc(norm(kp.id+' '+kp.name))}"><input type="checkbox" name="ckp_${esc(kp.id)}" ${selSet.has(kp.id)?'checked':''}>${esc(kp.id)} · ${esc(kp.name)}</label>`).join('')}</div>
 </section>
 <section class="panel" style="padding:14px;margin-bottom:12px"><div id="courseRoster">${rosterFields(a,prev)}</div></section>
 <section class="panel" style="padding:14px;margin-bottom:12px"><h4 style="margin:0 0 6px">4. 随课情境题</h4><div id="courseQsWrap" data-next-idx="${qs.length}">${qs.map((q,j)=>courseQBlockHtml(j,q,qs.length>1)).join('')}</div><div class="row spacing">${btn('addCourseQ','+ 添加情境题','plus','outline slim')}</div></section>
 <div class="modal-foot build-course-sticky-foot" style="position:sticky;bottom:0;background:#fff;border-top:1px solid #e2e8f0;padding:12px 0 4px;margin:0;z-index:6;box-shadow:0 -6px 16px rgba(15,23,42,.06)">
  <label class="row" style="margin-right:auto;font-size:12.5px"><input type="checkbox" name="verified">已人工核对新版本、合规红线与题目</label>
  ${btn('close','取消','','outline')}
  <button type="submit" class="primary">${prev?'留档旧成绩并下发新版复训':'定稿并保存到本知识点'}</button>
 </div>
</form>`,true)
}
function makeCourse(f){
 const a=doc(f.k),old=classOf(f.renew)
 if(!valid(a)||!f.title.trim()||!f.due||f.due<today())return toast('请检查来源、名称和截止日')
 const qIdxs=Object.keys(f).filter(k=>/^title\d+$/.test(k)).map(k=>+k.slice(5)).sort((x,y)=>x-y)
 const questions=qIdxs.map(i=>[(f['title'+i]||'').trim(),[0,1,2].map(j=>(f['o'+i+j]||'').trim()),'ABC'.indexOf(f['right'+i]),(f['why'+i]||'').trim()])
 if(!questions.length||questions.some(([q,o,k,w])=>!q||!w||o.includes('')||new Set(o).size!=3))return toast('请完整填写题目、不同的选项和解析')
 if(!f.verified)return toast('请先核对课程并勾选确认')
 if(!canEdit(a)||$('.modal select[name=k]')?.selectedOptions[0]?.dataset.version!==a.v||old&&old.k!==a.id)return toast('请重新核对来源权限和版本')
 const roster=people.map((_,i)=>i).filter(i=>f['allow'+i]&&personAllows(a,i)&&roleMatch(f.role,people[i][1]))
 if(!roster.length)return toast('没有匹配所选岗位及知识范围的学员')
 const kps=db.kps.map(kp=>kp.id).filter(id=>f['ckp_'+id])
 if(f.fromKp&&!kps.includes(f.fromKp))kps.unshift(f.fromKp)
 const stayKp=f.fromKp||kps[0]||view.kpId||''
 const c={id:Math.max(0,...db.classes.map(c=>c.id))+1,k:a.id,kp:kps[0]||'',kps,v:a.v,published:false,featured:false,material:(f.material||'').trim(),instructor:(f.instructor||'').trim(),roster,sourceScope:scopeOf(a),title:f.title.trim(),role:f.role,due:f.due,questions,useLocalQuestions:true,practice:!!old?.practice,progress:{}}
 return commitWorkflow(()=>{
  if(old){
   old.retired=true
   if(typeof syncDocReviewTaskDone==='function')syncDocReviewTaskDone(a.id,'review_course',old.id,`已复核并生成新版课程「${c.title}」（基于 KB-${a.id} v${a.v}）`)
  }
  db.classes.unshift(c);recordNotice('新课程已定稿待上架 · '+c.title,null,'publish')
 },()=>{
  closeModal()
  if(view.p==='kp'&&stayKp){view.kpId=stayKp;view.kpTab='course';view.kpView='';render(true)}
  else if(stayKp&&view.p!=='edit'){nav('kp',{kpId:stayKp,kpTab:'course',kpView:''},true)}
  else{render(true)}
  toast('课程已定稿（待上架），已留在当前知识点；可前往「知识点与备料 → 上架发布」上架')
 })
}

function learnLinks(a){
 if(!valid(a))return ''
 const c=mine().find(x=>x.k==a.id)
 const drill=allDrills().find(s=>s.k==a.id&&availableCase(s))
 const hasDocQuiz=(db.diagQuestions||[]).some(q=>q.kb===a.id&&q.reviewStatus!=='pending'&&assetCurrent(q)&&(current()[1]==='总部运营'||linkedKps(q).some(kp=>questionFor(q,kp))))
 const items=[
  drill?btn('startCoach','情景演练：'+esc(drill.title.slice(0,16)),'messages-square','light slim',drill.id):'',
  c?btn('course','场景必修课：'+esc(c.title.slice(0,16)),'award','light slim',c.id):'',
  hasDocQuiz?btn('openDocQuiz','随堂 2 题快测','gauge','outline slim',a.id):''
 ].filter(Boolean)
 if(!items.length)return ''
 return `<div class="doc-learn-strip"><div class="row wrap" style="gap:8px;align-items:center"><small class="muted" style="font-weight:600">🎯 学练直达</small>${items.join('')}</div></div>`
}

function learningWidget(){
 const sum=myLearningTodoSummary(db.person)
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const c=sum.courses[0]
 const rdy=calcReadiness(db.person)
 // 首页顶部 signoffBannerHtml 已置顶展示首条待签时，学习卡片顺延展示下一条，避免同一条 SG-01 重复刷屏
 const bannerFirstId=(view.p==='home'&&typeof myPendingSignoffs==='function'&&myPendingSignoffs().length)?myPendingSignoffs()[0].id:''
 const s=sum.signoffs.find(x=>x.id!==bannerFirstId)
 // 首页「今天要办的事」任务卡已展示的补训条目自动跳过，避免同条 RM-01 在同一首页出现两遍
 const homeTaskRemIds=new Set()
 if(view.p==='home'&&typeof openTasksForMe==='function'){
  const l4=typeof isFrontlineL4==='function'&&isFrontlineL4()
  openTasksForMe()
   .filter(t=>!l4||t.type==='general'||t.type==='train_remedial'||t.objectType==='remedial'||t.type==='signoff_chase'||t.type==='resign'||t.assigneeRole===whoAmI())
   .slice(0,3)
   .forEach(t=>{if(t.objectType==='remedial'&&t.objectId)homeTaskRemIds.add(String(t.objectId))})
 }
 const rem=sum.remedials.find(r=>!homeTaskRemIds.has(String(r.id)))
 const activeProj=sum.activeProjs[0]
 const badgeText=sum.strongTotal
  ?`强待办 ${sum.strongTotal} 项${sum.courses.length?' · 必修 '+sum.courses.length+' 门':''}`
  :(sum.courses.length?`必修课 ${sum.courses.length} 门`:(rdy.val!=null?'就绪度 '+rdy.val+' 分':'已清零 ✓'))
 const badgeColor=sum.strongTotal?'orange':(sum.courses.length?'blue':(rdy.val>=80?'teal':'orange'))
 const remLbl=rem?(fl&&(typeof kpDisplayName==='function')?kpDisplayName(rem.kp):rem.kp):''
 const remReason=rem?(fl&&(typeof cleanFrontlineText==='function')?cleanFrontlineText(rem.reason||''):(rem.reason||'')):''
 const bodyHtml=s?btn('openSignRead',`<div><b>必签新政 · ${esc(s.title)}</b><small>${esc(s.due)} 截止 · 与左侧「我的必签」实时同步</small></div>${ic('circle-arrow-right',22)}`,'','todayCourse',s.id)
  :rem?btn('openDiag',`<div><b>定向复测 · ${esc(remLbl)}</b><small>${esc(remReason.slice(0,26))}</small></div>${ic('circle-arrow-right',22)}`,'','todayCourse',rem.kp)
  :activeProj?btn('go',`<div><b>进行中项目 · ${esc(activeProj.name)}</b><small>截止 ${esc(activeProj.due)} · 点击推进学习资料与演练</small></div>${ic('circle-arrow-right',22)}`,'','todayCourse','learn')
  :c?btn('course',`<div><b>${esc(c.title)}</b><small>${courseQuestions(c).length} 道场景题 · ${c.due} 截止</small></div>${ic('circle-arrow-right',22)}`,'','todayCourse',c.id)
  :`<p>当前强待办与必修已清空，可随时进入情景演练或查漏补缺。</p>`
 return section('学习与练测 '+tag(badgeText,badgeColor),bodyHtml,go('learn','进入学习中心','','link subtle'),'widget')
}

/* ========== 升级版：10 分钟门店晨会带教（先藏答案 + 匿名举手投票 + 60 秒对练 + 不记分） ========== */
function huddle(cid,j=0,reveal=false){
 const c=classOf(cid)
 if(!active(c)||c.published===false||!courseOwner(c))return toast('课程未上架或版本待复核')
 const qs=courseQuestions(c)
 if(!qs.length||!qs[j])return toast('该课程暂无可用题目')
 const [q,o,k,why]=qs[j],a=doc(c.k)
 const vk=cid+'-'+j
 db.huddleVotes||={};db.huddleVotes[vk]||=[0,0,0]
 const votes=db.huddleVotes[vk]
 const totalVotes=votes.reduce((s,n)=>s+n,0)
 openModal('☀️ 门店 10 分钟晨会 · 投屏带教模式（不记个人成绩）',`<div class="meeting"><div class="between wrap">${tag(c.role+' · 第 '+(j+1)+' / '+qs.length+' 题','orange')}<small>现场匿名举手投票：共 ${totalVotes} 票（点选项即可 +1 计数）</small></div><h2>${esc(q)}</h2>
 ${o.map((v,i)=>`<button type="button" class="choice huddle-opt ${reveal&&i==k?'correct':''}" data-a="huddleVote" data-v="${cid}-${j}-${i}-${reveal?1:0}"><b>${'ABC'[i]}</b><span>${esc(v)}</span><small class="vote-pill">${votes[i]} 人举手${totalVotes?' ('+Math.round(100*votes[i]/totalVotes)+'%)':''}</small></button>`).join('')}
 ${reveal?`${a.redline?`<div class="redline-box"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}<div class="speech"><b>标准解析与依据</b><p>${esc(why)}</p>${btn('doc','核对知识原文 · KB-'+a.id+' v'+a.v,'book-open','link blueText',a.id)}</div><div class="summary"><b>🗣️ 两人 60 秒角色对练</b><p>一人扮客户发问，另一人先核对前提条件再用自己的话复述，切勿踩红线。</p><details><summary>展开示范口语</summary><p>${esc(release(a)?.body||a.say||a.answer)}</p></details></div>`:'<p class="spacing muted">先让同事独立举手判断（点击上方选项记录现场人数），讨论各自理由后再点击下方揭晓标准答案与红线。</p>'}
 <div class="between wrap spacing">${row(j?btn('showSlide','上一题','arrow-left','outline',cid+'-'+(j-1)):'',reveal?btn('showSlide','收起讲解','rotate-ccw','outline',cid+'-'+j):btn('showSlide','揭晓答案与讲解','lightbulb','primary',cid+'-'+j+'-1'))}${j<qs.length-1?btn('showSlide','下一题','arrow-right','light',cid+'-'+(j+1)):btn('close','结束带教','check','light')}</div><small>仅供门店集体讨论与演练，不计入个人考分（题目同步自统一 KP 题库）。</small></div>`,true)
}
function practiceLink(a){
 const c=mine().find(c=>c.k==a.id&&!student(c).passed)
 return c?btn('course','去练习','award','link blueText',c.id):''
}
function branchStatus(x){return x.blocked?'过期/熔断拦截':x.id?'已命中':x.clarify||x.choose?'待澄清':x.comparison?'车型对比':x.manual?'转专员':'未命中'}
