// 四层权限 11 种演示身份：[显示名, 说明, 对应people索引, 权限层(L1/L2/L3/L4), 岗位名, 所属大区(可选)]
const roles={
 hq:['总部运营','L1 总部治理 · 全局知识审核、对外发布与培训大盘',10,'L1','总部运营'],
 regional:['区域培训老师 · 华东','L3 区域培训运营 · 仅查看本大区（华东）培训数据、报名/取消审批、入店辅导与反馈',11,'L3','区域培训老师','华东'],
 manager:['门店店长','L3 门店管理 · 晨会带教、陪练点评、入店辅导与报名审批（不可改总部口径）',6,'L3','门店店长'],
 sales:['零售顾问','L4 一线销售 · 展厅选车、异议话术与必签',0,'L4','零售顾问'],
 testdrive:['试驾专员','L4 一线试驾 · 试驾安全红线、车型体验与陪练',7,'L4','试驾专员'],
 dcc:['DCC专员','L4 线上外呼 · 线索邀约、商政权益与QA快答',8,'L4','DCC专员'],
 delivery:['交付专员','L4 一线交付 · 验车清单、数字钥匙与异常阻断',1,'L4','交付专员'],
 service:['服务顾问','L4 一线售后 · 车机排查、保养预约与服务转单',2,'L4','服务顾问'],
 parts:['备件专员','L4 备件协同 · 备件调拨、三包索赔与ETA预警',9,'L4','备件专员'],
 tech:['技术专员','L2 专业维护 · 技术专属资料与技术实训（总部默认不可读）',4,'L2','技术专员'],
 support:['客服专员','L2 专业维护 · 客服专属资料与会商演练（总部默认不可读）',5,'L2','客服专员']
}
const scopeNames={staff:'全体员工',tech:'仅技术',support:'仅客服',joint:'技术与客服',manager:'仅店长与总部'}
const CITY_TO_REGION={
 上海:'华东',上海市:'华东',杭州:'华东',浙江省:'华东',宁波:'华东',温州:'华东',嘉兴:'华东',绍兴:'华东',金华:'华东',台州:'华东',湖州:'华东',
 苏州:'华东',南京:'华东',江苏省:'华东',无锡:'华东',常州:'华东',南通:'华东',徐州:'华东',扬州:'华东',盐城:'华东',
 合肥:'华东',安徽省:'华东',芜湖:'华东',福州:'华东',厦门:'华东',泉州:'华东',福建省:'华东',南昌:'华东',江西省:'华东',青岛:'华东',济南:'华东',山东省:'华东',
 北京:'华北',北京市:'华北',天津:'华北',天津市:'华北',石家庄:'华北',唐山:'华北',保定:'华北',河北省:'华北',太原:'华北',山西省:'华北',呼和浩特:'华北',内蒙古自治区:'华北',
 深圳:'华南',广州:'华南',东莞:'华南',佛山:'华南',珠海:'华南',中山:'华南',惠州:'华南',广东省:'华南',南宁:'华南',柳州:'华南',桂林:'华南',广西壮族自治区:'华南',海口:'华南',三亚:'华南',海南省:'华南',
 成都:'西南',四川省:'西南',绵阳:'西南',重庆:'西南',重庆市:'西南',贵阳:'西南',遵义:'西南',贵州省:'西南',昆明:'西南',云南省:'西南',拉萨:'西南',西藏自治区:'西南',
 西安:'西北',陕西省:'西北',咸阳:'西北',兰州:'西北',甘肃省:'西北',西宁:'西北',青海省:'西北',银川:'西北',宁夏回族自治区:'西北',乌鲁木齐:'西北',新疆维吾尔自治区:'西北',
 武汉:'华中',湖北省:'华中',宜昌:'华中',长沙:'华中',湖南省:'华中',郑州:'华中',河南省:'华中',洛阳:'华中',
 沈阳:'东北',大连:'东北',辽宁省:'东北',长春:'东北',吉林省:'东北',哈尔滨:'东北',黑龙江省:'东北',
 全国:'全国'
}
const cityToRegion=c=>{
 const s=String(c||'').trim()
 if(CITY_TO_REGION[s])return CITY_TO_REGION[s]
 if(REGION_LIST.includes(s))return s
 if(typeof CITY_TO_PROVINCE!=='undefined'&&CITY_TO_PROVINCE[s]&&CITY_TO_REGION[CITY_TO_PROVINCE[s]])return CITY_TO_REGION[CITY_TO_PROVINCE[s]]
 return ''
}
const whoAmI=()=>db.actor||'hq'
const isHQ=()=>whoAmI()=='hq'
const isRegional=()=>whoAmI()=='regional'
const myRegion=()=>roles[whoAmI()]?.[5]||''
const isManager=()=>whoAmI()=='manager'
const isFrontlineRole=()=>['sales','testdrive','dcc','delivery','service','parts'].includes(whoAmI())
const kpDisplayName=(kpId,fallback='')=>{
 const k=(typeof db!=='undefined'&&Array.isArray(db.kps)?db.kps:[]).find(x=>x.id===kpId)
 return k?.name||fallback||kpId||''
}
const cleanFrontlineText=s=>String(s||'')
 .replace(/[（(]\s*DQ-[A-Za-z0-9_-]+\s*[）)]/g,'')
 .replace(/\bDQ-[A-Za-z0-9_-]+\b/g,'')
 .replace(/\bTSK-REM-[A-Za-z0-9_-]+\b/g,'')
 .replace(/\bRM-\d+\b/g,'')
 .replace(/\bKP-[A-Za-z0-9_-]+\b/g,m=>kpDisplayName(m,m))
 .replace(/\bKB-(\d+)\b/g,(_,id)=>{const a=typeof doc==='function'?doc(+id):null;return a?.title?`《${a.title}》`:'关联知识'})
 .replace(/\s{2,}/g,' ')
 .trim()
function managerScopeBadgeHtml(){
 if(!isManager())return ''
 const sts=typeof managerStores==='function'?managerStores():[]
 if(sts.length>1)return tag(`当前范围：${sts.length} 家管理门店`,'purple')
 return tag(`当前范围：${sts[0]||'本店'}`,'purple')
}
const isExpert=()=>['tech','support'].includes(whoAmI())
const isOwner=()=>['hq','tech','support'].includes(whoAmI())
const canCoachManage=()=>isHQ()||isManager()||isRegional()
const canApproveEnroll=()=>isHQ()||isManager()||isRegional()
const myPosName=()=>roles[whoAmI()]?.[4]||'零售顾问'
const activeRegionScope=()=>isRegional()?myRegion():(view.regScope||'全国')
const activeChannelScope=()=>isHQ()?(view.scopeChannel||'全部'):'全部'
const activeStoreTypeScope=()=>isHQ()?(view.scopeStoreType||'全部'):'全部'
function managerStores(){
 const idx=roles.manager?.[2]??db.person
 const primary=people[idx]?.[2]||''
 const extras=Array.isArray(roles.manager?.[6])?roles.manager[6]:[]
 return [...new Set([primary,...extras].filter(Boolean))]
}
function actorScopeDescriptor(actor=whoAmI()){
 const info=roles[actor]
 if(!info)return {level:'none',regions:[],provinces:[],stores:[],channels:[],label:'未授权'}
 if(actor==='hq')return {level:'hq',regions:[...REGION_LIST],provinces:['全国'],stores:['全部门店'],channels:['direct','authorized'],label:'全国 · 全渠道'}
 if(actor==='regional'){const rg=info[5]||'';return {level:'regional',regions:rg?[rg]:[],provinces:typeof provincesOfRegion==='function'?provincesOfRegion(rg):[],stores:['本大区门店'],channels:['direct','authorized'],label:rg?rg+'大区':'未分配大区'}}
 if(actor==='manager'){const sts=managerStores();return {level:'manager',regions:[],provinces:[],stores:sts,channels:['direct','authorized'],label:sts.length>1?`多店管理（${sts.length} 家）`:`单店（${sts[0]||'未分配'}）`}}
 if(['tech','support'].includes(actor))return {level:'expert',regions:[],provinces:[],stores:[],channels:['direct','authorized'],label:'专业密级 · 仅省/店聚合'}
 const pIdx=info[2],st=people[pIdx]?.[2]||''
 return {level:'frontline',regions:[],provinces:[],stores:st?[st]:[],channels:['direct','authorized'],label:'本人 / 所属门店'}
}
const regionMatch=(cityOrArea,scope=activeRegionScope())=>{
 if(!scope||scope==='全国')return true
 if(!cityOrArea||cityOrArea==='全国')return true
 return cityOrArea===scope||cityToRegion(cityOrArea)===scope
}
const personInScope=idx=>{
 const p=people[idx];if(!p)return false
 // 店长仅可操作/查看本店人员（多店店长支持 managerStores 全部管理门店）
 if(isManager()&&!managerStores().includes(p[2]))return false
 const sc=activeRegionScope()
 if(!(sc==='全国'||regionMatch(p[3],sc)))return false
 const ch=activeChannelScope(),st=activeStoreTypeScope()
 if(ch!=='全部'||st!=='全部'){
  const sm=typeof storeMetaOf==='function'?storeMetaOf(p[2]):{channel:'direct',storeType:'experience'}
  if(ch!=='全部'&&sm.channel!==ch)return false
  if(st!=='全部'&&sm.storeType!==st)return false
 }
 return true
}
const enrollmentInScope=e=>{
 if(!e)return false
 if(isManager()){const st=people[e.person]?.[2]||e.store||'';if(!managerStores().includes(st))return false}
 if(!regionMatch(e.city||people[e.person]?.[3],activeRegionScope()))return false
 const ch=activeChannelScope(),st=activeStoreTypeScope()
 if(ch!=='全部'||st!=='全部'){
  const store=people[e.person]?.[2]||e.store||''
  const sm=typeof storeMetaOf==='function'?storeMetaOf(store):{channel:'direct',storeType:'experience'}
  if(ch!=='全部'&&sm.channel!==ch)return false
  if(st!=='全部'&&sm.storeType!==st)return false
 }
 return true
}
const canViewEnrollmentPrivacy=()=>!isExpert()
// 门店归属范围（入店辅导/新建档案/随手观察写入校验）：manager 限本店、regional 限本大区，hq 叠加统一范围条口径
const coachStoreInScope=store=>{
 const st=String(store||'').trim()
 if(!st)return false
 if(isManager())return managerStores().includes(st)
 const sm=typeof storeMetaOf==='function'?storeMetaOf(st):{region:'',channel:'direct',storeType:'experience'}
 if(isRegional()){
  const rg=myRegion()
  if(!rg)return false
  if(sm.region)return regionMatch(sm.region,rg)
  const hit=Object.keys(typeof CITY_TO_REGION!=='undefined'?CITY_TO_REGION:{}).find(c=>st.includes(c))
  return !!hit&&regionMatch(hit,rg)
 }
 const rg=typeof activeRegionScope==='function'?activeRegionScope():'全国'
 if(rg&&rg!=='全国'){
  if(sm.region){if(!regionMatch(sm.region,rg))return false}
  else{
   const hit=Object.keys(typeof CITY_TO_REGION!=='undefined'?CITY_TO_REGION:{}).find(c=>st.includes(c))
   if(!hit||!regionMatch(hit,rg))return false
  }
 }
 const ch=typeof activeChannelScope==='function'?activeChannelScope():'全部'
 const stp=typeof activeStoreTypeScope==='function'?activeStoreTypeScope():'全部'
 if(ch&&ch!=='全部'&&sm.channel!==ch)return false
 if(stp&&stp!=='全部'&&sm.storeType!==stp)return false
 return true
}
// 根据门店名称推断城市（优先主数据/人员门店，其次城市关键词），避免自定义/新门店保存成旧城市
const storeCityInferred=store=>{
 const st=String(store||'').trim()
 if(!st)return ''
 const sm=typeof storeMetaOf==='function'?storeMetaOf(st):null
 if(sm?.city)return sm.city
 const hit=typeof people!=='undefined'?people.find(p=>p[2]===st&&p[3]):null
 if(hit)return hit[3]
 const keys=Object.keys(typeof CITY_TO_PROVINCE!=='undefined'?CITY_TO_PROVINCE:{}).filter(k=>k&&k!=='全国').sort((a,b)=>b.length-a.length)
 return keys.find(k=>st.includes(k))||''
}
const coachingInScope=s=>{
 if(!s)return false
 const store=String(s.store||'').trim()
 // R3：region / manager（以及总部范围条）统一按门店归属判定，忽略可能被脏写的 s.city
 if(typeof coachStoreInScope==='function')return coachStoreInScope(store)
 const sc=activeRegionScope()
 if(sc!=='全国'){
  if(s.city){if(!regionMatch(s.city,sc))return false}
  else{
   const hit=people.find(p=>p[2]===store||(s.target&&s.target.includes(p[0])))
   if(hit){if(!regionMatch(hit[3],sc))return false}
   else if(!store.includes(sc))return false
  }
 }
 const ch=activeChannelScope(),st=activeStoreTypeScope()
 if(ch!=='全部'||st!=='全部'){
  const sm=typeof storeMetaOf==='function'?storeMetaOf(store):{channel:'direct',storeType:'experience'}
  if(ch!=='全部'&&sm.channel!==ch)return false
  if(st!=='全部'&&sm.storeType!==st)return false
 }
 return true
}
const ticketInScope=t=>{
 if(!t)return false
 const sc=activeRegionScope()
 return sc==='全国'||regionMatch(t.region,sc)
}
function regionScopeBarHtml(){
 const sc=activeRegionScope(),ch=activeChannelScope(),st=activeStoreTypeScope()
 if(isRegional())return `<div class="panel scope-bar-unified" style="padding:10px 14px;margin-bottom:12px"><div class="between wrap" style="gap:8px"><div class="row wrap" style="gap:8px">${tag('区域权限隔离 · 仅 '+sc+'大区','purple')}<small class="muted">已按登录人所属大区自动收敛看板、审批与辅导数据（不含全国通晒口径）</small></div></div></div>`
 if(!isHQ())return ''
 const regOpts=['全国',...REGION_LIST]
 const sumTxt=`${sc==='全国'?'全国':sc+'大区'} · ${ch==='全部'?'全部渠道':channelShort(ch)}${st==='全部'?'':' · '+storeTypeShort(st)}`
 return `<div class="panel scope-bar-unified" style="padding:10px 14px;margin-bottom:12px"><div class="between wrap" style="gap:8px"><div class="row wrap" style="gap:8px"><small class="muted">组织范围：</small><select data-k="scopeRegion" aria-label="切换大区视角">${regOpts.map(r=>`<option value="${esc(r)}" ${sc===r?'selected':''}>${r==='全国'?'全国全部':esc(r)+'大区'}</option>`).join('')}</select><select data-k="scopeChannel" aria-label="切换渠道视角"><option value="全部" ${ch==='全部'?'selected':''}>全部渠道</option><option value="direct" ${ch==='direct'?'selected':''}>直营门店</option><option value="authorized" ${ch==='authorized'?'selected':''}>授权经销</option></select><select data-k="scopeStoreType" aria-label="切换门店类型"><option value="全部" ${st==='全部'?'selected':''}>全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}" ${st===k?'selected':''}>${esc(v.short)}</option>`).join('')}</select>${sc!=='全国'||ch!=='全部'||st!=='全部'?btn('setRegionScope','重置全国','','link blueText','全国'):''}</div><span class="scope-sum-chip">${tag(sumTxt,sc==='全国'&&ch==='全部'&&st==='全部'?'gray':'blue')}</span></div></div>`
}
const scopeOf=a=>a?.scope||'staff'
const isRestricted=a=>scopeOf(a)!='staff'
const allows=(scope,actor=whoAmI())=>{
 if(!Object.hasOwn(roles,actor))return false
 if(scope=='staff')return true
 if(scope=='manager')return actor=='manager'||actor=='hq'||actor=='regional'
 return ['tech','support'].includes(actor)&&(scope==actor||scope=='joint')
}
const canActorReadDoc=(a,actor=whoAmI())=>{
 if(!a||!allows(scopeOf(a),actor))return false
 if(typeof dirRuleOf==='function'&&a.folder){
  const dr=dirRuleOf(a.folder)
  if(dr?.viewScope==='custom'&&!(actor==='hq'&&['staff','manager'].includes(scopeOf(a)))&&actor!=='regional'){
   const posName=roles[actor]?.[4]
   if(!posName||!(dr.viewPositions||[]).includes(posName))return false
  }
 }
 if(a.restrictPositions){
  if((actor==='hq'||actor==='regional')&&['staff','manager'].includes(scopeOf(a)))return true
  const posName=roles[actor]?.[4]
  return !!(posName&&(a.positions||[]).includes(posName))
 }
 return true
}
const canRead=a=>canActorReadDoc(a,whoAmI())
const mixedEditorAllowed=a=>!a?.blocks?.some(b=>rulesOf(b).some(r=>['tech','support','joint'].includes(r)&&!allows(r)))
const canEdit=a=>!!a&&(isHQ()?!['tech','support','joint'].includes(scopeOf(a)):isExpert()&&['tech','support','joint'].includes(scopeOf(a))&&canRead(a)&&mixedEditorAllowed(a))
function canDraft(a){
 if(!a||!isOwner())return false
 const prior=doc(a.id)
 return (!prior||canEdit(prior))&&(canEdit(a)||a.authorRole===whoAmI())
}
function _dirRuleActor(actor){
 const rk=typeof actor==='string'?actor:(actor&&(actor.role||actor.actor))||whoAmI()
 const info=roles[rk]||{0:rk,2:0,4:rk}
 const personIdx=actor&&typeof actor==='object'&&actor.person!=null?+actor.person:(rk===whoAmI()?+db.person:+info[2])
 return {rk,pos:info[4]||'',label:info[0]||'',personName:people[personIdx]?.[0]||''}
}
function _effectiveRawDirRule(dirId){
 const rules=ensureDirRules()
 const child=flatFolders().find(f=>f.id===dirId)
 const own=rules[dirId]
 if(child){
  if(own&&(own.customRule||own.editScope!==undefined||own.reviewRoles!==undefined||own.coOwners!==undefined))return {raw:own,rootId:child.parent,own:true}
  return {raw:rules[child.parent]||DEFAULT_DIR_RULES[child.parent]||{},rootId:child.parent,own:false}
 }
 return {raw:own||DEFAULT_DIR_RULES[dirId]||{},rootId:dirId,own:!!own}
}
function _dirFieldExplicit(dirId,field){
 const {raw,rootId}= _effectiveRawDirRule(dirId)
 const cur=raw[field],dflt=(DEFAULT_DIR_RULES[rootId]||DEFAULT_DIR_RULES.ops||{})[field]
 if(field==='editScope'){
  if(Array.isArray(cur))return true
  if(!cur||typeof cur!=='object')return false
  return JSON.stringify(normalizePosScope(cur))!==JSON.stringify(normalizePosScope(dflt))
 }
 if(field==='reviewRoles'){
  if(!Array.isArray(cur))return false
  return JSON.stringify(cur)!==JSON.stringify(dflt||[])
 }
 return false
}
function _dirCoOwnerHit(dr,info){
 const coList=Array.isArray(dr?.coOwners)?dr.coOwners:[]
 return coList.some(x=>{
  const s=String(x||'').trim()
  if(!s)return false
  const short=s.split('（')[0].trim()
  return s===info.rk||s===info.label||s===info.pos||s===info.personName||(!!info.personName&&short===info.personName)
 })
}
function canEditDir(dirId,actor){
 const info=_dirRuleActor(actor)
 if(info.rk==='hq')return true
 if(!dirId||typeof dirRuleOf!=='function')return true
 const dr=dirRuleOf(dirId)
 if(!dr)return true
 if(_dirCoOwnerHit(dr,info))return true
 const {raw}=_effectiveRawDirRule(dirId)
 const esRaw=Array.isArray(raw.editScope)?raw.editScope:dr.editScope
 const es=dr.editScope
 if(Array.isArray(esRaw)){
  if(!esRaw.length)return true
  return esRaw.some(x=>{const s=String(x).trim();return s===info.pos||s===info.label||s===info.rk})
 }
 const hasScope=es&&es.mode==='all'?true:!!(es&&((es.positions||[]).length||(es.types||[]).length||(es.channels||[]).length))
 if(!hasScope)return true
 if(es.mode==='all')return true
 if(!_dirFieldExplicit(dirId,'editScope'))return true
 const set=resolveScopeSet(es)
 return set.has(info.pos)||set.has(info.label)||set.has(info.rk)
}
function canReviewDir(dirId,actor){
 const info=_dirRuleActor(actor)
 if(info.rk==='hq')return true
 if(!dirId||typeof dirRuleOf!=='function')return true
 const dr=dirRuleOf(dirId)
 if(!dr)return true
 if(_dirCoOwnerHit(dr,info))return true
 const {raw}=_effectiveRawDirRule(dirId)
 const rrList=Array.isArray(raw.reviewRoles)?raw.reviewRoles:(Array.isArray(dr.reviewRoles)?dr.reviewRoles:[])
 if(!rrList.length)return true
 if(!_dirFieldExplicit(dirId,'reviewRoles'))return true
 return rrList.some(x=>{
  const r=String(x||'').trim()
  if(!r)return false
  if(r===info.rk||r===info.label||r===info.pos)return true
  if(r==='目录负责人'){const ownStr=String(dr.owner||'');return (!!info.personName&&ownStr.includes(info.personName))||_dirCoOwnerHit(dr,info)}
  if(r==='业务复核岗')return info.rk==='regional'||info.rk==='manager'
  if(r==='技术/客服专业复核')return info.rk==='tech'||info.rk==='support'
  return false
 })
}
const isPendingEffective=a=>!!a&&!a.archived&&!a.recalled&&!!a.start&&a.start>today()
const effective=a=>!!a&&!a.archived&&!a.recalled&&(!a.start||a.start<=today())&&(!a.end||a.end>=today())
const isExpired=a=>!!a&&!a.archived&&!a.recalled&&!!a.end&&a.end<today()
const isExpiring=a=>{
 if(!effective(a)||!a.end)return false
 const days=Math.ceil((Date.parse(a.end)-Date.parse(today()))/864e5)
 return days>=0&&days<=(db?.cfg?.expWarn||14)
}
const isStale=a=>effective(a)&&!!a.nextReviewAt&&a.nextReviewAt<today()
const release=a=>effective(a)&&!isRestricted(a)&&!a.internalOnly&&a.released?.v==a.v&&a.released?.status=='published'?a.released:null
const maySeePage=p=>{
 if(['manage','review','edit','publish','vehAdmin','cmpEdit','cmpAiImport','vehTplMgr','kpAiGen'].includes(p))return isOwner()
 if(['kp','projects','signoff','access','training','storeCoach','trainHome','topics'].includes(p))return isOwner()||isManager()||isRegional()
 if(['stats','ticket','kbOps'].includes(p))return isHQ()||isManager()||isRegional()||isExpert()
 if(['plan','config','kbConfig','trainConfig','catalogCfg','projectForm'].includes(p))return isHQ()
 return true
}
function noticeTargetStoreOk(n){
 if(!n.targetStore)return true
 if(isHQ())return true
 if(isManager())return managerStores().includes(n.targetStore)
 if(isRegional()){
  const sm=typeof storeMetaOf==='function'?storeMetaOf(n.targetStore):null
  const rg=(sm&&sm.region)||(typeof cityToRegion==='function'?cityToRegion(storeCityInferred(n.targetStore)): '')||''
  return !!rg&&regionMatch(rg,myRegion())
 }
 const mySt=people[db.person]?.[2]||''
 return mySt===n.targetStore
}
function noticeVisible(n){
 if(!n)return false
 const hasExplicitTarget=n.recipient!=null||!!n.targetRole||(Array.isArray(n.targetRoles)&&n.targetRoles.length>0)||!!n.targetStore
 if(n.recipient!=null){
  if(+n.recipient!==+db.person)return false
  if(isRegional()&&(n.page==='learn'||n.page==='projects')&&!personInScope(n.recipient))return false
 }else if(hasExplicitTarget){
  const roleList=[n.targetRole,...(n.targetRoles||[])].filter(Boolean)
  if(roleList.length&&!roleList.includes(whoAmI()))return false
  if(!noticeTargetStoreOk(n))return false
 }else if(n.actor&&n.actor!==whoAmI())return false
 return (!n.id||canRead(doc(n.id)))&&(!n.page||maySeePage(n.page))&&(!n.course||canStudy(classOf(n.course))&&n.person===db.person)
}
const scopeTag=a=>{
 if(a.recalled)return tag('已熔断下架','red')
 if(isPendingEffective(a))return tag('将于 '+a.start+' 生效','blue')
 if(isExpired(a))return tag('已过期','red')
 if(release(a))return tag('对外卡片已发布','teal')
 if(scopeOf(a)==='staff'&&a.restrictPositions){
  const p=a.positions||[]
  const txt=p.length?(p.length<=2?p.join('·'):p.slice(0,2).join('·')+'等'+p.length+'岗'):'指定岗位'
  return tag('仅限 '+txt,'purple')
 }
 return a.internalOnly?tag('仅内部锁定','orange'):tag('对内 · '+scopeNames[scopeOf(a)],isRestricted(a)?'purple':'gray')
}
const ACL_TIERS=[
 {v:'staff_pub',scope:'staff',internalOnly:false,restrictPositions:false,label:'所有人，可对外',short:'所有人 · 可对客',tip:'所有内部岗位都能看、默认全部适用，也可做成对外客户卡片'},
 {v:'staff_int',scope:'staff',internalOnly:true,restrictPositions:false,label:'全体内部员工',short:'全体内部员工',tip:'门店和总部所有岗位都能看、默认全部适用（仅内部查看）'},
 {v:'custom_pos',scope:'staff',internalOnly:true,restrictPositions:true,label:'仅指定岗位可见',short:'仅指定岗位',tip:'只有下方勾选的岗位才能看（且自动为适用岗位），未勾选的岗位完全看不到'},
 {v:'manager',scope:'manager',internalOnly:true,restrictPositions:false,label:'仅店长和总部',short:'仅店长和总部',tip:'只有门店店长和总部能看'},
 {v:'tech',scope:'tech',internalOnly:true,restrictPositions:false,label:'仅技术专员',short:'仅技术',tip:'只有技术同事能看'},
 {v:'support',scope:'support',internalOnly:true,restrictPositions:false,label:'仅客服专员',short:'仅客服',tip:'只有客服同事能看'},
 {v:'joint',scope:'joint',internalOnly:true,restrictPositions:false,label:'技术和客服',short:'技术和客服',tip:'只有技术和客服同事能看'}
]
function positionsForAcl(v,customPos=[]){
 if(v==='staff_pub'||v==='staff_int')return [...ALL_POS_NAMES]
 if(v==='custom_pos')return [...new Set((customPos||[]).filter(Boolean))]
 if(v==='manager')return ['门店店长']
 if(v==='tech')return ['技术专员']
 if(v==='support')return ['客服专员']
 if(v==='joint')return ['技术专员','客服专员']
 return [...ALL_POS_NAMES]
}
function aclReachSummary(v,positions){
 const p=parseAclValue(v)
 if(v==='custom_pos'){
  const sel=(positions||[]).filter(Boolean)
  if(!sel.length)return '请至少勾选 1 个可见岗位（不选的岗位不可见）'
  const pplCnt=people.filter(per=>sel.includes(per[1])).length
  return `仅 ${sel.length} 个指定岗位 · ${Math.max(1,pplCnt)} 人可见（其他岗位不可见）`
 }
 if(p.scope==='staff'){
  const pplCount=people.filter((_,i)=>allows('staff',roleAt(i))).length
  return `内部全员 ${POSITIONS.length} 岗 · ${pplCount} 人均可见（默认全员适用）`
 }
 const allowedRoles=Object.keys(roles).filter(r=>allows(p.scope,r))
 const posList=POSITIONS.filter(x=>allowedRoles.includes(x.k))
 const pplCount=people.filter((_,i)=>allows(p.scope,roleAt(i))).length
 return `约 ${Math.max(1,posList.length||allowedRoles.length)} 个岗位、${Math.max(1,pplCount)} 人可见`
}
function aclValueOf(a){
 const sc=scopeOf(a)
 if(sc==='staff'){
  if(a?.restrictPositions)return 'custom_pos'
  return a?.internalOnly?'staff_int':'staff_pub'
 }
 return ACL_TIERS.some(t=>t.v===sc)?sc:'staff_pub'
}
function parseAclValue(v){
 const found=ACL_TIERS.find(t=>t.v===v)
 if(found)return {scope:found.scope,internalOnly:found.internalOnly,restrictPositions:!!found.restrictPositions}
 if(v==='staff')return {scope:'staff',internalOnly:false,restrictPositions:false}
 if(Object.hasOwn(scopeNames,v))return {scope:v,internalOnly:v!=='staff',restrictPositions:false}
 return {scope:'staff',internalOnly:false,restrictPositions:false}
}
function aclTip(v){
 const found=ACL_TIERS.find(t=>t.v===v)
 return found?found.tip:scopeTip(v)
}
const scopePick=a=>{
 const allowed=isHQ()?ACL_TIERS:ACL_TIERS.filter(t=>t.v===whoAmI()||t.v==='joint')
 const cur=allowed.some(t=>t.v===aclValueOf(a))?aclValueOf(a):allowed[0].v
 const parsed=parseAclValue(cur)
 const ro=!!a?.readOnly
 const curPos=Array.isArray(a?.positions)?a.positions:[]
 const customPosHtml=isHQ()?`<div id="customPosBox" style="margin-top:8px" ${cur==='custom_pos'?'':'hidden'}>
  <small class="muted" style="display:block;margin-bottom:4px">勾选哪些岗位能看（选中的默认适用） *</small>
  ${cascadePickerHtml('edPos',POS_TREE,cur==='custom_pos'?curPos:curPos.filter(p=>ALL_POS_NAMES.includes(p)),'pos_','选择可见岗位…','editPos')}
 </div>`:''
 return `<div class="field" id="edField_aclTier"><span>谁能看 *</span><select name="aclTier" data-k="aclTier" ${ro?'disabled':''}>${allowed.map(t=>`<option value="${t.v}" ${cur===t.v?'selected':''}>${t.label}</option>`).join('')}</select><input type="hidden" name="scope" value="${parsed.scope}"><input type="hidden" name="internalOnly" value="${parsed.internalOnly?'1':''}"></div><div id="scopeTip" class="muted" style="font-size:11.5px;margin-top:4px;line-height:1.45">${aclTip(cur)}</div>${customPosHtml}<div id="scopeReach" class="scope-reach">${aclReachSummary(cur,curPos)}</div>`
}
function scopeTip(k){
 if(k=='staff')return '全体内部员工可见；发布后可由总部二次编写并审核对外客户卡片。'
 if(k=='manager')return '仅门店店长与总部可见（用于晨会带教、运营红线或管理口径），不对一线普通员工公开。'
 return '仅匹配专业岗位可读。禁止进入对客展示、对外导出和普通培训。总部不自动获得专业资料阅读权。'
}

/* ========== 合规红线词与 PII 敏感信息强扫描引擎 ========== */
const FORBIDDEN_PATTERNS=[
 [/自动驾驶(?!.*(不能|无法|严禁|并非|不是))/, '疑似违规使用“自动驾驶”表述（须改用“辅助驾驶”并写明边界）'],
 [/脱手脱眼|可以脱手|放心睡觉|零接管/, '疑似夸大辅助驾驶能力（严禁承诺脱手/零接管）'],
 [/100%\s*(拿|领|通过|补贴)|保证拿(到|下)|包过/, '疑似绝对化政策/补贴承诺（必须以官方实时审核结果为准）'],
 [/保证(实际)?续航|肯定能跑\d+/, '疑似对实际续航做绝对承诺（仅可说明 CLTC 标称值与条件）'],
 [/无条件退订|保底回购|随时全额退/, '疑似违规资金/退订承诺（须核对对应订单协议条款）']
]
function collectPiiMatches(a){
 const plain=[a.title,a.answer,a.say,(a.steps||[]).join(' '),a.tags,a.ref,a.note,...(a.blocks||[]).map(b=>b.label+' '+readPlain(b.html))].join(' ')
 const hits=[]
 const add=(kind,m)=>{if(m)hits.push({kind,val:m[0]})}
 add('手机号',plain.match(/(?<![0-9])1[3-9]\d{9}(?![0-9])/))
 add('身份证号',plain.match(/\b\d{17}[\dXx]\b/))
 add('车架号',plain.match(/\bL[A-Z0-9]{16}\b/))
 return hits
}
function complianceScan(a){
 const plain=[a.title,a.answer,a.say,(a.steps||[]).join(' '),a.tags,a.ref,a.note,...(a.blocks||[]).map(b=>b.label+' '+readPlain(b.html))].join(' ')
 const issues=[]
 const piiHits=collectPiiMatches(a)
 const piiSig=piiHits.map(h=>h.kind+':'+h.val).join('|')
 const exempted=piiSig&&a?.piiExemptedSig===piiSig&&(a?.piiExemptions||[]).length>0
 if(!exempted){
  if(/(?<![0-9])1[3-9]\d{9}(?![0-9])/.test(plain))issues.push({level:'block',kind:'pii',piiType:'手机号',sig:piiSig,msg:'疑似包含 11 位真实手机号，请删除、脱敏或说明为示例数据'})
  if(/\b\d{17}[\dXx]\b/.test(plain))issues.push({level:'block',kind:'pii',piiType:'身份证号',sig:piiSig,msg:'疑似包含 18 位身份证号，请删除、脱敏或说明为示例数据'})
  if(/\bL[A-Z0-9]{16}\b/.test(plain))issues.push({level:'block',kind:'pii',piiType:'车架号',sig:piiSig,msg:'疑似包含 17 位完整车架号，请删除、脱敏或说明为示例数据'})
 }
 // 对客表述与核心结论扫描高危禁用词（忽略红线说明字段本身）
 const pubText=[a.title,a.answer,a.say].join(' ')
 for(const [re,msg] of FORBIDDEN_PATTERNS){
  if(re.test(pubText))issues.push({level:'warn',kind:'redline',msg})
 }
 return issues
}

function accessInit(){
 if(db.permissionsV5)return
 db.permissionsV5=true;db.actor='hq';db.securityLog=[]
 const add=(id,scope,title,tags,answer,steps,owner,folder,positions,kps)=>db.docs.push({
  id,d:2,tpl:'trouble',folder,granularity:'standard',title,scope,tags,answer,steps,owner,
  cars:['全车系'],positions,kps,v:'1.0',m:'通用',area:'全国',date:'2026-12-14',end:'',reviewCycle:90,nextReviewAt:'2027-03-14',
  type:'服务指引',ref:'内部流程样例 · 不含真实业务参数',say:'',redline:'严禁将技术复现记录或内部会商原文截屏发给客户。',
  tplData:{symptom:'需跨组复测或分级回访的复杂内部个案。',env:'内部测试/回访记录系统（脱敏）',cause:'待复测验证。',workaround:'先记录脱敏摘要并约定下次回复时间。',escalation:'按技术与客服联合复盘流程流转。'},
  srcType:'总部直发',customerType:'通用',internalOnly:true,regionNotes:{},roleNotes:{},past:[],hits:0,down:0,recalled:false,recallReason:''
 })
 add(123,'tech','技术排查记录与版本复现模板','版本复现 专项复测 星云复测','先建立脱敏复现记录，保留出现条件、复现频率和版本差异。',['建立基线｜记录演示设备的系统版本与复现前提。','记录现象｜分开描述预期表现与实际表现，不填写真实设备标识。','技术回看｜复测完成后形成可公开的结论草案，另行复核。'],'技术支持组','ops-spec',['技术专员'],[])
 add(124,'support','客服回访分级与内部会商记录','回访分级 客服会商 回访演练','先核实客户诉求，区分一般咨询和需会商的个案，保留下一次回复时间。',['记录诉求｜使用脱敏摘要，省略真实客户信息。','内部会商｜需要跨团队跟进时先明确核实人，再记录联系安排。','回复确认｜对客回复仅使用单独发布的材料。'],'客户支持组','ops-spec',['客服专员'],['KP-A01'])
 add(125,'joint','技术与客服联合复盘模板','联合复盘 联合会诊','客服整理脱敏诉求，技术补充复测结论。两组共同确认可对外表述的边界。',['问题归类｜区分个案与共性问题。','联合核对｜核对事件摘要、软件版本和待确认条件。'],'技术与客户支持组','ops-spec',['技术专员','客服专员'],['KP-A01'])
 for(const [id,title] of [[101,'新一代 SU7 Pro 的标称续航怎么看？'],[112,'YU7 到店体验可以关注哪些空间？'],[113,'SU7 Ultra 需要核对哪些选装？'],[117,'在哪里预约试驾？'],[103,'为什么还没收到 OTA 升级通知？'],[120,'怎样确认手机互联支持情况？'],[122,'辅助驾驶能代替驾驶员吗？'],[126,'选装 20 英寸轮毂后续航怎么看？']]){
  const a=doc(id)
  if(a&&a.say&&!a.internalOnly)a.released={title,body:a.say,v:a.v,status:'published',date:today()}
 }
 const start=Math.max(0,...db.classes.map(c=>c.id))
 db.classes.push(
  {id:start+1,k:123,kp:'KP-A01',v:'1.0',title:'技术组 · 复现记录实训',role:'技术专员',sourceScope:'tech',due:'2026-12-24',questions:[['复测时首先需要明确什么？',['版本差异与复现条件','客户个人资料','群内猜测'],0,'先核对前提，保留脱敏版本差异。']],progress:{},material:'技术带教讲义 · 模拟编号 T-07。小组练习要求先写复现前提，再对照两次测试结果。',roster:[4]},
  {id:start+2,k:124,kp:'KP-A01',v:'1.0',title:'客服组 · 回访会商演练',role:'客服专员',sourceScope:'support',due:'2026-12-24',questions:[['会商尚未形成结论时应如何回应？',['先给承诺','明确核实项与下次联系时间','公开内部会商记录'],1,'与客户约定下一次回复时间，内部记录仅供复核。']],progress:{},material:'客服带教讲义 · 模拟编号 C-03。练习给出下次反馈安排，不复述内部备注。',roster:[5]}
 )
 const c=db.classes.find(c=>c.id==2)
 if(c){
  c.instructor='带教观察点 · 只看是否主动暂停、说明原因和复核实物，勿向学员直接提示答案。'
  c.material='交付带教讲义 · 模拟编号 P-01。学员练习复述缺件情况与复核结果，不在对客材料展示考核要点。'
 }
 save()
}

function roleDialog(){
 const groupsByLayer=[
  ['总部治理',['hq']],
  ['区域与门店管理',['regional','manager']],
  ['一线岗位',['sales','testdrive','dcc','delivery','service','parts']],
  ['专业密级与外部',['tech','support']]
 ]
 openModal('切换演示身份',`<p class="muted" style="margin-top:0">当前为 <b>${roles[whoAmI()][0]}</b>（${roles[whoAmI()][3]}）。切换后将按该岗位权限自动裁切导航菜单、大区数据与知识可见范围。</p>`+
  groupsByLayer.map(([label,keys],gi)=>`<div class="role-group spacing"><div class="role-group-hd">${esc(label)}</div><div class="role-group-grid">${keys.map(k=>{const [role,detail]=roles[k];return btn('switchActor',`<div><b>${role}</b><p>${detail}</p></div>${ic(k==whoAmI()?'check':'chevron-right',16)}`,k=='tech'?'wrench':k=='support'?'headphones':k=='manager'||k=='regional'?'building-2':'user-round','guideitem '+(k==whoAmI()?'blueText is-cur-role':''),k)}).join('')}${gi===3?btn('publicPortal',`<div><b>对外访客视角</b><p>仅看已审核发布的客户卡片（不含内部红线与题库）</p></div>${ic('external-link',16)}`,'external-link','guideitem'):''}</div></div>`).join(''),true)
}
function switchActor(role){
 if(!roles[role]||!allowLeave())return
 return commitWorkflow(()=>{
  db.privateState||={}
  db.privateState[whoAmI()]={fav:db.fav,recent:db.recent,likes:db.likes,person:db.person}
  db.actor=role
  Object.assign(db,db.privateState[role]||{fav:[],recent:[],likes:[],person:roles[role][2]})
  db.focus=-1
 },()=>{
  if(typeof pfDraft!=='undefined')pfDraft=null
  if(typeof projExamState!=='undefined')projExamState=null
  purgeRoleView();nav('home',{},true);toast('已切换为：'+roles[role][0]+'（'+roles[role][3]+'）')
 })
}
function securityEvent(label,a){recordSecurityEvent(label,a);save()}
function recordSecurityEvent(label,a){db.securityLog.unshift({role:whoAmI(),id:a?.id||0,date:today(),label})}

/* ========== 一键紧急熔断下架（5 步止损） ========== */
function recallModal(id){
 const a=doc(id)
 if(!a||!canEdit(a))return toast('无权操作此内容')
 openModal('🚨 紧急熔断下架 · KB-'+id,`<div class="dangerbox"><b>即将执行 5 步紧急止损：</b><p>1. 立即退出一线搜索与 AI 召回；2. 搜索该词时弹出红色「已下架禁言拦截条」；3. 立即撤下关联对外客户卡片；4. 暂停关联课程与题库（保留历史成绩）；5. 写入合规审计日志并向一线推送撤回警示。</p></div><form data-f="recallDoc"><input type="hidden" name="id" value="${id}">${field('熔断下架原因（必填，将展示于禁言提示与审计日志）*',area('reason','','例如：该金融贴息活动因监管口径调整提前终止，严禁继续承诺。',3))}<div class="row spacing"><button class="danger">${ic('triangle-alert')}确认立即熔断</button>${btn('close','取消','','outline')}</div></form>`)
}
function confirmRecall(f){
 const a=doc(f.id),reason=(f.reason||'').trim()
 if(!a||!canEdit(a))return toast('无权操作')
 if(!reason)return toast('请填写熔断下架原因')
 return commitWorkflow(()=>{
  a.recalled=true;a.recallReason=reason;a.released=null;a.trainReviewPending=true
  recordSecurityEvent('紧急熔断下架 · '+reason,a)
  db.notices.unshift({text:'紧急撤回警示 · 《'+a.title+'》已熔断下架（'+reason+'），严禁继续对外引用',id:a.id,page:'lib'})
  if(typeof emitChangeEvent==='function'){
   emitChangeEvent({action:'doc.recall',objectType:'doc',objectId:a.id,level:'major',summary:'紧急熔断下架：'+a.title+'（'+reason+'）',payload:{title:a.title,folder:a.folder,reason}})
  }
 },()=>{closeModal();render(true);toast('已撤回，关联内容暂停使用')})
}

/* ========== 可见范围 + 岗位×地区透视矩阵 ========== */
function accessPage(){
 const mode=view.sub||'scope',me=roles[whoAmI()][0]
 const switcher=row(btn('accessSub','资料与对外发布','shield-check','chip '+(mode=='scope'?'selected':''),'scope'),btn('accessSub','岗位 × 地区透视矩阵','layout-grid','chip '+(mode=='matrix'?'selected':''),'matrix'))
 if(mode=='matrix')return pageHead('可见范围','按岗位与地区查看可见知识、必签任务与本地贴士。',row(btn('roleDialog',me,'user-round','outline'),btn('publicPortal','预览对外页','external-link','primary')))+`<div class="panel">${switcher}</div>`+matrixPanel()
 const tab=view.tab||'全部',items=live(),released=items.filter(release)
 const states=[...items].sort((a,b)=>Number(isRestricted(b))-Number(isRestricted(a))).map(a=>({...a,status:release(a)?'对外已发布':isRestricted(a)?'岗位限定':a.internalOnly?'仅内部锁定':a.released?.v==a.v&&a.released?.status=='pending'?'对外待审':'仅对内'}))
 const list=states.filter(a=>(tab=='全部'||tab==a.status)&&norm(a.title+a.tags).includes(norm(view.words||'')))
 const accPg=paginate(list,'accPg',10)
 const sensitive=items.filter(isRestricted)
 return pageHead('可见范围','内部原文与对外卡片分开管理。',row(btn('roleDialog',me,'user-round','outline'),btn('publicPortal','预览对外页','external-link','primary')))+
 `<div class="panel">${switcher}</div>`+
 `<div class="accessgrid">${section('对内 · 员工工作区',`<p>本身份（${me}）可查 <strong>${items.length}</strong> 条有效知识，含 ${sensitive.length} 条岗位限定资料。</p><div class="row spacing">${Object.keys(scopeNames).filter(k=>allows(k)).map(k=>tag(scopeNames[k],'blue')).join('')}</div>${btn('roleDialog','切换 10 种角色验证','refresh-cw','link blueText')}`)}
 ${section('对外 · 客户知识页',`<p>仅 ${released.length} 张已审核且版本有效的卡片。独立静态文件不含内部步骤、红线、题库与角色切换。</p><div class="row spacing">${isHQ()?btn('exportPublic','导出对外 HTML','download','outline'):'仅总部可导出'}${btn('publicPortal','查看客户视角','eye','link blueText')}</div>`)}</div>`+
 section('资料与发布状态',`<div class="filters">${filterBar(['全部','仅对内','仅内部锁定','岗位限定','对外待审','对外已发布'],states,tab)}<form class="inlineform${view.words?' has-clear':''}" data-f="words">${input('q',view.words||'','筛选标题或标签')}${view.words?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="words" aria-label="清空">×</button>`:''}<button aria-label="搜索">${ic('search')}</button></form>${(tab!=='全部'||view.words)?btn('resetAccessFilters','重置筛选','rotate-ccw','link filter-reset-btn'):''}</div>${accPg.slice.map(a=>{const lr=isRestricted(a)?'岗位密级限定，仅授权岗位可读，不可转为对客卡片':a.internalOnly?'内部执行规范已锁定，禁止对客复制或导出':authorityOf(a)==='experience'?'实战经验参考未经总部合规终审，不可直接对客发布':'';return `<div class="record"><div>${row(scopeTag(a),tag(GRANULARITIES[a.granularity||'standard'].short,GRANULARITIES[a.granularity||'standard'].color),btn('doc',esc(a.title),'','accessTitle',a.id))}<p>KB-${a.id} · v${esc(a.v)} · ${esc(folderShort(a.folder))}　${isRestricted(a)?'禁止对外发布 · 仅限岗位内查询':a.internalOnly?'已锁定内部执行规范 · 禁止对客复制':a.status}</p>${lr?`<div class="muted scope-lock-reason" data-scope-lock-reason="${a.id}" title="${esc(lr)}" style="font-size:12px;margin-top:4px">原因说明：${esc(lr)}</div>`:''}</div><div class="row wrap" style="justify-content:flex-end">${row(canEdit(a)?btn('editScopeAcl','修订范围','pencil-line','link blueText',a.id):'',release(a)?btn('customer','对客展示','eye','outline',a.id):'',isHQ()&&!isRestricted(a)&&!a.internalOnly&&authorityOf(a)!=='experience'?(release(a)?btn('withdraw','撤下','archive','danger',a.id):a.status=='对外待审'?btn('publicAudit','复核对外卡片','circle-check','light',a.id):btn('publicEdit','制作对外卡片','plus','outline',a.id)):'')}</div></div>`}).join('')||empty('当前身份没有匹配的有效内容')}${accPg.barHtml}`)+
 (isHQ()?section('合规与发布审计日志',db.securityLog.slice(0,12).map(e=>`<p class="logitem">${e.date} · ${roles[e.role]?.[0]||e.role} · KB-${e.id} · ${esc(e.label)}</p>`).join('')||'<p class="muted">尚无操作记录</p>'):'')
}

function posSummary(a){
 if(!a)return '全部内部岗位'
 const sc=scopeOf(a)
 if(sc==='manager')return '门店店长、总部运营'
 if(sc==='tech')return '技术专员'
 if(sc==='support')return '客服专员'
 if(sc==='joint')return '技术专员、客服专员'
 const ps=a.positions||[]
 if(a.restrictPositions)return ps.length?'仅限 '+ps.join('、'):'未指定可见岗位'
 if(!ps.length||ps.length>=ALL_POS_NAMES.length)return '全体内部岗位（默认全员适用）'
 return ps.join('、')
}
function posShort(a){
 if(!a)return '全员'
 const sc=scopeOf(a)
 if(sc!=='staff')return scopeNames[sc]
 const ps=a.positions||[]
 if(a.restrictPositions)return ps.length?'仅限 '+ps.slice(0,2).join('·')+(ps.length>2?'等'+ps.length+'岗':''):'未指定岗位'
 if(!ps.length||ps.length>=ALL_POS_NAMES.length)return '全员适用'
 return ps.slice(0,2).join('·')+(ps.length>2?'等'+ps.length+'岗':'')
}
function syncEditorAclMeta(v,livePos){
 const val=v||$('#editor [name=aclTier]')?.value||'staff_int'
 const pos=Array.isArray(livePos)?livePos:(val==='custom_pos'?getEditorPositionsLive():positionsForAcl(val,[]))
 if($('#scopeReach'))$('#scopeReach').textContent=aclReachSummary(val,pos)
 if($('#edMetaAclText'))$('#edMetaAclText').textContent=val==='custom_pos'?posShort({scope:'staff',restrictPositions:true,positions:pos}):(ACL_TIERS.find(t=>t.v===val)?.label||scopeNames[val]||val)
}
function matrixPanel(){
 const simPos=view.simPos||'零售顾问',simArea=view.simArea||'上海'
 const simRoleKey=POSITIONS.find(p=>p.name==simPos)?.k||'sales'
 const cards=POSITIONS.map(p=>{
  const visAll=db.docs.filter(a=>effective(a)&&canActorReadDoc(a,p.k)&&(a.restrictPositions||!a.positions?.length||a.positions.includes(p.name)))
  const restrictedCnt=visAll.filter(a=>!canRead(a)).length
  const sigCnt=db.signoffs.filter(s=>s.positions.includes(p.name)&&(s.areas.includes('全国')||s.areas.includes(simArea))).length
  const tipCnt=visAll.filter(a=>canRead(a)&&(a.regionNotes?.[simArea]||a.roleNotes?.[p.name])).length
  return `<button class="panel matrixcard ${simPos==p.name?'chosen':''}" data-a="pickSimPos" data-v="${esc(p.name)}"><div class="between"><b>${esc(p.name)}</b>${tag(p.group,p.group=='专业维护'?'purple':p.group=='门店管理'?'orange':'blue')}</div><div class="row spacing"><span>有效 <b>${visAll.length}</b> 条</span><span>必签 <b>${sigCnt}</b> 项</span><span>贴士 <b>${tipCnt}</b></span></div>${restrictedCnt?`<small class="muted">含 ${restrictedCnt} 条专属密级（总部不可窥探正文）</small>`:`<small class="muted">点击透视该岗位在 ${esc(simArea)} 的视图</small>`}</button>`
 }).join('')
 const matched=db.docs.filter(a=>effective(a)&&canActorReadDoc(a,simRoleKey)&&(a.restrictPositions||!a.positions?.length||a.positions.includes(simPos))&&(a.area=='全国'||a.area==simArea||a.regionNotes?.[simArea]))
 const readable=matched.filter(canRead)
 const hiddenSecret=matched.length-readable.length
 return `<section class="panel"><div class="between wrap"><div><h3>9 大岗位覆盖总览</h3><p class="muted">切换城市，实时预览该「岗位 × 地区」下员工实际可见的生效口径与差异贴士。</p></div><div class="row">${pick('simArea',AREAS,simArea,'模拟城市')}${btn('switchActor','直接切换为「'+simPos+'」实测','user-round','primary',simRoleKey)}</div></div><div class="matrixgrid spacing">${cards}</div></section>`+
 section(`透视结果：${simPos} × ${simArea}（共 ${matched.length} 条生效）`,
  (hiddenSecret?`<div class="warn">该岗位包含 ${hiddenSecret} 条专业限定资料，当前身份不可查看正文。</div>`:'')+
  (readable.length?readable.map(a=>`<div class="record"><div><div class="row">${tag(GRANULARITIES[a.granularity||'standard'].short,GRANULARITIES[a.granularity||'standard'].color)}<b>${esc(a.title)}</b>${a.redline?tag('含红线','red'):''}${a.regionNotes?.[simArea]?tag(simArea+'本地贴士','orange'):''}${a.roleNotes?.[simPos]?tag(simPos+'贴士','purple'):''}</div><p class="muted">${esc(folderName(a.folder))} · v${esc(a.v)} · 车型：${esc((a.cars||[a.m]).join(' / '))}</p>${a.regionNotes?.[simArea]?`<p class="tipinline">📍 ${esc(simArea)}贴士：${esc(a.regionNotes[simArea])}</p>`:''}${a.roleNotes?.[simPos]?`<p class="tipinline">👤 ${esc(simPos)}提示：${esc(a.roleNotes[simPos])}</p>`:''}</div>${btn('doc','查看原文','book-open','outline',a.id)}</div>`).join(''):empty('该组合暂无公开可见内容'))
 )
}

function publicEdit(id){
 const a=doc(id),old=a?.released
 if(!isHQ()||!valid(a)||isRestricted(a)||a.internalOnly||authorityOf(a)==='experience')return toast('此内容为内部锁定、岗位限定或实战经验参考，不可转为对外卡片')
 openModal('制作对外卡片',`<form data-f="card"><input type="hidden" name="id" value="${id}"><div class="summary">只发布以下两个字段及适用车型、地区、截止日期。原文、红线内注、课件与内部标签均不带出。</div>${field('客户能看到的标题',input('title',old?.v==a.v?old.title:'','请使用面向客户的问法'))}${field('客户能看到的答复',area('body',old?.v==a.v?old.body:a.say,'不要填写内部步骤、禁用承诺或个人资料。',6))}<p class="muted">${esc((a.cars||[a.m]).join(' / '))} · ${esc(a.area)} · ${esc(a.end||'跟随来源有效期')}</p><button class="primary full spacing">提交对外审核</button></form>`)
}
function submitCard(f){
 const a=doc(f.id)
 if(!isHQ()||!valid(a)||isRestricted(a)||a.internalOnly)return toast('当前不能提交')
 if(!f.title.trim()||!f.body.trim())return toast('请补全卡片标题和客户答复')
 if(/内部|仅技术|仅客服|讲义|课件|题库|答案解析|[a-zA-Z]+-\d{2,}|1[3-9]\d{9}|<[^>]*>/.test(f.title+f.body))return toast('疑似含内部标识、联系方式或标记，请检查')
 const scan=complianceScan({title:f.title,answer:f.body,say:f.body})
 if(scan.length)return toast('合规校验未通过：'+scan[0].msg)
 a.released={v:a.v,status:'pending',title:f.title.trim(),body:f.body.trim(),submittedBy:whoAmI()};securityEvent('已提交对外审核',a);closeModal();nav('access',{tab:'对外待审'},true);toast('已进入对外待审')
}
function cardCheck(id,withdraw=false){
 const a=doc(id),x=a?.released
 if(!isHQ()||!valid(a)||isRestricted(a)||!x||x.v!=a.v)return toast('卡片暂不可用')
 const selfReview=!withdraw&&x.submittedBy===whoAmI()
 openModal(withdraw?'撤下对外卡片':'对外审核 · 客户预览',`<div class="customer"><small>${esc((a.cars||[a.m]).join(' / '))} · ${esc(a.area)} · ${a.end||'长期'}</small><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></div>${selfReview?`<div class="warn">⚠️ 该卡片由当前身份（${esc(roles[whoAmI()][0])}）提交，建议由其他总部专员复核；如确认自审发布，请勾选下方确认框。</div>`:''}${withdraw?'<p>内部原文保留。当前页面将立即停止展示，已导出的静态文件需另行回收。</p>':`<label class="row spacing"><input id="externalConfirm" type="checkbox">确认仅含适用且允许公开的信息，无内部说明、人员与课件内容</label>`}${row(withdraw?btn('unpublishCard','确认撤下','archive','danger',id):btn('releaseCard','通过并发布','check','primary',id),withdraw?'':btn('rejectCard','退回','undo-2','outline',id))}`)
}
function cardChange(id,mode){
 const a=doc(id)
 if(!isHQ()||!valid(a)||isRestricted(a)||a.released?.v!=a.v)return toast('请刷新后再试')
 if(mode=='releaseCard'&&!$('#externalConfirm').checked)return toast('请确认公开内容后再发布')
 const isSelf=mode=='releaseCard'&&a.released?.submittedBy===whoAmI()
 a.released.status=mode=='releaseCard'?'published':'withdrawn';a.released.date=today()
 const message=mode=='releaseCard'?(isSelf?'对外卡片已发布（自审）':'对外卡片已发布'):mode=='rejectCard'?'已退回对外卡片':'已撤下对外卡片'
 securityEvent(message,a);closeModal();nav('access',{tab:release(a)?'对外已发布':'仅对内'},true);toast(message)
}

function customerPage(){
 const cards=live().filter(release).map(a=>{const r=release(a);return{title:r.title,body:r.body,model:(a.cars||[a.m]).join(' / '),area:a.area,end:a.end||''}})
 const rows=cards.map(x=>`<details data-model="${esc(x.model)}" data-exp="${esc(x.end)}"><summary>${esc(x.title)}</summary><p>${esc(x.body)}</p><small>${esc(x.model=='通用'||x.model=='全车系'?'全系通用':x.model)} · ${esc(x.area)}${x.end?' · 截至 '+esc(x.end):''}</small></details>`).join('')
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>小米汽车 · 用车问答示例</title><style>
 *{box-sizing:border-box}body{background:#f5f6f8;color:#1a2535;margin:0;font:15px/1.65 "PingFang SC","Microsoft Yahei",system-ui,sans-serif}main{width:min(820px,92%);margin:auto;padding:26px 0 50px}header{display:flex;justify-content:space-between;align-items:center;font-size:17px;margin-bottom:20px}b i{display:inline-block;background:#ff6800;color:white;padding:1px 6px;border-radius:8px;font:700 19px/29px system-ui;margin-right:9px}section{background:linear-gradient(120deg,#fff1df,#fff8f1 60%,#fbeadc);padding:28px;border:1px solid #ffe3ca;border-radius:17px}h1{margin:0 0 8px;font-size:27px}p{margin:8px 0 14px;color:#44536a;white-space:pre-line}small{font-size:12px;color:#717d8a}input,select{font:inherit;padding:12px;border:1px solid #dddfe4;background:white;border-radius:10px;min-width:0;color:#293747}input{flex:1}form{display:flex;gap:8px}details{background:white;padding:19px 24px;border-radius:13px;margin-bottom:10px;border:1px solid #e7ebef;overflow-wrap:anywhere}summary{cursor:pointer;font-weight:600}summary::marker{color:#f86311}#count{margin:22px 0 12px;font-weight:600}footer{text-align:center;margin-top:25px}details[open]{border-color:#ffcbab}a{color:#b34a09;text-decoration:none}@media(max-width:560px){form{flex-wrap:wrap}input{flex:1 1 100%}section{padding:18px}h1{font-size:22px}header{font-size:15px}details{padding:15px}select{width:100%}}
 </style></head><body><main><header><b><i>mi</i>小米汽车 · 用车问答</b><small>非官方演示</small></header><section><h1>有什么想了解的？</h1><p>选择车型、输入问题，展开查看适用说明。</p><form><input type="search" placeholder="搜索续航、试驾、OTA…" aria-label="搜索"><select aria-label="选择车型"><option>全部车型</option>${models.map(m=>'<option>'+esc(m)+'</option>').join('')}</select></form></section><div id="count"></div>${rows}<footer><small>内容快照 · ${today()}　具体配置及服务以<a href="https://www.xiaomiev.com/" target="_blank" rel="noopener noreferrer">小米汽车官方信息</a>和对应订单为准。</small></footer></main>
 <script>
 const input=document.querySelector('input'),select=document.querySelector('select'),clean=s=>s.toLowerCase().replace(/\\s/g,'')
 function search(){let n=0;const d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());document.querySelectorAll('details').forEach(x=>{const m=x.dataset.model,exp=x.dataset.exp;x.hidden=Boolean(exp&&exp<d)||!clean(x.textContent).includes(clean(input.value))||select.selectedIndex>0&&!m.includes('通用')&&!m.includes('全车系')&&!m.includes(select.value);if(!x.hidden)n++});document.getElementById('count').textContent=n?'常见问题 · '+n:'没有匹配的答复，请联系小米汽车官方渠道核实。'}
 input.oninput=select.onchange=search;document.querySelector('form').onsubmit=e=>{e.preventDefault();search()};search()
 <\/script></body></html>`
}
function publicPortal(){
 closeModal()
 $('#preview').innerHTML=`<div class="publicbar">${btn('endPreview','退出客户预览','arrow-left','soft')}<b>对外视角</b>${isHQ()?btn('exportPublic','导出 HTML','download','primary'):''}</div><iframe title="客户知识页" class="publicframe" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox"></iframe>`
 document.body.style.overflow='hidden';$('#preview iframe').srcdoc=customerPage()
}
function exportPublic(){
 if(!isHQ())return
 const a=document.createElement('a');a.download='小米汽车对外知识页-'+today()+'.html';a.href=URL.createObjectURL(new Blob([customerPage()],{type:'text/html;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast('已生成当前版本的对外快照')
}
function audienceFor(a){
 const card=release(a)
 return card?`<div class="speech trio-card"><div class="between wrap"><b>💬 30 秒对客话术（已审对客卡片）</b>${btn('customer','对客展示','expand','link blueText',a.id)}</div><p>${esc(card.body)}</p>${btn('copy','复制已审话术','copy','link blueText',card.body)}</div>`:`<div class="warn trio-card">${isRestricted(a)?'此资料仅限指定岗位，严禁转为对外卡片。':a.internalOnly?'🔒 已锁定为内部执行规范，禁止对客复制或导出。':'仅供内部查阅，暂无当前版本的已审对外卡片。'} ${isHQ()&&!isRestricted(a)&&!a.internalOnly?btn('publicEdit','制作对外卡片','plus','link blueText',a.id):''}</div>`
}
function purgeRoleView(){
 if(typeof pfDraft!=='undefined')pfDraft=null
 if(typeof projExamState!=='undefined')projExamState=null
 closeModal();rt?.destroy();rt=null;pages=[];dirty=false
 bulkSelected.clear();incoming=[];csvBatch=[];sessionNo++
 diagnostic=null;legacyPreview=null;ctx.m='全部车型';ctx.area='全国'
 $('#app').replaceChildren()
 stack=[];conversation=[];more=false;homeTab=hotPage=0;view={p:'home'};document.body.style.overflow='';hideMatches()
}

function roleAt(i){return ['sales','delivery','service','sales','tech','support','manager','testdrive','dcc','parts','hq','regional'][i]||'sales'}
function personAllows(a,i){return !!a&&canActorReadDoc(a,roleAt(i))}
function courseOwner(c){return !!c&&(((canEdit(doc(c.k))||(typeof canHandleReviewAsset==='function'&&canHandleReviewAsset(doc(c.k),null)))&&allows(c.sourceScope||'staff'))||((isManager()||isRegional())&&!isRestricted(doc(c.k))))}
function visibleTicket(t){
 if(!ticketInScope(t))return false
 return (!t.doc||canRead(doc(t.doc)))&&(!t.related||canRead(doc(t.related)))&&(!t.actor||t.actor==whoAmI()||isHQ()||(isManager()||isRegional())&&!['tech','support'].includes(t.actor))
}
function guardAction(act,id,t,v){
 if(act==='editScopeAcl'&&(!doc(id)||!canEdit(doc(id))))return false
 if(['mgPreviewDraft','mgDeleteDraftModal','mgDeleteDraftConfirm'].includes(act)){const rd=byId(id);if(!rd||!canDraft(rd))return false}
 if(['edit','archive','confirmArchive','versions','recall','renew30','restoreArchived'].includes(act)&&doc(id)&&!canEdit(doc(id)))return false
 if(act==='edit'&&doc(id)&&!canEditDir(doc(id).folder,whoAmI()))return false
 if(['customer','consult','helpful','dislike','fav','json','doc'].includes(act)&&!valid(doc(id)))return false
 if(['asPerson'].includes(act)&&!(isHQ()||isManager()||isRegional()))return false
 if(act==='openPerson'){
  if(isExpert())return false
  const op=people[+id]
  if(op){
   if(isManager()&&!managerStores().includes(op[2]))return false
   if(isRegional()&&!regionMatch(op[3]||'',myRegion()))return false
  }
  if(['sales','testdrive','dcc','delivery','service','parts'].includes(whoAmI())&&+id!==+db.person)return false
 }
 if(act==='statStoreCoach'&&!canCoachManage())return false
 // F3：入店辅导全链路写入/查看均按门店归属范围硬校验（manager 仅本店 / regional 仅本大区）
 if(act==='delPersonWeakNote'){
  const idx=+String(v||'').split('|')[0]
  if(!(canCoachManage()&&personInScope(idx)))return false
 }
 if(['advanceCaseStage','setCaseStage','setCaseCheck','toggleCaseCheck','markUncheckedOk','checkToPdca','addPdcaModal','editPdcaModal','delPdca','togglePdcaDone','dispatchPdca','addWeekReviewModal','coachSummaryModal','confirmCloseCoachCase','promoteCoachShowcase','extendCoachCase','remindCaseTasks','dispatchStoreDiag','dispatchPersonDiag','startDiagForPerson'].includes(act)){
  const cid=String(v??id??'').split('|')[0]
  const c=(db.storeCases||[]).find(x=>x.id===cid)
  if(!c||(typeof coachStoreInScope==='function'&&!coachStoreInScope(c.store)))return false
 }
 // R2：随手观察状态流转与演练分享动作级范围/本人校验
 if(act==='coachLogStatus'){
  const sid=String(v??id??'').split(':')[0]
  const s=(db.storeCoaching||[]).find(x=>x.id==sid)
  if(!s||!canCoachManage()||(typeof coachStoreInScope==='function'&&!coachStoreInScope(s.store)))return false
 }
 if(['vehItemDelPrompt','vehItemDel','vehItemDelConfirm','vehFixedDelConfirm','vehFixedDrawerDel','vehTextEdit','vehRenameTrimModal','vehRenameTrimOpen','vehCompManage','vehCompAddFor','vehCompEditFor'].includes(act)&&!isOwner())return false
 if(act==='shareCoach'){
  const list=typeof coaching==='function'?coaching():(db.coaching||[])
  const r=list.find(x=>x.id==id)
  if(!r||+r.person!==+db.person)return false
 }
 // F1：按店长聚合必签催办仅限总部 / 店长 / 区域培训老师
 if(act==='remindSignoffByManager'&&!(isHQ()||isManager()||isRegional()))return false
 if(['editKpModal','editKpSubModal','saveEditKp','delKpModal','kpDelModal','promptDeleteKp','kpDelConfirm'].includes(act)&&!isOwner())return false
 if(['newKpModal','addKp','ticketToTopic'].includes(act)&&!isHQ())return false
 // F2：催读提醒与按店长聚合催办独立白名单，避免 expert 经 canEdit 穿透联合/失效文档
 if(act==='remindDocUnreadByManager'||act==='remindDocUnread'){
  if(!(isHQ()||isManager()||isRegional()))return false
  const da=doc(+id)
  if(!da||!canRead(da))return false
  return true
 }
 // D1：单篇阅读明细抽屉与视图切换仅限 hq / manager / regional（tech / support 不得查看个人名单）
 if((act==='openDocReadDrawer'||act==='docReadView')&&!(isHQ()||isManager()||isRegional()))return false
 if(['exportDocReadCsv','signoffDocUnread','remindDocUnread'].includes(act)){
  const da=doc(+id)
  if(!da||!canRead(da))return false
  if(act==='exportDocReadCsv'&&!(isHQ()||isManager()||isRegional()))return false
  if(isExpert())return canEdit(da)
  if(!(isHQ()||isManager()||isRegional()))return false
 }
 if(act==='exportStatsCsv'&&!(isHQ()||isManager()||isRegional()))return false
 // Item 25：ROI 对照 + 讲师库 / 排期资源 / 年度预算 双重硬校验
 if(['roiNewSlot','roiEditSlot','roiDelSlot','roiDelSlotConfirm','saveRoiSlot','planEditBudget','saveBudgetPlan'].includes(act)&&!isHQ())return false
 // Item 32：三层信号归因（导入语料结果 / 误判复核 / 精准派单）双重硬校验
 if(['toggleCorpusIngest','saveCorpusSignalIngest','fillSampleCorpusJson','runCorpusJsonImport','openCorpusIngestModal','confirmIssueVerified'].includes(act)&&!isHQ())return false
 if(act==='openVerifyRemModal'||act==='confirmVerifyRem'){
  if(!(isHQ()||isManager()||isRegional())||!canCoachManage())return false
  const remId=String(v??id??'').trim()
  if(remId){
   const rem=(db.remedials||[]).find(x=>x.id===remId)
   if(!rem||!personInScope(rem.person)||(typeof canManageCorpusPerson==='function'&&!canManageCorpusPerson(rem.person)))return false
  }
  return true
 }
 if(['corpusDispatchDrill','corpusDispatchRemedial','corpusEscalateHq','corpusPromoteShowcase'].includes(act)){
  const pIdx=+String(v??id??'').split('|')[0]
  if(!(typeof canManageCorpusPerson==='function'&&canManageCorpusPerson(pIdx)))return false
 }
 if(act==='resolveCorpusDispute'){
  const sigId=String(v??id??'').split('|')[0]
  const sig=(db.corpusSignals||[]).find(x=>x.id===sigId)
  if(!sig||!(typeof canManageCorpusPerson==='function'&&canManageCorpusPerson(sig.personIdx)))return false
 }
 if(act==='toggleStatCorpusDetail'&&!(isHQ()||isManager()||isRegional()))return false
 if(act==='exportRoiCsv'&&!(isHQ()||isManager()||isRegional()))return false
 if(act==='exportScheduleCsv'&&!(isHQ()||isManager()||isRegional()))return false
 if(['planNewSchedule','planEditSchedule','planCancelSchedule','planDelSchedule','planDelScheduleConfirm','saveSchedule','lecNew','lecEdit','lecToggleStatus','lecDelete','lecDelConfirm','saveLecturer','resNew','resEdit','resCycleStatus','resDelete','resDelConfirm','saveResource'].includes(act)){
  if(!(isHQ()||isRegional()))return false
  if(isRegional()&&v){
   const item=(db.trainingSchedules||[]).find(x=>x.id===v)||(db.lecturers||[]).find(x=>x.id===v)||(db.resources||[]).find(x=>x.id===v)
   if(item&&typeof canManageScheduleScope==='function'&&!canManageScheduleScope(item.region,'regional'))return false
  }
 }
 if(act==='switchLearnDemo'){
  const raw=String(v??id??'').trim()
  const target=/^\d+$/.test(raw)?+raw:-1
  if(!people[target])return false
  if(isHQ())return true
  if(isManager())return managerStores().includes(people[target][2])
  if(isRegional())return typeof learnerInRegion==='function'?learnerInRegion(target):false
  return false
 }
 if(act==='openProjClasses'&&!isHQ())return false
 if(['manageClassesModal','classDel','classAdd','classRename','classCapSave','classRowSave'].includes(act)){
  const raw=act==='classDel'?String(v??id??'').split('|')[0]:String(v??id??'')
  const p=db.projects.find(x=>x.id===raw)
  if(!p||!(typeof canManageProjectClasses==='function'&&canManageProjectClasses(p)))return false
 }
 if(act==='batchAssignModal'||act==='batchAssignSubmit'){
  const p=db.projects.find(x=>x.id===String(v??id??''))
  if(!p||!(typeof canBatchAssignProject==='function'&&canBatchAssignProject(p)))return false
 }
 if(act==='batchSelPage'){
  const pid=typeof view!=='undefined'?(view.prjFilter||''):''
  const p=db.projects.find(x=>x.id===pid)
  if(!p||!(typeof canBatchAssignProject==='function'&&canBatchAssignProject(p)))return false
 }
 if(act==='baMode'){
  const st=typeof batchAssignState!=='undefined'?batchAssignState:null
  if(st){
   const p=db.projects.find(x=>x.id===st.projId)
   if(!p||!(typeof canBatchAssignProject==='function'&&canBatchAssignProject(p)))return false
  }
 }
 if(['knowTplNewModal','knowTplEditModal','knowTplCopy','knowTplPublish','knowTplSave','delCustomFolder','confirmDelFolder','taskRuleToggle','taskRulePreset','taskRuleEditModal','restoreV7Backup','newNodeKindModal','editNodeKindModal','delNodeKind','newRelMethodModal','editRelMethodModal','delRelMethod','saveProjTplModal','delProjTpl','searchRuleNewModal','searchRuleEditModal','searchRuleToggle','searchRuleDel','newIndicatorModal','toggleIndicator','newTypeModal','newTopicModal','editTrainType','delTrainType','trainTypeDelConfirm','nodeKindDelConfirm','relMethodDelConfirm','tagNodeDelConfirm','openSignCreate','runSearchEvalNow','addProbeToEval','closeProjModal','submitProjectForm','revokeGrad','reset','confirmReset','enableDirCustomRule','resetDirInherit','rmDirScopeChip','delTagNode','toggleDirCoOwner','setDirFlow','toggleDirReviewRole','setDirViewScope','toggleDirDefScene','toggleDirAuthFlag','openPosPicker','ppConfirm','newTagRoot','newTagChild','newPrimaryFolderModal','addTagNode','saveTagNodeDetail','addInlineChildTag','addTrainType','addIndicator'].includes(act)&&!isHQ())return false
 if(['new','draft','submit','preflight','publish','reject','audit','archive','confirmArchive','restore','versions','edit','convert','convertOld','convertNew','recall','renew30','goVehAdmin','openVehAdminModel','newVehicleWizard','vehWizardPreset','editVehSec','setVehStatus','vehicleReadinessTask','confirmVehStatus','vehOfflineModal','vehDelModal','confirmVehDelete','vehBaseToggleDel','vehSyncCommodity','vehAiUpload','vehCfgLoadSample','vehToggleEditMode','vehEditBase','vehAddTrim','vehDupTrim','vehDelTrim','vehExcelPaste','vehAddCustomRow','vehOpenPublish','vehOpenAudit','vehApprovePublish','vehRejectPublish','vehRollbackVer','vehApplyScheduledNow','vehTplSetting','vehTplSettingTab','newDrillModal','editDrillModal','togglePubDrill','toggleFeatDrill','togglePubClass','toggleFeatClass','verifyTaskOk','verifyTaskNo','remindSignoff','signToProject','assignReviewModal','assignTicketModal','compNew','compEdit','compAiImport','compLoadSample','compExtract','compBackToStep1','compAddObj','compDelObj','compSaveDraft','compSaveOnline','compToggleStatus','compDelete','compDeleteConfirm','compSwitchPair','compToggleAddExtra','compAddExtraField','compAiToggleAddExtra','compAiAddExtraRow','compClearOrphan','compTrimAdd','compTrimCopy','compTrimDel','compTrimDelConfirm','compTrimAnchor','compWizMode','compWizPoolPt','compWizPoolPick','compWizPoolUse','compWizEditExisting','compWizConfirm','vehToggleRowScope','vehSimNewTrim','vehL1OverrideModal','vehL1Restore','vehAdoptPending','vehSimMasterSync','vehL2EditModal','vehAddL3FieldModal','vehL3Del','vehL3RowEdit','vehL3EditRow','vehL3RowDel','vehL3DelRow','vehL3DelConfirm','vehPromoteCustomField','vehFieldTplMgr','vehFieldTplTab','vehFieldTplDelField','vehFieldTplEditField','vehFieldTplCancelEdit','vehFieldTplToggleAdd','fieldDictAddToggle','fieldDictCancelForm','fieldDictToggleEnable','fieldDictConfirmDel','fieldDictDelCancel','fieldDictVtFilter','fieldDictSrcFilter','fieldDictScopeFilter','fieldDictFilterReset','fieldDictBack','fieldDictGoFromTplSetting','vehInlineClose','vehAnchorModal','openKpAiGen','kpAiGenRun','kpAiGenRegenAll','kpAiGenRegenOne','kpAiGenDropOne','kpAiGenToggleOne','kpAiGenSetAns','kpAiGenToggleDoc','kpAiGenToggleType','kpAiGenCommitPending','kpAiGenConfirmCommit','kpAiGenBack','kpParseOpen','kpParseClose','kpParseSampleFree','kpParseSampleTable','kpParseRun','kpParseToggle','kpParseCommit','kpDiffOpen','kpDiffClose','kpDiffAdopt','kpDiffOpenWorkbench','aiGenDrillScript','newDrillAiModal','pfOpenAiWorkbench','pfSaveDocAndBack','saveAsDirTemplate','dictAdd','dictAddModal','dictToggle','vehTplMgrTab'].includes(act)&&!isOwner())return false
 if(['taskAssignModal','taskDismissModal'].includes(act)&&!isHQ())return false
 if(['taskNewModal','taskNew'].includes(act)&&(isFrontlineL4()||isExpert()))return false
 if(act==='taskNudge'&&(isFrontlineL4()||isExpert()))return false
 if(act==='taskAssign'||act==='taskDismiss'){if(!isHQ())return false}
 if((act==='taskStart'||act==='taskComplete')&&id){const tk=(db.tasks||[]).find(x=>x.id===id);if(tk&&!canOperateTask(tk))return false}
 if(['buildCourse','renewCourse','remind','roster','showSlide','trainFeedback','goTrainDrillAdmin'].includes(act)&&!(isOwner()||isManager()||isRegional()))return false
 if(['reject','audit','publish'].includes(act)&&!canDraft(byId(id)))return false
 if(['reject','audit','publish'].includes(act)){const rd=byId(id);if(rd&&!canReviewDir(rd.folder,whoAmI()))return false}
 if(['resolve','resolved','accept','convert','convertNew','convertOld'].includes(act)&&(!t||!visibleTicket(t)))return false
 if(['course','readCourse','practice'].includes(act)&&!canStudy(classOf(id)))return false
 if(act=='remind'&&(!active(classOf(id))||classOf(id).published===false))return false
 if(['remind','roster','renewCourse'].includes(act)&&!courseOwner(classOf(id)))return false
 if(act=='json'&&(!isHQ()||isRestricted(doc(id))))return false
 return true
}
function rosterFilterBarHtml(scopeId,selCnt,totalCnt){
 return `<div class="sg-rule-grid roster-rule-bar" data-roster-scope="${esc(scopeId)}"><select data-k="rosterRule" data-rf="region" aria-label="大区"><option value="全部">全部大区</option>${REGION_LIST.map(r=>`<option value="${esc(r)}">${esc(r)}</option>`).join('')}</select><select data-k="rosterRule" data-rf="channel" aria-label="渠道"><option value="全部">全部渠道</option><option value="direct">直营</option><option value="authorized">授权</option></select><select data-k="rosterRule" data-rf="storeType" aria-label="门店类型"><option value="全部">全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}">${esc(v.short)}</option>`).join('')}</select><input type="search" data-k="rosterRule" data-rf="q" placeholder="搜姓名/工号/门店微调…"><small class="muted roster-stat">已选 <b>${selCnt}</b> / ${totalCnt} 人</small></div>`
}
function rosterFields(a,prev){
 const validIds=people.map((_,i)=>i).filter(i=>personAllows(a,i))
 const initSel=validIds.filter(i=>!prev?.roster||prev.roster.includes(i)).length
 return `<div class="field"><span>学员名单 · 规则圈选 + 搜索微调（与所选岗位取交集）</span>
 ${rosterFilterBarHtml('build',initSel,validIds.length)}
 <div class="member-grid" data-roster-grid="build">${validIds.map(i=>{const p=people[i],sm=typeof storeMetaOf==='function'?storeMetaOf(p[2]):{region:'',channel:'direct',storeType:'experience'},eid=typeof empIdFor==='function'?empIdFor(i):'';return `<label class="row" data-r-reg="${esc(sm.region)}" data-r-ch="${esc(sm.channel)}" data-r-st="${esc(sm.storeType)}" data-r-q="${esc(norm(p[0]+' '+eid+' '+p[1]+' '+p[2]+' '+p[3]))}"><input type="checkbox" name="allow${i}" ${!prev?.roster||prev.roster.includes(i)?'checked':''}>${esc(p[0])} · ${esc(p[1])} · ${esc(p[2])}</label>`}).join('')}</div></div>
 ${field('敏感讲义 · 仅指派学员和课程维护人可读',area('material',prev?.material||'','练习案例、内部注意事项。与对客文本隔离，不进入知识搜索和 AI。',3))}${field('讲师备注 · 仅在本课培训管理中显示',area('instructor',prev?.instructor||'','不进入学员讲义或晨会投屏。',2))}`
}

let actorAtPreview

function grantCourse(id){
 const c=classOf(id)
 if(!courseOwner(c)||!active(c))return toast('本期课程不可调整')
 const candidates=people.map((_,i)=>i).filter(i=>personAllows(doc(c.k),i)&&(c.role=='全员'||people[i][1].includes(c.role)||c.role.includes(people[i][1])))
 const memSet=new Set(members(c))
 const initSel=candidates.filter(i=>memSet.has(i)).length
 openModal('调整学员与讲义范围',`<form data-f="grant"><input type="hidden" name="id" value="${c.id}"><h3>${esc(c.title)}</h3><div class="summary">${scopeNames[scopeOf(doc(c.k))]} · ${c.role} · 支持按大区/渠道/门店类型/关键词筛选微调</div>
 ${rosterFilterBarHtml('grant',initSel,candidates.length)}
 <div class="member-grid" data-roster-grid="grant">${candidates.map(i=>{const p=people[i],sm=typeof storeMetaOf==='function'?storeMetaOf(p[2]):{region:'',channel:'direct',storeType:'experience'},eid=typeof empIdFor==='function'?empIdFor(i):'';return `<label class="row" data-r-reg="${esc(sm.region)}" data-r-ch="${esc(sm.channel)}" data-r-st="${esc(sm.storeType)}" data-r-q="${esc(norm(p[0]+' '+eid+' '+p[1]+' '+p[2]+' '+p[3]))}"><input type="checkbox" name="allow${i}" ${memSet.has(i)?'checked':''}>${esc(p[0])} · ${esc(p[1])} · ${esc(p[2])}</label>`}).join('')}</div>
 <p>取消勾选后，学员即无法重新打开这期课程、讲义和题目。过往成绩留存，恢复指派后可继续学习。</p>
 ${field('调整原因',input('reason','','例如，岗位调整或本次培训结束'))}
 <div class="row spacing"><button class="primary">保存名单</button>${btn('close','取消','','outline')}</div></form>`)
}
function saveGrant(f){
 const c=classOf(f.id)
 if(!courseOwner(c)||!active(c))return toast('本期课程不可调整')
 if(!f.reason.trim())return toast('请填写调整原因')
 const before=members(c)
 c.roster=people.map((_,i)=>i).filter(i=>f['allow'+i]&&personAllows(doc(c.k),i)&&(c.role=='全员'||people[i][1].includes(c.role)||c.role.includes(people[i][1])))
 c.grants||=[];c.grants.unshift({from:before,to:c.roster,reason:f.reason.trim(),date:today()})
 securityEvent('课程名单调整 · '+before.length+' 人 → '+c.roster.length+' 人',doc(c.k))
 closeModal();render(true);toast('已更新名单，当前 '+c.roster.length+' 人可学')
}
function instructorPanel(c){
 if(!courseOwner(c))return ''
 return `<div class="between wrap">${row(tag(c.role,'blue'),tag(members(c).length+' 人可学'))}${btn('grant','调整名单','settings-2','outline',c.id)}</div>${c.instructor?`<details class="privateHandout"><summary>讲师备注 · 不向学员或晨会投屏展示</summary><p class="pre">${esc(c.instructor)}</p></details>`:''}${active(c)?richRead(doc(c.k),'teacher'):''}${c.grants?.length?`<details><summary>名单调整记录</summary>${c.grants.map(g=>`<p>${g.date}　${g.from.length} 人 → ${g.to.length} 人 · ${esc(g.reason)}</p>`).join('')}</details>`:''}`
}
