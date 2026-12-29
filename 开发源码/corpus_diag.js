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

 const cogPassLine=db.kps.find(k=>k.id===kpId)?.passScore||75
 let quad='untested',reason='',actionKind='diag',actionLabel='去摸底测'
 if(cog==null&&beh==null){
  quad='untested'
  reason='尚无认知测评与实战语料数据，暂不生成诊断结论。'
  actionKind='diag';actionLabel='去摸底测'
 }else if(cog!=null&&beh==null){
  quad='pending_corpus'
  reason=`已完成线上测评（${cog} 分，达标线 ${cogPassLine} 分），尚无有效 AI 语料或演练信号${corpus?.disputeStatus==='accepted'?'（原语料误判已采纳并剔除）':''}。`
  actionKind=cog>=cogPassLine?'open_kp':'study';actionLabel=cog>=cogPassLine?'看知识原文':'本点复测'
 }else if(cog!=null&&cog>=cogPassLine&&beh!=null&&beh<70){
  quad='gap_practice'
  reason=`认知得分 ${cog} 分已达标（达标线 ${cogPassLine} 分），但实战命中仅 ${beh}%${corpus?.redlineHits?`（触发红线 ${corpus.redlineHits} 次）`:''}，属典型「会考不会说」，优先安排情景陪练而非重复笔试。`
  actionKind='drill';actionLabel='去情景陪练'
 }else if(cog!=null&&cog<cogPassLine&&(beh==null||beh<70)){
  quad='gap_basic'
  reason=`认知得分 ${cog} 分未达标（达标线 ${cogPassLine} 分）${beh!=null?`且实战命中 ${beh}% 偏低`:''}，需先学原文口径并完成定向复测。`
  actionKind='study';actionLabel='学原文与复测'
 }else if(cog!=null&&cog>=cogPassLine&&beh!=null&&beh>=75&&outcome==='down'){
  quad='non_ability'
  reason=`认知（${cog} 分）与实战（${beh}%）均已达标，但关联业务结果偏弱，更可能受政策/库存/竞品等非能力因素影响，建议转总部排查而非派补训。`
  actionKind='escalate';actionLabel='转总部排查'
 }else if(cog!=null&&cog>=cogPassLine&&beh!=null&&beh>=75&&outcome!=='down'){
  quad='benchmark'
  reason=`认知（${cog} 分）与实战（${beh}%）双优且结果表现稳健，适合提炼为门店销冠话术案例。`
  actionKind='showcase';actionLabel='沉淀销冠话术'
 }else if(cog!=null&&cog<cogPassLine){
  quad='gap_basic'
  reason=`实战表现尚可（${beh}%），但认知得分 ${cog} 分未达标（达标线 ${cogPassLine} 分），建议补学原文细节并复测巩固。`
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
  isReverify:true,
  prevMustHitRate:exist&&exist.mustHitRate!=null?+exist.mustHitRate:null,
  tdObjN:Math.max(0,Math.round(+f.tdObjN||0)),
  tdFailN:Math.max(0,Math.round(+f.tdFailN||0)),
  slObjN:Math.max(0,Math.round(+f.slObjN||0)),
  slSevN:Math.max(0,Math.round(+f.slSevN||0)),
  updatedAt:today()
 }
 if(exist){
  Object.assign(exist,rec)
 }else{
  db.corpusSignals.unshift(rec)
 }
 view.corpusIngestOpen=false
 closeModal()
 save();render(true);toast('已录入外部评估语料，实战雷达与问题回验状态已刷新')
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

function personPositionKpMapOf(personIdx){
 const idx=+personIdx
 const p=people[idx]
 const pos=p?.[1]||''
 const scores=db.readiness?.[idx]?.scores||{}
 const list=(db.kps||[]).filter(k=>{
  if(!k||!k.id)return false
  const inPos=!k.positions?.length||k.positions.includes(pos)||k.positions.includes('全部岗位')||k.positions.includes('全岗')
  const alreadyTested=scores[k.id]!=null
  return alreadyTested||(k.status!=='planned'&&inPos)
 })
 const seen=new Set()
 return list.filter(k=>{if(seen.has(k.id))return false;seen.add(k.id);return true}).map(k=>{
  const level=['redline','core','elective'].includes(k.level)?k.level:'core'
  const domain=k.domain||'通用能力'
  const rawCog=scores[k.id]
  const cog=rawCog!=null&&Number.isFinite(+rawCog)?Math.round(+rawCog):null
  const passScore=k.passScore||80
  const diag=kpSignalDiagnosis(idx,k.id)
  const cogPassed=cog!=null&&cog>=passScore
  const hasPracticeGap=cogPassed&&diag.quad==='gap_practice'
  const masteryState=cog==null?'untested':(cogPassed?'passed':'weak')
  return {id:k.id,kpId:k.id,kp:k,name:k.name||k.id,level,domain,cog,passScore,diag,cogPassed,hasPracticeGap,masteryState}
 })
}

function personLevelLadderOf(personIdx){
 const idx=+personIdx
 const items=personPositionKpMapOf(idx)
 const pos=people[idx]?.[1]||''
 const rl=items.filter(x=>x.level==='redline'),core=items.filter(x=>x.level==='core'),el=items.filter(x=>x.level==='elective')
 const cntPassed=arr=>arr.filter(x=>x.cogPassed).length
 const redlineTotal=rl.length,redlinePassed=cntPassed(rl)
 const coreTotal=core.length,corePassed=cntPassed(core)
 const electiveTotal=el.length,electivePassed=cntPassed(el)
 const passedCount=cntPassed(items)
 const weakCount=items.filter(x=>x.masteryState==='weak').length
 const gapCount=items.filter(x=>x.hasPracticeGap).length
 const untestedCount=items.filter(x=>x.masteryState==='untested').length
 const failedRedlines=rl.filter(x=>x.masteryState==='weak').map(x=>x.id)
 const untestedRedlines=rl.filter(x=>x.masteryState==='untested').map(x=>x.id)
 const missingRedlines=rl.filter(x=>!x.cogPassed).map(x=>x.id)
 const pScore=typeof personPracticeScoreOf==='function'?personPracticeScoreOf(idx):null
 const compLight=typeof personComplianceOf==='function'?personComplianceOf(idx):{level:'none'}
 const redlineFailedOpen=failedRedlines.length>0
 const redlineOpen=redlineFailedOpen
 const redlineAllPass=redlineTotal===0?passedCount>0:redlinePassed===redlineTotal
 const corePct=coreTotal?Math.round(corePassed/coreTotal*100):100
 const passPct=items.length?Math.round(passedCount/items.length*100):0
 const coreRateOk=coreTotal===0||corePassed/coreTotal>=0.8
 const isAllUntested=items.length>0&&untestedCount===items.length
 const hasCompWarn=compLight.level==='red'||compLight.level==='yellow'
 const weakPractice=pScore!=null&&pScore<75
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 let stateKey='on_track',statusLabel='红线已全部过关 ✓',statusTone='is-teal',mainMetric='',mainMetricHtml='',nextTip='',nextTipHtml=''
 if(isAllUntested){
  stateKey='untested';statusLabel='尚未开始岗位测评';statusTone='is-gray'
  mainMetric=`暂未测评 · 0 / ${items.length} 项`
  nextTip='随入职首测、新政必签或按需自测逐步点亮，不强制一刀切初始化'
  nextTipHtml=esc(nextTip)
 }else if(failedRedlines.length>0){
  const failN=failedRedlines.length
  const failLabels=fl?failedRedlines.map(id=>typeof kpDisplayName==='function'?kpDisplayName(id):id):failedRedlines
  const idsText=failLabels.slice(0,fl?3:6).join('、')+(failLabels.length>(fl?3:6)?` 等 ${failLabels.length} 个`:'')
  stateKey='redline_open';statusLabel=`尚有 ${failN} 条红线待补强`;statusTone='is-red'
  if(untestedRedlines.length>0){
   nextTip=`已考红线待补强 ${failN} 项（${idsText}）；另有 ${untestedRedlines.length} 条待初评（随新政/专题培考或自测点亮）`
   nextTipHtml=`已考红线待补强 <b>${failN} 项</b>（${esc(idsText)}）<span class="pos-tip-sub"> · 另有 ${untestedRedlines.length} 条待初评（随新政/专题培考或自测点亮）</span>`
  }else{
   nextTip=`已考红线待补强 ${failN} 项（${idsText}），优先补强过关后再推进核心必备`
   nextTipHtml=`已考红线待补强 <b>${failN} 项</b>（${esc(idsText)}），优先补强过关后再推进核心必备`
  }
 }else if(untestedRedlines.length>0){
  stateKey='redline_pending_init';statusLabel=`已考红线全达标 · 另有 ${untestedRedlines.length} 条待初评`;statusTone='is-blue'
  nextTip=`已测评红线已全部达标，另有 ${untestedRedlines.length} 条待初评（随新政/专题培考或自测点亮）`
  nextTipHtml=`已测评红线已全部达标，<span class="pos-tip-sub">另有 <b>${untestedRedlines.length} 条</b>待初评（随新政/专题培考或自测点亮）</span>`
 }else if(redlineAllPass&&!coreRateOk){
  stateKey='core_progress';statusLabel='红线已全部过关 ✓';statusTone='is-teal'
  nextTip=`红线必过已全部过关 ✓，当前核心必备已达标 ${corePassed}/${coreTotal}（${corePct}%），建议优先补齐至 ≥ 80% 并配合情景演练`
  nextTipHtml=`红线必过已全部过关 ✓，当前核心必备已达标 <b>${corePassed}/${coreTotal}（${corePct}%）</b>，建议优先补齐至 ≥ 80% 并配合情景演练`
 }else{
  stateKey='on_track';statusLabel='红线已全部过关 ✓';statusTone='is-teal'
  if(hasCompWarn||weakPractice){
   nextTip=hasCompWarn&&weakPractice?'当前仍有合规预警与实战偏弱信号，建议跟进实战演练与合规改进':hasCompWarn?'当前仍有合规预警，建议跟进合规改进并配合实战演练':'当前实战表现偏弱，建议多开展情景演练巩固开口动作'
   nextTipHtml=esc(nextTip)
  }else{
   nextTip='继续保持高频场景演练与新政跟进'
   nextTipHtml=esc(nextTip)
  }
 }
 if(!mainMetric)mainMetric=`认知已达标 ${passedCount} / 共 ${items.length} 项（${passPct}%）`
 mainMetricHtml=mainMetric
 return {
  idx,pos,total:items.length,redlineTotal,redlinePassed,coreTotal,corePassed,electiveTotal,electivePassed,
  passedCount,weakCount,gapCount,untestedCount,failedRedlines,untestedRedlines,missingRedlines,pScore,compLight,
  redlineOpen,redlineFailedOpen,redlineAllPass,corePct,passPct,coreRateOk,isZeroSample:isAllUntested,hasCompWarn,
  stateKey,statusLabel,statusTone,mainMetric,mainMetricHtml,nextTip,nextTipHtml,items
 }
}

function posLadderCardHtml(idx,opt={}){
 const l=personLevelLadderOf(idx)
 const embedded=!!opt.embedded
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const coreRatioPct=l.coreTotal?Math.min(100,l.corePct):0
 const redBarColor=l.failedRedlines.length>0?'#d94342':(l.redlineTotal>0&&l.redlinePassed===l.redlineTotal?'#0cad8f':'#2b6fe0')
 const goals=[
  {key:'redline',name:'红线必过',count:`${l.redlinePassed} / ${l.redlineTotal}`,rule:'底线 100%',done:l.redlineTotal>0&&l.redlinePassed===l.redlineTotal,barPct:l.redlineTotal?Math.round(l.redlinePassed/l.redlineTotal*100):0,barColor:redBarColor},
  {key:'core',name:'核心必备',count:l.coreTotal?`${l.corePassed} / ${l.coreTotal}（${l.corePct}%）`:'0 / 0',rule:'建议 ≥ 80%',done:l.coreTotal>0&&l.corePassed===l.coreTotal,doneLabel:l.coreTotal>0&&l.corePassed===l.coreTotal?'已全部过关 ✓':(l.coreTotal>0&&l.coreRateOk?'已达建议线 ✓':''),barPct:coreRatioPct,barColor:l.coreRateOk&&l.coreTotal>0?'#0cad8f':'#2b6fe0'},
  {key:'elective',name:'进阶选修',count:`${l.electivePassed} / ${l.electiveTotal}`,rule:'按需拓展',done:false,barPct:l.electiveTotal?Math.round(l.electivePassed/l.electiveTotal*100):0,barColor:'#64748b'}
 ]
 return `<div class="pos-ladder-card${embedded?' is-embedded':''}" data-state="${esc(l.stateKey)}">
  <div class="pos-ladder-hd between wrap" style="gap:8px;align-items:center">
   <div class="row wrap" style="gap:8px;align-items:center">${embedded?'':`${ic('flag',16,'blueText')}<b style="font-size:14px">岗位知识汇总</b>`}<b class="pos-main-num${l.isZeroSample?' is-untested':''}">${esc(l.mainMetric)}</b><span class="pos-level-badge ${l.statusTone}">${esc(l.statusLabel)}</span></div>
   <div class="row wrap pos-ladder-caps" style="gap:6px;margin-top:0"><span class="pos-cap">已考待补强 ${l.weakCount} 项</span><span class="pos-cap">待初评 ${l.untestedCount} 项</span>${l.gapCount?`<span class="pos-cap is-gap">${fl?'开口待练':'知行断层'} ${l.gapCount} 项</span>`:''}${embedded?'':`<small class="muted">${esc(l.pos)} · 共 ${l.total} 项</small>`}</div>
  </div>
  <div class="progress pos-total-bar"><i style="width:${l.passPct}%;background:#0cad8f"></i></div>
  <div class="pos-goals is-compact">
   ${goals.map(g=>`<div class="pos-goal-card is-${g.key}${g.key==='redline'&&l.failedRedlines.length===0&&!l.isZeroSample?' is-calm':''}">
    <div class="between wrap" style="gap:6px;align-items:baseline"><span class="pos-goal-name"><b>${g.name}</b> <small class="pos-goal-rule">${g.rule}</small></span><b style="font-size:12.5px">${esc(g.count)}</b></div>
    <div class="progress" style="margin:5px 0 0"><i style="width:${g.barPct}%;background:${g.barColor}"></i></div>
    ${g.done||g.doneLabel?`<div class="pos-goal-done">${tag(g.done?'已全部过关 ✓':g.doneLabel,'teal')}</div>`:''}
   </div>`).join('')}
  </div>
  <div class="pos-ladder-tip">${l.nextTipHtml}</div>
 </div>`
}

function learnCorpusKpCardExtra(personIdx,kpId){
 const diag=kpSignalDiagnosis(personIdx,kpId)
 const evKey=personIdx+'|'+kpId
 const evOpen=view.corpusEvKey===evKey
 const dispOpen=view.corpusDisputeKey===evKey
 const sig=diag.corpus
 const comp=sig?complianceLightOf(sig):null
 const winTxt=corpusTimeWindowText(sig)
 const kpObj=db.kps.find(k=>k.id===kpId)
 const passScore=kpObj?.passScore||80
 const cogPass=diag.cog!=null&&diag.cog>=passScore
 const misList=(db.mistakes?.[personIdx]||[]).filter(m=>m.kp===kpId&&!m.fixed)
 const hasEvidence=!!(sig||misList.length)
 const hasDiag=typeof diagnosticItems==='function'&&diagnosticItems(kpId,{targetPerson:personIdx}).length>0
 const kpDrill=(db.drills||[]).find(d=>(typeof availableCase==='function'?availableCase(d):d.published!==false)&&(d.kps||[]).includes(kpId))||null
 let actionBtn=''
 if(diag.quad==='reviewing'){
  actionBtn=`<span class="corpus-hint-pill is-purple">复核前不计入预警</span>${btn('openKp','看原文','book-open','link blueText',kpId)}`
 }else if(diag.actionKind==='drill'){
  actionBtn=kpDrill?btn('startCoach','去情景演练','messages-square','primary slim',kpDrill.id):btn('goCoachKp','去情景演练','messages-square','primary slim',kpId)
 }else if(diag.actionKind==='escalate'){
  actionBtn=`<span class="corpus-hint-pill is-blue">暂无需补训 · 已建议总部排查</span>`
 }else if(diag.actionKind==='showcase'){
  actionBtn=`<span class="corpus-hint-pill is-teal">可提炼为销冠案例</span>`
 }else if(!cogPass){
  actionBtn=`${hasDiag?btn('openDiag','本点复测','gauge','primary slim',kpId):''}${btn('openKp','看原文','book-open','outline slim',kpId)}`
 }else{
  actionBtn=`${btn('openKp','复习原文','book-open','outline slim',kpId)}${hasDiag?btn('openDiag','再测巩固','refresh-cw','link blueText',kpId):''}`
 }
 const misHtml=misList.length?`<div class="corpus-ev-mistakes"><small class="muted" style="font-weight:600;color:#b91c1c">未巩固错题（${misList.length} 道）</small>${misList.map(m=>{
  const dq=db.diagQuestions.find(x=>x.id==m.qid)
  return `<div class="corpus-ev-mistake-row"><span>· ${esc(dq?.q||m.qid)}</span>${btn('openMistakes','重练','check','link blueText',m.qid+'|'+m.kp)}</div>`
 }).join('')}</div>`:''
 const evHtml=(evOpen&&hasEvidence)?`<div class="corpus-ev-box">
  <div class="corpus-ev-meta">
   <span><b>认知依据：</b>${diag.cog!=null?`${diag.cog} 分 / 达标线 ${passScore} 分`:'未测评'}${misList.length?`（未巩固错题 ${misList.length} 道）`:''}</span>
   ${sig?`<span><b>语料抽检：</b>${sig.sampleCount||0} 通 · 必说点命中 <b>${sig.mustHitRate}%</b> · 红线触发 <b>${sig.redlineHits||0}</b> 次</span><span><b>业务结果提示：</b>${esc(outcomeHintLabel(sig.outcomeHint))}（示例）</span>${comp?complianceBadgeHtml(comp):''}`:'<span><b>语料信号：</b>暂无实战抽检</span>'}
  </div>
  ${winTxt?`<small class="muted">${esc(winTxt)} · 主轨能力分与副轨合规灯号解耦</small>`:''}
  ${misHtml}
  ${sig?.excerpt?`<div class="corpus-excerpt"><small class="muted">脱敏原话摘录（${esc(sig.sourceNote||'外部语料分析（示例）')}）</small><p>${esc(sig.excerpt)}</p></div>`:''}
  ${corpusCasesCompareHtml(sig)}
  ${corpusTagsStripHtml(sig)}
  <p class="corpus-reason"><b>诊断原因：</b>${esc(diag.reason)}</p>
  ${sig?.disputeStatus==='pending'?`<p class="corpus-reason" style="color:#6d28d9"><b>当前申诉：</b>${esc(sig.disputeNote||'待复核')}</p>`:sig?.disputeStatus==='accepted'?`<p class="corpus-reason" style="color:#0a9382"><b>复核结果：</b>已采纳误判并剔除该条语料</p>`:sig?.disputeStatus==='rejected'?`<p class="corpus-reason" style="color:#b45309"><b>复核结果：</b>已维持原判</p>`:''}
 </div>`:''
 const dispHtml=dispOpen&&sig&&!sig.disputeStatus?`<form class="corpus-dispute-form" data-f="submitCorpusDispute">
  <input type="hidden" name="personIdx" value="${personIdx}">
  <input type="hidden" name="kp" value="${esc(kpId)}">
  <label class="muted" style="font-size:12px;font-weight:600">标记语料误判 / 申请复核（复核前暂不计入预警与误伤派单）</label>
  <textarea name="note" rows="2" placeholder="请说明为何认为本条语料判定有误，如：实际已说明代际与轮毂条件、录音被截断…"></textarea>
  <div class="row wrap" style="gap:8px;margin-top:6px"><button type="submit" class="primary slim">提交复核申请</button><button type="button" class="outline slim" data-a="toggleCorpusDispute" data-v="">取消</button></div>
 </form>`:''
 return {diag,evOpen,dispOpen,actionBtn,evHtml,dispHtml,sig,hasEvidence}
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
 const outer=typeof renderRadarSeriesSvg==='function'?renderRadarSeriesSvg(items.map(it=>it.val),'#2b6fe0','rgba(43,111,224,.10)',1.8,pt):''
 const inner=typeof renderRadarSeriesSvg==='function'?renderRadarSeriesSvg(items.map(it=>it.innerVal),'#f35d13','rgba(243,93,19,.20)',2.2,pt):''
 const pkPoly=hasAnyPk?`<polygon class="radar-pk-poly" points="${pkItems.map((it,i)=>pt(i,it.innerVal??it.val).join(',')).join(' ')}" fill="rgba(124,58,237,.08)" stroke="#7c3aed" stroke-width="2" stroke-dasharray="6 3"/>`:''
 const allUntested=!hasAnyOuter&&!hasAnyInner
 const centerHint=allUntested?`<g><rect x="${cx-42}" y="${cy-12}" width="84" height="24" rx="12" fill="#f3f5f9" stroke="#d5dce8"/><text x="${cx}" y="${cy+1}" font-size="11" fill="#6b788e" font-weight="600" text-anchor="middle" dominant-baseline="middle">暂无实战结果</text></g>`:''
 const dots=items.map((it,i)=>{
  const a=-Math.PI/2+i*2*Math.PI/n,cos=Math.cos(a)
  const lp=pt(i,121)
  const anchor=cos>0.25?'start':cos<-0.25?'end':'middle'
  const showScore=it.innerVal!=null?it.innerVal:(it.val!=null?it.val:null)
  const dot=''
  const scoreTxt=showScore!=null?`<tspan fill="${it.gap?'#c8323a':'#f35d13'}" font-weight="700"> ${showScore}</tspan>`:''
  return `${dot}<text x="${lp[0]}" y="${lp[1]}" font-size="11.5" fill="${it.untested?'#8c98ad':it.gap?'#c8323a':'#344054'}" font-weight="${it.gap?'700':'600'}" text-anchor="${anchor}" dominant-baseline="middle">${esc(it.label)}${scoreTxt}</text>`
 }).join('')
 const pkDots=hasAnyPk?pkItems.map((it,i)=>{const v=it.innerVal??it.val;if(v==null)return '';const p=pt(i,v);return `<circle cx="${p[0]}" cy="${p[1]}" r="3" fill="#7c3aed"/>`}).join(''):''
 const showCorpusLegend=opt.corpusLegend||items.some(it=>it.hasCorpusDemo)
 const legendOuter=showCorpusLegend?'外圈：学/考与演练（本系统实时）':'学/考与演练就绪度（蓝外圈）'
 const legendInner=showCorpusLegend?'内圈：实战评估（外部语料分析（示例）+ 业务评估）':'实战评估分（橙内圈）'
 const hasPartialNull=items.some(it=>(it.val!=null||it.innerVal!=null)&&(it.val==null||it.innerVal==null))
 const untestedLegend=hasPartialNull?'<span><i style="border:1.5px dashed #94a3b8;background:#fff"></i>空心虚线点：该维度未测评</span>':''
 return `<div class="radar-box"><svg viewBox="-38 -14 ${W+76} ${H+28}" style="width:100%;max-width:${W+48}px;height:auto">${grid}${axes}${tgt}${outer}${inner}${pkPoly}${dots}${pkDots}${centerHint}</svg><div class="radar-legend"><span><i style="background:#2b6fe0"></i>${esc(legendOuter)}</span><span><i style="background:#f35d13"></i>${esc(legendInner)}</span><span><i style="background:#98a2b3"></i>${esc(opt.baseLabel||'岗位目标线（全城标尺）')}（虚线）</span>${untestedLegend}${hasAnyPk?`<span><i style="background:#7c3aed"></i>PK · ${esc(pkName)}（紫虚线）</span>`:''}</div></div>`
}

function personDimDeltaTableHtml(items,baseLabel='标尺',pkItems=null,pkName='',opt={}){
 const hasPk=Array.isArray(pkItems)&&pkItems.length===items.length
 const comp=opt.compliance
 return `<div class="tblwrap radar-tbl-wrap"><table class="cms-table radar-tbl person-dim-tbl"><thead><tr><th>能力维度</th><th style="width:52px">权重</th><th style="width:56px">学/考</th><th style="width:56px">实战</th><th style="width:66px">${esc(baseLabel)}</th><th style="width:72px">较基准</th>${hasPk?`<th style="width:68px">PK·${esc(pkName)}</th>`:''}<th style="width:78px">诊断</th></tr></thead><tbody>${items.map((it,i)=>{
  const refVal=it.innerVal!=null?it.innerVal:it.val
  const delta=(refVal!=null&&it.target!=null)?+(refVal-it.target).toFixed(1):null
  const deltaHtml=delta==null?'<span class="muted">—</span>':`<b class="${delta>=0?'delta-pos':'delta-neg'}">${delta>0?'+':''}${delta}</b>`
  const pkVal=hasPk?(pkItems[i]?.innerVal??pkItems[i]?.val??null):null
  const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
  const status=(it.dk==='d5'&&comp?.level==='red')?tag('红灯待纠偏','red'):(it.dk==='d5'&&comp?.level==='yellow')?tag('黄灯需关注','orange'):it.untested?tag('暂未测评','gray'):it.gap?tag(fl?'学考已过 · 实战待练':'凹角预警','red'):((it.innerVal??it.val)>=it.target?tag('达标','teal'):tag('偏弱','orange'))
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
 const selfDiagBtnLabel=tenure?.days!=null&&tenure.days<90?'新人岗前首测':'按需自测 / 查漏补缺'
 const heroActions=selfMode
  ?`<div class="pp-hero-actions"><span class="muted" style="font-size:12px">仅展示本人成长数据与匿名基准对比，不含同事排名或内部评价</span><div class="row wrap" style="gap:8px">${btn('openDiag',selfDiagBtnLabel,'gauge','outline slim','')}${go('coach','去情景演练','messages-square','primary slim')}</div></div>`
  :`<div class="pp-hero-actions">${pkSelect}<div class="row wrap" style="gap:8px;align-items:center">${typeof personCoachActionBtnsHtml==='function'?personCoachActionBtnsHtml(idx):''}</div></div>`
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
   ${personDimDeltaTableHtml(effectiveRadar,baseInfo.shortLabel,selfMode?null:pkRadar,(!selfMode&&pkPerson)?pkPerson[0]:'',{compliance:comp})}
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
   const hideId=selfMode&&isFrontlineRole
   return `<div class="corpus-modal-sig"><div class="between wrap" style="gap:6px;margin-bottom:4px"><div class="row wrap" style="gap:6px">${hideId?'':tag(sg.kp,'purple')}<b>${esc(kpObj?.name||'')}</b>${complianceBadgeHtml(sc)}<small class="muted">抽检 ${sg.sampleCount||0} 通 · 命中 ${sg.mustHitRate}%</small></div>${dispBtn}</div>${sg.excerpt?`<p class="corpus-excerpt-inline">脱敏摘录：${esc(sg.excerpt)}</p>`:''}${corpusCasesCompareHtml(sg)}${corpusTagsStripHtml(sg)}${dispForm}</div>`
  }).join('')}</section>`
  :`<section class="panel"><h3 style="margin:0 0 6px;font-size:15px">${selfMode?'我的高分瞬间 vs 待改进瞬间':'高分标杆 vs 低分待改原声对照'}</h3><p class="muted" style="margin:0">暂无实战结果与对话切片案例。</p></section>`

 // 区块 6：四型人才分布散点定位（selfMode 严格隐藏）
 const scatterHtml=selfMode?'':`<section class="panel">
  <div class="between wrap" style="gap:6px;margin-bottom:8px"><h3 style="margin:0;font-size:15px">四型人才分布散点定位</h3><small class="muted">点击任意同事圆点可秒切右侧档案</small></div>
  ${personTalentScatterSvg(idx,scopeIndices)}
 </section>`

 // 区块 7：闭环与留痕区（selfMode 隐藏内部巡店评语与管理端四象限标签）
 const flSelf=selfMode&&isFrontlineRole
 const kpLblSelf=kid=>flSelf&&(typeof kpDisplayName==='function')?kpDisplayName(kid):kid
 const disputeHtml=allPersonSigs.length
  ?allPersonSigs.map(sg=>{
   const st=sg.disputeStatus==='pending'?tag('复核中','purple'):sg.disputeStatus==='accepted'?tag('已采纳','teal'):sg.disputeStatus==='rejected'?tag('已驳回','orange'):tag('正常生效','gray')
   const d=kpSignalDiagnosis(idx,sg.kp)
   return `<div class="between wrap" style="gap:8px;padding:6px 0;border-bottom:1px solid #f0f2f5"><div class="row wrap" style="gap:6px">${tag(kpLblSelf(sg.kp),'purple')}${st}${selfMode?'':quadBadgeHtml(d,true)}<span class="muted" style="font-size:12px">${esc(sg.disputeNote||(selfMode?(sg.disputeStatus==='accepted'?'已采纳误判并剔除该条语料':sg.disputeStatus==='rejected'?'已维持原判':sg.disputeStatus==='pending'?'等待总部复核':'正常生效'):(d.actionLabel||'按四象限推荐动作执行')))}</span></div><small class="muted">${esc(sg.updatedAt||'')}</small></div>`
  }).join('')
  :'<p class="muted" style="margin:6px 0 0">暂无申诉复核记录</p>'
 const coachBlockHtml=selfMode?'':`<div class="subcard" style="margin-bottom:10px"><div class="between wrap"><h4>入店辅导标注短板与巡店记录 (${manualWeak.length+storeLogs.length})</h4>${canCoachManage()?btn('editPersonWeakModal','+ 标注/编辑短板','pencil-line','outline slim','|'+idx):''}</div>${manualWeak.length?manualWeak.map(w=>`<div class="row wrap" style="gap:6px;margin-top:6px;font-size:12.5px">${tag('入店辅导标注','orange')}${w.kp?tag(w.kp,'purple'):''}<b>${esc(w.subPoint||w.note||'现场薄弱项')}</b>${w.note&&w.subPoint?`<span class="muted">· ${esc(w.note)}</span>`:''}<small class="muted">（${esc(w.by||'培训老师')} · ${esc(w.at||'')}）</small></div>`).join(''):''}${storeLogs.length?storeLogs.map(s=>`<div class="row wrap" style="gap:6px;margin-top:6px;font-size:12.5px">${tag('巡店观察','blue')}${s.kp?tag(s.kp,'purple'):''}<span>${esc(s.customSub||s.subPoint||s.obs.slice(0,36))}</span><small class="muted">（${esc(s.date)}）</small></div>`).join(''):''}${!manualWeak.length&&!storeLogs.length?'<p class="muted" style="margin-top:6px">暂无入店辅导标注或巡店观察记录</p>':''}</div>`
 const closedLoopHtml=`<section class="panel">
  <h3 style="margin:0 0 10px;font-size:15px">${selfMode?'我的复核回执与学习记录':'闭环与留痕'}</h3>
  <div class="subcard" style="margin-bottom:10px"><h4>${selfMode?'我的申诉复核回执':'申诉复核与精准派单记录'}</h4>${disputeHtml}</div>
  <div class="subcard" style="margin-bottom:10px"><h4>各知识点掌握度（均值：${mScore!=null?mScore+' 分':'待摸底'}）</h4>${rdy.items.length?rdy.items.map(x=>`<div style="margin-top:8px"><div class="between"><span>${flSelf?'':tag(x.kid,'purple')+' '}${esc(x.kp.name)}</span><b>${x.val} / ${x.kp.passScore} 分</b></div><div class="progress"><i style="width:${x.val}%;background:${x.pass?'#0cad8f':x.val>=65?'#ed8b2d':'#d94342'}"></i></div></div>`).join(''):'<p class="muted" style="margin-top:6px">尚未完成线上摸底测（暂无实战结果时保持未测评）</p>'}</div>
  ${coachBlockHtml}
  <div class="twocol" style="margin-bottom:10px">
   <div class="subcard"><h4>未巩固错题 (${mis.length})</h4>${mis.length?mis.map(m=>{const q=db.diagQuestions.find(x=>x.id==m.qid);return `<p style="font-size:12.5px;margin-top:6px">${tag(kpLblSelf(m.kp),'red')} ${esc(q?.q||m.qid)}</p>`}).join(''):'<p class="muted" style="margin-top:6px">暂无未巩固错题</p>'}</div>
   <div class="subcard"><h4>参训项目与补训 (${ens.length+rems.length})</h4>${ens.map(e=>{const pr=db.projects.find(x=>x.id==e.projId);return `<p style="font-size:12.5px;margin-top:6px">${tag(e.grad?'已结业':e.status,'blue')} ${esc(pr?.name||e.projId)}${e.score!=null?' · '+e.score+'分':''}</p>`}).join('')}${rems.map(r=>`<p style="font-size:12.5px;margin-top:6px">${tag(r.done?'已核销':'补训中',r.done?'teal':'orange')} ${esc(kpLblSelf(r.kp))} · ${esc(r.src)}</p>`).join('')||(!ens.length?'<p class="muted" style="margin-top:6px">暂无记录</p>':'')}</div>
  </div>
  ${typeof learnRecentReadsHtml==='function'?learnRecentReadsHtml(idx):''}
 </section>`

 return `<div class="pp-topbar panel"><div class="between wrap" style="gap:8px"><div class="row wrap" style="gap:8px;align-items:center">${btn(selfMode?'backFromSelfAbility':'backFromPersonPage',selfMode?'返回我的学习':'返回学情明细','arrow-left','outline slim','')}<span class="muted" style="font-size:12.5px">${selfMode?'我的能力明细':'人员能力档案'} · ${esc(p[0])}（${esc(p[1])}）</span></div><span class="corpus-slot-chip">外部语料分析（示例）</span></div></div>
 <div class="pp-layout${selfMode?' is-self':''}">
  ${sidebarHtml}
  <div class="pp-main">
   ${headerHtml}
   ${kpisHtml}
   ${typeof posLadderCardHtml==='function'?posLadderCardHtml(idx,{selfMode}):''}
   ${radarHtml}
   ${typeof personEvalIssuesPanelHtml==='function'?personEvalIssuesPanelHtml(idx,{isSelf:selfMode}):''}
   ${dimsHtml}
   ${casesHtml}
   ${scatterHtml}
   ${closedLoopHtml}
  </div>
 </div>`
}

/* ---------- 评估问题改进四态闭环：外部评估检出 → KP/场景学练 → 下期实战回验 ---------- */
function evalIssueLatestCorpusMap(idx){
 const map=new Map()
 corpusSignalsList().forEach(s=>{
  if(+s.personIdx!==+idx||s.disputeStatus==='accepted')return
  if(!map.has(s.kp))map.set(s.kp,s)
 })
 return map
}

function evalIssueDocAndDrill(kp,dimDk){
 const dims=typeof evalDimsOf==='function'?evalDimsOf():(db.evalDims||[])
 const dimDef=dims.find(d=>d.dk===dimDk)||dims.find(d=>(d.kps||[]).includes(kp))||null
 const docs=(db.docs||[]).filter(a=>(Array.isArray(a.kps)&&a.kps.includes(kp))||a.kp===kp)
 const liveDoc=docs.find(a=>{try{return typeof valid==='function'?valid(a):!a.down}catch{return true}})||docs[0]||null
 const drills=(db.drills||[]).filter(dr=>dr.published!==false)
 const curDrill=drills.find(dr=>dr.published!==false&&(dr.kps||[]).includes(kp))||null
 const dimDrill=dimDef?drills.find(dr=>(dr.kps||[]).some(k=>(dimDef.kps||[]).includes(k))):null
 const anyDimDrill=dimDef?drills.find(dr=>(dr.targetDims||[]).includes(dimDef.dk)):null
 const drill=curDrill||anyDimDrill||dimDrill||drills[0]||null
 return {docId:liveDoc?liveDoc.id:(drill?drill.k:null),drillId:drill?drill.id:null,drillTitle:drill?drill.title:'情景演练'}
}

function personEvalIssuesOf(personIdx){
 const idx=+personIdx
 const p=people[idx]
 if(!p)return []
 const rdyScores=db.readiness?.[idx]?.scores||{}
 const hasCog=Object.keys(rdyScores).length>0
 const allSignals=corpusSignalsList().filter(x=>+x.personIdx===idx)
 const activeSignals=allSignals.filter(x=>x.disputeStatus!=='accepted'&&x.disputeStatus!=='pending')
 const hasValidCorpus=activeSignals.some(x=>x.mustHitRate!=null&&Number.isFinite(+x.mustHitRate))
 if(+idx===9&&!hasCog&&!hasValidCorpus)return []
 const dims=typeof evalDimsOf==='function'?evalDimsOf():(db.evalDims||[])
 const d5Def=dims.find(d=>d.dk==='d5')||{dk:'d5',name:'合规与执行',target:82,kps:['KP-T01']}
 const kpObjOf=kp=>db.kps.find(k=>k.id===kp)||null
 const dimForKp=kp=>dims.find(d=>(d.kps||[]).includes(kp))||null
 const rawByKp=new Map()
 const rawOrder=[]
 const mergeCandidate=cand=>{
  if(!cand||!cand.kp)return
  const kp=cand.kp
  const srcEntry={sourceType:cand.sourceType,sourceLabel:cand.sourceLabel,sourceOrigin:cand.sourceOrigin}
  if(!rawByKp.has(kp)){
   rawByKp.set(kp,{
    ...cand,
    issueId:`EI-${idx}-${kp}`,
    issueKey:`kp:${kp}`,
    sources:[srcEntry],
    reasons:cand.reason?[cand.reason]:[],
    legacyIds:[cand.legacyId].filter(Boolean)
   })
   rawOrder.push(kp)
   return
  }
  const cur=rawByKp.get(kp)
  if(!cur.sources.some(s=>s.sourceType===srcEntry.sourceType))cur.sources.push(srcEntry)
  if(cand.reason&&!cur.reasons.includes(cand.reason))cur.reasons.push(cand.reason)
  if(cand.excerpt&&(!cur.excerpt||cand.excerpt.length>cur.excerpt.length))cur.excerpt=cand.excerpt
  if(cand.targetRate!=null)cur.targetRate=Math.max(cur.targetRate||0,+cand.targetRate||0)
  if(cand.dimDk&&cur.dimDk==='d5'&&cand.dimDk!=='d5')cur.dimDk=cand.dimDk
  if(cand.legacyId&&!cur.legacyIds.includes(cand.legacyId))cur.legacyIds.push(cand.legacyId)
  if(!cur.docId&&cand.docId)cur.docId=cand.docId
  if(!cur.drillId&&cand.drillId){cur.drillId=cand.drillId;cur.drillTitle=cand.drillTitle}
 }

 const riskSignals=activeSignals.filter(s=>{
  const lc=complianceLightOf(s)
  return lc.level==='red'||lc.level==='yellow'||+s.redlineHits>0||+s.tdFailN>0||+s.slSevN>0||!!s.isReverify
 })
 const comp=typeof personComplianceOf==='function'?personComplianceOf(idx):null
 if(riskSignals.length||(comp&&(comp.level==='red'||comp.level==='yellow'))){
  const seenCompKp=new Set()
  riskSignals.forEach(s=>{
   const kp=s.kp||(d5Def.kps||[])[0]
   if(seenCompKp.has(kp))return
   seenCompKp.add(kp)
   const parts=[]
   if(+s.tdObjN>0)parts.push(`试驾合规未达标 ${+s.tdFailN||0}/${+s.tdObjN} (${+s.tdObjN?Math.round((+s.tdFailN||0)/(+s.tdObjN)*100):0}%)`)
   if(+s.slObjN>0)parts.push(`会话合规未达标 ${+s.slSevN||0}/${+s.slObjN} (${+s.slObjN?Math.round((+s.slSevN||0)/(+s.slObjN)*100):0}%)`)
   if(+s.redlineHits>0)parts.push(`红线触发 ${s.redlineHits} 次`)
   const lc=complianceLightOf(s)
   const stillRisk=lc.level==='red'||lc.level==='yellow'||+s.redlineHits>0
   const hitPart=parts.length?parts.join(' · '):(s.isReverify&&!stillRisk?'前期合规抽检问题已录入下期回验语料':`综合合规风险 ${comp?.summaryText||comp?.label||'待纠偏'}`)
   const dimKp=dimForKp(kp)
   const dimKpTarget=dimKp?.target||d5Def.target||82
   const meta=evalIssueDocAndDrill(kp,dimKp?.dk||'d5')
   mergeCandidate({legacyId:`EI-${idx}-comp-${kp}`,personIdx:idx,sourceType:'compliance',sourceLabel:'合规检核',sourceOrigin:'AI 语料合规检核（示例）',dimDk:dimKp?.dk||'d5',kp,targetRate:dimKpTarget,reason:`${hitPart}${stillRisk?`（${lc.level==='yellow'?'黄灯':'红灯'}风险记录）`:'（回验达标）'}`,excerpt:String(s.excerpt||'').slice(0,64),...meta})
  })
  if(!seenCompKp.size){
   const kp=(d5Def.kps||[])[0]
   const meta=evalIssueDocAndDrill(kp,'d5')
   mergeCandidate({legacyId:`EI-${idx}-comp-${kp}`,personIdx:idx,sourceType:'compliance',sourceLabel:'合规检核',sourceOrigin:'AI 语料合规检核（示例）',dimDk:'d5',kp,targetRate:d5Def.target||82,reason:`综合合规风险 ${comp.summaryText||comp.label}`,excerpt:'',...meta})
  }
 }

 const corpusMap=evalIssueLatestCorpusMap(idx)
 const corpusKps=[]
 corpusMap.forEach((sig,kp)=>{
  if(!kp||sig.mustHitRate==null||!Number.isFinite(+sig.mustHitRate))return
  const dimDef=dimForKp(kp)
  const dimDk=dimDef?.dk||d5Def.dk||'d1'
  const dimTarget=dimDef?.target||76
  const diag=kpSignalDiagnosis(idx,kp)
  const isWeak=+sig.mustHitRate<dimTarget||diag.quad==='gap_practice'||diag.quad==='gap_basic'
  if(!isWeak&&!sig.isReverify)return
  corpusKps.push(kp)
  const meta=evalIssueDocAndDrill(kp,dimDk)
  const sceneTxt=diag.quad==='gap_practice'?'知行断层（学考尚可但开口未命中）':diag.quad==='gap_basic'?'基础薄弱（认知与实战均需补强）':(isWeak?'业务动作未达目标':'前期抽检失分问题，下期复测已达标')
  mergeCandidate({legacyId:`EI-${idx}-corpus-${kp}`,personIdx:idx,sourceType:'corpus',sourceLabel:'AI 语料分析（示例）',sourceOrigin:'外部语料分析（示例）',dimDk,kp,targetRate:dimTarget,reason:`命中率 ${Math.round(+sig.mustHitRate)}% / 目标 ${dimTarget}% · ${sceneTxt}`,excerpt:String(sig.excerpt||'').slice(0,72),...meta})
 })

 const coveredDims=new Set()
 rawOrder.forEach(kp=>{
  const c=rawByKp.get(kp)
  if(c?.dimDk)coveredDims.add(c.dimDk)
  dims.forEach(d=>{if((d.kps||[]).includes(kp))coveredDims.add(d.dk)})
 })
 corpusKps.forEach(kp=>{dims.forEach(d=>{if((d.kps||[]).includes(kp))coveredDims.add(d.dk)})})
 const radar=typeof personRadarItems==='function'?personRadarItems(idx):[]
 radar.forEach(it=>{
  if(it.innerVal==null||coveredDims.has(it.dk))return
  if(!(it.innerVal<it.target||it.gap))return
  const dimDef=dims.find(d=>d.dk===it.dk)||d5Def
  const withScore=(dimDef.kps||[]).map(k=>({k,v:rdyScores[k]})).filter(x=>x.v!=null&&Number.isFinite(+x.v)).sort((a,b)=>a.v-b.v)
  const kp=withScore.length?withScore[0].k:(dimDef.kps||[])[0]
  if(!kp||rawByKp.has(kp))return
  const meta=evalIssueDocAndDrill(kp,it.dk)
  mergeCandidate({legacyId:`EI-${idx}-dim-${it.dk}`,personIdx:idx,sourceType:'biz_eval',sourceLabel:'业务评估',sourceOrigin:'业务动作评估基线',dimDk:it.dk,kp,targetRate:it.target,reason:`实战评估基线 ${it.innerVal} 分 / 目标线 ${it.target} 分（${it.gap?'存在知行落差':'低于目标线'}）`,excerpt:'',...meta})
 })

 const latestMap=evalIssueLatestCorpusMap(idx)
 return rawOrder.map(kp=>{
  const cand=rawByKp.get(kp)
  const kpObj=kpObjOf(kp)
  const dimDef=dims.find(d=>d.dk===cand.dimDk)||dimForKp(kp)||d5Def
  const passScore=kpObj?.passScore||80
  const cogRaw=rdyScores[kp]
  const cogVal=cogRaw!=null&&Number.isFinite(+cogRaw)?+cogRaw:null
  const openRem=(db.remedials||[]).some(r=>+r.person===idx&&r.kp===kp&&!r.done)
  const cogPass=cogVal!=null&&cogVal>=passScore&&!openRem
  const issueDrill=(db.drills||[]).find(dr=>dr.id===cand.drillId)||null
  const drillMatchesKp=r=>{
   if(+r.person!==idx)return false
   const rKps=[...(Array.isArray(r.kps)?r.kps:[]),...(r.kp?[r.kp]:[])]
   const drObj=typeof drillById==='function'?drillById(r.drillId):(db.drills||[]).find(d=>d.id===r.drillId)
   const allKps=[...new Set([...rKps,...(drObj?.kps||[])])]
   return allKps.includes(kp)||(cand.drillId&&r.drillId===cand.drillId)
  }
  const drillPass=(db.coaching||[]).some(r=>drillMatchesKp(r)&&(+r.score>=passScore)&&!(r.redlineHits&&r.redlineHits.length))
   ||(db.attemptLog||[]).some(a=>+a.person===idx&&a.practice===true&&a.passed===true&&a.kp===kp)
  const coachDone=(db.storeCoaching||[]).some(s=>(s.target&&s.target.includes(p[0]))||+s.person===idx||+s.personIdx===idx)
   ||(db.coaching||[]).some(r=>drillMatchesKp(r)&&!!(r.managerComment||r.reply))
  const hasAttemptLog=(db.attemptLog||[]).some(a=>+a.person===idx&&a.kp===kp)
  const hasDrillRec=(db.coaching||[]).some(drillMatchesKp)
  const hasAnyLearningAttempt=hasAttemptLog||hasDrillRec||cogPass||drillPass
  const latestSig=latestMap.get(kp)||null
  const manualVer=!!(db.issueVerifications?.[cand.issueId]?.verified||(cand.legacyIds||[]).some(lid=>db.issueVerifications?.[lid]?.verified))
  const corpusVer=!!(latestSig&&latestSig.disputeStatus!=='accepted'&&latestSig.disputeStatus!=='pending'&&(latestSig.isReverify||latestSig.prevMustHitRate!=null)&&+latestSig.mustHitRate>=cand.targetRate&&!(+latestSig.redlineHits>0))
  const readyForVerify=!!(cogPass&&drillPass)
  const reverified=readyForVerify&&(corpusVer||manualVer)
  const corpusMetPendingLearn=!readyForVerify&&corpusVer
  let state='todo',stateLabel='待改进',stateTone='red'
  if(reverified){state='verified';stateLabel='实战已回验改善';stateTone='teal'}
  else if(readyForVerify){state='ready_verify';stateLabel='练测已过关 · 待实战回验';stateTone='blue'}
  else if(hasAnyLearningAttempt){state='improving';stateLabel='学练中';stateTone='orange'}
  const sourceOrigin=cand.sources.map(s=>s.sourceOrigin).join(' + ')
  const reason=cand.reasons.join('；')
  return {
   ...cand,
   sourceOrigin,
   reason,
   kpName:kpObj?.name||kp,
   dimLabel:dimDef.name,
   cogVal,passScore,cogPass,drillPass,coachDone,hasAnyLearningAttempt,
   reverified,corpusMetPendingLearn,state,stateLabel,stateTone
  }
 })
}

function personEvalIssuesPanelHtml(idx,opt={}){
 const isSelf=!!opt.isSelf
 const compact=!!opt.compact
 const issues=personEvalIssuesOf(idx)
 const counts={todo:0,improving:0,ready_verify:0,verified:0}
 issues.forEach(it=>{counts[it.state]=(counts[it.state]||0)+1})
 const openCount=counts.todo+counts.improving+counts.ready_verify
 const filterOpts=[
  ['open',`未销项 ${openCount}`,'is-open'],
  ['todo',`待改进 ${counts.todo}`,'is-todo'],
  ['improving',`学练中 ${counts.improving}`,'is-improving'],
  ['ready_verify',`练测已过关·待实战回验 ${counts.ready_verify}`,'is-ready'],
  ['verified',`实战已回验 ${counts.verified}`,'is-verified']
 ]
 const summaryBar=compact
  ?`<div class="eval-issue-summary"><span class="eval-cnt is-todo">待改进 <b>${counts.todo}</b></span><span class="eval-cnt is-improving">学练中 <b>${counts.improving}</b></span><span class="eval-cnt is-ready">练测已过关·待实战回验 <b>${counts.ready_verify}</b></span><span class="eval-cnt is-verified">实战已回验 <b>${counts.verified}</b></span></div>`
  :(()=>{
   const ui=view.evalIssueUi&&+view.evalIssueUi.idx===+idx?view.evalIssueUi:null
   const curFlt=opt.filter&&filterOpts.some(([k])=>k===opt.filter)?opt.filter:(ui?.filter||'open')
   return `<div class="eval-issue-summary">${filterOpts.map(([k,label,cls])=>`<button type="button" class="eval-cnt ${cls}${curFlt===k?' is-active':''}" data-a="setEvalIssueFilter" data-v="${idx}|${k}" aria-pressed="${curFlt===k?'true':'false'}">${esc(label)}</button>`).join('')}</div>`
  })()
 const stepPill=(label,ok)=>`<span class="eval-step${ok?' is-ok':''}">${label} ${ok?'✓':'○'}</span>`
 let bodyHtml=''
 if(compact){
  bodyHtml=issues.length?`<div class="eval-issue-list">${renderCards(issues.slice(0,4))}</div>${issues.length>4?`<div class="muted" style="margin-top:6px;font-size:12px">共 ${issues.length} 项评估问题，完整列表与明细可打开整页档案查看</div>`:''}`:`<p class="muted eval-issue-empty" style="margin:8px 0 0">暂无外部评估检出的待改进问题${isSelf?'，继续保持当前学习节奏。':'。'}</p>`
 }else{
  const ui=view.evalIssueUi&&+view.evalIssueUi.idx===+idx?view.evalIssueUi:null
  const filter=opt.filter&&filterOpts.some(([k])=>k===opt.filter)?opt.filter:(filterOpts.some(([k])=>k===ui?.filter)?ui.filter:'open')
  const expanded=!!ui?.expanded
  const stateRank={todo:0,improving:1,ready_verify:2,verified:3}
  const orderIdx=new Map(issues.map((it,i)=>[it.issueId,i]))
  const isCompRed=it=>it.sourceType==='compliance'||(it.sources||[]).some(s=>s.sourceType==='compliance')
  const sorted=[...issues].sort((a,b)=>{
   const sa=stateRank[a.state]??9,sb=stateRank[b.state]??9
   if(sa!==sb)return sa-sb
   if(a.state==='todo'&&isCompRed(a)!==isCompRed(b))return isCompRed(a)?-1:1
   return (orderIdx.get(a.issueId)||0)-(orderIdx.get(b.issueId)||0)
  })
  const filtered=sorted.filter(it=>filter==='open'?it.state!=='verified':it.state===filter)
  const isMob=typeof window!=='undefined'&&window.innerWidth<=760
  const defaultLimit=isMob?1:3
  const showList=expanded?filtered:filtered.slice(0,defaultLimit)
  if(!issues.length){
   bodyHtml=`<p class="muted eval-issue-empty" style="margin:8px 0 0">暂无外部评估检出的待改进问题${isSelf?'，继续保持当前学习节奏。':'。'}</p>`
  }else if(!filtered.length){
   if(filter==='open'&&openCount===0&&counts.verified>0){
    bodyHtml=`<div class="eval-issue-all-done"><p class="muted" style="margin:0">本周期问题已全部回验销项 ✓</p><button type="button" class="outline slim" data-a="setEvalIssueFilter" data-v="${idx}|verified">查看已销项历史（${counts.verified}）</button></div>`
   }else{
    bodyHtml=`<div class="eval-issue-all-done"><p class="muted" style="margin:0">当前筛选下暂无问题记录。</p>${filter!=='open'?`<button type="button" class="link blueText slim" data-a="setEvalIssueFilter" data-v="${idx}|open">查看未销项问题</button>`:''}</div>`
   }
  }else{
   const foldBtn=filtered.length>defaultLimit?`<div class="eval-issue-fold-wrap"><button type="button" class="outline slim eval-issue-fold-btn" data-a="toggleEvalIssuesExpand" data-v="${idx}">${expanded?`收起为精简 Top ${defaultLimit} ▴`:`展开其余 ${filtered.length-defaultLimit} 项 ▾`}</button></div>`:''
   bodyHtml=`<div class="eval-issue-list">${renderCards(showList)}</div>${foldBtn}`
  }
 }
 function renderCards(list){
  return list.map(it=>evalIssueCardHtml(it,isSelf,compact,stepPill)).join('')
 }
 const cls=compact?'eval-issues-box is-compact':'subcard eval-issues-box'+(compact?'':' spacing')
 return `<div class="${cls}"><div class="between wrap" style="gap:8px"><b style="font-size:14px">评估问题改进追踪</b><span class="muted" style="font-size:11.5px">学练实时更新蓝圈 · 不篡改橙圈实战分</span></div><p class="eval-issue-desc muted">外部评估发现具体业务缺陷 → 本系统按知识点与场景学练过关 → 下期语料与业务数据回验后归入「实战已回验改善」留痕。${compact?'':'点击上方状态胶囊可按状态筛选，默认收起已销项历史。'}</p>${summaryBar}${bodyHtml}</div>`
}

function evalIssueCardHtml(it,isSelf,compact,stepPill){
  const srcList=(Array.isArray(it.sources)&&it.sources.length)?it.sources:[{sourceType:it.sourceType,sourceLabel:it.sourceLabel}]
  const sourceTags=srcList.map(s=>s.sourceType==='compliance'?tag('合规检核','red'):s.sourceType==='corpus'?tag('AI 语料分析（示例）','purple'):tag('业务评估','blue')).join('')
  const stateTag=tag(it.stateLabel,it.stateTone)
  let btns=''
  if(isSelf){
   if(it.state==='verified'){
    if(it.docId!=null)btns+=btn('doc','复习知识','book-open','link blueText',String(it.docId))
   }else{
    if(it.docId!=null)btns+=btn('doc','看关联知识','book-open','outline slim',String(it.docId))
    btns+=btn('openDiag','去自测/补训','refresh-cw','outline slim',it.kp)
    if(it.drillId)btns+=btn('startCoach','去情景演练','messages-square',it.state==='ready_verify'?'outline slim':'primary slim',it.drillId)
   }
  }else{
   if(typeof canCoachManage==='function'&&canCoachManage()){
    btns+=btn('newRemForPerson','指派补训','clipboard-check','outline slim',it.personIdx+'|'+it.kp)
    btns+=btn('coachForPerson','记巡店观察','pencil-line','outline slim',String(it.personIdx))
   }
   if(!it.reverified&&isHQ()){
    btns+=btn('openCorpusIngestModal','录入下期回验评估','upload',it.state==='ready_verify'?'primary slim':'outline slim',it.personIdx+'|'+it.kp)
    if(it.state==='ready_verify')btns+=btn('confirmIssueVerified','确认回验销项','check','link blueText',it.issueId)
   }
  }
  const nextHint=it.state==='verified'
   ?'下期外部评估已确认达标，问题已销项，学练过程记录完整保留。'
   :it.state==='ready_verify'
    ?(isSelf?'本系统内学考与演练均已过关，蓝外圈已实时更新！待下期外部语料或业务评估回验后销项。':'学员已完成系统内学考与演练双过关，可录入下期外部评估语料或手动确认回验销项。')
    :(isSelf?'完成关联知识自测与情景演练过关后，将自动进入「练测已过关 · 待实战回验」。':'可指派补训或记录入店带教，学员完成认知与演练双过关后方可回验销项。')
  const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
  const dispReason=fl
   ?String(it.reason||'')
    .replace(/知行断层（[^）]*）/g,'学考已过 · 开口待练（理论掌握不错，实战开口未命中）')
    .replace(/知行断层/g,'学考已过 · 开口待练')
    .replace(/基础薄弱（[^）]*）/g,'知识与实战均待加强')
    .replace(/基础薄弱/g,'知识与实战均待加强')
   :it.reason
  return `<div class="eval-issue-card${compact?' is-compact':''}" data-state="${it.state}" data-issue-id="${esc(it.issueId)}">
   <div class="row wrap eval-issue-badges">${stateTag}${sourceTags}${tag(it.dimLabel,'gray')}${fl?'':tag(it.kp,'purple')}</div>
   <div class="eval-issue-kp"><b>${fl?esc(it.kpName):`${esc(it.kp)} · ${esc(it.kpName)}`}</b><small class="muted">来源：${esc(it.sourceOrigin)}</small></div>
   <p class="eval-issue-reason">${esc(fl&&typeof cleanFrontlineText==='function'?cleanFrontlineText(dispReason):dispReason)}</p>
   ${it.corpusMetPendingLearn?'<p class="eval-issue-corpus-note">外部语料已达标，补齐本系统学练即可正式销项</p>':''}
   ${it.excerpt&&!compact?`<p class="eval-issue-excerpt">脱敏摘录：${esc(it.excerpt)}</p>`:''}
   <div class="eval-issue-steps">${stepPill('① 认知学考',it.cogPass)}${stepPill('② AI 情景演练',it.drillPass)}${stepPill('③ 店长带教',it.coachDone)}</div>
   <small class="eval-issue-hint muted">${esc(nextHint)}</small>
   ${btns?`<div class="row wrap eval-issue-actions">${btns}</div>`:''}
  </div>`
}

function openCorpusIngestModal(arg){
 if(!isHQ())return toast('仅总部运营可录入外部评估语料')
 let idx=+arg,kpId=''
 if(typeof arg==='string'&&arg.includes('|')){
  const parts=arg.split('|')
  idx=+parts[0]||0
  kpId=String(parts[1]||'').trim()
 }
 if(!people[idx])return toast('请选择有效的员工')
 const dims=typeof evalDimsOf==='function'?evalDimsOf():(db.evalDims||[])
 const defDim=dims.find(d=>(d.kps||[]).includes(kpId))||dims[0]
 if(!kpId||!db.kps.some(k=>k.id===kpId))kpId=defDim?.kps?.[0]||db.kps[0]?.id||''
 const kpObj=db.kps.find(k=>k.id===kpId)
 const targetRate=defDim?.target||76
 const defaultHit=Math.max(88,targetRate+8)
 const p=people[idx]
 const staffOpts=people.map((pp,i)=>({pp,i})).filter(({pp})=>!['总部运营','区域培训老师'].includes(pp[1]))
 openModal(`录入下期回验评估 · ${p[0]}`,
  `<div class="summary" style="margin-bottom:12px">员工：<b>${esc(p[0])}（${esc(p[1])}）</b> · 目标知识点：<b>${esc(kpId)} ${esc(kpObj?.name||'')}</b><br><small class="muted">关联维度目标命中率为 ${targetRate}%，录入达标且零红线的外部语料后，对应问题将自动流转为「实战已回验改善」并刷新橙圈实战评估。</small></div>`+
  `<form data-f="saveCorpusSignalIngest">`+
  `<div class="twocol">${field('员工 *',`<select name="personIdx">${staffOpts.map(({pp,i})=>`<option value="${i}" ${i===idx?'selected':''}>${esc(pp[0])} · ${esc(pp[1])}</option>`).join('')}</select>`)}`+
  `${field('知识点 KP *',`<select name="kp">${db.kps.map(k=>`<option value="${esc(k.id)}" ${k.id===kpId?'selected':''}>${esc(k.id)} · ${esc(k.name)}</option>`).join('')}</select>`)}</div>`+
  `<div class="twocol">${field('抽检通数 *',`<input type="number" name="sampleCount" min="1" max="999" value="16" required>`)}${field('必说点命中率 (0-100) *',`<input type="number" name="mustHitRate" min="0" max="100" value="${defaultHit}" required>`)}</div>`+
  `<div class="twocol">${field('红线触发次数',`<input type="number" name="redlineHits" min="0" max="99" value="0">`)}${field('业务结果提示（示例）',`<select name="outcomeHint"><option value="up" selected>向好</option><option value="neutral">持平</option><option value="down">偏弱</option></select>`)}</div>`+
  `${field('脱敏原话摘录 *',area('excerpt','下期外部抽检已覆盖核心必说点，能结合客户场景完整说明适用条件与边界，合规动作执行到位。','记录下期外部评估原话摘录',2))}`+
  `<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="submit" class="primary">保存并刷新回验状态</button></div>`+
  `</form>`,true)
}

function confirmIssueVerified(arg){
 if(!isHQ())return toast('仅总部运营可确认回验销项')
 const issueId=String(arg||'').trim()
 if(!issueId)return toast('缺少问题标识')
 const m=issueId.match(/^EI-(\d+)-/)
 let targetIssue=null
 if(m&&people[+m[1]]){
  targetIssue=personEvalIssuesOf(+m[1]).find(x=>x.issueId===issueId||(x.legacyIds||[]).includes(issueId))||null
 }else{
  for(let i=0;i<people.length;i++){
   const hit=personEvalIssuesOf(i).find(x=>x.issueId===issueId||(x.legacyIds||[]).includes(issueId))
   if(hit){targetIssue=hit;break}
  }
 }
 if(!targetIssue||!targetIssue.cogPass||!targetIssue.drillPass){
  return toast('学员尚未完成认知与演练双过关，暂不可直接销项')
 }
 db.issueVerifications=db.issueVerifications&&typeof db.issueVerifications==='object'?db.issueVerifications:{}
 db.issueVerifications[targetIssue.issueId]={verified:true,by:whoAmI(),at:today()}
 save();render(true);toast('已确认回验通过，该问题已销项为「实战已回验改善」')
}
