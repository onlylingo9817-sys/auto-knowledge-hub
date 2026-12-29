// 同一份资格判断用于入口、深链和最终提交。
let diagnostic=null
const linkedKps=x=>x.kps??(x.kp?[x.kp]:[])
const verCompatible=(a,v)=>!!a&&(v===a.v||(a.compatVersions||[]).includes(v))
const assetCurrent=x=>{
 const a=doc(x?.kb??x?.k)
 return valid(a)&&verCompatible(a,x.v)
}
const canStudy=c=>active(c)&&c.published!==false&&(members(c).includes(db.person)||(isHQ()&&people[db.person]?.[1]==='总部运营'))
const canPublishAsset=x=>!!x&&!x.retired&&assetCurrent(x)&&canEdit(doc(x.k))&&allows(x.sourceScope||'staff')
function prepareAssets(){
 const seed=initial()
 for(const collection of ['diagQuestions','drills','signoffs']){
  for(const x of db[collection]){
   const id=x.kb??x.k??x.kbId
   const original=seed[collection].find(y=>y.id===x.id&&(y.kb??y.k??y.kbId)===id)
   // 旧记录没有版本时，内置资产只认可初始依据，自建资产遇到换版则等待复核。
   const source=original?seed.docs.find(a=>a.id===id):doc(id)
   x.v??=(!original&&source?.past?.length?'':source?.v)||''
  }
 }
 for(const log of db.signLogs)log.v??=db.signoffs.find(x=>x.id===log.signId)?.v
 for(const x of [...db.classes,...db.diagQuestions]){
  x.kps=linkedKps(x)
  x.kp=x.kps[0]||''
 }
 for(const r of db.remedials){
  if(r.targets)continue
  const ids={'RM-01':'DQ-2','RM-02':'DQ-3','RM-03':'DQ-9','RM-04':'DQ-4'}
  r.targets=remTargets(r,ids[r.id])
 }
 if(typeof ensureTrainDicts==='function')ensureTrainDicts()
 const d129=doc(129)
 if(d129&&d129.replacedBy==null)d129.replacedBy=104
 db.revision??=0
 db.attemptLog??=[]
}
function toggleAsset(x,feature){
 if(!canPublishAsset(x))return toast('请检查发布权限和知识版本')
 if(feature&&x.published===false)return toast('请先上架')
 return commitWorkflow(()=>{
  if(feature)x.featured=!x.featured
  else{x.published=x.published===false;if(!x.published)x.featured=false}
 },()=>{render(true);toast(feature?(x.featured?'已推荐':'已取消推荐'):(x.published?'已上架':'已下架'))})
}

const projectOpen=p=>p?.status==='进行中'&&(!p.start||p.start<=today())&&(!p.due||p.due>=today())
function projectScopeMatch(p,personIdx=db.person){
 if(!p||!people[personIdx])return false
 const [name,pos,store,city,hire]=people[personIdx]
 if(isHQ()&&personIdx===10)return false
 if((p.positions||[]).length&&!p.positions.includes(pos))return false
 const areas=(p.areas||[]).filter(Boolean)
 if(areas.length&&!areas.includes('全国')){
  const region=typeof cityToRegion==='function'?cityToRegion(city):''
  if(!areas.some(a=>a===city||a===store||a===region||(typeof regionMatch==='function'&&regionMatch(city,a))))return false
 }
 if((p.stores||[]).length&&!p.stores.includes(store))return false
 if(p.staffTag&&p.staffTag!=='全员'&&p.staffTag.includes('新人')&&!(+hire<=90))return false
 if(p.mids){
  const tokens=String(p.mids).split(/[\n,，\s]+/).map(s=>s.trim()).filter(Boolean)
  if(tokens.length){
   const mid='MID-'+String(1001+(+personIdx||0))
   if(!tokens.includes(mid)&&!tokens.includes(name))return false
  }
 }
 return true
}
function projectScopePeople(p){
 return people.map((_,idx)=>idx).filter(idx=>people[idx][1]!=='总部运营'&&people[idx][1]!=='区域培训老师'&&projectScopeMatch(p,idx))
}
function projectMyEnrollment(p,person=db.person){
 return db.enrollments.find(e=>e.projId===p?.id&&e.person===person&&e.status!=='已取消')||null
}
function projProgress(e){
 e.progress||={}
 e.progress.readDocs||=[]
 e.progress.extDone||=[]
 e.progress.drills||=[]
 return e.progress
}
function markProjectDocRead(docId){
 const p=db.projects.find(x=>(x.learnDocIds||[]).map(Number).includes(+docId))
 const e=p?projectMyEnrollment(p):null
 if(!e)return false
 const pr=projProgress(e),ids=[...new Set([...(pr.readDocs||[]).map(Number),+docId])]
 pr.readDocs=ids
 e.actions??=[];e.actions.push({action:'read_doc',value:String(docId),actor:whoAmI(),person:db.person,at:new Date().toISOString()})
 if(typeof tryProjectAutoGrad==='function')tryProjectAutoGrad(e,p)
 return true
}
function markProjectExtDone(projId){
 const p=db.projects.find(x=>x.id===projId),e=p?projectMyEnrollment(p):null
 if(!p||!e||p.signup&&e.status!=='已通过')return toast('当前未获该项目参训资格')
 const nodes=(p.nodeConfig?.modules||[]).flatMap(m=>m.nodes||[]).filter(n=>n.k==='learn'&&n.rel==='清河大学课程')
 const ids=nodes.map(n=>n.extCourseId||'external').filter(Boolean)
 if(!ids.length)ids.push('external')
 return commitWorkflow(()=>{
  const pr=projProgress(e);pr.extDone=[...new Set([...(pr.extDone||[]),...ids])]
  e.actions??=[];e.actions.push({action:'ext_course_done',value:ids.join(','),actor:whoAmI(),person:db.person,at:new Date().toISOString()})
 },()=>{render(true);toast('已确认完成外部课程学习')})
}
function markProjectDrillDone(projId,drillId,score,passed){
 const p=db.projects.find(x=>x.id===projId),e=p?projectMyEnrollment(p):null
 if(!p||!e)return false
 const target=(p.nodeConfig?.drillIds||[]).length?p.nodeConfig.drillIds:(p.nodeConfig?.modules||[]).flatMap(m=>m.nodes||[]).filter(n=>n.k==='drill').flatMap(n=>n.drillIds||[])
 if(target.length&&!target.includes(drillId))return false
 const pr=projProgress(e)
 if(!passed)return false
 pr.drills=[...new Set([...(pr.drills||[]),drillId])]
 e.actions??=[];e.actions.push({action:'drill_done',value:`${drillId}:${score}`,actor:whoAmI(),person:db.person,at:new Date().toISOString()})
 p.log??=[];p.log.unshift(`${today()} ${e.name} 完成项目关联情景演练 ${drillId}（${score} 分）`)
 if(typeof tryProjectAutoGrad==='function')tryProjectAutoGrad(e,p)
 return true
}
function nextSeqId(list,prefix,pad=2){
 const re=new RegExp('^'+String(prefix).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'(\\d+)$')
 let mx=0
 for(const x of (list||[])){
  const m=re.exec(String(x?.id||''))
  if(m)mx=Math.max(mx,+m[1]||0)
 }
 return prefix+String(mx+1).padStart(pad,'0')
}
function practicalClassForRem(r){
 if(!r||r.src!=='实操回炉')return null
 const rRole=typeof roleAt==='function'?roleAt(r.person):whoAmI()
 const okClass=c=>!!c&&c.practice&&!c.retired&&c.published!==false&&active(c)&&allows(c.sourceScope||'staff',rRole)&&members(c).includes(r.person)
 for(const t of (r.targets||[])){
  const c=classOf(t.id)
  if(okClass(c)&&(t.v==null||c.v===t.v||verCompatible(doc(c.k),t.v)))return c
 }
 return db.classes.find(c=>okClass(c)&&linkedKps(c).includes(r.kp))||null
}
const formalSeatCount=projId=>db.enrollments.filter(x=>x.projId===projId&&['已通过','取消待审'].includes(x.status)&&!x.grad).length
const waitlistQueue=projId=>db.enrollments.filter(x=>x.projId===projId&&x.status==='候补').sort((a,b)=>String(a.waitAt||a.at||'').localeCompare(String(b.waitAt||b.at||'')))
const waitlistPos=e=>e?.status==='候补'?waitlistQueue(e.projId).findIndex(x=>x.id===e.id)+1:0
const personAttempts=(projId,personIdx)=>db.enrollments.filter(x=>x.projId===projId&&x.person===personIdx).length
const projectAreaMatch=(p,cityOrArea)=>{
 const areas=(p?.areas||[]).filter(Boolean)
 if(!areas.length||areas.includes('全国'))return true
 const region=typeof cityToRegion==='function'?cityToRegion(cityOrArea):cityOrArea
 return areas.some(a=>a===cityOrArea||a===region||(typeof regionMatch==='function'&&regionMatch(cityOrArea,a)))
}
const canApproveProject=p=>!!p&&(isHQ()||(isRegional()&&projectAreaMatch(p,myRegion()))||(isManager()&&p.approver==='门店店长'))
const canRequestCancel=(e,p)=>!!e&&projectOpen(p)&&!e.grad&&['已通过','候补'].includes(e.status)&&(e.person===db.person||isManager()||isRegional()||isHQ())
const canApproveCancel=(e,p)=>!!e&&e.status==='取消待审'&&(isHQ()||(isRegional()&&enrollmentInScope(e)))
// 班次结构（新建 / 改名 / 容量 / 删除）仅项目管理员可维护：总部运营或本大区区域培训老师（manager 仅可看）
const canManageProjectClasses=p=>!!p&&(isHQ()||(isRegional()&&projectAreaMatch(p,myRegion())))
// 批量分班沿用审批权限范围（含店长仅在所属审批项目内可操作，区域按大区收敛）
const canBatchAssignProject=p=>!!p&&canApproveProject(p)
const classCapOf=(p,cls)=>{
 const n=Math.floor(+((p?.classCaps||{})[cls]||0))
 return Number.isFinite(n)&&n>0?n:0
}
const classAssignedCount=(p,cls,excludeIds=[])=>{
 if(!p||!cls)return 0
 const ex=new Set(excludeIds||[])
 return db.enrollments.filter(e=>e.projId===p.id&&e.cls===cls&&e.status!=='已取消'&&!ex.has(e.id)).length
}
const classIsFull=(p,cls)=>{const cap=classCapOf(p,cls);return cap>0&&classAssignedCount(p,cls)>=cap}
const classOptionLabel=(p,cls,opt={})=>{
 const cnt=classAssignedCount(p,cls,opt.excludeIds||[]),cap=classCapOf(p,cls)
 const spec=cap?`已分 ${cnt} / ${cap} 人`:`已分 ${cnt} 人`
 return `${cls}（${spec}${cap>0&&cnt>=cap?' · 已满':''}）`
}
function normalizeClassCaps(classes,caps){
 const out={}
 for(const c of (classes||[])){
  const n=Math.floor(+((caps||{})[c]||0))
  if(Number.isFinite(n)&&n>0)out[c]=n
 }
 return out
}
const canBatchAssignEnrollment=(e,p)=>!!e&&!!p&&e.status==='已通过'&&!e.signed&&!e.grad&&enrollmentInScope(e)&&enrollmentAllowed(e,p,e.cls?'reassign':'assign')
function adminEnrollStatusText(e,p){
 if(!e||!p)return '等待审批人'
 if(e.grad)return '已结业'
 if(!projectOpen(p))return '项目已截止'
 if(e.status!=='已通过')return '等待审批人'
 if(!p.hasOffline)return '待完成各知识点测验'
 const hasCls=(p.classes||[]).length>0
 if(!p.classPub){
  const base=e.cls?`已预分班（${e.cls}）· 待开班`:`已通过 · ${hasCls?'待分班':'待建班/分班'}`
  return isHQ()?base:`${base} · 待总部开放班次与签到`
 }
 if(e.signed)return '已签到'
 if(!hasCls)return '当前 0 班次，请先新建班次'
 return e.cls?'待签到':'待分班'
}

function enrollProject(id){
 const p=db.projects.find(x=>x.id===id)
 if(!projectOpen(p)||!projectScopeMatch(p,db.person))return toast('项目未开放或不在本次覆盖范围')
 if(p.signup==='指派制')return toast('该项目为指派制，未获指派不可自助报名')
 if(db.enrollments.some(x=>x.projId===id&&x.person===db.person&&x.status!=='已取消'))return toast('已在报名或参训中')
 const used=personAttempts(id,db.person)
 if(p.maxSignupAttempts&&used>=p.maxSignupAttempts)return toast(`已达报名次数上限（${p.maxSignupAttempts} 次），无法再次报名`)
 const [name,pos,,city]=current()
 return commitWorkflow(()=>{
  db.enrollments.unshift({id:nextSeqId(db.enrollments,'EN-'),projId:id,person:db.person,name,pos,city,status:'待审批',cls:'',signed:false,score:null,grad:false,at:today(),actions:[]})
 },()=>{render(true);toast(p.maxSignupAttempts?`已提交报名（第 ${used+1}/${p.maxSignupAttempts} 次机会）`:'已提交报名')})
}
function syncProjectAssignments(p,notify=false){
 if(!p||p.signup!=='指派制'||p.status==='已结项')return []
 const created=[]
 projectScopePeople(p).forEach(idx=>{
  const existing=db.enrollments.find(e=>e.projId===p.id&&e.person===idx)
  if(existing){
   if(existing.status==='已取消')return
   if(['待审批'].includes(existing.status)&&projectOpen(p))existing.status='已通过'
   return
  }
  const [name,pos,,city]=people[idx]
  const rec={id:nextSeqId(db.enrollments,'EN-'),projId:p.id,person:idx,name,pos,city,status:'已通过',cls:'',signed:false,score:null,grad:false,at:today(),actions:[{action:'auto_assign',value:'按覆盖范围自动指派',actor:whoAmI(),person:db.person,at:new Date().toISOString()}]}
  db.enrollments.unshift(rec)
  created.push(rec)
  if(notify)db.notices.unshift({text:`项目指派 · 你已获指派参加「${p.name}」`,recipient:idx,page:'learn'})
 })
 return created
}
function enrollmentAllowed(e,p,action){
 if(!e||!p||e.grad)return false
 if(isManager()&&!enrollmentInScope(e))return false
 if(isRegional()&&!enrollmentInScope(e))return false
 if(isRegional()&&!projectScopeMatch(p,e.person))return false
 if(isRegional()&&!regionMatch(e.city||people[e.person]?.[3],myRegion()))return false
 if(action==='approveCancel'||action==='rejectCancel')return canApproveCancel(e,p)
 if(!projectOpen(p))return false
 const admin=canApproveProject(p)
 if(action==='ok')return admin&&['候补','待审批'].includes(e.status)
 if(action==='wait')return admin&&e.status==='待审批'
 if(e.status!=='已通过')return false
 if(action==='assign')return admin&&p.hasOffline&&!e.signed&&!e.cls
 if(action==='reassign')return admin&&p.hasOffline&&!e.signed&&!!e.cls
 if(action==='sign')return e.person===db.person&&p.hasOffline&&p.classPub&&p.signMode!=='线下点名录入'&&p.classes.includes(e.cls)&&!e.signed
 if(action==='adminSign')return admin&&p.hasOffline&&p.classPub&&p.classes.includes(e.cls)&&!e.signed
 if(action==='grade')return admin&&(p.hasOffline?e.signed&&p.classPub&&p.classes.includes(e.cls):
  p.kps.length>0&&p.kps.every(k=>db.attemptLog.some(a=>a.person===e.person&&a.at>=e.at&&a.kp===k&&a.passed&&!a.practice&&a.items.every(assetCurrent))))
 return false
}
function enrollmentButtons(e,p){
 const ok=a=>enrollmentAllowed(e,p,a)
 if(e.status==='取消待审'){
  return canApproveCancel(e,p)
   ?btn('approveEnroll','同意取消','check','danger slim',e.id+'-approveCancel')+btn('approveEnroll','驳回','','outline slim',e.id+'-rejectCancel')
   :tag('取消审批中','orange')
 }
 if(e.status==='已取消')return tag('已取消','gray')
 const cancelBtn=canRequestCancel(e,p)?btn('reqCancelEnroll',e.status==='候补'?'退出候补':'取消参训','','link subtle',e.id):''
 if(ok('ok'))return btn('approveEnroll',e.status==='候补'?'递补通过':'通过','check','primary slim',e.id+'-ok')+(ok('wait')?btn('approveEnroll','候补','','outline slim',e.id+'-wait'):'')+cancelBtn
 if(ok('assign'))return btn('assignClass','分班','','light slim',e.id)+cancelBtn
 if(ok('adminSign'))return row(btn('adminSignEnroll','标记已签到','check-square','light slim',e.id),ok('reassign')?btn('reassignClass','改派','','outline slim',e.id):'',cancelBtn)
 if(ok('reassign'))return btn('reassignClass','改派','','outline slim',e.id)+cancelBtn
 if(ok('grade'))return btn('gradeEnroll','录入成绩','','primary slim',e.id)+cancelBtn
 if(e.grad)return tag('已结业','teal')+(isHQ()?btn('revokeGrad','撤销结业','','link subtle',e.id):'')
 return tag(adminEnrollStatusText(e,p),'gray')+cancelBtn
}
function learnerEnrollment(e,p){
 const attempts=p.maxSignupAttempts?personAttempts(p.id,db.person):0
 const limitHit=p.maxSignupAttempts&&attempts>=p.maxSignupAttempts
 if(!e||e.status==='已取消'){
  if(p?.signup==='指派制'&&p.status!=='已结项')return tag(e?.status==='已取消'?'已取消':'未获指派','gray')
  if(!projectOpen(p)||!projectScopeMatch(p,db.person))return tag(e?.status==='已取消'?'已取消':'不在覆盖范围')
  if(limitHit)return tag(`已用完 ${p.maxSignupAttempts}/${p.maxSignupAttempts} 次报名`,'red')
  return btn('enrollProj',e?.status==='已取消'?'重新报名':'报名','plus','primary slim',p.id)
 }
 if(e.status==='候补'){
  return row(tag('候补 #'+waitlistPos(e),'orange'),canRequestCancel(e,p)?btn('reqCancelEnroll','退出候补','','outline slim',e.id):'')
 }
 if(e.status==='取消待审')return tag('取消待审','orange')
 const cancelBtn=canRequestCancel(e,p)?btn('reqCancelEnroll','申请取消','','outline slim',e.id):''
 if(enrollmentAllowed(e,p,'sign'))return row(btn('signInProj','本人签到','check','primary slim',e.id),cancelBtn)
 const offlineTag=p.hasOffline&&e.status==='已通过'&&!e.grad?(e.signed?tag('已签到','teal'):p.classPub?tag(e.cls?'待签到':'待分班','gray'):tag(e.cls?`已分班（${e.cls}）· 待开班通知`:'已通过 · 待分班','orange')):''
 if(e.status==='已通过'&&!e.grad&&projectOpen(p)&&e.person===db.person&&p.nodeConfig?.examEnabled!==false&&((p.paperQIds||[]).length||p.nodeConfig?.examEnabled))return row(offlineTag,btn('openProjExam','在线考试','file-check-2','primary slim',p.id+'|'+e.id),cancelBtn)
 const examPassedPending=e.status==='已通过'&&!e.grad&&e.examPassed?tag('考试已过 · 待补齐学习任务','orange'):''
 return row(tag(e.grad?'已结业':e.status,e.grad?'teal':'blue'),offlineTag,examPassedPending,cancelBtn)
}
function openCancelEnrollModal(id){
 const e=db.enrollments.find(x=>x.id===id),p=db.projects.find(x=>x.id===e?.projId)
 if(!canRequestCancel(e,p))return toast('当前状态或权限不支持取消参训')
 if(e.status==='候补'){
  return commitWorkflow(()=>{
   e.status='已取消';e.waitAt=''
   p.log.unshift(`${today()} ${e.name} 主动退出候补队列`)
  },()=>{render(true);toast('已退出候补队列')})
 }
 const mid='MID-'+String(1001+(+e.person||0))
 openModal('申请取消参训 · '+e.name,`<form data-f="submitCancelEnroll"><input type="hidden" name="id" value="${esc(e.id)}"><div class="summary" style="margin-bottom:10px"><b>${esc(e.name)}</b>（${esc(e.pos)} · ${mid}）<p style="margin:4px 0 0">项目：${esc(p.name)}${e.cls?' · 班次：'+esc(e.cls):''}</p></div>${field('取消原因 *（将流转至区域/总部老师审批，通过后自动递补候补第 1 位）',area('reason','','例如：门店值班冲突 / 临时出差 / 人员异动',3))}<div class="row spacing"><button class="danger">${ic('send',14)}提交取消审批</button>${btn('close','返回','','outline')}</div></form>`)
}
function submitCancelEnroll(f){
 const e=db.enrollments.find(x=>x.id===f.id),p=db.projects.find(x=>x.id===e?.projId)
 if(!canRequestCancel(e,p))return toast('无法提交取消申请')
 const reason=(f.reason||'').trim()
 if(!reason)return toast('请填写取消原因')
 return commitWorkflow(()=>{
  e.status='取消待审';e.cancelReason=reason;e.cancelBy=roles[whoAmI()][0];e.cancelAt=today()
  p.log.unshift(`${today()} ${e.cancelBy}发起 ${e.name} 取消参训申请：${reason}`)
  db.notices.unshift({text:`取消参训待审批 · ${e.name}（${p.name}）`,id:null,page:'projects'})
 },()=>{closeModal();render(true);toast('已提交取消审批，等待区域/总部老师确认')})
}
let projExamState=null
function projExamPassScore(p){return p?.nodeConfig?.passScore!=null?+p.nodeConfig.passScore:(db.cfg?.passScore??80)}
function projExamRetakeInfo(e,p){
 const rt=p?.nodeConfig?.retake
 if(rt==null)return {limited:false,blocked:false,fails:0,maxRetake:null}
 const maxRetake=Math.max(0,+rt||0),passScore=projExamPassScore(p)
 const fails=(e?.actions||[]).filter(a=>a.action==='online_exam'&&(a.passed===false||(a.passed==null&&+a.value<passScore))).length
 return {limited:true,blocked:fails>maxRetake,fails,maxRetake}
}
function questionPosMatch(q,person=db.person){
 const pos=people[person]?.[1]
 if(!pos||pos==='总部运营')return true
 if(Array.isArray(q.positions)&&q.positions.length)return q.positions.includes(pos)
 const known=linkedKps(q).map(kid=>db.kps.find(k=>k.id===kid)).filter(Boolean)
 if(!known.length)return true
 return known.some(k=>!k.positions?.length||k.positions.includes(pos))
}
function openProjectExamModal(projId,enrollId){
 const p=db.projects.find(x=>x.id===projId),e=db.enrollments.find(x=>x.id===enrollId)
 if(p&&p.nodeConfig?.examEnabled===false)return toast('该项目未开启在线考试')
 if(!p||!e||e.person!==db.person||e.status!=='已通过'||e.grad||!projectOpen(p)||!projectScopeMatch(p,db.person))return toast('当前项目状态或覆盖范围暂不支持在线考试')
 const rt=projExamRetakeInfo(e,p)
 if(rt.blocked)return toast(`已达本项目补考次数上限（允许补考 ${rt.maxRetake} 次），请联系培训管理员`)
 const paperIds=[...new Set(p.paperQIds||[])]
 let qs=[]
 if(paperIds.length){
  const allPaper=paperIds.map(qid=>db.diagQuestions.find(x=>x.id===qid)).filter(Boolean)
  qs=allPaper.filter(q=>assetCurrent(q)&&q.reviewStatus!=='pending'&&questionPosMatch(q,db.person))
  if(!qs.length){
   const baseValid=allPaper.filter(q=>assetCurrent(q)&&q.reviewStatus!=='pending')
   if(!baseValid.length)return toast(`配置试卷中的 ${paperIds.length} 道题尚未确认或已失效，请联系管理员确认`)
   return toast('当前试卷题目不适用于您的岗位，请联系培训管理员调整组卷')
  }
 }else{
  const seen=new Set()
  for(const kp of (p.kps||[])){
   for(const {q} of diagnosticItems(kp)){if(!seen.has(q.id)){seen.add(q.id);qs.push(q)}}
  }
 }
 if(!qs.length)return toast('该项目暂未配置有效考题，请联系总部补充')
 projExamState={projId,enrollId,person:db.person,startedAt:new Date().toISOString(),qs:structuredClone(qs)}
 openModal('项目在线考核 · '+p.name,`<form data-f="submitProjExam"><p class="muted" style="margin-top:0">共 ${qs.length} 题，及格线 ${projExamPassScore(p)} 分${rt.limited?`（允许补考 ${rt.maxRetake} 次）`:''}。提交后按项目及格线与参与测评知识点达标线核算成绩。</p>${qs.map((q,i)=>{
  const tp=typeof qTypeOf==='function'?qTypeOf(q):(Array.isArray(q.ans)?'multi':'single')
  const isMulti=tp==='multi'
  const tpBadge=typeof qTypeLabel==='function'&&tp!=='single'?tag(qTypeLabel(q),qTypeTagColor(q))+' ':(isMulti?tag('多选','purple')+' ':'')
  return `<div class="question" data-qtype="${esc(tp)}"><h4>${i+1}. ${tpBadge}${esc(q.q)}</h4>${q.opts.map((o,j)=>`<label class="choice"><input type="${isMulti?'checkbox':'radio'}" name="pe_${esc(q.id)}" value="${j}"><span>${esc(o)}</span></label>`).join('')}${isMulti?'<small class="muted" style="display:block;margin-top:4px">提示：本题为多选题，请选择全部正确选项</small>':''}<small class="muted">关联 ${esc(linkedKps(q)[0]||q.kp||(p.kps||[])[0]||'KP')} · KB-${q.kb}</small></div>`
 }).join('')}<button class="primary full spacing">提交答卷并计分</button></form>`,true)
}
function projectRequiredDrillIds(p){
 const nc=p?.nodeConfig||{}
 if((nc.drillIds||[]).length)return [...new Set(nc.drillIds)]
 return [...new Set((nc.modules||[]).flatMap(m=>m.nodes||[]).filter(n=>n.k==='drill'&&n.rel!=='无').flatMap(n=>n.drillIds||[]))]
}
function projectGradGates(p,e){
 const pr=e?projProgress(e):{readDocs:[],drills:[]}
 const readSet=new Set((pr.readDocs||[]).map(Number))
 const docs=[...new Set((p?.learnDocIds||[]).map(Number).filter(Boolean))]
 const unreadDocs=docs.filter(id=>!readSet.has(id)).map(id=>({id,title:doc(id)?.title||('KB-'+id)}))
 const drillIds=projectRequiredDrillIds(p)
 const drillSet=new Set(pr.drills||[])
 const undoneDrills=drillIds.filter(id=>!drillSet.has(id))
 const needSign=!!(p?.hasOffline&&p?.classPub)
 const unsigned=needSign&&!e?.signed
 return {unreadDocs,undoneDrills,needSign,unsigned,ok:!unreadDocs.length&&!undoneDrills.length&&!unsigned}
}
function projectGateTipText(g){
 const parts=[]
 if(g.unreadDocs.length)parts.push(`${g.unreadDocs.length} 篇必学资料未读（${g.unreadDocs.slice(0,2).map(d=>d.title.slice(0,10)).join('、')}）`)
 if(g.undoneDrills.length)parts.push(`${g.undoneDrills.length} 个必填情景演练未完成`)
 if(g.unsigned)parts.push('线下签到未完成')
 return parts.join('、')
}
function tryProjectAutoGrad(e,p){
 if(!e||!p||e.grad||e.status!=='已通过'||!e.examPassed)return false
 const g=projectGradGates(p,e)
 if(!g.ok)return false
 e.grad=true;e.gradAt=today()
 e.actions??=[]
 e.actions.push({action:'auto_grad',value:p.id,actor:whoAmI(),person:e.person,at:new Date().toISOString()})
 syncProjectGoal(p)
 return true
}
function submitProjectExam(f,fd){
 const st=projExamState
 if(!st||st.person!==db.person)return toast('考试会话已失效，请重新打开')
 const p=db.projects.find(x=>x.id===st.projId),e=db.enrollments.find(x=>x.id===st.enrollId)
 if(!p||!e||e.person!==st.person||e.status!=='已通过'||e.grad||!projectOpen(p)){
  projExamState=null;closeModal();render(true);return toast('项目或报名状态已变更（已截止、结项或取消），本次答卷不再计入，请重新进入')
 }
 if(projExamRetakeInfo(e,p).blocked){
  projExamState=null;closeModal();render(true);return toast('已达到本项目允许补考次数上限，无法继续交卷')
 }
 for(const q of st.qs){
  const live=db.diagQuestions.find(x=>x.id===q.id)
  if(!live||live.reviewStatus==='pending'||!assetCurrent(live)||!verCompatible(doc(live.kb),q.v)||JSON.stringify(q)!==JSON.stringify(live)){
   projExamState=null;closeModal();render(true);return toast('题目或知识依据已换版更新，本次答卷未提交，请重新开始考试')
  }
 }
 const results=[]
 for(const q of st.qs){
  const isMulti=typeof qTypeOf==='function'?qTypeOf(q)==='multi':Array.isArray(q.ans)
  const rawAns=isMulti?(fd?fd.getAll('pe_'+q.id):(Array.isArray(f['pe_'+q.id])?f['pe_'+q.id]:(f['pe_'+q.id]!=null&&f['pe_'+q.id]!==''?[f['pe_'+q.id]]:[]))):f['pe_'+q.id]
  const answered=typeof qIsAnswered==='function'?qIsAnswered(q,rawAns):q.opts.some((_,i)=>String(i)===String(rawAns))
  if(!answered)return toast('请完成全部题目后再提交')
  const ok=typeof isQAnswerCorrect==='function'?isQAnswerCorrect(q,rawAns):(+rawAns===q.ans)
  const storedAns=isMulti?[...new Set((Array.isArray(rawAns)?rawAns:String(rawAns).split(',')).map(x=>+x).filter(Number.isInteger))].sort((a,b)=>a-b):+rawAns
  results.push({q,ans:storedAns,ok})
 }
 const right=results.filter(r=>r.ok).length
 const score=Math.round(100*right/Math.max(1,results.length))
 const passScore=projExamPassScore(p)
 const overallPassed=score>=passScore
 let finalPassed=false,didAutoGrad=false
 return commitWorkflow(()=>{
  const groups=new Map()
  for(const r of results){
   const l=linkedKps(r.q),qkp=l[0]||r.q.kp||(p.kps||[])[0]||''
   if(!qkp)continue
   if(!groups.has(qkp))groups.set(qkp,[])
   groups.get(qkp).push({id:r.q.id,questionVersion:r.q.version||1,kb:r.q.kb,v:r.q.v,answer:r.ans,ok:r.ok})
  }
  const openNonPrac=db.remedials.filter(r=>!r.done&&r.person===st.person&&r.src!=='实操回炉')
  const ready=db.readiness[st.person]??={scores:{}}
  ready.takenAt=today()
  let kpAllPassed=true
  const ts=Date.now()
  for(const [kp,items] of groups){
   const count=items.filter(i=>i.ok).length
   const kpScore=Math.round(100*count/Math.max(1,items.length))
   const th=db.kps.find(k=>k.id===kp)?.passScore??passScore
   const kpPassed=kpScore>=th
   if(!kpPassed)kpAllPassed=false
   const attempt={id:'pe-'+p.id+'-'+ts+'/'+kp,person:st.person,kp,position:current()[1],startedAt:st.startedAt||today(),at:today(),items,tasks:openNonPrac.filter(r=>r.kp===kp).map(r=>r.id),score:kpScore,threshold:th,passed:kpPassed}
   db.attemptLog.push(attempt)
   ready.scores[kp]=Math.max(ready.scores[kp]||0,kpScore)
   recordMistakesRemedialsAndClose(st.person,kp,items,attempt,'错题专项','项目在线考核《'+p.name.slice(0,18)+'》')
  }
  finalPassed=overallPassed&&(groups.size>0?kpAllPassed:false)
  e.score=score
  e.examPassed=!!(e.examPassed||finalPassed)
  if(finalPassed)didAutoGrad=tryProjectAutoGrad(e,p)
  e.actions??=[]
  e.actions.push({action:'online_exam',value:String(score),passed:finalPassed,grad:e.grad,actor:whoAmI(),person:db.person,at:new Date().toISOString()})
 },()=>{
  projExamState=null;closeModal();render(true)
  if(finalPassed&&didAutoGrad)toast(`考核通过！得分 ${score} 分，已自动结业并同步核销补训`)
  else if(finalPassed)toast(`考试已通过 ${score} 分！尚有 ${projectGateTipText(projectGradGates(p,e))}，全部完成后自动结业`)
  else toast(`本次得分 ${score} 分（未达 ${passScore} 分或参与测评知识点未全部达标），错题已生成补训，请巩固后重考`)
 })
}
function revokeProjectGrad(id){
 if(!isHQ())return toast('仅总部运营可撤销结业')
 const e=db.enrollments.find(x=>x.id===id)
 if(!e||!e.grad)return toast('该报名记录当前不是已结业状态')
 const p=db.projects.find(x=>x.id===e.projId)
 return commitWorkflow(()=>{
  e.grad=false;e.score=null;e.examPassed=false;e.gradAt=''
  e.actions??=[]
  e.actions.push({action:'revokeGrad',value:'撤销结业',actor:whoAmI(),person:db.person,at:new Date().toISOString()})
  if(p){p.log??=[];p.log.unshift(`${today()} ${roles[whoAmI()][0]}撤销 ${e.name} 的结业状态`)}
 },()=>{render(true);toast(`已撤销 ${e.name} 的结业状态，可重新考核或录入成绩`)})
}
function enrollmentForm(id,action){
 const e=db.enrollments.find(x=>x.id===id),p=db.projects.find(x=>x.id===e?.projId)
 if(!enrollmentAllowed(e,p,action))return toast('当前报名状态或权限不支持此操作')
 const assign=action==='assign'
 const reassign=action==='reassign'
 const title=assign?'分班':reassign?'改派班次':'考核'
 if((assign||reassign)&&!(p.classes||[]).length){
  toast('当前项目 0 班次，请先新建班次后再分班')
  if(canManageProjectClasses(p)&&typeof manageClassesModal==='function')return manageClassesModal(p.id)
  return
 }
 if(reassign&&!(p.classes||[]).filter(c=>c!==e.cls).length){
  toast('当前没有其他可改派班次')
  if(canManageProjectClasses(p)&&typeof manageClassesModal==='function')return manageClassesModal(p.id)
  return
 }
 const options=list=>list.map(c=>`<option value="${esc(c)}" ${c!==e.cls&&classIsFull(p,c)?'disabled':''}>${esc(classOptionLabel(p,c))}</option>`).join('')
 const fullClasses=(p.classes||[]).filter(c=>c!==e.cls&&classIsFull(p,c))
 const fullHint=fullClasses.length&&(assign||reassign)?`<div class="warn" style="margin:10px 0 0;padding:8px 10px;font-size:12px">已满班次：${fullClasses.map(esc).join('、')}（提交将被拦截，请改选未满班次）</div>`:''
 const body=assign?field('选择班次',`<select name="value" required><option value="">请选择班次</option>${options(p.classes||[])}</select>`):reassign?field('改派到新班次 *',`<select name="value" required>${options((p.classes||[]).filter(c=>c!==e.cls))}</select>`):field('成绩（0–100 分）',`<input name="value" type="number" min="0" max="100" required>`)
 openModal(title+' · '+e.name,`<form data-f="enrollment"><input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="action" value="${esc(action)}">${body}${fullHint}<button class="primary full spacing">确认保存</button></form>`)
}
function syncProjectGoal(p){
 if(!p||!p.goal)return
 const ens=db.enrollments.filter(x=>x.projId===p.id&&x.status==='已通过')
 const grads=ens.filter(x=>x.grad).length
 if(!ens.length)return
 const est=Math.round(p.goal.base+(p.goal.target-p.goal.base)*(grads/ens.length))
 p.goal.current=p.goal.dir==='低'?Math.min(p.goal.current,est):Math.max(p.goal.current,est)
 if(p.trend?.after?.length)p.trend.after[p.trend.after.length-1]=p.goal.current
}
function enrollmentChange(id,action,value){
 const e=db.enrollments.find(x=>x.id===id),p=db.projects.find(x=>x.id===e?.projId)
 const effAction=action==='reassign'?'reassign':action
 if(action==='reassign'&&!enrollmentAllowed(e,p,'reassign'))return toast('仅未签到的已分班学员可改派班次')
 if(action!=='reassign'&&!enrollmentAllowed(e,p,action))return toast('请核对项目、审批人和报名状态，操作未执行')
 if(action==='rejectCancel'&&!projectOpen(p))return toast('项目已截止或未生效，取消申请不可恢复为待参训，请保持归档处理')
 if(action==='assign'&&(!value||!p.classes.includes(value)))return toast('请选择有效班次')
 if(action==='reassign'&&(!value||!p.classes.includes(value)||value===e.cls))return toast('请选择新的有效班次')
 if(action==='assign'||action==='reassign'){
  const cap=classCapOf(p,value)
  if(cap>0){
   const cnt=classAssignedCount(p,value)
   if(cnt>=cap)return toast(`班次「${value}」已满（已分 ${cnt} / 上限 ${cap} 人），无法分入，请选择其他班次`)
  }
 }
 if(action==='grade'&&(!/^\d{1,3}$/.test(value)||+value>100))return toast('请输入 0 至 100 的整数')
 let msg='报名记录已更新'
 return commitWorkflow(()=>{
  if(action==='ok'){
   const full=p.signup==='报名制'&&p.quota>0&&formalSeatCount(p.id)>=p.quota
   if(full){
    if(e.status!=='候补')e.waitAt=new Date().toISOString()
    e.status='候补'
    const pos=waitlistPos(e)
    p.log.unshift(`${today()} ${e.name} 审批通过但席位已满（上限 ${p.quota}），自动进入候补 #${pos}`)
    msg=`在训席位已达上限（${p.quota}），${e.name} 已进入候补队列第 ${pos} 位`
   }else{
    e.status='已通过';e.waitAt=''
    p.log.unshift(`${today()} ${roles[whoAmI()][0]}审批通过 ${e.name} 参训`)
    msg=`已通过 ${e.name} 报名`
   }
  }
  if(action==='wait'){e.status='候补';e.waitAt=new Date().toISOString();msg=`已将 ${e.name} 转入候补队列`}
  if(action==='approveCancel'){
   e.status='已取消';e.cls='';e.signed=false
   db.notices.unshift({text:`取消参训已通过 · ${p.name}`,recipient:e.person,page:'learn'})
   const next=projectOpen(p)?waitlistQueue(p.id)[0]:null
   if(next){
    next.status='已通过';next.waitAt=''
    p.log.unshift(`${today()} ${e.name} 取消通过，系统自动递补候补第 1 位 ${next.name} 为正式参训`)
    db.notices.unshift({text:`候补递补成功 · 你已自动进入「${p.name}」正式参训名单`,recipient:next.person,page:'learn'})
    msg=`已批准 ${e.name} 取消参训，系统自动递补候补第 1 位「${next.name}」进入正式名单`
   }else{
    p.log.unshift(`${today()} ${roles[whoAmI()][0]}批准 ${e.name} 取消参训${projectOpen(p)?'':'（项目已截止，仅归档不递补）'}`)
    msg=`已批准 ${e.name} 取消参训${projectOpen(p)?'':'（项目已截止，未触发候补递补）'}`
   }
  }
  if(action==='rejectCancel'){
   e.status='已通过';e.cancelReason='';e.cancelBy='';e.cancelAt=''
   p.log.unshift(`${today()} ${roles[whoAmI()][0]}驳回 ${e.name} 的取消申请，保留正式席位`)
   db.notices.unshift({text:`取消参训申请已驳回 · 请按原计划参加「${p.name}」`,recipient:e.person,page:'learn'})
   msg=`已驳回取消申请，保留 ${e.name} 正式参训席位`
  }
  if(action==='assign'){e.cls=value;msg=`已将 ${e.name} 分入「${value}」`;p.log??=[];p.log.unshift(`${today()} ${roles[whoAmI()][0]}将 ${e.name} 分入班次「${value}」`)}
  if(action==='reassign'){e.cls=value;msg=`已将 ${e.name} 改派至「${value}」`;p.log??=[];p.log.unshift(`${today()} ${roles[whoAmI()][0]}将 ${e.name} 改派至班次「${value}」`)}
  if(action==='sign')e.signed=true
  if(action==='adminSign'){
   e.signed=true
   p.log.unshift(`${today()} ${roles[whoAmI()][0]}线下点名标记 ${e.name} 已签到（${e.cls}）`)
   msg=`已为 ${e.name} 完成线下点名签到`
  }
  if(action==='grade'){
   const projPass=projExamPassScore(p)
   e.score=+value;e.grad=e.score>=projPass;e.gradAt=e.grad?today():''
   const pKps=[...new Set((p.kps||[]).filter(Boolean))]
   if(pKps.length){
    const items=(p.paperQIds||[]).map(qid=>db.diagQuestions.find(q=>q.id===qid)).filter(Boolean).map(q=>({id:q.id,questionVersion:q.version||1,kb:q.kb,v:q.v,answer:null,ok:e.grad}))
    const ready=db.readiness[e.person]??={scores:{}}
    ready.takenAt=today()
    const ts=Date.now()
    pKps.forEach(kid=>{
     db.attemptLog.push({id:'pg-'+p.id+'-'+e.id+'-'+ts+'-'+kid,person:e.person,kp:kid,position:e.pos||people[e.person]?.[1]||'',source:'proj_grade',projId:p.id,startedAt:today(),at:today(),items,tasks:[],score:e.score,threshold:projPass,passed:e.grad})
     ready.scores[kid]=Math.max(ready.scores[kid]||0,e.score)
    })
   }
   if(e.grad)syncProjectGoal(p)
  }
  if(action==='sign'||action==='adminSign'){if(tryProjectAutoGrad(e,p))msg+='，项目学习考核已全部达标自动结业'}
  e.actions??=[]
  e.actions.push({action,value,actor:whoAmI(),person:db.person,at:new Date().toISOString()})
 },()=>{closeModal();render(true);toast(msg)})
}
function batchAdminSign(projId=''){
 const list=db.enrollments.filter(e=>{
  if(projId&&e.projId!==projId)return false
  const p=db.projects.find(x=>x.id===e.projId)
  return enrollmentInScope(e)&&personInScope(e.person)&&enrollmentAllowed(e,p,'adminSign')
 })
 if(!list.length)return toast('当前没有待点名签到的已分班学员')
 return commitWorkflow(()=>{
  const touchedProjs=new Set()
  list.forEach(e=>{
   e.signed=true
   e.actions??=[]
   e.actions.push({action:'adminSign',value:'batch',actor:whoAmI(),person:db.person,at:new Date().toISOString()})
   touchedProjs.add(e.projId)
  })
  touchedProjs.forEach(pid=>{
   const p=db.projects.find(x=>x.id===pid)
   const names=list.filter(x=>x.projId===pid).map(x=>x.name)
   if(p)p.log.unshift(`${today()} ${roles[whoAmI()][0]}批量点名签到 ${names.length} 人：${names.join('、')}`)
  })
 },()=>{render(true);toast(`已完成 ${list.length} 人批量线下点名签到`)})
}

function openProjectClasses(projId){
 if(!isHQ())return toast('仅总部运营可开放班次与签到')
 const p=db.projects.find(x=>x.id===projId)
 if(!p)return toast('该项目未配置线下班次')
 if(p.status==='已结项')return toast('项目已结项，无法再开放班次')
 if(!p.hasOffline)return toast('该项目未配置线下班次')
 if(!(p.classes||[]).length){
  toast('当前项目 0 班次，请先新建至少 1 个线下班次后再一键开班')
  if(typeof manageClassesModal==='function')return manageClassesModal(p.id)
  return
 }
 if(p.classPub)return toast('班次已开放，无需重复操作')
 return commitWorkflow(()=>{
  p.classPub=true
  p.log??=[];p.log.unshift(`${today()} 总部开放班次与签到（${p.classes.join('、')}）`)
  db.enrollments.filter(e=>e.projId===p.id&&e.status==='已通过'&&!e.grad).forEach(e=>{
   db.notices.unshift({text:e.cls&&p.classes.includes(e.cls)?`线下班次已开放：你已分入【${e.cls}】，请按时参与签到`:'线下班次已开放，请关注后续分班安排',recipient:e.person,page:'learn'})
  })
 },()=>{render(true);toast('已开放班次与签到，并通知已通过学员')})
}

function syncProjectAssignmentRoster(projId){
 if(!isHQ())return toast('仅总部运营可按范围同步指派名单')
 const p=db.projects.find(x=>x.id===projId)
 if(!p)return toast('未找到学习项目')
 if(p.signup!=='指派制')return toast('仅指派制项目支持按范围同步名单')
 let created=[]
 return commitWorkflow(()=>{
  created=syncProjectAssignments(p,true)
  p.log??=[];p.log.unshift(`${today()} 按覆盖范围同步指派名单，补派 ${created.length} 人`)
 },()=>{render(true);toast(created.length?`已按范围补派 ${created.length} 名学员`:'覆盖范围内学员均已获指派，无需补派')})
}

function remTargets(r,id){
 if(r.src==='实操回炉')return db.classes.filter(c=>c.practice&&!c.retired&&linkedKps(c).includes(r.kp)).map(c=>({id:c.id,k:c.k,v:c.v}))
 const errors=(db.mistakes[r.person]||[]).filter(m=>!m.fixed&&m.kp===r.kp)
 return db.diagQuestions.filter(q=>q.reviewStatus!=='pending'&&linkedKps(q).includes(r.kp)&&(id?q.id===id:r.src!=='错题专项'||!errors.length||errors.some(m=>m.qid===q.id)))
  .map(({id,kb,v})=>({id,kb,v}))
}
function closeRemedials(attempt,practice=false){
 const closedIds=[]
 for(const r of db.remedials){
  if(r.done||r.person!==attempt.person||r.kp!==attempt.kp||!attempt.tasks.includes(r.id)||!attempt.passed)continue
  if(practice){
   if(r.src!=='实操回炉'||!r.targets.length)continue
   const covered=r.targets.every(t=>attempt.items.some(i=>i.id===t.id&&i.v===t.v&&i.kb===t.kb&&i.k===t.k&&i.ok))
   if(covered){
    Object.assign(r,{done:true,doneAt:today(),evidence:attempt.id})
    if(typeof syncRemedialTaskDone==='function')syncRemedialTaskDone(r.id,attempt.id)
    closedIds.push(r.id)
   }
   continue
  }
  if(r.src==='实操回炉'||r.src==='情景陪练'||!r.targets||!r.targets.length)continue
  const resolvedTargets=[]
  for(const t of r.targets){
   const liveQ=db.diagQuestions.find(x=>x.id===t.id)
   if(!liveQ||!questionFor(liveQ,r.kp,attempt.person))continue
   resolvedTargets.push({id:liveQ.id,kb:liveQ.kb,v:liveQ.v})
  }
  const covered=resolvedTargets.length
   ?resolvedTargets.every(vt=>attempt.items.some(i=>i.id===vt.id&&i.v===vt.v&&i.kb===vt.kb&&i.ok))
   :attempt.items.some(i=>i.ok)
  if(covered){
   Object.assign(r,{done:true,doneAt:today(),evidence:attempt.id})
   if(typeof syncRemedialTaskDone==='function')syncRemedialTaskDone(r.id,attempt.id)
   closedIds.push(r.id)
  }
 }
 return closedIds
}
function practiceTasks(c){
 return db.remedials.filter(r=>!r.done&&r.person===db.person&&r.src==='实操回炉'&&
  r.targets.some(t=>t.id===c.id&&t.k===c.k&&t.v===c.v)).map(r=>r.id)
}
function recordPractice(c){
 for(const kp of linkedKps(c)){
  const a={id:crypto.randomUUID(),person:db.person,kp,at:today(),passed:true,practice:true,
   items:[{id:c.id,k:c.k,v:c.v,ok:true}],tasks:student(c).exercise.tasks||[]}
  db.attemptLog.push(a)
  closeRemedials(a,true)
 }
}
function questionFor(q,kp,person=db.person){
 return q.reviewStatus!=='pending'&&assetCurrent(q)&&personAllows(doc(q.kb),person)&&linkedKps(q).includes(kp)&&
  db.kps.some(k=>k.id===kp&&(people[person][1]==='总部运营'||k.positions.includes(people[person][1])))
}
function diagnosticItems(filter,opt={}){
 const person=opt&&opt.targetPerson!=null?+opt.targetPerson:db.person
 const preferKb=+(opt?.kbId||0)
 const pending=db.remedials.filter(r=>r.person===person&&!r.done&&r.src!=='实操回炉')
 const collect=kpOnly=>{
  const list=[]
  for(const q of db.diagQuestions){
   const choices=(kpOnly?[kpOnly]:linkedKps(q)).filter(k=>questionFor(q,k,person))
   if(!choices.length)continue
   const assigned=pending.find(r=>choices.includes(r.kp)&&r.targets.some(t=>t.id===q.id))
   const error=db.mistakes[person]?.find(m=>!m.fixed&&m.qid===q.id&&choices.includes(m.kp))
   const kp=assigned?.kp||error?.kp||choices[0]
   const priority=(preferKb&&q.kb===preferKb)?-1:assigned?0:error?1:2
   list.push({q:structuredClone(q),kp,priority})
  }
  return list.sort((a,b)=>a.priority-b.priority)
 }
 let primary=collect(filter)
 const strictMode=!!(opt&&(opt.source==='signoff_quiz'||opt.strictKp===true))
 if(preferKb){
  // strictMode 且指定 filter 时，同文档题必须严格归属 filter KP，严禁混入其他 KP 题目；无 filter 时才回退同文档题
  const docDirect=collect(strictMode&&filter?filter:'').filter(x=>x.q.kb===preferKb)
  if(strictMode&&!filter){
   primary=docDirect
  }else if(docDirect.length){
   const seen0=new Set(docDirect.map(x=>x.q.id))
   primary=[...docDirect,...primary.filter(x=>!seen0.has(x.q.id))]
  }
 }
 if(opt&&opt.miniCount){
  const cap=+opt.miniCount||3
  const picked=primary.slice(0,cap)
  if(!strictMode&&picked.length<cap&&filter){
   const seen=new Set(picked.map(x=>x.q.id))
   for(const item of collect('')){
    if(picked.length>=cap)break
    if(!seen.has(item.q.id)){seen.add(item.q.id);picked.push(item)}
   }
  }
  return picked
 }
 return primary.slice(0,filter?primary.length:db.cfg.diagCount||5)
}
function recordMistakesRemedialsAndClose(person,kp,items,attempt,src,reasonHead){
 const errors=db.mistakes[person]??(db.mistakes[person]=[])
 const wrongItems=[]
 for(const item of items){
  const m=errors.find(x=>x.qid===item.id&&x.kp===kp&&!x.fixed)
  if(item.ok){if(m&&attempt.passed)Object.assign(m,{fixed:true,evidence:attempt.id});continue}
  const wrong={qid:item.id,kp,kb:item.kb,v:item.v,wrong:item.answer,at:today(),fixed:false}
  if(m)Object.assign(m,wrong)
  else errors.unshift(wrong)
  wrongItems.push(item)
 }
 if(wrongItems.length){
  const existingRem=db.remedials.find(r=>!r.done&&r.person===person&&r.kp===kp&&r.src!=='实操回炉'&&r.src!=='情景陪练')
  if(existingRem){
   existingRem.targets=existingRem.targets||[]
   const tIds=new Set(existingRem.targets.map(t=>t.id))
   wrongItems.forEach(wi=>{if(!tIds.has(wi.id))existingRem.targets.push({id:wi.id,kb:wi.kb,v:wi.v})})
   if(typeof syncRemedialTask==='function')syncRemedialTask(existingRem)
  }else{
   const remId=nextSeqId(db.remedials,'RM-')
   const due=typeof addDays==='function'?addDays(today(),3):today()
   const rem={
    id:remId,person,kp,
    src:src||'错题专项',
    reason:`${reasonHead||'测验'}答错 ${wrongItems.length} 题，需复测核销`,
    due,done:false,doneAt:'',
    targets:wrongItems.map(wi=>({id:wi.id,kb:wi.kb,v:wi.v}))
   }
   db.remedials.unshift(rem)
   if(typeof syncRemedialTask==='function')syncRemedialTask(rem)
  }
 }
 return closeRemedials(attempt)
}
function submitDiag(f,fd){
 const d=diagnostic
 if(!d||d.actor!==whoAmI()||(!d.isProxy&&d.person!==db.person)||!people[d.person])return toast('请重新开始测验')
 const person=d.person
 const results=new Map()
 const flatResults=[]
 for(const {q,kp} of d.items){
  const live=db.diagQuestions.find(x=>x.id===q.id)
  if(!live||!questionFor(live,kp,person)||JSON.stringify(q)!==JSON.stringify(live)){
   diagnostic=null;closeModal();return toast('题目或依据已变更，请重新开始测验')
  }
  const isMulti=typeof qTypeOf==='function'&&qTypeOf(q)==='multi'
  const rawAns=isMulti?(fd?fd.getAll('dq_'+q.id):(Array.isArray(f['dq_'+q.id])?f['dq_'+q.id]:(f['dq_'+q.id]!=null&&f['dq_'+q.id]!==''?[f['dq_'+q.id]]:[]))):f['dq_'+q.id]
  const answered=typeof qIsAnswered==='function'?qIsAnswered(q,rawAns):q.opts.some((_,i)=>String(i)===String(rawAns))
  if(!answered)return toast('请完成全部题目后再提交')
  const ok=typeof isQAnswerCorrect==='function'?isQAnswerCorrect(q,rawAns):(+rawAns===q.ans)
  const storedAns=isMulti?[...new Set((Array.isArray(rawAns)?rawAns:String(rawAns).split(',')).map(x=>+x).filter(Number.isInteger))].sort((a,b)=>a-b):+rawAns
  if(!results.has(kp))results.set(kp,[])
  results.get(kp).push({id:q.id,questionVersion:q.version||1,kb:q.kb,v:q.v,answer:storedAns,ok})
  flatResults.push({q,kp,answer:storedAns,ok})
 }
 let right=0
 let allGroupsPassed=true
 const kpSummaries=[]
 const closedRemIds=[]
 const remSrc=d.source==='signoff_quiz'?'随堂小测补训':d.source==='coach_proxy'?'入店辅导补训':'错题专项'
 const reasonHead=d.source==='signoff_quiz'?`必签随堂小测（${d.signId||''}）`:d.source==='coach_proxy'?'入店辅导现场摸底':'测验'
 return commitWorkflow(()=>{
  const ready=db.readiness[person]??={scores:{}}
  ready.takenAt=today()
  for(const [kp,items] of results){
   const count=items.filter(i=>i.ok).length
   right+=count
   const score=100*count/items.length
   const kpObj=db.kps.find(k=>k.id===kp)
   const threshold=kpObj?.passScore??db.cfg.passScore??80
   const passed=score>=threshold
   if(!passed)allGroupsPassed=false
   const attempt={id:d.id+'/'+kp,person,kp,position:people[person][1],startedAt:d.startedAt,at:today(),items,tasks:d.tasks,score,threshold,passed,source:d.source||'diag',...(d.caseId?{caseId:d.caseId}:{})}
   db.attemptLog.push(attempt)
   ready.scores[kp]=Math.round(score)
   const closed=recordMistakesRemedialsAndClose(person,kp,items,attempt,remSrc,reasonHead)||[]
   closedRemIds.push(...closed)
   kpSummaries.push({kp,name:kpObj?.name||kp,score:Math.round(score),threshold,passed})
  }
  const totalQ=Math.max(1,d.items.length)
  const totalPct=Math.round(100*right/totalQ)
  if(d.source==='signoff_quiz'&&d.signId){
   const log=(db.signLogs||[]).find(l=>l.signId===d.signId&&+l.person===+person)
   if(log){
    log.quizPassed=!!(log.quizPassed||allGroupsPassed)
    log.quizScore=totalPct
    log.quizAt=today()
   }
  }
  if(d.source==='coach_proxy'&&d.caseId){
   const sc=(db.storeCases||[]).find(x=>x.id===d.caseId)
   if(sc){
    sc.proxyDiagLogs=sc.proxyDiagLogs||[]
    sc.proxyDiagLogs.unshift({at:today(),person,name:people[person][0],score:totalPct,right,total:d.items.length,by:whoAmI(),caseId:d.caseId})
   }
  }
 },()=>{
  const src=d.source,total=d.items.length,stay=!!d.stayOnPage||src==='coach_proxy'||src==='signoff_quiz'||src==='doc_quiz'
  const scorePct=Math.round(100*right/Math.max(1,total))
  diagnostic=null
  if(src==='coach_proxy'){
   closeModal();render(true)
   return toast(`现场代测完成：${people[person][0]} 答对 ${right}/${total} 题（${scorePct} 分），已即时刷新本店诊断行`)
  }
  if(stay)render(true)
  else nav('learn',{},true)
  const wrongCnt=total-right
  const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
  const title=src==='signoff_quiz'?'必签随堂小测结果与解析':src==='doc_quiz'?'随堂快测结果与解析':'测评结果与复盘'
  const kpChipsHtml=kpSummaries.map(ks=>tag(`${fl?ks.name:ks.kp} ${ks.score}分 · ${ks.passed?'已达标':'未达标('+ks.threshold+')'}`,ks.passed?'teal':'orange')).join('')
  const closedRemHtml=closedRemIds.length?tag(`本次核销补训 ${closedRemIds.length} 项 ✓`,'teal'):''
  openModal(title,`
   <div class="${wrongCnt?'warn':'summary'}" style="margin-top:0">
    <div class="between wrap" style="gap:8px"><b>本次得分：${scorePct} 分（答对 ${right} / ${total} 题）</b><div class="row wrap" style="gap:6px">${closedRemHtml}${tag(wrongCnt?`${wrongCnt} 题已入错题本并生成补训`:'全部达标 ✓',wrongCnt?'orange':'teal')}</div></div>
    ${kpChipsHtml?`<div class="row wrap" style="gap:6px;margin-top:8px">${kpChipsHtml}</div>`:''}
    <p style="margin:6px 0 0;font-size:12.5px">${wrongCnt?'答错题目已自动沉淀至「错题本」并生成定向补训待办，你可以直接进入错题本巩固，或留在当前页继续学习。':'你已准确掌握本次核心口径与合规红线，对应知识点掌握度已实时刷新！'}</p>
   </div>
   ${flatResults.map((r,i)=>{
    const refDoc=doc(r.q.kb)
    const fmtAns=(q,a)=>Array.isArray(a)?a.map(x=>q.opts[x]).filter(Boolean).join('；'):(q.opts[a]||'')
    const kpLbl=fl&&(typeof kpDisplayName==='function')?kpDisplayName(r.kp):r.kp
    return `<div class="subcard" style="margin-top:8px;border-color:${r.ok?'#b9ebdf':'#f5c2c2'};background:${r.ok?'#f4fdfb':'#fff8f8'}"><div class="between wrap" style="gap:6px"><b>${i+1}. ${tag(kpLbl,'purple')} ${typeof qTypeLabel==='function'?tag(qTypeLabel(r.q),qTypeTagColor(r.q))+' ':''}${esc(r.q.q)}</b>${tag(r.ok?'答对 ✓':'答错 ✕',r.ok?'teal':'red')}</div><p style="margin:6px 0 2px;font-size:12.5px">你的选择：${esc(fmtAns(r.q,r.answer))} ${r.ok?'':`<br><b>正确做法：${esc(fmtAns(r.q,r.q.ans))}</b>`}</p><p class="muted" style="margin:2px 0 0;font-size:12px">解析：${esc(r.q.why)}</p>${refDoc?.redline?`<div class="redline-box" style="margin:6px 0 0;padding:6px 10px;font-size:12px"><b>红线：</b>${esc(refDoc.redline)}</div>`:''}</div>`
   }).join('')}
   <div class="row wrap spacing" style="justify-content:flex-end;margin-bottom:0">${wrongCnt?btn('openMistakes','去错题本巩固','book-open','outline',''):''}${btn('close','留在当前页','check','primary')}</div>
  `,true)
  return toast(src==='signoff_quiz'?`随堂小测完成，答对 ${right}/${total} 题${wrongCnt?'，错题已入错题本并生成补训':'，全部达标'}`:src==='doc_quiz'?`随堂快测完成，答对 ${right}/${total} 题`:`测验完成，答对 ${right}/${total} 题${closedRemIds.length?`，核销补训 ${closedRemIds.length} 项`:''}，已刷新就绪度`)
 })
}
function openLearningPoint(id){
 const k=db.kps.find(k=>k.id===id&&(current()[1]==='总部运营'||k.positions.includes(current()[1])))
 if(!k)return toast('该知识点不适用于当前学员')
 const a=kpAssets(id)
 const links=[
  ...a.docs.filter(x=>personAllows(x,db.person)).map(x=>btn('doc',x.title,'book-open','outline',x.id)),
  ...a.cls.filter(canStudy).map(x=>btn('course',x.title,'award','outline',x.id)),
  ...a.drills.filter(availableCase).map(x=>btn('startCoach',x.title,'messages-square','outline',x.id))]
 if(diagnosticItems(id).length)links.push(btn('openDiag','本点诊断测','gauge','primary',id))
 openModal(id+' · '+k.name,links.length?row(...links):'暂无适用的学习资料')
}
function pendingRemedials(){
 const tasks=db.remedials.filter(r=>r.person===db.person&&!r.done)
 if(!tasks.length)return ''
 return section('我的补训任务',tasks.map(r=>{
  const c=mine().find(c=>c.practice&&practiceTasks(c).includes(r.id))
  const hasDiag=diagnosticItems(r.kp).length>0
  const dr=r.src==='情景陪练'?(db.drills||[]).find(d=>(typeof availableCase==='function'?availableCase(d):d.published!==false)&&(d.kps||[]).includes(r.kp)):null
  const action=r.src==='实操回炉'?(c?btn('course','进入实操课','','primary',c.id):(hasDiag?btn('openDiag','定向复测','','primary',r.kp):'等待实操课')):r.src==='情景陪练'?(dr?btn('startCoach','去情景陪练','messages-square','primary',dr.id):btn('goCoachKp','去情景陪练','messages-square','primary',r.kp)):btn('openDiag','定向复测','','primary',r.kp)
  const warn=typeof dueWarnTag==='function'?dueWarnTag(r.due,r.done):''
  return `<div class="record"><div><div class="row"><b>${esc(r.kp+' · '+r.src)}</b>${warn}</div><p>${esc(r.reason)} · ${esc(r.due)} 截止</p></div>${action}</div>`
 }).join(''))
}

function reviewAssets(a){
 const courses=db.classes.filter(c=>!c.retired&&c.k===a.id&&!assetCurrent(c))
 const questions=db.diagQuestions.filter(q=>q.kb===a.id&&!assetCurrent(q))
 const drills=db.drills.filter(d=>d.k===a.id&&!assetCurrent(d))
 return {courses,questions,drills,pending:courses.length+questions.length+drills.length}
}
function reviewTaskForAsset(docId,taskType,targetId){
 if(typeof ensureTaskStore!=='function')return null
 const tasks=ensureTaskStore()
 return tasks.find(t=>t.objectType==='doc'&&String(t.objectId)===String(docId)&&t.type===taskType&&String(t.targetId)===String(targetId)&&isTaskOpen(t))||null
}
function reviewOwnerOf(a,task=null){
 if(task)return {assignee:task.assignee||'总部运营',assigneeRole:task.assigneeRole||'hq',task}
 if(a?.reviewAssignee||a?.reviewAssigneeRole){
  const r=a.reviewAssigneeRole||'hq'
  return {assignee:a.reviewAssignee||roles[r]?.[0]||'总部运营',assigneeRole:r,task:null}
 }
 if(a&&scopeOf(a)==='tech')return {assignee:roles.tech?.[0]||'技术专员',assigneeRole:'tech',task:null}
 if(a&&scopeOf(a)==='support')return {assignee:roles.support?.[0]||'客服专员',assigneeRole:'support',task:null}
 const dr=a?.folder&&typeof dirRuleOf==='function'?dirRuleOf(a.folder):null
 return {assignee:dr?.owner||'总部运营',assigneeRole:'hq',task:null}
}
function canHandleReviewAsset(a,task=null){
 if(!valid(a))return false
 const own=reviewOwnerOf(a,task)
 const targetRole=own.assigneeRole||'hq'
 if(whoAmI()!==targetRole)return false
 // 显式分派给该角色执行换版复核时，只要可读该知识即授予该资产复核执行权，杜绝分派死锁
 if(a.reviewAssigneeRole===targetRole||(task&&task.assigneeRole===targetRole))return canRead(a)
 return canEdit(a)
}
function canReviewOrEdit(a){
 return !!a&&(canEdit(a)||canHandleReviewAsset(a,null))
}
function openAssignReviewModal(docId){
 const a=doc(docId)
 if(!a||(!canEdit(a)&&!isHQ()))return toast('无权分派该知识的换版复核任务')
 const own=reviewOwnerOf(a,null)
 // 仅展示具备复核执行权且可读该知识的角色（排除无题库/课程维护权限的店长与区域角色，杜绝分派死锁）
 const candidates=['hq','tech','support'].filter(k=>roles[k]&&(k==='hq'?canActorReadDoc(a,'hq'):canActorReadDoc(a,k)))
 const safeList=candidates.length?candidates:[whoAmI()]
 openModal('分派换版复核责任人 · KB-'+a.id,`<form data-f="assignReviewSave">
  <input type="hidden" name="docId" value="${a.id}">
  <div class="summary" style="margin-bottom:10px"><b>${esc(a.title)}（v${esc(a.v)}）</b><p style="margin:4px 0 0">分派后将同步更新任务中心所有关联复核任务（课程/题目/演练）的责任人；仅被分派角色可执行复核处理，总部运营始终保留重新指派与兜底权限。</p></div>
  ${field('责任角色 *',`<select name="assigneeRole">${safeList.map(k=>`<option value="${k}" ${own.assigneeRole===k?'selected':''}>${esc(roles[k][0])}（${esc(roles[k][4])}）</option>`).join('')}</select>`)}
  ${field('责任人姓名（选填，留空按角色名）',input('assignee',own.assignee||'','例如：张教练 / 技术复核组'))}
  <div class="row spacing"><button class="primary">确认分派</button>${btn('close','取消','','outline')}</div>
 </form>`)
}
function saveReviewAssign(f){
 const a=doc(f.docId)
 if(!a||(!canEdit(a)&&!isHQ()))return toast('无权分派该知识的换版复核任务')
 const roleKey=['hq','tech','support'].includes(f.assigneeRole)?f.assigneeRole:'hq'
 const assignee=(f.assignee||'').trim()||roles[roleKey]?.[0]||'总部运营'
 const run=()=>{
  a.reviewAssignee=assignee
  a.reviewAssigneeRole=roleKey
  if(typeof syncDocReviewTasksAssignee==='function')syncDocReviewTasksAssignee(a.id,assignee,roleKey)
  recordNotice(`换版复核已分派给 ${assignee}：KB-${a.id} ${a.title}`,a.id,'ticket')
 }
 if(typeof runTaskMutation==='function')return runTaskMutation(run,()=>{closeModal();render(true);toast(`已将 KB-${a.id} 换版复核分派给 ${assignee}`)})
 run();save();closeModal();render(true);toast(`已将 KB-${a.id} 换版复核分派给 ${assignee}`)
}
function reviewActions(a){
 if(!valid(a))return tag('请先恢复有效依据','orange')
 if(!canEdit(a)&&!canHandleReviewAsset(a,null))return tag('无权复核','gray')
 const {courses,questions,drills,pending}=reviewAssets(a)
 if(!pending){
  const own=reviewOwnerOf(a,null)
  return canHandleReviewAsset(a,null)?btn('clearReviewFlag','确认一致','check','outline slim',a.id):tag(`待 ${own.assignee} 确认一致`,'gray')
 }
 const parts=[]
 courses.forEach(c=>{
  const t=reviewTaskForAsset(a.id,'review_course',c.id)
  const own=reviewOwnerOf(a,t)
  parts.push(canHandleReviewAsset(a,t)?btn('renewCourse','复核课程 '+c.id,'refresh-cw','light slim',c.id):tag(`课程 ${c.id} · 派给 ${own.assignee}`,'gray'))
 })
 questions.forEach(q=>{
  const t=reviewTaskForAsset(a.id,'review_question',q.id)
  const own=reviewOwnerOf(a,t)
  parts.push(canHandleReviewAsset(a,t)?btn('editDiagQ','复核 '+q.id,'pencil-line','light slim',(q.kp||'')+':'+q.id):tag(`${q.id} · 派给 ${own.assignee}`,'gray'))
 })
 drills.forEach(d=>{
  const t=reviewTaskForAsset(a.id,'review_drill',d.id)
  const own=reviewOwnerOf(a,t)
  parts.push(canHandleReviewAsset(a,t)?btn('editDrillModal','复核 '+d.id,'pencil-line','light slim',(d.kps?.[0]||'')+':'+d.id):tag(`${d.id} · 派给 ${own.assignee}`,'gray'))
 })
 return parts.join('')
}
function reviewedSource(id){
 const option=($('.modal select[name=kb]')||$('#drillEditorForm select[name=kb]')||$('select[name=kb]'))?.selectedOptions[0],a=doc(id)
 return valid(a)&&canReviewOrEdit(a)&&option?.value===String(id)&&option.dataset.version===a.v
}
