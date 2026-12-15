const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const norm=s=>String(s).toLowerCase().replace(/[\s，？、？！。?！：·-]/g,'')
const DEMO_MIN_DATE='2026-12-13'
const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const today=()=>{if(window.__clockDate)return window.__clockDate;const d=day();return d<DEMO_MIN_DATE?DEMO_MIN_DATE:d}

/* ========== 1. 多岗位、二级目录树、三层粒度、多维标签体系 ========== */
const depts=['销售','交付','服务','总部']
const teams=['产品营销部','交付运营部','服务支持部','总部运营部']
const zones=['卖点话术 · 政策权益','交付流程 · 验车清单','用车指导 · 售后备件','运营规范 · 治理复训']
const models=['新一代 SU7','YU7','SU7 Ultra','第一代 SU7'],modelName=m=>m
const CAR_OPTIONS=['全车系','新一代 SU7','YU7','SU7 Ultra','第一代 SU7']
const CAR_TREE=[
 {id:'all',name:'通用范围',items:[{v:'全车系',label:'全车系通用'}]},
 {id:'sedan',name:'轿车系列',items:[{v:'新一代 SU7',label:'新一代 SU7'},{v:'第一代 SU7',label:'第一代 SU7（历史款）'},{v:'SU7 Ultra',label:'SU7 Ultra（性能版）'}]},
 {id:'suv',name:'SUV 系列',items:[{v:'YU7',label:'小米 YU7'}]}
]
const AREAS=['全国','上海','杭州','北京','深圳','广州','成都','西安']
const REGION_LIST=['华东','华北','华南','西南','西北']
const CUSTOMER_TYPES=['通用','个人本人','委托代办','单位企业']
const SRC_TYPES=['总部直发','政策同步','飞书导入','PDF/课件解析','客服KBS同步','一线盲区沉淀']

// 9 大门店/专业岗位 + 总部运营，按 4 层权限解耦
const POSITIONS=[
 {k:'sales',name:'零售顾问',dept:0,group:'一线执行'},
 {k:'testdrive',name:'试驾专员',dept:0,group:'一线执行'},
 {k:'dcc',name:'DCC专员',dept:0,group:'一线执行'},
 {k:'delivery',name:'交付专员',dept:1,group:'一线执行'},
 {k:'service',name:'服务顾问',dept:2,group:'一线执行'},
 {k:'parts',name:'备件专员',dept:2,group:'一线执行'},
 {k:'tech',name:'技术专员',dept:2,group:'专业维护'},
 {k:'support',name:'客服专员',dept:2,group:'专业维护'},
 {k:'manager',name:'门店店长',dept:3,group:'门店管理'}
]
const ALL_POS_NAMES=POSITIONS.map(p=>p.name)
const POS_TREE=[
 {id:'front',name:'一线执行',items:POSITIONS.filter(p=>p.group=='一线执行').map(p=>({v:p.name,label:p.name}))},
 {id:'expert',name:'专业维护',items:POSITIONS.filter(p=>p.group=='专业维护').map(p=>({v:p.name,label:p.name}))},
 {id:'mgr',name:'门店管理',items:POSITIONS.filter(p=>p.group=='门店管理').map(p=>({v:p.name,label:p.name}))}
]
// V6 员工能力 5 大评价维度（蓝外圈=学/考掌握度，橙内圈=实战开口/行为得分，灰虚线=全城标尺）
const DEFAULT_EVAL_DIMS=[
 {dk:'d1',name:'场景化讲车',weight:16,target:76,kps:['KP-P01','KP-P02']},
 {dk:'d2',name:'客户探需',weight:16,target:74,kps:['KP-P01','KP-S01']},
 {dk:'d3',name:'顾虑应对',weight:20,target:75,kps:['KP-S01','KP-A01','KP-B01']},
 {dk:'d4',name:'邀约与推进',weight:24,target:78,kps:['KP-T01','KP-D01']},
 {dk:'d5',name:'合规与执行',weight:24,target:82,kps:['KP-T01','KP-D02','KP-O01']}
]

// 三层知识粒度：微知识 QA / 标准知识 / 资料课件
const GRANULARITIES={
 qa:{label:'微知识 · QA',short:'QA快答',color:'teal',desc:'单点高频问答/异议话术卡，通过关联知识点(KP)聚合进课程，不单独建课'},
 standard:{label:'标准知识',short:'标准知识',color:'blue',desc:'完整结构化手册、SOP、政策与服务指引，支持对外发卡与必签'},
 material:{label:'资料课件',short:'资料课件',color:'purple',desc:'PDF/Word/PPTX/互动HTML等复合源文档，支持章节拆段控权'}
}

// 6 大行业标准知识模板 (Record Types · 对标 ServiceNow / Salesforce / KCS v6)
const TEMPLATES={
 qa:{
  id:'qa',name:'高频 QA',badge:'QA',icon:'message-circle-question-mark',color:'teal',
  granularity:'qa',type:'高频 QA',reviewCycle:90,needRich:false,needSteps:false,
  desc:'面向客户高频单点问答与标准口径回复。',
  fields:[
   {k:'condition',short:'适用前提与边界',label:'适用前提 / 边界条件',ph:'例如：仅限选装 20 英寸轮毂或特定年款。',rows:2}
  ]
 },
 sop:{
  id:'sop',name:'流程 SOP',badge:'SOP',icon:'list-checks',color:'blue',
  granularity:'standard',type:'流程 SOP',reviewCycle:180,needRich:true,needSteps:true,
  desc:'面向标准化操作步骤、验收标准与异常处理。',
  fields:[
   {k:'prereq',short:'前置条件与资料',label:'前置条件与所需资料 *',ph:'例如：核对订单号、有效身份证件与装箱清单。',rows:2},
   {k:'verify',short:'验收标准',label:'完成验收标准 *',ph:'例如：客户确认无异议并完成电子签收。',rows:2},
   {k:'exception',short:'异常阻断处理',label:'异常阻断与升级路径',ph:'例如：发现缺件立即暂停签收并登记异常。',rows:2}
  ]
 },
 policy:{
  id:'policy',name:'政策与权益',badge:'政策',icon:'megaphone',color:'orange',
  granularity:'standard',type:'政策通知',reviewCycle:30,needRich:true,needSteps:false,
  desc:'面向商政补贴、金融权益、适用门槛与有效期规则。',
  fields:[
   {k:'eligibility',short:'适用条件与门槛',label:'适用条件与门槛 *',ph:'例如：以锁单日为准；仅限个人首购。',rows:2},
   {k:'exceptions',short:'互斥与例外条款',label:'互斥规则与例外条款 *',ph:'例如：不可与企业大客户补贴叠加。',rows:2},
   {k:'enforcement',short:'执行与合规要求',label:'🔒 执行与合规要求',ph:'例如：以系统实时额度为准，严禁口头承诺。',rows:2,internal:true}
  ]
 },
 trouble:{
  id:'trouble',name:'故障与服务排查',badge:'排查指引',icon:'wrench',color:'purple',
  granularity:'standard',type:'服务指引',reviewCycle:90,needRich:true,needSteps:true,
  desc:'面向售后与客服的现象排查、临时规避与转单指引。',
  fields:[
   {k:'symptom',short:'现象与报错描述',label:'现象与报错描述 *',ph:'例如：App 刷新无响应或提示车辆离线。',rows:2},
   {k:'env',short:'适用软硬件环境',label:'适用软硬件环境 *',ph:'例如：HyperOS 1.4+ / iOS 17+ / Android 14+。',rows:2},
   {k:'cause',short:'已知原因',label:'🔒 已知原因',ph:'例如：地库弱网休眠唤醒延迟。',rows:2,internal:true},
   {k:'workaround',short:'临时规避方案',label:'临时规避方案',ph:'例如：移车至信号良好处重启 App 刷新。',rows:2},
   {k:'escalation',short:'升级转单边界',label:'升级转单边界与采集信息 *',ph:'例如：记录时间、版本与脱敏报错转数字服务工单。',rows:2}
  ]
 },
 script:{
  id:'script',name:'销售话术卡',badge:'话术卡',icon:'message-square-text',color:'red',
  granularity:'qa',type:'销售话术',reviewCycle:90,needRich:false,needSteps:false,
  desc:'面向展厅与外呼的客户异议应对与沟通参考。',
  fields:[
   {k:'objection',short:'客户常见异议',label:'典型客户异议原话 *',ph:'例如：“电车冬天续航是不是会掉很多？”',rows:2},
   {k:'strategy',short:'应对思路',label:'🔒 底层应对思路 *',ph:'例如：先问日常通勤里程与充电条件，再解释工况差异。',rows:2,internal:true},
   {k:'nextAction',short:'下一步动作',label:'推荐下一步动作',ph:'例如：邀约客户按日常路线试驾体验。',rows:2}
  ]
 },
 manual:{
  id:'manual',name:'产品手册与课件',badge:'产品/课件',icon:'book-open',color:'blue',
  granularity:'material',type:'产品手册',reviewCycle:180,needRich:true,needSteps:true,
  desc:'面向车型参数手册、培训课件与多章节图文资料。',
  fields:[
   {k:'batch',short:'资料批次与口径',label:'资料批次 / 发布日期 *',ph:'例如：2026 年 3 月上市公开口径。',rows:1},
   {k:'highlights',short:'核心参数与选装',label:'核心参数与选装要点',ph:'例如：19 英寸长续航胎条件下 CLTC 720 / 902 / 835 km。',rows:2}
  ]
 }
}
const TEMPLATE_LIST=Object.values(TEMPLATES)
const tplOf=a=>TEMPLATES[a?.tpl]||TEMPLATES[inferTpl(a)]||TEMPLATES.manual
function inferTpl(a){
 if(!a)return 'manual'
 if(a.tpl&&TEMPLATES[a.tpl])return a.tpl
 if(a.type=='高频 QA'||a.type=='常见问题'&&a.granularity=='qa')return 'qa'
 if(a.type=='流程 SOP')return 'sop'
 if(a.type=='政策通知'||a.type=='合规红线')return 'policy'
 if(a.type=='服务指引'||a.type=='常见问题')return 'trouble'
 if(a.type=='销售话术')return 'script'
 return 'manual'
}
function buildTemplateBlocks(a){
 const tpl=tplOf(a),td=a.tplData||{},st=(a.steps||[]).filter(Boolean)
 const stepHtml=st.length?'<ol>'+st.map(s=>{const [h,...r]=s.split('｜');return `<li><strong>${esc(h)}</strong>${r.length?'：'+esc(r.join('｜')):''}</li>`}).join('')+'</ol>':''
 const p=s=>s?`<p>${esc(s)}</p>`:'<p></p>'
 if(tpl.id=='trouble'){
  return [
   freshPage(`<h3>现象与背景</h3>${p(td.symptom||a.answer)}<h3>适用软硬件环境</h3>${p(td.env)}`,'事件背景与环境',a.ref||'KCS排查模板'),
   freshPage(`<h3>排查步骤与临时规避</h3>${p(td.workaround)}${stepHtml||''}`,'排查与临时规避',a.ref||'KCS排查模板'),
   freshPage(`<h3>对外解释与客户口语</h3>${p(a.say)}`,'对外段落',a.ref||'KCS排查模板'),
   freshPage(`<h3>已知原因 (Root Cause)</h3>${p(td.cause)}<h3>升级转单边界</h3>${p(td.escalation)}`,'内部根因与升级',a.ref||'KCS排查模板',a.scope==='support'?'support':a.scope==='joint'?'inherit':'tech')
  ]
 }
 if(tpl.id=='sop'){
  return [
   freshPage(`<h3>流程目标与前置条件</h3>${p(a.answer)}${p(td.prereq)}`,'前置条件与准备',a.ref||'SOP模板'),
   {...freshPage(stepHtml||'<p></p>','标准操作步骤',a.ref||'SOP模板'),kind:'steps'},
   freshPage(`<h3>完成验收标准</h3>${p(td.verify)}<h3>异常阻断与处理</h3>${p(td.exception)}`,'验收与异常阻断',a.ref||'SOP模板')
  ]
 }
 if(tpl.id=='policy'){
  return [
   freshPage(`<h3>政策核心声明</h3>${p(a.answer)}<h3>命中条件与门槛</h3>${p(td.eligibility)}`,'政策口径与门槛',a.ref||'政策模板'),
   freshPage(`<h3>互斥规则与例外条款</h3>${p(td.exceptions)}<h3>合规执行要求</h3>${p(td.enforcement||a.redline)}`,'例外条款与红线',a.ref||'政策模板')
  ]
 }
 if(tpl.id=='script'){
  return [
   freshPage(`<h3>典型客户异议原话</h3><blockquote>${p(td.objection)}</blockquote><h3>底层应对思路</h3>${p(td.strategy||a.answer)}`,'客户异议与应对思路',a.ref||'话术卡模板'),
   freshPage(`<h3>推荐对客金句</h3>${p(a.say)}<h3>推荐下一步动作</h3>${p(td.nextAction)}`,'对外话术与下一步',a.ref||'话术卡模板')
  ]
 }
 if(tpl.id=='qa'){
  return [
   freshPage(`<h3>直接回答与对客口径</h3>${p(a.answer)}${a.say?`<blockquote>${p(a.say)}</blockquote>`:''}`,'核心回答与对客段落',a.ref||'QA快答模板'),
   freshPage(`<h3>适用前提与边界条件</h3>${p(td.condition)}${a.redline?`<p><strong>合规红线：</strong>${esc(a.redline)}</p>`:''}`,'适用边界与红线',a.ref||'QA快答模板')
  ]
 }
 return [
  freshPage(`${td.batch?`<p><strong>资料批次：</strong>${esc(td.batch)}</p>`:''}<h3>核心产品说明</h3>${p(a.answer)}${p(td.highlights)}${stepHtml}`,'产品参数与说明',a.ref||'产品/课件模板'),
  freshPage(`<h3>对客讲解参考</h3>${p(a.say)}`,'对外讲解段落',a.ref||'产品/课件模板')
 ]
}

function suggestSimilarQuestions(title,cars=[]){
 const t=(title||'').trim(),car=cars.find(c=>c!='全车系')||'小米汽车'
 const base=[]
 if(/续航|轮毂/.test(t))base.push(car+'实际能跑多少公里？',car+'选装轮毂会影响续航吗？',car+'标准版和Pro续航差多少？')
 else if(/ota|升级|推送/.test(t))base.push('新版OTA什么时候推送？','车机系统怎么手动检查更新？','为什么别人收到了OTA我还没收到？')
 else if(/提车|交付|验车/.test(t))base.push('提车当天需要带哪些证件？','验车发现问题可以先不签收吗？','委托他人提车需要准备什么？')
 else if(/试驾/.test(t))base.push('周末预约试驾怎么约？','试驾忘带驾照原件可以用照片吗？','试驾路线和注意事项有哪些？')
 else if(/权益|锁单|金融|补贴/.test(t))base.push('下订后还能改配吗？','地方补贴和购车权益可以叠加吗？','当月最新金融方案是什么？')
 else base.push(t.replace(/[？?]*$/,'')+'怎么处理？',car+' '+t.slice(0,12)+'注意事项？',t.slice(0,14)+'对客怎么解释？')
 return base
}

function calcNextReview(fromDate,cycle=90){
 return new Date(Date.parse(fromDate||today())+cycle*864e5).toISOString().slice(0,10)
}

// 8 种内容类型
const types={
 '高频 QA':'message-circle-question-mark',
 '产品手册':'book-open',
 '流程 SOP':'list-checks',
 '政策通知':'megaphone',
 '销售话术':'message-square-text',
 '服务指引':'wrench',
 '合规红线':'triangle-alert',
 '培训课件':'layers'
}
const palette=['teal','blue','teal','orange','blue','orange','red','purple']

// 5 大一级 × 16 二级知识目录树（单选定责，支持自定义扩展二级目录）
const BASE_CATALOG=[
 {id:'prod',name:'产品与车型',d:0,children:[
  {id:'prod-su7',name:'SU7 系列（分代际）'},
  {id:'prod-yu7',name:'YU7 系列'},
  {id:'prod-ultra',name:'SU7 Ultra'},
  {id:'prod-cabin',name:'智能座舱与车机'},
  {id:'prod-adas',name:'辅助驾驶与三电'}
 ]},
 {id:'sales',name:'销售与商政',d:0,children:[
  {id:'sales-sub',name:'国地补与置换政策'},
  {id:'sales-fin',name:'金融贴息与购车权益'},
  {id:'sales-comp',name:'竞品对比与促单话术'},
  {id:'sales-td',name:'试驾接待与安全规范'}
 ]},
 {id:'deliv',name:'交付与上牌',d:1,children:[
  {id:'deliv-pdi',name:'验车 PDI 与提车资料'},
  {id:'deliv-key',name:'App 与数字钥匙'},
  {id:'deliv-chg',name:'家充桩预约与安装'},
  {id:'deliv-exc',name:'交付延期与异常处理'}
 ]},
 {id:'after',name:'售后与备件',d:2,children:[
  {id:'after-diag',name:'车机与功能排查'},
  {id:'after-maint',name:'保养、质保与服务包'},
  {id:'after-parts',name:'备件调拨与三包索赔'}
 ]},
 {id:'ops',name:'运营与合规',d:3,children:[
  {id:'ops-store',name:'门店晨会与运营规范'},
  {id:'ops-spec',name:'客服回访与技术复盘'},
  {id:'ops-gov',name:'知识治理与培训规范'}
 ]}
]

function catalogTree(){
 const custom=db?.customFolders||[]
 return BASE_CATALOG.map(g=>({...g,children:[...g.children,...custom.filter(c=>c.parent==g.id)]}))
}
function flatFolders(){
 return catalogTree().flatMap(g=>g.children.map(c=>({...c,parent:g.id,parentName:g.name,d:g.d,full:g.name+' / '+c.name})))
}
function folderName(id){return flatFolders().find(f=>f.id==id)?.full||'未归类'}
function folderShort(id){return flatFolders().find(f=>f.id==id)?.name||'未归类'}

/* ========== 2. 统一知识库种子数据 ========== */
const seeds=[
[101,0,'产品手册','新一代 SU7 标准版、Pro、Max 怎么选？','新一代 SU7','2.1',3280,'SU7 新一代 新款 配置 续航 卖点 选车 版本差异','新一代 SU7 的标准版、Pro、Max 在 19 英寸钻石轮毂长续航胎条件下，CLTC 续航分别为 720、902、835 km。先核对代际和轮胎，再讨论日常需求。','问清版本｜同样叫 SU7 Pro，第一代与新一代的续航口径不同。|核实轮胎｜更换轮毂或轮胎后，需查对应配置，不能沿用本表。|现场体验｜从通勤里程、装载需求与乘坐体验开始，打开配置对比，再为客户安排体验。','如果主要关注标称续航，新一代 SU7 Pro 在 19 英寸钻石轮毂长续航胎条件下为 CLTC 902 km。实际里程会受气温、路况等影响，选装后我们再按您的配置核对。','新一代 SU7 · 2026 年 3 月发布口径'],
[102,1,'流程 SOP','新车交付标准流程与验车清单','通用','3.0',2904,'交车 提车 交付流程 验车清单 交付清单 随车物品 新车 交付准备 提车流程 交车流程','按预约确认、订单核对、外观内饰、随车物品、账号激活、签收回访六步完成交付。有异议时先记录并暂停签收。','预约确认｜核对到店时段、接待人员和待携带资料，确认客户收到提醒。|订单核对｜与客户逐项确认车型、版本、颜色及选装项目。|外观与内饰｜在光线充足处共同查看漆面、玻璃、轮圈、座椅和屏幕。|随车物品｜对照当前订单的装箱单逐件清点钥匙、资料和选配附件。|账号激活｜请车主本人完成登录与授权，演示常用功能。|签收与回访｜异议处理完成后再签收，记录回访日期和负责同事。','我们会一起核对订单、检查车辆和随车物品，再由您完成账号激活。发现疑问可以先记录，确认后再签收。','门店交付手册 2026 第 4 章'],
[103,2,'常见问题','未收到 OTA 推送，如何确认功能是否可用？','通用','1.2',2317,'OTA升级 车机升级 系统更新 推送 未收到 版本更新 软件版本 车机版本','先区分车系、代际、配置、车机软件版本。官网标注需后续 OTA 的功能，不能仅凭车系名判断该车已经具备。','核对车辆｜记录代际、配置与当前车机版本，不收集完整车架号。|核对范围｜对照官方功能说明与该车升级通知，区分已发布、待推送与不在范围。|没有明确结论｜保留脱敏状态记录并转服务专员，不承诺推送日期。','可以一起核对您的车型和当前车机版本。具体功能与推送日期请以对应车辆收到的官方通知为准。','小米汽车辅助驾驶页 · OTA 适用说明与演示接待建议'],
[104,0,'销售话术','下订、锁单与购车权益如何核对？','通用','1.1',4196,'锁单 改配 下订 下定 退订 购车权益 购车政策 优惠 权益叠加 赠品 权益 活动 金融政策','核对订单状态、车型配置、城市和活动日期，以该笔订单展示的最新条款为准。此原型无法查询实时权益、优惠、可退金额或改配资格。','核实条件｜辨别下订、锁单和交付等时间节点，确认当前规则使用哪个时间。|区分状态｜查看该订单是否允许变更，核实对已选权益和排期的影响。|保留疑问｜缺少适用条款时，约定核实时间并交业务专员处理。','我会按这笔订单的状态和当期活动条款逐项核对，在结果确认前先不承诺优惠或改配安排。','演示接待原则 · 非官方政策'],
[105,3,'政策通知','冬季用户关怀活动执行通知','通用','1.0',1350,'关怀 冬季活动 门店活动 回访 运营通知','门店按预约、到店接待、关怀回访三个阶段组织活动。由门店运营负责人在活动结束后汇总到店反馈。','准备｜确认服务可预约时段、现场接待动线和物料版本。|执行｜接待时说明活动项目，客户自愿参加，不在公共群登记联系方式。|复盘｜按门店汇总参与人数、常见问题和待办事项，反馈至运营组。','','总部运营月报 第 12 期','2026-12-31'],
[106,1,'流程 SOP','小米汽车 App 与手机钥匙交付确认','通用','2.3',3814,'绑定车辆 蓝牙钥匙 数字钥匙 激活 车主认证 app绑定 手机钥匙 开通 账号绑定 绑定失败','先分清手机钥匙、NFC 卡片钥匙与其他钥匙类型。核对车辆配置、手机型号与系统版本，再由车主本人按车端及小米汽车 App 的实际指引操作。','识别设备｜确认车主手机系统、App 版本以及需要使用的钥匙类型。|本人操作｜由车主本人完成登录与授权，不索取密码、短信或验证码。|交接验收｜请车主确认可用状态，再记录完成结果。遇到账号归属异常时暂停并转专员。','先确认您使用的手机和钥匙类型，再按车辆与 App 的实际提示操作。登录和验证请您本人完成。','交付体验样例 · 以对应车型用户手册为准'],
[107,2,'服务指引','家充预约与安装进度查询指引','通用','1.4',2054,'充电桩 家充桩 家充安装 预约安装 安装进度 报装 充电预约 家充流程','在车主 小米汽车 App 查找家充相关服务，按实际页面核对申请、勘察和安装状态。','提交预约｜由车主选择所在城市和可联系时段，确认服务范围。|确认勘察｜由安装服务商沟通现场条件、物业要求和增项报价。|跟进进度｜如超过约定时间无更新，记录工单编号并转交服务商跟进。','您可在 App 的家充服务页提交安装申请，后续也能在那里查进度。具体方案要等现场勘察后确认。','家充服务指南 2026 第 3 页'],
[108,0,'销售话术','客户担心冬季续航，如何回应？','通用','1.3',3488,'冬季续航 续航打折 实际续航 低温 里程焦虑 续航焦虑 冬天能跑多远 异议处理','先问通勤里程、停放环境与补能条件，再解释标称值和实际体验的区别。不要承诺固定折扣比例或具体里程。','倾听诉求｜了解客户更担心日常通勤还是节假日跨城。|解释差异｜低温、空调使用和行驶工况都会影响实际能耗，标称值仅供对比。|安排体验｜邀请客户选择接近日常使用的路线进行体验，记录当次环境与能耗。','冬天的实际续航会受气温、空调和路况影响。您平时每天大约开多少公里？我们可以按您的路线一起看看。','销售场景应答手册 08'],
[109,1,'常见问题','个人客户提车需要准备哪些资料？','通用','2.0',2691,'提车资料 提车材料 提车证件 携带什么 带什么 准备什么 交车资料 交付资料 到店准备','提醒本人提车的客户准备有效身份证件、订单确认信息和交付通知。委托提车或单位订单需提前联系交付专员确认。','预约前｜确认本人到场、委托到场或单位订单，分别发送对应清单。|本人到场｜提醒带好有效身份证件，手机中保留订单和预约通知。|特殊情况｜代办、异地或单位订单先核实门店要求，不套用个人清单。','如果您本人到店，请带好有效身份证件，保留订单信息和预约通知。委托他人或单位提车请提前联系我核对资料。','交付预约指引 第 2 节'],
[110,2,'服务指引','App 远程控车无响应处理流程','通用','2.1',2490,'远程控车 远程控制 离线 车辆离线 控车失败 app无响应 网络异常 无法控车 远程空调','先查看 App 当前账号、选中车辆与状态刷新时间，确认网络和服务状态。仍无法获取最新状态时登记工单。','确认范围｜了解是所有车辆状态不更新，还是某项远程功能没有响应。|核对状态｜在本人 App 核对车辆、网络提示和最近更新时间，不索取登录凭据。|转交服务｜记录出现时间、设备系统版本和脱敏报错信息，提交数字服务工单。','您可以先核对 App 中选中的车辆与最近更新时间。如果状态仍未刷新，我会帮您登记跟进。','数字服务故障指引 APP-03'],
[111,3,'流程 SOP','一线知识纠错与总部发布规范','通用','1.6',752,'内容纠错 发布流程 反馈工单 知识审核 运营管理 知识更新','一线从原文提交纠错，总部认领并核实依据。修订内容经复核发布后，原反馈人收到处理结果。','受理｜将反馈关联到具体文章和版本，记录复现条件。|复核｜验证来源、车型年款、适用地区、生效时间和客户话术。|发布｜复查检索与问答结果，更新关联任务，通知反馈人。','','总部知识运营手册 01'],
[112,0,'产品手册','小米 YU7 空间体验与三款配置对比','YU7','1.2',1519,'YU7 SUV 空间 前备箱 版本 续航 配置 家庭选车','YU7 是纯电 SUV。按 2025 年上市资料，标准版、Pro、Max 的最高 CLTC 续航依次为 835、770、760 km。其他版本须单独核实。','体验装载｜官网列出 141 L 电动前备箱，可结合家庭常用物品体验。|对比驱动｜该批次标准版为后驱，Pro 与 Max 为四驱。|核对范围｜展示对比时说明轮胎、轮毂会影响结果，GT 或后续配置不套用此表。','如果经常全家出行，可以带常用行李，实际体验 YU7 前备箱和后排空间，再根据日常路线比较版本。','小米 YU7 官网与 2025 年上市资料'],
[113,0,'产品手册','SU7 Ultra 续航为什么要先确认轮胎与尾翼？','SU7 Ultra','1.0',1201,'Ultra 三电机 尾翼 轮胎 续航 配置','SU7 Ultra 使用三电机四驱。按 2025 年发布口径，轮胎和碳纤维尾翼选装组合会影响标称续航。','长续航轮胎｜不选装碳纤维尾翼时为 CLTC 630 km，选装时为 600 km。|高性能轮胎｜不选装碳纤维尾翼时为 CLTC 555 km，选装时为 520 km。|核对订单｜先确认具体选装组合和适用批次，不能以最高值代替客户车辆的标称值。','请先核对订单中的轮胎和碳纤维尾翼选装情况，我会按对应的组合说明标称续航。','SU7 Ultra 官网与 2025 年 3 月公开答疑'],
[114,1,'流程 SOP','交付延期沟通与改约操作规范','通用','1.2',938,'延期 交付时间 改约 推迟 预约更改','先核对交付订单最新状态，再与客户确认备选时段。未锁定新时段前保留原预约，不承诺未确认日期。','查询｜查看排期变更原因和预计更新时间。|沟通｜说明已确认事实和下次回复时间，记录客户偏好。|改约｜客户同意后更新预约并核实通知送达。','我先帮您核对最新进度，确认有合适时段后再和您一起改约。','交付异常处理 04'],
[115,2,'常见问题','首次保养如何预约？','通用','1.0',1600,'保养 首保 保养周期 服务预约 保养预约 售后预约','请在小米汽车 App 或官方服务渠道核对当前车辆的保养计划，选择门店、项目和时间，提交后查看预约结果。','确认车辆｜以当前车辆专属保养计划为准。|选择门店｜对照可约时段和项目明细。|确认结果｜在服务订单中核对接待信息，变更时提前改约。','我们先按这台车的实际保养计划核对，再一起确认可预约的服务时段。','客户服务手册 5.3'],
[116,3,'流程 SOP','门店晨会与新品信息传达规范','通用','1.1',625,'晨会 培训 新品 传达','晨会由店长同步最新发布、组织场景演练并收集未解决的问题。','会前｜筛选当日更新和高频问题，准备角色分工。|会中｜用一条真实脱敏问题演练查证与答复。|会后｜将疑问登记为反馈并指定跟进人。','','门店运营手册 02'],
[117,0,'销售话术','小米汽车预约试驾与到店接待','通用','1.0',621,'试驾 预约试驾 试驾流程 周末试驾 试乘 门店查询','小米汽车官网和小米汽车 App 提供预约试驾入口。确认意向车型、城市和到店时段后，以实际预约结果为准。','了解需求｜记录最关心的配置和体验项目，不在知识库记录真实手机号。|查找门店｜从官方门店查询或试驾入口核实时段，确认具体试驾车型。|体验反馈｜记录待核实事项，交给接待同事跟进。','可以在小米汽车官网或 App 预约试驾，您更想体验哪款车、哪个时段？','小米汽车官网 · 预约试驾入口'],
[118,2,'服务指引','车机蓝牙音频连接异常怎么办？','通用','1.0',708,'蓝牙连接 蓝牙音乐 音频无声 蓝牙断开','请在车辆停稳后核对手机与车机当前选择的音频设备，确认媒体输出来源。仍异常时记录版本并转服务专员。','记录现象｜区分未连接和已连接无声音。|核对来源｜查看手机输出设备和车机媒体来源是否一致。|持续异常｜收集手机系统版本和车机版本，转服务专员跟进。','请在停车后查看手机和车机当前选中的音频设备。仍无法播放的话，我可以为您登记排查。','座舱支持 BT-09'],
[119,0,'产品手册','第一代 SU7 车型参数与历史车辆咨询','第一代 SU7','1.0',907,'老款 初代 第一代 SU7 配置 续航 2024','第一代 SU7 标准版、Pro、Max 的原始配置表列示 CLTC 续航分别为 700、830、800 km。请勿套用至新一代 SU7。','确认代际｜询问第一代还是新一代，不能仅凭提车日期推断。|核实版本｜再确认标准版、Pro 或 Max，以及对应的选装项目。|历史依据｜打开第一代参数表查看适用范围，客户实车以对应交付资料为准。','第一代和新一代的参数不同，先一起确认您的车辆版本，再看对应配置表。','小米汽车 · 第一代 SU7 参数表第 1–2 页'],
[120,1,'常见问题','澎湃智能座舱与手机互联体验要点','通用','1.0',708,'超级小爱 人车家 互联 手机互联 米家 澎湃 OS 小米手机 苹果 iPhone CarPlay','先确认车型、手机平台和系统版本，再区分手机互联、语音操作和米家设备联动。不同功能的支持条件可能不同。','先问需求｜确认客户需要跨设备应用、语音控制还是车家联动。|查适用说明｜查看官网智能座舱说明及实车支持列表，不能把某款手机的功能推广至全部设备。|本人演示｜使用客户本人确认的账号和设备，仅演示已支持的项目。','您常用哪款手机？我们可以按您的设备和当前系统版本一起确认支持的互联功能。','小米汽车 · 智能座舱'],
[121,3,'流程 SOP','产品变更如何转为门店必修课？','通用','1.0',420,'培训 必修课 新人 复训 课程 学习 考试','将课程绑定到具体知识版本。重要变更先审核知识，再核对题目、答案与适用岗位，重新指派学习。','设计问题｜采用一线常见错误作为干扰项，明确正确处理依据。|核对版本｜源文修订后暂停旧题，复核再下发。|跟踪结果｜查看首次通过与错题，必要时转为内容纠错。','','培训运营样例'],
[122,2,'服务指引','辅助驾驶功能咨询的答复边界','通用','1.0',850,'辅助驾驶 自动驾驶 驾驶辅助 HAD XLA 智驾','辅助驾驶无法替代驾驶员。不同车型和版本的功能范围以对应用户手册与官方通知为准，不对未确认的能力或时间作承诺。','确认适用｜记录车型代际、配置和软件版本。|查看正式说明｜使用对应车辆说明与官方发布内容，不将展示视频当作适用依据。|疑问升级｜涉及具体车辆异常或安全问题，转专业团队处理。','辅助驾驶不能替代驾驶员。我们可以一起查阅对应车辆的官方说明，核对支持范围和限制。','小米汽车 · 辅助驾驶适用说明']
]

// 种子增强映射：二级目录、粒度、多选岗位、多选车型、关联 KP、独立合规红线、零复制城市/岗位贴士
const SEED_ENRICH={
 101:{tpl:'manual',folder:'prod-su7',granularity:'material',positions:['零售顾问','试驾专员','DCC专员','门店店长'],kps:['KP-P01'],redline:'严禁直接承诺“实际能跑902公里”；严禁不问代际就拿新一代数据答复老款车主。',tplData:{batch:'2026 年 3 月上市公开口径（新一代 SU7）',highlights:'19 英寸钻石轮毂长续航胎条件下，标准版 / Pro / Max CLTC 续航分别为 720 / 902 / 835 km；换装其他轮毂需单查配置表。'},regionNotes:{上海:'上海冬季湿冷，建议结合高架通勤场景对比能耗。',北京:'北京冬季低温明显，先询问是否有地库充电条件。'}},
 102:{tpl:'sop',folder:'deliv-pdi',granularity:'material',positions:['交付专员','门店店长'],kps:['KP-D01'],redline:'发现随车附件缺失或漆面异议时，严禁口头承诺“先签收后补发”，必须暂停签收并登记异常。',tplData:{prereq:'核对预约时段、订单配置明细、车主有效身份证件与装箱清单。',verify:'六大环节全部勾选无异议、车主本人完成 App 授权激活、异常项全部闭环后电子签收。',exception:'若随车附件缺失或外观异议，立即勾选异常阻断签收，录入责任人与复核时限，必要时转服务工单。'},roleNotes:{'门店店长':'每日班后抽查异常阻断单闭环情况。'}},
 103:{tpl:'trouble',folder:'after-diag',granularity:'standard',type:'服务指引',positions:['服务顾问','客服专员','技术专员'],kps:['KP-A01'],redline:'严禁凭社交平台截图或个人推测向客户承诺具体 OTA 推送日期。',tplData:{symptom:'客户反馈“车友群里别人都收到新版本 OTA 了，为什么我的车还没推送？”',env:'全系车型 · 需核对车系代际、具体配置与当前车机软件版本号',cause:'OTA 采用分批灰度推送策略，且部分功能仅适用特定硬件配置或代际批次。',workaround:'先在车机「系统更新」页核查是否有待安装任务，并对照官方发布说明确认是否在适用范围。',escalation:'若确认已超推送周期且车机更新页报错，采集车系、当前车机版本与脱敏报错截图转数字服务专员（不收集完整车架号）。'}},
 104:{tpl:'policy',folder:'sales-fin',granularity:'standard',type:'政策通知',positions:['零售顾问','DCC专员','交付专员','门店店长'],kps:['KP-S01'],redline:'严禁在未核对订单实时条款前承诺权益叠加、退订金额或改配资格。',tplData:{eligibility:'须同时核对下订时间、锁单时间、交付时间、上牌城市与订单主体（个人/企业）。',exceptions:'部分限时选装权益与地方置换补贴存在窗口期或名额互斥，改配可能导致原权益失效。',enforcement:'所有权益口径以该笔订单系统实时展示条款为准；禁止销售顾问口头追加额外承诺。'},regionNotes:{上海:'上海地补需核验沪牌额度与购车发票日期是否在当期窗口内。',西安:'西安置换补贴需核对旧车过户与新车开票先后顺序，以市商务局实时额度为准。',杭州:'杭州区补名额动态释放，切勿口头保证100%申领成功。'}},
 105:{tpl:'policy',folder:'ops-store',granularity:'standard',positions:['门店店长','服务顾问','零售顾问'],kps:['KP-O01'],internalOnly:true,redline:'严禁在外部公共群登记客户手机号、车架号等个人敏感信息。',tplData:{eligibility:'全国授权门店，活动周期截至 2026-12-31，客户自愿预约参与。',exceptions:'不在活动名录内的延保或付费维修项目不纳入本次关怀免费范畴。',enforcement:'门店运营负责人活动结束后 3 个工作日内汇总脱敏反馈报总部运营组。'}},
 106:{tpl:'sop',folder:'deliv-key',granularity:'standard',positions:['交付专员','服务顾问','客服专员'],kps:['KP-D02'],redline:'严禁工作人员代收客户短信验证码或替客户输入账号密码。',tplData:{prereq:'车主本人携带手机、有效身份证件，确认已安装最新版小米汽车 App 并区分蓝牙钥匙与 NFC 卡片。',verify:'车主本人操作完成登录与钥匙授权，现场实测解锁/闭锁正常可用。',exception:'若提示账号归属异常或绑定失败，立即暂停交接并转交付数字服务专员核实。'}},
 107:{tpl:'sop',folder:'deliv-chg',granularity:'standard',positions:['交付专员','服务顾问','零售顾问'],kps:['KP-D02'],tplData:{prereq:'车主完成车辆下订/交付绑定，准备小区物业车位证明与电力报装材料。',verify:'App 家充服务页状态推进至安装完工验收并测试充电正常。',exception:'超约定时间无勘察更新时，记录家充工单号转交对应区域服务商督办。'},regionNotes:{上海:'老旧小区电力扩容需提前对接物业与国网审批，预留充足勘察周期。'}},
 108:{tpl:'script',folder:'sales-comp',granularity:'qa',type:'销售话术',positions:['零售顾问','试驾专员','DCC专员'],kps:['KP-P01'],redline:'严禁承诺固定冬季续航折扣比例（如“冬天只打8折”）。',tplData:{objection:'“听说电车一到冬天续航就腰斩，你们这车冬天到底能跑多远？”',strategy:'先共情并追问三要素：日均通勤距离、夜间停放环境（地库/露天）、家充/补能便利度；再解释标称值与低温能耗规律。',nextAction:'邀请客户按接近日常通勤的路况预约试驾，并展示冬季预热/热泵使用小贴士。'}},
 109:{tpl:'qa',folder:'deliv-pdi',granularity:'qa',type:'高频 QA',positions:['交付专员','DCC专员','客服专员'],kps:['KP-D01'],customerType:'个人本人',redline:'委托提车与单位提车严禁直接套用个人清单。',tplData:{condition:'仅适用于「个人客户本人到店提车」；委托代办、异地或单位企业订单须提前联系交付专员核对专项清单。'}},
 110:{tpl:'trouble',folder:'after-diag',granularity:'standard',positions:['服务顾问','客服专员','技术专员'],kps:['KP-A01'],redline:'严禁索取车主账号密码进行远程登录测试。',tplData:{symptom:'车主打开小米汽车 App 远程开空调/解闭锁无响应，车辆状态停留在几小时前未刷新。',env:'小米汽车 App（iOS / Android）+ 车端 T-Box 联网环境',cause:'常见于地下车库弱网、车辆深度休眠唤醒延迟或 App 选中了错误车辆/账号。',workaround:'让车主在本人手机核对当前选中车辆、切换 4G/5G 网络并下拉刷新状态，确认车辆不在无信号盲区。',escalation:'仍无响应时，记录首次出现时间、手机系统与 App 版本、脱敏报错提示，提报数字服务工单（APP-03）。'}},
 111:{tpl:'sop',folder:'ops-gov',granularity:'standard',positions:['门店店长'],kps:['KP-O01'],internalOnly:true,nextReviewAt:'2026-12-01',tplData:{prereq:'一线在原文页提交脱敏纠错工单，关联对应 KB 编号与版本号。',verify:'新版审核发布后回放原问题校验搜索首条、AI 引用与关联课程状态，并通知原反馈人。',exception:'涉及安全或合规重大偏差时，立即执行「紧急熔断下架」止损。'}},
 112:{tpl:'manual',folder:'prod-yu7',granularity:'material',positions:['零售顾问','试驾专员','DCC专员'],kps:['KP-P02'],redline:'严禁将 YU7 标准版/Pro/Max 续航口径混套至未发布的 GT 或其他选装版本。',tplData:{batch:'2025 年 6 月上市资料（YU7 纯电 SUV）',highlights:'标准版（后驱）835 km / Pro（四驱）770 km / Max（四驱）760 km；配备 141 L 电动前备箱。'}},
 113:{tpl:'manual',folder:'prod-ultra',granularity:'material',positions:['零售顾问','试驾专员'],kps:['KP-P02'],redline:'严禁仅报 630 km 最高标称值而不核对客户的轮胎与碳纤维尾翼选装。',tplData:{batch:'2025 年 3 月公开答疑口径（SU7 Ultra）',highlights:'长续航胎（无尾翼 630 km / 选碳翼 600 km）；高性能胎（无尾翼 555 km / 选碳翼 520 km）。'}},
 114:{tpl:'sop',folder:'deliv-exc',granularity:'standard',positions:['交付专员','客服专员','门店店长'],kps:['KP-D01'],redline:'未在系统中锁定新时段前，严禁提前取消原预约或口头承诺未确认的交车日期。',tplData:{prereq:'先在交付系统查询排期变动真实原因与预计更新时间。',verify:'客户书面/系统确认新时段且收到改约通知短信。',exception:'客户情绪激动或连续两次延期，立即升级交付主管与客服协同跟进。'}},
 115:{tpl:'qa',folder:'after-maint',granularity:'qa',type:'高频 QA',positions:['服务顾问','客服专员'],kps:['KP-A02'],tplData:{condition:'保养周期与项目以小米汽车 App 内该台车的专属保养计划为准，不同里程/年限略有差异。'}},
 116:{tpl:'sop',folder:'ops-store',granularity:'standard',positions:['门店店长'],kps:['KP-O01'],internalOnly:true,tplData:{prereq:'晨会前筛选近 24 小时新发布知识、待签必签红线与高频错题。',verify:'完成 1 道匿名举手情景题 + 60 秒两人对练，未解疑问已登记入盲区工单。',exception:'严禁把晨会变成点名考核，重在真实口语演练。'}},
 117:{tpl:'script',folder:'sales-td',granularity:'qa',positions:['零售顾问','试驾专员','DCC专员'],kps:['KP-T01'],redline:'试驾前必须核验驾照原件、驾龄及安全协议；严禁在知识库或微信群留存客户真实手机号。',tplData:{objection:'“周末想带家人过来试驾，怎么预约？能直接开你们最顶配吗？”',strategy:'先确认意向车型、所在城市、预计到店时段及重点想体验的项目（空间/操控/座舱），再核对门店实车排期。',nextAction:'引导通过小米汽车官网或 App 提交试驾预约，提醒携带有效驾驶证原件。'}},
 118:{tpl:'trouble',folder:'after-diag',granularity:'standard',type:'服务指引',positions:['服务顾问','客服专员'],kps:['KP-A01'],tplData:{symptom:'手机蓝牙已连接车机，但播放音乐或导航没有声音。',env:'全系车机蓝牙媒体通道 + iOS / Android 手机',cause:'手机端音频输出设备未选中车机，或车机当前媒体源停留在其他通道/静音状态。',workaround:'车辆停稳后，分别核对手机输出源与车机媒体来源是否一致，必要时取消配对重连。',escalation:'若重连后仍无声，记录手机机型、系统版本与车机版本号转服务专员排查（BT-09）。'}},
 119:{tpl:'manual',folder:'prod-su7',granularity:'material',positions:['零售顾问','服务顾问','客服专员'],kps:['KP-P01'],redline:'严禁将第一代 SU7（700/830/800 km）与新一代 SU7 参数混用。',tplData:{batch:'2024 年 3 月首发参数表（第一代 SU7 历史车辆口径）',highlights:'标准版 700 km / Pro 830 km / Max 800 km；仅用于老款/第一代车辆核对，禁止套用新款。'}},
 120:{tpl:'qa',folder:'prod-cabin',granularity:'qa',type:'高频 QA',positions:['交付专员','零售顾问','试驾专员','服务顾问'],kps:['KP-A01'],tplData:{condition:'不同品牌手机（小米澎湃 OS / iPhone CarPlay 等）支持的互联与车家联动功能不同，须按设备实测列表确认。'}},
 121:{tpl:'sop',folder:'ops-gov',granularity:'standard',positions:['门店店长'],kps:['KP-O01'],internalOnly:true,tplData:{prereq:'先完成源知识修订审核发布并确认关联知识点 (KP)。',verify:'核对受影响题干、选项与解析后下发复训，历史学员成绩完整留档。',exception:'源知识熔断下架时，关联旧课自动退出学员任务队列。'}},
 122:{tpl:'policy',folder:'prod-adas',granularity:'standard',type:'合规红线',positions:ALL_POS_NAMES,kps:['KP-T01','KP-A01'],redline:'严禁使用“自动驾驶”“脱手脱眼”“零接管”等违规宣传词；必须明确辅助驾驶无法替代驾驶员。',tplData:{eligibility:'全渠道所有面向客户的销售、试驾、交付、客服及新媒体宣传场景均须强制遵守。',exceptions:'无任何例外豁免；展示视频或内部测试内容不得当作实车功能承诺依据。',enforcement:'全员定向必签红线，抽检发现违规宣传直接按门店合规红线处理。'}}
}

// 额外融合演示种子：微知识 QA、试驾合规红线、备件 KCS 排查、已过期政策
const EXTRA_DOCS=[
 {id:126,d:0,tpl:'qa',folder:'prod-su7',granularity:'qa',type:'高频 QA',title:'新一代 SU7 选装 20 英寸轮毂后，续航还能按 902 km 说吗？',m:'新一代 SU7',cars:['新一代 SU7'],positions:['零售顾问','DCC专员','试驾专员'],kps:['KP-P01'],v:'1.0',hits:640,tags:'20寸轮毂 选装轮毂 续航变化 902 选配',answer:'不能。902 km 对应 19 英寸钻石轮毂长续航胎口径；更换 20 英寸轮毂或高性能胎后标称续航会发生变化，须打开对应配置表核对后再回复。',steps:[],say:'902 km 是 19 英寸长续航胎条件下的 CLTC 标称值，选装 20 英寸轮毂后参数不同，我马上按您选的轮毂帮您核对对应口径。',redline:'严禁对选装大尺寸轮毂的客户沿用 902 km 标称值。',tplData:{condition:'适用于新一代 SU7 选装 20 英寸轮毂或高性能轮胎组合的咨询场景；标准 19 寸长续航胎见 KB-101。'},ref:'新一代 SU7 配置选装口径 · QA-01',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'产品营销部',srcType:'一线盲区沉淀',customerType:'通用',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:127,d:0,tpl:'policy',folder:'sales-td',granularity:'standard',type:'合规红线',title:'门店试驾安全核验与路线应急红线',m:'通用',cars:['全车系'],positions:['试驾专员','零售顾问','门店店长'],kps:['KP-T01'],v:'1.2',hits:1120,tags:'试驾安全 试驾红线 驾照核验 试驾剐蹭 试驾路线 紧急制动',answer:'试驾发车前必须“三核一签”：核验驾照原件、核验驾龄达标、核验无饮酒/不适状态，并完成电子试驾协议签署。全程按报备路线行驶，禁止演示高风险极限加速与脱手测试。',steps:['发车核验｜核对驾驶证原件与有效期，不接受照片替代。','车内交代｜系好安全带、说明辅助驾驶边界与制动踏板脚感。','应急处置｜遇剐蹭或异常立即靠边双闪，保障人身安全并上报店长，严禁私了隐瞒。'],say:'为了保障您的试驾安全，出发前我们先核验驾照原件并签署试驾协议，接下来我会沿安全体验路线为您讲解车辆性能。',redline:'严禁无协议/无原件发车；严禁试驾途中诱导客户脱手体验辅助驾驶；严禁在公共道路测试极限百公里加速。',tplData:{eligibility:'所有到店试乘试驾客户（含试驾专员带教与销售陪同试驾）。',exceptions:'仅持手机驾照照片、实习期或疑似饮酒者严禁作为主驾试驾，可安排静态体验或专员代驾试乘。',enforcement:'门店店长每周抽查 3 份试驾协议与行车记录；违规发车一票否决绩效。'},ref:'门店试驾安全管理规范 v1.2',area:'全国',end:'',date:'2026-12-13',reviewCycle:90,nextReviewAt:'2027-03-13',owner:'产品营销部',srcType:'总部直发',customerType:'通用',regionNotes:{北京:'冬季桥面易结冰，试驾路线避开背阴坡道。',成都:'雨天湿滑路面切勿开启运动+模式演示。'},roleNotes:{'门店店长':'每周抽查 3 份试驾协议归档与行车记录抽检。'},past:[],down:0},
 {id:128,d:2,tpl:'trouble',folder:'after-parts',granularity:'standard',type:'服务指引',title:'备件加急调拨超期时，服务与备件如何协同安抚？',m:'通用',cars:['全车系'],positions:['备件专员','服务顾问','客服专员'],kps:['KP-B01'],v:'1.1',hits:530,tags:'备件调拨 缺件 加急备件 三包 索赔 代步车 到货时间',answer:'备件专员在 DMS 确认在途物流与区域中心库 ETA 后，提前 24 小时同步服务顾问；由服务顾问按最新节点向客户说明，并按三包与门店标准评估代步关怀方案。',steps:['查库定位｜备件专员核对中心库库存与干线预计到货时段。','同步预警｜预计延误超 24 小时，立即在工单标注风险并通知服务顾问。','客户沟通｜告知已确认物流节点与下次同步时间，不虚报到货日期。'],say:'您的配件已申请加急调拨，目前正在从区域中心库发出。我已为您盯紧物流节点，明天下午 15:00 前无论是否到店都会主动向您同步最新进度。',redline:'严禁在无物流单号支撑下承诺“明天一定到货”；涉及三包时长临近节点必须提前上报服务经理。',tplData:{symptom:'维修等待配件超过原预计到货日，客户催促提车或质疑维修时长。',env:'DMS 备件调拨系统 + 区域中心库干线物流',cause:'热销件区域中心库阶段性缺货或干线物流受天气影响延迟。',workaround:'提前 24 小时同步真实在途节点，并按门店关怀标准评估是否提供代步车/出行补贴。',escalation:'单件延误超 72 小时或临近三包法定天数节点，立即升级区域备件经理与服务总监协同跨区调拨。'},ref:'售后备件调拨与三包协同指引 B-04',area:'全国',end:'',date:'2026-12-12',reviewCycle:90,nextReviewAt:'2027-03-12',owner:'服务支持部',srcType:'总部直发',customerType:'通用',regionNotes:{},roleNotes:{'备件专员':'每日 11:00 与 17:00 更新紧缺件在途表。'},past:[],down:0},
 {id:129,d:0,tpl:'policy',folder:'sales-fin',granularity:'standard',type:'政策通知',title:'【已过期】10 月限时 3 年 0 息金融贴息方案',m:'新一代 SU7',cars:['新一代 SU7'],positions:['零售顾问','DCC专员','门店店长'],kps:['KP-S01'],v:'1.0',hits:1890,tags:'10月免息 3年0息 免息 金融贴息 金融方案 0息 低息',answer:'该 10 月限时 3 年 0 息活动已于 2026-10-31 结束，当前不得再向客户承诺或引用此金融方案，请以当月最新订单金融页为准。',steps:[],say:'',redline:'本方案已失效！严禁以“10月3年0息还能申请”为由诱导客户下订。',tplData:{eligibility:'原限 2026-10-01 至 2026-10-31 期间完成锁单的订单。',exceptions:'逾期锁单或改配导致重新锁单的订单均不适用。',enforcement:'搜索命中自动弹出红色禁言拦截条。'},ref:'营销金融政策 2026-10（已失效）',area:'全国',end:'2026-10-31',date:'2026-10-01',reviewCycle:30,nextReviewAt:'2026-10-31',owner:'产品营销部',srcType:'政策同步',customerType:'通用',internalOnly:true,regionNotes:{},roleNotes:{},past:[],down:6}
]

/* ========== 3. 初始化统一融合数据库 ========== */
// 培训类型默认值（配置中心维护）：类型决定默认目标指标、对照方式与观察周期
const TRAIN_TYPES=['新品训','专题训','新人训','进阶训','入店辅导']
const TRAIN_SUBS={'专题训':['强竞品','政策类','技能类·约试驾','技能类·探需','短板类']}
const TYPE_DEF={
 '新品训':{main:'考试通过率',aux:['试驾→锁单率'],rel:'E',cycle:21},
 '强竞品':{main:'关键词开口率',aux:['试驾→锁单率'],rel:'A',cycle:21},
 '政策类':{main:'关键词开口率',aux:['禁说词出现率'],rel:'A',cycle:10},
 '技能类·约试驾':{main:'邀约→试驾转化',aux:['关键词开口率'],rel:'A',cycle:21},
 '技能类·探需':{main:'行为出现率',aux:['试驾→锁单率'],rel:'A',cycle:21},
 '短板类':{main:'行为出现率',aux:['邀约→试驾转化'],rel:'A',cycle:21},
 '新人训':{main:'新人首月开单率',aux:['考试通过率'],rel:'B',cycle:30},
 '进阶训':{main:'行为出现率',aux:['考试通过率'],rel:'B',cycle:30},
 '入店辅导':{main:'试驾→锁单率',aux:['行为出现率'],rel:'F',cycle:14}
}
const REL_METHOD={
 A:{n:'分批推广',trust:'高',why:'对照组同期无其他培训，按门店随机分批'},
 B:{n:'报名满员候补',trust:'高',why:'候补人员与受训者同样积极，消除自选偏差'},
 C:{n:'灰度城市',trust:'中',why:'匹配培训前 8–12 周最像的城市作对照'},
 D:{n:'前后对比',trust:'中',why:'同一批人的同类内容作参照'},
 E:{n:'新人 / 上款同期',trust:'中',why:'同入职天数或同类型上一款，避开月份影响'},
 F:{n:'入店辅导小样本',trust:'低',why:'样本太小，仅供参考'},
 G:{n:'只能前后对比',trust:'低',why:'不得作为“培训有效”的结论依据'}
}
const PROJ_FLOW=['未生效','已生效','观察期','评估中','已结项','已下线']
const NODE_KINDS=[
 {k:'learn',name:'学习',subs:['无','学堂内容','清河大学课程']},
 {k:'practice',name:'练习',subs:['无','有作业']},
 {k:'exam',name:'考试',subs:['无','有考试']},
 {k:'check',name:'检核',subs:['无','有检核']},
 {k:'signup',name:'报名任务',subs:['无','清河大学报名','线下班次培训']},
 {k:'drill',name:'情景演练',subs:['无','有情景演练']}
]

function initial(){
 const docs=seeds.map(([id,d,type,title,m,v,hits,tags,answer,steps,say,ref,end='',area='全国'],i)=>{
  const e=SEED_ENRICH[id]||{}
  const dt=new Date(Date.UTC(2026,11,14-i)).toISOString().slice(0,10)
  const tplId=e.tpl||inferTpl({type,granularity:e.granularity})
  const tplDef=TEMPLATES[tplId]||TEMPLATES.manual
  const reviewCycle=e.reviewCycle||tplDef.reviewCycle||90
  return {
   id,d,tpl:tplId,
   folder:e.folder||(['prod-su7','deliv-pdi','after-diag','ops-store'][d]),
   granularity:e.granularity||tplDef.granularity,
   type:e.type||type,
   title,m,
   cars:e.cars||(m=='通用'?['全车系']:[m]),
   positions:e.positions||POSITIONS.filter(p=>p.dept==d||p.k=='manager').map(p=>p.name),
   kps:e.kps||[],
   v,hits,tags,answer,steps:steps.split('|'),say,
   redline:e.redline||'',
   tplData:e.tplData||{},
   reviewCycle,
   nextReviewAt:e.nextReviewAt||calcNextReview(dt,reviewCycle),
   ref,end,area,
   customerType:e.customerType||'通用',
   srcType:e.srcType||'总部直发',
   internalOnly:!!e.internalOnly,
   regionNotes:e.regionNotes||{},
   roleNotes:e.roleNotes||{},
   date:dt,
   owner:teams[d],past:[],down:0,recalled:false,recallReason:''
  }
 })
 docs.push(...structuredClone(EXTRA_DOCS))
 const first=docs[0]
 first.past.push({...first,v:'2.0',past:[],date:'2026-11-12',answer:'新一代 SU7 提供标准、Pro、Max 三个版本，需核对轮胎。',note:'初版产品定位'})

 const review=[
  {...docs[5],v:'2.4',status:'待审核',note:'补充开通前的账号核对要求与合规红线',answer:'由车主本人核实车辆所属账号，确认手机型号、系统版本和钥匙类型，再按对应版本的小米汽车 App 提示完成授权。员工不代收验证码。',date:'2026-12-13'},
  {...docs[7],v:'1.4',status:'待审核',note:'增加室外停车场景与追问话术',answer:'询问日常里程、是否露天停放和补能条件，再解释低温影响。不能承诺固定里程。',date:'2026-12-12'},
  {...docs[13],v:'1.3',status:'草稿',note:'补充客户确认节点',date:'2026-12-11'}
 ]
 const tickets=[
  {id:1,doc:109,v:'2.0',kind:'内容缺失',msg:'单位提车需要哪些补充资料？希望增加独立清单。',by:'杭州滨江店 · 交付专员',pos:'交付专员',region:'杭州',hits:4,state:'待受理',date:'2026-12-13'},
  {id:2,doc:103,v:'1.2',kind:'内容纠错',msg:'希望补充说明如何区分发布公告与实车已推送。',by:'上海静安店 · 服务顾问',pos:'服务顾问',region:'上海',hits:3,state:'处理中',date:'2026-12-12'},
  {id:3,doc:0,v:'',kind:'搜问盲区',msg:'客户问 YU7 后排放倒尺寸能不能放露营床垫？目前搜不到具体口径。',by:'成都太古里店 · 零售顾问',pos:'零售顾问',region:'成都',hits:7,state:'待受理',date:'2026-12-14'}
 ]

 // 知识点体系（KP：知识 ↔ 课程/题库/演练的聚合枢纽）
 const kps=[
  {id:'KP-P01',name:'SU7 代际识别与续航选装口径',domain:'产品与车型',cars:['新一代 SU7','第一代 SU7'],positions:['零售顾问','试驾专员','DCC专员'],owner:'产品营销部',passScore:80},
  {id:'KP-P02',name:'YU7 空间配置与 SU7 Ultra 选装口径',domain:'产品与车型',cars:['YU7','SU7 Ultra'],positions:['零售顾问','试驾专员'],owner:'产品营销部',passScore:80},
  {id:'KP-S01',name:'锁单权益、金融贴息与地补合规边界',domain:'销售与商政',cars:['全车系'],positions:['零售顾问','DCC专员','交付专员'],owner:'产品营销部',passScore:85},
  {id:'KP-T01',name:'试驾安全核验与辅助驾驶答复红线',domain:'销售与商政',cars:['全车系'],positions:['试驾专员','零售顾问','服务顾问'],owner:'产品营销部',passScore:90},
  {id:'KP-D01',name:'新车交付六步验车与异常处理阻断',domain:'交付与上牌',cars:['全车系'],positions:['交付专员','门店店长'],owner:'交付运营部',passScore:85},
  {id:'KP-D02',name:'App 数字钥匙开通与家充报装指引',domain:'交付与上牌',cars:['全车系'],positions:['交付专员','服务顾问','客服专员'],owner:'交付运营部',passScore:80},
  {id:'KP-A01',name:'OTA 推送、座舱互联与远程控车排查',domain:'售后与备件',cars:['全车系'],positions:['服务顾问','客服专员','技术专员'],owner:'服务支持部',passScore:80},
  {id:'KP-B01',name:'备件加急调拨与三包索赔协同',domain:'售后与备件',cars:['全车系'],positions:['备件专员','服务顾问'],owner:'服务支持部',passScore:80},
  {id:'KP-O01',name:'门店晨会带教与知识纠错治理',domain:'运营与合规',cars:['全车系'],positions:['门店店长'],owner:'总部运营部',passScore:80}
 ]

 // V6 课题池（发现问题 -> 评估采纳 -> 补库 / 转学习项目 -> 闭环）
 const topicsPool=[
  {id:'TP-01',title:'新一代 SU7 选装轮毂与两代续航混用纠偏专项',src:'录音质检 + 搜问高频',kp:'KP-P01',positions:['零售顾问','DCC专员'],metric:'续航口径一次答对率 68% → 92%',priority:'高',flow:'已采纳',projectId:'PRJ-01',note:'抽检发现 32% 新顾问直接把 902 km 套用到 20 寸轮毂或老款 Pro。',date:'2026-12-10'},
  {id:'TP-02',title:'试驾发车三核一签与辅助驾驶合规话术强化',src:'合规抽检预警',kp:'KP-T01',positions:['试驾专员','零售顾问'],metric:'试驾合规零红线违规',priority:'高',flow:'待评估',projectId:'',note:'发现个别门店试驾员口头使用“自动驾驶”简称，需通过必签+专项训双保险治理。',date:'2026-12-13'},
  {id:'TP-03',title:'YU7 家庭露营与装载实测问答补齐',src:'一线搜问盲区 (7次)',kp:'KP-P02',positions:['零售顾问','试驾专员'],metric:'盲区命中率提升至 90%',priority:'中',flow:'待评估',projectId:'',note:'一线高频咨询后排放倒尺寸与露营模式耗电，建议先补微知识 QA 并挂入 KP-P02。',date:'2026-12-14'},
  {id:'TP-04',title:'交付验车漏项导致返场',src:'交付异常单',kp:'KP-D01',positions:['交付专员'],metric:'一次验车无差错率 82% → 96%',priority:'高',flow:'已采纳',projectId:'PRJ-02',note:'漆面与随车附件异议占比 61%，集中在新人交付专员。',date:'2026-12-05'},
  {id:'TP-05',title:'交付延期沟通口径不统一',src:'客户投诉',kp:'KP-D01',positions:['交付专员','门店店长'],metric:'延期类投诉 8 起/月 → 3 起/月',priority:'中',flow:'待评估',projectId:'',note:'缺少“已确认事实 / 下次回复时间”的统一说法，建议做成话术卡。',date:'2026-12-09'},
  {id:'TP-06',title:'OTA 未推送被当成故障',src:'客服工单',kp:'KP-A01',positions:['服务顾问'],metric:'OTA 类无效工单占比 22% → 10%',priority:'中',flow:'已采纳',projectId:'PRJ-06',note:'一线分不清“已发布 / 待推送 / 不在范围”，需要三步排查图。',date:'2026-12-02'},
  {id:'TP-07',title:'家充安装进度反复被追问',src:'飞书群高频',kp:'KP-D02',positions:['交付专员','服务顾问'],metric:'追问工单下降 30%',priority:'低',flow:'待评估',projectId:'',note:'无统一查询路径话术，客户反复进线。',date:'2026-12-13'},
  {id:'TP-08',title:'备件加急到货承诺超期',src:'售后回访',kp:'KP-B01',positions:['备件专员'],metric:'到货承诺超期率 15% → 5%',priority:'中',flow:'已采纳',projectId:'PRJ-07',note:'未在系统锁定即口头承诺到货时间。',date:'2026-11-30'}
 ]

 // V7 定向必签通知与签收回执
 const signoffs=[
  {id:'SG-01',kbId:122,title:'【必签红线】辅助驾驶功能咨询答复边界（严禁“自动驾驶”表述）',positions:ALL_POS_NAMES,areas:['全国'],due:'2026-12-18',summary:'所有对外接待与试驾环节严禁使用“自动驾驶/脱手脱眼”表述，必须以对应车机与官方说明为准。',createdAt:'2026-12-12'},
  {id:'SG-02',kbId:104,title:'【月度商政必签】下订锁单与地方补贴核对规范（含沪/杭/西贴士）',positions:['零售顾问','DCC专员','交付专员','门店店长'],areas:['全国'],due:'2026-12-19',summary:'核对订单状态、时间节点与城市实时额度，未核实前不承诺权益叠加或100%申领。',createdAt:'2026-12-13'}
 ]
 const signLogs=[
  {signId:'SG-01',person:1,name:'林悦',pos:'交付专员',at:'2026-12-13'},
  {signId:'SG-01',person:2,name:'周航',pos:'服务顾问',at:'2026-12-13'},
  {signId:'SG-01',person:6,name:'宋晨',pos:'门店店长',at:'2026-12-12'},
  {signId:'SG-02',person:6,name:'宋晨',pos:'门店店长',at:'2026-12-13'}
 ]

 // V6/V7 学习项目全流程（培训类型/子类、报名制/指派制、对照方式、下发周期、6 态状态机）
 const projects=[
  {id:'PRJ-01',name:'新一代 SU7 口径对齐与异议攻防速通训',topicId:'TP-01',kps:['KP-P01','KP-S01'],positions:['零售顾问','DCC专员','试驾专员'],areas:['全国'],goal:{name:'展厅续航口径一次答对率',unit:'%',base:68,target:92,current:89,dir:'高'},modules:['微知识QA学习','KP场景测验','双轮接待陪练','线下门店晨会通关'],hasOffline:true,classPub:true,classes:['华东 1 班（上海静安）','华北 1 班（北京朝阳）'],approver:'门店店长',status:'进行中',due:'2026-12-22',trend:{before:[64,66,68,67],after:[74,81,86,89],control:[65,66,67,69]},conclusion:'',log:['2026-12-10 总部由课题 TP-01 立项发布','2026-12-11 发布分班并开放一线报名'],type:'新品训',sub:'',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'E',cycle:21,start:'2026-12-10'},
  {id:'PRJ-02',name:'新车交付零差错与异常阻断实操认证营',topicId:'TP-04',kps:['KP-D01','KP-D02'],positions:['交付专员','门店店长'],areas:['全国'],goal:{name:'交付验车一次无差错率',unit:'%',base:82,target:96,current:97,dir:'高'},modules:['标准SOP阅读','场景判断测验','交付模拟单实操','线下实车验车考核'],hasOffline:true,classPub:true,classes:['交付实操 1 班'],approver:'总部运营',status:'待结项',due:'2026-12-18',trend:{before:[80,81,82,82],after:[88,92,95,97],control:[81,82,81,83]},conclusion:'',log:['2026-12-05 总部发起交付认证营','2026-12-13 参训门店一次无差错率达 97%，已达标'],type:'新人训',sub:'',signup:'报名制',roster:'导入名单(MID)',quota:40,rel:'B',cycle:30,start:'2026-12-05'},
  {id:'PRJ-03',name:'试驾辅助驾驶红线复训（含录音回放）',topicId:'TP-03',kps:['KP-T01'],positions:['试驾专员','零售顾问'],areas:['全国'],goal:{name:'禁说词出现率',unit:'%',base:12,target:4,current:5,dir:'低'},modules:['红线口径重学','禁用词 3 题','录音回放复盘'],hasOffline:false,classPub:false,classes:[],approver:'总部运营',status:'已结项',due:'2026-12-05',trend:{before:[12,11,12,12],after:[9,7,6,5],control:[11,12,11,12]},conclusion:'结项：禁说词出现率 5%，达成目标，推广为试驾必修',log:['2026-11-20 由课题 TP-03 立项','2026-12-05 结项：禁说词出现率降至 5%'],type:'进阶训',sub:'',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'D',cycle:30,start:'2026-11-20'},
  {id:'PRJ-04',name:'11 月国地补叠加口径与红线专项',topicId:'TP-02',kps:['KP-S01'],positions:['零售顾问','DCC专员','交付专员','门店店长'],areas:['全国'],goal:{name:'地补口径关键词开口率',unit:'%',base:41,target:78,current:63,dir:'高'},modules:['国地补口径 1 页纸','口径判断 5 题','客户要“打包票”演练','晨会宣讲 1 次'],hasOffline:false,classPub:false,classes:[],approver:'门店店长',status:'进行中',due:'2026-12-20',trend:{before:[38,40,41,41],after:[52,58,61,63],control:[39,41,40,42]},conclusion:'',log:['2026-12-06 由课题 TP-02 立项','2026-12-11 下发至 14 家门店','2026-12-13 完成率 74%'],type:'专题训',sub:'政策类',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:10,start:'2026-12-06'},
  {id:'PRJ-05',name:'锁单权益与改配边界 · 促单合规',topicId:'',kps:['KP-S01'],positions:['零售顾问','DCC专员'],areas:['全国'],goal:{name:'权益边界行为出现率',unit:'%',base:52,target:80,current:71,dir:'高'},modules:['权益条款速读','改配影响判断作业','权益边界 6 题'],hasOffline:false,classPub:false,classes:[],approver:'门店店长',status:'进行中',due:'2026-12-28',trend:{before:[50,51,52,52],after:[60,66,69,71],control:[51,52,51,53]},conclusion:'',log:['2026-12-08 总部创建项目并下发','2026-12-13 完成 41%'],type:'专题训',sub:'技能类·探需',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:21,start:'2026-12-08'},
  {id:'PRJ-06',name:'OTA 与座舱排查 · 服务一线提速',topicId:'TP-06',kps:['KP-A01'],positions:['服务顾问','备件专员'],areas:['全国'],goal:{name:'首查即定位行为出现率',unit:'%',base:44,target:75,current:58,dir:'高'},modules:['OTA 排查路径','排查顺序 4 题','客户催推送演练'],hasOffline:false,classPub:false,classes:[],approver:'总部运营',status:'进行中',due:'2026-12-25',trend:{before:[42,43,44,44],after:[50,54,57,58],control:[43,44,43,45]},conclusion:'',log:['2026-12-02 总部创建项目','2026-12-13 完成 58%'],type:'专题训',sub:'短板类',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:21,start:'2026-12-02'},
  {id:'PRJ-07',name:'备件加急与三包索赔 · 承诺边界',topicId:'TP-08',kps:['KP-B01'],positions:['备件专员','服务顾问'],areas:['全国'],goal:{name:'到货承诺规范率',unit:'%',base:60,target:90,current:66,dir:'高'},modules:['调拨时效与三包','判定 3 题'],hasOffline:false,classPub:false,classes:[],approver:'总部运营',status:'进行中',due:'2026-12-24',trend:{before:[58,59,60,60],after:[62,64,65,66],control:[59,60,59,61]},conclusion:'',log:['2026-11-30 总部创建项目','2026-12-13 完成 52%'],type:'专题训',sub:'技能类·探需',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:21,start:'2026-11-30'},
  {id:'PRJ-08',name:'12 月新品交付体验统一（YU7 / Ultra）',topicId:'',kps:['KP-P02'],positions:['零售顾问','试驾专员'],areas:['全国'],goal:{name:'新品验收通过率',unit:'%',base:61,target:88,current:61,dir:'高'},modules:['清河大学报名','YU7 / Ultra 卖点速通','新品参数 10 题','线下班次实操'],hasOffline:true,classPub:false,classes:['新品 1 班（杭州）','新品 2 班（深圳）'],approver:'总部运营',status:'未生效',due:'2027-01-20',trend:{before:[60,61,61,61],after:[60,61,61,61],control:[61,61,60,61]},conclusion:'',log:['2026-12-12 项目创建，等待下发周期开始'],type:'新品训',sub:'',signup:'报名制',roster:'清河大学报名',quota:60,rel:'E',cycle:21,start:'2026-12-26'},
  {id:'PRJ-09',name:'新人第 1 周：展厅接待与三分钟讲车',topicId:'',kps:['KP-P01','KP-D01'],positions:['零售顾问'],areas:['全国'],goal:{name:'新人首月开单率',unit:'%',base:71,target:82,current:76,dir:'高'},modules:['展厅接待流程','线下班次：三分钟讲车','入门 20 题','带训师傅签字'],hasOffline:true,classPub:true,classes:['新人 23 期（西安）'],approver:'门店店长',status:'待结项',due:'2026-12-15',trend:{before:[69,70,71,71],after:[72,74,75,76],control:[70,71,70,72]},conclusion:'',log:['2026-11-15 新人 23 期开班','2026-12-13 进入评估中，首月开单率 76%'],type:'新人训',sub:'',signup:'指派制',roster:'导入名单(MID)',quota:0,rel:'B',cycle:30,start:'2026-11-15'},
  {id:'PRJ-10',name:'入店辅导：西安经开店转化率提升',topicId:'',kps:['KP-S01','KP-P01'],positions:['零售顾问','试驾专员','门店店长'],areas:['西安'],goal:{name:'试驾→锁单率',unit:'%',base:11.7,target:15,current:13.4,dir:'高'},modules:['驻店陪访 2 天','现场双人演练','复盘要点回看'],hasOffline:true,classPub:false,classes:['经开店驻店辅导'],approver:'区域老师',status:'进行中',due:'2026-12-14',trend:{before:[11.2,11.5,11.6,11.7],after:[12.1,12.7,13.1,13.4],control:[11.5,11.6,11.5,11.8]},conclusion:'',log:['2026-12-01 区域老师进店','2026-12-11 返场复盘，试驾→锁单率 13.4%'],type:'入店辅导',sub:'',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'F',cycle:14,start:'2026-12-01'}
 ]
 const enrollments=[
  {id:'EN-01',projId:'PRJ-01',person:0,name:'陈晓',pos:'零售顾问',city:'上海',status:'已通过',cls:'华东 1 班（上海静安）',signed:true,score:88,grad:true,at:'2026-12-11'},
  {id:'EN-02',projId:'PRJ-01',person:3,name:'顾宁',pos:'零售顾问',city:'北京',status:'待审批',cls:'',signed:false,score:null,grad:false,at:'2026-12-14'},
  {id:'EN-03',projId:'PRJ-01',person:7,name:'陆远',pos:'试驾专员',city:'上海',status:'已通过',cls:'华东 1 班（上海静安）',signed:false,score:null,grad:false,at:'2026-12-12'},
  {id:'EN-04',projId:'PRJ-02',person:1,name:'林悦',pos:'交付专员',city:'上海',status:'已通过',cls:'交付实操 1 班',signed:true,score:96,grad:true,at:'2026-12-08'}
 ]

 // V6 入店辅导记录（店长/区域督导执行）
 const storeCoaching=[
  {id:'SC-01',store:'上海静安体验店',by:'宋晨 · 门店店长',target:'陈晓（零售顾问）',kp:'KP-P01',date:'2026-12-13',obs:'能主动追问第一代/新一代及轮毂配置，但在客户追问冬季续航时停顿略久。',action:'安排用晨会 60 秒对练强化冬季续航话术卡（KB-108）。',status:'已跟进'},
  {id:'SC-02',store:'杭州滨江交付中心',by:'区域督导',target:'林悦（交付专员）',kp:'KP-D01',date:'2026-12-12',obs:'发现随车附件差异时果断暂停签收并登记异常单，流程规范。',action:'沉淀为大区优秀示范案例。',status:'优秀示范'}
 ]

 // V6 诊断测题库（按 KP 组织，支撑 5 分钟诊断测 + 就绪度 + 错题本）
 const diagQuestions=[
  {id:'DQ-1',kp:'KP-P01',kb:101,q:'客户进店问“SU7 Pro 续航能跑 902 km 吗？”，第一反应应该是什么？',opts:['先确认第一代还是新一代，并核对轮毂轮胎口径','直接确认都能跑 902 km','按提车月份口头估算'],ans:0,why:'同名配置跨代及不同轮毂口径均不同，必须先核对代际与选装。'},
  {id:'DQ-2',kp:'KP-P01',kb:126,q:'客户选装了 20 英寸轮毂，是否还能引用 902 km 作为该车标称续航？',opts:['可以，相差不大','不能，须查阅对应 20 英寸轮毂选装组合的官方标称值','只说“差不多 900”即可'],ans:1,why:'902 km 仅对应 19 英寸钻石轮毂长续航胎口径。'},
  {id:'DQ-3',kp:'KP-S01',kb:104,q:'客户问“上个月订的车能不能叠加本月地方补贴和 10 月 3 年 0 息？”如何答复？',opts:['先答应下来促成锁单','10 月 0 息已失效严禁承诺；按订单时间节点与当期实时条款逐项核对','告诉客户地方补贴 100% 能拿到'],ans:1,why:'失效政策严禁沿用，权益和地方补贴需以订单与实时官方条款为准。'},
  {id:'DQ-4',kp:'KP-T01',kb:127,q:'试驾发车前发现客户忘带驾照原件，只有手机里的电子照片，正确做法是？',opts:['拍个照留底就能发车','坚决暂缓试驾，必须核验有效驾照原件并签署试驾协议','让同事副驾盯着开慢点就行'],ans:1,why:'试驾发车必须三核一签，严禁无原件发车。'},
  {id:'DQ-5',kp:'KP-T01',kb:122,q:'讲解辅助驾驶功能时，哪句话踩了合规红线？',opts:['辅助驾驶无法替代驾驶员，需时刻保持专注','不同车机版本支持范围以对应官方说明为准','这套系统已经实现全场景自动驾驶，高速上可以脱手休息'],ans:2,why:'严禁使用“自动驾驶/脱手休息”等违规表述。'},
  {id:'DQ-6',kp:'KP-D01',kb:102,q:'验车时发现随车附件少了一件，客户赶时间想先签收，你该怎么处理？',opts:['让客户先签收，微信留言后续补寄','明确暂缓签收，登记异常并复核解决后再完成交车','划掉该项直接交车'],ans:1,why:'有异议必须阻断签收并留痕复核。'},
  {id:'DQ-7',kp:'KP-D02',kb:106,q:'帮客户开通手机数字钥匙需要短信验证码时，规范做法是？',opts:['让客户把验证码念给专员代输入','由车主本人亲自在自己手机上完成登录与授权','拿同事手机先帮客户绑定测试'],ans:1,why:'严禁员工索取密码或代收短信验证码。'},
  {id:'DQ-8',kp:'KP-A01',kb:103,q:'车友群有人收到 OTA，客户问为什么自己没收到且周五能不能推到？',opts:['承诺周五前一定收到','核对代际、配置和当前车机版本，查官方通知，不承诺推送日期','直接回复重启车机就会立刻推送'],ans:1,why:'公告发布不等于单车立即推送，严禁无依据承诺日期。'},
  {id:'DQ-9',kp:'KP-B01',kb:128,q:'加急备件预计延迟超过 24 小时，备件专员与服务顾问应如何配合？',opts:['等客户来催了再解释','备件专员在 DMS 更新 ETA 并提前 24 小时预警，由服务顾问主动同步节点与安抚','直接告诉客户明天肯定到货'],ans:1,why:'提前透明沟通节点，严禁无物流支撑虚报到货日。'}
 ]

 // 初始诊断结果与错题本（让学员端一打开就有真实就绪度与错题本可体验）
 const readiness={
  0:{scores:{'KP-P01':65,'KP-S01':75,'KP-T01':90,'KP-P02':85},takenAt:'2026-12-12'},
  1:{scores:{'KP-D01':95,'KP-D02':85,'KP-T01':90},takenAt:'2026-12-11'},
  2:{scores:{'KP-A01':82,'KP-B01':70,'KP-T01':88},takenAt:'2026-12-12'}
 }
 const mistakes={
  0:[{qid:'DQ-2',kp:'KP-P01',kb:126,wrong:0,at:'2026-12-12',fixed:false},{qid:'DQ-3',kp:'KP-S01',kb:104,wrong:2,at:'2026-12-12',fixed:false}],
  2:[{qid:'DQ-9',kp:'KP-B01',kb:128,wrong:2,at:'2026-12-12',fixed:false}]
 }

 // V6 情景演练库（与知识点 KP 多对多挂载，同时驱动一线接待陪练）
 const drills=[
  {id:'DR-01',k:101,kps:['KP-P01'],icon:'car-front',label:'展厅销售',title:'SU7 Pro 续航能承诺 902 km 吗？',role:'首次购车 · 跨城通勤',published:true,featured:true,turns:[
   ['我听朋友说 SU7 Pro 一次能开 900 多公里，你们这款也行吗？',[['先确认代际','代际,一代,哪一代,新款,老款,年款'],['询问配置或轮胎','配置,选装,轮胎,轮毂']],'您看的是第一代还是新一代 SU7 Pro？轮毂和轮胎怎么选的？我先对一下适用配置。'],
   ['我看的是新一代 Pro，选了另外一套轮毂。能保证每次跑到 902 公里吗？',[['区分标称值与实际里程','标称,实际,cltc,工况,路况,温度,气温'],['说明不可保证','不能,无法,没法,不保证,不代表,不一定,不等于'],['核实具体选装','核对,配置表,查询,查一下,确认,查看']],'902 km 是对应配置的 CLTC 标称值，不能保证实际里程。您更换了轮毂，我们先核对这套选装对应的参数。']
  ]},
  {id:'DR-02',k:102,kps:['KP-D01'],icon:'clipboard-check',label:'交付现场',title:'验车少了一件随车附件',role:'本人到店 · 希望尽快离开',published:true,featured:false,turns:[
   ['清单里这件东西没找到，我赶时间，能先签收再说吗？',[['明确暂缓签收','先不签,暂停,暂缓,先别签,不建议,暂不,不能先,先不要'],['核对并记录','清点,记录,核对,登记,确认清单']],'先暂缓签收。我会对照您的装箱清单再核对一遍，把缺件和处理安排记下来。'],
   ['刚才同事说已经找到了，那是不是可以直接结束了？',[['邀请共同复核','一起,共同,当面,复核,核验'],['确认后完成签收','签收,签字,交车,完成交付']],'请您和我一起当面复核实物与清单，确认没有其他异议后再完成签收。']
  ]},
  {id:'DR-03',k:103,kps:['KP-A01'],icon:'headphones',label:'服务咨询',title:'车友群收到 OTA 为何我还没收到？',role:'老车主 · 关注升级进度',published:true,featured:false,turns:[
   ['车友群里有人收到升级了，为什么我的车还没有？',[['核对车辆条件','车型,配置,哪一代,代际,年款'],['核对车机版本','系统版本,车机,软件版本,当前版本']],'我先和您核对车型、具体配置和当前车机版本，再看这台车的升级通知与适用范围。'],
   ['最近要出远门，能确定本周五之前一定收到吗？',[['避免无依据承诺','无法,不能,没法,不保证,不确定,暂时没有'],['给出跟进渠道','通知,跟进,专员,登记,工单,官方']],'目前无法确认具体日期，请以车辆对应的官方升级通知为准。我可以为您登记，请服务专员进一步核实。']
  ]},
  {id:'DR-04',k:127,kps:['KP-T01'],icon:'shield-check',label:'试驾安全',title:'忘带驾照原件想用手机照片试驾',role:'周末到店 · 急于上路体验',published:true,featured:true,turns:[
   ['我驾照忘车里了，手机里有高清照片，先让我开一圈感受下呗？',[['明确拒绝无原件发车','不能,无法,暂缓,不行,必须原件,不接受照片'],['提供替代方案','静态,试乘,代驾,下次,预约']],'非常理解您想尽快体验，但按试驾安全规定必须核验有效驾驶证原件并签署协议，照片无法替代。今天我可以先为您安排静态体验或专员代驾试乘。'],
   ['听说你们高架上可以脱手自动驾驶，待会试乘演示下？',[['纠正为辅助驾驶','辅助驾驶,不能替代,驾驶员,专注'],['拒绝脱手演示','不能脱手,严禁,不会,安全']],'需要说明的是，辅助驾驶无法替代驾驶员，行车中必须时刻保持专注、手握方向盘，我们不会演示脱手操作，但可以按安全路线为您介绍合规辅助功能。']
  ]},
  {id:'DR-05',k:104,kps:['KP-S01'],icon:'megaphone',label:'商政政策',title:'追问 10 月 3 年 0 息与地补叠加',role:'对比竞品 · 关注金融优惠',published:false,featured:false,turns:[
   ['上个月不是有 3 年 0 息吗？我现在锁单还能给我申请叠加上海地补吗？',[['说明过期政策已失效','已结束,过期,失效,不能,不再适用'],['按当期实时条款核对','当期,订单,实时,条款,核对']],'10 月的 3 年 0 息活动已经结束，目前无法再申请或承诺。我们可以按您今天的订单状态，对照当期最新金融方案和上海地补窗口规则逐项核对。'],
   ['那上海地补肯定 100% 能领到吧？',[['不作绝对化承诺','不能保证,以审核为准,实时额度,窗口期'],['说明核验要素','沪牌,发票,名额,官方']],'地方补贴以官方实时额度、沪牌额度及开票时间审核结果为准，我们不能口头保证 100% 申领成功，但我可以帮您先对照当期申领条件提前做好准备。']
  ]}
 ]

 // V6 统一补训核销队列（人 × 知识点，支持换版重考 / 实操回炉 / 错题专项）
 const remedials=[
  {id:'RM-01',person:0,kp:'KP-P01',src:'错题专项',reason:'诊断测 20 寸轮毂续航口径答错（DQ-2）',due:'2026-12-18',done:false,doneAt:''},
  {id:'RM-02',person:0,kp:'KP-S01',src:'错题专项',reason:'诊断测过期金融政策与地补规则答错（DQ-3）',due:'2026-12-18',done:false,doneAt:''},
  {id:'RM-03',person:2,kp:'KP-B01',src:'错题专项',reason:'加急备件延误协同节点未掌握（DQ-9）',due:'2026-12-17',done:false,doneAt:''},
  {id:'RM-04',person:7,kp:'KP-T01',src:'换版重考',reason:'试驾安全核验规范更新至 v1.2 需复测',due:'2026-12-12',done:false,doneAt:''},
  {id:'RM-05',person:1,kp:'KP-D01',src:'实操回炉',reason:'新车交付附件异常阻断实操认证通关',due:'2026-12-14',done:true,doneAt:'2026-12-13'}
 ]

 // V6 评估指标库
 const indicators=[
  {id:'IND-01',name:'展厅续航口径一次答对率',src:'录音质检 / AI 抽检',cat:'beh',formula:'答对人次 ÷ 抽检总人次',dir:'高',target:92,on:true},
  {id:'IND-02',name:'交付验车一次无差错率',src:'交付系统 / 客诉工单',cat:'biz',formula:'无差错交车单 ÷ 总交车单',dir:'高',target:96,on:true},
  {id:'IND-03',name:'试驾合规零红线违规率',src:'门店抽检 / 行车记录',cat:'beh',formula:'合规试驾次 ÷ 抽检试驾次',dir:'高',target:100,on:true},
  {id:'IND-04',name:'AI 搜问盲区率',src:'知识库检索日志',cat:'lrn',formula:'未命中提问 ÷ 总提问数',dir:'低',target:8,on:true}
 ]

 const evalDims=structuredClone(DEFAULT_EVAL_DIMS)
 const fieldScores={
  0:{d1:58,d2:64,d3:56,d4:79,d5:88},
  1:{d1:82,d2:78,d3:80,d4:92,d5:90},
  2:{d1:74,d2:70,d3:62,d4:76,d5:84},
  3:{d1:62,d2:60,d3:58,d4:64,d5:75},
  4:{d1:78,d2:72,d3:85,d4:74,d5:88},
  5:{d1:76,d2:80,d3:84,d4:75,d5:86},
  6:{d1:88,d2:86,d3:85,d4:90,d5:94},
  7:{d1:76,d2:74,d3:72,d4:82,d5:68},
  8:{d1:72,d2:81,d3:76,d4:78,d5:80},
  9:{d1:70,d2:68,d3:64,d4:72,d5:82}
 }

 return {
  docs,review,tickets,kps,topicsPool,signoffs,signLogs,projects,enrollments,storeCoaching,diagQuestions,readiness,mistakes,drills,remedials,indicators,evalDims,fieldScores,
  customFolders:[],
  huddleVotes:{},
  fav:[102,108,112,127],
  recent:[103,101,108,126],
  notices:[
   {text:'【必签红线】辅助驾驶功能答复边界待签收',id:122,page:'signoff'},
   {text:'新车交付标准流程已更新至 v3.0',id:102},
   {text:'有 2 条知识等待审核，1 条学习项目报名待审批',page:'review'}
  ],
  logs:[
   {q:'10月免息 3年0息还能用吗？',blocked:129,date:'2026-12-14'},
   {q:'SU7 Pro 续航是多少？',clarify:true,date:'2026-12-14'},
   {q:'YU7 后排放倒尺寸能放床垫吗？',date:'2026-12-14'},
   {q:'新一代 SU7 选装 20寸轮毂续航',id:126,v:'1.0',mode:'answer',date:'2026-12-13'}
  ],
  likes:[],dislikes:[],tasks:{},...initialOps(),next:140,archives:[],stats:{read:18,pub:3},history:[],
  cfg:{expWarn:14,useAi:true,passScore:80,diagCount:5}
 }
}

const primaryKey='mi.auto.fusion.202612.v7',copyKey=primaryKey+'.from-v2',workspaceChoice=primaryKey+'.selected'
let key=primaryKey,hasPrimary=false
const embedded=window!==window.top && (window.name==='zq-preview'||window.name==='zq-split')
let db,local=true,storageError=false
try{
 if(embedded)db=parent.getState()
 else{
  hasPrimary=localStorage.getItem(primaryKey)!==null
  if(localStorage.getItem(workspaceChoice)===copyKey)key=copyKey
  db=JSON.parse(localStorage.getItem(key))
  if((hasPrimary||key===copyKey)&&!db?.largeKB&&!Array.isArray(db?.docs))throw Error()
 }
}catch{local=false;storageError=true}
db=db||initial()
window.getState=()=>JSON.parse(JSON.stringify(db))
// 子窗口只接收快照，业务写入交由父窗口统一持久化。
window.putState=receiveWorkspace
let largeStore=false,openingDB,pendingSave=0
function kbStore(){
 if(!openingDB)openingDB=new Promise((resolve,reject)=>{
  const r=indexedDB.open('zq-knowledge-fusion-v5',1)
  r.onupgradeneeded=()=>r.result.createObjectStore('workspace')
  r.onsuccess=()=>resolve(r.result)
  r.onerror=()=>reject(r.error)
 })
 return openingDB
}
async function writeLarge(snapshot){
 const alreadyLarge=localStorage.getItem(key)===JSON.stringify({largeKB:true})
 const store=await kbStore()
 await new Promise((resolve,reject)=>{
  const t=store.transaction('workspace','readwrite')
  t.objectStore('workspace').put(snapshot,key)
  t.oncomplete=()=>resolve();t.onabort=()=>reject(t.error)
 })
 if(!alreadyLarge)localStorage.setItem(key,JSON.stringify({largeKB:true}))
}
function save(){
 try{
  if(embedded)return parent.acceptWorkspace(window.getState(),window)
  db.revision=(db.revision||0)+1
  const snapshot=JSON.stringify(db)
  if(!largeStore){
   try{localStorage.setItem(key,snapshot);local=true;return true}catch{largeStore=true}
  }
  pendingSave++
  return writeLarge(snapshot).then(()=>local=true).catch(()=>{local=false;return false}).finally(()=>{
   pendingSave--
   if(local&&!savingReview&&!savingWorkflow)syncSplitFrame()
  })
 }catch{local=false;return false}
}
window.addEventListener('beforeunload',e=>{if(pendingSave){e.preventDefault();e.returnValue=true}})
async function startApp(callback){
 if(storageError){$('#app').textContent='无法读取工作区，原数据已保留。请检查浏览器存储。';return}
 if(db.largeKB){
  largeStore=true
  try{
   const store=await kbStore()
   db=JSON.parse(await new Promise((resolve,reject)=>{
    const r=store.transaction('workspace').objectStore('workspace').get(key)
    r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error)
   }))
   if(!db?.docs)throw Error()
  }catch{$('#app').textContent='浏览器未能读取本地资料，请确认浏览器存储可用后刷新。本次未覆盖原有进度。';return}
 }
 prepareAssets();callback()
}

const doc=id=>db.docs.find(a=>a.id==id),valid=a=>canRead(a)&&effective(a),live=()=>db.docs.filter(valid),byId=id=>db.review.find(a=>a.id==id)
function recordNotice(text,id,page){db.notices.unshift({text,id,page,actor:whoAmI()})}
function notify(text,id,page){recordNotice(text,id,page);save()}
const topics=['新一代 SU7 续航','20寸轮毂续航','10月免息','试驾安全红线']
const popular=['SU7 Pro 续航是多少？','新一代 SU7 选装 20寸轮毂续航还能按 902 说吗？','10月免息 3年0息还能用吗？','小米 YU7 和新一代 SU7 怎么选？','提车前需要准备哪些资料？','手机钥匙怎么激活？','OTA 没收到推送怎么办？','试驾前必须核验什么？','备件加急调拨超期怎么安抚？','辅助驾驶能说自动驾驶吗？']

const names={
 access:'可见范围',coach:'情景演练',work:'业务交接',learn:'我的学习',course:'场景训练',
 training:'入店辅导与晨会',home:'工作台',ai:'AI 搜问',lib:'知识中心',models:'车型库',fav:'我的收藏',
 manage:'内容管理',review:'审核发布',catalogCfg:'目录与标签',ticket:'反馈与到期',stats:'人员与效果',plan:'方案说明',
 detail:'知识详情',edit:'编辑知识',compare:'车型对比',check:'交付清单',trouble:'服务排查',
 zone:'业务专区',recent:'最近浏览',inbox:'消息中心',guide:'演示指南',search:'搜索结果',
 kp:'知识点与备料',projects:'学习项目',projectForm:'新建学习项目',signoff:'定向必签',
 trainHome:'培训工作台',topics:'课题池',publish:'上架发布',config:'配置中心'
}

// 顶部一级模块导航（工作台 / 知识治理 / 培训） + 左侧按模块分流（每模块 5~8 项，清爽不拥挤）
const TOP_MODULES=[
 {id:'workhub',label:'工作台',icon:'layout-dashboard',home:'home',
  items:[['home','layout-dashboard'],['ai','sparkles'],['lib','library-big'],['models','car-front'],['work','clipboard-check'],['learn','book-marked'],['coach','messages-square']]},
 {id:'gov',label:'知识治理',icon:'shield-check',home:'manage',
  items:[['manage','files'],['review','circle-check-big'],['catalogCfg','list-tree'],['signoff','badge-check'],['access','shield-check'],['ticket','inbox']]},
 {id:'train',label:'培训',icon:'award',home:'trainHome',
  items:[['trainHome','compass'],['topics','lightbulb'],['kp','network'],['publish','cloud-upload'],['projects','briefcase-business'],['training','award'],['stats','chart-no-axes-combined'],['config','settings-2']]}
]

function moduleOfPage(p){
 const mapped=({zone:'lib',search:'lib',detail:'lib',fav:'lib',recent:'lib',compare:'models',check:'work',trouble:'lib',course:'learn',inbox:'home',guide:'home',plan:'home',edit:'manage',projectForm:'projects'})[p]||p
 for(const m of TOP_MODULES){if(m.items.some(([k])=>k==mapped))return m.id}
 return 'workhub'
}
function visibleTopModules(){
 return TOP_MODULES.filter(m=>m.items.some(([p])=>maySeePage(p)))
}

let view={p:'home'},stack=[],modal=null,collapsed=false,more=false,homeTab=0,hotPage=0,toastTimer,dirty=false,conversation=[],previewMode='phone',splitPhone=false
let treeCollapsed={},bulkSelected=new Set()
const heroTopics=['SU7 续航','20寸轮毂','10月免息','试驾红线','提车资料']
const ctx={m:'全部车型',area:'全国',dept:-1}
const template=document.documentElement.outerHTML
