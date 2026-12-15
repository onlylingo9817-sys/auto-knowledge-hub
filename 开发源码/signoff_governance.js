/* ========== 定向必签通知闭环 + 统一待维护工作台与课题池 ========== */

function signSource(a){return valid(a)&&!isRestricted(a)}
function signCurrent(s){return !!s&&signSource(doc(s.kbId))&&verCompatible(doc(s.kbId),s.v)}
function signTarget(s){return signCurrent(s)&&(current()[1]==='总部运营'?(isHQ()||s.positions.includes(myPosName())):s.positions.includes(current()[1]))}
function myPendingSignoffs(){
 return db.signoffs.filter(s=>signTarget(s)&&!db.signLogs.some(l=>l.signId===s.id&&l.person===db.person))
}

function signoffBannerHtml(){
 const pend=myPendingSignoffs()
 if(!pend.length)return ''
 const s=pend[0]
 return `<div class="signbanner"><div class="row">${ic('badge-check',22)}<div><b>待签收新政（${pend.length} 项）· ${esc(s.title)}</b><small>截止 ${esc(s.due)} · 请阅读核心口径与合规红线并确认掌握</small></div></div>${btn('openSignRead','立即阅读并签收','check','primary',s.id)}</div>`
}

function signProgress(s){
 const targets=people.map((p,i)=>({i,name:p[0],pos:p[1]})).filter(p=>s.positions.includes(p.pos))
 const signedIds=new Set(db.signLogs.filter(l=>l.signId==s.id).map(l=>l.person))
 const done=targets.filter(t=>signedIds.has(t.i))
 return {targets,done,rate:targets.length?Math.round(100*done.length/targets.length):100}
}

function openSignRead(id){
 const s=db.signoffs.find(x=>x.id==id),a=doc(s?.kbId)
 if(!signCurrent(s)||(!signTarget(s)&&!maySeePage('signoff')))return toast('来源已变更或任务不可用')
 const signed=db.signLogs.some(l=>l.signId==s.id&&l.person==db.person)
 const cityTip=ctx.area!='全国'&&a.regionNotes?.[ctx.area]?`<div class="tipinline">📍 ${esc(ctx.area)}贴士：${esc(a.regionNotes[ctx.area])}</div>`:''
 const roleTip=a.roleNotes?.[myPosName()]?`<div class="tipinline">👤 ${esc(myPosName())}提示：${esc(a.roleNotes[myPosName()])}</div>`:''
 openModal('必签新政 · '+s.id,`<h3>${esc(s.title)}</h3><div class="muted spacing">关联知识 KB-${a.id} v${esc(a.v)} · 截止 ${esc(s.due)} · 当前身份：${people[db.person].join(' · ')}</div><div class="summary"><b>核心要求</b><p>${esc(s.summary||a.answer)}</p></div>${a.redline?`<div class="redline-box"><b>⚠️ 合规红线（必读）</b><p>${esc(a.redline)}</p></div>`:''}${cityTip}${roleTip}${btn('doc','查看知识原文','book-open','link blueText',a.id)}<div class="divider"></div>${!signTarget(s)||isHQ()||isManager()&&db.person!==roles.manager[2]?tag('当前仅预览，请切换为本人身份签收'):signed?tag('✓ 你已完成签收','teal'):row(btn('confirmSign','确认已阅读并掌握口径','check-check','primary',s.id),btn('close','稍后再签','','outline'))}`,true)
}

function confirmSign(id){
 const s=db.signoffs.find(x=>x.id===id)
 if(!signTarget(s)||isHQ()||isManager()&&db.person!==roles.manager[2])return toast('任务或知识版本已变更，无法签收')
 if(db.signLogs.some(l=>l.signId===id&&l.person===db.person))return toast('已签收')
 return commitWorkflow(()=>{
  db.signLogs.unshift({signId:id,v:s.v,person:db.person,name:current()[0],pos:current()[1],at:today()})
 },()=>{closeModal();render(true);toast('签收成功，已同步签收看板')})
}

function changeSignSource(select){
 const form=select.form,a=doc(select.value)
 const changed=[...form.querySelectorAll('input[name^="sp_"],input[name=title],textarea')].some(el=>
  el.type==='checkbox'?el.checked!==el.defaultChecked:el.value!==el.defaultValue)
 if(!signSource(a)||changed&&!confirm('更换来源将重新填写标题、摘要和目标岗位。继续吗？')){
  select.value=form.dataset.source;return
 }
 const due=form.elements.due.value
 openSignCreateModal(a.id)
 $('[data-f=createSignoff]').elements.due.value=due
}

function openSignCreateModal(kbId=''){
 if(!isHQ())return toast('仅总部可下发全员范围的必签')
 const list=live().filter(signSource)
 const a=kbId?list.find(d=>d.id==kbId):list[0]
 if(!a)return toast('暂无可发起必签的有效知识')
 openModal('发起定向必签通知（轻量强触达）',`<form data-f="createSignoff" data-source="${a.id}" data-version="${esc(a.v)}">${field('关联有效知识',`<select name="kbId" data-k="signSource">${list.map(d=>`<option value="${d.id}" ${d.id==a.id?'selected':''}>KB-${d.id} · ${esc(d.title)} (v${d.v})</option>`).join('')}</select>`)}${field('必签通知标题 *',input('title','【必签】'+a.title))}${field('目标岗位（多选）',`<div class="checkgrid">${ALL_POS_NAMES.map(p=>`<label class="chkchip"><input type="checkbox" name="sp_${esc(p)}" ${(a.positions||[]).includes(p)?'checked':''}>${esc(p)}</label>`).join('')}</div>`)}${field('截止日期 *',input('due',new Date(Date.parse(today())+5*864e5).toISOString().slice(0,10),'','date'))}${field('核心口径摘要 *',area('summary',a.answer,'提炼一线必须记住的要点与红线',3))}<button class="primary full spacing">立即下发定向必签</button></form>`,true)
}

function createSignoff(f,formEl){
 const a=doc(f.kbId)
 const positions=ALL_POS_NAMES.filter(p=>formEl.querySelector(`input[name="sp_${p}"]`)?.checked)
 if(!isHQ()||!signSource(a)||formEl.dataset.source!==f.kbId||a.v!==formEl.dataset.version)return toast('来源已变更，请重新选择')
 if(!f.title.trim()||!positions.length||!f.summary.trim()||!f.due||f.due<today())return toast('请填写标题、摘要、有效截止日期并选择目标岗位')
 const id='SG-'+String(db.signoffs.length+1).padStart(2,'0')
 return commitWorkflow(()=>{
  db.signoffs.unshift({id,kbId:a.id,v:a.v,title:f.title.trim(),positions,areas:['全国'],due:f.due,summary:f.summary.trim(),createdAt:today()})
  people.forEach((p,i)=>{if(positions.includes(p[1]))db.notices.unshift({text:'新必签通知 · '+f.title.trim(),recipient:i,signId:id,id:a.id,page:'learn'})})
 },()=>{closeModal();nav('signoff');toast('已下发定向必签')})
}

function signoffPage(){
 const pend=myPendingSignoffs()
 return pageHead('定向必签','下发重要政策与红线必签，跟踪各岗位签收进度。',isHQ()?btn('openSignCreate','发起必签','plus','primary'):'')+
 (pend.length?section('我的待签收任务 '+tag(pend.length+' 项待签','orange'),pend.map(s=>`<div class="record"><div><b>${esc(s.title)}</b><p class="muted">KB-${s.kbId} · 截止 ${esc(s.due)}</p></div>${btn('openSignRead','阅读并签收','check','primary',s.id)}</div>`).join('')):'')+
 section('全部必签任务与签收回执',db.signoffs.map(s=>{
  const pg=signProgress(s),a=doc(s.kbId)
  const logs=db.signLogs.filter(l=>l.signId==s.id)
  return `<div class="record"><div><div class="row">${tag(pg.rate+'% 已签',pg.rate>=80?'teal':'orange')}<b>${esc(s.title)}</b></div><p class="muted">覆盖岗位：${esc(s.positions.join('、'))} · 截止 ${esc(s.due)} · ${pg.done.length} / ${pg.targets.length} 人已签</p><div class="progress"><i style="width:${pg.rate}%"></i></div><p class="muted">最新回执：${logs.length?logs.slice(0,4).map(l=>`${l.name}(${l.pos}) ${l.at}`).join(' · '):'暂无签收记录'}</p></div><div class="row">${signCurrent(s)?btn('openSignRead','预览/签收','eye','outline',s.id):tag('旧版已停签')}${a?btn('doc','查看原文','book-open','link blueText',a.id):''}${isOwner()&&pg.done.length<pg.targets.length?btn('signToProject','未签转速通训','briefcase-business','light',s.id):''}</div></div>`
 }).join('')||empty('暂无必签任务'))
}

/* ========== 知识治理 · 反馈、到期与换版复核 ========== */
function tickets(){
 const sub=view.sub||'blind'
 const pendingTickets=db.tickets.filter(t=>visibleTicket(t)&&t.state!='已解决')
 const expDocs=db.docs.filter(a=>canEdit(a)&&(isExpired(a)||isExpiring(a)||isStale(a)||a.down>=3))
 const reviewDocs=db.docs.filter(a=>canEdit(a)&&a.trainReviewPending)
 const tabs=[
  ['blind','盲区与反馈工单',pendingTickets.length],
  ['health','到期与待复核',expDocs.length],
  ['sync','换版复核',reviewDocs.length]
 ]
 let body=''
 if(sub=='blind'){
  const tab=view.tab||'全部',tkQ=norm(view.tkQ||''),items=db.tickets.filter(visibleTicket).map(t=>({...t,status:t.state})),list=items.filter(t=>(tab=='全部'||t.state==tab)&&(!tkQ||norm(t.msg+t.kind+t.by).includes(tkQ)))
  const tkPg=paginate(list,'tkPg',10)
  body=`<section class="panel"><div class="filters">${filterBar(['全部','待受理','处理中','已解决'],items,tab)}<form class="inlineform" data-f="tkSearch">${input('q',view.tkQ||'','搜索盲区或工单内容')}<button aria-label="搜索">${ic('search')}</button></form></div><div class="divider"></div>${tkPg.slice.length?tkPg.slice.map(t=>`<div class="record ticket"><div><div class="row">${statusTag(t.state)}${tag(t.kind,t.kind=='合规风险举报'?'red':t.kind=='搜问盲区'?'orange':'blue')}<b>#${t.id}</b><small>${esc(t.by)} · ${esc(t.date)}${t.hits>1?' · 求助 '+t.hits+' 次':''}</small></div><p class="pre">${esc(t.msg)}</p>${t.doc&&doc(t.doc)?btn('doc','关联 '+esc(doc(t.doc).title)+' v'+t.v,'book-open','link blueText',t.doc):''}${t.response?'<div class="reply">处理结果 · '+esc(t.response)+'</div>':''}</div><div class="row">${t.state=='已解决'?(t.related?btn('doc','已发布知识','file-check-2','light',t.related):tag('已闭环','teal')):row(t.state=='待受理'?btn('accept','受理','check','light',t.id):'',isOwner()?btn('convert','补知识/QA','file-plus-2','light',t.id):'',isHQ()?btn('ticketToTopic','转培训课题池','lightbulb','outline',t.id):'',btn('resolve','回复解决','','outline',t.id))}</div></div>`).join(''):empty('暂无此状态的记录')}${tkPg.barHtml}</section>`
 }else if(sub=='health'){
  body=section('到期、待复核与低评分内容',expDocs.length?expDocs.map(a=>`<div class="record"><div><div class="row">${isExpired(a)?tag('已过期 · '+a.end,'red'):isExpiring(a)?tag('即将到期 · '+a.end,'orange'):isStale(a)?tag('待复核 · '+a.nextReviewAt,'orange'):tag('正常生效','teal')}${tag(tplOf(a).badge,tplOf(a).color)}${a.down>=3?tag('点踩 '+a.down,'red'):''}<b>${esc(a.title)}</b></div><p class="muted">KB-${a.id} · v${esc(a.v)} · ${esc(folderName(a.folder))} · 每 ${a.reviewCycle||90} 天复核</p></div><div class="row">${isStale(a)?btn('confirmFresh','确认有效','check','primary slim',a.id):btn('renew30','续期 30 天','calendar-clock','light slim',a.id)}${btn('edit','修订','pencil-line','outline slim',a.id)}${!a.recalled?btn('recall','熔断下架','triangle-alert','danger slim',a.id):''}</div></div>`).join(''):empty('暂无到期或待复核内容'))
 }else{
  body=section('知识换版待复核',reviewDocs.length?reviewDocs.map(a=>{
   const affKp=(a.kps||[]).join('、')||'未绑定'
   const affCls=db.classes.filter(c=>c.k==a.id&&!c.retired)
   return `<div class="record"><div><div class="row">${tag('换版待复核','orange')}<b>${esc(a.title)} · v${esc(a.v)}</b></div><p class="muted">关联知识点：${esc(affKp)} · 关联课程：${affCls.length} 门</p></div><div class="row">${reviewActions(a)}</div></div>`
  }).join(''):empty('暂无待复核的换版知识'))
 }
 return pageHead('反馈与到期','处理一线搜问盲区、内容纠错、临期与换版复核。',row(go('topics','培训课题池','lightbulb','outline'),btn('fb','提交反馈','plus','outline'),isOwner()?btn('newQa','快速录 QA','message-circle-question-mark','primary'):''))+
 `<div class="panel">${row(...tabs.map(([k,label,n])=>btn('hubSub',`${label}${n?' ('+n+')':''}`,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function newTopicModal(){
 openModal('提报新培训课题',`<form data-f="addTopic">${field('课题名称 *',input('title','','例如：YU7 露营模式与后备箱空间实测讲解'))}${field('关联知识点 (KP)',`<select name="kp">${db.kps.map(k=>`<option value="${k.id}">${k.id} · ${esc(k.name)}</option>`).join('')}</select>`)}${field('优先级',select('priority',['高','中','低'],'高'))}${field('预期业务指标 *',input('metric','','例如：展厅一次答对率提升至 92%'))}${field('痛点与数据依据 *',area('note','','例如：录音质检或盲区统计反映的问题',3))}<button class="primary full spacing">加入课题池</button></form>`)
}
function addTopic(f){
 if(!f.title.trim())return toast('请填写课题名称')
 db.topicsPool.unshift({id:'TP-'+String(db.topicsPool.length+1).padStart(2,'0'),title:f.title.trim(),src:'总部/门店提报',kp:f.kp,positions:['零售顾问'],metric:f.metric.trim()||'考核一次通过率 ≥ 90%',priority:f.priority,flow:'待评估',projectId:'',note:f.note.trim(),date:today()})
 save();closeModal();render(true);toast('已加入课题池')
}
function ticketToTopic(id){
 const t=db.tickets.find(x=>x.id==id)
 if(!t)return
 const tpId='TP-'+String(db.topicsPool.length+1).padStart(2,'0')
 db.topicsPool.unshift({id:tpId,title:t.msg.slice(0,36),src:'一线'+t.kind+' #'+t.id,kp:doc(t.doc)?.kps?.[0]||'KP-P01',positions:[t.pos||'零售顾问'],metric:'一线命中率与掌握度 ≥ 90%',priority:t.kind=='合规风险举报'?'高':'中',flow:'待评估',projectId:'',note:t.msg,date:today()})
 t.state='处理中';t.response='已转入课题池 '+tpId+' 评估立项'
 save();nav('topics',{},true);toast('已转入培训课题池 '+tpId)
}
