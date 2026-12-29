/* ========== 定向必签通知闭环 + 统一待维护工作台与课题池 ========== */

function signSource(a){return valid(a)&&!isRestricted(a)}
function signCurrent(s){return !!s&&!s.closed&&signSource(doc(s.kbId))&&verCompatible(doc(s.kbId),s.v)}
function pendingReviewDocs(){return db.docs.filter(a=>a.trainReviewPending&&(canEdit(a)||(valid(a)&&a.reviewAssigneeRole===whoAmI())))}
// 定向必签兼容两种目标：① 既有按岗位 positions；② 阅读催办闭环写入的精准人员 personIds（不破坏旧数据结构）
function signoffTargetsPerson(s,i,pos){
 const ids=Array.isArray(s?.personIds)?s.personIds.map(Number):null
 if(ids)return ids.includes(+i)
 const p=people[i]
 return (s?.positions||[]).includes(pos!==undefined?pos:(p?p[1]:''))
}
function signTarget(s){
 if(!signCurrent(s))return false
 if(Array.isArray(s.personIds))return s.personIds.map(Number).includes(+db.person)
 // 岗位精确匹配目标岗位：HQ/区域管理员若非目标岗位，不把监控项冒充本人待签强待办（与 badgeFor 红点口径一致）
 return (s.positions||[]).includes(current()[1])
}
function myPendingSignoffs(){
 return db.signoffs.filter(s=>signTarget(s)&&!db.signLogs.some(l=>l.signId===s.id&&l.person===db.person))
}

function signoffBannerHtml(){
 const pend=myPendingSignoffs()
 if(!pend.length)return ''
 const s=pend[0]
 return `<div class="signbanner"><div class="row">${ic('badge-check',22)}<div><b>待签收新政（${pend.length} 项）· ${esc(s.title)}</b><small>截止 ${esc(s.due)} · 请阅读核心口径与合规红线并确认掌握</small></div></div><div class="row wrap" style="gap:8px">${btn('go','我的必签','arrow-right','outline slim','mySignoff')}${btn('openSignRead','立即阅读并签收','check','primary',s.id)}</div></div>`
}

function signProgress(s){
 const kb=doc(s.kbId)
 const targets=people.map((p,i)=>({i,name:p[0],pos:p[1]})).filter(p=>signoffTargetsPerson(s,p.i,p.pos)&&(!kb||personAllows(kb,p.i))&&(typeof personInScope!=='function'||personInScope(p.i)))
 const signedIds=new Set(db.signLogs.filter(l=>l.signId==s.id).map(l=>+l.person))
 const done=targets.filter(t=>signedIds.has(t.i))
 return {targets,done,rate:targets.length?Math.round(100*done.length/targets.length):null}
}

function signoffQuizKp(s){
 const a=doc(s?.kbId)
 const cand=[...(a?.kps||[])]
 if(!cand.length){
  const byDoc=(db.diagQuestions||[]).find(q=>q.kb===s?.kbId&&typeof assetCurrent==='function'&&assetCurrent(q))
  if(byDoc?.kp)cand.push(byDoc.kp)
 }
 if(typeof diagnosticItems==='function'){
  for(const kp of cand){
   if(diagnosticItems(kp,{miniCount:3,kbId:s?.kbId||0,source:'signoff_quiz'}).length)return kp
  }
  if(s?.kbId&&diagnosticItems('',{miniCount:3,kbId:s.kbId,source:'signoff_quiz'}).length)return ''
 }
 return ''
}

function openSignQuizPrompt(s,quizKp){
 const kpObj=quizKp?(db.kps||[]).find(k=>k.id===quizKp):null
 const kpLabel=kpObj?`${kpObj.id} · ${kpObj.name}`:'当前必签关联知识点'
 const qCnt=typeof diagnosticItems==='function'?diagnosticItems(quizKp,{miniCount:3,kbId:s?.kbId||0,source:'signoff_quiz'}).length:0
 const cntTxt=qCnt?`${qCnt} 题`:''
 openModal('签收完成 · 随堂小测巩固',`
  <div class="summary" style="margin-top:0"><b>✓ 已完成签收并同步回执</b><p style="margin:6px 0 0">《${esc(s.title)}》签收记录已落盘。建议立即完成 ${cntTxt}随堂小测，巩固核心口径与红线。</p></div>
  <div class="sign-quiz-cta">
   <div class="row wrap" style="gap:6px">${tag('一线极简闭环','orange')}${tag(kpLabel,'purple')}</div>
   <p class="muted" style="margin:0">答错题目将自动记入「错题本」并生成补训待办，复测达标后自动核销。</p>
   <div class="row wrap" style="gap:8px">${btn('openSignQuiz',`立即完成 ${cntTxt}随堂小测`,'gauge','primary',s.id+'|'+(quizKp||''))}${btn('close','稍后再测','','outline')}</div>
  </div>
 `)
}

function openSignRead(id){
 const s=db.signoffs.find(x=>x.id==id),a=doc(s?.kbId)
 if(!signCurrent(s)||(!signTarget(s)&&!maySeePage('signoff')))return toast('来源已变更或任务不可用')
 const isTask=s.kind==='task'
 const signLog=db.signLogs.find(l=>l.signId==s.id&&l.person==db.person)
 const signed=!!signLog
 const sub=(s.submissions||{})[db.person]
 const cityTip=ctx.area!='全国'&&a.regionNotes?.[ctx.area]?`<div class="tipinline">📍 ${esc(ctx.area)}贴士：${esc(a.regionNotes[ctx.area])}</div>`:''
 const roleTip=a.roleNotes?.[myPosName()]?`<div class="tipinline">👤 ${esc(myPosName())}提示：${esc(a.roleNotes[myPosName()])}</div>`:''
 const targetRole=Object.keys(roles).find(k=>s.positions.includes(roles[k][4]))
 const quizKp=signed?signoffQuizKp(s):''
 const quizCnt=(signed&&typeof diagnosticItems==='function')?diagnosticItems(quizKp,{miniCount:3,kbId:s?.kbId||0,source:'signoff_quiz'}).length:0
 const signedActHtml=signLog?.quizPassed
  ?row(tag('✓ 你已完成签收','teal'),tag('随堂小测已通过 ✓','teal'),quizCnt?btn('openSignQuiz','重测复习','refresh-cw','link blueText',s.id+'|'+quizKp):'')
  :row(tag('✓ 你已完成签收','teal'),quizCnt?btn('openSignQuiz',`立即完成 ${quizCnt} 题随堂小测`,'gauge','light slim',s.id+'|'+quizKp):'')
 const actHtml=!signTarget(s)||isHQ()||isManager()&&db.person!==roles.manager[2]
  ?row(tag('当前仅预览，请切换为本人身份操作'),targetRole?btn('switchActor','切换为「'+roles[targetRole][0]+'」处理','user-round','light slim',targetRole):'')
  :isTask
   ?(sub?.status==='verified'?tag('✓ 任务交付物已核验通过','teal'):`<form data-f="submitTaskSignoff"><input type="hidden" name="signId" value="${esc(s.id)}">${field('任务交付物与执行说明 *',area('deliverable',sub?.text||'','例如：已完成全店晨会宣贯，附会议记录/现场核验结果说明…',3))}${field('附件凭证名称（选填）',input('fileName',sub?.file||'','例如：晨会签到表.pdf 或 展厅陈列实拍.jpg'))}${sub?.status==='rejected'?`<div class="warn" style="margin:6px 0">退回原因：${esc(sub.reason||'请补充具体交付结果')}</div>`:''}<div class="row spacing"><button class="primary">${ic('send',14)}提交任务交付物</button>${btn('close','稍后处理','','outline')}</div></form>`)
   :(signed?signedActHtml:row(btn('confirmSign','确认已阅读并掌握口径','check-check','primary',s.id),btn('close','稍后再签','','outline')))
 openModal((isTask?'任务下发 · ':'必签新政 · ')+s.id,`<h3>${esc(s.title)}</h3><div class="muted spacing">${isTask?'类型：执行任务（需交结果并核验）':'类型：通知确认（已知悉）'} · 关联知识 KB-${a.id} v${esc(a.v)} · 截止 ${esc(s.due)} · 当前身份：${people[db.person].slice(0,3).join(' · ')}</div><div class="summary"><b>${isTask?'任务要求与交付标准':'核心要求'}</b><p>${esc(s.summary||a.answer)}</p></div>${a.redline?`<div class="redline-box"><b>⚠️ 合规红线（必读）</b><p>${esc(a.redline)}</p></div>`:''}${cityTip}${roleTip}${btn('readDocSrc','查看知识原文','book-open','link blueText',a.id+'|定向必签')}<div class="divider"></div>${actHtml}`,true)
}

function confirmSign(id){
 const s=db.signoffs.find(x=>x.id===id)
 if(!signTarget(s)||isHQ()||isManager()&&db.person!==roles.manager[2])return toast('任务或知识版本已变更，无法签收')
 if(db.signLogs.some(l=>l.signId===id&&l.person===db.person))return toast('已签收')
 return commitWorkflow(()=>{
  db.signLogs.unshift({signId:id,v:s.v,person:db.person,name:current()[0],pos:current()[1],at:today()})
 },()=>{
  closeModal();render(true);toast('签收成功，已同步签收看板')
  if(typeof diagnosticItems==='function'){
   const quizKp=signoffQuizKp(s)
   if(diagnosticItems(quizKp,{miniCount:3,kbId:s?.kbId||0,source:'signoff_quiz'}).length)openSignQuizPrompt(s,quizKp)
  }
 })
}

function changeSignSource(select){
 const form=select.form,a=doc(select.value)
 const changed=[...form.querySelectorAll('input[name^="sp_"],input[name=title],textarea')].some(el=>
  el.type==='checkbox'?el.checked!==el.defaultChecked:el.value!==el.defaultValue)
 if(!signSource(a)||changed&&!confirm('更换来源将重新填写标题、摘要和目标岗位。继续吗？')){
  select.value=form.dataset.source;return
 }
 const due=form.elements.due.value
 view.signCreateKbId=a.id
 render(true)
 const nextForm=$('[data-f=createSignoff]')
 if(nextForm&&due)nextForm.elements.due.value=due
}

function fmtSignoffReachText(r){
 if(!r)return ''
 const base=`实时预计命中：<b>${r.count}</b> 人 · <b>${r.stores}</b> 家门店`
 return r.noStoreCount>0?`${base} · 含 <b>${r.noStoreCount}</b> 名非门店岗位`:base
}
function signoffReachPreview(formEl){
 if(!formEl)return ''
 const pos=[...formEl.querySelectorAll('input[name^="sp_"]:checked')].map(el=>el.name.slice(3))
 const reg=formEl.querySelector('[name="sgRegion"]')?.value||'全部'
 const prov=formEl.querySelector('[name="sgProvince"]')?.value||'全部'
 const ch=formEl.querySelector('[name="sgChannel"]')?.value||'全部'
 const stType=formEl.querySelector('[name="sgStoreType"]')?.value||'全部'
 const storeQ=norm(formEl.querySelector('[name="sgStoreQ"]')?.value||'')
 const matched=people.map((p,i)=>({p,i})).filter(({p,i})=>{
  if(p[1]==='总部运营'||p[1]==='区域培训老师')return false
  if(!pos.includes(p[1]))return false
  const sm=typeof storeMetaOf==='function'?storeMetaOf(p[2]):{region:cityToRegion(p[3]),province:personProvince(i),channel:'direct',storeType:'experience'}
  if(reg!=='全部'&&sm.region!==reg)return false
  if(prov!=='全部'&&sm.province!==prov)return false
  if(ch!=='全部'&&sm.channel!==ch)return false
  if(stType!=='全部'&&sm.storeType!==stType)return false
  if(storeQ&&!norm(p[2]+p[3]+sm.province).includes(storeQ))return false
  return true
 })
 const isNoSt=({p,i})=>typeof isNoStorePerson==='function'?isNoStorePerson(i):(!p[2]||p[2]==='无固定门店')
 const noStoreCount=matched.filter(isNoSt).length
 const stores=new Set(matched.filter(x=>!isNoSt(x)).map(x=>x.p[2]).filter(Boolean)).size
 return {count:matched.length,stores,noStoreCount,indices:matched.map(x=>x.i)}
}
function openSignCreateModal(kbId=''){
 if(!isHQ())return toast('仅总部可下发全员范围的必签')
 const list=live().filter(signSource)
 const a=kbId?list.find(d=>d.id==kbId):list[0]
 if(!a)return toast('暂无可发起必签的有效知识')
 closeModal()
 nav('signoff',{signView:'create',signCreateKbId:a.id})
}
function signCreatePage(){
 if(!isHQ())return pageHead('发起定向通知 / 任务下发','仅总部可下发全员范围的必签。',btn('signCreateBack','返回必签管理','arrow-left','outline slim'))
 const list=live().filter(signSource)
 const kbId=view.signCreateKbId||list[0]?.id
 const a=kbId?list.find(d=>d.id==kbId):list[0]
 if(!a)return pageHead('发起定向通知 / 任务下发','暂无可发起必签的有效知识。',btn('signCreateBack','返回必签管理','arrow-left','outline slim'))
 const allProvs=['全部',...new Set(people.map((_,i)=>personProvince(i)).filter(p=>p&&p!=='全国'&&p!=='未分配省份'))]
 const defPos=(a.positions||[])
 const initMatched=people.map((p,i)=>({p,i})).filter(({p})=>p[1]!=='总部运营'&&p[1]!=='区域培训老师'&&defPos.includes(p[1]))
 const isNoSt=({p,i})=>typeof isNoStorePerson==='function'?isNoStorePerson(i):(!p[2]||p[2]==='无固定门店')
 const initNoStore=initMatched.filter(isNoSt).length
 const initStores=new Set(initMatched.filter(x=>!isNoSt(x)).map(x=>x.p[2]).filter(Boolean)).size
 const initReachTxt=fmtSignoffReachText({count:initMatched.length,stores:initStores,noStoreCount:initNoStore})
 const defDue=new Date(Date.parse(today())+5*864e5).toISOString().slice(0,10)
 return pageHead('发起定向通知 / 任务下发','按组织范围与岗位规则精准圈人，右侧常驻实时命中人数预览，确认无误后一键下发。',btn('signCreateBack','返回必签管理','arrow-left','outline slim'))+
 `<form data-f="createSignoff" data-source="${a.id}" data-version="${esc(a.v)}" class="sg-create-page">
  <div class="sg-create-page-grid">
   <div class="sg-create-main">
    <section class="panel">
     <h3 style="margin:0 0 8px">基本信息</h3>
     ${field('关联有效知识',`<input type="search" class="sel-filter-inp" data-k="kbSelectFilter" placeholder="搜索知识编号 / 标题 / 车型…" autocomplete="off" aria-label="筛选关联知识"><select name="kbId" data-k="signSource">${list.map(d=>`<option value="${d.id}" data-q="${esc(norm('KB-'+d.id+' '+d.title+' '+(d.cars||[d.m]).join(' ')))}" ${d.id==a.id?'selected':''}>KB-${d.id} · ${esc(d.title)} (v${d.v})</option>`).join('')}</select>`)}
     <div class="twocol">
      ${field('下发模式',`<select name="kind"><option value="notice">通知确认（接收人确认“已知悉”）</option><option value="task">任务到人（接收人提交交付物 + 发起人核验）</option></select>`)}
      ${field('截止日期 *',input('due',defDue,'','date'))}
     </div>
     ${field('标题 *',input('title','【必签】'+a.title))}
     ${field('核心口径摘要 / 交付物要求 *',area('summary',a.answer,'提炼一线必须记住的要点、红线或需提交的交付物说明',4))}
    </section>
    <section class="panel">
     <h3 style="margin:0 0 8px">圈选范围与目标岗位</h3>
     ${field('条件规则圈选（可选；默认全国直营/授权全业态）',`<div class="sg-rule-grid"><select name="sgRegion" data-k="sgRule" aria-label="大区"><option value="全部">全部大区</option>${REGION_LIST.map(r=>`<option value="${esc(r)}">${esc(r)}大区</option>`).join('')}</select><select name="sgProvince" data-k="sgRule" aria-label="省份">${allProvs.map(pr=>`<option value="${esc(pr)}">${pr==='全部'?'全部省份':esc(pr)}</option>`).join('')}</select><select name="sgChannel" data-k="sgRule" aria-label="渠道"><option value="全部">全部渠道</option><option value="direct">仅直营门店</option><option value="authorized">仅授权经销</option></select><select name="sgStoreType" data-k="sgRule" aria-label="门店类型"><option value="全部">全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}">${esc(v.label)}</option>`).join('')}</select><input type="search" name="sgStoreQ" data-k="sgRule" class="sg-rule-q" placeholder="按门店名/城市关键词圈选…"></div>`)}
     ${field('目标岗位（多选）',`<div class="checkgrid">${ALL_POS_NAMES.map(p=>`<label class="chkchip"><input type="checkbox" name="sp_${esc(p)}" data-k="sgRule" ${defPos.includes(p)?'checked':''}>${esc(p)}</label>`).join('')}</div>`)}
    </section>
   </div>
   <aside class="sg-create-aside panel">
    <h3 style="margin:0 0 10px">实时命中预览与下发</h3>
    <div id="sgReachPreview" class="scope-reach" style="margin:0 0 12px">${initReachTxt}</div>
    <p class="muted" style="font-size:12.5px;margin:0 0 14px;line-height:1.55">系统将按上方大区、省份、渠道、门店类型及目标岗位实时计算命中范围，并向命中人员同步必签提醒。</p>
    <div class="sg-create-aside-acts">
     <button type="submit" class="primary full">立即定向下发</button>
     ${btn('signCreateBack','取消并返回','','outline full')}
    </div>
   </aside>
  </div>
 </form>`
}

function createSignoff(f,formEl){
 const a=doc(f.kbId)
 const positions=ALL_POS_NAMES.filter(p=>formEl.querySelector(`input[name="sp_${p}"]`)?.checked)
 if(!isHQ()||!signSource(a)||formEl.dataset.source!==f.kbId||a.v!==formEl.dataset.version)return toast('来源已变更，请重新选择')
 if(!f.title.trim()||!positions.length||!f.summary.trim()||!f.due||f.due<today())return toast('请填写标题、摘要、有效截止日期并选择目标岗位')
 const reg=f.sgRegion||'全部',prov=f.sgProvince||'全部',ch=f.sgChannel||'全部',stType=f.sgStoreType||'全部',storeQ=(f.sgStoreQ||'').trim()
 const narrowed=(reg!=='全部'||prov!=='全部'||ch!=='全部'||stType!=='全部'||!!storeQ)
 const reach=narrowed?signoffReachPreview(formEl):null
 if(narrowed&&!reach.count)return toast('当前筛选条件命中 0 人，请放宽大区/门店/渠道或岗位条件')
 const maxId=Math.max(0,...db.signoffs.map(x=>parseInt(String(x.id||'').replace(/^SG-/,''),10)||0))
 const id='SG-'+String(maxId+1).padStart(2,'0')
 const kind=f.kind==='task'?'task':'notice'
 const areas=reg!=='全部'?[reg]:['全国']
 const rec={id,kind,kbId:a.id,v:a.v,title:f.title.trim(),positions,areas,due:f.due,summary:f.summary.trim(),createdAt:today(),submissions:{}}
 if(narrowed){
  rec.personIds=reach.indices
  rec.ruleMeta={region:reg,province:prov,channel:ch,storeType:stType,storeQ}
 }
 return commitWorkflow(()=>{
  db.signoffs.unshift(rec)
  people.forEach((p,i)=>{
   const hit=narrowed?reach.indices.includes(i):positions.includes(p[1])
   if(hit)db.notices.unshift({text:(kind==='task'?'新执行任务 · ':'新必签通知 · ')+f.title.trim(),recipient:i,signId:id,id:a.id,page:'mySignoff'})
  })
 },()=>{closeModal();nav('signoff',{signView:''});toast(kind==='task'?'已下发定向执行任务':'已下发定向必签')})
}

function submitTaskSignoff(f){
 const s=db.signoffs.find(x=>x.id===f.signId)
 if(!s||!signCurrent(s)||!signTarget(s)||isHQ()||(isManager()&&db.person!==roles.manager[2]))return toast('任务已关闭、版本已变更或当前仅预览身份，无法提交')
 if(!f.deliverable?.trim())return toast('请填写执行说明与交付物内容')
 s.submissions||={}
 s.submissions[db.person]={text:f.deliverable.trim(),file:(f.fileName||'').trim(),at:today(),status:'pending',name:current()[0],pos:current()[1]}
 save();closeModal();render(true);toast('任务交付物已提交，等待发起人核验')
}
function verifyTaskSignoff(signId,personIdx,ok,reason){
 if(!isOwner())return toast('仅总部运营或内容负责人可核验任务交付物')
 const s=db.signoffs.find(x=>x.id===signId),sub=s?.submissions?.[personIdx]
 if(!s||!sub)return
 if(ok){
  sub.status='verified';sub.verifiedAt=today()
  if(!db.signLogs.some(l=>l.signId===s.id&&l.person==personIdx)){
   db.signLogs.unshift({signId:s.id,v:s.v,person:+personIdx,name:sub.name,pos:sub.pos,at:today()})
  }
  toast('已核验通过：'+sub.name)
 }else{
  const r=reason!==undefined?reason:prompt('请输入退回原因（将通知提交人）：','请补充具体执行凭证')
  if(r===null||!r.trim())return toast('已取消退回')
  sub.status='rejected';sub.reason=r.trim()
  db.notices.unshift({text:'任务核验退回 · '+s.title+'（'+sub.reason+'），请重新提交交付物',recipient:+personIdx,signId:s.id,page:'mySignoff'})
  toast('已打回重交')
 }
 save();render(true)
}
function closeSignoff(id){
 if(!isHQ())return toast('仅总部运营可撤回或关闭必签任务')
 const s=db.signoffs.find(x=>x.id===id)
 if(!s)return toast('未找到该必签任务')
 if(s.closed)return toast('该任务已关闭')
 if(!confirm(`确认撤回并关闭「${s.title}」？关闭后一线将停止签收，历史回执保留。`))return
 s.closed=true;s.closedAt=today()
 save();render(true);toast('已撤回并关闭必签任务 '+s.id)
}
function remindSignoffByManager(signId,storeName=''){
 if(!(isHQ()||isManager()||isRegional()))return toast('无权限')
 const s=db.signoffs.find(x=>x.id===signId);if(!s)return {created:0,skipped:0,stores:0}
 const pg=signProgress(s)
 const pending=pg.targets.filter(t=>!pg.done.some(d=>d.i===t.i)&&personInScope(t.i)&&(!storeName||(people[t.i]?.[2]||'')===storeName))
 if(!pending.length){toast('当前门店没有待催办的未签人员');return {created:0,skipped:0,stores:0}}
 const byStore=new Map()
 pending.forEach(t=>{
  const st=people[t.i]?.[2]||'未分配门店'
  if(!byStore.has(st))byStore.set(st,[])
  byStore.get(st).push(t)
 })
 const day=today()
 let created=0,skipped=0
 for(const [st,list] of byStore.entries()){
  const dup=db.notices.some(n=>n.kind==='sign_mgr_remind'&&n.signId===s.id&&n.store===st&&n.at===day)
  if(dup){skipped++;continue}
  const mgrIdx=people.findIndex(p=>p[2]===st&&p[1]==='门店店长')
  const recipient=mgrIdx>=0?mgrIdx:(roles.hq?.[2]??10)
  const names=list.slice(0,4).map(t=>t.name).join('、')+(list.length>4?'等':'')
  db.notices.unshift({text:`【门店必签催办 · ${st}】${s.title} 仍有 ${list.length} 人未签（${names}），截止 ${s.due}`,recipient,signId:s.id,id:s.kbId,page:'signoff',kind:'sign_mgr_remind',store:st,at:day})
  created++
 }
 if(created)save()
 render(true)
 toast(`已按店长聚合发出 ${created} 条门店汇总催办（跳过同日已发 ${skipped} 店）`)
 return {created,skipped,stores:byStore.size}
}
function remindSignoff(id){
 if(!(isHQ()||isManager()||isRegional()))return toast('无权发起催办提醒')
 const s=db.signoffs.find(x=>x.id===id);if(!s||s.closed)return toast('该任务已关闭或不存在')
 const pg=signProgress(s)
 const pending=pg.targets.filter(t=>!pg.done.some(d=>d.i===t.i))
 pending.forEach(t=>db.notices.unshift({text:`⏰ 飞书催办提醒：${s.title} 将于 ${s.due} 截止，请尽快完成`,recipient:t.i,signId:s.id,id:s.kbId,page:'mySignoff'}))
 save();render(true);toast(`已向 ${pending.length} 位未完成人员发送截止前催办通知`)
}

function mySignoffPage(){
 const pend=myPendingSignoffs()
 const myLogs=(db.signLogs||[]).filter(l=>l.person===db.person)
 const isPreviewRole=isHQ()||(isManager()&&db.person!==roles.manager[2])
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 return pageHead('我的必签','查看需本人确认的新政口径、完成签收与 3 题随堂小测，以及历史已签记录。',
  maySeePage('signoff')?btn('go','去必签管理后台 ↗','arrow-up-right','outline slim','signoff'):''
 )+
 (isPreviewRole?`<div class="summary" style="margin-bottom:14px"><b>当前为管理视角预览（${esc(roles[whoAmI()][0])}）</b><p style="margin:4px 0 0">如需体验一线员工签收与 3 题随堂小测，可点击顶栏切换身份为零售顾问/试驾/交付等一线岗位。</p></div>`:'')+
 section('待签收新政与执行任务 '+tag(pend.length+' 项待办',pend.length?'orange':'teal'),
  pend.length?pend.map(s=>{
   const a=doc(s.kbId)
   const actTxt=isPreviewRole?'预览内容':(s.kind==='task'?'提交交付物':'立即阅读并签收')
   const metaLine=fl
    ?`${a?.title?`依据：《${esc(a.title)}》 v${esc(s.v)} · `:''}截止 ${esc(s.due)}`
    :`关联知识 KB-${s.kbId} v${esc(s.v)} · 截止 ${esc(s.due)}`
   return `<div class="record"><div><div class="row wrap" style="gap:6px">${tag(s.kind==='task'?'执行任务':'已知悉必签',s.kind==='task'?'purple':'blue')}<b>${esc(s.title)}</b></div><p class="muted">${metaLine}</p><p style="margin:4px 0 0;font-size:13px">${esc((s.summary||a?.answer||'').slice(0,110))}</p></div><div class="row wrap" style="gap:6px">${a?btn('doc','查看原文','book-open','outline slim',a.id):''}${btn('openSignRead',actTxt,isPreviewRole?'eye':'check','primary slim',s.id)}</div></div>`
  }).join(''):empty('当前没有待签收的新政或任务','所有必签新政已确认完成，可随时在下方回看历史已签记录或进行随堂小测。')
 )+
 section(`历史已签记录（${myLogs.length}）`,
  (()=>{
   const msQ=norm(view.mySignQ||'')
   const shownLogs=msQ?myLogs.filter(l=>{const s=db.signoffs.find(x=>x.id===l.signId);const a=s?.kbId?doc(s.kbId):null;return norm((s?.title||'')+' '+(a?.title||'')+' '+(l.signId||'')+' KB-'+(s?.kbId||'')).includes(msQ)}):myLogs
   const searchBar=myLogs.length>5?`<div class="between wrap" style="gap:8px;margin-bottom:10px"><small class="muted">共 ${shownLogs.length} 条记录</small><form class="inlineform${view.mySignQ?' has-clear':''}" data-f="mySignSearch">${input('q',view.mySignQ||'',fl?'搜已签标题或依据':'搜已签标题 / KB 编号')}${view.mySignQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="mySignQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form></div>`:''
   return searchBar+(shownLogs.length?shownLogs.map(l=>{
    const s=db.signoffs.find(x=>x.id===l.signId)
    const a=s?.kbId?doc(s.kbId):null
    const cur=signCurrent(s)
    const quizKp=cur?signoffQuizKp(s):''
    const quizCnt=cur&&typeof diagnosticItems==='function'?diagnosticItems(quizKp,{miniCount:3,kbId:s?.kbId||0,source:'signoff_quiz'}).length:0
    const canQuiz=quizCnt>0
    const quizActHtml=l.quizPassed
     ?`${canQuiz?btn('openSignQuiz','重测复习','refresh-cw','link blueText',s.id+'|'+quizKp):''}`
     :`${canQuiz?btn('openSignQuiz',`${quizCnt} 题随堂小测`,'gauge','light slim',s.id+'|'+quizKp):''}`
    const refPart=fl?(a?.title?` · 依据：《${esc(a.title)}》`:''):(s?.kbId?` · 关联 KB-${s.kbId}`:'')
    return `<div class="record"><div><div class="row wrap" style="gap:6px">${tag('已签收','teal')}${l.quizPassed?tag('随堂小测已通过 ✓','teal'):''}<b>${esc(s?.title||('必签 '+l.signId))}</b></div><p class="muted">签收时间：${esc(l.at)} · 版本 v${esc(l.v)}${refPart}${l.quizPassed&&l.quizScore!=null?` · 小测 ${l.quizScore} 分（${esc(l.quizAt||l.at)}）`:''}</p></div><div class="row wrap" style="gap:6px">${quizActHtml}${cur?btn('openSignRead','回看口径','eye','outline slim',s.id):tag('旧版归档','gray')}${s?.kbId&&valid(doc(s.kbId))?btn('doc','查看原文','book-open','link blueText',s.kbId):''}</div></div>`
   }).join(''):(myLogs.length?'<p class="muted">未找到匹配的已签记录。</p>':'<p class="muted">暂无历史已签记录，完成上方待签收后将自动沉淀于此。</p>'))
  })()
 )
}

function signoffPage(){
 if(view.signView==='create')return signCreatePage()
 const sigStatus=view.sigStatus||'全部',sigUrgent=view.sigUrgent||'全部',sigQ=norm(view.sigQ||'')
 const all=db.signoffs.map(s=>{
  const pg=signProgress(s),a=doc(s.kbId),isTask=s.kind==='task'
  const daysLeft=Math.ceil((Date.parse(s.due)-Date.parse(today()))/864e5)
  const urgent=s.closed?'已关闭':(pg.rate===null?'无命中':(pg.rate<100?(daysLeft<0?'已逾期':daysLeft<=1?'临期':'正常'):'已达标'))
  return {s,pg,a,isTask,daysLeft,urgent}
 }).filter(x=>isHQ()||x.pg.targets.length>0)
 const filtered=all.filter(x=>{
  if(sigStatus==='通知确认'&&x.isTask)return false
  if(sigStatus==='任务到人'&&!x.isTask)return false
  if(sigStatus==='未达标'&&(x.s.closed||x.pg.rate===null||x.pg.rate>=100))return false
  if(sigStatus==='已达标'&&(x.s.closed||x.pg.rate===null||x.pg.rate<100))return false
  if(sigUrgent==='临期或逾期'&&!['已逾期','临期'].includes(x.urgent))return false
  if(sigUrgent==='已逾期'&&x.urgent!=='已逾期')return false
  if(sigQ&&!norm((x.s.title||'')+' '+(x.s.id||'')+' KB-'+(x.s.kbId||'')+' '+(x.s.kbId||'')).includes(sigQ))return false
  return true
 })
 const sigDirty=sigStatus!=='全部'||sigUrgent!=='全部'||!!sigQ
 const sgPg=paginate(filtered,'sigPg',10)
 const filterBarHtml=`<div class="between wrap" style="gap:8px;margin-bottom:12px"><div class="row wrap" style="gap:6px">${['全部','未达标','已达标','通知确认','任务到人'].map(k=>btn('sigStatus',k,'','chip '+(sigStatus===k?'selected':''),k)).join('')}<select data-k="sigUrgent" aria-label="紧急度筛选"><option value="全部" ${sigUrgent==='全部'?'selected':''}>全部紧急度</option><option value="临期或逾期" ${sigUrgent==='临期或逾期'?'selected':''}>临期 / 已逾期</option><option value="已逾期" ${sigUrgent==='已逾期'?'selected':''}>仅已逾期</option></select>${sigDirty?btn('resetSigFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><div class="row wrap" style="gap:8px"><form class="inlineform${view.sigQ?' has-clear':''}" data-f="sigSearch">${input('q',view.sigQ||'','搜标题 / 关联 KB 编号')}${view.sigQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="sigQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form><small class="muted">共 ${filtered.length} 项</small></div></div>`
 const rowsHtml=sgPg.slice.map(({s,pg,a,isTask,daysLeft,urgent})=>{
  const logs=db.signLogs.filter(l=>l.signId==s.id&&personInScope(+l.person))
  const rateLabel=pg.rate===null?'无命中':(pg.rate+'% 完成')
  const urgentTag=s.closed?tag('已关闭/已撤回','gray'):(pg.rate===null?tag('当前范围 0 人','gray'):(pg.rate<100?(daysLeft<0?tag('已逾期','red'):daysLeft<=1?tag('距截止 ≤1 天','orange'):''):tag('全员已达标','teal')))
  const subs=Object.entries(s.submissions||{}).filter(([pIdx])=>personInScope(+pIdx))
  const subList=isTask&&subs.length?`<div style="margin-top:8px;display:flex;flex-direction:column;gap:6px">${subs.map(([pIdx,sub])=>`<div class="subcard" style="padding:8px 10px;margin:0"><div class="between wrap"><b>${esc(sub.name)} (${esc(sub.pos)}) · ${esc(sub.at)}</b><div class="row" style="gap:6px">${sub.status==='verified'?tag('核验通过','teal'):sub.status==='rejected'?tag('已打回','red'):tag('待核验','orange')}${isOwner()&&sub.status==='pending'?row(btn('verifyTaskOk','通过','check','primary slim',s.id+':'+pIdx),btn('verifyTaskNo','打回','undo-2','outline slim',s.id+':'+pIdx)):''}</div></div><p style="margin:4px 0 0;font-size:12.5px">${esc(sub.text)}${sub.file?` <span class="tag gray">📎 ${esc(sub.file)}</span>`:''}</p></div>`).join('')}</div>`:''
  // 按省分 / 门店聚合未签名单，方便大规模下快速定位滞后门店
  const pendingTargets=s.closed?[]:pg.targets.filter(t=>!pg.done.some(d=>d.i===t.i))
  const byStore=new Map()
  pendingTargets.forEach(t=>{
   const p=people[t.i]||[]
   const st=p[2]||'未分配门店',pr=personProvince(t.i)
   if(!byStore.has(st))byStore.set(st,{store:st,province:pr,cnt:0,names:[]})
   const item=byStore.get(st);item.cnt++;item.names.push(t.name)
  })
  const storeRank=[...byStore.values()].sort((a,b)=>b.cnt-a.cnt)
  const canMgrRemind=isHQ()||isManager()||isRegional()
  const drillHtml=pendingTargets.length?`<details class="sig-drill"><summary>按省分 / 门店查看未签排行（${pendingTargets.length} 人 · ${storeRank.length} 家门店）</summary><div class="sig-rank-list">${storeRank.slice(0,20).map(st=>`<div class="between wrap sig-rank-row"><span><b>${esc(st.store)}</b> <small class="muted">${esc(st.province)} · 未签 ${st.cnt} 人（${esc(st.names.slice(0,4).join('、'))}${st.names.length>4?'…':''}）</small></span>${canMgrRemind?btn('remindSignoffByManager','按店长催办','building-2','light slim',s.id+'|'+st.store):''}</div>`).join('')}</div></details>`:''
  return `<div class="record sig-record"><div><div class="row wrap">${tag(isTask?'任务到人':'已知悉通知',isTask?'purple':'blue')}${tag(rateLabel,pg.rate===null?'gray':(pg.rate>=80?'teal':'orange'))}${urgentTag}<b>${esc(s.title)}</b></div><p class="muted">覆盖岗位：${esc(s.positions.join('、'))}${s.ruleMeta?` · 范围：${esc([s.ruleMeta.region!=='全部'?s.ruleMeta.region:'',s.ruleMeta.province!=='全部'?s.ruleMeta.province:'',s.ruleMeta.channel!=='全部'?channelShort(s.ruleMeta.channel):'',s.ruleMeta.storeType!=='全部'?storeTypeShort(s.ruleMeta.storeType):''].filter(Boolean).join(' / ')||'全国')}`:''} · 截止 ${esc(s.due)} · ${pg.done.length} / ${pg.targets.length} 人已完成${s.closed&&s.closedAt?' · 已于 '+esc(s.closedAt)+' 关闭':''}</p><div class="progress"><i style="width:${pg.rate??0}%"></i></div><p class="muted">最新回执：${logs.length?logs.slice(0,4).map(l=>`${l.name}(${l.pos}) ${l.at}`).join(' · '):'暂无完成记录'}</p>${drillHtml}${subList}</div><div class="row wrap sig-record-acts" style="align-self:flex-start">${s.closed?tag('已停签','gray'):(signCurrent(s)?btn('openSignRead','预览/处理','eye','outline',s.id):tag('旧版已停签'))}${a?btn('doc','查看原文','book-open','link blueText',a.id):''}${!s.closed&&isOwner()&&pg.done.length<pg.targets.length?row(btn('remindSignoff','飞书催办','bell','light slim',s.id),btn('signToProject','未签转速通训','briefcase-business','light slim',s.id)):''}${!s.closed&&isHQ()?btn('closeSignoff','撤回/关闭','ban','outline slim',s.id):''}</div></div>`
 }).join('')
 return pageHead('必签管理','下发重要政策“已知悉”必签或“任务到人”交付物核验，监控全店签收率与临期催办。',row(btn('go','我的必签（消费视角）','eye','outline slim','mySignoff'),isHQ()?btn('openSignCreate','发起定向必签 / 任务','plus','primary'):''))+
 regionScopeBarHtml()+
 section('全部定向必签与全店签收率监控',filterBarHtml+(rowsHtml||empty('暂无匹配必签任务'))+sgPg.barHtml)
}

/* ========== 知识治理 · 反馈、到期与换版复核 ========== */
function ticketSeverity(t){
 if(t.kind==='合规风险举报'||(t.hits||0)>=5)return 'P0'
 if(t.kind==='内容纠错'||(t.hits||0)>=3)return 'P1'
 return 'P2'
}
function ticketSlaDays(t){
 if(!t)return 5
 if(t.kind==='合规风险举报'||ticketSeverity(t)==='P0')return 1
 if(t.kind==='内容纠错'||ticketSeverity(t)==='P1')return 3
 if(['搜问盲区','内容缺失'].includes(t.kind))return 7
 return 5
}
function ticketDueAt(t){
 if(!t)return today()
 if(t.dueAt)return t.dueAt
 const base=t.date||today()
 return typeof addDays==='function'?addDays(base,ticketSlaDays(t)):base
}
function ticketAssignee(t){
 if(!t)return '总部运营'
 if(t.assignee)return t.assignee
 const d=t.doc?doc(t.doc):null
 if(d?.folder&&typeof dirRuleOf==='function'){
  const dr=dirRuleOf(d.folder)
  if(dr?.owner)return dr.owner
 }
 return d?.owner||'总部运营'
}
function ticketOverdue(t){
 if(!t||t.state==='已解决')return false
 const due=ticketDueAt(t)
 return !!due&&today()>due
}
function ticketSlaBadge(t){
 if(!t||t.state==='已解决')return ''
 const due=ticketDueAt(t)
 const diff=Math.ceil((Date.parse(due)-Date.parse(today()))/864e5)
 if(diff<0)return tag(`处理已超期 ${Math.abs(diff)} 天（截止 ${due}）`,'red')
 if(diff===0)return tag(`今日到期（${due}）`,'orange')
 return tag(`剩 ${diff} 天 · 截止 ${due}`,diff<=1?'orange':'gray')
}
function openAssignTicketModal(id){
 if(!isOwner())return toast('仅总部运营或内容维护角色可指派工单负责人')
 const t=db.tickets.find(x=>x.id==id)
 if(!t)return toast('未找到工单')
 const curRole=t.assigneeRole||'hq'
 const curName=ticketAssignee(t)
 const candidates=['hq','tech','support','manager','regional'].filter(k=>roles[k])
 openModal('指派工单负责人 · #'+t.id,`<form data-f="assignTicketSave">
  <input type="hidden" name="id" value="${t.id}">
  <div class="summary" style="margin-bottom:10px"><b>[${esc(t.kind)}] #${t.id}</b><p style="margin:4px 0 0">${esc(t.msg)}</p><small class="muted">处理截止：${esc(ticketDueAt(t))}</small></div>
  ${field('责任角色 *',`<select name="assigneeRole">${candidates.map(k=>`<option value="${k}" ${curRole===k?'selected':''}>${esc(roles[k][0])}（${esc(roles[k][4])}）</option>`).join('')}</select>`)}
  ${field('责任人名称（选填，留空按角色名）',input('assignee',curName,'例如：林主编 / 技术支持组'))}
  ${field('调整处理截止日期（选填）',`<input type="date" name="dueAt" value="${esc(ticketDueAt(t))}">`)}
  <div class="row spacing"><button class="primary">确认指派</button>${btn('close','取消','','outline')}</div>
 </form>`)
}
function saveTicketAssign(f){
 if(!isOwner())return toast('无权指派工单负责人')
 const t=db.tickets.find(x=>x.id==f.id)
 if(!t)return toast('未找到工单')
 const roleKey=f.assigneeRole||'hq'
 const assignee=(f.assignee||'').trim()||roles[roleKey]?.[0]||'总部运营'
 const run=()=>{
  t.assignee=assignee
  t.assigneeRole=roleKey
  if(f.dueAt)t.dueAt=f.dueAt
  if(typeof syncTicketTaskAssignee==='function')syncTicketTaskAssignee(t.id,assignee,roleKey)
  if(f.dueAt&&typeof ensureTaskStore==='function'){
   ensureTaskStore().forEach(tk=>{if(tk.objectType==='ticket'&&String(tk.objectId)===String(t.id)&&isTaskOpen(tk))tk.dueAt=f.dueAt})
  }
  recordNotice(`工单 #${t.id} 已指派给 ${assignee}（处理截止 ${ticketDueAt(t)}）`,t.doc||0,'ticket')
 }
 if(typeof runTaskMutation==='function')return runTaskMutation(run,()=>{closeModal();render(true);toast(`工单 #${t.id} 已指派给 ${assignee}`)})
 run();save();closeModal();render(true);toast(`工单 #${t.id} 已指派给 ${assignee}`)
}
function feishuDigestModal(){
 const pending=db.tickets.filter(t=>visibleTicket(t)&&t.state!=='已解决')
 const p0=pending.filter(t=>ticketSeverity(t)==='P0').length
 const p1=pending.filter(t=>ticketSeverity(t)==='P1').length
 const ov=pending.filter(ticketOverdue).length
 const byOwner={}
 pending.forEach(t=>{
  const owner=ticketAssignee(t)
  ;(byOwner[owner]||=[]).push(t)
 })
 const freq=db.cfg?.feishuDigest||'每日 09:00'
 openModal('飞书待办反馈摘要预览（演示模拟）',`<div class="summary" style="margin-bottom:10px"><div class="row wrap" style="gap:8px"><b>飞书机器人定时摘要预览</b>${tag('演示模拟','orange')}${tag('推送频率：'+freq,'blue')}</div><p class="muted" style="margin:6px 0 0;font-size:12.5px">本预览与推送按钮仅作演示模拟：仅在本系统内生成摘要消息，不触发真实飞书机器人或外部群推送。预警天数与推送频率可在下方直接设置。</p><p style="margin:6px 0 0">当前视角（${esc(activeRegionScope())}）共有 <b>${pending.length}</b> 条待处理反馈：${tag('P0 紧急 '+p0,p0?'red':'gray')} ${tag('P1 重要 '+p1,p1?'orange':'gray')} ${tag('处理超期 '+ov,ov?'red':'gray')}</p></div>`+
  (Object.keys(byOwner).length?Object.entries(byOwner).map(([owner,list])=>`<div class="subcard spacing"><b>@${esc(owner)}（${list.length} 条待办）</b>${list.map(t=>`<p style="font-size:12.5px;margin:5px 0 0">${tag(ticketSeverity(t),ticketSeverity(t)==='P0'?'red':ticketSeverity(t)==='P1'?'orange':'blue')} ${ticketOverdue(t)?tag('超期','red'):''} #${t.id} · ${esc(t.msg.slice(0,48))} <small class="muted">（截止 ${esc(ticketDueAt(t))}）</small></p>`).join('')}</div>`).join(''):'<p class="muted">当前无待处理反馈，无需推送。</p>')+
  `<div class="row spacing">${pending.length?btn('sendFeishuDigest','立即模拟推送到飞书群','send','primary'):''}${btn('close','关闭','','outline')}</div>`+
  `<div id="kbGovSettings" style="margin-top:14px;border-top:1px dashed #e2e8f0;padding-top:12px">`+section('临期预警与摘要频率设置',`<p class="muted" style="margin:0 0 8px;font-size:12px">设置临期提前预警天数与飞书摘要推送频率（演示模拟）。</p><form data-f="saveKbGovCfg" class="row wrap" style="align-items:flex-end;gap:10px">${field('政策临期提前预警天数',input('expWarn',String(db.cfg?.expWarn||14),'','number'))}${field('飞书摘要推送频率（演示模拟）',select('feishuDigest',['每日 09:00','每周一 09:00','关闭'],db.cfg?.feishuDigest||'每日 09:00'))}<button type="submit" class="primary slim">保存预警与摘要配置</button></form>`)+`</div>`,true)
}
function ticketCardActionsHtml(t){
 if(t.state==='已解决')return t.related?btn('doc','已发布知识','file-check-2','light',t.related):tag('已闭环','teal')
 const moreItems=[
  isOwner()?btn('assignTicketModal','指派负责人','user-round','outline slim',t.id):'',
  isHQ()?btn('ticketToTopic','转培训课题池','lightbulb','outline slim',t.id):'',
  btn('resolve','回复解决','','outline slim',t.id)
 ].filter(Boolean).join('')
 const sec=isOwner()?btn('convert','补知识/QA','file-plus-2','light slim',t.id):btn('resolve','回复解决','check-circle','outline slim',t.id)
 const primary=t.state=='待受理'?btn('accept','受理','check','primary slim',t.id):btn('resolve','回复解决','check-circle','primary slim',t.id)
 const popOpen=String(view.tkMoreId)===String(t.id)
 return `<div class="row wrap ticket-main-acts" style="gap:6px;flex-wrap:nowrap">${primary}${sec}<div class="tk-more-wrap" style="position:relative">${btn('tkMoreToggle',ic('ellipsis',16),'','outline slim tk-more-btn',t.id,'更多操作')}${popOpen?`<div class="tk-more-pop" role="menu">${moreItems}</div>`:''}</div></div>`
}
function tickets(){
 const sub=view.sub||'blind'
 const pendingTickets=db.tickets.filter(t=>visibleTicket(t)&&t.state!='已解决')
 const expDocs=db.docs.filter(a=>canEdit(a)&&(isExpired(a)||isExpiring(a)||isStale(a)||a.down>=3))
 const reviewDocs=pendingReviewDocs()
 const tabs=[
  ['blind','盲区与反馈工单',pendingTickets.length],
  ['health','到期与待复核',expDocs.length],
  ['sync','换版复核',reviewDocs.length]
 ]
 const sevRank={P0:0,P1:1,P2:2}
 let body=''
 if(sub=='blind'){
  const tab=view.tab||'全部',tkQ=norm(view.tkQ||''),tkSev=view.tkSev||'全部',tkOverOnly=!!view.tkOverOnly
  const items=db.tickets.filter(visibleTicket).map(t=>({...t,status:t.state,sev:ticketSeverity(t),ov:ticketOverdue(t),ownerName:ticketAssignee(t),slaDue:ticketDueAt(t)}))
   .sort((a,b)=>(Number(a.state==='已解决')-Number(b.state==='已解决'))||(Number(b.ov)-Number(a.ov))||(sevRank[a.sev]-sevRank[b.sev])||((b.hits||0)-(a.hits||0))||String(b.date||'').localeCompare(String(a.date||'')))
  const list=items.filter(t=>(tab=='全部'||t.state==tab)&&(tkSev==='全部'||t.sev===tkSev)&&(!tkOverOnly||t.ov)&&(!view.tkCarFilter||(typeof ticketSpecificCarMatch==='function'&&ticketSpecificCarMatch(t,view.tkCarFilter)))&&(!tkQ||norm('#'+t.id+' '+t.id+' '+t.msg+t.kind+t.by+t.sev+t.ownerName).includes(tkQ)))
  const tkDirty=tab!=='全部'||tkSev!=='全部'||tkOverOnly||!!tkQ||!!view.tkCarFilter
  const tkPg=paginate(list,'tkPg',10)
  body=`<section class="panel"><div class="filters" style="gap:8px;flex-wrap:wrap"><div class="row wrap" style="gap:6px">${filterBar(['全部','待受理','处理中','已解决'],items,tab)}<select data-k="tkSev" aria-label="严重度筛选">${['全部','P0','P1','P2'].map(s=>`<option value="${s}" ${tkSev===s?'selected':''}>${s==='全部'?'全部严重度':s}</option>`).join('')}</select>${btn('toggleTkOverOnly','仅看已超期','','chip '+(tkOverOnly?'selected':''))}${view.tkCarFilter?btn('clearTkCarFilter','本车纠错：'+view.tkCarFilter+' ×','','chip selected',view.tkCarFilter,'点击清除车型纠错筛选'):''}${tkDirty?btn('resetTkFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><form class="inlineform${view.tkQ?' has-clear':''}" data-f="tkSearch">${input('q',view.tkQ||'','搜索盲区、严重度(P0/P1)或负责人')}${view.tkQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="tkQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form></div><div class="divider"></div>${tkPg.slice.length?tkPg.slice.map(t=>`<div class="record ticket"><div><div class="row wrap">${tag(t.sev,t.sev==='P0'?'red':t.sev==='P1'?'orange':'blue')}${ticketSlaBadge(t)}${statusTag(t.state)}${tag(t.kind,t.kind=='合规风险举报'?'red':t.kind=='搜问盲区'?'orange':'blue')}${tag('负责人：'+t.ownerName,'purple')}<b>#${t.id}</b><small>${esc(t.by)} · ${esc(t.date)}${t.hits>1?' · 求助 '+t.hits+' 次':''}</small></div><p class="pre">${esc(t.msg)}</p>${t.doc&&doc(t.doc)?btn('doc','关联 '+esc(doc(t.doc).title)+' v'+t.v,'book-open','link blueText',t.doc):''}${t.response?'<div class="reply">处理结果 · '+esc(t.response)+'</div>':''}</div><div class="ticket-acts-col">${ticketCardActionsHtml(t)}</div></div>`).join(''):empty('暂无此状态的记录')}${tkPg.barHtml}</section>`
 }else if(sub=='health'){
  const likedSet=new Set(db.likes||[])
  const validated=db.docs.filter(a=>canRead(a)&&effective(a)&&!(a.down>0)&&((a.hits||0)>=1500||likedSet.has(a.id))).sort((a,b)=>(b.hits||0)-(a.hits||0)).slice(0,5)
  body=section('到期、待复核与低评分内容',expDocs.length?expDocs.map(a=>`<div class="record"><div><div class="row">${isExpired(a)?tag('已过期 · '+a.end,'red'):isExpiring(a)?tag('即将到期 · '+a.end,'orange'):isStale(a)?tag('待复核 · '+a.nextReviewAt,'orange'):tag('正常生效','teal')}${tag(tplOf(a).badge,tplOf(a).color)}${a.down>=3?tag('👎 点踩 '+a.down,'red'):''}<b>${esc(a.title)}</b></div><p class="muted">KB-${a.id} · v${esc(a.v)} · ${esc(folderName(a.folder))} · 每 ${a.reviewCycle||90} 天复核${likedSet.has(a.id)?' · 👍 已赞':''} · 👎 ${a.down||0}</p></div><div class="row">${isStale(a)?btn('confirmFresh','确认有效','check','primary slim',a.id):btn('renew30','续期 30 天','calendar-clock','light slim',a.id)}${btn('edit','修订','pencil-line','outline slim',a.id)}${!a.recalled?btn('recall','熔断下架','triangle-alert','danger slim',a.id):''}</div></div>`).join(''):empty('暂无到期或待复核内容'))+
  section('一线好评佐证 · 内容有效证据',validated.length?validated.map(a=>`<div class="record"><div><div class="row">${tag('✓ 一线验证有效','teal')}${tag(tplOf(a).badge,tplOf(a).color)}<b>${esc(a.title)}</b></div><p class="muted">KB-${a.id} · v${esc(a.v)} · 阅读 ${a.hits||0} 次${likedSet.has(a.id)?' · 👍 已赞':''} · 👎 0</p></div>${btn('doc','查看原文','book-open','outline slim',a.id)}</div>`).join(''):'<p class="muted">暂无记录</p>')
 }else{
  body=section('知识换版待复核（按责任人分派与闭环）',reviewDocs.length?reviewDocs.map(a=>{
   const affKp=(a.kps||[]).join('、')||'未绑定'
   const affCls=db.classes.filter(c=>c.k==a.id&&!c.retired)
   const ra=typeof reviewAssets==='function'?reviewAssets(a):{courses:[],questions:[],drills:[],pending:0}
   const own=typeof reviewOwnerOf==='function'?reviewOwnerOf(a,null):{assignee:'总部运营',assigneeRole:'hq'}
   const linkedTasks=(db.tasks||[]).filter(tk=>tk.objectType==='doc'&&String(tk.objectId)===String(a.id)&&['review_course','review_question','review_drill'].includes(tk.type))
   const openTkCnt=linkedTasks.filter(tk=>typeof isTaskOpen==='function'&&isTaskOpen(tk)).length
   const diffOpen=+view.tkDiffDocId===+a.id
   const diffHtml=(diffOpen&&typeof aiDiffPanelHtml==='function')?aiDiffPanelHtml(a,'ticket'):''
   return `<div class="record" style="flex-direction:column;align-items:stretch"><div class="between wrap" style="gap:10px"><div><div class="row wrap">${tag('换版待复核','orange')}${tag('复核负责人：'+own.assignee,'purple')}${openTkCnt?tag(`任务待办 ${openTkCnt} 条`,'blue'):''}<b>${esc(a.title)} · v${esc(a.v)}</b></div><p class="muted">关联知识点：${esc(affKp)} · 待复核：课程 ${ra.courses.length} / 题目 ${ra.questions.length} / 演练 ${ra.drills.length}（总关联课程 ${affCls.length} 门）</p></div><div class="row wrap">${isOwner()?btn('kpDiffOpen',diffOpen?'收起差量查题':'AI 差量查题','sparkles','light slim',String(a.id)):''}${isHQ()||canEdit(a)?btn('assignReviewModal','分派复核人','user-round','outline slim',a.id):''}${reviewActions(a)}</div></div>${diffHtml}</div>`
  }).join(''):empty('暂无待复核的换版知识'))
 }
 return pageHead('反馈与工单','按严重度自动排序处理一线搜问盲区、内容纠错、临期与换版复核。',row(btn('feishuDigest','飞书待办摘要','send','outline'),btn('goTopicsPool','培训课题池','lightbulb','outline'),btn('fb','提交反馈','plus','outline'),isOwner()?btn('newQa','快速录 QA','message-circle-question-mark','primary'):''))+
 regionScopeBarHtml()+
 `<div class="panel">${row(...tabs.map(([k,label,n])=>btn('hubSub',`${label}${n?' ('+n+')':''}`,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function newTopicModal(){
 openModal('提报新培训课题',`<form data-f="addTopic">${field('课题名称 *',input('title','','例如：YU7 露营模式与后备箱空间实测讲解'))}${field('关联知识点 (KP)',`<select name="kp">${db.kps.map(k=>`<option value="${k.id}">${k.id} · ${esc(k.name)}</option>`).join('')}</select>`)}${field('优先级',select('priority',['高','中','低'],'高'))}${field('预期业务指标 *',input('metric','','例如：展厅一次答对率提升至 92%'))}${field('痛点与数据依据 *',area('note','','例如：录音质检或盲区统计反映的问题',3))}<button class="primary full spacing">加入课题池</button></form>`)
}
function addTopic(f){
 if(!isHQ())return toast('仅总部运营可新增培训课题')
 if(!f.title.trim())return toast('请填写课题名称')
 const maxId=Math.max(0,...db.topicsPool.map(x=>parseInt(String(x.id||'').replace(/^TP-/,''),10)||0))
 db.topicsPool.unshift({id:'TP-'+String(maxId+1).padStart(2,'0'),title:f.title.trim(),src:'总部/门店提报',kp:f.kp,positions:['零售顾问'],metric:f.metric.trim()||'考核一次通过率 ≥ 90%',priority:f.priority,flow:'待评估',projectId:'',note:f.note.trim(),date:today()})
 save();closeModal();render(true);toast('已加入课题池')
}
function ticketToTopic(id){
 if(!isHQ())return toast('仅总部运营可转课题')
 const t=db.tickets.find(x=>x.id==id)
 if(!t)return
 const maxId=Math.max(0,...db.topicsPool.map(x=>parseInt(String(x.id||'').replace(/^TP-/,''),10)||0))
 const tpId='TP-'+String(maxId+1).padStart(2,'0')
 db.topicsPool.unshift({id:tpId,title:t.msg.slice(0,36),src:'一线'+t.kind+' #'+t.id,kp:doc(t.doc)?.kps?.[0]||'',positions:[t.pos||'零售顾问'],metric:'一线命中率与掌握度 ≥ 90%',priority:t.kind=='合规风险举报'?'高':'中',flow:'待评估',projectId:'',note:t.msg,date:today()})
 t.state='处理中';t.response='已转入课题池 '+tpId+' 评估立项'
 if(typeof syncTicketTaskStatus==='function')syncTicketTaskStatus(id,'in_progress')
 save();nav('trainHome',{thMain:'topics'},true);toast('已转入培训课题池 '+tpId)
}
