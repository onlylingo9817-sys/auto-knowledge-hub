/* ========== P0: 变更事件与任务流转引擎 (task_engine.js) ========== */

function ensureTaskStore(){
 db.changeEvents||=[]
 if(!Array.isArray(db.tasks)){
  const legacyServices=db.tasks?.services
  if(Array.isArray(legacyServices)&&!db.serviceLogs?.length)db.serviceLogs=[...legacyServices]
  db.tasks=[]
 }
 db.serviceLogs||=[]
 if(!Array.isArray(db.taskRules)||!db.taskRules.length)db.taskRules=structuredClone(DEFAULT_TASK_RULES)
 return db.tasks
}

function addDays(baseDate,days){
 const ms=Date.parse(baseDate||today())
 if(Number.isNaN(ms))return today()
 return new Date(ms+(+days||0)*864e5).toISOString().slice(0,10)
}

function resolveTaskAssignee(assigneeRule,event,target){
 if(event?.payload?.assignee||event?.payload?.assigneeRole){
  const r=event.payload.assigneeRole||'hq'
  return {assignee:event.payload.assignee||roles[r]?.[0]||'总部运营',assigneeRole:r}
 }
 if(assigneeRule==='hq_owner')return {assignee:'总部运营',assigneeRole:'hq'}
 if(assigneeRule==='vehicle_owner')return {assignee:'产品营销负责人',assigneeRole:'hq'}
 if(assigneeRule==='dir_owner'){
  const folder=target?.folder||event?.payload?.folder||''
  const dr=typeof dirRuleOf==='function'&&folder?dirRuleOf(folder):null
  return {assignee:dr?.owner||'总部运营',assigneeRole:'hq'}
 }
 if(assigneeRule==='train_owner'){
  const a=event?.objectType==='doc'?doc(event.objectId):null
  if(a?.reviewAssignee||a?.reviewAssigneeRole){
   const r=a.reviewAssigneeRole||'hq'
   return {assignee:a.reviewAssignee||roles[r]?.[0]||'培训运营负责人',assigneeRole:r}
  }
  if(a&&scopeOf(a)==='tech')return {assignee:roles.tech?.[0]||'技术专员',assigneeRole:'tech'}
  if(a&&scopeOf(a)==='support')return {assignee:roles.support?.[0]||'客服专员',assigneeRole:'support'}
  const folder=a?.folder||event?.payload?.folder||''
  const dr=typeof dirRuleOf==='function'&&folder?dirRuleOf(folder):null
  return {assignee:dr?.owner||'培训运营负责人',assigneeRole:'hq'}
 }
 if(assigneeRule==='store_manager')return {assignee:'门店店长',assigneeRole:'manager'}
 if(assigneeRule==='role_actor'){
  const r=event?.actor||'hq'
  return {assignee:roles[r]?.[0]||'总部运营',assigneeRole:r}
 }
 return {assignee:'总部运营',assigneeRole:'hq'}
}

function computeImpact(event){
 const impact={docs:[],kps:[],courses:[],questions:[],drills:[],signoffs:[],cards:[],vehicles:[],projects:[],summary:''}
 if(!event)return impact
 const {objectType,objectId,payload={}}=event
 if(objectType==='vehicle'){
  const model=String(objectId||'')
  const docs=(db.docs||[]).filter(a=>!a.archived&&!a.recalled&&(a.m===model||(a.cars||[]).includes(model)))
  impact.docs=docs.map(a=>({id:a.id,title:a.title,folder:a.folder,v:a.v}))
  const kpIds=new Set()
  docs.forEach(a=>(a.kps||[]).forEach(k=>kpIds.add(k)))
  ;(db.kps||[]).filter(k=>(k.cars||[]).includes(model)).forEach(k=>kpIds.add(k.id))
  impact.kps=[...kpIds]
  impact.courses=(db.classes||[]).filter(c=>docs.some(a=>a.id===c.k)||impact.kps.includes(c.kp)).map(c=>({id:c.id,title:c.title}))
  impact.signoffs=(db.signoffs||[]).filter(s=>docs.some(a=>a.id===s.kbId)).map(s=>({id:s.id,title:s.title}))
  impact.cards=docs.filter(a=>a.released&&a.released.status==='published').map(a=>({id:a.id,title:a.released.title||a.title}))
  impact.summary=`关联知识 ${impact.docs.length} 篇、知识点 ${impact.kps.length} 个、课程 ${impact.courses.length} 门、必签 ${impact.signoffs.length} 项、对外卡 ${impact.cards.length} 张`
 }else if(objectType==='vehicle_template'){
  const tplId=String(objectId||'')
  const vehs=(db.vehicles||[]).filter(v=>v.templateId===tplId)
  impact.vehicles=vehs.map(v=>({id:v.name||v.id,model:v.name||v.id,name:v.name||v.id,templateVersion:v.templateVersion||1}))
  impact.summary=`关联车型 ${impact.vehicles.length} 款`
 }else if(objectType==='doc'){
  const a=doc(objectId)
  if(a){
   impact.docs=[{id:a.id,title:a.title,folder:a.folder,v:a.v}]
   impact.kps=[...(a.kps||[])]
   impact.courses=(db.classes||[]).filter(c=>c.k===a.id&&!c.retired).map(c=>({id:c.id,title:c.title}))
   impact.questions=(db.diagQuestions||[]).filter(q=>q.kb==a.id).map(q=>({id:q.id,title:q.q}))
   impact.drills=(db.drills||[]).filter(d=>d.k==a.id).map(d=>({id:d.id,title:d.title}))
   impact.vehicles=(db.vehicles||[]).filter(v=>a.m===v.name||(a.cars||[]).includes(v.name)).map(v=>({id:v.id||v.name,model:v.name}))
   impact.signoffs=(db.signoffs||[]).filter(s=>s.kbId===a.id).map(s=>({id:s.id,title:s.title}))
   impact.cards=a.released?.status==='published'?[{id:a.id,title:a.released.title||a.title}]:[]
   impact.projects=(typeof projectRefsForDoc==='function'?projectRefsForDoc(a.id):[]).map(p=>({id:p.id,title:p.name,status:p.status}))
  }
  impact.summary=`影响课程 ${impact.courses.length} 门、题目 ${impact.questions.length} 道、演练 ${impact.drills.length} 个、必签 ${impact.signoffs.length} 项、对外卡 ${impact.cards.length} 张、学习项目 ${impact.projects.length} 个`
 }else if(objectType==='dir'){
  const dirId=String(objectId||'')
  const grp=typeof catalogTree==='function'?catalogTree().find(g=>g.id===dirId):null
  const folderIds=new Set(grp?(grp.children||[]).map(c=>c.id):[dirId])
  const docs=(db.docs||[]).filter(a=>!a.archived&&folderIds.has(a.folder))
  const reviews=(db.review||[]).filter(a=>folderIds.has(a.folder))
  const docIds=new Set(docs.map(a=>a.id))
  impact.docs=docs.map(a=>({id:a.id,title:a.title,folder:a.folder,v:a.v}))
  impact.courses=(db.classes||[]).filter(c=>!c.retired&&docIds.has(c.k)).map(c=>({id:c.id,title:c.title}))
  impact.drills=(db.drills||[]).filter(d=>docIds.has(d.k)).map(d=>({id:d.id,title:d.title}))
  impact.signoffs=(db.signoffs||[]).filter(s=>docIds.has(s.kbId)).map(s=>({id:s.id,title:s.title}))
  const dCnt=payload.docCount??docs.length
  const rCnt=payload.reviewCount??reviews.length
  impact.summary=payload.summary||`影响已发布文档 ${dCnt} 篇、草稿/待审 ${rCnt} 条、课程 ${impact.courses.length} 门、演练 ${impact.drills.length} 场`
 }else if(objectType==='ticket'){
  impact.summary=payload.summary||'一线反馈/盲区待闭环'
 }
 return impact
}

function makeTaskId(){
 ensureTaskStore()
 const seq=(db.next||140)+1
 db.next=seq
 return 'TSK-'+String(seq).padStart(3,'0')
}

function createTaskRecord(spec){
 const tasks=ensureTaskStore()
 const dedup=tasks.find(t=>
  ['open','in_progress','overdue'].includes(t.status)&&
  t.ruleId&&spec.ruleId&&t.ruleId===spec.ruleId&&
  String(t.objectId||'')===String(spec.objectId||'')&&
  String(t.targetId||'')===String(spec.targetId||'')
 )
 if(dedup){
  dedup.updatedAt=today()
  if(spec.detail&&!dedup.detail.includes(spec.detail))dedup.detail=spec.detail
  if(spec.dueAt&&spec.dueAt<dedup.dueAt)dedup.dueAt=spec.dueAt
  return {task:dedup,reused:true}
 }
 const t={
  id:makeTaskId(),
  type:spec.type||'general',
  ruleId:spec.ruleId||'manual',
  eventId:spec.eventId||'',
  title:spec.title||'待办任务',
  detail:spec.detail||'',
  objectType:spec.objectType||'',
  objectId:spec.objectId||'',
  targetId:spec.targetId||'',
  priority:spec.priority||'medium',
  assignee:spec.assignee||'总部运营',
  assigneeRole:spec.assigneeRole||'hq',
  creator:spec.creator||roles[whoAmI()]?.[0]||'总部运营',
  creatorRole:spec.creatorRole||whoAmI(),
  status:'open',
  dueAt:spec.dueAt||addDays(today(),3),
  createdAt:today(),
  updatedAt:today(),
  closedAt:'',
  evidence:'',
  dismissReason:'',
  nudges:0,
  lastNudgeAt:''
 }
 tasks.unshift(t)
 return {task:t,reused:false}
}

function applyTaskRules(event,impact){
 const tasks=ensureTaskStore()
 const rules=(db.taskRules||[]).filter(r=>r.enabled!==false&&r.trigger===event.action)
 const created=[]
 for(const r of rules){
  if(r.minLevel==='major'&&event.level==='minor')continue
  if(r.whenStatus&&event.payload?.toStatus!==r.whenStatus)continue
  const dueAt=addDays(today(),event.payload?.dueDays||r.dueDays||3)
  const baseAssignee=resolveTaskAssignee(r.assigneeRule,event,null)
  if(r.perImpactDoc){
   if(impact.docs.length){
    impact.docs.forEach(d=>{
     const who=resolveTaskAssignee(r.assigneeRule,event,d)
     const res=createTaskRecord({
      type:r.taskType,ruleId:r.id,eventId:event.id,
      title:`${r.titlePrefix||'同步更新'}：${d.title}`,
      detail:`来源变更：${event.summary||event.action}（车型/对象：${event.objectId}）。请核对文档 KB-${d.id}（v${d.v}）口径并完成修订。`,
      objectType:'doc',objectId:d.id,targetId:String(event.objectId||''),
      priority:r.priority||'medium',assignee:who.assignee,assigneeRole:who.assigneeRole,
      creator:event.actorName,creatorRole:event.actor,dueAt
     })
     if(!res.reused)created.push(res.task)
    })
   }
   continue
  }
  if(r.perImpactVehicle){
   if(impact.vehicles.length){
    impact.vehicles.forEach(v=>{
     const vName=v.name||v.id||''
     const res=createTaskRecord({
      type:r.taskType,ruleId:r.id,eventId:event.id,
      title:`${r.titlePrefix||'模板升级补齐'}：${vName}`,
      detail:`${event.summary||'车型模板已升级'}。请按新模板补齐「${vName}」缺失字段并核验就绪度。`,
      objectType:'vehicle',objectId:vName,targetId:String(event.objectId||''),
      priority:r.priority||'medium',assignee:baseAssignee.assignee,assigneeRole:baseAssignee.assigneeRole,
      creator:event.actorName,creatorRole:event.actor,dueAt
     })
     if(!res.reused)created.push(res.task)
    })
   }
   continue
  }
  if(r.perImpactCourse){
   if(impact.courses.length){
    impact.courses.forEach(c=>{
     const res=createTaskRecord({
      type:r.taskType,ruleId:r.id,eventId:event.id,
      title:`${r.titlePrefix||'复核关联课程'}：${c.title}`,
      detail:`${event.summary||'源知识核心改版'}。请复核课程「${c.title}」内容与题目是否需要同步更新。`,
      objectType:'doc',objectId:event.objectId,targetId:String(c.id),
      priority:r.priority||'high',assignee:baseAssignee.assignee,assigneeRole:baseAssignee.assigneeRole,
      creator:event.actorName,creatorRole:event.actor,dueAt
     })
     if(!res.reused)created.push(res.task)
    })
   }
   continue
  }
  if(r.perImpactQuestion){
   if(impact.questions.length){
    impact.questions.forEach(q=>{
     const res=createTaskRecord({
      type:r.taskType,ruleId:r.id,eventId:event.id,
      title:`${r.titlePrefix||'复核关联题目'}：${q.id}`,
      detail:`${event.summary||'源知识核心改版'}。请核对诊断题「${String(q.title||'').slice(0,36)}」选项与解析。`,
      objectType:'doc',objectId:event.objectId,targetId:String(q.id),
      priority:r.priority||'medium',assignee:baseAssignee.assignee,assigneeRole:baseAssignee.assigneeRole,
      creator:event.actorName,creatorRole:event.actor,dueAt
     })
     if(!res.reused)created.push(res.task)
    })
   }
   continue
  }
  if(r.perImpactDrill){
   if(impact.drills.length){
    impact.drills.forEach(dr=>{
     const res=createTaskRecord({
      type:r.taskType,ruleId:r.id,eventId:event.id,
      title:`${r.titlePrefix||'复核情景演练'}：${dr.title}`,
      detail:`${event.summary||'源知识核心改版'}。请核对情景演练「${dr.title}」评分关键词与参考话术。`,
      objectType:'doc',objectId:event.objectId,targetId:String(dr.id),
      priority:r.priority||'medium',assignee:baseAssignee.assignee,assigneeRole:baseAssignee.assigneeRole,
      creator:event.actorName,creatorRole:event.actor,dueAt
     })
     if(!res.reused)created.push(res.task)
    })
   }
   continue
  }
  if(r.perImpactProject){
   if((impact.projects||[]).length){
    impact.projects.forEach(pr=>{
     const exists=tasks.find(t=>t.ruleId===r.id&&String(t.objectId||'')===String(pr.id)&&String(t.targetId||'')===String(event.objectId)&&isTaskOpen(t))
     if(exists){exists.updatedAt=today();return}
     const res=createTaskRecord({
      type:r.taskType||'review_project',ruleId:r.id,eventId:event.id,
      title:`${r.titlePrefix||'复核关联学习项目'}：${pr.title}`,
      detail:`${event.summary||'源知识核心改版'}。请复核学习项目 ${pr.id} 的学堂资料、试卷与演练配置。`,
      objectType:'project',objectId:pr.id,targetId:String(event.objectId||''),
      priority:r.priority||'high',assignee:baseAssignee.assignee,assigneeRole:baseAssignee.assigneeRole,
      creator:event.actorName,creatorRole:event.actor,dueAt
     })
     if(!res.reused)created.push(res.task)
    })
   }
   continue
  }
  if(r.onlyIfCard&&!impact.cards.length)continue
  if(r.onlyIfSignoffs&&!impact.signoffs.length)continue
  const res=createTaskRecord({
   type:r.taskType,ruleId:r.id,eventId:event.id,
   title:`${r.titlePrefix||r.name}：${event.payload?.title||event.objectId||''}`,
   detail:event.payload?.detail||`${event.summary||r.name}。${impact.summary||''}`.trim(),
   objectType:event.objectType,objectId:event.objectId,targetId:event.payload?.targetId||r.taskType,
   priority:r.priority||'medium',assignee:baseAssignee.assignee,assigneeRole:baseAssignee.assigneeRole,
   creator:event.actorName,creatorRole:event.actor,dueAt
  })
  if(!res.reused)created.push(res.task)
 }
 if(created.length){
  const first=created[0]
  const nOpt={
   recipient:first.assigneePersonIdx!=null?+first.assigneePersonIdx:null,
   targetRole:first.assigneeRole||'hq',
   targetStore:first.store||null
  }
  recordNotice(`已自动生成 ${created.length} 条任务：${first.title}${created.length>1?' 等':''}`,null,'tasks',nOpt)
 }
 return created
}

function emitChangeEvent({action,objectType,objectId,level='major',actor=whoAmI(),summary='',payload={}}){
 ensureTaskStore()
 const ev={
  id:'EVT-'+Date.now().toString(36)+'-'+Math.floor(Math.random()*900+100),
  action,objectType,objectId,level,actor,
  actorName:roles[actor]?.[0]||actor,
  summary,payload,at:today()
 }
 const impact=computeImpact(ev)
 ev.impact=impact
 db.changeEvents.unshift(ev)
 if(db.changeEvents.length>200)db.changeEvents.length=200
 const tasks=applyTaskRules(ev,impact)
 if(objectType==='doc'&&level==='major'&&(impact.projects||[]).length&&Array.isArray(db?.projects)){
  impact.projects.forEach(pr=>{
   const p=db.projects.find(x=>x.id===pr.id)
   if(p){p.reviewPending=true;p.reviewReason=`源知识 KB-${objectId} 换版待复核`}
  })
 }
 return {event:ev,impact,tasks}
}

function refreshOverdueTasks(){
 const tasks=ensureTaskStore()
 const now=today()
 let changed=0
 tasks.forEach(t=>{
  if((t.status==='open'||t.status==='in_progress')&&t.dueAt&&t.dueAt<now){
   t.status='overdue';t.updatedAt=now;changed++
  }
 })
 if(changed)save()
 return changed
}

function isTaskOpen(t){return !!t&&['open','in_progress','overdue'].includes(t.status)}
function personalAssigneeIdxOf(t){
 if(!t)return null
 if(t.assigneePersonIdx!==undefined&&t.assigneePersonIdx!==null&&t.assigneePersonIdx!=='')return +t.assigneePersonIdx
 if(t.objectType==='remedial'&&String(t.id||'').startsWith('TSK-REM-')){
  const r=(db.remedials||[]).find(x=>String(x.id)===String(t.objectId))
  if(r&&r.person!=null)return +r.person
 }
 return null
}
function isTaskMine(t){
 if(!t)return false
 const me=whoAmI(),myName=roles[me]?.[0]||''
 const pIdx=personalAssigneeIdxOf(t)
 if(pIdx!==null&&Number.isFinite(pIdx))return pIdx===+db.person
 if(isHQ()&&(!t.assigneeRole||t.assigneeRole==='hq'))return true
 if(me==='manager'&&t.assigneeRole==='manager'&&t.store&&!managerStores().includes(t.store))return false
 if(me==='regional'&&t.assigneeRole==='regional'&&t.region&&t.region!==myRegion())return false
 return t.assigneeRole===me||t.assignee===myName||(Array.isArray(t.extraRoles)&&t.extraRoles.includes(me))
}
function openTasksForMe(){
 ensureTaskStore()
 return db.tasks.filter(t=>isTaskOpen(t)&&isTaskMine(t))
}

function runTaskMutation(fn,onDone){
 if(typeof commitWorkflow==='function')return commitWorkflow(fn,onDone)
 fn();save();onDone&&onDone()
}

function canOperateTask(t){
 if(!t)return false
 const pIdx=personalAssigneeIdxOf(t)
 if(pIdx!==null&&Number.isFinite(pIdx))return pIdx===+db.person
 if(isHQ())return true
 const me=whoAmI(),myName=roles[me]?.[0]||'',personName=people[db.person]?.[0]||''
 if(me==='manager'&&t.assigneeRole==='manager'&&t.store&&!managerStores().includes(t.store))return false
 if(t.assigneeRole&&t.assigneeRole===me)return true
 if(t.assigneeId!=null&&(String(t.assigneeId)===String(db.person)||String(t.assigneeId)===me))return true
 if(t.assignee&&(t.assignee===myName||t.assignee===personName))return true
 if(Array.isArray(t.extraRoles)&&t.extraRoles.includes(me))return true
 if(isManager()&&(!t.store||managerStores().includes(t.store)))return true
 if(isRegional()&&(!t.region||t.region===myRegion()))return true
 return false
}
function canNudgeTask(){return !isFrontlineL4()&&!['tech','support'].includes(whoAmI())}

function startTask(id){
 const t=ensureTaskStore().find(x=>x.id===id)
 if(!t||!isTaskOpen(t))return toast('任务不存在或已关闭')
 if(!canOperateTask(t)){toast('仅任务执行责任人或负责人可操作该任务');return false}
 return runTaskMutation(()=>{
  t.status='in_progress';t.updatedAt=today()
 },()=>{render(true);toast('任务已开始处理')})
}

function completeTask(id,evidence){
 const t=ensureTaskStore().find(x=>x.id===id)
 if(!t||!isTaskOpen(t))return toast('任务不存在或已关闭')
 if(!canOperateTask(t)){toast('仅任务执行责任人或负责人可完成任务');return false}
 if(typeof isManualGeneralTask==='function'&&!isManualGeneralTask(t))return toast('业务派生任务需前往源业务页处理，完成后自动核销')
 const evText=(evidence||'').trim()
 if(!evText)return toast('请填写完成说明或核验依据')
 return runTaskMutation(()=>{
  t.status='done';t.evidence=evText;t.closedAt=today();t.updatedAt=today()
  recordNotice(`任务已完成：${t.title}`,t.objectType==='doc'?+t.objectId:0,'tasks')
 },()=>{closeModal();render(true);toast('任务已完成并留痕')})
}

function assignTask(id,assignee,assigneeRole){
 if(!isHQ()){toast('仅总部运营可指派任务');return false}
 const t=ensureTaskStore().find(x=>x.id===id)
 if(!t||!isTaskOpen(t))return toast('任务不存在或已关闭')
 const who=(assignee||'').trim()
 if(!who)return toast('请指定责任人')
 return runTaskMutation(()=>{
  t.assignee=who;t.assigneeRole=assigneeRole||t.assigneeRole||'hq';t.updatedAt=today()
  recordNotice(`任务已转派给 ${who}：${t.title}`,0,'tasks')
 },()=>{closeModal();render(true);toast('已指派给 '+who)})
}

function nudgeTask(id){
 const t=ensureTaskStore().find(x=>x.id===id)
 if(!t||!isTaskOpen(t))return toast('任务已关闭，无需催办')
 if(!canNudgeTask()){toast('仅非一线岗位可催办任务');return false}
 return runTaskMutation(()=>{
  t.nudges=(t.nudges||0)+1;t.lastNudgeAt=today();t.updatedAt=today()
  recordNotice(`【催办】请尽快处理任务：${t.title}（截止 ${t.dueAt}）`,0,'tasks',{
   recipient:t.assigneePersonIdx??null,
   targetRole:t.assigneeRole||null,
   targetStore:t.store||undefined
  })
 },()=>{render(true);toast('已向 '+t.assignee+' 发送催办提醒')})
}

function dismissTask(id,reason){
 if(!isHQ()){toast('仅总部运营可忽略任务');return false}
 const t=ensureTaskStore().find(x=>x.id===id)
 if(!t||!isTaskOpen(t))return toast('任务不存在或已关闭')
 const r=(reason||'').trim()
 if(!r)return toast('忽略任务必须填写原因')
 return runTaskMutation(()=>{
  t.status='dismissed';t.dismissReason=r;t.closedAt=today();t.updatedAt=today()
 },()=>{closeModal();render(true);toast('任务已忽略并记录原因')})
}

function syncTicketTaskStatus(ticketId,status,evidence=''){
 const tasks=ensureTaskStore()
 const now=today()
 let changed=0
 tasks.forEach(t=>{
  if(t.objectType==='ticket'&&String(t.objectId)===String(ticketId)&&isTaskOpen(t)){
   t.status=status
   t.updatedAt=now
   if(status==='done'){
    t.closedAt=now
    if(evidence)t.evidence=evidence
   }
   changed++
  }
 })
 return changed
}

function syncTicketTaskAssignee(ticketId,assignee,assigneeRole='hq'){
 const tasks=ensureTaskStore()
 const now=today()
 let changed=0
 tasks.forEach(t=>{
  if(t.objectType==='ticket'&&String(t.objectId)===String(ticketId)&&isTaskOpen(t)){
   t.assignee=assignee||t.assignee
   t.assigneeRole=assigneeRole||t.assigneeRole||'hq'
   t.updatedAt=now
   changed++
  }
 })
 return changed
}

function syncDocReviewTaskDone(docId,taskType='',targetId='',evidence='已完成换版复核'){
 const tasks=ensureTaskStore()
 const now=today()
 const reviewTypes=['review_course','review_question','review_drill']
 let changed=0
 tasks.forEach(t=>{
  if(t.objectType!=='doc'||String(t.objectId)!==String(docId)||!isTaskOpen(t))return
  if(taskType?t.type!==taskType:!reviewTypes.includes(t.type))return
  if(targetId&&String(t.targetId)!==String(targetId))return
  t.status='done'
  t.closedAt=now
  t.updatedAt=now
  t.evidence=evidence||'已完成换版复核'
  changed++
 })
 return changed
}

function syncDocReviewTasksAssignee(docId,assignee,assigneeRole='hq'){
 const tasks=ensureTaskStore()
 const a=typeof doc==='function'?doc(docId):null
 const now=today()
 const reviewTypes=['review_course','review_question','review_drill']
 let updated=0
 tasks.forEach(t=>{
  if(t.objectType==='doc'&&String(t.objectId)===String(docId)&&reviewTypes.includes(t.type)&&isTaskOpen(t)){
   t.assignee=assignee
   t.assigneeRole=assigneeRole
   t.updatedAt=now
   updated++
  }
 })
 if(a&&typeof reviewAssets==='function'){
  const {courses,questions,drills}=reviewAssets(a)
  const ensureOne=(type,ruleId,targetId,title,detail)=>{
   const exists=tasks.find(t=>t.objectType==='doc'&&String(t.objectId)===String(docId)&&t.type===type&&String(t.targetId)===String(targetId)&&isTaskOpen(t))
   if(exists){
    exists.assignee=assignee;exists.assigneeRole=assigneeRole;exists.updatedAt=now;return
   }
   createTaskRecord({
    type,ruleId,title,detail,
    objectType:'doc',objectId:a.id,targetId:String(targetId),
    priority:type==='review_course'?'high':'medium',
    assignee,assigneeRole,
    dueAt:addDays(today(),3)
   })
   updated++
  }
  courses.forEach(c=>ensureOne('review_course','rule-doc-major-course',c.id,`复核关联课程：${c.title}`,`KB-${a.id}（v${a.v}）换版待复核，已分派给 ${assignee}。`))
  questions.forEach(q=>ensureOne('review_question','rule-doc-major-question',q.id,`复核关联题目：${q.id}`,`KB-${a.id}（v${a.v}）换版待复核，已分派给 ${assignee}。`))
  drills.forEach(d=>ensureOne('review_drill','rule-doc-major-drill',d.id,`复核情景演练：${d.title}`,`KB-${a.id}（v${a.v}）换版待复核，已分派给 ${assignee}。`))
 }
 return updated
}

/* ---------- P3: 培训待办统一收口至 db.tasks（幂等同步，不干扰 db.next / notices） ---------- */
function syncTrainingTasks(){
 const tasks=ensureTaskStore()
 const now=today()
 const activeIds=new Set()
 const upsert=(spec)=>{
  activeIds.add(spec.id)
  const existing=tasks.find(t=>t.id===spec.id)
  if(existing){
   if(existing.status==='dismissed')return
   existing.title=spec.title
   existing.detail=spec.detail
   existing.dueAt=spec.dueAt||existing.dueAt||addDays(now,3)
   existing.trainGroup=spec.trainGroup
   existing.trainTag=spec.trainTag
   existing.trainColor=spec.trainColor
   existing.trainAct=spec.trainAct
   existing.trainActVal=spec.trainActVal
   existing.trainActLabel=spec.trainActLabel
   existing.assignee=spec.assignee
   existing.assigneeRole=spec.assigneeRole
   existing.extraRoles=spec.extraRoles||[]
   existing.store=spec.store||''
   existing.region=spec.region||''
   existing.supervise=!!spec.supervise
   if(spec.assigneePersonIdx!==undefined&&spec.assigneePersonIdx!==null)existing.assigneePersonIdx=+spec.assigneePersonIdx
   existing.domain='train'
   if(existing.status==='done'){
    existing.status='open'
    existing.closedAt=''
   }
   return
  }
  tasks.push({
   id:spec.id,
   type:spec.type||'training_sync',
   ruleId:spec.ruleId||'train-sync',
   eventId:'',
   domain:'train',
   trainGroup:spec.trainGroup,
   trainTag:spec.trainTag,
   trainColor:spec.trainColor||'blue',
   trainAct:spec.trainAct,
   trainActVal:spec.trainActVal,
   trainActLabel:spec.trainActLabel||'去处理',
   title:spec.title,
   detail:spec.detail,
   objectType:spec.objectType||'train',
   objectId:spec.objectId||'',
   targetId:spec.targetId||'',
   priority:spec.priority||'medium',
   assignee:spec.assignee||'培训运营负责人',
   assigneeRole:spec.assigneeRole||'hq',
   extraRoles:spec.extraRoles||[],
   store:spec.store||'',
   region:spec.region||'',
   supervise:!!spec.supervise,
   ...(spec.assigneePersonIdx!=null?{assigneePersonIdx:+spec.assigneePersonIdx}:{}),
   creator:'培训工作台',
   creatorRole:'hq',
   status:spec.dueAt&&spec.dueAt<now?'overdue':'open',
   dueAt:spec.dueAt||addDays(now,3),
   createdAt:now,
   updatedAt:now,
   closedAt:'',
   evidence:'',
   dismissReason:'',
   nudges:0,
   lastNudgeAt:''
  })
 }

 // 仅强可执行、明确到人且有截止期的业务事项进入任务中心；课题评估与备料缺口留在培训工作台统计视图，不制造待办轰炸
 ;(db.classes||[]).filter(c=>!c.retired&&c.published===false&&typeof assetCurrent==='function'&&assetCurrent(c)).forEach(c=>upsert({
  id:'TSK-TR-cls-'+c.id,type:'asset_publish',trainGroup:'定稿待上架',trainTag:'场景课',trainColor:'blue',
  title:c.title,detail:`KB-${c.k} v${c.v} · ${c.role}`,
  objectType:'course',objectId:String(c.id),priority:'high',dueAt:c.due||addDays(now,3),
  trainAct:'goPublishQueue',trainActVal:'',trainActLabel:'前往上架队列审批'
 }))

 ;(db.drills||[]).filter(d=>!d.published&&typeof assetCurrent==='function'&&assetCurrent(d)).forEach(d=>upsert({
  id:'TSK-TR-drill-'+d.id,type:'asset_publish',trainGroup:'定稿待上架',trainTag:'情景演练',trainColor:'purple',
  title:d.title,detail:`${d.id} · ${(d.kps||[]).join('/')} · ${d.label}`,
  objectType:'drill',objectId:d.id,priority:'medium',
  trainAct:'goPublishQueue',trainActVal:'',trainActLabel:'前往上架队列审批'
 }))

 ;(db.enrollments||[]).filter(e=>e.status==='待审批'||e.status==='取消待审').forEach(e=>{
  const p=(db.projects||[]).find(x=>x.id==e.projId)
  const baseRole=p?.approver==='总部运营'?'hq':(p?.approver==='区域老师'||p?.approver==='区域培训老师')?'regional':'manager'
  const role=e.status==='取消待审'?'hq':baseRole
  upsert({
   id:'TSK-TR-en-'+e.id,type:'train_approve',trainGroup:'审批与补训',
   trainTag:e.status==='取消待审'?'取消待审':'待审批',trainColor:e.status==='取消待审'?'purple':'orange',
   title:`${e.name}（${e.pos}）${e.status==='取消待审'?'取消参训审批':'报名审批'}`,
   detail:`${e.city} · ${p?.name||e.projId}${e.cancelReason?' · 原因：'+e.cancelReason:''}`,
   objectType:'enrollment',objectId:e.id,priority:'high',assignee:role==='hq'?'总部运营':role==='regional'?'区域培训老师':'门店店长',assigneeRole:role,
   store:people[e.person]?.[2]||'',
   extraRoles:e.status==='取消待审'?['regional']:[],
   trainAct:'goProjSub',trainActVal:'approve|'+e.projId+'|'+e.name,trainActLabel:'去审批'
  })
 })

 // 逾期补训拆分为两条互斥归属：学员本人复测走 TSK-REM-*（assigneePersonIdx）；门店/区域督办走 TSK-TR-rem-*（manager + 门店，无门店店长兜底 regional），不污染 HQ「待我处理」也不在同一视图重复
 ;(db.remedials||[]).filter(r=>!r.done&&r.due<now).forEach(r=>{
  const st=people[r.person]?.[2]||''
  const storesPool=Array.isArray(db.stores)&&db.stores.length?db.stores:(typeof DEFAULT_STORES!=='undefined'?DEFAULT_STORES:[])
  const storeObj=st?(storesPool.find(s=>s&&s.name===st)||null):null
  const reg=(storeObj&&storeObj.region)||(typeof cityToRegion==='function'?cityToRegion(people[r.person]?.[3]||r.city||''):'')||''
  const hasMgr=!!storeObj
  const role=hasMgr?'manager':'regional'
  upsert({
   id:'TSK-TR-rem-'+r.id,type:'train_remedial_supervise',trainGroup:'审批与补训',trainTag:'逾期督办',trainColor:'red',
   title:`逾期补训督办 · ${people[r.person]?.[0]||'学员'} · ${r.kp}`,
   detail:`${r.src} · 截止 ${r.due} · 学员逾期未核销，请跟进督学`,
   objectType:'remedial',objectId:r.id,priority:'high',dueAt:r.due,
   assignee:hasMgr?'门店店长':(roles.regional?.[0]||'区域培训老师'),assigneeRole:role,
   store:st,region:reg,supervise:true,extraRoles:[],
   trainAct:'goProjSub',trainActVal:'remedial',trainActLabel:'去督办'
  })
 })

 ;(db.projects||[]).filter(p=>p.status==='待结项').forEach(p=>upsert({
  id:'TSK-TR-prj-'+p.id,type:'train_close',trainGroup:'效果结项',trainTag:'待结项',trainColor:'teal',
  title:p.name,detail:`${p.goal.name}：${p.goal.base}% → ${p.goal.current}%（目标 ${p.goal.target}%）`,
  objectType:'project',objectId:p.id,priority:'medium',dueAt:p.due||addDays(now,5),
  trainAct:'closeProjModal',trainActVal:p.id,trainActLabel:'结项调优'
 }))

 // 同步一线本人未完成补训任务（让一线首页在有补训时可直达复测，0 待办时干净隐藏）
 ;(db.remedials||[]).filter(r=>!r.done).forEach(r=>syncRemedialTask(r))

 // 清理旧版误入待办的课题/备料噪音项，并将已在源对象完成/解决的派生培训任务自动收口为 done
 db.tasks=tasks.filter(t=>!String(t.id||'').startsWith('TSK-TR-topic-')&&!String(t.id||'').startsWith('TSK-TR-kp-'))
 db.tasks.forEach(t=>{
  if(String(t.id||'').startsWith('TSK-TR-')&&isTaskOpen(t)&&!activeIds.has(t.id)){
   t.status='done';t.closedAt=now;t.updatedAt=now;t.evidence=t.evidence||'源培训事项已完成，自动核销'
  }
 })
 return db.tasks
}

function trainTaskVisibleInHome(t){
 if(!t||!isTaskOpen(t))return false
 if(['tech','support'].includes(whoAmI())&&(t.type==='train_approve'||t.type==='train_remedial'||t.type==='train_remedial_supervise'||t.type==='train_close'||t.type==='asset_publish'))return false
 if(t.type==='asset_publish'){
  if(t.objectType==='course')return typeof canPublishAsset==='function'&&canPublishAsset(classOf(+t.objectId))
  if(t.objectType==='drill')return typeof canPublishAsset==='function'&&canPublishAsset(drillById(t.objectId))
 }
 if(t.type==='train_approve'){
  const e=(db.enrollments||[]).find(x=>x.id===t.objectId)
  if(!e)return false
  const p=(db.projects||[]).find(x=>x.id===e.projId)
  const allowedRoles=[t.assigneeRole,...(t.extraRoles||[])]
  if(t.assigneeRole==='hq'&&!isHQ())return false
  if(t.assigneeRole==='manager'&&!(isHQ()||isManager()))return false
  if(t.assigneeRole==='regional'&&!(isHQ()||isRegional()))return false
  if(isRegional()){
   if(!allowedRoles.includes('regional'))return false
   return enrollmentInScope(e)&&(!p||projectScopeMatch(p,e.person))
  }
  if(isManager())return allowedRoles.includes('manager')&&(typeof enrollmentInScope!=='function'||enrollmentInScope(e))
  return typeof enrollmentInScope==='function'?enrollmentInScope(e):true
 }
 if(t.type==='train_remedial_supervise'||t.supervise){
  if(isManager())return t.assigneeRole==='manager'&&managerStores().includes(t.store||'')
  if(isRegional())return t.assigneeRole==='regional'&&(!t.region||t.region===myRegion())
  return false
 }
 if(t.type==='train_remedial'){
  const pIdx=personalAssigneeIdxOf(t)
  if(pIdx!==null&&Number.isFinite(pIdx))return pIdx===+db.person
  const r=(db.remedials||[]).find(x=>x.id===t.objectId)
  return !!r&&+r.person===+db.person
 }
 if(['review_course','review_question','review_drill'].includes(t.type))return isOwner()
 return t.domain==='train'
}

/* ---------- P4: 一线错题补训任务同步与自动核销 ---------- */
function syncRemedialTask(r){
 if(!r||!r.id)return null
 const tasks=ensureTaskStore()
 const tid='TSK-REM-'+r.id
 const now=today()
 const personName=people[r.person]?.[0]||'一线员工'
 const personRole=typeof roleAt==='function'?roleAt(r.person):'sales'
 const existing=tasks.find(t=>t.id===tid)
 const isPrac=r.src==='实操回炉'
 const isDrill=r.src==='情景陪练'
 const pc=isPrac&&typeof practicalClassForRem==='function'?practicalClassForRem(r):null
 const dr=isDrill?(db.drills||[]).find(d=>(typeof availableCase==='function'?availableCase(d):d.published!==false)&&(d.kps||[]).includes(r.kp)):null
 const remAct=isPrac?(pc?'course':'go'):isDrill?(dr?'startCoach':'goCoachKp'):'openDiag'
 const remActVal=isPrac?(pc?pc.id:'learn'):isDrill?(dr?dr.id:r.kp):r.kp
 const remActLabel=isPrac?(pc?'进入实操课':'查看实操安排'):isDrill?'去情景陪练':'定向复测'
 const remTitle=isDrill?`${personName} · ${r.kp} 情景陪练补训`:`${personName} · ${r.kp} 错题补训复测`
 if(existing){
  existing.title=remTitle
  existing.detail=`${r.reason||r.src}（截止 ${r.due||addDays(now,3)}）`
  existing.dueAt=r.due||existing.dueAt||addDays(now,3)
  existing.assignee=personName
  existing.assigneeRole=personRole
  existing.assigneePersonIdx=+r.person
  existing.updatedAt=now
  existing.trainAct=remAct;existing.trainActVal=remActVal;existing.trainActLabel=remActLabel
  if(!r.done&&existing.status==='done'){
   existing.status=existing.dueAt<now?'overdue':'open'
   existing.closedAt=''
  }
  return existing
 }
 const t={
  id:tid,
  type:'train_remedial',
  ruleId:'remedial-auto',
  eventId:'',
  domain:'train',
  trainGroup:'审批与补训',
  trainTag:isDrill?'情景陪练':'错题补训',
  trainColor:'red',
  trainAct:remAct,
  trainActVal:remActVal,
  trainActLabel:remActLabel,
  title:remTitle,
  detail:`${r.reason||r.src}（截止 ${r.due||addDays(now,3)}）`,
  objectType:'remedial',
  objectId:r.id,
  targetId:r.kp,
  priority:'high',
  assignee:personName,
  assigneeRole:personRole,
  assigneePersonIdx:+r.person,
  creator:'随堂小测/错题本',
  creatorRole:personRole,
  status:r.due&&r.due<now?'overdue':'open',
  dueAt:r.due||addDays(now,3),
  createdAt:now,
  updatedAt:now,
  closedAt:'',
  evidence:'',
  dismissReason:'',
  nudges:0,
  lastNudgeAt:''
 }
 tasks.unshift(t)
 return t
}

function syncRemedialTaskDone(remId,evidence=''){
 if(!remId)return 0
 const tasks=ensureTaskStore()
 const now=today()
 let changed=0
 tasks.forEach(t=>{
  if(t.objectType==='remedial'&&String(t.objectId)===String(remId)&&isTaskOpen(t)){
   t.status='done'
   t.closedAt=now
   t.updatedAt=now
   t.evidence=evidence?`复测达标自动核销（${evidence}）`:'复测达标自动核销'
   changed++
  }
 })
 return changed
}
