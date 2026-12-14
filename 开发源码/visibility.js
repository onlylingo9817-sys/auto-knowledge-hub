const roles={
 hq:['总部运营','运营视角 · 一般资料与对外审核',0],
 sales:['销售顾问','门店视角 · 选车与接待',0],
 delivery:['交付专员','门店视角 · 验车与交付',1],
 service:['服务顾问','服务视角 · 受理与跟进',2],
 tech:['技术专员','技术组 · 技术专属资料与培训',4],
 support:['客服专员','客服组 · 客服专属资料与培训',5]
}
const scopeNames={staff:'全体员工',tech:'仅技术',support:'仅客服',joint:'技术与客服'}
const whoAmI=()=>db.actor||'hq',isHQ=()=>whoAmI()=='hq'
const isOwner=()=>['hq','tech','support'].includes(whoAmI())
const scopeOf=a=>a?.scope||'staff'
const isRestricted=a=>scopeOf(a)!='staff'
const allows=(scope,actor=whoAmI())=>Object.hasOwn(roles,actor)&&(scope=='staff'||(['tech','support'].includes(actor)&&(scope==actor||scope=='joint')))
const canRead=a=>!!a&&allows(scopeOf(a))
const mixedEditorAllowed=a=>!a?.blocks?.some(b=>rulesOf(b).some(r=>['tech','support','joint'].includes(r)&&!allows(r)))
const canEdit=a=>!!a&&(isHQ()?!isRestricted(a):isOwner()&&isRestricted(a)&&canRead(a)&&mixedEditorAllowed(a))
// A revision exposes the previous version in the audit diff. Check both sides.
function canDraft(a){
 if(!a||!isOwner())return false
 const prior=doc(a.id)
 return (!prior||canEdit(prior))&&(canEdit(a)||a.authorRole===whoAmI())
}
const effective=a=>!!a&&!a.archived&&(!a.end||a.end>=today())
const release=a=>effective(a)&&!isRestricted(a)&&a.released?.v==a.v&&a.released?.status=='published'?a.released:null
const maySeePage=p=>(!['manage','review','training','edit'].includes(p)||isOwner())&&(!['stats','plan'].includes(p)||isHQ())
const noticeVisible=n=>(!n.actor||n.actor==whoAmI())&&(!n.id||canRead(doc(n.id)))&&(!n.page||maySeePage(n.page))&&(!n.course||active(classOf(n.course))&&members(classOf(n.course)).includes(db.person)&&n.person===db.person)
const scopeTag=a=>release(a)?tag('对外卡片已发布','teal'):tag('对内 · '+scopeNames[scopeOf(a)],isRestricted(a)?'purple':'gray')
const scopePick=a=>{
 const list=isHQ()?Object.keys(scopeNames):[whoAmI(),'joint']
 return `<div class="field"><span>内部正文可见范围</span><select name="scope" data-k="scope">${list.map(k=>`<option value="${k}" ${scopeOf(a)==k?'selected':''}>对内 · ${scopeNames[k]}</option>`).join('')}</select></div><div id="scopeTip" class="muted spacing">${scopeTip(isHQ()?scopeOf(a):isRestricted(a)?a.scope:whoAmI())}</div>`
}
function scopeTip(k){return k=='staff'?'默认仅对内。对外内容须在发布后单独编写和复核，换版后旧卡自动停用。':'仅匹配岗位可读。禁止进入对客展示、对外导出和普通培训。总部不自动获得专业资料阅读权。'}
function accessInit(){
 if(db.permissionsV1)return
 db.permissionsV1=true;db.actor='hq';db.securityLog=[]
 const add=(id,scope,title,tags,answer,steps,owner)=>db.docs.push({id,d:2,title,scope,tags,answer,steps,owner,v:'1.0',m:'通用',area:'全国',date:'2026-12-14',end:'',type:'服务指引',ref:'内部流程样例 · 不含真实业务参数',say:'',past:[],hits:0})
 add(123,'tech','技术排查记录与版本复现模板','版本复现 专项复测 星云复测','先建立脱敏复现记录，保留出现条件、复现频率和版本差异。',['建立基线｜记录演示设备的系统版本与复现前提。','记录现象｜分开描述预期表现与实际表现，不填写真实设备标识。','技术回看｜复测完成后形成可公开的结论草案，另行复核。'],'技术支持组')
 add(124,'support','客服回访分级与内部会商记录','回访分级 客服会商 回访演练','先核实客户诉求，区分一般咨询和需会商的个案，保留下一次回复时间。',['记录诉求｜使用脱敏摘要，省略真实客户信息。','内部会商｜需要跨团队跟进时先明确核实人，再记录联系安排。','回复确认｜对客回复仅使用单独发布的材料。'],'客户支持组')
 add(125,'joint','技术与客服联合复盘模板','联合复盘 联合会诊','客服整理脱敏诉求，技术补充复测结论。两组共同确认可对外表述的边界。',['问题归类｜区分个案与共性问题。','联合核对｜核对事件摘要、软件版本和待确认条件。'],'技术与客户支持组')
 for(const [id,title] of [[101,'新一代 SU7 Pro 的标称续航怎么看？'],[112,'YU7 到店体验可以关注哪些空间？'],[113,'SU7 Ultra 需要核对哪些选装？'],[117,'在哪里预约试驾？'],[103,'为什么还没收到 OTA 升级通知？'],[120,'怎样确认手机互联支持情况？'],[122,'辅助驾驶能代替驾驶员吗？']]){
 const a=doc(id)
 if(a?.v==seeds.find(x=>x[0]==id)?.[5]&&a.say)a.released={title,body:a.say,v:a.v,status:'published',date:today()}
 }
 const start=Math.max(0,...db.classes.map(c=>c.id))
 db.classes.push({id:start+1,k:123,v:'1.0',title:'技术组 · 复现记录实训',role:'技术',sourceScope:'tech',due:'2026-12-24',questions:[['复测时首先需要明确什么？',['版本差异与复现条件','客户个人资料','群内猜测'],0,'先核对前提，保留脱敏版本差异。']],progress:{},material:'技术带教讲义 · 模拟编号 T-07。小组练习要求先写复现前提，再对照两次测试结果。',roster:[4]},
 {id:start+2,k:124,v:'1.0',title:'客服组 · 回访会商演练',role:'客服',sourceScope:'support',due:'2026-12-24',questions:[['会商尚未形成结论时应如何回应？',['先给承诺','明确核实项与下次联系时间','公开内部会商记录'],1,'与客户约定下一次回复时间，内部记录仅供复核。']],progress:{},material:'客服带教讲义 · 模拟编号 C-03。练习给出下次反馈安排，不复述内部备注。',roster:[5]})
 const c=db.classes.find(c=>c.id==2)
 if(c)c.instructor='带教观察点 · 只看是否主动暂停、说明原因和复核实物，勿向学员直接提示答案。'
 if(c)c.material='交付带教讲义 · 模拟编号 P-01。学员练习复述缺件情况与复核结果，不在对客材料展示考核要点。'
 save()
}
function roleDialog(){
 openModal('切换演示身份',`<p class="muted">当前为${roles[whoAmI()][0]}。切换会重置当前页面与对话，不会修改其他角色的数据。</p>${Object.entries(roles).map(([k,[role,detail]])=>btn('switchActor',`<div><b>${role}</b><p>${detail}</p></div>${ic(k==whoAmI()?'check':'chevron-right',17)}`,k=='tech'?'wrench':k=='support'?'headphones':'user-round','guideitem '+(k==whoAmI()?'blueText':''),k)).join('')}${btn('publicPortal','对外访客 · 只看已审核卡片','external-link','light full spacing')}<p class="muted">身份切换仅用于演示。真实敏感信息必须由服务端控制，勿分发内部原型。</p>`)
}
function switchActor(role){
 if(!roles[role]||!allowLeave())return
 db.privateState||={}
 db.privateState[whoAmI()]={fav:db.fav,recent:db.recent,likes:db.likes,person:db.person}
 db.actor=role
 Object.assign(db,db.privateState[role]||{fav:[],recent:[],likes:[],person:roles[role][2]})
 db.focus=-1;ctx.m='全部车型';ctx.area='全国';dirty=false;homeTab=0;conversation=[];stack=[];save()
 nav('access',{},true);toast('当前为'+roles[role][0])
}
function securityEvent(label,a){
 recordSecurityEvent(label,a);save()
}
function recordSecurityEvent(label,a){
 db.securityLog.unshift({role:whoAmI(),id:a.id,date:today(),label})
}
function accessPage(){
 const me=roles[whoAmI()][0],tab=view.tab||'全部',items=live(),released=items.filter(release)
 const states=[...items].sort((a,b)=>Number(isRestricted(b))-Number(isRestricted(a))).map(a=>({...a,status:release(a)?'对外已发布':isRestricted(a)?'岗位限定':a.released?.v==a.v&&a.released?.status=='pending'?'对外待审':'仅对内'}))
 const list=states.filter(a=>(tab=='全部'||tab==a.status)&&norm(a.title+a.tags).includes(norm(view.words||'')))
 const sensitive=items.filter(isRestricted)
 return pageHead('可见范围','内部原文与对外卡片分开管理。内部正文、培训讲义、答案和工单不会随卡片发布。',row(btn('roleDialog',me,'user-round','outline'),btn('publicPortal','预览对外页','external-link','primary')))+
 `<div class="accessgrid">${section('对内 · 员工工作区',`<p>本身份可查 <strong>${items.length}</strong> 条有效知识，含 ${sensitive.length} 条岗位限定资料。</p><div class="row spacing">${Object.keys(scopeNames).filter(k=>allows(k)).map(k=>tag(scopeNames[k],'blue')).join('')}</div>${btn('roleDialog','切换身份验证','refresh-cw','link blueText')}`)}
 ${section('对外 · 客户知识页',`<p>仅 ${released.length} 张已审核且版本有效的卡片。独立文件不含内部资料和角色切换入口。</p><div class="row spacing">${isHQ()?btn('exportPublic','导出对外 HTML','download','outline'):'仅总部可导出'}${btn('publicPortal','查看客户视角','eye','link blueText')}</div>`)}</div>`+
 section('资料与发布状态',`<div class="filters">${filterBar(['全部','仅对内','岗位限定','对外待审','对外已发布'],states,tab)}<form class="inlineform" data-f="words">${input('q',view.words||'','筛选标题或标签')}<button aria-label="搜索">${ic('search')}</button></form></div>${list.map(a=>`<div class="record"><div>${row(scopeTag(a),btn('doc',esc(a.title),'','accessTitle',a.id))}<p>KB-${a.id} · v${esc(a.v)}　${isRestricted(a)?'禁止对外发布 · 仅限岗位内查询':a.status}</p></div>${row(canEdit(a)?btn('edit','修订范围','pencil-line','link subtle',a.id):'',release(a)?btn('customer','对客展示','eye','outline',a.id):'',isHQ()&&!isRestricted(a)?(release(a)?btn('withdraw','撤下','archive','danger',a.id):a.status=='对外待审'?btn('publicAudit','复核对外卡片','circle-check','light',a.id):btn('publicEdit','制作对外卡片','plus','outline',a.id)):'')}</div>`).join('')||empty('当前身份没有匹配的有效内容') }`)+
 section('范围说明',`<p>技术与客服组各自查看本组与联合资料。总部运营不自动获得专业资料阅读权。敏感课件还要求当前身份在课程名单中，并匹配知识版本。切换为「技术专员」或「客服专员」查看差异。</p><p class="muted spacing">本地示例仅演示规则。内部 HTML 含完整虚构数据，请勿发送给客户。导出文件为静态快照，无法远程撤回，发布变化后须重新导出。</p>`)+
 (isHQ()?section('近期发布操作',db.securityLog.slice(0,10).map(e=>`<p class="logitem">${e.date} · ${roles[e.role][0]} · KB-${e.id} · ${esc(e.label)}</p>`).join('')||'<p class="muted">尚无操作记录</p>'):'')
}
function publicEdit(id){
 const a=doc(id),old=a?.released
 if(!isHQ()||!valid(a)||isRestricted(a))return toast('此内容不可转为对外卡片')
 openModal('制作对外卡片',`<form data-f="card"><input type="hidden" name="id" value="${id}"><div class="summary">只发布以下两个字段及适用车型、地区、截止日期。原文、课件与内部标签均不带出。</div>${field('客户能看到的标题',input('title',old?.v==a.v?old.title:'','请使用面向客户的问法'))}${field('客户能看到的答复',area('body',old?.v==a.v?old.body:a.say,'不要填写内部步骤或个人资料。',6))}<p class="muted">${esc(a.m)} · ${esc(a.area)} · ${esc(a.end||'跟随来源有效期')}</p><button class="primary full spacing">提交对外审核</button></form>`)
}
function submitCard(f){
 const a=doc(f.id)
 if(!isHQ()||!valid(a)||isRestricted(a))return toast('当前不能提交')
 if(!f.title.trim()||!f.body.trim())return toast('请补全卡片标题和客户答复')
 if(/内部|仅技术|仅客服|讲义|课件|题库|答案解析|[a-zA-Z]+-\d{2,}|1[3-9]\d{9}|<[^>]*>/.test(f.title+f.body))return toast('疑似含内部标识、联系方式或标记，请检查')
 a.released={v:a.v,status:'pending',title:f.title.trim(),body:f.body.trim()};securityEvent('已提交对外审核',a);closeModal();nav('access',{tab:'对外待审'},true);toast('已进入对外待审')
}
function cardCheck(id,withdraw=false){
 const a=doc(id),x=a?.released
 if(!isHQ()||!valid(a)||isRestricted(a)||!x||x.v!=a.v)return toast('卡片暂不可用')
 openModal(withdraw?'撤下对外卡片':'对外审核 · 客户预览',`<div class="customer"><small>${esc(a.m)} · ${esc(a.area)} · ${a.end||'长期'}</small><h3>${esc(x.title)}</h3><p>${esc(x.body)}</p></div>${withdraw?'<p>内部原文保留。当前页面将立即停止展示，已导出的静态文件需另行回收。</p>':`<label class="row spacing"><input id="externalConfirm" type="checkbox">确认仅含适用且允许公开的信息，无内部说明、人员与课件内容</label>`}${row(withdraw?btn('unpublishCard','确认撤下','archive','danger',id):btn('releaseCard','通过并发布','check','primary',id),withdraw?'':btn('rejectCard','退回','undo-2','outline',id))}`)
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
 const cards=live().filter(release).map(a=>{const r=release(a);return{title:r.title,body:r.body,model:a.m,area:a.area,end:a.end||''}})
 const rows=cards.map(x=>`<details data-model="${esc(x.model)}" data-exp="${esc(x.end)}"><summary>${esc(x.title)}</summary><p>${esc(x.body)}</p><small>${esc(x.model=='通用'?'全系通用':x.model)} · ${esc(x.area)}${x.end?' · 截至 '+esc(x.end):''}</small></details>`).join('')
 return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; base-uri 'none'; form-action 'none'"><title>小米汽车 · 用车问答示例</title><style>
 *{box-sizing:border-box}body{background:#f5f6f8;color:#1a2535;margin:0;font:15px/1.65 "PingFang SC","Microsoft Yahei",system-ui,sans-serif}main{width:min(820px,92%);margin:auto;padding:26px 0 50px}header{display:flex;justify-content:space-between;align-items:center;font-size:17px;margin-bottom:20px}b i{display:inline-block;background:#ff6800;color:white;padding:1px 6px;border-radius:8px;font:700 19px/29px system-ui;margin-right:9px}section{background:linear-gradient(120deg,#fff1df,#fff8f1 60%,#fbeadc);padding:28px;border:1px solid #ffe3ca;border-radius:17px}h1{margin:0 0 8px;font-size:27px}p{margin:8px 0 14px;color:#44536a;white-space:pre-line}small{font-size:12px;color:#717d8a}input,select{font:inherit;padding:12px;border:1px solid #dddfe4;background:white;border-radius:10px;min-width:0;color:#293747}input{flex:1}form{display:flex;gap:8px}details{background:white;padding:19px 24px;border-radius:13px;margin-bottom:10px;border:1px solid #e7ebef;overflow-wrap:anywhere}summary{cursor:pointer;font-weight:600}summary::marker{color:#f86311}#count{margin:22px 0 12px;font-weight:600}footer{text-align:center;margin-top:25px}details[open]{border-color:#ffcbab}a{color:#b34a09;text-decoration:none}@media(max-width:560px){form{flex-wrap:wrap}input{flex:1 1 100%}section{padding:18px}h1{font-size:22px}header{font-size:15px}details{padding:15px}select{width:100%}}
 </style></head><body><main><header><b><i>mi</i>小米汽车 · 用车问答</b><small>非官方演示</small></header><section><h1>有什么想了解的？</h1><p>选择车型、输入问题，展开查看适用说明。</p><form><input type="search" placeholder="搜索续航、试驾、OTA…" aria-label="搜索"><select aria-label="选择车型"><option>全部车型</option>${[...new Set(cards.map(x=>x.model).filter(m=>m!='通用'))].map(m=>'<option>'+esc(m)+'</option>').join('')}</select></form></section><div id="count"></div>${rows}<footer><small>内容快照 · ${today()}　具体配置及服务以<a href="https://www.xiaomiev.com/" target="_blank" rel="noopener noreferrer">小米汽车官方信息</a>和对应订单为准。</small></footer></main>
 <script>
 const input=document.querySelector('input'),select=document.querySelector('select'),clean=s=>s.toLowerCase().replace(/\\s/g,'')
 function search(){let n=0;const d=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Shanghai'}).format(new Date());document.querySelectorAll('details').forEach(x=>{const m=x.dataset.model,exp=x.dataset.exp;x.hidden=Boolean(exp&&exp<d)||!clean(x.textContent).includes(clean(input.value))||select.selectedIndex>0&&m!='通用'&&m!=select.value;if(!x.hidden)n++});document.getElementById('count').textContent=n?'常见问题 · '+n:'没有匹配的答复，请联系小米汽车官方渠道核实。'}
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
 return card?`<div class="speech"><div class="between"><b>已审对客卡片</b>${btn('customer','对客展示','expand','link blueText',a.id)}</div><p>${esc(card.body)}</p>${btn('copy','复制已审话术','copy','link blueText',card.body)}</div>`:`<div class="warn">${isRestricted(a)?'此资料仅限指定岗位，不能转为对外卡片。':'仅供内部查阅，没有当前版本的已审对外卡片。'} ${isHQ()&&!isRestricted(a)?btn('publicEdit','制作对外卡片','plus','link blueText',a.id):''}</div>`
}
function purgeRoleView(){
 stack=[];conversation=[];more=false;homeTab=hotPage=0;view={p:'access'};document.body.style.overflow='';hideMatches()
}


function roleAt(i){return ['sales','delivery','service','sales','tech','support'][i]}
function personAllows(a,i){return !!a&&allows(scopeOf(a),roleAt(i))}
function courseOwner(c){return !!c&&canEdit(doc(c.k))&&allows(c.sourceScope||'staff')}
function visibleTicket(t){
 return (!t.doc||canRead(doc(t.doc)))&&(!t.related||canRead(doc(t.related)))&&(!t.actor||t.actor==whoAmI()||isHQ()&&['sales','service','delivery'].includes(t.actor))
}
function guardAction(act,id,t){
 if(['edit','archive','confirmArchive','versions'].includes(act)&&doc(id)&&!canEdit(doc(id)))return false
 if(['customer','consult','helpful','fav','json','doc'].includes(act)&&!valid(doc(id)))return false
 if(['asPerson'].includes(act)&&(!isHQ()||id>3))return false
 if(['new','draft','submit','preflight','buildCourse','renewCourse','publish','reject','audit','archive','confirmArchive','restore','versions','edit','remind','roster','showSlide','trainFeedback','convert','convertOld','convertNew'].includes(act)&&!isOwner())return false
 if(['reject','audit','publish'].includes(act)&&!canDraft(byId(id)))return false
 if(['resolve','resolved','accept','convert','convertNew','convertOld'].includes(act)&&(!t||!visibleTicket(t)))return false
 if(['course','readCourse','practice'].includes(act)&&(!active(classOf(id))||!members(classOf(id)).includes(db.person)))return false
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
 const candidates=people.map((_,i)=>i).filter(i=>personAllows(doc(c.k),i)&&(c.role=='全员'||people[i][1]==c.role))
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
 c.roster=people.map((_,i)=>i).filter(i=>f['allow'+i]&&personAllows(doc(c.k),i)&&(c.role=='全员'||people[i][1]==c.role))
 c.grants||=[];c.grants.unshift({from:before,to:c.roster,reason:f.reason.trim(),date:today()})
 securityEvent('课程名单调整 · '+before.length+' 人 → '+c.roster.length+' 人',doc(c.k))
 closeModal();render(true);toast('已更新名单，当前 '+c.roster.length+' 人可学')
}
function instructorPanel(c){
 if(!courseOwner(c))return ''
 return `<div class="between wrap">${row(tag(c.role,'blue'),tag(members(c).length+' 人可学'))}${btn('grant','调整名单','settings-2','outline',c.id)}</div>${c.instructor?`<details class="privateHandout"><summary>讲师备注 · 不向学员或晨会投屏展示</summary><p class="pre">${esc(c.instructor)}</p></details>`:''}${active(c)?richRead(doc(c.k),'teacher'):''}${c.grants?.length?`<details><summary>名单调整记录</summary>${c.grants.map(g=>`<p>${g.date}　${g.from.length} 人 → ${g.to.length} 人 · ${esc(g.reason)}</p>`).join('')}</details>`:''}`
}
