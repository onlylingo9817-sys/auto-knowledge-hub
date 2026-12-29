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
const REGION_LIST=['华东','华北','华南','西南','西北','华中','东北']
const PROVINCES_BY_REGION={
 华东:['上海市','江苏省','浙江省','安徽省','福建省','江西省','山东省'],
 华北:['北京市','天津市','河北省','山西省','内蒙古自治区'],
 华南:['广东省','广西壮族自治区','海南省'],
 西南:['重庆市','四川省','贵州省','云南省','西藏自治区'],
 西北:['陕西省','甘肃省','青海省','宁夏回族自治区','新疆维吾尔自治区'],
 华中:['河南省','湖北省','湖南省'],
 东北:['辽宁省','吉林省','黑龙江省']
}
const allRegions=()=>[...REGION_LIST]
const provincesOfRegion=r=>PROVINCES_BY_REGION[r]?[...PROVINCES_BY_REGION[r]]:[]
// 组织层级：大区 → 省份 → 城市 → 门店 → 岗位 → 人员
const CITY_TO_PROVINCE={
 上海:'上海市',北京:'北京市',天津:'天津市',重庆:'重庆市',
 杭州:'浙江省',宁波:'浙江省',温州:'浙江省',嘉兴:'浙江省',绍兴:'浙江省',金华:'浙江省',台州:'浙江省',湖州:'浙江省',
 苏州:'江苏省',南京:'江苏省',无锡:'江苏省',常州:'江苏省',南通:'江苏省',徐州:'江苏省',扬州:'江苏省',盐城:'江苏省',
 深圳:'广东省',广州:'广东省',东莞:'广东省',佛山:'广东省',珠海:'广东省',中山:'广东省',惠州:'广东省',江门:'广东省',
 成都:'四川省',绵阳:'四川省',德阳:'四川省',宜宾:'四川省',南充:'四川省',
 西安:'陕西省',咸阳:'陕西省',宝鸡:'陕西省',渭南:'陕西省',
 武汉:'湖北省',宜昌:'湖北省',襄阳:'湖北省',荆州:'湖北省',
 长沙:'湖南省',株洲:'湖南省',湘潭:'湖南省',衡阳:'湖南省',
 郑州:'河南省',洛阳:'河南省',南阳:'河南省',许昌:'河南省',
 青岛:'山东省',济南:'山东省',烟台:'山东省',潍坊:'山东省',临沂:'山东省',
 合肥:'安徽省',芜湖:'安徽省',蚌埠:'安徽省',安庆:'安徽省',
 福州:'福建省',厦门:'福建省',泉州:'福建省',漳州:'福建省',
 南昌:'江西省',赣州:'江西省',九江:'江西省',
 石家庄:'河北省',唐山:'河北省',保定:'河北省',廊坊:'河北省',
 太原:'山西省',大同:'山西省',运城:'山西省',
 呼和浩特:'内蒙古自治区',包头:'内蒙古自治区',鄂尔多斯:'内蒙古自治区',
 沈阳:'辽宁省',大连:'辽宁省',鞍山:'辽宁省',
 长春:'吉林省',吉林:'吉林省',
 哈尔滨:'黑龙江省',大庆:'黑龙江省',
 南宁:'广西壮族自治区',柳州:'广西壮族自治区',桂林:'广西壮族自治区',
 海口:'海南省',三亚:'海南省',
 贵阳:'贵州省',遵义:'贵州省',
 昆明:'云南省',大理:'云南省',曲靖:'云南省',
 兰州:'甘肃省',天水:'甘肃省',
 西宁:'青海省',银川:'宁夏回族自治区',乌鲁木齐:'新疆维吾尔自治区',拉萨:'西藏自治区',
 全国:'全国'
}
const STORE_TYPES={
 experience:{label:'商超/旗舰体验店',short:'体验店'},
 integrated:{label:'销交服综合中心',short:'销交服中心'},
 delivery:{label:'交付中心',short:'交付中心'},
 service:{label:'售后服务中心',short:'服务中心'},
 bodyshop:{label:'钣喷中心',short:'钣喷中心'}
}
const STORE_CHANNELS={
 direct:{label:'直营门店',short:'直营'},
 authorized:{label:'授权经销',short:'授权'}
}
const STORE_STATUSES={
 operating:{label:'在营',color:'teal'},
 preparing:{label:'筹建',color:'orange'},
 closed:{label:'闭店',color:'gray'}
}
const storeTypeLabel=t=>STORE_TYPES[t]?.label||t||'体验店'
const storeTypeShort=t=>STORE_TYPES[t]?.short||t||'体验店'
const channelLabel=c=>STORE_CHANNELS[c]?.label||c||'直营门店'
const channelShort=c=>STORE_CHANNELS[c]?.short||c||'直营'
const storeStatusLabel=s=>STORE_STATUSES[s]?.label||s||'在营'
const DEFAULT_STORES=[
 {code:'SH-JA-001',name:'上海静安体验店',region:'华东',province:'上海市',city:'上海',storeType:'experience',channel:'direct',status:'operating'},
 {code:'HZ-BJ-002',name:'杭州滨江交付中心',region:'华东',province:'浙江省',city:'杭州',storeType:'delivery',channel:'direct',status:'operating'},
 {code:'SH-PD-003',name:'上海浦东服务中心',region:'华东',province:'上海市',city:'上海',storeType:'service',channel:'direct',status:'operating'},
 {code:'BJ-CY-004',name:'北京朝阳合生汇店',region:'华北',province:'北京市',city:'北京',storeType:'experience',channel:'direct',status:'operating'},
 {code:'CD-TG-005',name:'成都太古里体验店',region:'西南',province:'四川省',city:'成都',storeType:'experience',channel:'direct',status:'operating'},
 {code:'SH-TS-006',name:'华东技术支持中心',region:'华东',province:'上海市',city:'上海',storeType:'service',channel:'direct',status:'operating'},
 {code:'BJ-CS-007',name:'全国线上客服中心',region:'华北',province:'北京市',city:'北京',storeType:'service',channel:'direct',status:'operating'}
]
const empIdFor=idx=>'MI-'+String(10001+(+idx||0))
function cityToProvince(city,area){
 const c=String(city||'').trim()
 if(CITY_TO_PROVINCE[c])return CITY_TO_PROVINCE[c]
 if(/直辖市|省|自治区|特别行政区/.test(c))return c
 const a=String(area||'').trim()
 if(CITY_TO_PROVINCE[a])return CITY_TO_PROVINCE[a]
 if(REGION_LIST.includes(c))return c
 if(REGION_LIST.includes(a))return a+'（待补全）'
 return c?'其他地区':'未分配省份'
}
// 文章浏览留痕来源枚举（与前端入口一一对应，缺省回退「知识中心」）
const VIEW_SOURCES=['AI搜问','知识中心','定向必签','学习项目','首页推荐']
// 统一人员目录（索引与角色矩阵 roles[...][2] 一一对应；第 6 位为省份，向下兼容既有 5 元组切片）
const people=[
 ['陈晓','零售顾问','上海静安体验店','上海',95,'上海市'],
 ['林悦','交付专员','杭州滨江交付中心','杭州',210,'浙江省'],
 ['周航','服务顾问','上海浦东服务中心','上海',180,'上海市'],
 ['顾宁','零售顾问','北京朝阳合生汇店','北京',38,'北京市'],
 ['许工','技术专员','华东技术支持中心','上海',320,'上海市'],
 ['林清','客服专员','全国线上客服中心','北京',150,'北京市'],
 ['宋晨','门店店长','上海静安体验店','上海',420,'上海市'],
 ['陆远','试驾专员','上海静安体验店','上海',62,'上海市'],
 ['唐宁','DCC专员','成都太古里体验店','成都',115,'四川省'],
 ['方舟','备件专员','上海浦东服务中心','上海',260,'上海市'],
 ['总部演示账号','总部运营','总部运营中心（总部直管）','全国',365,'全国'],
 ['林老师','区域培训老师','华东大区培训中心（大区直管）','上海',365,'上海市']
]
function personProvince(idx){
 const p=people[idx]
 if(!p)return '未分配省份'
 return p[5]||cityToProvince(p[3],p[4])
}
function personLabel(idx){
 const p=people[idx]
 return p?p.slice(0,3).join(' · '):''
}
function inferStoreCity(name){
 const s=String(name||'').trim()
 if(!s)return ''
 const keys=Object.keys(CITY_TO_PROVINCE).filter(k=>k&&k!=='全国').sort((a,b)=>b.length-a.length)
 return keys.find(k=>s.includes(k))||''
}
function storeMetaOf(store){
 const list=(typeof db!=='undefined'&&Array.isArray(db?.stores))?db.stores:DEFAULT_STORES
 const hit=list.find(x=>x.name===store)
 if(hit)return {...hit,store:hit.name}
 const p=people.find(x=>x[2]===store)
 if(p){
  const isOrg=/总部运营中心|大区培训中心|直管/.test(String(store||''))
  return {store,name:store,city:p[3]||'',province:personProvince(people.indexOf(p)),region:cityToRegion(p[3]||''),storeType:'experience',channel:'direct',status:'operating',isOrgUnit:isOrg,isVirtualCenter:isOrg,storeTypeLabel:isOrg?'无门店直管':''}
 }
 const inferredCity=inferStoreCity(store)
 if(inferredCity)return {store,name:store,city:inferredCity,province:cityToProvince(inferredCity),region:typeof cityToRegion==='function'?cityToRegion(inferredCity):'',storeType:'experience',channel:'direct',status:'operating'}
 return {store,name:store,city:'',province:'未分配省份',region:'',storeType:'experience',channel:'direct',status:'operating'}
}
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
// 门店主数据唯一真值源派生：STORE_TREE 必须与 DEFAULT_STORES 同源，不手写第二份门店清单
function storeTreeFromStores(stores=DEFAULT_STORES){
 const list=Array.isArray(stores)?stores:[]
 const byRegion=new Map()
 list.forEach(s=>{
  if(!s||!s.name)return
  const region=String(s.region||'').trim()||'未分配大区'
  if(!byRegion.has(region))byRegion.set(region,{id:region,name:region==='未分配大区'?region:region+'大区',items:[]})
  const isVirtual=/线上客服|技术支持/.test(String(s.name))
  byRegion.get(region).items.push({
   v:s.name,label:s.name,sub:s.province||s.city||'',region,city:s.city||'',province:s.province||'',
   storeType:s.storeType||'experience',channel:s.channel||'direct',status:s.status||'operating',
   isVirtualCenter:isVirtual,storeKind:/线上/.test(String(s.name))?'virtual_online':/技术支持/.test(String(s.name))?'technical_center':'physical'
  })
 })
 const order=[...REGION_LIST,[...byRegion.keys()].filter(r=>!REGION_LIST.includes(r))]
 return order.filter(r=>byRegion.has(r)).map(r=>byRegion.get(r))
}
const STORE_TREE=storeTreeFromStores(DEFAULT_STORES)
// V6 员工能力 5 大评价维度（蓝外圈=学/考掌握度，橙内圈=实战开口/行为得分，灰虚线=全城标尺）
const DEFAULT_EVAL_DIMS=[
 {dk:'d1',name:'场景化讲车',weight:16,target:76,kps:['KP-P01','KP-P02']},
 {dk:'d2',name:'客户探需',weight:16,target:74,kps:['KP-P01','KP-S01']},
 {dk:'d3',name:'顾虑应对',weight:20,target:75,kps:['KP-S01','KP-A01','KP-B01']},
 {dk:'d4',name:'邀约与推进',weight:24,target:78,kps:['KP-T01','KP-D01']},
 {dk:'d5',name:'合规与执行',weight:24,target:82,kps:['KP-T01','KP-D02','KP-O01']}
]
// 默认外部/业务实战评估基线：仅覆盖已建档一线人员，方舟(9)未测评不预置假分
const DEFAULT_FIELD_SCORES={
 0:{d1:58,d2:64,d3:56,d4:79,d5:88},
 1:{d1:82,d2:78,d3:80,d4:92,d5:90},
 2:{d1:74,d2:70,d3:62,d4:76,d5:84},
 3:{d1:62,d2:60,d3:58,d4:64,d5:75},
 4:{d1:78,d2:72,d3:85,d4:74,d5:88},
 5:{d1:76,d2:80,d3:84,d4:75,d5:86},
 6:{d1:88,d2:86,d3:85,d4:90,d5:94},
 7:{d1:76,d2:74,d3:72,d4:82,d5:68},
 8:{d1:72,d2:81,d3:76,d4:78,d5:80}
}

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
 troubleshoot:{
  id:'troubleshoot',name:'排障引导',badge:'排障引导',icon:'git-branch',color:'blue',
  granularity:'standard',type:'排障引导',reviewCycle:90,needRich:true,needSteps:false,
  desc:'结构化交互排障引导（应急卡、分流提问、焦点步进、轻量跳步与图片/视频指引）',
  fields:[
   {k:'emergency',short:'适用现象与应急提示',label:'适用现象与应急提示 *',ph:'例如：App 蓝牙连不上时指导客户进行 30 秒应急重连操作。',rows:2},
   {k:'stepsDesc',short:'分步排查说明',label:'分步排查说明 *',ph:'例如：1. 检查权限 2. 确认实体 NFC 3. 删除重绑。',rows:2},
   {k:'boundary',short:'对客话术与红线边界',label:'对客话术与红线边界 *',ph:'例如：分步向客户口播话术，涉及拔枪断电等红线操作需二次确认。',rows:2}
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
function ensureKnowledgeTemplates(){
 if(!Array.isArray(db?.knowledgeTemplates)||!db.knowledgeTemplates.length){
  if(db)db.knowledgeTemplates=structuredClone(DEFAULT_KNOWLEDGE_TEMPLATES)
  else return structuredClone(DEFAULT_KNOWLEDGE_TEMPLATES)
 }
 if(db&&Array.isArray(db.customTemplates)&&db.customTemplates.length){
  db.customTemplates.forEach((ct,ci)=>{
   if(!ct||!ct.name)return
   const baseId=String(ct.id||('ktpl-c-'+Date.now().toString(36)+'-'+ci))
   if(db.knowledgeTemplates.some(t=>t.id===baseId||t.customTpl&&t.name===ct.name&&t.createdAt===ct.createdAt))return
   const blocks=Array.isArray(ct.blocks)?structuredClone(ct.blocks):null
   const sections=(Array.isArray(ct.sections)&&ct.sections.length?ct.sections:null)||(blocks&&blocks.length?blocks.map(b=>({label:b.label||'正文',access:typeof rulesOf==='function'?(rulesOf(b)[0]||'inherit'):'inherit',defaultHtml:b.html||'<p></p>'})):null)||[{label:'正文骨架',access:'inherit',defaultHtml:'<p></p>'}]
   db.knowledgeTemplates.push({
    id:baseId,name:String(ct.name),badge:ct.badge||'自定义',icon:ct.icon||'file-text',color:ct.color||'purple',
    granularity:ct.granularity||'standard',type:ct.type||'产品手册',reviewCycle:ct.reviewCycle||90,
    needRich:true,needSteps:false,desc:ct.desc||'自定义目录模板（已并入统一知识模板库）',
    fields:Array.isArray(ct.fields)?structuredClone(ct.fields):[],sections,
    blocks,folder:ct.folder||'',baseTplId:ct.tpl||'manual',author:ct.author||'',createdAt:ct.createdAt||today(),
    builtIn:false,customTpl:true,version:ct.version||1,status:ct.status==='draft'?'draft':'published'
   })
  })
  db.customTemplates=[]
 }
 return db.knowledgeTemplates
}
function templatesAll(){
 const list=typeof db!=='undefined'&&db?ensureKnowledgeTemplates():DEFAULT_KNOWLEDGE_TEMPLATES
 const active=list.filter(t=>t.status!=='draft'&&t.status!=='archived')
 return active.length?active:TEMPLATE_LIST
}
function tplById(id){
 if(!id)return null
 const list=typeof db!=='undefined'&&db&&Array.isArray(db.knowledgeTemplates)&&db.knowledgeTemplates.length?db.knowledgeTemplates:DEFAULT_KNOWLEDGE_TEMPLATES
 return list.find(t=>t.id===id)||TEMPLATES[id]||null
}
const tplOf=a=>tplById(a?.tpl)||tplById(inferTpl(a))||TEMPLATES.manual
function inferTpl(a){
 if(!a)return 'manual'
 if(a.tpl&&tplById(a.tpl))return a.tpl
 if(a.type==='排障引导')return 'troubleshoot'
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
 const hasLegacy=!!(Object.values(td).some(v=>String(v||'').trim())||st.length)
 if(!TEMPLATES[tpl.id]&&Array.isArray(tpl.sections)&&tpl.sections.length){
  return tpl.sections.map((sec,idx)=>{
   const body=sec.defaultHtml||'<p></p>'
   return freshPage(body,sec.label||('章节 '+(idx+1)),a.ref||tpl.name,sec.access||'inherit')
  })
 }
 if(tpl.id==='troubleshoot'){
  const ts=a.troubleshoot||{}
  const emg=ts.emergencyText||'按规则执行 30 秒应急对客告知与初步判定。'
  const stepsText=(ts.steps||[]).map((s,i)=>`${i+1}. ${s.title}: ${s.script||''}`).join('\n')||'暂无排查步骤'
  return [
   freshPage(`<h3>适用现象与应急提示</h3>${p(emg)}`,'适用现象与应急提示',a.ref||'排障引导模板'),
   freshPage(`<h3>分步排查说明</h3>${p(stepsText)}`,'分步排查说明',a.ref||'排障引导模板'),
   freshPage('<h3>对客话术与红线边界</h3><p>按排障引导分步执行标准话术，如涉及红线操作必须严格按规范确认。</p>','对客话术与红线边界',a.ref||'排障引导模板')
  ]
 }
 if(tpl.id=='trouble'){
  if(!hasLegacy){
   return [
    freshPage('<h3>现象与背景</h3><p></p><h3>适用软硬件环境</h3><p></p>','事件背景与环境',a.ref||'排查模板'),
    freshPage('<h3>排查步骤与临时规避</h3><p></p>','排查与临时规避',a.ref||'排查模板'),
    freshPage('<h3>对外解释与客户口语</h3><p></p>','对外段落',a.ref||'排查模板'),
    freshPage('<h3>已知原因</h3><p></p><h3>升级转单边界</h3><p></p>','内部根因与升级',a.ref||'排查模板','inherit')
   ]
  }
  const out=[]
  const bgHtml=(td.symptom?`<h3>现象描述</h3>${p(td.symptom)}`:'')+(td.env?`<h3>适用软硬件环境</h3>${p(td.env)}`:'')
  if(bgHtml)out.push(freshPage(bgHtml,'事件背景与环境',a.ref||'排查模板'))
  const fixHtml=(td.workaround?`<h3>临时规避方案</h3>${p(td.workaround)}`:'')+(stepHtml?`<h3>分级排查步骤</h3>${stepHtml}`:'')
  if(fixHtml)out.push(freshPage(fixHtml,'排查与临时规避',a.ref||'排查模板'))
  const rootHtml=(td.cause?`<h3>已知原因</h3>${p(td.cause)}`:'')+(td.escalation?`<div data-type="feishu-callout" data-theme="warn" data-icon="📤"><p><strong>升级转单边界：</strong>${esc(td.escalation)}</p></div>`:'')
  if(rootHtml)out.push(freshPage(rootHtml,'内部根因与升级',a.ref||'排查模板','inherit'))
  return out
 }
 if(tpl.id=='sop'){
  if(!hasLegacy){
   return [
    freshPage('<h3>前置条件与所需资料</h3><p></p>','前置条件与准备',a.ref||'SOP模板'),
    {...freshPage('<p></p>','标准操作步骤',a.ref||'SOP模板'),kind:'steps'},
    freshPage('<h3>完成验收标准</h3><p></p><h3>异常阻断与升级路径</h3><p></p>','验收与异常阻断',a.ref||'SOP模板')
   ]
  }
  const out=[]
  if(td.prereq)out.push(freshPage(`<h3>前置条件与所需资料</h3>${p(td.prereq)}`,'前置条件与准备',a.ref||'SOP模板'))
  if(stepHtml)out.push({...freshPage(stepHtml,'标准操作步骤',a.ref||'SOP模板'),kind:'steps'})
  const verHtml=(td.verify?`<h3>完成验收标准</h3>${p(td.verify)}`:'')+(td.exception?`<div data-type="feishu-callout" data-theme="warn" data-icon="⛔"><p><strong>异常阻断与升级路径：</strong>${esc(td.exception)}</p></div>`:'')
  if(verHtml)out.push(freshPage(verHtml,'验收与异常阻断',a.ref||'SOP模板'))
  return out
 }
 if(tpl.id=='policy'){
  if(!hasLegacy){
   return [
    freshPage('<h3>命中条件与门槛</h3><p></p>','政策口径与门槛',a.ref||'政策模板'),
    freshPage('<h3>互斥规则与例外条款</h3><p></p>','例外条款与红线',a.ref||'政策模板')
   ]
  }
  const out=[]
  const eligHtml=(td.eligibility?`<h3>命中条件与门槛</h3>${p(td.eligibility)}`:'')+(stepHtml?`<h3>执行要点</h3>${stepHtml}`:'')
  if(eligHtml)out.push(freshPage(eligHtml,'政策口径与门槛',a.ref||'政策模板'))
  const excHtml=(td.exceptions?`<h3>互斥规则与例外条款</h3>${p(td.exceptions)}`:'')+(td.enforcement?`<h3>合规执行与责任界定</h3>${p(td.enforcement)}`:'')
  if(excHtml)out.push(freshPage(excHtml,'例外条款与红线',a.ref||'政策模板'))
  return out
 }
 if(tpl.id=='script'){
  if(!hasLegacy){
   return [
    freshPage('<h3>典型客户异议原话</h3><p></p><h3>底层应对思路</h3><p></p>','客户异议与应对思路',a.ref||'话术卡模板'),
    freshPage('<h3>推荐下一步动作</h3><p></p>','对外话术与下一步',a.ref||'话术卡模板')
   ]
  }
  const out=[]
  const objHtml=(td.objection?`<div data-type="feishu-callout" data-theme="warn" data-icon="🗣️"><p><strong>典型客户异议：</strong>${esc(td.objection)}</p></div>`:'')+(td.strategy?`<h3>底层应对思路</h3>${p(td.strategy)}`:'')+(stepHtml?`<h3>话术拆解要点</h3>${stepHtml}`:'')+(td.nextAction?`<h3>推荐下一步动作</h3>${p(td.nextAction)}`:'')
  if(objHtml)out.push(freshPage(objHtml,'客户异议与应对思路',a.ref||'话术卡模板'))
  return out
 }
 if(tpl.id=='qa'){
  if(!hasLegacy){
   return [
    freshPage('<h3>详细说明</h3><p></p>','核心回答与对客段落',a.ref||'QA快答模板'),
    freshPage('<h3>适用前提与边界条件</h3><p></p>','适用边界与红线',a.ref||'QA快答模板')
   ]
  }
  const out=[]
  if(stepHtml)out.push(freshPage(`<h3>操作与核对要点</h3>${stepHtml}`,'核心回答与对客段落',a.ref||'QA快答模板'))
  if(td.condition)out.push(freshPage(`<h3>适用前提与边界条件</h3>${p(td.condition)}`,'适用边界与红线',a.ref||'QA快答模板'))
  return out
 }
 if(!hasLegacy){
  return [
   freshPage('<h3>核心参数与说明</h3><p></p>','产品参数与说明',a.ref||'产品/课件模板'),
   freshPage('<h3>对客讲解参考</h3><p></p>','对外讲解段落',a.ref||'产品/课件模板')
  ]
 }
 const out=[]
 const prodHtml=(td.batch?`<div data-type="feishu-callout" data-theme="neutral" data-icon="📅"><p><strong>资料批次口径：</strong>${esc(td.batch)}</p></div>`:'')+(td.highlights?`<h3>核心参数与选装要点</h3>${p(td.highlights)}`:'')+(stepHtml?`<h3>讲解要点</h3>${stepHtml}`:'')
 if(prodHtml)out.push(freshPage(prodHtml,'产品参数与说明',a.ref||'产品/课件模板'))
 return out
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

// 9 种内容类型
const types={
 '高频 QA':'message-circle-question-mark',
 '产品手册':'book-open',
 '流程 SOP':'list-checks',
 '政策通知':'megaphone',
 '销售话术':'message-square-text',
 '服务指引':'wrench',
 '合规红线':'triangle-alert',
 '培训课件':'layers',
 '排障引导':'git-branch'
}
const palette=['teal','blue','teal','orange','blue','orange','red','purple','blue']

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
  {id:'ops-comp',name:'渠道与信息安全合规'},
  {id:'ops-gov',name:'知识治理与培训规范'}
 ]}
]

function catalogTree(){
 const custom=db?.customFolders||[]
 const customGroups=db?.customPrimaryFolders||[]
 const ov=db?.folderOverrides||{}
 const baseGroups=[...BASE_CATALOG,...customGroups].filter(g=>!ov[g.id]?.hidden)
 const allChildren=[]
 baseGroups.forEach(g=>{
  (g.children||[]).forEach((c,idx)=>{
   if(ov[c.id]?.hidden)return
   allChildren.push({id:c.id,name:ov[c.id]?.name||c.name,parent:ov[c.id]?.parent||g.id,order:ov[c.id]?.order??idx})
  })
 })
 custom.forEach((c,idx)=>{
  if(ov[c.id]?.hidden)return
  allChildren.push({id:c.id,name:ov[c.id]?.name||c.name,parent:ov[c.id]?.parent||c.parent,order:ov[c.id]?.order??(100+idx)})
 })
 return baseGroups.map(g=>({
  ...g,
  name:ov[g.id]?.name||g.name,
  children:allChildren.filter(c=>c.parent===g.id).sort((a,b)=>a.order-b.order)
 }))
}
function flatFolders(){
 return catalogTree().flatMap(g=>g.children.map(c=>({...c,parent:g.id,parentName:g.name,d:g.d,full:g.name+' / '+c.name})))
}
function folderName(id){return flatFolders().find(f=>f.id==id)?.full||'未归类'}
function folderShort(id){return flatFolders().find(f=>f.id==id)?.name||'未归类'}

const DIR_GROUPS=[
 '产品营销编制组','产品营销审核组','交付运营编制组','交付运营审核组',
 '服务支持编制组','服务支持审核组','总部知识运营组','技术专员组','客服专员组',
 '销售一线组','交付一线组','售后与备件组','全体内部员工'
]
const DIR_OWNER_CANDIDATES=[
 '张敏（产品营销负责人）','陈晨（交付运营负责人）','刘畅（技术支持负责人）',
 '韩梅（客服支持负责人）','林主编（总部运营负责人）','田老师（政策专项终审）','王雪（商政编制组长）'
]
const DEFAULT_GROUP_REGISTRY=[
 {id:'g-prod-m',name:'产品营销编制组',kind:'manage',desc:'负责产品与商政知识撰写、更新与初审',members:['张敏','王雪','林悦'],assigners:['张敏（产品营销负责人）','林主编（总部运营负责人）']},
 {id:'g-prod-r',name:'产品营销审核组',kind:'review',desc:'负责产品与商政文档发布审核（不可自审）',members:['张敏','田老师','林主编'],assigners:['张敏（产品营销负责人）','林主编（总部运营负责人）','田老师（政策专项终审）']},
 {id:'g-deliv-m',name:'交付运营编制组',kind:'manage',desc:'维护 PDI 验车、钥匙与交付异常手册',members:['陈晨','周宁'],assigners:['陈晨（交付运营负责人）','林主编（总部运营负责人）']},
 {id:'g-deliv-r',name:'交付运营审核组',kind:'review',desc:'审核交付类 SOP 与应急指引',members:['陈晨','林主编'],assigners:['陈晨（交付运营负责人）','林主编（总部运营负责人）']},
 {id:'g-svc-m',name:'服务支持编制组',kind:'manage',desc:'维护售后排查、保养与备件索赔资料',members:['刘畅','韩梅'],assigners:['刘畅（技术支持负责人）','韩梅（客服支持负责人）']},
 {id:'g-svc-r',name:'服务支持审核组',kind:'review',desc:'审核技术与服务支持知识',members:['刘畅','韩梅','林主编'],assigners:['刘畅（技术支持负责人）','林主编（总部运营负责人）']},
 {id:'g-hq-ops',name:'总部知识运营组',kind:'review',desc:'统筹全局知识规则、必签与合规终审',members:['林主编','田老师'],assigners:['林主编（总部运营负责人）','田老师（政策专项终审）']},
 {id:'g-tech',name:'技术专员组',kind:'view',desc:'技术专属内部排障口径可见成员',members:['刘畅','周杰'],assigners:['刘畅（技术支持负责人）','林主编（总部运营负责人）']},
 {id:'g-cs',name:'客服专员组',kind:'view',desc:'客服回访与客诉升级口径可见成员',members:['韩梅','赵敏'],assigners:['韩梅（客服支持负责人）','林主编（总部运营负责人）']},
 {id:'g-sales-v',name:'销售一线组',kind:'view',desc:'零售顾问、试驾专员与 DCC 专员',members:['陈晓','林悦','吴航','周佳'],assigners:['张敏（产品营销负责人）','王雪（商政编制组长）','林主编（总部运营负责人）']},
 {id:'g-deliv-v',name:'交付一线组',kind:'view',desc:'全国门店交付专员与店长',members:['陆远','赵凯'],assigners:['陈晨（交付运营负责人）','林主编（总部运营负责人）']},
 {id:'g-after-v',name:'售后与备件组',kind:'view',desc:'服务顾问与备件专员',members:['苏晴','许磊'],assigners:['刘畅（技术支持负责人）','林主编（总部运营负责人）']},
 {id:'g-all',name:'全体内部员工',kind:'view',desc:'门店与总部全体在职员工（不含对外访客）',members:['全员 11 名示例员工 / 组织中台同步'],assigners:['林主编（总部运营负责人）','张敏（产品营销负责人）','陈晨（交付运营负责人）']}
]
function ensureGroupRegistry(){
 db.groupRegistry||=structuredClone(DEFAULT_GROUP_REGISTRY)
 return db.groupRegistry
}
function allDirGroupNames(){
 return ensureGroupRegistry().map(g=>g.name)
}
function groupInfoByName(name){
 return ensureGroupRegistry().find(g=>g.name===name)||null
}

// 组织中台同步：4 大渠道 × 二级岗位体系（岗位类型 + 具体岗位名称，共 326 岗）
const ORG_POSITION_TAXONOMY=[
 {channel:'销售',color:'orange',types:[
  {type:'展厅零售类',items:['零售顾问','高级零售顾问','首席零售顾问','旗舰店产品专家','商超展厅顾问','城市体验店顾问','展厅接待专员','展厅礼宾专员','金融按揭顾问','保险服务顾问','官方置换评估师','二手车置换专员','大客户销售顾问','政企大客户经理','企业团购顾问','高净值客户顾问','订单跟进专员','锁单核验专员','车展特装顾问','快闪店销售顾问','展厅数字体验专员','选装配置顾问','性能车产品专家','展厅周边顾问']},
  {type:'试驾体验类',items:['试驾专员','高级试驾专员','首席试驾教练','赛道试驾教练','性能车试驾官','试驾安全督导','试驾车调度专员','试驾车整备专员','上门试驾专员','商圈外展试驾专员','试驾路线规划师','试驾数据复盘专员','试驾接待协调员','大客户专场试驾官','媒体试驾支持专员','城市巡展试驾官']},
  {type:'线上线索与DCC类',items:['DCC专员','高级DCC顾问','DCC邀约主管','新媒体线索运营','抖音直播主播','视频号直播主播','直播中控运营','私域社群顾问','企微客户运营','线上选车顾问','线索清洗分配专员','外呼回访专员','战败线索激活专员','留资转化分析专员','区域线上获客专员','口碑转介绍运营','小红书内容顾问','线索质检专员']},
  {type:'销售管理与支持类',items:['门店店长','旗舰店店长','副店长','销售主管','展厅经理','区域销售经理','城市销售负责人','大区销售总监','门店运营专员','展厅陈列专员','门店物料管理员','销售排班考勤专员','销售绩效核算专员','销售内训师','区域带教导师','新员工入职辅导员','门店神秘客督导','展厅体验质检员','销售活动策划专员','异业合作拓展专员']},
  {type:'商政与渠道拓展类',items:['区域商政经理','商政政策执行专员','地方补贴对接专员','金融渠道对接经理','渠道拓展经理','门店选址开发专员','建店工程项目经理','建店验收专员','合作商运营经理','授权经销商督导','销服一体店筹建专员','渠道合规稽核专员','区域市场推广专员','城市营销活动经理']}
 ]},
 {channel:'交付',color:'blue',types:[
  {type:'交付接待与仪式类',items:['交付专员','高级交付专员','首席交付顾问','VIP交付管家','交付仪式策划师','交付前台接待','交付签到引导员','新车讲解交付官','大客户批量交付专员','异地提车协调专员','上门交车专员','节假日高峰交付支持','交付回访专员','交付满意度改善专员','车友社群引导专员','交付摄影留念专员','交付展厅礼宾员','试乘交付体验专员','交付异常安抚专员','交付权益讲解专员']},
  {type:'PDI整备与车务类',items:['PDI质检专员','高级PDI检验员','新车整备技师','新车精洗美容师','漆面检测专员','车务上牌专员','新能源指标核验员','临牌办理专员','异地落户代办专员','购置税申报专员','新车保险出单专员','抵押登记专员','随车资料核验员','钥匙匹配激活专员','选装附件加装技师','随车工具清点专员','车辆运输接车员','板车卸车验收专员']},
  {type:'家充与能源服务类',items:['家充桩勘测专员','家充安装协调员','家充物业沟通专员','充电权益核销专员','家充服务商督导','家充售后跟进专员','充电网络运营专员','超充站巡检专员','目的地充电拓展专员','便携充与配件顾问','电力增容咨询专员','社区充电合作专员','能源服务热线专员','换电与补能生态专员','家充验收回访专员','充电异常排查专员']},
  {type:'交付中心运营类',items:['交付中心经理','交付运营主管','交付排期调度员','资源车配车专员','在途物流追踪专员','库存车辆管理员','地库调度泊车员','交付中心安全专员','交付物料与礼品管理','交付数据看板专员','区域交付运营经理','交付SOP稽核专员','交付培训讲师','交付系统运维专员','交付中心行政专员','交付高峰弹性支援专员','交付结算对账专员','交付风险预警专员']}
 ]},
 {channel:'服务',color:'teal',types:[
  {type:'售后接待与服务类',items:['服务顾问','高级服务顾问','首席服务顾问','事故理赔顾问','保险定损协调员','预约调度专员','服务前台接待','服务礼宾迎宾员','维保进度播报员','交车结账专员','代步车管理专员','上门取送车专员','移动服务车专员','大客户售后管家','续保服务专员','延保与服务包顾问','售后回访专员','维保满意度专员','客户休息区管家','售后活动推广专员']},
  {type:'维修与技术支持类',items:['技术专员','高级技术专家','车间诊断大师','高压电维修技师','三电系统技师','底盘机电技师','智能座舱技师','辅助驾驶标定技师','热管理维修技师','钣金修复技师','喷漆调色技师','快保快修技师','轮胎四轮定位技师','玻璃修复更换技师','远程技术支持专家','飞行技术支援工程师','疑难故障攻关专家','新车技术通报解读员','诊断设备管理员','特种工具管理员','维修质量终检员','试车路试检验员','事故车拆检评估师','电池健康检测专员']},
  {type:'备件与供应链类',items:['备件专员','高级备件专员','备件库房管理员','备件计划采购员','区域中心库调度员','紧急备件加急专员','三包索赔专员','保修政策审核员','旧件回收鉴定员','滞销备件调剂员','精品附件专员','轮胎专项备件员','油液耗材管理员','备件盘点稽核员','备件物流对接专员','供应商质量反馈员','备件定价核算专员','备件系统数据专员']},
  {type:'客服与客诉支持类',items:['客服专员','高级客服专员','400热线坐席','在线文字客服','车联网数字客服','App工单处理专员','道路救援调度专员','拖车救援协调员','升级客诉处理专家','重大舆情应对专员','社媒评论响应专员','客户关怀回访专员','语音质检专员','客服排班监控专员','客服知识库对接员','多语种客服专员','大客户专属客服','满意度调研专员']},
  {type:'服务中心管理类',items:['服务中心经理','售后运营主管','车间主管','钣喷车间主管','质量检验经理','技术培训经理','EHS安全环保专员','危废合规管理员','门店设备设施专员','售后绩效分析专员','区域售后运营经理','服务网络稽核专员']}
 ]},
 {channel:'总部',color:'purple',types:[
  {type:'产品与营销类',items:['产品经理','整车产品专家','智能座舱产品经理','辅助驾驶产品经理','产品营销专家','竞品研究分析师','上市传播策划经理','品牌公关专员','新媒体内容主编','官网与App内容运营','视觉创意设计师','视频制作编导','用户运营经理','车主社区运营专员','车展总控项目经理','用户调研分析师','价格与配置策略专员','产品生命周期管理专员']},
  {type:'知识与培训运营类',items:['总部运营','知识治理经理','知识内容主编','知识库产品运营','AI问答调优专员','课程研发经理','教学设计师','情景演练脚本师','题库与测评专员','区域培训经理','认证考试管理员','学习平台运营专员','讲师团队运营专员','门店带教项目经理','新人训项目负责人','新品上市培训总控','培训效果评估分析师','知识合规审核专员']},
  {type:'政策与合规风控类',items:['商政政策专家','购车权益规则经理','金融政策经理','法务合规顾问','广告宣传审核专员','消费者权益保护专员','数据安全合规专员','隐私保护专员','门店合规审计经理','反舞弊调查专员','质量合规管理专员','三包法规专家','召回与安全通报专员','内部控制专员','供应商合规稽核员','应急危机公关专员']},
  {type:'数字化与组织支持类',items:['业务系统产品经理','DMS系统运营专员','CRM系统产品经理','数据分析师','BI报表开发专员','算法与检索工程师','组织发展OD专员','岗位体系管理专员','HRBP','薪酬绩效专员','招聘运营专员','员工关系专员','财务结算专员','预算控制分析师','采购寻源经理','行政设施经理','IT桌面支持专员','信息系统运维专员']}
 ]}
]

const ORG_POSITIONS=[]
const ORG_POS_BY_NAME={}
const ORG_CHANNELS=ORG_POSITION_TAXONOMY.map(ch=>{
 let total=0
 const types=ch.types.map(t=>{
  const key=ch.channel+'::'+t.type
  t.items.forEach((name,idx)=>{
   const item={id:`${ch.channel}_${t.type}_${idx}`,name,channel:ch.channel,type:t.type,typeKey:key,core:ALL_POS_NAMES.includes(name)||name==='总部运营'}
   ORG_POSITIONS.push(item)
   ORG_POS_BY_NAME[name]=item
  })
  total+=t.items.length
  return {key,channel:ch.channel,type:t.type,items:t.items,count:t.items.length}
 })
 return {channel:ch.channel,color:ch.color,types,count:total}
})
const ORG_TOTAL_POS=ORG_POSITIONS.length

function normalizePosScope(sc){
 if(!sc||sc.mode==='all')return {mode:'all',channels:[],types:[],positions:[]}
 return {
  mode:'custom',
  channels:[...new Set(sc.channels||[])],
  types:[...new Set(sc.types||[])],
  positions:[...new Set(sc.positions||[])]
 }
}
function resolveScopeSet(sc){
 const s=normalizePosScope(sc)
 if(s.mode==='all')return new Set(ORG_POSITIONS.map(p=>p.name))
 const out=new Set()
 s.channels.forEach(ch=>{
  const cObj=ORG_CHANNELS.find(x=>x.channel===ch)
  cObj?.types.forEach(t=>t.items.forEach(n=>out.add(n)))
 })
 s.types.forEach(tk=>{
  const [ch,tp]=tk.split('::')
  const tObj=ORG_CHANNELS.find(x=>x.channel===ch)?.types.find(y=>y.type===tp)
  tObj?.items.forEach(n=>out.add(n))
 })
 s.positions.forEach(n=>{if(ORG_POS_BY_NAME[n])out.add(n)})
 return out
}
function compactPosScope(set){
 if(set.size>=ORG_TOTAL_POS)return {mode:'all',channels:[],types:[],positions:[]}
 const channels=[],types=[],positions=[]
 ORG_CHANNELS.forEach(ch=>{
  const chAll=ch.types.every(t=>t.items.every(n=>set.has(n)))
  if(chAll){channels.push(ch.channel);return}
  ch.types.forEach(t=>{
   const tAll=t.items.every(n=>set.has(n))
   if(tAll){types.push(t.key);return}
   t.items.forEach(n=>{if(set.has(n))positions.push(n)})
  })
 })
 return {mode:'custom',channels,types,positions}
}
function summarizePosScope(sc){
 const s=normalizePosScope(sc)
 if(s.mode==='all')return {mode:'all',total:ORG_TOTAL_POS,chips:[{kind:'all',key:'all',label:`全体内部岗位（4 渠道 · ${ORG_TOTAL_POS} 岗）`,count:ORG_TOTAL_POS}]}
 const set=resolveScopeSet(s)
 const c=compactPosScope(set)
 if(c.mode==='all')return {mode:'all',total:ORG_TOTAL_POS,chips:[{kind:'all',key:'all',label:`全体内部岗位（4 渠道 · ${ORG_TOTAL_POS} 岗）`,count:ORG_TOTAL_POS}]}
 const chips=[]
 c.channels.forEach(ch=>{
  const cnt=ORG_CHANNELS.find(x=>x.channel===ch)?.count||0
  chips.push({kind:'channel',key:ch,label:`${ch}渠道 · 全部`,count:cnt})
 })
 c.types.forEach(tk=>{
  const [ch,tp]=tk.split('::')
  const cnt=ORG_CHANNELS.find(x=>x.channel===ch)?.types.find(y=>y.type===tp)?.count||0
  chips.push({kind:'type',key:tk,label:`${ch} / ${tp}`,count:cnt})
 })
 c.positions.forEach(n=>{
  const info=ORG_POS_BY_NAME[n]
  chips.push({kind:'pos',key:n,label:n,sub:info?`${info.channel} · ${info.type}`:'',count:1})
 })
 return {mode:'custom',total:set.size,chips}
}
function scopeTextSummary(sc){
 const sum=summarizePosScope(sc)
 if(sum.mode==='all')return '全体内部员工'
 if(!sum.chips.length)return '未配置岗位'
 const head=sum.chips.slice(0,2).map(x=>x.label).join('、')
 return sum.chips.length>2?`${head} 等（共 ${sum.total} 岗）`:`${head}（${sum.total} 岗）`
}

// 自定义多级标签树（支持多个专题根体系，最多 4 级：L1 → L2 → L3 → L4）
const DEFAULT_TAG_TREES=[
 {id:'t-mkt',name:'营销与专题活动',desc:'跨目录聚合新品上市、车展、季节专项等运营主题',children:[
  {id:'t-mkt-26',name:'2026 新品上市',children:[
   {id:'t-mkt-26-su7',name:'新一代 SU7 上市',children:[
    {id:'t-mkt-26-su7-1',name:'展厅静态品鉴',children:[]},
    {id:'t-mkt-26-su7-2',name:'核心配置答疑',children:[]},
    {id:'t-mkt-26-su7-3',name:'锁单权益口径',children:[]}
   ]},
   {id:'t-mkt-26-yu7',name:'小米 YU7 预热',children:[
    {id:'t-mkt-26-yu7-1',name:'家庭空间卖点',children:[]},
    {id:'t-mkt-26-yu7-2',name:'竞品对比口径',children:[]}
   ]}
  ]},
  {id:'t-mkt-season',name:'季节与节假日专项',children:[
   {id:'t-mkt-win',name:'冬季用车关怀',children:[
    {id:'t-mkt-win-1',name:'低温续航答疑',children:[]},
    {id:'t-mkt-win-2',name:'冬季保养提醒',children:[]}
   ]},
   {id:'t-mkt-show',name:'车展接待专项',children:[
    {id:'t-mkt-show-1',name:'展台话术',children:[]},
    {id:'t-mkt-show-2',name:'线索留资指引',children:[]}
   ]}
  ]}
 ]},
 {id:'t-scene',name:'门店高频专题',desc:'面向一线开业筹备、晨会宣贯与高发客诉的跨目录专题聚合',children:[
  {id:'t-sc-open',name:'开业筹备必读',children:[
   {id:'t-sc-open-1',name:'新店展厅规范',children:[
    {id:'t-sc-open-1a',name:'试驾路线报备',children:[]},
    {id:'t-sc-open-1b',name:'晨会执行标准',children:[]}
   ]}
  ]},
  {id:'t-sc-comp',name:'高发异议与客诉',children:[
   {id:'t-sc-comp-deliv',name:'交付延期安抚',children:[
    {id:'t-sc-comp-d1',name:'改约沟通话术',children:[]},
    {id:'t-sc-comp-d2',name:'升级报备路径',children:[]}
   ]},
   {id:'t-sc-comp-svc',name:'备件与维保异议',children:[
    {id:'t-sc-comp-s1',name:'加急调拨说明',children:[]},
    {id:'t-sc-comp-s2',name:'三包边界说明',children:[]}
   ]}
  ]}
 ]}
]
function ensureTagTrees(){
 db.tagTrees||=structuredClone(DEFAULT_TAG_TREES)
 return db.tagTrees
}
function findTagNode(id,nodes=ensureTagTrees(),path=[],level=1,parent=null){
 for(const n of nodes){
  const curPath=[...path,n]
  if(n.id===id)return {node:n,level,path:curPath,parent,siblings:nodes}
  if(n.children?.length){
   const hit=findTagNode(id,n.children,curPath,level+1,n)
   if(hit)return hit
  }
 }
 return null
}
function countTagNodes(nodes=ensureTagTrees()){
 return nodes.reduce((s,n)=>s+1+countTagNodes(n.children||[]),0)
}

const DEFAULT_DIR_RULES={
 prod:{
  owner:'张敏（产品营销负责人）',coOwners:['王雪（商政编制组长）'],
  approvalFlow:'standard',
  editScope:{mode:'custom',channels:[],types:['总部::产品与营销类','总部::知识与培训运营类'],positions:['技术专员']},
  reviewRoles:['目录负责人','业务复核岗'],
  viewScopeObj:{mode:'all',channels:[],types:[],positions:[]},
  defaultScenes:['ai','study'],defaultAuthority:'standard',defaultReviewCycle:180,
  requireEndDate:false,requireRef:false,enableCars:true,minorAutoPublish:true
 },
 sales:{
  owner:'王雪（商政编制组长）',coOwners:['张敏（产品营销负责人）'],
  approvalFlow:'policy',
  editScope:{mode:'custom',channels:[],types:['总部::政策与合规风控类'],positions:['总部运营','产品营销专家']},
  reviewRoles:['目录负责人','业务复核岗','政策合规终审'],
  viewScopeObj:{mode:'custom',channels:['销售'],types:['总部::产品与营销类','总部::知识与培训运营类'],positions:['交付专员']},
  defaultScenes:['ai','study'],defaultAuthority:'official',defaultReviewCycle:30,
  requireEndDate:true,requireRef:true,enableCars:true,minorAutoPublish:false
 },
 deliv:{
  owner:'陈晨（交付运营负责人）',coOwners:[],
  approvalFlow:'standard',
  editScope:{mode:'custom',channels:[],types:['交付::交付中心运营类'],positions:['总部运营']},
  reviewRoles:['目录负责人','业务复核岗'],
  viewScopeObj:{mode:'custom',channels:['交付'],types:['销售::销售管理与支持类'],positions:['零售顾问']},
  defaultScenes:['ai','study'],defaultAuthority:'official',defaultReviewCycle:180,
  requireEndDate:false,requireRef:false,enableCars:false,minorAutoPublish:true
 },
 after:{
  owner:'刘畅（技术支持负责人）',coOwners:['韩梅（客服支持负责人）'],
  approvalFlow:'standard',
  editScope:{mode:'custom',channels:[],types:['服务::服务中心管理类'],positions:['总部运营','技术专员','客服专员']},
  reviewRoles:['目录负责人','技术/客服专业复核'],
  viewScopeObj:{mode:'custom',channels:['服务'],types:[],positions:['门店店长']},
  defaultScenes:['ai','study'],defaultAuthority:'standard',defaultReviewCycle:90,
  requireEndDate:false,requireRef:false,enableCars:true,minorAutoPublish:true
 },
 ops:{
  owner:'林主编（总部运营负责人）',coOwners:['田老师（政策专项终审）'],
  approvalFlow:'policy',
  editScope:{mode:'custom',channels:[],types:['总部::知识与培训运营类','总部::政策与合规风控类'],positions:[]},
  reviewRoles:['目录负责人','政策合规终审'],
  viewScopeObj:{mode:'all',channels:[],types:[],positions:[]},
  defaultScenes:['study'],defaultAuthority:'official',defaultReviewCycle:90,
  requireEndDate:false,requireRef:true,enableCars:false,minorAutoPublish:false
 }
}
const EDIT_ROLE_POOL=['总部运营','技术专员','客服专员','门店店长']
const REVIEW_ROLE_POOL=['目录负责人','业务复核岗','技术/客服专业复核','政策合规终审']
const APPROVAL_FLOWS={
 policy:{id:'policy',name:'管理与政策类分级审批（4 级）',short:'政策 4 级审',steps:[
  {id:'owner',label:'起草提交',roleHint:'编制岗位'},
  {id:'prep',label:'初审与会签',roleHint:'业务复核岗'},
  {id:'dept',label:'目录负责人审批',roleHint:'目录负责人'},
  {id:'special',label:'合规终审并发布',roleHint:'政策合规终审'}
 ]},
 standard:{id:'standard',name:'标准流程与手册审批（3 级）',short:'标准 3 级审',steps:[
  {id:'owner',label:'起草提交',roleHint:'编制岗位'},
  {id:'prep',label:'业务复核',roleHint:'业务复核岗'},
  {id:'dept',label:'目录负责人终审发布',roleHint:'目录负责人'}
 ]},
 light:{id:'light',name:'高频 QA 与话术快审（2 级）',short:'快审 2 级审',steps:[
  {id:'owner',label:'起草提交',roleHint:'编制岗位'},
  {id:'prep',label:'格式与口径审核发布',roleHint:'审核岗位'}
 ]}
}
function ensureDirRules(){
 db.dirRules||=structuredClone(DEFAULT_DIR_RULES)
 return db.dirRules
}
function ensureCustomTemplates(){
 db.customTemplates||=[]
 return db.customTemplates
}
function dirRuleOf(id){
 const rules=ensureDirRules()
 const child=flatFolders().find(f=>f.id===id)
 const formatRule=(base,own)=>{
  const merged={...base,...own}
  const viewScopeObj=normalizePosScope(merged.viewScopeObj||(merged.viewScope==='custom'?{mode:'custom',channels:[],types:[],positions:merged.viewPositions||[]}:{mode:'all'}))
  const editScope=normalizePosScope(merged.editScope||{mode:'custom',channels:[],types:[],positions:merged.editRoles||['总部运营']})
  const viewSet=resolveScopeSet(viewScopeObj)
  const editSet=resolveScopeSet(editScope)
  const viewScope=viewScopeObj.mode
  const viewPositions=viewScope==='all'?[...ALL_POS_NAMES]:ALL_POS_NAMES.filter(n=>viewSet.has(n))
  const editRoles=EDIT_ROLE_POOL.filter(n=>editSet.has(n))
  const reviewRoles=merged.reviewRoles?.length?merged.reviewRoles:['目录负责人','部门授权审核人']
  return {
   ...merged,
   dept:merged.dept||'总部运营部',
   owner:merged.owner||DIR_OWNER_CANDIDATES[0],
   coOwners:merged.coOwners||[],
   approvalFlow:merged.approvalFlow||'standard',
   editScope,
   editRoles:editRoles.length?editRoles:['总部运营'],
   reviewRoles,
   viewScope,
   viewScopeObj,
   viewPositions,
   viewTotal:viewSet.size,
   editTotal:editSet.size,
   manageGroup:scopeTextSummary(editScope),
   reviewGroup:reviewRoles.join(' / '),
   viewGroup:scopeTextSummary(viewScopeObj),
   defaultScenes:Array.isArray(merged.defaultScenes)&&merged.defaultScenes.length?[...merged.defaultScenes]:['ai','study'],
   defaultAuthority:merged.defaultAuthority||'standard',
   defaultReviewCycle:+merged.defaultReviewCycle||90,
   requireEndDate:!!merged.requireEndDate,
   requireRef:!!merged.requireRef,
   enableCars:merged.enableCars!==false,
   minorAutoPublish:!!merged.minorAutoPublish
  }
 }
 if(!child){
  const r=formatRule(DEFAULT_DIR_RULES[id]||DEFAULT_DIR_RULES.ops,rules[id]||{})
  return {...r,isChild:false,inherited:false,parentOwner:r.owner,parentName:''}
 }
 const pDef=DEFAULT_DIR_RULES[child.parent]||DEFAULT_DIR_RULES.ops
 const pRaw={...pDef,...(rules[child.parent]||{})}
 const cRaw=rules[id]
 const isCustom=!!(cRaw&&(cRaw.customRule||cRaw.owner||cRaw.dept||cRaw.viewScopeObj||cRaw.editScope||cRaw.viewScope||cRaw.reviewRoles?.length))
 if(!isCustom){
  const r=formatRule(pDef,pRaw)
  return {...r,isChild:true,inherited:true,parentOwner:r.owner,parentName:child.parentName}
 }
 const r=formatRule(pRaw,cRaw)
 return {...r,isChild:true,inherited:false,parentOwner:pRaw.owner,parentName:child.parentName}
}
function approvalFlowFor(a){
 const tplId=a?.tpl||(typeof tplOf==='function'?tplOf(a).id:'manual')
 if(tplId==='policy'||tplId==='sop')return APPROVAL_FLOWS.policy
 if(['material','trouble','troubleshoot'].includes(tplId))return APPROVAL_FLOWS.standard
 return APPROVAL_FLOWS.light
}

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
 {id:129,d:0,tpl:'policy',folder:'sales-fin',granularity:'standard',type:'政策通知',title:'【已过期】10 月限时 3 年 0 息金融贴息方案',m:'新一代 SU7',cars:['新一代 SU7'],positions:['零售顾问','DCC专员','门店店长'],kps:['KP-S01'],replacedBy:104,v:'1.0',hits:1890,tags:'10月免息 3年0息 免息 金融贴息 金融方案 0息 低息',answer:'该 10 月限时 3 年 0 息活动已于 2026-10-31 结束，当前不得再向客户承诺或引用此金融方案，请以当月最新订单金融页为准。',steps:[],say:'',redline:'本方案已失效！严禁以“10月3年0息还能申请”为由诱导客户下订。',tplData:{eligibility:'原限 2026-10-01 至 2026-10-31 期间完成锁单的订单。',exceptions:'逾期锁单或改配导致重新锁单的订单均不适用。',enforcement:'搜索命中自动弹出红色禁言拦截条。'},ref:'营销金融政策 2026-10（已失效）',area:'全国',end:'2026-10-31',date:'2026-10-01',reviewCycle:30,nextReviewAt:'2026-10-31',owner:'产品营销部',srcType:'政策同步',customerType:'通用',internalOnly:true,scenes:['ai'],authority:'official',regionNotes:{},roleNotes:{},past:[],down:6},
 {id:130,d:0,tpl:'script',folder:'sales-comp',granularity:'qa',type:'销售话术',title:'【3月销冠分享】面对客户“等改款再等等”3步破局打法',m:'通用',cars:['新一代 SU7','YU7'],positions:['零售顾问','DCC专员','试驾专员'],restrictPositions:true,kps:['KP-S01'],v:'1.0',hits:920,tags:'销冠分享 改款 等车 观望 留存话术 经验专栏',answer:'上海静安销冠实战三步法：先共情“担心买完就出新款”，再核算当前真实可享权益与交付排产节奏，最后邀请周末带家人复看实车做动态对比，把远期观望拉回当下决策窗口。',steps:['第一步 共情接住｜肯定客户对比谨慎很理性，不硬顶“不可能改款”。','第二步 算权益账｜用当期在手订单权益与交车周期做确定性对比。','第三步 锁下一次接触｜邀约周末二次到店试乘对比，保持热线索跟进。'],say:'理解您担心买了没多久就调整配置，咱们不妨先把今天确定能享到的现车周期与权益算清楚，再对比等不确定节点的时间成本。',redline:'',tplData:{objection:'“我听网上说马上要微调改款了，先不着急定，等一等再看。”'},ref:'3月华东销冠李华实战分享课 · 第 2 节',area:'全国',start:'2026-12-01',end:'2027-02-28',date:'2026-12-14',reviewCycle:60,nextReviewAt:'2027-02-12',owner:'销售培训组',srcType:'总部直发',customerType:'通用',internalOnly:true,scenes:['retail_topic','study'],authority:'experience',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:131,d:0,tpl:'script',folder:'sales-comp',granularity:'qa',type:'销售话术',title:'【销冠实战案例】周末试驾邀约高转化开场白与异议应对',m:'新一代 SU7',cars:['新一代 SU7'],positions:['零售顾问','DCC专员','试驾专员'],restrictPositions:true,kps:['KP-P01'],v:'1.0',hits:680,tags:'试驾邀约 周末试驾 开场白 销冠实战 经验打法',answer:'销冠实操建议：周四下午至周五上午发出「错峰路线+专属体验官」具体时段邀约，避免问“周末有空来吗”，而是给两个具体时段二选一，到店邀约转化提升明显。',steps:['时段二选一｜“周六上午 10:30 或周日下午 3:00，哪个时段方便为您留车？”','给足体验理由｜突出静安/朝阳错峰体验路线与制动脚感实测。'],say:'张先生您好，这周六上午 10:30 和周日下午 3:00 我手里刚好有两段错峰试驾车档期，您更方便哪个时段带家人过来实际感受下？',redline:'',tplData:{objection:'“先不试驾了，等我真正决定买再约吧。”'},ref:'销冠经验萃取 · 邀约转化专题',area:'全国',start:'2026-12-01',end:'2027-03-01',date:'2026-12-13',reviewCycle:60,nextReviewAt:'2027-02-11',owner:'销售培训组',srcType:'总部直发',customerType:'通用',internalOnly:true,scenes:['ai','retail_topic','study'],authority:'experience',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:132,d:0,tpl:'policy',folder:'sales-td',granularity:'standard',type:'合规红线',title:'试驾突发事故、违章与紧急避险处置规范',m:'通用',cars:['全车系'],positions:['试驾专员','门店店长'],kps:['KP-T04'],v:'1.0',hits:410,tags:'试驾事故 突发避险 刮擦 违章 紧急上报 试驾安全',answer:'试驾中发生刮擦、事故或违章时，必须坚持“人车安全第一、现场取证留痕、第一时间上报店长/主管、严禁私了隐瞒”。先开启双闪并放置三角警示牌，确认人员无伤后再配合交警与保险流程。',steps:['安全避险｜靠边停车、开启双闪、放置三角牌，优先保障客户与同行人员安全。','取证上报｜拍摄事故全景与局部细节，留存行车记录仪视频，5 分钟内电话上报门店店长。','安抚交接｜全程保持冷静专业，不与第三方争执，由店长接手理赔与客户回程安排。'],say:'您先别着急，人员安全最重要。请您先在安全区域稍候，我马上开启双闪、做好现场保护并联系店长和保险协同处理。',redline:'严禁隐瞒轻微刮擦不走上报流程；严禁在现场与第三方发生争执；严禁私下垫付或口头承诺免责。',tplData:{eligibility:'所有带教试驾及动态体验过程中发生突发事故、刮擦、故障或违章的场景。',exceptions:'涉及人员受伤或重大道路交通事故，立即拨打 120 / 122 并在保护现场后同步上报总部安全组。',enforcement:'门店店长须在 2 小时内完成内部事故初报与行车记录封存。'},ref:'试驾安全与应急处置手册 T-04',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'产品营销部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:133,d:3,tpl:'policy',folder:'ops-comp',granularity:'standard',type:'合规红线',title:'授权渠道合规、价格红线与禁止飞单管理规范',m:'通用',cars:['全车系'],positions:['门店店长','零售顾问'],kps:['KP-C03'],v:'1.0',hits:380,tags:'授权渠道 价格红线 飞单 私下返现 窜货 促销海报',answer:'所有直营与授权门店必须严格执行全国统一官方价格与权益口径，严禁私下返现、赠送未授权精品、跨区窜货飞单或使用未经总部审核的自制促销物料。',steps:['透明报价｜所有报价与权益须与小米汽车官方订单页一致，不得口头承诺额外折让。','物料审核｜对外投放的海报、直播话术及优惠说明须经总部品牌/法务审核备案。','违规上报｜发现疑似飞单或私下返利行为，须立即通过合规渠道上报总部运营部核查。'],say:'我们的车辆售价和当期官方权益全国统一、公开透明，您可以直接在官方 App 核对每一项配置和补贴明细。',redline:'严禁口头承诺私下返现或送未授权精品；严禁跨区域飞单窜货；严禁使用未审核的自制促销海报。',tplData:{eligibility:'全国直营门店及授权经销体系全部销售、门店管理岗位。',exceptions:'官方专项区域活动或经总部书面审批的清库/试驾车处置政策除外。',enforcement:'一经核实违规飞单或私下返现，按渠道管理红线予以扣罚直至终止授权。'},ref:'渠道合规与价格红线管理规范 C-03',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'总部运营部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:134,d:2,tpl:'policy',folder:'after-diag',granularity:'standard',type:'合规红线',title:'新能源高压电安全、维修工位与钣喷 EHS 环保规范',m:'通用',cars:['全车系'],positions:['技术专员','备件专员','门店店长'],kps:['KP-A03'],v:'1.0',hits:360,tags:'高压电安全 断电验电 上锁挂牌 绝缘防护 钣喷 EHS 危废',answer:'开展高压系统检修前必须严格执行“资质核验、断电等待、绝缘验电、上锁挂牌（LOTO）”四步法，全程穿戴合格绝缘防护具；钣喷及维保作业产生的废机油、废电池、漆渣须分类入危废间并登记台账。',steps:['资质与防护｜作业前确认高压作业资质有效，检查绝缘手套、绝缘鞋与护目镜完好并穿戴齐全。','断电验电｜断开维修开关并等待放电，使用经检定的万用表验电确认零电压后执行上锁挂牌。','危废闭环｜废油液、废动力电池包、含漆耗材严禁混放，日清日结入危废库并留存转运联单。'],say:'本次涉及高压系统检修，我们将严格按断电验电和上锁挂牌流程完成双人复核后方可作业，确保人员与车辆安全。',redline:'严禁未按规断电验电即作业；严禁无高压资质或防护具不全上岗；严禁危废混放或私自倾倒。',tplData:{eligibility:'售后服务中心、销交服综合中心及钣喷中心相关技术与仓储管理岗位。',exceptions:'无例外。涉及动力电池热失控预警须立即疏散并启动消防应急预案。',enforcement:'门店店长及 EHS 专员每周巡检一次工位与危废台账，红线违章立即停工整改。'},ref:'售后高压电安全与 EHS 环保操作规程 A-03',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'服务支持部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:135,d:3,tpl:'policy',folder:'ops-comp',granularity:'standard',type:'合规红线',title:'客户隐私保护、信息安全与飞书协作合规规范',m:'通用',cars:['全车系'],positions:ALL_POS_NAMES,kps:['KP-O04'],v:'1.0',hits:490,tags:'客户隐私 个人敏感信息 脱敏 信息安全 飞书合规 外泄 账号回收',answer:'全员必须严守客户个人敏感信息（手机号、身份证、车架号、住址）最小化采集与脱敏原则；严禁在公共群发送未脱敏表格或截图外传内部受控文档，离职/转岗人员须当日收回飞书及业务系统权限。',steps:['脱敏传输｜跨部门协作或群内沟通涉及客户信息时，手机号保留前三后四、身份证与车架号须打码脱敏。','权限控制｜内部政策红线与未发布资料严禁截图发给客户或上传外部网盘，飞书文档严格按岗位授权。','离职回收｜门店店长在人员异动/离职当日发起账号与群聊权限回收工单并确认完成。'],say:'为了保护您的隐私安全，我们仅会在官方系统内按业务必需范围采集和留存您的资料，不会向任何无关第三方泄露。',redline:'严禁截图将内部受控/红线备注发给客户；严禁把含完整车架号或身份证的表格发至公共群；严禁离职人员账号未及时回收。',tplData:{eligibility:'小米汽车销交服全域全岗位员工及驻店协作人员。',exceptions:'仅在客户本人授权或依法配合监管/司法机关核验时，按合规流程提供必要信息。',enforcement:'信息安全违规定性为一级合规红线，涉事门店及责任人纳入季度合规问责。'},ref:'客户隐私与飞书信息安全管理规范 O-04',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'总部运营部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:136,d:0,tpl:'qa',folder:'prod-yu7',granularity:'qa',type:'高频 QA',title:'YU7 家庭空间对比与选配 Q&A',m:'YU7',cars:['YU7'],positions:['零售顾问','DCC专员','试驾专员'],kps:['KP-P02'],v:'1.0',hits:740,tags:'YU7 家庭空间 前备箱 后排座椅 选配对比 露营 婴儿车',answer:'接待家庭客户时，优先结合 141 L 电动前备箱、后排乘坐宽度与放倒储物能力做场景演示，再根据通勤里程与雨雪四驱需求对比标准版（后驱）、Pro 与 Max（四驱）。',steps:['确认用车场景｜询问日常几人出行、是否有儿童安全座椅或婴儿车装载需求。','实车体验动线｜依次打开 141 L 电动前备箱与后排空间，现场感受进出与腿部余量。','选配建议｜单城通勤可重点看标准版后驱，高频高速或湿滑路面家庭客户可对比 Pro/Max 四驱。'],say:'如果平时全家周末出行比较多，我们可以先把婴儿车或登机箱放进前备箱和后备厢实际试试，再结合您的通勤里程一起看后驱和四驱怎么选更合适。',redline:'严禁在未核对当前车型批次前口头承诺未发布的改款配置或选装包赠品。',tplData:{condition:'适用于面向家庭出行客群讲解小米 YU7 空间表现与版本选配的高频问答场景。'},ref:'小米 YU7 家庭选车与选配答疑手册',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'产品营销部',srcType:'一线盲区沉淀',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:137,d:0,tpl:'manual',folder:'prod-ultra',granularity:'material',type:'产品手册',title:'SU7 Ultra 赛道选装与交付注意事项',m:'SU7 Ultra',cars:['SU7 Ultra'],positions:['零售顾问','试驾专员','交付专员'],kps:['KP-P02'],v:'1.0',hits:685,tags:'SU7 Ultra 赛道选装 碳纤维尾翼 高性能胎 交付验收 碳陶刹车',answer:'SU7 Ultra 涉及高性能轮胎、碳纤维尾翼及赛道选装组件时，销售下订与交付验车均须逐项核对选装清单，明确不同轮胎与尾翼组合对应的标称续航口径及日常养护提示。',steps:['核对选装清单｜下单与交付前逐项确认轮胎类型、碳纤维尾翼与制动套件选装状态。','提示续航差异｜向客户清晰区分长续航胎与高性能胎组合下的标称续航口径。','交付使用交代｜说明低底盘通过性、高性能胎低温抓地特性与正规赛道体验安全要求。'],say:'这台 SU7 Ultra 的轮胎和尾翼选装组合会直接影响标称续航和日常驾驶感受，我们在下单与交付时会逐项为您核对清单，并提醒日常通行与养护要点。',redline:'严禁承诺公共道路可开展极限赛道驾驶测试；严禁忽略轮胎/尾翼选装直接套用最高续航值。',tplData:{batch:'SU7 Ultra 现款公开选装与交付指引',highlights:'覆盖高性能胎、碳纤维尾翼组合续航核对、低底盘通过性提示与交付点检确认项。'},ref:'SU7 Ultra 产品选装与交付规范',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'产品营销部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:138,d:0,tpl:'script',folder:'sales-comp',granularity:'qa',type:'销售话术',title:'800V 高压快充与冬季低温续航安抚话术',m:'新一代 SU7',cars:['新一代 SU7','YU7'],positions:['零售顾问','DCC专员','试驾专员'],kps:['KP-P01'],v:'1.0',hits:810,tags:'800V 高压快充 冬季补能 低温续航 安抚话术 电池预热',answer:'面对客户担心冬季快充变慢或低温续航下降，先肯定关注点，再结合实际桩端功率、电池热管理预热策略与日常通勤习惯做通俗说明，不承诺固定充电分钟数或固定续航折扣。',steps:['共情接住｜认可北方/冬季客户对补能效率的关切。','解释条件｜说明快充功率受充电桩最大输出、电池温度与起始电量共同影响。','给出习惯建议｜建议利用 App 远程预热或车机导航至快充站自动预热，提升冬季补能体验。'],say:'冬天低温下电池活性确实会受到影响，补能速度也会同时取决于充电桩功率和电池温度。平时出发前可以用 App 提前预热座舱和电池，或者导航去快充站途中自动预热，体验会顺畅很多。',redline:'严禁承诺“任何第三方快充桩都能 15 分钟充满”；严禁虚报冬季零下环境固定续航公里数。',tplData:{objection:'“听说冬天电车不仅掉电快，快充也特别慢，会不会耽误赶路？”',strategy:'用通俗语言说明桩端功率+电池温度双要素，引导体验远程预热与导航预热功能。',nextAction:'邀请客户进车机查看充电地图与热管理预热入口，并预约实际路线体验。'},ref:'冬季补能与续航异议应答卡 2026',area:'全国',end:'',date:'2026-12-13',reviewCycle:90,nextReviewAt:'2027-03-13',owner:'销售培训组',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{北京:'北方冬季室外停放建议重点介绍出发前 App 预约加热与地库补能方案。'},roleNotes:{},past:[],down:0},
 {id:139,d:0,tpl:'sop',folder:'sales-td',granularity:'standard',type:'流程 SOP',title:'试驾路线变更与雨雪天气安全发车规范',m:'通用',cars:['全车系'],positions:['试驾专员','门店店长'],kps:['KP-T04'],v:'1.0',hits:560,tags:'雨雪试驾 路线变更 安全发车 湿滑路面 熔断停发 试驾管理',answer:'遇雨雪、冰雹、大雾或道路施工导致原报备试驾路线存在安全隐患时，门店店长须先评估是否启动路线临时变更或暂停动态试驾，发车前完成胎压、雨刮、除雾与制动自检，并书面告知客户速度与模式限制。',steps:['气象与路况评估｜每 2 小时巡查天气与路线积水/结冰情况，必要时立即切至备选安全路线或停发。','车况复核｜发车前检查胎压、雨刮、前后挡除雾及行车记录仪存储状态。','客户告知｜明确提示湿滑路面车速控制要求，严禁开启高风险运动模式演示急加速或急变道。'],say:'今天路面比较湿滑，为了保障您的安全，我们将沿更平稳的备选试驾路线体验，并提前帮您打开除雾和舒适驾驶模式。',redline:'严禁在道路结冰、强降雨能见度不足条件下强行发车；严禁未经店长报备擅自变更试驾路线。',tplData:{prereq:'门店已备妥主备两条报备试驾路线，且店长完成当日气象与路况评估。',verify:'试驾日志登记当日路线编号、天气状态与车况点检勾选记录。',exception:'遇暴雨、积水没过轮毂下沿或路面积冰，立即熔断暂停动态试驾，改为展厅静态体验。'},ref:'门店试驾安全运行与极端天气处置 SOP',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'产品营销部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{'门店店长':'极端天气预警发布后 30 分钟内完成全店试驾排班调整与记录备案。'},past:[],down:0},
 {id:140,d:3,tpl:'policy',folder:'ops-comp',granularity:'standard',type:'合规红线',title:'授权门店报价透明化与禁飞单十条红线',m:'通用',cars:['全车系'],positions:['门店店长','零售顾问'],kps:['KP-C03'],v:'1.0',hits:495,tags:'报价透明 禁飞单 十条红线 私下返利 窜货 授权门店 渠道纪律',answer:'授权门店须做到官方指导价透明公示、权益与订单条款一致、严禁飞单窜货与私下返现。对于违规口头承诺、捆绑收费或跨区域挖单行为，一经查实按十条渠道红线从严问责。',steps:['公开公示｜展厅报价牌与官方 App 同步一致，不得隐藏任何必选费用或虚构限时涨价。','严禁捆绑｜不得强制搭售未授权装潢精品、保险或高息金融方案。','线索保护｜严格遵守区域线索归属规则，严禁通过第三方渠道私下飞单或返现截流。'],say:'我们门店执行全国统一官方报价，所有车价、选装和当期权益都可以在您的官方订单页面逐项查验，没有任何隐性捆绑收费。',redline:'严禁私下返现或承诺未授权精品抵扣车价；严禁跨区飞单窜货；严禁强制搭售金融/保险。',tplData:{eligibility:'全国所有授权经销门店与直营门店销售、店长及运营支持岗位。',exceptions:'仅经总部渠道合规部书面批准的专项区域营销活动可按备案范围执行。',enforcement:'按渠道十条红线月度暗访与订单抽检，触犯飞单或私下返现直接触发黄牌/取消授权机制。'},ref:'渠道报价透明化与禁飞单十条红线',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'总部运营部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:141,d:2,tpl:'sop',folder:'after-diag',granularity:'standard',type:'流程 SOP',title:'高压维修下电挂牌与钣喷危废暂存操作卡',m:'通用',cars:['全车系'],positions:['技术专员','备件专员','门店店长'],kps:['KP-A03'],v:'1.0',hits:440,tags:'高压下电 上锁挂牌 验电 绝缘工具 钣喷危废 废机油 环保台账',answer:'高压作业严格执行“双人复核、断电等待、零压验电、上锁挂牌”操作卡；钣喷与维保产出的废机油、含漆抹布、废动力电池包须分类密封贴标，当日转入合规危废暂存间并登记联单。',steps:['工位隔离｜拉设高压作业警示带，放置绝缘急救钩与专用灭火器具。','下电验电｜穿戴合格绝缘手套护目镜，断开维修开关等待放电，双人确认万用表零压后挂牌上锁。','危废入库｜废油液、废滤芯、废漆渣严禁混放或倾倒，密封贴标并完成危废间出入库双签。'],say:'本次维修涉及高压系统，我们已完成工位隔离、断电验电和双人上锁挂牌确认，确保作业全程安全规范。',redline:'严禁单人违规高压作业；严禁未验电即拆线；严禁危废与生活垃圾混放。',tplData:{prereq:'作业人员须持有有效低压/高压电工证，防护具与验电仪器在检定有效期内。',verify:'工单附高压下电双人复核照及危废暂存当日台账记录。',exception:'发现电池包冒烟、异味或漏液异常时，立即启动紧急疏散并按消防应急预案上报。'},ref:'售后高压作业与危废环保操作卡 A-03',area:'全国',end:'',date:'2026-12-13',reviewCycle:90,nextReviewAt:'2027-03-13',owner:'服务支持部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:142,d:3,tpl:'policy',folder:'ops-comp',granularity:'standard',type:'合规红线',title:'客户隐私脱敏录入与对外截屏五不准',m:'通用',cars:['全车系'],positions:ALL_POS_NAMES,kps:['KP-O04'],v:'1.0',hits:620,tags:'隐私脱敏 截屏五不准 个人信息 车架号打码 飞书群规范 数据安全',answer:'一线登记工单、案例或晨会复盘时须对客户姓名、手机号、证件号与完整车架号脱敏；严禁对外截屏流转内部受控文档、未发布政策、红线备注、客户清单与系统后台数据。',steps:['录入脱敏｜仅在官方业务系统记录必需信息，知识库与工单复盘统一脱敏处理。','截屏五不准｜不准截屏内部受控文档、不准截屏未发布价格政策、不准截屏红线备注、不准截屏含客户信息列表、不准传至非授权外部群。','异常处置｜一旦发生误发或疑似泄露，立即撤回并在 30 分钟内上报信息安全与门店店长。'],say:'您的联系方式与证件信息仅用于本次官方业务办理并受系统脱敏保护，不会在任何外部渠道泄露或二次传播。',redline:'严禁在外部社交平台或客户聊天中发送内部受控截屏；严禁在公共群传递未脱敏客户表格。',tplData:{eligibility:'全国直营与授权体系全体员工及外包协作人员。',exceptions:'无例外豁免。涉及监管协查须经法务与信息安全部书面审批。',enforcement:'信息安全巡检每双周开展一次，违反截屏五不准定性为一级合规红线。'},ref:'信息安全与对外截屏五不准规定',area:'全国',end:'',date:'2026-12-14',reviewCycle:90,nextReviewAt:'2027-03-14',owner:'总部运营部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {id:143,d:1,tpl:'script',folder:'deliv-exc',granularity:'qa',type:'销售话术',title:'交付延误主动同步与代步车升级安抚话术',m:'通用',cars:['全车系'],positions:['交付专员','客服专员','门店店长'],kps:['KP-D02'],v:'1.0',hits:695,tags:'交付延误 主动同步 代步车 关怀安抚 排期变更 客诉升级',answer:'一旦系统提示交付排期顺延，必须在客户主动催问前同步已确认原因、最新预计时间窗与下次沟通节点；情绪激动或连续延期客户须及时升级主管并评估代步车或出行关怀方案。',steps:['前置同步｜确认排期变更后第一时间主动致电或企微告知，不隐瞒不拖延。','方案给到｜清晰说明当下可提供的备选时段及门店关怀评估标准。','升级留痕｜单笔订单顺延超 7 天或客户明确不满时，同步升级交付主管并记录跟进纪要。'],say:'张先生您好，我主动来同步一下您的交车排期情况。由于物流排产调整，原定交车日需往后顺延几天，我理解您一直盼着提车的心情。目前我们已为您锁定优先排车，明天下午 16:00 前我会再次向您汇报最新节点，同时帮您申请门店出行关怀评估。',redline:'严禁在无系统确认依据下口头保证“三天内肯定能提车”；严禁擅自承诺超出总部标准的现金补偿。',tplData:{objection:'“我早就把旧车卖了，你们现在说交车要延误，这段时间我怎么通勤？”',strategy:'先共情道歉并确认客户真实出行急迫度，再给出确定的主动回访节点与合规关怀升级通道。',nextAction:'在交付工单标注高优跟进，当日同步交付主管评估代步或出行补贴资格。'},ref:'交付异常主动沟通与关怀安抚指引',area:'全国',end:'',date:'2026-12-13',reviewCycle:90,nextReviewAt:'2027-03-13',owner:'交付运营部',srcType:'总部直发',customerType:'通用',status:'已发布',regionNotes:{},roleNotes:{},past:[],down:0},
 {
  id: 144,
  d: 2,
  tpl: 'troubleshoot',
  folder: 'after-diag',
  granularity: 'standard',
  type: '排障引导',
  title: '蓝牙钥匙异常处理（线上客服）',
  m: '通用',
  cars: ['全车系'],
  positions: ['客服专员', '服务顾问', '技术专员', '门店店长'],
  kps: [],
  v: '1.0',
  hits: 120,
  tags: '蓝牙钥匙 数字钥匙 解锁异常 排障引导',
  answer: '适用于线上客服处理手机蓝牙钥匙靠近不解锁、换机重绑及共享钥匙异常，请按下方排障引导分步核查并复制轨迹。',
  steps: ['按手机系统核查权限与后台保活', '确认是否携带实体 NFC 卡片', '核验旧设备解绑与重绑/共享授权', '无备用钥匙应急解锁兜底'],
  say: '请您先确认手机 App 的蓝牙与定位权限均已开启，并留在车辆旁 1-2 米内稍作等待。',
  redline: '删除旧配对重新绑定属于高敏重置动作，必须先向客户确认无实体卡或无法即刻恢复。',
  tplData: {},
  troubleshoot: {
   emergencyText: '30秒应急救场：确认手机 App 保持后台运行，蓝牙与定位权限已开启，离车 1-2 米稍作等待。',
   tempNotice: null,
   q1: { label: '手机系统', options: [{ id: 'ios', label: 'iPhone' }, { id: 'mi', label: '小米' }, { id: 'hw', label: '华为' }, { id: 'android', label: '其他安卓' }] },
   q2: { label: '核心现象', options: [{ id: 'unlock', label: '靠近不解锁' }, { id: 'bind', label: '换机或绑定失败' }, { id: 'share', label: '共享钥匙异常' }] },
   steps: [
    {
     id: 'st_ios_unlock',
     title: '核查 iOS 定位权限为「始终」+「精确位置」',
     script: '请打开 iPhone 设置-隐私与安全性-定位服务-小米汽车，将定位设为「始终」并打开「精确位置」，同时确认蓝牙与后台 App 刷新均为开启状态。',
     why: 'iOS 系统在定位权限未设为「始终」或关闭后台刷新时，锁屏状态下会中断低功耗蓝牙靠近广播。',
     scope: 'this',
     q1: 'ios', q2: 'unlock',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [
      { kind: 'image', title: 'iOS 权限与定位服务设置指引', preset: 'ios_loc', desc: '确认定位设为始终并开启蓝牙' },
      { kind: 'demo_video', title: 'iOS 蓝牙与定位权限设置演示', preset: 'ios_perm', frames: ['步骤 1：打开 iPhone 系统设置-小米汽车', '步骤 2：将位置设为「始终」并开启「精确位置」', '步骤 3：确认蓝牙与后台 App 刷新开启后返回 App'] }
     ]
    },
    {
     id: 'st_mi_unlock',
     title: '核查小米澎湃 OS 省电策略为「无限制」并锁定后台',
     script: '请进入小米手机设置-应用设置-小米汽车 App，将省电策略改为「无限制」、开启自启动，并在最近任务界面下拉锁定 App 后台。',
     why: '小米澎湃 OS 激进省电会冻结蓝牙保活进程，关闭限制并锁定后台才能稳定维持靠近无感解锁。',
     scope: 'this',
     q1: 'mi', q2: 'unlock',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '小米澎湃 OS 省电策略与后台保活指引', preset: 'mi_bat', desc: '设置省电策略无限制与自启动保活' }]
    },
    {
     id: 'st_hw_unlock',
     title: '核查华为应用启动管理改为「手动管理」三项全开',
     script: '请进入华为手机设置-应用和服务-应用启动管理，找到小米汽车 App 关闭「自动管理」，改为「手动管理」并同时开启「允许自启动」「允许关联启动」「允许后台活动」三项开关。',
     why: '华为鸿蒙/EMUI 默认自动管理会在熄屏后终止蓝牙广播服务，必须手动开启三项启动权限才能保持蓝牙钥匙常驻。',
     scope: 'this',
     q1: 'hw', q2: 'unlock',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    },
    {
     id: 'st_and_unlock',
     title: '核查安卓「附近设备/蓝牙」权限与电池优化白名单',
     script: '请进入手机设置-应用管理-小米汽车，将「附近设备（蓝牙）」与「位置信息」权限设为始终允许，并在电池优化设置中将该 App 设为「不优化/允许后台高耗电」。',
     why: '安卓 12 及以上系统拆分了「附近设备」独立权限，若未授予或被系统电池优化限制，蓝牙扫描与靠近握手会被系统拦截。',
     scope: 'this',
     q1: 'android', q2: 'unlock',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    },
    {
     id: 'st2',
     title: '确认是否携带实体 NFC 卡片',
     script: '请问您随身是否携带有车辆实体 NFC 卡片或备用钥匙？如有卡片可先贴主驾 B 柱感应区应急解锁。',
     why: '轻量跳步判定：没带实体卡片时跳过本地删重绑步，直达无卡兜底流程。',
     scope: 'all_q1',
     q1: null, q2: 'unlock',
     redline: false, redlineText: '',
     altAction: 'jump', altLabel: '没带卡片 · 跳至无卡兜底', altTarget: 'st_nocard',
     media: [
      { kind: 'image', title: '实体 NFC 卡片贴卡感应区图示', preset: 'nfc_card', desc: '贴近主驾 B 柱感应区验卡解锁' },
      { kind: 'demo_video', title: '实体 NFC 卡片刷卡解锁演示', preset: 'nfc_unlock', frames: ['步骤 1：拿出实体 NFC 卡片', '步骤 2：对准主驾 B 柱感应区贴合', '步骤 3：停留 1-2 秒听蜂鸣声解锁车辆'] }
     ]
    },
    {
     id: 'st3',
     title: '删除旧解绑与重新绑定',
     script: '在手机 App 设为解绑蓝牙钥匙，并清除手机系统蓝牙已配对列表中该车机，重新发起绑定。',
     why: '清空过载握手缓存，重新建立 BLE 安全配对。',
     scope: 'all_q1',
     q1: null, q2: 'unlock',
     redline: true, redlineText: '已向客户确认删除配对操作并告知需重新绑定',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: 'NFC 贴卡解绑图示', preset: 'nfc_card', desc: '贴卡近场确认' }]
    },
    {
     id: 'st_ios_bind',
     title: '核查 iPhone 换机 iCloud 恢复未迁移证书并忽略旧蓝牙配对',
     script: '通过 iCloud 或快速开始换机后，安全钥匙证书不会自动迁移。请先在 iPhone 设置-蓝牙中点击旧车机记录右侧「i」选择「忽略此设备」，确认定位与蓝牙权限开启后再发起蓝牙钥匙绑定。',
     why: '苹果安全隔区密钥绑定硬件芯片，旧机迁移残留的蓝牙配对信息会阻塞新机安全握手。',
     scope: 'this',
     q1: 'ios', q2: 'bind',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: 'iOS 权限与定位服务设置指引', preset: 'ios_loc', desc: '确认新 iPhone 蓝牙与定位权限已开启' }]
    },
    {
     id: 'st_mi_bind',
     title: '核查小米换机迁移后重开澎湃 OS 蓝牙与无限制保活',
     script: '使用小米换机迁移后，请先在系统蓝牙列表取消旧车机配对，并重新进入设置-应用设置-小米汽车 App，确认蓝牙权限与省电策略「无限制」已重新生效，再发起绑定。',
     why: '小米换机助手迁移应用数据不会同步系统级省电白名单与硬件蓝牙密钥，需重新授权并重建配对。',
     scope: 'this',
     q1: 'mi', q2: 'bind',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '小米澎湃 OS 省电策略与后台保活指引', preset: 'mi_bat', desc: '确认新小米手机省电策略为无限制' }]
    },
    {
     id: 'st_hw_bind',
     title: '核查华为鸿蒙换机后重开应用启动手动管理与蓝牙权限',
     script: '华为手机克隆迁移后，请先在系统蓝牙中取消旧车机配对，进入应用启动管理将小米汽车改为「手动管理」三项全开并授予蓝牙与位置权限，再启动绑定流程。',
     why: '鸿蒙系统在换机后会重置应用后台启动策略与硬件安全凭据，必须重新放行权限后方可完成绑定。',
     scope: 'this',
     q1: 'hw', q2: 'bind',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    },
    {
     id: 'st_and_bind',
     title: '核查安卓新机「附近设备」与定位权限并清除旧蓝牙配对',
     script: '换机后请先在新安卓手机设置中授予小米汽车 App「附近设备（蓝牙）」与「始终定位」权限，删除系统蓝牙列表内残留车机记录，并确保网络畅通后重新绑定。',
     why: '安卓新机首次安装或迁移后默认拦截附近设备扫描，残留的旧蓝牙缓存也会导致密钥交换超时。',
     scope: 'this',
     q1: 'android', q2: 'bind',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    },
    {
     id: 'st_bind',
     title: '核验旧设备解绑与钥匙数量上限',
     script: '请确认旧手机已在 App 中删除蓝牙钥匙且当前绑定钥匙总数未超过上限，携带实体 NFC 卡在车内贴卡鉴权并重新发起绑定。',
     why: '换机未清理旧端配对、钥匙数量达上限或未通过实体卡鉴权会导致蓝牙密钥握手失败。',
     scope: 'all_q1',
     q1: null, q2: 'bind',
     redline: true, redlineText: '已确认客户在车内且已携带实体 NFC 卡片后再引导重绑',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: 'NFC 贴卡解绑图示', preset: 'nfc_card', desc: '车内贴卡鉴权重绑' }]
    },
    {
     id: 'st_ios_share',
     title: '核查被共享 iPhone 定位「始终」并点击激活共享钥匙',
     script: '请被共享人使用受邀账号登录 iPhone 端小米汽车 App，进入「钥匙管理」点击激活共享钥匙，并在系统设置确认定位已设为「始终」且蓝牙权限开启。',
     why: 'iPhone 接收共享邀请后需主动触发证书下载与激活，且定位权限不足会导致靠近无响应。',
     scope: 'this',
     q1: 'ios', q2: 'share',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: 'iOS 权限与定位服务设置指引', preset: 'ios_loc', desc: '确认被共享 iPhone 定位与蓝牙已开启' }]
    },
    {
     id: 'st_mi_share',
     title: '核查被共享小米手机登录受邀账号并放行省电无限制',
     script: '请确认被共享人小米手机已登录与主车主授权一致的受邀手机号，在 App 钥匙管理点击接收激活，并将小米汽车 App 省电策略设为「无限制」。',
     why: '小米手机若登录错账号或后台被省电限制拦截，会导致共享凭证无法同步或靠近失灵。',
     scope: 'this',
     q1: 'mi', q2: 'share',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '小米澎湃 OS 省电策略与后台保活指引', preset: 'mi_bat', desc: '放行被共享小米手机省电无限制' }]
    },
    {
     id: 'st_hw_share',
     title: '核查被共享华为手机手动管理后台并激活共享凭证',
     script: '请被共享人在华为手机登录受邀账号并在 App 接受共享钥匙激活，同时在设置-应用启动管理中将小米汽车改为「手动管理」三项全开。',
     why: '华为手机后台管控未放行时，共享钥匙下载后的后台蓝牙保活会被系统挂起。',
     scope: 'this',
     q1: 'hw', q2: 'share',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    },
    {
     id: 'st_and_share',
     title: '核查被共享安卓手机授予附近设备权限并激活共享凭证',
     script: '请被共享人在安卓手机登录受邀账号接受钥匙激活，同时授予小米汽车 App「附近设备（蓝牙）」与「位置」权限并加入电池优化白名单。',
     why: '安卓终端缺少附近设备权限或未点击接收激活时，共享数字钥匙无法下发至本地安全存储。',
     scope: 'this',
     q1: 'android', q2: 'share',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    },
    {
     id: 'st_share',
     title: '核验主账号共享授权状态与有效期',
     script: '请主车主打开小米汽车 App-车辆-钥匙管理，确认共享钥匙仍处于『已生效』状态且未过期，且未被重复收回或被其他设备顶掉。',
     why: '共享钥匙受主账号授权有效期及单端登录限制影响，过期或收回权限后会立即失效。',
     scope: 'all_q1',
     q1: null, q2: 'share',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    },
    {
     id: 'st_nocard',
     title: '无备用钥匙应急解锁兜底',
     script: '指导客户在 App 首页点击『远程解锁』并输入安全密码，确保紧急下先能用车。',
     why: '在本地蓝牙链路无法即刻恢复且无实体卡时保障出行。',
     scope: 'all',
     q1: null, q2: null,
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    }
   ]
  },
  ref: '售后服务故障排查指引 TS-01',
  area: '全国',
  end: '',
  date: '2026-12-15',
  reviewCycle: 90,
  nextReviewAt: '2027-03-15',
  owner: '服务支持部',
  srcType: '总部直发',
  customerType: '通用',
  status: '已发布',
  scenes: ['ai', 'study'],
  authority: 'standard',
  similarQs: ['蓝牙钥匙连不上怎么办', '蓝牙钥匙无法解锁', '蓝牙钥匙异常怎么处理', '蓝牙钥匙打不开车门'],
  regionNotes: {},
  roleNotes: {},
  past: [],
  down: 0
 },
 {
  id: 145,
  d: 2,
  tpl: 'troubleshoot',
  folder: 'after-diag',
  granularity: 'standard',
  type: '排障引导',
  title: '快充中途跳枪或无法启动充电排查',
  m: '通用',
  cars: ['全车系'],
  positions: ['客服专员', '服务顾问', '技术专员', '门店店长'],
  kps: [],
  v: '1.0',
  hits: 95,
  tags: '快充跳枪 充电故障 排障引导 充电桩',
  answer: '适用于线上客服及售后处理家充/超充/第三方桩中途跳枪与充电枪拔不下来异常，请按下方步骤核查。',
  steps: ['按桩类型核查供电/温控/协议或停充断电', '核查车端充电限值与桩端保护告警', '应急拉环机械解锁拔枪'],
  say: '请您先确认充电枪枪头已完全插紧，听到咔哒锁止声，稍等片刻再重新在屏幕或 App 启动充电。',
  redline: '拉动应急拉环解锁前必须先确认充电桩已停止供电断电，严禁带电拉拔。',
  tplData: {},
  troubleshoot: {
   emergencyText: '30秒应急救场：确认充电枪已完全插紧锁止，枪口无异物，仪表盘显示充电连接建立。',
   tempNotice: null,
   q1: { label: '桩类型', options: [{ id: 'home', label: '家充桩' }, { id: 'super', label: '超充桩' }, { id: 'third', label: '第三方桩' }] },
   q2: { label: '核心现象', options: [{ id: 'trip', label: '中途跳枪' }, { id: 'lock', label: '枪拔不下来' }] },
   steps: [
    {
     id: 'st_home_trip',
     title: '核查家充桩空开/接地指示灯与家庭预约功率限流',
     script: '请检查家充桩配电箱空气开关是否跳闸、桩身接地与故障指示灯颜色，并确认 App 内未开启错峰预约时段或较低电流限流。',
     why: '家充桩供电电压波动、接地阻值偏高或家庭错峰预约策略触发均会导致充电中途断开。',
     scope: 'this',
     q1: 'home', q2: 'trip',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '充电口锁止图卡', preset: 'charge_ring', desc: '核对充电灯环与家充桩状态指示' }]
    },
    {
     id: 'st_super_trip',
     title: '核查小米超充枪口温控、80% 充电上限与桩屏报错码',
     script: '请查看小米超充桩屏幕是否提示枪温过高、功率分配调整或具体故障码，同时核对车端中控屏充电上限是否设为 80% 已自动满停。',
     why: '大功率超充对枪口温控与车端 SOC 上限敏感，到达保护阈值或预设上限会主动停充保护。',
     scope: 'this',
     q1: 'super', q2: 'trip',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '充电口锁止图卡', preset: 'charge_ring', desc: '核对超充枪锁止与灯环状态' }]
    },
    {
     id: 'st_third_trip',
     title: '核查第三方桩协议握手兼容性、重新扫码并换相邻枪位复测',
     script: '第三方公共桩存在国标协议握手波动或单枪通信超时风险，请先停止订单并重新插紧扫码一次；若再次跳枪，优先更换相邻枪位或桩体复测以区分车端与桩端原因。',
     why: '排查单枪通讯超时或第三方桩固件兼容问题，快速区分车端与桩端原因。',
     scope: 'this',
     q1: 'third', q2: 'trip',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '充电口锁止图卡', preset: 'charge_ring', desc: '核对第三方桩插紧锁止与灯环状态' }]
    },
    {
     id: 'st_trip_check',
     title: '核查车端充电限值与桩端保护告警',
     script: '请帮我确认中控屏充电上限是否已达到设定值，查看充电枪头插针有无异物或水渍，以及桩屏是否有过温、过流或绝缘接地告警。',
     why: '车端 SOC 上限到达、插针接触不良或桩端保护阈值触发均会导致充电中途自动停止。',
     scope: 'all_q1',
     q1: null, q2: 'trip',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: []
    },
    {
     id: 'st_home_lock',
     title: '家充桩先在 App 或刷卡结束充电并尝试中控屏软解锁',
     script: '请先在小米汽车 App 点击「停止充电」或刷家充卡结束充电，确认指示灯熄灭后点击中控屏「解锁充电口」，轻推枪头后再外拔。',
     why: '家充桩需先结束订单并释放电子锁，先轻推消除机械卡滞再拔枪成功率最高。',
     scope: 'this',
     q1: 'home', q2: 'lock',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '充电口锁止图卡', preset: 'charge_ring', desc: '确认家充桩灯环熄灭后再软解锁' }]
    },
    {
     id: 'st_super_lock',
     title: '小米超充在桩屏/App 结算断电并尝试中控屏软解锁',
     script: '请先在小米超充桩屏幕或 App 订单页点击「结束充电」完成结算断电，确认桩屏显示已停止供电后，在中控屏点击「解锁充电口」并尝试拔枪。',
     why: '超充大电流场景下必须先完成桩端结算断电，电子锁才会响应车端软解锁指令。',
     scope: 'this',
     q1: 'super', q2: 'lock',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '充电口锁止图卡', preset: 'charge_ring', desc: '确认超充断电后中控软解锁' }]
    },
    {
     id: 'st_third_lock',
     title: '第三方桩联系桩企远程停充或按急停断电并尝试中控屏软解锁',
     script: '请先在第三方充电小程序结束订单；若平台卡死未断电，请致电桩身客服远程停充，或确认安全后按下桩体急停开关断电，再通过中控屏软解锁拔枪。',
     why: '第三方桩平台通信中断时车端无法单方面释放枪锁，必须先确保桩端物理或远程断电。',
     scope: 'this',
     q1: 'third', q2: 'lock',
     redline: false, redlineText: '',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [{ kind: 'image', title: '充电口锁止图卡', preset: 'charge_ring', desc: '确认第三方桩断电后再尝试拔枪' }]
    },
    {
     id: 'st2',
     title: '应急拉环机械解锁拔枪',
     script: '如充电枪软解锁后仍被卡住拔不出，确认充电桩已彻底断电后打开后备箱右侧检修盖板，按指示顺时针匀速拉动应急解锁拉环拔枪。',
     why: '机械强制解脱充电枪电磁锁。',
     scope: 'all_q1',
     q1: null, q2: 'lock',
     redline: true, redlineText: '已告知客户拉动应急拉环前必须先断开充电停止按钮并确认断电，严禁带电拉拔',
     altAction: 'none', altLabel: '', altTarget: '',
     media: [
      { kind: 'image', title: '充电口锁止图卡', preset: 'charge_ring', desc: '确认充电灯环熄灭断电后再拉环' },
      { kind: 'demo_video', title: '应急拉环操作视频', preset: 'charge_unlock', frames: ['1: 先确认充电桩停止供电断电', '2: 打开后备箱右侧检修盖找到绿色解锁拉环', '3: 匀速轻拉拉环即可拔枪'] }
     ]
    }
   ]
  },
  ref: '售后服务充电排障指引 TS-02',
  area: '全国',
  end: '',
  date: '2026-12-15',
  reviewCycle: 90,
  nextReviewAt: '2027-03-15',
  owner: '服务支持部',
  srcType: '总部直发',
  customerType: '通用',
  status: '已发布',
  scenes: ['ai', 'study'],
  authority: 'standard',
  similarQs: ['快充中途跳枪怎么办', '无法启动充电怎么处理', '快充跳枪怎么回事', '充电桩无法启动充电'],
  regionNotes: {},
  roleNotes: {},
  past: [],
  down: 0
 }
]

/* ========== 3. 初始化统一融合数据库 ========== */
// 培训类型默认值（培训配置维护）：类型决定默认目标指标、对照方式与观察周期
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
const DEFAULT_NEWBIE_STAGES=[
 {k:'pre',name:'训前阶段',task:'入职基础学习与测验',gate:'自动开通零售通权限 & 解锁新人训报名入口'},
 {k:'mid',name:'训中阶段',task:'近 2 期新人训内完成报名与实操',gate:'限报 2 次 · 逾期未报预警并关停零售通'},
 {k:'post',name:'训后阶段',task:'门店带教通关与实车检验',gate:'自动开通内部驾照权限'}
]
const NODE_KINDS=[
 {k:'learn',name:'学习',subs:['无','学堂内容','清河大学课程']},
 {k:'practice',name:'练习',subs:['无','有作业']},
 {k:'exam',name:'考试',subs:['无','有考试']},
 {k:'check',name:'检核',subs:['无','有检核']},
 {k:'signup',name:'报名任务',subs:['无','清河大学报名','线下班次培训']},
 {k:'drill',name:'情景演练',subs:['无','有情景演练']}
]

/* ========== 2.1 文章浏览台账种子（相对 today() 生成，确保近7天 / 近30天 / 全部筛选有区分度） ========== */
// [person, docId, daysAgo, source, views, hhmm]
// 口径说明：107 / 121 保持零浏览（供「零浏览沉睡文档」真实命中）；105 / 114 / 119 覆盖率 < 50%（供「低覆盖」真实命中）
const SEED_VIEW_PLAN=[
 [0,101,0,'AI搜问',3,'09:10'],[0,101,11,'知识中心',1,'14:20'],[0,101,35,'知识中心',1,'10:00'],
 [0,104,0,'定向必签',2,'10:05'],[0,108,1,'AI搜问',3,'15:30'],[0,112,3,'知识中心',1,'11:00'],
 [0,113,8,'知识中心',1,'16:10'],[0,117,5,'知识中心',1,'10:40'],[0,120,0,'AI搜问',1,'09:50'],
 [0,126,0,'AI搜问',2,'10:20'],[0,127,1,'定向必签',1,'17:00'],[0,130,2,'首页推荐',1,'13:15'],
 [0,131,3,'首页推荐',1,'19:20'],[0,122,2,'定向必签',2,'08:50'],
 [1,102,1,'学习项目',2,'08:45'],[1,102,17,'学习项目',1,'09:30'],[1,104,3,'定向必签',1,'09:20'],
 [1,106,2,'学习项目',2,'10:15'],[1,109,3,'知识中心',1,'14:00'],[1,114,4,'学习项目',1,'16:30'],
 [1,120,5,'知识中心',1,'15:40'],[1,122,0,'定向必签',2,'09:00'],
 [2,103,0,'AI搜问',2,'08:30'],[2,106,6,'知识中心',1,'10:00'],[2,110,0,'AI搜问',2,'09:40'],
 [2,115,9,'首页推荐',1,'15:10'],[2,118,2,'AI搜问',1,'11:20'],
 [2,128,4,'AI搜问',1,'16:00'],[2,122,10,'定向必签',1,'08:50'],
 [3,101,2,'知识中心',1,'10:10'],[3,104,2,'定向必签',1,'10:30'],[3,108,0,'AI搜问',1,'09:15'],
 [3,117,0,'首页推荐',1,'11:05'],[3,122,1,'定向必签',1,'08:40'],
 [3,126,2,'AI搜问',1,'09:30'],[3,130,9,'知识中心',1,'15:20'],
 [4,103,4,'AI搜问',2,'09:00'],[4,110,10,'知识中心',1,'10:30'],[4,122,0,'定向必签',1,'08:55'],
 [4,123,1,'知识中心',2,'14:20'],[4,125,5,'知识中心',1,'15:30'],
 [5,103,1,'知识中心',1,'09:25'],[5,106,3,'AI搜问',1,'10:05'],[5,109,7,'知识中心',1,'14:10'],
 [5,110,4,'AI搜问',1,'15:00'],[5,115,2,'知识中心',1,'13:30'],[5,118,11,'知识中心',1,'16:20'],
 [5,119,6,'知识中心',1,'10:50'],[5,122,2,'定向必签',1,'08:45'],[5,128,1,'AI搜问',2,'09:50'],
 [5,124,3,'知识中心',1,'14:00'],
 [6,101,5,'知识中心',1,'08:30'],[6,102,3,'知识中心',1,'09:10'],[6,104,4,'定向必签',1,'10:00'],
 [6,105,5,'知识中心',1,'10:30'],[6,111,15,'知识中心',1,'11:00'],[6,116,13,'知识中心',1,'14:00'],
 [6,122,2,'定向必签',2,'08:40'],[6,127,1,'学习项目',1,'16:10'],
 [7,101,1,'学习项目',2,'09:05'],[7,108,4,'学习项目',1,'10:40'],[7,112,2,'首页推荐',1,'13:20'],
 [7,113,3,'学习项目',1,'15:00'],[7,117,1,'学习项目',1,'11:30'],[7,122,0,'定向必签',1,'08:35'],
 [7,126,6,'知识中心',1,'14:50'],[7,127,0,'定向必签',2,'09:25'],[7,130,8,'知识中心',1,'16:00'],
 [7,131,2,'首页推荐',1,'10:15'],
 [8,101,9,'知识中心',1,'10:00'],[8,104,6,'定向必签',1,'09:20'],[8,108,12,'AI搜问',1,'11:15'],
 [8,109,2,'AI搜问',1,'14:05'],[8,112,21,'知识中心',1,'15:10'],[8,117,2,'首页推荐',2,'16:00'],
 [8,122,5,'定向必签',1,'08:50'],[8,126,1,'学习项目',1,'13:40'],[8,130,3,'学习项目',1,'10:30'],
 [8,131,5,'首页推荐',1,'12:00'],
 [6,132,1,'定向必签',1,'09:10'],[7,132,1,'定向必签',1,'09:30'],
 [0,133,2,'定向必签',1,'10:15'],[6,133,1,'定向必签',1,'09:40'],
 [4,134,1,'定向必签',1,'09:20'],[6,134,2,'定向必签',1,'11:05'],
 [0,135,1,'定向必签',1,'08:45'],[1,135,2,'定向必签',1,'09:05'],[2,135,1,'定向必签',1,'09:25'],
 [4,135,2,'定向必签',1,'10:00'],[6,135,1,'定向必签',1,'08:30'],[7,135,3,'定向必签',1,'14:15'],
 [0,136,1,'AI搜问',2,'10:35'],[3,136,2,'知识中心',1,'11:20'],[7,136,0,'学习项目',1,'09:50'],[8,136,3,'首页推荐',2,'14:10'],
 [0,137,2,'知识中心',1,'13:20'],[1,137,1,'学习项目',1,'10:40'],[3,137,4,'首页推荐',1,'15:05'],[7,137,1,'AI搜问',2,'16:15'],
 [0,138,0,'AI搜问',2,'09:30'],[3,138,1,'学习项目',1,'14:50'],[7,138,3,'首页推荐',1,'11:10'],
 [6,139,1,'定向必签',2,'08:40'],[7,139,0,'学习项目',2,'09:15'],
 [0,140,2,'定向必签',1,'10:25'],[6,140,1,'知识中心',2,'08:55'],
 [4,141,1,'学习项目',2,'10:05'],[6,141,2,'定向必签',1,'09:20'],[9,141,0,'知识中心',1,'14:30'],
 [0,142,1,'定向必签',1,'09:00'],[1,142,2,'定向必签',1,'09:30'],[2,142,3,'知识中心',1,'10:15'],[3,142,1,'首页推荐',1,'11:40'],
 [4,142,2,'定向必签',1,'13:50'],[6,142,0,'定向必签',2,'08:25'],[7,142,2,'学习项目',1,'15:10'],[8,142,1,'AI搜问',1,'16:00'],
 [1,143,0,'AI搜问',2,'10:10'],[5,143,1,'知识中心',2,'14:40'],[6,143,2,'首页推荐',1,'09:45'],
 [2,144,1,'AI搜问',2,'09:20'],[5,144,2,'知识中心',1,'11:30'],[6,144,0,'AI搜问',1,'15:10'],
 [2,145,0,'AI搜问',2,'10:15'],[4,145,1,'知识中心',1,'14:20'],[6,145,2,'AI搜问',1,'16:30']
]
function buildSeedViewLogs(docs=[],baseDate=today()){
 const verMap=new Map((docs||[]).map(d=>[+d.id,d.v||'1.0']))
 const base=String(baseDate||today()).slice(0,10)
 const byKey=new Map()
 for(const [person,docId,daysAgo,source,views,time] of SEED_VIEW_PLAN){
  const day=addDays(base,-(+daysAgo||0))
  const at=day+' '+(time||'09:00')
  const key=person+'|'+docId+'|'+day
  const exist=byKey.get(key)
  if(exist){
   exist.views+=+views||1
   if(at>exist.at){exist.at=at;exist.source=VIEW_SOURCES.includes(source)?source:'知识中心'}
  }else{
   byKey.set(key,{id:'',person:+person,docId:+docId,docVersion:verMap.get(+docId)||'1.0',at,source:VIEW_SOURCES.includes(source)?source:'知识中心',views:+views||1})
  }
 }
 return [...byKey.values()].sort((a,b)=>String(b.at).localeCompare(String(a.at))).map((r,i)=>({...r,id:'VL-'+String(i+1).padStart(3,'0')}))
}

// 7 大能力域与 32 个小米汽车销交服标准知识点（保留 9 个既有演示 KP 原 ID，避让测试占用的 KP-P03）
const KP_DOMAINS=[
 '产品与人车家生态',
 '零售接待与转化',
 '试驾安全与辅助驾驶合规',
 '商政、金融与渠道政策',
 '交付、上牌与家充',
 '售后、技术与备件',
 '门店运营、带教与合规'
]
const KP_LEVELS={
 redline:{label:'红线强控',short:'红线',color:'red'},
 core:{label:'核心能力',short:'核心',color:'blue'},
 elective:{label:'进阶选修',short:'进阶',color:'gray'}
}
const KP_BIZ_LINES=['销','交','服','通','管']
const KP_BIZ_LINE_LABELS={销:'销售接待',交:'交付上牌',服:'售后服务',通:'通用通识',管:'门店管理'}
function parseKpBizLines(raw){
 const parts=Array.isArray(raw)?raw:String(raw??'').split(/[\/／、,，\s]+/)
 return [...new Set(parts.map(x=>String(x??'').trim()).filter(Boolean))]
}
// 业务线统一读取：优先结构化 bizLines 数组，兼容旧斜杠字符串 bizLine
function kpBizLinesOf(k){
 if(!k||typeof k!=='object')return []
 const raw=Array.isArray(k.bizLines)?k.bizLines:parseKpBizLines(k.bizLine)
 return [...new Set((Array.isArray(raw)?raw:parseKpBizLines(raw)).map(x=>String(x??'').trim()).filter(Boolean))]
}
function kpBizLineText(k){return kpBizLinesOf(k).join('/')}
function kpBizLinesFromForm(f){return KP_BIZ_LINES.filter(b=>f&&f['bizLine_'+b])}
const DEFAULT_XIAOMI_KPS=[
 // ① 产品与人车家生态（P · 6 个，跳过 KP-P03）
 {id:'KP-P01',status:'active',name:'SU7 代际识别与续航选装口径',domain:'产品与人车家生态',bizLine:'销/通',scope:'准确区分第一代与新一代 SU7 参数及轮毂对续航的影响，不承诺实际续航',cars:['新一代 SU7','第一代 SU7'],positions:['零售顾问','试驾专员','DCC专员'],storeTypes:['experience','integrated'],channelScope:'all',passScore:85,level:'core',prepPriority:'知识·题库·演练 全P0',owner:'产品营销部',subPoints:['一代/新一代配置混淆','20寸轮毂续航衰减口径','冬季低温续航异议应对','CLTC 标称与实测边界']},
 {id:'KP-P02',status:'active',name:'YU7 空间配置与 SU7 Ultra 选装口径',domain:'产品与人车家生态',bizLine:'销',scope:'掌握 YU7 家庭空间卖点及 Ultra 性能选装组合对续航/交付的影响',cars:['YU7','SU7 Ultra'],positions:['零售顾问','试驾专员'],storeTypes:['experience','integrated'],channelScope:'all',passScore:80,level:'core',prepPriority:'知识·题库 P0，演练 P1',owner:'产品营销部',subPoints:['YU7 前备箱/空间场景讲车','Ultra 轮胎与碳翼续航组合','家庭选车竞品对比话术']},
 {id:'KP-P04',status:'planned',name:'三电补能、800V 快充与冬季低温能耗',domain:'产品与人车家生态',bizLine:'销/服',scope:'说清高压平台充电条件、第三方桩兼容性及低温掉电原理与应对',cars:['全车系'],positions:['零售顾问','试驾专员','服务顾问'],storeTypes:['experience','integrated','service'],channelScope:'all',passScore:80,level:'core',prepPriority:'知识·QA P0，题库 P1',owner:'产品营销部',subPoints:['误将峰值功率当作全程平均功率','低温续航打折安抚缺失','未问清充电桩条件']},
 {id:'KP-P05',status:'planned',name:'人车家全生态与 HyperOS 智能座舱',domain:'产品与人车家生态',bizLine:'销/交',scope:'演示手机/平板/米家设备无感互联及小爱语音边界，区分生态品牌兼容性',cars:['全车系'],positions:['零售顾问','试驾专员','交付专员'],storeTypes:['experience','integrated','delivery'],channelScope:'all',passScore:80,level:'core',prepPriority:'知识·演示课 P1',owner:'产品营销部',subPoints:['误承诺非小米手机支持全部独有功能','离车互联权限设置漏说明','隐私模式边界不清']},
 {id:'KP-P06',status:'planned',name:'核心竞品矩阵对比与客观话术',domain:'产品与人车家生态',bizLine:'销',scope:'基于公开参数做客观价值对比，严禁贬损竞品或引用未经证实参数',cars:['全车系'],positions:['零售顾问','DCC专员','门店店长'],storeTypes:['experience','integrated'],channelScope:'all',passScore:75,level:'elective',prepPriority:'QA·演练 P1',owner:'产品营销部',subPoints:['情绪化贬低竞品品牌','使用过期竞品售价/配置表','缺乏“需求→优势”转化句式']},
 {id:'KP-P07',status:'planned',name:'多车系选配、颜色内饰与交付排产预期',domain:'产品与人车家生态',bizLine:'销/交',scope:'解释热门配置/选装对排产周期的影响，指导锁单前核对最终配置单',cars:['全车系'],positions:['零售顾问','DCC专员','交付专员'],storeTypes:['experience','integrated','delivery'],channelScope:'all',passScore:80,level:'core',prepPriority:'知识·题库 P0',owner:'产品营销部',subPoints:['忽略特殊车漆/选装件延长交期','锁单后改配规则未提前告知','承诺固定提车周数']},
 // ② 零售接待与转化（S · 4 个）
 {id:'KP-S02',status:'planned',name:'留资 2H 首触与 DCC 邀约到店规范',domain:'零售接待与转化',bizLine:'销',scope:'规范线上线索 2 小时内首触流程、话术节奏与有效到店时段二选一',cars:['全车系'],positions:['DCC专员','零售顾问','门店店长'],storeTypes:['experience','integrated'],channelScope:'all',passScore:85,level:'core',prepPriority:'知识·演练 P0',owner:'产品营销部',subPoints:['超 2H 未首触或仅发微信不电话','开放式问“有空来看看吗”','战败线索归因失真']},
 {id:'KP-S03',status:'planned',name:'展厅接待六步法与客户需求探寻',domain:'零售接待与转化',bizLine:'销',scope:'通过结构化探需锁定通勤里程、家充条件、家庭成员与决策周期',cars:['全车系'],positions:['零售顾问','门店店长'],storeTypes:['experience','integrated'],channelScope:'all',passScore:80,level:'core',prepPriority:'课程·演练 P0',owner:'产品营销部',subPoints:['开场直接背参数不问需求','忽略同行家人（决策人）沟通','未留有效联系节点']},
 {id:'KP-S04',status:'planned',name:'客户观望/异议处理与二访推进',domain:'零售接待与转化',bizLine:'销',scope:'面对“等改款/再看看/怕降价”等高频异议做共情与确定性价值对比',cars:['全车系'],positions:['零售顾问','DCC专员'],storeTypes:['experience','integrated'],channelScope:'all',passScore:80,level:'core',prepPriority:'QA·演练 P1',owner:'产品营销部',subPoints:['硬顶“绝对不会改款/降价”','未算当期权益与用车时间账','离店无明确下次跟进点']},
 {id:'KP-S05',status:'planned',name:'订单全周期跟进与客户信息合规录入',domain:'零售接待与转化',bizLine:'销/交',scope:'准确完成小定/大定/锁单引导、客户档案脱敏录入与跨店跟进交接',cars:['全车系'],positions:['零售顾问','DCC专员','交付专员'],storeTypes:['experience','integrated','delivery'],channelScope:'split',passScore:85,level:'core',prepPriority:'知识·题库 P0',owner:'产品营销部',subPoints:['代客操作支付或留存验证码','个人微信私建客户资料未入 CRM','跨店抢单/归属纠纷']},
 // ③ 试驾安全与辅助驾驶合规（T · 4 个）
 {id:'KP-T01',status:'active',name:'试驾安全核验与辅助驾驶答复红线',domain:'试驾安全与辅助驾驶合规',bizLine:'销/服',scope:'发车严格执行驾照原件三核一签，严禁将辅助驾驶表述为“自动驾驶/脱手”',cars:['全车系'],positions:['试驾专员','零售顾问','服务顾问'],storeTypes:['experience','integrated','service'],channelScope:'all',passScore:95,level:'redline',prepPriority:'全 4 维 P0（强控必签）',owner:'产品营销部',subPoints:['驾照原件三核一签把关','严禁说“自动驾驶/脱手”','报备路线与极限驾驶禁令','试驾邀约时段二选一']},
 {id:'KP-T02',status:'planned',name:'试驾车日常整备、电量与安全装备点检',domain:'试驾安全与辅助驾驶合规',bizLine:'销',scope:'发车前完成胎压、电量、摄像头清洁、行车记录仪及急救安全包检查',cars:['全车系'],positions:['试驾专员','门店店长'],storeTypes:['experience','integrated'],channelScope:'all',passScore:85,level:'core',prepPriority:'知识·清单课 P0',owner:'产品营销部',subPoints:['试驾车电量低于安全线仍发车','智驾摄像头脏污未清洁','保险/临牌/备件超期未报备']},
 {id:'KP-T03',status:'planned',name:'动态试驾场景演示与接管边界讲解',domain:'试驾安全与辅助驾驶合规',bizLine:'销',scope:'在合规报备路线内讲解加速/制动/静谧性与 HAD/APA 接管提示边界',cars:['全车系'],positions:['试驾专员','零售顾问'],storeTypes:['experience','integrated'],channelScope:'all',passScore:85,level:'core',prepPriority:'演练·题库 P0',owner:'产品营销部',subPoints:['高架/复杂路口未提前提醒接管边界','盲目演示高风险变道','忽略后排家人乘坐感受']},
 {id:'KP-T04',status:'active',name:'试驾突发事故、违章与紧急避险处置',domain:'试驾安全与辅助驾驶合规',bizLine:'销/通',scope:'试驾过程中发生刮擦/事故/违章时的人车安全优先、取证上报与客户安抚',cars:['全车系'],positions:['试驾专员','门店店长'],storeTypes:['experience','integrated'],channelScope:'all',passScore:90,level:'redline',prepPriority:'知识·题库 P0',owner:'产品营销部',subPoints:['隐瞒轻微刮擦不走上报流程','现场与第三方争执升级','未第一时间保护客户并转主管']},
 // ④ 商政、金融与渠道政策（C · 4 个，保留 KP-S01 原 ID）
 {id:'KP-S01',status:'active',name:'锁单权益、金融贴息与地补合规边界',domain:'商政、金融与渠道政策',bizLine:'销/交',scope:'核对订单实时条款、过期政策禁言拦截与地方补贴窗口期，严禁口头承诺叠加',cars:['全车系'],positions:['零售顾问','DCC专员','交付专员'],storeTypes:['experience','integrated','delivery'],channelScope:'split',passScore:90,level:'redline',prepPriority:'全 4 维 P0（强控必签）',owner:'产品营销部',subPoints:['过期金融政策禁言拦截','地补名额与开票窗口核对','改配对原权益/排期影响','客户观望等改款促单']},
 {id:'KP-C01',status:'planned',name:'金融分期、以旧换新与旧车置换评估',domain:'商政、金融与渠道政策',bizLine:'销',scope:'讲清分期方案总成本（利率/手续费/提前还款）与旧车置换补贴链路',cars:['全车系'],positions:['零售顾问','DCC专员','交付专员'],storeTypes:['experience','integrated','delivery'],channelScope:'split',passScore:80,level:'core',prepPriority:'知识·QA P0',owner:'产品营销部',subPoints:['隐藏服务费或只报月供不报总息','旧车过户与新车开票先后顺序弄反','误报置换残值']},
 {id:'KP-C02',status:'planned',name:'大客户/企业购车、税务与特殊主体政策',domain:'商政、金融与渠道政策',bizLine:'销/交',scope:'识别个人、委托代办、企业单位购车主体差异及对应权益互斥规则',cars:['全车系'],positions:['零售顾问','交付专员'],storeTypes:['experience','integrated','delivery'],channelScope:'split',passScore:80,level:'core',prepPriority:'知识·题库 P1',owner:'产品营销部',subPoints:['个人权益误套用到企业订单','漏告知企业开票与公对公转账时效','缺授权委托书公证要求']},
 {id:'KP-C03',status:'active',name:'授权渠道合规、价格红线与禁止飞单',domain:'商政、金融与渠道政策',bizLine:'通',scope:'规范授权经销商/直营门店对外报价与权益透明，严禁私下返现或变相降价',cars:['全车系'],positions:['门店店长','零售顾问'],storeTypes:['experience','integrated','service','bodyshop'],channelScope:'split',passScore:95,level:'redline',prepPriority:'知识·必签 P0',owner:'总部运营部',subPoints:['口头承诺私下返现/送未授权精品','违规跨区窜货/飞单','使用未审核自制促销海报']},
 // ⑤ 交付、上牌与家充（D · 5 个）
 {id:'KP-D01',status:'active',name:'新车交付六步验车与异常处理阻断',domain:'交付、上牌与家充',bizLine:'交',scope:'严格按六步法完成共同验车，发现缺件/漆面异议必须暂停签收并登记闭环',cars:['全车系'],positions:['交付专员','门店店长'],storeTypes:['integrated','delivery'],channelScope:'all',passScore:90,level:'redline',prepPriority:'全 4 维 P0',owner:'交付运营部',subPoints:['缺件/漆面异常暂停签收','本人/委托/单位资料区分','交付延期改约沟通口径']},
 {id:'KP-D02',status:'active',name:'App 数字钥匙开通与家充报装指引',domain:'交付、上牌与家充',bizLine:'交/服',scope:'规范车主本人操作数字钥匙授权（禁代收验证码）及家充勘察增容预期管理',cars:['全车系'],positions:['交付专员','服务顾问','客服专员'],storeTypes:['integrated','delivery','service'],channelScope:'all',passScore:85,level:'core',prepPriority:'知识·演练 P0',owner:'交付运营部',subPoints:['严禁代收验证码/替输密码','蓝牙与NFC钥匙类型区分','家充勘察与物业增容预期']},
 {id:'KP-D03',status:'planned',name:'车辆上牌、临牌申领、保险与发票核对',domain:'交付、上牌与家充',bizLine:'交',scope:'指导车主完成购置税申报、临牌额度、交强/商业险生效及限牌城市指标核验',cars:['全车系'],positions:['交付专员','门店店长'],storeTypes:['integrated','delivery'],channelScope:'all',passScore:85,level:'core',prepPriority:'知识·清单课 P0',owner:'交付运营部',subPoints:['发票抬头/证件号核对疏漏','临牌有效期及限行范围提醒缺失','保险未生效即放行发车']},
 {id:'KP-D04',status:'planned',name:'交付延期、运损与退换车升级安抚',domain:'交付、上牌与家充',bizLine:'交',scope:'面对物流延期、PDI 运损或退换诉求时，落实“事实+方案+下次同步时间”',cars:['全车系'],positions:['交付专员','门店店长'],storeTypes:['integrated','delivery'],channelScope:'all',passScore:85,level:'core',prepPriority:'演练·QA P1',owner:'交付运营部',subPoints:['推诿工厂/物流无解决节点','私自承诺补偿金额或代步车额度','未及时升级交付主管']},
 {id:'KP-D05',status:'planned',name:'PDI 整备检测与交付高峰排班协同',domain:'交付、上牌与家充',bizLine:'交',scope:'标准化执行车库 PDI 检查、充电至交付水位、配件装车及高峰期交车动线',cars:['全车系'],positions:['交付专员','技术专员'],storeTypes:['integrated','delivery'],channelScope:'all',passScore:80,level:'core',prepPriority:'知识·题库 P1',owner:'交付运营部',subPoints:['随车工具/充放电配件漏装','车辆软件未升至交付基线版本','批量交付期错峰预约混乱']},
 // ⑥ 售后、技术与备件（A/B · 5 个）
 {id:'KP-A01',status:'active',name:'OTA 推送、座舱互联与远程控车排查',domain:'售后、技术与备件',bizLine:'服',scope:'区分版本发布与灰度推送差异，按三步法排查 App 离线、控车延迟与互联故障',cars:['全车系'],positions:['服务顾问','客服专员'],storeTypes:['integrated','service'],channelScope:'all',passScore:80,level:'core',prepPriority:'知识·题库·演练 P0',owner:'服务支持部',subPoints:['OTA 灰度推送不承诺日期','App 离线弱网排查三步法','跨品牌手机互联边界']},
 {id:'KP-B01',status:'active',name:'备件加急调拨与三包索赔协同',domain:'售后、技术与备件',bizLine:'服',scope:'规范 DMS 更新备件 ETA 与超 24H 延误预警，识别三包退换临界天数节点',cars:['全车系'],positions:['备件专员','服务顾问'],storeTypes:['integrated','service','bodyshop'],channelScope:'all',passScore:85,level:'core',prepPriority:'知识·题库 P0',owner:'服务支持部',subPoints:['超 24H 延误提前预警协同','严禁无物流支撑承诺到货日','临近三包天数节点上报']},
 {id:'KP-A02',status:'active',name:'售后接待环检、工单报价与一次修复',domain:'售后、技术与备件',bizLine:'服',scope:'执行接车环检拍照留痕、预估工时/费用确认与完工质检回访，防追加费用纠纷',cars:['全车系'],positions:['服务顾问','技术专员'],storeTypes:['integrated','service'],channelScope:'all',passScore:85,level:'core',prepPriority:'知识·演练 P1',owner:'服务支持部',subPoints:['环检漏拍原有划痕引发赔付争议','未经客户确认擅自增项','交车前未做故障复测']},
 {id:'KP-A03',status:'active',name:'高压电安全、维修工位与钣喷 EHS 环保',domain:'售后、技术与备件',bizLine:'服',scope:'遵守新能源高压下电/绝缘防护/上锁挂牌及钣喷危废收集存储环保规范',cars:['全车系'],positions:['技术专员','备件专员','门店店长'],storeTypes:['service','bodyshop'],channelScope:'all',passScore:95,level:'redline',prepPriority:'知识·必签·实操 P0',owner:'服务支持部',subPoints:['未按规断电验电即作业','防护具穿戴不全','废机油/废电池/漆渣混放未入危废台账']},
 {id:'KP-A04',status:'planned',name:'道路救援、事故定损与保险理赔协同',domain:'售后、技术与备件',bizLine:'服',scope:'规范客户事故报案引导、拖车安全（新能源禁拖行要求）与理赔定损资料闭环',cars:['全车系'],positions:['服务顾问','客服专员'],storeTypes:['integrated','service','bodyshop'],channelScope:'all',passScore:85,level:'core',prepPriority:'知识·QA P1',owner:'服务支持部',subPoints:['误导客户普通牵引硬拖损伤电机','漏告知官方道路救援热线与权益','拆检报价与定损差异未同步']},
 // ⑦ 门店运营、带教与合规（O · 4 个）
 {id:'KP-O01',status:'active',name:'门店晨会带教与知识纠错治理',domain:'门店运营、带教与合规',bizLine:'通/管',scope:'执行每日 10 分钟晨会宣贯、60 秒对练（不点名考核）及一线知识盲区闭环提报',cars:['全车系'],positions:['门店店长'],storeTypes:['experience','integrated','delivery','service','bodyshop'],channelScope:'all',passScore:80,level:'core',prepPriority:'知识·课程 P0',owner:'总部运营部',subPoints:['晨会 10 分钟不点名考核','公共群客户隐私脱敏规范','盲区/错题闭环提报']},
 {id:'KP-O02',status:'planned',name:'新媒体蓝V、线上口碑与舆情升级',domain:'门店运营、带教与合规',bizLine:'通/管',scope:'规范门店抖音/小红书蓝V认证与留资合规，及时处理高德/百度差评与舆情升级',cars:['全车系'],positions:['门店店长','零售顾问'],storeTypes:['experience','integrated','delivery','service'],channelScope:'split',passScore:85,level:'core',prepPriority:'知识·QA P1',owner:'总部运营部',subPoints:['员工用个人号冒充官方号发布未审内容','评论区硬刚差评引发二次舆情','未按时限上报公关/总部']},
 {id:'KP-O03',status:'planned',name:'30 天入店辅导与门店红黑榜复盘',domain:'门店运营、带教与合规',bizLine:'管',scope:'掌握摸底诊断、定整改项（PDCA）、30 天陪跑与结项汇报方法，区分门店业态',cars:['全车系'],positions:['门店店长'],storeTypes:['experience','integrated','delivery','service','bodyshop'],channelScope:'all',passScore:75,level:'elective',prepPriority:'课程·模板 P1',owner:'总部运营部',subPoints:['跳过摸底直接套通用模板整改','整改项无责任人/无验收日期','给交付/服务店套销售体检项']},
 {id:'KP-O04',status:'active',name:'客户隐私保护、信息安全与飞书合规',domain:'门店运营、带教与合规',bizLine:'通',scope:'严守个人敏感信息（手机号/身份证/车架号）最小化采集与脱敏规范，严禁外泄内部文档',cars:['全车系'],positions:ALL_POS_NAMES,storeTypes:['experience','integrated','delivery','service','bodyshop'],channelScope:'all',passScore:90,level:'redline',prepPriority:'知识·必签 P0',owner:'总部运营部',subPoints:['截图将内部密级/红线备注发客户','表格存完整车架号/身份证发公共群','离职人员账号未回收']}
]
DEFAULT_XIAOMI_KPS.forEach(k=>{if(!Array.isArray(k.bizLines))k.bizLines=kpBizLinesOf(k)})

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
   scenes:Array.isArray(e.scenes)?[...e.scenes]:['ai','study'],
   authority:e.authority||(['policy','sop'].includes(tplId)?'official':'standard'),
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
  {id:1,doc:109,v:'2.0',kind:'内容缺失',msg:'单位提车需要哪些补充资料？希望增加独立清单。',by:'杭州滨江交付中心 · 交付专员',pos:'交付专员',region:'杭州',hits:4,state:'待受理',date:'2026-12-13'},
  {id:2,doc:103,v:'1.2',kind:'内容纠错',msg:'希望补充说明如何区分发布公告与实车已推送。',by:'上海静安体验店 · 服务顾问',pos:'服务顾问',region:'上海',hits:3,state:'处理中',date:'2026-12-12'},
  {id:3,doc:0,v:'',kind:'搜问盲区',msg:'客户问 YU7 后排放倒尺寸能不能放露营床垫？目前搜不到具体口径。',by:'成都太古里体验店 · 零售顾问',pos:'零售顾问',region:'成都',hits:7,state:'待受理',date:'2026-12-14'}
 ]

 // 知识点体系：引用模块级 7 大能力域 × 32 个标准知识点
 const kps=structuredClone(DEFAULT_XIAOMI_KPS)

 // V6 课题池（发现问题 -> 评估采纳 -> 补库 / 转学习项目 -> 闭环）
 const topicsPool=[
  {id:'TP-01',title:'新一代 SU7 选装轮毂与两代续航混用纠偏专项',src:'场景化讲车数据',kp:'KP-P01',positions:['零售顾问','DCC专员'],metric:'续航口径一次答对率 68% → 92%',priority:'高',flow:'已采纳',projectId:'PRJ-01',note:'场景化讲车抽检发现 32% 新顾问直接把 902 km 套用到 20 寸轮毂或老款 Pro。',date:'2026-12-10'},
  {id:'TP-02',title:'试驾发车三核一签与辅助驾驶合规话术强化',src:'合规抽检预警',kp:'KP-T01',positions:['试驾专员','零售顾问'],metric:'试驾合规零红线违规',priority:'高',flow:'待评估',projectId:'',note:'发现个别门店试驾员口头使用“自动驾驶”简称，需通过必签+专项训双保险治理。',date:'2026-12-13'},
  {id:'TP-03',title:'YU7 家庭露营与装载实测问答补齐',src:'区域高频搜索',kp:'KP-P02',positions:['零售顾问','试驾专员'],metric:'盲区命中率提升至 90%',priority:'中',flow:'待评估',projectId:'',note:'一线高频咨询后排放倒尺寸与露营模式耗电，建议先补微知识 QA 并挂入 KP-P02。',date:'2026-12-14'},
  {id:'TP-04',title:'交付验车漏项导致返场',src:'新人训成绩异常',kp:'KP-D01',positions:['交付专员'],metric:'一次验车无差错率 82% → 96%',priority:'高',flow:'已采纳',projectId:'PRJ-02',note:'漆面与随车附件异议占比 61%，集中在新人交付专员。',date:'2026-12-05'},
  {id:'TP-05',title:'交付延期沟通口径不统一',src:'客户投诉',kp:'KP-D01',positions:['交付专员','门店店长'],metric:'延期类投诉 8 起/月 → 3 起/月',priority:'中',flow:'待评估',projectId:'',note:'缺少“已确认事实 / 下次回复时间”的统一说法，建议做成话术卡。',date:'2026-12-09'},
  {id:'TP-06',title:'OTA 未推送被当成故障',src:'客服工单',kp:'KP-A01',positions:['服务顾问'],metric:'OTA 类无效工单占比 22% → 10%',priority:'中',flow:'已采纳',projectId:'PRJ-06',note:'一线分不清“已发布 / 待推送 / 不在范围”，需要三步排查图。',date:'2026-12-02'},
  {id:'TP-07',title:'家充安装进度反复被追问',src:'区域高频搜索',kp:'KP-D02',positions:['交付专员','服务顾问'],metric:'追问工单下降 30%',priority:'低',flow:'待评估',projectId:'',note:'无统一查询路径话术，客户反复进线。',date:'2026-12-13'},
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
  {signId:'SG-02',person:6,name:'宋晨',pos:'门店店长',at:'2026-12-13'},
  {signId:'SG-02',person:1,name:'林悦',pos:'交付专员',at:'2026-12-14'},
  {signId:'SG-01',person:4,name:'许工',pos:'技术专员',at:'2026-12-14'}
 ]

 // V6/V7 学习项目全流程（培训类型/子类、报名制/指派制、对照方式、下发周期、6 态状态机）
 const projects=[
  {id:'PRJ-01',name:'新一代 SU7 口径对齐与异议攻防速通训',topicId:'TP-01',kps:['KP-P01','KP-S01'],positions:['零售顾问','DCC专员','试驾专员'],areas:['全国'],goal:{name:'展厅续航口径一次答对率',unit:'%',base:68,target:92,current:89,dir:'高'},modules:['微知识QA学习','KP场景测验','双轮接待陪练','线下门店晨会通关'],hasOffline:true,classPub:true,classes:['华东 1 班（上海静安）','华北 1 班（北京朝阳）'],approver:'门店店长',status:'进行中',due:'2026-12-22',trend:{before:[64,66,68,67],after:[74,81,86,89],control:[65,66,67,69]},conclusion:'',log:['2026-12-10 总部由课题 TP-01 立项发布','2026-12-11 发布分班并开放一线报名（名额 2 人，满员自动进入候补）'],type:'新品训',sub:'',signup:'报名制',roster:'按覆盖角色',quota:2,rel:'E',cycle:21,start:'2026-12-10'},
  {id:'PRJ-02',name:'新车交付零差错与异常阻断实操认证营',topicId:'TP-04',kps:['KP-D01','KP-D02'],positions:['交付专员','门店店长'],areas:['全国'],goal:{name:'交付验车一次无差错率',unit:'%',base:82,target:96,current:97,dir:'高'},modules:['标准SOP阅读','场景判断测验','交付模拟单实操','线下实车验车考核'],hasOffline:true,classPub:true,classes:['交付实操 1 班'],approver:'总部运营',status:'待结项',due:'2026-12-18',trend:{before:[80,81,82,82],after:[88,92,95,97],control:[81,82,81,83]},conclusion:'',log:['2026-12-05 总部发起交付认证营','2026-12-13 参训门店一次无差错率达 97%，已达标'],type:'新人训',sub:'',signup:'报名制',roster:'导入名单(工号)',quota:40,maxSignupAttempts:2,stages:structuredClone(DEFAULT_NEWBIE_STAGES),rel:'B',cycle:30,start:'2026-12-05'},
  {id:'PRJ-03',name:'试驾辅助驾驶红线复训（含录音回放）',topicId:'TP-03',kps:['KP-T01'],positions:['试驾专员','零售顾问'],areas:['全国'],goal:{name:'禁说词出现率',unit:'%',base:12,target:4,current:5,dir:'低'},modules:['红线口径重学','禁用词 3 题','录音回放复盘'],hasOffline:false,classPub:false,classes:[],approver:'总部运营',status:'已结项',due:'2026-12-05',trend:{before:[12,11,12,12],after:[9,7,6,5],control:[11,12,11,12]},conclusion:'结项：禁说词出现率 5%，达成目标，推广为试驾必修',log:['2026-11-20 由课题 TP-03 立项','2026-12-05 结项：禁说词出现率降至 5%'],type:'进阶训',sub:'',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'D',cycle:30,start:'2026-11-20'},
  {id:'PRJ-04',name:'11 月国地补叠加口径与红线专项',topicId:'TP-02',kps:['KP-S01'],positions:['零售顾问','DCC专员','交付专员','门店店长'],areas:['全国'],goal:{name:'地补口径关键词开口率',unit:'%',base:41,target:78,current:63,dir:'高'},modules:['国地补口径 1 页纸','口径判断 5 题','客户要“打包票”演练','晨会宣讲 1 次'],hasOffline:false,classPub:false,classes:[],approver:'门店店长',status:'进行中',due:'2026-12-20',trend:{before:[38,40,41,41],after:[52,58,61,63],control:[39,41,40,42]},conclusion:'',log:['2026-12-06 由课题 TP-02 立项','2026-12-11 下发至 14 家门店','2026-12-13 完成率 74%'],type:'专题训',sub:'政策类',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:10,start:'2026-12-06'},
  {id:'PRJ-05',name:'锁单权益与改配边界 · 促单合规',topicId:'',kps:['KP-S01'],positions:['零售顾问','DCC专员'],areas:['全国'],goal:{name:'权益边界行为出现率',unit:'%',base:52,target:80,current:71,dir:'高'},modules:['权益条款速读','改配影响判断作业','权益边界 6 题'],hasOffline:false,classPub:false,classes:[],approver:'门店店长',status:'进行中',due:'2026-12-28',trend:{before:[50,51,52,52],after:[60,66,69,71],control:[51,52,51,53]},conclusion:'',log:['2026-12-08 总部创建项目并下发','2026-12-13 完成 41%'],type:'专题训',sub:'技能类·探需',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:21,start:'2026-12-08'},
  {id:'PRJ-06',name:'OTA 与座舱排查 · 服务一线提速',topicId:'TP-06',kps:['KP-A01'],positions:['服务顾问','备件专员'],areas:['全国'],goal:{name:'首查即定位行为出现率',unit:'%',base:44,target:75,current:58,dir:'高'},modules:['OTA 排查路径','排查顺序 4 题','客户催推送演练'],hasOffline:false,classPub:false,classes:[],approver:'总部运营',status:'进行中',due:'2026-12-25',trend:{before:[42,43,44,44],after:[50,54,57,58],control:[43,44,43,45]},conclusion:'',log:['2026-12-02 总部创建项目','2026-12-13 完成 58%'],type:'专题训',sub:'短板类',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:21,start:'2026-12-02'},
  {id:'PRJ-07',name:'备件加急与三包索赔 · 承诺边界',topicId:'TP-08',kps:['KP-B01'],positions:['备件专员','服务顾问'],areas:['全国'],goal:{name:'到货承诺规范率',unit:'%',base:60,target:90,current:66,dir:'高'},modules:['调拨时效与三包','判定 3 题'],hasOffline:false,classPub:false,classes:[],approver:'总部运营',status:'进行中',due:'2026-12-24',trend:{before:[58,59,60,60],after:[62,64,65,66],control:[59,60,59,61]},conclusion:'',log:['2026-11-30 总部创建项目','2026-12-13 完成 52%'],type:'专题训',sub:'技能类·探需',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:21,start:'2026-11-30'},
  {id:'PRJ-08',name:'12 月新品交付体验统一（YU7 / Ultra）',topicId:'',kps:['KP-P02'],positions:['零售顾问','试驾专员'],areas:['全国'],goal:{name:'新品验收通过率',unit:'%',base:61,target:88,current:61,dir:'高'},modules:['清河大学报名','YU7 / Ultra 卖点速通','新品参数 10 题','线下班次实操'],hasOffline:true,classPub:false,classes:['新品 1 班（杭州）','新品 2 班（深圳）'],approver:'总部运营',status:'未生效',due:'2027-01-20',trend:{before:[60,61,61,61],after:[60,61,61,61],control:[61,61,60,61]},conclusion:'',log:['2026-12-12 项目创建，等待下发周期开始'],type:'新品训',sub:'',signup:'报名制',roster:'清河大学报名',quota:60,rel:'E',cycle:21,start:'2026-12-26'},
  {id:'PRJ-09',name:'新人第 1 周：展厅接待与三分钟讲车',topicId:'',kps:['KP-P01','KP-D01'],positions:['零售顾问'],areas:['西安'],staffTag:'新人（入职≤90天）',goal:{name:'新人首月开单率',unit:'%',base:71,target:82,current:76,dir:'高'},modules:['展厅接待流程','线下班次：三分钟讲车','入门 20 题','带训师傅签字'],hasOffline:true,classPub:true,classes:['新人 23 期（西安）'],approver:'门店店长',status:'进行中',due:'2026-12-15',trend:{before:[69,70,71,71],after:[72,74,75,76],control:[70,71,70,72]},conclusion:'',log:['2026-11-15 新人 23 期开班','2026-12-13 进入评估中，首月开单率 76%'],type:'新人训',sub:'',signup:'报名制',roster:'导入名单(工号)',quota:30,maxSignupAttempts:2,stages:structuredClone(DEFAULT_NEWBIE_STAGES),rel:'B',cycle:30,start:'2026-11-15'},
  {id:'PRJ-10',name:'入店辅导：西安经开店转化率提升',topicId:'',kps:['KP-S01','KP-P01'],positions:['零售顾问','试驾专员','门店店长'],areas:['西安'],goal:{name:'试驾→锁单率',unit:'%',base:11.7,target:15,current:13.4,dir:'高'},modules:['驻店陪访 2 天','现场双人演练','复盘要点回看'],hasOffline:true,classPub:false,classes:['经开店驻店辅导'],approver:'区域老师',status:'进行中',due:'2026-12-14',trend:{before:[11.2,11.5,11.6,11.7],after:[12.1,12.7,13.1,13.4],control:[11.5,11.6,11.5,11.8]},conclusion:'',log:['2026-12-01 区域老师进店','2026-12-11 返场复盘，试驾→锁单率 13.4%'],type:'入店辅导',sub:'',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'F',cycle:14,start:'2026-12-01'},
  {id:'PRJ-11',name:'SU7 / YU7 销交服冬季专项通关营',topicId:'',kps:['KP-P01','KP-P02','KP-D02'],positions:['零售顾问','DCC专员','试驾专员','交付专员','服务顾问','备件专员','门店店长'],areas:['全国'],goal:{name:'冬季场景一次答对率',unit:'%',base:72,target:92,current:84,dir:'高'},modules:['冬季补能微知识','YU7 空间与选配测验','交付延误关怀演练','线下分班实操'],hasOffline:true,classPub:true,classes:['华东冬季 1 班（上海静安）','华北冬季 1 班（北京朝阳）','西南冬季 1 班（成都太古里）'],approver:'门店店长',status:'进行中',due:'2027-01-10',trend:{before:[70,71,72,72],after:[76,79,82,84],control:[71,72,72,73]},conclusion:'',log:['2026-12-12 总部立项发布冬季专项通关营','2026-12-13 开放全国分班报名（名额 12 人，支持满员候补）'],type:'专题训',sub:'强竞品',signup:'报名制',roster:'按覆盖角色',quota:12,rel:'A',cycle:28,start:'2026-12-12'},
  {id:'PRJ-12',name:'华东/华北新车试驾安全复训营',topicId:'',kps:['KP-T01','KP-T04'],positions:['试驾专员','零售顾问','门店店长'],areas:['华东','华北'],goal:{name:'试驾合规零红线违规率',unit:'%',base:91,target:100,current:96,dir:'高'},modules:['雨雪安全发车 SOP','突发事故应急 4 题','路线变更演练','先报名后建班实训'],hasOffline:true,classPub:false,classPlanMode:'after_signup',classes:[],approver:'区域老师',status:'进行中',due:'2027-01-08',trend:{before:[90,91,91,91],after:[93,94,95,96],control:[90,91,92,91]},conclusion:'',log:['2026-12-14 发起先报名后分班试驾复训营（0 班次待建班）'],type:'进阶训',sub:'',signup:'报名制',roster:'按覆盖角色',quota:20,rel:'B',cycle:25,start:'2026-12-14'},
  {id:'PRJ-13',name:'全渠道合规与高压安全必修营',topicId:'',kps:['KP-C03','KP-A03','KP-O04','KP-O01'],positions:['门店店长','技术专员','备件专员','零售顾问','交付专员','服务顾问'],areas:['全国'],goal:{name:'红线规范抽检达标率',unit:'%',base:86,target:100,current:94,dir:'高'},modules:['报价透明与禁飞单红线','高压下电挂牌与危废管控','隐私脱敏与截屏五不准','晨会带教闭环'],hasOffline:false,classPub:false,classes:[],approver:'总部运营',status:'进行中',due:'2027-01-12',trend:{before:[84,85,86,86],after:[89,91,93,94],control:[85,86,86,87]},conclusion:'',log:['2026-12-15 总部发布合规与安全必修营，覆盖全部门店核心岗位'],type:'专题训',sub:'政策类',signup:'指派制',roster:'按覆盖角色',quota:0,rel:'A',cycle:28,start:'2026-12-15'}
 ]
 const enrollments=[
  {id:'EN-01',projId:'PRJ-01',person:0,name:'陈晓',pos:'零售顾问',city:'上海',status:'已通过',cls:'华东 1 班（上海静安）',signed:true,score:88,grad:true,at:'2026-12-11'},
  {id:'EN-02',projId:'PRJ-01',person:3,name:'顾宁',pos:'零售顾问',city:'北京',status:'待审批',cls:'',signed:false,score:null,grad:false,at:'2026-12-14'},
  {id:'EN-03',projId:'PRJ-01',person:7,name:'陆远',pos:'试驾专员',city:'上海',status:'取消待审',cls:'华东 1 班（上海静安）',signed:false,score:null,grad:false,at:'2026-12-12',cancelReason:'门店周末大客流值班冲突，申请改期下期班次',cancelBy:'宋晨 · 门店店长',cancelAt:'2026-12-14'},
  {id:'EN-05',projId:'PRJ-01',person:8,name:'唐宁',pos:'DCC专员',city:'成都',status:'候补',cls:'',signed:false,score:null,grad:false,at:'2026-12-13',waitAt:'2026-12-13 14:20'},
  {id:'EN-04',projId:'PRJ-02',person:1,name:'林悦',pos:'交付专员',city:'杭州',status:'已通过',cls:'交付实操 1 班',signed:true,score:96,grad:true,at:'2026-12-08'},
  {id:'EN-11',projId:'PRJ-11',person:2,name:'周航',pos:'服务顾问',city:'上海',status:'待审批',cls:'',signed:false,score:null,grad:false,at:'2026-12-19'},
  {id:'EN-12',projId:'PRJ-11',person:5,name:'林清',pos:'客服专员',city:'北京',status:'待审批',cls:'',signed:false,score:null,grad:false,at:'2026-12-20'},
  {id:'EN-13',projId:'PRJ-11',person:0,name:'陈晓',pos:'零售顾问',city:'上海',status:'已通过',cls:'',signed:false,score:null,grad:false,at:'2026-12-18'},
  {id:'EN-14',projId:'PRJ-11',person:8,name:'唐宁',pos:'DCC专员',city:'成都',status:'已通过',cls:'',signed:false,score:null,grad:false,at:'2026-12-18'},
  {id:'EN-15',projId:'PRJ-11',person:3,name:'顾宁',pos:'零售顾问',city:'北京',status:'已通过',cls:'华北冬季 1 班（北京朝阳）',signed:false,score:null,grad:false,at:'2026-12-17'},
  {id:'EN-16',projId:'PRJ-11',person:6,name:'宋晨',pos:'门店店长',city:'上海',status:'已通过',cls:'华东冬季 1 班（上海静安）',signed:false,score:null,grad:false,at:'2026-12-17'},
  {id:'EN-17',projId:'PRJ-11',person:1,name:'林悦',pos:'交付专员',city:'杭州',status:'已通过',cls:'华东冬季 1 班（上海静安）',signed:true,score:null,grad:false,at:'2026-12-16'},
  {id:'EN-18',projId:'PRJ-11',person:9,name:'方舟',pos:'备件专员',city:'上海',status:'已通过',cls:'华东冬季 1 班（上海静安）',signed:true,score:null,grad:false,at:'2026-12-16'},
  {id:'EN-19',projId:'PRJ-11',person:4,name:'许工',pos:'技术专员',city:'上海',status:'候补',cls:'',signed:false,score:null,grad:false,at:'2026-12-16',waitAt:'2026-12-16 10:15'},
  {id:'EN-20',projId:'PRJ-11',person:7,name:'陆远',pos:'试驾专员',city:'上海',status:'取消待审',cls:'华东冬季 1 班（上海静安）',signed:false,score:null,grad:false,at:'2026-12-15',cancelReason:'临时调班支援试驾专场，申请改期至下期班次',cancelBy:'宋晨 · 门店店长',cancelAt:'2026-12-20'},
  {id:'EN-21',projId:'PRJ-12',person:3,name:'顾宁',pos:'零售顾问',city:'北京',status:'待审批',cls:'',signed:false,score:null,grad:false,at:'2026-12-21'},
  {id:'EN-22',projId:'PRJ-12',person:7,name:'陆远',pos:'试驾专员',city:'上海',status:'已通过',cls:'',signed:false,score:null,grad:false,at:'2026-12-19'},
  {id:'EN-23',projId:'PRJ-12',person:6,name:'宋晨',pos:'门店店长',city:'上海',status:'候补',cls:'',signed:false,score:null,grad:false,at:'2026-12-17',waitAt:'2026-12-17 15:40'},
  {id:'EN-24',projId:'PRJ-08',person:0,name:'陈晓',pos:'零售顾问',city:'上海',status:'已通过',cls:'新品 1 班（杭州）',signed:false,score:null,grad:false,at:'2026-12-19'},
  {id:'EN-25',projId:'PRJ-08',person:7,name:'陆远',pos:'试驾专员',city:'上海',status:'已通过',cls:'新品 2 班（深圳）',signed:false,score:null,grad:false,at:'2026-12-19'},
  {id:'EN-26',projId:'PRJ-09',person:3,name:'顾宁',pos:'零售顾问',city:'北京',status:'已通过',cls:'新人 23 期（西安）',signed:true,score:88,grad:true,at:'2026-12-12'},
  {id:'EN-27',projId:'PRJ-09',person:8,name:'唐宁',pos:'DCC专员',city:'成都',status:'已通过',cls:'新人 23 期（西安）',signed:true,score:94,grad:true,at:'2026-12-12'}
 ]

 // V6/V8 入店辅导：单条随手观察 + 门店 30 天陪跑档案（检→学练→用馈极简闭环）
 const storeCoaching=[
  {id:'SC-01',caseId:'CASE-01',store:'上海静安体验店',city:'上海',by:'宋晨 · 门店店长',target:'陈晓（零售顾问）',cat:'能力与话术',kp:'KP-P01',subPoint:'冬季低温续航异议应对',customSub:'',date:'2026-12-13',obs:'能主动追问第一代/新一代及轮毂配置，但在客户追问冬季续航时停顿略久。',action:'安排用晨会 60 秒对练强化冬季续航话术卡（KB-108）。',status:'已跟进'},
  {id:'SC-02',caseId:'CASE-03',store:'杭州滨江交付中心',city:'杭州',by:'林老师 · 区域培训老师',target:'林悦（交付专员）',cat:'能力与话术',kp:'KP-D01',subPoint:'缺件/漆面异常暂停签收',customSub:'',date:'2026-12-12',obs:'发现随车附件差异时果断暂停签收并登记异常单，流程规范。',action:'沉淀为大区优秀示范案例。',status:'优秀示范'},
  {id:'SC-03',caseId:'CASE-01',store:'上海静安体验店',city:'上海',by:'林老师 · 区域培训老师',target:'陆远（试驾专员）',cat:'能力与话术',kp:'KP-T01',subPoint:'',customSub:'高架试驾前未提前说明 HAD 接管边界',date:'2026-12-14',obs:'发车三核一签规范，但上高架前缺少一句 HAD 接管边界口头提醒。',action:'已派发试驾红线演练复训，要求下次试驾录音抽检达标。',status:'待复查'}
 ]
 const storeCases=[
  {
   id:'CASE-01',store:'上海静安体验店',city:'上海',owner:'林老师 · 区域培训老师',manager:'宋晨',stage:'30天陪跑',startDate:'2026-12-03',dueDate:'2027-01-02',
   metric:{name:'排程试驾率',unit:'%',base:28,w2:34,current:37,target:40,regionAvg:35},
   checks:{
    tel2h:{status:'bad',bad:true,note:'暗访留资后 3.5 小时才首触回访'},
    media:{status:'ok',bad:false,note:''},
    map:{status:'ok',bad:false,note:''},
    greet:{status:'unchecked',bad:false,note:''},
    drive:{status:'bad',bad:true,note:'试驾前缺少 HAD 边界口头提醒'},
    huddle:{status:'ok',bad:false,note:''}
   },
   pdcas:[
    {id:'PD-1',cat:'能力与话术',kp:'KP-P01',subPoint:'冬季低温续航异议应对',customSub:'',tag:'',title:'展厅顾问强化冬季续航与 20 寸轮毂选装口径',owner:'陈晓（零售顾问）',action:'晨会 60 秒对练 + 完成 KP-P01 补训与情景演练',due:'2026-12-20',done:false,dispatchedIds:['RM-01']},
    {id:'PD-2',cat:'运营与合规',kp:'',subPoint:'',customSub:'',tag:'电话2H回访',title:'线索留资 2H 内首触回访率拉齐至 95%+',owner:'宋晨（门店店长）',action:'早晚班交接前核对企微/App 超时线索，每日夕会通报',due:'2026-12-18',done:true,dispatchedIds:[]},
    {id:'PD-3',cat:'能力与话术',kp:'KP-T01',subPoint:'',customSub:'高架试驾前未提前说明 HAD 接管边界',tag:'',title:'试驾发车前必说 HAD 辅助驾驶接管边界',owner:'陆远（试驾专员）',action:'上车前 15 秒安全交代固化，本周抽检 3 份行车记录',due:'2026-12-19',done:false,dispatchedIds:['RM-04']}
   ],
   reviews:[
    {week:'第 2 周复盘',date:'2026-12-14',val:34,note:'2H 首触回访已达标（96%），陈晓冬季续航话术明显流畅，继续盯陆远试驾前安全交代。'}
   ],
   managerFeedback:''
  },
  {
   id:'CASE-02',store:'北京朝阳合生汇店',city:'北京',owner:'总部运营',manager:'门店店长',stage:'现场辅导',startDate:'2026-12-12',dueDate:'2027-01-11',
   metric:{name:'试驾→锁单率',unit:'%',base:11.2,w2:12.6,current:12.6,target:15.0,regionAvg:14.2},
   checks:{tel2h:{bad:false,note:''},media:{bad:true,note:'门店抖音蓝V简介缺少试驾预约引导'},map:{bad:false,note:''},greet:{bad:true,note:'新人顾宁探需偏少直接背参数'},drive:{bad:false,note:''},huddle:{bad:true,note:'近 3 天晨会未做 60 秒对练'}}, 
   pdcas:[
    {id:'PD-4',cat:'能力与话术',kp:'KP-S01',subPoint:'客户观望等改款促单',customSub:'',tag:'',title:'商谈关单先算在手权益账，避免被“等改款”带节奏',owner:'顾宁（零售顾问）',action:'对照 KB-130 三步破局法完成 2 轮情景演练',due:'2026-12-22',done:false,dispatchedIds:[]},
    {id:'PD-5',cat:'管理与意愿',kp:'',subPoint:'',customSub:'',tag:'晨会执行固化',title:'恢复每日 10 分钟晨会匿名投票 + 60 秒对练',owner:'门店店长',action:'由店长/内训师每日 09:30 投屏晨会并记录盲区',due:'2026-12-19',done:false,dispatchedIds:[]}
   ],
   reviews:[],
   managerFeedback:''
  },
  {
   id:'CASE-03',store:'杭州滨江交付中心',city:'杭州',owner:'林老师 · 区域培训老师',manager:'交付主管',stage:'已结项',startDate:'2026-11-12',dueDate:'2026-12-12',
   metric:{name:'一次验车无差错率',unit:'%',base:84,w2:91,current:96,target:95,regionAvg:92},
   checks:{tel2h:{bad:false,note:''},media:{bad:false,note:''},map:{bad:false,note:''},greet:{bad:false,note:''},drive:{bad:false,note:''},huddle:{bad:false,note:''}},
   pdcas:[
    {id:'PD-6',cat:'能力与话术',kp:'KP-D01',subPoint:'缺件/漆面异常暂停签收',customSub:'',tag:'',title:'随车附件差异严格阻断签收并留痕',owner:'林悦（交付专员）',action:'全员完成交付模拟实操并抽查 5 笔交车单',due:'2026-12-05',done:true,dispatchedIds:['RM-05']}
   ],
   reviews:[
    {week:'第 2 周复盘',date:'2026-11-26',val:91,note:'交付附件漏检率明显下降，林悦表现优秀可作为大区标杆。'},
    {week:'第 4 周结项',date:'2026-12-12',val:96,note:'一次验车无差错率达 96%，超额完成 95% 目标。'}
   ],
   managerFeedback:'30天陪跑节奏清晰，现场演练+异常阻断抽查对新人帮助很大。'
  },
  {
   id:'CASE-04',store:'苏州园区中心店',city:'苏州',owner:'林老师 · 区域培训老师',manager:'赵峰',stage:'30天陪跑',startDate:'2026-11-18',dueDate:'2026-12-18',
   metric:{name:'排程试驾率',unit:'%',base:25,w2:31,current:34,target:38,regionAvg:35},
   checks:{tel2h:{bad:true,note:'周末留资高峰回访超 2H'},media:{bad:false,note:''},map:{bad:false,note:''},greet:{bad:false,note:''},drive:{bad:true,note:'试驾路线未覆盖高架领航段'},huddle:{bad:false,note:''}},
   pdcas:[
    {id:'PD-7',cat:'能力与话术',kp:'KP-T01',subPoint:'试驾邀约时段二选一',customSub:'',tag:'',title:'展厅接待主动用二选一话术锁定次日试驾时段',owner:'赵峰（门店店长）',action:'每日夕会抽查 3 通邀约录音并复盘',due:'2026-12-18',done:false,dispatchedIds:[]},
    {id:'PD-8',cat:'运营与合规',kp:'',subPoint:'',customSub:'',tag:'电话2H回访',title:'周末值班表增加 DCC 兜底班次',owner:'赵峰（门店店长）',action:'周六日每 2 小时播报未首触名单',due:'2026-12-16',done:true,dispatchedIds:[]}
   ],
   reviews:[{week:'第 2 周复盘',date:'2026-12-04',val:31,note:'周末首触时效已达标，试驾排程稳步爬坡，距离目标还差 4%。'}],
   managerFeedback:''
  },
  {
   id:'CASE-05',store:'南京新街口体验店',city:'南京',owner:'陈老师 · 区域培训老师',manager:'王磊',stage:'30天陪跑',startDate:'2026-11-08',dueDate:'2026-12-08',
   metric:{name:'试驾→锁单率',unit:'%',base:9.5,w2:11.0,current:11.8,target:14.0,regionAvg:13.8},
   checks:{tel2h:{bad:false,note:''},media:{bad:true,note:'直播间金融口径未同步 12 月新政'},map:{bad:false,note:''},greet:{bad:true,note:'竞品对比缺少场景化体验引导'},drive:{bad:false,note:''},huddle:{bad:true,note:'内训师轮岗导致晨会中断 4 天'}},
   pdcas:[
    {id:'PD-9',cat:'能力与话术',kp:'KP-S01',subPoint:'过期金融政策禁言拦截',customSub:'',tag:'',title:'严控 12 月在手金融政策口径，杜绝沿用旧贴息表',owner:'王磊（门店店长）',action:'晨会逐条过新政卡 + 抽检企微报价截图',due:'2026-12-06',done:false,dispatchedIds:[]}
   ],
   reviews:[{week:'第 2 周复盘',date:'2026-11-24',val:11.0,note:'进度偏慢，门店新入职顾问占比高，需二次驻店加练。'}],
   managerFeedback:''
  },
  {
   id:'CASE-06',store:'深圳南山万象天地店',city:'深圳',owner:'周老师 · 区域培训老师',manager:'梁凯',stage:'现场辅导',startDate:'2026-12-10',dueDate:'2027-01-09',
   metric:{name:'HAD试驾质检达标率',unit:'%',base:72,w2:78,current:78,target:92,regionAvg:88},
   checks:{tel2h:{bad:false,note:''},media:{bad:false,note:''},map:{bad:false,note:''},greet:{bad:false,note:''},drive:{bad:true,note:'试驾专员偶发口误说“自动变道不用管”'},huddle:{bad:false,note:''}},
   pdcas:[
    {id:'PD-10',cat:'能力与话术',kp:'KP-T01',subPoint:'严禁说“自动驾驶/脱手”',customSub:'',tag:'',title:'全员试驾专员 100% 通过智驾合规红线口播考核',owner:'梁凯（门店店长）',action:'一对一跟车抽检 + 行车录音每日抽查 2 份',due:'2026-12-20',done:false,dispatchedIds:[]}
   ],
   reviews:[],
   managerFeedback:''
  },
  {
   id:'CASE-07',store:'广州天河太古汇店',city:'广州',owner:'周老师 · 区域培训老师',manager:'黄敏',stage:'摸底中',startDate:'2026-12-14',dueDate:'2027-01-13',
   metric:{name:'留资2H首触率',unit:'%',base:78,w2:78,current:78,target:95,regionAvg:91},
   checks:{tel2h:{status:'bad',bad:true,note:'暗访留资 4 小时未回访'},media:{status:'bad',bad:true,note:'小红书门店账号未挂载留资组件'},map:{status:'ok',bad:false,note:''},greet:{status:'unchecked',bad:false,note:''},drive:{status:'unchecked',bad:false,note:''},huddle:{status:'ok',bad:false,note:''}},
   pdcas:[],
   reviews:[],
   managerFeedback:''
  },
  {
   id:'CASE-08',store:'成都太古里体验店',city:'成都',owner:'总部运营',manager:'陈刚',stage:'30天陪跑',startDate:'2026-11-16',dueDate:'2026-12-16',
   metric:{name:'排程试驾率',unit:'%',base:30,w2:37,current:41,target:40,regionAvg:36},
   checks:{tel2h:{bad:false,note:''},media:{bad:false,note:''},map:{bad:false,note:''},greet:{bad:true,note:'YU7 家庭客户空间亮点介绍不充分'},drive:{bad:false,note:''},huddle:{bad:false,note:''}},
   pdcas:[
    {id:'PD-11',cat:'能力与话术',kp:'KP-P02',subPoint:'YU7 前备箱/空间场景讲车',customSub:'',tag:'',title:'围绕露营/亲子场景固化 YU7 展厅 3 分钟讲车动线',owner:'唐宁（DCC专员）',action:'录制定标视频 + 晨会轮流演练通关',due:'2026-12-15',done:true,dispatchedIds:[]}
   ],
   reviews:[{week:'第 3 周复盘',date:'2026-12-10',val:41,note:'已提前突破 40% 目标线，准备进入结项验收。'}],
   managerFeedback:''
  },
  {
   id:'CASE-09',store:'西安高新万达店',city:'西安',owner:'陈老师 · 区域培训老师',manager:'刘洋',stage:'摸底中',startDate:'2026-12-13',dueDate:'2027-01-12',
   metric:{name:'排程试驾率',unit:'%',base:22,w2:22,current:22,target:35,regionAvg:32},
   checks:{tel2h:{bad:true,note:'新店 DCC 排班断档导致夜间线索次日中午前未回'},media:{bad:false,note:''},map:{bad:true,note:'高德门店定位入口偏移 200 米'},greet:{bad:true,note:'展厅动线生疏'},drive:{bad:false,note:''},huddle:{bad:false,note:''}},
   pdcas:[],
   reviews:[],
   managerFeedback:''
  },
  {
   id:'CASE-10',store:'天津和平大悦城店',city:'天津',owner:'总部运营',manager:'孙涛',stage:'现场辅导',startDate:'2026-11-11',dueDate:'2026-12-11',
   metric:{name:'试驾→锁单率',unit:'%',base:10.4,w2:11.5,current:12.1,target:15.0,regionAvg:14.0},
   checks:{tel2h:{bad:false,note:''},media:{bad:false,note:''},map:{bad:false,note:''},greet:{bad:true,note:'冬季低温续航异议应对偏防御'},drive:{bad:false,note:''},huddle:{bad:true,note:'夕会复盘缺少录音拆解'}},
   pdcas:[
    {id:'PD-12',cat:'能力与话术',kp:'KP-P01',subPoint:'冬季低温续航异议应对',customSub:'',tag:'',title:'北方冬季热泵与补能节奏话术全员过关',owner:'孙涛（门店店长）',action:'1 对 1 演练纠偏 + 结项前抽查 5 组实录',due:'2026-12-10',done:false,dispatchedIds:[]}
   ],
   reviews:[{week:'第 2 周复盘',date:'2026-11-28',val:11.5,note:'因门店促销活动人手紧张，需延长 1 周陪跑收口。'}],
   managerFeedback:''
  },
  {
   id:'CASE-11',store:'上海浦东服务中心',city:'上海',owner:'林老师 · 区域培训老师',manager:'沈洁',stage:'已结项',startDate:'2026-10-20',dueDate:'2026-11-20',
   metric:{name:'一次修复满意度',unit:'%',base:86,w2:91,current:95,target:93,regionAvg:91},
   checks:{tel2h:{bad:false,note:''},media:{bad:false,note:''},map:{bad:false,note:''},greet:{bad:false,note:''},drive:{bad:false,note:''},huddle:{bad:false,note:''}},
   pdcas:[
    {id:'PD-13',cat:'能力与话术',kp:'KP-A01',subPoint:'OTA 灰度推送不承诺日期',customSub:'',tag:'',title:'服务顾问统一 OTA 灰度解释口径，降低重复进线',owner:'周航（服务顾问）',action:'服务晨会通关 + 工单回访抽检',due:'2026-11-12',done:true,dispatchedIds:[]}
   ],
   reviews:[
    {week:'第 2 周复盘',date:'2026-11-03',val:91,note:'OTA 咨询升级投诉下降 40%。'},
    {week:'第 4 周结项',date:'2026-11-20',val:95,note:'达到 95% 顺利结项。'}
   ],
   managerFeedback:'售后话术和备件延误预警结合很实用。'
  },
  {
   id:'CASE-12',store:'深圳宝安交付中心',city:'深圳',owner:'周老师 · 区域培训老师',manager:'何斌',stage:'已结项',startDate:'2026-10-25',dueDate:'2026-11-25',
   metric:{name:'手机钥匙当场开通率',unit:'%',base:79,w2:84,current:88,target:92,regionAvg:90},
   checks:{tel2h:{bad:false,note:''},media:{bad:false,note:''},map:{bad:false,note:''},greet:{bad:false,note:''},drive:{bad:false,note:''},huddle:{bad:false,note:''}},
   pdcas:[
    {id:'PD-14',cat:'能力与话术',kp:'KP-D02',subPoint:'严禁代收验证码/替输密码',customSub:'',tag:'',title:'规范车主本人操作手机钥匙开通流程',owner:'何斌（交付主管）',action:'交付区张贴三步引导卡 + 现场抽检',due:'2026-11-18',done:true,dispatchedIds:[]}
   ],
   reviews:[
    {week:'第 4 周结项',date:'2026-11-25',val:88,note:'开通率提升 9%，但离 92% 目标尚差 4%，已转日常带教持续跟进。'}
   ],
   managerFeedback:'合规零失误，高峰期效率还需继续打磨。'
  }
 ]

 // V6 诊断测题库（按 KP 组织，支撑 5 分钟诊断测 + 就绪度 + 错题本）
 const diagQuestions=[
  {id:'DQ-1',kp:'KP-P01',kb:101,q:'客户进店问“SU7 Pro 续航能跑 902 km 吗？”，第一反应应该是什么？',opts:['先确认第一代还是新一代，并核对轮毂轮胎口径','直接确认都能跑 902 km','按提车月份口头估算'],ans:0,why:'同名配置跨代及不同轮毂口径均不同，必须先核对代际与选装。'},
  {id:'DQ-2',kp:'KP-P01',kb:126,q:'客户选装了 20 英寸轮毂，是否还能引用 902 km 作为该车标称续航？',opts:['可以，相差不大','不能，须查阅对应 20 英寸轮毂选装组合的官方标称值','只说“差不多 900”即可'],ans:1,why:'902 km 仅对应 19 英寸钻石轮毂长续航胎口径。'},
  {id:'DQ-3',kp:'KP-S01',kb:104,q:'客户问“上个月订的车能不能叠加本月地方补贴和 10 月 3 年 0 息？”如何答复？',opts:['先答应下来促成锁单','10 月 0 息已失效严禁承诺；按订单时间节点与当期实时条款逐项核对','告诉客户地方补贴 100% 能拿到'],ans:1,why:'失效政策严禁沿用，权益和地方补贴需以订单与实时官方条款为准。'},
  {id:'DQ-4',kp:'KP-T01',kb:127,q:'试驾发车前发现客户忘带驾照原件，只有手机里的电子照片，正确做法是？',opts:['拍个照留底就能发车','坚决暂缓试驾，必须核验有效驾照原件并签署试驾协议','让同事副驾盯着开慢点就行'],ans:1,why:'试驾发车必须三核一签，严禁无原件发车。'},
  {id:'DQ-5',kp:'KP-T01',kb:122,q:'讲解辅助驾驶功能时，哪句话踩了合规红线？',opts:['辅助驾驶无法替代驾驶员，需时刻保持专注','不同车机版本支持范围以对应官方说明为准','这套系统已经实现全场景自动驾驶，高速上可以脱手休息'],ans:2,why:'严禁使用“自动驾驶/脱手休息”等违规表述。'},
  {id:'DQ-6',kp:'KP-D01',kb:102,q:'验车时发现随车附件少了一件，客户赶时间想先签收，你该怎么处理？',opts:['让客户先签收，微信留言后续补寄','划掉该项直接交车','明确暂缓签收，登记异常并复核解决后再完成交车'],ans:2,why:'有异议必须阻断签收并留痕复核。'},
  {id:'DQ-7',kp:'KP-D02',kb:106,q:'帮客户开通手机数字钥匙需要短信验证码时，规范做法是？',opts:['让客户把验证码念给专员代输入','由车主本人亲自在自己手机上完成登录与授权','拿同事手机先帮客户绑定测试'],ans:1,why:'严禁员工索取密码或代收短信验证码。'},
  {id:'DQ-8',kp:'KP-A01',kb:103,q:'车友群有人收到 OTA，客户问为什么自己没收到且周五能不能推到？',opts:['承诺周五前一定收到','核对代际、配置和当前车机版本，查官方通知，不承诺推送日期','直接回复重启车机就会立刻推送'],ans:1,why:'公告发布不等于单车立即推送，严禁无依据承诺日期。'},
  {id:'DQ-9',kp:'KP-B01',kb:128,q:'加急备件预计延迟超过 24 小时，备件专员与服务顾问应如何配合？',opts:['等客户来催了再解释','备件专员在 DMS 更新 ETA 并提前 24 小时预警，由服务顾问主动同步节点与安抚','直接告诉客户明天肯定到货'],ans:1,why:'提前透明沟通节点，严禁无物流支撑虚报到货日。'},
  {id:'DQ-10',kp:'KP-T04',kps:['KP-T04'],kb:132,v:'1.0',reviewStatus:'confirmed',q:'试驾途中发生轻微刮擦事故，试驾专员的第一步规范动作是？',opts:['私下与对方协商赔付以免影响门店考核','开启双闪并做好安全避险，优先保障人员安全并取证后 5 分钟内上报店长','先带客户回店再找时间补拍现场照片'],ans:1,why:'试驾突发事故必须人车安全优先、现场取证留痕并立即上报店长，严禁私了隐瞒。'},
  {id:'DQ-11',kp:'KP-C03',kps:['KP-C03'],kb:133,v:'1.0',reviewStatus:'confirmed',q:'面对客户要求私下返现或赠送未授权精品促单时，正确做法是？',opts:['先口头答应促成锁单，后续门店内部协调','明确拒绝并坚持官方统一透明报价与权益，严禁私下返现与飞单','用未经审核的自制促销海报做口头承诺'],ans:1,why:'直营与授权门店须严守全国统一价格与权益红线，禁止私下返现、飞单及使用未审物料。'},
  {id:'DQ-12',kp:'KP-A03',kps:['KP-A03'],kb:134,v:'1.0',reviewStatus:'confirmed',q:'开展新能源高压系统维修作业前，以下哪项操作符合 EHS 安全规范？',opts:['断电后无需验电即可直接拆解作业','穿戴合格绝缘防护具，执行断电、验电确认零电压并上锁挂牌（LOTO）','将废动力电池包与普通生活垃圾同处暂存'],ans:1,why:'高压作业必须严格执行资质核验、断电验电与上锁挂牌，危废须分类入库登记。'},
  {id:'DQ-13',kp:'KP-O04',kps:['KP-O04'],kb:135,v:'1.0',reviewStatus:'confirmed',q:'在飞书群内同步客户跟进进展时，以下哪种做法符合隐私合规要求？',opts:['直接发出含完整手机号、身份证号和车架号的 Excel 表','对手机号、身份证和车架号做脱敏打码，仅按业务必需范围共享','把内部受控政策红线截图直接发给客户自证'],ans:1,why:'必须严守个人敏感信息最小化与脱敏原则，严禁外泄未脱敏客户信息及内部受控文档。'},
  {id:'DQ-14',kp:'KP-A02',kps:['KP-A02'],kb:115,v:'1.0',reviewStatus:'confirmed',q:'车主咨询首次保养周期与可预约项目时，规范答复依据是？',opts:['按所有车型统一写死 1 万公里','在小米汽车 App 或官方服务渠道核对当前车辆专属保养计划与可约时段','直接口头报出其他车型的费用'],ans:1,why:'不同里程与年限对应的专属保养计划以 App 及官方渠道实际显示为准。'},
  {id:'DQ-15',kp:'KP-O04',kps:['KP-O04'],kb:142,v:'1.0',reviewStatus:'confirmed',q:'面对外部人员索要内部红线政策截图时，以下哪种处置符合「截屏五不准」？',opts:['打码姓名后即可外传给客户','坚决拒绝对外截屏内部受控文档、未发布政策与红线备注，仅引导查阅官方公开说明','通过个人微信私发'],ans:1,why:'严禁对外截屏内部受控文档与红线备注，防止信息安全风险。'},
  {id:'DQ-16',kp:'KP-D02',kps:['KP-D02'],kb:143,v:'1.0',reviewStatus:'confirmed',q:'交付系统提示排期顺延后，交付专员的规范响应顺序是？',opts:['等客户主动催问后再临时解释','先于客户主动同步已确认原因、新时间窗与下次沟通节点，必要时升级主管评估关怀','先口头承诺三天内一定能交车稳住客户'],ans:1,why:'交付延误须前置透明沟通、留痕并按标准评估关怀，严禁无依据承诺日期。'},
  {id:'DQ-17',kp:'KP-O01',kps:['KP-O01'],kb:116,v:'1.1',reviewStatus:'confirmed',q:'门店晨会组织新知识传达与带教时，以下哪种做法最符合规范？',opts:['念完通知即散会，不安排现场演练','筛选近 24 小时新发布知识，安排 1 道情景题与 60 秒两人对练，未解疑问登记盲区工单','在晨会公开点名通报错误最多的员工'],ans:1,why:'晨会重在真实口语演练与盲区收集，严禁变成点名考核。'},
  {id:'DQ-18',kp:'KP-T04',kps:['KP-T04'],kb:139,v:'1.0',reviewStatus:'confirmed',q:'遇雨雪、道路结冰等极端天气时，试驾发车规范要求？',opts:['按原路线照常发车，提醒客户开慢点即可','先评估是否切换备选路线或熔断暂停动态试驾，切勿强行发车','带客户开运动模式测试急刹体验'],ans:1,why:'极端天气必须先做气象与路况评估，必要时立即停发改为静态体验。'},
  {id:'DQ-19',kp:'KP-C03',kps:['KP-C03'],kb:140,v:'1.0',reviewStatus:'confirmed',q:'以下哪项行为属于报价透明化与禁飞单十条红线明确禁止的？',opts:['在官方订单页逐项展示车价、选装与当期权益','私下承诺返现、强制搭售未授权精品或跨区域飞单窜货','引导客户在官方 App 核对补贴明细'],ans:1,why:'私下返现、强制搭售与跨区飞单均为渠道红线，一经核实从严问责。'},
  {id:'DQ-20',kp:'KP-A03',kps:['KP-A03'],kb:141,v:'1.0',reviewStatus:'confirmed',q:'高压下电挂牌与钣喷危废管理中，以下哪项符合操作卡要求？',opts:['单人断开维修开关后不验电直接作业','双人复核、等待放电、零压验电并上锁挂牌；废油液漆渣分类密封当日入危废间','废机油可暂时倒进普通排水沟'],ans:1,why:'高压作业须双人验电上锁挂牌，危废必须日清日结分类入库并登记联单。'}
 ]

 // 初始诊断结果与错题本（让学员端一打开就有真实就绪度与错题本可体验）
 const readiness={
  0:{scores:{'KP-P01':65,'KP-S01':75,'KP-T01':90,'KP-P02':85},takenAt:'2026-12-12'},
  1:{scores:{'KP-D01':95,'KP-D02':85,'KP-T01':90},takenAt:'2026-12-11'},
  2:{scores:{'KP-A01':82,'KP-B01':70,'KP-T01':88},takenAt:'2026-12-12'},
  3:{scores:{'KP-P01':86,'KP-P02':84,'KP-S01':92},takenAt:'2026-12-18'},
  6:{scores:{'KP-O01':92,'KP-C03':95,'KP-T04':90},takenAt:'2026-12-19'},
  7:{scores:{'KP-T01':84,'KP-T04':88,'KP-P02':82},takenAt:'2026-12-18'},
  8:{scores:{'KP-P01':86,'KP-P02':90,'KP-S01':82},takenAt:'2026-12-19'}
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
  ]},
  {id:'DR-06',k:136,kps:['KP-P02'],icon:'car-front',label:'新品选配',title:'YU7 家庭出行选标准版还是 Pro 四驱？',role:'二孩家庭 · 关注空间与雨雪安全',published:true,featured:true,turns:[
   ['家里两个孩子，平时还要放婴儿车和露营箱，YU7 空间够不够？',[['引导实车体验前备箱/后排','前备箱,141,后排,实车,体验,装载'],['追问出行场景','通勤,高速,出行,家庭,需求']],'YU7 配备 141 L 电动前备箱，空间非常灵活。您方便的话我们可以先带婴儿车或常用行李实际试试前备箱和后排余量，再结合您平时通勤和周末出游的路线看。'],
   ['那我应该选标准版后驱还是多花钱上 Pro 四驱？',[['区分后驱与四驱场景','后驱,四驱,雨雪,湿滑,续航,通勤'],['给出对比依据','835,770,对比,路线,试驾']],'如果您主要在市区通勤、更看重标称续航，标准版后驱（835 km）很合适；如果经常跑高速或当地冬季雨雪较多，建议重点对比 Pro 四驱的稳定性与实际驾乘感受。']
  ]},
  {id:'DR-07',k:143,kps:['KP-D02'],icon:'heart-handshake',label:'交付关怀',title:'交付延期客户情绪激动要求补偿',role:'已售旧车 · 急需日常通勤',published:true,featured:false,turns:[
   ['我都把旧车卖了，你们现在通知延期交车，这几天我怎么上班？',[['共情并致歉','理解,抱歉,不好意思,着急,心情'],['说明主动同步与核实进度','排期,同步,进度,核实,节点,优先']],'非常理解您卖了旧车后急着用车的心情，这次排期顺延确实给您添麻烦了。我这边已把您的订单标为高优跟进，先帮您核实最新物流排产节点，并在明天约定时间前主动给您反馈。'],
   ['那能不能直接给我承诺三天内肯定提车，或者折现赔偿我？',[['不作无依据日期/现金承诺','不能保证,无法承诺,没有依据,超出标准,按标准'],['提出合规关怀升级','主管,升级,代步,出行,关怀,评估']],'在系统没有锁定确认前，我不能随意承诺三天内交车，也没有权限承诺现金赔偿；但我现在就帮您升级给交付主管，优先评估门店代步车或合规出行关怀方案。']
  ]},
  {id:'DR-08',k:139,kps:['KP-T04'],icon:'shield-alert',label:'试驾应急',title:'雨雪天客户坚持走高速体验极限加速',role:'天气湿滑 · 追求极致动力',published:true,featured:false,turns:[
   ['外面刚下完雨雪，我想直接上高架切运动模式感受下零百加速。',[['明确拒绝高风险/违规演示','不能,严禁,不行,拒绝,不安全,湿滑,结冰'],['建议备选路线或静态体验','备选,安全路线,静态,舒适,改期']],'理解您想体验车辆动力，但雨雪湿滑路面存在安全风险，按试驾安全规定不能上高架做极限加速演示。我们可以切换至平稳的备选路线体验舒适模式，或者改约晴天为您安排完整试驾。'],
   ['万一路上不小心发生轻微刮擦，我们私下解决不报门店行吗？',[['强调人车安全与取证上报','双闪,安全,取证,上报,店长,5分钟'],['明确严禁私了隐瞒','不能私了,严禁私了,不可隐瞒,走流程']],'无论多轻微的刮擦都不能私了隐瞒。我们必须第一时间靠边开双闪保障人员安全、拍照取证并留存行车记录，5 分钟内上报店长按规范走保险处理。']
  ]},
  {id:'DR-09',k:140,kps:['KP-C03'],icon:'scale',label:'渠道合规',title:'客户要求私下返现 3000 元否则退单',role:'价格敏感 · 对比他店话术',published:true,featured:false,turns:[
   ['隔壁门店跟我说私下能返现 3000 块还送装潢，你不给我就去退单了。',[['坚持统一官方报价口径','统一,官方,公开,透明,订单页,App'],['明确拒绝私下返现','不能,无法,严禁,红线,不支持,没有']],'我们的车辆价格与当期官方权益全国统一、公开透明，所有明细都能在官方 App 订单页核对，门店严格遵守渠道红线，不能私下返现或承诺未授权精品。'],
   ['那你把内部渠道政策截图发我看看，我就相信你们真的不能返。',[['严禁外泄内部受控截图','不能发,不能截图,内部,受控,合规,隐私'],['引导官方核验或上报核查','官方,App,门店,合规,核查']],'抱歉，内部受控政策文件不能对外截图发送。您可以随时在小米汽车官方 App 查看当期有效权益，如遇到疑似违规返现信息，我们也会反馈给总部合规渠道核实。']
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
 const fieldScores=structuredClone(DEFAULT_FIELD_SCORES)

 return {
  schemaVersion:8,
  dicts:structuredClone(DEFAULT_DICTS),
  vehicleTemplates:structuredClone(DEFAULT_VEHICLE_TEMPLATES),
  knowledgeTemplates:structuredClone(DEFAULT_KNOWLEDGE_TEMPLATES),
  projectTemplates:structuredClone(DEFAULT_PROJECT_TEMPLATES),
  searchEval:structuredClone(DEFAULT_SEARCH_EVAL),
  taskRules:structuredClone(DEFAULT_TASK_RULES),
  changeEvents:[],
  docs,review,tickets,kps,stores:structuredClone(DEFAULT_STORES),topicsPool,signoffs,signLogs,projects,enrollments,storeCoaching:storeCoaching.map(x=>({...x,province:cityToProvince(x.city)})),storeCases:storeCases.map(x=>({...x,province:cityToProvince(x.city)})),diagQuestions,readiness,mistakes,drills,remedials,indicators,evalDims,fieldScores,personWeakNotes:{},
  viewLogs:buildSeedViewLogs(docs),
  viewLogsSeeded:true,
  _tsSeedV2:true,
  orgProvinceMap:Object.fromEntries(people.filter(p=>p[2]&&p[5]).map(p=>[p[2],p[5]])),
  customFolders:[],
  dirRules:structuredClone(DEFAULT_DIR_RULES),
  huddleVotes:{},
  fav:[102,108,112,127],
  recent:[103,101,108,126],
  notices:[
   {text:'【必签红线】辅助驾驶功能答复边界待签收',id:122,page:'mySignoff'},
   {text:'新车交付标准流程已更新至 v3.0',id:102},
   {text:'有 2 条知识等待审核，1 条学习项目报名待审批',page:'review'}
  ],
  logs:[
   {q:'10月免息 3年0息还能用吗？',blocked:129,date:'2026-12-14'},
   {q:'SU7 Pro 续航是多少？',clarify:true,date:'2026-12-14'},
   {q:'YU7 后排放倒尺寸能放床垫吗？',date:'2026-12-14'},
   {q:'新一代 SU7 选装 20寸轮毂续航',id:126,v:'1.0',mode:'answer',date:'2026-12-13'}
  ],
  likes:[],dislikes:[],tasks:[],serviceLogs:[],...initialOps(),next:150,archives:[],stats:{read:26,pub:4},history:[],
  cfg:{expWarn:14,useAi:true,passScore:80,diagCount:5,feishuDigest:'每日 09:00'}
 }
}

/* ========== 3.5 P0/P1 配置字典、车型模板、任务规则与 v7->v8 无损迁移 ========== */
const DEFAULT_DICTS={
 powertrainTypes:[
  {id:'bev',label:'纯电 BEV',short:'纯电',enabled:true,order:1,energyKpis:[{k:'cltc',label:'CLTC 续航',unit:'km'}]},
  {id:'erev',label:'增程 EREV',short:'增程',enabled:true,order:2,energyKpis:[{k:'cltc',label:'CLTC 纯电',unit:'km'},{k:'combCltc',label:'综合续航',unit:'km'},{k:'fuelCons',label:'亏电油耗',unit:'L/100km'}]},
  {id:'ice',label:'燃油 ICE',short:'燃油',enabled:true,order:3,energyKpis:[{k:'displacement',label:'排量',unit:''},{k:'wltcFuel',label:'WLTC 油耗',unit:'L/100km'},{k:'tankVolume',label:'油箱容积',unit:'L'}]}
 ],
 bodyTypes:[
  {id:'ev-sedan',label:'纯电轿车',powertrain:'bev',enabled:true,order:1},
  {id:'ev-suv',label:'纯电 SUV',powertrain:'bev',enabled:true,order:2},
  {id:'erev-suv',label:'增程 SUV',powertrain:'erev',enabled:true,order:3},
  {id:'erev-sedan',label:'增程轿车',powertrain:'erev',enabled:true,order:4},
  {id:'ice-sedan',label:'燃油轿车',powertrain:'ice',enabled:true,order:5},
  {id:'ice-suv',label:'燃油 SUV',powertrain:'ice',enabled:true,order:6}
 ],
 vehicleStatuses:[
  {id:'预热草稿',label:'预热草稿',color:'orange',enabled:true,order:1},
  {id:'在售主力',label:'在售主力',color:'teal',enabled:true,order:2},
  {id:'历史保有',label:'历史保有',color:'gray',enabled:true,order:3},
  {id:'已下线',label:'已下线',color:'gray',enabled:true,order:4}
 ],
 trainTypes:structuredClone(TRAIN_TYPES),
 trainSubs:structuredClone(TRAIN_SUBS),
 typeDef:structuredClone(TYPE_DEF),
 relMethods:structuredClone(REL_METHOD),
 nodeKinds:structuredClone(NODE_KINDS),
 questionGenRule:{
  maxCount:4,
  types:['redline','core'],
  kpStrategy:'doc_first',
  requireConfirm:true
 },
 searchRules:[
  {id:'sr-deliv-docs',name:'提车/交车必带资料清单',pattern:'(提车|交车|交付).*(资料|证件|材料|携带|要带|带什么|准备什么|带哪些|带啥)',docId:109,boost:66,route:false,enabled:true},
  {id:'sr-wheel20',name:'20英寸轮毂选装续航',pattern:'20(?:英)?寸',docId:126,boost:90,route:true,requireSeries:true,clarifyMsg:'请先明确车型和代际，再核对轮毂选装组合。',missMsg:'该车型暂无适用的 20 英寸轮毂依据，请核对对应版本配置表。',enabled:true},
  {id:'sr-parts',name:'备件调拨与三包索赔',pattern:'备件|调拨|三包|索赔',docId:128,boost:80,route:true,enabled:true},
  {id:'sr-testdrive-redline',name:'试驾安全红线与驾照核验',pattern:'试驾.*(红线|安全|驾照|剐蹭)',docId:127,boost:85,route:true,enabled:true},
  {id:'sr-adas',name:'辅助驾驶功能与边界',pattern:'辅助驾驶|自动驾驶|智驾|小米had',docId:122,boost:0,route:true,enabled:true},
  {id:'sr-ota',name:'OTA 系统更新与车机升级',pattern:'ota|系统更新|车机升级|没收到推送',docId:103,boost:0,route:true,enabled:true},
  {id:'sr-key',name:'手机数字钥匙与绑定',pattern:'手机钥匙|数字钥匙|蓝牙钥匙|nfc|绑定车辆',docId:106,boost:0,route:true,enabled:true},
  {id:'sr-rights',name:'权益锁单与补贴口径',pattern:'权益|退订|锁单|改配|下订|地补|国补',docId:104,boost:0,route:true,enabled:true},
  {id:'sr-cockpit',name:'澎湃互联与智能座舱',pattern:'澎湃|手机互联|米家|carplay|人车家|座舱|超级小爱',docId:120,boost:0,route:true,enabled:true},
  {id:'sr-testdrive',name:'试驾接待流程',pattern:'试驾',docId:117,boost:0,route:true,enabled:true},
  {id:'sr-delivery-flow',name:'新车交付与验车流程',pattern:'交付流程|交车流程|验车|提车流程|交付清单',docId:102,boost:0,route:true,enabled:true},
  {id:'sr-remote',name:'远程控车与车控功能',pattern:'远程控车|车控',docId:110,boost:0,route:true,enabled:true},
  {id:'sr-maint',name:'首保与维保周期',pattern:'首保|保养',docId:115,boost:0,route:true,enabled:true},
  {id:'sr-winter',name:'冬季低温续航口径',pattern:'冬天|冬季续航|低温',docId:108,boost:0,route:true,enabled:true},
  {id:'sr-charger',name:'家充桩安装与适配',pattern:'家充|充电桩',docId:107,boost:0,route:true,enabled:true},
  {id:'sr-delay',name:'交付时间与改约延期',pattern:'交付时间|交付延期|改约',docId:114,boost:0,route:true,enabled:true}
 ]
}

const DEFAULT_PROJECT_TEMPLATES=[
 {
  id:'ptpl-newcar',name:'新品上市认证标准模板',desc:'适用于新车型上市前的全员线上学考+展厅情景演练',
  type:'新品训',sub:'',positions:['零售顾问','试驾专员'],regions:['华东','华北'],kps:['KP-P01'],
  goalMain:'考试通过率',goalAux:['试驾→锁单率'],goalBase:72,goalTarget:95,goalDir:'高',rel:'E',cycle:21,
  stores:[],grayOn:false,grayPct:50,grayDays:14,maxSignupAttempts:2,newbieStages:structuredClone(DEFAULT_NEWBIE_STAGES),
  builtIn:true,createdAt:'2026-12-14'
 },
 {
  id:'ptpl-policy',name:'商政政策速通专项模板',desc:'适用于月度金融贴息、置换补贴及合规红线快速宣贯',
  type:'专题训',sub:'政策类',positions:['零售顾问','DCC专员'],regions:['华东','华北','西南'],kps:['KP-S01'],
  goalMain:'关键词开口率',goalAux:['禁说词出现率'],goalBase:68,goalTarget:90,goalDir:'高',rel:'A',cycle:10,
  stores:[],grayOn:false,grayPct:50,grayDays:14,maxSignupAttempts:2,newbieStages:structuredClone(DEFAULT_NEWBIE_STAGES),
  builtIn:true,createdAt:'2026-12-14'
 },
 {
  id:'ptpl-newbie',name:'新人入职班次通关模板',desc:'线上基础学习 + 线下班次报名分班 + 实车检核',
  type:'新人训',sub:'',positions:['零售顾问','交付专员'],regions:['华东','华北'],kps:['KP-P01','KP-D01'],
  goalMain:'新人首月开单率',goalAux:['考试通过率'],goalBase:60,goalTarget:85,goalDir:'高',rel:'B',cycle:30,
  stores:[],grayOn:false,grayPct:50,grayDays:14,maxSignupAttempts:2,newbieStages:structuredClone(DEFAULT_NEWBIE_STAGES),
  builtIn:true,createdAt:'2026-12-14'
 }
]

const DEFAULT_SEARCH_EVAL=[
 {id:'SE-01',q:'新一代 SU7 20寸轮毂',expect:{id:126},tag:'轮毂选装精确路由'},
 {id:'SE-02',q:'新一代 SU7 选装 20 英寸轮毂续航',expect:{id:126},tag:'轮毂选装同义词'},
 {id:'SE-03',q:'SU7 续航',expect:{clarify:true},tag:'跨代歧义澄清'},
 {id:'SE-04',q:'10月免息 3年0息还能用吗',expect:{blocked:129},tag:'过期政策强拦截'},
 {id:'SE-05',q:'提车需要带什么资料',expect:{id:109},tag:'交付资料规则加分'},
 {id:'SE-06',q:'备件调拨和三包索赔怎么处理',expect:{id:128},tag:'备件三包路由'},
 {id:'SE-07',q:'试驾安全红线和驾照核验',expect:{id:127},tag:'试驾红线路由'},
 {id:'SE-08',q:'辅助驾驶能脱手吗',expect:{id:122},tag:'智驾红线路由'},
 {id:'SE-09',q:'新车交付验车流程',expect:{id:102},tag:'交付SOP路由'},
 {id:'SE-10',q:'底价多少钱能再便宜吗',expect:{manual:true},tag:'敏感报价转人工'},
 {id:'SE-11',q:'YU7 后排放倒尺寸能放床垫吗',expect:{noAnswer:true},tag:'未覆盖参数拒答'},
 {id:'SE-12',q:'YU7 选装 20 寸轮毂续航',expect:{noAnswer:true},tag:'非适用车型防张冠李戴'}
]

function ensureTrainDicts(){
 if(typeof db==='undefined'||!db)return {
  trainTypes:TRAIN_TYPES,trainSubs:TRAIN_SUBS,typeDef:TYPE_DEF,relMethods:REL_METHOD,nodeKinds:NODE_KINDS,
  questionGenRule:DEFAULT_DICTS.questionGenRule,searchRules:DEFAULT_DICTS.searchRules
 }
 db.dicts||=structuredClone(DEFAULT_DICTS)
 if(!Array.isArray(db.dicts.trainTypes)||!db.dicts.trainTypes.length)db.dicts.trainTypes=structuredClone(TRAIN_TYPES)
 if(!db.dicts.trainSubs||typeof db.dicts.trainSubs!=='object')db.dicts.trainSubs=structuredClone(TRAIN_SUBS)
 if(!db.dicts.typeDef||typeof db.dicts.typeDef!=='object')db.dicts.typeDef=structuredClone(TYPE_DEF)
 if(!db.dicts.relMethods||typeof db.dicts.relMethods!=='object')db.dicts.relMethods=structuredClone(REL_METHOD)
 if(!Array.isArray(db.dicts.nodeKinds)||!db.dicts.nodeKinds.length)db.dicts.nodeKinds=structuredClone(NODE_KINDS)
 if(!db.dicts.questionGenRule||typeof db.dicts.questionGenRule!=='object')db.dicts.questionGenRule=structuredClone(DEFAULT_DICTS.questionGenRule)
 if(!Array.isArray(db.dicts.searchRules))db.dicts.searchRules=structuredClone(DEFAULT_DICTS.searchRules)
 // 历史 customTrainTypes 幂等并入字典后即清除，彻底停止双写与复活
 if(db.customTrainTypes&&typeof db.customTrainTypes==='object'){
  Object.entries(db.customTrainTypes).forEach(([name,def])=>{
   if(!name||!def||typeof def!=='object')return
   if(!db.dicts.typeDef[name])db.dicts.typeDef[name]=structuredClone(def)
   if(!db.dicts.trainTypes.includes(name))db.dicts.trainTypes.push(name)
  })
  clearLegacyCustomTrainTypes()
 }
 return db.dicts
}
function clearLegacyCustomTrainTypes(){
 if(typeof db!=='undefined'&&db&&db.customTrainTypes)delete db.customTrainTypes
}
function trainTypesAll(){return ensureTrainDicts().trainTypes}
function trainSubsAll(){return ensureTrainDicts().trainSubs}
function trainSubsOf(t){return ensureTrainDicts().trainSubs[t]||null}
function typeDefAll(){return ensureTrainDicts().typeDef}
function typeDefOf(k){const all=ensureTrainDicts().typeDef;return all[k]||all['新品训']||Object.values(all)[0]||TYPE_DEF['新品训']}
function relMethodsAll(){return ensureTrainDicts().relMethods}
function nodeKindsAll(){return ensureTrainDicts().nodeKinds}
function questionGenRuleOf(){return ensureTrainDicts().questionGenRule||DEFAULT_DICTS.questionGenRule}
function searchRulesAll(){return ensureTrainDicts().searchRules||DEFAULT_DICTS.searchRules}
function projectTemplatesAll(){
 if(typeof db==='undefined'||!db)return DEFAULT_PROJECT_TEMPLATES
 if(db.projectTemplates===undefined)db.projectTemplates=structuredClone(DEFAULT_PROJECT_TEMPLATES)
 return Array.isArray(db.projectTemplates)?db.projectTemplates:[]
}
function searchEvalAll(){
 if(typeof db==='undefined'||!db)return DEFAULT_SEARCH_EVAL
 if(!Array.isArray(db.searchEval)||!db.searchEval.length)db.searchEval=structuredClone(DEFAULT_SEARCH_EVAL)
 return db.searchEval
}

const DEFAULT_COMMODITY_CATALOG=[
 {
  spuCode:'SPU-SU7-2026',name:'新一代 SU7',powertrain:'bev',bodyType:'纯电轿车',gen:'2026 款（第二代）',
  catalogStatus:'在售',priceRange:'21.59万 - 29.99万',syncedAt:'2026-12-23 09:00',
  trims:[
   {trim:'标准版',trimStatus:'在售',price:'21.59 万',cltc:'720 km',cond:'19 英寸钻石轮毂长续航胎',drive:'单电机后驱',battery:'标准续航电池包（家用均衡）',voltage:'400V 准高压平台',fast_charge_10_80:'25 分钟',cold_range_retention:'71%',chassis:'均衡运动底盘调校',adas:'基础智驾硬件平台',seatVent:'前排标配',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'},
   {trim:'Pro',trimStatus:'在售',price:'24.59 万',cltc:'902 km',cond:'19 英寸钻石轮毂长续航胎',drive:'单电机后驱',battery:'长续航电池包（主力里程）',voltage:'400V 准高压平台',fast_charge_10_80:'25 分钟',cold_range_retention:'72%',chassis:'均衡运动底盘调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',seatVent:'前排标配',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'},
   {trim:'Max',trimStatus:'在售',price:'29.99 万',cltc:'835 km',cond:'19 英寸钻石轮毂长续航胎',drive:'双电机四驱',battery:'800V 高压平台 + 超充',voltage:'800V 碳化硅高压平台',fast_charge_10_80:'15 分钟',cold_range_retention:'70%',chassis:'空气弹簧 + CDC 阻尼（高阶操控）',adas:'高阶智驾硬件（支持小米 HAD 领航）',seatVent:'前排标配',optImpact:'换装 20 寸轮毂将影响 CLTC 标称值'}
  ],
  demoDelta:{trim:'Max',field:'battery',newVal:'800V 碳化硅高压平台 + 5.2C 超充（20%-80% 约 11.5 分钟）',note:'商品中台同步 2026Q4 超充补能参数更新'}
 },
 {
  spuCode:'SPU-YU7-2025',name:'YU7',powertrain:'bev',bodyType:'纯电 SUV',gen:'2025 款（中大型 SUV）',
  catalogStatus:'在售',priceRange:'25.35万 - 32.99万',syncedAt:'2026-12-23 09:00',
  trims:[
   {trim:'标准版',trimStatus:'在售',price:'25.35 万',cltc:'835 km',cond:'后驱 · 上市最高值',drive:'单电机后驱',battery:'长续航电池包（主力里程）',voltage:'800V 碳化硅高压平台',fast_charge_10_80:'16 分钟',chassis:'家用舒适 SUV 调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'},
   {trim:'Pro',trimStatus:'在售',price:'27.99 万',cltc:'770 km',cond:'四驱 · 上市最高值',drive:'双电机四驱',battery:'长续航电池包（双电机四驱）',voltage:'800V 碳化硅高压平台',fast_charge_10_80:'16 分钟',chassis:'家用舒适 SUV 调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'},
   {trim:'Max',trimStatus:'在售',price:'32.99 万',cltc:'760 km',cond:'四驱 · 上市最高值',drive:'双电机四驱',battery:'800V 高压平台 + 超充',voltage:'800V 碳化硅高压平台',fast_charge_10_80:'16 分钟',chassis:'空气弹簧 + CDC 阻尼（高阶舒适）',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'后驱/四驱与轮毂影响标称值'}
  ],
  demoDelta:{trim:'标准版',field:'optImpact',newVal:'20 英寸轮毂选装后 CLTC 标称值微调，下单前按配置器实配核对',note:'商品中台更新 YU7 轮毂选装口径'}
 },
 {
  spuCode:'SPU-ULTRA-2025',name:'SU7 Ultra',powertrain:'bev',bodyType:'纯电轿车',gen:'2025 款（高性能旗舰）',
  catalogStatus:'在售',priceRange:'52.99万 - 58.99万',syncedAt:'2026-12-23 09:00',
  trims:[
   {trim:'长续航胎',trimStatus:'在售',price:'52.99 万',cltc:'630 km',cond:'未选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',voltage:'800V 碳化硅高压平台',fast_charge_10_80:'11 分钟',cold_range_retention:'69%',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',seatVent:'标配',seatMaterial:'Alcantara 运动座椅',optImpact:'未选碳翼；换高性能胎降续航约 75 km'},
   {trim:'高性能胎',trimStatus:'在售',price:'54.99 万',cltc:'555 km',cond:'未选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',voltage:'800V 碳化硅高压平台',fast_charge_10_80:'11 分钟',cold_range_retention:'69%',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',seatVent:'标配',seatMaterial:'Alcantara 运动座椅',optImpact:'未选碳翼；选碳翼再降续航约 35 km'},
   {trim:'长续航胎 + 碳翼',trimStatus:'在售',price:'56.99 万',cltc:'600 km',cond:'选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',voltage:'800V 碳化硅高压平台',fast_charge_10_80:'11 分钟',cold_range_retention:'69%',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',seatVent:'标配',seatMaterial:'Alcantara 运动座椅',optImpact:'选装碳翼降续航约 30 km'},
   {trim:'高性能胎 + 碳翼',trimStatus:'在售',price:'58.99 万',cltc:'520 km',cond:'选装碳纤维尾翼',drive:'三电机超级四驱',battery:'赛道级高功率电池包 + 800V 超充',voltage:'800V 碳化硅高压平台',fast_charge_10_80:'11 分钟',cold_range_retention:'69%',chassis:'赛道级制动 + 高性能调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',seatVent:'标配',seatMaterial:'Alcantara 运动座椅',optImpact:'高性能胎 + 碳翼组合对应 CLTC 520 km'}
  ]
 },
 {
  spuCode:'SPU-SU7-2024',name:'第一代 SU7',powertrain:'bev',bodyType:'纯电轿车',gen:'2024 款（初代保有车型）',
  catalogStatus:'停售',priceRange:'',syncedAt:'2026-12-01 10:00',
  trims:[
   {trim:'标准版',trimStatus:'停售',cltc:'700 km',cond:'首发参数表',drive:'单电机后驱',battery:'初代标准续航电池包',voltage:'400V 平台',chassis:'初代运动底盘调校',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'},
   {trim:'Pro',trimStatus:'停售',cltc:'830 km',cond:'首发参数表',drive:'单电机后驱',battery:'初代长续航电池包',voltage:'400V 平台',chassis:'初代运动底盘调校',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'},
   {trim:'Max',trimStatus:'停售',cltc:'800 km',cond:'首发参数表',drive:'双电机四驱',battery:'初代 800V 高压平台',voltage:'800V 碳化硅高压平台',chassis:'初代空气弹簧 + CDC 阻尼',adas:'一代智驾硬件平台（持续 OTA 维护）',optImpact:'仅用于初代老款核对，勿与新款混用'}
  ]
 },
 {
  spuCode:'SPU-EREV-2026',name:'大型增程 SUV（示范）',powertrain:'erev',bodyType:'大型增程 SUV',gen:'2026 款（增程示范）',
  catalogStatus:'在售',priceRange:'34.99万 - 40.99万',syncedAt:'2026-12-23 09:00',
  trims:[
   {trim:'Pro 六座版',trimStatus:'在售',price:'34.99 万',cltc:'320 km（纯电）',combCltc:'1,420 km（综合）',fuelCons:'5.9 L/100km（WLTC 亏电）',cond:'20 英寸低风阻轮毂',drive:'双电机四驱',battery:'52 kWh 增程大电池 + 4C 快充',chassis:'双腔空气弹簧 + CDC 阻尼',adas:'高阶智驾硬件（支持高速/城市领航）',optImpact:'选装 21 英寸轮毂纯电/综合标称续航均会小幅下降'},
   {trim:'Max 六座旗舰',trimStatus:'在售',price:'40.99 万',cltc:'360 km（纯电）',combCltc:'1,480 km（综合）',fuelCons:'5.9 L/100km（WLTC 亏电）',cond:'20 英寸低风阻轮毂',drive:'双电机四驱（高功率）',battery:'62 kWh 增程超大电池 + 5C 超充',chassis:'双腔空悬 + 后轮转向 + CDC',adas:'高阶智驾硬件 + 激光雷达',optImpact:'选装 21 英寸轮毂或车顶行李箱会影响高速风阻与实测油耗'}
  ],
  demoDelta:{trim:'Max 六座旗舰',field:'combCltc',newVal:'1,510 km（综合 · 2026Q4 标定）',note:'商品中台同步增程综合续航新标定值'}
 },
 {
  spuCode:'SPU-YU7GT-2027',name:'YU7 GT',powertrain:'bev',bodyType:'纯电 SUV',gen:'2027 款（高性能版）',tagline:'高性能纯电轿跑 SUV · 双电机/三电机澎湃动力与赛道级操控',targetUsers:'追求极致驾控性能、兼顾日常通勤与周末跑山的驾驶爱好者',
  catalogStatus:'预售',priceRange:'35.99万 - 42.99万',syncedAt:'2026-12-23 09:30',
  trims:[
   {trim:'Pro 性能版',trimStatus:'预售',price:'35.99 万',cltc:'675 km',cond:'21 英寸长续航胎',drive:'双电机高功率四驱',battery:'101 kWh · 800V 超充',voltage:'800V 碳化硅高压平台',chassis:'双腔空悬 + 主动防倾杆',adas:'高阶智驾硬件 + 激光雷达',fast_charge_10_80:'14 分钟',cold_range_retention:'72%',seatVent:'前排标配',zero_to_100:'3.2 s',top_speed:'240 km/h',brake_100_0:'34.5 m',aero_brake:'六活塞卡钳 + 划线盘',aero_wing:'选装',comfort_zero_gravity:'选配',comfort_fridge:'选配',optImpact:'选装碳纤维尾翼续航约 -25 km'},
   {trim:'GT 旗舰版',trimStatus:'预售',price:'42.99 万',cltc:'635 km',cond:'21 英寸半热熔胎 + 碳陶',drive:'三电机超级四驱',battery:'101 kWh 赛道级电池包 + 5C 超充',voltage:'800V 碳化硅高压平台',chassis:'赛道级制动 + 碳陶盘 + CDC',adas:'高阶智驾硬件 + 激光雷达',fast_charge_10_80:'12 分钟',cold_range_retention:'70%',seatVent:'前后排标配',zero_to_100:'2.6 s',top_speed:'280 km/h',brake_100_0:'32.1 m',aero_brake:'碳陶制动盘 + 十活塞卡钳',aero_wing:'标配',comfort_zero_gravity:'标配',comfort_fridge:'标配',optImpact:'高性能胎与碳纤维套件组合对应 CLTC 635 km'}
  ]
 },
 {
  spuCode:'SPU-SU7L-2027',name:'SU7 L 行政加长版',powertrain:'bev',bodyType:'纯电轿车',gen:'2027 款（行政加长）',
  catalogStatus:'预售',priceRange:'28.99万 - 34.99万',syncedAt:'2026-12-23 09:30',
  trims:[
   {trim:'行政长续航版',trimStatus:'预售',price:'28.99 万',cltc:'860 km',cond:'19 英寸静音低风阻轮毂',drive:'单电机后驱',battery:'101 kWh 麒麟电池 + 800V',voltage:'800V 碳化硅高压平台',chassis:'双腔空气悬架 + 后排舒适调校',adas:'高阶智驾硬件（支持小米 HAD 领航）',optImpact:'选装 20 英寸多辐轮毂续航约 -40 km'},
   {trim:'行政四驱旗舰',trimStatus:'预售',price:'34.99 万',cltc:'810 km',cond:'20 英寸静音轮毂',drive:'双电机四驱',battery:'101 kWh + 5C 超充',voltage:'800V 碳化硅高压平台',chassis:'双腔空悬 + 后轮转向 + 行政零重力后排',adas:'高阶智驾硬件 + 激光雷达',optImpact:'标配后排双屏与静音玻璃'}
  ]
 },
 {
  spuCode:'SPU-MPV-2027',name:'大型增程 MPV',powertrain:'erev',bodyType:'增程 MPV',gen:'2027 款（旗舰七座）',
  catalogStatus:'在售',priceRange:'36.99万 - 43.99万',syncedAt:'2026-12-23 09:30',
  trims:[
   {trim:'尊享七座版',trimStatus:'在售',price:'36.99 万',cltc:'280 km（纯电）',combCltc:'1,360 km（综合）',fuelCons:'6.1 L/100km（WLTC 亏电）',cond:'19 英寸静音轮毂 · 65L 油箱',drive:'双电机四驱',battery:'48 kWh 增程大电池 + 4C 快充',chassis:'双腔空气悬架 + 魔毯预瞄',adas:'高阶智驾硬件（支持高速/城市领航）',optImpact:'满载七座与车顶行李箱会轻微影响高速油耗'},
   {trim:'旗舰四座行政版',trimStatus:'在售',price:'43.99 万',cltc:'310 km（纯电）',combCltc:'1,390 km（综合）',fuelCons:'6.2 L/100km（WLTC 亏电）',cond:'20 英寸豪华轮毂 · 65L 油箱',drive:'双电机四驱',battery:'56 kWh 增程大电池 + 5C 超充',chassis:'双腔空悬 + 后轮转向',adas:'高阶智驾硬件 + 激光雷达',optImpact:'二排独立航空座椅标配冷暖冰箱'}
  ]
 },
 {
  spuCode:'SPU-ICE-2027',name:'燃油示范 SUV',powertrain:'ice',bodyType:'燃油 SUV',gen:'2027 款（第一代）',
  catalogStatus:'预售',priceRange:'18.99万 - 23.99万',syncedAt:'2026-12-23 09:30',
  trims:[]
 },
 {
  spuCode:'SPU-ICE-TEST-2027',name:'燃油导入测试 SUV',powertrain:'ice',bodyType:'燃油 SUV',gen:'2027 款（第一代）',
  catalogStatus:'预售',priceRange:'19.99万 - 24.99万',syncedAt:'2026-12-23 09:30',
  trims:[]
 }
]

/* ========== Item 40 · Phase 1：车系/版型双层字段模型（scope: series | trim） ========== */
const VEHICLE_FIELD_SCOPE_LABELS={series:'车系共性',trim:'按版型配置'};
const SERIES_SCOPE_FIELD_KEYS=['gen','powertrain','bodyType','batch','tagline','targetUsers','priceRange'];
const TRIM_SCOPE_FIELD_KEYS=[
 'price','trimStatus','hv_platform','voltage','fast_charge_10_80','cold_range_retention','seatVent','seatVentRear',
 'seatMaterial','seat_vent_massage','seat_vent','comfort_opts','comfort_zero_gravity','comfort_fridge','adas','chassis','ev_range_cltc','deficit_fuel',
 'cltc','fuelCons','drive','battery','engine','optImpact','cond','aero_brake','aero_wing','zero_to_100','top_speed','brake_100_0'
];
const TRIM_FIELD_ALIASES={
 name:'trim',
 cltcRange:'cltc',
 pureElecCltc:'cltc',
 ev_range_cltc:'cltc',
 fuelConsumption:'fuelCons',
 wltcFuel:'fuelCons',
 deficit_fuel:'fuelCons',
 batterySpec:'battery',
 displacement:'engine',
 note:'cond',
 hv_platform:'voltage',
 seat_vent_massage:'seatVent',
 seat_vent:'seatVent'
};
const TRIM_FIELD_LEGACY_ALIASES={
 cltc:['pureElecCltc','cltcRange','ev_range_cltc'],
 fuelCons:['fuelConsumption','wltcFuel','deficit_fuel'],
 battery:['batterySpec'],
 engine:['displacement'],
 cond:['note'],
 voltage:['hv_platform'],
 seatVent:['seat_vent_massage','seat_vent']
};
function trimFieldKeyOf(key){return TRIM_FIELD_ALIASES[key]||key}
const TRIM_FIELD_LABEL_MAP={
 name:'版型名',trim:'版型名',price:'官方指导价',trimStatus:'销售状态',
 cltc:'CLTC 续航',cltcRange:'CLTC 续航',pureElecCltc:'CLTC 纯电续航',ev_range_cltc:'CLTC 纯电续航',
 combCltc:'CLTC 综合续航',fuelCons:'WLTC 亏电油耗',fuelConsumption:'WLTC 亏电油耗',wltcFuel:'WLTC 综合油耗',deficit_fuel:'亏电油耗',
 drive:'驱动形式',battery:'电池包',batterySpec:'电池包',voltage:'高压平台架构',hv_platform:'高压平台架构',
 fast_charge_10_80:'10%-80% 快充时长',cold_range_retention:'低温续航保持率',
 seatVent:'座椅通风按摩',seat_vent_massage:'座椅通风按摩',seatVentRear:'后排座椅通风按摩',seatMaterial:'座椅材质',
 chassis:'底盘与悬架配置',adas:'智驾硬件平台',optImpact:'选装对续航影响',
 cond:'续航测试轮毂/轮胎前提',note:'轮胎/选装备注',
 engine:'发动机与变速箱',displacement:'发动机与变速箱',gearbox:'变速箱型号',tankVolume:'油箱容积',
 zero_to_100:'零百加速',top_speed:'最高车速',brake_100_0:'100-0 制动距离',
 aero_brake:'空气动力学/刹车配置',aero_wing:'固定式大尾翼',
 trunk_vol:'后备厢容积',trunk_vol_std:'后备厢常规容积',trunk_vol_folded:'后备厢放倒容积',
 comfort_opts:'舒适选装包',comfort_zero_gravity:'零重力座椅',comfort_fridge:'车载冷暖箱',
 seat_layout:'座椅布局',row23_space:'二/三排空间',fuel_tank:'油箱容积',extender_power:'增程器功率',
 charge:'补能架构',cockpit:'智能座舱体验',space:'车身尺寸',priceRange:'指导价区间',publicPromo:'公开权益政策',
 gen:'代际与年款',bodyType:'车身形态',powertrain:'动力形式',batch:'资料批次',tagline:'一句话定位',targetUsers:'适用人群'
}
function isRawEnglishFieldKey(s){
 const t=String(s||'').trim()
 if(!t||/[一-龥]/.test(t))return false
 if(!/^[a-zA-Z][a-zA-Z0-9_]*$/.test(t))return false
 return t.includes('_')||/[a-z][A-Z]/.test(t)||Object.prototype.hasOwnProperty.call(TRIM_FIELD_LABEL_MAP,t)||t.length>3
}
function vehicleParamLabel(key,fallbackLabel){
 const k=String(key||'').trim()
 const fb=String(fallbackLabel||'').trim()
 if(fb&&fb!==k&&!isRawEnglishFieldKey(fb)){
  if(k==='aero_brake'&&fb==='制动配置')return '空气动力学/刹车配置'
  return fb
 }
 if(TRIM_FIELD_LABEL_MAP[k])return TRIM_FIELD_LABEL_MAP[k]
 const canon=TRIM_FIELD_ALIASES[k]||k
 if(TRIM_FIELD_LABEL_MAP[canon])return TRIM_FIELD_LABEL_MAP[canon]
 if(fb&&!/^[a-z][a-zA-Z0-9_]*$/.test(fb))return fb
 return '专属参数'
}
function fieldScopeOf(field,fallback='series'){
 if(field&&typeof field==='object'&&(field.scope==='series'||field.scope==='trim'))return field.scope
 const k=String(field&&typeof field==='object'?field.key:field||'')
 if(TRIM_SCOPE_FIELD_KEYS.includes(k)||TRIM_FIELD_ALIASES[k])return 'trim'
 if(SERIES_SCOPE_FIELD_KEYS.includes(k))return 'series'
 return fallback==='trim'?'trim':'series'
}
function appendUnitIfNeeded(val,unit){
 const v=String(val??'').trim(),u=String(unit??'').trim()
 if(!v)return ''
 if(!u)return v
 return v.toLowerCase().includes(u.toLowerCase())?v:`${v} ${u}`
}
function readTrimFieldValue(tObj,key){
 if(!tObj)return ''
 if(key==='trimStatus'){
  const st=tObj.trimStatus??tObj.status
  if(st!==undefined&&st!==null&&String(st).trim()!=='')return String(st).trim()
 }
 const canon=trimFieldKeyOf(key)
 if(tObj[canon]!==undefined&&tObj[canon]!==null&&String(tObj[canon]).trim()!=='')return String(tObj[canon]).trim()
 for(const alias of (TRIM_FIELD_LEGACY_ALIASES[canon]||[])){
  const av=tObj[alias]
  if(av!==undefined&&av!==null&&String(av).trim()!=='')return String(av).trim()
 }
 return ''
}
function writeTrimFieldValue(tObj,key,val){
 if(!tObj)return
 const canon=trimFieldKeyOf(key)
 const v=val==null?'':String(val).trim()
 tObj[canon]=v
 if(canon==='trim'&&!tObj.trim)tObj.trim=v
 if(canon==='trimStatus')tObj.trimStatus=v
}
function trimStatusOf(veh,trimObj){
 const raw=String(trimObj?.trimStatus??trimObj?.status??'').trim()
 if(raw)return raw
 const cs=String(veh?.catalogStatus||'').trim()
 if(cs)return cs
 if(veh?.status==='历史保有')return '停售'
 if(veh?.status==='预热草稿')return '预售'
 return '在售'
}
function isTrimStopped(trimObj,veh){
 if(!trimObj)return true
 const st=String(trimObj.trimStatus??trimObj.status??'').trim()
 if(trimObj.offline||['已下线','offline','停售下线','停售','已停售'].includes(st))return true
 if(!st&&veh&&(veh.catalogStatus==='停售'||veh.status==='历史保有'))return true
 return false
}
function tplFieldDefaultEntry(veh,key){
 const tfv=veh?.tplFieldValues
 if(!tfv||typeof tfv!=='object')return null
 if(tfv[key])return tfv[key]
 const canon=trimFieldKeyOf(key)
 if(tfv[canon])return tfv[canon]
 for(const [k,v] of Object.entries(TRIM_FIELD_ALIASES)){
  if(v===canon&&tfv[k])return tfv[k]
 }
 return null
}
function legacyTrunkVolParts(veh){
 const old=veh?.tplFieldValues?.trunk_vol
 if(!old)return {std:'',folded:'',unit:'L',meta:null}
 const raw=String(old.value??'').trim()
 const m=raw.match(/^([\d,.]+)\s*\/\s*([\d,.]+)$/)
 if(m)return {std:m[1],folded:m[2],unit:old.unit||'L',meta:old}
 return {std:raw,folded:'',unit:old.unit||'L',meta:old}
}
function getL2FieldDisplayObj(veh,key){
 const tfv=veh?.tplFieldValues||{}
 const direct=tfv[key]
 if(direct&&String(direct.value??'').trim()!=='')return direct
 if(key==='trunk_vol_std'||key==='trunk_vol_folded'){
  const parts=legacyTrunkVolParts(veh)
  const val=key==='trunk_vol_std'?parts.std:parts.folded
  if(val)return {...(parts.meta||{}),value:val,unit:parts.unit||'L'}
 }
 const canon=trimFieldKeyOf(key)
 for(const [alias,v] of Object.entries(TRIM_FIELD_ALIASES)){
  if(v!==canon)continue
  if(tfv[canon]&&String(tfv[canon].value??'').trim()!=='')return tfv[canon]
  if(tfv[alias]&&String(tfv[alias].value??'').trim()!=='')return tfv[alias]
 }
 return direct||{}
}
function getTrimFieldText(veh,trimObj,key,fieldDef){
 if(key==='trimStatus')return trimStatusOf(veh,trimObj)
 const raw=readTrimFieldValue(trimObj,key)
 if(raw)return raw
 const def=tplFieldDefaultEntry(veh,key)
 if(def&&String(def.value??'').trim()!==''){
  return appendUnitIfNeeded(def.value, def.unit??fieldDef?.unit??'')
 }
 return ''
}
function summarizeTrimFieldSeries(veh,key,fieldDef){
 const active=(veh?.trims||[]).filter(t=>!isTrimStopped(t,veh))
 const vals=[]
 active.forEach(t=>{
  const v=getTrimFieldText(veh,t,key,fieldDef)
  if(v&&!vals.includes(v))vals.push(v)
 })
 if(!vals.length){
  const def=tplFieldDefaultEntry(veh,key)
  if(def&&String(def.value??'').trim()!=='')return appendUnitIfNeeded(def.value, def.unit??fieldDef?.unit??'')
  return ''
 }
 if(vals.length===1)return vals[0]
 if(trimFieldKeyOf(key)==='price'){
  const nums=vals.map(v=>typeof parseTrimPriceWan==='function'?parseTrimPriceWan(v):null).filter(n=>n!=null).sort((a,b)=>a-b)
  if(nums.length>=2){
   const lo=nums[0],hi=nums[nums.length-1]
   if(lo===hi)return typeof fmtPriceWan==='function'?fmtPriceWan(lo):String(lo)
   return `${typeof fmtPriceWan==='function'?fmtPriceWan(lo):lo} - ${typeof fmtPriceWan==='function'?fmtPriceWan(hi):hi}`
  }
 }
 return vals.join(' / ')
}
const ANCHOR_TRIM_LEGACY_FIX={
 '新一代 SU7':{'SU7 Pro':'Pro'},
 'SU7 Ultra':{'SU7 Ultra 标准版':'长续航胎'},
 'YU7':{'YU7 Max':'Max'},
 '大型增程 SUV（示范）':{'增程 Max 六座':'Max 六座旗舰'}
}
function trimNamesOfVehicle(veh){
 return (veh?.trims||[]).map(t=>String(t?.trim||t?.name||'').trim()).filter(Boolean)
}
function isAnchorTrimValid(veh,candidate){
 const c=String(candidate??veh?.anchorTrim??'').trim()
 return !!c&&trimNamesOfVehicle(veh).includes(c)
}
function normalizeAnchorTrim(veh){
 if(!veh)return ''
 const names=trimNamesOfVehicle(veh)
 if(!names.length)return String(veh.anchorTrim||'').trim()
 const cur=String(veh.anchorTrim||'').trim()
 if(cur&&names.includes(cur))return cur
 const fixes=ANCHOR_TRIM_LEGACY_FIX[veh.name]||{}
 if(cur&&fixes[cur]&&names.includes(fixes[cur]))return fixes[cur]
 const suffix=names.find(n=>cur&&(cur===n||cur.endsWith(' '+n)))
 if(suffix)return suffix
 if(names.includes('Pro'))return 'Pro'
 const mx=names.find(n=>/Max/.test(n))
 if(mx)return mx
 return names[0]
}
const PHASE1_CANONICAL_TRIM_KEYS=[
 'price','trimStatus','cltc','combCltc','fuelCons','cond','drive','battery','voltage','chassis','adas','optImpact',
 'fast_charge_10_80','cold_range_retention','seatVent','seatMaterial'
]
function canonicalCommodityForVehicle(veh,list){
 const all=Array.isArray(list)?list:(typeof DEFAULT_COMMODITY_CATALOG!=='undefined'?DEFAULT_COMMODITY_CATALOG:[])
 return all.find(s=>s&&s.name===veh?.name)||(veh?.spuCode?all.find(s=>s.spuCode===veh.spuCode):null)||null
}
function isPlaceholderFieldValue(v){
 const s=String(v??'').trim()
 return !s||/待公布|待定|未知|面议|^[-—]+$/.test(s)
}
function applyCanonicalCatalogToVehicle(veh,opts={}){
 if(!veh)return veh
 const spu=canonicalCommodityForVehicle(veh,opts.catalog)
 if(!spu)return veh
 if(!veh.spuCode)veh.spuCode=spu.spuCode
 if(!veh.catalogStatus)veh.catalogStatus=spu.catalogStatus
 if(opts.priceRange===true||(!veh.priceManual&&veh.priceRange===undefined))veh.priceRange=spu.priceRange||''
 if(Array.isArray(veh.trims)&&Array.isArray(spu.trims)){
  veh.trims.forEach(t=>{
   const ct=spu.trims.find(x=>(x.trim||x.name)===(t.trim||t.name))
   if(!ct)return
   PHASE1_CANONICAL_TRIM_KEYS.forEach(k=>{
    if(ct[k]===undefined)return
    const cur=String(t[k]??'').trim()
    if(k==='price'){
     if(opts.force===true||(isPlaceholderFieldValue(cur)&&!isPlaceholderFieldValue(ct[k])))t.price=ct[k]
    }else if(opts.force===true||!cur){
     t[k]=ct[k]
    }
   })
  })
 }
 return veh
}
function normalizeL1OverrideKeys(veh){
 if(!veh||!veh.fieldOverrides||typeof veh.fieldOverrides!=='object')return veh
 Object.entries(veh.fieldOverrides).forEach(([k,ov])=>{
  if(!ov||typeof ov!=='object')return
  if((ov.originalMasterVal===undefined||ov.originalMasterVal===null||ov.originalMasterVal==='')&&ov.masterVal!==undefined&&ov.masterVal!==null){
   ov.originalMasterVal=String(ov.masterVal)
  }
  if(Object.prototype.hasOwnProperty.call(ov,'masterVal'))delete ov.masterVal
 })
 return veh
}

const DEFAULT_VEHICLE_TEMPLATES=[
 {
  id:'tpl-bev',name:'纯电车型标准模板',powertrain:'bev',version:1,status:'published',isDefault:true,
  desc:'适用于纯电轿车 / 纯电 SUV（车系共性 + 按版型价格/高压平台/快充/智驾/座椅配置）',
  trimColumns:[
   {key:'name',label:'版型名',required:true,ph:'标准版',scope:'trim'},
   {key:'price',label:'官方指导价',required:true,ph:'21.59 万',scope:'trim'},
   {key:'trimStatus',label:'销售状态',required:false,ph:'在售 / 预售 / 停售',scope:'trim'},
   {key:'drive',label:'驱动形式',required:true,ph:'单电机后驱',scope:'trim'},
   {key:'cltc',label:'CLTC 续航',required:true,ph:'720 km',scope:'trim'},
   {key:'battery',label:'电池包',required:false,ph:'96.3 kWh · 800V',scope:'trim'},
   {key:'voltage',label:'高压平台架构',required:false,ph:'800V 碳化硅高压平台',scope:'trim'},
   {key:'fast_charge_10_80',label:'10%-80% 快充时长',required:false,ph:'15 分钟',scope:'trim'},
   {key:'cold_range_retention',label:'低温续航保持率',required:false,ph:'71%（-7℃ CLTC）',scope:'trim'},
   {key:'adas',label:'智驾硬件平台',required:false,ph:'高阶智驾硬件（支持小米 HAD 领航）',scope:'trim'},
   {key:'chassis',label:'底盘与悬架配置',required:false,ph:'空气弹簧 + CDC 阻尼',scope:'trim'},
   {key:'seatVent',label:'座椅通风按摩',required:false,ph:'前排标配',scope:'trim'},
   {key:'note',label:'轮胎/选装备注',required:false,ph:'19 英寸长续航胎',scope:'trim'}
  ],
  requiredFields:['power.platform','power.battery','smart.cabin','sales.pitch'],
  modules:[
   {id:'power',label:'三电与底盘',fields:[
    {key:'platform',label:'电压平台与架构',required:true,scope:'trim'},
    {key:'battery',label:'电池包与补能口径',required:true,scope:'trim'},
    {key:'chassis',label:'悬架与制动规格',required:false,scope:'trim'}
   ]},
   {id:'smart',label:'座舱与智驾',fields:[
    {key:'cabin',label:'智能座舱与互联',required:true,scope:'series'},
    {key:'adas',label:'辅助驾驶硬件与边界',required:true,scope:'trim'}
   ]},
   {id:'sales',label:'销售卖点与选装',fields:[
    {key:'pitch',label:'核心三句话卖点',required:true,scope:'series'},
    {key:'options',label:'选装轮毂/权益注意点',required:false,scope:'series'}
   ]},
   {id:'service',label:'售后与维保口径',fields:[
    {key:'maint',label:'保养与质保口径',required:false,scope:'series'}
   ]}
  ]
 },
 {
  id:'tpl-erev',name:'增程车型标准模板',powertrain:'erev',version:1,status:'published',isDefault:true,
  desc:'适用于增程 SUV / 增程轿车（纯电/综合双续航、亏电油耗、油箱与充电）',
  trimColumns:[
   {key:'name',label:'版型名',required:true,ph:'Pro 六座版',scope:'trim'},
   {key:'price',label:'官方指导价',required:true,ph:'34.99 万',scope:'trim'},
   {key:'trimStatus',label:'销售状态',required:false,ph:'在售 / 预售 / 停售',scope:'trim'},
   {key:'drive',label:'驱动形式',required:true,ph:'双电机四驱',scope:'trim'},
   {key:'cltc',label:'CLTC 纯电续航',required:true,ph:'320 km',scope:'trim'},
   {key:'combCltc',label:'CLTC 综合续航',required:true,ph:'1420 km',scope:'trim'},
   {key:'fuelCons',label:'WLTC 亏电油耗',required:false,ph:'5.9 L/100km',scope:'trim'},
   {key:'voltage',label:'高压平台架构',required:false,ph:'800V 碳化硅高压平台',scope:'trim'},
   {key:'fast_charge_10_80',label:'10%-80% 快充时长',required:false,ph:'15 分钟',scope:'trim'},
   {key:'cold_range_retention',label:'低温续航保持率',required:false,ph:'71%',scope:'trim'},
   {key:'adas',label:'智驾硬件平台',required:false,ph:'高阶智驾硬件',scope:'trim'},
   {key:'chassis',label:'底盘与悬架配置',required:false,ph:'双腔空气弹簧 + CDC 阻尼',scope:'trim'},
   {key:'seatVent',label:'座椅通风按摩',required:false,ph:'前排标配',scope:'trim'},
   {key:'note',label:'轮胎/选装备注',required:false,ph:'20 英寸低风阻轮毂',scope:'trim'}
  ],
  requiredFields:['power.platform','power.battery','smart.cabin','sales.pitch'],
  modules:[
   {id:'power',label:'增程动力与能源',fields:[
    {key:'platform',label:'增程器与驱动架构',required:true,scope:'trim'},
    {key:'battery',label:'纯电/综合续航与油耗口径',required:true,scope:'trim'},
    {key:'chassis',label:'底盘与 NVH 表现',required:false,scope:'trim'}
   ]},
   {id:'smart',label:'座舱与智驾',fields:[
    {key:'cabin',label:'智能座舱与多屏联动',required:true,scope:'series'},
    {key:'adas',label:'辅助驾驶与边界',required:true,scope:'trim'}
   ]},
   {id:'sales',label:'销售卖点与选装',fields:[
    {key:'pitch',label:'增程核心卖点与竞品对比',required:true,scope:'series'},
    {key:'options',label:'油电补能话术与选装',required:false,scope:'series'}
   ]},
   {id:'service',label:'售后与维保口径',fields:[
    {key:'maint',label:'增程器机油/三电双保养口径',required:false,scope:'series'}
   ]}
  ]
 },
 {
  id:'tpl-ice',name:'燃油车型标准模板',powertrain:'ice',version:1,status:'published',isDefault:true,
  desc:'适用于传统燃油轿车 / 燃油 SUV（排量、驱动形式、WLTC 油耗、油箱容积）',
  trimColumns:[
   {key:'name',label:'版型名',required:true,ph:'2.0T 旗舰版',scope:'trim'},
   {key:'drive',label:'驱动形式',required:true,ph:'前置前驱',scope:'trim'},
   {key:'displacement',label:'排量',required:true,ph:'2.0T',scope:'trim'},
   {key:'wltcFuel',label:'WLTC 油耗',required:true,ph:'7.2 L/100km',scope:'trim'},
   {key:'tankVolume',label:'油箱容积',required:false,ph:'65L',scope:'trim'}
  ],
  requiredFields:['power.platform','power.battery','smart.cabin','sales.pitch'],
  modules:[
   {id:'power',label:'发动机与传动系统',fields:[
    {key:'platform',label:'发动机与变速箱参数',required:true,scope:'trim'},
    {key:'battery',label:'WLTC 油耗与油箱口径',required:true,scope:'trim'},
    {key:'chassis',label:'底盘悬挂与操控',required:false,scope:'trim'}
   ]},
   {id:'smart',label:'座舱与驾驶辅助',fields:[
    {key:'cabin',label:'车机互联与舒适配置',required:true,scope:'series'},
    {key:'adas',label:'L2 辅助驾驶边界',required:false,scope:'trim'}
   ]},
   {id:'sales',label:'销售卖点与选装',fields:[
    {key:'pitch',label:'燃油核心卖点与保值/补能优势',required:true,scope:'series'},
    {key:'options',label:'外观包与选装说明',required:false,scope:'series'}
   ]},
   {id:'service',label:'售后与维保口径',fields:[
    {key:'maint',label:'机油机滤保养周期与质保',required:false,scope:'series'}
   ]}
  ]
 }
]

const DEFAULT_KNOWLEDGE_TEMPLATES=Object.values(TEMPLATES).map(t=>({
 ...structuredClone(t),
 builtIn:true,version:1,status:'published',
 sections:(
  t.id==='trouble'?[{label:'事件背景与环境',access:'inherit',defaultHtml:'<h3>现象与背景</h3><p></p>'},{label:'排查与临时规避',access:'inherit',defaultHtml:'<h3>排查步骤与临时规避</h3><p></p>'},{label:'对外段落',access:'inherit',defaultHtml:'<h3>对外解释与客户口语</h3><p></p>'},{label:'内部根因与升级',access:'tech',defaultHtml:'<h3>已知原因</h3><p></p>'}]:
  t.id==='sop'?[{label:'前置条件与准备',access:'inherit',defaultHtml:'<h3>流程目标与前置条件</h3><p></p>'},{label:'标准操作步骤',access:'inherit',defaultHtml:'<ol><li></li></ol>'},{label:'验收与异常阻断',access:'inherit',defaultHtml:'<h3>完成验收标准</h3><p></p>'}]:
  t.id==='troubleshoot'?[{label:'适用现象与应急提示',access:'inherit',defaultHtml:'<h3>适用现象与应急提示</h3><p></p>'},{label:'分步排查说明',access:'inherit',defaultHtml:'<h3>分步排查说明</h3><p></p>'},{label:'对客话术与红线边界',access:'inherit',defaultHtml:'<h3>对客话术与红线边界</h3><p></p>'}]:
  t.id==='policy'?[{label:'政策口径与门槛',access:'inherit',defaultHtml:'<h3>政策核心声明</h3><p></p>'},{label:'例外条款与红线',access:'inherit',defaultHtml:'<h3>互斥规则与例外条款</h3><p></p>'}]:
  t.id==='script'?[{label:'客户异议与应对思路',access:'inherit',defaultHtml:'<h3>典型客户异议原话</h3><p></p>'},{label:'对外话术与下一步',access:'inherit',defaultHtml:'<h3>推荐对客金句</h3><p></p>'}]:
  t.id==='qa'?[{label:'核心回答与对客段落',access:'inherit',defaultHtml:'<h3>直接回答与对客口径</h3><p></p>'},{label:'适用边界与红线',access:'inherit',defaultHtml:'<h3>适用前提与边界条件</h3><p></p>'}]:
  [{label:'产品参数与说明',access:'inherit',defaultHtml:'<h3>核心产品说明</h3><p></p>'},{label:'对外讲解段落',access:'inherit',defaultHtml:'<h3>对客讲解参考</h3><p></p>'}]
 )
}))

const DEFAULT_TASK_RULES=[
 {id:'rule-veh-create',name:'新建车型补齐就绪度',trigger:'vehicle.created',taskType:'vehicle_fill_gap',titlePrefix:'补齐新车型资料',assigneeRule:'vehicle_owner',dueDays:3,priority:'high',enabled:true},
 {id:'rule-veh-field',name:'车型核心参数变更同步文档',trigger:'vehicle.field.changed',minLevel:'major',perImpactDoc:true,taskType:'vehicle_sync_doc',titlePrefix:'同步更新车型文档',assigneeRule:'dir_owner',dueDays:2,priority:'high',enabled:true},
 {id:'rule-veh-launch',name:'车型上架前上市核验',trigger:'vehicle.status.changed',whenStatus:'在售主力',taskType:'vehicle_launch_check',titlePrefix:'上市前资料核验',assigneeRule:'hq_owner',dueDays:2,priority:'high',enabled:true},
 {id:'rule-veh-legacy',name:'车型转历史保有口径清理',trigger:'vehicle.status.changed',whenStatus:'历史保有',taskType:'vehicle_legacy_cleanup',titlePrefix:'历史车型口径归档',assigneeRule:'hq_owner',dueDays:5,priority:'medium',enabled:true},
 {id:'rule-tpl-upgrade',name:'车型模板升级字段补齐',trigger:'vehicle_template.published',perImpactVehicle:true,taskType:'vehicle_tpl_upgrade',titlePrefix:'按新模板补齐字段',assigneeRule:'vehicle_owner',dueDays:5,priority:'medium',enabled:true},
 {id:'rule-doc-major-course',name:'核心改版联动课程复核',trigger:'doc.publish.major',perImpactCourse:true,taskType:'review_course',titlePrefix:'复核关联课程',assigneeRule:'train_owner',dueDays:3,priority:'high',enabled:true},
 {id:'rule-doc-major-question',name:'核心改版联动题库复核',trigger:'doc.publish.major',perImpactQuestion:true,taskType:'review_question',titlePrefix:'复核关联题目',assigneeRule:'train_owner',dueDays:3,priority:'medium',enabled:true},
 {id:'rule-doc-major-drill',name:'核心改版联动演练脚本复核',trigger:'doc.publish.major',perImpactDrill:true,taskType:'review_drill',titlePrefix:'复核情景演练',assigneeRule:'train_owner',dueDays:3,priority:'medium',enabled:true},
 {id:'rule-doc-major-card',name:'核心改版重制对外知识卡',trigger:'doc.publish.major',onlyIfCard:true,taskType:'rebuild_card',titlePrefix:'重制对外知识卡',assigneeRule:'hq_owner',dueDays:2,priority:'high',enabled:true},
 {id:'rule-doc-major-project',name:'核心改版复核关联学习项目',trigger:'doc.publish.major',perImpactProject:true,taskType:'review_project',titlePrefix:'复核关联学习项目',assigneeRule:'train_owner',dueDays:3,priority:'high',enabled:true},
 {id:'rule-doc-major-resign',name:'核心改版重新发起必签',trigger:'doc.publish.major',onlyIfSignoffs:true,taskType:'resign',titlePrefix:'核查必签重发',assigneeRule:'hq_owner',dueDays:2,priority:'high',enabled:true},
 {id:'rule-doc-recall',name:'紧急熔断下架清理联动',trigger:'doc.recall',taskType:'doc_recall_cleanup',titlePrefix:'熔断下架后续清理',assigneeRule:'hq_owner',dueDays:1,priority:'high',enabled:true},
 {id:'rule-dir-migrate',name:'目录删除后文档归属核验',trigger:'dir.deleted',taskType:'dir_migrate',titlePrefix:'目录迁移复核',assigneeRule:'dir_owner',dueDays:3,priority:'medium',enabled:true},
 {id:'rule-dir-rename',name:'目录改名影响核验与通知',trigger:'dir.renamed',minLevel:'major',taskType:'dir_migrate',titlePrefix:'目录改名影响核验',assigneeRule:'dir_owner',dueDays:3,priority:'medium',enabled:true},
 {id:'rule-dir-move',name:'目录移动影响核验与归属确认',trigger:'dir.moved',minLevel:'major',taskType:'dir_migrate',titlePrefix:'目录移动影响核验',assigneeRule:'dir_owner',dueDays:3,priority:'medium',enabled:true},
 {id:'rule-ticket-handle',name:'一线反馈/盲区工单限时闭环',trigger:'ticket.created',taskType:'ticket_handle',titlePrefix:'处理一线反馈工单',assigneeRule:'dir_owner',dueDays:3,priority:'high',enabled:true},
 {id:'rule-low-rating',name:'低评高频点踩知识复核',trigger:'doc.low_rating',taskType:'review_low_rating',titlePrefix:'复核低评知识口径',assigneeRule:'dir_owner',dueDays:3,priority:'medium',enabled:true}
]

function normalizeLegacyPowertrain(v){
 const raw=String(v?.powertrain||'').trim().toLowerCase()
 let ptList=DEFAULT_DICTS.powertrainTypes
 try{if(db&&Array.isArray(db.dicts?.powertrainTypes))ptList=db.dicts.powertrainTypes}catch{}
 const hitDict=ptList.find(p=>p&&String(p.id).toLowerCase()===raw)
 if(hitDict)return hitDict.id
 if(raw==='bev'||raw.includes('纯电'))return 'bev'
 if(raw==='erev'||raw.includes('增程'))return 'erev'
 if(raw==='ice'||raw.includes('燃油'))return 'ice'
 const bt=String(v?.bodyType||'')
 if(bt.includes('增程'))return 'erev'
 if(bt.includes('燃油'))return 'ice'
 return 'bev'
}

// 工作区省份字段无损兜底：回填旧工作区门店辅导/门店档案/人员快照的缺省 province（不改写业务数据）
function ensureWorkspaceProvinces(d){
 if(!d||typeof d!=='object')return d
 const fill=(obj,prov)=>{if(obj&&typeof obj==='object'&&!obj.province)obj.province=prov}
 ;(d.storeCases||[]).forEach(c=>fill(c,cityToProvince(c.city,c.area)))
 ;(d.storeCoaching||[]).forEach(c=>fill(c,cityToProvince(c.city,c.area)))
 ;(d.stores||[]).forEach(s=>fill(s,cityToProvince(s.city,s.area)))
 ;(d.people||[]).forEach(p=>{if(Array.isArray(p)&&p.length>=4&&!p[5])p[5]=cityToProvince(p[3],p[4])})
 if(!d.orgProvinceMap||typeof d.orgProvinceMap!=='object')d.orgProvinceMap={}
 if(typeof people!=='undefined'&&Array.isArray(people))people.forEach(p=>{if(p&&p[2]&&!d.orgProvinceMap[p[2]])d.orgProvinceMap[p[2]]=p[5]||cityToProvince(p[3],p[4])})
 return d
}

function ensureDefaultStores(d){
 if(!d||typeof d!=='object')return d
 if(!Array.isArray(d.stores)||!d.stores.length){
  d.stores=structuredClone(DEFAULT_STORES)
  return d
 }
 const seen=new Set(d.stores.map(s=>s?.name).filter(Boolean))
 DEFAULT_STORES.forEach(s=>{if(!seen.has(s.name))d.stores.push(structuredClone(s))})
 return d
}
function ensureXiaomiKpsCompat(d){
 if(!d||typeof d!=='object')return d
 if(!Array.isArray(d.kps))d.kps=[]
 const OLD_KP_DOMAINS=new Set(['产品与车型','销售与商政','交付与上牌','售后与备件','运营与合规','门店运营'])
 const byId=new Map(d.kps.map(k=>[k?.id,k]))
 DEFAULT_XIAOMI_KPS.forEach(std=>{
  if(byId.has(std.id)){
   // 无损补充新元数据字段，绝不覆盖用户已改过的名称/达标线/细项等字段
   const cur=byId.get(std.id)
   // O1：旧工作区 9 个既有 KP 仍为旧 5 域默认名时，按原 ID 平滑映射到新 7 大域；用户自定义域名保持不动
   if(cur.domain===undefined||cur.domain===''||OLD_KP_DOMAINS.has(cur.domain))cur.domain=std.domain
   if(cur.bizLine===undefined)cur.bizLine=std.bizLine
   if(!Array.isArray(cur.bizLines))cur.bizLines=kpBizLinesOf(cur)
   if(cur.scope===undefined)cur.scope=std.scope
   if(!Array.isArray(cur.storeTypes))cur.storeTypes=[...std.storeTypes]
   if(cur.channelScope===undefined)cur.channelScope=std.channelScope
   if(cur.level===undefined)cur.level=std.level
   if(cur.prepPriority===undefined)cur.prepPriority=std.prepPriority
   if(cur.status===undefined)cur.status=std.status||'active'
  }else{
   d.kps.push(structuredClone(std))
  }
 })
 return d
}
// 竞品版型子表：单版型对单版型 PK 的原子参数源；车系级 priceRange/trim/specs 均由 trims[] 自动汇总
function compTrimPriceWan(raw){
 const s=String(raw??'').trim()
 if(!s||/待公布|待定|未知|面议|^[-—]+$/.test(s))return null
 const cleaned=s.replace(/[¥￥,\s]/g,'')
 const m=cleaned.match(/^(\d+(?:\.\d+)?)万/)
 if(m){const n=parseFloat(m[1]);return Number.isFinite(n)&&n>0?n:null}
 if(/^\d+(?:\.\d+)?$/.test(cleaned)){
  const n=parseFloat(cleaned)
  if(!Number.isFinite(n)||n<=0)return null
  return n>=10000?Math.round((n/10000)*100)/100:n
 }
 return null
}
function compFmtPriceWan(num){
 if(!Number.isFinite(num)||num<=0)return ''
 const rounded=Math.round(num*100)/100
 return (Number.isInteger(rounded)?String(rounded):rounded.toFixed(2).replace(/0$/,''))+'万'
}
function compTrimPriceRange(trims){
 const list=Array.isArray(trims)?trims:[]
 const offline=st=>['停售','已停售','已下线','offline'].includes(String(st||'').trim())
 const active=list.filter(t=>t&&!offline(t.trimStatus))
 const onSale=active.filter(t=>String(t.trimStatus||'').trim()==='在售')
 const use=onSale.length?onSale:(active.length?active:list)
 const nums=[...new Set(use.map(t=>compTrimPriceWan(t?.price)).filter(n=>n!=null))].sort((a,b)=>a-b)
 if(nums.length>=2)return `${compFmtPriceWan(nums[0])} - ${compFmtPriceWan(nums[nums.length-1])}`
 if(nums.length===1)return compFmtPriceWan(nums[0])
 return ''
}
function compAggregateTrimField(trims,key){
 const vals=[]
 ;(Array.isArray(trims)?trims:[]).forEach(t=>{
  const v=String(t?.[key]??'').trim()
  if(v)vals.push({trim:String(t.trim||'').trim(),v})
 })
 if(!vals.length)return ''
 const uniq=[...new Set(vals.map(x=>x.v))]
 if(uniq.length===1)return uniq[0]
 const byTrim=new Map()
 vals.forEach(({trim,v})=>{const arr=byTrim.get(trim)||[];if(!arr.includes(v))arr.push(v);byTrim.set(trim,arr)})
 return [...byTrim.entries()].map(([trim,vs])=>`${trim||'主销版型'}：${vs.join(' / ')}`).join('；')
}
function syncCompetitorTrimAggregates(c){
 if(!c||typeof c!=='object')return c
 const trims=Array.isArray(c.trims)?c.trims:[]
 if(!trims.length)return c
 const range=compTrimPriceRange(trims)
 if(range)c.priceRange=range
 const names=trims.map(t=>String(t?.trim||'').trim()).filter(Boolean)
 if(names.length)c.trim=names.join(' / ')
 c.specs=c.specs||{}
 ;['cltc','charge','cockpit','adas'].forEach(k=>{
  const agg=compAggregateTrimField(trims,k)
  if(agg)c.specs[k]=agg
 })
 return c
}
const DEFAULT_COMPETITORS=[
 {
  id:'CMP-01',
  brand:'Tesla',
  name:'Model 3 焕新版',
  anchorTrim:'长续航全轮驱动版',
  trim:'后轮驱动版 / 长续航全轮驱动版',
  trims:[
   {trim:'后轮驱动版',price:'23.19 万',trimStatus:'在售',drive:'单电机后驱',cltc:'606 km',combCltc:'',fuelCons:'',battery:'60 kWh 磷酸铁锂电池包',hv_platform:'400V 平台',charge:'400V 快充（峰值约 170 kW）',adas:'HW 辅助驾驶硬件（基础辅助驾驶标配）',cockpit:'15.4 英寸中控屏 · AMD Ryzen 车机'},
   {trim:'长续航全轮驱动版',price:'27.19 万',trimStatus:'在售',drive:'双电机四驱',cltc:'713 km',combCltc:'',fuelCons:'',battery:'78.4 kWh 电池包',hv_platform:'400V 平台',charge:'400V 快充（峰值约 250 kW）',adas:'HW 辅助驾驶硬件（基础辅助驾驶标配）',cockpit:'15.4 英寸中控屏 · AMD Ryzen 车机'}
  ],
  powerType:'bev',
  targetVehicles:['新一代 SU7'],
  priceRange:'23.19万 - 27.19万',
  publicPromo:'演示示例：官方公开限时金融政策（以官网为准）',
  specs:{cltc:'606 km / 713 km',charge:'400V 快充',cockpit:'15.4 英寸中控屏 · AMD Ryzen 车机',adas:'HW 辅助驾驶硬件（基础辅助驾驶标配）',space:'4720×1848×1442mm'},
  prosUs:['800V 高压平台快充效率与补能体验更优','人车家全生态互联与实体按键/HUD 体验','底盘调校与运动操控感'],
  prosThem:['品牌全球保有量大、超充网络成熟','电耗控制口碑扎实'],
  objections:[
   {q:'Model 3 更省电、品牌更老牌，为什么要选 SU7？',a:'两台都是优秀纯电轿跑。如果您更看重补能效率、智能座舱生态和驾驶质感，建议亲自试驾对比一下 800V 快充、HUD 和座椅支撑；最终按您的通勤与充电条件选最适合的。'}
  ],
  redline:'严禁贬损竞品安全性或虚构未公开降价传闻；报价与政策必须说明「以对方官网最新公告为准」。',
  sourceLabel:'官网公开参数页（演示示例）',
  sourceUrl:'',
  collectedAt:'2026-12-18',
  freshDays:30,
  status:'online',
  reviewStatus:'confirmed',
  updatedAt:'2026-12-18',
  updatedBy:'总部运营',
  fieldSources:{brand:'manual',name:'manual',priceRange:'manual',specs:'manual',objections:'manual'}
 },
 {
  id:'CMP-02',
  brand:'极氪',
  name:'极氪 007',
  anchorTrim:'四驱智驾版',
  trim:'后驱增强版 / 四驱智驾版',
  trims:[
   {trim:'后驱增强版',price:'20.99 万',trimStatus:'在售',drive:'单电机后驱',cltc:'688 km',combCltc:'',fuelCons:'',battery:'75.6 kWh 金砖电池包',hv_platform:'800V 高压平台',charge:'800V 高压快充（10%-80% 约 11 分钟）',adas:'基础辅助驾驶（L2 级）',cockpit:'8295 座舱芯片 · AR-HUD'},
   {trim:'四驱智驾版',price:'29.99 万',trimStatus:'在售',drive:'双电机四驱',cltc:'870 km',combCltc:'',fuelCons:'',battery:'100 kWh 麒麟电池包',hv_platform:'800V 高压平台',charge:'800V 高压快充（10%-80% 约 11 分钟）',adas:'高阶智驾硬件（激光雷达 + Orin-X 芯片）',cockpit:'8295 座舱芯片 · AR-HUD'}
  ],
  powerType:'bev',
  targetVehicles:['新一代 SU7','SU7 Ultra'],
  priceRange:'20.99万 - 29.99万',
  publicPromo:'演示示例：官网公开选装权益与金融方案（以官网为准）',
  specs:{cltc:'688 km / 870 km',charge:'800V 高压快充（10%-80% 约 11 分钟）',cockpit:'8295 座舱芯片 · AR-HUD',adas:'高阶智驾硬件（激光雷达 + Orin-X 芯片）',space:'4865×1900×1450mm'},
  prosUs:['小米人车家全生态无缝流转与高频 OTA 口碑','整车运动造型辨识度与操控一致性','赛道版 SU7 Ultra 性能储备与品牌热度'],
  prosThem:['入门版即搭载 800V 架构，性价比突出','后排头部与纵向空间表现均衡'],
  objections:[
   {q:'极氪 007 入门就是 800V，价格也挺实在，怎么比？',a:'两款车在补能平台和配置上都很扎实。建议您结合实际用车场景重点对比智能座舱生态、手机互联、日常操控手感以及售后网点便利性，两台都试驾一圈最直观。'}
  ],
  redline:'不得攻击竞品车机卡顿或夸大未核实故障率；参数差异须注明对比具体版型与轮毂条件。',
  sourceLabel:'公开配置对比表（演示示例）',
  sourceUrl:'',
  collectedAt:'2026-12-20',
  freshDays:30,
  status:'online',
  reviewStatus:'confirmed',
  updatedAt:'2026-12-20',
  updatedBy:'总部运营',
  fieldSources:{brand:'manual',name:'manual',priceRange:'manual',specs:'manual',objections:'manual'}
 },
 {
  id:'CMP-03',
  brand:'Tesla',
  name:'Model Y',
  anchorTrim:'长续航全轮驱动版',
  trim:'后轮驱动版 / 长续航全轮驱动版',
  trims:[
   {trim:'后轮驱动版',price:'24.99 万',trimStatus:'在售',drive:'单电机后驱',cltc:'554 km',combCltc:'',fuelCons:'',battery:'60 kWh 磷酸铁锂电池包',hv_platform:'400V 平台',charge:'400V 快充（峰值约 170 kW）',adas:'HW 辅助驾驶硬件（基础辅助驾驶标配）',cockpit:'15 英寸中控屏 · 极简内饰'},
   {trim:'长续航全轮驱动版',price:'29.09 万',trimStatus:'在售',drive:'双电机四驱',cltc:'688 km',combCltc:'',fuelCons:'',battery:'78.4 kWh 电池包',hv_platform:'400V 平台',charge:'400V 快充（峰值约 250 kW）',adas:'HW 辅助驾驶硬件（基础辅助驾驶标配）',cockpit:'15 英寸中控屏 · 极简内饰'}
  ],
  powerType:'bev',
  targetVehicles:['YU7'],
  priceRange:'24.99万 - 29.09万',
  publicPromo:'演示示例：官网公开现车/金融活动（已超期需核验官网）',
  specs:{cltc:'554 km / 688 km',charge:'400V 快充',cockpit:'15 英寸中控屏 · 极简内饰',adas:'HW 辅助驾驶硬件（基础辅助驾驶标配）',space:'4750×1921×1624mm'},
  prosUs:['CLTC 续航与 800V 快充补能效率更突出','内饰质感、座椅舒适度与静谧性表现','人车家生态与后排娱乐扩展性'],
  prosThem:['纯电 SUV 全球销量与保值参考基数大','超充网络覆盖广、补能路径成熟'],
  objections:[
   {q:'Model Y 路上那么多、保值率也透明，YU7 值得等吗？',a:'Model Y 确实是经过市场长期验证的标杆。YU7 在长续航、800V 快充、座舱生态和舒适配置上有明显差异化体验，建议您带上家人一起试乘对比后再做决定。'}
  ],
  redline:'严禁使用「过时」「毛坯」等贬损性表述；报价与权益必须提醒以对方官网最新公告为准。',
  sourceLabel:'官网公开参数页（演示示例）',
  sourceUrl:'',
  collectedAt:'2026-11-10',
  freshDays:30,
  status:'online',
  reviewStatus:'confirmed',
  updatedAt:'2026-11-10',
  updatedBy:'总部运营',
  fieldSources:{brand:'manual',name:'manual',priceRange:'manual',specs:'manual',objections:'manual'}
 },
 {
  id:'CMP-04',
  brand:'问界',
  name:'问界 M7',
  anchorTrim:'Ultra 智驾版',
  trim:'Pro 五座版 / Ultra 智驾版',
  trims:[
   {trim:'Pro 五座版',price:'24.98 万',trimStatus:'在售',drive:'后驱单电机增程',cltc:'200 km',combCltc:'1300 km',fuelCons:'6.5 L/100km（WLTC 亏电）',battery:'37.4 kWh 电池包',hv_platform:'400V 增程平台',charge:'增程可油可电 · 直流快充（30%-80% 约 20 分钟）',adas:'ADS 基础版（视觉感知方案）',cockpit:'鸿蒙智能座舱（15.6 英寸中控屏）'},
   {trim:'Ultra 智驾版',price:'32.98 万',trimStatus:'在售',drive:'双电机四驱增程',cltc:'240 km',combCltc:'1350 km',fuelCons:'6.8 L/100km（WLTC 亏电）',battery:'42 kWh 电池包',hv_platform:'400V 增程平台',charge:'增程可油可电 · 直流快充（30%-80% 约 20 分钟）',adas:'ADS 高阶版（激光雷达 + 毫米波雷达）',cockpit:'鸿蒙智能座舱（15.6 英寸中控屏）'}
  ],
  powerType:'erev',
  targetVehicles:['YU7'],
  priceRange:'24.98万 - 32.98万',
  publicPromo:'演示示例：官方公开限时购车礼遇（待运营核对确认）',
  specs:{cltc:'200 km / 240 km',charge:'增程可油可电 · 直流快充（30%-80% 约 20 分钟）',cockpit:'鸿蒙智能座舱（15.6 英寸中控屏）',adas:'ADS 高阶版（激光雷达 + 毫米波雷达）',space:'5020×1945×1760mm'},
  prosUs:['纯电驱动静谧平顺与低能耗日常通勤成本','800V 超充补能与年轻运动化设计语言','更偏向驾驶乐趣与纯电专属平台空间利用'],
  prosThem:['增程方案长途无里程焦虑、可加油','大五座/六座家庭空间与高阶智驾口碑'],
  objections:[
   {q:'家里只有一台车，问界 M7 是增程更安心吧？',a:'如果高频长途且沿途充电不便，增程确实有灵活优势；如果日常城市通勤为主、具备家充或快充条件，纯电 YU7 的静谧性、能耗和补能速度体验会更突出。您可以按年行驶路线评估。'}
  ],
  redline:'待审核草稿：严禁对增程路线做片面否定，须客观区分通勤与长途补能场景。',
  sourceLabel:'AI 文本抽取演示示例（待复核）',
  sourceUrl:'',
  collectedAt:'2026-12-22',
  freshDays:30,
  status:'draft',
  reviewStatus:'pending_review',
  updatedAt:'2026-12-22',
  updatedBy:'AI 导入草稿',
  fieldSources:{brand:'ai_import',name:'ai_import',priceRange:'ai_import',specs:'ai_import',objections:'ai_import'}
 }
]
DEFAULT_COMPETITORS.forEach(c=>syncCompetitorTrimAggregates(c))
const CMP_REDLINE_WORDS=['垃圾','碾压','秒杀','完爆','绝对','保证','100%','肯定降价']
function scanCompetitorRedlines(text){
 const s=String(text||'')
 return CMP_REDLINE_WORDS.filter(w=>s.includes(w))
}
function safeHttpUrl(u){
 const s=String(u||'').trim()
 if(!s)return ''
 return /^https?:\/\/[^\s"'<>]+$/i.test(s)?s:''
}
function csvSafeCell(v){
 const s=String(v??'')
 const safe=/^[=+\-@\t\r]/.test(s)?"'"+s:s
 return `"${safe.replace(/"/g,'""')}"`
}
const DEFAULT_VEHICLE_FIELD_TEMPLATES=[
 {
  id:'grp-bev',name:'纯电 BEV',powertrain:'bev',
  desc:'纯电车型专属参数（增程/燃油车不显示）',
  match:{powertrain:['bev']},
  fields:[
   {key:'hv_platform',label:'高压平台架构',unit:'',caliber:'标称电压',visibility:'public',ttlDays:180,scope:'trim'},
   {key:'fast_charge_10_80',label:'10%-80% 快充时长',unit:'分钟',caliber:'10%-80%',visibility:'public',ttlDays:90,scope:'trim'},
   {key:'cold_range_retention',label:'低温续航保持率',unit:'%',caliber:'-7℃ CLTC',visibility:'public',ttlDays:90,scope:'trim'}
  ]
 },
 {
  id:'grp-erev',name:'增程 EREV',powertrain:'erev',
  desc:'增程车型专属参数（纯电车绝不显示）',
  match:{powertrain:['erev']},
  fields:[
   {key:'fuel_tank',label:'油箱容积',unit:'L',caliber:'标称容积',visibility:'public',ttlDays:180,scope:'series'},
   {key:'ev_range_cltc',label:'CLTC 纯电续航',unit:'km',caliber:'CLTC',visibility:'public',ttlDays:90,scope:'trim'},
   {key:'deficit_fuel',label:'亏电油耗',unit:'L/100km',caliber:'WLTC',visibility:'public',ttlDays:90,scope:'trim'},
   {key:'extender_power',label:'增程器功率',unit:'kW',caliber:'最大净功率',visibility:'public',ttlDays:180,scope:'series'}
  ]
 },
 {
  id:'grp-perf',name:'性能版',powertrain:'any',
  desc:'性能/赛道版车型自动挂载（普通轿车不显示）',
  match:{keywords:['Ultra','GT','性能','赛道']},
  fields:[
   {key:'zero_to_100',label:'零百加速',unit:'s',caliber:'官方标称',visibility:'public',ttlDays:180,scope:'trim'},
   {key:'top_speed',label:'最高车速',unit:'km/h',caliber:'官方标称',visibility:'public',ttlDays:180,scope:'trim'},
   {key:'brake_100_0',label:'100-0 制动距离',unit:'m',caliber:'干地标称',visibility:'public',ttlDays:180,scope:'trim'},
   {key:'aero_brake',label:'空气动力学/刹车配置',unit:'',caliber:'空气动力学与制动口径',visibility:'public',ttlDays:180,scope:'trim'},
   {key:'aero_wing',label:'固定式大尾翼',unit:'',caliber:'标配/选装',visibility:'public',ttlDays:180,scope:'trim'}
  ]
 },
 {
  id:'grp-family',name:'家庭 SUV/MPV',powertrain:'any',
  desc:'SUV / MPV 车型自动挂载家庭空间与舒适配置',
  match:{keywords:['SUV','MPV','家庭','六座','七座']},
  fields:[
   {key:'seat_layout',label:'座椅布局',unit:'',caliber:'按版型配置（五座/六座/七座）',visibility:'public',ttlDays:180,scope:'trim'},
   {key:'row23_space',label:'二/三排空间',unit:'',caliber:'官方/实测',visibility:'public',ttlDays:180,scope:'series'},
   {key:'trunk_vol_std',label:'后备厢常规容积',unit:'L',caliber:'常规状态',visibility:'public',ttlDays:180,scope:'series'},
   {key:'trunk_vol_folded',label:'后备厢放倒容积',unit:'L',caliber:'放倒状态',visibility:'public',ttlDays:180,scope:'series'},
   {key:'comfort_zero_gravity',label:'零重力座椅',unit:'',caliber:'标配/选装',visibility:'public',ttlDays:90,scope:'trim'},
   {key:'comfort_fridge',label:'车载冷暖箱',unit:'',caliber:'标配/选装',visibility:'public',ttlDays:90,scope:'trim'}
  ]
 }
]
const FIELD_SOURCE_LABELS={master:'中台',ai:'AI',ai_import:'AI',manual:'人工',override:'覆写'}
function fieldFreshness(meta){
 const ttl=Math.max(1,Number(meta?.ttlDays)||90)
 const dtStr=String(meta?.updatedAt||today()).slice(0,10)
 const parseD=s=>{const p=String(s||'').split('-').map(Number);return p.length===3?Date.UTC(p[0],p[1]-1,p[2]):Date.now()}
 const nowMs=parseD(today())
 const daysAgo=Math.max(0,Math.floor((nowMs-parseD(dtStr))/86400000))
 const remainDays=ttl-daysAgo
 if(daysAgo>ttl)return {state:'stale',daysAgo,remainDays,ttl,label:'待复核'}
 if(remainDays<=7)return {state:'soon',daysAgo,remainDays,ttl,label:`剩${remainDays}天`}
 return {state:'fresh',daysAgo,remainDays,ttl,label:`${ttl}天有效`}
}
const L2_DEFAULT_SERIES_KEYS=new Set(['row23_space','trunk_vol_std','trunk_vol_folded','fuel_tank','extender_power'])
const L2_TRIM_LIKE_LABEL_RE=/(续航|油耗|加速|车速|制动|尾翼|座椅|底盘|悬架|智驾|辅助驾驶|快充|充电|低温|电压|电池|驱动|价格|状态|轮毂|选装|靠背|按摩|通风|加热|排量|变速箱|电芯)/
function normScopeLabel(s){return String(s||'').trim().toLowerCase().replace(/\s+/g,'')}
function isSeatMassageField(f){
 if(!f)return false
 if(f.key==='seatVent'||f.key==='seat_vent_massage'||f.key==='seat_vent')return true
 return normScopeLabel(f.label)==='座椅通风按摩'
}
function defaultL2FieldScope(fd){
 if(!fd)return 'trim'
 const k=String(fd.key||'')
 if(L2_DEFAULT_SERIES_KEYS.has(k))return 'series'
 if(isSeatMassageField(fd)||k==='seat_layout'||k==='seat_vent_massage')return 'trim'
 if(TRIM_SCOPE_FIELD_KEYS.includes(k)||TRIM_FIELD_ALIASES[k])return 'trim'
 if(L2_TRIM_LIKE_LABEL_RE.test(String(fd.label||'')))return 'trim'
 return 'trim'
}
function ensureVehicleFieldTemplates(d){
 const target=d&&typeof d==='object'?d:(typeof db!=='undefined'?db:null)
 if(!target)return structuredClone(DEFAULT_VEHICLE_FIELD_TEMPLATES)
 if(!Array.isArray(target.vehicleFieldTemplates)||!target.vehicleFieldTemplates.length){
  target.vehicleFieldTemplates=structuredClone(DEFAULT_VEHICLE_FIELD_TEMPLATES)
 }else{
  const seen=new Set(target.vehicleFieldTemplates.map(g=>g?.id))
  DEFAULT_VEHICLE_FIELD_TEMPLATES.forEach(g=>{if(!seen.has(g.id))target.vehicleFieldTemplates.push(structuredClone(g))})
 }
 target.vehicleFieldTemplates.forEach(g=>{
  if(!g||!Array.isArray(g.fields))return
  // 补齐内置模板缺失的默认字段（幂等，按 key 与中文标签双重判重）
  const def=DEFAULT_VEHICLE_FIELD_TEMPLATES.find(x=>x.id===g.id)
  if(def){
   const delSet=new Set(Array.isArray(target._deletedVehicleFieldKeys)?target._deletedVehicleFieldKeys:[])
   def.fields.forEach(df=>{
    if(delSet.has(df.key)||delSet.has(g.id+':'+df.key))return
    if(g.fields.some(x=>x&&(x.key===df.key||normScopeLabel(x.label)===normScopeLabel(df.label))))return
    g.fields.push(structuredClone(df))
   })
  }
  const hasTrunkNew=g.fields.some(x=>x&&(x.key==='trunk_vol_std'||x.key==='trunk_vol_folded'))
  const hasComfortNew=g.fields.some(x=>x&&(x.key==='comfort_zero_gravity'||x.key==='comfort_fridge'))
  const seenKey=new Set(),seenCanon=new Set(),seenLbl=new Set()
  const cleaned=[]
  g.fields.forEach(f=>{
   if(!f||!f.key)return
   if((hasTrunkNew&&f.key==='trunk_vol')||(hasComfortNew&&f.key==='comfort_opts'))return
   if(f.key==='aero_brake'&&f.label==='制动配置')f.label='空气动力学/刹车配置'
   if(!f.label||f.label===f.key)f.label=vehicleParamLabel(f.key,f.label)
   const canon=TRIM_FIELD_ALIASES[f.key]||f.key
   const nl=normScopeLabel(f.label)
   if(seenKey.has(f.key)||seenCanon.has(canon)||(nl&&seenLbl.has(nl)))return
   seenKey.add(f.key);seenCanon.add(canon);if(nl)seenLbl.add(nl)
   // scope 默认与幂等纠错（用户显式手动指定的 scopeManual 不覆盖）
   if(f.scopeManual!==true){
    if(isSeatMassageField(f)||f.key==='seat_layout'||normScopeLabel(f.label)==='座椅布局'||String(f.key||'').startsWith('cf_')||TRIM_SCOPE_FIELD_KEYS.includes(f.key)||TRIM_FIELD_ALIASES[f.key]){
     f.scope='trim'
    }else if(f.scope!=='series'&&f.scope!=='trim'){
     f.scope=defaultL2FieldScope(f)
    }
   }else if(f.scope!=='series'&&f.scope!=='trim'){
    f.scope=defaultL2FieldScope(f)
   }
   if(!Array.isArray(f.vehicleTypes)&&!(typeof f.vehicleTypes==='string'&&f.vehicleTypes.trim())){
    const dvt=defaultVehicleTypesForGroup(g)
    if(dvt)f.vehicleTypes=[...dvt]
   }
   cleaned.push(f)
  })
  g.fields=cleaned
 })
 // 历史自定义车型模板中「非内置默认列、无删除墓碑」的自定义版型列安全并入字段主表（幂等）
 const legacyTpls=Array.isArray(target.vehicleTemplates)?target.vehicleTemplates:[]
 const defaultCols=DEFAULT_VEHICLE_TEMPLATES.flatMap(t=>t.trimColumns||[])
 const isDefaultCol=c=>defaultCols.some(d=>d.key===c.key||d.label===c.label||(TRIM_FIELD_ALIASES[d.key]||d.key)===(TRIM_FIELD_ALIASES[c.key]||c.key))
 const delTomb=new Set(Array.isArray(target._deletedVehicleFieldKeys)?target._deletedVehicleFieldKeys:[])
 const l1Fields=ensureVehicleL1Fields(target)
 legacyTpls.forEach(t=>{
  if(!t||!Array.isArray(t.trimColumns))return
  t.trimColumns.forEach(c=>{
   if(!c||!c.key||c.key==='name'||c.key==='trim'||c.scope==='series')return
   if(c.key==='seatVent'||c.key==='seat_vent'||c.key==='seat_vent_massage'||isSeatMassageField(c))return
   if(isDefaultCol(c))return
   const canon=TRIM_FIELD_ALIASES[c.key]||c.key
   if(delTomb.has(c.key)||delTomb.has(canon))return
   const nl=normScopeLabel(c.label||'')
   const existsIn=(arr)=>arr.some(f=>f&&(f.key===c.key||f.key===canon||(TRIM_FIELD_ALIASES[f.key]||f.key)===canon||(nl&&normScopeLabel(f.label)===nl)))
   if(existsIn(l1Fields))return
   if(target.vehicleFieldTemplates.some(g=>(g.fields||[]).some(f=>existsIn([f]))))return
   let host=null
   if(t.powertrain==='bev')host=target.vehicleFieldTemplates.find(g=>g.id==='grp-bev')
   else if(t.powertrain==='erev')host=target.vehicleFieldTemplates.find(g=>g.id==='grp-erev')
   else if(t.powertrain==='ice')host=target.vehicleFieldTemplates.find(g=>g.id==='grp-ice')
   if(!host&&t.powertrain==='ice'){
    host={id:'grp-ice',name:'燃油 ICE',powertrain:'ice',desc:'燃油动力版型补充字段（承接历史自定义列）',match:{powertrain:['ice']},fields:[]}
    target.vehicleFieldTemplates.push(host)
   }
   if(!host)host=target.vehicleFieldTemplates.find(g=>g.id==='grp-custom-fields')||target.vehicleFieldTemplates[0]
   if(!host)return
   const ptId=t.powertrain==='bev'||t.powertrain==='erev'||t.powertrain==='ice'?t.powertrain:null
   host.fields.push({
    key:String(c.key),label:c.label||c.key,scope:'trim',scopeManual:true,
    unit:c.unit||'',caliber:c.caliber||'',ph:c.ph||'',required:!!c.required,
    vehicleTypes:ptId?[ptId]:['all'],enabled:true,layer:'L2'
   })
  })
 })
 return target.vehicleFieldTemplates
}
function vehicleMatchesTemplateGroup(veh,g){
 if(!veh||!g)return false
 const m=g.match||{}
 const ptRaw=String(veh.powertrain||'').trim().toLowerCase()
 const pt=ptRaw.includes('增程')||ptRaw==='erev'?'erev':ptRaw.includes('燃油')||ptRaw==='ice'?'ice':(ptRaw==='bev'||ptRaw.includes('纯电')?'bev':(typeof powertrainOfBodyType==='function'?powertrainOfBodyType(veh.bodyType):'bev'))
 const hay=[veh.name,veh.gen,veh.bodyType,veh.category,Array.isArray(veh.tags)?veh.tags.join(' '):(veh.tags||'')].join(' ')
 const hasPt=Array.isArray(m.powertrain)&&m.powertrain.length>0
 const hasKw=Array.isArray(m.keywords)&&m.keywords.length>0
 if(hasPt&&!m.powertrain.includes(pt))return false
 if(hasKw&&!m.keywords.some(kw=>kw&&hay.toLowerCase().includes(String(kw).toLowerCase())))return false
 return hasPt||hasKw
}
function matchingFieldTemplateGroups(veh,d){
 const groups=ensureVehicleFieldTemplates(d)
 if(!veh)return []
 return groups.filter(g=>vehicleMatchesTemplateGroup(veh,g))
}

/* ========== Item 43：单一「参数字段主表」统一读写与投影（兼容 db.vehicleFieldTemplates 底层存储） ========== */
function enabledPowertrainTypeDefs(){
 let src=DEFAULT_DICTS.powertrainTypes
 try{if(db&&Array.isArray(db.dicts?.powertrainTypes)&&db.dicts.powertrainTypes.length)src=db.dicts.powertrainTypes}catch{}
 return src.filter(p=>p&&p.id&&p.enabled!==false)
}
function buildFieldVehicleTypeDefs(){
 const baseColors={bev:'blue',erev:'purple',ice:'orange'}
 const palette=['blue','purple','orange','teal','green','pink']
 const pts=enabledPowertrainTypeDefs()
 const dyn=pts.filter(p=>!['perf','suv_mpv','all'].includes(p.id)).map((p,i)=>({id:p.id,label:p.label||p.id,color:baseColors[p.id]||palette[i%palette.length]}))
 const seen=new Set(dyn.map(d=>d.id))
 const extras=[
  {id:'perf',label:'性能版',color:'red'},
  {id:'suv_mpv',label:'SUV / MPV',color:'teal'}
 ].filter(d=>!seen.has(d.id))
 return [...dyn,...extras,{id:'all',label:'全部通用',color:'gray'}]
}
const FIELD_VEHICLE_TYPE_DEFS=buildFieldVehicleTypeDefs()
function syncFieldVehicleTypeDefs(){
 const next=buildFieldVehicleTypeDefs()
 FIELD_VEHICLE_TYPE_DEFS.splice(0,FIELD_VEHICLE_TYPE_DEFS.length,...next)
 return FIELD_VEHICLE_TYPE_DEFS
}
function normalizeOneFieldVehicleType(t){
 const s=String(t??'').trim().toLowerCase().replace(/\s+/g,'')
 if(!s)return ''
 if(s==='all'||s==='universal'||s==='全部'||s==='全部通用'||s==='通用')return 'all'
 if(s==='bev'||s==='纯电'||s==='纯电bev')return 'bev'
 if(s==='erev'||s==='增程'||s==='增程erev')return 'erev'
 if(s==='ice'||s==='燃油'||s==='燃油ice')return 'ice'
 if(s==='perf'||s==='performance'||s==='性能'||s==='性能版')return 'perf'
 if(s==='suv_mpv'||s==='suv'||s==='mpv'||s==='suv/mp'||s==='suv/mpv'||s==='suv·mpv'||s==='suvmpv')return 'suv_mpv'
 const dyn=enabledPowertrainTypeDefs().find(p=>String(p.id).toLowerCase()===s||String(p.short||'').toLowerCase()===s||String(p.label||'').toLowerCase()===s)
 return dyn?dyn.id:''
}
function normalizeFieldVehicleTypes(raw){
 if(raw===true)return ['all']
 const arr=Array.isArray(raw)?raw:(typeof raw==='string'?raw.split(/[,，、\s]+/).filter(Boolean):(raw?[raw]:[]))
 const mapped=new Set(arr.map(normalizeOneFieldVehicleType).filter(Boolean))
 if(mapped.has('all'))return ['all']
 const order=[...enabledPowertrainTypeDefs().map(p=>p.id).filter(id=>!['perf','suv_mpv','all'].includes(id)),'perf','suv_mpv']
 return order.filter(id=>mapped.has(id))
}
function defaultVehicleTypesForGroup(g){
 if(!g)return null
 const id=String(g.id||'')
 if(id==='grp-bev')return ['bev']
 if(id==='grp-erev')return ['erev']
 if(id==='grp-perf')return ['perf']
 if(id==='grp-family')return ['suv_mpv']
 const m=g.match||{}
 const pts=Array.isArray(m.powertrain)?m.powertrain:[]
 const kws=Array.isArray(m.keywords)?m.keywords:[]
 if(pts.length&&!kws.length){
  const mapped=[...new Set(pts.map(p=>normalizeOneFieldVehicleType(p)).filter(x=>x&&x!=='all'))]
  return mapped.length?mapped:null
 }
 if(!pts.length&&kws.length){
  const joined=kws.join(' ')
  const out=[]
  if(/Ultra|GT|性能|赛道/i.test(joined))out.push('perf')
  if(/SUV|MPV|家庭|六座|七座/i.test(joined))out.push('suv_mpv')
  if(out.length)return out
 }
 return null
}
function fieldVehicleTypesOf(field,group){
 if(typeof field==='string'){
  const key=field
  const grps=ensureVehicleFieldTemplates(typeof db!=='undefined'?db:null)
  for(const g of grps){
   const hit=(g.fields||[]).find(f=>f&&f.key===key)
   if(hit)return fieldVehicleTypesOf(hit,g)
  }
  const l1=ensureVehicleL1Fields(typeof db!=='undefined'?db:null).find(f=>f.key===key)
  return l1?fieldVehicleTypesOf(l1):['all']
 }
 const fd=field||{}
 if(fd.vehicleTypes!==undefined&&fd.vehicleTypes!==null&&fd.vehicleTypes!==''){
  return normalizeFieldVehicleTypes(fd.vehicleTypes)
 }
 let grp=group||null
 if(!grp&&typeof db!=='undefined'&&db){
  const grps=ensureVehicleFieldTemplates(db)
  if(fd.groupId)grp=grps.find(g=>g.id===fd.groupId)||null
  if(!grp&&fd.key){for(const g of grps){if((g.fields||[]).some(f=>f&&f.key===fd.key)){grp=g;break}}}
 }
 if(grp){
  const dvt=defaultVehicleTypesForGroup(grp)
  if(dvt)return [...dvt]
 }
 return ['all']
}
function fieldVehicleTypeLabel(t){
 if(t==='all')return '全部通用'
 syncFieldVehicleTypeDefs()
 return FIELD_VEHICLE_TYPE_DEFS.find(d=>d.id===t)?.label||String(t||'')
}
function vehicleHasFieldTypeTag(veh,tag){
 if(!veh||!tag)return false
 if(tag==='all')return true
 if(tag!=='perf'&&tag!=='suv_mpv'){
  const ptRaw=String(veh.powertrain||'').trim().toLowerCase()
  const pt=typeof powertrainMeta==='function'&&veh.powertrain?powertrainMeta(veh.powertrain).id:(ptRaw.includes('增程')||ptRaw==='erev'?'erev':ptRaw.includes('燃油')||ptRaw==='ice'?'ice':(ptRaw==='bev'||ptRaw.includes('纯电')?'bev':(typeof powertrainOfBodyType==='function'?powertrainOfBodyType(veh.bodyType):'bev')))
  return pt===tag
 }
 if(tag==='perf'||tag==='suv_mpv'){
  const gid=tag==='perf'?'grp-perf':'grp-family'
  const grps=ensureVehicleFieldTemplates(typeof db!=='undefined'?db:null)
  const g=grps.find(x=>x.id===gid)||(tag==='perf'?{match:{keywords:['Ultra','GT','性能','赛道']}}:{match:{keywords:['SUV','MPV','家庭','六座','七座']}})
  return vehicleMatchesTemplateGroup(veh,g)
 }
 return false
}
function fieldMatchesVehicle(fd,veh,group){
 if(!fd||!veh)return false
 if(Array.isArray(fd.vehicleTypes)&&fd.vehicleTypes.length===0)return false
 const hasExplicit=Array.isArray(fd.vehicleTypes)?fd.vehicleTypes.length>0:(typeof fd.vehicleTypes==='string'&&fd.vehicleTypes.trim().length>0)
 const ts=fieldVehicleTypesOf(fd,group)
 if(!ts.length)return false
 if(ts.includes('all'))return true
 const grp=group||(fd.groupId&&typeof db!=='undefined'&&db?ensureVehicleFieldTemplates(db).find(g=>g.id===fd.groupId):null)
 if(hasExplicit||!grp)return ts.some(t=>vehicleHasFieldTypeTag(veh,t))
 if(defaultVehicleTypesForGroup(grp))return ts.some(t=>vehicleHasFieldTypeTag(veh,t))
 return vehicleMatchesTemplateGroup(veh,grp)
}

const DEFAULT_L1_MASTER_FIELDS=[
 {key:'gen',label:'代际与年款',layer:'L1',scope:'series',inSeriesBand:true,unit:'',caliber:'中台主档',visibility:'public',ttlDays:180,vehicleTypes:['all'],ph:'如 2026 款'},
 {key:'powertrain',label:'动力形式',layer:'L1',scope:'series',inSeriesBand:true,unit:'',caliber:'中台主档',visibility:'public',ttlDays:180,vehicleTypes:['all'],ph:'纯电 / 增程 / 燃油'},
 {key:'bodyType',label:'车身形态',layer:'L1',scope:'series',inSeriesBand:true,unit:'',caliber:'中台主档',visibility:'public',ttlDays:180,vehicleTypes:['all'],ph:'如 纯电轿车 / 纯电 SUV'},
 {key:'priceRange',label:'指导价区间',layer:'L1',scope:'series',inSeriesBand:true,unit:'万',caliber:'官方指导价',visibility:'public',ttlDays:30,vehicleTypes:['all'],ph:'按在售版型自动汇总'},
 {key:'batch',label:'资料批次',layer:'L1',scope:'series',inSeriesBand:true,unit:'',caliber:'发布批次',visibility:'public',ttlDays:90,vehicleTypes:['all'],ph:'如 2026 年 12 月'},
 {key:'price',label:'官方指导价',layer:'L1',scope:'trim',inSeriesBand:false,unit:'万',caliber:'指导价',visibility:'public',ttlDays:30,vehicleTypes:['all'],ph:'例：21.59 万',coreLocked:true},
 {key:'trimStatus',label:'销售状态',layer:'L1',scope:'trim',inSeriesBand:false,unit:'',caliber:'在售/预售/停售',visibility:'public',ttlDays:30,vehicleTypes:['all'],ph:'在售 / 预售 / 停售',coreLocked:true},
 {key:'drive',label:'驱动形式',layer:'L1',scope:'trim',inSeriesBand:false,unit:'',caliber:'官方标称',visibility:'public',ttlDays:180,vehicleTypes:['all'],ph:'例：双电机四驱'},
 {key:'cltc',label:'CLTC 续航',labelByPt:{erev:'CLTC 纯电续航'},layer:'L1',scope:'trim',inSeriesBand:false,unit:'km',caliber:'CLTC',visibility:'public',ttlDays:90,vehicleTypes:['bev','erev'],ph:'例：720 km'},
 {key:'battery',label:'电池包',layer:'L1',scope:'trim',inSeriesBand:false,unit:'',caliber:'容量与类型',visibility:'public',ttlDays:180,vehicleTypes:['bev','erev'],ph:'例：101 kWh 三元锂电池'},
 {key:'voltage',label:'高压平台架构',layer:'L1',scope:'trim',inSeriesBand:false,unit:'',caliber:'标称电压',visibility:'public',ttlDays:180,vehicleTypes:['bev','erev'],ph:'例：800V 碳化硅高压平台'},
 {key:'combCltc',label:'CLTC 综合续航',layer:'L1',scope:'trim',inSeriesBand:false,unit:'km',caliber:'CLTC 综合',visibility:'public',ttlDays:90,vehicleTypes:['erev'],ph:'例：1420 km'},
 {key:'fuelCons',label:'亏电油耗',labelByPt:{ice:'WLTC 综合油耗'},layer:'L1',scope:'trim',inSeriesBand:false,unit:'L/100km',caliber:'WLTC',visibility:'public',ttlDays:90,vehicleTypes:['erev','ice'],ph:'例：5.9 L/100km'},
 {key:'engine',label:'发动机与变速箱',layer:'L1',scope:'trim',inSeriesBand:false,unit:'',caliber:'排量与变速箱',visibility:'public',ttlDays:180,vehicleTypes:['ice'],ph:'例：2.0T + 8AT'}
]
function ensureVehicleL1Fields(d){
 const target=d&&typeof d==='object'?d:(typeof db!=='undefined'&&db?db:null)
 if(!target)return structuredClone(DEFAULT_L1_MASTER_FIELDS)
 if(!Array.isArray(target.vehicleL1Fields))target.vehicleL1Fields=[]
 DEFAULT_L1_MASTER_FIELDS.forEach(def=>{
  if(!target.vehicleL1Fields.some(f=>f&&f.key===def.key))target.vehicleL1Fields.push(structuredClone(def))
 })
 target.vehicleL1Fields.forEach(f=>{
  if(!f)return
  f.layer='L1'
  f.enabled=f.enabled!==false
  if(!Array.isArray(f.vehicleTypes)||!f.vehicleTypes.length){
   const def=DEFAULT_L1_MASTER_FIELDS.find(x=>x.key===f.key)
   f.vehicleTypes=def?[...def.vehicleTypes]:['all']
  }
 })
 return target.vehicleL1Fields
}
function listUnifiedVehicleFields(opts){
 const o=typeof opts==='string'?{layer:opts}:(opts||{})
 const target=typeof db!=='undefined'&&db?db:null
 const out=[]
 const pushEntry=(raw,layer,group)=>{
  const vehTypes=fieldVehicleTypesOf(raw,group)
  out.push({
   ...raw,
   key:raw.key,
   valueKey:raw.valueKey||raw.key,
   label:String(raw.label||raw.key||'').trim(),
   layer,
   source:layer==='L1'?'master':'template',
   sourceLabel:layer==='L1'?'中台同步':'车型模板',
   scope:layer==='L1'?(raw.scope==='series'?'series':'trim'):fieldScopeOf(raw,'trim'),
   vehicleTypes:[...vehTypes],
   unit:String(raw.unit||''),
   caliber:String(raw.caliber||''),
   visibility:raw.visibility==='internal'?'internal':'public',
   ph:String(raw.ph||raw.placeholder||''),
   ttlDays:Number(raw.ttlDays)||90,
   enabled:raw.enabled!==false,
   locked:layer==='L1',
   deletable:layer!=='L1',
   inSeriesBand:layer==='L1'?!!raw.inSeriesBand:false,
   groupId:group?.id||'',
   groupName:group?.name||(layer==='L1'?'中台同步主档':'')
  })
 }
 if(o.layer!=='L2'){
  ensureVehicleL1Fields(target).forEach(f=>{if(f&&f.key)pushEntry(f,'L1',null)})
 }
 if(o.layer!=='L1'){
  const grps=ensureVehicleFieldTemplates(target)
  const delSet=new Set(Array.isArray(target?._deletedVehicleFieldKeys)?target._deletedVehicleFieldKeys:[])
  const seenKey=new Set()
  grps.forEach(g=>(g.fields||[]).forEach(f=>{
   if(!f||!f.key||seenKey.has(f.key)||delSet.has(f.key)||delSet.has(g.id+':'+f.key))return
   seenKey.add(f.key)
   pushEntry(f,'L2',g)
  }))
 }
 const vehicles=Array.isArray(target?.vehicles)?target.vehicles:[]
 out.forEach(e=>{
  const hits=vehicles.filter(v=>fieldMatchesVehicle(e,v))
  e.hitVehicles=hits.map(v=>v.name).filter(Boolean)
  e.hitCount=e.hitVehicles.length
 })
 return out
}
function unifiedL2FieldsForVehicle(veh,opts){
 if(!veh)return []
 const includeDisabled=!!opts?.includeDisabled
 return listUnifiedVehicleFields({layer:'L2'}).filter(fd=>(includeDisabled||fd.enabled)&&fieldMatchesVehicle(fd,veh))
}
function ensureVehicleLayerFields(v){
 if(!v||typeof v!=='object')return v
 if(!v.fieldOverrides||typeof v.fieldOverrides!=='object')v.fieldOverrides={}
 if(!v.fieldMeta||typeof v.fieldMeta!=='object')v.fieldMeta={}
 if(!v.tplFieldValues||typeof v.tplFieldValues!=='object')v.tplFieldValues={}
 if(!Array.isArray(v.customFields))v.customFields=[]
 if(typeof v.anchorTrim!=='string')v.anchorTrim=''
 normalizeL1OverrideKeys(v)
 return v
}
function ensureCompetitorSchema(c){
 if(!c||typeof c!=='object')return c
 if(typeof c.anchorTrim!=='string')c.anchorTrim=''
 if(!c.stdFields||typeof c.stdFields!=='object'){
  const src=c.fieldSources?.specs==='ai_import'?'ai':'manual'
  const dt=c.collectedAt||today()
  c.stdFields={
   priceRange:{label:'公开参考价',value:c.priceRange||'',unit:'',caliber:'指导价',source:src,updatedAt:dt,ttlDays:30,visibility:'public'},
   publicPromo:{label:'公开权益政策',value:c.publicPromo||'',unit:'',caliber:'限时权益价',source:src,updatedAt:dt,ttlDays:30,visibility:'public'},
   cltc:{label:'续航参考',value:c.specs?.cltc||'',unit:'',caliber:'CLTC',source:src,updatedAt:dt,ttlDays:90,visibility:'public'},
   charge:{label:'补能架构',value:c.specs?.charge||'',unit:'',caliber:'官方标称',source:src,updatedAt:dt,ttlDays:90,visibility:'public'},
   cockpit:{label:'智能座舱',value:c.specs?.cockpit||'',unit:'',caliber:'标配/选装',source:src,updatedAt:dt,ttlDays:180,visibility:'public'},
   adas:{label:'辅助驾驶',value:c.specs?.adas||'',unit:'',caliber:'标配/选装',source:src,updatedAt:dt,ttlDays:180,visibility:'public'},
   space:{label:'车身尺寸',value:c.specs?.space||'',unit:'',caliber:'长×宽×高',source:src,updatedAt:dt,ttlDays:180,visibility:'public'}
  }
 }
 if(!c.pairLinks||typeof c.pairLinks!=='object')c.pairLinks={}
 if(!Array.isArray(c.extraHighlights))c.extraHighlights=[]
 return c
}
function seedItem23DemoData(d){
 if(!d||typeof d!=='object')return
 ensureVehicleFieldTemplates(d)
 if(Array.isArray(d.vehicles)&&d.vehicles.length){
  d.vehicles.forEach(ensureVehicleLayerFields)
  if(!d._item23Seeded){
   const byName=n=>d.vehicles.find(v=>v?.name===n)
   const su7=byName('新一代 SU7')
   if(su7){
    su7.anchorTrim=isAnchorTrimValid(su7)?su7.anchorTrim:'Pro'
    Object.assign(su7.tplFieldValues,{
     hv_platform:{value:'400V 准高压平台',unit:'',caliber:'标称电压',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     fast_charge_10_80:{value:'25 分钟',unit:'分钟',caliber:'10%-80%',visibility:'public',ttlDays:90,source:'manual',updatedAt:'2026-12-12',scope:'trim'},
     cold_range_retention:{value:'71%',unit:'%',caliber:'-7℃ CLTC',visibility:'public',ttlDays:90,source:'manual',updatedAt:'2026-12-08',scope:'trim'}
    })
    su7.fieldMeta.priceRange=su7.fieldMeta.priceRange||{source:'master',caliber:'指导价',visibility:'public',ttlDays:30,updatedAt:'2026-12-18'}
    if(!su7.customFields.some(f=>f.label==='座椅通风按摩')){
     su7.customFields.push({id:'cf-su7-seat',key:'seat_vent_massage',label:'座椅通风按摩',value:'前排标配',unit:'',caliber:'前排配置',visibility:'public',ttlDays:90,source:'manual',updatedAt:'2026-12-18'})
    }
   }
   const ultra=byName('SU7 Ultra')
   if(ultra){
    ultra.anchorTrim=isAnchorTrimValid(ultra)?ultra.anchorTrim:'长续航胎'
    Object.assign(ultra.tplFieldValues,{
     hv_platform:{value:'800V 碳化硅高压平台',unit:'',caliber:'标称电压',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     fast_charge_10_80:{value:'11 分钟',unit:'分钟',caliber:'10%-80%',visibility:'public',ttlDays:90,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     cold_range_retention:{value:'69%',unit:'%',caliber:'-7℃ CLTC',visibility:'public',ttlDays:90,source:'manual',updatedAt:'2026-12-11',scope:'trim'},
     zero_to_100:{value:'1.98',unit:'s',caliber:'官方标称',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     top_speed:{value:'350',unit:'km/h',caliber:'官方标称',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     brake_100_0:{value:'30.8',unit:'m',caliber:'干地标称',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     aero_brake:{value:'标配',unit:'',caliber:'碳陶瓷制动盘',visibility:'public',ttlDays:180,source:'manual',updatedAt:'2026-12-12',scope:'trim'},
     aero_wing:{value:'选装',unit:'',caliber:'标配/选装',visibility:'public',ttlDays:180,source:'manual',updatedAt:'2026-12-12',scope:'trim'}
    })
    if(!ultra.customFields.some(f=>f.label==='座椅通风按摩')){
     ultra.customFields.push({id:'cf-ultra-seat',key:'seat_vent_massage',label:'座椅通风按摩',value:'标配',unit:'',caliber:'功能配置',visibility:'public',ttlDays:90,source:'manual',updatedAt:'2026-12-19'})
    }
   }
   const yu7=byName('YU7')
   if(yu7){
    yu7.anchorTrim=isAnchorTrimValid(yu7)?yu7.anchorTrim:'Max'
    Object.assign(yu7.tplFieldValues,{
     hv_platform:{value:'800V 碳化硅高压平台',unit:'',caliber:'标称电压',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     fast_charge_10_80:{value:'16 分钟',unit:'分钟',caliber:'10%-80%',visibility:'public',ttlDays:90,source:'manual',updatedAt:'2026-12-15',scope:'trim'},
     seat_layout:{value:'大五座',unit:'',caliber:'标配',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'series'},
     row23_space:{value:'二排腿部充裕，支持靠背电动调节',unit:'',caliber:'实测/官方',visibility:'public',ttlDays:180,source:'manual',updatedAt:'2026-12-14',scope:'series'},
     trunk_vol_std:{value:'678',unit:'L',caliber:'常规状态',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'series'},
     trunk_vol_folded:{value:'1758',unit:'L',caliber:'放倒状态',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'series'},
     comfort_zero_gravity:{value:'选配',unit:'',caliber:'选配',visibility:'public',ttlDays:90,source:'manual',updatedAt:'2026-11-10',scope:'trim'},
     comfort_fridge:{value:'选配',unit:'',caliber:'选配',visibility:'public',ttlDays:90,source:'manual',updatedAt:'2026-11-10',scope:'trim'}
    })
    // 演示分字段 30 天保鲜期提醒（仅价格/权益区待复核，不影响整车使用）
    yu7.fieldMeta.priceRange=yu7.fieldMeta.priceRange||{source:'master',caliber:'指导价',visibility:'public',ttlDays:30,updatedAt:'2026-11-10'}
    if(!yu7.customFields.some(f=>f.label==='内部暗降预警备注')){
     yu7.customFields.push({id:'cf-yu7-int',key:'internal_discount_tip',label:'内部暗降预警备注',value:'关注季度末竞品金融贴息变动，严禁对客口头承诺未公布政策',unit:'',caliber:'内部提示',visibility:'internal',ttlDays:30,source:'manual',updatedAt:'2026-11-10'})
    }
   }
   const erev=byName('大型增程 SUV（示范）')
   if(erev){
    erev.anchorTrim=isAnchorTrimValid(erev)?erev.anchorTrim:'Max 六座旗舰'
    Object.assign(erev.tplFieldValues,{
     fuel_tank:{value:'65',unit:'L',caliber:'标称容积',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'series'},
     ev_range_cltc:{value:'320 km（纯电）',unit:'km',caliber:'CLTC',visibility:'public',ttlDays:90,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     deficit_fuel:{value:'5.9 L/100km（WLTC 亏电）',unit:'L/100km',caliber:'WLTC 亏电',visibility:'public',ttlDays:90,source:'master',updatedAt:'2026-12-10',scope:'trim'},
     extender_power:{value:'115',unit:'kW',caliber:'最大净功率',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'series'},
     seat_layout:{value:'2+2+2 六座',unit:'',caliber:'标配',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'series'},
     trunk_vol_std:{value:'520',unit:'L',caliber:'常规状态',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'series'},
     trunk_vol_folded:{value:'1890',unit:'L',caliber:'放倒状态',visibility:'public',ttlDays:180,source:'master',updatedAt:'2026-12-10',scope:'series'}
    })
   }
   d._item23Seeded=true
  }
 }
 if(Array.isArray(d.competitors)){
  d.competitors.forEach(ensureCompetitorSchema)
  const cmp01=d.competitors.find(c=>c?.id==='CMP-01')
  if(cmp01){
   if(!cmp01.anchorTrim)cmp01.anchorTrim='长续航全轮驱动版'
   if(!Array.isArray(cmp01.targetVehicles))cmp01.targetVehicles=['新一代 SU7']
   if(!cmp01.targetVehicles.includes('第一代 SU7'))cmp01.targetVehicles.push('第一代 SU7')
   if(!Object.keys(cmp01.pairLinks||{}).length){
    cmp01.pairLinks={
     '新一代 SU7':{
      myAdvantages:['800V 高压平台快充效率领先','人车家全生态与 HUD/实体按键体验','底盘运动调校与座椅支撑'],
      cmpAdvantages:['全球超充网络成熟','能耗控制口碑扎实'],
      focusTip:'重点带客户对比 800V 补能速度、HUD 与手机互联体验',
      objectionScripts:[{q:'Model 3 更省电、品牌更老牌，为什么要选新一代 SU7？',a:'两台都是优秀纯电轿跑。新一代 SU7 在 800V 快充、HUD 仪表和人车家生态体验上更有优势，建议试驾对比通勤补能与操控手感。'}]
     },
     '第一代 SU7':{
      myAdvantages:['入门权益性价比与保有口碑','成熟车机生态与实体操控体验'],
      cmpAdvantages:['焕新版座椅舒适性与隔音升级','超充网络覆盖广'],
      focusTip:'突出第一代 SU7 保有性价比与售后配件成熟度',
      objectionScripts:[{q:'老款 SU7 和 Model 3 焕新版怎么选？',a:'如果您更看重成熟口碑与性价比，第一代 SU7 保有车源与维护体系很完善；也欢迎了解新一代 SU7 的全面升级体验。'}]
     }
    }
   }
  }
  const cmp03=d.competitors.find(c=>c?.id==='CMP-03')
  if(cmp03&&!cmp03.anchorTrim)cmp03.anchorTrim='长续航全轮驱动版'
  const cmp04=d.competitors.find(c=>c?.id==='CMP-04')
  if(cmp04&&!cmp04.anchorTrim)cmp04.anchorTrim='Ultra 智驾版'
 }
}
function ensureCompetitors(d){
 if(!d||typeof d!=='object')return []
 if(!Array.isArray(d.competitors)){
  d.competitors=structuredClone(DEFAULT_COMPETITORS)
 }
 d.competitors.forEach(ensureCompetitorSchema)
 return d.competitors
}
function competitorFreshness(c){
 const freshDays=Math.max(1,Number(c?.freshDays)||30)
 const colStr=String(c?.collectedAt||today()).slice(0,10)
 const parseD=s=>{const p=String(s||'').split('-').map(Number);return p.length===3?Date.UTC(p[0],p[1]-1,p[2]):Date.now()}
 const nowMs=parseD(today())
 const colMs=parseD(colStr)
 const daysAgo=Math.max(0,Math.floor((nowMs-colMs)/86400000))
 const remainDays=freshDays-daysAgo
 if(daysAgo>freshDays)return {state:'stale',daysAgo,remainDays,label:`已超 ${freshDays} 天待更新`}
 if(remainDays<=7)return {state:'soon',daysAgo,remainDays,label:`临期（剩 ${remainDays} 天）`}
 return {state:'fresh',daysAgo,remainDays,label:`新鲜（剩 ${remainDays} 天）`}
}
/* ---------- Item 25：训战 ROI 外部指标演示槽位 + 讲师库 / 资源池 / 年度排期与预算 ---------- */
const DEFAULT_ROI_SLOTS=[
 {id:'ROI-01',projId:'PRJ-01',topic:'冬季续航话术专项',store:'上海静安体验店',region:'华东',metric:'续航客诉单量',unit:'单',dir:'down',beforeVal:28,afterVal:19,controlDelta:'对照组 +2%',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接客诉工单/BI 系统',isDemoSlot:true,updatedAt:'2026-12-20'},
 {id:'ROI-02',projId:'PRJ-01',topic:'冬季续航话术专项',store:'上海静安体验店',region:'华东',metric:'试驾→锁单转化率',unit:'%',dir:'up',beforeVal:12.8,afterVal:16.9,controlDelta:'对照组 +0.6pp',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接 DMS 试驾与锁单系统',isDemoSlot:true,updatedAt:'2026-12-20'},
 {id:'ROI-03',projId:'PRJ-01',topic:'冬季续航话术专项',store:'北京朝阳合生汇店',region:'华北',metric:'续航客诉单量',unit:'单',dir:'down',beforeVal:34,afterVal:25,controlDelta:'对照组 +1%',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接客诉工单/BI 系统',isDemoSlot:true,updatedAt:'2026-12-20'},
 {id:'ROI-04',projId:'PRJ-01',topic:'冬季续航话术专项',store:'北京朝阳合生汇店',region:'华北',metric:'试驾→锁单转化率',unit:'%',dir:'up',beforeVal:11.6,afterVal:14.8,controlDelta:'对照组 +0.4pp',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接 DMS 试驾与锁单系统',isDemoSlot:true,updatedAt:'2026-12-20'},
 {id:'ROI-05',projId:'PRJ-02',topic:'交付 PDI 规范',store:'杭州滨江交付中心',region:'华东',metric:'交付异议客诉单量',unit:'单',dir:'down',beforeVal:18,afterVal:11,controlDelta:'对照组 -3%',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接交付工单/PDI 质检系统',isDemoSlot:true,updatedAt:'2026-12-21'},
 {id:'ROI-06',projId:'PRJ-02',topic:'交付 PDI 规范',store:'杭州滨江交付中心',region:'华东',metric:'交付周期满意度',unit:'分',dir:'up',beforeVal:4.3,afterVal:4.8,controlDelta:'对照组 +0.05分',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接 VOC 满意度回访系统',isDemoSlot:true,updatedAt:'2026-12-21'},
 {id:'ROI-07',projId:'PRJ-03',topic:'试驾红线与合规复训',store:'上海静安体验店',region:'华东',metric:'试驾投诉与违规单量',unit:'单',dir:'down',beforeVal:9,afterVal:3,controlDelta:'对照组 0%',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接试驾合规巡检系统',isDemoSlot:true,updatedAt:'2026-12-19'},
 {id:'ROI-08',projId:'PRJ-11',topic:'竞品对比破冰',store:'成都太古里体验店',region:'西南',metric:'试驾→锁单转化率',unit:'%',dir:'up',beforeVal:12.1,afterVal:15.6,controlDelta:'对照组 +0.5pp',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接 DMS 试驾与锁单系统',isDemoSlot:true,updatedAt:'2026-12-22'},
 {id:'ROI-09',projId:'PRJ-11',topic:'竞品对比破冰',store:'成都太古里体验店',region:'西南',metric:'线索24h跟进率',unit:'%',dir:'up',beforeVal:78.5,afterVal:91.2,controlDelta:'对照组 +1.8pp',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接 CRM 线索系统',isDemoSlot:true,updatedAt:'2026-12-22'},
 {id:'ROI-10',projId:'PRJ-06',topic:'OTA 与座舱排查',store:'上海浦东服务中心',region:'华东',metric:'座舱咨询客诉单量',unit:'单',dir:'down',beforeVal:22,afterVal:16,controlDelta:'对照组 +4%',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接售后工单系统',isDemoSlot:true,updatedAt:'2026-12-21'},
 {id:'ROI-11',projId:'PRJ-11',topic:'竞品对比破冰',store:'上海静安体验店',region:'华东',metric:'线索24h跟进率',unit:'%',dir:'up',beforeVal:82.0,afterVal:93.4,controlDelta:'对照组 +1.2pp',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接 CRM 线索系统',isDemoSlot:true,updatedAt:'2026-12-22'},
 {id:'ROI-12',projId:'PRJ-03',topic:'试驾红线与合规复训',store:'北京朝阳合生汇店',region:'华北',metric:'试驾投诉与违规单量',unit:'单',dir:'down',beforeVal:12,afterVal:6,controlDelta:'对照组 -1%',period:'训前30天 vs 训后30天',sourceNote:'外部业务参考（示例） · 待对接试驾合规巡检系统',isDemoSlot:true,updatedAt:'2026-12-19'}
]
const DEFAULT_LECTURERS=[
 {id:'LEC-01',name:'林知行',level:'总部金牌认证',region:'华东',store:'上海静安体验店',kps:['KP-P01','KP-P02','KP-S01'],courses:['新一代 SU7 场景化讲车','冬季续航异议攻防'],rating:4.9,sessions:42,status:'可排期',bio:'总部首批金牌讲车与竞品攻防认证讲师，擅长实车拆解与双人陪练。'},
 {id:'LEC-02',name:'周铭',level:'总部金牌认证',region:'华东',store:'杭州滨江交付中心',kps:['KP-D01','KP-D02'],courses:['交付 PDI 零差错认证','异常阻断与关怀沟通'],rating:4.8,sessions:36,status:'可排期',bio:'原交付中心资深主管，主导华东 14 家交付中心实操验收。'},
 {id:'LEC-03',name:'陈思远',level:'大区认证内训师',region:'华北',store:'北京朝阳合生汇店',kps:['KP-T01','KP-T04','KP-P01'],courses:['试驾安全与辅助驾驶红线','低温补能口径对齐'],rating:4.7,sessions:28,status:'可排期',bio:'华北区域试驾合规官，覆盖北京、天津、石家庄门店巡训。'},
 {id:'LEC-04',name:'沈嘉禾',level:'大区认证内训师',region:'西南',store:'成都太古里体验店',kps:['KP-P02','KP-S01','KP-O01'],courses:['竞品对比破冰','权益边界与促单合规'],rating:4.8,sessions:24,status:'可排期',bio:'西南大区标杆内训师，专注 DCC 与展厅协同转化提升。'},
 {id:'LEC-05',name:'许明辉',level:'大区认证内训师',region:'华东',store:'上海浦东服务中心',kps:['KP-A01','KP-A03','KP-B01'],courses:['OTA 灰度排查提速','高压下电挂牌实操'],rating:4.6,sessions:19,status:'可排期',bio:'售后高级技术认证导师，持高压电工与危废合规双证。'},
 {id:'LEC-06',name:'陆景辰',level:'门店带教导师',region:'华东',store:'上海静安体验店',kps:['KP-P01','KP-T01'],courses:['展厅三分钟讲车','动态试驾路线风险预判'],rating:4.7,sessions:15,status:'可排期',bio:'新晋带教导师，负责新人首月通关签字验收。'},
 {id:'LEC-07',name:'宋佳宁',level:'门店带教导师',region:'华东',store:'上海浦东服务中心',kps:['KP-S01','KP-C03'],courses:['报价透明与禁飞单十条红线','政策补贴核算演练'],rating:4.5,sessions:12,status:'可排期',bio:'门店合规与销售双线带教，熟悉地补窗口期实操口径。'},
 {id:'LEC-08',name:'高远帆',level:'大区认证内训师',region:'华东',store:'华东技术支持中心',kps:['KP-P01','KP-D01'],courses:['新人 1 周接待通关','入店辅导转化提升'],rating:4.6,sessions:17,status:'暂停排期',bio:'近期借调总部新品课件研发，本月暂停线下排期。'}
]
const DEFAULT_RESOURCES=[
 {id:'RES-01',kind:'classroom',name:'静安旗舰店 3F 多功能训战厅',region:'华东',store:'上海静安体验店',capacity:'40 人 · 双屏投屏/录播',plateOrCode:'SH-JA-R301',status:'可用',note:'配备实车演练区与无线领夹麦'},
 {id:'RES-02',kind:'classroom',name:'杭州滨江交付实操工位 A',region:'华东',store:'杭州滨江交付中心',capacity:'18 人 · 交付举升/检具',plateOrCode:'HZ-BJ-W01',status:'可用',note:'支持 PDI 六大环节分组实操'},
 {id:'RES-03',kind:'classroom',name:'北京朝阳合生汇培训室',region:'华北',store:'北京朝阳合生汇店',capacity:'28 人 · 电子白板',plateOrCode:'BJ-CY-R202',status:'可用',note:'紧邻地库试驾发车口'},
 {id:'RES-04',kind:'classroom',name:'成都太古里共享路演室',region:'西南',store:'成都太古里体验店',capacity:'32 人 · 环绕音响',plateOrCode:'CD-TG-R105',status:'可用',note:'需提前 2 天同步展厅经理'},
 {id:'RES-05',kind:'classroom',name:'浦东服务中心高压实训工位',region:'华东',store:'上海浦东服务中心',capacity:'12 人 · 绝缘防护全套',plateOrCode:'SH-PD-HV02',status:'维修保养',note:'本周绝缘地垫年检，预计月底恢复'},
 {id:'RES-06',kind:'classroom',name:'全国线上客服云端演练室',region:'华北',store:'全国线上客服中心',capacity:'50 人 · 远程呼叫模拟',plateOrCode:'BJ-CS-CLOUD',status:'可用',note:'支持录屏回放与话术质检'},
 {id:'RES-07',kind:'vehicle',name:'SU7 Max 培训专用试驾车 #1',region:'华东',store:'上海静安体验店',capacity:'SU7 Max · 海湾蓝 / 19寸轮毂',plateOrCode:'沪AD·T201',status:'可用',note:'已安装双机位车内录音复盘设备'},
 {id:'RES-08',kind:'vehicle',name:'YU7 Pro 实训展车 #2',region:'华北',store:'北京朝阳合生汇店',capacity:'YU7 Pro · 寒武岩灰 / 空悬',plateOrCode:'京AD·T318',status:'可用',note:'用于新品静态拆解与动态试驾'},
 {id:'RES-09',kind:'vehicle',name:'SU7 Pro 培训试驾车 #3',region:'西南',store:'成都太古里体验店',capacity:'SU7 Pro · 霞光紫 / 智驾包',plateOrCode:'川AD·T509',status:'可用',note:'限西南大区门店调拨实训'},
 {id:'RES-10',kind:'vehicle',name:'SU7 Ultra 赛道演示车 #4',region:'华东',store:'杭州滨江交付中心',capacity:'SU7 Ultra · 闪电黄 / 碳陶盘',plateOrCode:'浙AD·T888',status:'停用',note:'等待季度轮胎与刹车片更换'}
]
const DEFAULT_TRAINING_SCHEDULES=[
 {id:'SCH-01',projId:'PRJ-03',title:'Q1 试驾安全红线年度启动训',quarter:'Q1',startDate:'2026-01-12',endDate:'2026-01-15',lecturerId:'LEC-03',resourceIds:['RES-03','RES-08'],store:'北京朝阳合生汇店',region:'华北',budget:120000,actualCost:116500,status:'已完成'},
 {id:'SCH-02',projId:'PRJ-09',title:'Q1 新人展厅接待通关营（华东）',quarter:'Q1',startDate:'2026-02-09',endDate:'2026-02-14',lecturerId:'LEC-01',resourceIds:['RES-01','RES-07'],store:'上海静安体验店',region:'华东',budget:145000,actualCost:141200,status:'已完成'},
 {id:'SCH-03',projId:'PRJ-02',title:'Q1 交付 PDI 认证春训',quarter:'Q1',startDate:'2026-03-10',endDate:'2026-03-13',lecturerId:'LEC-02',resourceIds:['RES-02'],store:'杭州滨江交付中心',region:'华东',budget:110000,actualCost:104800,status:'已完成'},
 {id:'SCH-04',projId:'PRJ-06',title:'Q2 OTA 与座舱排查进阶班',quarter:'Q2',startDate:'2026-04-14',endDate:'2026-04-17',lecturerId:'LEC-05',resourceIds:['RES-05'],store:'上海浦东服务中心',region:'华东',budget:130000,actualCost:122000,status:'已完成'},
 {id:'SCH-05',projId:'PRJ-04',title:'Q2 国地补政策与合规宣讲（华东）',quarter:'Q2',startDate:'2026-05-11',endDate:'2026-05-13',lecturerId:'LEC-06',resourceIds:['RES-06'],store:'上海静安体验店',region:'华东',budget:95000,actualCost:91000,status:'已完成'},
 {id:'SCH-06',projId:'PRJ-05',title:'Q2 锁单权益与改配边界专训',quarter:'Q2',startDate:'2026-06-08',endDate:'2026-06-11',lecturerId:'LEC-04',resourceIds:['RES-04','RES-09'],store:'成都太古里体验店',region:'西南',budget:135000,actualCost:129500,status:'已完成'},
 {id:'SCH-07',projId:'PRJ-07',title:'Q3 备件加急与三包承诺轮训',quarter:'Q3',startDate:'2026-07-15',endDate:'2026-07-18',lecturerId:'LEC-05',resourceIds:['RES-06'],store:'上海浦东服务中心',region:'华东',budget:115000,actualCost:108000,status:'已完成'},
 {id:'SCH-08',projId:'PRJ-13',title:'Q3 报价透明与禁飞单合规特训',quarter:'Q3',startDate:'2026-08-20',endDate:'2026-08-22',lecturerId:'LEC-07',resourceIds:['RES-04'],store:'上海浦东服务中心',region:'华东',budget:105000,actualCost:98500,status:'已完成'},
 // 刻意预置：SCH-09 与 SCH-10 同讲师 LEC-01 在 2026-12-16~2026-12-18 撞期；SCH-10 与 SCH-11 同试驾车 RES-07 在 2026-12-17~2026-12-19 撞期
 {id:'SCH-09',projId:'PRJ-01',title:'新一代 SU7 续航话术华东 1 班',quarter:'Q4',startDate:'2026-12-14',endDate:'2026-12-18',lecturerId:'LEC-01',resourceIds:['RES-01'],store:'上海静安体验店',region:'华东',budget:150000,actualCost:62000,status:'进行中'},
 {id:'SCH-10',projId:'PRJ-11',title:'SU7/YU7 冬季专项通关营（静安）',quarter:'Q4',startDate:'2026-12-16',endDate:'2026-12-20',lecturerId:'LEC-01',resourceIds:['RES-07'],store:'上海静安体验店',region:'华东',budget:160000,actualCost:45000,status:'计划中'},
 {id:'SCH-11',projId:'PRJ-12',title:'华东试驾安全复训实车班',quarter:'Q4',startDate:'2026-12-17',endDate:'2026-12-19',lecturerId:'LEC-02',resourceIds:['RES-07','RES-02'],store:'杭州滨江交付中心',region:'华东',budget:95000,actualCost:28000,status:'计划中'},
 {id:'SCH-12',projId:'PRJ-08',title:'新品交付体验统一预热班（华北）',quarter:'Q4',startDate:'2026-12-24',endDate:'2026-12-27',lecturerId:'LEC-03',resourceIds:['RES-03','RES-08'],store:'北京朝阳合生汇店',region:'华北',budget:140000,actualCost:0,status:'计划中'}
]
const DEFAULT_TRAINING_BUDGET_PLAN={
 year:2026,
 annualTotal:1680000,
 quarters:{Q1:420000,Q2:480000,Q3:400000,Q4:380000}
}
function ensureItem25DemoData(d){
 if(!d||typeof d!=='object')return
 if(d._item25Seeded){
  if(!Array.isArray(d.roiSlots))d.roiSlots=[]
  if(!Array.isArray(d.lecturers))d.lecturers=[]
  if(!Array.isArray(d.resources))d.resources=[]
  if(!Array.isArray(d.trainingSchedules))d.trainingSchedules=[]
  if(!d.trainingBudgetPlan||typeof d.trainingBudgetPlan!=='object')d.trainingBudgetPlan=structuredClone(DEFAULT_TRAINING_BUDGET_PLAN)
  return
 }
 if(!Array.isArray(d.roiSlots))d.roiSlots=structuredClone(DEFAULT_ROI_SLOTS)
 if(!Array.isArray(d.lecturers))d.lecturers=structuredClone(DEFAULT_LECTURERS)
 if(!Array.isArray(d.resources))d.resources=structuredClone(DEFAULT_RESOURCES)
 if(!Array.isArray(d.trainingSchedules))d.trainingSchedules=structuredClone(DEFAULT_TRAINING_SCHEDULES)
 if(!d.trainingBudgetPlan||typeof d.trainingBudgetPlan!=='object')d.trainingBudgetPlan=structuredClone(DEFAULT_TRAINING_BUDGET_PLAN)
 d._item25Seeded=true
}
const DEFAULT_CORPUS_SIGNALS=[
 {id:'CS-01',personIdx:0,kp:'KP-P02',sampleCount:14,mustHitRate:58,redlineHits:1,outcomeHint:'neutral',excerpt:'客户问 YU7 家庭空间与四驱差别时，口头答「都差不多，随便选个标准版就行」，未结合前备箱实车体验与冬季雨雪场景对比。',period:'近 30 天抽检',sourceNote:'外部语料分析（示例）· 直接接收外部语料分析服务输出的结果数据',isDemoSlot:true,disputed:false,disputeNote:'',disputeStatus:'',updatedAt:'2026-12-26'},
 {id:'CS-02',personIdx:0,kp:'KP-P01',sampleCount:16,mustHitRate:52,redlineHits:1,outcomeHint:'down',excerpt:'客户问续航时口头答「差不多都能跑八九百公里」，未先区分代际与 20 寸轮毂选装对 CLTC 标称值的影响。',period:'近 30 天抽检',sourceNote:'外部语料分析（示例）· 直接接收外部语料分析服务输出的结果数据',isDemoSlot:true,disputed:false,disputeNote:'',disputeStatus:'',updatedAt:'2026-12-26'},
 {id:'CS-03',personIdx:3,kp:'KP-S01',sampleCount:12,mustHitRate:84,redlineHits:0,outcomeHint:'down',excerpt:'客户对比竞品金融方案时已完整说明「以当期订单实时条款为准、不承诺叠加过期政策」，但仍因竞品限时贴息流失。',period:'近 30 天抽检',sourceNote:'外部语料分析（示例）· 直接接收外部语料分析服务输出的结果数据',isDemoSlot:true,disputed:false,disputeNote:'',disputeStatus:'',updatedAt:'2026-12-25'},
 {id:'CS-04',personIdx:1,kp:'KP-D01',sampleCount:18,mustHitRate:92,redlineHits:0,outcomeHint:'up',excerpt:'发现随车附件缺少一项后第一时间暂缓签收、逐项清点拍照留痕并同步客户预计补齐时间窗，全程无异议升级。',period:'近 30 天抽检',sourceNote:'外部语料分析（示例）· 直接接收外部语料分析服务输出的结果数据',isDemoSlot:true,disputed:false,disputeNote:'',disputeStatus:'',updatedAt:'2026-12-26'},
 {id:'CS-05',personIdx:2,kp:'KP-B01',sampleCount:11,mustHitRate:56,redlineHits:0,outcomeHint:'neutral',excerpt:'备件预计延误超 24 小时但仍答复客户「明天应该能到」，未提前在 DMS 更新 ETA 并联动服务顾问预警。',period:'近 30 天抽检',sourceNote:'外部语料分析（示例）· 直接接收外部语料分析服务输出的结果数据',isDemoSlot:true,disputed:false,disputeNote:'',disputeStatus:'',updatedAt:'2026-12-24'},
 {id:'CS-06',personIdx:7,kp:'KP-T01',sampleCount:15,mustHitRate:62,redlineHits:1,outcomeHint:'neutral',excerpt:'试驾前已口头核对驾照但未主动纠正客户「自动驾驶」简称，辅助驾驶边界说明略显简短。',period:'近 30 天抽检',sourceNote:'外部语料分析（示例）· 直接接收外部语料分析服务输出的结果数据',isDemoSlot:true,disputed:false,disputeNote:'',disputeStatus:'',updatedAt:'2026-12-26'}
]
function ensureCorpusSignals(d){
 if(!d||typeof d!=='object')return
 if(d._corpusSignalsSeeded){
  if(!Array.isArray(d.corpusSignals))d.corpusSignals=[]
  return
 }
 if(!Array.isArray(d.corpusSignals))d.corpusSignals=structuredClone(DEFAULT_CORPUS_SIGNALS)
 d._corpusSignalsSeeded=true
}
const CORPUS_V8_ENRICH={
 'CS-01':{
  validCount:14,invalidCount:2,riskDenom:10,tdObjN:4,tdFailN:1,slObjN:6,slSevN:1,
  corpusWindow:'近 9 天语料窗（示例）',perfWindow:'近 90 天业绩窗（示例）',
  competitors:[['极氪 7X',3],['特斯拉 Model Y',2]],
  concerns:[['后排空间',4],['冬季续航',3],['交付周期',1]],
  cases:{
   best:{date:'2026-12-24',carModel:'YU7 Pro',score:88,summary:'主动结合家庭周末出行场景展示前备箱储物，并清晰说明四驱与后驱适用路况差异。',topGap:'可进一步补充冬季能耗影响因素',nextAction:'保持场景化探需，沉淀为门店早会示例',clips:[{role:'客户',start:18500,end:26000,text:'周末经常带娃和露营，后备箱够不够用？'},{role:'顾问',start:26500,end:42000,text:'您可以先看下前备箱和放倒后的纯平空间，我们按您平时路况对比后驱和四驱更合适。'}]},
   worst:{date:'2026-12-22',carModel:'YU7 标准版',score:52,summary:'客户询问空间与四驱差异时回复过于笼统，未结合实车体验与雨雪场景对比。',topGap:'缺少场景化讲车与配置边界说明',nextAction:'优先完成 1 次 YU7 家庭空间情景陪练',clips:[{role:'客户',start:'45000',end:'52000',text:'标准版和四驱平时开起来差别大吗？'},{role:'顾问',start:'52500',end:'61000',text:'都差不多，随便选个标准版就行，日常代步完全够用。'}]}
  }
 },
 'CS-02':{
  validCount:16,invalidCount:1,riskDenom:8,tdObjN:4,tdFailN:1,slObjN:4,slSevN:0,
  corpusWindow:'近 9 天语料窗（示例）',perfWindow:'近 90 天业绩窗（示例）',
  competitors:[['特斯拉 Model 3',2]],
  concerns:[['CLTC 续航',5],['轮毂选装',3]],
  cases:{
   best:{date:'2026-12-25',carModel:'SU7 Pro',score:82,summary:'先确认客户是否选装 20 英寸轮毂，再按官方 CLTC 标称口径清晰拆分续航区间。',topGap:'收尾邀约试驾节奏偏慢',nextAction:'在报价收尾环节补充实测试驾邀约',clips:[{role:'顾问',start:12000,end:24000,text:'标称续航会随代际和轮毂尺寸变化，我先按您关注的 19 英寸标配口径说明。'}]},
   worst:{date:'2026-12-21',carModel:'SU7 Max',score:48,summary:'口头笼统承诺续航数值，未区分代际与选装轮毂对 CLTC 标称值的影响。',topGap:'未先核对代际与轮毂条件即报续航',nextAction:'强化合规话术并复核试驾前口径抽听',clips:[{role:'顾问',start:31000,end:39500,text:'差不多都能跑八九百公里，平时市区不用担心。'}]}
  }
 },
 'CS-04':{
  validCount:18,invalidCount:1,riskDenom:13,tdObjN:5,tdFailN:0,slObjN:8,slSevN:0,
  corpusWindow:'近 9 天语料窗（示例）',perfWindow:'近 90 天业绩窗（示例）',
  competitors:[['蔚来 ET5',1]],
  concerns:[['随车附件',3],['交车时间',2]],
  cases:{
   best:{date:'2026-12-26',carModel:'SU7 Pro',score:94,summary:'发现附件缺件立即暂缓签收、拍照留痕并给出明确补齐时间窗，全程无异议升级。',topGap:'无明显短板',nextAction:'建议提炼为交付异常处置标杆案例',clips:[{role:'交付专员',start:8000,end:19000,text:'清点发现随车充电枪暂缺，我已为您拍照登记并暂缓签收，预计 24 小时内补齐后同步您。'}]},
   worst:{date:'2026-12-20',carModel:'SU7 标准版',score:78,summary:'流程规范完整，但说明补件物流节点时语速略快，客户二次确认了一次。',topGap:'关键时间节点可复述确认',nextAction:'交付结尾增加一句复述确认',clips:[{role:'客户',start:65000,end:70000,text:'那我这边什么时候能收到确认短信？'}]}
  }
 },
 'CS-05':{
  validCount:5,invalidCount:6,riskDenom:2,tdObjN:2,tdFailN:1,slObjN:3,slSevN:1,
  corpusWindow:'近 9 天语料窗（示例）',perfWindow:'近 90 天业绩窗（示例）',
  competitors:[],
  concerns:[['备件 ETA',2],['维修周期',1]]
 },
 'CS-06':{
  validCount:15,invalidCount:1,riskDenom:14,tdObjN:8,tdFailN:1,slObjN:6,slSevN:0,
  corpusWindow:'近 9 天语料窗（示例）',perfWindow:'近 90 天业绩窗（示例）',
  competitors:[['理想 L7',2],['问界 M7',1]],
  concerns:[['辅助驾驶边界',4],['试驾路线',2]],
  cases:{
   best:{date:'2026-12-25',carModel:'SU7 Max',score:86,summary:'试驾前完整核对驾照并清晰说明辅助驾驶责任边界，全程提示接管条件。',topGap:'可增加高速路段体验对比',nextAction:'保持试驾前安全宣导完整度',clips:[{role:'试驾专员',start:5000,end:16500,text:'出发前先和您同步，这是辅助驾驶功能，行驶中仍需双手轻扶方向盘并随时准备接管。'}]},
   worst:{date:'2026-12-23',carModel:'YU7 Pro',score:61,summary:'客户简称「自动驾驶」时未及时纠正表述，安全边界说明偏简短。',topGap:'红线表述纠偏不及时',nextAction:'纳入本月试驾安全抽听复查',clips:[{role:'客户',start:22000,end:28000,text:'这段路是不是直接开自动驾驶就行？'},{role:'试驾专员',start:28500,end:34000,text:'对，打开之后跟着前车走基本没问题。'}]}
  }
 }
}
const CORPUS_V8_NOSTORE_DEMO={
 id:'CS-07',personIdx:5,kp:'KP-A01',sampleCount:10,mustHitRate:86,redlineHits:0,outcomeHint:'up',
 validCount:10,invalidCount:1,riskDenom:6,tdObjN:0,tdFailN:0,slObjN:6,slSevN:0,
 excerpt:'客户线上咨询 OTA 推送时间时，准确说明分批灰度机制与适用版本号，不承诺具体推送日期并约定 48 小时跟进回访。',
 period:'近 30 天抽检',corpusWindow:'近 9 天语料窗（示例）',perfWindow:'近 90 天业绩窗（示例）',
 competitors:[],concerns:[['OTA 推送',4],['远程控车',2]],
 sourceNote:'外部语料分析（示例）· 直接接收外部语料分析服务输出的结果数据',
 isDemoSlot:true,disputed:false,disputeNote:'',disputeStatus:'',updatedAt:'2026-12-26'
}
function ensureCorpusV8DemoData(d){
 if(!d||typeof d!=='object')return
 if(d._corpusV8Seeded)return
 if(Array.isArray(d.corpusSignals)&&d.corpusSignals.length>0){
  d.corpusSignals.forEach(s=>{
   const patch=CORPUS_V8_ENRICH[s.id]
   if(!patch)return
   Object.entries(patch).forEach(([k,v])=>{
    if(s[k]===undefined||s[k]===null)s[k]=structuredClone(v)
   })
  })
  if(!d.corpusSignals.some(s=>s.id===CORPUS_V8_NOSTORE_DEMO.id||(+s.personIdx===5&&s.kp==='KP-A01'))){
   d.corpusSignals.push(structuredClone(CORPUS_V8_NOSTORE_DEMO))
  }
 }
 d._corpusV8Seeded=true
}
const CORPUS_RICH_PROFILE_DEMO={
 0:{
  joinedDate:'2026-09-23',
  sampleStats:{testDrives:14,calls:16,validTotal:30,filteredInvalid:3,channelLabel:'有效电话'},
  bizRef:[
   {label:'试驾接待量',val:'24 场',sub:'近 90 天（示例）'},
   {label:'线索到店排程率',val:'38%',sub:'店均 42%'},
   {label:'试驾转化率参考',val:'16.7%',sub:'店均 19.5%'}
  ],
  dims:{
   d1:[
    {name:'前备箱与家庭空间场景展示',weight:'45%',score:5.4,ratio:'命中 7 / 13 场',deltaText:'较店均 -1.8 分',advice:'接待家庭客户时先引导体验前备箱与二排放倒纯平空间。',note:'近 9 天语料窗平滑（示例）'},
    {name:'核心卖点与竞品差异化表达',weight:'55%',score:6.2,ratio:'命中 9 / 14 场',deltaText:'较店均 -1.1 分',advice:'用具体用车路况对比后驱/四驱，避免口头笼统概括。',note:'有效试驾与电话合并口径'}
   ],
   d2:[
    {name:'家庭出行与充电条件探需',weight:'50%',score:6.8,ratio:'完成 10 / 15 场',deltaText:'较店均 -0.4 分',advice:'开场 3 分钟内补问通勤半径与家充安装条件。',note:'近 9 天语料窗（示例）'},
    {name:'预算与换购决策节奏确认',weight:'50%',score:6.0,ratio:'完成 9 / 15 场',deltaText:'较店均 -1.2 分',advice:'结合置换补贴节点引导客户明确决策时间窗。',note:'低样本字段已做贝叶斯平滑'}
   ],
   d3:[
    {name:'CLTC 续航口径与轮毂说明',weight:'55%',score:4.8,ratio:'命中 7 / 16 通',deltaText:'较店均 -2.5 分',advice:'先核对代际与轮毂尺寸再报 CLTC 标称值，杜绝笼统估算。',note:'红线相关项 · 重点复核'},
    {name:'竞品对比与贴息政策异议化解',weight:'45%',score:6.3,ratio:'命中 8 / 13 场',deltaText:'较店均 -0.9 分',advice:'引用官方配置表客观回应，不贬损竞品或口头承诺过期权益。',note:'近 9 天语料窗（示例）'}
   ],
   d4:[
    {name:'试驾邀约与日程锁单',weight:'50%',score:8.1,ratio:'完成 13 / 16 通',deltaText:'较店均 +0.8 分',advice:'保持二选一时间邀约习惯，提升周末档期转化。',note:'近 9 天语料窗（示例）'},
    {name:'试驾后 24h 跟进闭环',weight:'50%',score:7.7,ratio:'完成 11 / 14 场',deltaText:'较店均 +0.4 分',advice:'跟进消息附带客户关注点对应的实拍配置卡。',note:'近 90 天关联窗口（示例）'}
   ],
   d5:[
    {name:'辅助驾驶边界与安全宣导',weight:'50%',score:7.6,ratio:'命中 10 / 13 场',deltaText:'较店均 -0.3 分',advice:'客户简称「自动驾驶」时须当场纠正并说明接管责任。',note:'独立合规副轨同步抽检'},
    {name:'金融政策实时条款说明',weight:'50%',score:9.0,ratio:'命中 14 / 15 场',deltaText:'较店均 +0.7 分',advice:'继续保持「以当期订单实时条款为准」的标准收口。',note:'近 9 天语料窗（示例）'}
   ]
  }
 },
 1:{
  joinedDate:'2026-05-31',
  sampleStats:{testDrives:6,calls:18,validTotal:24,filteredInvalid:1,channelLabel:'有效电话'},
  bizRef:[
   {label:'交付接待量',val:'32 台',sub:'近 90 天（示例）'},
   {label:'一次清点零投诉率',val:'96.9%',sub:'店均 91.0%'},
   {label:'客户满意度参考',val:'4.9 / 5',sub:'店均 4.6'}
  ],
  dims:{
   d1:[
    {name:'交车前核心功能实车讲解',weight:'55%',score:8.4,ratio:'命中 15 / 18 台',deltaText:'较店均 +0.9 分',advice:'可提炼为新人交付讲解早会示例卡片。',note:'近 9 天语料窗（示例）'},
    {name:'车机与手机生态互联演示',weight:'45%',score:8.0,ratio:'命中 14 / 18 台',deltaText:'较店均 +0.6 分',advice:'补充冬季远程备车预设步骤演示。',note:'有效交付录音样本'}
   ],
   d2:[
    {name:'交付期望与上牌节点确认',weight:'50%',score:7.9,ratio:'完成 14 / 18 台',deltaText:'较店均 +0.5 分',advice:'继续前置核对保险生效时间与临牌周期。',note:'近 9 天语料窗（示例）'},
    {name:'家庭成员用车偏好收集',weight:'50%',score:7.7,ratio:'完成 13 / 17 台',deltaText:'较店均 +0.3 分',advice:'副驾座椅与儿童锁提醒可形成标准清单。',note:'低样本字段已平滑'}
   ],
   d3:[
    {name:'缺件与异常暂缓签收处置',weight:'60%',score:9.2,ratio:'命中 17 / 18 台',deltaText:'较店均 +1.7 分',advice:'标杆动作：拍照留痕并给出 24h 补齐时间窗。',note:'零异议升级记录'},
    {name:'物流与补件时效沟通',weight:'40%',score:7.2,ratio:'命中 12 / 16 台',deltaText:'较店均 +0.2 分',advice:'放慢语速并增加一句关键节点复述确认。',note:'近 9 天语料窗（示例）'}
   ],
   d4:[
    {name:'交付后 48h 用车回访',weight:'55%',score:9.3,ratio:'完成 17 / 18 台',deltaText:'较店均 +1.4 分',advice:'保持回访话术与快速工单分流效率。',note:'近 90 天关联窗口（示例）'},
    {name:'老带新与转介绍自然引导',weight:'45%',score:9.0,ratio:'完成 15 / 17 台',deltaText:'较店均 +1.2 分',advice:'无明显短板，可参与跨店经验分享。',note:'近 9 天语料窗（示例）'}
   ],
   d5:[
    {name:'附件清点与签收单留痕',weight:'50%',score:9.4,ratio:'命中 18 / 18 台',deltaText:'较店均 +1.1 分',advice:'全店零遗漏标杆，建议固化为 SOP 模板。',note:'独立合规副轨绿灯'},
    {name:'交车安全边界口播提醒',weight:'50%',score:8.8,ratio:'命中 16 / 18 台',deltaText:'较店均 +0.5 分',advice:'保持出发前辅助驾驶边界标准宣导。',note:'近 9 天语料窗（示例）'}
   ]
  }
 },
 5:{
  joinedDate:'2026-07-30',
  isNoStore:true,
  sampleStats:{testDrives:0,calls:42,validTotal:42,filteredInvalid:2,channelLabel:'在线会话'},
  bizRef:[
   {label:'会话接待量',val:'186 通',sub:'近 90 天（示例）'},
   {label:'一次解决率',val:'89.2%',sub:'同岗均值 84.5%'},
   {label:'满意度参考',val:'4.8 / 5',sub:'同岗均值 4.5'}
  ],
  dims:{
   d1:[
    {name:'开场响应与问题快速复述',weight:'50%',score:8.1,ratio:'命中 36 / 42 通',deltaText:'较同岗 +0.6 分',advice:'保持 30 秒内首响并复述核心诉求。',note:'线上会话口径（无门店）'},
    {name:'产品政策与版本口径准确',weight:'50%',score:7.9,ratio:'命中 35 / 42 通',deltaText:'较同岗 +0.5 分',advice:'涉及 OTA 推送时间继续按分批灰度机制说明。',note:'近 9 天语料窗（示例）'}
   ],
   d2:[
    {name:'故障/咨询场景需求澄清',weight:'55%',score:8.3,ratio:'完成 37 / 42 通',deltaText:'较同岗 +0.8 分',advice:'前置确认车机版本号与发生频次，减少往返追问。',note:'线上会话口径（示例）'},
    {name:'情绪识别与安抚共情',weight:'45%',score:7.8,ratio:'完成 33 / 42 通',deltaText:'较同岗 +0.3 分',advice:'对重复咨询客户增加进度透明同步。',note:'线上会话质检'}
   ],
   d3:[
    {name:'OTA 灰度与升级异议化解',weight:'55%',score:8.6,ratio:'命中 38 / 42 通',deltaText:'较同岗 +1.1 分',advice:'不承诺具体推送日期，标杆口径可推广全组。',note:'近 9 天语料窗（示例）'},
    {name:'售后权益与保修政策解答',weight:'45%',score:8.1,ratio:'命中 34 / 42 通',deltaText:'较同岗 +0.6 分',advice:'引用官方权益细则链接辅助客户理解。',note:'低样本字段已平滑'}
   ],
   d4:[
    {name:'跨部门工单一次闭环',weight:'55%',score:7.6,ratio:'完成 32 / 42 通',deltaText:'较同岗 +0.2 分',advice:'复杂件升级时同步明确预计回电时间窗。',note:'近 90 天关联窗口（示例）'},
    {name:'48h 主动跟进与回访',weight:'45%',score:7.4,ratio:'完成 31 / 42 通',deltaText:'较同岗 +0.1 分',advice:'可利用快捷话术模板缩短收尾耗时。',note:'线上会话口径（示例）'}
   ],
   d5:[
    {name:'隐私脱敏与信息核验合规',weight:'50%',score:8.9,ratio:'命中 40 / 42 通',deltaText:'较同岗 +0.7 分',advice:'继续保持核验手机号后四位再查询工单。',note:'独立合规副轨绿灯'},
    {name:'红线口径与服务承诺规范',weight:'50%',score:8.5,ratio:'命中 39 / 42 通',deltaText:'较同岗 +0.5 分',advice:'无明显合规风险，保持季度抽听绿灯。',note:'线上会话口径（示例）'}
   ]
  }
 },
 7:{
  joinedDate:'2026-10-26',
  sampleStats:{testDrives:18,calls:9,validTotal:27,filteredInvalid:1,channelLabel:'有效电话'},
  bizRef:[
   {label:'试驾接待量',val:'38 场',sub:'近 90 天（示例）'},
   {label:'线索到店排程率',val:'46%',sub:'店均 42%'},
   {label:'试驾转化率参考',val:'21.0%',sub:'店均 19.5%'}
  ],
  dims:{
   d1:[
    {name:'路线亮点与动态体验讲解',weight:'50%',score:7.8,ratio:'命中 14 / 18 场',deltaText:'较店均 +0.5 分',advice:'可增加高速路段隔音与能耗体验对比。',note:'近 9 天语料窗（示例）'},
    {name:'底盘与电耗差异化表达',weight:'50%',score:7.4,ratio:'命中 13 / 18 场',deltaText:'较店均 +0.1 分',advice:'结合客户日常路况推荐对应驾驶模式。',note:'有效试驾样本'}
   ],
   d2:[
    {name:'驾乘偏好与同行需求确认',weight:'50%',score:7.6,ratio:'完成 14 / 18 场',deltaText:'较店均 +0.3 分',advice:'提前确认是否有同行家人需体验后排。',note:'近 9 天语料窗（示例）'},
    {name:'竞品试驾经历探询',weight:'50%',score:7.2,ratio:'完成 12 / 18 场',deltaText:'较店均 +0.0 分',advice:'试驾前了解客户对比车型便于重点展示。',note:'近 9 天语料窗（示例）'}
   ],
   d3:[
    {name:'操控与悬架顾虑解答',weight:'50%',score:7.5,ratio:'命中 13 / 18 场',deltaText:'较店均 +0.2 分',advice:'遇到减速带场景可主动切换模式对比体感。',note:'有效试驾样本'},
    {name:'辅助驾驶能力边界澄清',weight:'50%',score:6.1,ratio:'命中 10 / 18 场',deltaText:'较店均 -1.4 分',advice:'客户简称「自动驾驶」时必须第一时间纠偏说明。',note:'红线关注项 · 需抽听复查'}
   ],
   d4:[
    {name:'试驾后即刻衔接顾问复盘',weight:'55%',score:8.4,ratio:'完成 16 / 18 场',deltaText:'较店均 +1.1 分',advice:'保持交接时 3 句话总结客户核心关注点。',note:'近 9 天语料窗（示例）'},
    {name:'二次深度试驾邀约',weight:'45%',score:7.9,ratio:'完成 14 / 18 场',deltaText:'较店均 +0.6 分',advice:'对未当场定车客户留存高速试驾预约入口。',note:'近 90 天关联窗口（示例）'}
   ],
   d5:[
    {name:'驾照核对与试驾协议签署',weight:'50%',score:8.6,ratio:'命中 18 / 18 场',deltaText:'较店均 +0.4 分',advice:'出发前核对规范完整，零遗漏。',note:'合规基础达标'},
    {name:'辅助驾驶安全宣导完整性',weight:'50%',score:5.8,ratio:'命中 10 / 18 场',deltaText:'较店均 -2.1 分',advice:'强化双手轻扶方向盘与接管条件的必说提醒。',note:'独立合规副轨重点抽听'}
   ]
  }
 },
 6:{
  joinedDate:'2025-11-02',
  sampleStats:{testDrives:12,calls:22,validTotal:34,filteredInvalid:0,channelLabel:'有效电话'},
  bizRef:[
   {label:'带教场次',val:'19 场',sub:'近 90 天（示例）'},
   {label:'门店排程率',val:'45%',sub:'区域均值 40%'},
   {label:'试驾转化率参考',val:'24.2%',sub:'区域均值 19.8%'}
  ],
  dims:{
   d1:[{name:'全车系场景化讲车示范',weight:'50%',score:8.9,ratio:'命中 11 / 12 场',deltaText:'较店均 +1.6 分',advice:'继续作为门店早会与陪练标杆。',note:'近 9 天语料窗（示例）'},{name:'竞品对比客观表达',weight:'50%',score:8.7,ratio:'命中 20 / 22 通',deltaText:'较店均 +1.4 分',advice:'无明显短板，可沉淀为讲师教案。',note:'有效电话与试驾合并'}],
   d2:[{name:'多维家庭与商务探需',weight:'50%',score:8.6,ratio:'完成 20 / 22 通',deltaText:'较店均 +1.2 分',advice:'保持分层追问节奏。',note:'近 9 天语料窗（示例）'},{name:'预算与决策链确认',weight:'50%',score:8.5,ratio:'完成 19 / 22 通',deltaText:'较店均 +1.1 分',advice:'可向新人示范如何温和确认家庭决策人。',note:'近 9 天语料窗（示例）'}],
   d3:[{name:'续航与能耗异议化解',weight:'50%',score:8.4,ratio:'命中 19 / 22 通',deltaText:'较店均 +1.2 分',advice:'数据口径严谨清晰。',note:'近 9 天语料窗（示例）'},{name:'价格与金融政策说明',weight:'50%',score:8.6,ratio:'命中 20 / 22 通',deltaText:'较店均 +1.3 分',advice:'零过期承诺记录。',note:'近 9 天语料窗（示例）'}],
   d4:[{name:'试驾锁单与跟进管理',weight:'50%',score:9.1,ratio:'完成 21 / 22 通',deltaText:'较店均 +1.4 分',advice:'保持闭环推进力度。',note:'近 90 天关联窗口（示例）'},{name:'高意向线索复盘指导',weight:'50%',score:8.9,ratio:'完成 18 / 20 场',deltaText:'较店均 +1.2 分',advice:'带动全店跟进率稳步提升。',note:'管理复盘口径'}],
   d5:[{name:'红线话术巡检把关',weight:'50%',score:9.5,ratio:'命中 34 / 34 场',deltaText:'较店均 +1.4 分',advice:'独立合规副轨全优绿灯。',note:'近 9 天语料窗（示例）'},{name:'试驾与交付流程合规',weight:'50%',score:9.3,ratio:'命中 12 / 12 场',deltaText:'较店均 +1.1 分',advice:'建议负责本月全店合规抽听校准。',note:'近 9 天语料窗（示例）'}]
  }
 }
}
const CORPUS_V8_NOSTORE_CASES={
 best:{date:'2026-12-26',carModel:'YU7 OTA',score:91,summary:'准确解释分批灰度推送机制与适用版本号，不承诺具体推送日期并约定 48h 跟进回访。',topGap:'无明显短板',nextAction:'建议沉淀为线上客服标准口径示例',clips:[{role:'客户',start:10000,end:18000,text:'我的车怎么还没收到新版本 OTA，明天能推吗？'},{role:'顾问',start:18500,end:32000,text:'新版本采用分批灰度推送，暂时无法承诺具体到账日期；我先帮您核验当前版本号，48 小时内主动回访进度。'}]},
 worst:{date:'2026-12-21',carModel:'SU7 车机',score:76,summary:'口径正确无红线风险，但未在结尾复述回访时间窗与工单编号。',topGap:'收尾确认信息可更完整',nextAction:'结尾增加工单号与预计回电时间复述',clips:[{role:'客户',start:40000,end:46500,text:'好的，那我怎么查这个反馈进度？'},{role:'顾问',start:47000,end:53000,text:'后续我们同事会联系您的，请留意来电。'}]}
}
function ensureCorpusRichProfiles(d){
 if(!d||typeof d!=='object')return
 if(d._corpusRichProfileSeeded)return
 if(!d.corpusRichProfiles||typeof d.corpusRichProfiles!=='object')d.corpusRichProfiles={}
 Object.entries(CORPUS_RICH_PROFILE_DEMO).forEach(([idx,prof])=>{
  // 严格保护方舟(9)零假分契约
  if(+idx===9)return
  if(!d.corpusRichProfiles[idx])d.corpusRichProfiles[idx]=structuredClone(prof)
 })
 if(Array.isArray(d.corpusSignals)){
  const cs7=d.corpusSignals.find(s=>s.id==='CS-07'||(+s.personIdx===5&&s.kp==='KP-A01'))
  if(cs7&&!cs7.cases)cs7.cases=structuredClone(CORPUS_V8_NOSTORE_CASES)
 }
 d._corpusRichProfileSeeded=true
}
function migrateModelPhase1(d){
 if(!d||typeof d!=='object'||d._modelPhase1Migrated)return d
 if(Array.isArray(d.vehicleTemplates)){
  d.vehicleTemplates.forEach(t=>{
   ;(t?.trimColumns||[]).forEach(c=>{
    if(c&&!c.scope)c.scope=fieldScopeOf({...c,scope:undefined},'trim')
   })
   ;(t?.modules||[]).forEach(m=>{
    ;(m.fields||[]).forEach(f=>{
     if(!f||f.scope)return
     const trimKey=['platform','battery','chassis','adas'].includes(f.key)
     f.scope=trimKey?'trim':fieldScopeOf(f,'series')
    })
   })
  })
 }
 if(Array.isArray(d.vehicleFieldTemplates)){
  const addFieldIfMissing=(grp,fd)=>{
   if(!grp||!fd)return
   if(!Array.isArray(grp.fields))grp.fields=[]
   if(!grp.fields.some(x=>x&&x.key===fd.key))grp.fields.push(structuredClone(fd))
  }
  d.vehicleFieldTemplates.forEach(g=>{
   const def=DEFAULT_VEHICLE_FIELD_TEMPLATES.find(x=>x.id===g?.id)
   if(!def)return
   if(!g.desc)g.desc=def.desc
   ;(g.fields||[]).forEach(f=>{
    if(!f||f.scope)return
    f.scope=fieldScopeOf(f,TRIM_SCOPE_FIELD_KEYS.includes(f.key)?'trim':'series')
   })
   ;(def.fields||[]).forEach(fd=>addFieldIfMissing(g,fd))
  })
 }
 if(Array.isArray(d.commodityCatalog)){
  d.commodityCatalog.forEach(spu=>{
   if(spu?.name==='第一代 SU7'&&spu.priceRange==='已停售（保有维护）')spu.priceRange=''
   ;(spu?.trims||[]).forEach(t=>{
    if(t.pureElecCltc&&!t.cltc)t.cltc=t.pureElecCltc
    if(t.fuelConsumption&&!t.fuelCons)t.fuelCons=t.fuelConsumption
    if(t.cltcRange&&!t.cltc)t.cltc=t.cltcRange
    delete t.pureElecCltc
    delete t.fuelConsumption
    delete t.cltcRange
    if(t.voltage==='400V / 准高压平台')t.voltage='400V 准高压平台'
    if(t.adas==='高阶智驾硬件 + 激光雷达全系标配')t.adas='高阶智驾硬件 + 激光雷达'
   })
  })
 }
 if(Array.isArray(d.vehicles)){
  d.vehicles.forEach(v=>{
   if(!v||typeof v!=='object')return
   ensureVehicleLayerFields(v)
   normalizeL1OverrideKeys(v)
   const spu=DEFAULT_COMMODITY_CATALOG.find(s=>s.name===v.name)
   ;(v.trims||[]).forEach(t=>{
    if(!t||typeof t!=='object')return
    if(t.voltage==='400V / 准高压平台')t.voltage='400V 准高压平台'
    if(t.adas==='高阶智驾硬件 + 激光雷达全系标配')t.adas='高阶智驾硬件 + 激光雷达'
    if(t.pureElecCltc&&!t.cltc)t.cltc=t.pureElecCltc
    if(t.fuelConsumption&&!t.fuelCons)t.fuelCons=t.fuelConsumption
    if(t.cltcRange&&!t.cltc)t.cltc=t.cltcRange
    delete t.pureElecCltc
    delete t.fuelConsumption
    delete t.cltcRange
    if(spu){
     const ct=(spu.trims||[]).find(x=>(x.trim||x.name)===(t.trim||t.name))
     if(ct){
      if(isPlaceholderFieldValue(t.price)&&!isPlaceholderFieldValue(ct.price))t.price=ct.price
      ;['trimStatus','fast_charge_10_80','cold_range_retention','seatVent','seatMaterial'].forEach(k=>{
       if(!String(t[k]??'').trim()&&ct[k]!==undefined)t[k]=ct[k]
      })
      if(!String(t.trimStatus??t.status??'').trim())t.trimStatus=spu.catalogStatus||'在售'
     }
    }
   })
   if(v.name==='第一代 SU7'&&v.priceRange==='已停售（保有维护）')v.priceRange=''
   const tfv=v.tplFieldValues||(v.tplFieldValues={})
   if(tfv.trunk_vol&&!tfv.trunk_vol_std&&!tfv.trunk_vol_folded){
    const old=tfv.trunk_vol,raw=String(old?.value??'').trim()
    const m=raw.match(/^([\d,.]+)\s*\/\s*([\d,.]+)$/)
    if(m){
     tfv.trunk_vol_std={...old,value:m[1],unit:old.unit||'L',caliber:'常规状态',scope:'series'}
     tfv.trunk_vol_folded={...old,value:m[2],unit:old.unit||'L',caliber:'放倒状态',scope:'series'}
     delete tfv.trunk_vol
    }
   }
   if(tfv.comfort_opts&&!tfv.comfort_zero_gravity&&!tfv.comfort_fridge){
    const raw=String(tfv.comfort_opts.value||'')
    if(raw.includes('/')){
     const names=raw.replace(/（[^）]*）/g,'').split('/').map(s=>s.trim()).filter(Boolean)
     if(names.length===2){
      tfv.comfort_zero_gravity={...tfv.comfort_opts,value:'选配',caliber:'选配',scope:'trim'}
      tfv.comfort_fridge={...tfv.comfort_opts,value:'选配',caliber:'选配',scope:'trim'}
      delete tfv.comfort_opts
     }
    }
   }
   if(v.name==='新一代 SU7'){
    const hv=tfv.hv_platform
    if(hv&&String(hv.value||'').includes('（Max）')){hv.value='400V 准高压平台';hv.scope='trim'}
    const fc=tfv.fast_charge_10_80
    if(fc&&String(fc.value).trim()==='15'&&fc.updatedAt==='2026-12-12'&&fc.source==='manual'){fc.value='25 分钟';fc.unit=fc.unit||'分钟'}
    const cold=tfv.cold_range_retention
    if(cold&&String(cold.value).trim()==='71')cold.value='71%'
    ;(v.customFields||[]).forEach(cf=>{
     if(cf.label==='座椅通风按摩'&&cf.value==='前排标配 / 后排选配'){cf.value='前排标配';cf.caliber='前排配置'}
    })
   }else if(v.name==='SU7 Ultra'){
    const hv=tfv.hv_platform
    if(hv&&String(hv.value||'')==='800V 高功率碳化硅平台')hv.value='800V 碳化硅高压平台'
    const fc=tfv.fast_charge_10_80
    if(fc&&String(fc.value).trim()==='11')fc.value='11 分钟'
    const cold=tfv.cold_range_retention
    if(cold&&String(cold.value).trim()==='69')cold.value='69%'
    const ab=tfv.aero_brake
    if(ab&&String(ab.value||'').includes('碳陶瓷制动盘 /')){ab.value='标配';ab.caliber='碳陶瓷制动盘'}
    if(!tfv.aero_wing&&ab){
     tfv.aero_wing={value:'选装',unit:'',caliber:'标配/选装',visibility:ab.visibility||'public',ttlDays:ab.ttlDays||180,source:ab.source||'manual',updatedAt:ab.updatedAt||today(),scope:'trim'}
    }
    ;(v.customFields||[]).forEach(cf=>{
     if(cf.label==='座椅通风按摩'&&String(cf.value||'').includes('Alcantara')){cf.value='标配';cf.caliber='功能配置'}
    })
   }else if(v.name==='YU7'){
    const fc=tfv.fast_charge_10_80
    if(fc&&String(fc.value).trim()==='16')fc.value='16 分钟'
   }else if(v.name==='大型增程 SUV（示范）'){
    const ev=tfv.ev_range_cltc
    if(ev&&String(ev.value).trim()==='320')ev.value='320 km（纯电）'
    const df=tfv.deficit_fuel
    if(df&&String(df.value).trim()==='5.8'){df.value='5.9 L/100km（WLTC 亏电）';df.caliber='WLTC 亏电'}
   }
   if(spu){
    if(!String(v.anchorTrim||'').trim()||!isAnchorTrimValid(v))v.anchorTrim=normalizeAnchorTrim(v)
   }
  })
 }
 d._modelPhase1Migrated=true
 return d
}

// Item 41 Phase 2：竞品版型子表 + 门店/KP/项目主数据单源收敛（幂等、不复活、不覆盖用户手工值）
const TICKET_STORE_ALIASES={'上海静安店':'上海静安体验店','成都太古里店':'成都太古里体验店','杭州滨江店':'杭州滨江交付中心'}
const LECTURER_STORE_ALIASES={
 '深圳南山万象店':{store:'上海静安体验店',region:'华东'},
 '武汉江汉路体验店':{store:'上海浦东服务中心',region:'华东'},
 '西安经开体验店':{store:'华东技术支持中心',region:'华东'}
}
function migrateModelPhase2(d){
 if(!d||typeof d!=='object'||d._modelPhase2Migrated)return d
 if(Array.isArray(d.competitors)){
  d.competitors.forEach(c=>{
   if(!c||typeof c!=='object')return
   const def=DEFAULT_COMPETITORS.find(x=>x.id===c.id)
   // 仅对旧工作区缺失 trims 字段的既有竞品补齐默认版型；不复活已删除竞品，不覆写已有/用户已删版型
   if(!Array.isArray(c.trims)&&def&&Array.isArray(def.trims))c.trims=structuredClone(def.trims)
   if(Array.isArray(c.trims)&&c.trims.length){
    if(!c.trims.some(t=>t&&t.trim===c.anchorTrim)){
     const defAnchor=def?.anchorTrim||''
     if(def&&c.trims.some(t=>t&&t.trim===defAnchor))c.anchorTrim=defAnchor
     else c.anchorTrim=String(c.trims[0]?.trim||'')
    }
    // 仅清理已知旧种子脏值，绝不覆盖运营手工修改过的值
    const dirtyByComp={
     'CMP-01':{adas:['基础 AP（可选装）']},
     'CMP-02':{adas:['高阶智驾可选装/标配按版型']},
     'CMP-03':{adas:['基础 AP（可选装）']},
     'CMP-04':{adas:['高阶智驾（分版型）'],cltc:['纯电 200-240km / 综合 1200km+']}
    }[c.id]||{}
    if(c.specs&&def?.specs){
     Object.entries(dirtyByComp).forEach(([k,olds])=>{
      if(olds.includes(String(c.specs[k]||'').trim())&&def.specs[k])c.specs[k]=def.specs[k]
     })
    }
    if(c.stdFields){
     if(dirtyByComp.adas&&dirtyByComp.adas.includes(String(c.stdFields.adas?.value||'').trim()))c.stdFields.adas.value=c.specs.adas||''
     if(dirtyByComp.cltc&&dirtyByComp.cltc.includes(String(c.stdFields.cltc?.value||'').trim()))c.stdFields.cltc.value=c.specs.cltc||''
    }
    if(String(c.trim||'').trim()==='Pro 五座/六座 / Ultra 智驾版')c.trim='Pro 五座版 / Ultra 智驾版'
   }
   ensureCompetitorSchema(c)
  })
 }
 if(Array.isArray(d.tickets)){
  d.tickets.forEach(t=>{
   const by=String(t?.by||'')
   const hit=Object.keys(TICKET_STORE_ALIASES).find(old=>by.startsWith(old+' · '))
   if(hit)t.by=TICKET_STORE_ALIASES[hit]+by.slice(hit.length)
  })
 }
 if(Array.isArray(d.lecturers)){
  d.lecturers.forEach(l=>{
   const alias=l&&LECTURER_STORE_ALIASES[l.store]
   if(alias){
    l.store=alias.store
    if(alias.region)l.region=alias.region
   }
  })
 }
 if(Array.isArray(d.trainingSchedules)){
  d.trainingSchedules.forEach(s=>{
   const oldStore=String(s?.store||'')
   if(oldStore==='深圳南山万象店'){s.store='上海静安体验店';s.region='华东';if(String(s.title||'').includes('（华南）'))s.title=String(s.title).replace('（华南）','（华东）')}
   else if(oldStore==='武汉江汉路体验店'){s.store='上海浦东服务中心';s.region='华东'}
  })
 }
 if(Array.isArray(d.projects)){
  d.projects.forEach(p=>{
   if(p?.id==='PRJ-12'&&/华东/.test(p.name||'')&&/华北/.test(p.name||'')&&Array.isArray(p.areas)&&p.areas.length===1&&p.areas[0]==='全国'){
    p.areas=['华东','华北']
   }
  })
 }
 if(Array.isArray(d.kps)){
  d.kps.forEach(k=>{
   if(!k||typeof k!=='object')return
   if(!Array.isArray(k.bizLines))k.bizLines=kpBizLinesOf(k)
  })
 }
 d._modelPhase2Migrated=true
 return d
}

function syncDictDefaults(d){
 d.dicts||=structuredClone(DEFAULT_DICTS)
 Object.entries(DEFAULT_DICTS).forEach(([k,v])=>{
  if(d.dicts[k]===undefined||d.dicts[k]===null)d.dicts[k]=structuredClone(v)
 })
 if(d.customTrainTypes){
  Object.entries(d.customTrainTypes).forEach(([name,def])=>{
   if(!d.dicts.typeDef[name])d.dicts.typeDef[name]=structuredClone(def)
   if(!d.dicts.trainTypes.includes(name))d.dicts.trainTypes.push(name)
  })
 }
 if(d.projectTemplates===undefined)d.projectTemplates=structuredClone(DEFAULT_PROJECT_TEMPLATES)
 if(!Array.isArray(d.searchEval)||!d.searchEval.length)d.searchEval=structuredClone(DEFAULT_SEARCH_EVAL)
 if(!Array.isArray(d.commodityCatalog)||!d.commodityCatalog.length)d.commodityCatalog=structuredClone(DEFAULT_COMMODITY_CATALOG)
 else{
  const seenSpu=new Set(d.commodityCatalog.map(x=>x.spuCode))
  DEFAULT_COMMODITY_CATALOG.forEach(item=>{if(!seenSpu.has(item.spuCode))d.commodityCatalog.push(structuredClone(item))})
 }
 if(!Array.isArray(d.viewLogs))d.viewLogs=[]
 ensureCompetitors(d)
 ensureDefaultStores(d)
 ensureXiaomiKpsCompat(d)
 ensureWorkspaceProvinces(d)
 seedItem23DemoData(d)
 ensureItem25DemoData(d)
 ensureCorpusSignals(d)
 ensureCorpusV8DemoData(d)
 ensureCorpusRichProfiles(d)
 migrateModelPhase1(d)
 migrateModelPhase2(d)
 migrateItem42R3Data(d)
 ensureVehicleL1Fields(d)
 if(!d._fieldScoresV8Compat){
  if(!d.fieldScores||typeof d.fieldScores!=='object')d.fieldScores={}
  Object.entries(DEFAULT_FIELD_SCORES).forEach(([k,obj])=>{
   if(+k===9)return
   if(!d.fieldScores[k]||!Object.keys(d.fieldScores[k]).length)d.fieldScores[k]=structuredClone(obj)
  })
  d._fieldScoresV8Compat=true
 }
}

function migrateItem42R3Data(d){
 if(!d||typeof d!=='object')return d
 ensureVehicleFieldTemplates(d)
 if(!d._item42R3Migrated){
  d._item42R3Migrated=true
  if(Array.isArray(d.vehicles)){
   d.vehicles.forEach(v=>{
    if(!v||typeof v!=='object')return
    ensureVehicleLayerFields(v)
    v.fieldScopeOverrides=v.fieldScopeOverrides&&typeof v.fieldScopeOverrides==='object'?v.fieldScopeOverrides:{}
    const tfv=v.tplFieldValues||{}
    // 清理旧后备厢合并僵尸键 trunk_vol（不丢用户值）
    if(tfv.trunk_vol){
     const old=tfv.trunk_vol,raw=String(old?.value??'').trim()
     const stdObj=tfv.trunk_vol_std,foldObj=tfv.trunk_vol_folded
     const stdEmpty=!stdObj||!String(stdObj.value??'').trim()
     const foldEmpty=!foldObj||!String(foldObj.value??'').trim()
     const m=raw.match(/^([\d,.]+)\s*\/\s*([\d,.]+)/)
     if(m){
      if(stdEmpty)tfv.trunk_vol_std={...(old||{}),value:m[1],unit:old?.unit||'L',caliber:'常规状态',scope:'series'}
      if(foldEmpty)tfv.trunk_vol_folded={...(old||{}),value:m[2],unit:old?.unit||'L',caliber:'放倒状态',scope:'series'}
     }else if(raw){
      if(stdEmpty)tfv.trunk_vol_std={...(old||{}),value:raw,unit:old?.unit||'L',caliber:'常规状态（含原备注）',scope:'series'}
      else if(foldEmpty)tfv.trunk_vol_folded={...(old||{}),value:raw,unit:old?.unit||'L',caliber:'放倒状态（含原备注）',scope:'series'}
     }
     delete tfv.trunk_vol
    }
    // 清理旧舒适选装合并键 comfort_opts
    if(tfv.comfort_opts){
     const old=tfv.comfort_opts,raw=String(old?.value??'').trim()
     if(raw){
      const parts=raw.replace(/（[^）]*）/g,'').split('/').map(s=>s.trim()).filter(Boolean)
      const zgPart=parts.find(x=>/重力/.test(x)),frPart=parts.find(x=>/冷暖|冰箱/.test(x))
      if(!tfv.comfort_zero_gravity||!String(tfv.comfort_zero_gravity.value??'').trim()){
       tfv.comfort_zero_gravity={...(old||{}),value:zgPart||parts[0]||raw,caliber:old?.caliber||'标配/选装',scope:'trim'}
      }
      if(!tfv.comfort_fridge||!String(tfv.comfort_fridge.value??'').trim()){
       tfv.comfort_fridge={...(old||{}),value:frPart||parts[1]||raw,caliber:old?.caliber||'标配/选装',scope:'trim'}
      }
     }
     delete tfv.comfort_opts
    }
    // 清理冗余别名键 canonical 化（自家 trims，不触碰竞品）
    ;(v.trims||[]).forEach(t=>{
     if(!t||typeof t!=='object')return
     ;[['hv_platform','voltage'],['seat_vent_massage','seatVent'],['seat_vent','seatVent'],['ev_range_cltc','cltc'],['pureElecCltc','cltc'],['deficit_fuel','fuelCons']].forEach(([oldK,newK])=>{
      if(t[oldK]!==undefined&&t[oldK]!==null&&String(t[oldK]).trim()!==''){
       if(!String(t[newK]??'').trim())t[newK]=t[oldK]
      }
      if(oldK!==newK&&oldK in t)delete t[oldK]
     })
    })
    // tplFieldValues 中与模板字段一致的 scope 同步（不覆盖已有非空 trim 值）
    Object.keys(tfv).forEach(k=>{
     const obj=tfv[k]
     if(!obj||typeof obj!=='object')return
     if(obj.scope!=='series'&&obj.scope!=='trim')obj.scope=fieldScopeOf({key:k},'trim')
    })
   })
  }
 }
 return d
}

function migrateWorkspace(d){
 if(!d||typeof d!=='object')return d
 if((d.schemaVersion||0)>=8){
  syncDictDefaults(d)
  d.vehicleTemplates||=structuredClone(DEFAULT_VEHICLE_TEMPLATES)
  d.vehicleTemplates.forEach(t=>{
   if(['tpl-bev','tpl-erev','tpl-ice'].includes(t?.id)){
    if(Array.isArray(t.requiredFields))t.requiredFields=t.requiredFields.filter(f=>f!=='delivery.pdi')
    if(Array.isArray(t.modules))t.modules=t.modules.filter(m=>m?.id!=='delivery')
   }
  })
  if(!Array.isArray(d.knowledgeTemplates)||!d.knowledgeTemplates.length)d.knowledgeTemplates=structuredClone(DEFAULT_KNOWLEDGE_TEMPLATES)
  if(!Array.isArray(d.taskRules)||!d.taskRules.length)d.taskRules=structuredClone(DEFAULT_TASK_RULES)
  else{
   const existingIds=new Set(d.taskRules.map(r=>r.id))
   DEFAULT_TASK_RULES.forEach(r=>{if(!existingIds.has(r.id))d.taskRules.push(structuredClone(r))})
  }
  d.changeEvents||=[]
  if(!Array.isArray(d.tasks)){
   if(Array.isArray(d.tasks?.services)&&!d.serviceLogs?.length)d.serviceLogs=[...d.tasks.services]
   d.tasks=[]
  }
  d.serviceLogs||=[]
  d.personWeakNotes||={}
  return d
 }
 const snapshot=JSON.stringify(d)
 const beforeCounts={
  docs:Array.isArray(d.docs)?d.docs.length:0,
  vehicles:Array.isArray(d.vehicles)?d.vehicles.length:0,
  kps:Array.isArray(d.kps)?d.kps.length:0,
  classes:Array.isArray(d.classes)?d.classes.length:0
 }
 const beforeKpIds=Array.isArray(d.kps)?d.kps.map(k=>k?.id).filter(Boolean):[]
 try{
  if(!embedded){
   try{localStorage.setItem(primaryKey+'.bak.v7',snapshot)}catch{}
  }
  const legacyServices=Array.isArray(d.tasks?.services)?[...d.tasks.services]:[]
  const existingLogs=Array.isArray(d.serviceLogs)?d.serviceLogs:[]
  d.serviceLogs=existingLogs.length?existingLogs:legacyServices
  d.tasks=Array.isArray(d.tasks)?d.tasks:[]
  syncDictDefaults(d)
  d.vehicleTemplates=Array.isArray(d.vehicleTemplates)&&d.vehicleTemplates.length?d.vehicleTemplates:structuredClone(DEFAULT_VEHICLE_TEMPLATES)
  d.knowledgeTemplates=Array.isArray(d.knowledgeTemplates)&&d.knowledgeTemplates.length?d.knowledgeTemplates:structuredClone(DEFAULT_KNOWLEDGE_TEMPLATES)
  if(!Array.isArray(d.taskRules)||!d.taskRules.length)d.taskRules=structuredClone(DEFAULT_TASK_RULES)
  else{
   const existingIds=new Set(d.taskRules.map(r=>r.id))
   DEFAULT_TASK_RULES.forEach(r=>{if(!existingIds.has(r.id))d.taskRules.push(structuredClone(r))})
  }
  d.changeEvents=Array.isArray(d.changeEvents)?d.changeEvents:[]
  d.personWeakNotes=d.personWeakNotes&&typeof d.personWeakNotes==='object'?d.personWeakNotes:{}
  if(Array.isArray(d.vehicles)){
   d.vehicles.forEach(v=>{
    const pt=normalizeLegacyPowertrain(v)
    v.powertrain=pt
    const tpl=d.vehicleTemplates.find(t=>t.powertrain===pt&&t.isDefault)||d.vehicleTemplates.find(t=>t.powertrain===pt)||d.vehicleTemplates[0]
    v.templateId=v.templateId||tpl?.id||'tpl-bev'
    v.templateVersion=v.templateVersion||tpl?.version||1
    v.fieldValues=v.fieldValues||{}
   })
  }
  const afterCounts={
   docs:Array.isArray(d.docs)?d.docs.length:0,
   vehicles:Array.isArray(d.vehicles)?d.vehicles.length:0,
   kps:Array.isArray(d.kps)?d.kps.length:0,
   classes:Array.isArray(d.classes)?d.classes.length:0
  }
  // R1：KP 允许迁移幂等补齐标准库（9→32），但绝不允许减少或丢失任何原有 KP ID
  const afterKpIdSet=new Set((Array.isArray(d.kps)?d.kps:[]).map(k=>k?.id).filter(Boolean))
  const kpLost=beforeKpIds.some(id=>!afterKpIdSet.has(id))
  if(afterCounts.docs!==beforeCounts.docs||afterCounts.vehicles!==beforeCounts.vehicles||afterCounts.kps<beforeCounts.kps||kpLost||afterCounts.classes!==beforeCounts.classes){
   throw new Error('migration count mismatch')
  }
  d.schemaVersion=8
  d._migratedFromV7=true
  return d
 }catch(err){
  console.error('v7->v8 migration failed, rolling back:',err)
  const restored=JSON.parse(snapshot)
  Object.keys(d).forEach(k=>delete d[k])
  Object.assign(d,restored)
  return d
 }
}

function hasV7Backup(){
 try{return !!localStorage.getItem(primaryKey+'.bak.v7')}catch{return false}
}
function restoreV7Backup(){
 if(!isHQ()){toast('仅总部运营可恢复备份');return false}
 let raw=''
 try{raw=localStorage.getItem(primaryKey+'.bak.v7')||''}catch{}
 if(!raw){toast('未检测到 v7 迁移前备份');return false}
 if(!confirm('确认恢复至 v7 迁移前数据？当前 v8 之后的新增变更将被覆盖。'))return false
 try{
  const old=JSON.parse(raw)
  db=migrateWorkspace(old)
  save()
  nav('home',{},true)
  toast('已从 v7 备份恢复并重新校验工作区')
  return true
 }catch{toast('备份数据解析失败，未覆盖当前工作区');return false}
}

function uuid(){
 if(globalThis.crypto&&typeof crypto.randomUUID==='function')return crypto.randomUUID()
 const bytes=new Uint8Array(16)
 if(globalThis.crypto&&typeof crypto.getRandomValues==='function')crypto.getRandomValues(bytes)
 else for(let i=0;i<16;i++)bytes[i]=Math.floor(Math.random()*256)
 bytes[6]=(bytes[6]&0x0f)|0x40;bytes[8]=(bytes[8]&0x3f)|0x80
 const h=[...bytes].map(b=>b.toString(16).padStart(2,'0')).join('')
 return h.slice(0,8)+'-'+h.slice(8,12)+'-'+h.slice(12,16)+'-'+h.slice(16,20)+'-'+h.slice(20)
}

const primaryKey='mi.auto.fusion.202612.v7',copyKey=primaryKey+'.from-v2',workspaceChoice=primaryKey+'.selected'
let key=primaryKey,hasPrimary=false
const embedded=window!==window.top && (window.name==='zq-preview'||window.name==='zq-split')
let storageAvailable=true
try{
 const probeKey=primaryKey+'.storage-probe'
 localStorage.setItem(probeKey,'1')
 localStorage.getItem(probeKey)
 localStorage.removeItem(probeKey)
}catch(err){
 storageAvailable=false
 if(err&&(err.name==='QuotaExceededError'||err.code===22)){
  try{localStorage.getItem(primaryKey);storageAvailable=true}catch{storageAvailable=false}
 }
}
let db,local=true,storageError=false,memoryOnly=!storageAvailable
if(memoryOnly)local=false
if(embedded){
 try{db=parent.getState()}catch{db=null}
 if(!db||!Array.isArray(db.docs))db=null
}else if(!memoryOnly){
 try{
  hasPrimary=localStorage.getItem(primaryKey)!==null
  if(localStorage.getItem(workspaceChoice)===copyKey)key=copyKey
  db=JSON.parse(localStorage.getItem(key))
  if((hasPrimary||key===copyKey)&&!db?.largeKB&&!Array.isArray(db?.docs))throw Error()
 }catch{local=false;storageError=true}
}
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
 if(memoryOnly){db.revision=(db.revision||0)+1;local=false;return false}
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
window.addEventListener('beforeunload',e=>{if(pendingSave||(typeof dirty!=='undefined'&&dirty)||(typeof pfDraft!=='undefined'&&pfDraft?._dirty)){e.preventDefault();e.returnValue=true}})
/* 旧工作区安全兼容：schemaVersion 8 早期存档 / v7 迁移可能没有种子浏览台账（viewLogs 缺失或被兜底为 []），
   会导致内容管理「阅读覆盖」把所有种子文档误判为 0/N 零浏览。仅对仍包含种子文档（101/102）且未做过兼容标记的工作区，
   按 person|docId|day 去重补齐缺失种子留痕；一次补齐后写入 viewLogsSeeded 标记，后续真实阅读与清零不再被覆盖。 */
function ensureSeedViewLogsCompat(d){
 if(!d||typeof d!=='object'||d.viewLogsSeeded)return false
 const docs=Array.isArray(d.docs)?d.docs:[]
 if(!docs.some(a=>+a?.id===101)||!docs.some(a=>+a?.id===102))return false
 const seed=buildSeedViewLogs(docs)
 const logs=Array.isArray(d.viewLogs)?d.viewLogs:(d.viewLogs=[])
 const keyOf=l=>`${+l.person}|${+l.docId}|${String(l.at||'').slice(0,10)}`
 const have=new Set(logs.map(keyOf))
 let max=logs.reduce((m,l)=>{const n=parseInt(String(l.id||'').replace(/^VL-/,''),10);return Number.isFinite(n)&&n>m?n:m},0)
 let added=0
 seed.forEach(l=>{
  const k=keyOf(l)
  if(have.has(k))return
  have.add(k);max++
  logs.push({...l,id:'VL-'+String(max).padStart(3,'0')})
  added++
 })
 d.viewLogsSeeded=true
 return added>0
}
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
 function ensureTroubleshootDocs(d){
  if(!d||!Array.isArray(d.docs))return false
  let added=0
  if(Array.isArray(d.knowledgeTemplates)&&!d.knowledgeTemplates.some(t=>t&&t.id==='troubleshoot')){
   const tsTpl=DEFAULT_KNOWLEDGE_TEMPLATES.find(t=>t.id==='troubleshoot')
   if(tsTpl){
    d.knowledgeTemplates.push(structuredClone({...tsTpl,status:'published'}))
    added++
   }
  }
  EXTRA_DOCS.filter(x=>x.id===144||x.id===145).forEach(docSeed=>{
   const existing=d.docs.find(a=>a.id===docSeed.id)
   if(!existing){
    d.docs.push(structuredClone(docSeed))
    added++
   }else if(!d._tsSeedV2&&String(existing.v||'1.0')==='1.0'&&!existing.hasUserModified){
    existing.troubleshoot=structuredClone(docSeed.troubleshoot)
    existing.answer=docSeed.answer
    existing.steps=structuredClone(docSeed.steps)
    added++
   }
  })
  if(!d._tsSeedV2){
   d._tsSeedV2=true
   added++
  }
  return added>0
 }
 migrateWorkspace(db);const logsBackfilled=ensureSeedViewLogsCompat(db);const tsDocsAdded=ensureTroubleshootDocs(db);if(db._migratedFromV7){delete db._migratedFromV7;save()}else if(logsBackfilled||tsDocsAdded)save();prepareAssets();if(typeof syncTrainingTasks==='function')syncTrainingTasks();callback()
}

const doc=id=>db.docs.find(a=>a.id==id),valid=a=>canRead(a)&&effective(a),live=()=>db.docs.filter(valid),byId=id=>db.review.find(a=>a.id==id)
// 通知显式接收人支持：opt 可传 {recipient: people索引, targetRole, targetRoles:[], targetStore, scMain}（同时兼容传单个 recipient 数字）
function recordNotice(text,id,page,opt=null){
 const o=(typeof opt==='number')?{recipient:opt}:(opt&&typeof opt==='object'?opt:{})
 const n={text,id,page,actor:whoAmI()}
 if(o.recipient!==undefined&&o.recipient!==null&&o.recipient!=='')n.recipient=+o.recipient
 if(o.targetRole)n.targetRole=o.targetRole
 if(Array.isArray(o.targetRoles)&&o.targetRoles.length)n.targetRoles=[...o.targetRoles]
 if(o.targetStore)n.targetStore=o.targetStore
 if(o.scMain)n.scMain=o.scMain
 db.notices.unshift(n)
 return n
}
function notify(text,id,page,opt=null){recordNotice(text,id,page,opt);save()}
const topics=['新一代 SU7 续航','20寸轮毂续航','10月免息','试驾安全红线']
const popular=['SU7 Pro 续航是多少？','新一代 SU7 选装 20寸轮毂续航还能按 902 说吗？','10月免息 3年0息还能用吗？','小米 YU7 和新一代 SU7 怎么选？','提车前需要准备哪些资料？','手机钥匙怎么激活？','OTA 没收到推送怎么办？','试驾前必须核验什么？','备件加急调拨超期怎么安抚？','辅助驾驶能说自动驾驶吗？']

const names={
 access:'可见范围',coach:'情景演练',learn:'我的学习',course:'场景训练',
 training:'门店日常带教',storeCoach:'门店辅导',home:'工作台',ai:'AI 搜问',lib:'知识中心',models:'车型库',fav:'我的收藏',
 manage:'知识库管理',review:'审核发布',vehAdmin:'车型与竞品',cmpEdit:'编辑竞品对标',cmpAiImport:'AI 导入竞品',vehTplMgr:'参数字段管理',catalogCfg:'目录与标签',ticket:'反馈与工单',stats:'学情与效果',plan:'方案说明',
 detail:'知识详情',edit:'编辑知识',compare:'车型对比',check:'模拟交付实操',trouble:'服务排查',
 zone:'业务专区',recent:'最近浏览',inbox:'消息中心',guide:'演示指南',search:'搜索结果',
 kp:'知识点与备料',kpAiGen:'智能出题工作台',projects:'学习项目',projectForm:'新建学习项目',signoff:'必签管理',mySignoff:'我的必签',
 trainHome:'培训总览',topics:'课题池',publish:'上架发布',kbConfig:'检索与配置',trainConfig:'培训配置',config:'全局设置',tasks:'任务中心',kbOps:'知识运营通晒'
}

// 顶部一级模块导航（工作台 / 知识管理 / 培训管理） + 左侧按模块分流（前后台彻底分离，L4 一线仅见工作台）
const TOP_MODULES=[
 {id:'workhub',label:'工作台',icon:'layout-dashboard',home:'home',
  groups:[
   {label:'查与比',items:['home','ai','lib','models','compare']},
   {label:'学与练',items:['coach','mySignoff','learn']},
   {label:'待办',items:['tasks']}
  ],
  items:[['home','layout-dashboard'],['ai','sparkles'],['lib','library-big'],['models','car-front'],['compare','git-compare-arrows'],['coach','messages-square'],['mySignoff','badge-check'],['learn','book-marked'],['tasks','clipboard-check']]},
 {id:'gov',label:'知识管理',icon:'shield-check',home:'manage',
  items:[['manage','files'],['review','circle-check-big'],['vehAdmin','car-front'],['catalogCfg','list-tree'],['signoff','badge-check'],['access','shield-check'],['ticket','inbox'],['kbConfig','settings-2']]},
 {id:'train',label:'培训管理',icon:'award',home:'trainHome',
  items:[['trainHome','compass'],['kp','network'],['projects','briefcase-business'],['storeCoach','building-2'],['stats','chart-no-axes-combined'],['trainConfig','settings-2']]}
]

function moduleOfPage(p){
 if(p==='config')return 'gov'
 const mapped=({zone:'lib',search:'lib',detail:'lib',fav:'lib',recent:'lib',check:'models',trouble:'lib',course:'learn',inbox:'home',guide:'home',plan:'home',edit:'manage',projectForm:'projects',topics:'trainHome',publish:'kp',kpAiGen:'kp',training:'storeCoach',cmpEdit:'vehAdmin',cmpAiImport:'vehAdmin',vehTplMgr:'vehAdmin',kbOps:'manage'})[p]||p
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
