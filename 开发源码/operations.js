const references={
 101:[['小米汽车 · 新一代 SU7','https://www.xiaomiev.com/su7'],['小米集团 · 发布资料第 25 页','https://ir.mi.com/system/files-encrypted/nasdaq_kms/assets/2026/03/24/6-22-11/Xiaomi%20Corp_25Q4_ER_CHN%20vF.pdf#page=25'],['CNMO · 轮胎及里程口径','https://smartcar.cnmo.com/news/805892.html']],
 112:[['小米汽车 · YU7','https://www.xiaomiev.com/yu7'],['IT之家 · YU7 上市资料','https://www.ithome.com/0/863/974.htm']],
 113:[['小米汽车 · SU7 Ultra','https://www.xiaomiev.com/ultra'],['新浪科技 · 轮胎与尾翼条件','https://finance.sina.com.cn/tech/roll/2025-03-28/doc-inerehfs3238828.shtml']],
 119:[['小米汽车 · 第一代 SU7 参数表','https://s1.xiaomiev.com/activity-outer-assets/0328/env/SU7%E5%8F%82%E6%95%B0%E9%85%8D%E7%BD%AE%E8%A1%A8328.pdf#page=1']],
 120:[['小米澎湃智能座舱','https://www.xiaomiev.com/smartcabin']],
 117:[['小米汽车官网','https://www.xiaomiev.com/'],['小米汽车 App 介绍','https://app.mi.com/details?id=com.mi.car.mobile']],
 103:[['小米汽车 · 功能与 OTA 说明','https://www.xiaomiev.com/pilot']],122:[['小米汽车 · 辅助驾驶','https://www.xiaomiev.com/pilot']]
}
function citeLinks(id){
 return references[id]?`<div class="citations">${references[id].map(([t,url])=>`<a target="_blank" rel="noopener noreferrer" href="${url}">${t} ${ic('external-link',13)}</a>`).join('')}</div>`:''
}
const variants=[
 ['新一代 SU7','标准版','纯电轿车','2026 年 3 月','720 km','19 英寸钻石轮毂长续航胎',101],
 ['新一代 SU7','Pro','纯电轿车','2026 年 3 月','902 km','19 英寸钻石轮毂长续航胎',101],
 ['新一代 SU7','Max','纯电轿车','2026 年 3 月','835 km','19 英寸钻石轮毂长续航胎',101],
 ['YU7','标准版','纯电 SUV','2025 年 6 月','835 km','后驱 · 上市最高值',112],
 ['YU7','Pro','纯电 SUV','2025 年 6 月','770 km','四驱 · 上市最高值',112],
 ['YU7','Max','纯电 SUV','2025 年 6 月','760 km','四驱 · 上市最高值',112],
 ['SU7 Ultra','长续航胎','纯电轿车','2025 年 3 月','630 km','未选装碳纤维尾翼',113],
 ['SU7 Ultra','高性能胎','纯电轿车','2025 年 3 月','555 km','未选装碳纤维尾翼',113],
 ['第一代 SU7','标准版','纯电轿车','2024 年 3 月','700 km','首发参数表',119],
 ['第一代 SU7','Pro','纯电轿车','2024 年 3 月','830 km','首发参数表',119],
 ['第一代 SU7','Max','纯电轿车','2024 年 3 月','800 km','首发参数表',119],
 ['SU7 Ultra','长续航胎 + 碳翼','纯电轿车','2025 年 3 月','600 km','选装碳纤维尾翼',113],
 ['SU7 Ultra','高性能胎 + 碳翼','纯电轿车','2025 年 3 月','520 km','选装碳纤维尾翼',113]
]
const fullVariant=v=>v[0]+' '+v[1],allCars=variants.map(fullVariant)
const labels=['车系','版本或选装','车身形式','资料批次','CLTC 续航','适用条件']
const available=v=>{const a=doc(v[6]),base=seeds.find(s=>s[0]==v[6]);return valid(a)&&a.m==base[4]&&a.answer==base[8]&&a.steps.join('|')==base[9]&&a.ref==base[11]}
const focusCar=()=>variants[db.focus]
const contextPicker=()=>pick('focusCar',['全部车型',...allCars],allCars[db.focus]||'全部车型','设置当前接待车型')
function setFocus(i){
 db.focus=i;ctx.m=focusCar()?.[0]||'全部车型';conversation=[];save()
}
function catalog(){
 return pageHead('车型库','4 组车型资料 · 13 个配置或选装组合，仅覆盖示例批次。',go('compare',undefined,'git-compare-arrows','primary'))+
 `<div class="twocol carlist">${models.map((m,i)=>{const vs=variants.filter(v=>v[0]==m),v=vs[0];return `<section class="panel"><div class="between"><div><h2>${m}</h2><p class="muted">${v[2]} · ${v[3]} 资料</p></div>${btn('modelDocs','相关知识','book-open','link blueText',m)}</div>${vs.map(x=>`<div class="record"><div><b>${x[1]}</b><p>${available(x)?'CLTC '+x[4]+' · '+x[5]:'参数待复核'}</p></div>${row(btn('useVariant',db.focus==variants.indexOf(x)?'接待中':'设为当前','','link blueText',variants.indexOf(x)),btn('compareV','对比','git-compare-arrows','outline',variants.indexOf(x)))}</div>`).join('')}${citeLinks(v[6])}</section>`}).join('')}</div>`+section('通用销售知识',listDocs(live().filter(x=>x.d==0&&x.m=='通用')))
}
function comparisonIds(){
 const l=view.l??(db.focus>=0?db.focus:1),r=view.r??(l==1?4:l<6?1:l==6?11:l==9?1:9)
 return [l,r]
}
function compare(){
 const [l,r]=comparisonIds(),left=variants[l],right=variants[r],vs=allCars,both=[left,right],ok=both.every(available)
 const text=both.map(x=>fullVariant(x)+'（'+x[3]+'资料） · '+x[2]+'，CLTC '+x[4]+'，'+x[5]+'。').join('\n')+'\n不同批次、轮胎及选装条件会影响结果，标称值不能作为实际里程承诺。'
 return pageHead('车型对比','可对比代际、版本与选装条件。实际配置请回到对应订单核对。',ok?btn('publicPortal','查看已审对客资料','eye','primary'):tag('依据变更，暂停引用','orange'))+
 `<section class="panel comparison"><div class="between wrap"><h3>参数与依据</h3><label class="row"><input type="checkbox" data-k="diff" ${view.diff?'checked':''}>只看差异</label></div><div class="tr"><b>选择车型</b>${pick('l',vs,vs[l],'左侧车型')}${pick('r',vs,vs[r],'右侧车型')}</div>
 ${labels.map((k,i)=>i<2||view.diff&&left[i]==right[i]?'':`<div class="tr ${left[i]!=right[i]?'different':''}"><span>${k}</span>${both.map(x=>`<b>${available(x)?x[i]:'待复核'}</b>`).join('')}</div>`).join('')}
 <div class="tr"><span>参考原文</span>${both.map(x=>valid(doc(x[6]))?btn('doc','知识详情','book-open','link blueText',x[6]):'<small>暂不可用</small>').join('')}</div>
 <div class="tr"><span>客户选择</span>${[l,r].map(i=>btn('newOrder','发起交接','','light',i)).join('')}</div></section>`+
 section('讲解建议',`<p>${left[3]!=right[3]?'两列来自不同批次。先向客户说明版本与适用条件，再展示数值。':'核对轮胎、选装和发布时间，再讨论用车需求。'} 实际续航受工况影响，不能直接用最高标称值预测实际使用。</p>${[...new Set(both.map(x=>x[6]))].map(citeLinks).join('')}`)
}
const currentOrder=()=>db.orders.find(o=>o.id==db.oid)
function orderForm(ix){
 openModal('销售转交付 · 新建交接单',`<form data-f="newOrder">${field('购车配置',select('model',allCars,allCars[ix]||allCars[1]))}${field('提车主体',select('who',['本人提车','委托提车','单位提车']))}${field('交付城市',select('city',['上海','北京','杭州','深圳','广州','成都']))}${field('交接备注与待核实项',area('note','','例如，现场演示手机互联，核对选装。不要录入个人信息。'))}<p class="muted">自动生成模拟单号，客户实配仍须在订单系统确认。</p><button class="primary full spacing">提交交接</button></form>`)
}
function newOrder(f){
 if(/1[3-9]\d{9}/.test(f.note))return toast('请勿填写真实手机号')
 const ix=allCars.indexOf(f.model),id=Math.max(...db.orders.map(x=>x.id))+1
 db.orders.unshift({id,ix,who:f.who,city:f.city,note:f.note,state:'待接单',done:[],v:doc(102).v,events:['销售提交交接']})
 db.oid=id;setFocus(ix);notify('交接单 DEL-'+id+' 待接单',null,'work');nav('work');toast('已提交，等待交付接单')
}
function work(){
 const counts=db.orders.map(x=>({status:x.state})),tab=view.tab||'全部',orders=db.orders.filter(o=>tab=='全部'||o.state==tab)
 return pageHead('业务交接','销售确认配置，交付接单并逐项核验，异常可转服务跟进。',btn('newOrder','新建交接','plus','primary',db.focus))+
 section('交接单',filterBar(['全部','待接单','交付中','有异常','已交付'],counts,tab)+orders.map(o=>`<div class="record"><div>${row(tag(o.state,o.state=='已交付'?'teal':o.state=='有异常'?'red':'blue'),'<b>DEL-'+o.id+' · '+allCars[o.ix]+'</b>')}<p>${o.city} · ${o.who} · 已核验 ${o.done.length} 项</p><p>${esc(o.note||'暂无备注')}</p>${o.block?'<p class="err">'+esc(o.block)+'</p>':''}</div>${row(btn('trace','流转记录','history','link subtle',o.id),btn('openOrder',o.state=='待接单'?'接单并开始':o.state=='已交付'?'查看记录':'继续交付','clipboard-check','light',o.id))}</div>`).join('')+(!orders.length?empty('暂无符合条件的交接单'):''))
}
function task(){
 if(view.practice)return student(classOf(view.practice)).exercise
 return db.orders.find(o=>o.id==view.order)||currentOrder()
}
function checklist(){
 const a=doc(102),training=view.practice,c=classOf(training)
 if(training&&!canStudy(c))return empty('训练依据或学员发生变化','返回学习中心查看最新任务。',go('learn','我的学习','','primary'))
 const t=task()
 if(!t)return empty('没有当前任务','',go('work','查看交接单','','primary'))
 const title=training?'模拟交付 · 培训专用':'DEL-'+t.id+' · '+t.city
 if(!canRead(a)||!valid(a)&&!t.closed)return empty('交付依据已停用','请先核实有效流程。',go('work','查看交接单','','outline'))
 if(t.v!=a.v&&!t.closed)return section('交付流程有变更',`<p>原单 v${t.v}，新版 v${a.v}。未完成的交付需重新核验。原进度将记入流转记录。</p>${btn('renewList','启用新版并重新核验','refresh-cw','primary spacing')}`)
 const lines=t.snapshot||a.steps,n=t.done.length,total=lines.length
 return pageHead(title,(training?'练习独立保存，不影响业务交接单。':'接单配置已锁定，进度按订单独立保存。')+'　流程 v'+t.v,training?btn('course','返回课程','arrow-left','outline',training):go('work','切换交接单','files','outline'))+
 `<div class="split"><div class="panel"><div class="between wrap"><h3>${allCars[t.ix]}</h3>${tag(t.who,'blue')}</div><p class="spacing">${esc(t.note||'暂无销售备注')}</p>
 ${t.who!='本人提车'&&!t.subject?`<div class="warn">请先由专员核实${t.who}所需资料。${btn('subject','确认已核对','','outline spacing')}</div>`:''}
 <div class="progress"><i style="width:${n/total*100}%"></i></div><div class="between"><b>交付核验</b><span class="muted">${n} / ${total} 项</span></div>${lines.map((x,i)=>`<label class="checkline ${t.done.includes(i)?'checked':''}"><input data-k="step" value="${i}" type="checkbox" ${t.done.includes(i)?'checked':''} ${t.closed||t.who!='本人提车'&&!t.subject||i==total-1&&t.block?'disabled':''}><div><b>${esc(x.split('｜')[0])}</b><p>${esc(x.split('｜').slice(1).join('｜'))}</p></div></label>`).join('')}</div>
 <div class="column">${section(t.closed?'已完成':'异常与交接',t.closed?`<div class="speech">${t.closed} · ${allCars[t.ix]} · ${n} 项确认</div>${training?btn('course','查看学习记录','award','primary',training):go('work','返回业务交接','files','outline')}`:`${t.block?`<div class="warn">${esc(t.block)}<p>完成前请先解决此项。</p></div>${t.ticket?btn('go','查看关联工单 #'+t.ticket,'messages-square','light','ticket'):row(btn('resolveTask','填写处理结果','check','outline'),training?'':btn('escalate','转服务工单','send','light'))}`:btn('handoff','登记异常','circle-alert','outline')}<div class="divider"></div>${btn('finish',training?'提交实操结果':'确认模拟交付','circle-check','primary full')}`)}
 ${section('流转记录',t.events.map(e=>`<p class="logitem">${esc(e)}</p>`).join(''))}
 ${section('交付参考',live().filter(x=>x.d==1).map(x=>btn('doc',esc(x.title)+ic('chevron-right',16),'','lineitem',x.id)).join(''))}</div></div>`
}
function blockForm(resolve){
 openModal(resolve?'异常处理结果':'登记交付异常',`<form data-f="block"><input name="resolve" type="hidden" value="${resolve?1:0}">${field(resolve?'处理与复核结果':'异常描述',area('text','',resolve?'记录谁已确认，处理结果是什么。':'写明待核对项目。此单将暂停签收。'))}<button class="primary">确认保存</button></form>`)
}
function saveBlock(f){
 const t=task(),msg=f.text.trim()
 if(!msg)return toast('请先填写说明')
 if(f.resolve=='1'){t.events.push('异常已处理 · '+msg);t.block='';t.state='交付中'}
 else{t.events.push('登记异常 · '+msg);t.block=msg;t.done=t.done.filter(i=>i!=doc(102).steps.length-1);t.state='有异常'}
 save();closeModal();render(true)
}
function finishDelivery(){
 const t=task(),a=doc(102),c=classOf(view.practice)
 if(!t||t.closed)return toast('任务已结束或不存在')
 if(view.practice&&(!canStudy(c)||!c.practice||!student(c).exam))return toast('请重新检查课程与考试进度')
 if(t.block)return toast('仍有未处理的异常，无法完成')
 if(!valid(a)||t.v!=a.v||t.done.length!=a.steps.length)return toast('请完成全部核验项目')
 const finish=()=>{t.closed=today();t.snapshot=[...a.steps];t.state='已交付';t.events.push('全部项目确认完成')}
 if(view.practice)return commitWorkflow(()=>{finish();student(c).passed=today();recordPractice(c)},()=>{nav('course',{id:view.practice},true);toast('实操通过，学习档案已更新')})
 finish()
 notify('DEL-'+t.id+' 已完成交付',null,'work');render(true);toast('演示交付完成')
}
