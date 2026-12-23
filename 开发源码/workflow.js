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
 if(db.customTrainTypes){
  for(const [name,def] of Object.entries(db.customTrainTypes)){
   TYPE_DEF[name]=def
   if(!TRAIN_TYPES.includes(name))TRAIN_TYPES.push(name)
  }
 }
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

const projectOpen=p=>p?.status==='进行中'&&(!p.due||p.due>=today())
const formalSeatCount=projId=>db.enrollments.filter(x=>x.projId===projId&&['已通过','取消待审'].includes(x.status)).length
const waitlistQueue=projId=>db.enrollments.filter(x=>x.projId===projId&&x.status==='候补').sort((a,b)=>String(a.waitAt||a.at||'').localeCompare(String(b.waitAt||b.at||'')))
const waitlistPos=e=>e?.status==='候补'?waitlistQueue(e.projId).findIndex(x=>x.id===e.id)+1:0
const personAttempts=(projId,personIdx)=>db.enrollments.filter(x=>x.projId===projId&&x.person===personIdx).length
const canApproveProject=p=>!!p&&(isHQ()||isRegional()||(isManager()&&p.approver==='门店店长'))
const canRequestCancel=(e,p)=>!!e&&projectOpen(p)&&!e.grad&&['已通过','候补'].includes(e.status)&&(e.person===db.person||isManager()||isRegional()||isHQ())
const canApproveCancel=(e,p)=>!!e&&e.status==='取消待审'&&(isHQ()||isRegional())

function enrollProject(id){
 const p=db.projects.find(x=>x.id===id)
 if(!projectOpen(p)||!p.positions.includes(current()[1]))return toast('项目已截止或岗位不匹配')
 if(db.enrollments.some(x=>x.projId===id&&x.person===db.person&&x.status!=='已取消'))return toast('已在报名或参训中')
 const used=personAttempts(id,db.person)
 if(p.maxSignupAttempts&&used>=p.maxSignupAttempts)return toast(`已达报名次数上限（${p.maxSignupAttempts} 次），无法再次报名`)
 const [name,pos,,city]=current()
 return commitWorkflow(()=>{
  db.enrollments.unshift({id:'EN-'+String(db.enrollments.length+1).padStart(2,'0'),projId:id,person:db.person,name,pos,city,status:'待审批',cls:'',signed:false,score:null,grad:false,at:today()})
 },()=>{render(true);toast(p.maxSignupAttempts?`已提交报名（第 ${used+1}/${p.maxSignupAttempts} 次机会）`:'已提交报名')})
}
function enrollmentAllowed(e,p,action){
 if(!e||!p||e.grad)return false
 if(action==='approveCancel'||action==='rejectCancel')return canApproveCancel(e,p)
 if(!projectOpen(p))return false
 const admin=canApproveProject(p)
 if(action==='ok')return admin&&['候补','待审批'].includes(e.status)
 if(action==='wait')return admin&&e.status==='待审批'
 if(e.status!=='已通过')return false
 if(action==='assign')return admin&&p.hasOffline&&p.classPub&&!e.signed&&!e.cls
 if(action==='sign')return e.person===db.person&&p.hasOffline&&p.classPub&&p.classes.includes(e.cls)&&!e.signed
 if(action==='grade')return admin&&(p.hasOffline?e.signed&&p.classes.includes(e.cls):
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
 if(ok('grade'))return btn('gradeEnroll','录入成绩','','primary slim',e.id)+cancelBtn
 if(e.grad)return tag('已结业','teal')
 return tag(!projectOpen(p)?'项目已截止':e.status==='已通过'?(p.hasOffline?'待本人签到':'待完成各知识点测验'):'等待审批人','gray')+cancelBtn
}
function learnerEnrollment(e,p){
 const attempts=p.maxSignupAttempts?personAttempts(p.id,db.person):0
 const limitHit=p.maxSignupAttempts&&attempts>=p.maxSignupAttempts
 if(!e||e.status==='已取消'){
  if(!projectOpen(p)||!p.positions.includes(current()[1]))return tag(e?.status==='已取消'?'已取消':'暂不可报名')
  if(limitHit)return tag(`已用完 ${p.maxSignupAttempts}/${p.maxSignupAttempts} 次报名`,'red')
  return btn('enrollProj',e?.status==='已取消'?'重新报名':'报名','plus','primary slim',p.id)
 }
 if(e.status==='候补'){
  return row(tag('候补 #'+waitlistPos(e),'orange'),canRequestCancel(e,p)?btn('reqCancelEnroll','退出候补','','outline slim',e.id):'')
 }
 if(e.status==='取消待审')return tag('取消待审','orange')
 const cancelBtn=canRequestCancel(e,p)?btn('reqCancelEnroll','申请取消','','outline slim',e.id):''
 if(enrollmentAllowed(e,p,'sign'))return row(btn('signInProj','本人签到','check','primary slim',e.id),cancelBtn)
 if(!p.hasOffline&&e.status==='已通过'&&!e.grad&&projectOpen(p)&&e.person===db.person&&((p.paperQIds||[]).length||(p.kps||[]).length))return row(btn('openProjExam','在线考试','file-check-2','primary slim',p.id+'|'+e.id),cancelBtn)
 return row(tag(e.grad?'已结业':e.signed?'已签到':e.status),cancelBtn)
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
function openProjectExamModal(projId,enrollId){
 const p=db.projects.find(x=>x.id===projId),e=db.enrollments.find(x=>x.id===enrollId)
 if(!p||!e||e.person!==db.person||e.status!=='已通过'||e.grad||!projectOpen(p))return toast('当前项目状态暂不支持在线考试')
 let qs=(p.paperQIds||[]).map(qid=>db.diagQuestions.find(x=>x.id===qid)).filter(q=>q&&assetCurrent(q))
 if(!qs.length){
  const seen=new Set()
  for(const kp of (p.kps||[])){
   for(const {q} of diagnosticItems(kp)){if(!seen.has(q.id)){seen.add(q.id);qs.push(q)}}
  }
 }
 if(!qs.length)return toast('该项目暂未配置有效考题，请联系总部补充')
 projExamState={projId,enrollId,person:db.person,qs:structuredClone(qs)}
 openModal('项目在线考核 · '+p.name,`<form data-f="submitProjExam"><p class="muted" style="margin-top:0">共 ${qs.length} 题，及格线 ${db.cfg?.passScore??80} 分。提交后自动计入项目成绩与岗位就绪度。</p>${qs.map((q,i)=>`<div class="question"><h4>${i+1}. ${esc(q.q)}</h4>${q.opts.map((o,j)=>`<label class="choice"><input type="radio" name="pe_${esc(q.id)}" value="${j}"><span>${esc(o)}</span></label>`).join('')}<small class="muted">关联 ${esc(q.kp||(p.kps||[])[0]||'KP')} · KB-${q.kb}</small></div>`).join('')}<button class="primary full spacing">提交答卷并计分</button></form>`,true)
}
function submitProjectExam(f){
 const st=projExamState
 if(!st||st.person!==db.person)return toast('考试会话已失效，请重新打开')
 const p=db.projects.find(x=>x.id===st.projId),e=db.enrollments.find(x=>x.id===st.enrollId)
 if(!p||!e)return toast('项目或报名记录不存在')
 const results=[]
 for(const q of st.qs){
  const ans=f['pe_'+q.id]
  if(!q.opts.some((_,i)=>String(i)===ans))return toast('请完成全部题目后再提交')
  results.push({q,ans:+ans,ok:+ans===q.ans})
 }
 const right=results.filter(r=>r.ok).length
 const score=Math.round(100*right/Math.max(1,results.length))
 const passScore=db.cfg?.passScore??80
 const passed=score>=passScore
 return commitWorkflow(()=>{
  const errors=db.mistakes[st.person]??=[]
  const ready=db.readiness[st.person]??={scores:{}}
  ready.takenAt=today()
  const targetKps=(p.kps&&p.kps.length)?p.kps:[...new Set(results.map(r=>r.q.kp).filter(Boolean))]
  for(const kp of targetKps){
   const kpItems=results.filter(r=>linkedKps(r.q).includes(kp))
   const list=kpItems.length?kpItems:results
   const kpScore=Math.round(100*list.filter(r=>r.ok).length/Math.max(1,list.length))
   const th=db.kps.find(k=>k.id===kp)?.passScore??passScore
   const kpPassed=kpScore>=th
   const attempt={id:'pe-'+p.id+'-'+Date.now()+'/'+kp,person:st.person,kp,position:current()[1],startedAt:today(),at:today(),items:list.map(r=>({id:r.q.id,questionVersion:r.q.version||1,kb:r.q.kb,v:r.q.v,answer:r.ans,ok:r.ok})),tasks:[],score:kpScore,threshold:th,passed:kpPassed}
   db.attemptLog.push(attempt)
   ready.scores[kp]=Math.max(ready.scores[kp]||0,kpScore)
   for(const r of list){
    const m=errors.find(x=>x.qid===r.q.id&&x.kp===kp&&!x.fixed)
    if(r.ok){if(m&&kpPassed)Object.assign(m,{fixed:true,evidence:attempt.id});continue}
    const wrong={qid:r.q.id,kp,kb:r.q.kb,v:r.q.v,wrong:r.ans,at:today(),fixed:false}
    if(m)Object.assign(m,wrong)
    else errors.unshift(wrong)
   }
  }
  e.score=score
  if(passed){e.grad=true;syncProjectGoal(p)}
  e.actions??=[]
  e.actions.push({action:'online_exam',value:String(score),actor:whoAmI(),person:db.person,at:new Date().toISOString()})
 },()=>{
  projExamState=null;closeModal();render(true)
  toast(passed?`考核通过！得分 ${score} 分，已自动结业并更新就绪度`:`本次得分 ${score} 分（未达 ${passScore} 分），请查看错题本后重考`)
 })
}
function enrollmentForm(id,action){
 const e=db.enrollments.find(x=>x.id===id),p=db.projects.find(x=>x.id===e?.projId)
 if(!enrollmentAllowed(e,p,action))return toast('当前报名状态或权限不支持此操作')
 const assign=action==='assign'
 openModal((assign?'分班':'考核')+' · '+e.name,`<form data-f="enrollment"><input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="action" value="${action}">${field(assign?'选择班次':'成绩（0–100 分）',assign?select('value',['',...p.classes],''):'<input name="value" type="number" min="0" max="100" required>')}<button class="primary">确认保存</button></form>`)
}
function syncProjectGoal(p){
 if(!p||!p.goal)return
 const ens=db.enrollments.filter(x=>x.projId===p.id&&x.status!=='已取消')
 const grads=ens.filter(x=>x.grad).length
 if(!ens.length)return
 const est=Math.round(p.goal.base+(p.goal.target-p.goal.base)*(grads/ens.length))
 p.goal.current=p.goal.dir==='低'?Math.min(p.goal.current,est):Math.max(p.goal.current,est)
 if(p.trend?.after?.length)p.trend.after[p.trend.after.length-1]=p.goal.current
}
function enrollmentChange(id,action,value){
 const e=db.enrollments.find(x=>x.id===id),p=db.projects.find(x=>x.id===e?.projId)
 if(!enrollmentAllowed(e,p,action))return toast('请核对项目、审批人和报名状态，操作未执行')
 if(action==='assign'&&(!value||!p.classes.includes(value)))return toast('请选择有效班次')
 if(action==='grade'&&(!/^\d{1,3}$/.test(value)||+value>100))return toast('请输入 0 至 100 的整数')
 let msg='报名记录已更新'
 return commitWorkflow(()=>{
  if(action==='ok'){
   const full=p.signup==='报名制'&&p.quota>0&&formalSeatCount(p.id)>=p.quota
   if(full){
    e.status='候补';e.waitAt=new Date().toISOString()
    const pos=waitlistPos(e)
    p.log.unshift(`${today()} ${e.name} 审批通过但名额已满（${p.quota}/${p.quota}），自动进入候补 #${pos}`)
    msg=`名额已满（${p.quota}/${p.quota}），${e.name} 已自动进入候补队列第 ${pos} 位`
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
   const next=waitlistQueue(p.id)[0]
   if(next){
    next.status='已通过';next.waitAt=''
    p.log.unshift(`${today()} ${e.name} 取消通过，系统自动递补候补第 1 位 ${next.name} 为正式参训`)
    db.notices.unshift({text:`候补递补成功 · 你已自动进入「${p.name}」正式参训名单`,recipient:next.person,page:'learn'})
    msg=`已批准 ${e.name} 取消参训，系统自动递补候补第 1 位「${next.name}」进入正式名单`
   }else{
    p.log.unshift(`${today()} ${roles[whoAmI()][0]}批准 ${e.name} 取消参训`)
    msg=`已批准 ${e.name} 取消参训`
   }
  }
  if(action==='rejectCancel'){
   e.status='已通过';e.cancelReason='';e.cancelBy='';e.cancelAt=''
   p.log.unshift(`${today()} ${roles[whoAmI()][0]}驳回 ${e.name} 的取消申请，保留正式席位`)
   db.notices.unshift({text:`取消参训申请已驳回 · 请按原计划参加「${p.name}」`,recipient:e.person,page:'learn'})
   msg=`已驳回取消申请，保留 ${e.name} 正式参训席位`
  }
  if(action==='assign')e.cls=value
  if(action==='sign')e.signed=true
  if(action==='grade'){e.score=+value;e.grad=e.score>=(db.cfg.passScore??80);if(e.grad)syncProjectGoal(p)}
  e.actions??=[]
  e.actions.push({action,value,actor:whoAmI(),person:db.person,at:new Date().toISOString()})
 },()=>{closeModal();render(true);toast(msg)})
}

function remTargets(r,id){
 if(r.src==='实操回炉')return db.classes.filter(c=>c.practice&&!c.retired&&linkedKps(c).includes(r.kp)).map(c=>({id:c.id,k:c.k,v:c.v}))
 const errors=(db.mistakes[r.person]||[]).filter(m=>!m.fixed&&m.kp===r.kp)
 return db.diagQuestions.filter(q=>linkedKps(q).includes(r.kp)&&(id?q.id===id:r.src!=='错题专项'||!errors.length||errors.some(m=>m.qid===q.id)))
  .map(({id,kb,v})=>({id,kb,v}))
}
function closeRemedials(attempt,practice=false){
 for(const r of db.remedials){
  if(r.done||r.person!==attempt.person||r.kp!==attempt.kp||!attempt.tasks.includes(r.id)||!attempt.passed)continue
  if(practice!==(r.src==='实操回炉')||!r.targets.length)continue
  const covered=r.targets.every(t=>attempt.items.some(i=>i.id===t.id&&i.v===t.v&&i.kb===t.kb&&i.k===t.k&&i.ok))
  if(covered)Object.assign(r,{done:true,doneAt:today(),evidence:attempt.id})
 }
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
 return assetCurrent(q)&&personAllows(doc(q.kb),person)&&linkedKps(q).includes(kp)&&
  db.kps.some(k=>k.id===kp&&(people[person][1]==='总部运营'||k.positions.includes(people[person][1])))
}
function diagnosticItems(filter){
 const pending=db.remedials.filter(r=>r.person===db.person&&!r.done&&r.src!=='实操回炉')
 const result=[]
 for(const q of db.diagQuestions){
  const choices=(filter?[filter]:linkedKps(q)).filter(k=>questionFor(q,k))
  if(!choices.length)continue
  const assigned=pending.find(r=>choices.includes(r.kp)&&r.targets.some(t=>t.id===q.id))
  const error=db.mistakes[db.person]?.find(m=>!m.fixed&&m.qid===q.id&&choices.includes(m.kp))
  const kp=assigned?.kp||error?.kp||choices[0]
  result.push({q:structuredClone(q),kp,priority:assigned?0:error?1:2})
 }
 return result.sort((a,b)=>a.priority-b.priority).slice(0,filter?result.length:db.cfg.diagCount||5)
}
function submitDiag(f){
 const d=diagnostic
 if(!d||d.person!==db.person||d.actor!==whoAmI())return toast('请重新开始诊断')
 const results=new Map()
 for(const {q,kp} of d.items){
  const live=db.diagQuestions.find(x=>x.id===q.id)
  if(!live||!questionFor(live,kp)||JSON.stringify(q)!==JSON.stringify(live))return toast('题目或依据已变更，请重新开始诊断')
  const answer=f['dq_'+q.id]
  if(!q.opts.some((_,i)=>String(i)===answer))return toast('请完成全部题目后再提交')
  if(!results.has(kp))results.set(kp,[])
  results.get(kp).push({id:q.id,questionVersion:q.version||1,kb:q.kb,v:q.v,answer:+answer,ok:+answer===q.ans})
 }
 const person=d.person
 let right=0
 return commitWorkflow(()=>{
  const errors=db.mistakes[person]??=[]
  const ready=db.readiness[person]??={scores:{}}
  ready.takenAt=today()
  for(const [kp,items] of results){
   const count=items.filter(i=>i.ok).length
   right+=count
   const score=100*count/items.length
   const threshold=db.kps.find(k=>k.id===kp).passScore??db.cfg.passScore??80
   const attempt={id:d.id+'/'+kp,person,kp,position:current()[1],startedAt:d.startedAt,at:today(),items,tasks:d.tasks,score,threshold,passed:score>=threshold}
   db.attemptLog.push(attempt)
   const old=ready.scores[kp]
   ready.scores[kp]=old!=null&&items.length<3?Math.round(old*0.4+score*0.6):Math.floor(score)
   for(const item of items){
    const m=errors.find(x=>x.qid===item.id&&x.kp===kp&&!x.fixed)
    if(item.ok){if(m&&attempt.passed)Object.assign(m,{fixed:true,evidence:attempt.id});continue}
    const wrong={qid:item.id,kp,kb:item.kb,v:item.v,wrong:item.answer,at:today(),fixed:false}
    if(m)Object.assign(m,wrong)
    else errors.unshift(wrong)
   }
   closeRemedials(attempt)
  }
 },()=>{
  diagnostic=null;closeModal();nav('learn',{},true)
  toast(`诊断完成，答对 ${right}/${d.items.length} 题，已刷新就绪度`)
 })
}
function openLearningPoint(id){
 const k=db.kps.find(k=>k.id===id&&k.positions.includes(current()[1]))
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
  const action=r.src==='实操回炉'?(c?btn('course','进入实操课','','primary',c.id):'等待实操课'):btn('openDiag','定向复测','','primary',r.kp)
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
function reviewActions(a){
 if(!valid(a)||!canEdit(a))return tag('请先恢复有效依据','orange')
 const {courses,questions,drills,pending}=reviewAssets(a)
 if(!pending)return btn('clearReviewFlag','确认一致','check','outline slim',a.id)
 return [
  ...courses.map(c=>btn('renewCourse','复核课程 '+c.id,'refresh-cw','light slim',c.id)),
  ...questions.map(q=>btn('editDiagQ','复核 '+q.id,'pencil-line','light slim',(q.kp||'')+':'+q.id)),
  ...drills.map(d=>btn('editDrillModal','复核 '+d.id,'pencil-line','light slim',(d.kps?.[0]||'')+':'+d.id))
 ].join('')
}
function reviewedSource(id){
 const option=$('.modal select[name=kb]')?.selectedOptions[0],a=doc(id)
 return valid(a)&&canEdit(a)&&option?.value===String(id)&&option.dataset.version===a.v
}
