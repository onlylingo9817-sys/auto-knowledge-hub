const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s))
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const norm=s=>String(s).toLowerCase().replace(/[\s，？、？！。?！：·-]/g,'')
const day=()=>{const d=new Date();return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')}
const today=()=>day()<'2026-12-13'?'2026-12-13':day()
const depts=['销售','交付','服务','总部'],teams=['产品营销部','交付运营部','服务支持部','总部运营部'],zones=['卖点话术 · 购车权益','交付流程 · 验车清单','用车指导 · 售后支持','运营规范 · 政策通知']
const models=['新一代 SU7','YU7','SU7 Ultra','第一代 SU7'],modelName=m=>m
const types={'产品手册':'book-open','流程 SOP':'list-checks','常见问题':'messages-square','政策通知':'megaphone','销售话术':'message-square-text','服务指引':'wrench'}
const palette=['blue','teal','purple','orange','blue','orange']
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
function initial(){
 const docs=seeds.map(([id,d,type,title,m,v,hits,tags,answer,steps,say,ref,end='',area='全国'],i)=>({id,d,type,title,m,v,hits,tags,answer,steps:steps.split('|'),say,ref,end,area,date:new Date(Date.UTC(2026,11,14-i)).toISOString().slice(0,10),owner:teams[d],past:[]}))
 const first=docs[0];first.past.push({...first,v:'2.0',past:[],date:'2026-11-12',answer:'新一代 SU7 提供标准、Pro、Max 三个版本，需核对轮胎。',note:'初版产品定位'})
 const review=[{...docs[5],v:'2.4',status:'待审核',note:'补充开通前的账号核对要求',answer:'由车主本人核实车辆所属账号，确认手机型号、系统版本和钥匙类型，再按对应版本的小米汽车 App 提示完成授权。员工不代收验证码。',date:'2026-12-13'},{...docs[7],v:'1.4',status:'待审核',note:'增加室外停车场景',answer:'询问日常里程、是否露天停放和补能条件，再解释低温影响。不能承诺固定里程。',date:'2026-12-12'},{...docs[13],v:'1.3',status:'草稿',note:'补充客户确认节点',date:'2026-12-11'}]
 const tickets=[{id:1,doc:109,v:'2.0',kind:'内容缺失',msg:'单位提车需要哪些补充资料？希望增加独立清单。',by:'杭州滨江店',state:'待受理',date:'2026-12-13'},{id:2,doc:103,v:'1.2',kind:'内容纠错',msg:'希望补充说明如何区分发布公告与实车已推送。',by:'上海静安店',state:'处理中',date:'2026-12-12'}]
 return {docs,review,tickets,fav:[102,108,112],recent:[103,101,108],notices:[{text:'新车交付标准流程已更新至 v3.0',id:102},{text:'有 2 条知识等待审核',page:'review'}],logs:[],likes:[],tasks:{},...initialOps(),next:130,archives:[],stats:{read:0,pub:0},history:[]}
}
const key='mi.auto.demo.202612.v2'
const embedded=window!==window.top && window.name==='zq-preview'
let db,local=true
try{db=embedded?parent.getState():JSON.parse(localStorage.getItem(key))}catch{local=false}
db=db||initial()
window.getState=()=>JSON.parse(JSON.stringify(db))
window.putState=data=>{
 const prior=db
 db=data
 if(prior.actor!==data.actor){
  purgeRoleView();render();document.body.style.overflow='hidden'
 }
 const result=save()
 if(result===true)return true
 const finish=ok=>{if(!ok&&db===data)db=prior;return ok}
 return result===false?finish(false):result.then(finish)
}
let largeStore=false,openingDB,pendingSave=0
function kbStore(){
 if(!openingDB)openingDB=new Promise((resolve,reject)=>{
 const r=indexedDB.open('zq-knowledge-content-v4',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('workspace')
 r.onsuccess=()=>resolve(r.result)
 r.onerror=()=>reject(r.error)
 })
 return openingDB
}
async function writeLarge(snapshot){
 const store=await kbStore()
 await new Promise((resolve,reject)=>{
 const t=store.transaction('workspace','readwrite')
 t.objectStore('workspace').put(snapshot,key)
 t.oncomplete=()=>resolve();t.onabort=()=>reject(t.error)
 })
 localStorage.setItem(key,JSON.stringify({largeKB:true}))
}
function save(){
 try{
 if(embedded)return parent.putState(window.getState())
 const snapshot=JSON.stringify(db)
 if(!largeStore){
 try{localStorage.setItem(key,snapshot);return true}catch{largeStore=true}
 }
 pendingSave++
 return writeLarge(snapshot).then(()=>true).catch(()=>{local=false;return false}).finally(()=>pendingSave--)
 }catch{local=false;return false}
}
window.addEventListener('beforeunload',e=>{if(pendingSave){e.preventDefault();e.returnValue=true}})
async function startApp(callback){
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
 callback()
}

const doc=id=>db.docs.find(a=>a.id==id),valid=a=>canRead(a)&&effective(a),live=()=>db.docs.filter(valid),byId=id=>db.review.find(a=>a.id==id)
function recordNotice(text,id,page){db.notices.unshift({text,id,page,actor:whoAmI()})}
function notify(text,id,page){recordNotice(text,id,page);save()}
const topics=['新一代 SU7 续航','提车资料','购车权益','手机钥匙']
const popular=['SU7 Pro 续航是多少？','小米 YU7 和新一代 SU7 怎么选？','提车前需要准备哪些资料？','手机钥匙怎么激活？','OTA 没收到推送怎么办？','SU7 Ultra 续航与尾翼有关吗？','购车权益可以叠加吗？','怎么预约试驾？','远程控车没有反应怎么办？','澎湃座舱支持手机互联吗？']
const names={access:'可见范围',coach:'接待陪练',work:'业务交接',learn:'我的学习',course:'场景训练',training:'培训管理',home:'工作台',ai:'AI 问答',lib:'知识中心',models:'车型库',fav:'我的收藏',manage:'内容管理',review:'审核发布',ticket:'反馈工单',stats:'运营看板',plan:'方案说明',detail:'知识详情',edit:'编辑知识',compare:'车型对比',check:'交付清单',trouble:'服务排查',zone:'业务专区',recent:'最近浏览',inbox:'消息中心',guide:'演示指南',search:'搜索结果'}
const groups=[[['home','layout-dashboard'],['ai','sparkles'],['lib','library-big'],['models','car-front'],['work','clipboard-check'],['learn','book-marked'],['fav','star']],[['manage','files'],['review','circle-check-big'],['ticket','messages-square'],['training','award'],['stats','chart-no-axes-combined'],['access','shield-check']]]
let view={p:'home'},stack=[],modal=null,collapsed=false,more=false,homeTab=0,hotPage=0,toastTimer,dirty=false,conversation=[],previewMode='phone'
const heroTopics=['SU7 续航','YU7 配置','提车资料','OTA 升级']
const ctx={m:'全部车型',area:'全国',dept:-1}
const template=document.documentElement.outerHTML
