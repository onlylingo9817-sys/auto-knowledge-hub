/* ========== 学情与文章浏览统计体系：省 / 店 / 人三级下钻 + 文章阅读明细 ========== */
// 口径说明：
// 1) 人员范围：仅统计在岗员工（排除「总部运营」「区域培训老师」），门店/省份由人员明细逐级聚合。
// 2) 阅读口径：按 db.viewLogs 时间范围过滤（近7天/近30天含今日，基准日 today()），篇数按文档去重、次数按 views 累计。
// 3) 考核均分：5 维能力考核加权均分（学考掌握度 × 实战开口分各占 50%，权重取全局能力维度配置）。
// 4) 演练达标率：存在情景演练记录时取演练得分；否则以 5 维实战加权分 ≥ 达标线（默认 80）作为达标判定。

function managerStore(){
 const idx=roles.manager?.[2]??db.person
 return people[idx]?.[2]||''
}
function statsStaffIndices(){
 return people.map((p,i)=>i).filter(i=>!['总部运营','区域培训老师'].includes(people[i][1]))
}
function statsRangeDays(range){return range==='7d'?7:range==='30d'?30:0}
function statsRangeCutoff(range,base=today()){
 const days=statsRangeDays(range)
 return days?addDays(base,-(days-1)):''
}
function statsRangeLabel(range){return range==='7d'?'近 7 天':range==='30d'?'近 30 天':'全部时间'}
function statsInRange(at,range){
 const ts=String(at||'').slice(0,10)
 if(!ts)return false
 const cutoff=statsRangeCutoff(range)
 return !cutoff||ts>=cutoff
}
function statsPersonLogs(idx,range='all'){
 return (db.viewLogs||[]).filter(l=>+l.person===+idx&&statsInRange(l.at,range))
}
function statsActiveAt(idx,range='all'){
 return statsPersonLogs(idx,range).reduce((m,l)=>String(l.at||'')>m?String(l.at):m,'')
}
function statsRequiredSignoffs(idx){
 const p=people[idx]
 if(!p)return []
 return (db.signoffs||[]).filter(s=>{
  const kb=doc(s.kbId)
  if(!kb)return false
  if(typeof signCurrent==='function'&&!signCurrent(s))return false
  const targeted=typeof signoffTargetsPerson==='function'?signoffTargetsPerson(s,idx,p[1]):(s.positions||[]).includes(p[1])
  if(!targeted)return false
  return personAllows(kb,idx)
 })
}
function statsPersonAssessAvg(idx){
 if(typeof personRadarItems!=='function')return null
 const items=personRadarItems(idx).filter(x=>x&&(x.val!=null||x.innerVal!=null))
 if(!items.length)return null
 const wSum=items.reduce((s,x)=>s+(+x.weight||0),0)||1
 const val=items.reduce((s,x)=>{
  const parts=[x.val,x.innerVal].filter(v=>v!=null).map(Number)
  const avg=parts.length?parts.reduce((a,b)=>a+b,0)/parts.length:0
  return s+(+x.weight||0)*avg
 },0)/wSum
 return Number.isFinite(val)?Math.round(val):null
}
function statsPersonDrillState(idx){
 const passScore=db.cfg?.passScore??80
 const recs=(db.coaching||[]).filter(r=>+r.person===idx)
 if(recs.length){
  const scores=recs.map(r=>+(r.score??0)).filter(Number.isFinite)
  const score=scores.length?Math.max(...scores):null
  const pass=recs.some(r=>(+(r.score??0))>=passScore&&!(r.redlineHits?.length))
  return {pass,score,source:'coaching'}
 }
 const radar=(typeof personRadarItems==='function'?personRadarItems(idx):[]).filter(x=>x&&x.innerVal!=null)
 if(!radar.length)return {pass:false,score:null,source:'none'}
 const wSum=radar.reduce((s,x)=>s+(+x.weight||0),0)||1
 const score=Math.round(radar.reduce((s,x)=>s+(+x.weight||0)*(+x.innerVal||0),0)/wSum)
 return {pass:score>=passScore,score,source:'field'}
}
function statsStoreCoachState(store){
 const cases=(db.storeCases||[]).filter(c=>c.store===store)
 if(!cases.length)return {stage:'',caseId:'',due:'',hasCase:false,active:false}
 const active=cases.find(c=>c.stage!=='已结项')
 const c=active||cases[0]
 return {stage:c.stage||'',caseId:c.id||'',due:c.dueDate||'',hasCase:true,active:!!active}
}

/* ---------- 1. 纯函数聚合层：人员 → 门店 → 省份（严格逐级汇总） ---------- */
function statsPeopleRows(opt={}){
 const actor=opt.actor||whoAmI()
 const range=opt.range||'all'
 // 角色范围钳制（O1）：regional 永远锁定本人所属大区、manager 永远锁定本店，忽略调用方传入的放大范围参数
 let scopeRegion=opt.regionalScope!==undefined?opt.regionalScope:(typeof activeRegionScope==='function'?activeRegionScope():'全国')
 if(actor==='regional')scopeRegion=(typeof roles!=='undefined'&&roles[actor]?.[5])||(typeof myRegion==='function'?myRegion():'')||'__NO_REGION__'
 if(scopeRegion==='全国')scopeRegion=''
 const managerScope=actor==='manager'?managerStore():''
 const passScore=db.cfg?.passScore??80
 const rows=statsStaffIndices().map(idx=>{
  const p=people[idx]
  const store=p[2]||''
  const stMeta=typeof storeMetaOf==='function'?storeMetaOf(store):{storeType:'experience',channel:'direct'}
  const city=p[3]||''
  const province=personProvince(idx)
  const region=typeof cityToRegion==='function'?cityToRegion(city):''
  const rdy=typeof calcReadiness==='function'?calcReadiness(idx).val:null
  const req=statsRequiredSignoffs(idx)
  const signReq=req.length
  const signDone=req.filter(s=>(db.signLogs||[]).some(l=>l.signId===s.id&&+l.person===idx)).length
  const enr=(db.enrollments||[]).filter(e=>+e.person===idx&&e.status!=='已取消')
  const enrTotal=enr.filter(e=>!['待审批','候补'].includes(e.status)).length
  const grad=enr.filter(e=>e.grad).length
  const assessAvg=statsPersonAssessAvg(idx)
  const drill=statsPersonDrillState(idx)
  const logs=statsPersonLogs(idx,range)
  const readDocs=new Set(logs.map(l=>+l.docId)).size
  const views=logs.reduce((s,l)=>s+(+l.views||0),0)
  const lastAt=logs.reduce((m,l)=>String(l.at||'')>m?String(l.at):m,'')
  const openRem=(db.remedials||[]).filter(r=>+r.person===idx&&!r.done).length
  const openMis=(db.mistakes?.[idx]||[]).filter(m=>!m.fixed).length
  const lowRead=readDocs===0
  const needTrain=openRem>0
  const behind=needTrain||lowRead||(rdy!=null&&rdy<passScore)||signDone<signReq
  const noStore=typeof isNoStorePerson==='function'?isNoStorePerson(idx):false
  const storeDisplay=typeof personStoreDisplay==='function'?personStoreDisplay(idx):(store||'无门店')
  return {idx,empId:typeof empIdFor==='function'?empIdFor(idx):'',name:p[0],pos:p[1],store,isNoStore:noStore,storeDisplay,storeType:stMeta.storeType||'experience',channel:stMeta.channel||'direct',city,province,region,hire:p[4]||0,
   rdy,signDone,signReq,signRate:signReq?Math.round(100*signDone/signReq):null,
   enrTotal,grad,gradRate:enrTotal?Math.round(100*grad/enrTotal):null,
   assessAvg,drillScore:drill.score,drillPass:!!drill.pass,drillSource:drill.source,
   readDocs,views,lastAt,openRem,openMis,needTrain,lowRead,behind}
 })
 // F4：统一范围条的渠道 / 门店类型口径真实作用于学情聚合（默认「全部」零过滤）
 const scopeChannel=opt.channelScope!==undefined?opt.channelScope:(typeof activeChannelScope==='function'?activeChannelScope():'全部')
 const scopeStoreType=opt.storeTypeScope!==undefined?opt.storeTypeScope:(typeof activeStoreTypeScope==='function'?activeStoreTypeScope():'全部')
 return rows.filter(r=>{
  if(scopeRegion&&!(r.city===scopeRegion||(typeof cityToRegion==='function'&&cityToRegion(r.city)===scopeRegion)))return false
  if(managerScope&&r.store!==managerScope)return false
  if(scopeChannel&&scopeChannel!=='全部'&&r.channel!==scopeChannel)return false
  if(scopeStoreType&&scopeStoreType!=='全部'&&r.storeType!==scopeStoreType)return false
  if(opt.store&&r.store!==opt.store)return false
  if(opt.province&&r.province!==opt.province)return false
  if(opt.pos&&opt.pos!=='全部岗位'&&r.pos!==opt.pos)return false
  if(opt.q){const q=norm(opt.q);if(q&&!norm(r.name+r.pos+r.store+r.city+r.province+r.region).includes(q))return false}
  return true
 })
}
function statsStoreRows(opt={}){
 const personRows=opt.personRows||statsPeopleRows(opt)
 const map=new Map()
 personRows.forEach(r=>{
  const key=r.store||'未分配门店'
  let s=map.get(key)
  if(!s){const sm=typeof storeMetaOf==='function'?storeMetaOf(key):{storeType:'experience',channel:'direct'};s={store:key,isVirtualCenter:!!r.isNoStore,storeType:sm.storeType||r.storeType||'experience',channel:sm.channel||r.channel||'direct',city:r.city,province:r.province,region:r.region,headcount:0,signDone:0,signReq:0,grad:0,enrTotal:0,assessSum:0,assessN:0,drillPass:0,drillTotal:0,readDocsSum:0,views:0,needTrain:0,behindCount:0};map.set(key,s)}
  if(r.isNoStore)s.isVirtualCenter=true
  s.headcount++
  s.signDone+=r.signDone;s.signReq+=r.signReq;s.grad+=r.grad;s.enrTotal+=r.enrTotal
  if(r.assessAvg!=null){s.assessSum+=r.assessAvg;s.assessN++}
  if(r.drillSource!=='none'){s.drillTotal++;if(r.drillPass)s.drillPass++}
  s.readDocsSum+=r.readDocs;s.views+=r.views
  if(r.needTrain)s.needTrain++
  if(r.behind)s.behindCount++
 })
 return [...map.values()].map(s=>{
  const coach=statsStoreCoachState(s.store)
  return {...s,
   signRate:s.signReq?Math.round(100*s.signDone/s.signReq):null,
   gradRate:s.enrTotal?Math.round(100*s.grad/s.enrTotal):null,
   assessAvg:s.assessN?Math.round(s.assessSum/s.assessN):null,
   drillRate:s.drillTotal?Math.round(100*s.drillPass/s.drillTotal):null,
   readPer:s.headcount?+(s.readDocsSum/s.headcount).toFixed(1):0,
   coachState:coach.stage,coachCaseId:coach.caseId,coachDue:coach.due,coachActive:coach.active,coachHasCase:coach.hasCase,
   behind:s.behindCount>0||s.needTrain>0}
 }).sort((a,b)=>b.headcount-a.headcount||a.store.localeCompare(b.store,'zh-Hans-CN'))
}
function statsProvinceRows(opt={}){
 const storeRows=opt.storeRows||statsStoreRows(opt)
 const map=new Map()
 storeRows.forEach(s=>{
  let p=map.get(s.province)
  if(!p){p={province:s.province,region:s.region,stores:0,physicalStores:0,virtualStores:0,headcount:0,signDone:0,signReq:0,grad:0,enrTotal:0,assessSum:0,assessN:0,drillPass:0,drillTotal:0,readDocsSum:0,views:0,needTrain:0,behindCount:0,storeNames:[]};map.set(s.province,p)}
  p.stores++
  if(s.isVirtualCenter)p.virtualStores++
  else p.physicalStores++
  p.headcount+=s.headcount;p.signDone+=s.signDone;p.signReq+=s.signReq;p.grad+=s.grad;p.enrTotal+=s.enrTotal
  p.assessSum+=s.assessSum;p.assessN+=s.assessN
  p.drillPass+=s.drillPass;p.drillTotal+=s.drillTotal
  p.readDocsSum+=s.readDocsSum;p.views+=s.views;p.needTrain+=s.needTrain;p.behindCount+=s.behindCount
  p.storeNames.push(s.store)
 })
 return [...map.values()].map(p=>({...p,
  signRate:p.signReq?Math.round(100*p.signDone/p.signReq):null,
  gradRate:p.enrTotal?Math.round(100*p.grad/p.enrTotal):null,
  assessAvg:p.assessN?Math.round(p.assessSum/p.assessN):null,
  drillRate:p.drillTotal?Math.round(100*p.drillPass/p.drillTotal):null,
  readPer:p.headcount?+(p.readDocsSum/p.headcount).toFixed(1):0
 })).sort((a,b)=>b.headcount-a.headcount||a.province.localeCompare(b.province,'zh-Hans-CN'))
}

/* ---------- 2. 排序 / 视图模型 / 角色可见 Tab ---------- */
const STATS_TAB_DEFS=[['province','按省份'],['store','按门店'],['people','按人员'],['effect','项目效果走势']]
function statsRoleTabKeys(actor=whoAmI()){
 if(actor==='manager')return ['people','effect']
 if(actor==='tech'||actor==='support')return ['province','store']
 return ['province','store','people','effect']
}
function statsResolveSub(raw,actor=whoAmI()){
 const keys=statsRoleTabKeys(actor)
 // kbops 已归位至知识管理域独立子页 kbOps（由 nav/render 重定向承接旧链接）
 if(raw==='kp'&&['hq','regional','manager','tech','support'].includes(actor))return 'kp'
 if(raw==='roi'&&['hq','regional','manager'].includes(actor))return 'roi'
 if(raw==='person'&&['hq','regional','manager'].includes(actor))return 'person'
 if(raw&&keys.includes(raw))return raw
 return actor==='manager'?'people':keys[0]
}
function statsKpRows(opt={}){
 const actor=opt.actor||whoAmI()
 const filter=opt.filter||view.statKpFilter||'active'
 const isScoped=idx=>{
  if(actor==='manager')return people[idx]?.[2]===managerStore()
  if(actor==='regional')return typeof learnerInRegion==='function'?learnerInRegion(idx):personInScope(idx)
  return personInScope(idx)
 }
 const staffIdx=people.map((p,i)=>({p,i})).filter(({p,i})=>!['总部运营','区域培训老师'].includes(p[1])&&isScoped(i)).map(x=>x.i)
 const dims=typeof evalDimsOf==='function'?evalDimsOf():(db.evalDims||[])
 const rows=(db.kps||[]).map(k=>{
  const a=typeof kpAssets==='function'?kpAssets(k.id):{docs:[],qs:[],cls:[],prjs:[],drills:[],missing:[]}
  const confQs=(a.qs||[]).filter(q=>q.reviewStatus!=='pending')
  const courseCnt=(a.cls||[]).length+(a.prjs||[]).length
  const redlineGap=k.level==='redline'&&(!a.docs.length||!confQs.length)
  // 外圈学考均分：仅统计范围内已有真实 readiness[person].scores[k.id] 分数的人员，严禁假兜底
  const learnVals=staffIdx.map(i=>db.readiness?.[i]?.scores?.[k.id]).filter(v=>typeof v==='number'&&Number.isFinite(v))
  const learnCount=learnVals.length
  const learnAvg=learnCount?Math.round(learnVals.reduce((s,v)=>s+v,0)/learnCount):null
  // 内圈实战均分：取关联能力维度的 fieldScores，无映射时回退到真实 practice attemptLog，严禁假兜底
  const matchDims=dims.filter(d=>(d.kps||[]).includes(k.id))
  let fieldVals=[]
  if(matchDims.length){
   staffIdx.forEach(i=>{
    const fs=db.fieldScores?.[i]
    if(!fs)return
    matchDims.forEach(d=>{
     const v=fs[d.dk]
     if(typeof v==='number'&&Number.isFinite(v))fieldVals.push(v)
    })
   })
  }
  const pracVals=(db.attemptLog||[]).filter(at=>at.practice&&at.kp===k.id&&typeof at.score==='number'&&isScoped(+at.person)).map(at=>at.score)
  if(!fieldVals.length&&pracVals.length)fieldVals=pracVals
  const fieldAvg=fieldVals.length?Math.round(fieldVals.reduce((s,v)=>s+v,0)/fieldVals.length):null
  // 未巩固错题 / 待补训 / 课题与辅导需求（均按当前范围过滤）
  const openMistakes=staffIdx.reduce((s,i)=>s+(db.mistakes?.[i]||[]).filter(m=>!m.fixed&&m.kp===k.id).length,0)
  const openRemedials=(db.remedials||[]).filter(r=>!r.done&&r.kp===k.id&&isScoped(+r.person)).length
  const topicDemand=(db.topicsPool||[]).filter(t=>t.kp===k.id).length
  const coachDemand=(db.storeCoaching||[]).filter(c=>c.kp===k.id&&(!['manager','regional'].includes(actor)||coachingInScope(c))).length
  const pdcaDemand=(db.storeCases||[]).filter(c=>!['manager','regional'].includes(actor)||coachingInScope(c)).reduce((s,c)=>s+(c.pdcas||[]).filter(p=>p.kp===k.id).length,0)
  const demand=topicDemand+coachDemand+pdcaDemand
  const status=k.status==='planned'?'planned':'active'
  return {
   kp:k,id:k.id,name:k.name,domain:k.domain||'',level:k.level||'core',status,
   docs:a.docs.length,cls:a.cls.length,prjs:a.prjs.length,courseCnt,qs:a.qs.length,confQs:confQs.length,drills:a.drills.length,
   missing:a.missing||[],redlineGap,
   learnCount,learnAvg,fieldAvg,openMistakes,openRemedials,demand,topicDemand,coachDemand:coachDemand+pdcaDemand
  }
 })
 if(filter==='weak'){
  return [...rows].sort((a,b)=>{
   const av=a.learnAvg,bv=b.learnAvg
   if(av!=null&&bv!=null&&av!==bv)return av-bv
   if(av!=null&&bv==null)return -1
   if(av==null&&bv!=null)return 1
   return (b.openMistakes-a.openMistakes)||(b.openRemedials-a.openRemedials)||a.id.localeCompare(b.id)
  })
 }
 if(filter==='need_gap'){
  return rows.filter(r=>(r.demand>0||r.openMistakes>0)&&(!r.docs||!r.confQs)).sort((a,b)=>(b.demand+b.openMistakes)-(a.demand+a.openMistakes)||a.id.localeCompare(b.id))
 }
 return rows.filter(r=>r.status!=='planned')
}
function statsSortState(tab,defaultKey,defaultDir){
 const st=view.statSort
 if(st&&st.tab===tab&&st.key)return {key:st.key,dir:st.dir||defaultDir}
 return {key:defaultKey,dir:defaultDir}
}
function statsSortRows(rows,tab,defaultKey,defaultDir){
 const {key,dir}=statsSortState(tab,defaultKey,defaultDir)
 return [...rows].sort((a,b)=>{
  const va=a[key],vb=b[key]
  if(va==null&&vb==null)return 0
  if(va==null)return 1
  if(vb==null)return -1
  if(typeof va==='number'&&typeof vb==='number'){
   const d=dir*(va-vb)
   return d||String(a.name||a.store||a.province||'').localeCompare(String(b.name||b.store||b.province||''),'zh-Hans-CN')
  }
  return dir*String(va).localeCompare(String(vb),'zh-Hans-CN')
 })
}
function statSortTh(tab,key,label,defaultKey,defaultDir,style=''){
 const cur=statsSortState(tab,defaultKey,defaultDir)
 const on=cur.key===key
 return `<th ${style?'style="'+style+'"':''}><button type="button" class="sort-th ${on?'is-on':''}" data-a="statSort" data-v="${tab}:${key}" title="点击按此列排序">${label}${on?` <span class="sort-idx">${cur.dir>0?'↑':'↓'}</span>`:''}</button></th>`
}
function statsViewModel(opt={}){
 const actor=opt.actor||whoAmI()
 const range=opt.range||view.statRange||'all'
 const scopeRegion=actor==='regional'?((typeof roles!=='undefined'&&roles[actor]?.[5])||(typeof myRegion==='function'?myRegion():'')||'__NO_REGION__'):(typeof activeRegionScope==='function'?activeRegionScope():'全国')
 const baseOpt={range,actor,regionalScope:scopeRegion}
 const allPeople=statsPeopleRows(baseOpt)
 const allStores=statsStoreRows({...baseOpt,personRows:allPeople})
 const allProvinces=statsProvinceRows({...baseOpt,storeRows:allStores})
 // 大区筛选：归一化名称（兼容「华北」与「华北大区」），先按有效大区过滤门店，再由门店派生省份 / 门店选项，
 // 并对越界的 statProvince / statStore 自动复位，避免出现「华北大区 + 浙江省」假死 0 行空表
 const normRegion=v=>{
  const s=String(v||'').trim().replace(/大区$/,'')
  return (!s||s==='全部'||s==='全国'||s==='__NO_REGION__')?'全部大区':s
 }
 let fRegion=actor==='regional'?normRegion(scopeRegion):actor==='manager'?'全部大区':normRegion(view.statRegion||'全部大区')
 // R1：基于 regScope / 角色收敛后的 allStores 计算真实可选大区；fRegion 越界（如 regScope=华东 时残留 statRegion=华北）时复位为「全部大区」，
 // 后续 province / store 的越界值随之自动清空，避免跨区冲突形成 0 家空表
 const regionChoices=[...new Set(allStores.map(s=>s.region).filter(Boolean))]
 if(fRegion!=='全部大区'&&!regionChoices.includes(fRegion))fRegion='全部大区'
 const regionStores=fRegion==='全部大区'?allStores:allStores.filter(s=>s.region===fRegion)
 const provinces=[...new Set(regionStores.map(s=>s.province))]
 const stores=[...new Set(regionStores.map(s=>s.store))]
 let province=view.statProvince||''
 if(province==='全部'||province==='全部省份'||!provinces.includes(province))province=''
 const storeOptions=stores.filter(st=>!regionStores.some(s=>s.store===st&&s.isVirtualCenter)&&(!province||regionStores.some(s=>s.store===st&&s.province===province)))
 let store=view.statStore||''
 if(store==='全部'||store==='全部门店'||(store&&store!=='__NO_STORE__'&&!storeOptions.includes(store)))store=''
 const fStoreQ=norm(view.statStoreQ||'')
 const fBehind=!!view.statBehindOnly
 const fChannel=view.statChannel||'全部'
 const fStoreType=view.statStoreType||'全部'
 const fQuick=view.statQuick||''
 let storeRows=regionStores
 if(province)storeRows=storeRows.filter(s=>s.province===province)
 if(fChannel!=='全部')storeRows=storeRows.filter(s=>s.channel===fChannel)
 if(fStoreType!=='全部')storeRows=storeRows.filter(s=>s.storeType===fStoreType)
 if(fStoreQ)storeRows=storeRows.filter(s=>norm(s.store+s.city+s.province+s.region).includes(fStoreQ))
 if(fBehind||fQuick==='behind')storeRows=storeRows.filter(s=>s.behind||s.needTrain>0)
 if(fQuick==='zero')storeRows=storeRows.filter(s=>s.views===0)
 storeRows=statsSortRows(storeRows,'store','headcount',-1)
 if(fQuick==='top20')storeRows=[...storeRows].sort((a,b)=>((a.signRate??999)-(b.signRate??999))||((a.assessAvg??999)-(b.assessAvg??999))).slice(0,20)
 const provinceRows=statsSortRows(fRegion==='全部大区'?allProvinces:allProvinces.filter(p=>p.region===fRegion),'province','headcount',-1)
 const regionPeople=fRegion==='全部大区'?allPeople:allPeople.filter(r=>r.region===fRegion)
 const pPos=view.statPos||'全部岗位'
 const pCare=!!view.statPplCare
 const pQ=norm(view.statPplQ||'')
 const posOptions=['全部岗位',...new Set(regionPeople.map(r=>r.pos))]
 let peopleRows=regionPeople
 if(province)peopleRows=peopleRows.filter(r=>r.province===province)
 if(store==='__NO_STORE__')peopleRows=peopleRows.filter(r=>r.isNoStore)
 else if(store)peopleRows=peopleRows.filter(r=>r.store===store)
 if(fChannel!=='全部')peopleRows=peopleRows.filter(r=>r.channel===fChannel)
 if(fStoreType!=='全部')peopleRows=peopleRows.filter(r=>r.storeType===fStoreType)
 if(pPos!=='全部岗位')peopleRows=peopleRows.filter(r=>r.pos===pPos)
 if(pCare||fQuick==='behind')peopleRows=peopleRows.filter(r=>r.needTrain||r.lowRead)
 if(fQuick==='zero')peopleRows=peopleRows.filter(r=>r.readDocs===0)
 if(pQ)peopleRows=peopleRows.filter(r=>norm((r.empId||'')+r.name+r.pos+r.store+r.city+r.province+r.region).includes(pQ))
 peopleRows=statsSortRows(peopleRows,'people','rdy',-1)
 if(fQuick==='top20')peopleRows=[...peopleRows].sort((a,b)=>(a.rdy??999)-(b.rdy??999)).slice(0,20)
 // 个人明细仅对 hq / manager / regional 开放；tech / support 仍可见省 / 店聚合但拿不到任何人员明细（D2）
 const canSeePeople=['hq','manager','regional'].includes(actor)
 return {actor,range,scopeRegion,allPeople:canSeePeople?allPeople:[],allStores,allProvinces,
  provinceRows,storeRows,peopleRows:canSeePeople?peopleRows:[],
  provinces,stores,storeOptions,posOptions:canSeePeople?posOptions:['全部岗位'],
  filters:{region:fRegion,province,store,channel:fChannel,storeType:fStoreType,quick:fQuick,storeQ:view.statStoreQ||'',pos:pPos,care:pCare,q:view.statPplQ||'',behind:fBehind}}
}
function statsScopeLabel(actor,vm){
 if(actor==='manager')return '本店 · '+managerStore()
 if(actor==='regional')return ((typeof myRegion==='function'&&myRegion())||'')+'大区'
 const fr=vm&&vm.filters&&vm.filters.region
 if(fr&&fr!=='全部大区'&&fr!=='全国')return fr+'大区'
 const sc=(typeof activeRegionScope==='function'?activeRegionScope():'全国')||'全国'
 if(sc==='全国')return '全国'
 return /大区$/.test(sc)?sc:sc+'大区'
}
function statsBreadcrumbHtml(sub,vm){
 const actor=vm.actor
 const rootLabel=statsScopeLabel(actor,vm)
 const crumbs=[]
 if(actor==='manager'){
  crumbs.push(`<span class="stat-crumb-cur">${esc(rootLabel)}</span>`)
 }else{
  const onRoot=!vm.filters.province&&!vm.filters.store
  crumbs.push(onRoot?`<span class="stat-crumb-cur">${esc(rootLabel)}</span>`:btn('statCrumb',rootLabel,'','link blueText','root'))
  if(vm.filters.province){
   const onProv=!vm.filters.store
   crumbs.push('<span class="muted">/</span>'+(onProv?`<span class="stat-crumb-cur">${esc(vm.filters.province)}</span>`:btn('statCrumb',esc(vm.filters.province),'','link blueText','province')))
  }
  if(vm.filters.store){
   crumbs.push('<span class="muted">/</span><span class="stat-crumb-cur">'+esc(vm.filters.store)+'</span>')
  }
 }
 const scopeTagTxt=actor==='regional'?tag('仅 '+(myRegion())+'大区','purple'):actor==='manager'?tag('仅本店','purple'):''
 return `<div class="between wrap stat-crumb" aria-label="下钻路径"><div class="row wrap" style="gap:4px;align-items:center">${crumbs.join('')}</div><div class="row wrap" style="gap:6px">${scopeTagTxt}<small class="muted">路径下钻：全国 / 大区 → 省份 → 门店 → 人员</small></div></div>`
}

/* ---------- 3. CSV 导出（UTF-8 BOM） ---------- */
function csvCell(v){
 let s=v==null?'':String(v)
 if(/^[=+\-@\t\r]/.test(s))s="'"+s
 return /[",\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s
}
function downloadTextFile(filename,text,mime='text/csv;charset=utf-8'){
 const blob=new Blob([text],{type:mime})
 const a=document.createElement('a')
 a.href=URL.createObjectURL(blob);a.download=filename
 document.body.append(a);a.click();a.remove()
 setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 return {filename,bytes:blob.size}
}
function buildStatsCsv(rows){
 const headers=['姓名','岗位','省份','所属大区','门店','城市','岗位就绪度','必签已签','必签应签','必签完成率','参训项目数','结业项目数','项目结业率','考核均分','演练达标','文章阅读篇数','文章浏览次数','待补训项','待补训','最近活跃时间']
 const lines=[headers.map(csvCell).join(',')]
 // 角色白名单守卫（D2）：仅 hq / manager / regional 可导出人员明细，其余角色仅返回 BOM + 表头（0 条人员行）
 const allowed=['hq','manager','regional'].includes(whoAmI())
 if(!allowed)return '\uFEFF'+lines.join('\n')
 ;(rows||[]).forEach(r=>{
  lines.push([
   r.name,r.pos,r.province,r.region,r.store,r.city,
   r.rdy??'',r.signDone??'',r.signReq??'',r.signReq?(r.signRate??'')+'%':'',
   r.enrTotal??'',r.grad??'',r.enrTotal?(r.gradRate??'')+'%':'',
   r.assessAvg??'',r.drillPass?'达标':'未达标',
   r.readDocs??0,r.views??0,r.openRem??0,
   (r.needTrain??((r.openRem||0)>0))?'是':'否',r.lastAt||''
  ].map(csvCell).join(','))
 })
 return '\uFEFF'+lines.join('\n')
}
function exportStatsCsv(){
 const actor=whoAmI()
 if(!(actor==='hq'||actor==='manager'||actor==='regional'))return toast('当前角色暂无人员明细导出权限')
 const vm=statsViewModel()
 const csv=buildStatsCsv(vm.peopleRows)
 const meta=downloadTextFile(`人员学情明细_${today()}.csv`,csv)
 toast(`已导出 ${vm.peopleRows.length} 位人员学情明细 CSV（${meta.filename}）`)
 return csv
}

/* ---------- 4. 单篇文章阅读覆盖与未读催办闭环 ---------- */
function docReadAudienceIndices(docOrId,opt={}){
 const a=typeof docOrId==='object'?docOrId:doc(docOrId)
 if(!a)return []
 const actor=opt.actor||whoAmI()
 let list=statsStaffIndices().filter(i=>{
  if(!personAllows(a,i))return false
  const pos=people[i][1],ps=a.positions||[]
  if(a.restrictPositions)return ps.includes(pos)
  if(ps.length&&ps.length<ALL_POS_NAMES.length)return ps.includes(pos)
  return true
 })
 if(actor==='manager'){
  const st=opt.store||managerStore()
  list=list.filter(i=>people[i][2]===st)
 }else if(actor==='regional'){
  const rg=opt.region||((typeof roles!=='undefined'&&roles[actor]?.[5])||(typeof myRegion==='function'?myRegion():''))
  list=list.filter(i=>regionMatch(people[i][3],rg))
 }
 return list
}
function docReadLogsAll(docId){
 return (db.viewLogs||[]).filter(l=>+l.docId===+docId)
}
function docReadCoverage(docOrId,opt={}){
 const a=typeof docOrId==='object'?docOrId:doc(docOrId)
 if(!a)return {doc:null,audience:[],readers:[],unread:[],total:0,readCount:0,unreadCount:0,rate:0,ratePct:0,views:0}
 const audience=docReadAudienceIndices(a,opt)
 // 仅统计「生效在岗目标受众」的浏览留痕：非受众（如无该岗位可见范围）的误入/跳转不计入覆盖率与累计浏览
 const audSet=new Set(audience)
 const logs=docReadLogsAll(a.id).filter(l=>audSet.has(+l.person))
 const readerSet=new Set(logs.map(l=>+l.person))
 const readers=audience.filter(i=>readerSet.has(i))
 const unread=audience.filter(i=>!readerSet.has(i))
 const total=audience.length
 const rate=total?readers.length/total:0
 const views=logs.reduce((s,l)=>s+(+l.views||0),0)
 return {doc:a,audience,readers,unread,total,readCount:readers.length,unreadCount:unread.length,rate,ratePct:total?Math.round(rate*100):0,views}
}
function docReadSummary(docId,opt={}){
 const a=doc(docId)
 if(!a)return null
 const actor=opt.actor||whoAmI()
 const baseAudience=docReadAudienceIndices(a,{actor})
 const province=opt.province!==undefined?opt.province:(view.docReadProvince||'全部')
 const store=opt.store!==undefined?opt.store:(view.docReadStore||'全部')
 const pos=opt.pos!==undefined?opt.pos:(view.docReadPos||'全部')
 const q=opt.q!==undefined?opt.q:(view.docReadQ||'')
 const provinceOptions=['全部',...[...new Set(baseAudience.map(i=>personProvince(i)))]]
 const storePool=baseAudience.map(i=>people[i]).filter(p=>p&&(province==='全部'||personProvince(people.indexOf(p))===province))
 const storeOptions=['全部',...[...new Set(storePool.map(p=>p[2]).filter(Boolean))]]
 const posOptions=['全部',...[...new Set((store==='全部'?baseAudience:baseAudience.filter(i=>people[i][2]===store)).map(i=>people[i][1]))]]
 const effStore=storeOptions.includes(store)?store:'全部'
 const effPos=posOptions.includes(pos)?pos:'全部'
 const effChannel=opt.channel!==undefined?opt.channel:(view.docReadChannel||'全部')
 const effStoreType=opt.storeType!==undefined?opt.storeType:(view.docReadStoreType||'全部')
 const effSort=opt.sort!==undefined?opt.sort:(view.docReadSort||'default')
 const nq=norm(q||'')
 const matchPerson=i=>{
  const p=people[i]
  if(!p)return false
  const prov=personProvince(i)
  const sm=typeof storeMetaOf==='function'?storeMetaOf(p[2]):{channel:'direct',storeType:'experience'}
  if(province!=='全部'&&prov!==province)return false
  if(effStore!=='全部'&&p[2]!==effStore)return false
  if(effPos!=='全部'&&p[1]!==effPos)return false
  if(effChannel!=='全部'&&sm.channel!==effChannel)return false
  if(effStoreType!=='全部'&&sm.storeType!==effStoreType)return false
  if(nq&&!norm((typeof empIdFor==='function'?empIdFor(i):'')+p[0]+p[1]+p[2]+p[3]+prov).includes(nq))return false
  return true
 }
 const audience=baseAudience.filter(matchPerson)
 const baseAudSet=new Set(baseAudience)
 const scopedLogs=docReadLogsAll(a.id).filter(l=>{
  const pi=+l.person
  const p=people[pi]
  if(!baseAudSet.has(pi))return false
  if(actor==='manager'){
   const st=managerStore()
   if(!p||p[2]!==st)return false
  }else if(actor==='regional'){
   const rg=(typeof roles!=='undefined'&&roles[actor]?.[5])||(typeof myRegion==='function'?myRegion():'')
   if(!p||!regionMatch(p[3],rg))return false
  }
  if(!p)return province==='全部'&&effStore==='全部'&&effPos==='全部'&&!nq
  return matchPerson(pi)
 })
 const logBy=new Map()
 scopedLogs.forEach(l=>{
  const pi=+l.person
  const cur=logBy.get(pi)||{views:0,lastAt:'',source:'',docVersion:l.docVersion||a.v}
  cur.views+=+l.views||0
  if(String(l.at||'')>cur.lastAt){cur.lastAt=String(l.at||'');cur.source=l.source||'知识中心';cur.docVersion=l.docVersion||cur.docVersion}
  logBy.set(pi,cur)
 })
 const readers=audience.filter(i=>logBy.has(i))
 const unread=audience.filter(i=>!logBy.has(i))
 const total=audience.length
 const rate=total?readers.length/total:0
 const views=scopedLogs.reduce((s,l)=>s+(+l.views||0),0)
 const sourceCounts=VIEW_SOURCES.map(src=>{
  const list=scopedLogs.filter(l=>l.source===src)
  return {source:src,views:list.reduce((s,l)=>s+(+l.views||0),0),records:list.length}
 })
 const provMap=new Map()
 const ensureProv=key=>{
  if(!provMap.has(key))provMap.set(key,{province:key,region:'',target:0,read:0,unread:0,rate:0,ratePct:0,views:0})
  return provMap.get(key)
 }
 audience.forEach(i=>{
  const key=personProvince(i)
  const row=ensureProv(key)
  row.region=row.region||(typeof cityToRegion==='function'?cityToRegion(people[i][3]):'')
  row.target++
  if(logBy.has(i))row.read++;else row.unread++
 })
 scopedLogs.forEach(l=>{
  const pi=+l.person
  if(!people[pi])return
  const row=ensureProv(personProvince(pi))
  row.views+=+l.views||0
 })
 const sortRowsBy=(arr)=>{
  if(effSort==='unread_desc')return [...arr].sort((a,b)=>(b.unread||0)-(a.unread||0))
  if(effSort==='rate_asc')return [...arr].sort((a,b)=>(a.ratePct??0)-(b.ratePct??0)||(b.unread||0)-(a.unread||0))
  return arr
 }
 const provinceRows=sortRowsBy([...provMap.values()].map(r=>({...r,rate:r.target?r.read/r.target:0,ratePct:r.target?Math.round(100*r.read/r.target):0})).sort((a,b)=>b.target-a.target||a.province.localeCompare(b.province,'zh-Hans-CN')))
 const storeMap=new Map()
 const ensureStore=i=>{
  const key=people[i][2]||'未分配门店'
  if(!storeMap.has(key)){
   const meta=storeMetaOf(key)
   storeMap.set(key,{store:key,city:people[i][3]||meta.city,province:personProvince(i),region:typeof cityToRegion==='function'?cityToRegion(people[i][3]):meta.region,target:0,read:0,unread:0,rate:0,ratePct:0,views:0})
  }
  return storeMap.get(key)
 }
 audience.forEach(i=>{
  const row=ensureStore(i)
  row.target++
  if(logBy.has(i))row.read++;else row.unread++
 })
 scopedLogs.forEach(l=>{
  const pi=+l.person
  if(!people[pi])return
  const row=ensureStore(pi)
  row.views+=+l.views||0
 })
 const storeRows=sortRowsBy([...storeMap.values()].map(r=>({...r,rate:r.target?r.read/r.target:0,ratePct:r.target?Math.round(100*r.read/r.target):0})).sort((a,b)=>b.target-a.target||a.store.localeCompare(b.store,'zh-Hans-CN')))
 const readRows=readers.map(i=>{
  const p=people[i],lg=logBy.get(i)
  return {idx:i,name:p[0],pos:p[1],store:p[2]||'',city:p[3]||'',province:personProvince(i),region:typeof cityToRegion==='function'?cityToRegion(p[3]||''):'',lastAt:lg.lastAt,views:lg.views,source:lg.source,docVersion:lg.docVersion||a.v}
 }).sort((a,b)=>String(b.lastAt).localeCompare(String(a.lastAt)))
 const unreadRows=unread.map(i=>{
  const p=people[i]
  return {idx:i,name:p[0],pos:p[1],store:p[2]||'',city:p[3]||'',province:personProvince(i),region:typeof cityToRegion==='function'?cityToRegion(p[3]||''):'',lastActive:statsActiveAt(i,'all')}
 })
 return {doc:a,docId:a.id,title:a.title,actor,total,readCount:readers.length,unreadCount:unread.length,rate,ratePct:total?Math.round(rate*100):0,views,sources:sourceCounts,
  audience,readers,unread,baseAudience,provinceRows,storeRows,readRows,unreadRows,
  provinceOptions,storeOptions,posOptions,
  filters:{province,store:effStore,pos:effPos,q:q||''}}
}
function buildDocReadCsv(kind,summary){
 if(!summary)return '\uFEFF'
 // 角色白名单守卫（D1）：仅 hq / manager / regional 可导出阅读明细，其余角色仅返回 BOM + 表头（0 条数据行）
 const allowed=['hq','manager','regional'].includes(whoAmI())
 let headers=[],rows=[]
 if(kind==='province'){
  headers=['省份','所属大区','应覆盖人数','已读人数','未读人数','覆盖率','累计浏览次数']
  if(allowed)rows=(summary.provinceRows||[]).map(r=>[r.province,r.region,r.target,r.read,r.unread,(r.ratePct??0)+'%',r.views])
 }else if(kind==='store'){
  headers=['省份','大区','门店','城市','应覆盖人数','已读人数','未读人数','覆盖率','累计浏览次数']
  if(allowed)rows=(summary.storeRows||[]).map(r=>[r.province,r.region,r.store,r.city,r.target,r.read,r.unread,(r.ratePct??0)+'%',r.views])
 }else if(kind==='read'){
  headers=['姓名','岗位','省份','所属大区','门店','城市','最近阅读时间','累计浏览次数','入口来源','文档版本']
  if(allowed)rows=(summary.readRows||[]).map(r=>[r.name,r.pos,r.province,r.region,r.store,r.city,r.lastAt,r.views,r.source,r.docVersion])
 }else{
  headers=['姓名','岗位','省份','所属大区','门店','城市','最近活跃时间','阅读状态']
  if(allowed)rows=(summary.unreadRows||[]).map(r=>[r.name,r.pos,r.province,r.region,r.store,r.city,r.lastActive||'', '未读'])
 }
 return '\uFEFF'+[headers.map(csvCell).join(','),...rows.map(r=>r.map(csvCell).join(','))].join('\n')
}
function exportDocReadCsv(docId){
 const a=doc(docId)
 if(!a)return toast('未找到该知识')
 // D1：仅 hq / manager / regional 可导出阅读明细（tech / support 即使可编辑文档也不可导出人员名单）
 if(!(isHQ()||isManager()||isRegional()))return toast('当前角色暂无导出权限')
 if(!guardAction('exportDocReadCsv',+docId))return toast('当前角色暂无导出权限')
 const s=docReadSummary(docId)
 const kind=['province','store','read','unread'].includes(view.docReadView)?view.docReadView:'province'
 const csv=buildDocReadCsv(kind,s)
 const label={province:'按省份汇总',store:'按门店汇总',read:'已读人员明细',unread:'未读人员名单'}[kind]
 const meta=downloadTextFile(`阅读明细_KB-${a.id}_${label}_${today()}.csv`,csv)
 toast(`已导出「${label}」CSV（${meta.filename}）`)
 return csv
}
function nextSignoffSeqId(){
 const max=(db.signoffs||[]).reduce((m,s)=>{const n=parseInt(String(s?.id||'').replace(/^SG-/,''),10);return Number.isFinite(n)&&n>m?n:m},0)
 return 'SG-'+String(max+1).padStart(2,'0')
}
function remindDocUnread(docId){
 if(!(isHQ()||isManager()||isRegional()))return toast('无权限')
 const a=doc(docId)
 if(!a||!valid(a))return toast('仅已生效文档可发起催办')
 if(!guardAction('remindDocUnread',+docId))return toast('当前角色暂无催读提醒权限')
 const s=docReadSummary(docId)
 const unread=s.unread
 if(!unread.length){
  const msg='当前筛选范围内没有未读人员，无需发送催读提醒'
  toast(msg)
  view.docReadMsg={docId:a.id,kind:'remind',text:msg}
  refreshDocReadDrawer()
  return {created:0,skipped:0,indices:[]}
 }
 db.notices||=[]
 const day=today()
 let created=0,skipped=0
 unread.forEach(i=>{
  const dup=db.notices.some(n=>n.kind==='doc_remind'&&+n.docId===+a.id&&+n.recipient===i&&n.at===day)
  if(dup){skipped++;return}
  db.notices.unshift({text:'📖 催读提醒 · 《'+a.title+'》尚未阅读，请尽快查阅原文并确认',recipient:i,id:a.id,page:'lib',kind:'doc_remind',docId:a.id,at:day})
  created++
 })
 if(created)save()
 const msg=`已向 ${created} 位未读人员发送催读提醒（今日已发跳过 ${skipped} 人）`
 toast(msg)
 view.docReadMsg={docId:a.id,kind:'remind',text:msg+`（${day}）`}
 refreshDocReadDrawer()
 return {created,skipped,indices:unread.slice()}
}
function signoffDocUnread(docId){
 const a=doc(docId)
 if(!a)return toast('未找到该知识')
 if(!guardAction('signoffDocUnread',+docId))return toast('当前角色暂无发起定向必签权限')
 if(typeof signSource==='function'&&!signSource(a))return toast('该知识为内部锁定/岗位限定或已失效，暂不可发起定向必签')
 const s=docReadSummary(docId)
 const unread=s.unread
 if(!unread.length){
  const msg='当前筛选范围内没有未读人员，无需发起定向必签'
  toast(msg)
  view.docReadMsg={docId:a.id,kind:'signoff',text:msg}
  refreshDocReadDrawer()
  return {created:0,skippedSigned:0,skippedSent:0,indices:[]}
 }
 const activeSigns=(db.signoffs||[]).filter(sg=>typeof signCurrent==='function'?signCurrent(sg):true)
 let toCreate=[],skippedSigned=0,skippedSent=0
 unread.forEach(i=>{
  const hit=activeSigns.find(sg=>+sg.kbId===+a.id&&signoffTargetsPerson(sg,i))
  if(hit){
   if((db.signLogs||[]).some(l=>l.signId===hit.id&&+l.person===i))skippedSigned++
   else skippedSent++
   return
  }
  toCreate.push(i)
 })
 if(!toCreate.length){
  const msg=`未创建重复必签：未读人员均已覆盖（已签 ${skippedSigned} 人 / 已发待签 ${skippedSent} 人）`
  toast(msg)
  view.docReadMsg={docId:a.id,kind:'signoff',text:msg+`（${today()}）`}
  refreshDocReadDrawer()
  return {created:0,skippedSigned,skippedSent,indices:[]}
 }
 const id=nextSignoffSeqId()
 const positions=[...new Set(toCreate.map(i=>people[i][1]))]
 const due=addDays(today(),3)
 const signoff={id,kind:'notice',kbId:a.id,v:a.v,title:'【定向必签】'+a.title,positions,areas:['全国'],personIds:toCreate.slice(),due,
  summary:(a.redline?'重点红线：'+a.redline+' ':'')+'请阅读《'+a.title+'》原文并确认已知悉核心口径。',createdAt:today(),source:'doc_read_closure',docId:a.id,submissions:{}}
 db.signoffs.unshift(signoff)
 db.notices||=[]
 toCreate.forEach(i=>{
  db.notices.unshift({text:'新必签通知 · 【定向必签】'+a.title,recipient:i,signId:id,id:a.id,page:'mySignoff',kind:'doc_signoff',docId:a.id,at:today()})
 })
 save()
 const msg=`已对 ${toCreate.length} 位未读人员发起定向必签（${id}） · 已签跳过 ${skippedSigned} 人 · 已发跳过 ${skippedSent} 人`
 toast(msg)
 view.docReadMsg={docId:a.id,kind:'signoff',text:msg+`（截止 ${due}）`}
 refreshDocReadDrawer()
 return {created:toCreate.length,skippedSigned,skippedSent,signId:id,indices:toCreate}
}
function remindDocUnreadByManager(docId){
 if(!(isHQ()||isManager()||isRegional()))return toast('无权限')
 const a=doc(docId)
 if(!a||!valid(a))return toast('仅已生效文档可发起催办')
 if(!guardAction('remindDocUnreadByManager',+docId))return toast('当前角色暂无催读提醒权限')
 const s=docReadSummary(docId)
 const unread=s.unread
 if(!unread.length){
  const msg='当前筛选范围内没有未读人员，无需按店长聚合催办'
  toast(msg)
  view.docReadMsg={docId:a.id,kind:'remind',text:msg}
  refreshDocReadDrawer()
  return {created:0,skipped:0,stores:0}
 }
 const byStore=new Map()
 unread.forEach(i=>{
  const st=people[i]?.[2]||'未分配门店'
  if(!byStore.has(st))byStore.set(st,[])
  byStore.get(st).push(i)
 })
 db.notices||=[]
 const day=today()
 let created=0,skipped=0
 for(const [store,idxs] of byStore.entries()){
  const mgrIdx=people.findIndex(p=>p[2]===store&&p[1]==='门店店长')
  const recipient=mgrIdx>=0?mgrIdx:(roles.hq?.[2]??10)
  const dup=db.notices.some(n=>n.kind==='doc_mgr_remind'&&+n.docId===+a.id&&n.store===store&&n.at===day)
  if(dup){skipped++;continue}
  const names=idxs.slice(0,4).map(i=>people[i]?.[0]||'员工').join('、')+(idxs.length>4?'等':'')
  db.notices.unshift({text:`【门店催办 · ${store}】《${a.title}》仍有 ${idxs.length} 人未读（${names}），请跟进完成`,recipient,id:a.id,page:'lib',kind:'doc_mgr_remind',docId:a.id,store,at:day})
  created++
 }
 if(created)save()
 const msg=`已按店长聚合发出 ${created} 条门店汇总催办（覆盖 ${byStore.size} 店 / ${unread.length} 人 · 同日已发跳过 ${skipped} 店）`
 toast(msg)
 view.docReadMsg={docId:a.id,kind:'remind',text:msg}
 refreshDocReadDrawer()
 return {created,skipped,stores:byStore.size,people:unread.length}
}
function docSourceColor(src){return {'AI搜问':'blue','知识中心':'teal','定向必签':'red','学习项目':'purple','首页推荐':'orange'}[src]||'gray'}
function docSourceHex(src){return {'AI搜问':'#285ef5','知识中心':'#0cad8f','定向必签':'#d94342','学习项目':'#805aed','首页推荐':'#ed8b2d'}[src]||'#98a2b3'}

/* ---------- 5. 阅读与覆盖明细抽屉 ---------- */
function docReadDrawerHtml(docId){
 const a=doc(docId)
 const s=docReadSummary(docId)
 if(!a||!s)return empty('未找到该知识')
 const viewTab=['province','store','read','unread'].includes(view.docReadView)?view.docReadView:'province'
 const actorScopeTxt=s.actor==='manager'?`本店范围（${esc(managerStore())}）`:s.actor==='regional'?`本大区范围（${esc(myRegion())}）`:'全部在岗目标人群'
 const kpi=`<div class="kpis doc-read-kpis">
  <section class="panel"><div class="muted">应覆盖人数</div><h1>${s.total}</h1><small>按文档可见范围与适用岗位计算</small></section>
  <section class="panel"><div class="muted">已读人数</div><h1>${s.readCount}</h1><small>未读 ${s.unreadCount} 人</small></section>
  <section class="panel"><div class="muted">阅读覆盖率</div><h1 style="color:${s.total?(s.rate>=0.5?'#0a9382':'#d97706'):'#78859a'}">${s.total?s.ratePct+'%':'—'}</h1><small>${s.total?`${s.readCount} / ${s.total} 人`:'无目标人群'}</small></section>
  <section class="panel"><div class="muted">累计浏览次</div><h1>${s.views}</h1><small>来源于全部有效阅读留痕</small></section>
 </div>`
 const srcBar=s.views?`<div class="doc-read-srcbar" aria-label="来源渠道分布">${s.sources.filter(x=>x.views>0).map(x=>`<i style="width:${Math.round(100*x.views/Math.max(1,s.views))}%;background:${docSourceHex(x.source)}"></i>`).join('')}</div>`:''
 const srcHtml=`<div class="subcard doc-read-sources-card"><div class="between wrap" style="gap:8px"><b>来源渠道分布</b><small class="muted">按浏览次数统计 · 共 ${s.views} 次</small></div><div class="row wrap doc-read-source-chips">${s.sources.map(x=>`<span class="doc-read-source-chip">${tag(x.source,docSourceColor(x.source))}<b>${x.views}</b><small>次</small></span>`).join('')}</div>${srcBar}</div>`
 const filterHtml=`<div class="between wrap doc-read-filters" style="gap:8px">
  <div class="row wrap" style="gap:8px">
   <select data-k="docReadProvince" aria-label="按省份筛选">${s.provinceOptions.map(v=>`<option value="${esc(v)}" ${s.filters.province===v?'selected':''}>${v==='全部'?'全部省份':esc(v)}</option>`).join('')}</select>
   <select data-k="docReadStore" aria-label="按门店筛选">${s.storeOptions.map(v=>`<option value="${esc(v)}" ${s.filters.store===v?'selected':''}>${v==='全部'?'全部门店':esc(v)}</option>`).join('')}</select>
   <select data-k="docReadPos" aria-label="按岗位筛选">${s.posOptions.map(v=>`<option value="${esc(v)}" ${s.filters.pos===v?'selected':''}>${v==='全部'?'全部岗位':esc(v)}</option>`).join('')}</select>
   <select data-k="docReadChannel" aria-label="按渠道筛选"><option value="全部" ${(view.docReadChannel||'全部')==='全部'?'selected':''}>全部渠道</option><option value="direct" ${view.docReadChannel==='direct'?'selected':''}>直营</option><option value="authorized" ${view.docReadChannel==='authorized'?'selected':''}>授权</option></select>
   <select data-k="docReadStoreType" aria-label="按门店类型筛选"><option value="全部" ${(view.docReadStoreType||'全部')==='全部'?'selected':''}>全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}" ${view.docReadStoreType===k?'selected':''}>${esc(v.short)}</option>`).join('')}</select>
   <select data-k="docReadSort" aria-label="快捷排序"><option value="default" ${(view.docReadSort||'default')==='default'?'selected':''}>默认排序</option><option value="unread_desc" ${view.docReadSort==='unread_desc'?'selected':''}>未读人数降序</option><option value="rate_asc" ${view.docReadSort==='rate_asc'?'selected':''}>覆盖率升序</option></select>
   <form class="inlineform" data-f="docReadSearch">${input('q',s.filters.q,'搜姓名 / 工号 / 门店 / 岗位')}<button aria-label="搜索">${ic('search')}</button></form>
  </div>
  <div class="row">${(isHQ()||isManager()||isRegional())?btn('exportDocReadCsv','导出 CSV','file-spreadsheet','outline slim',docId):''}</div>
 </div>`
 const tabs=[['province','按省份汇总'],['store','按门店汇总'],['read',`已读人员明细 (${s.readCount})`],['unread',`未读人员名单 (${s.unreadCount})`]]
  .map(([k,l])=>btn('docReadView',l,'','chip '+(viewTab===k?'selected':''),k)).join('')
 const pctTag=(ratePct,total)=>total?(ratePct>=50?tag(ratePct+'%','teal'):tag(ratePct+'%','orange')):'<span class="muted">—</span>'
 let content=''
 if(viewTab==='province'){
  const pg=paginate(s.provinceRows,'drProvPg',10)
  content=pg.slice.length?`<div class="table-wrap"><table class="cms-table doc-read-table"><thead><tr><th class="col-sticky">省份（所属大区）</th><th>应覆盖人数</th><th>已读人数</th><th>未读人数</th><th>覆盖率</th><th>累计浏览次</th></tr></thead><tbody>${pg.slice.map(r=>`<tr><td class="col-sticky"><b>${esc(r.province)}</b> <small class="muted">${esc(r.region)}</small></td><td>${r.target}</td><td>${r.read}</td><td>${r.unread?tag(r.unread+' 人','orange'):'<span class="muted">0</span>'}</td><td>${pctTag(r.ratePct,r.target)}</td><td>${r.views}</td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无省份汇总数据','请调整筛选条件')
 }else if(viewTab==='store'){
  const pg=paginate(s.storeRows,'drStorePg',10)
  content=pg.slice.length?`<div class="table-wrap"><table class="cms-table doc-read-table"><thead><tr><th class="col-sticky">门店（省 / 市）</th><th>应覆盖人数</th><th>已读人数</th><th>未读人数</th><th>覆盖率</th><th>累计浏览次</th></tr></thead><tbody>${pg.slice.map(r=>`<tr><td class="col-sticky"><b>${esc(r.store)}</b><div class="muted" style="font-size:12px">${esc(r.province)} · ${esc(r.city)}</div></td><td>${r.target}</td><td>${r.read}</td><td>${r.unread?tag(r.unread+' 人','orange'):'<span class="muted">0</span>'}</td><td>${pctTag(r.ratePct,r.target)}</td><td>${r.views}</td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无门店汇总数据','请调整筛选条件')
 }else if(viewTab==='read'){
  const pg=paginate(s.readRows,'drReadPg',10)
  content=pg.slice.length?`<div class="table-wrap"><table class="cms-table doc-read-table"><thead><tr><th class="col-sticky">姓名 / 岗位</th><th>省 · 店</th><th>最近阅读时间</th><th>累计浏览</th><th>入口来源</th><th>文档版本</th></tr></thead><tbody>${pg.slice.map(r=>`<tr><td class="col-sticky"><b>${esc(r.name)}</b><div class="muted" style="font-size:12px">${esc(r.pos)}</div></td><td><div>${esc(r.store)}</div><small class="muted">${esc(r.province)} · ${esc(r.city)}</small></td><td>${esc(r.lastAt||'—')}</td><td>${r.views} 次</td><td>${tag(r.source,docSourceColor(r.source))}</td><td>v${esc(r.docVersion)}</td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('当前筛选范围内暂无已读人员')
 }else{
  const canSign=guardAction('signoffDocUnread',+docId)
  const canRemind=guardAction('remindDocUnread',+docId)
  const unreadStoreCnt=new Set(s.unreadRows.map(r=>r.store).filter(Boolean)).size
  const unreadProvCnt=new Set(s.unreadRows.map(r=>r.province).filter(Boolean)).size
  const msg=view.docReadMsg&&+view.docReadMsg.docId===+docId?`<div class="doc-read-result">${tag(view.docReadMsg.kind==='signoff'?'定向必签结果':'催读提醒结果',view.docReadMsg.kind==='signoff'?'blue':'teal')}<span>${esc(view.docReadMsg.text)}</span></div>`:''
  const actions=`<div class="between wrap doc-read-actions" style="gap:8px"><div class="row wrap" style="gap:8px">${canSign?btn('signoffDocUnread','对未读人员发起定向必签','badge-check','primary slim',docId):''}${canRemind?btn('remindDocUnread','发送催读提醒','bell','light slim',docId):''}${canRemind?btn('remindDocUnreadByManager','按店长聚合催办','building-2','outline slim',docId):''}<small class="muted">汇总命中 <b>${s.unreadRows.length}</b> 人 · 跨 <b>${unreadStoreCnt}</b> 店 / <b>${unreadProvCnt}</b> 省（同店多人合并为 1 条店长催办；已签/已发自动跳过）</small></div></div>${msg}`
  const pg=paginate(s.unreadRows,'drUnreadPg',10)
  const table=pg.slice.length?`<div class="table-wrap"><table class="cms-table doc-read-table"><thead><tr><th class="col-sticky">姓名 / 岗位</th><th>省 · 店</th><th>岗位</th><th>最近活跃时间</th><th>阅读状态</th></tr></thead><tbody>${pg.slice.map(r=>`<tr><td class="col-sticky"><b>${esc(r.name)}</b></td><td><div>${esc(r.store)}</div><small class="muted">${esc(r.province)} · ${esc(r.city)}</small></td><td>${esc(r.pos)}</td><td>${esc(r.lastActive||'暂无阅读记录')}</td><td>${tag('未读','orange')}</td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:'<p class="muted" style="padding:10px 0">当前筛选范围内没有未读人员，覆盖率已达标 ✓</p>'
  content=actions+table
 }
 return `<div class="doc-read-head"><div class="row wrap" style="gap:6px">${tag('KB-'+a.id,'blue')}${tag(tplOf(a).badge,tplOf(a).color)}${tag(scopeLabelOfDoc(a),'gray')}</div><h3 class="doc-read-title">${esc(a.title)}</h3><small class="muted doc-read-scope-note">受众范围：${actorScopeTxt} · 仅统计在岗目标人群 · 口径基准日 ${today()} · 口径说明：知识库管理覆盖率按目标岗位在岗受众统计，学情看板阅读数含全部浏览留痕</small></div>`+
  kpi+srcHtml+
  `<div class="panel doc-read-tabs-bar"><div class="row wrap" style="gap:6px">${tabs}</div></div>`+
  filterHtml+
  `<div class="doc-read-view">${content}</div>`
}
function scopeLabelOfDoc(a){
 if(!a)return ''
 return a.restrictPositions?'仅限指定岗位可见':scopeNames[scopeOf(a)]||'全员可见'
}
function openDocReadDrawer(docId,opt={}){
 const a=doc(docId)
 if(!a)return toast('未找到该知识')
 // D1：单篇阅读明细涉及个人名单，仅 hq / manager / regional 可查看；tech / support 不可越权打开
 if(!(isHQ()||isManager()||isRegional()))return toast('当前角色暂无阅读明细查看权限')
 if(!canRead(a))return toast('无权查看该知识阅读明细')
 // O4：非生效文档（过期 / 草稿 / 熔断 / 待生效）不提供阅读明细抽屉
 if(!valid(a))return toast('该知识未生效或已归档，暂不可查看阅读明细')
 if(!opt.keep){
  view.docReadDocId=+docId
  view.docReadView='province'
  view.docReadProvince='全部';view.docReadStore='全部';view.docReadPos='全部';view.docReadQ=''
  view.docReadMsg=null
 }
 if(!['province','store','read','unread'].includes(view.docReadView))view.docReadView='province'
 openModal(`阅读与覆盖明细 · KB-${a.id}`,docReadDrawerHtml(+docId),true)
}
function refreshDocReadDrawer(){
 const id=+view.docReadDocId
 const body=$('#overlay .modal-body')
 if(!body||!id)return
 const st=body.scrollTop
 body.innerHTML=docReadDrawerHtml(id)
 body.scrollTop=st
}

/* ---------- 6. 内容管理列表：阅读覆盖列与筛选 ---------- */
// 仅「已发布且当前生效」的文档才展示阅读覆盖；草稿 / 待审核 / 已退回 / 待生效 / 未发布等一律降噪为 —。
// 注意：审核队列副本（db.review）虽带有效字段，但 status 仍为 待审核 / 草稿 / 已退回，必须排除。
function docCoveragePublished(a){
 return valid(a)&&(!a.status||a.status==='已发布')
}
// 轻量克制文字标：用细点 + 小号文字替代大面积红底胶囊，避免把表格行撑成 3 行高
function docCoverageFlagHtml(cov){
 if(cov.views===0)return '<span class="cov-flag cov-zero"><i></i>零浏览</span>'
 if(cov.total&&cov.rate<0.5)return '<span class="cov-flag cov-low"><i></i>低覆盖 &lt;50%</span>'
 return `<span class="cov-flag cov-ok"><i></i>已覆盖 ${cov.ratePct}%</span>`
}
function docCoverageCellHtml(a){
 // O4 + 精修：草稿 / 待审核 / 已退回 / 待生效 / 未发布 / 已归档等非生效文档仅显示灰色 —，不挂零浏览徽标、无阅读明细入口
 if(!docCoveragePublished(a))return '<div class="read-cov-cell"><span class="read-cov-plain muted">—</span></div>'
 const cov=docReadCoverage(a,{actor:'hq'})
 const num=`<b>${cov.total?cov.readCount+'/'+cov.total+'人':'—'}</b> <small class="muted">· ${cov.views}次</small>`
 const flag=docCoverageFlagHtml(cov)
 // D1 + O5：tech / support（expert）仅渲染纯文本覆盖率数字，不提供可点击抽屉按钮与导出入口
 if(isExpert())return `<div class="read-cov-cell"><span class="read-cov-plain">${num}</span>${flag}</div>`
 return `<div class="read-cov-cell"><button type="button" class="read-cov-btn" data-a="openDocReadDrawer" data-v="${a.id}" title="点击查看阅读与覆盖明细">${num}</button>${flag}</div>`
}
function docCoverageMiniHtml(a){
 if(!docCoveragePublished(a))return '<span class="read-cov-inline"><span class="read-cov-plain muted">—</span></span>'
 const cov=docReadCoverage(a,{actor:'hq'})
 const flag=docCoverageFlagHtml(cov)
 const plain=`<span class="muted">${cov.total?cov.readCount+'/'+cov.total+'人':'—'} · ${cov.views}次</span>`
 if(isExpert())return `<span class="read-cov-inline">${flag}${plain}</span>`
 return `<span class="read-cov-inline">${flag}${plain}${btn('openDocReadDrawer','阅读明细','bar-chart-3','link blueText',a.id)}</span>`
}
function docMatchesReadFilter(a,filter){
 if(!filter||filter==='全部')return true
 if(!docCoveragePublished(a))return false
 const cov=docReadCoverage(a,{actor:'hq'})
 if(filter==='zero')return cov.views===0
 if(filter==='low')return cov.views>0&&cov.total>0&&cov.rate<0.5
 return true
}

/* ---------- 7. 个人能力档案「文章浏览记录」 + 我的学习「我最近阅读的知识」 ---------- */
function personReadHistoryRows(idx){
 const logs=(db.viewLogs||[]).filter(l=>+l.person===+idx)
 const map=new Map()
 logs.forEach(l=>{
  const id=+l.docId
  const cur=map.get(id)||{docId:id,views:0,lastAt:'',source:'',docVersion:l.docVersion||''}
  cur.views+=+l.views||0
  if(String(l.at||'')>cur.lastAt){cur.lastAt=String(l.at||'');cur.source=l.source||'知识中心';cur.docVersion=l.docVersion||cur.docVersion}
  map.set(id,cur)
 })
 return [...map.values()].sort((a,b)=>String(b.lastAt).localeCompare(String(a.lastAt)))
}
function kbCodeOf(id){
 const s=String(id??'').trim()
 return /^\d+$/.test(s)?('KB-'+s):'KB-未编号'
}
function personReadHistoryHtml(idx){
 if(['tech','support'].includes(whoAmI()))return ''
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const rows=personReadHistoryRows(idx)
 const totalViews=rows.reduce((s,r)=>s+r.views,0)
 const body=rows.length?`<div class="table-wrap"><table class="cms-table person-read-table resp-card-table"><thead><tr><th>文章标题</th><th>${fl?'版本':'编号 / 版本'}</th><th>入口来源</th><th>最近阅读</th><th>累计浏览</th></tr></thead><tbody>${rows.map(r=>{
  const a=doc(r.docId)
  const title=a&&canRead(a)?`<button type="button" class="link-title person-read-title-btn" data-a="openPersonDoc" data-v="${r.docId}">${esc(a.title)}</button>`:`<span class="muted">${esc(a?.title||(fl?'该知识已不可用':(kbCodeOf(r.docId)+'（已不可用）')))}</span>`
  const verTxt=fl?`v${esc(r.docVersion||a?.v||'-')}`:`${kbCodeOf(r.docId)} · v${esc(r.docVersion||a?.v||'-')}`
  return `<tr><td data-lbl="文章标题">${title}</td><td data-lbl="${fl?'版本':'编号 / 版本'}"><small class="muted">${verTxt}</small></td><td data-lbl="入口来源">${tag(r.source||'知识中心',docSourceColor(r.source||'知识中心'))}</td><td data-lbl="最近阅读"><small>${esc(r.lastAt||'—')}</small></td><td data-lbl="累计浏览"><b>${r.views}</b> 次</td></tr>`
 }).join('')}</tbody></table></div>`:'<p class="muted" style="margin-top:6px">暂无文章浏览记录，打开任意知识详情后将自动留痕。</p>'
 return `<div class="subcard spacing person-read-history"><h4>📖 文章浏览记录（${rows.length} 篇 · ${totalViews} 次）</h4>${body}</div>`
}
function myRecentViewLogs(limit=5){
 const rows=personReadHistoryRows(db.person)
 return rows.slice(0,limit)
}
function canViewLearnReads(target){
 const who=whoAmI()
 const p=people[target]
 if(!Number.isFinite(target)||!p)return false
 return isHQ()
  ||(isManager()&&p[2]===managerStore())
  ||(isRegional()&&p[3]!=='全国'&&(typeof learnerInRegion==='function'?learnerInRegion(target):personInScope(target)))
  ||(!['hq','manager','regional'].includes(who)&&target===+db.person)
}
function readHistFilteredRows(target,st={}){
 const all=personReadHistoryRows(target)
 const src=st.src&&st.src!=='all'?st.src:''
 const q=norm(String(st.q||'').trim())
 return {
  all,
  filtered:all.filter(r=>{
   if(src&&(r.source||'知识中心')!==src)return false
   if(!q)return true
   const a=doc(r.docId)
   return norm(`${a?.title||''} ${kbCodeOf(r.docId)}`).includes(q)
  })
 }
}
function readHistListHtml(target,st,pgAction='readHistPg'){
 const {filtered}=readHistFilteredRows(target,st)
 const pageSize=10
 const totalPages=Math.max(1,Math.ceil(filtered.length/pageSize))
 const pg=Math.min(Math.max(1,parseInt(st.pg,10)||1),totalPages)
 st.pg=pg
 const slice=filtered.slice((pg-1)*pageSize,pg*pageSize)
 const self=target===+db.person
 const rowsHtml=slice.length?slice.map(r=>{
  const a=doc(r.docId)
  const usable=a&&canRead(a)&&valid(a)
  const src=r.source||'知识中心'
  const actAttr=self?`data-a="readDocSrc" data-v="${r.docId}|学习项目"`:`data-a="openPersonDoc" data-v="${r.docId}"`
  return usable
   ?`<button type="button" class="read-hist-item" ${actAttr}><span class="read-hist-title">${esc(a.title)}</span><span class="read-hist-meta">${tag(src,docSourceColor(src))}<small class="muted">${esc(r.lastAt||'')} · 累计 ${r.views} 次</small></span></button>`
   :`<div class="read-hist-item is-disabled"><span class="read-hist-title">${esc(a?.title||kbCodeOf(r.docId))}</span><span class="read-hist-meta">${tag(src,docSourceColor(src))}<small class="muted">该知识当前不可阅读</small></span></div>`
 }).join(''):'<p class="muted" style="padding:18px 0;text-align:center">没有符合筛选条件的阅读记录。</p>'
 const pagerHtml=filtered.length>pageSize
  ?`<div class="read-hist-pager between wrap" style="gap:8px;margin-top:12px;padding-top:10px;border-top:1px solid #eef2f7"><small class="muted">共 ${filtered.length} 篇 · 每页 ${pageSize} 条</small><div class="row wrap" style="gap:8px;align-items:center"><button type="button" class="outline slim" data-a="${pgAction}" data-v="${pg-1}" ${pg<=1?'disabled':''}>上一页</button><span class="muted">·</span><span class="read-hist-pg-info" style="font-size:12.5px">第 ${pg} / ${totalPages} 页</span><span class="muted">·</span><button type="button" class="outline slim" data-a="${pgAction}" data-v="${pg+1}" ${pg>=totalPages?'disabled':''}>下一页</button></div></div>`
  :(filtered.length?`<div class="read-hist-pager" style="margin-top:10px;padding-top:8px;border-top:1px solid #eef2f7"><small class="muted">共 ${filtered.length} 篇（第 1 / 1 页）</small></div>`:'')
 return {filteredCount:filtered.length,html:`<div class="read-hist-list">${rowsHtml}</div>${pagerHtml}`}
}
function renderReadHistoryModal(onlyBody=false){
 const st=view.readHistModal
 if(!st||!canViewLearnReads(st.target))return
 const {all}=readHistFilteredRows(st.target,st)
 const res=readHistListHtml(st.target,st,'readHistPg')
 if(onlyBody&&$('#readHistListWrap')){
  $('#readHistListWrap').innerHTML=res.html
  if($('#readHistCount'))$('#readHistCount').textContent=`匹配 ${res.filteredCount} / 共 ${all.length} 篇`
  if($('#readHistClearSlot'))$('#readHistClearSlot').innerHTML=st.q?`<button type="button" class="inline-clear" data-a="clearReadHistQ" aria-label="清空">×</button>`:''
  return
 }
 const self=st.target===+db.person
 const whoLbl=self?'我的':`${people[st.target]?.[0]||''}的`
 const srcOpts=[['all','全部来源'],['AI搜问','AI搜问'],['学习项目','学习项目'],['定向必签','定向必签'],['知识中心','知识中心'],['首页推荐','首页推荐']]
 const body=`<div class="read-hist-modal">
  <div class="read-hist-toolbar row wrap" style="gap:8px;align-items:center;margin-bottom:10px">
   <div class="read-hist-search-wrap"><input type="search" id="readHistQ" data-k="readHistQ" value="${esc(st.q||'')}" placeholder="按文章标题搜索…" autocomplete="off" aria-label="按标题搜索阅读记录"><span id="readHistClearSlot">${st.q?`<button type="button" class="inline-clear" data-a="clearReadHistQ" aria-label="清空">×</button>`:''}</span></div>
   <select class="read-hist-src-sel" data-k="readHistSrc" aria-label="按来源筛选阅读记录">${srcOpts.map(([k,lbl])=>`<option value="${esc(k)}" ${(st.src||'all')===k?'selected':''}>${esc(lbl)}</option>`).join('')}</select>
   <small id="readHistCount" class="muted" style="margin-left:auto">匹配 ${res.filteredCount} / 共 ${all.length} 篇</small>
  </div>
  <div id="readHistListWrap">${res.html}</div>
 </div>`
 openModal(`${whoLbl}全部阅读记录（共 ${all.length} 篇）`,body,true)
}
function openReadHistoryModal(targetIdx=db.person){
 const target=+targetIdx
 if(!canViewLearnReads(target))return toast('无权查看该人员阅读记录')
 view.readHistModal={target,q:'',src:'all',pg:1}
 renderReadHistoryModal(false)
}
function refreshLearnReadsTab(targetIdx=db.person){
 const target=+targetIdx
 if(!canViewLearnReads(target)||!$('#learnReadsListWrap'))return
 const st={q:view.learnReadsQ||'',src:view.learnReadsSrc||'all',pg:view.learnReadsPg||1}
 const {all}=readHistFilteredRows(target,st)
 const res=readHistListHtml(target,st,'learnReadsPg')
 view.learnReadsPg=st.pg
 $('#learnReadsListWrap').innerHTML=res.html
 if($('#learnReadsCount'))$('#learnReadsCount').textContent=`匹配 ${res.filteredCount} / 共 ${all.length} 篇`
 if($('#learnReadsClearSlot'))$('#learnReadsClearSlot').innerHTML=st.q?`<button type="button" class="inline-clear" data-a="clearLearnReadsQ" aria-label="清空">×</button>`:''
}
function learnReadHistoryTabHtml(idx=db.person){
 const target=+idx
 if(!canViewLearnReads(target))return ''
 const st={q:view.learnReadsQ||'',src:view.learnReadsSrc||'all',pg:view.learnReadsPg||1}
 const {all}=readHistFilteredRows(target,st)
 const res=readHistListHtml(target,st,'learnReadsPg')
 view.learnReadsPg=st.pg
 const self=target===+db.person
 const whoLbl=self?'我的':`${esc(people[target]?.[0]||'')}的`
 const srcOpts=[['all','全部来源'],['AI搜问','AI搜问'],['学习项目','学习项目'],['定向必签','定向必签'],['知识中心','知识中心'],['首页推荐','首页推荐']]
 const body=all.length?`<div class="read-hist-toolbar row wrap" style="gap:8px;align-items:center;margin-bottom:10px">
  <div class="read-hist-search-wrap"><input type="search" id="learnReadsQ" data-k="learnReadsQ" value="${esc(st.q)}" placeholder="按文章标题搜索…" autocomplete="off" aria-label="按标题搜索阅读记录"><span id="learnReadsClearSlot">${st.q?`<button type="button" class="inline-clear" data-a="clearLearnReadsQ" aria-label="清空">×</button>`:''}</span></div>
  <select class="read-hist-src-sel" data-k="learnReadsSrc" aria-label="按来源筛选阅读记录">${srcOpts.map(([k,lbl])=>`<option value="${esc(k)}" ${st.src===k?'selected':''}>${esc(lbl)}</option>`).join('')}</select>
  <small id="learnReadsCount" class="muted" style="margin-left:auto">匹配 ${res.filteredCount} / 共 ${all.length} 篇</small>
 </div><div id="learnReadsListWrap">${res.html}</div>`:'<p class="muted">暂无阅读记录，进入「知识中心」打开任意文章后会在这里留下你的阅读留痕。</p>'
 return section(`${whoLbl}全部阅读记录（共 ${all.length} 篇）`,body,`<small class="muted">${self?'仅展示本人阅读留痕':'仅展示该学员阅读留痕'}</small>`,'learn-reads-tab-card')
}
function learnRecentReadsHtml(idx=db.person){
 const target=+idx
 if(!canViewLearnReads(target))return ''
 const totalRows=personReadHistoryRows(target)
 const defaultN=3
 const rows=totalRows.slice(0,defaultN)
 const items=rows.map(r=>{
  const a=doc(r.docId)
  const usable=a&&canRead(a)&&valid(a)
  // D4：从「我的学习」点击文章统一记入「学习项目」来源
  const title=usable?`<button type="button" class="learn-recent-item" data-a="readDocSrc" data-v="${r.docId}|学习项目"><span class="learn-recent-title">${esc(a.title)}</span><span class="learn-recent-meta">${tag(r.source||'知识中心',docSourceColor(r.source||'知识中心'))}<small class="muted">${esc(r.lastAt||'')} · 累计 ${r.views} 次</small></span></button>`:`<div class="learn-recent-item is-disabled"><span class="learn-recent-title">${esc(a?.title||kbCodeOf(r.docId))}</span><small class="muted">该知识当前不可阅读</small></div>`
  return title
 }).join('')
 const moreBtn=totalRows.length>defaultN?`<div class="row" style="margin-top:8px;justify-content:center">${btn('openReadHistoryModal',`查看全部浏览记录（共 ${totalRows.length} 篇）→`,'history','outline slim',String(target))}</div>`:''
 const body=rows.length?`<div class="learn-recent-list">${items}</div>${moreBtn}`:'<p class="muted">暂无阅读记录，进入「知识中心」打开任意文章后会在这里留下你的最近阅读。</p>'
 const self=target===+db.person
 return section(self?'我最近阅读的知识':'最近阅读的知识',body,`<small class="muted">${self?'仅展示本人阅读留痕':'仅展示该学员阅读留痕'} · 共 ${totalRows.length} 篇</small>`,'learn-recent-card person-read-history')
}
