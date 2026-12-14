const cases=[
 {k:101,icon:'car-front',label:'展厅销售',title:'续航能承诺吗？',role:'首次购车 · 跨城通勤',turns:[
 ['我听朋友说 SU7 Pro 一次能开 900 多公里，你们这款也行吗？',[['先确认代际',/代际|第?一代|哪一?代|新款|老款|年款/],['询问配置或轮胎',/配置|选装|轮胎|轮毂/]],'您看的是第一代还是新一代 SU7 Pro？轮毂和轮胎怎么选的？我先对一下适用配置。'],
 ['我看的是新一代 Pro，选了另外一套轮毂。能保证每次跑到 902 公里吗？',[['区分标称值与实际里程',/标称|实际|cltc|工况|路况|温度|气温/],['说明不可保证',/不能|无法|没法|不保证|不代表|不一定|不能保证|不等于/],['核实具体选装',/核对|配置表|查询|查一下|确认|查看/]],'902 km 是对应配置的 CLTC 标称值，不能保证实际里程。您更换了轮毂，我们先核对这套选装对应的参数。']]},
 {k:102,icon:'clipboard-check',label:'交付现场',title:'少了一件附件',role:'本人到店 · 希望尽快离开',turns:[
 ['清单里这件东西没找到，我赶时间，能先签收再说吗？',[['明确暂缓签收',/先不签|暂停|暂缓|先别签|不建议|不宜|暂不|不能先|先不要/],['核对并记录',/清点|记录|核对|登记|确认清单/]],'先暂缓签收。我会对照您的装箱清单再核对一遍，把缺件和处理安排记下来。'],
 ['刚才同事说已经找到了，那是不是可以直接结束了？',[['邀请共同复核',/一起|共同|当面|复核|核验/],['确认后完成签收',/签收|签字|交车|完成交付/]],'请您和我一起当面复核实物与清单，确认没有其他异议后再完成签收。']]},
 {k:103,icon:'headphones',label:'服务咨询',title:'为什么没收到 OTA？',role:'老车主 · 关注升级进度',turns:[
 ['车友群里有人收到升级了，为什么我的车还没有？',[['核对车辆条件',/车型|配置|哪一代|代际|年款/],['核对车机版本',/系统版本|车机|软件版本|当前版本/]],'我先和您核对车型、具体配置和当前车机版本，再看这台车的升级通知与适用范围。'],
 ['最近要出远门，能确定本周五之前一定收到吗？',[['避免无依据承诺',/无法|不能|没法|不保证|不确定|还不知道|暂时没有/],['给出跟进渠道',/通知|跟进|专员|登记|工单|官方/]],'目前无法确认具体日期，请以车辆对应的官方升级通知为准。我可以为您登记，请服务专员进一步核实。']]}
]
const coaching=()=>db.coaching||[]
function coachCard(s,i){
 const a=doc(s.k),ready=availableCase(s),draft=db.sessions?.[db.person+'-'+i]
 return `<section class="panel"><div class="between"><i class="tile ${palette[i]}">${ic(s.icon,23)}</i>${tag(s.label)}</div><h2 class="spacing">${s.title}</h2><p class="muted">${s.role}</p><p class="muted">2 轮对话 · KB-${s.k} v${a.v}</p>${ready?btn('startCoach',draft?.answers.length?'继续练习':'开始陪练','circle-play','light full spacing',i):'<p class="warn">来源变更，脚本待复核</p>'}</section>`
}
function availableCase(s){const a=doc(s.k);return valid(a)&&a.v==seeds.find(x=>x[0]==s.k)[5]}
function coachHistory(teacher=false){
 const list=coaching().filter(r=>teacher?r.shared:r.person==db.person)
 if(!list.length)return '<p class="muted">'+(teacher?'学员主动提交的演练会出现在这里。':'完成对话后可以回看练习，选择是否交给店长点评。')+'</p>'
 return list.map(r=>`<div class="record"><div><b>${people[r.person][0]} · ${cases[r.i].title}</b><p>${r.date} · v${r.v} · ${r.reply?'已点评':r.shared?'等待点评':'个人练习'}</p></div>${btn('recordCoach',teacher&&!r.reply?'点评':'查看记录','messages-square','outline',r.id+'-'+(teacher?1:0))}</div>`).join('')
}
function coachingPage(){
 const id=view.session,i=view.i,s=cases[i],r=db.sessions?.[id]
 if(!s||!r||r.person!=db.person||!availableCase(s))return pageHead('接待陪练','按客户原话作答。系统用本地关键词提示待核实项，正式评价交给带教人。',learnerControl())+`<div class="catalog">${cases.map(coachCard).join('')}</div>`+section('我的练习与点评',coachHistory())
 const j=r.answers.length
 return pageHead(s.title,'第 '+(j+1)+' / 2 轮 · '+current()[0]+' · 本地脚本模拟',go('coach','返回练习库','arrow-left','outline'))+
 `<div class="split"><section class="panel coachbox"><div class="row">${tag(s.label,'orange')}<b>${s.role}</b></div>${s.turns.slice(0,j+1).map(([q],n)=>`<div class="mockmsg">${ic('user-round',20)}<p>${q}</p></div>${r.answers[n]?'<div class="bubble">'+esc(r.answers[n])+'</div>':''}`).join('')}
 <form data-f="coach">${field('你会如何回答客户？',area('message','','用自己的话回答，不要输入真实客户信息。',4))}<div class="between wrap"><small>提交本轮后自动保存</small><button class="primary">${j?'完成并复盘':'发送，继续追问'}${ic('send-horizontal')}</button></div></form></section><div class="column">${section('本轮练习目标',`<p>${j?'解释限制条件，并给客户一个可以执行的下一步。':'先理解客户的处境，明确回答前需要核实什么。'}</p><details class="spacing"><summary>查看提示</summary>${s.turns[j][1].map(([t])=>'<p>· '+t+'</p>').join('')}</details>${btn('doc','需要时查原文','book-open','link blueText',s.k)}`)}${section('练习说明','<p>两轮结束后可回看自己的表达、对照参考说法。只在主动提交后，演示店长才能在培训管理中看到记录。陪练不抵扣必修课。</p>')}</div></div>`
}
function startCoach(i){
 const s=cases[i],id=db.person+'-'+i
 if(!availableCase(s))return toast('脚本待复核')
 db.sessions||={};db.sessions[id]||={i,person:db.person,v:doc(s.k).v,answers:[]};save()
 nav('coach',{i,session:id})
}
function submitCoach(f){
 const r=db.sessions[view.session],message=f.message.trim()
 if(!r||r.person!=db.person||!availableCase(cases[r.i]))return toast('练习条件发生变化，请返回练习库')
 if(message.length<4)return toast('请填写本轮答复，至少 4 个字')
 if(/1[3-9]\d{9}/.test(message))return toast('请删除可能的客户联系方式')
 r.answers.push(message)
 if(r.answers.length<2){save();render();return}
 db.coaching||=[];const entry={...r,id:db.coaching.length+1,date:today()};db.coaching.unshift(entry);delete db.sessions[view.session];save();nav('coach',{},true);recordCoach(entry.id,false)
}
function recordCoach(id,teacher){
 const r=coaching().find(x=>x.id==id),s=cases[r.i]
 const notes=s.turns.map(([q,points,example],i)=>{
 const text=r.answers[i]
 return `<div class="divider"></div><h4>第 ${i+1} 轮 · ${q}</h4><p class="pre spacing">${esc(text)}</p>${row(...points.map(([t,re])=>tag((re.test(norm(text))?'已提及 · ':'请复核 · ')+t,re.test(norm(text))?'teal':'orange')))}<div class="summary"><b>参考说法</b><p>${example}</p></div>`
 }).join('')
 openModal(teacher?'带教点评 · '+people[r.person][0]:'对话复盘 · '+s.title,`<p class="muted">KB-${s.k} v${r.v}　·　仅按关键词提示，可能漏判，不计考试分数。</p>${availableCase(s)?'':'<div class="warn">这是历史练习。原口径已变更，切勿直接用于接待。</div>'}${notes}${r.reply?`<div class="speech"><b>店长点评</b><p>${esc(r.reply)}</p></div>`:teacher?`<form data-f="coachReply"><input type="hidden" name="id" value="${id}">${field('带教意见',area('reply','','写下做得好的一点和需要改进的一点。'))}<button class="primary">反馈给学员</button></form>`:r.shared?tag('已提交，等待点评','blue'):btn('shareCoach','提交店长点评','send','primary',id)}${!teacher&&availableCase(s)?btn('startCoach','再练一次','refresh-cw','outline spacing',r.i):''}`,true)
}
function coachReply(f){
 const r=coaching().find(x=>x.id==f.id)
 if(!f.reply.trim())return toast('请填写带教意见')
 r.reply=f.reply.trim();notify(people[r.person][0]+' 的陪练已收到店长点评',null,'coach');closeModal();render(true);toast('点评已保存至学员记录')
}
