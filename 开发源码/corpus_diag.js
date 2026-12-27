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
 return /无固定门店|线上客服|客服中心|无门店|直管/.test(st)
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
   const res={ok:false,imported:0,skipped:0,unmatched:0,details:['JSON 解析失败，请检查括号与逗号格式']}
   view.corpusImportResult=res
   toast('JSON 解析失败')
   render(true)
   return res
  }
 }
 if(!payload||typeof payload!=='object'){
  const res={ok:false,imported:0,skipped:0,unmatched:0,details:['导入内容必须为 JSON 对象或数组']}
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
  const res={ok:false,imported:0,skipped:0,unmatched:0,details:['无效的导入结构：请提供包含 stores / advisors 数组或有效记录字段的 JSON']}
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
    details.push(`跳过：${aName||aMid||'未知'}（${isExcluded?'excluded 排除':isNonFrontline?'非一线岗位':'岗位状态非有效'}）`)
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
    sourceNote:'外部语料分析（示例）· 同构 JSON 字段映射导入',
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
 toast('已填入脱敏样例 JSON，点击「解析并导入 JSON」即可体验字段映射')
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
    <small class="muted">支持单条录入或同构外部 JSON 批量导入（优先按门店 orgId / 门店名 + mid / 姓名匹配；无门店岗位仅按 mid / 姓名匹配，自动跳过 excluded 与非一线人员）。</small>
   </div>
   <button type="button" class="outline slim" data-a="toggleCorpusIngest">收起</button>
  </div>
  <form class="corpus-ingest-form" data-f="saveCorpusSignalIngest">
   <div class="corpus-ingest-grid">
    <label>员工 *<select name="personIdx">${staffOpts.map(({p,i})=>`<option value="${i}">${esc(p[0])} · ${esc(p[1])}（${esc(personStoreDisplay(i))}）</option>`).join('')}</select></label>
    <label>知识点 KP *<select name="kp">${db.kps.map(k=>`<option value="${esc(k.id)}">${esc(k.id)} · ${esc(k.name)}</option>`).join('')}</select></label>
    <label>抽检通数 *<input type="number" name="sampleCount" min="1" max="999" value="12" required></label>
    <label>必说点命中率 (0-100) *<input type="number" name="mustHitRate" min="0" max="100" value="60" required></label>
    <label>红线触发次数<input type="number" name="redlineHits" min="0" max="99" value="0"></label>
    <label>业务结果提示（示例）<select name="outcomeHint"><option value="neutral">持平</option><option value="up">向好</option><option value="down">偏弱</option></select></label>
   </div>
   <label style="display:block;margin-top:10px">脱敏原话摘录 *<textarea name="excerpt" rows="2" placeholder="输入脱敏后的关键原话摘录（禁止包含客户手机号/车牌等 PII）" required></textarea></label>
   <div class="row wrap" style="gap:8px;margin-top:10px">
    <button type="submit" class="primary slim">导入结果并即时刷新</button>
    <button type="button" class="outline slim" data-a="toggleCorpusIngest">取消</button>
   </div>
  </form>
  <div class="divider" style="margin:14px 0"></div>
  <form class="corpus-json-form" data-f="runCorpusJsonImport">
   <div class="between wrap" style="gap:8px;margin-bottom:6px">
    <b style="font-size:13.5px">批量导入同构外部 JSON（含字段映射与排除过滤）</b>
    <button type="button" class="outline slim" data-a="fillSampleCorpusJson">填入脱敏样例 JSON</button>
   </div>
   <textarea name="jsonText" rows="6" class="corpus-json-textarea" placeholder='粘贴同构 JSON，例如 {"stores":[{"shortName":"...","orgId":"...","advisors":[...]}]}'>${esc(view.corpusJsonDraft||'')}</textarea>
   <div class="row wrap" style="gap:8px;margin-top:8px">
    <button type="submit" class="primary slim">解析并导入 JSON</button>
    <small class="muted">已配置字段映射：${Object.keys(EXTERNAL_CORPUS_FIELD_MAP).slice(0,5).join(' / ')} 等 8 项</small>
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
