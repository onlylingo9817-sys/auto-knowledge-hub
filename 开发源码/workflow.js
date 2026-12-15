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
function enrollProject(id){
 const p=db.projects.find(x=>x.id===id)
 if(!projectOpen(p)||!p.positions.includes(current()[1]))return toast('项目已截止或岗位不匹配')
 if(db.enrollments.some(x=>x.projId===id&&x.person===db.person))return toast('已经报名')
 const [name,pos,,city]=current()
 return commitWorkflow(()=>{
  db.enrollments.unshift({id:'EN-'+String(db.enrollments.length+1).padStart(2,'0'),projId:id,person:db.person,name,pos,city,status:'待审批',cls:'',signed:false,score:null,grad:false,at:today()})
 },()=>{render(true);toast('已提交报名')})
}
function enrollmentAllowed(e,p,action){
 if(!e||!projectOpen(p)||e.grad)return false
 const admin=isHQ()||isManager()&&p.approver==='门店店长'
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
 if(ok('ok'))return btn('approveEnroll',e.status==='候补'?'递补通过':'通过','check','primary slim',e.id+'-ok')+(ok('wait')?btn('approveEnroll','候补','','outline slim',e.id+'-wait'):'')
 if(ok('assign'))return btn('assignClass','分班','','light slim',e.id)
 if(ok('grade'))return btn('gradeEnroll','录入成绩','','primary slim',e.id)
 if(e.grad)return tag('已结业','teal')
 return tag(!projectOpen(p)?'项目已截止':e.status==='已通过'?(p.hasOffline?'待本人签到':'待完成各知识点测验'):'等待审批人','gray')
}
function learnerEnrollment(e,p){
 if(!e)return projectOpen(p)&&p.positions.includes(current()[1])?btn('enrollProj','报名','plus','primary slim',p.id):tag('暂不可报名')
 if(enrollmentAllowed(e,p,'sign'))return btn('signInProj','本人签到','check','primary slim',e.id)
 return tag(e.grad?'已结业':e.signed?'已签到':e.status)
}
function enrollmentForm(id,action){
 const e=db.enrollments.find(x=>x.id===id),p=db.projects.find(x=>x.id===e?.projId)
 if(!enrollmentAllowed(e,p,action))return toast('当前报名状态或权限不支持此操作')
 const assign=action==='assign'
 openModal((assign?'分班':'考核')+' · '+e.name,`<form data-f="enrollment"><input type="hidden" name="id" value="${esc(id)}"><input type="hidden" name="action" value="${action}">${field(assign?'选择班次':'成绩（0–100 分）',assign?select('value',['',...p.classes],''):'<input name="value" type="number" min="0" max="100" required>')}<button class="primary">确认保存</button></form>`)
}
function enrollmentChange(id,action,value){
 const e=db.enrollments.find(x=>x.id===id),p=db.projects.find(x=>x.id===e?.projId)
 if(!enrollmentAllowed(e,p,action))return toast('请核对项目、审批人和报名状态，操作未执行')
 if(action==='assign'&&(!value||!p.classes.includes(value)))return toast('请选择有效班次')
 if(action==='grade'&&(!/^\d{1,3}$/.test(value)||+value>100))return toast('请输入 0 至 100 的整数')
 return commitWorkflow(()=>{
  if(action==='ok')e.status='已通过'
  if(action==='wait')e.status='候补'
  if(action==='assign')e.cls=value
  if(action==='sign')e.signed=true
  if(action==='grade'){e.score=+value;e.grad=e.score>=(db.cfg.passScore??80)}
  e.actions??=[]
  e.actions.push({action,value,actor:whoAmI(),person:db.person,at:new Date().toISOString()})
 },()=>{closeModal();render(true);toast('报名记录已更新')})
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
   ready.scores[kp]=Math.floor(score)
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
  return `<div class="record"><div>${esc(r.kp+' · '+r.src)}<p>${esc(r.reason)} · ${esc(r.due)} 截止</p></div>${action}</div>`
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
