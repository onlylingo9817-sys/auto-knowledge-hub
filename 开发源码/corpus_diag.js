/* ---------- Item 32：三层信号归因（AI 语料测评接入槽位 + 四象限短板诊断 + 精准派单闭环） ---------- */

const CORPUS_QUAD_META={
 gap_practice:{label:'知行断层',tone:'red',order:1,desc:'认知已达标但实战命中偏低，优先派情景陪练'},
 gap_basic:{label:'基础薄弱',tone:'orange',order:2,desc:'认知得分未达标，优先学原文与定向复测'},
 non_ability:{label:'非能力因素',tone:'blue',order:3,desc:'认知与实战均达标但结果偏弱，转总部排查政策/竞品'},
 benchmark:{label:'标杆示范',tone:'teal',order:4,desc:'认知与实战双优且结果稳健，建议沉淀销冠话术'},
 reviewing:{label:'申诉复核中',tone:'purple',order:5,desc:'语料被标记误判待复核，暂不计入预警与误伤派单'},
 pending_corpus:{label:'待接入语料',tone:'gray',order:6,desc:'已有线上测评但尚无语料或演练信号'},
 untested:{label:'未测评',tone:'gray',order:7,desc:'尚无认知测评与实战语料数据'}
}

function corpusSignalsList(){
 return Array.isArray(db.corpusSignals)?db.corpusSignals:[]
}

function findCorpusSignal(personIdx,kpId){
 return corpusSignalsList().find(x=>+x.personIdx===+personIdx&&x.kp===kpId)||null
}

function personHasActiveCorpusDemo(personIdx){
 return corpusSignalsList().some(x=>+x.personIdx===+personIdx&&x.isDemoSlot!==false&&x.disputeStatus!=='pending'&&x.disputeStatus!=='accepted')
}

function canManageCorpusPerson(personIdx){
 const p=people[+personIdx]
 if(!p)return false
 if(isHQ())return true
 if(isRegional())return typeof regionMatch==='function'?regionMatch(p[3]||'',myRegion()):false
 if(isManager())return p[2]===managerStore()
 return false
}

function canDisputeCorpusPerson(personIdx){
 if(+db.person===+personIdx)return true
 return canManageCorpusPerson(personIdx)
}

function kpSignalDiagnosis(personIdx,kpId){
 const idx=+personIdx
 const corpus=findCorpusSignal(idx,kpId)
 const rawCog=db.readiness?.[idx]?.scores?.[kpId]
 const cog=rawCog!=null&&Number.isFinite(+rawCog)?Math.round(+rawCog):null
 const misCnt=(db.mistakes?.[idx]||[]).filter(m=>m.kp===kpId&&!m.fixed).length
 const cogSource=cog!=null?`诊断/考评 ${cog} 分${misCnt?` · 未巩固错题 ${misCnt} 道`:''}`:'暂无认知测评'

 // 语料申诉复核中：挂起不计入误伤预警
 if(corpus&&corpus.disputeStatus==='pending'){
  return {
   personIdx:idx,kp:kpId,quad:'reviewing',label:'申诉复核中',tone:'purple',
   cog,beh:null,behSource:'corpus_pending',isDemoSlot:!!corpus.isDemoSlot,corpus,
   outcome:corpus.outcomeHint||'',
   reason:`该条语料已被标记误判并处于复核中（申诉说明：${corpus.disputeNote||'待管理员核实'}），复核前暂不触发预警或派单。`,
   actionKind:'review',actionLabel:'等待复核',
   evidenceText:`${cogSource} · 语料申诉复核中（${corpus.sampleCount||0} 通）`
  }
 }

 let beh=null,behSource='none',isDemoSlot=false
 if(corpus&&corpus.disputeStatus!=='accepted'&&corpus.mustHitRate!=null&&Number.isFinite(+corpus.mustHitRate)){
  beh=Math.max(0,Math.min(100,Math.round(+corpus.mustHitRate)))
  behSource='corpus'
  isDemoSlot=corpus.isDemoSlot!==false
 }else{
  const coachRecs=(db.coaching||[]).filter(r=>+r.person===idx&&((r.kp===kpId)||(Array.isArray(r.kps)&&r.kps.includes(kpId))))
  if(coachRecs.length){
   const vals=coachRecs.map(r=>+r.score).filter(Number.isFinite)
   if(vals.length){beh=Math.round(Math.max(...vals));behSource='coaching'}
  }
 }

 const outcome=(corpus&&corpus.disputeStatus!=='accepted'&&corpus.outcomeHint)?corpus.outcomeHint:''
 const behText=behSource==='corpus'
  ?`语料抽检 ${corpus.sampleCount||0} 通 · 必说点命中 ${beh}% · 红线触发 ${corpus.redlineHits||0} 次`
  :(behSource==='coaching'?`情景演练最高分 ${beh} 分`:'待接入语料 / 暂无演练分')
 const evidenceText=`${cogSource} · ${behText}`

 let quad='untested',reason='',actionKind='diag',actionLabel='去摸底测'
 if(cog==null&&beh==null){
  quad='untested'
  reason='尚无认知测评与实战语料数据，暂不生成诊断结论。'
  actionKind='diag';actionLabel='去摸底测'
 }else if(cog!=null&&beh==null){
  quad='pending_corpus'
  reason=`已完成线上测评（${cog} 分），尚无有效 AI 语料或演练信号${corpus?.disputeStatus==='accepted'?'（原语料误判已采纳并剔除）':''}。`
  actionKind='open_kp';actionLabel='看知识原文'
 }else if(cog!=null&&cog>=75&&beh!=null&&beh<70){
  quad='gap_practice'
  reason=`认知得分 ${cog} 分已达标，但实战命中仅 ${beh}%${corpus?.redlineHits?`（触发红线 ${corpus.redlineHits} 次）`:''}，属典型「会考不会说」，优先安排情景陪练而非重复笔试。`
  actionKind='drill';actionLabel='去情景陪练'
 }else if(cog!=null&&cog<75&&(beh==null||beh<70)){
  quad='gap_basic'
  reason=`认知得分 ${cog} 分未达标${beh!=null?`且实战命中 ${beh}% 偏低`:''}，需先学原文口径并完成定向复测。`
  actionKind='study';actionLabel='学原文与复测'
 }else if(cog!=null&&cog>=75&&beh!=null&&beh>=75&&outcome==='down'){
  quad='non_ability'
  reason=`认知（${cog} 分）与实战（${beh}%）均已达标，但关联业务结果偏弱，更可能受政策/库存/竞品等非能力因素影响，建议转总部排查而非派补训。`
  actionKind='escalate';actionLabel='转总部排查'
 }else if(cog!=null&&cog>=75&&beh!=null&&beh>=75&&outcome!=='down'){
  quad='benchmark'
  reason=`认知（${cog} 分）与实战（${beh}%）双优且结果表现稳健，适合提炼为门店销冠话术案例。`
  actionKind='showcase';actionLabel='沉淀销冠话术'
 }else if(cog!=null&&cog<75){
  quad='gap_basic'
  reason=`实战表现尚可（${beh}%），但认知得分 ${cog} 分未达标，建议补学原文细节巩固基础。`
  actionKind='study';actionLabel='学原文与复测'
 }else if(beh!=null&&beh<75){
  quad='gap_practice'
  reason=`认知已达标（${cog} 分），实战命中 ${beh}% 仍有提升空间，建议情景陪练强化开口。`
  actionKind='drill';actionLabel='去情景陪练'
 }else{
  quad='pending_corpus'
  reason=`已采集实战信号（${beh}%），建议补充一次线上认知测评完成四象限交叉验证。`
  actionKind='diag';actionLabel='去摸底测'
 }

 const meta=CORPUS_QUAD_META[quad]||CORPUS_QUAD_META.untested
 return {
  personIdx:idx,kp:kpId,quad,label:meta.label,tone:meta.tone,
  cog,beh,behSource,isDemoSlot,corpus,outcome,reason,actionKind,actionLabel,evidenceText
 }
}

function personCorpusSummary(personIdx){
 const idx=+personIdx
 const kpSet=new Set()
 Object.keys(db.readiness?.[idx]?.scores||{}).forEach(k=>kpSet.add(k))
 corpusSignalsList().filter(x=>+x.personIdx===idx).forEach(x=>kpSet.add(x.kp))
 const diags=[...kpSet].map(kpId=>kpSignalDiagnosis(idx,kpId))
 const counts={gap_practice:0,gap_basic:0,non_ability:0,benchmark:0,reviewing:0,pending_corpus:0,untested:0}
 diags.forEach(d=>{if(counts[d.quad]!=null)counts[d.quad]++})
 const pendingDisputes=diags.filter(d=>d.quad==='reviewing')
 const hasCorpusDemo=diags.some(d=>d.isDemoSlot)
 const sorted=diags.slice().sort((a,b)=>(CORPUS_QUAD_META[a.quad]?.order||9)-(CORPUS_QUAD_META[b.quad]?.order||9))
 const primary=sorted[0]||null
 return {
  personIdx:idx,diags,counts,
  pendingDisputeCount:pendingDisputes.length,
  hasCorpusDemo,
  primaryQuad:primary?primary.quad:'untested',
  primaryLabel:primary?primary.label:'未测评',
  primaryTone:primary?primary.tone:'gray',
  primaryKp:primary?primary.kp:'',
  primaryDiag:primary
 }
}

function outcomeHintLabel(h){
 return h==='up'?'向好':h==='down'?'偏弱':h==='neutral'?'持平':'待补充'
}

function quadBadgeHtml(diag,showSlot=false){
 if(!diag)return tag('未测评','gray')
 const slotTag=showSlot&&diag.isDemoSlot?`<span class="corpus-slot-chip">语料槽位（演示）</span>`:''
 return `${tag(diag.label,diag.tone)}${slotTag}`
}

function submitCorpusDispute(f){
 const idx=+f.personIdx,kpId=String(f.kp||'').trim(),note=String(f.note||'').trim()
 if(!canDisputeCorpusPerson(idx))return toast('仅本人或所属范围管理者可提交误判申诉')
 const sig=findCorpusSignal(idx,kpId)
 if(!sig)return toast('未找到对应的语料测评记录')
 if(!note)return toast('请简要填写误判原因（例如：实际已区分代际条件 / 录音截断）')
 sig.disputed=true
 sig.disputeNote=note
 sig.disputeStatus='pending'
 sig.disputedBy=whoAmI()
 sig.disputedAt=today()
 view.corpusDisputeKey=''
 save();render(true);toast(`已提交 ${kpId} 语料误判复核申请，复核前不计入预警`)
}

function resolveCorpusDispute(arg){
 const [sigId='',decision='']=String(arg||'').split('|')
 const sig=corpusSignalsList().find(x=>x.id===sigId)
 if(!sig)return toast('未找到待复核语料记录')
 if(!canManageCorpusPerson(sig.personIdx))return toast('无权复核非本管理范围员工的语料申诉')
 if(decision!=='accepted'&&decision!=='rejected')return toast('无效的复核结论')
 sig.disputeStatus=decision
 sig.disputed=(decision==='accepted')
 sig.resolvedBy=whoAmI()
 sig.resolvedAt=today()
 const pName=people[sig.personIdx]?.[0]||'学员'
 db.notices??=[]
 db.notices.unshift({
  text:decision==='accepted'
   ?`语料误判复核已采纳 · ${sig.kp}（原抽检命中率已剔除，不计入预警）`
   :`语料误判复核已维持原判 · ${sig.kp}（请参考依据沟通或安排陪练）`,
  recipient:sig.personIdx,page:'learn'
 })
 save();render(true);toast(decision==='accepted'?`已采纳 ${pName} · ${sig.kp} 误判并剔除该条语料`:`已维持 ${pName} · ${sig.kp} 原判`)
}

function corpusDispatchDrill(personIdx,kpId){
 const idx=+personIdx
 if(!canManageCorpusPerson(idx))return toast('无权为非本管理范围员工派发陪练')
 const p=people[idx]
 if(!p)return toast('未找到目标员工')
 const kp=db.kps.find(k=>k.id===kpId)
 db.notices??=[]
 db.notices.unshift({
  text:`情景陪练优先 · ${kpId}${kp?' '+kp.name:''}（三层信号诊断：知行断层，请完成 1 次对应情景演练）`,
  recipient:idx,page:'coach'
 })
 const id=nextSeqId(db.remedials,'RM-')
 const rec={id,person:idx,kp:kpId,src:'情景陪练',reason:`三层信号诊断为「知行断层」：考评达标但语料命中偏低，情景陪练优先（免重复笔试）`,due:new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),done:false,doneAt:'',targets:[]}
 db.remedials.unshift(rec)
 if(typeof syncRemedialTask==='function')syncRemedialTask(rec)
 save();render(true);toast(`已向 ${p[0]} 派发「${kpId}」情景陪练任务（${id}）`)
}

function corpusDispatchRemedial(personIdx,kpId){
 const idx=+personIdx
 if(!canManageCorpusPerson(idx))return toast('无权为非本管理范围员工派发补训')
 const p=people[idx]
 if(!p)return toast('未找到目标员工')
 const r=addRem({
  person:idx,
  kp:kpId,
  src:'错题专项',
  due:new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),
  reason:`三层信号诊断为「基础薄弱」：认知得分未达标，请先学原文并完成定向复测`
 })
 return r
}

function corpusEscalateHq(personIdx,kpId){
 const idx=+personIdx
 if(!canManageCorpusPerson(idx))return toast('无权替非本管理范围员工发起总部排查')
 const p=people[idx]
 if(!p)return toast('未找到目标员工')
 const sig=findCorpusSignal(idx,kpId)
 const kp=db.kps.find(k=>k.id===kpId)
 db.tickets??=[]
 const tid=Math.max(0,...db.tickets.map(t=>+t.id||0))+1
 const diag=kpSignalDiagnosis(idx,kpId)
 db.tickets.unshift({
  id:tid,
  doc:0,
  v:'',
  kind:'内容缺失',
  msg:`[非能力因素排查] ${p[2]||''} · ${p[0]} · ${kpId}${kp?' '+kp.name:''}：认知 ${diag.cog??'—'} 分、语料命中 ${diag.beh??'—'}% 均达标，但业务结果偏弱。建议总部排查政策/竞品/库存或口径缺口。${sig?.excerpt?'脱敏摘要：'+sig.excerpt.slice(0,80):''}`,
  by:`${p[2]||''} · ${whoAmI()==='hq'?'总部运营':whoAmI()==='regional'?'区域培训老师':'门店店长'}`,
  pos:p[1]||'',
  region:p[3]||'',
  hits:1,
  state:'待受理',
  date:today(),
  actor:whoAmI(),
  kp:kpId,
  sourceTag:'三层信号诊断'
 })
 save();render(true);toast(`已转总部排查（工单 #${tid}），未向 ${p[0]} 派发补训`)
}

function corpusPromoteShowcase(personIdx,kpId){
 const idx=+personIdx
 if(!canManageCorpusPerson(idx))return toast('无权操作非本管理范围员工')
 const p=people[idx]
 if(!p)return toast('未找到目标员工')
 const sig=findCorpusSignal(idx,kpId)
 db.notices??=[]
 db.notices.unshift({
  text:`销冠话术提炼建议 · ${p[0]}（${p[2]||''}）在 ${kpId} 表现双优（命中 ${sig?.mustHitRate??'—'}%），建议总部提炼入库。`,
  recipient:10,page:'stats'
 })
 save();render(true);toast(`已向总部提交 ${p[0]} · ${kpId} 销冠话术沉淀建议`)
}

function saveCorpusSignalIngest(f){
 if(!isHQ())return toast('仅总部运营可模拟写入 AI 语料测评回调')
 const idx=+f.personIdx
 const kpId=String(f.kp||'').trim()
 if(!people[idx])return toast('请选择有效的员工')
 if(!db.kps.some(k=>k.id===kpId))return toast('请选择有效的知识点')
 const sampleCount=Math.max(1,Math.round(+f.sampleCount||0))
 const rawHit=+f.mustHitRate
 if(!Number.isFinite(rawHit)||rawHit<0||rawHit>100)return toast('必说点命中率须在 0 到 100 之间')
 const mustHitRate=Math.round(rawHit)
 const redlineHits=Math.max(0,Math.round(+f.redlineHits||0))
 const outcomeHint=['up','down','neutral'].includes(f.outcomeHint)?f.outcomeHint:'neutral'
 const excerpt=String(f.excerpt||'').trim()
 if(!excerpt)return toast('请填写脱敏原话摘录')
 db.corpusSignals=Array.isArray(db.corpusSignals)?db.corpusSignals:[]
 const exist=db.corpusSignals.find(x=>+x.personIdx===idx&&x.kp===kpId)
 const rec={
  id:exist?exist.id:nextSeqId(db.corpusSignals,'CS-'),
  personIdx:idx,
  kp:kpId,
  sampleCount,
  mustHitRate,
  redlineHits,
  outcomeHint,
  excerpt,
  period:'近 30 天抽检',
  sourceNote:'语料槽位（演示）· 生产态对接既有 AI 语料测评回调',
  isDemoSlot:true,
  disputed:false,
  disputeNote:'',
  disputeStatus:'',
  updatedAt:today()
 }
 if(exist){
  Object.assign(exist,rec)
 }else{
  db.corpusSignals.unshift(rec)
 }
 view.corpusIngestOpen=false
 save();render(true);toast(`已写入 ${people[idx][0]} · ${kpId} AI 语料回调（演示槽位），雷达与诊断已即时刷新`)
}

function learnCorpusKpCardExtra(personIdx,kpId){
 const diag=kpSignalDiagnosis(personIdx,kpId)
 const evKey=personIdx+'|'+kpId
 const evOpen=view.corpusEvKey===evKey
 const dispOpen=view.corpusDisputeKey===evKey
 const sig=diag.corpus
 const actionBtn=diag.actionKind==='drill'
  ?go('coach','去情景演练','','outline slim')
  :diag.actionKind==='study'
  ?btn('openKp','学原文与复测','arrow-up-right','outline slim',kpId)
  :diag.actionKind==='escalate'
  ?`<span class="corpus-hint-pill is-blue">暂无需补训 · 已建议总部排查</span>`
  :diag.actionKind==='showcase'
  ?`<span class="corpus-hint-pill is-teal">可提炼为销冠案例</span>`
  :diag.actionKind==='review'
  ?`<span class="corpus-hint-pill is-purple">复核前不计入预警</span>`
  :btn('openKp','学知识','arrow-up-right','outline slim',kpId)
 const evHtml=evOpen?`<div class="corpus-ev-box">
  <div class="corpus-ev-meta">
   <span><b>认知依据：</b>${diag.cog!=null?diag.cog+' 分':'未测评'}${(db.mistakes?.[personIdx]||[]).filter(m=>m.kp===kpId&&!m.fixed).length?`（未巩固错题 ${(db.mistakes[personIdx]||[]).filter(m=>m.kp===kpId&&!m.fixed).length} 道）`:''}</span>
   ${sig?`<span><b>语料抽检：</b>${sig.sampleCount||0} 通 · 必说点命中 <b>${sig.mustHitRate}%</b> · 红线触发 <b>${sig.redlineHits||0}</b> 次</span><span><b>业务结果提示：</b>${esc(outcomeHintLabel(sig.outcomeHint))}（演示槽位）</span>`:'<span><b>语料信号：</b>待接入语料</span>'}
  </div>
  ${sig?.excerpt?`<div class="corpus-excerpt"><small class="muted">脱敏原话摘录（${esc(sig.sourceNote||'语料槽位（演示）')}）</small><p>${esc(sig.excerpt)}</p></div>`:''}
  <p class="corpus-reason"><b>诊断原因：</b>${esc(diag.reason)}</p>
  ${sig?.disputeStatus==='pending'?`<p class="corpus-reason" style="color:#6d28d9"><b>当前申诉：</b>${esc(sig.disputeNote||'待复核')}</p>`:sig?.disputeStatus==='accepted'?`<p class="corpus-reason" style="color:#0a9382"><b>复核结果：</b>已采纳误判并剔除该条语料</p>`:sig?.disputeStatus==='rejected'?`<p class="corpus-reason" style="color:#b45309"><b>复核结果：</b>已维持原判</p>`:''}
 </div>`:''
 const dispHtml=dispOpen&&sig?`<form class="corpus-dispute-form" data-f="submitCorpusDispute">
  <input type="hidden" name="personIdx" value="${personIdx}">
  <input type="hidden" name="kp" value="${esc(kpId)}">
  <label class="muted" style="font-size:12px;font-weight:600">标记语料误判 / 申请复核（复核前暂不计入预警与误伤派单）</label>
  <textarea name="note" rows="2" placeholder="请说明为何认为本条语料判定有误，如：实际已说明代际与轮毂条件、录音被截断…"></textarea>
  <div class="row wrap" style="gap:8px;margin-top:6px"><button type="submit" class="primary slim">提交复核申请</button><button type="button" class="outline slim" data-a="toggleCorpusDispute" data-v="">取消</button></div>
 </form>`:''
 return {diag,evOpen,dispOpen,actionBtn,evHtml,dispHtml,sig}
}

function statsCorpusIngestPanelHtml(){
 if(!isHQ())return ''
 const open=!!view.corpusIngestOpen
 if(!open)return ''
 const staffOpts=people.map((p,i)=>({p,i})).filter(({p})=>!['总部运营','区域培训老师'].includes(p[1]))
 return `<div class="panel corpus-ingest-panel">
  <div class="between wrap" style="gap:8px;margin-bottom:10px">
   <div>
    <h3 style="margin:0;font-size:15px">AI 语料回调接入模拟 <span class="corpus-slot-chip">语料槽位（演示）</span></h3>
    <small class="muted">研发接口说明：生产态由现有 AI 语料测评按「工号 / KP / 必说点命中率 / 红线触发次数 / 脱敏摘录」定时或回调写入。</small>
   </div>
   <button type="button" class="outline slim" data-a="toggleCorpusIngest">收起</button>
  </div>
  <form class="corpus-ingest-form" data-f="saveCorpusSignalIngest">
   <div class="corpus-ingest-grid">
    <label>员工 *<select name="personIdx">${staffOpts.map(({p,i})=>`<option value="${i}">${esc(p[0])} · ${esc(p[1])}（${esc(p[2]||'')}）</option>`).join('')}</select></label>
    <label>知识点 KP *<select name="kp">${db.kps.map(k=>`<option value="${esc(k.id)}">${esc(k.id)} · ${esc(k.name)}</option>`).join('')}</select></label>
    <label>抽检通数 *<input type="number" name="sampleCount" min="1" max="999" value="12" required></label>
    <label>必说点命中率 (0-100) *<input type="number" name="mustHitRate" min="0" max="100" value="60" required></label>
    <label>红线触发次数<input type="number" name="redlineHits" min="0" max="99" value="0"></label>
    <label>业务结果提示（演示槽位）<select name="outcomeHint"><option value="neutral">持平</option><option value="up">向好</option><option value="down">偏弱</option></select></label>
   </div>
   <label style="display:block;margin-top:10px">脱敏原话摘录 *<textarea name="excerpt" rows="2" placeholder="输入脱敏后的关键原话摘录（禁止包含客户手机号/车牌等 PII）" required></textarea></label>
   <div class="row wrap" style="gap:8px;margin-top:10px">
    <button type="submit" class="primary slim">模拟回调写入并即时刷新</button>
    <button type="button" class="outline slim" data-a="toggleCorpusIngest">取消</button>
   </div>
  </form>
 </div>`
}

function statsCorpusRowDetailHtml(r){
 const key=String(r.idx)
 if(view.statCorpusDetailIdx!==key)return ''
 const sum=personCorpusSummary(r.idx)
 const items=sum.diags.filter(d=>d.quad!=='untested')
 if(!items.length)return `<tr class="corpus-detail-row"><td colspan="10"><div class="corpus-ev-box"><span class="muted">该员工暂无认知测评或 AI 语料信号记录。</span></div></td></tr>`
 return `<tr class="corpus-detail-row"><td colspan="10"><div class="corpus-row-panel">
  <div class="between wrap" style="gap:8px;margin-bottom:8px">
   <b>${esc(r.name)} · 三层信号归因与精准派单 <span class="corpus-slot-chip">演示槽位</span></b>
   <button type="button" class="link" data-a="toggleStatCorpusDetail" data-v="">收起</button>
  </div>
  <div class="corpus-diag-list">${items.map(d=>{
   const kpObj=db.kps.find(k=>k.id===d.kp)
   const actHtml=d.quad==='gap_practice'
    ?btn('corpusDispatchDrill','派陪练','messages-square','primary slim',`${r.idx}|${d.kp}`)
    :d.quad==='gap_basic'
    ?btn('corpusDispatchRemedial','派补训','refresh-cw','outline slim',`${r.idx}|${d.kp}`)
    :d.quad==='non_ability'
    ?btn('corpusEscalateHq','转总部排查','flag','outline slim',`${r.idx}|${d.kp}`)
    :d.quad==='benchmark'
    ?btn('corpusPromoteShowcase','沉淀话术','sparkles','outline slim',`${r.idx}|${d.kp}`)
    :d.quad==='reviewing'&&d.corpus
    ?`${btn('resolveCorpusDispute','采纳误判','check','primary slim',`${d.corpus.id}|accepted`)}${btn('resolveCorpusDispute','维持原判','x','outline slim',`${d.corpus.id}|rejected`)}`
    :''
   return `<div class="corpus-diag-item">
    <div style="min-width:0;flex:1">
     <div class="row wrap" style="gap:6px">${quadBadgeHtml(d,true)}<b>${esc(d.kp)} · ${esc(kpObj?.name||'')}</b></div>
     <div class="muted" style="font-size:12px;margin-top:4px">${esc(d.evidenceText)}</div>
     ${d.corpus?.excerpt?`<p class="corpus-excerpt-inline">脱敏摘录：${esc(d.corpus.excerpt)}</p>`:''}
     <div class="muted" style="font-size:12px;margin-top:3px"><b>归因：</b>${esc(d.reason)}</div>
     ${d.quad==='reviewing'&&d.corpus?.disputeNote?`<div style="font-size:12px;color:#6d28d9;margin-top:3px"><b>员工申诉：</b>${esc(d.corpus.disputeNote)}</div>`:''}
    </div>
    <div class="row wrap" style="gap:6px;flex:none">${actHtml}</div>
   </div>`
  }).join('')}</div>
 </div></td></tr>`
}
