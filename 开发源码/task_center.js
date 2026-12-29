/* ========== P0: 任务中心页面与首页待办卡片 (task_center.js) ========== */

const TASK_TYPE_META={
 vehicle_fill_gap:{label:'车型补齐',color:'orange',icon:'car-front'},
 vehicle_sync_doc:{label:'文档联动',color:'blue',icon:'file-text'},
 vehicle_launch_check:{label:'上市核验',color:'teal',icon:'rocket'},
 vehicle_legacy_cleanup:{label:'历史清理',color:'purple',icon:'archive'},
 vehicle_tpl_upgrade:{label:'模板升级',color:'orange',icon:'layers'},
 doc_review:{label:'知识复审',color:'blue',icon:'circle-check-big'},
 doc_expire_renew:{label:'到期续期',color:'red',icon:'clock'},
 training_sync:{label:'培训复核',color:'purple',icon:'award'},
 train_topic:{label:'课题评估',color:'orange',icon:'lightbulb'},
 asset_publish:{label:'定稿上架',color:'blue',icon:'cloud-upload'},
 train_approve:{label:'报名审批',color:'orange',icon:'users'},
 train_remedial:{label:'补训核销',color:'red',icon:'clipboard-check'},
 train_remedial_supervise:{label:'补训督办',color:'orange',icon:'clipboard-check'},
 train_close:{label:'项目结项',color:'teal',icon:'award'},
 train_kp_gap:{label:'备料缺口',color:'orange',icon:'network'},
 review_course:{label:'课程复核',color:'purple',icon:'book-marked'},
 review_question:{label:'题目复核',color:'blue',icon:'list-checks'},
 review_drill:{label:'演练复核',color:'teal',icon:'messages-square'},
 rebuild_card:{label:'重制对外卡',color:'orange',icon:'share-2'},
 resign:{label:'必签重发',color:'red',icon:'badge-check'},
 doc_recall_cleanup:{label:'熔断清理',color:'red',icon:'shield-alert'},
 dir_migrate:{label:'目录迁移',color:'blue',icon:'list-tree'},
 ticket_handle:{label:'工单闭环',color:'orange',icon:'inbox'},
 review_low_rating:{label:'低评复核',color:'red',icon:'thumbs-down'},
 signoff_chase:{label:'必签催收',color:'red',icon:'badge-check'},
 blindspot_resolve:{label:'盲区补库',color:'teal',icon:'lightbulb'},
 general:{label:'常规待办',color:'gray',icon:'clipboard-check'}
}

const TASK_PRIO_META={
 high:{label:'高优',color:'red'},
 medium:{label:'中优',color:'orange'},
 low:{label:'常规',color:'gray'}
}

const TASK_STATUS_META={
 open:{label:'待处理',color:'blue'},
 in_progress:{label:'处理中',color:'teal'},
 overdue:{label:'已超期',color:'red'},
 done:{label:'已完成',color:'gray'},
 dismissed:{label:'已忽略',color:'gray'}
}

function isManualGeneralTask(t){
 return !!t&&t.type==='general'&&(!t.objectType||t.objectType==='general')
}
function isFrontlineL4(){
 return ['sales','testdrive','dcc','delivery','service','parts'].includes(whoAmI())
}

function taskJumpBtn(t,asPrimary=false){
 const cls=asPrimary?'primary slim':'outline slim'
 if(t.objectType==='vehicle'&&t.objectId)return btn(isOwner()?'openVehAdminModel':'openModel',isOwner()?'去维护车型':'查看车型档案','car-front',cls,t.objectId)
 if(t.objectType==='vehicle_template')return btn('taskJump','去参数字段主表','settings-2',cls,'vehTplMgr|fields')
 if(t.objectType==='kb_config'||t.objectType==='search_config')return btn('taskJump','去检索与配置','settings-2',cls,'kbConfig|'+(t.sub||'searchCfg'))
 if(t.objectType==='train_config')return btn('taskJump','去培训规则配置','settings-2',cls,'trainConfig|'+(t.sub||'rules'))
 if(t.objectType==='ticket'&&t.objectId)return btn('taskJump','去处理工单','inbox',cls,'ticket|'+t.objectId)
 if(t.objectType==='dir'&&t.objectId)return btn('taskJump','去核验目录','list-tree',cls,'catalogCfg|'+t.objectId)
 if(t.type==='signoff_chase'){const canAdmin=typeof maySeePage==='function'&&maySeePage('signoff');return btn('go',canAdmin?'去催收必签':'去我的必签','badge-check',cls,canAdmin?'signoff':'mySignoff')}
 if(t.objectType==='signoff')return btn('go','去我的必签','badge-check',cls,'mySignoff')
 if(t.objectType==='doc'&&t.objectId){
  if(['review_course','review_question','review_drill','training_sync'].includes(t.type))return btn('taskJump','去复核更新','refresh-cw',cls,'ticketSync|'+t.objectId)
  if(t.type==='doc_review')return btn('go','去审批发布','circle-check-big',cls,'review')
  if(t.type==='rebuild_card')return btn('go','去重制外卡','share-2',cls,'access')
  if(t.type==='resign')return btn('go',isFrontlineL4()?'去我的必签':'去处理必签','badge-check',cls,isFrontlineL4()?'mySignoff':'signoff')
  if(t.type==='vehicle_sync_doc'&&t.targetId&&typeof VEHICLE_PROFILES!=='undefined'&&VEHICLE_PROFILES[t.targetId]&&isOwner())return btn('openVehAdminModel','去车型档案核对','car-front',cls,t.targetId)
  return btn('doc',t.type==='vehicle_sync_doc'?'去核对文档':'去查看知识','book-open',cls,t.objectId)
 }
 if(t.objectType==='remedial'){
  const r=(db.remedials||[]).find(x=>x.id===t.objectId)
  if(r&&r.person===db.person&&!r.done){
   if(r.src==='实操回炉'){
    const pc=typeof practicalClassForRem==='function'?practicalClassForRem(r):null
    return pc?btn('course','进入实操课','clipboard-check',cls,pc.id):btn('go','查看我的学习','book-open',cls,'learn')
   }
   if(r.src==='情景陪练'){
    const dr=(db.drills||[]).find(d=>(typeof availableCase==='function'?availableCase(d):d.published!==false)&&(d.kps||[]).includes(r.kp))
    return dr?btn('startCoach','去情景陪练','messages-square',cls,dr.id):btn('goCoachKp','去情景陪练','messages-square',cls,r.kp||'')
   }
   return btn('openDiag','去定向复测','gauge',cls,r.kp||'')
  }
  return btn('goProjSub',t.supervise?'去补训督办':'去补训核销','award',cls,'remedial')
 }
 if(t.objectType==='enrollment'){
  const e=(db.enrollments||[]).find(x=>x.id===t.objectId),p=e?db.projects.find(x=>x.id===e.projId):null
  return btn('goProjSub','去审批报名','users',cls,'approve|'+(p?.id||e?.projId||'')+'|'+(e?.name||''))
 }
 if(t.objectType==='project'&&t.type==='train_close')return isHQ()?btn('closeProjModal','去结项调优','award',cls,t.objectId):btn('go','查看项目','briefcase-business',cls,'projects')
 if((t.objectType==='course'||t.objectType==='drill')&&t.type==='asset_publish')return btn('goPublishQueue','去上架发布','cloud-upload',cls,'')
 if(t.domain==='train'&&t.trainAct)return btn(t.trainAct,t.trainActLabel||'前往处理','arrow-right',cls,t.trainActVal??'')
 return ''
}

function taskDisplayTitle(t){
 if(!t)return ''
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 if(!fl)return t.title||''
 if(t.type==='train_remedial'&&t.targetId){
  const kpName=typeof kpDisplayName==='function'?kpDisplayName(t.targetId):t.targetId
  const isDrill=String(t.trainTag||'').includes('陪练')||String(t.title||'').includes('情景陪练')
  return `${isDrill?'情景陪练补训':'错题补训复测'} · ${kpName}`
 }
 return typeof cleanFrontlineText==='function'?cleanFrontlineText(t.title||''):(t.title||'')
}
function taskDisplayDetail(t){
 if(!t||!t.detail)return ''
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 return fl&&typeof cleanFrontlineText==='function'?cleanFrontlineText(t.detail):t.detail
}

function taskCardHtml(t){
 const tm=TASK_TYPE_META[t.type]||TASK_TYPE_META.general
 const pm=TASK_PRIO_META[t.priority]||TASK_PRIO_META.medium
 const sm=TASK_STATUS_META[t.status]||TASK_STATUS_META.open
 const open=isTaskOpen(t)
 const manual=isManualGeneralTask(t)
 const jumpBtn=taskJumpBtn(t,open&&!manual)
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const dispTitle=taskDisplayTitle(t)
 const dispDetail=taskDisplayDetail(t)
 return `<article class="panel task-card ${t.status==='overdue'?'is-overdue':''}" data-task-id="${esc(t.id)}" data-task-kind="${manual?'manual':'derived'}">
  <div class="between wrap task-card-head" style="gap:8px">
   <div class="row wrap" style="gap:6px">
    ${tag(tm.label,tm.color)}
    ${tag(pm.label,pm.color)}
    ${tag(sm.label,sm.color)}
    ${!manual&&open?tag('源业务自动核销','gray'):''}
    <b class="task-card-title">${esc(dispTitle)}</b>
   </div>
   <span class="muted task-card-meta">${fl?'':esc(t.id)+' · '}截止 ${esc(t.dueAt||'-')}${t.nudges?` · 已催办 ${t.nudges} 次`:''}</span>
  </div>
  ${dispDetail?`<p class="muted" style="margin:8px 0 10px;line-height:1.55">${esc(dispDetail)}</p>`:''}
  ${t.status==='done'&&t.evidence?`<div class="summary" style="margin:8px 0;padding:8px 12px"><b>完成依据（${esc(t.closedAt)}）：</b>${esc(t.evidence)}</div>`:''}
  ${t.status==='dismissed'&&t.dismissReason?`<div class="summary" style="margin:8px 0;padding:8px 12px"><b>忽略原因（${esc(t.closedAt)}）：</b>${esc(t.dismissReason)}</div>`:''}
  <div class="between wrap task-card-foot" style="gap:8px;margin-top:8px">
   <div class="row wrap muted" style="font-size:12px;gap:10px">
    <span>责任人：<b>${esc(t.assignee)}</b></span>
    <span>发起人：${esc(t.creator)}</span>
    <span>创建：${esc(t.createdAt)}</span>
   </div>
   <div class="row wrap task-card-acts" style="gap:6px">
    ${jumpBtn}
    ${open&&manual&&t.status==='open'?btn('taskStart','开始处理','play','outline slim',t.id):''}
    ${open&&manual?btn('taskCompleteModal','完成','check','primary slim',t.id):''}
    ${open&&isHQ()?btn('taskAssignModal','指派','user-round','outline slim',t.id):''}
    ${open&&canCreateManualTask()?btn('taskNudge','催办','bell','outline slim',t.id):''}
    ${open&&isHQ()?btn('taskDismissModal','忽略','x','link subtle slim',t.id):''}
   </div>
  </div>
 </article>`
}

function taskCenterPage(){
 ensureTaskStore()
 if(typeof syncTrainingTasks==='function')syncTrainingTasks()
 refreshOverdueTasks()
 const tabMap={created:'follow',owned:'follow',overdue:'mine'}
 const rawTab=view.taskTab||'mine'
 const tab=tabMap[rawTab]||rawTab
 const me=whoAmI(),myName=roles[me]?.[0]||''
 const all=db.tasks||[]
 const mineList=all.filter(t=>isTaskOpen(t)&&isTaskMine(t))
 const followList=all.filter(t=>isTaskOpen(t)&&(t.creatorRole===me||t.creator===myName||isTaskMine(t)))
 const doneList=all.filter(t=>t.status==='done'||t.status==='dismissed')
 const tabs=[
  ['mine','待我处理',mineList],
  ['follow','我发起与关注',followList],
  ['done','已闭环',doneList]
 ]
 const cur=tabs.find(x=>x[0]===tab)||tabs[0]
 const prioF=view.taskPrio||'全部'
 const typeF=view.taskType||'全部'
 const overdueOnly=!!view.taskOverdueOnly||rawTab==='overdue'
 const q=(view.taskQ||'').trim()
 const typesInTab=[...new Set(cur[2].map(t=>t.type).filter(Boolean))]
 const list=cur[2].filter(t=>
  (prioF==='全部'||t.priority===prioF)&&
  (typeF==='全部'||t.type===typeF)&&
  (!overdueOnly||t.status==='overdue')&&
  (!q||norm(t.title+t.detail+t.assignee+t.id).includes(norm(q)))
 )
 const pg=paginate(list,'taskPg',10)
 const openCnt=all.filter(isTaskOpen).length
 const overdueCur=cur[2].filter(t=>t.status==='overdue').length
 const overdueCnt=all.filter(t=>t.status==='overdue').length
 const doneCnt=all.filter(t=>t.status==='done'||t.status==='dismissed').length

 return pageHead('任务中心','所有需本人落实的业务派生待办与人工任务统一收口于此；业务派生待办在源页面完成后自动核销。',
  row(canCreateManualTask()?btn('taskNewModal','新建常规任务','plus','primary'):'',isHQ()?btn('taskJump','配置任务规则','settings-2','outline','config|taskRules'):''))+
 `<div class="kpis task-kpis">
  <div class="panel kpi"><small>待我处理</small><strong>${mineList.length}</strong><span>明确到人的执行待办</span></div>
  <div class="panel kpi"><small>全局进行中</small><strong>${openCnt}</strong><span>跨角色联动待办</span></div>
  <div class="panel kpi"><small>已超期</small><strong style="${overdueCnt?'color:#d93025':''}">${overdueCnt}</strong><span>需优先处理或催办</span></div>
  <div class="panel kpi"><small>已闭环</small><strong>${doneCnt}</strong><span>源业务自动核销或留痕</span></div>
 </div>`+
 `<section class="panel task-center-panel">
  <div class="between wrap task-toolbar" style="gap:10px;margin-bottom:12px">
   <div class="tabs task-tabs">${tabs.map(([k,label,arr])=>btn('taskTab',`${label} (${arr.length})`,'',tab===k?'chosen':'',k)).join('')}</div>
   <div class="row wrap task-filters" style="gap:8px">
    ${tab!=='done'?btn('toggleTaskOverdue',`仅看已超期${overdueCur?' ('+overdueCur+')':''}`,'','chip '+(overdueOnly?'selected':'')):''}
    <select aria-label="类型筛选" data-k="taskType">
     <option value="全部" ${typeF==='全部'?'selected':''}>全部类型</option>
     ${typesInTab.map(tp=>`<option value="${esc(tp)}" ${typeF===tp?'selected':''}>${esc((TASK_TYPE_META[tp]||TASK_TYPE_META.general).label)}</option>`).join('')}
    </select>
    <select aria-label="优先级筛选" data-k="taskPrio">
     <option value="全部" ${prioF==='全部'?'selected':''}>全部优先级</option>
     <option value="high" ${prioF==='high'?'selected':''}>高优</option>
     <option value="medium" ${prioF==='medium'?'selected':''}>中优</option>
     <option value="low" ${prioF==='low'?'selected':''}>常规</option>
    </select>
    <form class="inlineform task-search-form${q?' has-clear':''}" data-f="taskSearch">
     <input type="search" name="q" class="task-search-input" data-k="taskQ" value="${esc(q)}" placeholder="搜索任务标题、责任人或编号…" style="width:100%;min-width:0">
     ${q?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="taskQ" aria-label="清空">×</button>`:''}
     <button type="submit" aria-label="搜索">${ic('search')}</button>
    </form>
    ${(overdueOnly||typeF!=='全部'||prioF!=='全部'||q)?btn('resetTaskFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}
   </div>
  </div>
  ${pg.slice.length?`<div class="column" style="gap:10px">${pg.slice.map(taskCardHtml).join('')}</div>${pg.barHtml}`:empty('当前分类暂无任务',isFrontlineL4()?'当前没有需要你处理的待办任务，继续保持！':'涉及你的工单、复核、审批或人工派发任务会自动出现在这里。',canCreateManualTask()?btn('taskNewModal','新建一条常规任务','plus','outline'):'')}
 </section>`
}

function homeTasksCardHtml(){
 ensureTaskStore()
 if(typeof syncTrainingTasks==='function')syncTrainingTasks()
 if(typeof refreshOverdueTasks==='function')refreshOverdueTasks()
 const l4=isFrontlineL4()
 const mine=openTasksForMe().filter(t=>!l4||t.type==='general'||t.type==='train_remedial'||t.objectType==='remedial'||t.type==='signoff_chase'||t.type==='resign'||t.assigneeRole===whoAmI())
 const overdue=mine.filter(t=>t.status==='overdue').length
 const top3=mine.slice(0,3)
 // L4 一线在 0 待办时彻底隐藏任务卡片，消除首页噪音
 if(!mine.length){
  if(l4)return ''
  return `<section class="panel home-tasks-card">
   <div class="between wrap" style="gap:8px">
    <div class="row" style="gap:8px">
     ${ic('clipboard-check',18,'blueText')}
     <b style="font-size:15px">今天要办的事</b>
     ${tag('暂无待办','teal')}
     <span class="muted" style="font-size:12.5px">涉及你的待处理工单、审批与复核会同步汇总在此</span>
    </div>
    <div class="row" style="gap:8px">
     ${btn('taskNewModal','新建任务','plus','outline slim')}
     ${btn('go','进入任务中心','arrow-right','link blueText','tasks')}
    </div>
   </div>
  </section>`
 }
 return `<section class="panel home-tasks-card">
  <div class="between wrap" style="gap:8px;margin-bottom:8px">
   <div class="row" style="gap:8px">
    ${ic('clipboard-check',18,'blueText')}
    <b style="font-size:15px">今天要办的事</b>
    ${tag(mine.length+' 条待办',overdue?'red':'blue')}
    ${overdue?tag(overdue+' 条已超期','red'):''}
   </div>
   ${btn('go','进入任务中心','arrow-right','link blueText','tasks')}
  </div>
  <div class="home-tasks-list">
   ${top3.map(t=>{
    const tm=TASK_TYPE_META[t.type]||TASK_TYPE_META.general
    const manual=isManualGeneralTask(t)
    return `<div class="home-task-row">
     <div class="row wrap home-task-info" style="gap:6px;min-width:0;flex:1">
      ${tag(tm.label,tm.color)}
      <b class="home-task-title">${esc(taskDisplayTitle(t))}</b>
      <span class="muted" style="font-size:12px">截止 ${esc(t.dueAt)}</span>
     </div>
     <div class="row home-task-acts" style="gap:6px">
      ${taskJumpBtn(t,!manual)}
      ${manual?btn('taskCompleteModal','完成','check','primary slim',t.id):''}
     </div>
    </div>`
   }).join('')}
  </div>
 </section>`
}

function openTaskNewModal(){
 if(!canCreateManualTask())return toast('仅总部、区域或店长岗位可新建常规任务')
 const roleOpts=Object.entries(roles).map(([k,v])=>`<option value="${k}">${esc(v[0])}（${esc(v[4])}）</option>`).join('')
 openModal('新建任务',`<form data-f="taskNew">
  ${field('任务标题 *',input('title','','例如：核对新一代 SU7 选装轮毂参数并同步知识库'))}
  ${field('任务详情与验收要求',area('detail','','写明背景、关联对象与完成标准',3))}
  <div class="grid2">
   ${field('指派角色',`<select name="assigneeRole">${roleOpts}</select>`)}
   ${field('优先级',`<select name="priority"><option value="high">高优</option><option value="medium" selected>中优</option><option value="low">常规</option></select>`)}
  </div>
  ${field('截止日期',`<input type="date" name="dueAt" value="${addDays(today(),3)}">`)}
  <div class="row spacing"><button class="primary">创建任务</button>${btn('close','取消','','outline')}</div>
 </form>`)
}

function canCreateManualTask(){return !isFrontlineL4()&&!['tech','support'].includes(whoAmI())}

function saveNewManualTask(f){
 if(!canCreateManualTask()){toast('仅总部、区域或店长岗位可新建常规任务');return false}
 const title=(f.title||'').trim()
 if(!title)return toast('请填写任务标题')
 const rKey=f.assigneeRole||'hq'
 const assignee=roles[rKey]?.[0]||'总部运营'
 return runTaskMutation(()=>{
  createTaskRecord({
   type:'general',ruleId:'manual-'+Date.now(),
   title,detail:(f.detail||'').trim(),
   priority:f.priority||'medium',
   assignee,assigneeRole:rKey,
   dueAt:f.dueAt||addDays(today(),3)
  })
 },()=>{closeModal();nav('tasks',{taskTab:'mine'},true);toast('任务已创建')})
}

function openTaskCompleteModal(id){
 const t=ensureTaskStore().find(x=>x.id===id)
 if(!t)return toast('未找到该任务')
 if(!isManualGeneralTask(t))return toast('业务派生待办需前往源业务页处理，完成后将自动核销关闭')
 openModal('完成任务 · '+t.id,`<form data-f="taskComplete">
  <input type="hidden" name="id" value="${esc(t.id)}">
  <div class="summary"><b>${esc(t.title)}</b><p>${esc(t.detail||'请填写核验或处理结果作为闭环留痕。')}</p></div>
  ${field('完成说明 / 依据（必填）*',area('evidence','','例如：已更新 KB-101 并提交复审，版本升级至 v2.2。',3))}
  <div class="row spacing"><button class="primary">确认完成</button>${btn('close','取消','','outline')}</div>
 </form>`)
}

function openTaskAssignModal(id){
 if(!isHQ())return toast('仅总部运营可指派任务')
 const t=ensureTaskStore().find(x=>x.id===id)
 if(!t)return toast('未找到该任务')
 const roleOpts=Object.entries(roles).map(([k,v])=>`<option value="${k}" ${t.assigneeRole===k?'selected':''}>${esc(v[0])}（${esc(v[4])}）</option>`).join('')
 openModal('指派任务 · '+t.id,`<form data-f="taskAssign">
  <input type="hidden" name="id" value="${esc(t.id)}">
  <p class="muted">当前责任人：<b>${esc(t.assignee)}</b></p>
  ${field('选择新责任角色',`<select name="assigneeRole">${roleOpts}</select>`)}
  ${field('自定义责任人名称（可选，留空按角色名）',input('assignee','','例如：张敏（产品营销负责人）'))}
  <div class="row spacing"><button class="primary">确认指派</button>${btn('close','取消','','outline')}</div>
 </form>`)
}

function openTaskDismissModal(id){
 if(!isHQ())return toast('仅总部运营可忽略任务')
 const t=ensureTaskStore().find(x=>x.id===id)
 if(!t)return toast('未找到该任务')
 openModal('忽略任务 · '+t.id,`<form data-f="taskDismiss">
  <input type="hidden" name="id" value="${esc(t.id)}">
  <div class="summary"><b>${esc(t.title)}</b><p>忽略后任务将移入「已完成/已忽略」归档，原因会保留在审计记录中。</p></div>
  ${field('忽略原因（必填）*',area('reason','','例如：该字段变更仅涉及内部备注，不影响对外口径。',3))}
  <div class="row spacing"><button class="danger">确认忽略</button>${btn('close','取消','','outline')}</div>
 </form>`)
}
