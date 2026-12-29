const allDrills=()=>db.drills||[]
const drillById=id=>allDrills().find(d=>d.id==id)
const coaching=()=>db.coaching||[]
const COACH_FORBIDDEN_PATTERNS=[
 [/保证|绝对|肯定|100%|百分百|一定能|必然/,'绝对化承诺'],
 [/随便退|无条件退|免息.*任意/,'违规口头承诺'],
 [/私下|个人微信|私加|绕开/,'私下交易/绕开流程']
]
function matchDrillKeys(text,keys){
 const nt=norm(text)
 const list=Array.isArray(keys)?keys:String(keys||'').split(/[,，、|]/).map(s=>s.trim()).filter(Boolean)
 const negKey=/^(不能|无法|严禁|不可|切勿|禁止|不要|别|勿|不承诺|不保证)/
 return list.some(k=>{
  const nk=norm(k);if(!nk)return false
  let idx=nt.indexOf(nk)
  while(idx>=0){
   if(negKey.test(nk))return true
   const before=nt.slice(Math.max(0,idx-4),idx)
   if(!/(不能|无法|不会|不用|没有|别|勿|切勿|严禁|禁止|并非|不是|不)$/.test(before))return true
   idx=nt.indexOf(nk,idx+nk.length)
  }
  return false
 })
}
function scanCoachRedlines(text){
 const hits=[]
 for(const [re,label] of COACH_FORBIDDEN_PATTERNS){
  const m=String(text||'').match(re)
  if(m)hits.push({label,hit:m[0]})
 }
 return hits
}
function availableCase(s){return !!s&&s.published!==false&&assetCurrent(s)&&personAllows(doc(s.k),db.person)}
function coachCard(s){
 const a=doc(s.k),ready=availableCase(s),draft=db.sessions?.[db.person+'-'+s.id]
 return `<section class="panel"><div class="between"><i class="tile ${palette[Math.abs(allDrills().indexOf(s))%palette.length]}">${ic(s.icon||'messages-square',23)}</i><div class="row" style="gap:5px">${tag(s.label,'orange')}${(s.kps||[]).map(k=>tag(k,'purple')).join('')}${s.featured?tag('推荐','blue'):''}</div></div><h3 class="spacing" style="margin-bottom:6px">${esc(s.title)}</h3><p class="muted">${esc(s.role)}</p><p class="muted">${s.turns.length} 轮对话 · KB-${s.k} v${esc(a?.v||'-')}</p>${ready?btn('startCoach',draft?.answers?.length?'继续演练':'开始演练','circle-play','light full spacing',s.id):'<p class="warn">来源变更，演练脚本待复核</p>'}</section>`
}
function coachHistory(teacher=false){
 const baseList=coaching().filter(r=>{
  if(!teacher)return r.person==db.person
  if(!r.shared)return false
  if(typeof canCoachManage==='function'&&!canCoachManage())return false
  return typeof personInScope==='function'?personInScope(r.person):true
 })
 if(!baseList.length)return '<p class="muted">'+(teacher?'学员主动提交的演练会出现在这里。':'完成演练后可回看复盘，并选择提交给店长点评。')+'</p>'
 const stF=teacher?(view.chStatus||'全部'):'全部'
 const storeF=teacher?(view.chStore||'全部'):'全部'
 const stores=teacher?['全部',...new Set(baseList.map(r=>people[r.person]?.[2]).filter(Boolean))]:[]
 const list=baseList.filter(r=>{
  const st=r.reply?'已点评':r.shared?'待点评':'个人练习'
  if(stF!=='全部'&&st!==stF)return false
  if(storeF!=='全部'&&(people[r.person]?.[2]||'')!==storeF)return false
  return true
 })
 const pg=paginate(list,teacher?'chPg':'myChPg',10)
 const filterBar=teacher?`<div class="row wrap" style="gap:8px;margin-bottom:10px">${pick('chStore',stores,storeF,'门店筛选')}${pick('chStatus',['全部','待点评','已点评'],stF,'点评状态')}<small class="muted">共 ${list.length} 条</small></div>`:''
 return filterBar+(pg.slice.length?pg.slice.map(r=>{const s=drillById(r.drillId)||allDrills()[r.i];return `<div class="record"><div><b>${esc(people[r.person]?.[0]||'学员')} · ${esc(s?.title||'情景演练')}</b><p>${esc(people[r.person]?.[2]||'')} · ${r.date} · v${esc(r.v)} · ${r.reply?'已点评':r.shared?'待点评':'个人练习'}</p></div>${btn('recordCoach',teacher&&!r.reply?'点评':'查看记录','messages-square','outline slim',r.id+'-'+(teacher?1:0))}</div>`}).join('')+pg.barHtml:'<p class="muted">当前筛选暂无演练记录。</p>')
}
function coachingPage(){
 const id=view.session,did=view.drillId,s=drillById(did),r=db.sessions?.[id]
 if(!s||!r||r.person!=db.person||r.v!==s.v||!availableCase(s)){
  const q=norm(view.drQ||''),kpF=view.drKp||'全部'
  const list=allDrills().filter(d=>availableCase(d)&&(kpF=='全部'||(d.kps||[]).includes(kpF))&&(!q||norm(d.title+d.label+d.role+(d.kps||[]).join('')).includes(q)))
  return pageHead('情景演练','按真实客户异议进行多轮 AI 口语陪练与评分点评。',row(learnerControl(),maySeePage('kp')?btn('goTrainDrillAdmin','去培训后台维护演练 ↗','arrow-up-right','outline slim',''):''))+
  `<div class="panel"><div class="between wrap"><div class="row wrap" style="gap:6px;align-items:center"><select data-k="drKp" aria-label="按知识点筛选"><option value="全部" ${kpF=='全部'?'selected':''}>全部知识点</option>${db.kps.map(k=>`<option value="${k.id}" ${kpF==k.id?'selected':''}>${k.id} · ${esc(k.name)}</option>`).join('')}</select>${(kpF!=='全部'||view.drQ)?btn('resetDrFilters','重置筛选','rotate-ccw','link filter-reset-btn'):''}</div><form class="inlineform${view.drQ?' has-clear':''}" data-f="drSearch">${input('q',view.drQ||'','搜索演练标题或场景')}${view.drQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="drQ" aria-label="清空">×</button>`:''}<button aria-label="搜索">${ic('search')}</button></form></div></div>`+
  (list.length?`<div class="catalog">${list.map(coachCard).join('')}</div>`:empty('暂无匹配的情景演练'))+
  section('我的演练与点评',coachHistory())
 }
 const j=r.answers.length,turn=s.turns[j]
 return pageHead(esc(s.title),'第 '+(j+1)+' / '+s.turns.length+' 轮 · '+current()[0]+' · '+(s.kps||[]).join(' / '),go('coach','返回演练库','arrow-left','outline'))+
 `<div class="split"><section class="panel coachbox"><div class="row">${tag(s.label,'orange')}<b>${esc(s.role)}</b></div>${s.turns.slice(0,j+1).map(([q],n)=>`<div class="mockmsg">${ic('user-round',20)}<p>${esc(q)}</p></div>${r.answers[n]?'<div class="bubble">'+esc(r.answers[n])+'</div>':''}`).join('')}
 <form data-f="coach">${field('你会如何回答客户？',area('message','','用自己的话作答，切勿输入真实客户信息。',4))}<div class="between wrap"><small>提交本轮后自动保存</small><button class="primary">${j+1>=s.turns.length?'完成并复盘':'发送，继续追问'}${ic('send-horizontal')}</button></div></form></section><div class="column">${section('本轮核查要点',`<p>${j?'解释限制条件，并给客户一个可执行的下一步。':'先理解客户处境，明确回答前需核实的前提。'}</p><details class="spacing"><summary>查看必说点提示</summary>${turn[1].map(([t])=>'<p>· '+esc(t)+'</p>').join('')}</details>${btn('doc','查看依据原文','book-open','link blueText',s.k)}`)}</div></div>`
}
function startCoach(did,projId=''){
 const s=drillById(did)||allDrills()[+did]
 if(!s||!availableCase(s))return toast('演练脚本关联知识不可用或待复核')
 const id=db.person+'-'+s.id
 db.sessions||={};if(db.sessions[id]?.v!==s.v)delete db.sessions[id];db.sessions[id]||={drillId:s.id,person:db.person,v:doc(s.k).v,answers:[]};save()
 nav('coach',{drillId:s.id,session:id,projId:projId||''})
}
function submitCoach(f){
 const r=db.sessions[view.session],s=drillById(r?.drillId),message=f.message.trim()
 if(!r||!s||r.person!=db.person||r.v!==s.v||!availableCase(s))return toast('演练条件已变化，请返回演练库')
 if(message.length<4)return toast('请填写本轮答复，至少 4 个字')
 if(/1[3-9]\d{9}/.test(message))return toast('请删除可能的客户联系方式')
 const turnHits=scanCoachRedlines(message)
 if(turnHits.length){
  r.redlineHits=[...(r.redlineHits||[]),...turnHits.map(h=>({turn:r.answers.length+1,...h}))]
 }
 r.answers.push(message)
 if(r.answers.length<s.turns.length){save();render();return}
 let totalPts=0,hitPts=0
 s.turns.forEach(([,pts],i)=>{
  const txt=r.answers[i]||''
  pts.forEach(([,keys])=>{totalPts++;if(matchDrillKeys(txt,keys))hitPts++})
 })
 const baseScore=totalPts?Math.round(100*hitPts/totalPts):80
 const penalty=(r.redlineHits?.length||0)*15
 const score=Math.max(0,baseScore-penalty)
 db.coaching||=[];const nextCoachId=Math.max(0,...db.coaching.map(x=>+x.id||0))+1;const entry={...r,score,id:nextCoachId,date:today()};db.coaching.unshift(entry)
 db.attemptLog||=[]
 const drillKps=[...new Set((s.kps||[]).filter(Boolean))]
 const globalPass=db.cfg?.passScore??80
 const noRedline=!(entry.redlineHits?.length)
 const kpTargets=drillKps.length?drillKps:['']
 const kpResults=kpTargets.map(kid=>{
  const th=kid?(db.kps.find(k=>k.id===kid)?.passScore??globalPass):globalPass
  const kpPassed=score>=th&&noRedline
  const attemptId=kid&&kpTargets.length>1?'coach-'+entry.id+'-'+kid:'coach-'+entry.id
  db.attemptLog.push({id:attemptId,person:r.person,kp:kid,position:people[r.person]?.[1]||'',startedAt:today(),at:today(),items:[],tasks:[],score,threshold:th,passed:kpPassed,practice:true,coachId:entry.id})
  return {kid,th,passed:kpPassed,attemptId}
 })
 let closedDrillRems=0
 for(const kr of kpResults){
  if(!kr.passed||!kr.kid)continue
  for(const rem of (db.remedials||[])){
   if(rem.done||+rem.person!==+r.person||rem.kp!==kr.kid||rem.src!=='情景陪练')continue
   Object.assign(rem,{done:true,doneAt:today(),evidence:kr.attemptId})
   if(typeof syncRemedialTaskDone==='function')syncRemedialTaskDone(rem.id,kr.attemptId)
   closedDrillRems++
  }
 }
 const passed=kpResults.every(x=>x.passed)
 if(typeof markProjectDrillDone==='function'){
  const linked=new Set()
  if(view.projId)linked.add(view.projId)
  ;(db.projects||[]).forEach(p=>{
   const targets=(p.nodeConfig?.drillIds||[]).length?p.nodeConfig.drillIds:(p.nodeConfig?.modules||[]).flatMap(m=>m.nodes||[]).filter(n=>n.k==='drill').flatMap(n=>n.drillIds||[])
   if(targets.includes(s.id))linked.add(p.id)
  })
  linked.forEach(pid=>markProjectDrillDone(pid,s.id,score,passed))
 }
 delete db.sessions[view.session];save();nav('coach',{},true);recordCoach(entry.id,false)
 if(closedDrillRems>0)toast(`演练达标，已自动核销 ${closedDrillRems} 项情景陪练补训 ✓`)
}
function recordCoach(id,teacher){
 const r=coaching().find(x=>x.id==id),s=drillById(r?.drillId)||allDrills()[r?.i]
 if(!r||!s)return toast('演练记录不存在')
 if(teacher&&(!canCoachManage()||(typeof personInScope==='function'&&!personInScope(r.person))))return toast('仅可查看当前管理范围内学员的演练')
 if(!availableCase(s)||s.v!==r.v){
  const histRed=r.redlineHits?.length?`<div class="dangerbox" style="margin:8px 0"><b>⚠️ 历史合规红线命中</b><p>${r.redlineHits.map(h=>`第 ${h.turn} 轮命中「${esc(h.hit)}」（${esc(h.label)}）`).join('；')}</p></div>`:''
  const histReply=r.reply?`<div class="speech" style="margin-top:8px"><b>店长点评</b><p>${esc(r.reply)}</p></div>`:''
  return openModal('历史演练',tag('依据已变化，仅保留历史成绩','orange')+`<p style="margin-top:8px"><b>日期：</b>${esc(r.date)} · <b>原版本：</b>v${esc(r.v)}${r.score!=null?` · <b>历史得分：</b><span class="blueText">${esc(r.score)} 分</span>`:''}</p>${histRed}${histReply}`)
 }
 const notes=s.turns.map(([q,points,example],i)=>{
  const text=r.answers[i]||''
  return `<div class="divider"></div><h4>第 ${i+1} 轮 · ${esc(q)}</h4><p class="pre spacing">${esc(text)}</p>${row(...points.map(([t,keys])=>{const ok=matchDrillKeys(text,keys);return tag((ok?'已提及 · ':'待补充 · ')+t,ok?'teal':'orange')}))}<div class="summary"><b>示范口语</b><p>${esc(example)}</p></div>`
 }).join('')
 const redlineWarn=r.redlineHits?.length?`<div class="dangerbox"><b>⚠️ 触发合规红线（扣 ${r.redlineHits.length*15} 分）</b><p>${r.redlineHits.map(h=>`第 ${h.turn} 轮命中「${esc(h.hit)}」（${esc(h.label)}）`).join('；')}</p></div>`:''
 openModal(teacher?'带教点评 · '+people[r.person][0]:'演练复盘 · '+s.title,`<p class="muted">KB-${s.k} v${esc(r.v)} · ${(s.kps||[]).join(' / ')}${r.score!=null?' · 实战得分 '+r.score+' 分':''}</p>${availableCase(s)?'':'<div class="warn">原口径已变更，请勿继续沿用旧版说法。</div>'}${redlineWarn}${notes}${r.reply?`<div class="speech"><b>店长点评</b><p>${esc(r.reply)}</p></div>`:teacher?`<form data-f="coachReply"><input type="hidden" name="id" value="${id}">${field('带教意见',area('reply','','写下做得好的一点和需要改进的一点。'))}<button class="primary">反馈给学员</button></form>`:r.shared?tag('已提交，待点评','blue'):btn('shareCoach','提交店长点评','send','primary',id)}${!teacher&&availableCase(s)?btn('startCoach','再练一次','refresh-cw','outline spacing',s.id):''}`,true)
}
function coachReply(f){
 const r=coaching().find(x=>x.id==f.id)
 if(!r)return toast('演练记录不存在')
 if(!canCoachManage()||(typeof personInScope==='function'&&!personInScope(r.person)))return toast('仅可点评当前管理范围内学员的演练')
 if(!String(f.reply||'').trim())return toast('请填写带教意见')
 r.reply=String(f.reply).trim();notify(people[r.person][0]+' 的演练已收到店长点评',null,'coach',{recipient:r.person});closeModal();render(true);toast('点评已保存')
}
