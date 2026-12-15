// 四层权限 10 种演示身份：[显示名, 说明, 对应people索引, 权限层(L1/L2/L3/L4), 岗位名]
const roles={
 hq:['总部运营','L1 总部治理 · 全局知识审核、对外发布与培训大盘',10,'L1','总部运营'],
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
const whoAmI=()=>db.actor||'hq'
const isHQ=()=>whoAmI()=='hq'
const isManager=()=>whoAmI()=='manager'
const isExpert=()=>['tech','support'].includes(whoAmI())
const isOwner=()=>['hq','tech','support'].includes(whoAmI())
const canCoachManage=()=>isHQ()||isManager()
const canApproveEnroll=()=>isHQ()||isManager()
const myPosName=()=>roles[whoAmI()]?.[4]||'零售顾问'
const scopeOf=a=>a?.scope||'staff'
const isRestricted=a=>scopeOf(a)!='staff'
const allows=(scope,actor=whoAmI())=>{
 if(!Object.hasOwn(roles,actor))return false
 if(scope=='staff')return true
 if(scope=='manager')return actor=='manager'||actor=='hq'
 return ['tech','support'].includes(actor)&&(scope==actor||scope=='joint')
}
const canRead=a=>!!a&&allows(scopeOf(a))
const mixedEditorAllowed=a=>!a?.blocks?.some(b=>rulesOf(b).some(r=>['tech','support','joint'].includes(r)&&!allows(r)))
const canEdit=a=>!!a&&(isHQ()?!['tech','support','joint'].includes(scopeOf(a)):isExpert()&&['tech','support','joint'].includes(scopeOf(a))&&canRead(a)&&mixedEditorAllowed(a))
function canDraft(a){
 if(!a||!isOwner())return false
 const prior=doc(a.id)
 return (!prior||canEdit(prior))&&(canEdit(a)||a.authorRole===whoAmI())
}
const effective=a=>!!a&&!a.archived&&!a.recalled&&(!a.end||a.end>=today())
const isExpired=a=>!!a&&!a.archived&&!a.recalled&&!!a.end&&a.end<today()
const isExpiring=a=>{
 if(!effective(a)||!a.end)return false
 const days=Math.ceil((Date.parse(a.end)-Date.parse(today()))/864e5)
 return days>=0&&days<=(db?.cfg?.expWarn||14)
}
const isStale=a=>effective(a)&&!!a.nextReviewAt&&a.nextReviewAt<today()
const release=a=>effective(a)&&!isRestricted(a)&&!a.internalOnly&&a.released?.v==a.v&&a.released?.status=='published'?a.released:null
const maySeePage=p=>{
 if(['manage','review','edit','publish'].includes(p))return isOwner()
 if(['kp','projects','signoff','training','trainHome','topics'].includes(p))return isOwner()||isManager()
 if(['stats','ticket'].includes(p))return isHQ()||isManager()||isExpert()
 if(['plan','config','catalogCfg','projectForm'].includes(p))return isHQ()
 return true
}
const noticeVisible=n=>(n.recipient!=null?n.recipient===db.person:!n.actor||n.actor==whoAmI())&&(!n.id||canRead(doc(n.id)))&&(!n.page||maySeePage(n.page))&&(!n.course||canStudy(classOf(n.course))&&n.person===db.person)
const scopeTag=a=>a.recalled?tag('已熔断下架','red'):isExpired(a)?tag('已过期','red'):release(a)?tag('对外卡片已发布','teal'):a.internalOnly?tag('仅内部锁定','orange'):tag('对内 · '+scopeNames[scopeOf(a)],isRestricted(a)?'purple':'gray')
const ACL_TIERS=[
 {v:'staff_pub',scope:'staff',internalOnly:false,label:'全员可读 · 允许转对客',short:'全员 · 可对客',tip:'全体内部员工可见；发布后可由总部二次编写并审核对外客户卡片。'},
 {v:'staff_int',scope:'staff',internalOnly:true,label:'全员可读 · 仅内部严禁对客',short:'全员 · 仅内部',tip:'全体员工可读，已锁定为内部执行规范，禁止转为对外卡片或对客复制。'},
 {v:'manager',scope:'manager',internalOnly:true,label:'管理专享 · 仅店长与总部',short:'仅店长与总部',tip:'仅门店店长与总部运营可见（晨会带教/管理口径），不对一线普通员工公开。'},
 {v:'tech',scope:'tech',internalOnly:true,label:'技术专享 · 仅技术专员',short:'仅技术',tip:'仅技术专员可读，总部与客服默认不可见，严禁外流与普通培训。'},
 {v:'support',scope:'support',internalOnly:true,label:'客服专享 · 仅客服专员',short:'仅客服',tip:'仅客服专员可读，总部与技术默认不可见，严禁外流与普通培训。'},
 {v:'joint',scope:'joint',internalOnly:true,label:'联合专享 · 技术与客服',short:'技术与客服',tip:'技术专员与客服专员联合可读，总部默认不可见，严禁对外发布。'}
]
function aclValueOf(a){
 const sc=scopeOf(a)
 if(sc==='staff')return a?.internalOnly?'staff_int':'staff_pub'
 return ACL_TIERS.some(t=>t.v===sc)?sc:'staff_pub'
}
function parseAclValue(v){
 const found=ACL_TIERS.find(t=>t.v===v)
 if(found)return {scope:found.scope,internalOnly:found.internalOnly}
 if(v==='staff')return {scope:'staff',internalOnly:false}
 if(Object.hasOwn(scopeNames,v))return {scope:v,internalOnly:v!=='staff'}
 return {scope:'staff',internalOnly:false}
}
function aclTip(v){
 const found=ACL_TIERS.find(t=>t.v===v)
 return found?found.tip:scopeTip(v)
}
const scopePick=a=>{
 const allowed=isHQ()?ACL_TIERS:ACL_TIERS.filter(t=>t.v===whoAmI()||t.v==='joint')
 const cur=allowed.some(t=>t.v===aclValueOf(a))?aclValueOf(a):allowed[0].v
 const parsed=parseAclValue(cur)
 return `<div class="field"><span>密级与可见范围</span><select name="aclTier" data-k="aclTier">${allowed.map(t=>`<option value="${t.v}" ${cur===t.v?'selected':''}>${t.label}</option>`).join('')}</select><input type="hidden" name="scope" value="${parsed.scope}"><input type="hidden" name="internalOnly" value="${parsed.internalOnly?'1':''}"></div><div id="scopeTip" class="muted" style="font-size:11.5px;margin-top:4px;line-height:1.45">${aclTip(cur)}</div>`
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
function complianceScan(a){
 const plain=[a.title,a.answer,a.say,(a.steps||[]).join(' '),a.tags,a.ref,a.note,...(a.blocks||[]).map(b=>b.label+' '+readPlain(b.html))].join(' ')
 const issues=[]
 if(/1[3-9]\d{9}/.test(plain))issues.push({level:'block',kind:'pii',msg:'检测到疑似 11 位真实手机号，请点击「一键脱敏」后再提审'})
 if(/\b\d{17}[\dXx]\b/.test(plain))issues.push({level:'block',kind:'pii',msg:'检测到疑似 18 位身份证号，请立即脱敏'})
 if(/\bL[A-Z0-9]{16}\b/.test(plain))issues.push({level:'block',kind:'pii',msg:'检测到疑似 17 位完整车架号 (VIN)，请脱敏处理'})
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
 const groupsByLayer=[['L1 总部运营与治理',['hq']],['L3 门店与区域管理（不可改总部口径）',['manager']],['L4 一线门店执行（6 类细分岗位）',['sales','testdrive','dcc','delivery','service','parts']],['L2 专业密级维护（独立隔离）',['tech','support']]]
 openModal('切换演示身份（四层权限 × 10 角色）',`<p class="muted">当前为 <b>${roles[whoAmI()][0]}</b>（${roles[whoAmI()][3]}）。切换会按该角色权限重新裁剪菜单、工作台工具与可读知识。</p>`+
  groupsByLayer.map(([label,keys])=>`<div class="spacing"><small style="font-weight:600;color:#55647c">${label}</small>${keys.map(k=>{const [role,detail]=roles[k];return btn('switchActor',`<div><b>${role}</b><p>${detail}</p></div>${ic(k==whoAmI()?'check':'chevron-right',17)}`,k=='tech'?'wrench':k=='support'?'headphones':k=='manager'?'building-2':'user-round','guideitem '+(k==whoAmI()?'blueText':''),k)}).join('')}</div>`).join('')+
  `${btn('publicPortal','对外访客 · 只看已审核客户卡片','external-link','light full spacing')}`,true)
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
 section('资料与发布状态',`<div class="filters">${filterBar(['全部','仅对内','仅内部锁定','岗位限定','对外待审','对外已发布'],states,tab)}<form class="inlineform" data-f="words">${input('q',view.words||'','筛选标题或标签')}<button aria-label="搜索">${ic('search')}</button></form></div>${accPg.slice.map(a=>`<div class="record"><div>${row(scopeTag(a),tag(GRANULARITIES[a.granularity||'standard'].short,GRANULARITIES[a.granularity||'standard'].color),btn('doc',esc(a.title),'','accessTitle',a.id))}<p>KB-${a.id} · v${esc(a.v)} · ${esc(folderShort(a.folder))}　${isRestricted(a)?'禁止对外发布 · 仅限岗位内查询':a.internalOnly?'已锁定内部执行规范 · 禁止对客复制':a.status}</p></div>${row(canEdit(a)?btn('edit','修订范围','pencil-line','link subtle',a.id):'',release(a)?btn('customer','对客展示','eye','outline',a.id):'',isHQ()&&!isRestricted(a)&&!a.internalOnly?(release(a)?btn('withdraw','撤下','archive','danger',a.id):a.status=='对外待审'?btn('publicAudit','复核对外卡片','circle-check','light',a.id):btn('publicEdit','制作对外卡片','plus','outline',a.id)):'')}</div>`).join('')||empty('当前身份没有匹配的有效内容')}${accPg.barHtml}`)+
 (isHQ()?section('合规与发布审计日志',db.securityLog.slice(0,12).map(e=>`<p class="logitem">${e.date} · ${roles[e.role]?.[0]||e.role} · KB-${e.id} · ${esc(e.label)}</p>`).join('')||'<p class="muted">尚无操作记录</p>'):'')
}

function matrixPanel(){
 const simPos=view.simPos||'零售顾问',simArea=view.simArea||'上海'
 const simRoleKey=POSITIONS.find(p=>p.name==simPos)?.k||'sales'
 const cards=POSITIONS.map(p=>{
  const visAll=db.docs.filter(a=>effective(a)&&allows(scopeOf(a),p.k)&&(!a.positions?.length||a.positions.includes(p.name)))
  const restrictedCnt=visAll.filter(a=>!canRead(a)).length
  const sigCnt=db.signoffs.filter(s=>s.positions.includes(p.name)&&(s.areas.includes('全国')||s.areas.includes(simArea))).length
  const tipCnt=visAll.filter(a=>canRead(a)&&(a.regionNotes?.[simArea]||a.roleNotes?.[p.name])).length
  return `<button class="panel matrixcard ${simPos==p.name?'chosen':''}" data-a="pickSimPos" data-v="${esc(p.name)}"><div class="between"><b>${esc(p.name)}</b>${tag(p.group,p.group=='专业维护'?'purple':p.group=='门店管理'?'orange':'blue')}</div><div class="row spacing"><span>有效 <b>${visAll.length}</b> 条</span><span>必签 <b>${sigCnt}</b> 项</span><span>贴士 <b>${tipCnt}</b></span></div>${restrictedCnt?`<small class="muted">含 ${restrictedCnt} 条专属密级（总部不可窥探正文）</small>`:`<small class="muted">点击透视该岗位在 ${esc(simArea)} 的视图</small>`}</button>`
 }).join('')
 const matched=db.docs.filter(a=>effective(a)&&allows(scopeOf(a),simRoleKey)&&(!a.positions?.length||a.positions.includes(simPos))&&(a.area=='全国'||a.area==simArea))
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
 if(!isHQ()||!valid(a)||isRestricted(a)||a.internalOnly)return toast('此内容为内部锁定或岗位限定，不可转为对外卡片')
 openModal('制作对外卡片',`<form data-f="card"><input type="hidden" name="id" value="${id}"><div class="summary">只发布以下两个字段及适用车型、地区、截止日期。原文、红线内注、课件与内部标签均不带出。</div>${field('客户能看到的标题',input('title',old?.v==a.v?old.title:'','请使用面向客户的问法'))}${field('客户能看到的答复',area('body',old?.v==a.v?old.body:a.say,'不要填写内部步骤、禁用承诺或个人资料。',6))}<p class="muted">${esc((a.cars||[a.m]).join(' / '))} · ${esc(a.area)} · ${esc(a.end||'跟随来源有效期')}</p><button class="primary full spacing">提交对外审核</button></form>`)
}
function submitCard(f){
 const a=doc(f.id)
 if(!isHQ()||!valid(a)||isRestricted(a)||a.internalOnly)return toast('当前不能提交')
 if(!f.title.trim()||!f.body.trim())return toast('请补全卡片标题和客户答复')
 if(/内部|仅技术|仅客服|讲义|课件|题库|答案解析|[a-zA-Z]+-\d{2,}|1[3-9]\d{9}|<[^>]*>/.test(f.title+f.body))return toast('疑似含内部标识、联系方式或标记，请检查')
 const scan=complianceScan({title:f.title,answer:f.body,say:f.body})
 if(scan.length)return toast('合规校验未通过：'+scan[0].msg)
 a.released={v:a.v,status:'pending',title:f.title.trim(),body:f.body.trim()};securityEvent('已提交对外审核',a);closeModal();nav('access',{tab:'对外待审'},true);toast('已进入对外待审')
}
function cardCheck(id,withdraw=false){
 const a=doc(id),x=a?.released
 if(!isHQ()||!valid(a)||isRestricted(a)||!x||x.v!=a.v)return toast('卡片暂不可用')
 openModal(withdraw?'撤下对外卡片':'对外审核 · 客户预览',`<div class="customer"><small>${esc((a.cars||[a.m]).join(' / '))} · ${esc(a.area)} · ${a.end||'长期'}</small><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></div>${withdraw?'<p>内部原文保留。当前页面将立即停止展示，已导出的静态文件需另行回收。</p>':`<label class="row spacing"><input id="externalConfirm" type="checkbox">确认仅含适用且允许公开的信息，无内部说明、人员与课件内容</label>`}${row(withdraw?btn('unpublishCard','确认撤下','archive','danger',id):btn('releaseCard','通过并发布','check','primary',id),withdraw?'':btn('rejectCard','退回','undo-2','outline',id))}`)
}
function cardChange(id,mode){
 const a=doc(id)
 if(!isHQ()||!valid(a)||isRestricted(a)||a.released?.v!=a.v)return toast('请刷新后再试')
 if(mode=='releaseCard'&&!$('#externalConfirm').checked)return toast('请确认公开内容后再发布')
 a.released.status=mode=='releaseCard'?'published':'withdrawn';a.released.date=today()
 const message=mode=='releaseCard'?'对外卡片已发布':mode=='rejectCard'?'已退回对外卡片':'已撤下对外卡片'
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
 return card?`<div class="speech"><div class="between"><b>已审对客卡片</b>${btn('customer','对客展示','expand','link blueText',a.id)}</div><p>${esc(card.body)}</p>${btn('copy','复制已审话术','copy','link blueText',card.body)}</div>`:`<div class="warn">${isRestricted(a)?'此资料仅限指定岗位，严禁转为对外卡片。':a.internalOnly?'🔒 已锁定为内部执行规范，禁止对客复制或导出。':'仅供内部查阅，暂无当前版本的已审对外卡片。'} ${isHQ()&&!isRestricted(a)&&!a.internalOnly?btn('publicEdit','制作对外卡片','plus','link blueText',a.id):''}</div>`
}
function purgeRoleView(){
 closeModal();rt?.destroy();rt=null;pages=[];dirty=false
 bulkSelected.clear();incoming=[];csvBatch=[];sessionNo++
 diagnostic=null;legacyPreview=null;ctx.m='全部车型';ctx.area='全国'
 $('#app').replaceChildren()
 stack=[];conversation=[];more=false;homeTab=hotPage=0;view={p:'home'};document.body.style.overflow='';hideMatches()
}

function roleAt(i){return ['sales','delivery','service','sales','tech','support','manager','testdrive','dcc','parts','hq'][i]||'sales'}
function personAllows(a,i){return !!a&&allows(scopeOf(a),roleAt(i))}
function courseOwner(c){return !!c&&((canEdit(doc(c.k))&&allows(c.sourceScope||'staff'))||(isManager()&&!isRestricted(doc(c.k))))}
function visibleTicket(t){
 return (!t.doc||canRead(doc(t.doc)))&&(!t.related||canRead(doc(t.related)))&&(!t.actor||t.actor==whoAmI()||isHQ()||isManager()&&!['tech','support'].includes(t.actor))
}
function guardAction(act,id,t){
 if(['edit','archive','confirmArchive','versions','recall','renew30'].includes(act)&&doc(id)&&!canEdit(doc(id)))return false
 if(['customer','consult','helpful','dislike','fav','json','doc'].includes(act)&&!valid(doc(id)))return false
 if(['asPerson'].includes(act)&&!(isHQ()||isManager()))return false
 if(['new','draft','submit','preflight','publish','reject','audit','archive','confirmArchive','restore','versions','edit','convert','convertOld','convertNew','recall','renew30'].includes(act)&&!isOwner())return false
 if(['buildCourse','renewCourse','remind','roster','showSlide','trainFeedback'].includes(act)&&!(isOwner()||isManager()))return false
 if(['reject','audit','publish'].includes(act)&&!canDraft(byId(id)))return false
 if(['resolve','resolved','accept','convert','convertNew','convertOld'].includes(act)&&(!t||!visibleTicket(t)))return false
 if(['course','readCourse','practice'].includes(act)&&!canStudy(classOf(id)))return false
 if(act=='remind'&&(!active(classOf(id))||classOf(id).published===false))return false
 if(['remind','roster','renewCourse'].includes(act)&&!courseOwner(classOf(id)))return false
 if(act=='json'&&(!isHQ()||isRestricted(doc(id))))return false
 return true
}
function rosterFields(a,prev){
 const validIds=people.map((_,i)=>i).filter(i=>personAllows(a,i))
 return `<div class="field"><span>学员名单 · 与所选岗位取交集</span>
 <div class="member-grid">${validIds.map(i=>`<label class="row"><input type="checkbox" name="allow${i}" ${!prev?.roster||prev.roster.includes(i)?'checked':''}>${people[i].join(' · ')}</label>`).join('')}</div></div>
 ${field('敏感讲义 · 仅指派学员和课程维护人可读',area('material',prev?.material||'','练习案例、内部注意事项。与对客文本隔离，不进入知识搜索和 AI。',3))}${field('讲师备注 · 仅在本课培训管理中显示',area('instructor',prev?.instructor||'','不进入学员讲义或晨会投屏。',2))}`
}

let actorAtPreview

function grantCourse(id){
 const c=classOf(id)
 if(!courseOwner(c)||!active(c))return toast('本期课程不可调整')
 const candidates=people.map((_,i)=>i).filter(i=>personAllows(doc(c.k),i)&&(c.role=='全员'||people[i][1].includes(c.role)||c.role.includes(people[i][1])))
 openModal('调整学员与讲义范围',`<form data-f="grant"><input type="hidden" name="id" value="${c.id}"><h3>${esc(c.title)}</h3><div class="summary">${scopeNames[scopeOf(doc(c.k))]} · ${c.role} · 仅列出符合条件的学员</div>
 <div class="member-grid">${candidates.map(i=>`<label class="row"><input type="checkbox" name="allow${i}" ${members(c).includes(i)?'checked':''}>${people[i].join(' · ')}</label>`).join('')}</div>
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
