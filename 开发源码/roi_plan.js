/* =========================================================================
 * Item 25：训战结果与业务指标对照（ROI）+ 讲师库 / 排期资源 / 年度培训计划
 * 独立模块，挂载于：
 *   - 培训管理 → 学情与效果 (stats) → statSub='roi'（零新增 L1/L2 菜单，零改 4 主 Tab）
 *   - 培训管理 → 学习项目 (projects) → sub='resources'（第 5 个紧凑 Tab）
 * 全表单采用页内展开，零 .modal 弹窗；动态文本全量 esc()；CSV 导出公式注入防护。
 * ========================================================================= */

/* ---------- 0. 权限守卫与通用工具 ---------- */
function canAccessRoi(actor=whoAmI()){
 return ['hq','regional','manager'].includes(actor)
}
function canEditRoiSlots(actor=whoAmI()){
 return actor==='hq'
}
function canViewResourcesTab(actor=whoAmI()){
 return ['hq','regional','manager'].includes(actor)
}
function canEditBudgetPlan(actor=whoAmI()){
 return actor==='hq'
}
function canManageScheduleScope(region,actor=whoAmI()){
 if(actor==='hq')return true
 if(actor==='regional'){
  const myReg=typeof myRegion==='function'?myRegion():''
  if(!myReg)return false
  return String(region||'').trim()===myReg || (typeof regionMatch==='function'&&regionMatch(String(region||''),myReg))
 }
 return false
}
function csvSafeCell(v){
 let s=String(v??'')
 if(/^[=+\-@\t\r]/.test(s))s="'"+s
 return '"'+s.replace(/"/g,'""')+'"'
}
function downloadItem25Csv(filename,headers,rows){
 const lines=[headers.map(csvSafeCell).join(','),...rows.map(r=>r.map(csvSafeCell).join(','))]
 const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob)
 a.download=filename
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
function fmtYuan(n){
 const num=Math.round(Number(n)||0)
 return '¥'+num.toLocaleString('zh-CN')
}
function kpNameOf(kid){
 const k=(db.kps||[]).find(x=>x.id===kid)
 return k?k.name:kid
}
function storeChoicesList(actor=whoAmI()){
 const all=(Array.isArray(db.stores)&&db.stores.length?db.stores:(typeof DEFAULT_STORES!=='undefined'?DEFAULT_STORES:[]))
 if(actor==='manager'){
  const ms=typeof managerStore==='function'?managerStore():''
  return all.filter(s=>s.name===ms)
 }
 if(actor==='regional'){
  const mr=typeof myRegion==='function'?myRegion():''
  return all.filter(s=>s.region===mr)
 }
 return all
}
function regionOfStore(storeName){
 const name=String(storeName||'').trim()
 if(!name||name==='无固定门店'||/虚拟中心|非门店/.test(name))return '未分配大区'
 const all=(Array.isArray(db.stores)&&db.stores.length?db.stores:(typeof DEFAULT_STORES!=='undefined'?DEFAULT_STORES:[]))
 const hit=all.find(s=>s.name===name)
 if(hit?.region)return hit.region
 const sm=typeof storeMetaOf==='function'?storeMetaOf(name):null
 return sm?.region||'未分配大区'
}
function quarterOfDate(dateStr){
 const m=parseInt(String(dateStr||'').slice(5,7),10)
 if(!m||m<1||m>12)return 'Q4'
 if(m<=3)return 'Q1'
 if(m<=6)return 'Q2'
 if(m<=9)return 'Q3'
 return 'Q4'
}

/* ---------- 1. 纯函数：ROI 变化口径 & 冲突检测 & 预算汇总 ---------- */
function roiDeltaInfo(slot){
 const b=Number(slot?.beforeVal)
 const a=Number(slot?.afterVal)
 if(!Number.isFinite(b)||!Number.isFinite(a))return {diff:null,pct:null,improved:false,label:'—',dirCls:'gray'}
 const diff=+(a-b).toFixed(2)
 const isDown=slot.dir==='down'
 const improved=isDown?(a<b):(a>b)
 const unchanged=a===b
 let label=''
 let pct=null
 if(slot.unit==='%'){
  label=(diff>0?'+':'')+diff.toFixed(1)+'pp'
  pct=diff
 }else if(slot.unit==='单'){
  pct=b!==0?+((diff/Math.abs(b))*100).toFixed(1):0
  label=(pct>0?'+':'')+pct+'% ('+(diff>0?'+':'')+diff+'单)'
 }else{
  label=(diff>0?'+':'')+diff.toFixed(2)+(slot.unit||'')
 }
 const dirCls=unchanged?'gray':improved?'teal':'red'
 return {diff,pct,improved,unchanged,label,dirCls}
}

function datesOverlap(s1,e1,s2,e2){
 if(!s1||!e1||!s2||!e2)return false
 return String(s1)<=String(e2)&&String(s2)<=String(e1)
}

function detectScheduleConflicts(schedules,lecturers,resources){
 const schList=Array.isArray(schedules)?schedules:[]
 const lecMap=new Map((Array.isArray(lecturers)?lecturers:[]).map(l=>[l.id,l]))
 const resMap=new Map((Array.isArray(resources)?resources:[]).map(r=>[r.id,r]))
 const active=schList.filter(s=>s&&s.status!=='已取消')
 const byScheduleId={}
 const list=[]
 const pushItem=(schId,item)=>{
  if(!byScheduleId[schId])byScheduleId[schId]=[]
  byScheduleId[schId].push(item)
 }
 let lecturerCount=0,resourceCount=0,statusCount=0

 // 状态异常检测（讲师暂停排期 / 教室或试驾车维修保养或停用）
 active.forEach(s=>{
  const lec=lecMap.get(s.lecturerId)
  if(lec&&lec.status&&lec.status!=='可排期'){
   const item={kind:'status',scheduleId:s.id,peerId:'',entityType:'lecturer',entityId:lec.id,entityName:lec.name,msg:`讲师「${lec.name}」当前状态为「${lec.status}」`}
   list.push(item);pushItem(s.id,item);statusCount++
  }
  ;(Array.isArray(s.resourceIds)?s.resourceIds:[]).forEach(rid=>{
   const res=resMap.get(rid)
   if(res&&res.status&&res.status!=='可用'){
    const item={kind:'status',scheduleId:s.id,peerId:'',entityType:'resource',entityId:res.id,entityName:res.name,msg:`${res.kind==='vehicle'?'试驾车':'教室'}「${res.name}」当前状态为「${res.status}」`}
    list.push(item);pushItem(s.id,item);statusCount++
   }
  })
 })

 // 两两日期重叠检测（讲师撞期 + 教室/试驾车撞期）
 for(let i=0;i<active.length;i++){
  for(let j=i+1;j<active.length;j++){
   const a=active[i],b=active[j]
   if(!datesOverlap(a.startDate,a.endDate,b.startDate,b.endDate))continue
   const ovStart=a.startDate>b.startDate?a.startDate:b.startDate
   const ovEnd=a.endDate<b.endDate?a.endDate:b.endDate
   const ovTxt=ovStart===ovEnd?ovStart:`${ovStart} ~ ${ovEnd}`
   if(a.lecturerId&&a.lecturerId===b.lecturerId){
    const lec=lecMap.get(a.lecturerId)
    const lname=lec?lec.name:a.lecturerId
    const item={kind:'lecturer',scheduleId:a.id,peerId:b.id,entityType:'lecturer',entityId:a.lecturerId,entityName:lname,overlap:ovTxt,msg:`讲师「${lname}」在 ${ovTxt} 与「${b.title}」撞期`}
    list.push(item)
    pushItem(a.id,item)
    pushItem(b.id,{...item,scheduleId:b.id,peerId:a.id,msg:`讲师「${lname}」在 ${ovTxt} 与「${a.title}」撞期`})
    lecturerCount++
   }
   const rSetA=new Set(Array.isArray(a.resourceIds)?a.resourceIds:[])
   ;(Array.isArray(b.resourceIds)?b.resourceIds:[]).forEach(rid=>{
    if(!rSetA.has(rid))return
    const res=resMap.get(rid)
    const rname=res?res.name:rid
    const rtype=res?.kind==='vehicle'?'试驾车':'教室'
    const item={kind:'resource',scheduleId:a.id,peerId:b.id,entityType:'resource',entityId:rid,entityName:rname,overlap:ovTxt,msg:`${rtype}「${rname}」在 ${ovTxt} 与「${b.title}」撞期`}
    list.push(item)
    pushItem(a.id,item)
    pushItem(b.id,{...item,scheduleId:b.id,peerId:a.id,msg:`${rtype}「${rname}」在 ${ovTxt} 与「${a.title}」撞期`})
    resourceCount++
   })
  }
 }
 return {byScheduleId,list,lecturerCount,resourceCount,statusCount,total:list.length}
}

function previewScheduleConflicts(draft,schedules,lecturers,resources){
 if(!draft||!draft.startDate||!draft.endDate||draft.status==='已取消')return {byScheduleId:{},list:[],lecturerCount:0,resourceCount:0,statusCount:0,total:0}
 const tempId=draft.id||'__DRAFT__'
 const others=(Array.isArray(schedules)?schedules:[]).filter(s=>s&&s.id!==draft.id)
 const probe={...draft,id:tempId,title:draft.title||'当前草稿排期'}
 const res=detectScheduleConflicts([...others,probe],lecturers,resources)
 const mine=res.byScheduleId[tempId]||[]
 return {
  byScheduleId:{[tempId]:mine},
  list:mine,
  lecturerCount:mine.filter(x=>x.kind==='lecturer').length,
  resourceCount:mine.filter(x=>x.kind==='resource').length,
  statusCount:mine.filter(x=>x.kind==='status').length,
  total:mine.length
 }
}

function budgetSummary(schedules,budgetPlan,quarterFilter='ALL',regionFilter='全部'){
 const plan=budgetPlan||{year:2026,annualTotal:1680000,quarters:{Q1:420000,Q2:480000,Q3:400000,Q4:380000}}
 const qs=['Q1','Q2','Q3','Q4']
 const active=(Array.isArray(schedules)?schedules:[]).filter(s=>s&&s.status!=='已取消'&&(regionFilter==='全部'||!regionFilter||s.region===regionFilter))
 const byQuarter=qs.map(q=>{
  const qItems=active.filter(s=>(s.quarter||quarterOfDate(s.startDate))===q)
  const cap=Number(plan.quarters?.[q]||0)
  const allocated=qItems.reduce((sum,s)=>sum+(Number(s.budget)||0),0)
  const actual=qItems.reduce((sum,s)=>sum+(Number(s.actualCost)||0),0)
  const execRate=cap>0?Math.round((allocated/cap)*100):0
  return {quarter:q,cap,allocated,actual,execRate,overBudget:cap>0&&allocated>cap,count:qItems.length}
 })
 const filtered=quarterFilter==='ALL'?active:active.filter(s=>(s.quarter||quarterOfDate(s.startDate))===quarterFilter)
 const capTotal=quarterFilter==='ALL'?Number(plan.annualTotal||byQuarter.reduce((s,x)=>s+x.cap,0)):Number(plan.quarters?.[quarterFilter]||0)
 const allocatedTotal=filtered.reduce((sum,s)=>sum+(Number(s.budget)||0),0)
 const actualTotal=filtered.reduce((sum,s)=>sum+(Number(s.actualCost)||0),0)
 const execRate=capTotal>0?Math.round((allocatedTotal/capTotal)*100):0
 const overBudget=capTotal>0&&allocatedTotal>capTotal
 return {year:plan.year||2026,capTotal,allocatedTotal,actualTotal,execRate,overBudget,count:filtered.length,byQuarter}
}

/* ---------- 2. 模块一：训战结果与业务指标对照（ROI）---------- */
function getScopedRoiSlots(actor=whoAmI(),vm){
 const all=Array.isArray(db.roiSlots)?db.roiSlots:[]
 const regScope=typeof activeRegionScope==='function'?activeRegionScope():'全国'
 const chScope=typeof activeChannelScope==='function'?activeChannelScope():'全部'
 const stTypeScope=typeof activeStoreTypeScope==='function'?activeStoreTypeScope():'全部'
 return all.filter(s=>{
  if(actor==='manager')return s.store===(typeof managerStore==='function'?managerStore():'')
  if(actor==='regional'){
   const mr=typeof myRegion==='function'?myRegion():''
   if(s.region!==mr)return false
  }else if(regScope&&regScope!=='全国'){
   if(s.region!==regScope)return false
  }
  if(chScope&&chScope!=='全部'){
   const sm=typeof storeMetaOf==='function'?storeMetaOf(s.store):null
   if(sm&&sm.channel!==chScope)return false
  }
  if(stTypeScope&&stTypeScope!=='全部'){
   const sm=typeof storeMetaOf==='function'?storeMetaOf(s.store):null
   if(sm&&sm.storeType!==stTypeScope)return false
  }
  return true
 })
}

function roiTopicGroups(slots,scopedStoreRows){
 const map=new Map()
 slots.forEach(s=>{
  const key=(s.projId||'')+'||'+s.topic
  if(!map.has(key))map.set(key,{key,projId:s.projId||'',topic:s.topic,slots:[],stores:new Set()})
  const g=map.get(key)
  g.slots.push(s)
  if(s.store)g.stores.add(s.store)
 })
 return [...map.values()].map(g=>{
  const proj=g.projId?(db.projects||[]).find(p=>p.id===g.projId):null
  const eff=proj&&typeof projectEffectMetrics==='function'?projectEffectMetrics(proj):null
  const projEns=(db.enrollments||[]).filter(e=>e.projId===g.projId&&e.status!=='已取消'&&(typeof enrollmentInScope==='function'?enrollmentInScope(e):true))
  const gradCnt=projEns.filter(e=>e.grad).length
  const enrGradRate=projEns.length?Math.round(100*gradCnt/projEns.length):null
  const storeMatches=scopedStoreRows.filter(r=>g.stores.has(r.store))
  const storeAvgGrad=storeMatches.filter(r=>r.gradRate!=null).length?Math.round(storeMatches.filter(r=>r.gradRate!=null).reduce((s,r)=>s+r.gradRate,0)/storeMatches.filter(r=>r.gradRate!=null).length):null
  const schBudget=(db.trainingSchedules||[]).filter(sc=>sc.status!=='已取消'&&sc.projId&&sc.projId===g.projId).reduce((s,sc)=>s+(Number(sc.budget)||0),0)
  const toNumPct=v=>{if(v==null)return null;const n=parseFloat(String(v).replace('%',''));return Number.isFinite(n)?Math.round(n):null}
  // 真实培训指标：优先项目真实结业/考试数据，回退覆盖门店真实聚合均值
  const gradRate=eff?.gradRate!=null?toNumPct(eff.gradRate):(enrGradRate!=null?enrGradRate:toNumPct(storeAvgGrad))
  const examPassRate=eff?.examPassRate!=null?toNumPct(eff.examPassRate):(storeMatches.some(r=>r.assessAvg!=null)?Math.round(storeMatches.filter(r=>r.assessAvg!=null).reduce((s,r)=>s+r.assessAvg,0)/storeMatches.filter(r=>r.assessAvg!=null).length):null)
  const coveredPeople=projEns.length||storeMatches.reduce((s,r)=>s+(r.headcount||0),0)
  return {...g,proj,eff,gradRate,examPassRate,coveredPeople,schBudget,storeCount:g.stores.size}
 })
}

function roiMiniBarSvg(slot){
 const b=Number(slot.beforeVal)||0,a=Number(slot.afterVal)||0
 const max=Math.max(b,a,1)
 const bw=Math.max(6,Math.round((b/max)*120))
 const aw=Math.max(6,Math.round((a/max)*120))
 const d=roiDeltaInfo(slot)
 const aColor=d.improved?'#0cad8f':d.unchanged?'#64748b':'#d94342'
 return `<svg class="roi-mini-svg" viewBox="0 0 180 38" width="180" height="38" role="img" aria-label="${esc(slot.metric)} 训前 ${b}${esc(slot.unit)} 训后 ${a}${esc(slot.unit)}">
  <text x="0" y="13" font-size="10.5" fill="#64748b">训前</text>
  <rect x="28" y="4" width="${bw}" height="10" rx="3" fill="#cbd5e1"/>
  <text x="${34+bw}" y="13" font-size="10.5" fill="#475569">${b}${esc(slot.unit)}</text>
  <text x="0" y="31" font-size="10.5" fill="#64748b">训后</text>
  <rect x="28" y="22" width="${aw}" height="10" rx="3" fill="${aColor}"/>
  <text x="${34+aw}" y="31" font-size="10.5" font-weight="700" fill="${aColor}">${a}${esc(slot.unit)}</text>
 </svg>`
}

function statsRoiViewHtml(actor,vm){
 if(!canAccessRoi(actor)){
  return empty('无权访问训战 ROI 对照','当前角色不支持查看训战结果与业务指标对照视图。')
 }
 const roiTab=['topic','store','slots'].includes(view.roiTab)?view.roiTab:'topic'
 const storeRows=Array.isArray(vm?.allStores)?vm.allStores:[]
 const filteredStores=Array.isArray(vm?.storeRows)?vm.storeRows:storeRows
 const slots=getScopedRoiSlots(actor,vm)
 const groups=roiTopicGroups(slots,filteredStores)

 // 4 张动态 KPI 汇总卡
 const rdyVals=filteredStores.map(r=>r.assessAvg).filter(v=>v!=null)
 const avgRdy=rdyVals.length?Math.round(rdyVals.reduce((s,v)=>s+v,0)/rdyVals.length):null
 const gradVals=groups.map(g=>g.gradRate).filter(v=>typeof v==='number'&&Number.isFinite(v))
 const avgGrad=gradVals.length?Math.round(gradVals.reduce((s,v)=>s+v,0)/gradVals.length):null
 const complaintSlots=slots.filter(s=>s.dir==='down'&&s.unit==='单'&&Number(s.beforeVal)>0)
 const avgCompPct=complaintSlots.length?+(complaintSlots.reduce((s,x)=>s+((Number(x.afterVal)-Number(x.beforeVal))/Math.abs(Number(x.beforeVal))*100),0)/complaintSlots.length).toFixed(1):null
 const convSlots=slots.filter(s=>s.metric.includes('转化')&&s.unit==='%')
 const avgConvPp=convSlots.length?+(convSlots.reduce((s,x)=>s+(Number(x.afterVal)-Number(x.beforeVal)),0)/convSlots.length).toFixed(1):null

 const badgeReal=`<span class="roi-badge roi-badge-real">真实计算</span>`
 const badgeDemo=`<span class="roi-badge roi-badge-demo">外部业务参考（示例）</span>`

 const honestyBanner=`<div class="roi-honesty-banner">
  <div class="row wrap" style="gap:8px;align-items:center">
   ${badgeReal}<span>左侧培训指标（结业率、考试通过率、必签率、阅读覆盖、演练/辅导记录、KP 诊断）源自系统真实计算。</span>
  </div>
  <div class="row wrap" style="gap:8px;align-items:center">
   ${badgeDemo}<span>右侧客诉单量、试驾→锁单转化率等外部业务指标为外部业务参考（示例 · 生产态对接 CRM / DMS / 客诉 BI）。相关性对照仅供参考，非唯一因果归因。</span>
  </div>
 </div>`

 const kpiHtml=`<div class="kpis roi-kpis">
  <section class="panel"><div class="between"><span class="muted">覆盖门店 / 考核均分</span>${badgeReal}</div><h1>${filteredStores.length} <small class="muted" style="font-size:14px;font-weight:500">店${avgRdy!=null?' · '+avgRdy+'分':''}</small></h1><small>${actor==='manager'?'当前仅统计本店数据':'联动当前大区/渠道/门店筛选'}</small></section>
  <section class="panel"><div class="between"><span class="muted">专题平均结业/通关率</span>${badgeReal}</div><h1 style="color:#0a9382">${avgGrad!=null?avgGrad+'%':'—'}</h1><small>覆盖 ${groups.length} 个关联专题</small></section>
  <section class="panel"><div class="between"><span class="muted">客诉单量平均变化</span>${badgeDemo}</div><h1 style="color:${avgCompPct!=null&&avgCompPct<0?'#0a9382':'#d97706'}">${avgCompPct!=null?(avgCompPct>0?'+':'')+avgCompPct+'%':'—'}</h1><small>基于 ${complaintSlots.length} 条客诉示例指标</small></section>
  <section class="panel"><div class="between"><span class="muted">试驾转化率平均变化</span>${badgeDemo}</div><h1 style="color:${avgConvPp!=null&&avgConvPp>0?'#0a9382':'#d97706'}">${avgConvPp!=null?(avgConvPp>0?'+':'')+avgConvPp+'pp':'—'}</h1><small>基于 ${convSlots.length} 条转化示例指标</small></section>
 </div>`

 const subNav=`<div class="panel roi-subnav"><div class="between wrap" style="gap:8px">
  <div class="row wrap" style="gap:6px">
   ${[['topic','按专题对照'],['store','按门店对照'],['slots',`示例指标维护 (${slots.length})`]].map(([k,l])=>btn('roiTab',l,'','chip '+(roiTab===k?'selected':''),k)).join('')}
  </div>
  <div class="row wrap" style="gap:8px">
   ${btn('exportRoiCsv','导出 ROI 对照 CSV','file-spreadsheet','outline slim','')}
  </div>
 </div></div>`

 const roiScopeVal=typeof activeRegionScope==='function'?activeRegionScope():'全国'
 const roiCh=typeof activeChannelScope==='function'?activeChannelScope():'全部'
 const roiChLbl=roiCh==='全部'?'全渠道':roiCh==='direct'?'直营':'授权'
 const roiScopeBar=roiTab==='topic'?`<div class="panel roi-scope-bar" style="padding:8px 14px;margin-bottom:10px;display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap"><div class="row wrap" style="gap:6px;align-items:center">${tag('当前口径：'+(roiScopeVal==='全国'?'全国':roiScopeVal+'大区')+' · '+roiChLbl,'purple')}<small class="muted">专题对照指标随上方组织与渠道范围联动</small></div>${roiScopeVal!=='全国'||roiCh!=='全部'?btn('setRegionScope','一键重置全国','rotate-ccw','outline slim','全国'):''}</div>`:''

 let content=''
 if(roiTab==='topic'){
  content=groups.length?`<div class="roi-topic-grid">${groups.map(g=>`
   <section class="panel roi-topic-card">
    <div class="between wrap" style="gap:8px;margin-bottom:10px">
     <div class="row wrap" style="gap:6px">
      <b>${esc(g.topic)}</b>
      ${g.proj?tag(flowLabel(g.proj),flowCls(g.proj)):''}
     </div>
     <small class="muted">${g.projId?esc(g.projId)+' · ':''}覆盖 ${g.storeCount} 店 · ${g.coveredPeople} 人次${g.schBudget?` · 排期预算 ${fmtYuan(g.schBudget)}`:''}</small>
    </div>
    <div class="roi-pair-grid">
     <div class="roi-side roi-side-real">
      <div class="between" style="margin-bottom:8px"><small class="muted"><b>培训执行与通关</b></small>${badgeReal}</div>
      <div class="roi-stat-row">
       <div><small class="muted">结业 / 通关率</small><b style="color:#0a9382">${g.gradRate!=null?g.gradRate+'%':'—'}</b></div>
       <div><small class="muted">考试 / 考核均分</small><b>${g.examPassRate!=null?g.examPassRate+(g.eff?.examPassRate!=null?'%':'分'):'—'}</b></div>
       <div><small class="muted">覆盖人数</small><b>${g.coveredPeople} 人</b></div>
      </div>
      ${g.proj?`<div class="muted" style="font-size:12px;margin-top:8px">项目：${esc(g.proj.name)}</div>`:''}
     </div>
     <div class="roi-side roi-side-demo">
      <div class="between" style="margin-bottom:8px"><small class="muted"><b>外部业务指标前后对比</b></small>${badgeDemo}</div>
      <div class="roi-slot-list">${g.slots.map(sl=>{
       const d=roiDeltaInfo(sl)
       return `<div class="roi-slot-item">
        <div class="between wrap" style="gap:6px">
         <span><b>${esc(sl.metric)}</b> <small class="muted">· ${esc(sl.store)}</small></span>
         ${tag(d.label,d.dirCls)}
        </div>
        <div class="roi-slot-viz">
         ${roiMiniBarSvg(sl)}
         <div class="roi-slot-meta">
          <small class="muted">${esc(sl.period||'训前30天 vs 训后30天')}${sl.controlDelta?' · '+esc(sl.controlDelta):''}</small>
          <small class="muted">${esc(sl.sourceNote||'外部业务参考（示例） · 待对接业务 BI')}</small>
         </div>
        </div>
       </div>`
      }).join('')}</div>
     </div>
    </div>
   </section>
  `).join('')}</div>`:empty('当前范围暂无 ROI 对照数据','请调整上方大区/渠道/门店筛选，或由总部在「示例指标维护」中添加。')
 }else if(roiTab==='store'){
  const quadFilter=view.roiQuad||'ALL'
  const matrixRows=filteredStores.map(st=>{
   const stSlots=slots.filter(sl=>sl.store===st.store)
   const comp=stSlots.find(sl=>sl.dir==='down'&&sl.unit==='单')
   const conv=stSlots.find(sl=>sl.metric.includes('转化')&&sl.unit==='%')
   const compD=comp?roiDeltaInfo(comp):null
   const convD=conv?roiDeltaInfo(conv):null
   const passVal=st.gradRate!=null?st.gradRate:(st.assessAvg!=null?st.assessAvg:0)
   const hasImprove=(compD?.improved)||(convD?.improved)
   let quad='高通关待观察',quadCls='blue'
   if(passVal>=75&&hasImprove){quad='高通关高改善';quadCls='teal'}
   else if(passVal<75){quad='低通关待加强';quadCls='orange'}
   return {...st,comp,compD,conv,convD,quad,quadCls,slotCount:stSlots.length}
  }).filter(r=>quadFilter==='ALL'||r.quad===quadFilter)

  const regionChoices=actor==='regional'?[typeof myRegion==='function'?myRegion():'']:['全部大区',...new Set(storeRows.map(s=>s.region).filter(Boolean))]
  const filterBar=`<div class="between wrap stat-filters" style="gap:8px;margin-bottom:10px">
   <div class="row wrap" style="gap:6px">
    ${[['ALL','全部门店'],['高通关高改善','高通关高改善'],['高通关待观察','高通关待观察'],['低通关待加强','低通关待加强']].map(([k,l])=>btn('roiQuad',l,'','chip '+(quadFilter===k?'selected':''),k)).join('')}
   </div>
   <div class="row wrap" style="gap:8px">
    ${actor==='regional'?tag('大区：'+(typeof myRegion==='function'?myRegion():''),'purple'):`<select data-k="statRegion" aria-label="按大区筛选">${regionChoices.map(v=>`<option value="${esc(v)}" ${vm.filters.region===v?'selected':''}>${v==='全部大区'?'全部大区':esc(v)+'大区'}</option>`).join('')}</select>`}
    <select data-k="statProvince" aria-label="按省份筛选"><option value="">全部省份</option>${vm.provinces.map(v=>`<option value="${esc(v)}" ${vm.filters.province===v?'selected':''}>${esc(v)}</option>`).join('')}</select>
    <small class="muted">共 ${matrixRows.length} 家</small>
   </div>
  </div>`
  content=section('门店训战结果与业务指标对照矩阵',filterBar+
   (matrixRows.length?`<div class="table-wrap"><table class="cms-table roi-store-table">
    <thead><tr>
     <th class="col-sticky" style="min-width:170px">门店 / 大区 / 渠道</th>
     <th>通关/结业率 ${badgeReal}</th>
     <th>必签率 ${badgeReal}</th>
     <th>人均阅读 ${badgeReal}</th>
     <th>客诉单量 (前→后) ${badgeDemo}</th>
     <th>试驾转化 (前→后) ${badgeDemo}</th>
     <th>综合象限</th>
    </tr></thead>
    <tbody>${matrixRows.map(r=>`<tr>
     <td class="col-sticky"><b>${esc(r.store)}</b><div class="muted" style="font-size:12px">${esc(r.region||'')} · ${r.channel==='authorized'?'授权':'直营'}</div></td>
     <td>${r.gradRate!=null?tag(r.gradRate+'%',r.gradRate>=80?'teal':r.gradRate>=60?'blue':'orange'):(r.assessAvg!=null?tag(r.assessAvg+'分','blue'):'<span class="muted">—</span>')}</td>
     <td>${r.signReq?`${tag(r.signRate+'%',r.signRate>=80?'teal':'orange')}`:'<span class="muted">—</span>'}</td>
     <td><b>${r.readPer}</b> 篇</td>
     <td>${r.comp?`<div>${r.comp.beforeVal}→<b>${r.comp.afterVal}</b>${esc(r.comp.unit)}</div><div>${tag(r.compD.label,r.compD.dirCls)}</div>`:'<span class="muted">未配置对照指标</span>'}</td>
     <td>${r.conv?`<div>${r.conv.beforeVal}%→<b>${r.conv.afterVal}%</b></div><div>${tag(r.convD.label,r.convD.dirCls)}</div>`:'<span class="muted">未配置对照指标</span>'}</td>
     <td>${tag(r.quad,r.quadCls)}</td>
    </tr>`).join('')}</tbody>
   </table></div>`:empty('当前筛选暂无门店','请切换象限筛选或大区/省份筛选。')))
 }else{
  const canEdit=canEditRoiSlots(actor)
  const editing=view.roiEditId||null
  const editItem=editing&&editing!=='__NEW__'?(db.roiSlots||[]).find(x=>x.id===editing):null
  const formHtml=canEdit&&editing?roiSlotFormHtml(editItem):''
  const roiSlotQ=norm(view.roiSlotQ||'')
  const filteredSlots=roiSlotQ?slots.filter(sl=>norm((sl.topic||'')+' '+(sl.projId||'')+' '+(sl.store||'')+' '+(sl.region||'')+' '+(sl.metric||'')+' '+(sl.sourceNote||'')).includes(roiSlotQ)):slots
  content=section('外部业务参考（示例）维护',
   `<div class="between wrap" style="gap:8px;margin-bottom:10px">
    <small class="muted">${canEdit?'总部可维护客诉单量、试驾转化率等外部业务示例指标，保存后实时刷新汇总 KPI 与对照视图。':'当前角色为只读视图，仅总部（hq）可新增/修改/删除示例指标。'}</small>
    <div class="row wrap" style="gap:8px">
     <form class="inlineform roi-filter-input${view.roiSlotQ?' has-clear':''}" data-f="roiSlotSearch"><input name="q" value="${esc(view.roiSlotQ||'')}" placeholder="搜专题 / 门店 / 指标关键词">${view.roiSlotQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="roiSlotQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form>
     ${view.roiSlotQ?btn('resetRoiSlotFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}
     ${canEdit?btn('roiNewSlot','新增示例指标','plus','primary slim',''):''}
    </div>
   </div>`+formHtml+
   (filteredSlots.length?`<div class="table-wrap"><table class="cms-table roi-slot-table">
    <thead><tr>
     <th>专题 / 关联项目</th>
     <th>门店 / 大区</th>
     <th>业务指标 ${badgeDemo}</th>
     <th>训前 → 训后</th>
     <th>变化</th>
     <th>观察周期与来源备注</th>
     ${canEdit?'<th style="width:120px;text-align:right">操作</th>':''}
    </tr></thead>
    <tbody>${filteredSlots.map(sl=>{
     const d=roiDeltaInfo(sl)
     return `<tr>
      <td><b>${esc(sl.topic)}</b><div class="muted" style="font-size:11.5px">${sl.projId?esc(sl.projId):'未绑定项目'}</div></td>
      <td>${esc(sl.store)}<div class="muted" style="font-size:11.5px">${esc(sl.region||'')}</div></td>
      <td><b>${esc(sl.metric)}</b><div class="muted" style="font-size:11.5px">${sl.dir==='down'?'越低越好':'越高越好'} · ${esc(sl.unit)}</div></td>
      <td>${sl.beforeVal}${esc(sl.unit)} → <b>${sl.afterVal}${esc(sl.unit)}</b></td>
      <td>${tag(d.label,d.dirCls)}</td>
      <td><div style="font-size:12px">${esc(sl.period||'')}</div><small class="muted">${esc(sl.sourceNote||'')}</small></td>
      ${canEdit?`<td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:4px">${btn('roiEditSlot','编辑','pencil-line','outline slim',sl.id)}${btn('roiDelSlot','删除','trash-2','danger slim',sl.id)}</div></td>`:''}
     </tr>`
    }).join('')}</tbody>
   </table></div>`:empty('暂无示例指标','点击上方按钮新增外部业务参考（示例）数据。')))
 }

 return honestyBanner+kpiHtml+subNav+roiScopeBar+content
}

function roiSlotFormHtml(item){
 const stores=storeChoicesList('hq')
 const projs=db.projects||[]
 const isNew=!item
 return `<form class="roi-inline-form" data-f="saveRoiSlot">
  <div class="between wrap" style="margin-bottom:8px">
   <b>${isNew?'新增外部业务示例指标':'编辑示例指标 · '+esc(item.id)}</b>
   ${btn('roiCancelEdit','取消','','outline slim','')}
  </div>
  <input type="hidden" name="id" value="${esc(item?.id||'')}">
  <div class="roi-form-grid">
   <label class="field"><span>关联学习项目（可选）</span><input type="search" class="sel-filter-inp" data-k="roiOptFilter" data-target="projId" placeholder="筛选项目编号/名称…" autocomplete="off"><select name="projId"><option value="">不关联特定项目</option>${projs.map(p=>`<option value="${esc(p.id)}" ${item?.projId===p.id?'selected':''}>${esc(p.id+' · '+p.name)}</option>`).join('')}</select></label>
   <label class="field"><span>专题名称 *</span><input type="text" name="topic" required value="${esc(item?.topic||'')}" placeholder="如：冬季续航话术专项"></label>
   <label class="field"><span>门店 *</span><input type="search" class="sel-filter-inp" data-k="roiOptFilter" data-target="store" placeholder="筛选门店/大区…" autocomplete="off"><select name="store">${stores.map(s=>`<option value="${esc(s.name)}" ${item?.store===s.name?'selected':''}>${esc(s.name+'（'+s.region+'）')}</option>`).join('')}</select></label>
   <label class="field"><span>业务指标名称 *</span><input type="text" name="metric" required value="${esc(item?.metric||'')}" placeholder="如：续航客诉单量"></label>
   <label class="field"><span>单位 *</span><select name="unit">${['单','%','分'].map(u=>`<option value="${u}" ${(item?.unit||'单')===u?'selected':''}>${u}</option>`).join('')}</select></label>
   <label class="field"><span>改善方向 *</span><select name="dir"><option value="down" ${(item?.dir||'down')==='down'?'selected':''}>越低越好（如客诉）</option><option value="up" ${item?.dir==='up'?'selected':''}>越高越好（如转化率）</option></select></label>
   <label class="field"><span>训前数值 *</span><input type="number" step="any" name="beforeVal" required value="${item?.beforeVal??''}"></label>
   <label class="field"><span>训后数值 *</span><input type="number" step="any" name="afterVal" required value="${item?.afterVal??''}"></label>
   <label class="field"><span>对照组参考（可选）</span><input type="text" name="controlDelta" value="${esc(item?.controlDelta||'')}" placeholder="如：对照组 +1%"></label>
   <label class="field"><span>观察周期</span><input type="text" name="period" value="${esc(item?.period||'训前30天 vs 训后30天')}"></label>
   <label class="field" style="grid-column:1/-1"><span>数据来源说明</span><input type="text" name="sourceNote" value="${esc(item?.sourceNote||'外部业务参考（示例） · 待对接客诉工单/DMS 系统')}"></label>
  </div>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">
   ${btn('roiCancelEdit','取消','','outline slim','')}
   <button type="submit" class="primary slim">保存示例指标</button>
  </div>
 </form>`
}

/* ---------- 3. 模块二：讲师库 / 教室与试驾车 / 年度培训计划 ---------- */
function getScopedSchedules(actor=whoAmI()){
 const all=Array.isArray(db.trainingSchedules)?db.trainingSchedules:[]
 if(actor==='manager'){
  const ms=typeof managerStore==='function'?managerStore():''
  return all.filter(s=>s.store===ms)
 }
 if(actor==='regional'){
  const mr=typeof myRegion==='function'?myRegion():''
  return all.filter(s=>s.region===mr)
 }
 return all
}
function getScopedLecturers(actor=whoAmI()){
 const all=Array.isArray(db.lecturers)?db.lecturers:[]
 if(actor==='manager'){
  const ms=typeof managerStore==='function'?managerStore():''
  const usedIds=new Set(getScopedSchedules(actor).map(s=>s.lecturerId))
  return all.filter(l=>l.store===ms||usedIds.has(l.id))
 }
 if(actor==='regional'){
  const mr=typeof myRegion==='function'?myRegion():''
  return all.filter(l=>l.region===mr)
 }
 return all
}
function getScopedResources(actor=whoAmI()){
 const all=Array.isArray(db.resources)?db.resources:[]
 if(actor==='manager'){
  const ms=typeof managerStore==='function'?managerStore():''
  return all.filter(r=>r.store===ms)
 }
 if(actor==='regional'){
  const mr=typeof myRegion==='function'?myRegion():''
  return all.filter(r=>r.region===mr)
 }
 return all
}

function projectsResourcesTabHtml(forceTab=null){
 const actor=whoAmI()
 if(!canViewResourcesTab(actor)){
  return empty('无权访问讲师与排期资源','当前角色仅可查看公开项目与日历负载。')
 }
 const rTab=forceTab||(['plan','lecturers','resources','load'].includes(view.resTab)?view.resTab:'plan')
 const allSch=Array.isArray(db.trainingSchedules)?db.trainingSchedules:[]
 const allLec=Array.isArray(db.lecturers)?db.lecturers:[]
 const allRes=Array.isArray(db.resources)?db.resources:[]
 // 冲突检测基于全局排期（保证跨大区借调讲师或试驾车冲突同样被发现）
 const conf=detectScheduleConflicts(allSch,allLec,allRes)
 const scopedSch=getScopedSchedules(actor)
 const scopedLec=getScopedLecturers(actor)
 const scopedRes=getScopedResources(actor)
 const scopedConfCount=scopedSch.filter(s=>conf.byScheduleId[s.id]?.length).length

 const subNav=`<div class="panel roi-subnav"><div class="between wrap" style="gap:8px">
  <div class="row wrap" style="gap:6px">
   ${[['plan',`排期与预算 (${scopedSch.length}${scopedConfCount?' · '+scopedConfCount+' 冲突':''})`],['lecturers',`认证内训师 (${scopedLec.length})`],['resources',`教室与试驾车 (${scopedRes.length})`],['load','门店负荷']].map(([k,l])=>btn('resTab',l,'','chip '+(rTab===k?'selected':''),k)).join('')}
  </div>
  <small class="muted">${actor==='hq'?'总部可全局维护预算、讲师、资源与排期':actor==='regional'?'已锁定本大区（'+(typeof myRegion==='function'?myRegion():'')+'）维护权限':'门店店长只读视图'}</small>
 </div></div>`

 if(rTab==='load')return subNav+(typeof projectLoadSubHtml==='function'?projectLoadSubHtml():'')
 if(rTab==='lecturers')return subNav+lecturersSubHtml(actor,scopedLec,allSch,conf)
 if(rTab==='resources')return subNav+resourcesSubHtml(actor,scopedRes,allSch,conf)
 return subNav+planSubHtml(actor,scopedSch,allLec,allRes,conf)
}

function planSubHtml(actor,scopedSch,allLec,allRes,conf){
 const qFilter=['ALL','Q1','Q2','Q3','Q4'].includes(view.planQuarter)?view.planQuarter:'ALL'
 const isMgr=actor==='manager'||(typeof isManager==='function'&&isManager())
 const regFilter=actor==='regional'?(typeof myRegion==='function'?myRegion():''):(isMgr?'全部':(view.planRegion||'全部'))
 const planStatus=view.planStatus||'全部'
 const planQ=norm(view.planQ||'')
 const conflictOnly=!!view.planConflictOnly
 const lecMap=new Map(allLec.map(l=>[l.id,l]))
 const resMap=new Map(allRes.map(r=>[r.id,r]))

 const list=scopedSch.filter(s=>{
  const qOk=qFilter==='ALL'||(s.quarter||quarterOfDate(s.startDate))===qFilter
  const rOk=regFilter==='全部'||!regFilter||s.region===regFilter
  const stOk=planStatus==='全部'||s.status===planStatus
  const lec=lecMap.get(s.lecturerId)
  const rNamesTxt=(s.resourceIds||[]).map(rid=>resMap.get(rid)?.name||'').join(' ')
  const kwOk=!planQ||norm((s.title||'')+' '+(s.projId||'')+' '+(s.store||'')+' '+(s.region||'')+' '+(lec?.name||s.lecturerId||'')+' '+rNamesTxt).includes(planQ)
  const cOk=!conflictOnly||!!conf.byScheduleId[s.id]?.length
  return qOk&&rOk&&stOk&&kwOk&&cOk
 }).sort((a,b)=>String(a.startDate||'').localeCompare(String(b.startDate||'')))

 const bs=budgetSummary(scopedSch,db.trainingBudgetPlan,qFilter,actor==='regional'?'全部':regFilter)
 const scopedIdSet=new Set(scopedSch.map(s=>s.id))
 const scopedEvents=(conf.list||[]).filter(ev=>scopedIdSet.has(ev.scheduleId)||(ev.peerId&&scopedIdSet.has(ev.peerId)))
 const seenEvKey=new Set()
 let lecCnt=0,resCnt=0,stCnt=0
 scopedEvents.forEach(ev=>{
  const pairKey=ev.peerId?[ev.scheduleId,ev.peerId].sort().join('~'):ev.scheduleId
  const key=`${ev.kind}|${ev.entityId||''}|${pairKey}`
  if(seenEvKey.has(key))return
  seenEvKey.add(key)
  if(ev.kind==='lecturer')lecCnt++
  else if(ev.kind==='resource')resCnt++
  else if(ev.kind==='status')stCnt++
 })
 const totalEvents=lecCnt+resCnt+stCnt
 const confSchCount=scopedSch.filter(s=>conf.byScheduleId[s.id]?.length).length
 const canWrite=actor==='hq'||actor==='regional'
 const canBudget=canEditBudgetPlan(actor)

 const kpis=`<div class="kpis roi-kpis">
  <section class="panel"><div class="between"><span class="muted">${qFilter==='ALL'?bs.year+' 年度':bs.year+' '+qFilter}预算总额</span>${canBudget?btn('planEditBudget','调整预算','pencil-line','link blueText',''):''}</div><h1>${fmtYuan(bs.capTotal)}</h1><small>${bs.count} 条有效排期</small></section>
  <section class="panel"><div class="between"><span class="muted">已分配预算 / 执行率</span>${bs.overBudget?tag('超预算预警','red'):tag(bs.execRate+'%','teal')}</div><h1 style="color:${bs.overBudget?'#d94342':'#0f172a'}">${fmtYuan(bs.allocatedTotal)}</h1><small>${bs.overBudget?'超出 '+fmtYuan(bs.allocatedTotal-bs.capTotal):'剩余 '+fmtYuan(Math.max(0,bs.capTotal-bs.allocatedTotal))}</small></section>
  <section class="panel"><div class="muted">实际已发生费用</div><h1>${fmtYuan(bs.actualTotal)}</h1><small>占预算 ${bs.capTotal>0?Math.round(bs.actualTotal/bs.capTotal*100):0}%</small></section>
  <section class="panel plan-kpi-click" data-a="planToggleConflict" role="button" tabindex="0" title="点击筛选冲突排期"><div class="between"><span class="muted">档期冲突 / 异常预警</span>${confSchCount?tag('点击筛选','red'):tag('正常','teal')}</div><h1 style="color:${confSchCount?'#d94342':'#0a9382'}">${confSchCount}</h1><small>涉及 ${confSchCount} 场排期（共 ${totalEvents} 项：讲师 ${lecCnt} · 资源 ${resCnt} · 状态 ${stCnt}）</small></section>
 </div>`

 const budgetForm=canBudget&&view.planBudgetEditing?`<form class="roi-inline-form" data-f="saveBudgetPlan">
  <div class="between wrap" style="margin-bottom:8px"><b>调整年度 / 季度总预算基准（元）</b>${btn('planCancelBudget','取消','','outline slim','')}</div>
  <div class="roi-form-grid">
   <label class="field"><span>Q1 预算 (元)</span><input type="number" name="Q1" min="0" value="${bs.byQuarter[0].cap}" required></label>
   <label class="field"><span>Q2 预算 (元)</span><input type="number" name="Q2" min="0" value="${bs.byQuarter[1].cap}" required></label>
   <label class="field"><span>Q3 预算 (元)</span><input type="number" name="Q3" min="0" value="${bs.byQuarter[2].cap}" required></label>
   <label class="field"><span>Q4 预算 (元)</span><input type="number" name="Q4" min="0" value="${bs.byQuarter[3].cap}" required></label>
  </div>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">
   ${btn('planCancelBudget','取消','','outline slim','')}
   <button type="submit" class="primary slim">保存预算基准</button>
  </div>
 </form>`:''

 const qBarsHtml=`<section class="panel"><div class="between wrap" style="margin-bottom:10px"><h4>季度预算执行对比（Q1–Q4）</h4><small class="muted">橙/红条为已分配预算 · 绿条为实际已发生</small></div>
  <div class="plan-qbars">${bs.byQuarter.map(qb=>{
   const maxV=Math.max(qb.cap,qb.allocated,qb.actual,1)
   const allocW=Math.min(100,Math.round(qb.allocated/maxV*100))
   const actW=Math.min(100,Math.round(qb.actual/maxV*100))
   return `<div class="plan-qbar-card${qFilter===qb.quarter?' is-active':''}">
    <div class="between"><b>${qb.quarter}</b>${qb.overBudget?tag('超支 '+qb.execRate+'%','red'):tag(qb.execRate+'%','blue')}</div>
    <div class="muted" style="font-size:11.5px;margin:4px 0">基准 ${fmtYuan(qb.cap)} · ${qb.count} 场</div>
    <div class="plan-bar-track"><i style="width:${allocW}%;background:${qb.overBudget?'#d94342':'#f35d13'}"></i></div>
    <div class="plan-bar-track"><i style="width:${actW}%;background:#0cad8f"></i></div>
    <div class="between" style="font-size:11px;color:#475569;margin-top:4px"><span>分配 ${fmtYuan(qb.allocated)}</span><span>实际 ${fmtYuan(qb.actual)}</span></div>
   </div>`
  }).join('')}</div>
 </section>`

 // 甘特日历（年度 12 个月 / 季度 3 个月）
 const months=qFilter==='ALL'?[1,2,3,4,5,6,7,8,9,10,11,12]:qFilter==='Q1'?[1,2,3]:qFilter==='Q2'?[4,5,6]:qFilter==='Q3'?[7,8,9]:[10,11,12]
 const minMonth=months[0],maxMonth=months[months.length-1]
 const spanStart=Date.UTC(2026,minMonth-1,1)
 const spanEnd=Date.UTC(2026,maxMonth,0)+86399000
 const parseMs=s=>{const p=String(s||'').split('-').map(Number);return p.length===3?Date.UTC(p[0],p[1]-1,p[2]):spanStart}
 const ganttHtml=section(`${qFilter==='ALL'?'2026 年度（12 个月）':'2026 '+qFilter+'（3 个月）'}培训排期甘特日历`,
  list.length?`<div class="table-wrap"><div class="gantt-wrap" style="min-width:${qFilter==='ALL'?'780px':'560px'}">
   <div class="gantt-head">
    <div class="gantt-label">排期 / 讲师 / 门店</div>
    <div class="gantt-months" style="grid-template-columns:repeat(${months.length},1fr)">${months.map(m=>`<div>${m}月</div>`).join('')}</div>
   </div>
   ${list.map(s=>{
    const cs=conf.byScheduleId[s.id]||[]
    const isConf=cs.length>0
    const lec=lecMap.get(s.lecturerId)
    const stMs=Math.max(spanStart,parseMs(s.startDate))
    const enMs=Math.min(spanEnd,parseMs(s.endDate)+86399000)
    const total=Math.max(1,spanEnd-spanStart)
    const leftPct=Math.max(0,Math.min(96,((stMs-spanStart)/total)*100))
    const widthPct=Math.max(3.5,Math.min(100-leftPct,((enMs-stMs)/total)*100))
    const stCls=s.status==='已完成'?'is-done':s.status==='进行中'?'is-doing':s.status==='已取消'?'is-cancel':'is-plan'
    const tip=`${s.title} | ${s.startDate}~${s.endDate} | 讲师：${lec?.name||s.lecturerId}${isConf?' | 冲突：'+cs.map(x=>x.msg).join('；'):''}`
    return `<div class="gantt-row">
     <div class="gantt-label">
      <div class="between" style="gap:4px"><b class="gantt-title" title="${esc(s.title)}">${esc(s.title)}</b>${isConf?`<span class="gantt-conf-badge">⚠ 冲突</span>`:''}</div>
      <small class="muted">${esc(lec?.name||'未指定')} · ${esc(s.store)}</small>
     </div>
     <div class="gantt-track" title="${esc(tip)}">
      <div class="gantt-grid-lines" style="grid-template-columns:repeat(${months.length},1fr)">${months.map(()=>'<i></i>').join('')}</div>
      <button type="button" class="gantt-bar ${stCls}${isConf?' is-conflict':''}" style="left:${leftPct.toFixed(2)}%;width:${widthPct.toFixed(2)}%" ${canWrite&&canManageScheduleScope(s.region,actor)?`data-a="planEditSchedule" data-v="${esc(s.id)}"`:''} title="${esc(tip)}">${esc(s.startDate.slice(5))}</button>
     </div>
    </div>`
   }).join('')}
  </div></div>`:empty('当前筛选暂无排期','可切换季度或关闭「仅看冲突」查看全部排期。'))

 const editSchId=view.planEditId||null
 const editSch=editSchId&&editSchId!=='__NEW__'?(db.trainingSchedules||[]).find(x=>x.id===editSchId):null
 const scheduleFormHtml=canWrite&&editSchId?scheduleInlineFormHtml(actor,editSch,allLec,allRes):''

 const regChoices=['全部',...(typeof REGION_LIST!=='undefined'?REGION_LIST:['华东','华北','华南','华中','西南','西北','东北'])]
 const planDirty=qFilter!=='ALL'||(!isMgr&&actor!=='regional'&&regFilter!=='全部')||planStatus!=='全部'||!!planQ||conflictOnly
 const toolbar=`<div class="between wrap" style="gap:8px;margin-bottom:10px">
  <div class="row wrap" style="gap:6px">
   ${[['ALL','全部全年'],['Q1','Q1'],['Q2','Q2'],['Q3','Q3'],['Q4','Q4']].map(([k,l])=>btn('planQuarter',l,'','chip '+(qFilter===k?'selected':''),k)).join('')}
   ${actor==='regional'?tag('大区：'+regFilter,'purple'):isMgr?managerScopeBadgeHtml():`<select data-k="planRegion" aria-label="按大区筛选">${regChoices.map(r=>`<option value="${esc(r)}" ${regFilter===r?'selected':''}>${r==='全部'?'全部大区':esc(r)+'大区'}</option>`).join('')}</select>`}
   <select data-k="planStatus" aria-label="排期状态筛选">${['全部','计划中','进行中','已完成','已取消'].map(st=>`<option value="${st}" ${planStatus===st?'selected':''}>${st==='全部'?'全部状态':st}</option>`).join('')}</select>
   <label class="chkchip"><input type="checkbox" data-k="planConflictOnly" ${conflictOnly?'checked':''}>仅看冲突 (${confSchCount})</label>
   ${planDirty?btn('resetPlanFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}
  </div>
  <div class="row wrap" style="gap:8px">
   <form class="inlineform roi-filter-input${view.planQ?' has-clear':''}" data-f="planSearch"><input name="q" value="${esc(view.planQ||'')}" placeholder="搜排期 / 讲师 / 门店 / 项目 ID">${view.planQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="planQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form>
   ${btn('exportScheduleCsv','导出排期 CSV','file-spreadsheet','outline slim','')}
   ${canWrite?btn('planNewSchedule','新增排期','plus','primary slim',''):''}
  </div>
 </div>`

 const tableHtml=section('排期明细与冲突处理',scheduleFormHtml+
  (list.length?`<div class="table-wrap"><table class="cms-table plan-sch-table">
   <thead><tr>
    <th style="min-width:190px">排期标题 / 关联项目</th>
    <th>日期 / 季度</th>
    <th>讲师</th>
    <th>教室 / 试驾车</th>
    <th>门店 / 大区</th>
    <th>预算 / 实际</th>
    <th>状态 / 冲突</th>
    ${canWrite?'<th style="width:215px;text-align:right">操作</th>':''}
   </tr></thead>
   <tbody>${list.map(s=>{
    const cs=conf.byScheduleId[s.id]||[]
    const lec=lecMap.get(s.lecturerId)
    const rNames=(s.resourceIds||[]).map(rid=>resMap.get(rid)?.name||rid)
    const canRowEdit=canManageScheduleScope(s.region,actor)
    return `<tr class="${cs.length?'row-conflict':''}">
     <td><b>${esc(s.title)}</b><div class="muted" style="font-size:11.5px">${esc(s.id)}${s.projId?' · '+esc(s.projId):''}</div></td>
     <td><div>${esc(s.startDate)} ~ ${esc(s.endDate)}</div><small class="muted">${esc(s.quarter||quarterOfDate(s.startDate))}</small></td>
     <td>${esc(lec?.name||s.lecturerId||'—')}${lec&&lec.status!=='可排期'?`<div>${tag(lec.status,'red')}</div>`:''}</td>
     <td>${rNames.length?rNames.map(n=>`<div style="font-size:12px">${esc(n)}</div>`).join(''):'<span class="muted">—</span>'}</td>
     <td>${esc(s.store)}<div class="muted" style="font-size:11.5px">${esc(s.region)}</div></td>
     <td><div>${fmtYuan(s.budget)}</div><small class="muted">实 ${fmtYuan(s.actualCost)}</small></td>
     <td>${tag(s.status,s.status==='已完成'?'teal':s.status==='进行中'?'blue':s.status==='已取消'?'gray':'orange')}${cs.length?`<div style="margin-top:4px">${cs.map(c=>`<div class="conf-inline-tip">⚠ ${esc(c.msg)}</div>`).join('')}</div>`:''}</td>
     ${canWrite?`<td style="text-align:right">${canRowEdit?`<div class="row" style="justify-content:flex-end;gap:4px;flex-wrap:wrap">${btn('planEditSchedule','编辑','pencil-line','outline slim',s.id)}${s.status!=='已取消'?btn('planCancelSchedule','取消','x','outline slim',s.id):''}${(s.status==='已取消'||s.status==='计划中')?btn('planDelSchedule','删除','trash-2','danger slim',s.id):''}</div>`:'<span class="muted">跨区只读</span>'}</td>`:''}
    </tr>`
   }).join('')}</tbody>
  </table></div>`:empty('暂无匹配排期','请调整筛选条件或新增排期。')))

 const planFilterChip=planQ?`<div class="plan-active-filter" style="margin-bottom:8px"><button type="button" class="chip selected" data-a="clearPlanScheduleFilter" title="点击一键清除讲师/资源/关键词筛选">${esc(view.planFilterLabel||('关键词：'+view.planQ))} · 点击清除 ×</button></div>`:''
 return planFilterChip+toolbar+kpis+budgetForm+ganttHtml+qBarsHtml+tableHtml
}

function projClassOptionsForSchedule(projId,curClassName=''){
 const proj=(db.projects||[]).find(p=>p.id===projId)
 const cls=Array.isArray(proj?.classes)?proj.classes.filter(c=>typeof c==='string'):[]
 return `<option value="">不指定（按排期标题/班次匹配）</option>`+cls.map(c=>`<option value="${esc(c)}" ${curClassName===c?'selected':''}>${esc(c)}</option>`).join('')
}

function scheduleInlineFormHtml(actor,item,allLec,allRes){
 const isNew=!item
 const stores=storeChoicesList(actor)
 const defRegion=actor==='regional'?(typeof myRegion==='function'?myRegion():'华东'):(item?.region||stores[0]?.region||'华东')
 const defStart=item?.startDate||'2026-12-16'
 const defEnd=item?.endDate||'2026-12-18'
 const defLecId=item?.lecturerId||(allLec[0]?.id||'')
 const defResSet=new Set(Array.isArray(item?.resourceIds)?item.resourceIds:[])
 const draft={id:item?.id||'',title:item?.title||'',startDate:defStart,endDate:defEnd,lecturerId:defLecId,resourceIds:[...defResSet],status:item?.status||'计划中'}
 const prev=previewScheduleConflicts(draft,db.trainingSchedules||[],allLec,allRes)
 return `<form class="roi-inline-form plan-sch-form" id="planScheduleForm" data-f="saveSchedule">
  <div class="between wrap" style="margin-bottom:8px">
   <b>${isNew?'新增培训排期':'编辑排期 · '+esc(item.id)}</b>
   ${btn('planCancelEdit','收起','','outline slim','')}
  </div>
  <input type="hidden" name="id" value="${esc(item?.id||'')}">
  <div id="planConflictPreview">${scheduleConflictPreviewHtml(prev)}</div>
  <div class="roi-form-grid">
   <label class="field"><span>排期标题 *</span><input type="text" name="title" required value="${esc(item?.title||'')}" placeholder="如：冬季续航专项华东 2 班"></label>
   <label class="field"><span>绑定学习项目（可选）</span><input type="search" class="sel-filter-inp" data-k="roiOptFilter" data-target="projId" placeholder="筛选项目编号/名称…" autocomplete="off"><select name="projId" data-plan-proj-sel="1"><option value="">不绑定</option>${(db.projects||[]).map(p=>`<option value="${esc(p.id)}" ${item?.projId===p.id?'selected':''}>${esc(p.id+' · '+p.name)}</option>`).join('')}</select></label>
   <label class="field"><span>对应项目班次（可选）</span><select name="className" data-plan-class-sel="1">${projClassOptionsForSchedule(item?.projId||'',item?.className||'')}</select></label>
   <label class="field"><span>开始日期 *</span><input type="date" name="startDate" required value="${esc(defStart)}" data-plan-live="1"></label>
   <label class="field"><span>结束日期 *</span><input type="date" name="endDate" required value="${esc(defEnd)}" data-plan-live="1"></label>
   <label class="field"><span>所属大区 *</span><select name="region" ${actor==='regional'?'disabled':''}>${(typeof REGION_LIST!=='undefined'?REGION_LIST:['华东','华北','华南','华中','西南','西北','东北']).map(r=>`<option value="${esc(r)}" ${defRegion===r?'selected':''}>${esc(r)}</option>`).join('')}</select>${actor==='regional'?`<input type="hidden" name="region" value="${esc(defRegion)}">`:''}</label>
   <label class="field"><span>承办门店 *</span><input type="search" class="sel-filter-inp" data-k="roiOptFilter" data-target="store" placeholder="筛选门店/大区…" autocomplete="off"><select name="store">${stores.map(s=>`<option value="${esc(s.name)}" ${item?.store===s.name?'selected':''}>${esc(s.name+'（'+s.region+'）')}</option>`).join('')}</select></label>
   <label class="field"><span>授课讲师 *</span><input type="search" class="sel-filter-inp" data-k="roiOptFilter" data-target="lecturerId" placeholder="筛选讲师姓名/等级…" autocomplete="off"><select name="lecturerId" data-plan-live="1">${allLec.map(l=>`<option value="${esc(l.id)}" ${defLecId===l.id?'selected':''}>${esc(l.name+' · '+l.level+'（'+l.status+'）')}</option>`).join('')}</select></label>
   <label class="field"><span>排期状态</span><select name="status" data-plan-live="1">${['计划中','进行中','已完成','已取消'].map(st=>`<option value="${st}" ${(item?.status||'计划中')===st?'selected':''}>${st}</option>`).join('')}</select></label>
   <label class="field"><span>预算金额 (元)</span><input type="number" name="budget" min="0" value="${item?.budget??100000}"></label>
   <label class="field"><span>实际费用 (元)</span><input type="number" name="actualCost" min="0" value="${item?.actualCost??0}"></label>
  </div>
  <div class="field" style="margin-top:8px">
   <span>选择教室与试驾车资源（可多选，实时预检撞期）</span>
   <input type="search" class="sel-filter-inp roi-filter-bar" data-k="roiCheckFilter" placeholder="搜索资源名称 / 编号 / 车牌 / 状态…" autocomplete="off" aria-label="筛选资源">
   <div class="roi-check-grid">${allRes.map(r=>`<label class="roi-check-item" data-q="${esc(norm(r.name+' '+(r.plateOrCode||'')+' '+r.status+' '+(r.store||'')))}"><input type="checkbox" name="resourceIds" value="${esc(r.id)}" ${defResSet.has(r.id)?'checked':''} data-plan-live="1"><span>${r.kind==='vehicle'?'🚗':'🏫'} ${esc(r.name)} <small class="muted">(${esc(r.status)})</small></span></label>`).join('')}</div>
  </div>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">
   ${btn('planCancelEdit','取消','','outline slim','')}
   <button type="submit" class="primary slim">保存排期</button>
  </div>
 </form>`
}

function scheduleConflictPreviewHtml(prev){
 if(!prev||!prev.total){
  return `<div class="plan-preview-ok">✓ 实时冲突预检通过：当前日期、讲师与所选资源均无撞期或状态异常。</div>`
 }
 return `<div class="plan-preview-warn">
  <b>⚠ 实时冲突预检发现 ${prev.total} 项提醒：</b>
  <ul>${prev.list.map(it=>`<li>${esc(it.msg)}</li>`).join('')}</ul>
 </div>`
}

function updateLiveSchedulePreview(){
 const form=$('#planScheduleForm')
 const box=$('#planConflictPreview')
 if(!form||!box)return
 const id=form.querySelector('[name="id"]')?.value||''
 const title=form.querySelector('[name="title"]')?.value||'当前草稿排期'
 const startDate=form.querySelector('[name="startDate"]')?.value||''
 const endDate=form.querySelector('[name="endDate"]')?.value||''
 const lecturerId=form.querySelector('[name="lecturerId"]')?.value||''
 const status=form.querySelector('[name="status"]')?.value||'计划中'
 const resourceIds=[...form.querySelectorAll('[name="resourceIds"]:checked')].map(el=>el.value)
 const prev=previewScheduleConflicts({id,title,startDate,endDate,lecturerId,resourceIds,status},db.trainingSchedules||[],db.lecturers||[],db.resources||[])
 box.innerHTML=scheduleConflictPreviewHtml(prev)
}

function lecturersSubHtml(actor,scopedLec,allSch,conf){
 const isMgr=actor==='manager'||(typeof isManager==='function'&&isManager())
 const regF=actor==='regional'?(typeof myRegion==='function'?myRegion():''):(isMgr?'全部':(view.lecRegion||'全部'))
 const lvF=view.lecLevel||'全部'
 const stF=view.lecStatus||'全部'
 const q=norm(view.lecQ||'')
 const list=scopedLec.filter(l=>{
  if(regF!=='全部'&&l.region!==regF)return false
  if(lvF!=='全部'&&l.level!==lvF)return false
  if(stF!=='全部'&&l.status!==stF)return false
  if(q&&!norm(l.name+l.level+l.region+l.store+(l.courses||[]).join('')+(l.kps||[]).map(kpNameOf).join('')).includes(q))return false
  return true
 })
 const canWrite=actor==='hq'||actor==='regional'
 const editId=view.lecEditId||null
 const editItem=editId&&editId!=='__NEW__'?(db.lecturers||[]).find(x=>x.id===editId):null
 const formHtml=canWrite&&editId?lecturerInlineFormHtml(actor,editItem):''

 const lecDirty=(!isMgr&&actor!=='regional'&&regF!=='全部')||lvF!=='全部'||stF!=='全部'||!!q
 const toolbar=`<div class="between wrap" style="gap:8px;margin-bottom:10px">
  <div class="row wrap" style="gap:6px">
   ${actor==='regional'?tag('大区：'+regF,'purple'):isMgr?managerScopeBadgeHtml():`<select data-k="lecRegion" aria-label="大区筛选"><option value="全部">全部大区</option>${(typeof REGION_LIST!=='undefined'?REGION_LIST:[]).map(r=>`<option value="${esc(r)}" ${regF===r?'selected':''}>${esc(r)}</option>`).join('')}</select>`}
   <select data-k="lecLevel" aria-label="等级筛选"><option value="全部">全部等级</option>${['总部金牌认证','大区认证内训师','门店带教导师'].map(lv=>`<option value="${esc(lv)}" ${lvF===lv?'selected':''}>${esc(lv)}</option>`).join('')}</select>
   <select data-k="lecStatus" aria-label="状态筛选"><option value="全部">全部状态</option>${['可排期','暂停排期'].map(st=>`<option value="${esc(st)}" ${stF===st?'selected':''}>${esc(st)}</option>`).join('')}</select>
   <form class="inlineform roi-filter-input${view.lecQ?' has-clear':''}" data-f="lecSearch"><input type="search" name="q" data-k="lecQ" value="${esc(view.lecQ||'')}" placeholder="搜索姓名 / 课程 / 知识点">${view.lecQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="lecQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form>
   ${lecDirty?btn('resetLecFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}
  </div>
  ${canWrite?btn('lecNew','新增认证讲师','plus','primary slim',''):''}
 </div>`

 return section('认证内训师池',toolbar+formHtml+
  (list.length?`<div class="table-wrap"><table class="cms-table">
   <thead><tr>
    <th style="min-width:150px">讲师 / 认证等级</th>
    <th>大区 / 归属门店</th>
    <th style="min-width:180px">可授知识点（KP）</th>
    <th>可授课程</th>
    <th>评分 / 场次</th>
    <th>排期 / 状态</th>
    <th style="width:245px;text-align:right">操作</th>
   </tr></thead>
   <tbody>${list.map(l=>{
    const lSch=allSch.filter(s=>s.status!=='已取消'&&s.lecturerId===l.id)
    const lConf=lSch.filter(s=>(conf.byScheduleId[s.id]||[]).some(c=>c.entityId===l.id||c.kind==='lecturer')).length
    const canRow=canManageScheduleScope(l.region,actor)
    return `<tr>
     <td><b>${esc(l.name)}</b><div style="margin-top:3px">${tag(l.level,l.level==='总部金牌认证'?'orange':l.level==='大区认证内训师'?'blue':'gray')}</div></td>
     <td>${esc(l.region)}<div class="muted" style="font-size:11.5px">${esc(l.store)}</div></td>
     <td><div class="row wrap" style="gap:4px">${(l.kps||[]).map(k=>tag(kpNameOf(k),'purple')).join('')||'<span class="muted">—</span>'}</div></td>
     <td>${(l.courses||[]).map(c=>`<div style="font-size:12px">${esc(c)}</div>`).join('')||'<span class="muted">—</span>'}</td>
     <td><b>★ ${Number(l.rating||4.8).toFixed(1)}</b><div class="muted" style="font-size:11.5px">累计 ${l.sessions||0} 场</div></td>
     <td>${tag(l.status,l.status==='可排期'?'teal':'red')}<div class="muted" style="font-size:11.5px;margin-top:3px">${lSch.length} 场在排${lConf?` · <span style="color:#d94342"><b>${lConf} 冲突</b></span>`:''}</div></td>
     <td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:4px">${btn('lecViewSchedule','看档期','calendar-days','link blueText',l.id)}${canRow?btn('lecEdit','编辑','pencil-line','outline slim',l.id):''}${canRow?btn('lecToggleStatus',l.status==='可排期'?'暂停':'启用','','outline slim',l.id):''}${canRow?btn('lecDelete','删除','trash-2','danger slim',l.id):''}</div></td>
    </tr>`
   }).join('')}</tbody>
  </table></div>`:empty('暂无匹配讲师','请调整筛选条件或新增讲师。')))
}

function lecturerInlineFormHtml(actor,item){
 const isNew=!item
 const stores=storeChoicesList(actor)
 const defRegion=actor==='regional'?(typeof myRegion==='function'?myRegion():'华东'):(item?.region||stores[0]?.region||'华东')
 const kpSet=new Set(Array.isArray(item?.kps)?item.kps:[])
 return `<form class="roi-inline-form" data-f="saveLecturer">
  <div class="between wrap" style="margin-bottom:8px"><b>${isNew?'新增认证内训师':'编辑讲师 · '+esc(item.name)}</b>${btn('lecCancelEdit','收起','','outline slim','')}</div>
  <input type="hidden" name="id" value="${esc(item?.id||'')}">
  <div class="roi-form-grid">
   <label class="field"><span>讲师姓名 *</span><input type="text" name="name" required value="${esc(item?.name||'')}" placeholder="请输入姓名"></label>
   <label class="field"><span>认证等级 *</span><select name="level">${['总部金牌认证','大区认证内训师','门店带教导师'].map(lv=>`<option value="${lv}" ${(item?.level||'大区认证内训师')===lv?'selected':''}>${lv}</option>`).join('')}</select></label>
   <label class="field"><span>所属大区 *</span><select name="region" ${actor==='regional'?'disabled':''}>${(typeof REGION_LIST!=='undefined'?REGION_LIST:[]).map(r=>`<option value="${esc(r)}" ${defRegion===r?'selected':''}>${esc(r)}</option>`).join('')}</select>${actor==='regional'?`<input type="hidden" name="region" value="${esc(defRegion)}">`:''}</label>
   <label class="field"><span>归属门店 *</span><input type="search" class="sel-filter-inp" data-k="roiOptFilter" data-target="store" placeholder="筛选门店…" autocomplete="off"><select name="store">${stores.map(s=>`<option value="${esc(s.name)}" ${item?.store===s.name?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
   <label class="field"><span>评分 (1-5)</span><input type="number" name="rating" step="0.1" min="1" max="5" value="${item?.rating??4.8}"></label>
   <label class="field"><span>排期状态</span><select name="status">${['可排期','暂停排期'].map(st=>`<option value="${st}" ${(item?.status||'可排期')===st?'selected':''}>${st}</option>`).join('')}</select></label>
   <label class="field" style="grid-column:1/-1"><span>可授课程（逗号分隔）</span><input type="text" name="courses" value="${esc((item?.courses||[]).join('，'))}" placeholder="如：新一代 SU7 讲车，冬季续航攻防"></label>
   <label class="field" style="grid-column:1/-1"><span>简介</span><input type="text" name="bio" value="${esc(item?.bio||'')}"></label>
  </div>
  <div class="field" style="margin-top:8px">
   <span>关联可授知识点（KP，共 ${(db.kps||[]).length} 项，可多选）</span>
   <input type="search" class="sel-filter-inp roi-filter-bar" data-k="roiCheckFilter" placeholder="搜索知识点编号 / 名称…" autocomplete="off" aria-label="筛选知识点">
   <div class="roi-check-grid" style="max-height:220px;overflow-y:auto">${(db.kps||[]).map(k=>`<label class="roi-check-item" data-q="${esc(norm(k.id+' '+k.name+' '+(k.domain||'')))}"><input type="checkbox" name="kps" value="${esc(k.id)}" ${kpSet.has(k.id)?'checked':''}><span>${esc(k.id)} · ${esc(k.name)}</span></label>`).join('')}</div>
  </div>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">
   ${btn('lecCancelEdit','取消','','outline slim','')}
   <button type="submit" class="primary slim">保存讲师</button>
  </div>
 </form>`
}

function resourcesSubHtml(actor,scopedRes,allSch,conf){
 const kindF=view.resKind||'ALL'
 const isMgr=actor==='manager'||(typeof isManager==='function'&&isManager())
 const regF=actor==='regional'?(typeof myRegion==='function'?myRegion():''):(isMgr?'全部':(view.resRegion||'全部'))
 const stF=view.resStatus||'全部'
 const q=norm(view.resQ||'')
 const list=scopedRes.filter(r=>{
  if(kindF!=='ALL'&&r.kind!==kindF)return false
  if(regF!=='全部'&&r.region!==regF)return false
  if(stF!=='全部'&&r.status!==stF)return false
  if(q&&!norm(r.name+r.plateOrCode+r.capacity+r.store+r.region).includes(q))return false
  return true
 })
 const canWrite=actor==='hq'||actor==='regional'
 const editId=view.resEditId||null
 const editItem=editId&&editId!=='__NEW__'?(db.resources||[]).find(x=>x.id===editId):null
 const formHtml=canWrite&&editId?resourceInlineFormHtml(actor,editItem):''

 const resDirty=kindF!=='ALL'||(!isMgr&&actor!=='regional'&&regF!=='全部')||stF!=='全部'||!!q
 const toolbar=`<div class="between wrap" style="gap:8px;margin-bottom:10px">
  <div class="row wrap" style="gap:6px">
   ${[['ALL','全部'],['classroom','教室与工位'],['vehicle','试驾培训车']].map(([k,l])=>btn('resKind',l,'','chip '+(kindF===k?'selected':''),k)).join('')}
   ${actor==='regional'?tag('大区：'+regF,'purple'):isMgr?managerScopeBadgeHtml():`<select data-k="resRegion" aria-label="大区筛选"><option value="全部">全部大区</option>${(typeof REGION_LIST!=='undefined'?REGION_LIST:[]).map(r=>`<option value="${esc(r)}" ${regF===r?'selected':''}>${esc(r)}</option>`).join('')}</select>`}
   <select data-k="resStatus" aria-label="状态筛选"><option value="全部">全部状态</option>${['可用','维修保养','停用'].map(st=>`<option value="${esc(st)}" ${stF===st?'selected':''}>${esc(st)}</option>`).join('')}</select>
   <form class="inlineform roi-filter-input${view.resQ?' has-clear':''}" data-f="resSearch"><input type="search" name="q" data-k="resQ" value="${esc(view.resQ||'')}" placeholder="搜索名称 / 车牌 / 编号">${view.resQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="resQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form>
   ${resDirty?btn('resetResFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}
  </div>
  ${canWrite?btn('resNew','新增资源','plus','primary slim',''):''}
 </div>`

 return section('教室、工位与培训试驾车资源池',toolbar+formHtml+
  (list.length?`<div class="table-wrap"><table class="cms-table">
   <thead><tr>
    <th style="min-width:190px">类型 / 资源名称</th>
    <th>编号 / 车牌</th>
    <th>容量 / 型号规格</th>
    <th>大区 / 门店</th>
    <th>状态 / 占用</th>
    <th style="width:245px;text-align:right">操作</th>
   </tr></thead>
   <tbody>${list.map(r=>{
    const rSch=allSch.filter(s=>s.status!=='已取消'&&(s.resourceIds||[]).includes(r.id))
    const rConf=rSch.filter(s=>(conf.byScheduleId[s.id]||[]).some(c=>c.entityId===r.id)).length
    const canRow=canManageScheduleScope(r.region,actor)
    return `<tr>
     <td><div class="row wrap" style="gap:6px">${tag(r.kind==='vehicle'?'试驾车':'教室/工位',r.kind==='vehicle'?'orange':'blue')}<b>${esc(r.name)}</b></div><small class="muted">${esc(r.note||'')}</small></td>
     <td><code>${esc(r.plateOrCode||'—')}</code></td>
     <td>${esc(r.capacity||'—')}</td>
     <td>${esc(r.region)}<div class="muted" style="font-size:11.5px">${esc(r.store)}</div></td>
     <td>${tag(r.status,r.status==='可用'?'teal':r.status==='维修保养'?'orange':'red')}<div class="muted" style="font-size:11.5px;margin-top:3px">${rSch.length} 场占用${rConf?` · <span style="color:#d94342"><b>${rConf} 异常</b></span>`:''}</div></td>
     <td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:4px">${btn('resViewSchedule','看占用','calendar-days','link blueText',r.id)}${canRow?btn('resEdit','编辑','pencil-line','outline slim',r.id):''}${canRow?btn('resCycleStatus','切状态','','outline slim',r.id):''}${canRow?btn('resDelete','删除','trash-2','danger slim',r.id):''}</div></td>
    </tr>`
   }).join('')}</tbody>
  </table></div>`:empty('暂无匹配资源','请调整筛选条件或新增资源。')))
}

function resourceInlineFormHtml(actor,item){
 const isNew=!item
 const stores=storeChoicesList(actor)
 const defRegion=actor==='regional'?(typeof myRegion==='function'?myRegion():'华东'):(item?.region||stores[0]?.region||'华东')
 const kind=item?.kind||'classroom'
 return `<form class="roi-inline-form" data-f="saveResource">
  <div class="between wrap" style="margin-bottom:8px"><b>${isNew?'新增教室 / 试驾车资源':'编辑资源 · '+esc(item.name)}</b>${btn('resCancelEdit','收起','','outline slim','')}</div>
  <input type="hidden" name="id" value="${esc(item?.id||'')}">
  <div class="roi-form-grid">
   <label class="field"><span>资源类型 *</span><select name="kind"><option value="classroom" ${kind==='classroom'?'selected':''}>教室 / 实训工位</option><option value="vehicle" ${kind==='vehicle'?'selected':''}>培训试驾车</option></select></label>
   <label class="field"><span>资源名称 *</span><input type="text" name="name" required value="${esc(item?.name||'')}" placeholder="如：静安 3F 培训厅 / SU7 试驾车"></label>
   <label class="field"><span>编号 / 车牌 *</span><input type="text" name="plateOrCode" required value="${esc(item?.plateOrCode||'')}" placeholder="如：SH-JA-R302 或 沪AD·T209"></label>
   <label class="field"><span>${kind==='vehicle'?'车型 / 配置规格':'容量 / 设施'}</span><input type="text" name="capacity" value="${esc(item?.capacity||'')}" placeholder="${kind==='vehicle'?'如：SU7 Pro · 海湾蓝':'如：30 人 · 双屏投屏'}"></label>
   <label class="field"><span>所属大区 *</span><select name="region" ${actor==='regional'?'disabled':''}>${(typeof REGION_LIST!=='undefined'?REGION_LIST:[]).map(r=>`<option value="${esc(r)}" ${defRegion===r?'selected':''}>${esc(r)}</option>`).join('')}</select>${actor==='regional'?`<input type="hidden" name="region" value="${esc(defRegion)}">`:''}</label>
   <label class="field"><span>归属门店 *</span><input type="search" class="sel-filter-inp" data-k="roiOptFilter" data-target="store" placeholder="筛选门店…" autocomplete="off"><select name="store">${stores.map(s=>`<option value="${esc(s.name)}" ${item?.store===s.name?'selected':''}>${esc(s.name)}</option>`).join('')}</select></label>
   <label class="field"><span>当前状态</span><select name="status">${['可用','维修保养','停用'].map(st=>`<option value="${st}" ${(item?.status||'可用')===st?'selected':''}>${st}</option>`).join('')}</select></label>
   <label class="field"><span>备注</span><input type="text" name="note" value="${esc(item?.note||'')}" placeholder="可选备注说明"></label>
  </div>
  <div class="row" style="justify-content:flex-end;gap:8px;margin-top:10px">
   ${btn('resCancelEdit','取消','','outline slim','')}
   <button type="submit" class="primary slim">保存资源</button>
  </div>
 </form>`
}

/* ---------- 4. 写入与导出动作（双重硬校验：guardAction + 函数首行） ---------- */
function saveRoiSlot(f){
 if(!canEditRoiSlots())return toast('仅总部可维护示例指标')
 const id=(f.id||'').trim()
 const topic=(f.topic||'').trim()
 const store=(f.store||'').trim()
 const metric=(f.metric||'').trim()
 if(!topic||!store||!metric)return toast('请填写专题名称、门店与业务指标')
 const beforeVal=Number(f.beforeVal),afterVal=Number(f.afterVal)
 if(!Number.isFinite(beforeVal)||!Number.isFinite(afterVal))return toast('请输入有效的训前/训后数值')
 db.roiSlots=Array.isArray(db.roiSlots)?db.roiSlots:[]
 const rec={
  id:id||('ROI-'+String(Date.now()).slice(-6)),
  projId:(f.projId||'').trim(),
  topic,store,
  region:regionOfStore(store),
  metric,
  unit:['单','%','分'].includes(f.unit)?f.unit:'单',
  dir:f.dir==='up'?'up':'down',
  beforeVal,afterVal,
  controlDelta:(f.controlDelta||'').trim(),
  period:(f.period||'训前30天 vs 训后30天').trim(),
  sourceNote:(f.sourceNote||'外部业务参考（示例） · 待对接客诉工单/DMS 系统').trim(),
  isDemoSlot:true,
  updatedAt:today()
 }
 const idx=db.roiSlots.findIndex(x=>x.id===rec.id)
 if(idx>=0)db.roiSlots[idx]=rec
 else db.roiSlots.unshift(rec)
 view.roiEditId=null
 save();render(true);toast(idx>=0?'已更新示例指标':'已新增示例指标')
 return true
}
function deleteRoiSlot(id){
 if(!canEditRoiSlots()){toast('仅总部可删除示例指标');return false}
 if(!(db.roiSlots||[]).some(x=>x.id===id))return false
 db.roiSlots=(db.roiSlots||[]).filter(x=>x.id!==id)
 save();render(true);toast('已删除示例指标')
 return true
}
function promptDeleteRoiSlot(id){
 if(!canEditRoiSlots()){toast('仅总部可删除示例指标');return false}
 const sl=(db.roiSlots||[]).find(x=>x.id===id)
 if(!sl){toast('未找到该指标记录');return false}
 openModal(`删除示例指标确认 · ${sl.metric||sl.topic||sl.id}`,`
  <div class="roi-slot-del-confirm" data-slot-id="${esc(sl.id)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定删除「<b>${esc(sl.topic||'')}</b>」下的指标「<b>${esc(sl.metric||'')}</b>」吗？</p>
   <p class="muted" style="font-size:12.5px">归属门店：${esc(sl.store||'—')}（${esc(sl.region||'—')}）· 统计周期：${esc(sl.period||'—')}<br>删除后该条训战结果对照指标将从 ROI 列表与汇总中移除，不影响系统真实计算的学情数据。</p>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="roiDelSlotConfirm" data-v="${esc(sl.id)}">${ic('trash-2',14)}确认删除</button></div>
  </div>`)
 return true
}
function promptDelRoiSlot(id){return promptDeleteRoiSlot(id)}
function confirmDeleteRoiSlot(id){
 if(!canEditRoiSlots()){toast('仅总部可删除示例指标');return false}
 const ok=deleteRoiSlot(id)
 if(ok){closeModal();render(true)}
 return ok
}
function exportRoiCsv(){
 const actor=whoAmI()
 if(!canAccessRoi(actor))return toast('当前角色无权导出 ROI 对照报表')
 const vm=typeof statsViewModel==='function'?statsViewModel({actor,range:view.statRange||'all'}):{allStores:[],storeRows:[]}
 const slots=getScopedRoiSlots(actor,vm)
 const headers=['口径类型','专题','关联项目','门店','大区','业务指标','单位','方向','训前值','训后值','变化','对照组参考','观察周期','来源说明']
 const rows=slots.map(sl=>{
  const d=roiDeltaInfo(sl)
  return ['外部业务参考（示例）',sl.topic,sl.projId||'',sl.store,sl.region,sl.metric,sl.unit,sl.dir==='down'?'越低越好':'越高越好',sl.beforeVal,sl.afterVal,d.label,sl.controlDelta||'',sl.period||'',sl.sourceNote||'']
 })
 // 同步附加系统真实计算门店行
 ;(vm.storeRows||[]).forEach(st=>{
  rows.push(['真实计算','门店真实学情汇总','',st.store,st.region,'结业率/必签率/人均阅读','%','越高越好',st.signRate??'',st.gradRate??'',`人均阅读 ${st.readPer} 篇`,'','','系统真实计算（报名/考试/必签/阅读留痕）'])
 })
 downloadItem25Csv(`知擎训战ROI对照_${today()}.csv`,headers,rows)
 toast('已导出训战 ROI 对照 CSV（含口径类型标记）')
 return true
}

function saveSchedule(f,formEl){
 const actor=whoAmI()
 const targetReg=(f.region||'').trim()||(typeof myRegion==='function'?myRegion():'华东')
 if(!canManageScheduleScope(targetReg,actor)){toast('无权跨大区新增或修改排期');return false}
 const id=(f.id||'').trim()
 if(id){
  const old=(db.trainingSchedules||[]).find(x=>x.id===id)
  if(old&&!canManageScheduleScope(old.region,actor)){toast('无权跨大区修改排期');return false}
 }
 const title=(f.title||'').trim()
 const startDate=(f.startDate||'').trim()
 const endDate=(f.endDate||'').trim()
 if(!title||!startDate||!endDate)return toast('请填写排期标题与起止日期')
 if(endDate<startDate)return toast('结束日期不能早于开始日期')
 const resIds=formEl?[...formEl.querySelectorAll('[name="resourceIds"]:checked')].map(el=>el.value):(Array.isArray(f.resourceIds)?f.resourceIds:(f.resourceIds?[f.resourceIds]:[]))
 db.trainingSchedules=Array.isArray(db.trainingSchedules)?db.trainingSchedules:[]
 const rec={
  id:id||('SCH-'+String(Date.now()).slice(-6)),
  projId:(f.projId||'').trim(),
  className:(f.className||'').trim(),
  title,
  quarter:quarterOfDate(startDate),
  startDate,endDate,
  lecturerId:(f.lecturerId||'').trim(),
  resourceIds:resIds,
  store:(f.store||'').trim(),
  region:targetReg,
  budget:Math.max(0,Number(f.budget)||0),
  actualCost:Math.max(0,Number(f.actualCost)||0),
  status:['计划中','进行中','已完成','已取消'].includes(f.status)?f.status:'计划中'
 }
 const idx=db.trainingSchedules.findIndex(x=>x.id===rec.id)
 if(idx>=0)db.trainingSchedules[idx]=rec
 else db.trainingSchedules.push(rec)
 const prev=previewScheduleConflicts(rec,db.trainingSchedules,db.lecturers||[],db.resources||[])
 view.planEditId=null
 save();render(true)
 toast(prev.total?`已保存排期（存在 ${prev.total} 项冲突预警）`:'已保存排期，档期无冲突')
 return true
}
function cancelSchedule(id){
 const actor=whoAmI()
 const item=(db.trainingSchedules||[]).find(x=>x.id===id)
 if(!item)return false
 if(!canManageScheduleScope(item.region,actor)){toast('无权跨大区取消排期');return false}
 item.status='已取消'
 save();render(true);toast('已取消该排期并释放冲突占用')
 return true
}
function saveBudgetPlan(f){
 if(!canEditBudgetPlan())return toast('仅总部可调整年度总预算基准')
 const q1=Math.max(0,Number(f.Q1)||0)
 const q2=Math.max(0,Number(f.Q2)||0)
 const q3=Math.max(0,Number(f.Q3)||0)
 const q4=Math.max(0,Number(f.Q4)||0)
 db.trainingBudgetPlan={year:db.trainingBudgetPlan?.year||2026,annualTotal:q1+q2+q3+q4,quarters:{Q1:q1,Q2:q2,Q3:q3,Q4:q4}}
 view.planBudgetEditing=false
 save();render(true);toast('已更新年度与季度预算基准')
 return true
}
function exportScheduleCsv(){
 const actor=whoAmI()
 if(!canViewResourcesTab(actor))return toast('无权导出排期数据')
 const scoped=getScopedSchedules(actor)
 const lecMap=new Map((db.lecturers||[]).map(l=>[l.id,l.name]))
 const resMap=new Map((db.resources||[]).map(r=>[r.id,r.name]))
 const conf=detectScheduleConflicts(db.trainingSchedules||[],db.lecturers||[],db.resources||[])
 const headers=['排期编号','季度','排期标题','关联项目','开始日期','结束日期','讲师','教室/试驾车','大区','门店','预算(元)','实际费用(元)','状态','冲突预警']
 const rows=scoped.map(s=>[s.id,s.quarter,s.title,s.projId||'',s.startDate,s.endDate,lecMap.get(s.lecturerId)||s.lecturerId,(s.resourceIds||[]).map(id=>resMap.get(id)||id).join(' / '),s.region,s.store,s.budget||0,s.actualCost||0,s.status,(conf.byScheduleId[s.id]||[]).map(x=>x.msg).join('；')])
 downloadItem25Csv(`知擎培训排期与预算_${today()}.csv`,headers,rows)
 toast('已导出培训排期与预算 CSV')
 return true
}

function saveLecturer(f,formEl){
 const actor=whoAmI()
 const targetReg=(f.region||'').trim()||(typeof myRegion==='function'?myRegion():'华东')
 if(!canManageScheduleScope(targetReg,actor)){toast('无权跨大区维护讲师');return false}
 const id=(f.id||'').trim()
 if(id){
  const old=(db.lecturers||[]).find(x=>x.id===id)
  if(old&&!canManageScheduleScope(old.region,actor))return toast('无权跨大区修改讲师')
 }
 const name=(f.name||'').trim()
 if(!name)return toast('请填写讲师姓名')
 const kps=formEl?[...formEl.querySelectorAll('[name="kps"]:checked')].map(el=>el.value):(Array.isArray(f.kps)?f.kps:(f.kps?[f.kps]:[]))
 const courses=String(f.courses||'').split(/[,，]/).map(x=>x.trim()).filter(Boolean)
 db.lecturers=Array.isArray(db.lecturers)?db.lecturers:[]
 const oldIdx=db.lecturers.findIndex(x=>x.id===id)
 const rec={
  id:id||('LEC-'+String(Date.now()).slice(-6)),
  name,
  level:['总部金牌认证','大区认证内训师','门店带教导师'].includes(f.level)?f.level:'大区认证内训师',
  region:targetReg,
  store:(f.store||'').trim(),
  kps,courses,
  rating:Math.min(5,Math.max(1,Number(f.rating)||4.8)),
  sessions:oldIdx>=0?(db.lecturers[oldIdx].sessions||0):0,
  status:f.status==='暂停排期'?'暂停排期':'可排期',
  bio:(f.bio||'').trim()
 }
 if(oldIdx>=0)db.lecturers[oldIdx]=rec
 else db.lecturers.unshift(rec)
 view.lecEditId=null
 save();render(true);toast(oldIdx>=0?'已更新讲师档案':'已新增认证讲师')
 return true
}
function affectedScheduleCount(entityType,entityId){
 const conf=detectScheduleConflicts(db.trainingSchedules||[],db.lecturers||[],db.resources||[])
 const ids=new Set()
 ;(conf.list||[]).forEach(item=>{
  if(item.kind==='status'&&item.entityType===entityType&&item.entityId===entityId&&item.scheduleId){
   ids.add(item.scheduleId)
  }
 })
 return ids.size
}
function toggleLecturerStatus(id){
 const actor=whoAmI()
 const l=(db.lecturers||[]).find(x=>x.id===id)
 if(!l)return false
 if(!canManageScheduleScope(l.region,actor)){toast('无权跨大区切换讲师状态');return false}
 l.status=l.status==='可排期'?'暂停排期':'可排期'
 const affected=l.status==='暂停排期'?affectedScheduleCount('lecturer',l.id):0
 const hint=affected>0?`（影响 ${affected} 场在途排期，请前往排期表处理）`:''
 save();render(true);toast(`已将「${l.name}」设为${l.status}${hint}`)
 return true
}

function saveResource(f){
 const actor=whoAmI()
 const targetReg=(f.region||'').trim()||(typeof myRegion==='function'?myRegion():'华东')
 if(!canManageScheduleScope(targetReg,actor)){toast('无权跨大区维护资源');return false}
 const id=(f.id||'').trim()
 if(id){
  const old=(db.resources||[]).find(x=>x.id===id)
  if(old&&!canManageScheduleScope(old.region,actor))return toast('无权跨大区修改资源')
 }
 const name=(f.name||'').trim()
 if(!name)return toast('请填写资源名称')
 db.resources=Array.isArray(db.resources)?db.resources:[]
 const rec={
  id:id||('RES-'+String(Date.now()).slice(-6)),
  kind:f.kind==='vehicle'?'vehicle':'classroom',
  name,
  plateOrCode:(f.plateOrCode||'').trim(),
  capacity:(f.capacity||'').trim(),
  region:targetReg,
  store:(f.store||'').trim(),
  status:['可用','维修保养','停用'].includes(f.status)?f.status:'可用',
  note:(f.note||'').trim()
 }
 const idx=db.resources.findIndex(x=>x.id===rec.id)
 if(idx>=0)db.resources[idx]=rec
 else db.resources.unshift(rec)
 view.resEditId=null
 const affected=rec.status!=='可用'?affectedScheduleCount('resource',rec.id):0
 const hint=affected>0?`（影响 ${affected} 场在途排期，请前往排期表处理）`:''
 save();render(true);toast((idx>=0?'已更新资源信息':'已新增资源')+hint)
 return true
}
function cycleResourceStatus(id){
 const actor=whoAmI()
 const r=(db.resources||[]).find(x=>x.id===id)
 if(!r)return false
 if(!canManageScheduleScope(r.region,actor)){toast('无权跨大区切换资源状态');return false}
 const order=['可用','维修保养','停用']
 const next=order[(order.indexOf(r.status)+1)%order.length]
 r.status=next
 const affected=next!=='可用'?affectedScheduleCount('resource',r.id):0
 const hint=affected>0?`（影响 ${affected} 场在途排期，请前往排期表处理）`:''
 save();render(true);toast(`已将「${r.name}」设为${next}${hint}`)
 return true
}


function canDeleteScheduleItem(item,actor=whoAmI()){
 if(!item||!['hq','regional'].includes(actor))return false
 return canManageScheduleScope(item.region,actor)
}
function lecturerLinkedSchedules(id){
 return (db.trainingSchedules||[]).filter(s=>s.lecturerId===id)
}
function resourceLinkedSchedules(id){
 return (db.trainingSchedules||[]).filter(s=>(s.resourceIds||[]).includes(id))
}
function scheduleRefListHtml(refs){
 if(!refs.length)return '<p class="muted" style="font-size:12.5px;margin:6px 0 0">当前无关联排期，可直接安全删除。</p>'
 const show=refs.slice(0,8)
 return `<ul style="margin:6px 0 0;padding-left:18px;font-size:12px;max-height:180px;overflow:auto">${show.map(s=>`<li>${esc(s.title||s.id)} <span class="muted">（${esc(s.status||'')} · ${esc(s.startDate||'')}）</span></li>`).join('')}${refs.length>show.length?`<li>其余 ${refs.length-show.length} 场略</li>`:''}</ul>`
}
function deleteLecturer(id){
 const actor=whoAmI()
 const l=(db.lecturers||[]).find(x=>x.id===id)
 if(!l||!canDeleteScheduleItem(l,actor)){if(l)toast('无权删除其他大区的讲师');else toast('未找到该讲师');return false}
 const refs=lecturerLinkedSchedules(id)
 refs.forEach(s=>{
  if(!['已取消','已完成'].includes(s.status))s.status='已取消'
  s.lecturerId=''
 })
 db.lecturers=db.lecturers.filter(x=>x.id!==id)
 if(view.lecEditId===id)view.lecEditId=null
 save()
 return true
}
function promptDeleteLecturer(id){
 const actor=whoAmI()
 const l=(db.lecturers||[]).find(x=>x.id===id)
 if(!l||!canDeleteScheduleItem(l,actor)){toast('无权删除该讲师');return false}
 const refs=lecturerLinkedSchedules(id)
 const active=refs.filter(s=>s.status!=='已取消')
 openModal(`删除讲师确认 · ${l.name}`,`
  <div class="lec-del-confirm" data-lec-id="${esc(l.id)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定从讲师库中删除「<b>${esc(l.name)}</b>」（${esc(l.region||'—')} · ${esc(l.store||'—')}）吗？</p>
   <div class="subcard" style="margin:8px 0 10px;padding:10px 12px">
    <b style="font-size:12.5px">关联培训排期影响预览（共 ${refs.length} 场，未取消 ${active.length} 场）</b>
    ${scheduleRefListHtml(refs)}
    ${active.length?`<div class="warn" style="margin:8px 0 0;padding:7px 10px;font-size:12px"><b>安全处理说明：</b>其中未取消/未完成的排期将在确认后自动转为「已取消」，所有排期中的讲师绑定同步解除，不会留下失效引用。</div>`:`<p class="muted" style="font-size:12px;margin:6px 0 0">删除后会同步解除历史记录中的讲师绑定，不留下失效引用。</p>`}
   </div>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="lecDelConfirm" data-v="${esc(l.id)}">${ic('trash-2',14)}确认删除讲师</button></div>
  </div>`)
 return true
}
function confirmDeleteLecturer(id){
 const l=(db.lecturers||[]).find(x=>x.id===id)
 if(!l||!canDeleteScheduleItem(l)){toast('无权删除该讲师');return false}
 const ok=deleteLecturer(id)
 if(ok){closeModal();render(true);toast('已删除讲师并同步处理关联排期引用')}
 return ok
}

function deleteResource(id){
 const actor=whoAmI()
 const r=(db.resources||[]).find(x=>x.id===id)
 if(!r||!canDeleteScheduleItem(r,actor)){if(r)toast('无权删除其他大区的资源');else toast('未找到该资源');return false}
 resourceLinkedSchedules(id).forEach(s=>{
  s.resourceIds=(s.resourceIds||[]).filter(rid=>rid!==id)
 })
 db.resources=db.resources.filter(x=>x.id!==id)
 if(view.resEditId===id)view.resEditId=null
 save()
 return true
}
function promptDeleteResource(id){
 const actor=whoAmI()
 const r=(db.resources||[]).find(x=>x.id===id)
 if(!r||!canDeleteScheduleItem(r,actor)){toast('无权删除该资源');return false}
 const refs=resourceLinkedSchedules(id)
 const active=refs.filter(s=>s.status!=='已取消')
 openModal(`删除资源确认 · ${r.name}`,`
  <div class="res-del-confirm" data-res-id="${esc(r.id)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定删除${r.kind==='vehicle'?'试驾车资源':'教室/工位资源'}「<b>${esc(r.name)}</b>」（${esc(r.region||'—')} · ${esc(r.plateOrCode||'—')}）吗？</p>
   <div class="subcard" style="margin:8px 0 10px;padding:10px 12px">
    <b style="font-size:12.5px">关联培训排期影响预览（共 ${refs.length} 场，未取消 ${active.length} 场）</b>
    ${scheduleRefListHtml(refs)}
    ${refs.length?`<div class="warn" style="margin:8px 0 0;padding:7px 10px;font-size:12px"><b>安全处理说明：</b>确认删除后将从所有关联排期的资源列表中移除该项资源（排期本身保留，状态不变），不会留下失效资源引用。</div>`:''}
   </div>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="resDelConfirm" data-v="${esc(r.id)}">${ic('trash-2',14)}确认删除资源</button></div>
  </div>`)
 return true
}
function confirmDeleteResource(id){
 const r=(db.resources||[]).find(x=>x.id===id)
 if(!r||!canDeleteScheduleItem(r)){toast('无权删除该资源');return false}
 const ok=deleteResource(id)
 if(ok){closeModal();render(true);toast('已删除资源并清理关联排期引用')}
 return ok
}

function deleteSchedule(id){
 const item=(db.trainingSchedules||[]).find(x=>x.id===id)
 if(!item||!canDeleteScheduleItem(item)){if(item)toast('无权删除其他大区的排期');return false}
 db.trainingSchedules=db.trainingSchedules.filter(x=>x.id!==id)
 if(view.planEditId===id)view.planEditId=null
 save()
 return true
}
function promptDeleteSchedule(id){
 const item=(db.trainingSchedules||[]).find(x=>x.id===id)
 if(!item||!canDeleteScheduleItem(item)){toast('无权删除该排期');return false}
 const lec=(db.lecturers||[]).find(l=>l.id===item.lecturerId)
 const rNames=(item.resourceIds||[]).map(rid=>(db.resources||[]).find(r=>r.id===rid)?.name||rid)
 openModal(`删除排期确认 · ${item.title||item.id}`,`
  <div class="sch-del-confirm" data-sch-id="${esc(item.id)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定彻底删除排期「<b>${esc(item.title||item.id)}</b>」吗？</p>
   <div class="subcard" style="margin:8px 0 10px;padding:10px 12px;font-size:12.5px">
    <p style="margin:0">状态：${esc(item.status||'—')} · 日期：${esc(item.startDate||'—')} ~ ${esc(item.endDate||'—')}</p>
    <p style="margin:4px 0 0">讲师：${esc(lec?.name||'未指定')} · 资源：${rNames.length?rNames.map(n=>esc(n)).join('、'):'无'}</p>
    <p class="warn" style="margin:8px 0 0;padding:6px 9px;font-size:12px">物理删除后该条排期记录将从列表与统计中移除（一般进行中业务建议优先使用「取消」软取消留痕；本入口适用于已取消或误建的排期）。</p>
   </div>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="planDelScheduleConfirm" data-v="${esc(item.id)}">${ic('trash-2',14)}确认彻底删除</button></div>
  </div>`)
 return true
}
function confirmDeleteSchedule(id){
 const item=(db.trainingSchedules||[]).find(x=>x.id===id)
 if(!item||!canDeleteScheduleItem(item)){toast('无权删除该排期');return false}
 const ok=deleteSchedule(id)
 if(ok){closeModal();render(true);toast('已彻底删除该排期记录')}
 return ok
}
