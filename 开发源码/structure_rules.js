/* ========== 知识类型元数据、分层字段配置、智能推荐与正文整理规则（确定性实现） ========== */
const TYPE_META={
 qa:{
  oneLiner:'一个问题一个答案，先说结论',
  example:'「SU7 标准版有没有座椅通风？」',
  skeleton:[
   {label:'核心回答与对客段落',hint:'先写直接结论与对客口径…'},
   {label:'适用边界与红线',hint:'写明适用前提、排除场景或合规红线…'}
  ]
 },
 sop:{
  oneLiner:'有固定步骤的操作',
  example:'交付六步验车、数字钥匙开通',
  skeleton:[
   {label:'前置条件与准备',hint:'写清楚开始前要准备什么证件、物料或前提…'},
   {label:'标准操作步骤',hint:'按顺序分条写出标准操作步骤…',kind:'steps'},
   {label:'验收与异常阻断',hint:'写明完成验收标准，以及遇到异常如何阻断升级…'}
  ]
 },
 policy:{
  oneLiner:'有门槛、有期限的政策',
  example:'国地补、金融贴息',
  skeleton:[
   {label:'政策口径与门槛',hint:'写明政策核心声明、命中条件与时间门槛…'},
   {label:'例外条款与红线',hint:'写明不可叠加规则、例外场景与合规要求…'}
  ]
 },
 trouble:{
  oneLiner:'遇到问题怎么判断、怎么处理',
  example:'OTA 未推送、远程控车失败',
  skeleton:[
   {label:'事件背景与环境',hint:'写明客户常见现象描述与适用软硬件环境…'},
   {label:'排查与临时规避',hint:'写出排查步骤与临时规避方案…'},
   {label:'对外段落',hint:'写明如何向客户解释口径…'},
   {label:'内部根因与升级',hint:'写明内部已知根因与升级转单边界…'}
  ]
 },
 script:{
  oneLiner:'客户这么说，你这么答',
  example:'冬季续航异议',
  skeleton:[
   {label:'客户异议与应对思路',hint:'写明典型客户原话与底层应对思路…'},
   {label:'对外话术与下一步',hint:'写明推荐对客金句与下一步邀约动作…'}
  ]
 },
 manual:{
  oneLiner:'多章节的长资料，结构自由',
  example:'车型参数手册、培训课件',
  skeleton:[
   {label:'产品参数与说明',hint:'填写或导入多章节资料正文…'},
   {label:'对外讲解段落',hint:'填写对客讲解重点（可选）…'}
  ]
 },
 troubleshoot:{
  oneLiner:'结构化交互排障引导（应急卡、分流提问、焦点步进、轻量跳步与图片/视频指引）',
  example:'蓝牙钥匙异常 / 快充跳枪分步交互排查',
  skeleton:[
   {label:'适用现象与应急提示',hint:'写明客户 30 秒应急救场指引与适用现象…'},
   {label:'分步排查说明',hint:'配置分步排查节点、跳步规则与红线说明…',kind:'steps'},
   {label:'对客话术与红线边界',hint:'写明分步对客口播话术与强关切红线…'}
  ]
 }
}

// 知识应用场景与权威度分级（统一底座生产，按场景分发、按权威度优先召回）
const KNOWLEDGE_SCENES=[
 {id:'ai',label:'一线 AI 搜问',short:'AI 搜问',tip:'一线搜问或向 AI 提问时允许召回',color:'blue'},
 {id:'retail_topic',label:'零售通前台专题',short:'前台专题',tip:'可投放至零售通前台经验专栏与专题频道',color:'orange'},
 {id:'study',label:'学堂学习内容',short:'学堂内容',tip:'可在「培训 → 学习项目」学堂任务中绑定为学习资料',color:'teal'}
]
const AUTHORITY_LEVELS=[
 {id:'official',label:'官方强制口径',badge:'官方口径',color:'teal',boost:42,tip:'总部正式发布并强制执行（政策/红线/SOP），AI 搜问最高优先置顶'},
 {id:'standard',label:'标准业务资料',badge:'标准资料',color:'blue',boost:16,tip:'产品参数、排查指引、标准答复等日常业务口径，AI 常规优先召回'},
 {id:'experience',label:'一线实战经验',badge:'经验参考',color:'orange',boost:-26,tip:'销冠分享/实战案例等个人打法，AI 降权作为参考展示，不可直接转对客卡片'}
]
const scenesOf=a=>Array.isArray(a?.scenes)?a.scenes:['ai','study']
const hasScene=(a,id)=>scenesOf(a).includes(id)
const scenesLabelText=a=>scenesOf(a).map(id=>KNOWLEDGE_SCENES.find(x=>x.id===id)?.short||id).join(' · ')||'未选场景'
function authorityOf(a){
 if(a?.authority&&AUTHORITY_LEVELS.some(x=>x.id===a.authority))return a.authority
 return ['policy','sop'].includes(a?.tpl)?'official':'standard'
}
const authorityMeta=a=>AUTHORITY_LEVELS.find(x=>x.id===authorityOf(a))||AUTHORITY_LEVELS[1]
function projectRefsForDoc(docId){
 const id=+docId
 const a=typeof doc==='function'?doc(id):null
 const dk=new Set(a?.kps||[])
 return (typeof db!=='undefined'&&Array.isArray(db?.projects))?db.projects.filter(p=>{
  if((p.learnDocIds||[]).map(Number).includes(id))return true
  if((p.paperQIds||[]).some(qid=>{const q=(db.diagQuestions||[]).find(x=>x.id===qid);return q&&+q.kb===id}))return true
  return (p.kps||[]).some(k=>dk.has(k))
 }):[]
}

// 按知识类型全展开的右栏字段配置（把适用岗位统一并入「谁能看」，补充应用场景与权威度）
const FIELD_PROFILE={
 qa:{core:['tplSelect','folder','ref','scenes','authority','startEnd','reviewCycle','cars','aclTier','owner','simQs'],flat:true},
 sop:{core:['tplSelect','folder','ref','scenes','authority','startEnd','reviewCycle','cars','aclTier','owner','simQs'],flat:true},
 policy:{core:['tplSelect','folder','ref','scenes','authority','startEnd','reviewCycle','cars','aclTier','owner','simQs'],flat:true},
 trouble:{core:['tplSelect','folder','ref','scenes','authority','startEnd','reviewCycle','cars','aclTier','owner','simQs'],flat:true},
 script:{core:['tplSelect','folder','ref','scenes','authority','startEnd','reviewCycle','cars','aclTier','owner','simQs'],flat:true},
 manual:{core:['tplSelect','folder','ref','scenes','authority','startEnd','reviewCycle','cars','aclTier','owner','simQs'],flat:true},
 troubleshoot:{core:['tplSelect','folder','ref','scenes','authority','startEnd','reviewCycle','cars','aclTier','owner','simQs'],flat:true}
}

// 新增或编辑时的正文快捷可选章节（把合规红线、对客话术/对外客户卡片、城市差异贴士统一收进正文）
const BODY_QUICK_SECTIONS=[
 {id:'redline',label:'合规红线',btnLabel:'合规红线',desc:'如有禁用承诺或法规边界',defaultTypes:['policy','script'],placeholderHtml:'<div data-type="feishu-callout" data-theme="danger" data-icon="⚠️"><p>例如：严禁口头承诺固定实际续航或 100% 发放地方补贴。</p></div>'},
 {id:'say',label:'对客话术',btnLabel:'对客话术 / 客户卡片',desc:'也可直接作为对外客户卡片口径',defaultTypes:['script'],placeholderHtml:'<div data-type="feishu-callout" data-theme="speech" data-icon="💬"><p>填写可直接回复客户或制作对外卡片的自然口语。</p></div>'},
 {id:'region',label:'城市差异贴士',btnLabel:'城市差异贴士',desc:'仅多城市口径有差异时填写，每行按「城市：内容」填写',defaultTypes:[],placeholderHtml:'<div data-type="feishu-callout" data-theme="neutral" data-icon="📍"><p>上海：需同时核对当地上牌与补贴窗口期。</p></div>'}
]

const isRedlineHeading=label=>/合规红线|禁用承诺/.test(String(label||''))
const isSayHeading=label=>/对客话术|对外话术|对外客户卡片|对客口径/.test(String(label||''))
const isRegionHeading=label=>/城市(?:差异)?贴士/.test(String(label||''))
const isRoleNoteHeading=label=>/岗位(?:专属)?提示/.test(String(label||''))

function hasCalloutTheme(list,theme){
 const re=new RegExp(`data-type="feishu-callout"[^>]*data-theme="${theme}"|data-theme="${theme}"[^>]*data-type="feishu-callout"`,'i')
 return (list||[]).some(b=>re.test(b.html||''))
}

function hydrateSpecialSections(docObj,baseBlocks){
 const out=structuredClone(baseBlocks||[])
 if(!docObj)return out
 if(docObj.redline?.trim()&&!out.some(b=>isRedlineHeading(b.label))&&!hasCalloutTheme(out,'danger')){
  out.push(freshPage('<div data-type="feishu-callout" data-theme="danger" data-icon="⚠️"><p>'+esc(docObj.redline.trim())+'</p></div>','合规红线'))
 }
 if(docObj.say?.trim()&&!out.some(b=>isSayHeading(b.label))&&!hasCalloutTheme(out,'speech')){
  out.push(freshPage('<div data-type="feishu-callout" data-theme="speech" data-icon="💬"><p>'+esc(docObj.say.trim())+'</p></div>','对客话术'))
 }
 const rEntries=Object.entries(docObj.regionNotes||{}).filter(([,v])=>String(v||'').trim())
 if(rEntries.length&&!out.some(b=>isRegionHeading(b.label))){
  out.push(freshPage('<div data-type="feishu-callout" data-theme="neutral" data-icon="📍">'+rEntries.map(([c,t])=>'<p>'+esc(c+'：'+t)+'</p>').join('')+'</div>','城市差异贴士'))
 }
 const roleEntries=Object.entries(docObj.roleNotes||{}).filter(([,v])=>String(v||'').trim())
 if(roleEntries.length&&!out.some(b=>isRoleNoteHeading(b.label))){
  out.push(freshPage('<div data-type="feishu-callout" data-theme="neutral" data-icon="👤">'+roleEntries.map(([r,t])=>'<p><strong>'+esc(r)+'：</strong>'+esc(t)+'</p>').join('')+'</div>','岗位专属提示'))
 }
 return out
}

// 详情页与编辑器共用唯一正文数据源：编辑保存后以 a.blocks 为准，存量种子文档按统一规则无损水合
function resolvedDocBlocks(a){
 if(!a)return []
 if(a.contentMode==='import')return a.blocks||[]
 if(a._bodyCanonical)return a.blocks||[]
 const existing=a.blocks||[]
 const hasLegacyStruct=!!(Object.values(a.tplData||{}).some(v=>String(v||'').trim())||(a.steps||[]).some(Boolean))
 let merged=[]
 if(hasLegacyStruct){
  const base=buildTemplateBlocks(a)
  const existingByLabel=new Map(existing.filter(b=>b.label).map(b=>[b.label,b]))
  const usedExisting=new Set()
  base.forEach(b=>{
   if(b.label&&existingByLabel.has(b.label)){
    const ex=existingByLabel.get(b.label)
    merged.push(ex)
    usedExisting.add(ex)
   }else{
    merged.push(b)
   }
  })
  existing.forEach(ex=>{if(!usedExisting.has(ex))merged.push(ex)})
 }else{
  merged=structuredClone(existing)
 }
 return hydrateSpecialSections(a,merged)
}

function extractCalloutPlain(list,theme){
 for(const b of list||[]){
  if(b.excluded||rulesOf(b).length)continue
  if(!new RegExp(`data-theme="${theme}"`,'i').test(b.html||''))continue
  const tmp=document.createElement('template');tmp.innerHTML=sanitizeBody(b.html||'')
  const el=tmp.content.querySelector(`[data-type="feishu-callout"][data-theme="${theme}"]`)
  const txt=el?.textContent?.trim()
  if(txt)return txt
 }
 return ''
}

function extractFieldsFromBlocks(blocks,prevDoc={}){
 const list=blocks||[]
 const isImport=prevDoc?.contentMode==='import'
 const redSec=list.find(b=>isRedlineHeading(b.label))
 const saySec=list.find(b=>isSayHeading(b.label))
 const regSec=list.find(b=>isRegionHeading(b.label))
 const roleSec=list.find(b=>isRoleNoteHeading(b.label))
 const redline=redSec?readPlain(redSec.html):(extractCalloutPlain(list,'danger')||(isImport?(prevDoc.redline||''):''))
 const say=saySec?readPlain(saySec.html):(extractCalloutPlain(list,'speech')||(isImport?(prevDoc.say||''):''))
 let regionNotes=isImport?structuredClone(prevDoc.regionNotes||{}):{}
 if(regSec){
  const tmp=document.createElement('template');tmp.innerHTML=sanitizeBody(regSec.html||'')
  const lines=[...tmp.content.querySelectorAll('p,li')].map(n=>n.textContent.trim()).filter(Boolean)
  const raw=lines.length?lines.join('\n'):readPlain(regSec.html)
  regionNotes=typeof parseKvLines==='function'?parseKvLines(raw):{}
 }
 let roleNotes=isImport?structuredClone(prevDoc.roleNotes||{}):{}
 if(roleSec){
  const tmp=document.createElement('template');tmp.innerHTML=sanitizeBody(roleSec.html||'')
  const lines=[...tmp.content.querySelectorAll('p,li')].map(n=>n.textContent.trim()).filter(Boolean)
  const raw=lines.length?lines.join('\n'):readPlain(roleSec.html)
  roleNotes=typeof parseKvLines==='function'?parseKvLines(raw):{}
 }
 return {redline,say,regionNotes,roleNotes}
}

// WP4：确定性关键词归类规则（服务于：新建推荐类型、插入整理、切换类型）
const STRUCTURE_RULES={
 sop:[
  {target:'前置条件与准备',keywords:['准备','前提','条件','材料','证件','核对前']},
  {target:'标准操作步骤',keywords:['步骤','第','流程','操作','执行','先','再','然后'],kind:'steps'},
  {target:'验收与异常阻断',keywords:['验收','检查','确认','签收','异常','失败','注意','升级','阻断']}
 ],
 policy:[
  {target:'政策口径与门槛',keywords:['条件','门槛','适用','需满足','对象','范围','资格']},
  {target:'例外条款与红线',keywords:['不可叠加','除外','例外','互斥','严禁','禁止','有效期','截止','起止','有效期至']}
 ],
 trouble:[
  {target:'事件背景与环境',keywords:['现象','表现','报错','版本','车型','环境','系统']},
  {target:'排查与临时规避',keywords:['排查','临时','规避','绕过','重启','刷新','检查']},
  {target:'内部根因与升级',keywords:['原因','根因','内部','转','升级','工单','定位']},
  {target:'对外段落',keywords:['对外','安抚','回复客户','话术','解释']}
 ],
 qa:[
  {target:'核心回答与对客段落',keywords:['结论','答复','回答','可以','不能','支持','不支持']},
  {target:'适用边界与红线',keywords:['前提','边界','注意','除外','严禁','仅限']}
 ],
 script:[
  {target:'客户异议与应对思路',keywords:['客户说','异议','担心','问','思路','要点','先问']},
  {target:'对外话术与下一步',keywords:['话术','可以说','建议说','金句','下一步','邀约','试驾']}
 ]
}

function typeMetaOf(tplId){return TYPE_META[tplId]||TYPE_META.manual}
function fieldProfileOf(tplId){return FIELD_PROFILE[tplId]||FIELD_PROFILE.manual}

function isSkeletonOnly(blocks,tplId){
 const list=blocks||[]
 if(!list.length)return true
 return list.every(b=>!contentText(b.html||'')&&!/<(img|table|hr)\b/i.test(b.html||''))
}

function scopeRank(sc){
 if(sc==='tech'||sc==='support')return 4
 if(sc==='joint')return 3
 if(sc==='manager')return 2
 if(sc==='student'||sc==='teacher')return 4
 return 1
}
function combineStrictScope(scopes){
 const validScopes=(scopes||[]).filter(s=>s&&s!=='inherit')
 if(!validScopes.length)return 'inherit'
 if(validScopes.includes('tech')&&validScopes.includes('support'))return 'tech'
 return validScopes.sort((a,b)=>scopeRank(b)-scopeRank(a))[0]
}

// 对全部解析块进行类型推荐：统计各类型关键词命中次数；0 命中或 >20 页推荐 产品手册与课件
function recommendKnowledgeType(blocks,pageCount=0){
 const list=blocks||[]
 const countPages=pageCount||list.length
 if(countPages>20)return {tplId:'manual',reasons:['超过 20 页长资料']}
 const fullText=list.map(b=>(b.label||'')+' '+readPlain(b.html||'')).join('\n')
 const scores=[]
 for(const [tplId,rules] of Object.entries(STRUCTURE_RULES)){
  let hits=0
  const matched=[]
  for(const r of rules){
   for(const kw of r.keywords){
    if(fullText.includes(kw)){hits++;if(!matched.includes(kw))matched.push(kw)}
   }
  }
  scores.push({tplId,hits,matched})
 }
 scores.sort((a,b)=>b.hits-a.hits)
 const best=scores[0]
 if(!best||best.hits===0)return {tplId:'manual',reasons:[]}
 return {tplId:best.tplId,reasons:best.matched.slice(0,2)}
}

// 匹配单段/单节应归入目标类型的哪一节（先匹配标题，再匹配段首 20 字）
function matchSectionTarget(label,bodyPlain,targetTplId,blockIdx=0){
 if(targetTplId==='manual')return label||'正文内容'
 if(targetTplId==='qa'){
  const first=STRUCTURE_RULES.qa[0].target
  const second=STRUCTURE_RULES.qa[1].target
  const headText=String(label||'').trim()
  if(STRUCTURE_RULES.qa[1].keywords.some(kw=>headText.includes(kw)||bodyPlain.slice(0,20).includes(kw)))return second
  return blockIdx===0?first:second
 }
 const rules=STRUCTURE_RULES[targetTplId]||[]
 const h=String(label||'').trim()
 const lead=String(bodyPlain||'').replace(/\s+/g,'').slice(0,20)
 for(const r of rules){
  if(r.keywords.some(kw=>h.includes(kw)))return r.target
 }
 for(const r of rules){
  if(r.keywords.some(kw=>lead.includes(kw)))return r.target
 }
 return '未归类'
}

// 把来自附件的块按目标类型拆解并归组，返回预览条目（支持人工微调归属）
function planAttachmentOrganization(blocks,targetTplId){
 if(targetTplId==='manual'){
  return (blocks||[]).map((b,i)=>({...structuredClone(b),targetLabel:b.label||'章节 '+(i+1),aiPending:true}))
 }
 let lastNonTableTarget='未归类'
 return (blocks||[]).map((b,i)=>{
  const plain=readPlain(b.html||'')
  const isMediaOnly=/^<(table|img)\b/i.test((b.html||'').trim())&&plain.length<8
  if(b.scan||b.needsReview){
   return {...structuredClone(b),targetLabel:'未归类',needsReview:true,aiPending:false}
  }
  let targetLabel=isMediaOnly?lastNonTableTarget:matchSectionTarget(b.label,plain,targetTplId,i)
  if(!isMediaOnly&&targetLabel!=='未归类')lastNonTableTarget=targetLabel
  return {...structuredClone(b),targetLabel,aiPending:true}
 })
}

function buildOrganizedPages(plannedItems,targetTplId,srcRecord){
 const tplDef=TEMPLATES[targetTplId]||TEMPLATES.manual
 if(targetTplId==='manual'){
  return plannedItems.filter(it=>!it.excluded).map((it,i)=>{
   const access=it.access||'inherit'
   const html=tagHtmlWithSource(it.html||'<p></p>',srcRecord?.id||it.srcId,it.srcLoc||('p'+(i+1)),!!it.needsReview,false)
   return {...freshPage(html,it.targetLabel||it.label||('第 '+(i+1)+' 节'),it.source||srcRecord?.name||'',access),proof:it.proof,scan:it.scan,needsReview:!!it.needsReview}
  })
 }
 const meta=typeMetaOf(targetTplId)
 const buckets=new Map()
 meta.skeleton.forEach(s=>buckets.set(s.label,{label:s.label,kind:s.kind||'',items:[]}))
 plannedItems.filter(it=>!it.excluded).forEach(it=>{
  const key=it.targetLabel||'未归类'
  if(!buckets.has(key))buckets.set(key,{label:key,kind:'',items:[]})
  buckets.get(key).items.push(it)
 })
 const out=[]
 for(const [label,grp] of buckets.entries()){
  if(label==='未归类'&&!grp.items.length)continue
  const html=grp.items.length
   ?grp.items.map((it,i)=>tagHtmlWithSource(it.html||'<p></p>',srcRecord?.id||it.srcId,it.srcLoc||('p'+(i+1)),!!it.needsReview,!!it.aiPending)).join('')
   :'<p></p>'
  const scopes=grp.items.map(it=>it.access).filter(a=>a&&a!=='inherit')
  const access=combineStrictScope(scopes)
  const firstProof=grp.items.find(it=>it.proof)?.proof
  const pg={...freshPage(html,label,srcRecord?.name||'',access),kind:grp.kind||'',proof:firstProof}
  if(grp.items.some(it=>it.needsReview))pg.needsReview=true
  if(grp.items.some(it=>it.aiPending))pg.aiPending=true
  out.push(pg)
 }
 return out.length?out:buildTemplateBlocks({tpl:tplDef.id})
}

function tagHtmlWithSource(html,srcId,srcLoc,needsReview=false,aiPending=false){
 if(!srcId&&!needsReview&&!aiPending)return sanitizeBody(html||'<p></p>')
 const tmp=document.createElement('template')
 tmp.innerHTML=sanitizeBody(html||'<p></p>')
 const nodes=Array.from(tmp.content.children)
 if(!nodes.length){
  const p=document.createElement('p');p.innerHTML=tmp.innerHTML;tmp.content.append(p);nodes.push(p)
 }
 nodes.forEach(el=>{
  if(srcId)el.setAttribute('data-src-id',srcId)
  if(srcLoc)el.setAttribute('data-src-loc',srcLoc)
  if(needsReview)el.setAttribute('data-needs-review','true')
  if(aiPending)el.setAttribute('data-ai-pending','true')
 })
 const out=document.createElement('div');out.append(tmp.content);return out.innerHTML
}

function stripEditorMeta(html){
 const tmp=document.createElement('template')
 tmp.innerHTML=sanitizeBody(html||'')
 tmp.content.querySelectorAll('[data-src-id],[data-src-loc],[data-needs-review],[data-ai-pending],[data-comment-id]').forEach(el=>{
  el.removeAttribute('data-src-id')
  el.removeAttribute('data-src-loc')
  el.removeAttribute('data-needs-review')
  el.removeAttribute('data-ai-pending')
  el.removeAttribute('data-comment-id')
 })
 const out=document.createElement('div');out.append(tmp.content);return out.innerHTML
}

// WP5：切换知识类型时映射现有章节到新类型章节
function mapSectionsForTypeSwitch(existingPages,targetTplId){
 const targetMeta=typeMetaOf(targetTplId)
 const nonEmpty=(existingPages||[]).filter(b=>contentText(b.html||'')||/<(img|table|hr)\b/i.test(b.html||''))
 return nonEmpty.map((b,i)=>{
  const plain=contentText(b.html||'')
  let targetLabel=targetTplId==='manual'?(b.label||'正文内容'):matchSectionTarget(b.label,plain,targetTplId,i)
  if(targetTplId==='policy'&&targetLabel==='未归类'&&/异常|例外/.test((b.label||'')+plain))targetLabel='例外条款与红线'
  return {idx:i,sourcePage:b,sourceLabel:b.label||('第 '+(i+1)+' 节'),count:Math.max(1,(b.html||'').match(/<(p|li|table|blockquote|img)\b/gi)?.length||1),targetLabel,access:b.access||'inherit',rules:rulesOf(b)}
 })
}
