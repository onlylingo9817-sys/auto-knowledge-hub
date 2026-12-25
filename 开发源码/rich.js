let rt=null,pages=[],cursor=0,docUndoStack=[],textEditedSinceStruct=false
const accessLabels={inherit:'继承整篇',tech:'仅技术',support:'仅客服',joint:'技术与客服',student:'仅指派学员',teacher:'仅讲师'}
const freshPage=(html='',label='',source='',access='inherit')=>({uid:crypto.randomUUID(),html,label,source,access})
function richInit(){
 if(db.richV4)return
 db.richV4=true
 const a=doc(102)
 if(a&&!a.blocks&&a.v=='3.0'&&!byId(102))a.blocks=[
  freshPage('<h3>附件有差异，先核对再交接</h3><p>请客户共同查看清单，说明缺项和下一步安排。<strong>完成复核后</strong>再确认交接。</p>','现场沟通','交付培训样例 · 第 1 页'),
  freshPage('<p>演练 T-02 · 记录附件版本与复核结果，使用脱敏工单编号。</p>','技术复核','交付培训样例 · 第 2 页','tech'),
  freshPage('<p>演练 C-02 · 与客户约定下一次回访时间，在回访记录内补充沟通结果。</p>','客服回访','交付培训样例 · 第 2 页','support'),
  freshPage('<blockquote>两人一组模拟缺件场景。请用一句话复述差异，并说出谁负责下一步。</blockquote>','情景练习','交付培训样例 · 第 3 页','student'),
  freshPage('<p>观察学员是否邀请客户共同确认，是否明确后续联系安排。</p>','讲评提示','交付培训样例 · 第 3 页','teacher')]
 save()
}
function sanitizeBody(html){
 const root=V.purify.sanitize(html,{RETURN_DOM_FRAGMENT:true,ALLOWED_TAGS:'p br div span h1 h2 h3 h4 h5 h6 pre code b strong em i u s strike del mark sub sup blockquote ul ol li a table tbody thead tfoot tr th td colgroup col hr img label input'.split(' '),ALLOWED_ATTR:'href src alt title style colspan rowspan start width data-type data-checked data-colwidth data-theme data-icon data-layout data-flow data-dir data-title data-open data-width data-align data-caption checked type disabled data-src-id data-src-loc data-needs-review data-ai-pending data-comment-id data-rev-changed'.split(' '),ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false})
 for(const el of root.querySelectorAll('*')){
  if(el.tagName=='IMG'&&!/^data:image\/(?:png|webp|jpeg|gif);base64,[a-z0-9+/=]+$/i.test(el.getAttribute('src')||'')){el.replaceWith(document.createTextNode('〔外部图片已移除〕'));continue}
  if(el.tagName!='IMG')el.removeAttribute('src')
  if(el.tagName=='INPUT'){if(el.type!='checkbox'){el.remove();continue}el.disabled=true}
  if(el.tagName=='A'){
   if(!/^https?:\/\//i.test(el.getAttribute('href')||''))el.removeAttribute('href')
   else{el.target='_blank';el.rel='noopener noreferrer'}
  }
  if(el.hasAttribute('style')){
   const style=el.style,css=['color','background-color','text-align','font-size','font-family','line-height','font-weight','font-style','text-decoration'].map(k=>[k,style.getPropertyValue(k)]).filter(([k,v])=>v&&/^[\w# ,.%()'"-\u9fff]+$/u.test(v)&&!/url|var\(|expression|image|\\/i.test(v)).map(x=>x.join(':')).join(';')
   el.removeAttribute('style');if(css)el.style.cssText=css
  }
 }
 const out=document.createElement('div');out.append(root);return out.innerHTML
}
function readPlain(h){
 const t=document.createElement('template');t.innerHTML=h
 const fcText=[...t.content.querySelectorAll('[data-type="feishu-flowchart"]')].map(el=>(el.getAttribute('data-title')||'')+' '+(el.getAttribute('data-flow')||'')).join(' ')
 return (t.content.textContent.trim()+' '+fcText).trim()
}
const pageContent=b=>!!(readPlain(b.html)||/<(img|table|hr)\b|data-type="feishu-/i.test(b.html))
const rulesOf=b=>[...new Set([...(b.parent||[]),b.access].filter(r=>r!='inherit'))]
const ruleName=b=>rulesOf(b).map(k=>accessLabels[k]).join(' ∩ ')||'继承整篇'
const blockVisible=(a,b,mode,actor)=>allows(scopeOf(a),actor)&&rulesOf(b).every(k=>k=='student'?mode=='course':k=='teacher'?mode=='teacher':allows(k,actor))
const conflicts=(a,b)=>!Object.keys(roles).some(r=>['course','teacher'].some(m=>blockVisible(a,b,m,r)))
const richInvalid=a=>(a.blocks||[]).some(b=>conflicts(a,b))
function richRead(a,mode='article',actor=whoAmI()){
 const sourceBlocks=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(a):(a?.blocks||[])
 const blocks=sourceBlocks.filter(b=>{
  if(mode=='review')return true
  if(b.excluded)return false
  if(!pageContent(b)&&!(a?.contentMode==='import'&&b.proof))return false
  if(mode=='course'&&b.kind==='steps'&&!/data-type="feishu-|<table|<img/i.test(b.html||''))return false
  if(!blockVisible(a,b,mode,actor)||(mode=='teacher'&&!rulesOf(b).includes('teacher')))return false
  if(mode=='course'&&!rulesOf(b).length&&(isRedlineHeading(b.label)||isRegionHeading(b.label)))return false
  return true
 })
 const lead=(a?.contentMode==='import'&&a?.importLead?.trim()&&mode!=='teacher')
  ?`<div class="imp-lead-read"><b>导读说明</b><p>${esc(a.importLead.trim())}</p></div>`:''
 if(!blocks.length&&!lead)return ''
 const title=({review:'正文审核 · 含受限内容',teacher:'讲师专页',article:a?.contentMode==='import'?'原件预览':'正文内容',course:'课程资料'})[mode]
 const card=mode=='article'?release(a):null
 const body=blocks.map(b=>{
  const rawHtml=typeof stripEditorMeta==='function'?stripEditorMeta(b.html):sanitizeBody(b.html)
  let safeHtml=rawHtml.replace(/<table\b/gi,'<div class="table-wrap"><table').replace(/<\/table>/gi,'</table></div>')
  const isRed=isRedlineHeading(b.label),isSay=isSayHeading(b.label),isReg=isRegionHeading(b.label)
  if(mode=='article'&&isRed&&!/data-type="feishu-callout"/i.test(safeHtml)){
   safeHtml=`<div data-type="feishu-callout" data-theme="danger" data-icon="⚠️" class="fc-callout">${safeHtml}</div>`
  }else if(mode=='article'&&isSay&&!/data-type="feishu-callout"/i.test(safeHtml)){
   safeHtml=`<div data-type="feishu-callout" data-theme="speech" data-icon="💬" class="fc-callout">${safeHtml}</div>`
  }
  const proofImg=a?.contentMode==='import'&&b.proof?`<div class="imp-pv-img"><img src="${esc(b.proof)}" alt="导入页面原图"></div>`:''
  const secType=isRed?'redline':isSay?'say':isReg?'region':''
  const sayOps=(mode=='article'&&isSay&&!a?.internalOnly&&!isRestricted(a))
   ?(card?row(btn('customer','对客展示','expand','link blueText',a.id),btn('copy','复制话术','copy','link blueText',card.body)):(a?.say?btn('copy','复制话术','copy','link blueText',a.say):''))
   :''
  const bodyContent=proofImg?(mode==='article'?'':importTextFold(safeHtml)):`<div class="rtext">${safeHtml}</div>`
  return `<div class="rblock ${b.excluded&&mode=='review'?'is-excluded':''}" ${secType?`data-doc-sec="${secType}"`:''}><div class="between wrap" style="gap:6px;margin-bottom:8px">${row('<strong>'+esc(b.label||'正文')+'</strong>',b.excluded&&mode=='review'?tag('已排除','gray'):'',rulesOf(b).length||mode=='review'?tag(ruleName(b),'purple'):'')}${sayOps}</div>${proofImg}${bodyContent}${b.reviewNote?`<div class="imp-review-note"><b>校对补充：</b>${esc(b.reviewNote)}</div>`:''}${b.source&&mode=='review'?'<small>'+esc(b.source)+'</small>':''}</div>`
 }).join('')
 return mode=='teacher'?'<details class="privateHandout"><summary>'+title+'</summary>'+body+'</details>':'<div class="rread"><h3>'+title+'</h3>'+lead+body+'</div>'
}
function blockChanges(old,a){
 if(!old)return ''
 const changes=[]
 if((old.blocks||[]).map(b=>b.uid).join()!==(a.blocks||[]).map(b=>b.uid).join())changes.push('章节数量或顺序已变化')
 for(const b of a.blocks||[]){
  const prev=old.blocks?.find(o=>o.uid==b.uid)
  if(!prev||JSON.stringify(prev)!=JSON.stringify(b))changes.push(esc(b.label||'正文')+'　'+(prev?esc(ruleName(prev)):'新增')+' → '+esc(ruleName(b)))
 }
 for(const b of old.blocks||[])if(!a.blocks?.some(o=>o.uid==b.uid))changes.push('移除 · '+esc(b.label))
 return changes.length?'<div class="warn">请复核正文及范围变化<br>'+changes.join('<br>')+'</div>':''
}
const rbutton=(op,icon,label,cls='outline slim',value='')=>`<button type="button" class="${cls}" data-r="${op}" data-value="${esc(value)}" title="${esc(label)}" aria-label="${esc(label)}">${icon?ic(icon,16):''}${cls.includes('rtool')?'':esc(label)}</button>`
const rselect=(id,data)=>`<select aria-label="${id}" id="${id}">${Object.entries(data).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select>`
const rtools=spec=>spec.split(' ').map(t=>{if(t=='|')return '<i></i>';const [op,icon,s]=t.split(':');return rbutton(op,icon,s,'rtool')}).join('')

function pushDocUndo(label='操作'){
 const cur=view.data||{}
 docUndoStack.push({
  label,
  pages:structuredClone(pages),
  contentMode:cur.contentMode||'manual',
  importInfo:cur.importInfo?structuredClone(cur.importInfo):null,
  redline:cur.redline||'',
  say:cur.say||'',
  regionNotes:structuredClone(cur.regionNotes||{}),
  tpl:cur.tpl,granularity:cur.granularity,type:cur.type,
  reviewCycle:cur.reviewCycle,reviewCycleEdited:!!cur.reviewCycleEdited,
  switchedTypeFrom:cur.switchedTypeFrom||null,
  overwroteBody:!!cur.overwroteBody,
  aiMarks:structuredClone(cur.aiMarks||[])
 })
 if(docUndoStack.length>20)docUndoStack.shift()
 textEditedSinceStruct=false
}
function performDocUndo(){
 const snap=docUndoStack.pop()
 if(!snap)return false
 pages=structuredClone(snap.pages)
 if(view.data){
  view.data.blocks=pages
  view.data.contentMode=snap.contentMode
  view.data.importInfo=snap.importInfo
  view.data.redline=snap.redline
  view.data.say=snap.say
  view.data.regionNotes=snap.regionNotes
  view.data.tpl=snap.tpl
  view.data.granularity=snap.granularity
  view.data.type=snap.type
  view.data.reviewCycle=snap.reviewCycle
  view.data.reviewCycleEdited=snap.reviewCycleEdited
  view.data.switchedTypeFrom=snap.switchedTypeFrom
  view.data.overwroteBody=snap.overwroteBody
  view.data.aiMarks=snap.aiMarks
 }
 textEditedSinceStruct=false
 dirty=true
 render(true)
 toast('已撤销：'+snap.label)
 return true
}

function hasPendingAiBlocks(){
 return pages.some(b=>b.aiPending||/data-ai-pending="true"/.test(b.html||''))
}
function clearPendingAiBlocks(){
 pages.forEach(b=>{
  b.aiPending=false
  if(/data-ai-pending/.test(b.html||'')){
   const tmp=document.createElement('template');tmp.innerHTML=b.html
   tmp.content.querySelectorAll('[data-ai-pending]').forEach(el=>el.removeAttribute('data-ai-pending'))
   const d=document.createElement('div');d.append(tmp.content);b.html=d.innerHTML
  }
 })
 if(view.data){view.data.blocks=pages;view.data.hasUserModified=true}
 dirty=true
 mountUnifiedEditor(cursor,false)
 if(typeof scheduleReadiness==='function')scheduleReadiness(true)
 toast('已确认 AI 整理的内容')
}

/* ========== 双形态画布：手工录入连贯编辑器 / 导入原件只读预览窗 ========== */
function importTextFold(rawHtml){
 const cleaned=String(rawHtml||'').replace(/<img\b[^>]*>/gi,'')
 if(!readPlain(cleaned).trim())return ''
 return `<details class="imp-ocr-fold"><summary>查看 / 校对 AI 检索文本（不对一线展示）</summary><div class="rtext">${cleaned}</div></details>`
}
function richPanel(){
 const a=view.data||{},ro=!!a.readOnly
 if(a.contentMode==='import'){
  const list=a.blocks?.length?a.blocks:pages
  const activeCnt=list.filter(b=>!b.excluded).length
  const cards=list.map((b,bi)=>`<div class="imp-pv-sec ${b.excluded?'is-excluded':''}" data-imp-sec="${bi}">
   <div class="between wrap" style="margin-bottom:6px;gap:6px">
    <div class="row" style="gap:6px"><b>${String(bi+1).padStart(2,'0')} · ${esc(b.label||'第 '+(bi+1)+' 页')}</b>${b.excluded?tag('已排除 · 不展示不检索','gray'):''}</div>
    <div class="row" style="gap:6px">${b.needsReview&&!b.excluded?`${tag('扫描件 · 待核对','orange')}${ro?'':btn('clearNeedsReview','标记已校对','check','outline slim',bi)}`:''}${rulesOf(b).length?tag('🔒 '+ruleName(b),'purple'):''}${ro?'':`<button type="button" class="link ${b.excluded?'blueText':'subtle'}" data-a="toggleImportExclude" data-v="${bi}">${b.excluded?'恢复此页':'排除此页'}</button>`}</div>
   </div>
   ${b.excluded?'<small class="muted">该页已标记排除（如封面/目录/空白页），阅读与 AI 检索将自动跳过。</small>':`
   ${b.proof?`<div class="imp-pv-img"><img src="${esc(b.proof)}" alt="导入页面原图"></div>${importTextFold(stripEditorMeta(b.html||''))}`:`<div class="rtext">${stripEditorMeta(b.html||'<p></p>')}</div>`}
   ${(b.needsReview||b.reviewNote)&&!ro?`<div class="imp-review-edit"><label>补充校对文字（保留原件并提升 AI 识别）</label><input type="text" data-imp-note="${bi}" value="${esc(b.reviewNote||'')}" placeholder="扫描页若识别模糊，可在此补充关键文字或数字…"></div>`:(b.reviewNote?`<div class="imp-review-note"><b>校对补充：</b>${esc(b.reviewNote)}</div>`:'')}`}
  </div>`).join('')
  return `<div class="writing-flow">
   <section class="panel unified-editor-wrap is-import-readonly">
    <div class="imp-ro-banner">
     <div class="row" style="gap:7px">${ic('eye',15)}<span><b>原件只读预览</b> · 支持按页排除封面/目录、补充导读或校对文字，保留原件链接。</span></div>
     ${ro?'':`<button type="button" class="light slim" data-a="convertImportToManual">${ic('pencil-line',13)}转为手工编辑</button>`}
    </div>
    <div class="imp-lead-box">
     <label class="imp-lead-hd"><span>${ic('bookmark',13)}导读说明（选填，置顶展示在原件上方）</span></label>
     <textarea name="importLead" rows="2" ${ro?'readonly':''} placeholder="例如：请重点看第 3 页选装口径与第 5 页交付注意事项，第 1 页封面已自动排除…">${esc(a.importLead||'')}</textarea>
    </div>
    <div class="imp-pv-list">${cards||'<p class="muted" style="padding:20px;text-align:center">暂无预览页面</p>'}</div>
    <div class="rfoot unified-foot">
     <span class="muted" style="font-size:12px">有效 ${activeCnt} / 共 ${list.length} 页（只读原件）</span>
     <small class="muted" id="nwords">0 字</small>
    </div>
   </section>
  </div>`
 }
 return `<div class="writing-flow">
  <section class="panel unified-editor-wrap ${ro?'is-readonly':''}">
   ${ro?'':`<div class="sticky-toolbar-inner">
    <div class="rtbar editorbar"><button type="button" id="feishuInsBtn" class="fc-ins-btn" data-r="insertMenu" title="插入飞书内容块（或在正文输入 /）">${ic('plus',14)}<span>插入块</span>${ic('chevron-down',12)}</button><i></i>${rtools('undo:undo-2:撤销 redo:redo-2:重做 |')}${rselect('heading',{p:'正文',h1:'标题 1',h2:'标题 2（分节）',h3:'标题 3',h4:'标题 4'})}${rselect('fontSize',{'':'字号','12px':'12','14px':'14','16px':'16','18px':'18','22px':'22'})}${rtools('toggleBold:bold:粗体 toggleItalic:italic:斜体 toggleUnderline:underline:下划线 toggleHighlight:highlighter:高亮')}<input id="rcolor" aria-label="文字颜色" type="color" title="文字颜色" value="#f35d13">${rtools('clear:eraser:清除格式 | toggleBulletList:list:项目列表 toggleOrderedList:list-ordered:编号列表 toggleTaskList:list-checks:任务列表 toggleBlockquote:quote:引用 toggleCodeBlock:code-2:代码块 | left:align-left:左对齐 center:align-center:居中对齐 right:align-right:右对齐 | link:link-2:链接 image:image-plus:插入图片 table:table-2:插入或编辑表格 flowchart:workflow:插入流程图 source:code-xml:HTML源码')}</div>
   </div>`}
   <div class="unified-paper-shell">
    <div id="paper" class="unified-paper"></div>
    <div id="headBadges" class="head-badges-layer"></div>
   </div>
   <div class="rfoot unified-foot">
    <div class="row wrap" style="gap:6px">${ro?'<span class="muted" style="font-size:12px">当前为只读查看状态</span>':`${rbutton('add','plus','插入标题 (H2)','outline slim')}${rbutton('secSplit','scissors','按段拆分','outline slim')}<button type="button" class="outline slim" data-a="addSpecialSection" data-v="redline">${ic('triangle-alert',14)}合规红线</button><button type="button" class="outline slim" data-a="addSpecialSection" data-v="say">${ic('message-square-text',14)}对客话术</button>`}</div>
    <div class="row" style="gap:10px"><small class="muted" style="font-size:11px">输入 / 呼出高亮块、折叠块、流程图、图文混排</small><span id="rhelp" class="rhelp" style="margin:0"></span><small class="muted" id="nwords">0 字</small></div>
   </div>
  </section>
 </div>`
}

function blocksToUnifiedHtml(list){
 return list.map(b=>{
  const tmp=document.createElement('template');tmp.innerHTML=sanitizeBody(b.html||'')
  const first=tmp.content.firstElementChild
  const titleText=(b.label||'').trim()
  if(first&&/^H[12]$/.test(first.tagName)&&first.textContent.trim()===titleText)first.remove()
  tmp.content.querySelectorAll('h1,h2').forEach(h=>{const h3=document.createElement('h3');h3.innerHTML=h.innerHTML;h.replaceWith(h3)})
  const body=tmp.innerHTML
  const title=titleText?`<h2>${esc(titleText)}</h2>`:''
  return title+(body||'<p></p>')
 }).join('')
}

function parseUnifiedToPages(html,prevPages){
 const tmp=document.createElement('template')
 tmp.innerHTML=sanitizeBody(html)
 const rawSecs=[]
 let cur=null
 for(const node of Array.from(tmp.content.children)){
  if(/^H[12]$/.test(node.tagName)){
   if(cur)rawSecs.push(cur)
   cur={label:node.textContent.trim()||'未命名标题',nodes:[]}
  }else{
   if(!cur)cur={label:prevPages[0]?.label||'正文内容',nodes:[]}
   cur.nodes.push(node.outerHTML)
  }
 }
 if(cur)rawSecs.push(cur)
 if(!rawSecs.length)rawSecs.push({label:prevPages[0]?.label||'正文内容',nodes:['<p></p>']})
 const secSim=(a,b)=>{
  const s1=String(a||'').replace(/\s+/g,''),s2=String(b||'').replace(/\s+/g,'')
  if(!s1||!s2)return 0
  if(s1===s2)return 1
  if(s1.length<2||s2.length<2)return s1===s2?1:0
  const bg=s=>{const set=new Set();for(let i=0;i<s.length-1;i++)set.add(s.slice(i,i+2));return set}
  const g1=bg(s1),g2=bg(s2)
  let inter=0;g1.forEach(x=>{if(g2.has(x))inter++})
  const uni=g1.size+g2.size-inter
  return uni?inter/uni:0
 }
 const used=new Set()
 return rawSecs.map((sec,idx)=>{
  let matchIdx=-1
  if(prevPages[idx]&&!used.has(idx)&&(prevPages[idx].label===sec.label||rawSecs.length===prevPages.length))matchIdx=idx
  if(matchIdx<0)matchIdx=prevPages.findIndex((p,i)=>!used.has(i)&&p.label&&p.label===sec.label)
  if(matchIdx<0){
   let bestScore=0.45,bestIdx=-1
   prevPages.forEach((p,i)=>{
    if(used.has(i)||!p.label)return
    const sc=secSim(p.label,sec.label)
    if(sc>bestScore){bestScore=sc;bestIdx=i}
   })
   if(bestIdx>=0)matchIdx=bestIdx
  }
  if(matchIdx<0&&prevPages[idx]&&!used.has(idx))matchIdx=idx
  const prev=matchIdx>=0?(used.add(matchIdx),prevPages[matchIdx]):null
  const base=prev?{...prev}:freshPage('',sec.label)
  base.label=sec.label
  base.html=sec.nodes.join('')||'<p></p>'
  base.aiPending=/data-ai-pending="true"/.test(base.html)
  base.needsReview=/data-needs-review="true"/.test(base.html)||(!!prev?.needsReview&&/<img\b/i.test(base.html))
  return base
 })
}

function richMount(){
 pages=structuredClone(view.data.blocks||[])
 if(!pages.length)pages=view.data?.contentMode==='import'?[]:buildTemplateBlocks(view.data)
 if(view.data?.contentMode!=='import'&&tplOf(view.data).id==='sop'){
  const step=pages.find(b=>b.kind==='steps'||b.label==='标准操作步骤')
  if(step){
   if(!step.kind&&view.data.steps?.length&&JSON.stringify(readSteps([{...step,kind:'steps'}]))!==JSON.stringify(view.data.steps)){
    const original=view.data.steps.join('\n'),body=contentText(step.html)
    if(!confirm('发现两份步骤，请选择使用正文步骤。取消则使用原步骤。\n正文：'+body+'\n原步骤：'+original)&&!rulesOf(step).length)step.html=buildTemplateBlocks(view.data)[1].html
   }
   step.kind='steps'
  }
  else pages.push(buildTemplateBlocks(view.data)[1])
 }
 cursor=Math.min(view.data._restoreCursor||0,Math.max(0,pages.length-1))
 if(view.data?.contentMode==='import'){
  rt?.destroy();rt=null
  refreshList()
  if($('#nwords'))$('#nwords').textContent=pages.map(b=>readPlain(b.html)).join('').replace(/\s/g,'').length+' 字'
  return
 }
 mountUnifiedEditor(cursor,false)
}

function contentText(html){
 const node=document.createElement('template')
 node.innerHTML=sanitizeBody(html)
 node.content.querySelectorAll('h1,h2,h3,h4,h5,h6').forEach(h=>h.remove())
 return node.content.textContent.trim()
}
function readSteps(blocks){
 return blocks.filter(b=>b.kind==='steps'&&!rulesOf(b).length).flatMap(b=>{
  const node=document.createElement('template')
  node.innerHTML=sanitizeBody(b.html)
  return Array.from(node.content.querySelectorAll('li,p'),el=>{
   if(el.parentElement?.closest('li'))return ''
   const label=el.querySelector('strong')?.textContent.trim(),text=el.textContent.trim()
   return label&&text.startsWith(label+'：')?label+'｜'+text.slice(label.length+1):text
  }).filter(Boolean)
 })
}
function richSnapshot(){return pages.filter(pageContent).map(b=>({...b,html:sanitizeBody(b.html)}))}
const nowPage=()=>pages[cursor]||pages[0]

function detectCursorSection(){
 if(!rt||rt.isDestroyed)return cursor
 const pos=rt.state.selection.from
 let idx=-1,found=0
 rt.state.doc.forEach((node,offset)=>{
  if(node.type.name==='heading'&&node.attrs.level<=2)idx++
  if(offset<=pos)found=Math.max(0,idx)
 })
 return Math.min(Math.max(0,found),Math.max(0,pages.length-1))
}

function closeSecPermPop(){$('#secPermPop')?.remove()}
function openSecPermPop(idx,anchorEl){
 closeSecPermPop()
 const p=pages[idx]
 if(!p||!anchorEl||view.data?.readOnly)return
 const pop=document.createElement('div')
 pop.id='secPermPop'
 pop.className='sec-perm-pop'
 const scopeEl=$('#editor [name=scope]')
 const a={scope:scopeEl?scopeEl.value:'staff'}
 const fullName=ACL_TIERS.find(t=>t.scope===a.scope)?.label||scopeNames[a.scope]||'全体内部员工'
 pop.innerHTML=`<div class="sec-perm-pop-hd"><b>${esc((p.label||'未命名标题').slice(0,16))}</b><small class="muted">本节谁能看（只能比整篇更窄）</small></div>`+
  Object.entries(accessLabels).map(([k,v])=>{
   const label=k=='inherit'&&p.parent?.length?'继承上级':v
   const active=p.access==k
   const willConf=conflicts(a,{...p,access:k})
   return `<button type="button" class="sec-perm-opt ${active?'on':''} ${willConf?'is-disabled':''}" data-sec-pick="${idx}:${k}" ${willConf?`title="整篇只对「${esc(fullName)}」可见，章节不能比整篇更宽"`:''}><span>${esc(label)}${willConf?' <em class="err">(超出整篇范围)</em>':''}</span>${active?ic('check',14):''}</button>`
  }).join('')+
  (p.proof?`<div class="sec-perm-pop-ft"><button type="button" class="link blueText" data-r="secProof" data-value="${idx}">${ic('eye',13)}核对原页</button></div>`:'')
 document.body.append(pop)
 const rect=anchorEl.getBoundingClientRect()
 const pw=220,ph=pop.offsetHeight||230
 let left=rect.right+6
 if(left+pw>innerWidth-12)left=Math.max(12,rect.left-pw-6)
 let top=Math.min(innerHeight-ph-12,Math.max(12,rect.top-8))
 pop.style.left=left+'px';pop.style.top=top+'px'
}

function decorateHeadings(){
 const pm=$('#paper .ProseMirror'),layer=$('#headBadges')
 if(!pm||!layer)return
 const scopeEl=$('#editor [name=scope]')
 const a={scope:scopeEl?scopeEl.value:'staff'}
 const heads=Array.from(pm.children).filter(el=>/^H[12]$/.test(el.tagName))
 const liveDoc=view.data?.baseVer&&view.data?.id?doc(view.data.id):null
 layer.innerHTML=heads.map((h,i)=>{
  const p=pages[i]
  if(!p)return ''
  if(liveDoc){
   const liveSec=(liveDoc.blocks||[]).find(x=>x.uid===p.uid||x.label===p.label)
   const secChanged=!liveSec||readPlain(liveSec.html)!==readPlain(p.html)||ruleName(liveSec)!==ruleName(p)
   h.toggleAttribute('data-rev-changed',secChanged)
  }
  const hasRule=rulesOf(p).length>0,isConf=conflicts(a,p)
  if(!hasRule&&!isConf)return ''
  const top=Math.max(4,h.offsetTop+3)
  return `<button type="button" class="head-badge-pill ${isConf?'is-conf':''}" style="top:${top}px" data-sec-pop-open="${i}" data-value="${i}" data-sec-badge="${esc(isConf?'范围冲突':ruleName(p))}" title="点击调整本节谁能看">🔒 ${esc(isConf?'范围冲突':ruleName(p))}</button>`
 }).join('')
}

function refreshList(){
 const scopeEl=$('#editor [name=scope]')
 const a={scope:scopeEl?scopeEl.value:'staff'}
 const restrictedCnt=pages.filter(p=>rulesOf(p).length).length
 const canEditSec=!view.data?.readOnly&&view.data?.contentMode!=='import'
 if($('#countPages'))$('#countPages').innerHTML=`<small class="muted">${pages.length} 节${restrictedCnt?' · '+restrictedCnt+' 设限':''}</small>`
 if($('#pageList'))$('#pageList').innerHTML=pages.map((p,i)=>{
  const isConf=conflicts(a,p),hasRule=rulesOf(p).length>0
  return `<div class="toc-sec-item ${i==cursor?'chosen':''} ${isConf?'conflict':''} ${hasRule?'has-rule':''} ${p.excluded?'is-excluded':''}">
   <button type="button" class="toc-sec-btn" data-r="jumpSec" data-value="${i}"><span>${String(i+1).padStart(2,'0')}</span><b title="${esc(p.label||'未命名标题')}">${esc(p.label||'未命名标题')}</b></button>
   ${!view.data?.readOnly&&hasRule?`<button type="button" class="toc-lock-btn is-set ${isConf?'is-conf':''}" data-sec-pop-open="${i}" title="当前：${esc(ruleName(p))}（点击修改）" aria-label="设置第 ${i+1} 节可见范围">${ic('lock-keyhole',11)}<span>${esc(isConf?'冲突':ruleName(p))}</span></button>`:''}
   ${!view.data?.readOnly?`<div class="toc-sec-ops">
    ${canEditSec&&i>0?`<button type="button" class="toc-op-btn" data-r="moveSecUp" data-value="${i}" title="上移本节" aria-label="上移第 ${i+1} 节">${ic('arrow-up',12)}</button>`:''}
    ${canEditSec&&i<pages.length-1?`<button type="button" class="toc-op-btn" data-r="moveSecDown" data-value="${i}" title="下移本节" aria-label="下移第 ${i+1} 节">${ic('arrow-down',12)}</button>`:''}
    ${canEditSec?`<button type="button" class="toc-op-btn" data-r="renameSec" data-value="${i}" title="重命名本节" aria-label="重命名第 ${i+1} 节">${ic('pencil-line',12)}</button>`:''}
    ${canEditSec&&pages.length>1?`<button type="button" class="toc-op-btn is-del" data-r="delSec" data-value="${i}" title="删除本节" aria-label="删除第 ${i+1} 节">${ic('trash-2',12)}</button>`:''}
    <button type="button" class="toc-op-btn ${hasRule?'is-lock-set':''} ${isConf?'is-del':''}" data-sec-pop-open="${i}" title="${hasRule?'当前：'+esc(ruleName(p))+'（点击修改）':'设置本节谁能看'}" aria-label="设置第 ${i+1} 节可见范围">${ic('lock-keyhole',12)}</button>
   </div>`:''}
  </div>`
 }).join('')
 if($('#rhelp'))$('#rhelp').innerHTML=richInvalid({...a,blocks:pages})?`<span class="err">${ic('triangle-alert',14)} 有章节的可见范围超出了整篇，请点锁标调整</span>`:''
 decorateHeadings()
 if(typeof updateEditorAiWidgets==='function')updateEditorAiWidgets()
}

function focusSectionInEditor(idx,scroll=true){
 cursor=Math.max(0,Math.min(pages.length-1,idx))
 if(view.data)view.data._restoreCursor=cursor
 if(!rt||rt.isDestroyed)return
 let hCount=0,targetPos=1
 rt.state.doc.forEach((node,offset)=>{
  if(node.type.name==='heading'&&node.attrs.level<=2){
   if(hCount===cursor)targetPos=offset+node.nodeSize+1
   hCount++
  }
 })
 const clamped=Math.min(Math.max(1,targetPos),rt.state.doc.content.size)
 refreshList()
 rt.commands.setTextSelection(clamped)
 if(scroll){
  const heads=Array.from($('#paper .ProseMirror')?.children||[]).filter(el=>/^H[12]$/.test(el.tagName))
  heads[cursor]?.scrollIntoView({behavior:'auto',block:'nearest'})
  if(!view.data?.readOnly)rt.view.focus()
 }
}

/* ========== 飞书风格高级内容块与流程图引擎 ========== */
const FLOWCHART_PRESETS=[
 {id:'delivery',name:'交付六步闭环流程',dir:'TD',title:'新车交付标准六步流程',flow:'A([客户到店签到]) -> B[核对订单与证件材料]\nB -> C{是否本人提车?}\nC |是| D[现场验车与附件核对]\nC |委托/单位| E[专员复核代办资料]\nE -> D\nD -> F[激活数字钥匙与车控]\nF -> G([完成交付与回访建档])'},
 {id:'objection',name:'客户异议判断树',dir:'TD',title:'冬季续航与改款异议应对流程',flow:'A([客户提出异议]) -> B{异议核心关注点?}\nB |冬季续航| C[说明热泵管理与真实工况]\nB |担心改款| D[核算在手权益与交车周期]\nC -> E[对比同级实测并邀约试驾]\nD -> E\nE -> F([记录意向并跟进下订])'},
 {id:'approval',name:'知识分级审核流',dir:'LR',title:'知识分级发布流转',flow:'A([负责人起草]) -> B[编制组初审]\nB -> C{是否管理政策?}\nC |是| D[部门授权领导审批]\nC |否| F([审核发布生效])\nD -> E[专项终审]\nE -> F'},
 {id:'trouble',name:'故障排查升级路径',dir:'TD',title:'车机功能异常分级排查',flow:'A([接到客户报障]) -> B[核对车机软件版本]\nB -> C{重启车机是否恢复?}\nC |已恢复| D([记录并引导观察])\nC |未恢复| E[采集日志并升级技术专员]\nE -> F([输出临时规避或召回方案])'}
]

function demoIllustrationPng(title='示意图',sub='图文混排示例图'){
 try{
  const cv=document.createElement('canvas');cv.width=420;cv.height=240
  const ctx=cv.getContext('2d')
  const g=ctx.createLinearGradient(0,0,420,240)
  g.addColorStop(0,'#edf4ff');g.addColorStop(1,'#dbeafe')
  ctx.fillStyle=g;ctx.fillRect(0,0,420,240)
  ctx.strokeStyle='#93c5fd';ctx.lineWidth=2;ctx.strokeRect(14,14,392,212)
  ctx.fillStyle='#2054ed';ctx.beginPath();ctx.roundRect(148,54,124,64,12);ctx.fill()
  ctx.fillStyle='#ffffff';ctx.font='bold 18px sans-serif';ctx.textAlign='center'
  ctx.fillText('MI AUTO',210,92)
  ctx.fillStyle='#1e293b';ctx.font='bold 16px sans-serif';ctx.fillText(title,210,158)
  ctx.fillStyle='#475569';ctx.font='13px sans-serif';ctx.fillText(sub,210,186)
  return cv.toDataURL('image/png')
 }catch{return ''}
}

function parseFlowSpec(spec){
 const nodes=new Map(),edges=[]
 const ensureNode=(raw)=>{
  const t=raw.trim()
  let m=t.match(/^([A-Za-z0-9_]+)\s*\(\[(.+?)\]\)$/)
  if(m){if(!nodes.has(m[1]))nodes.set(m[1],{id:m[1],label:m[2].trim(),shape:'pill'});return m[1]}
  m=t.match(/^([A-Za-z0-9_]+)\s*\{(.+?)\}$/)
  if(m){if(!nodes.has(m[1]))nodes.set(m[1],{id:m[1],label:m[2].trim(),shape:'diamond'});return m[1]}
  m=t.match(/^([A-Za-z0-9_]+)\s*\[(.+?)\]$/)
  if(m){if(!nodes.has(m[1]))nodes.set(m[1],{id:m[1],label:m[2].trim(),shape:'rect'});return m[1]}
  const id=t.replace(/[^A-Za-z0-9_\u4e00-\u9fa5]/g,'')||('N'+(nodes.size+1))
  if(!nodes.has(id))nodes.set(id,{id,label:t,shape:'rect'})
  return id
 }
 String(spec||'').split(/\n+/).map(x=>x.trim()).filter(Boolean).forEach(line=>{
  const m=line.match(/^(.+?)\s*-+>\s*(?:\|([^|]+)\|\s*)?(.+)$/)
  if(m){
   const from=ensureNode(m[1]),to=ensureNode(m[3]),label=(m[2]||'').trim()
   edges.push({from,to,label})
  }else{
   ensureNode(line)
  }
 })
 if(!nodes.size)ensureNode('A([开始])')
 return {nodes:[...nodes.values()],edges}
}

let fcUidSeq=0
function renderFlowchartSvg(flowSpec,dir='TD'){
 const {nodes,edges}=parseFlowSpec(flowSpec)
 const indeg=new Map(nodes.map(n=>[n.id,0])),adj=new Map(nodes.map(n=>[n.id,[]]))
 edges.forEach(e=>{indeg.set(e.to,(indeg.get(e.to)||0)+1);adj.get(e.from)?.push(e.to)})
 const lvl=new Map(),q=nodes.filter(n=>(indeg.get(n.id)||0)===0).map(n=>n.id)
 if(!q.length)q.push(nodes[0].id)
 q.forEach(id=>lvl.set(id,0))
 const seen=new Set()
 while(q.length){
  const cur=q.shift();if(seen.has(cur))continue;seen.add(cur)
  const d=lvl.get(cur)||0
  for(const nxt of (adj.get(cur)||[])){
   if((lvl.get(nxt)??-1)<d+1)lvl.set(nxt,d+1)
   q.push(nxt)
  }
 }
 nodes.forEach((n,i)=>{if(!lvl.has(n.id))lvl.set(n.id,i)})
 const layers=[]
 nodes.forEach(n=>{const l=lvl.get(n.id)||0;layers[l]||=[];layers[l].push(n)})
 const nw=148,nh=46,gx=46,gy=48,pad=24
 const maxLane=Math.max(1,...layers.map(l=>l?.length||0))
 const isLR=dir==='LR'
 const totalW=isLR?(pad*2+layers.length*nw+(layers.length-1)*gx):(pad*2+maxLane*nw+(maxLane-1)*gx)
 const totalH=isLR?(pad*2+maxLane*nh+(maxLane-1)*gy):(pad*2+layers.length*nh+(layers.length-1)*gy)
 const pos=new Map()
 layers.forEach((arr,li)=>{
  if(!arr)return
  arr.forEach((n,idx)=>{
   if(isLR){
    const span=arr.length*nh+(arr.length-1)*gy,top=(totalH-span)/2
    pos.set(n.id,{x:pad+li*(nw+gx),y:top+idx*(nh+gy),w:nw,h:nh})
   }else{
    const span=arr.length*nw+(arr.length-1)*gx,left=(totalW-span)/2
    pos.set(n.id,{x:left+idx*(nw+gx),y:pad+li*(nh+gy),w:nw,h:nh})
   }
  })
 })
 const mid='fcArr_'+(++fcUidSeq)
 const edgeSvg=edges.map(e=>{
  const a=pos.get(e.from),b=pos.get(e.to);if(!a||!b)return ''
  const x1=isLR?a.x+a.w:a.x+a.w/2,y1=isLR?a.y+a.h/2:a.y+a.h
  const x2=isLR?b.x:b.x+b.w/2,y2=isLR?b.y+b.h/2:b.y
  const mx=(x1+x2)/2,my=(y1+y2)/2
  const d=isLR?`M${x1},${y1} C${mx},${y1} ${mx},${y2} ${x2},${y2}`:`M${x1},${y1} C${x1},${my} ${x2},${my} ${x2},${y2}`
  const lbl=e.label?`<rect x="${mx-24}" y="${my-10}" width="48" height="20" rx="10" fill="#ffffff" stroke="#cbd5e1"/><text x="${mx}" y="${my+4}" text-anchor="middle" font-size="11" fill="#475569">${esc(e.label.slice(0,6))}</text>`:''
  return `<path d="${d}" fill="none" stroke="#64748b" stroke-width="1.8" marker-end="url(#${mid})"/>${lbl}`
 }).join('')
 const nodeSvg=nodes.map(n=>{
  const p=pos.get(n.id),cx=p.x+p.w/2,cy=p.y+p.h/2
  const text=n.label.length>11?n.label.slice(0,10)+'…':n.label
  if(n.shape==='pill'){
   return `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="23" fill="#e6faf6" stroke="#0d9488" stroke-width="1.8"/><text x="${cx}" y="${cy+4}" text-anchor="middle" font-size="12.5" font-weight="600" fill="#0f5132">${esc(text)}</text>`
  }
  if(n.shape==='diamond'){
   const pts=`${cx},${p.y-4} ${p.x+p.w+6},${cy} ${cx},${p.y+p.h+4} ${p.x-6},${cy}`
   return `<polygon points="${pts}" fill="#fff7ed" stroke="#d97706" stroke-width="1.8"/><text x="${cx}" y="${cy+4}" text-anchor="middle" font-size="12" font-weight="600" fill="#92400e">${esc(text)}</text>`
  }
  return `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="9" fill="#eef4ff" stroke="#2563eb" stroke-width="1.6"/><text x="${cx}" y="${cy+4}" text-anchor="middle" font-size="12.5" font-weight="500" fill="#1e3a8a">${esc(text)}</text>`
 }).join('')
 return `<svg class="fc-flow-svg" viewBox="0 0 ${Math.max(320,totalW)} ${Math.max(120,totalH)}" width="100%" style="max-height:420px"><defs><marker id="${mid}" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,1 L7,4 L0,7 Z" fill="#64748b"/></marker></defs>${edgeSvg}${nodeSvg}</svg>`
}

function openFlowchartDesigner(initial={title:'业务流程图',dir:'TD',flow:FLOWCHART_PRESETS[0].flow},onApply){
 const st={title:initial.title||'业务流程图',dir:initial.dir==='LR'?'LR':'TD',flow:initial.flow||FLOWCHART_PRESETS[0].flow}
 const draw=()=>{
  const pv=$('#fcDesignerPv')
  if(pv)pv.innerHTML=renderFlowchartSvg(st.flow,st.dir)
 }
 openModal('可视化流程图编辑',`<div class="fc-des-grid">
  <div class="fc-des-left">
   <div class="row wrap" style="gap:6px;margin-bottom:8px">
    <small class="muted">一键套用示例：</small>
    ${FLOWCHART_PRESETS.map(p=>`<button type="button" class="chip" data-fc-preset="${p.id}">${esc(p.name)}</button>`).join('')}
   </div>
   ${field('流程图标题',`<input id="fcDesTitle" type="text" value="${esc(st.title)}" placeholder="例如：新车交付标准六步流程">`)}
   <div class="twocol" style="gap:8px">
    ${field('布局方向',`<select id="fcDesDir"><option value="TD" ${st.dir==='TD'?'selected':''}>竖向流程（自上而下）</option><option value="LR" ${st.dir==='LR'?'selected':''}>横向流程（从左到右）</option></select>`)}
    <div class="field"><span>快速追加节点</span><div class="row" style="gap:6px"><button type="button" class="outline slim" id="fcAddStepBtn">+ 步骤节点</button><button type="button" class="outline slim" id="fcAddCondBtn">+ 条件分支</button></div></div>
   </div>
   ${field('流程节点与连线（格式：A[步骤] -> B{判断} |是| C([结束])）',`<textarea id="fcDesCode" rows="8" style="font-family:monospace;font-size:12.5px">${esc(st.flow)}</textarea>`)}
   <div class="row spacing" style="margin-bottom:0"><button type="button" class="primary" id="fcDesSaveBtn">${ic('check',15)}应用流程图</button>${btn('close','取消','','outline')}</div>
  </div>
  <div class="fc-des-right"><div class="between" style="margin-bottom:8px"><b>实时效果预览</b><small class="muted">保存后嵌入正文并可二次编辑</small></div><div id="fcDesignerPv" class="fc-flow-canvas"></div></div>
 </div>`,true)
 draw()
 $('#fcDesTitle').oninput=e=>{st.title=e.target.value}
 $('#fcDesDir').onchange=e=>{st.dir=e.target.value;draw()}
 $('#fcDesCode').oninput=e=>{st.flow=e.target.value;draw()}
 $$('[data-fc-preset]').forEach(b=>b.onclick=()=>{
  const p=FLOWCHART_PRESETS.find(x=>x.id===b.dataset.fcPreset);if(!p)return
  st.title=p.title;st.dir=p.dir;st.flow=p.flow
  $('#fcDesTitle').value=st.title;$('#fcDesDir').value=st.dir;$('#fcDesCode').value=st.flow;draw()
 })
 $('#fcAddStepBtn').onclick=()=>{
  const n='S'+Math.floor(10+Math.random()*89)
  st.flow=(st.flow.trim()?st.flow.trim()+'\n':'')+`上一步 -> ${n}[新增操作节点]`
  $('#fcDesCode').value=st.flow;draw()
 }
 $('#fcAddCondBtn').onclick=()=>{
  const n='D'+Math.floor(10+Math.random()*89)
  st.flow=(st.flow.trim()?st.flow.trim()+'\n':'')+`上一步 -> ${n}{是否符合条件?}\n${n} |是| ${n}Y[执行处理]\n${n} |否| ${n}N([结束或升级])`
  $('#fcDesCode').value=st.flow;draw()
 }
 $('#fcDesSaveBtn').onclick=()=>{closeModal();onApply({...st})}
}

const CALLOUT_THEMES={
 info:{bg:'#f4f8ff',bd:'#d7e4ff',label:'核心提示',icon:'💡'},
 danger:{bg:'#fff5f5',bd:'#ffd5d5',label:'合规红线',icon:'⚠️'},
 speech:{bg:'#f0faf7',bd:'#c6ece0',label:'对客话术',icon:'💬'},
 warn:{bg:'#fffaf0',bd:'#fde3b8',label:'注意事项',icon:'📌'},
 neutral:{bg:'#f8fafc',bd:'#e2e8f0',label:'补充说明',icon:'📝'},
 success:{bg:'#f2fbf7',bd:'#c6f1df',label:'推荐做法',icon:'✅'}
}

const FeishuCallout=()=>V.Node.create({
 name:'feishuCallout',group:'block',content:'block+',defining:true,
 addAttributes(){
  return {
   theme:{default:'info',parseHTML:el=>el.getAttribute('data-theme')||'info',renderHTML:a=>({'data-theme':a.theme})},
   icon:{default:'💡',parseHTML:el=>el.getAttribute('data-icon')||'💡',renderHTML:a=>({'data-icon':a.icon})}
  }
 },
 parseHTML(){return [{tag:'div[data-type="feishu-callout"]'}]},
 renderHTML({HTMLAttributes}){return ['div',V.mergeAttributes(HTMLAttributes,{'data-type':'feishu-callout',class:'fc-callout'}),0]},
 addNodeView(){
  return ({node,getPos,editor})=>{
   const dom=document.createElement('div');dom.className='fc-callout fc-callout-nv';dom.setAttribute('data-type','feishu-callout')
   const applyTheme=(n)=>{
    const t=CALLOUT_THEMES[n.attrs.theme]||CALLOUT_THEMES.info
    dom.setAttribute('data-theme',n.attrs.theme||'info');dom.setAttribute('data-icon',n.attrs.icon||t.icon)
    iconSpan.textContent=n.attrs.icon||t.icon
   }
   const bar=document.createElement('div');bar.className='fc-blk-bar';bar.contentEditable='false'
   bar.innerHTML=Object.entries(CALLOUT_THEMES).map(([k,v])=>`<button type="button" data-theme-pick="${k}">${v.icon} ${v.label}</button>`).join('')+'<button type="button" data-blk-del="1">删块</button>'
   const rowEl=document.createElement('div');rowEl.className='fc-callout-row'
   const iconSpan=document.createElement('span');iconSpan.className='fc-callout-ico';iconSpan.contentEditable='false'
   const contentDOM=document.createElement('div');contentDOM.className='fc-callout-body'
   rowEl.append(iconSpan,contentDOM);dom.append(bar,rowEl)
   applyTheme(node)
   bar.addEventListener('mousedown',e=>e.preventDefault())
   bar.addEventListener('click',e=>{
    const tk=e.target.closest('[data-theme-pick]')?.dataset.themePick
    if(tk&&typeof getPos==='function'){
     const pos=getPos();const t=CALLOUT_THEMES[tk]
     editor.view.dispatch(editor.state.tr.setNodeMarkup(pos,null,{theme:tk,icon:t.icon}))
     return
    }
    if(e.target.closest('[data-blk-del]')&&typeof getPos==='function'){
     const pos=getPos();editor.chain().focus().deleteRange({from:pos,to:pos+node.nodeSize}).run()
    }
   })
   return {dom,contentDOM,update(up){if(up.type.name!==this.name&&up.type!==node.type)return false;node=up;applyTheme(up);return true},ignoreMutation:m=>!contentDOM.contains(m.target)}
  }
 }
})

const FeishuToggle=()=>V.Node.create({
 name:'feishuToggle',group:'block',content:'block+',defining:true,
 addAttributes(){
  return {
   title:{default:'点击展开详细说明',parseHTML:el=>el.getAttribute('data-title')||'点击展开详细说明',renderHTML:a=>({'data-title':a.title})},
   open:{default:'true',parseHTML:el=>el.getAttribute('data-open')||'true',renderHTML:a=>({'data-open':a.open})}
  }
 },
 parseHTML(){return [{tag:'div[data-type="feishu-toggle"]'}]},
 renderHTML({HTMLAttributes}){return ['div',V.mergeAttributes(HTMLAttributes,{'data-type':'feishu-toggle',class:'fc-toggle'}),0]},
 addNodeView(){
  return ({node,getPos,editor})=>{
   const dom=document.createElement('div');dom.className='fc-toggle fc-toggle-nv';dom.setAttribute('data-type','feishu-toggle')
   const head=document.createElement('div');head.className='fc-toggle-hd';head.contentEditable='false'
   const arrow=document.createElement('button');arrow.type='button';arrow.className='fc-toggle-btn';arrow.textContent='▾'
   const titleInp=document.createElement('input');titleInp.type='text';titleInp.className='fc-toggle-title';titleInp.placeholder='输入折叠面板标题…'
   const delBtn=document.createElement('button');delBtn.type='button';delBtn.className='fc-toggle-del';delBtn.textContent='删除'
   head.append(arrow,titleInp,delBtn)
   const contentDOM=document.createElement('div');contentDOM.className='fc-toggle-body'
   dom.append(head,contentDOM)
   const sync=(n)=>{
    const isOpen=n.attrs.open!=='false'
    dom.setAttribute('data-open',isOpen?'true':'false');dom.setAttribute('data-title',n.attrs.title||'')
    arrow.textContent=isOpen?'▾':'▸';contentDOM.hidden=!isOpen
    if(document.activeElement!==titleInp)titleInp.value=n.attrs.title||''
   }
   sync(node)
   arrow.onclick=()=>{if(typeof getPos==='function')editor.view.dispatch(editor.state.tr.setNodeMarkup(getPos(),null,{...node.attrs,open:node.attrs.open==='false'?'true':'false'}))}
   titleInp.oninput=()=>{if(typeof getPos==='function')editor.view.dispatch(editor.state.tr.setNodeMarkup(getPos(),null,{...node.attrs,title:titleInp.value}))}
   delBtn.onclick=()=>{if(typeof getPos==='function'){const pos=getPos();editor.chain().focus().deleteRange({from:pos,to:pos+node.nodeSize}).run()}}
   return {dom,contentDOM,update(up){if(up.type!==node.type)return false;node=up;sync(up);return true},ignoreMutation:m=>!contentDOM.contains(m.target)}
  }
 }
})

const FeishuColumn=()=>V.Node.create({
 name:'feishuColumn',content:'block+',isolating:true,
 parseHTML(){return [{tag:'div[data-type="feishu-column"]'}]},
 renderHTML({HTMLAttributes}){return ['div',V.mergeAttributes(HTMLAttributes,{'data-type':'feishu-column',class:'fc-col'}),0]}
})

const FeishuColumns=()=>V.Node.create({
 name:'feishuColumns',group:'block',content:'feishuColumn+',defining:true,
 addAttributes(){
  return {layout:{default:'left-img',parseHTML:el=>el.getAttribute('data-layout')||'left-img',renderHTML:a=>({'data-layout':a.layout})}}
 },
 parseHTML(){return [{tag:'div[data-type="feishu-columns"]'}]},
 renderHTML({HTMLAttributes}){return ['div',V.mergeAttributes(HTMLAttributes,{'data-type':'feishu-columns',class:'fc-cols'}),0]},
 addNodeView(){
  return ({node,getPos,editor})=>{
   const dom=document.createElement('div');dom.className='fc-cols fc-cols-nv';dom.setAttribute('data-type','feishu-columns')
   const bar=document.createElement('div');bar.className='fc-blk-bar';bar.contentEditable='false'
   bar.innerHTML='<button type="button" data-col-lay="left-img">左图右文</button><button type="button" data-col-lay="right-img">右图左文</button><button type="button" data-col-lay="two-col">双栏并排</button><button type="button" data-col-lay="three-col">三栏并排</button><button type="button" data-col-img="1">🖼️ 插入配图</button><button type="button" data-blk-del="1">删块</button>'
   const contentDOM=document.createElement('div');contentDOM.className='fc-cols-grid'
   dom.append(bar,contentDOM)
   const sync=(n)=>dom.setAttribute('data-layout',n.attrs.layout||'left-img')
   sync(node)
   bar.addEventListener('mousedown',e=>e.preventDefault())
   bar.addEventListener('click',e=>{
    const lay=e.target.closest('[data-col-lay]')?.dataset.colLay
    if(lay&&typeof getPos==='function'){editor.view.dispatch(editor.state.tr.setNodeMarkup(getPos(),null,{layout:lay}));return}
    if(e.target.closest('[data-col-img]')&&typeof getPos==='function'){
     const src=demoIllustrationPng('图文混排示意','可点击替换本地实拍图')
     if(src){const pos=getPos();editor.chain().focus().insertContentAt(pos+2,{type:'image',attrs:{src,alt:'图文混排配图',width:'100%',layout:'center'}}).run()}
     return
    }
    if(e.target.closest('[data-blk-del]')&&typeof getPos==='function'){const pos=getPos();editor.chain().focus().deleteRange({from:pos,to:pos+node.nodeSize}).run()}
   })
   return {dom,contentDOM,update(up){if(up.type!==node.type)return false;node=up;sync(up);return true},ignoreMutation:m=>!contentDOM.contains(m.target)}
  }
 }
})

const FeishuFlowchart=()=>V.Node.create({
 name:'feishuFlowchart',group:'block',atom:true,draggable:true,
 addAttributes(){
  return {
   title:{default:'业务流程图',parseHTML:el=>el.getAttribute('data-title')||'业务流程图',renderHTML:a=>({'data-title':a.title})},
   dir:{default:'TD',parseHTML:el=>el.getAttribute('data-dir')||'TD',renderHTML:a=>({'data-dir':a.dir})},
   flow:{default:FLOWCHART_PRESETS[0].flow,parseHTML:el=>el.getAttribute('data-flow')||FLOWCHART_PRESETS[0].flow,renderHTML:a=>({'data-flow':a.flow})}
  }
 },
 parseHTML(){return [{tag:'div[data-type="feishu-flowchart"]'}]},
 renderHTML({HTMLAttributes}){return ['div',V.mergeAttributes(HTMLAttributes,{'data-type':'feishu-flowchart',class:'fc-flow-box'})]},
 addNodeView(){
  return ({node,getPos,editor})=>{
   const dom=document.createElement('div');dom.className='fc-flow-box';dom.setAttribute('data-type','feishu-flowchart');dom.contentEditable='false'
   const render=()=>{
    dom.innerHTML=`<div class="fc-flow-hd"><div class="row" style="gap:6px"><span>🔀</span><b>${esc(node.attrs.title||'业务流程图')}</b><span class="tag blue">${node.attrs.dir==='LR'?'横向':'竖向'}</span></div><div class="row" style="gap:6px">${editor.isEditable?`<button type="button" class="outline slim" data-fc-edit="1">编辑流程图</button><button type="button" class="outline slim" data-fc-flip="1">切换方向</button><button type="button" class="link err" data-fc-del="1">删除</button>`:''}</div></div><div class="fc-flow-canvas">${renderFlowchartSvg(node.attrs.flow,node.attrs.dir)}</div>`
   }
   render()
   dom.addEventListener('click',e=>{
    if(!editor.isEditable||typeof getPos!=='function')return
    if(e.target.closest('[data-fc-edit]')){
     openFlowchartDesigner(node.attrs,next=>{
      const pos=getPos();editor.view.dispatch(editor.state.tr.setNodeMarkup(pos,null,next))
     })
    }else if(e.target.closest('[data-fc-flip]')){
     const pos=getPos();editor.view.dispatch(editor.state.tr.setNodeMarkup(pos,null,{...node.attrs,dir:node.attrs.dir==='LR'?'TD':'LR'}))
    }else if(e.target.closest('[data-fc-del]')){
     const pos=getPos();editor.chain().focus().deleteRange({from:pos,to:pos+node.nodeSize}).run()
    }
   })
   return {dom,update(up){if(up.type!==node.type)return false;node=up;render();return true},ignoreMutation:()=>true}
  }
 }
})

const FeishuImage=()=>V.Image.extend({
 addAttributes(){
  return {
   ...this.parent?.(),
   layout:{default:'center',parseHTML:el=>el.getAttribute('data-layout')||'center',renderHTML:a=>a.layout?{'data-layout':a.layout}:{}},
   width:{default:'100%',parseHTML:el=>el.getAttribute('data-width')||'100%',renderHTML:a=>a.width?{'data-width':a.width}:{}},
   caption:{default:'',parseHTML:el=>el.getAttribute('data-caption')||'',renderHTML:a=>a.caption?{'data-caption':a.caption}:{}}
  }
 }
}).configure({allowBase64:true})

function hydrateFeishuBlocks(root=document){
 root.querySelectorAll('[data-type="feishu-flowchart"]').forEach(el=>{
  if(el.closest('.ProseMirror'))return
  const title=el.getAttribute('data-title')||'业务流程图',dir=el.getAttribute('data-dir')||'TD',flow=el.getAttribute('data-flow')||''
  el.classList.add('fc-flow-box')
  el.innerHTML=`<div class="fc-flow-hd"><div class="row" style="gap:6px"><span>🔀</span><b>${esc(title)}</b></div><span class="tag gray">${dir==='LR'?'横向流程':'竖向流程'}</span></div><div class="fc-flow-canvas">${renderFlowchartSvg(flow,dir)}</div>`
 })
 root.querySelectorAll('[data-type="feishu-toggle"]').forEach(el=>{
  if(el.closest('.ProseMirror')||el.dataset.fcHydrated)return
  el.dataset.fcHydrated='1'
  const title=el.getAttribute('data-title')||'点击展开详情',isOpen=el.getAttribute('data-open')!=='false'
  const bodyHtml=el.innerHTML
  el.innerHTML=''
  const btnEl=document.createElement('button');btnEl.type='button';btnEl.className='fc-toggle-rd-hd'
  btnEl.innerHTML=`<span>${isOpen?'▾':'▸'}</span><b>${esc(title)}</b>`
  const body=document.createElement('div');body.className='fc-toggle-body';body.innerHTML=bodyHtml;body.hidden=!isOpen
  btnEl.onclick=()=>{body.hidden=!body.hidden;btnEl.querySelector('span').textContent=body.hidden?'▸':'▾'}
  el.append(btnEl,body)
 })
 root.querySelectorAll('[data-type="feishu-callout"]').forEach(el=>{
  if(el.closest('.ProseMirror')||el.dataset.fcHydrated)return
  el.dataset.fcHydrated='1'
  const ico=el.getAttribute('data-icon')||'💡'
  const body=document.createElement('div');body.className='fc-callout-body';body.innerHTML=el.innerHTML
  const rowEl=document.createElement('div');rowEl.className='fc-callout-row'
  const sp=document.createElement('span');sp.className='fc-callout-ico';sp.textContent=ico
  rowEl.append(sp,body);el.innerHTML='';el.append(rowEl)
 })
 root.querySelectorAll('.rtext table').forEach(tbl=>{
  if(tbl.closest('.ProseMirror')||tbl.parentElement?.classList.contains('fc-tbl-scroll'))return
  const wrap=document.createElement('div');wrap.className='fc-tbl-scroll'
  tbl.parentNode.insertBefore(wrap,tbl);wrap.appendChild(tbl)
 })
}

const SLASH_ITEMS=[
 {id:'callout',cat:'飞书高级块',icon:'💡',label:'高亮提示块',desc:'可切换蓝/黄/绿/红主题与直接编辑',run:ed=>ed.chain().focus().insertContent({type:'feishuCallout',attrs:{theme:'info',icon:'💡'},content:[{type:'paragraph',content:[{type:'text',text:'在这里输入重点提示或业务口诀…'}]}]}).run()},
 {id:'toggle',cat:'飞书高级块',icon:'▾',label:'折叠面板',desc:'可收起/展开的补充细节块',run:ed=>ed.chain().focus().insertContent({type:'feishuToggle',attrs:{title:'点击展开补充说明与计算示例',open:'true'},content:[{type:'paragraph',content:[{type:'text',text:'折叠区正文内容支持直接编辑…'}]}]}).run()},
 {id:'flowchart',cat:'飞书高级块',icon:'🔀',label:'业务流程图',desc:'可视化节点编辑，支持横/竖自动排版',run:ed=>openFlowchartDesigner(FLOWCHART_PRESETS[0],next=>ed.chain().focus().insertContent({type:'feishuFlowchart',attrs:next}).run())},
 {id:'colsLeftImg',cat:'图文混排与布局',icon:'🖼️',label:'左图右文混排',desc:'左侧配图 + 右侧要点说明（两栏均支持直接编辑）',run:ed=>{const src=demoIllustrationPng('左侧重点配图','点击顶部栏可更换本地图片');ed.chain().focus().insertContent({type:'feishuColumns',attrs:{layout:'left-img'},content:[{type:'feishuColumn',content:[src?{type:'image',attrs:{src,alt:'左侧配图',width:'100%',layout:'center'}}:{type:'paragraph',content:[{type:'text',text:'（在此插入图片）'}]}]},{type:'feishuColumn',content:[{type:'heading',attrs:{level:3},content:[{type:'text',text:'要点说明'}]},{type:'bulletList',content:[{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'第一条核心说明，可直接修改文字'}]}]},{type:'listItem',content:[{type:'paragraph',content:[{type:'text',text:'第二条操作注意点'}]}]}]}]}]}).run()}},
 {id:'colsRightImg',cat:'图文混排与布局',icon:'🖼️',label:'右图左文混排',desc:'左侧说明 + 右侧示意图，适合车型/验车对比',run:ed=>{const src=demoIllustrationPng('右侧示意配图','点击顶部栏可更换本地图片');ed.chain().focus().insertContent({type:'feishuColumns',attrs:{layout:'right-img'},content:[{type:'feishuColumn',content:[{type:'heading',attrs:{level:3},content:[{type:'text',text:'核心步骤说明'}]},{type:'paragraph',content:[{type:'text',text:'结合右侧示意图，向客户直观讲解检查要点与交付标准。'}]}]},{type:'feishuColumn',content:[src?{type:'image',attrs:{src,alt:'右侧配图',width:'100%',layout:'center'}}:{type:'paragraph',content:[{type:'text',text:'（在此插入图片）'}]}]}]}).run()}},
 {id:'colsTwo',cat:'图文混排与布局',icon:'▥',label:'双栏对比排版',desc:'左右等宽双栏，适合新旧/方案对比',run:ed=>ed.chain().focus().insertContent({type:'feishuColumns',attrs:{layout:'two-col'},content:[{type:'feishuColumn',content:[{type:'paragraph',content:[{type:'text',text:'左栏内容…'}]}]},{type:'feishuColumn',content:[{type:'paragraph',content:[{type:'text',text:'右栏内容…'}]}]}]}).run()},
 {id:'table',cat:'结构与媒体',icon:'📊',label:'数据表格（首行冻结）',desc:'3×3 表头表格，阅读时自动支持首行冻结',run:ed=>ed.chain().focus().insertTable({rows:3,cols:3,withHeaderRow:true}).run()},
 {id:'task',cat:'结构与媒体',icon:'☑️',label:'待办检查清单',desc:'带勾选框的核验列表',run:ed=>ed.chain().focus().toggleTaskList().run()},
 {id:'code',cat:'结构与媒体',icon:'💻',label:'代码块 / 规则块',desc:'等宽展示校验规则或指令',run:ed=>ed.chain().focus().toggleCodeBlock().run()},
 {id:'image',cat:'结构与媒体',icon:'📷',label:'本地图片（支持环绕缩放）',desc:'上传图片后点击图片可设置左/右图文环绕',run:()=>richAction('image')},
 {id:'hr',cat:'结构与媒体',icon:'—',label:'分割线',desc:'视觉分隔不同内容区块',run:ed=>ed.chain().focus().setHorizontalRule().run()}
]

let slashState={open:false,idx:0,fromSlash:false,slashFrom:0}
function closeSlashMenu(){slashState.open=false;$('#feishuSlashMenu')?.remove()}
function openSlashMenu(anchorEl=null,fromSlash=false,slashFrom=0){
 closeSlashMenu()
 if(!rt||rt.isDestroyed||view.data?.readOnly)return
 slashState={open:true,idx:0,fromSlash,slashFrom}
 const menu=document.createElement('div');menu.id='feishuSlashMenu';menu.className='fc-slash-menu'
 const groups=[...new Set(SLASH_ITEMS.map(x=>x.cat))]
 let gi=0
 menu.innerHTML=`<div class="fc-slash-hd">插入内容块 <small class="muted">↑↓ 选择 · 回车插入</small></div>`+
  groups.map(cat=>`<div class="fc-slash-cat">${cat}</div>`+SLASH_ITEMS.filter(x=>x.cat===cat).map(it=>{
   const curIdx=gi++
   return `<button type="button" class="fc-slash-opt ${curIdx===0?'on':''}" data-slash-idx="${curIdx}"><span>${it.icon}</span><div><b>${esc(it.label)}</b><small>${esc(it.desc)}</small></div></button>`
  }).join('')).join('')
 document.body.append(menu)
 let left=120,top=140
 if(anchorEl){
  const r=anchorEl.getBoundingClientRect();left=r.left;top=r.bottom+6
 }else{
  try{
   const coords=rt.view.coordsAtPos(rt.state.selection.from)
   left=coords.left;top=coords.bottom+6
  }catch{}
 }
 if(left+290>innerWidth-12)left=Math.max(12,innerWidth-302)
 if(top+340>innerHeight-12)top=Math.max(12,top-350)
 menu.style.left=left+'px';menu.style.top=top+'px'
 menu.addEventListener('mousedown',e=>e.preventDefault())
 menu.addEventListener('click',e=>{
  const b=e.target.closest('[data-slash-idx]');if(b)pickSlashItem(+b.dataset.slashIdx)
 })
}
function pickSlashItem(idx){
 const item=SLASH_ITEMS[idx]
 const st={...slashState}
 closeSlashMenu()
 if(!item||!rt||rt.isDestroyed)return
 if(st.fromSlash&&st.slashFrom>=0){
  try{rt.chain().focus().deleteRange({from:st.slashFrom,to:rt.state.selection.from}).run()}catch{}
 }
 item.run(rt)
}

function closeImgToolbar(){$('#fcImgBar')?.remove()}
function showImgToolbar(imgEl){
 closeImgToolbar()
 if(!imgEl||!rt||rt.isDestroyed||view.data?.readOnly)return
 const bar=document.createElement('div');bar.id='fcImgBar';bar.className='fc-img-bar'
 const curLay=imgEl.getAttribute('data-layout')||'center'
 const curW=imgEl.getAttribute('data-width')||'100%'
 bar.innerHTML=`
  <button type="button" class="${curLay==='left'?'on':''}" data-img-lay="left">左环绕</button>
  <button type="button" class="${curLay==='center'?'on':''}" data-img-lay="center">居中</button>
  <button type="button" class="${curLay==='right'?'on':''}" data-img-lay="right">右环绕</button>
  <i></i>
  ${['33%','50%','75%','100%'].map(w=>`<button type="button" class="${curW===w?'on':''}" data-img-w="${w}">${w}</button>`).join('')}
  <i></i>
  <button type="button" data-img-del="1" class="err">删除</button>
 `
 document.body.append(bar)
 const r=imgEl.getBoundingClientRect()
 bar.style.left=Math.min(innerWidth-340,Math.max(12,r.left))+'px'
 bar.style.top=Math.max(12,r.top-40)+'px'
 bar.addEventListener('mousedown',e=>e.preventDefault())
 bar.addEventListener('click',e=>{
  const lay=e.target.closest('[data-img-lay]')?.dataset.imgLay
  const w=e.target.closest('[data-img-w]')?.dataset.imgW
  if(lay){rt.chain().focus().updateAttributes('image',{layout:lay,width:lay!=='center'&&curW==='100%'?'50%':curW}).run();closeImgToolbar();return}
  if(w){rt.chain().focus().updateAttributes('image',{width:w}).run();closeImgToolbar();return}
  if(e.target.closest('[data-img-del]')){rt.chain().focus().deleteSelection().run();closeImgToolbar()}
 })
}

const AttachMetaExt=()=>V.Extension.create({
 name:'attachMeta',
 addGlobalAttributes(){
  return [{
   types:['paragraph','heading','bulletList','orderedList','blockquote','table','image'],
   attributes:{
    srcId:{default:null,parseHTML:el=>el.getAttribute('data-src-id'),renderHTML:a=>a.srcId?{'data-src-id':a.srcId}:{}},
    srcLoc:{default:null,parseHTML:el=>el.getAttribute('data-src-loc'),renderHTML:a=>a.srcLoc?{'data-src-loc':a.srcLoc}:{}},
    needsReview:{default:null,parseHTML:el=>el.getAttribute('data-needs-review'),renderHTML:a=>a.needsReview?{'data-needs-review':a.needsReview}:{}},
    aiPending:{default:null,parseHTML:el=>el.getAttribute('data-ai-pending'),renderHTML:a=>a.aiPending?{'data-ai-pending':a.aiPending}:{}},
    commentId:{default:null,parseHTML:el=>el.getAttribute('data-comment-id'),renderHTML:a=>a.commentId?{'data-comment-id':a.commentId}:{}}
   }
  }]
 }
})

function mountUnifiedEditor(focusIdx=0,scroll=false){
 rt?.destroy();rt=null;closeSlashMenu();closeImgToolbar()
 cursor=Math.max(0,Math.min(pages.length-1,focusIdx))
 const paper=$('#paper')
 if(!paper)return
 const ro=!!view.data?.readOnly
 rt=new V.Editor({
  element:paper,
  editable:!ro,
  content:blocksToUnifiedHtml(pages),
  extensions:[
   V.StarterKit.configure({link:{openOnClick:false,autolink:false,linkOnPaste:false},heading:{levels:[1,2,3,4]}}),
   V.TextStyleKit,V.TableKit.configure({table:{resizable:true}}),
   FeishuImage(),V.TextAlign.configure({types:['heading','paragraph']}),
   V.Highlight,V.Subscript,V.Superscript,V.TaskList,V.TaskItem.configure({nested:true}),
   FeishuCallout(),FeishuToggle(),FeishuColumn(),FeishuColumns(),FeishuFlowchart(),
   AttachMetaExt()
  ],
  editorProps:{
   attributes:{class:'rtext',lang:'zh-CN'},
   transformPastedHTML:sanitizeBody,
   handlePaste(_,e){return dropImage(e.clipboardData)},
   handleDrop(_,e){return dropImage(e.dataTransfer)},
   handleClick(_,__,e){
    const img=e.target?.closest?.('img')
    if(img)setTimeout(()=>showImgToolbar(img),0)
    else closeImgToolbar()
    return false
   },
   handleKeyDown(_,e){
    if(slashState.open){
     if(e.key==='Escape'){e.preventDefault();closeSlashMenu();return true}
     if(e.key==='ArrowDown'||e.key==='ArrowUp'){
      e.preventDefault()
      slashState.idx=(slashState.idx+(e.key==='ArrowDown'?1:-1)+SLASH_ITEMS.length)%SLASH_ITEMS.length
      $$('#feishuSlashMenu .fc-slash-opt').forEach((b,i)=>b.classList.toggle('on',i===slashState.idx))
      $('#feishuSlashMenu .fc-slash-opt.on')?.scrollIntoView({block:'nearest'})
      return true
     }
     if(e.key==='Enter'){e.preventDefault();pickSlashItem(slashState.idx);return true}
    }
    if(e.key==='/'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!ro){
     const pos=rt.state.selection.from
     const prev=pos>1?rt.state.doc.textBetween(pos-1,pos,''):''
     if(!prev||/\s/.test(prev))setTimeout(()=>openSlashMenu(null,true,pos),20)
    }else if(slashState.open&&!['Shift','Control','Meta','Alt'].includes(e.key)){
     closeSlashMenu()
    }
    return false
   }
  },
  onUpdate({editor}){
   dirty=true
   textEditedSinceStruct=true
   if(view.data)view.data.hasUserModified=true
   const aiAttr=rt?.state?.selection?.$from?.parent?.attrs?.aiPending
   if(aiAttr==='true'||aiAttr===true){
    try{rt.chain().updateAttributes(rt.state.selection.$from.parent.type.name,{aiPending:null}).run()}catch{}
   }
   pages=parseUnifiedToPages(editor.getHTML(),pages)
   cursor=detectCursorSection()
   toolState()
   refreshList()
   if(typeof scheduleReadiness==='function')scheduleReadiness()
   if(typeof scheduleRevBar==='function')scheduleRevBar()
  },
  onSelectionUpdate(){
   const next=detectCursorSection()
   if(next!==cursor){cursor=next;refreshList()}
   toolState()
  }
 })
 toolState()
 refreshList()
 if(scroll)focusSectionInEditor(cursor,true)
}

function toolState(){
 if(!rt||rt.isDestroyed)return
 if($('#nwords'))$('#nwords').textContent=rt.getText().replace(/\s/g,'').length+' 字'
 for(const e of $$('.editorbar button[data-r]')){
  const op=e.dataset.r,n=op.replace(/^toggle([A-Z])/,(_,x)=>x.toLowerCase())
  e.classList.toggle('sel',op.startsWith('toggle')?rt.isActive(n):['left','right','center'].includes(op)?rt.isActive({textAlign:op}):op=='link'?rt.isActive('link'):op=='table'?rt.isActive('table'):false)
 }
 if($('#heading'))$('#heading').value=rt.isActive('heading')?'h'+rt.getAttributes('heading').level:'p'
 if($('#fontSize'))$('#fontSize').value=rt.getAttributes('textStyle').fontSize||''
}
function dropImage(d){
 if(!d?.files.length)return false
 const img=[...d.files].find(f=>f.type.startsWith('image/'))
 if(img){insertPic(img);return true}
 return false
}
async function insertPic(f){
 const old=rt
 try{const src=await photoSrc(f);if(old===rt&&rt)rt.chain().focus().setImage({src,alt:f.name,layout:'center',width:'100%'}).run()}catch(e){toast(e.message)}
}
function audiencePreview(){
 const a=getDraft(),actor=$('#tryActor').value,mode=$('#tryMode').value
 $('#tryResult').innerHTML=!allows(scopeOf(a),actor)?empty('整篇不可见','该岗位不在整篇授权范围内。'):`<h2>${esc(a.title||'未命名知识')}</h2><p>${esc(a.answer)}</p>${steps(a)}${richRead(a,mode,actor)||'<p class="muted">本视角无可读图文。</p>'}`
 hydrateFeishuBlocks($('#tryResult'))
}

function richAction(op,v){
 if(op=='start')return openIngest({tab:'file',mode:'createImport'})
 if(op=='import')return openIngest({tab:'file',mode:view.p==='edit'?'replaceImport':'createImport'})
 if(op=='insertMenu'){return openSlashMenu($('#feishuInsBtn'),false,0)}
 if(op=='flowchart'){
  if(!rt)return
  return openFlowchartDesigner(FLOWCHART_PRESETS[0],next=>rt.chain().focus().insertContent({type:'feishuFlowchart',attrs:next}).run())
 }
 if(op=='colsLeftImg'){
  if(!rt)return
  return SLASH_ITEMS.find(x=>x.id==='colsLeftImg')?.run(rt)
 }
 if(op=='audience'){
  openModal('身份预览 · 当前草稿',row(rselect('tryActor',Object.fromEntries(Object.entries(roles).map(([k,r])=>[k,r[0]]))),rselect('tryMode',{article:'知识详情',course:'学习页',teacher:'讲师专页'}))+'<div id="tryResult" class="sample spacing"></div>',true)
  $('#tryActor').value=whoAmI();audiencePreview();return
 }
 if(op=='jumpSec'){
  if(view.data?.contentMode==='import'){
   cursor=Math.max(0,Math.min(pages.length-1,+v||0));refreshList()
   $(`[data-imp-sec="${cursor}"]`)?.scrollIntoView({behavior:'smooth',block:'nearest'})
   return
  }
  return focusSectionInEditor(+v,true)
 }
 if(op=='add'){
  pages.push(freshPage('<p></p>','新标题分节'))
  dirty=true;if(view.data)view.data.hasUserModified=true
  return mountUnifiedEditor(pages.length-1,true)
 }
 if(op=='moveSecUp'||op=='moveSecDown'){
  const i=+v,j=op=='moveSecUp'?i-1:i+1
  if(i<0||j<0||i>=pages.length||j>=pages.length)return
  pushDocUndo(op=='moveSecUp'?'上移章节':'下移章节')
  const [moved]=pages.splice(i,1)
  pages.splice(j,0,moved)
  dirty=true;if(view.data)view.data.hasUserModified=true
  return mountUnifiedEditor(j,true)
 }
 if(op=='renameSec'){
  const i=+v,b=pages[i];if(!b)return
  const next=prompt('修改本节标题：',b.label||'')
  if(next==null)return
  const trimmed=next.trim()
  if(!trimmed||trimmed===b.label)return
  pushDocUndo('重命名章节')
  b.label=trimmed
  dirty=true;if(view.data)view.data.hasUserModified=true
  return mountUnifiedEditor(i,false)
 }
 if(op=='delSec'){
  const i=+v,b=pages[i];if(!b||pages.length<=1)return
  if(!confirm(`确认删除章节「${b.label||'未命名标题'}」？可用 Ctrl/Cmd+Z 撤销。`))return
  pushDocUndo('删除章节')
  pages.splice(i,1)
  dirty=true;if(view.data)view.data.hasUserModified=true
  return mountUnifiedEditor(Math.min(i,pages.length-1),true)
 }
 if(op=='demo'){
  appendPages([freshPage('<p>邀请客户共同核对交付清单，逐项确认资料是否齐全。</p>','共同核对','示例 · 1'),freshPage('<p>核对版本、记录差异，用模拟编号 T-12 完成复核。</p>','技术复核','示例 · 2','tech'),freshPage('<p>模拟回访 C-12，练习核实进度与约定下次联系时间。</p>','回访练习','示例 · 2','support')])
  return
 }
 const idx=v!==''&&v!=null?+v:cursor
 if(op=='secProof'&&pages[idx]?.proof){
  const b=pages[idx]
  return openModal('核对原页',`<p class="muted">${esc(b.source)}</p><div class="proof"><img alt="原页图像" src="${esc(b.proof)}"><div class="rtext">${sanitizeBody(b.html)}</div></div>`,true)
 }
 if(op=='secSplit'){
  const b=pages[idx]
  if(!b)return
  const d=document.createElement('template');d.innerHTML=b.html
  const a=[...d.content.children].map(n=>n.outerHTML).filter(h=>pageContent({html:h}))
  if(a.length<2)return toast('请先在当前标题下用回车分成至少两段再拆分。')
  if(!confirm('将当前标题下内容拆成 '+a.length+' 个独立标题分节，并继承当前可见范围？'))return
  pushDocUndo('按段拆分')
  pages.splice(idx,1,...a.map((h,j)=>({...freshPage(h,(b.label||'正文')+' · '+(j+1),b.source),kind:b.kind,parent:rulesOf(b),scan:b.scan,proof:b.proof})))
  dirty=true;return mountUnifiedEditor(idx,true)
 }
 if(op=='undo'){
  if(docUndoStack.length&&(!textEditedSinceStruct||!rt?.can().undo())){
   if(performDocUndo())return
  }
  return rt?.chain().focus().undo().run()
 }
 if(!rt)return
 const run=()=>{rt.view.focus();return rt.chain().focus()}
 if(op=='link')return openModal('插入或编辑链接',field('网页地址',input('rurl',rt.getAttributes('link').href||'','https://…'))+rbutton('setlink','check','确认','primary'))
 if(op=='setlink'){
  const href=$('[name=rurl]').value.trim();if(!/^https?:\/\/[^\s]+$/i.test(href))return toast('请填写完整的 http 或 https 地址')
  closeModal();const x=run().extendMarkRange('link')
  return rt.state.selection.empty&&!rt.isActive('link')?x.insertContent('<a href="'+esc(href)+'">'+esc(href)+'</a>').run():x.setLink({href}).run()
 }
 if(op=='unlink')return run().extendMarkRange('link').unsetLink().run()
 if(op=='clear')return run().unsetAllMarks().clearNodes().run()
 if(op=='image'){const el=document.createElement('input');el.type='file';el.accept='image/png,image/jpeg,image/webp,image/gif';el.onchange=()=>el.files[0]&&insertPic(el.files[0]);el.click();return}
 if(op=='table'){
  if(!rt.isActive('table'))return run().insertTable({rows:3,cols:3,withHeaderRow:true}).run()
  return openModal('表格编辑',row(...Object.entries({addColumnAfter:'插入列',addRowAfter:'插入行',deleteColumn:'删除列',deleteRow:'删除行',mergeOrSplit:'合并 / 拆分',toggleHeaderRow:'切换表头',deleteTable:'删除表格'}).map(([k,label])=>rbutton('tableCmd','',label,'outline',k))))
 }
 if(op=='tableCmd'){closeModal();if(!run()[v]().run())toast('请先选中要操作的单元格');return}
 if(op=='source')return openModal('编辑整篇 HTML 源码',field('按 H1/H2 标题自动识别分节',area('rhtml',rt.getHTML(),'',12))+rbutton('applyHtml','check','应用','primary'),true)
 if(op=='applyHtml'){const s=sanitizeBody($('[name=rhtml]').value);closeModal();return rt.commands.setContent(s)}
 if(['left','center','right'].includes(op))return run().setTextAlign(op).run()
 if(/^(redo|toggle\w+|setHorizontalRule)$/.test(op))return run()[op]().run()
}

document.addEventListener('mousedown',e=>{if(e.target.closest('.editorbar button'))e.preventDefault()})
document.addEventListener('click',e=>{
 if(!e.target.closest('#feishuSlashMenu')&&!e.target.closest('#feishuInsBtn'))closeSlashMenu()
 if(!e.target.closest('#fcImgBar')&&!e.target.closest('#paper img'))closeImgToolbar()
 const pick=e.target.closest('[data-sec-pick]')
 if(pick){
  const [idx,rule]=pick.dataset.secPick.split(':')
  const scopeEl=$('#editor [name=scope]'),a={scope:scopeEl?scopeEl.value:'staff'}
  if(pages[+idx]){
   if(conflicts(a,{...pages[+idx],access:rule})){toast('章节可见范围不能比整篇更宽');return}
   pages[+idx].access=rule;dirty=true;if(view.data)view.data.hasUserModified=true
   refreshList();if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  }
  closeSecPermPop();return
 }
 const openPop=e.target.closest('[data-sec-pop-open]')
 if(openPop&&isOwner()&&!view.data?.readOnly){
  e.stopPropagation()
  openSecPermPop(+openPop.dataset.secPopOpen,openPop)
  return
 }
 if(!e.target.closest('#secPermPop'))closeSecPermPop()
 const el=e.target.closest('[data-r]')
 if(el&&isOwner())return richAction(el.dataset.r,el.dataset.value)
})
document.addEventListener('change',e=>{
 const el=e.target,{id,value:v}=el
 if(el.dataset.secRule!=null){
  const i=+el.dataset.secRule
  if(pages[i]){pages[i].access=v;dirty=true;refreshList()}
  return
 }
 if(['tryActor','tryMode'].includes(id))return audiencePreview()
 if(!rt||rt.isDestroyed)return
 if(id=='heading'){const cmd=rt.chain().focus();(v=='p'?cmd.setParagraph():cmd.setHeading({level:+v[1]})).run()}
 if(id=='fontSize'){const cmd=rt.chain().focus();(v?cmd.setFontSize(v):cmd.unsetFontSize()).run()}
 if(id=='rcolor')rt.chain().focus().setColor(v).run()
})
document.addEventListener('keydown',e=>{
 if(!modal&&view.p=='edit'&&(e.ctrlKey||e.metaKey)&&!e.shiftKey&&e.key.toLowerCase()=='z'&&e.target.closest('.ProseMirror')){
  if(docUndoStack.length&&(!textEditedSinceStruct||!rt?.can().undo())){
   e.preventDefault();e.stopImmediatePropagation()
   performDocUndo()
  }
 }
},true)
function appendPages(next){
 let pos=pages.length
 if(pages.length==1&&!pageContent(pages[0])&&!pages[0].label&&!rulesOf(pages[0]).length){pages=[];pos=0}
 pages.splice(pos,0,...next);dirty=true;mountUnifiedEditor(pages.length-1,true)
}
