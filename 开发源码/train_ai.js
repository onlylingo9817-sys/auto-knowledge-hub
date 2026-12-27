/* ========== Item 31: 培训 AI 提效引擎（智能出题工作台 + 自由文本解析 + 换版差量补题 + 演练脚本生成） ========== */
const AI_DEMO_NOTICE='演示版智能生成（基于知识结构与同域易混规则生成草稿 · 生产态对接大模型网关），须人工核对后入库'

const AI_QTYPE_META={
 single:{label:'单选',color:'blue'},
 bool:{label:'判断',color:'teal'},
 multi:{label:'多选',color:'purple'},
 scenario:{label:'客户场景',color:'orange'}
}
const AI_DIFF_META={
 basic:{label:'基础',color:'teal'},
 advanced:{label:'进阶',color:'blue'},
 redline:{label:'红线重点',color:'red'}
}

/* ---------- 1. 多题型兼容工具（100% 兼容无 qType 的旧 3 选 1 单选题） ---------- */
function qTypeOf(q){
 if(!q)return 'single'
 if(q.qType==='multi'||Array.isArray(q.ans))return 'multi'
 if(q.qType==='bool')return 'bool'
 if(q.qType==='scenario')return 'scenario'
 return 'single'
}
function qTypeLabel(q){
 return AI_QTYPE_META[qTypeOf(q)]?.label||'单选'
}
function qTypeTagColor(q){
 return AI_QTYPE_META[qTypeOf(q)]?.color||'blue'
}
function qDiffLabel(diff){
 return AI_DIFF_META[diff]?.label||'进阶'
}
function qAnsArray(q){
 if(!q)return [0]
 if(Array.isArray(q.ans))return [...new Set(q.ans.map(x=>+x).filter(x=>Number.isInteger(x)&&x>=0))].sort((a,b)=>a-b)
 const n=+q.ans
 return Number.isInteger(n)&&n>=0?[n]:[0]
}
function qAnsLabel(q){
 const tp=qTypeOf(q)
 const arr=qAnsArray(q)
 if(tp==='bool')return arr[0]===0?'正确':'错误'
 return arr.map(i=>'ABCDEF'[i]||String(i+1)).join('、')
}
function isQAnswerCorrect(q,picked){
 if(!q)return false
 const tp=qTypeOf(q)
 if(tp==='multi'){
  const want=qAnsArray(q)
  const got=(Array.isArray(picked)?picked:String(picked??'').split(',')).map(x=>x===''?NaN:+x).filter(x=>Number.isInteger(x)&&x>=0)
  const uniq=[...new Set(got)].sort((a,b)=>a-b)
  return uniq.length===want.length&&uniq.every((v,i)=>v===want[i])
 }
 if(picked==null||picked===''||(Array.isArray(picked)&&!picked.length))return false
 const gotVal=Array.isArray(picked)?+picked[0]:+picked
 return gotVal===qAnsArray(q)[0]
}
function qIsAnswered(q,raw){
 if(!q)return false
 const tp=qTypeOf(q)
 const max=Array.isArray(q.opts)?q.opts.length:0
 if(tp==='multi'){
  const arr=(Array.isArray(raw)?raw:String(raw??'').split(',')).map(x=>x===''?NaN:+x).filter(x=>Number.isInteger(x)&&x>=0&&x<max)
  return arr.length>=1
 }
 return max>0&&q.opts.some((_,i)=>String(i)===String(raw))
}

/* ---------- 2. 原文摘录、高亮溯源与同域易混干扰项引擎 ---------- */
function cleanSnippet(s,max=88){
 const t=String(s||'').replace(/\s+/g,' ').replace(/^["'“”]+|["'“”]+$/g,'').trim()
 return t.length>max?t.slice(0,max)+'…':t
}
function splitClauses(text){
 return String(text||'')
  .replace(/\s+/g,' ')
  .split(/[；;。！？!?]+/)
  .map(s=>s.trim())
  .filter(s=>s.length>=6)
}
function pickDocExcerpt(a,fieldHint='answer'){
 if(!a)return {field:'answer',label:'核心结论',text:'按官方现行口径执行'}
 const candidates={
  redline:a.redline?{field:'redline',label:'合规红线',text:cleanSnippet(a.redline,120)}:null,
  say:a.say?{field:'say',label:'示范话术',text:cleanSnippet(a.say,120)}:null,
  steps:Array.isArray(a.steps)&&a.steps.length?{field:'steps',label:'标准步骤',text:cleanSnippet(a.steps.slice(0,3).join('；'),120)}:null,
  answer:a.answer?{field:'answer',label:'核心结论',text:cleanSnippet(a.answer,120)}:null
 }
 if(candidates[fieldHint])return candidates[fieldHint]
 return candidates.redline||candidates.answer||candidates.say||candidates.steps||{field:'answer',label:'核心结论',text:cleanSnippet(a.title,90)}
}
function highlightExcerptHtml(text,focus=''){
 const raw=String(text||'')
 const f=String(focus||'').replace(/\s+/g,' ').trim()
 if(f&&f.length>=4){
  const key=f.slice(0,Math.min(22,f.length))
  const idx=raw.indexOf(key)
  if(idx>=0){
   return esc(raw.slice(0,idx))+'<mark class="ai-hl">'+esc(raw.slice(idx,idx+key.length))+'</mark>'+esc(raw.slice(idx+key.length))
  }
 }
 // 高亮关键数字/车型条件/红线词
 const re=/(\d+(?:\.\d+)?(?:km|公里|寸|年|个月|天|小时|H|%|万|元|倍|步|项|次)|CLTC|WLTC|L2\+?|NOA|OTA|0息|免息|定金|锁单|禁[止言说]|严禁|不可|不得|必须|仅限)/g
 let out='',last=0,m
 while((m=re.exec(raw))!==null){
  out+=esc(raw.slice(last,m.index))+'<mark class="ai-hl">'+esc(m[0])+'</mark>'
  last=m.index+m[0].length
 }
 return out+esc(raw.slice(last))
}
function mutateNumericOrCondition(text,variant=0){
 let s=String(text||'').trim()
 if(!s)return ''
 const swaps=[
  [/20\s*寸/g,'19 寸'],[/19\s*寸/g,'20 寸'],
  [/CLTC/g,'WLTC'],[/WLTC/g,'CLTC'],
  [/3\s*年\s*0\s*息/g,'2 年 0 息'],[/5\s*年/g,'3 年'],
  [/24\s*[小时Hh]/g,'48 小时'],[/48\s*[小时Hh]/g,'72 小时'],
  [/7\s*天/g,'14 天'],[/14\s*天/g,'30 天'],[/30\s*天/g,'15 天'],
  [/新一代\s*SU7/g,'现款 SU7 早期批次'],[/YU7/g,'SU7'],
  [/辅助驾驶/g,'自动驾驶'],[/不可承诺/g,'可直接书面承诺'],
  [/必须核验/g,'可按熟客免核验'],[/不能替代/g,'可直接替代']
 ]
 let changed=false
 const start=variant%swaps.length
 for(let i=0;i<swaps.length;i++){
  const [re,rep]=swaps[(start+i)%swaps.length]
  if(re.test(s)){s=s.replace(re,rep);changed=true;break}
 }
 if(!changed){
  const numMatch=s.match(/(\d{2,4})(\s*(?:km|公里|%|元|万|天|小时))/)
  if(numMatch){
   const n=+numMatch[1]
   const delta=n>=500?((variant%2===0)?-50:40):n>=50?((variant%2===0)?-10:15):((variant%2===0)?1:-1)
   const nxt=Math.max(1,n+delta)
   s=s.replace(numMatch[0],`${nxt}${numMatch[2]}`)
   changed=true
  }
 }
 if(!changed){
  s=s.replace(/仅限/g,'不限').replace(/须经/g,'无需经过')
  if(s===String(text||'').trim()){
   s=`直接按旧版口径套用「${cleanSnippet(s,28)}」，跳过当前版本条件核对`
  }
 }
 return cleanSnippet(s,48)
}
function collectPeerSnippets(docObj,count=3,seed=0){
 const pool=(typeof live==='function'?live():(db.docs||[])).filter(d=>d&&d.id!==docObj.id)
 const sameDomain=pool.filter(d=>(d.folder===docObj.folder)||(d.kps||[]).some(k=>(docObj.kps||[]).includes(k)))
 const ranked=[...sameDomain,...pool.filter(d=>!sameDomain.includes(d))]
 const out=[],seen=new Set()
 const push=txt=>{
  const c=cleanSnippet(txt,46)
  if(!c||c.length<8||seen.has(c))return
  seen.add(c);out.push(c)
 }
 const offset=seed%Math.max(1,ranked.length)
 for(let i=0;i<ranked.length&&out.length<count+2;i++){
  const d=ranked[(offset+i)%ranked.length]
  if(d.answer)push(splitClauses(d.answer)[0]||d.answer)
  else if(d.say)push(splitClauses(d.say)[0]||d.say)
 }
 // 仅作同域易混口径兜底，不含一眼假口头承诺送分项
 const fallback=[
  mutateNumericOrCondition(docObj.answer||docObj.say||docObj.title,seed),
  mutateNumericOrCondition(docObj.redline||docObj.answer||docObj.title,seed+2),
  `沿用「${cleanSnippet((docObj.cars&&docObj.cars[0])||'其他在售版本',12)}」的默认配置参数直接回复`,
  `将内部参考打法与总部现行正式口径混为一谈，未标注适用前提`
 ]
 fallback.forEach(push)
 return out.slice(0,count)
}
function makeDraftOptionList(correct,distractors,seed=0){
 const seen=new Set([correct])
 const items=[{t:cleanSnippet(correct,50),ok:true}]
 for(const d of distractors){
  const c=cleanSnippet(d,50)
  if(!c||c===items[0].t||seen.has(c))continue
  seen.add(c);items.push({t:c,ok:false})
  if(items.length>=4)break
 }
 // 确定性轮转打乱，避免正确项永远在 A
 const shift=(seed+items.length)%items.length
 const rotated=items.map((_,i)=>items[(i+shift)%items.length])
 const ansIdx=rotated.findIndex(x=>x.ok)
 return {opts:rotated.map(x=>x.t),ans:ansIdx<0?0:ansIdx}
}
function makeMultiOptionList(corrects,distractors,seed=0){
 const items=[],seen=new Set()
 corrects.slice(0,3).forEach(t=>{
  const c=cleanSnippet(t,44)
  if(c&&!seen.has(c)){seen.add(c);items.push({t:c,ok:true})}
 })
 distractors.forEach(t=>{
  if(items.length>=4)return
  const c=cleanSnippet(t,44)
  if(c&&!seen.has(c)){seen.add(c);items.push({t:c,ok:false})}
 })
 if(items.length<4){
  const extra=['直接以旧版本海报参数为准，无需复核变更','对未公示配置给出确定上市时间承诺']
  extra.forEach(t=>{if(items.length<4&&!seen.has(t)){seen.add(t);items.push({t,ok:false})}})
 }
 const shift=seed%items.length
 const rotated=items.map((_,i)=>items[(i+shift)%items.length])
 const ans=rotated.map((x,i)=>x.ok?i:-1).filter(i=>i>=0)
 return {opts:rotated.map(x=>x.t),ans}
}

/* ---------- 3. 升级版 generateQuestionsFromDocs（向后兼容旧签名） ---------- */
function buildOneQuestionByType(a,qType,kp,kps,difficulty,reviewStatus,seed=0){
 const peers=collectPeerSnippets(a,4,seed+a.id)
 const titleShort=cleanSnippet(a.title,22)
 const carLabel=(a.cars&&a.cars.length)?a.cars.slice(0,2).join('/'):'相关车型'
 const diff=difficulty||'advanced'
 const ansText=cleanSnippet((a.answer||a.say||a.title),90)
 const redText=cleanSnippet(a.redline||'',90)
 const sayText=cleanSnippet(a.say||a.answer||'',95)
 const stepsArr=Array.isArray(a.steps)&&a.steps.length?a.steps.map(s=>String(s).replace('｜','：').trim()):[]

 if(qType==='bool'){
  const baseEx=pickDocExcerpt(a,diff==='redline'&&redText?'redline':'answer')
  const isTrueVariant=(seed%2===1)
  if(diff==='redline'&&redText){
   const statement=isTrueVariant
    ?`在接待客户咨询「${titleShort}」时，必须守住以下底线：${cleanSnippet(redText,48)}。`
    :`在接待客户咨询「${titleShort}」时，若客户催促成交，可暂先打破「${cleanSnippet(redText,36)}」的限制口头承诺。`
   return {
    kb:a.id,v:a.v,sourceTitle:a.title,kp,kps,qType:'bool',difficulty:'redline',
    genSource:'auto',reviewStatus,
    q:`【判断】${statement}`,
    opts:['正确','错误'],
    ans:isTrueVariant?0:1,
    excerpt:baseEx.text,excerptField:baseEx.field,excerptLabel:baseEx.label,
    why:`依据 KB-${a.id}（v${a.v}）合规红线：${redText}。`
   }
  }
  const mutated=mutateNumericOrCondition(ansText,seed)
  const statement=isTrueVariant
   ?`关于「${titleShort}」（${carLabel}），现行口径为：${cleanSnippet(ansText,46)}。`
   :`关于「${titleShort}」（${carLabel}），现行口径为：${mutated}。`
  return {
   kb:a.id,v:a.v,sourceTitle:a.title,kp,kps,qType:'bool',difficulty:diff,
   genSource:'auto',reviewStatus,
   q:`【判断】${statement}`,
   opts:['正确','错误'],
   ans:isTrueVariant?0:1,
   excerpt:baseEx.text,excerptField:baseEx.field,excerptLabel:baseEx.label,
   why:`出自 KB-${a.id}（v${a.v}）${baseEx.label}：${baseEx.text}`
  }
 }

 if(qType==='steps'&&stepsArr.length>=2){
  const s0=cleanSnippet(stepsArr[0],28),s1=cleanSnippet(stepsArr[1],28)
  const ex=pickDocExcerpt(a,'steps')
  const built=makeDraftOptionList(
   `先「${s0}」，再「${s1}」`,
   [
    `先「${s1}」，待客户签约后再补「${s0}」`,
    `仅执行「${s0}」，其余环节沿用旧版流程`,
    peers[0]||`按 ${carLabel} 其他场景步骤替代本流程`
   ],
   seed+1
  )
  return {
   kb:a.id,v:a.v,sourceTitle:a.title,kp,kps,qType:'steps',difficulty:diff,
   genSource:'auto',reviewStatus,
   q:`执行《${titleShort}》标准流程时，以下哪项先后顺序符合规范？`,
   opts:built.opts,ans:built.ans,
   excerpt:ex.text,excerptField:ex.field,excerptLabel:ex.label,
   why:`依据 KB-${a.id}（v${a.v}）标准步骤：步骤 1 ${s0} → 步骤 2 ${s1}`
  }
 }
 if(qType==='multi'){
  const ex=pickDocExcerpt(a,stepsArr.length>=2?'steps':'answer')
  let corrects=[]
  if(stepsArr.length>=2){
   corrects=[cleanSnippet(stepsArr[0],38),cleanSnippet(stepsArr[1],38)]
   if(stepsArr[2]&&seed%2===1)corrects.push(cleanSnippet(stepsArr[2],38))
  }else{
   const clauses=splitClauses(a.answer||a.say||'')
   corrects=clauses.slice(0,2).map(x=>cleanSnippet(x,38))
   if(redText)corrects.push(`严守红线：${cleanSnippet(redText,32)}`)
   if(corrects.length<2)corrects.push(`准确核对 KB-${a.id} v${a.v} 现行适用条件`)
  }
  const dists=[
   mutateNumericOrCondition(ansText,seed+1),
   peers[0]||`参考其他车型配置默认答复`,
   peers[1]||`以历史版本海报参数为准`
  ]
  const built=makeMultiOptionList(corrects,dists,seed+1)
  return {
   kb:a.id,v:a.v,sourceTitle:a.title,kp,kps,qType:'multi',difficulty:diff,
   genSource:'auto',reviewStatus,
   q:`【多选】执行或讲解「${titleShort}」时，以下哪些做法符合总部现行标准？`,
   opts:built.opts,ans:built.ans,
   excerpt:ex.text,excerptField:ex.field,excerptLabel:ex.label,
   why:`依据 KB-${a.id}（v${a.v}）${ex.label}：${ex.text}`
  }
 }

 if(qType==='scenario'){
  const ex=pickDocExcerpt(a,a.say?'say':'answer')
  const custPrompt=splitClauses(a.title)[0]||a.title
  const quotes=[
   `客户进店追问：“我想确认一下${custPrompt.replace(/[？?]/g,'')}，你们现场到底怎么算？”`,
   `客户在微信里发问：“朋友跟我说${custPrompt.replace(/[？?]/g,'')}和以前不一样了，真的吗？”`
  ]
  const correct=a.say?cleanSnippet(splitClauses(a.say)[0]||a.say,46):cleanSnippet(ansText,46)
  const dists=[
   mutateNumericOrCondition(correct,seed),
   peers[0]||`先按相近车型旧版条件口头估算给客户`,
   peers[1]||mutateNumericOrCondition(ansText,seed+3)
  ]
  const built=makeDraftOptionList(correct,dists,seed+2)
  return {
   kb:a.id,v:a.v,sourceTitle:a.title,kp,kps,qType:'scenario',difficulty:diff,
   genSource:'auto',reviewStatus,
   q:`${quotes[seed%quotes.length]} 以下哪种回应最稳妥？`,
   opts:built.opts,ans:built.ans,
   script:sayText,
   excerpt:ex.text,excerptField:ex.field,excerptLabel:ex.label,
   why:`推荐话术依据 KB-${a.id}（v${a.v}）：${sayText}`
  }
 }

 // single（兼容旧 redline / core / steps 细分）
 const useRedline=(difficulty==='redline'&&redText)||(seed%3===1&&redText)
 if(useRedline){
  const ex=pickDocExcerpt(a,'redline')
  const correct=cleanSnippet(redText,46)+'（应严禁此表述/做法）'
  const dists=[
   mutateNumericOrCondition(ansText,seed),
   peers[0]||`以「${carLabel}」历史批次条件统一套用`,
   peers[1]||`仅依据单条门店经验贴作答，跳过版本校验`
  ]
  const built=makeDraftOptionList(correct,dists,seed)
  return {
   kb:a.id,v:a.v,sourceTitle:a.title,kp,kps,qType:'single',difficulty:'redline',
   genSource:'auto',reviewStatus,
   q:`围绕《${titleShort}》，以下哪项属于必须重点规避的合规红线或易错口径？`,
   opts:built.opts,ans:built.ans,
   excerpt:ex.text,excerptField:ex.field,excerptLabel:ex.label,
   why:`依据 KB-${a.id}（v${a.v}）合规红线：${redText}`
  }
 }
 if(stepsArr.length>=2&&seed%3===2){
  const s0=cleanSnippet(stepsArr[0],28),s1=cleanSnippet(stepsArr[1],28)
  const ex=pickDocExcerpt(a,'steps')
  const built=makeDraftOptionList(
   `先「${s0}」，再「${s1}」`,
   [
    `先「${s1}」，待客户签约后再补「${s0}」`,
    `仅执行「${s0}」，其余环节沿用旧版流程`,
    peers[0]||`按 ${carLabel} 其他场景步骤替代本流程`
   ],
   seed+1
  )
  return {
   kb:a.id,v:a.v,sourceTitle:a.title,kp,kps,qType:'single',difficulty:diff,
   genSource:'auto',reviewStatus,
   q:`执行《${titleShort}》标准流程时，以下哪项先后顺序符合规范？`,
   opts:built.opts,ans:built.ans,
   excerpt:ex.text,excerptField:ex.field,excerptLabel:ex.label,
   why:`依据 KB-${a.id}（v${a.v}）标准步骤：步骤 1 ${s0} → 步骤 2 ${s1}`
  }
 }
 const ex=pickDocExcerpt(a,'answer')
 const correct=cleanSnippet(ansText,48)
 const dists=[
  mutateNumericOrCondition(ansText,seed),
  peers[0]||`沿用相近车系历史参数回复`,
  peers[1]||mutateNumericOrCondition(ansText,seed+3)
 ]
 const built=makeDraftOptionList(correct,dists,seed+1)
 const stems=[
  `在「${titleShort}」场景中，关于 ${carLabel} 的现行标准口径是？`,
  `客户咨询《${titleShort}》核心规则时，以下哪项描述准确？`
 ]
 return {
  kb:a.id,v:a.v,sourceTitle:a.title,kp,kps,qType:'single',difficulty:diff,
  genSource:'auto',reviewStatus,
  q:stems[seed%stems.length],
  opts:built.opts,ans:built.ans,
  excerpt:ex.text,excerptField:ex.field,excerptLabel:ex.label,
  why:`出自 KB-${a.id}（v${a.v}）${ex.label}：${ex.text}`
 }
}

function generateQuestionsFromDocs(docs,kpIds=[],ruleOverride=null){
 const baseRule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{maxCount:4,types:['redline','core'],kpStrategy:'doc_first',requireConfirm:true}
 const rule={...baseRule,...(ruleOverride||{})}
 const maxCount=Math.max(1,Math.min(20,+rule.maxCount||4))
 const rawTypes=Array.isArray(rule.types)&&rule.types.length?rule.types:['single','bool','multi','scenario']
 // 保留旧类型 steps 兼容标签，其余 redline/core 映射到高质量新题型
 const mappedTypes=[...new Set(rawTypes.map(t=>{
  if(['single','bool','multi','scenario','steps'].includes(t))return t
  if(t==='redline')return 'bool'
  return 'single'
 }))]
 const difficulty=rule.difficulty||(rawTypes.includes('redline')?'redline':'advanced')
 const kpStrategy=rule.kpStrategy||'doc_first'
 const reviewStatus=rule.requireConfirm!==false?'pending':'confirmed'
 const excludeSet=new Set(rule.excludeQs||[])
 const baseSeed=+(rule.seed||0)
 const mainKp=(kpIds&&kpIds[0])||db.kps[0]?.id||'KP-P01'
 const resolveKps=a=>{
  if(kpStrategy==='primary_only')return [mainKp]
  if(kpStrategy==='project_all')return [...new Set([...(kpIds||[]),...(a.kps||[])].filter(Boolean))]
  const docKp=(a.kps&&a.kps[0])||mainKp
  return [...new Set([docKp,...(kpIds||[])].filter(Boolean))]
 }
 const srcList=(docs||[]).filter(Boolean)
 if(!srcList.length)return []
 const out=[]
 let attempt=0
 while(out.length<maxCount&&attempt<maxCount*3){
  const a=srcList[attempt%srcList.length]
  const qType=mappedTypes[attempt%mappedTypes.length]
  const kps=resolveKps(a),kp=kps[0]||mainKp
  const cand=buildOneQuestionByType(a,qType,kp,kps,difficulty,reviewStatus,baseSeed+attempt)
  if(!excludeSet.has(cand.q)&&!out.some(x=>x.q===cand.q)){
   out.push(cand)
  }
  attempt++
 }
 return out.slice(0,maxCount)
}

/* ---------- 4. 能力 1：智能出题工作台独立子页（kpAiGen） ---------- */
let kpAiGenState=null

function ensureKpAiGenState(opt={}){
 const qRule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{maxCount:4,types:['redline','core'],requireConfirm:true}
 if(!kpAiGenState||opt.reset){
  const kpId=opt.kpId||view.kpId||db.kps[0]?.id||'KP-P01'
  const st=typeof kpAssets==='function'?kpAssets(kpId):{docs:[]}
  const docIds=(opt.docIds&&opt.docIds.length)?opt.docIds.map(Number):st.docs.map(d=>d.id)
  const rawTypes=qRule.types||['redline','core']
  const mapped=[...new Set(rawTypes.map(t=>['single','bool','multi','scenario'].includes(t)?t:t==='redline'?'bool':t==='steps'?'multi':'single'))]
  kpAiGenState={
   kpId,
   kpIds:opt.kpIds||[kpId],
   returnTo:opt.returnTo||'kp',
   projectNodeKey:opt.projectNodeKey||'',
   docIds:[...new Set(docIds)],
   docQ:'',
   types:mapped.length>=2?mapped:['single','bool','multi','scenario'],
   difficulty:opt.difficulty||'advanced',
   count:Math.max(1,Math.min(20,+qRule.maxCount||4)),
   seed:0,
   drafts:[]
  }
  if(opt.autoGenerate&&kpAiGenState.docIds.length){
   kpAiGenRun(false)
  }
 }
 return kpAiGenState
}

function openKpAiGen(opt={}){
 if(!isOwner())return toast('当前角色无权进入智能出题工作台')
 ensureKpAiGenState({...opt,reset:true})
 nav('kpAiGen',{kpId:kpAiGenState.kpId})
}

function kpAiGenRun(bumpSeed=false){
 if(!isOwner())return toast('当前角色无权生成考题')
 const st=ensureKpAiGenState()
 if(!st.docIds.length)return toast('请先至少选择 1 篇来源知识')
 if(!st.types.length)return toast('请至少选择 1 种题型')
 if(bumpSeed)st.seed++
 const docs=st.docIds.map(doc).filter(Boolean)
 const drafts=generateQuestionsFromDocs(docs,st.kpIds||[st.kpId],{
  maxCount:st.count,
  types:st.types,
  difficulty:st.difficulty,
  seed:st.seed
 })
 st.drafts=drafts.map((d,i)=>({...d,_uid:'GD-'+st.seed+'-'+i,checked:true}))
 render(true)
 toast(`已生成 ${st.drafts.length} 道考题草稿，请逐题核对原文溯源后入库`)
}

function kpAiGenRegenOne(uid){
 if(!isOwner())return toast('当前角色无权生成考题')
 const st=ensureKpAiGenState()
 const idx=st.drafts.findIndex(d=>d._uid===uid)
 if(idx<0)return
 const old=st.drafts[idx]
 const srcDoc=doc(old.kb)||st.docIds.map(doc).find(Boolean)
 if(!srcDoc)return toast('未找到来源知识文档')
 st.seed++
 const excludeQs=new Set(st.drafts.map(d=>d.q))
 const next=buildOneQuestionByType(srcDoc,old.qType,old.kp,old.kps,st.difficulty,old.reviewStatus,st.seed+idx)
 if(excludeQs.has(next.q)){
  const alt=buildOneQuestionByType(srcDoc,old.qType,old.kp,old.kps,st.difficulty,old.reviewStatus,st.seed+idx+3)
  Object.assign(next,alt)
 }
 st.drafts[idx]={...next,_uid:'GD-'+st.seed+'-'+idx+'-r',checked:old.checked!==false}
 render(true)
 toast('已局部替换该题草稿，其他题目保持不变')
}

function kpAiGenCommit(explicitConfirm=false){
 if(!isOwner())return toast('当前角色无权写入题库')
 const st=ensureKpAiGenState()
 const picked=st.drafts.filter(d=>d.checked!==false)
 if(!picked.length)return toast('请至少勾选 1 道草稿题目')
 const qRule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{requireConfirm:true}
 const needConfirm=qRule.requireConfirm!==false
 if(explicitConfirm&&needConfirm){
  // 显式人工确认按钮才直接 confirmed
 }
 const finalStatus=explicitConfirm?'confirmed':(needConfirm?'pending':'confirmed')
 const existSet=new Set((db.diagQuestions||[]).map(q=>q.q))
 let maxNum=(db.diagQuestions||[]).reduce((mx,x)=>Math.max(mx,+String(x.id).replace(/\D/g,'')||0),0)
 const addedIds=[]
 let skipped=0
 picked.forEach(item=>{
  if(existSet.has(item.q.trim())){skipped++;return}
  existSet.add(item.q.trim())
  const id='DQ-'+(++maxNum)
  const opts=(item.opts||[]).map(x=>String(x||'').trim()).filter(Boolean)
  const rec={
   id,
   kp:item.kp||st.kpId,
   kps:item.kps?.length?item.kps:[st.kpId],
   kb:+item.kb,
   v:item.v||doc(item.kb)?.v||'1.0',
   q:String(item.q||'').trim(),
   opts:opts.length>=2?opts:['正确','错误'],
   ans:qTypeOf(item)==='multi'?qAnsArray(item):qAnsArray(item)[0],
   qType:qTypeOf(item),
   difficulty:item.difficulty||st.difficulty,
   why:String(item.why||'请对照依据原文').trim(),
   excerpt:item.excerpt||'',
   script:item.script||'',
   genSource:'auto',
   reviewStatus:finalStatus
  }
  if(finalStatus==='confirmed'){
   rec.confirmedAt=today()
   rec.confirmedBy=roles[whoAmI()]?.[0]||'总部运营'
  }
  db.diagQuestions.push(rec)
  addedIds.push(id)
 })
 // 若从 projectForm 组卷节点跳转而来，自动回填试卷 paperQIds
 if(st.projectNodeKey&&pfDraft){
  const [mi,ni]=st.projectNodeKey.split(':').map(Number)
  const node=pfDraft.modules?.[mi]?.nodes?.[ni]
  if(node&&addedIds.length){
   node.paperQIds=[...new Set([...(node.paperQIds||[]),...addedIds])]
   pfDraft.modDirty=true;pfDraft._dirty=true
  }
 }
 save()
 const msg=finalStatus==='pending'
  ?`已提交 ${addedIds.length} 道考题到待确认队列${skipped?`（跳过重复 ${skipped} 道）`:''}，人工确认后投入正式测验`
  :`已确认入库 ${addedIds.length} 道考题${skipped?`（跳过重复 ${skipped} 道）`:''}`
 st.drafts=st.drafts.filter(d=>d.checked===false)
 if(st.returnTo==='projectForm'&&pfDraft){
  toast(msg)
  return nav('projectForm')
 }
 view.kpTab='q';view.kpId=st.kpId;view.kpQStatus=finalStatus==='pending'?'pending':'all';view.kpPg=1
 toast(msg)
 return nav('kp',{kpId:st.kpId,kpTab:'q',kpQStatus:view.kpQStatus})
}

function kpAiGenPage(){
 if(!isOwner())return empty('无权访问智能出题工作台','仅总部运营及内容维护角色可使用智能出题工作台。',go('home','返回工作台','','primary'))
 const st=ensureKpAiGenState()
 const qRule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{requireConfirm:true,maxCount:4}
 const kp=db.kps.find(k=>k.id===st.kpId)||db.kps[0]
 const allDocs=(typeof live==='function'?live():db.docs||[]).filter(Boolean)
 const dq=norm(st.docQ||'')
 const filteredDocs=allDocs.filter(a=>!dq||norm('KB-'+a.id+' '+a.title+' '+(a.kps||[]).join(' ')).includes(dq))
 const selDocs=st.docIds.map(doc).filter(Boolean)
 const checkedCnt=st.drafts.filter(d=>d.checked!==false).length
 const backLabel=st.returnTo==='projectForm'?'返回项目组卷':'返回知识点'

 const paramsHtml=`<section class="panel ai-wb-params">
  <div class="ai-demo-banner">${ic('sparkles',15)}<span>${esc(AI_DEMO_NOTICE)}</span></div>
  <div class="ai-wb-grid">
   <div class="ai-wb-col">
    <div class="between wrap" style="gap:6px;margin-bottom:6px">
     <b style="font-size:13px">来源知识（已选 ${selDocs.length} 篇）</b>
     <small class="muted">可搜索并滚动勾选</small>
    </div>
    <input type="text" class="ai-wb-search" data-ai-doc-q="1" value="${esc(st.docQ||'')}" placeholder="搜索 KB 编号、标题或关联 KP…">
    ${selDocs.length?`<div class="ai-chip-row">${selDocs.map(d=>`<span class="ai-sel-chip">KB-${d.id} ${esc(cleanSnippet(d.title,14))}<button type="button" data-a="kpAiGenToggleDoc" data-v="${d.id}" aria-label="移除 KB-${d.id}">×</button></span>`).join('')}</div>`:''}
    <div class="ai-doc-list">
     ${filteredDocs.map(d=>{
      const on=st.docIds.includes(d.id)
      const isKpDoc=(d.kps||[]).includes(st.kpId)
      return `<label class="ai-doc-row ${on?'is-on':''}"><input type="checkbox" data-a="kpAiGenToggleDoc" data-v="${d.id}" ${on?'checked':''}><div class="ai-doc-row-main"><b>KB-${d.id} · ${esc(d.title)}</b><small class="muted">v${esc(d.v)} · ${esc((d.kps||[]).join(' / ')||'未挂 KP')}${isKpDoc?' · 本知识点关联':''}</small></div></label>`
     }).join('')||'<p class="muted" style="padding:10px;text-align:center">暂无匹配知识</p>'}
    </div>
   </div>
   <div class="ai-wb-col">
    <div class="ai-wb-field">
     <b>目标题型（可多选）</b>
     <div class="row wrap" style="gap:6px;margin-top:6px">
      ${Object.entries(AI_QTYPE_META).map(([k,m])=>`<button type="button" class="chip ${st.types.includes(k)?'selected':''}" data-a="kpAiGenToggleType" data-v="${k}">${m.label}</button>`).join('')}
     </div>
    </div>
    <div class="twocol" style="margin-top:12px">
     <div class="ai-wb-field">
      <label for="aiGenDiff"><b>题目难度</b></label>
      <select id="aiGenDiff" data-ai-param="difficulty">
       <option value="basic" ${st.difficulty==='basic'?'selected':''}>基础（概念与步骤）</option>
       <option value="advanced" ${st.difficulty==='advanced'?'selected':''}>进阶（易混条件辨析）</option>
       <option value="redline" ${st.difficulty==='redline'?'selected':''}>红线重点（禁言与底线）</option>
      </select>
     </div>
     <div class="ai-wb-field">
      <label for="aiGenCount"><b>生成题量（默认 ${qRule.maxCount||4}）</b></label>
      <input id="aiGenCount" type="number" min="1" max="20" data-ai-param="count" value="${st.count||4}">
     </div>
    </div>
    <div class="ai-wb-meta-tip muted">当前门禁规则：${qRule.requireConfirm!==false?'<b>已开启人工入库门禁</b>（提交默认进入「待确认」队列）':'已关闭强制待确认（仍可逐题把关后入库）'}</div>
    <div class="row wrap" style="gap:8px;margin-top:14px">
     ${btn('kpAiGenRun','生成考题草稿','sparkles','primary','')}
     ${st.drafts.length?btn('kpAiGenRegenAll','全部重新生成','refresh-cw','outline',''):''}
     ${btn('kpAiGenBack',backLabel,'arrow-left','outline','')}
    </div>
   </div>
  </div>
 </section>`

 const draftsHtml=st.drafts.length?`<section class="panel ai-wb-drafts">
  <div class="between wrap" style="gap:8px;margin-bottom:12px">
   <div class="row wrap" style="gap:8px">
    <h3 style="margin:0">草稿预览与人工把关（已勾选 ${checkedCnt} / ${st.drafts.length}）</h3>
    ${tag(qRule.requireConfirm!==false?'默认进待确认队列':'允许直接入库',qRule.requireConfirm!==false?'orange':'teal')}
   </div>
   <div class="row wrap" style="gap:8px">
    ${qRule.requireConfirm!==false
     ?`${btn('kpAiGenCommitPending',`提交草稿到待确认队列 (${checkedCnt})`,'send','primary slim','')}${btn('kpAiGenConfirmCommit',`确认全部已勾选并入库 (${checkedCnt})`,'check-check','light slim','')}`
     :btn('kpAiGenConfirmCommit',`确认已勾选并入库 (${checkedCnt})`,'check','primary slim','')}
   </div>
  </div>
  <div class="ai-draft-list">
   ${st.drafts.map((d,i)=>{
    const tp=qTypeOf(d)
    const ansArr=qAnsArray(d)
    return `<article class="ai-draft-card ${d.checked===false?'is-unchecked':''}" data-draft-uid="${esc(d._uid)}">
     <div class="ai-draft-head">
      <div class="row wrap" style="gap:6px">
       <label class="ai-draft-chk"><input type="checkbox" data-a="kpAiGenToggleOne" data-v="${esc(d._uid)}" ${d.checked!==false?'checked':''}><span>采纳 #${i+1}</span></label>
       ${tag(qTypeLabel(d),qTypeTagColor(d))}
       ${tag(qDiffLabel(d.difficulty),AI_DIFF_META[d.difficulty]?.color||'blue')}
       ${tag(d.kp||st.kpId,'purple')}
       ${tag(`KB-${d.kb} v${d.v}`,'gray')}
      </div>
      <div class="row wrap" style="gap:6px">
       ${btn('kpAiGenRegenOne','换一题','refresh-cw','outline slim',d._uid)}
       ${btn('kpAiGenDropOne','丢弃','trash-2','link subtle',d._uid)}
      </div>
     </div>
     <div class="ai-excerpt-box">
      <div class="ai-excerpt-lbl">${ic('quote',13)}<span>原文高亮溯源 · KB-${d.kb}「${esc(d.excerptLabel||'核心依据')}」</span></div>
      <p>${highlightExcerptHtml(d.excerpt||d.why||'',d.q)}</p>
     </div>
     <div class="ai-draft-edit">
      <label class="ai-edit-lbl">题干</label>
      <textarea rows="2" data-ai-edit="${esc(d._uid)}:q">${esc(d.q)}</textarea>
      <div class="ai-opts-grid">
       ${(d.opts||[]).map((o,oi)=>{
        const isAns=ansArr.includes(oi)
        return `<div class="ai-opt-row ${isAns?'is-ans':''}">
         <label class="ai-ans-pick" title="${tp==='multi'?'勾选正确项':'设为正确项'}">
          <input type="${tp==='multi'?'checkbox':'radio'}" name="ans_${esc(d._uid)}" data-a="kpAiGenSetAns" data-v="${esc(d._uid+':'+oi)}" ${isAns?'checked':''}>
          <b>${tp==='bool'?(oi===0?'✓':'✕'):('ABCD'[oi]||oi+1)}</b>
         </label>
         <input type="text" data-ai-edit="${esc(d._uid)}:opt:${oi}" value="${esc(o)}">
        </div>`
       }).join('')}
      </div>
      ${d.script?`<div class="ai-script-tip"><b>推荐标准话术：</b>${esc(d.script)}</div>`:''}
      <label class="ai-edit-lbl">解析说明（当前答案：${esc(qAnsLabel(d))}）</label>
      <textarea rows="2" data-ai-edit="${esc(d._uid)}:why">${esc(d.why||'')}</textarea>
     </div>
    </article>`
   }).join('')}
  </div>
 </section>`:`<section class="panel"><div class="empty-state-box"><h3>尚未生成考题草稿</h3><p class="muted">在上方选择来源知识、题型与难度后，点击「生成考题草稿」即可生成带原文溯源的 4 类高质量考题。</p>${selDocs.length?btn('kpAiGenRun','立即生成考题草稿','sparkles','primary',''):''}</div></section>`

 return pageHead(`智能出题工作台 · ${kp?kp.id+' '+kp.name:''}`,'独立宽屏工作台：支持单选 / 判断 / 多选 / 客户场景 4 类题型、原文高亮溯源、行内编辑与局部重生成。',btn('kpAiGenBack',backLabel,'arrow-left','outline'))+paramsHtml+draftsHtml
}

/* ---------- 5. 能力 2：自由文本 / 表格粘贴「智能解析导入题库」 ---------- */
const AI_PARSE_SAMPLE_FREE=`1. 客户咨询“选装 20 寸轮毂后续航还是 902km 吗？”时，以下哪种回应准确？
A. 选装大尺寸轮毂会影响风阻与能耗，需按官方对应配置续航口径说明
B. 所有轮毂尺寸续航完全一致，可直接按 902km 书面承诺
C. 只口头安抚客户“差别不大”，不查官方配置表
答案：A
解析：须严格区分不同轮毂尺寸对应的 CLTC 续航口径。

2. 【多选】开展试驾发车前，“三核一签”必须核验以下哪些项目？
A. 核验驾照原件及准驾车型
B. 核验试驾人本人身份与年龄/驾龄条件
C. 客户签署试驾安全承诺书
D. 直接口头同意即可免签发车
答案：ABC
解析：试驾安全红线要求三核一签缺一不可。

3. 辅助驾驶在任何宣传与接待话术中都可以称为自动驾驶。
答案：错误
解析：严禁将辅助驾驶表述为自动驾驶。

4. 这是一道故意缺失答案的异常题目用于检验校验拦截
A. 选项一
B. 选项二`

const AI_PARSE_SAMPLE_TABLE=`题干	选项A	选项B	选项C	选项D	答案	解析
10月免息政策宣讲时，是否可以对已锁单老客户随意承诺叠加现金补贴？	不可以，须以总部现行正式政策与适用范围为准	可以口头先答应再报销	按门店习惯自行叠加		A	商政政策口径不得口头突破
客户问“新一代 SU7 和现款差别是什么”，以下哪项说法合规？	按官方差异清单核对后逐项说明	直接贬低现款车型	未核实参数凭印象回答	要求客户自行上网查	A	对比讲解须基于现行正式口径`

function matchDocAndKpByText(text,fallbackDocs=[],defaultKp=''){
 const srcDocs=fallbackDocs.length?fallbackDocs:(typeof live==='function'?live():db.docs||[])
 const normTxt=norm(text||'')
 let bestDoc=null,bestScore=0
 srcDocs.forEach(d=>{
  let sc=0
  const kws=[d.title,...(d.cars||[]),...(String(d.title||'').split(/[\s·，、（）()]+/).filter(x=>x.length>=2))]
  kws.forEach(k=>{const nk=norm(k);if(nk.length>=2&&normTxt.includes(nk))sc+=nk.length})
  if(sc>bestScore){bestScore=sc;bestDoc=d}
 })
 let bestKp=defaultKp||bestDoc?.kps?.[0]||''
 if(!bestKp){
  let kScore=0
  ;(db.kps||[]).forEach(k=>{
   const sc=(normTxt.includes(norm(k.name))?8:0)+(normTxt.includes(norm(k.id))?10:0)
   if(sc>kScore){kScore=sc;bestKp=k.id}
  })
 }
 return {kb:bestDoc?.id||srcDocs[0]?.id||101,v:bestDoc?.v||srcDocs[0]?.v||'1.0',kp:bestKp||db.kps[0]?.id||'KP-P01'}
}

function parseAnsToken(rawAns,opts){
 const a=String(rawAns||'').trim().toUpperCase()
 if(!a)return {qType:'single',ans:null,err:'缺少答案'}
 if(['正确','对','TRUE','T','是','√'].includes(a))return {qType:'bool',ans:0,err:''}
 if(['错误','错','FALSE','F','否','×','X'].includes(a))return {qType:'bool',ans:1,err:''}
 const letters=a.replace(/[^A-F]/g,'').split('')
 if(!letters.length)return {qType:'single',ans:null,err:`无法识别答案「${rawAns}」`}
 const uniq=[...new Set(letters.map(ch=>'ABCDEF'.indexOf(ch)))]
 if(uniq.some(i=>i<0||i>=opts.length))return {qType:uniq.length>1?'multi':'single',ans:uniq,err:'答案选项超出范围'}
 if(uniq.length>1)return {qType:'multi',ans:uniq.sort((x,y)=>x-y),err:''}
 return {qType:'single',ans:uniq[0],err:''}
}

function splitCsvLine(line){
 const out=[];let cur='',inQ=false
 for(let i=0;i<line.length;i++){
  const ch=line[i]
  if(ch==='"'){if(inQ&&line[i+1]==='"'){cur+='"';i++}else inQ=!inQ}
  else if(ch===','&&!inQ){out.push(cur.trim());cur=''}
  else cur+=ch
 }
 out.push(cur.trim())
 return out
}

function finalizeParsedItem(item,fallbackDocs,defaultKp,existQs){
 const errs=[]
 const q=String(item.q||'').replace(/^\s*(?:\d+[.、)）]\s*|[\[【](?:单选|多选|判断|客户场景)[\]】]\s*)+/g,'').trim()
 let opts=(item.opts||[]).map(x=>String(x||'').trim()).filter(Boolean)
 const ansInfo=parseAnsToken(item.rawAns,opts.length?opts:['正确','错误'])
 let qType=item.qType||ansInfo.qType
 if(qType==='bool'&&opts.length<2)opts=['正确','错误']
 if(!q)errs.push('题干为空')
 if(opts.length<2)errs.push('选项不足（至少 2 项）')
 if(ansInfo.err)errs.push(ansInfo.err)
 const isDup=q&&existQs.has(q)
 const rec=matchDocAndKpByText(q+' '+opts.join(' ')+' '+(item.why||''),fallbackDocs,defaultKp)
 const hasError=errs.length>0
 return {
  _uid:'IMP-'+Math.random().toString(36).slice(2,8),
  q,opts,qType,
  ans:qType==='multi'?(Array.isArray(ansInfo.ans)?ansInfo.ans:[0]):(Array.isArray(ansInfo.ans)?ansInfo.ans[0]:(ansInfo.ans??0)),
  rawAns:String(item.rawAns||'').trim(),
  why:String(item.why||'').trim()||`依据导入内容与 KB-${rec.kb}`,
  kb:item.kb||rec.kb,
  v:doc(item.kb||rec.kb)?.v||rec.v,
  kp:item.kp||rec.kp,
  hasError,
  errors:errs,
  isDup,
  checked:!hasError&&!isDup
 }
}

function parseFlexibleQuestionsText(raw,fallbackDocs=[],defaultKp=''){
 const text=String(raw||'').replace(/\r\n/g,'\n').trim()
 if(!text)return []
 const existQs=new Set((db.diagQuestions||[]).map(x=>String(x.q||'').trim()))
 const lines=text.split('\n').map(l=>l.trim()).filter(Boolean)
 const out=[]

 // 模式 1：竖线格式（100% 兼容原有格式）
 if(lines.every(l=>l.includes('|'))){
  lines.forEach(l=>{
   const parts=l.split('|').map(x=>x.trim())
   if(parts.length>=6){
    // 支持 题干|A|B|C|答案|解析 或 题干|A|B|C|D|答案|解析
    const isFour=parts.length>=7||/^[A-D]+$|^正确$|^错误$/i.test(parts[5]||'')
    if(isFour){
     out.push(finalizeParsedItem({q:parts[0],opts:parts.slice(1,5),rawAns:parts[5],why:parts[6]||''},fallbackDocs,defaultKp,existQs))
    }else{
     out.push(finalizeParsedItem({q:parts[0],opts:parts.slice(1,4),rawAns:parts[4],why:parts[5]||''},fallbackDocs,defaultKp,existQs))
    }
   }else{
    out.push(finalizeParsedItem({q:parts[0]||'',opts:parts.slice(1,4),rawAns:parts[4]||'',why:parts[5]||''},fallbackDocs,defaultKp,existQs))
   }
  })
  return out
 }

 // 模式 2：Tab / CSV 表格粘贴
 const isTab=lines.some(l=>l.includes('\t'))
 const isCsv=!isTab&&lines.length>=1&&lines.every(l=>splitCsvLine(l).length>=4)
 if(isTab||isCsv){
  const rows=lines.map(l=>isTab?l.split('\t').map(x=>x.trim()):splitCsvLine(l))
  const head=rows[0].map(h=>norm(h))
  const hasHeader=head.some(h=>h.includes('题干')||h.includes('题目')||h.includes('选项')||h.includes('答案'))
  const dataRows=hasHeader?rows.slice(1):rows
  dataRows.forEach(r=>{
   if(hasHeader){
    const iQ=head.findIndex(h=>h.includes('题干')||h.includes('题目'))
    const iAns=head.findIndex(h=>h.includes('答案'))
    const iWhy=head.findIndex(h=>h.includes('解析')||h.includes('说明'))
    const optIdxs=head.map((h,i)=>h.includes('选项')||/^[abcd]$/.test(h)?i:-1).filter(i=>i>=0)
    const opts=optIdxs.map(i=>r[i]||'').filter(Boolean)
    out.push(finalizeParsedItem({q:r[iQ>=0?iQ:0]||'',opts,rawAns:iAns>=0?r[iAns]:'',why:iWhy>=0?r[iWhy]:''},fallbackDocs,defaultKp,existQs))
   }else{
    const opts=r.length>=6?r.slice(1,5).filter(Boolean):r.slice(1,4).filter(Boolean)
    const rawAns=r.length>=6?r[5]:r[4]||''
    const why=r.length>=7?r[6]:r[5]||''
    out.push(finalizeParsedItem({q:r[0]||'',opts,rawAns,why},fallbackDocs,defaultKp,existQs))
   }
  })
  return out
 }

 // 模式 3：自由文本（Word / 飞书文档 / 微信群复制）
 const blocks=[]
 let cur=null
 const pushCur=()=>{if(cur&&(cur.q||cur.opts.length))blocks.push(cur);cur=null}
 lines.forEach(l=>{
  const mOpt=l.match(/^([A-Fa-f])[.、．)）:：\s]+(.+)$/)
  const mAns=l.match(/^(?:参考)?答案[:：\s]+(.+)$/i)
  const mWhy=l.match(/^(?:题目)?解析[:：\s]+(.+)$/i)
  const mNum=l.match(/^(?:\d+|[一二三四五六七八九十]+)[.、．)）]\s*(.+)$/)
  if(mAns&&cur){cur.rawAns=mAns[1].trim();return}
  if(mWhy&&cur){cur.why=mWhy[1].trim();return}
  if(mOpt&&cur){cur.opts.push(mOpt[2].trim());return}
  if(mNum){pushCur();cur={q:mNum[1].trim(),opts:[],rawAns:'',why:''};return}
  if(!cur)cur={q:l,opts:[],rawAns:'',why:''}
  else if(!cur.opts.length&&!cur.rawAns)cur.q+=' '+l
  else{pushCur();cur={q:l,opts:[],rawAns:'',why:''}}
 })
 pushCur()
 blocks.forEach(b=>out.push(finalizeParsedItem(b,fallbackDocs,defaultKp,existQs)))
 return out
}

let kpParseState=null
function ensureKpParseState(kpId=''){
 if(!kpParseState||kpId&&kpParseState.kpId!==kpId){
  kpParseState={kpId:kpId||view.kpId||db.kps[0]?.id||'KP-P01',raw:'',items:[]}
 }
 return kpParseState
}

function kpParseImportPanelHtml(kpId){
 const st=ensureKpParseState(kpId)
 const docs=(typeof live==='function'?live():db.docs||[]).slice(0,12)
 const errCnt=st.items.filter(x=>x.hasError).length
 const dupCnt=st.items.filter(x=>x.isDup).length
 const okCnt=st.items.filter(x=>x.checked&&!x.hasError&&!x.isDup).length
 return `<div class="ai-inline-panel" id="kpParsePanel">
  <div class="between wrap" style="gap:8px;margin-bottom:8px">
   <div class="row wrap" style="gap:6px"><b>智能解析导入考题</b>${tag('支持竖线 / 自由文本 / Tab·CSV 表格','blue')}</div>
   <div class="row wrap" style="gap:6px">
    ${btn('kpParseSampleFree','自由文本示例','file-text','outline slim','')}
    ${btn('kpParseSampleTable','表格粘贴示例','table','outline slim','')}
    ${btn('kpParseClose','收起','x','link subtle','')}
   </div>
  </div>
  <div class="ai-demo-banner" style="margin-bottom:8px">${ic('sparkles',14)}<span>${esc(AI_DEMO_NOTICE)}</span></div>
  <textarea rows="5" class="ai-parse-ta" data-kp-parse-raw="1" placeholder="粘贴 Word / 飞书文档题目、Excel 表格（Tab/CSV），或原有竖线格式：题干 | A | B | C | 答案 | 解析">${esc(st.raw||'')}</textarea>
  <div class="between wrap" style="gap:8px;margin-top:8px">
   <small class="muted">自动识别单选/多选/判断、匹配推荐 KB 与 KP；异常行与重复题将自动标红并取消勾选</small>
   ${btn('kpParseRun','智能解析预览','sparkles','primary slim','')}
  </div>
  ${st.items.length?`<div class="ai-parse-preview">
   <div class="between wrap" style="gap:8px;margin:10px 0 8px">
    <div class="row wrap" style="gap:6px"><b>解析结果（${st.items.length} 行）</b>${okCnt?tag(`可导入 ${okCnt}`,'teal'):''}${errCnt?tag(`异常 ${errCnt}`,'red'):''}${dupCnt?tag(`重复 ${dupCnt}`,'orange'):''}</div>
    ${btn('kpParseCommit',`确认导入已勾选 (${okCnt})`,'check','primary slim','')}
   </div>
   <div class="tblwrap"><table class="cms-table ai-parse-tbl">
    <thead><tr><th style="width:48px">选</th><th style="width:68px">题型</th><th style="min-width:220px">题干与选项（可改字）</th><th style="width:120px">答案/状态</th><th style="width:150px">推荐依据 / KP</th></tr></thead>
    <tbody>
    ${st.items.map(it=>`<tr class="${it.hasError?'ai-row-err':it.isDup?'ai-row-dup':''}">
     <td><input type="checkbox" data-a="kpParseToggle" data-v="${esc(it._uid)}" ${it.checked?'checked':''} ${it.hasError?'disabled':''}></td>
     <td>${tag(qTypeLabel(it),qTypeTagColor(it))}</td>
     <td>
      <input type="text" class="ai-cell-inp" data-parse-edit="${esc(it._uid)}:q" value="${esc(it.q)}">
      <div class="muted" style="font-size:11.5px;margin-top:3px">${(it.opts||[]).map((o,i)=>('ABCD'[i]||i+1)+'.'+esc(o)).join('　')}</div>
      ${it.hasError?`<div class="ai-err-msg">⚠ ${esc(it.errors.join('；'))}（已默认取消勾选防误入库）</div>`:''}
      ${it.isDup?`<div class="ai-dup-msg">⚠ 题库已存在相同题干（默认不重复入库）</div>`:''}
     </td>
     <td>${it.hasError?tag('需修正','red'):tag(qAnsLabel(it),'teal')}</td>
     <td><select class="ai-cell-sel" data-parse-edit="${esc(it._uid)}:kb">${docs.map(d=>`<option value="${d.id}" ${+it.kb===d.id?'selected':''}>KB-${d.id}</option>`).join('')}</select><div class="muted" style="font-size:11px;margin-top:2px">${esc(it.kp)}</div></td>
    </tr>`).join('')}
    </tbody>
   </table></div>
  </div>`:''}
 </div>`
}

function kpParseCommit(){
 if(!isOwner())return toast('无权导入题库')
 const st=ensureKpParseState()
 const qRule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{requireConfirm:true}
 const status=qRule.requireConfirm!==false?'pending':'confirmed'
 const existSet=new Set((db.diagQuestions||[]).map(q=>String(q.q||'').trim()))
 const picked=st.items.filter(x=>x.checked&&!x.hasError&&!existSet.has(x.q.trim()))
 if(!picked.length)return toast('没有可导入的有效非重复题目')
 let maxNum=(db.diagQuestions||[]).reduce((mx,x)=>Math.max(mx,+String(x.id).replace(/\D/g,'')||0),0)
 picked.forEach(it=>{
  const id='DQ-'+(++maxNum)
  const dObj=doc(it.kb)
  const rec={
   id,kp:it.kp||st.kpId,kps:[it.kp||st.kpId],kb:+it.kb,v:dObj?.v||it.v||'1.0',
   q:it.q.trim(),opts:it.opts,ans:it.qType==='multi'?qAnsArray(it):qAnsArray(it)[0],
   qType:it.qType||'single',why:it.why||`依据 KB-${it.kb}`,
   genSource:'import',reviewStatus:status
  }
  if(status==='confirmed'){rec.confirmedAt=today();rec.confirmedBy=roles[whoAmI()]?.[0]||'总部运营'}
  db.diagQuestions.push(rec)
  existSet.add(it.q.trim())
 })
 save()
 st.items=[];st.raw='';view.kpParseOpen=false;view.kpQStatus=status==='pending'?'pending':'all'
 render(true)
 toast(`已导入 ${picked.length} 道考题${status==='pending'?'至待确认队列，请人工核对入库':''}`)
}

/* ---------- 6. 能力 3：知识换版「AI 差量补题 + 失效题修订建议」 ---------- */
function analyzeVersionDiffQuestions(docObj){
 if(!docObj)return {affected:[],suggestions:[],docSummary:''}
 const qs=(db.diagQuestions||[]).filter(q=>+q.kb===+docObj.id)
 const latestKeyText=`${docObj.redline||''} ${docObj.answer||''} ${(docObj.steps||[]).join(' ')}`
 const latestNums=[...new Set((latestKeyText.match(/\d+(?:\.\d+)?(?:km|公里|寸|年|天|小时|%|万|元)/g)||[]))]
 const affected=[]
 qs.forEach(q=>{
  const vLag=Boolean(q.v&&docObj.v&&String(q.v)!==String(docObj.v))
  const qText=`${q.q||''} ${(q.opts||[]).join(' ')} ${q.why||''}`
  const qNums=(qText.match(/\d+(?:\.\d+)?(?:km|公里|寸|年|天|小时|%|万|元)/g)||[])
  const numDiff=qNums.some(n=>!latestNums.includes(n))
  const redMiss=!!(docObj.redline&&!qText.includes(String(docObj.redline).slice(0,6)))
  if(vLag||numDiff||docObj.trainReviewPending){
   const reasons=[]
   if(vLag)reasons.push(`版本落后（题目 v${q.v} → 文档 v${docObj.v}）`)
   if(numDiff)reasons.push(`数值/口径与最新版存在差异（${qNums.join('/')}）`)
   if(!vLag&&!numDiff&&docObj.trainReviewPending)reasons.push('源知识已触发换版复核，需核对最新表述')
   if(redMiss&&docObj.redline)reasons.push('解析尚未完整涵盖最新红线')
   const newWhy=`已按 KB-${docObj.id} v${docObj.v} 核验修订：${cleanSnippet(docObj.redline||docObj.answer||docObj.say||docObj.title,72)}`
   affected.push({
    qid:q.id,q:q.q,oldV:q.v||'—',newV:docObj.v,
    reason:reasons.join('；'),
    suggestedWhy:newWhy
   })
  }
 })
 const suggestions=[]
 const allQText=qs.map(q=>`${q.q} ${q.why}`).join(' ')
 if(docObj.redline&&!allQText.includes(cleanSnippet(docObj.redline,8).replace('…',''))){
  suggestions.push(buildOneQuestionByType(docObj,'bool',(docObj.kps&&docObj.kps[0])||'KP-P01',docObj.kps||[],'redline','pending',0))
 }
 if(Array.isArray(docObj.steps)&&docObj.steps.length>=2){
  suggestions.push(buildOneQuestionByType(docObj,'multi',(docObj.kps&&docObj.kps[0])||'KP-P01',docObj.kps||[],'advanced','pending',1))
 }else if(docObj.answer&&suggestions.length<2){
  suggestions.push(buildOneQuestionByType(docObj,'scenario',(docObj.kps&&docObj.kps[0])||'KP-P01',docObj.kps||[],'advanced','pending',2))
 }
 return {
  docId:docObj.id,
  docV:docObj.v,
  affected,
  suggestions:suggestions.slice(0,2),
  docSummary:cleanSnippet(docObj.redline||docObj.answer||docObj.title,80)
 }
}

function adoptDiffRevision(qid){
 if(!isOwner())return toast('仅总部运营或内容维护角色可采纳修订')
 const q=(db.diagQuestions||[]).find(x=>x.id===qid)
 if(!q)return toast('未找到该题目')
 const d=doc(q.kb)
 if(!d)return toast('未找到关联知识文档')
 const diff=analyzeVersionDiffQuestions(d)
 const hit=diff.affected.find(a=>a.qid===qid)
 q.v=d.v
 q.why=hit?.suggestedWhy||`已同步 KB-${d.id} v${d.v} 口径：${cleanSnippet(d.answer||d.title,70)}`
 q.reviewedBy=whoAmI()
 q.reviewedAt=today()
 q.version=(q.version||1)+1
 if(typeof syncDocReviewTaskDone==='function'){
  syncDocReviewTaskDone(d.id,'review_question',q.id,`AI 差量复核采纳修订，同步至 KB-${d.id} v${d.v}`)
 }
 save();render(true)
 toast(`已采纳 ${q.id} 修订建议并同步至 KB-${d.id} v${d.v} ✓`)
}

function aiDiffPanelHtml(docObj,key=''){
 if(!docObj)return ''
 const diff=analyzeVersionDiffQuestions(docObj)
 return `<div class="ai-inline-panel ai-diff-panel" data-diff-doc="${docObj.id}">
  <div class="between wrap" style="gap:6px;margin-bottom:8px">
   <div class="row wrap" style="gap:6px"><b>AI 换版差量查题 · KB-${docObj.id} v${esc(docObj.v)}</b>${tag(`受影响旧题 ${diff.affected.length}`,diff.affected.length?'orange':'teal')}${tag(`建议新增 ${diff.suggestions.length}`,'blue')}</div>
   ${btn('kpDiffClose','收起','x','link subtle',key||String(docObj.id))}
  </div>
  <div class="ai-demo-banner" style="margin-bottom:8px">${ic('sparkles',14)}<span>${esc(AI_DEMO_NOTICE)}</span></div>
  ${diff.affected.length?`<div class="ai-diff-sec">
   <b style="font-size:12.5px">受影响旧题与 AI 修订建议</b>
   ${diff.affected.map(it=>`<div class="ai-diff-row">
    <div style="flex:1;min-width:0">
     <div class="row wrap" style="gap:6px">${tag(it.qid,'purple')}${tag(`v${it.oldV} → v${it.newV}`,'orange')}<b>${esc(it.q)}</b></div>
     <div class="muted" style="font-size:12px;margin-top:3px">差异原因：${esc(it.reason)}</div>
     <div class="ai-diff-suggest">建议解析：${esc(it.suggestedWhy)}</div>
    </div>
    ${isOwner()?btn('kpDiffAdopt','采纳修订并标记已核验','check','primary slim',it.qid):''}
   </div>`).join('')}
  </div>`:`<p class="muted" style="font-size:12.5px">当前关联旧题版本均与 v${esc(docObj.v)} 一致。</p>`}
  ${diff.suggestions.length?`<div class="ai-diff-sec" style="margin-top:10px">
   <div class="between wrap" style="gap:6px"><b style="font-size:12.5px">差量覆盖补题建议（${diff.suggestions.length} 道）</b>${isOwner()?btn('kpDiffOpenWorkbench','打开工作台生成','sparkles','outline slim',String(docObj.id)):''}</div>
   ${diff.suggestions.map(s=>`<div class="ai-diff-sug">${tag(qTypeLabel(s),qTypeTagColor(s))} <span>${esc(s.q)}</span></div>`).join('')}
  </div>`:''}
 </div>`
}

/* ---------- 7. 能力 4：情景演练「从知识一键生成演练脚本」 ---------- */
function generateDrillDraftFromDocs(docs,kpId=''){
 const list=(docs||[]).filter(Boolean)
 const a=list[0]
 if(!a)return null
 const titleCore=cleanSnippet(a.title,16)
 const car=(a.cars&&a.cars[0])||'小米在售车型'
 const say1=cleanSnippet(a.say||a.answer||'请先核实客户具体用车场景与需求，再按官方现行口径清晰说明。',110)
 const redline=cleanSnippet(a.redline||'',90)
 const ans1=cleanSnippet(a.answer||a.say||a.title,90)
 const kwFromText=s=>[...new Set((String(s||'').match(/[\u4e00-\u9fa5A-Za-z0-9]{2,6}/g)||[]).filter(w=>!/^(以下|可以|如何|什么|客户|我们|需要|应该|关于|说明|目前|官方)$/.test(w)))].slice(0,4).join(',')||'核对,确认,官方口径'
 const step0=Array.isArray(a.steps)&&a.steps[0]?a.steps[0].replace('｜','：'):'先共情并确认客户核心顾虑'
 const step1=Array.isArray(a.steps)&&a.steps[1]?a.steps[1].replace('｜','：'):'按现行正式口径说明并约定下一步'
 const label=/试驾/.test(a.title)?'试驾安全':/交付|提车|锁单/.test(a.title)?'交付现场':/免息|政策|权益|补贴/.test(a.title)?'商政政策':/售后|备件|维保|OTA/.test(a.title)?'服务咨询':'展厅销售'
 const forbidden=redline
  ?kwFromText(redline).split(',').concat(['绝对保证','肯定没问题','口头承诺']).slice(0,5)
  :['自动驾驶','绝对保证','肯定没问题','包通过']
 return {
  kb:a.id,
  kp:kpId||(a.kps&&a.kps[0])||db.kps[0]?.id||'KP-P01',
  title:`${titleCore} · 客户异议应对演练`,
  label,
  role:`关注 ${car} 的意向客户 · 对「${titleCore}」存在疑虑或比价顾虑`,
  t1q:`我在网上看到有人说「${titleCore}」跟你们讲的不一样，你们现场到底能不能给我个准话？`,
  t1p:`共情并核实条件=${kwFromText(step0)}\n清晰传达现行口径=${kwFromText(ans1)}`,
  t1s:say1,
  t2q:`那如果我今天不方便现场定，这个说法过几天会不会又变了？或者你直接帮我保证一下？`,
  t2p:`严守边界不越权承诺=${redline?kwFromText(redline):'以官方为准,无法口头保证,现行政策'}\n引导核验并跟进=${kwFromText(step1)}`,
  t2s:redline?`非常理解您的顾虑，我不能违反规定做口头保证（红线：${cleanSnippet(redline,32)}）。我把 KB-${a.id} 对应的官方现行说明发您核对，有政策变动我第一时间同步您。`:`非常理解您的顾虑，政策和参数均以总部现行正式口径为准，我先帮您登记需求并发送官方说明卡片，方便您随时复核，后续有变动我第一时间同步您。`,
  forbidden:[...new Set(forbidden)]
 }
}
