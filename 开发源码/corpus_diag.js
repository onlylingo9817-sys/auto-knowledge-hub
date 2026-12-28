/* ---------- Item 32：三层信号归因（AI 语料测评接入槽位 + 四象限短板诊断 + 精准派单闭环） ---------- */

const CORPUS_QUAD_META={
 gap_practice:{label:'知行断层',tone:'red',order:1,desc:'认知已达标但实战命中偏低，优先派情景陪练'},
 gap_basic:{label:'基础薄弱',tone:'orange',order:2,desc:'认知得分未达标，优先学原文与定向复测'},
 non_ability:{label:'非能力因素',tone:'blue',order:3,desc:'认知与实战均达标但结果偏弱，转总部排查政策/竞品'},
 benchmark:{label:'标杆示范',tone:'teal',order:4,desc:'认知与实战双优且结果稳健，建议沉淀销冠话术'},
 reviewing:{label:'申诉复核中',tone:'purple',order:5,desc:'语料被标记误判待复核，暂不计入预警与误伤派单'},
 pending_corpus:{label:'暂无实战结果',tone:'gray',order:6,desc:'已有线上测评但尚无语料或演练信号'},
 untested:{label:'未测评',tone:'gray',order:7,desc:'尚无认知测评与实战语料数据'}
}

// 外部 V8 语料子项率值 → 本系统维度与 KP 映射字典（脱敏通用口径）
const EXTERNAL_CORPUS_FIELD_MAP={
 spRate:{dim:'d1',kp:'KP-P02',label:'场景化讲车命中率'},
 engRate:{dim:'d1',kp:'KP-P01',label:'卖点表达与互动率'},
 needRate:{dim:'d2',kp:'KP-P01',label:'客户探需完成率'},
 objRate:{dim:'d3',kp:'KP-S01',label:'异议顾虑应对率'},
 closeRate:{dim:'d4',kp:'KP-T01',label:'邀约推进闭环率'},
 pfoRate:{dim:'d4',kp:'KP-D01',label:'试驾后跟进率'},
 noiRate:{dim:'d3',kp:'KP-A01',label:'主动纠偏响应率'},
 iexpRate:{dim:'d2',kp:'KP-S01',label:'体验期望对齐率'}
}

const COMPLIANCE_LIGHT_META={
 red:{label:'红灯·需合规纠偏',tone:'red',order:1},
 yellow:{label:'黄灯·留意抽听',tone:'orange',order:2},
 reviewing:{label:'申诉复核中',tone:'purple',order:3},
 green:{label:'绿灯·合规正常',tone:'teal',order:4},
 insufficient:{label:'样本不足·暂不预警',tone:'gray',order:5},
 none:{label:'暂无实战结果',tone:'gray',order:6}
}

// 无门店岗位判定（客服/线上远程/总部直管，兼容空值、null、「无门店」「无固定门店」「直管」及「全国线上客服中心」）
function isNoStorePerson(idxOrPerson){
 const p=Array.isArray(idxOrPerson)?idxOrPerson:people[+idxOrPerson]
 if(!p)return false
 const st=String(p[2]??'').trim()
 if(!st||['null','undefined','无门店','无固定门店','直管','线上直管'].includes(st))return true
 return /无固定门店|线上客服|客服中心|无门店|直管|总部运营中心|大区培训中心/.test(st)
}

function personStoreDisplay(idxOrPerson){
 const p=Array.isArray(idxOrPerson)?idxOrPerson:people[+idxOrPerson]
 if(!p)return '无门店'
 if(isNoStorePerson(p)){
  const pos=String(p[1]||'直管').replace(/专员$/,'')||'直管'
  return `无门店 · ${pos}`
 }
 return String(p[2]||'').trim()||'无门店'
}

// 毫秒时间戳 → mm:ss（兼容数字与数字字符串）
function formatClipMs(ms){
 if(ms==null||ms==='')return '—'
 const n=Number(ms)
 if(!Number.isFinite(n)||n<0)return '—'
 const sec=Math.floor(n/1000)
 const m=Math.floor(sec/60)
 const s=sec%60
 return String(m).padStart(2,'0')+':'+String(s).padStart(2,'0')
}

function corpusTimeWindowText(sig){
 if(!sig)return ''
 const cw=String(sig.corpusWindow||'').trim()
 const pw=String(sig.perfWindow||'').trim()
 if(cw||pw)return [cw?`语料窗：${cw}`:'',pw?`业绩窗：${pw}`:''].filter(Boolean).join(' · ')
 return sig.period?`抽检窗：${sig.period}`:''
}

// 独立合规副轨：按失败率与最小样本门槛判定红/黄/绿灯（与主能力分权重完全解耦）
// 无试驾岗位（如客服）tdObjN 为 0/缺失时不得拖累整个灯号，只要任一适用渠道达标即正常出灯
// 混合场景记录（含场景细分 + 非场景 riskDenom）分别判定各通道后取最严灯号（red > yellow > green）
function complianceLightOf(sig){
 if(!sig)return {level:'none',label:'暂无实战结果',tone:'gray',tdRate:null,slRate:null,failRate:null,summaryText:'暂无有效风险评估样本'}
 if(sig.disputeStatus==='accepted')return {level:'none',label:'暂无实战结果',tone:'gray',tdRate:null,slRate:null,failRate:null,summaryText:'原语料误判已采纳并剔除'}
 const tdObjN=Math.max(0,Number(sig.tdObjN)||0)
 const tdFailN=Math.max(0,Number(sig.tdFailN)||0)
 const slObjN=Math.max(0,Number(sig.slObjN)||0)
 const slSevN=Math.max(0,Number(sig.slSevN)||0)
 const hasScene=tdObjN>0||slObjN>0
 const hasExplicitNonScene=sig.nonSceneRiskDenom!=null||sig.nonSceneFailN!=null
 const riskDenom=hasExplicitNonScene?Math.max(0,Number(sig.nonSceneRiskDenom)||0):(!hasScene?Math.max(0,Number(sig.riskDenom)||0):0)
 const failN=hasExplicitNonScene?Math.max(0,Number(sig.nonSceneFailN)||0):(!hasScene?Math.max(0,Number(sig.failN!=null?sig.failN:sig.redlineHits)||0):0)
 const validCount=sig.validCount!=null?Math.max(0,Number(sig.validCount)||0):null
 const invalidCount=sig.invalidCount!=null?Math.max(0,Number(sig.invalidCount)||0):null
 const tdRate=tdObjN>=3?tdFailN/tdObjN:null
 const slRate=slObjN>=5?slSevN/slObjN:null
 const failRate=riskDenom>=3?failN/riskDenom:null

 const parts=[]
 if(tdObjN>0)parts.push(`试驾 ${tdFailN}/${tdObjN}${tdRate!=null?` (${Math.round(tdRate*100)}%)`:' (样本<3)'}`)
 if(slObjN>0)parts.push(`电话/会话 ${slSevN}/${slObjN}${slRate!=null?` (${Math.round(slRate*100)}%)`:' (样本<5)'}`)
 if(riskDenom>0)parts.push(`风险 ${failN}/${riskDenom}${failRate!=null?` (${Math.round(failRate*100)}%)`:' (样本<3)'}`)
 if(invalidCount!=null&&invalidCount>0)parts.push(`已过滤无效 ${invalidCount} 条`)
 else if(validCount!=null&&validCount>0&&!parts.length)parts.push(`有效样本 ${validCount} 条`)

 if(sig.disputeStatus==='pending'){
  return {
   level:'reviewing',label:'申诉复核中',tone:'purple',
   tdRate,slRate,failRate,tdObjN,tdFailN,slObjN,slSevN,riskDenom,failN,validCount,invalidCount,
   hasQualifiedChannel:tdRate!=null||slRate!=null||failRate!=null,
   summaryText:(parts.join(' · ')||'待核实')+'（复核前不升红灯）'
  }
 }

 const anyQualified=tdRate!=null||slRate!=null||failRate!=null
 if(!anyQualified){
  return {
   level:'insufficient',label:'样本不足·暂不预警',tone:'gray',
   tdRate,slRate,failRate,tdObjN,tdFailN,slObjN,slSevN,riskDenom,failN,validCount,invalidCount,
   hasQualifiedChannel:false,
   summaryText:parts.length?parts.join(' · '):'适用渠道未达最小样本门槛'
  }
 }

 let level='green'
 if((tdRate!=null&&tdRate>=0.25)||(slRate!=null&&slRate>=0.20)||(failRate!=null&&failRate>=0.25)){
  level='red'
 }else if((tdRate!=null&&tdRate>=0.125)||(slRate!=null&&slRate>=0.125)||(failRate!=null&&failRate>=0.125)){
  level='yellow'
 }
 const meta=COMPLIANCE_LIGHT_META[level]
 return {
  level,label:meta.label,tone:meta.tone,
  tdRate,slRate,failRate,tdObjN,tdFailN,slObjN,slSevN,riskDenom,failN,validCount,invalidCount,
  hasQualifiedChannel:true,
  summaryText:parts.join(' · ')
 }
}

function personComplianceOf(personIdx){
 const idx=+personIdx
 const all=corpusSignalsList().filter(x=>+x.personIdx===idx&&x.disputeStatus!=='accepted')
 if(!all.length){
  return {level:'none',label:'暂无实战结果',tone:'gray',hasSignal:false,hasPending:false,tdRate:null,slRate:null,failRate:null,validCount:0,invalidCount:0,riskDenom:0,tdObjN:0,tdFailN:0,slObjN:0,slSevN:0,summaryText:'暂无实战结果'}
 }
 const pending=all.filter(x=>x.disputeStatus==='pending')
 const active=all.filter(x=>x.disputeStatus!=='pending')
 const pool=active.length?active:pending
 let tdObjN=0,tdFailN=0,slObjN=0,slSevN=0,nonSceneRiskDenom=0,nonSceneFailN=0,validCount=0,invalidCount=0,hasValidField=false
 pool.forEach(s=>{
  const sTd=Math.max(0,Number(s.tdObjN)||0)
  const sSl=Math.max(0,Number(s.slObjN)||0)
  if(sTd>0||sSl>0){
   tdObjN+=sTd
   tdFailN+=Math.max(0,Number(s.tdFailN)||0)
   slObjN+=sSl
   slSevN+=Math.max(0,Number(s.slSevN)||0)
  }else{
   nonSceneRiskDenom+=Math.max(0,Number(s.riskDenom)||0)
   nonSceneFailN+=Math.max(0,Number(s.failN!=null?s.failN:s.redlineHits)||0)
  }
  if(s.validCount!=null){validCount+=Math.max(0,Number(s.validCount)||0);hasValidField=true}
  if(s.invalidCount!=null){invalidCount+=Math.max(0,Number(s.invalidCount)||0);hasValidField=true}
 })
 const agg={tdObjN,tdFailN,slObjN,slSevN,nonSceneRiskDenom,nonSceneFailN,riskDenom:nonSceneRiskDenom,failN:nonSceneFailN,validCount:hasValidField?validCount:null,invalidCount:hasValidField?invalidCount:null,disputeStatus:(!active.length&&pending.length)?'pending':''}
 const res=complianceLightOf(agg)
 if(pending.length&&res.level!=='red'){
  return {...res,level:'reviewing',label:'申诉复核中',tone:'purple',hasSignal:true,hasPending:true,summaryText:(res.summaryText?res.summaryText+' · ':'')+'存在申诉复核记录，暂不升红灯'}
 }
 return {...res,hasSignal:true,hasPending:pending.length>0}
}

function complianceBadgeHtml(comp){
 if(!comp||comp.level==='none')return `<span class="compliance-badge is-gray">暂无实战结果</span>`
 const cls=comp.level==='red'?'is-red':comp.level==='yellow'?'is-orange':comp.level==='green'?'is-teal':comp.level==='reviewing'?'is-purple':'is-gray'
 return `<span class="compliance-badge ${cls}" title="${esc(comp.summaryText||comp.label)}"><i></i>${esc(comp.label)}</span>`
}

function corpusCasesCompareHtml(sig){
 const best=sig?.cases?.best
 const worst=sig?.cases?.worst
 if(!best&&!worst)return ''
 const card=(c,kind,title)=>{
  if(!c)return ''
  const clips=Array.isArray(c.clips)?c.clips:[]
  return `<div class="corpus-case-card is-${kind}">
   <div class="between wrap" style="gap:6px;margin-bottom:4px">
    <b>${esc(title)}</b>
    <span class="muted" style="font-size:11.5px">${c.date?esc(c.date):''}${c.carModel?' · '+esc(c.carModel):''}${c.score!=null?' · <b>'+esc(c.score)+'分</b>':''}</span>
   </div>
   ${c.summary?`<p class="corpus-case-summary">${esc(c.summary)}</p>`:''}
   ${c.topGap?`<div class="corpus-case-meta"><b>关注点：</b>${esc(c.topGap)}</div>`:''}
   ${c.nextAction?`<div class="corpus-case-meta"><b>下一步：</b>${esc(c.nextAction)}</div>`:''}
   ${clips.length?`<div class="corpus-clips">${clips.map(cl=>`<div class="corpus-clip-row"><span class="corpus-clip-time">${esc(formatClipMs(cl.start))}–${esc(formatClipMs(cl.end))}</span><span class="corpus-clip-role">${esc(cl.role||'对话')}</span><span class="corpus-clip-text">${esc(cl.text||'')}</span></div>`).join('')}</div>`:''}
  </div>`
 }
 return `<div class="corpus-cases-grid">${card(best,'best','高分标杆')}${card(worst,'worst','低分待改')}</div>`
}

function corpusTagsStripHtml(sig){
 const comps=Array.isArray(sig?.competitors)?sig.competitors.filter(x=>Array.isArray(x)&&x[0]):[]
 const cons=Array.isArray(sig?.concerns)?sig.concerns.filter(x=>Array.isArray(x)&&x[0]):[]
 if(!comps.length&&!cons.length)return ''
 return `<div class="corpus-tags-strip">
  ${comps.length?`<div class="corpus-tag-group"><small class="muted">竞品提及</small>${comps.map(([n,c])=>`<span class="corpus-freq-chip is-comp">${esc(n)} <b>${esc(c??0)}</b></span>`).join('')}</div>`:''}
  ${cons.length?`<div class="corpus-tag-group"><small class="muted">客户关注</small>${cons.map(([n,c])=>`<span class="corpus-freq-chip is-concern">${esc(n)} <b>${esc(c??0)}</b></span>`).join('')}</div>`:''}
 </div>`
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
  :(behSource==='coaching'?`情景演练最高分 ${beh} 分`:'暂无实战结果 / 暂无演练分')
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
 const slotTag=showSlot&&diag.isDemoSlot?`<span class="corpus-slot-chip">外部语料分析（示例）</span>`:''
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
 if(!isHQ())return toast('仅总部运营可导入外部语料分析结果')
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
  sourceNote:'外部语料分析（示例）· 直接接收外部语料分析服务输出的结果数据',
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
 save();render(true);toast(`已导入 ${people[idx][0]} · ${kpId} 外部语料分析结果（示例），雷达与诊断已即时刷新`)
}

// 完全虚构脱敏的外部 V8 同构样例 JSON（不含任何真实姓名、mid、orgId 或原始客户对话）
const SAMPLE_EXTERNAL_V8_JSON={
 stores:[
  {
   shortName:'上海静安体验店',
   orgId:'ORG-DEMO-SHJA',
   period90:'2026-09-28 至 2026-12-26（示例）',
   periodV2:'2026-12-18 至 2026-12-26（示例）',
   excluded:['示例离职顾问'],
   advisors:[
    {
     name:'陈晓',mid:'MI-10001',
     edp:{isFrontline:true,posStatus:'有效'},
     kp:'KP-P02',sampleCount:14,validCount:12,invalidCount:2,riskDenom:10,
     tdObjN:4,tdFailN:1,slObjN:6,slSevN:0,
     spRate:64,engRate:70,needRate:66,objRate:58,closeRate:74,pfoRate:72,noiRate:80,iexpRate:68,
     outcomeHint:'neutral',
     excerpt:'示例：已展示 YU7 空间亮点，建议在雨雪场景对比与四驱边界说明上继续强化。',
     competitors:[['极氪 7X',2],['Model Y',2]],
     concerns:[['后排空间',3],['冬季续航',2]]
    },
    {
     name:'示例离职顾问',mid:'MI-99901',excluded:true,
     edp:{isFrontline:true,posStatus:'离职'},
     kp:'KP-P01',spRate:55
    },
    {
     name:'示例非一线岗位',mid:'MI-99902',
     edp:{isFrontline:false,posStatus:'有效'},
     kp:'KP-P01',spRate:60
    },
    {
     name:'示例未匹配员工',mid:'MI-99903',
     edp:{isFrontline:true,posStatus:'有效'},
     kp:'KP-P01',spRate:70
    }
   ]
  },
  {
   shortName:'无门店',
   orgId:null,
   period90:'近 90 天业绩窗（示例）',
   periodV2:'近 9 天语料窗（示例）',
   advisors:[
    {
     name:'林清',mid:'MI-10006',
     edp:{isFrontline:true,posStatus:'有效'},
     kp:'KP-A01',sampleCount:10,validCount:10,invalidCount:1,riskDenom:6,
     tdObjN:0,tdFailN:0,slObjN:6,slSevN:0,
     noiRate:86,objRate:84,iexpRate:88,
     outcomeHint:'up',
     excerpt:'示例：线上客服准确说明 OTA 灰度推送机制，未做具体日期承诺并约定回访。',
     concerns:[['OTA 推送',4],['远程控车',2]]
    }
   ]
  }
 ]
}

const CORPUS_IMPORT_MAX_BATCH=100

function matchCorpusPersonByStoreAndId(storeInfo,adv){
 const stName=String(storeInfo?.shortName||storeInfo?.store||storeInfo?.name||'').trim()
 const orgId=storeInfo?.orgId!=null?String(storeInfo.orgId).trim():''
 const isNoStoreInput=!stName||['null','undefined','无门店','无固定门店','直管','线上直管'].includes(stName)||(!orgId&&/无固定门店|无门店|直管|线上客服/.test(stName))
 const mid=String(adv?.mid||adv?.empId||'').trim()
 const name=String(adv?.name||'').trim()
 // 无门店 / orgId 与门店均为空时：严禁仅凭姓名误绑到有固定门店的员工！
 // 仅允许按 mid/empId 精确匹配，或仅在 isNoStorePerson(i) 且姓名唯一时匹配
 if(isNoStoreInput||(!orgId&&!stName)){
  if(mid&&typeof empIdFor==='function'){
   for(let i=0;i<people.length;i++){
    if(empIdFor(i)===mid)return i
   }
  }
  if(name){
   const cands=[]
   for(let i=0;i<people.length;i++){
    if(people[i]?.[0]===name&&isNoStorePerson(i))cands.push(i)
   }
   if(cands.length===1)return cands[0]
  }
  return -1
 }
 const matchIdOrName=i=>{
  const p=people[i]
  if(!p)return false
  if(mid&&typeof empIdFor==='function'&&empIdFor(i)===mid)return true
  if(name&&p[0]===name)return true
  return false
 }
 // 有门店/orgId 时优先匹配同店（允许 orgId 匹配 storeCode 或 storeName 包含 shortName）
 const storeMatch=i=>{
  const p=people[i]
  if(!p)return false
  const pStore=String(p[2]||'').trim()
  if(stName&&pStore&&(pStore===stName||pStore.includes(stName)||stName.includes(pStore)))return true
  if(orgId&&Array.isArray(db.stores)){
   const sm=db.stores.find(s=>s.code===orgId||s.orgId===orgId)
   if(sm&&sm.name===pStore)return true
  }
  return false
 }
 for(let i=0;i<people.length;i++){
  if(storeMatch(i)&&matchIdOrName(i))return i
 }
 return -1
}

function importExternalCorpusJson(raw){
 if(!isHQ()){
  toast('仅总部运营可导入外部语料分析结果')
  return {ok:false,imported:0,skipped:0,unmatched:0,details:['权限不足：仅总部运营可执行导入']}
 }
 let payload=raw
 if(typeof raw==='string'){
  try{payload=JSON.parse(raw)}catch(err){
   const res={ok:false,imported:0,skipped:0,unmatched:0,details:['数据格式解析失败，请检查括号与逗号格式']}
   view.corpusImportResult=res
   toast('数据格式解析失败')
   render(true)
   return res
  }
 }
 if(!payload||typeof payload!=='object'){
  const res={ok:false,imported:0,skipped:0,unmatched:0,details:['导入内容必须为有效的结构化对象或数组']}
  view.corpusImportResult=res
  toast('导入内容格式无效')
  render(true)
  return res
 }
 db.corpusSignals=Array.isArray(db.corpusSignals)?db.corpusSignals:[]
 let storeList=[]
 const hasSingleData=(payload.personIdx!=null||payload.mid||payload.name)&&(payload.kp||payload.mustHitRate!=null||payload.slObjN!=null||payload.tdObjN!=null||payload.excerpt||Object.keys(EXTERNAL_CORPUS_FIELD_MAP).some(k=>payload[k]!=null))
 if(Array.isArray(payload.stores))storeList=payload.stores
 else if(Array.isArray(payload.advisors))storeList=[payload]
 else if(Array.isArray(payload))storeList=[{shortName:'',orgId:null,advisors:payload}]
 else if(hasSingleData)storeList=[{shortName:payload.store||'',orgId:payload.orgId??null,advisors:[payload]}]
 else{
  const res={ok:false,imported:0,skipped:0,unmatched:0,details:['无效的导入结构：请提供包含门店或顾问记录数组的外部导出数据']}
  view.corpusImportResult=res
  toast('导入结构无效，请检查字段')
  render(true)
  return res
 }
 const totalAdvCount=storeList.reduce((sum,st)=>sum+(Array.isArray(st?.advisors)?st.advisors.length:0),0)
 if(totalAdvCount>CORPUS_IMPORT_MAX_BATCH){
  const res={ok:false,imported:0,skipped:0,unmatched:0,details:[`单批导入超过上限（当前 ${totalAdvCount} 条，最多 ${CORPUS_IMPORT_MAX_BATCH} 条/批），请拆分后分批导入`]}
  view.corpusImportResult=res
  toast(`单批导入超过 ${CORPUS_IMPORT_MAX_BATCH} 条上限`)
  render(true)
  return res
 }

 let imported=0,skipped=0,unmatched=0
 const details=[]
 storeList.forEach(st=>{
  const excludedSet=new Set((Array.isArray(st.excluded)?st.excluded:[]).map(x=>String(x||'').trim()).filter(Boolean))
  const advs=Array.isArray(st.advisors)?st.advisors:[]
  advs.forEach(adv=>{
   if(!adv||typeof adv!=='object')return
   const aName=String(adv.name||'').trim()
   const aMid=String(adv.mid||adv.empId||'').trim()
   const isExcluded=!!adv.excluded||(aName&&excludedSet.has(aName))||(aMid&&excludedSet.has(aMid))
   const isNonFrontline=adv.edp&&adv.edp.isFrontline===false
   const isInactive=adv.edp&&adv.edp.posStatus&&adv.edp.posStatus!=='有效'
   if(isExcluded||isNonFrontline||isInactive){
    skipped++
    details.push(`跳过：${aName||aMid||'未知'}（${isExcluded?'非一线/离职已跳过':isNonFrontline?'非一线岗位':'岗位状态非有效'}）`)
    return
   }
   let pIdx=-1
   if(adv.personIdx!=null&&people[+adv.personIdx])pIdx=+adv.personIdx
   else pIdx=matchCorpusPersonByStoreAndId(st,adv)
   if(pIdx<0){
    unmatched++
    details.push(`未匹配：${aName||aMid||'未知'}（${st.shortName||st.orgId||'无门店'}）`)
    return
   }
   // 子项率值映射
   const mappedRates=[]
   Object.entries(EXTERNAL_CORPUS_FIELD_MAP).forEach(([extKey,meta])=>{
    if(adv[extKey]!=null&&Number.isFinite(Number(adv[extKey]))){
     mappedRates.push({extKey,kp:meta.kp,dim:meta.dim,label:meta.label,val:Math.max(0,Math.min(100,Math.round(Number(adv[extKey]))))})
    }
   })
   const kpId=String(adv.kp||mappedRates[0]?.kp||'KP-P01').trim()
   if(!db.kps.some(k=>k.id===kpId)){
    unmatched++
    details.push(`未匹配 KP：${people[pIdx][0]} · ${kpId}`)
    return
   }
   const mustHit=adv.mustHitRate!=null&&Number.isFinite(Number(adv.mustHitRate))
    ?Math.max(0,Math.min(100,Math.round(Number(adv.mustHitRate))))
    :(mappedRates.length?Math.round(mappedRates.reduce((s,r)=>s+r.val,0)/mappedRates.length):0)
   const sampleCount=Math.max(1,Math.round(Number(adv.sampleCount||adv.validCount||adv.riskDenom||((Number(adv.tdObjN)||0)+(Number(adv.slObjN)||0))||10)))
   const redlineHits=Math.max(0,Math.round(Number(adv.redlineHits!=null?adv.redlineHits:((Number(adv.tdFailN)||0)+(Number(adv.slSevN)||0)))))
   const exist=db.corpusSignals.find(x=>+x.personIdx===pIdx&&x.kp===kpId)
   const rec={
    id:exist?exist.id:nextSeqId(db.corpusSignals,'CS-'),
    personIdx:pIdx,kp:kpId,sampleCount,mustHitRate:mustHit,redlineHits,
    outcomeHint:['up','down','neutral'].includes(adv.outcomeHint)?adv.outcomeHint:'neutral',
    excerpt:String(adv.excerpt||'外部语料分析（示例）批量导入结果').trim(),
    period:String(st.periodV2||adv.period||'近 30 天抽检').trim(),
    corpusWindow:String(adv.corpusWindow||st.periodV2||'近 9 天语料窗（示例）').trim(),
    perfWindow:String(adv.perfWindow||st.period90||'近 90 天业绩窗（示例）').trim(),
    sourceNote:'外部语料分析（示例）· 批量导入',
    isDemoSlot:true,disputed:false,disputeNote:'',disputeStatus:'',updatedAt:today()
   }
   if(adv.validCount!=null)rec.validCount=Math.max(0,Math.round(Number(adv.validCount)||0))
   if(adv.invalidCount!=null)rec.invalidCount=Math.max(0,Math.round(Number(adv.invalidCount)||0))
   if(adv.riskDenom!=null)rec.riskDenom=Math.max(0,Math.round(Number(adv.riskDenom)||0))
   if(adv.tdObjN!=null)rec.tdObjN=Math.max(0,Math.round(Number(adv.tdObjN)||0))
   if(adv.tdFailN!=null)rec.tdFailN=Math.max(0,Math.round(Number(adv.tdFailN)||0))
   if(adv.slObjN!=null)rec.slObjN=Math.max(0,Math.round(Number(adv.slObjN)||0))
   if(adv.slSevN!=null)rec.slSevN=Math.max(0,Math.round(Number(adv.slSevN)||0))
   if(adv.cases&&typeof adv.cases==='object')rec.cases=adv.cases
   if(Array.isArray(adv.competitors))rec.competitors=adv.competitors
   if(Array.isArray(adv.concerns))rec.concerns=adv.concerns
   if(mappedRates.length)rec.mappedRates=mappedRates
   if(exist)Object.assign(exist,rec)
   else db.corpusSignals.unshift(rec)
   imported++
   details.push(`已导入：${people[pIdx][0]}（${personStoreDisplay(pIdx)}）· ${kpId} · 命中 ${mustHit}%`)
  })
 })
 const res={ok:true,imported,skipped,unmatched,details}
 view.corpusImportResult=res
 save();render(true)
 toast(`成功导入/更新 ${imported} 条 · 跳过非一线/离职 ${skipped} 人 · 未匹配 ${unmatched} 人`)
 return res
}

function fillSampleCorpusJson(){
 if(!isHQ())return toast('仅总部运营可填入样例数据')
 view.corpusJsonDraft=JSON.stringify(SAMPLE_EXTERNAL_V8_JSON,null,2)
 view.corpusIngestOpen=true
 render(true)
 toast('已填入脱敏样例数据，点击「解析并导入数据」即可体验批量导入')
}

function learnCorpusKpCardExtra(personIdx,kpId){
 const diag=kpSignalDiagnosis(personIdx,kpId)
 const evKey=personIdx+'|'+kpId
 const evOpen=view.corpusEvKey===evKey
 const dispOpen=view.corpusDisputeKey===evKey
 const sig=diag.corpus
 const comp=sig?complianceLightOf(sig):null
 const winTxt=corpusTimeWindowText(sig)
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
   ${sig?`<span><b>语料抽检：</b>${sig.sampleCount||0} 通 · 必说点命中 <b>${sig.mustHitRate}%</b> · 红线触发 <b>${sig.redlineHits||0}</b> 次</span><span><b>业务结果提示：</b>${esc(outcomeHintLabel(sig.outcomeHint))}（示例）</span>${comp?complianceBadgeHtml(comp):''}`:'<span><b>语料信号：</b>暂无实战结果</span>'}
  </div>
  ${winTxt?`<small class="muted">${esc(winTxt)} · 主轨能力分与副轨合规灯号解耦</small>`:''}
  ${sig?.excerpt?`<div class="corpus-excerpt"><small class="muted">脱敏原话摘录（${esc(sig.sourceNote||'外部语料分析（示例）')}）</small><p>${esc(sig.excerpt)}</p></div>`:''}
  ${corpusCasesCompareHtml(sig)}
  ${corpusTagsStripHtml(sig)}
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
 const impRes=view.corpusImportResult
 const resHtml=impRes?`<div class="corpus-import-result ${impRes.ok?'is-ok':'is-err'}">
  <div class="between wrap" style="gap:6px">
   <b>成功导入/更新 ${impRes.imported} 条 · 跳过非一线/离职 ${impRes.skipped} 人 · 未匹配 ${impRes.unmatched} 人</b>
  </div>
  ${Array.isArray(impRes.details)&&impRes.details.length?`<ul class="corpus-import-details">${impRes.details.slice(0,8).map(d=>`<li>${esc(d)}</li>`).join('')}</ul>`:''}
 </div>`:''
 return `<div class="panel corpus-ingest-panel">
  <div class="between wrap" style="gap:8px;margin-bottom:10px">
   <div>
    <h3 style="margin:0;font-size:15px">导入语料结果 <span class="corpus-slot-chip">外部语料分析（示例）</span></h3>
    <small class="muted">支持单条录入或外部评估数据（批量导入）（优先按门店编号 / 门店名 + 工号 / 姓名匹配；无门店岗位仅按工号 / 姓名匹配，自动跳过非一线与离职人员）。</small>
   </div>
   <button type="button" class="outline slim" data-a="toggleCorpusIngest">收起</button>
  </div>
  <form class="corpus-ingest-form" data-f="saveCorpusSignalIngest">
   <div class="corpus-ingest-grid">
    <label>员工 *<input type="search" class="sel-filter-inp" data-k="corpusOptFilter" placeholder="搜索姓名 / 工号 / 门店…" autocomplete="off" aria-label="筛选员工"><select name="personIdx">${staffOpts.map(({p,i})=>`<option value="${i}" data-q="${esc(norm(p[0]+' '+p[1]+' '+personStoreDisplay(i)+' '+(typeof personMid==='function'?personMid(i):'')))}">${esc(p[0])} · ${esc(p[1])}（${esc(personStoreDisplay(i))}）</option>`).join('')}</select></label>
    <label>知识点 KP *<input type="search" class="sel-filter-inp" data-k="corpusOptFilter" placeholder="搜索 KP 编号 / 名称…" autocomplete="off" aria-label="筛选知识点"><select name="kp">${db.kps.map(k=>`<option value="${esc(k.id)}" data-q="${esc(norm(k.id+' '+k.name))}">${esc(k.id)} · ${esc(k.name)}</option>`).join('')}</select></label>
    <label>抽检通数 *<input type="number" name="sampleCount" min="1" max="999" value="12" required></label>
    <label>必说点命中率 (0-100) *<input type="number" name="mustHitRate" min="0" max="100" value="60" required></label>
    <label>红线触发次数<input type="number" name="redlineHits" min="0" max="99" value="0"></label>
    <label>业务结果提示（示例）<select name="outcomeHint"><option value="neutral">持平</option><option value="up">向好</option><option value="down">偏弱</option></select></label>
   </div>
   <label style="display:block;margin-top:10px">脱敏原话摘录 *<textarea name="excerpt" rows="2" placeholder="输入脱敏后的关键原话摘录（禁止包含客户手机号、车牌等个人敏感信息）" required></textarea></label>
   <div class="row wrap" style="gap:8px;margin-top:10px">
    <button type="submit" class="primary slim">导入结果并即时刷新</button>
    <button type="button" class="outline slim" data-a="toggleCorpusIngest">取消</button>
   </div>
  </form>
  <div class="divider" style="margin:14px 0"></div>
  <form class="corpus-json-form" data-f="runCorpusJsonImport">
   <div class="between wrap" style="gap:8px;margin-bottom:6px">
    <b style="font-size:13.5px">外部评估数据（批量导入）</b>
    <button type="button" class="outline slim" data-a="fillSampleCorpusJson">填入脱敏样例数据</button>
   </div>
   <textarea name="jsonText" rows="6" class="corpus-json-textarea" placeholder='粘贴外部系统导出数据'>${esc(view.corpusJsonDraft||'')}</textarea>
   <div class="row wrap" style="gap:8px;margin-top:8px">
    <button type="submit" class="primary slim">解析并导入数据</button>
    <small class="muted">已配置指标口径对照：${Object.keys(EXTERNAL_CORPUS_FIELD_MAP).slice(0,5).join(' / ')} 等 8 项</small>
   </div>
  </form>
  ${resHtml}
 </div>`
}

function statsCorpusRowDetailHtml(r){
 const key=String(r.idx)
 if(view.statCorpusDetailIdx!==key)return ''
 const sum=personCorpusSummary(r.idx)
 const comp=personComplianceOf(r.idx)
 const baseInfo=typeof personBaselineInfo==='function'?personBaselineInfo(r.idx,'store'):null
 const items=sum.diags.filter(d=>d.quad!=='untested')
 if(!items.length)return `<div class="corpus-row-panel spacing"><div class="between wrap" style="gap:8px"><b>${esc(r.name)}（${esc(personStoreDisplay(r.idx))}） · 三层信号归因与合规副轨</b><button type="button" class="link" data-a="toggleStatCorpusDetail" data-v="">收起</button></div><div class="corpus-ev-box" style="margin-top:8px"><span class="muted">该员工暂无认知测评或外部语料分析信号记录。</span></div></div>`
 return `<div class="corpus-row-panel spacing">
  <div class="between wrap" style="gap:8px;margin-bottom:8px">
   <div class="row wrap" style="gap:8px"><b>${esc(r.name)}（${esc(personStoreDisplay(r.idx))}） · 三层信号归因与合规副轨</b>${complianceBadgeHtml(comp)}<span class="corpus-slot-chip">外部语料分析（示例）</span></div>
   <button type="button" class="link" data-a="toggleStatCorpusDetail" data-v="">收起</button>
  </div>
  <div class="muted" style="font-size:12px;margin-bottom:8px">主轨能力分与副轨合规灯号解耦 · 合规口径：${esc(comp.summaryText||'暂无风险评估样本')}</div>
  <div class="corpus-diag-list">${items.map(d=>{
   const kpObj=db.kps.find(k=>k.id===d.kp)
   const sig=d.corpus
   const sigComp=sig?complianceLightOf(sig):null
   const winTxt=corpusTimeWindowText(sig)
   // 计算对比基准差值（有门店对比本店均值；无门店对比同岗位均值或目标标尺）
   let deltaText='暂无同基准样本'
   if(baseInfo&&baseInfo.hasSample&&d.beh!=null){
    const dimDef=typeof evalDimsOf==='function'?evalDimsOf().find(dm=>(dm.kps||[]).includes(d.kp)):null
    const baseVal=dimDef&&baseInfo.map?.[dimDef.dk]!=null?baseInfo.map[dimDef.dk]:null
    if(baseVal!=null){
     const diff=d.beh-baseVal
     deltaText=`较${baseInfo.shortLabel} ${diff>=0?'+':''}${diff} 分（基准 ${baseVal}）`
    }else if(baseInfo.note){
     deltaText=baseInfo.note
    }
   }else if(baseInfo?.note){
    deltaText=baseInfo.note
   }
   const rawLine=sig?`语料有效 ${sig.validCount??sig.sampleCount??0} 条${sig.invalidCount?`（过滤无效 ${sig.invalidCount}）`:''} · 命中 ${sig.mustHitRate}% · 红线 ${sig.redlineHits||0} 次${sig.tdObjN?` · 试驾 ${sig.tdFailN||0}/${sig.tdObjN}`:''}${sig.slObjN?` · 电话/会话 ${sig.slSevN||0}/${sig.slObjN}`:''}`:d.evidenceText
   const actHtml=d.quad==='gap_practice'
    ?btn('corpusDispatchDrill','派陪练','messages-square','primary slim',`${r.idx}|${d.kp}`)
    :d.quad==='gap_basic'
    ?btn('corpusDispatchRemedial','派补训','refresh-cw','outline slim',`${r.idx}|${d.kp}`)
    :d.quad==='non_ability'
    ?btn('corpusEscalateHq','转总部排查','flag','outline slim',`${r.idx}|${d.kp}`)
    :d.quad==='benchmark'
    ?btn('corpusPromoteShowcase','沉淀话术','sparkles','outline slim',`${r.idx}|${d.kp}`)
    :d.quad==='reviewing'&&sig
    ?`${btn('resolveCorpusDispute','采纳误判','check','primary slim',`${sig.id}|accepted`)}${btn('resolveCorpusDispute','维持原判','x','outline slim',`${sig.id}|rejected`)}`
    :''
   return `<div class="corpus-diag-item">
    <div style="min-width:0;flex:1">
     <div class="row wrap" style="gap:6px">${quadBadgeHtml(d,true)}<b>${esc(d.kp)} · ${esc(kpObj?.name||'')}</b>${sigComp?complianceBadgeHtml(sigComp):''}</div>
     <div class="corpus-four-lines">
      <div><span class="cfl-k">① 原始分子分母</span><span>${esc(rawLine)}</span></div>
      <div><span class="cfl-k">② 较基准对比</span><span>${esc(deltaText)}</span></div>
      <div><span class="cfl-k">③ 带教建议</span><span>${esc(d.reason)}</span></div>
      <div><span class="cfl-k">④ 口径与样本</span><span>${esc(winTxt||'常规抽检窗')} · ${esc(sigComp?sigComp.summaryText:'按主轨认知/演练展示')}</span></div>
     </div>
     ${sig?.excerpt?`<p class="corpus-excerpt-inline">脱敏摘录：${esc(sig.excerpt)}</p>`:''}
     ${corpusCasesCompareHtml(sig)}
     ${corpusTagsStripHtml(sig)}
     ${d.quad==='reviewing'&&sig?.disputeNote?`<div style="font-size:12px;color:#6d28d9;margin-top:3px"><b>员工申诉：</b>${esc(sig.disputeNote)}</div>`:''}
    </div>
    <div class="row wrap" style="gap:6px;flex:none">${actHtml}</div>
   </div>`
  }).join('')}</div>
 </div>`
}

/* ---------- Item 35：人员能力档案独立整页双栏工作台（statSub=person） ---------- */

function personPracticeScoreOf(idx){
 const p=people[+idx]
 if(!p)return null
 // 方舟(9)零假分契约：无认知测评且无语料信号时绝不返回伪造实战分
 const hasCog=!!db.readiness?.[+idx]?.scores&&Object.keys(db.readiness[+idx].scores).length>0
 const hasCorpus=corpusSignalsList().some(x=>+x.personIdx===+idx&&x.disputeStatus!=='accepted')
 if(+idx===9&&!hasCog&&!hasCorpus)return null
 const items=(typeof personRadarItems==='function'?personRadarItems(idx):[]).filter(x=>x&&x.innerVal!=null)
 if(!items.length)return null
 const ws=items.reduce((s,x)=>s+(+x.weight||0),0)||1
 return Math.round(items.reduce((s,x)=>s+(+x.weight||0)*(+x.innerVal||0),0)/ws)
}

function personTenureInfo(idx){
 const p=people[+idx]
 const days=p&&Number.isFinite(+p[4])?+p[4]:null
 const rich=db.corpusRichProfiles?.[+idx]||null
 const joinedDate=rich?.joinedDate||''
 if(days==null)return {tier:'待核实',tone:'gray',days:null,joinedDate,label:'入职天数待补充'}
 if(days<180)return {tier:'爬坡期（<6月）',tone:'orange',days,joinedDate,label:`爬坡期 · ${days} 天`}
 if(days<365)return {tier:'成长期（6-12月）',tone:'blue',days,joinedDate,label:`成长期 · ${days} 天`}
 return {tier:'成熟期（≥12月）',tone:'teal',days,joinedDate,label:`成熟期 · ${days} 天`}
}

function personTalentTypeOf(idx){
 const p=people[+idx]
 if(!p)return {key:'pending',label:'待评定',short:'待评定',tone:'gray',desc:'人员信息缺失'}
 const pScore=personPracticeScoreOf(idx)
 const mScore=typeof calcReadiness==='function'?calcReadiness(idx).val:null
 // 方舟等无数据员工严格诚实标「待评定」
 if(pScore==null&&mScore==null){
  return {key:'pending',label:'待评定',short:'待评定',tone:'gray',desc:'暂无实战结果与认知测评数据'}
 }
 if(pScore==null){
  return {key:'pending',label:'待评定',short:'待评定',tone:'gray',desc:'已有认知测评，暂无实战结果'}
 }
 const pHigh=pScore>=75
 const mHigh=(mScore!=null?mScore:pScore)>=75
 if(pHigh&&mHigh)return {key:'dual_high',label:'双优标杆',short:'双优',tone:'teal',desc:'实战动作与认知/结果表现双优'}
 if(!pHigh&&mHigh)return {key:'norm_low_conv',label:'高认知·转化待突破',short:'高认待突',tone:'blue',desc:'理论/认知较稳，实战开口与转化待突破'}
 if(pHigh&&!mHigh)return {key:'res_low_norm',label:'强结果·动作待规范',short:'强果待规',tone:'orange',desc:'实战表现突出，认知或标准动作待巩固'}
 return {key:'dual_low',label:'双低重点帮扶',short:'重点帮扶',tone:'red',desc:'认知与实战均偏弱，建议优先入店带教与补训'}
}

function personSidebarScopeIndices(activeIdx){
 const actor=whoAmI()
 const active=people[+activeIdx]
 if(!active)return []
 const allStaff=people.map((p,i)=>({p,i})).filter(({p})=>!['总部运营','区域培训老师'].includes(p[1])).map(x=>x.i)
 const scoped=allStaff.filter(i=>{
  if(actor==='tech'||actor==='support')return false
  if(actor==='manager')return people[i]?.[2]===managerStore()
  if(actor==='regional')return typeof regionMatch==='function'?regionMatch(people[i]?.[3]||'',myRegion()):true
  if(['sales','testdrive','dcc','delivery','service','parts'].includes(actor))return +i===+db.person
  return true
 })
 const activeNoStore=isNoStorePerson(activeIdx)
 if(activeNoStore){
  const sameRole=scoped.filter(i=>people[i]?.[1]===active[1])
  const otherNoStore=scoped.filter(i=>isNoStorePerson(i)&&people[i]?.[1]!==active[1])
  const rest=scoped.filter(i=>!isNoStorePerson(i))
  return [...sameRole,...otherNoStore,...rest]
 }
 const sameStore=scoped.filter(i=>people[i]?.[2]===active[2])
 const rest=scoped.filter(i=>people[i]?.[2]!==active[2])
 return [...sameStore,...rest]
}

function personPkCandidates(activeIdx){
 const active=people[+activeIdx]
 if(!active)return []
 const pool=personSidebarScopeIndices(activeIdx).filter(i=>+i!==+activeIdx)
 const activeNoStore=isNoStorePerson(activeIdx)
 const sameGroup=activeNoStore
  ?pool.filter(i=>people[i]?.[1]===active[1]||isNoStorePerson(i))
  :pool.filter(i=>people[i]?.[2]===active[2])
 const withScore=i=>personPracticeScoreOf(i)!=null||(typeof calcReadiness==='function'&&calcReadiness(i).val!=null)
 const ordered=[...sameGroup,...pool.filter(i=>!sameGroup.includes(i))]
 return ordered.filter(withScore)
}

function canViewPersonProfile(idx){
 const p=people[+idx]
 if(!p)return false
 const actor=whoAmI()
 if(['tech','support'].includes(actor))return false
 if(isManager()&&p[2]!==managerStore())return false
 if(isRegional()&&!regionMatch(p[3]||'',myRegion()))return false
 if(['sales','testdrive','dcc','delivery','service','parts'].includes(actor)&&+idx!==+db.person)return false
 return true
}

function renderDualRadarWithPkSvg(items,opt={}){
 const n=items.length,W=opt.w||320,H=opt.h||280,cx=W/2,cy=H/2+4,R=opt.r||92
 if(!n)return '<p class="muted">暂无评价维度</p>'
 const pkItems=Array.isArray(opt.pkItems)&&opt.pkItems.length===n?opt.pkItems:null
 const pkName=opt.pkName||''
 const safeVal=v=>v==null?0:Math.max(0,Math.min(100,+v||0))
 const pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n,rr=R*safeVal(v)/100;return [+(cx+rr*Math.cos(a)).toFixed(1),+(cy+rr*Math.sin(a)).toFixed(1)]}
 const grid=[25,50,75,100].map(g=>`<polygon points="${items.map((_,i)=>pt(i,g).join(',')).join(' ')}" fill="none" stroke="#e9edf4" stroke-width="1"/>`).join('')
 const axes=items.map((_,i)=>{const p=pt(i,100);return `<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="#e9edf4"/>`}).join('')
 const tgt=`<polygon points="${items.map((it,i)=>pt(i,it.target).join(',')).join(' ')}" fill="none" stroke="#98a2b3" stroke-width="1.3" stroke-dasharray="4 3"/>`
 const hasAnyOuter=items.some(it=>it.val!=null)
 const hasAnyInner=items.some(it=>it.innerVal!=null)
 const hasAnyPk=pkItems&&pkItems.some(it=>it.innerVal!=null||it.val!=null)
 const outer=hasAnyOuter?`<polygon points="${items.map((it,i)=>pt(i,it.val).join(',')).join(' ')}" fill="rgba(43,111,224,.10)" stroke="#2b6fe0" stroke-width="1.8"/>`:''
 const inner=hasAnyInner?`<polygon points="${items.map((it,i)=>pt(i,it.innerVal).join(',')).join(' ')}" fill="rgba(243,93,19,.20)" stroke="#f35d13" stroke-width="2.2"/>`:''
 const pkPoly=hasAnyPk?`<polygon class="radar-pk-poly" points="${pkItems.map((it,i)=>pt(i,it.innerVal??it.val).join(',')).join(' ')}" fill="rgba(124,58,237,.08)" stroke="#7c3aed" stroke-width="2" stroke-dasharray="6 3"/>`:''
 const allUntested=!hasAnyOuter&&!hasAnyInner
 const centerHint=allUntested?`<g><rect x="${cx-42}" y="${cy-12}" width="84" height="24" rx="12" fill="#f3f5f9" stroke="#d5dce8"/><text x="${cx}" y="${cy+1}" font-size="11" fill="#6b788e" font-weight="600" text-anchor="middle" dominant-baseline="middle">暂无实战结果</text></g>`:''
 const dots=items.map((it,i)=>{
  const a=-Math.PI/2+i*2*Math.PI/n,cos=Math.cos(a)
  const lp=pt(i,121)
  const anchor=cos>0.25?'start':cos<-0.25?'end':'middle'
  const showScore=it.innerVal!=null?it.innerVal:(it.val!=null?it.val:null)
  const dot=it.innerVal!=null?(()=>{const p=pt(i,it.innerVal);return `<circle cx="${p[0]}" cy="${p[1]}" r="${it.gap?4.5:3.5}" fill="${it.gap?'#d94342':'#f35d13'}"/>`})():(it.val!=null?(()=>{const p=pt(i,it.val);return `<circle cx="${p[0]}" cy="${p[1]}" r="3.2" fill="#2b6fe0"/>`})():'')
  const scoreTxt=showScore!=null?`<tspan fill="${it.gap?'#c8323a':'#f35d13'}" font-weight="700"> ${showScore}</tspan>`:''
  return `${dot}<text x="${lp[0]}" y="${lp[1]}" font-size="11.5" fill="${it.untested?'#8c98ad':it.gap?'#c8323a':'#344054'}" font-weight="${it.gap?'700':'600'}" text-anchor="${anchor}" dominant-baseline="middle">${esc(it.label)}${scoreTxt}</text>`
 }).join('')
 const pkDots=hasAnyPk?pkItems.map((it,i)=>{const v=it.innerVal??it.val;if(v==null)return '';const p=pt(i,v);return `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#7c3aed"/>`}).join(''):''
 return `<div class="radar-box"><svg viewBox="-38 -14 ${W+76} ${H+28}" style="width:100%;max-width:${W+48}px;height:auto">${grid}${axes}${tgt}${outer}${inner}${pkPoly}${dots}${pkDots}${centerHint}</svg><div class="radar-legend"><span><i style="background:#2b6fe0"></i>认知掌握度（蓝外圈）</span><span><i style="background:#f35d13"></i>实战能力分（橙内圈）</span><span><i style="background:#98a2b3"></i>${esc(opt.baseLabel||'全城标尺')}（虚线）</span>${hasAnyPk?`<span><i style="background:#7c3aed"></i>PK · ${esc(pkName)}（紫虚线）</span>`:''}</div></div>`
}

function personDimDeltaTableHtml(items,baseLabel='标尺',pkItems=null,pkName=''){
 const hasPk=Array.isArray(pkItems)&&pkItems.length===items.length
 return `<div class="tblwrap radar-tbl-wrap"><table class="cms-table radar-tbl person-dim-tbl"><thead><tr><th>能力维度</th><th style="width:52px">权重</th><th style="width:56px">学/考</th><th style="width:56px">实战</th><th style="width:66px">${esc(baseLabel)}</th><th style="width:72px">较基准</th>${hasPk?`<th style="width:68px">PK·${esc(pkName)}</th>`:''}<th style="width:78px">诊断</th></tr></thead><tbody>${items.map((it,i)=>{
  const refVal=it.innerVal!=null?it.innerVal:it.val
  const delta=(refVal!=null&&it.target!=null)?+(refVal-it.target).toFixed(1):null
  const deltaHtml=delta==null?'<span class="muted">—</span>':`<b class="${delta>=0?'delta-pos':'delta-neg'}">${delta>0?'+':''}${delta}</b>`
  const pkVal=hasPk?(pkItems[i]?.innerVal??pkItems[i]?.val??null):null
  const status=it.untested?tag('暂未测评','gray'):it.gap?tag('凹角预警','red'):((it.innerVal??it.val)>=it.target?tag('达标','teal'):tag('偏弱','orange'))
  return `<tr><td data-label="能力维度"><b>${esc(it.label)}</b></td><td data-label="权重"><small class="muted">${it.weight}%</small></td><td data-label="学/考">${it.val!=null?`<b style="color:#2b6fe0">${it.val}</b>`:'<span class="muted">—</span>'}</td><td data-label="实战">${it.innerVal!=null?`<b style="color:${it.gap?'#d94342':'#f35d13'}">${it.innerVal}</b>`:'<span class="muted">—</span>'}</td><td data-label="${esc(baseLabel)}"><small class="muted">${it.target}</small></td><td data-label="较基准">${deltaHtml}</td>${hasPk?`<td data-label="PK">${pkVal!=null?`<b style="color:#7c3aed">${pkVal}</b>`:'<span class="muted">—</span>'}</td>`:''}<td data-label="诊断">${status}</td></tr>`
 }).join('')}</tbody></table></div>`
}

function personTalentScatterSvg(activeIdx,poolIndices){
 const pts=poolIndices.map(i=>({
  idx:i,
  name:people[i]?.[0]||'',
  x:personPracticeScoreOf(i),
  y:(typeof calcReadiness==='function'?calcReadiness(i).val:null)
 }))
 const valid=pts.filter(p=>p.x!=null&&p.y!=null)
 const missing=pts.filter(p=>p.x==null||p.y==null)
 if(valid.length<2){
  return `<div class="empty" style="padding:18px"><p class="muted">当前范围有效双维样本不足，暂无法绘制四型分布散点图。</p>${missing.length?`<div class="muted" style="font-size:12px;margin-top:6px">暂无实战结果暂未落图：${missing.map(m=>esc(m.name)).join('、')}</div>`:''}</div>`
 }
 const xs=valid.map(p=>p.x).sort((a,b)=>a-b)
 const ys=valid.map(p=>p.y).sort((a,b)=>a-b)
 const med=arr=>arr.length%2?arr[(arr.length-1)/2]:(arr[arr.length/2-1]+arr[arr.length/2])/2
 const mx=Math.round(med(xs)),my=Math.round(med(ys))
 const W=620,H=270,padL=48,padR=28,padT=28,padB=38
 const minX=Math.max(40,Math.min(mx-18,...xs)-6),maxX=Math.min(100,Math.max(mx+18,...xs)+6)
 const minY=Math.max(40,Math.min(my-18,...ys)-6),maxY=Math.min(100,Math.max(my+18,...ys)+6)
 const sx=v=>+(padL+(v-minX)/(Math.max(1,maxX-minX))*(W-padL-padR)).toFixed(1)
 const sy=v=>+(H-padB-(v-minY)/(Math.max(1,maxY-minY))*(H-padT-padB)).toFixed(1)
 const xMid=sx(mx),yMid=sy(my)
 const quadBg=
  `<rect x="${xMid}" y="${padT}" width="${W-padR-xMid}" height="${yMid-padT}" fill="rgba(12,173,143,.08)"/>`+
  `<rect x="${padL}" y="${padT}" width="${xMid-padL}" height="${yMid-padT}" fill="rgba(43,111,224,.07)"/>`+
  `<rect x="${xMid}" y="${yMid}" width="${W-padR-xMid}" height="${H-padB-yMid}" fill="rgba(237,139,45,.08)"/>`+
  `<rect x="${padL}" y="${yMid}" width="${xMid-padL}" height="${H-padB-yMid}" fill="rgba(217,67,66,.06)"/>`
 const quadLabels=
  `<text x="${W-padR-6}" y="${padT+14}" font-size="11" fill="#0a9382" text-anchor="end" font-weight="600">双优标杆</text>`+
  `<text x="${padL+6}" y="${padT+14}" font-size="11" fill="#2b6fe0" text-anchor="start" font-weight="600">高认知·转化待突破</text>`+
  `<text x="${W-padR-6}" y="${H-padB-8}" font-size="11" fill="#d97706" text-anchor="end" font-weight="600">强结果·动作待规范</text>`+
  `<text x="${padL+6}" y="${H-padB-8}" font-size="11" fill="#d94342" text-anchor="start" font-weight="600">双低重点帮扶</text>`
 const grid=
  `<line x1="${xMid}" y1="${padT}" x2="${xMid}" y2="${H-padB}" stroke="#98a2b3" stroke-dasharray="4 3" stroke-width="1.2"/>`+
  `<line x1="${padL}" y1="${yMid}" x2="${W-padR}" y2="${yMid}" stroke="#98a2b3" stroke-dasharray="4 3" stroke-width="1.2"/>`+
  `<rect x="${padL}" y="${padT}" width="${W-padL-padR}" height="${H-padT-padB}" fill="none" stroke="#e2e8f0"/>`+
  `<text x="${(padL+W-padR)/2}" y="${H-10}" font-size="11.5" fill="#475467" text-anchor="middle">实战能力分（中位数 ${mx}）</text>`+
  `<text x="16" y="${(padT+H-padB)/2}" font-size="11.5" fill="#475467" text-anchor="middle" transform="rotate(-90 16 ${(padT+H-padB)/2})">掌握度（中位数 ${my}）</text>`
 const dots=valid.map(p=>{
  const isCur=+p.idx===+activeIdx
  const cx=sx(p.x),cy=sy(p.y)
  const fill=isCur?'#f35d13':'#2b6fe0'
  return `<g class="scatter-dot${isCur?' is-active':''}" data-a="openPersonPage" data-v="${p.idx}" style="cursor:pointer" role="button" aria-label="切换至 ${esc(p.name)}">`+
   (isCur?`<circle cx="${cx}" cy="${cy}" r="11" fill="rgba(243,93,19,.18)"/>`:'')+
   `<circle cx="${cx}" cy="${cy}" r="${isCur?6.5:4.5}" fill="${fill}" stroke="#fff" stroke-width="1.6"/>`+
   `<text x="${cx+(cx>W-90?-9:9)}" y="${cy+4}" font-size="${isCur?12:10.5}" fill="${isCur?'#c2410c':'#344054'}" font-weight="${isCur?'700':'500'}" text-anchor="${cx>W-90?'end':'start'}">${esc(p.name)}</text>`+
   `<title>${esc(p.name)}：实战 ${p.x} / 掌握度 ${p.y}（点击切换）</title></g>`
 }).join('')
 const missingNote=missing.length?`<div class="muted" style="font-size:12px;margin-top:8px">暂无实战结果暂未落图：${missing.map(m=>esc(m.name)).join('、')}</div>`:''
 return `<div class="person-scatter-wrap"><svg viewBox="0 0 ${W} ${H}" class="person-scatter-svg">${quadBg}${quadLabels}${grid}${dots}</svg>${missingNote}</div>`
}

function selfGrowthMetaOf(pScore,mScore){
 if(pScore==null&&mScore==null)return {label:'暂无实战结果',tone:'gray'}
 if(pScore!=null&&pScore>=80&&(mScore==null||mScore>=75))return {label:'优势稳固',tone:'teal'}
 if((pScore!=null&&pScore>=70)||(mScore!=null&&mScore>=70))return {label:'接近达标',tone:'blue'}
 return {label:'重点提升',tone:'orange'}
}

function selfComplianceGuideOf(comp){
 if(!comp)return '当前样本暂不足，继续保持规范沟通即可。'
 if(comp.level==='red')return '建议先回看红线要点卡片，再完成一次情景演练，一起把表达打磨稳妥。'
 if(comp.level==='yellow')return '下次接待前可以快速过一遍关键口径，留意完整说明核心信息。'
 if(comp.level==='green')return '近期合规表现稳健，继续保持清晰准确的沟通习惯。'
 if(comp.level==='reviewing')return '你的复核申请正在处理中，复核前不计入提醒。'
 if(comp.level==='insufficient')return '当前有效样本暂不足，暂不做预警提醒。'
 return '暂无实战结果，完成演练或语料同步后会自动更新。'
}

function selfPracticeBtnForDim(idx,dimKey){
 const dims=typeof evalDimsOf==='function'?evalDimsOf():(db.evalDims||[])
 const d=dims.find(x=>x.dk===dimKey)
 const kpIds=Array.isArray(d?.kps)?d.kps:[]
 const mis=(db.mistakes?.[idx]||[]).find(m=>!m.fixed&&kpIds.includes(m.kp))
 if(mis)return btn('openMistakes','去练这一项','circle-play','outline slim',mis.qid+'|'+mis.kp)
 const hasDrill=(db.drills||[]).some(dr=>dr.kp&&kpIds.includes(dr.kp))
 if(hasDrill)return go('coach','去练这一项','messages-square','outline slim')
 if(kpIds.length)return btn('openKp','去练这一项','arrow-up-right','outline slim',kpIds[0])
 return go('coach','去练这一项','messages-square','outline slim')
}

function statsPersonPageHtml(actor,vm,opts={}){
 const rawIdx=opts.targetIdx!=null?+opts.targetIdx:(view.statPersonIdx!=null&&view.statPersonIdx!==''?+view.statPersonIdx:0)
 const idx=people[rawIdx]?rawIdx:0
 const isFrontlineRole=['sales','testdrive','dcc','delivery','service','parts'].includes(actor)
 const selfMode=!!opts.selfMode||(isFrontlineRole&&+idx===+db.person)
 if(!canViewPersonProfile(idx)){
  return `<div class="panel" style="padding:20px">${btn(selfMode?'backFromSelfAbility':'backFromPersonPage',selfMode?'返回我的学习':'返回学情明细','arrow-left','outline slim','')}<div class="warn" style="margin-top:12px">当前角色无权查看该人员能力档案。</div></div>`
 }
 const p=people[idx]
 const noStore=isNoStorePerson(idx)
 const storeDisp=personStoreDisplay(idx)
 const tenure=personTenureInfo(idx)
 const talent=personTalentTypeOf(idx)
 const growthMeta=selfGrowthMetaOf(personPracticeScoreOf(idx),calcReadiness(idx).val)
 const comp=personComplianceOf(idx)
 const pScore=personPracticeScoreOf(idx)
 const rdy=calcReadiness(idx)
 const mScore=rdy.val
 const rich=db.corpusRichProfiles?.[idx]||null
 // 左侧快切栏 + 双榜排序（仅管理端显示）
 const scopeIndices=selfMode?[]:personSidebarScopeIndices(idx)
 const listSort=view.personListSort==='mastery'?'mastery':'practice'
 const mRankMap=new Map(),pRankMap=new Map()
 if(!selfMode){
  scopeIndices.map(i=>({i,v:calcReadiness(i).val})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v).forEach((x,k)=>mRankMap.set(x.i,k+1))
  scopeIndices.map(i=>({i,v:personPracticeScoreOf(i)})).filter(x=>x.v!=null).sort((a,b)=>b.v-a.v).forEach((x,k)=>pRankMap.set(x.i,k+1))
 }
 const sortedList=selfMode?[]:[...scopeIndices].sort((a,b)=>{
  const va=listSort==='practice'?personPracticeScoreOf(a):calcReadiness(a).val
  const vb=listSort==='practice'?personPracticeScoreOf(b):calcReadiness(b).val
  if(va==null&&vb==null)return 0
  if(va==null)return 1
  if(vb==null)return -1
  return (vb-va)||String(people[a]?.[0]||'').localeCompare(String(people[b]?.[0]||''),'zh-Hans-CN')
 })
 // PK 对象校验（selfMode 禁用）
 const pkCands=selfMode?[]:personPkCandidates(idx)
 let pkIdx=(!selfMode&&view.personPkIdx!=null&&view.personPkIdx!=='')?+view.personPkIdx:null
 if(pkIdx!=null&&(+pkIdx===+idx||!pkCands.includes(pkIdx)))pkIdx=null
 const pkPerson=pkIdx!=null?people[pkIdx]:null
 // 雷达图与基准
 const pBaseMode=view.personRadarBase==='store'?'store':'national'
 const baseInfo=personBaselineInfo(idx,pBaseMode)
 const rawRadar=personRadarItems(idx)
 const radar=rawRadar.map(it=>({...it,target:baseInfo.map[it.dk]??it.target}))
 // 通用零样本防假分保护（任意无数据员工雷达均不灌假分）
 const effectiveRadar=(pScore==null&&mScore==null)?radar.map(it=>({...it,val:null,innerVal:null,gap:false,untested:true})):radar
 const pkRadar=pkIdx!=null?personRadarItems(pkIdx):null
 const concave=effectiveRadar.filter(x=>x.gap)
 const scoredDims=effectiveRadar.filter(x=>x.innerVal!=null).sort((a,b)=>b.innerVal-a.innerVal)
 const strongestDim=scoredDims[0]||null
 const weakestDim=scoredDims.length>1?scoredDims[scoredDims.length-1]:null
 // 语料信号
 const sigs=corpusSignalsList().filter(x=>+x.personIdx===+idx&&x.disputeStatus!=='accepted')
 const allPersonSigs=corpusSignalsList().filter(x=>+x.personIdx===+idx)
 const firstSig=sigs[0]||null
 const winTxt=firstSig?corpusTimeWindowText(firstSig):''
 // 参训/错题/必签统计
 const mis=(db.mistakes?.[idx]||[]).filter(m=>!m.fixed)
 const ens=(db.enrollments||[]).filter(e=>e.person==idx&&e.status!=='已取消')
 const rems=(db.remedials||[]).filter(r=>r.person==idx)
 const manualWeak=selfMode?[]:(db.personWeakNotes?.[idx]||[])
 const storeLogs=selfMode?[]:(db.storeCoaching||[]).filter(s=>s.target&&s.target.includes(p[0]))
 const personRow=(vm?.allPeople||[]).find(r=>+r.idx===+idx)
 const signReqCount=personRow?.signReq!=null?personRow.signReq:(typeof statsRequiredSignoffs==='function'?statsRequiredSignoffs(idx).length:0)
 const signDoneCount=personRow?.signDone!=null?personRow.signDone:(typeof statsRequiredSignoffs==='function'?statsRequiredSignoffs(idx).filter(s=>(db.signLogs||[]).some(l=>l.signId===s.id&&+l.person===idx)).length:0)
 // 强项 / 短板一句话汇总
 const summaryLine=pScore==null
  ?(selfMode?'我目前暂无实战结果与对话抽检样本，完成演练或同步后会在这里生成专属成长小结。':'暂无实战结果与行为抽检样本，待后续测评或语料同步后生成强弱项摘要。')
  :(selfMode
    ?`我的优势项：${strongestDim?`${strongestDim.label}（${strongestDim.innerVal}）`:'持续积累中'} · 建议优先巩固：${weakestDim?`${weakestDim.label}（${weakestDim.innerVal}）`:'保持现有节奏即可'}`
    :`强项：${strongestDim?`${strongestDim.label}（${strongestDim.innerVal}）`:'待评估'} · 短板：${weakestDim?`${weakestDim.label}（${weakestDim.innerVal}）`:'无明显短板'}`)

 // 左侧人员快切栏 HTML（仅管理端）
 const sidebarCards=sortedList.map(i=>{
  const pp=people[i]
  const tt=personTalentTypeOf(i)
  const cc=personComplianceOf(i)
  const sc=listSort==='practice'?personPracticeScoreOf(i):calcReadiness(i).val
  const mr=mRankMap.get(i),pr=pRankMap.get(i)
  const activeCls=+i===+idx?' is-active':''
  const dotCls=cc.level==='red'?'is-red':cc.level==='yellow'?'is-orange':cc.level==='green'?'is-teal':cc.level==='reviewing'?'is-purple':'is-gray'
  return `<button type="button" class="pp-side-card${activeCls}" data-a="openPersonPage" data-v="${i}">
   <div class="between" style="gap:6px"><div class="row" style="gap:5px;min-width:0"><span class="pp-rank">${(listSort==='practice'?pr:mr)||'—'}</span><b class="pp-name">${esc(pp[0])}</b><span class="pp-dot ${dotCls}" title="${esc(cc.label)}"></span></div><b class="pp-score">${sc!=null?sc:'—'}</b></div>
   <div class="between" style="gap:4px;margin-top:4px"><small class="muted">${esc(pp[1])}</small>${tag(tt.short,tt.tone)}</div>
   <div class="pp-rank-meta">${mr!=null?`掌#${mr}`:'掌—'} / ${pr!=null?`实#${pr}`:'实—'}${isNoStorePerson(i)?' · 无门店':''}</div>
  </button>`
 }).join('')

 const sidebarHtml=selfMode?'':`<div class="pp-sidebar panel" role="complementary" aria-label="人员快切">
  <div class="between" style="margin-bottom:8px"><b style="font-size:13.5px">人员快切（${sortedList.length}）</b></div>
  <div class="pp-sort-tabs">${btn('personListSort','按实战能力排','','chip slim '+(listSort==='practice'?'selected':''),'practice')}${btn('personListSort','按掌握度排','','chip slim '+(listSort==='mastery'?'selected':''),'mastery')}</div>
  <div class="pp-side-list">${sidebarCards}</div>
 </div>`

 // 区块 1：档案头（selfMode 不含 PK 下拉与管理操作按钮）
 const pkSelect=selfMode?'':`<label class="pp-pk-label"><span class="muted">找同事 PK</span><select data-k="personPkIdx" aria-label="选择同事对比"><option value="">不对比</option>${pkCands.map(ci=>`<option value="${ci}" ${pkIdx===ci?'selected':''}>${esc(people[ci][0])} · ${esc(people[ci][1])}</option>`).join('')}</select></label>`
 const heroActions=selfMode
  ?`<div class="pp-hero-actions"><span class="muted" style="font-size:12px">仅展示本人成长数据与匿名基准对比，不含同事排名或内部评价</span><div class="row wrap" style="gap:8px">${btn('openDiag','查漏补缺测','gauge','outline slim','')}${go('coach','去情景演练','messages-square','primary slim')}</div></div>`
  :`<div class="pp-hero-actions">${pkSelect}<div class="row wrap" style="gap:8px;align-items:center">${canCoachManage()?btn('coachForPerson','入店辅导','notebook-pen','outline slim',idx):''}${canCoachManage()?btn('newRemForPerson','指派补训','plus','primary slim',idx):''}${canCoachManage()?btn('asPerson','切换学员视角','arrow-right','outline slim',idx):''}</div></div>`
 const headerHtml=`<section class="panel pp-hero">
  <div class="pp-hero-stack">
   <div class="pp-hero-top">
    <div class="row wrap" style="gap:8px;align-items:center">
     <h2 style="margin:0;font-size:21px">${esc(p[0])}</h2>
     ${tag(p[1],'blue')}
     ${selfMode?tag(growthMeta.label,growthMeta.tone):tag(talent.label,talent.tone)}
     ${complianceBadgeHtml(comp)}
     ${tag(tenure.tier,tenure.tone)}
    </div>
    <div class="muted" style="font-size:12.5px;margin-top:6px">${esc(storeDisp)}${noStore?' · 线上直管':' · '+esc(p[3]||'全国')}${tenure.joinedDate?` · 入职 ${esc(tenure.joinedDate)}（${tenure.days} 天）`:tenure.days!=null?` · 入职 ${tenure.days} 天`:''}</div>
    <div class="pp-summary-line">${esc(summaryLine)}</div>
   </div>
   ${heroActions}
  </div>
 </section>`

 // 区块 2：3 张核心 KPI 总览卡
 const bizRef=rich?.bizRef||null
 const kpi1=`<section class="panel pp-kpi">
  <div class="muted">${selfMode?'我的实战表现':'实战能力总分'}</div>
  <h1 style="color:${pScore==null?'#667085':pScore>=75?'#0a9382':'#f35d13'}">${pScore!=null?pScore+' <small style="font-size:13px;font-weight:500">分</small>':'—'}</h1>
  <small>${pScore!=null?(selfMode?`强项 ${esc(strongestDim?.label||'—')} · 待巩固 ${esc(weakestDim?.label||'—')}`:`范围排名 实#${pRankMap.get(idx)||'—'} · 强项 ${esc(strongestDim?.label||'—')} / 短板 ${esc(weakestDim?.label||'—')}`):'暂无实战结果'}</small>
 </section>`
 const kpi2=`<section class="panel pp-kpi">
  <div class="muted">${selfMode?'我的掌握度与学习进度':'掌握度与学习进度'}</div>
  <h1 style="color:${mScore==null?'#667085':mScore>=75?'#2b6fe0':'#d97706'}">${mScore!=null?mScore+' <small style="font-size:13px;font-weight:500">分</small>':'—'}</h1>
  <small>${!selfMode&&mScore!=null?`范围排名 掌#${mRankMap.get(idx)||'—'} · `:''}必签 ${signReqCount?`${signDoneCount}/${signReqCount}`:'—'} · 参训 ${ens.length} · 错题 ${mis.length}</small>
 </section>`
 const kpi3=selfMode
  ?`<section class="panel pp-kpi"><div class="between wrap" style="gap:4px"><span class="muted">我的独立合规状态</span><span class="corpus-slot-chip">独立于能力分</span></div><div style="margin:10px 0 6px">${complianceBadgeHtml(comp)}</div><small style="display:block;line-height:1.45">${esc(selfComplianceGuideOf(comp))}</small>${noStore&&bizRef&&bizRef.length?`<div class="pp-biz-grid" style="margin-top:8px">${bizRef.slice(0,2).map(b=>`<div class="pp-biz-item"><span class="muted">${esc(b.label)}</span><b>${esc(b.val)}</b><small class="muted">${esc(b.sub||'个人参考')}</small></div>`).join('')}</div>`:''}</section>`
  :(bizRef&&bizRef.length
   ?`<section class="panel pp-kpi"><div class="between"><span class="muted">业务结果参考</span><span class="corpus-slot-chip">外部业务参考（示例）</span></div><div class="pp-biz-grid">${bizRef.map(b=>`<div class="pp-biz-item"><span class="muted">${esc(b.label)}</span><b>${esc(b.val)}</b><small class="muted">${esc(b.sub||'')}</small></div>`).join('')}</div></section>`
   :`<section class="panel pp-kpi"><div class="between"><span class="muted">业务结果参考</span><span class="corpus-slot-chip">外部业务参考（示例）</span></div><h1 style="color:#667085;font-size:20px;margin:10px 0 6px">暂无外部业务结果</h1><small>当前员工尚未同步外部业务业绩参考数据</small></section>`)
 const kpisHtml=`<div class="pp-kpi-grid">${kpi1}${kpi2}${kpi3}</div>`

 // 区块 3：5 维双圈雷达 + 较基准彩色差值表
 const storeBaseBtnLabel=noStore?'同岗位均值':'本店均值'
 const radarBaseToggle=`<div class="row wrap" style="gap:6px">${btn('personRadarBase','全城标尺','','chip '+(pBaseMode==='national'?'selected':''),idx+'|national')}${btn('personRadarBase',storeBaseBtnLabel,'','chip '+(pBaseMode==='store'?'selected':''),idx+'|store')}</div>`
 const radarHtml=`<section class="panel">
  <div class="between wrap" style="gap:8px;margin-bottom:8px">
   <div><h3 style="margin:0;font-size:15px">${selfMode?'我的 5 维双圈雷达与匿名基准对比':'5 维双圈能力雷达与基准对比'}</h3><div class="muted" style="font-size:11.5px;margin-top:3px">${baseInfo.note?esc(baseInfo.note):''}${baseInfo.note&&winTxt?' · ':''}${winTxt?esc(winTxt):''}${!baseInfo.note&&!winTxt?'主轨能力分与副轨合规灯号解耦':''}</div></div>
   ${radarBaseToggle}
  </div>
  <div class="pp-radar-grid">
   ${renderDualRadarWithPkSvg(effectiveRadar,{w:320,h:270,r:90,baseLabel:baseInfo.label,pkItems:selfMode?null:pkRadar,pkName:(!selfMode&&pkPerson)?pkPerson[0]:''})}
   ${personDimDeltaTableHtml(effectiveRadar,baseInfo.shortLabel,selfMode?null:pkRadar,(!selfMode&&pkPerson)?pkPerson[0]:'')}
  </div>
  ${concave.length?`<div class="warn" style="margin-top:10px">${selfMode?`提醒：你在 <b>${esc(concave.map(c=>c.label).join('、'))}</b> 理论掌握不错，但实战表现还有提升空间（差 ≥15 分），可以试着做一次情景演练巩固。`:`凹角预警：<b>${esc(concave.map(c=>c.label).join('、'))}</b> 理论学考已达标但现场实战偏低（差 ≥15 分），建议安排情景演练或入店带教。`}</div>`:''}
 </section>`

 // 区块 4：五大维度得分明细 → 2 列子项进度条卡片
 const ss=rich?.sampleStats||null
 const sampleStrip=ss
  ?(noStore
    ?`${esc(ss.channelLabel||'在线会话')} <b>${ss.calls}</b> 通 · 质检总计 <b>${ss.validTotal}</b> 条（已过滤无效 ${ss.filteredInvalid} 条）`
    :`有效试驾 <b>${ss.testDrives}</b> 场 · ${esc(ss.channelLabel||'有效电话')} <b>${ss.calls}</b> 通 · 质检总计 <b>${ss.validTotal}</b> 场（已过滤无效 ${ss.filteredInvalid} 条）`)
  :'暂无有效语料质检样本'
 const dimDetailCards=effectiveRadar.map(d=>{
  const subs=rich?.dims?.[d.dk]||[]
  const dimScore=d.innerVal!=null?d.innerVal:d.val
  const delta=(dimScore!=null&&d.target!=null)?+(dimScore-d.target).toFixed(1):null
  const badge=dimScore==null?tag('暂未测评','gray'):dimScore>=82?tag(selfMode?'优势稳固':'优势强项','teal'):dimScore>=d.target?tag(selfMode?'接近达标':'达到基准','blue'):tag(selfMode?'重点提升':'偏弱待带教','orange')
  const subHtml=subs.length
   ?`<div class="pp-subdim-grid">${subs.map(su=>{
    const sc=Number(su.score)
    const pct=Number.isFinite(sc)?Math.max(0,Math.min(100,sc*10)):0
    const isLow=Number.isFinite(sc)&&sc<6.5
    const barColor=isLow?'#d94342':sc>=8?'#0cad8f':'#2b6fe0'
    const practiceBtn=(selfMode&&isLow)?`<div style="margin-top:6px;display:flex;justify-content:flex-end">${selfPracticeBtnForDim(idx,d.dk)}</div>`:''
    return `<div class="pp-subdim-card${isLow?' is-low':''}">
     <div class="between" style="gap:6px"><b>${esc(su.name)}</b><span class="muted" style="font-size:11px;white-space:nowrap">${esc(su.weight||'')}</span></div>
     <div class="row" style="gap:8px;align-items:center;margin:6px 0"><div class="progress" style="flex:1;margin:0"><i style="width:${pct}%;background:${barColor}"></i></div><b style="color:${barColor};font-size:13px;min-width:42px;text-align:right">${Number.isFinite(sc)?sc.toFixed(1):'—'}/10</b></div>
     <div class="pp-four-lines">
      <div>① ${esc(su.ratio||'—')}</div>
      <div>② ${esc(su.deltaText||'—')}</div>
      <div>③ ${esc(selfMode?String(su.advice||'—').replace(/^建议带教/,'建议我可以'):(su.advice||'—'))}</div>
      <div class="muted">④ ${esc(su.note||'—')}</div>
     </div>
     ${practiceBtn}
    </div>`
   }).join('')}</div>`
   :`<p class="muted" style="margin:8px 0 0;font-size:12.5px">${dimScore!=null?'该维度暂未拆分子项明细，当前按综合得分展示。':'暂无实战结果'}</p>`
  return `<div class="pp-dim-card">
   <div class="between wrap" style="gap:8px;margin-bottom:8px">
    <div class="row wrap" style="gap:6px;align-items:center"><b style="font-size:14px">${esc(d.label)}</b><small class="muted">占总分 ${d.weight}%</small>${badge}</div>
    <div class="row" style="gap:8px;align-items:baseline"><b style="font-size:16px;color:${dimScore==null?'#667085':dimScore<65?'#d94342':'#101828'}">${dimScore!=null?dimScore:'—'}</b>${delta!=null?`<small class="${delta>=0?'delta-pos':'delta-neg'}" style="font-weight:600">${delta>0?'+':''}${delta} 较基准</small>`:''}</div>
   </div>
   ${subHtml}
  </div>`
 }).join('')
 const dimsHtml=`<section class="panel">
  <div class="between wrap" style="gap:8px;margin-bottom:10px">
   <h3 style="margin:0;font-size:15px">五大维度得分明细（子项进度条）</h3>
   <span class="muted" style="font-size:12px">${sampleStrip}</span>
  </div>
  <div class="pp-dims-list">${dimDetailCards}</div>
 </section>`

 // 区块 5：高分标杆 vs 低分待改双对照原声切片 + 标签（selfMode 附本人「标记误判」申诉入口）
 const casesHtml=sigs.length
  ?`<section class="panel"><div class="between wrap" style="gap:6px;margin-bottom:8px"><h3 style="margin:0;font-size:15px">${selfMode?'我的高分瞬间 vs 待改进瞬间（示例）':'高分标杆 vs 低分待改原声对照（示例）'}</h3><small class="muted">${esc(winTxt||'外部语料分析（示例）')}</small></div>${sigs.map(sg=>{
   const kpObj=db.kps.find(k=>k.id===sg.kp)
   const sc=complianceLightOf(sg)
   const evKey=idx+'|'+sg.kp
   const dispOpen=selfMode&&view.corpusDisputeKey===evKey
   const dispBtn=selfMode&&sg.disputeStatus!=='pending'?`<button type="button" class="link muted" data-a="toggleCorpusDispute" data-v="${esc(evKey)}">标记误判</button>`:''
   const dispForm=dispOpen?`<form class="corpus-dispute-form" style="margin-top:8px" data-f="submitCorpusDispute"><input type="hidden" name="personIdx" value="${idx}"><input type="hidden" name="kp" value="${esc(sg.kp)}"><label class="muted" style="font-size:12px;font-weight:600">标记语料误判 / 申请复核（复核前暂不计入提醒）</label><textarea name="note" rows="2" placeholder="请说明为何认为本条语料判定有误，如：实际已说明代际与轮毂条件、录音被截断…"></textarea><div class="row wrap" style="gap:8px;margin-top:6px"><button type="submit" class="primary slim">提交复核申请</button><button type="button" class="outline slim" data-a="toggleCorpusDispute" data-v="">取消</button></div></form>`:''
   return `<div class="corpus-modal-sig"><div class="between wrap" style="gap:6px;margin-bottom:4px"><div class="row wrap" style="gap:6px">${tag(sg.kp,'purple')}<b>${esc(kpObj?.name||'')}</b>${complianceBadgeHtml(sc)}<small class="muted">抽检 ${sg.sampleCount||0} 通 · 命中 ${sg.mustHitRate}%</small></div>${dispBtn}</div>${sg.excerpt?`<p class="corpus-excerpt-inline">脱敏摘录：${esc(sg.excerpt)}</p>`:''}${corpusCasesCompareHtml(sg)}${corpusTagsStripHtml(sg)}${dispForm}</div>`
  }).join('')}</section>`
  :`<section class="panel"><h3 style="margin:0 0 6px;font-size:15px">${selfMode?'我的高分瞬间 vs 待改进瞬间':'高分标杆 vs 低分待改原声对照'}</h3><p class="muted" style="margin:0">暂无实战结果与对话切片案例。</p></section>`

 // 区块 6：四型人才分布散点定位（selfMode 严格隐藏）
 const scatterHtml=selfMode?'':`<section class="panel">
  <div class="between wrap" style="gap:6px;margin-bottom:8px"><h3 style="margin:0;font-size:15px">四型人才分布散点定位</h3><small class="muted">点击任意同事圆点可秒切右侧档案</small></div>
  ${personTalentScatterSvg(idx,scopeIndices)}
 </section>`

 // 区块 7：闭环与留痕区（selfMode 隐藏内部巡店评语与管理端四象限标签）
 const disputeHtml=allPersonSigs.length
  ?allPersonSigs.map(sg=>{
   const st=sg.disputeStatus==='pending'?tag('复核中','purple'):sg.disputeStatus==='accepted'?tag('已采纳','teal'):sg.disputeStatus==='rejected'?tag('已驳回','orange'):tag('正常生效','gray')
   const d=kpSignalDiagnosis(idx,sg.kp)
   return `<div class="between wrap" style="gap:8px;padding:6px 0;border-bottom:1px solid #f0f2f5"><div class="row wrap" style="gap:6px">${tag(sg.kp,'purple')}${st}${selfMode?'':quadBadgeHtml(d,true)}<span class="muted" style="font-size:12px">${esc(sg.disputeNote||(selfMode?(sg.disputeStatus==='accepted'?'已采纳误判并剔除该条语料':sg.disputeStatus==='rejected'?'已维持原判':sg.disputeStatus==='pending'?'等待总部复核':'正常生效'):(d.actionLabel||'按四象限推荐动作执行')))}</span></div><small class="muted">${esc(sg.updatedAt||'')}</small></div>`
  }).join('')
  :'<p class="muted" style="margin:6px 0 0">暂无申诉复核记录</p>'
 const coachBlockHtml=selfMode?'':`<div class="subcard" style="margin-bottom:10px"><div class="between wrap"><h4>入店辅导标注短板与巡店记录 (${manualWeak.length+storeLogs.length})</h4>${canCoachManage()?btn('editPersonWeakModal','+ 标注/编辑短板','pencil-line','outline slim','|'+idx):''}</div>${manualWeak.length?manualWeak.map(w=>`<div class="row wrap" style="gap:6px;margin-top:6px;font-size:12.5px">${tag('入店辅导标注','orange')}${w.kp?tag(w.kp,'purple'):''}<b>${esc(w.subPoint||w.note||'现场薄弱项')}</b>${w.note&&w.subPoint?`<span class="muted">· ${esc(w.note)}</span>`:''}<small class="muted">（${esc(w.by||'培训老师')} · ${esc(w.at||'')}）</small></div>`).join(''):''}${storeLogs.length?storeLogs.map(s=>`<div class="row wrap" style="gap:6px;margin-top:6px;font-size:12.5px">${tag('巡店观察','blue')}${s.kp?tag(s.kp,'purple'):''}<span>${esc(s.customSub||s.subPoint||s.obs.slice(0,36))}</span><small class="muted">（${esc(s.date)}）</small></div>`).join(''):''}${!manualWeak.length&&!storeLogs.length?'<p class="muted" style="margin-top:6px">暂无入店辅导标注或巡店观察记录</p>':''}</div>`
 const closedLoopHtml=`<section class="panel">
  <h3 style="margin:0 0 10px;font-size:15px">${selfMode?'我的复核回执与学习记录':'闭环与留痕'}</h3>
  <div class="subcard" style="margin-bottom:10px"><h4>${selfMode?'我的申诉复核回执':'申诉复核与精准派单记录'}</h4>${disputeHtml}</div>
  <div class="subcard" style="margin-bottom:10px"><h4>各知识点掌握度（均值：${mScore!=null?mScore+' 分':'待摸底'}）</h4>${rdy.items.length?rdy.items.map(x=>`<div style="margin-top:8px"><div class="between"><span>${tag(x.kid,'purple')} ${esc(x.kp.name)}</span><b>${x.val} / ${x.kp.passScore} 分</b></div><div class="progress"><i style="width:${x.val}%;background:${x.pass?'#0cad8f':x.val>=65?'#ed8b2d':'#d94342'}"></i></div></div>`).join(''):'<p class="muted" style="margin-top:6px">尚未完成线上摸底测（暂无实战结果时保持未测评）</p>'}</div>
  ${coachBlockHtml}
  <div class="twocol" style="margin-bottom:10px">
   <div class="subcard"><h4>未巩固错题 (${mis.length})</h4>${mis.length?mis.map(m=>{const q=db.diagQuestions.find(x=>x.id==m.qid);return `<p style="font-size:12.5px;margin-top:6px">${tag(m.kp,'red')} ${esc(q?.q||m.qid)}</p>`}).join(''):'<p class="muted" style="margin-top:6px">暂无未巩固错题</p>'}</div>
   <div class="subcard"><h4>参训项目与补训 (${ens.length+rems.length})</h4>${ens.map(e=>{const pr=db.projects.find(x=>x.id==e.projId);return `<p style="font-size:12.5px;margin-top:6px">${tag(e.grad?'已结业':e.status,'blue')} ${esc(pr?.name||e.projId)}${e.score!=null?' · '+e.score+'分':''}</p>`}).join('')}${rems.map(r=>`<p style="font-size:12.5px;margin-top:6px">${tag(r.done?'已核销':'补训中',r.done?'teal':'orange')} ${esc(r.kp)} · ${esc(r.src)}</p>`).join('')||(!ens.length?'<p class="muted" style="margin-top:6px">暂无记录</p>':'')}</div>
  </div>
  ${typeof personReadHistoryHtml==='function'?personReadHistoryHtml(idx):''}
 </section>`

 return `<div class="pp-topbar panel"><div class="between wrap" style="gap:8px"><div class="row wrap" style="gap:8px;align-items:center">${btn(selfMode?'backFromSelfAbility':'backFromPersonPage',selfMode?'返回我的学习':'返回学情明细','arrow-left','outline slim','')}<span class="muted" style="font-size:12.5px">${selfMode?'我的能力明细':'人员能力档案'} · ${esc(p[0])}（${esc(p[1])}）</span></div><span class="corpus-slot-chip">外部语料分析（示例）</span></div></div>
 <div class="pp-layout${selfMode?' is-self':''}">
  ${sidebarHtml}
  <div class="pp-main">
   ${headerHtml}
   ${kpisHtml}
   ${radarHtml}
   ${dimsHtml}
   ${casesHtml}
   ${scatterHtml}
   ${closedLoopHtml}
  </div>
 </div>`
}
