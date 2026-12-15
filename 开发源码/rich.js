let rt=null,pages=[],cursor=0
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
 const root=V.purify.sanitize(html,{RETURN_DOM_FRAGMENT:true,ALLOWED_TAGS:'p br div span h1 h2 h3 h4 h5 h6 pre code b strong em i u s strike del mark sub sup blockquote ul ol li a table tbody thead tfoot tr th td colgroup col hr img label input'.split(' '),ALLOWED_ATTR:'href src alt title style colspan rowspan start width data-type data-checked data-colwidth checked type disabled'.split(' '),ALLOW_DATA_ATTR:false,ALLOW_ARIA_ATTR:false})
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
function readPlain(h){const t=document.createElement('template');t.innerHTML=h;return t.content.textContent.trim()}
const pageContent=b=>!!(readPlain(b.html)||/<(img|table|hr)\b/i.test(b.html))
const rulesOf=b=>[...new Set([...(b.parent||[]),b.access].filter(r=>r!='inherit'))]
const ruleName=b=>rulesOf(b).map(k=>accessLabels[k]).join(' ∩ ')||'继承整篇'
const blockVisible=(a,b,mode,actor)=>allows(scopeOf(a),actor)&&rulesOf(b).every(k=>k=='student'?mode=='course':k=='teacher'?mode=='teacher':allows(k,actor))
const conflicts=(a,b)=>!Object.keys(roles).some(r=>['course','teacher'].some(m=>blockVisible(a,b,m,r)))
const richInvalid=a=>(a.blocks||[]).some(b=>conflicts(a,b))
function richRead(a,mode='article',actor=whoAmI()){
 const blocks=(a?.blocks||[]).filter(b=>mode=='review'||(b.kind!=='steps'&&blockVisible(a,b,mode,actor)&&(mode!='teacher'||rulesOf(b).includes('teacher'))))
 if(!blocks.length)return ''
 const title=({review:'正文审核 · 含受限内容',teacher:'讲师专页',article:'正文内容',course:'课程资料'})[mode]
 const body=blocks.map(b=>`<div class="rblock">${row('<strong>'+esc(b.label||'正文')+'</strong>',rulesOf(b).length||mode=='review'?tag(ruleName(b),'purple'):'')}<div class="rtext">${sanitizeBody(b.html)}</div>${b.source&&mode=='review'?'<small>'+esc(b.source)+'</small>':''}</div>`).join('')
 return mode=='teacher'?'<details class="privateHandout"><summary>'+title+'</summary>'+body+'</details>':'<div class="rread"><h3>'+title+'</h3>'+body+'</div>'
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

/* ========== 统一单框连贯富文本画布（自动识别 H1/H2 标题生成左栏目录，按需弹出标题权限） ========== */
function richPanel(){
 return `<div class="writing-flow">
  <section class="panel unified-editor-wrap">
   <div class="sticky-toolbar-inner">
    <div class="rtbar editorbar">${rtools('undo:undo-2:撤销 redo:redo-2:重做 |')}${rselect('heading',{p:'正文',h1:'标题 1',h2:'标题 2（分节）',h3:'标题 3',h4:'标题 4'})}${rselect('fontSize',{'':'字号','12px':'12','14px':'14','16px':'16','18px':'18','22px':'22'})}${rtools('toggleBold:bold:粗体 toggleItalic:italic:斜体 toggleUnderline:underline:下划线 toggleHighlight:highlighter:高亮')}<input id="rcolor" aria-label="文字颜色" type="color" title="文字颜色" value="#f35d13">${rtools('clear:eraser:清除格式 | toggleBulletList:list:项目列表 toggleOrderedList:list-ordered:编号列表 toggleTaskList:list-checks:任务列表 toggleBlockquote:quote:引用 | link:link-2:链接 image:image-plus:插入图片 table:table-2:插入或编辑表格 source:code-xml:HTML源码')}</div>
   </div>
   <div class="unified-paper-shell">
    <div id="paper" class="unified-paper"></div>
    <div id="headBadges" class="head-badges-layer"></div>
   </div>
   <div class="rfoot unified-foot">
    <div class="row" style="gap:8px">${rbutton('add','plus','插入标题 (H2)','outline slim')}${rbutton('secSplit','scissors','按段拆分','outline slim')}</div>
    <div class="row" style="gap:10px"><span id="rhelp" class="rhelp" style="margin:0"></span><small class="muted" id="nwords">0 字</small></div>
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
 const used=new Set()
 return rawSecs.map((sec,idx)=>{
  let matchIdx=-1
  // 1) Prefer same index when label matches or section count unchanged
  if(prevPages[idx]&&!used.has(idx)&&(prevPages[idx].label===sec.label||rawSecs.length===prevPages.length))matchIdx=idx
  // 2) Otherwise match by exact label
  if(matchIdx<0)matchIdx=prevPages.findIndex((p,i)=>!used.has(i)&&p.label&&p.label===sec.label)
  // 3) Fallback to same index if unused
  if(matchIdx<0&&prevPages[idx]&&!used.has(idx))matchIdx=idx
  const prev=matchIdx>=0?(used.add(matchIdx),prevPages[matchIdx]):null
  const base=prev?{...prev}:freshPage('',sec.label)
  base.label=sec.label
  base.html=sec.nodes.join('')||'<p></p>'
  return base
 })
}

function richMount(){
 pages=structuredClone(view.data.blocks||[])
 if(!pages.length)pages=buildTemplateBlocks(view.data)
 if(tplOf(view.data).id==='sop'){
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
 cursor=0
 mountUnifiedEditor(0,false)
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
 if(!p||!anchorEl)return
 const pop=document.createElement('div')
 pop.id='secPermPop'
 pop.className='sec-perm-pop'
 const scopeEl=$('#editor [name=scope]')
 const a={scope:scopeEl?scopeEl.value:'staff'}
 pop.innerHTML=`<div class="sec-perm-pop-hd"><b>${esc((p.label||'未命名标题').slice(0,16))}</b><small class="muted">局部章节权限</small></div>`+
  Object.entries(accessLabels).map(([k,v])=>{
   const label=k=='inherit'&&p.parent?.length?'继承上级':v
   const active=p.access==k
   const willConf=conflicts(a,{...p,access:k})
   return `<button type="button" class="sec-perm-opt ${active?'on':''}" data-sec-pick="${idx}:${k}"><span>${esc(label)}${willConf?' <em class="err">(与整篇冲突)</em>':''}</span>${active?ic('check',14):''}</button>`
  }).join('')+
  (p.proof?`<div class="sec-perm-pop-ft"><button type="button" class="link blueText" data-r="secProof" data-value="${idx}">${ic('eye',13)}核对 PDF 原页</button></div>`:'')
 document.body.append(pop)
 const rect=anchorEl.getBoundingClientRect()
 const pw=206,ph=pop.offsetHeight||230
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
 layer.innerHTML=heads.map((h,i)=>{
  const p=pages[i]
  if(!p)return ''
  const hasRule=rulesOf(p).length>0,isConf=conflicts(a,p)
  if(!hasRule&&!isConf)return ''
  const top=Math.max(4,h.offsetTop+3)
  return `<button type="button" class="head-badge-pill ${isConf?'is-conf':''}" style="top:${top}px" data-sec-pop-open="${i}" data-value="${i}" data-sec-badge="${esc(isConf?'范围冲突':ruleName(p))}" title="点击调整本节可见范围">🔒 ${esc(isConf?'范围冲突':ruleName(p))}</button>`
 }).join('')
}

function refreshList(){
 const scopeEl=$('#editor [name=scope]')
 const a={scope:scopeEl?scopeEl.value:'staff'}
 const restrictedCnt=pages.filter(p=>rulesOf(p).length).length
 if($('#countPages'))$('#countPages').innerHTML=`<small class="muted">${pages.length} 节${restrictedCnt?' · '+restrictedCnt+' 设限':''}</small>`
 if($('#pageList'))$('#pageList').innerHTML=pages.map((p,i)=>{
  const isConf=conflicts(a,p),hasRule=rulesOf(p).length>0
  return `<div class="toc-sec-item ${i==cursor?'chosen':''} ${isConf?'conflict':''} ${hasRule?'has-rule':''}">
   <button type="button" class="toc-sec-btn" data-r="jumpSec" data-value="${i}"><span>${String(i+1).padStart(2,'0')}</span><b title="${esc(p.label||'未命名标题')}">${esc(p.label||'未命名标题')}</b></button>
   <button type="button" class="toc-lock-btn ${hasRule?'is-set':''} ${isConf?'is-conf':''}" data-sec-pop-open="${i}" title="${hasRule?'当前：'+esc(ruleName(p))+'（点击修改）':'设置本节局部权限'}" aria-label="设置第 ${i+1} 节权限">${ic('lock-keyhole',12)}${hasRule?`<span>${esc(isConf?'冲突':ruleName(p))}</span>`:''}</button>
  </div>`
 }).join('')
 if($('#rhelp'))$('#rhelp').innerHTML=richInvalid({...a,blocks:pages})?`<span class="err">${ic('triangle-alert',14)} 有标题与整篇密级冲突，请点右侧锁标调整</span>`:''
 decorateHeadings()
 if(typeof updateEditorAiWidgets==='function')updateEditorAiWidgets()
}

function focusSectionInEditor(idx,scroll=true){
 cursor=Math.max(0,Math.min(pages.length-1,idx))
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
  rt.view.focus()
 }
}

function mountUnifiedEditor(focusIdx=0,scroll=false){
 rt?.destroy();rt=null
 cursor=Math.max(0,Math.min(pages.length-1,focusIdx))
 const paper=$('#paper')
 if(!paper)return
 rt=new V.Editor({
  element:paper,
  content:blocksToUnifiedHtml(pages),
  extensions:[
   V.StarterKit.configure({link:{openOnClick:false,autolink:false,linkOnPaste:false},heading:{levels:[1,2,3,4]}}),
   V.TextStyleKit,V.TableKit.configure({table:{resizable:true}}),
   V.Image.configure({allowBase64:true}),V.TextAlign.configure({types:['heading','paragraph']}),
   V.Highlight,V.Subscript,V.Superscript,V.TaskList,V.TaskItem.configure({nested:true})
  ],
  editorProps:{attributes:{class:'rtext',lang:'zh-CN'},transformPastedHTML:sanitizeBody,handlePaste(_,e){return dropImage(e.clipboardData)},handleDrop(_,e){return dropImage(e.dataTransfer)}},
  onUpdate({editor}){
   dirty=true
   pages=parseUnifiedToPages(editor.getHTML(),pages)
   cursor=detectCursorSection()
   toolState()
   refreshList()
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
 for(const e of $$('.editorbar button')){
  const op=e.dataset.r,n=op.replace(/^toggle([A-Z])/,(_,x)=>x.toLowerCase())
  e.classList.toggle('sel',op.startsWith('toggle')?rt.isActive(n):['left','right','center'].includes(op)?rt.isActive({textAlign:op}):op=='link'?rt.isActive('link'):op=='table'?rt.isActive('table'):false)
 }
 if($('#heading'))$('#heading').value=rt.isActive('heading')?'h'+rt.getAttributes('heading').level:'p'
 if($('#fontSize'))$('#fontSize').value=rt.getAttributes('textStyle').fontSize||''
}
function dropImage(d){
 if(!d?.files.length)return false
 const img=[...d.files].find(f=>f.type.startsWith('image/'))
 if(img)insertPic(img);else toast('请使用「导入资料」解析文档')
 return true
}
async function insertPic(f){
 const old=rt
 try{const src=await photoSrc(f);if(old===rt&&rt)rt.chain().focus().setImage({src,alt:f.name}).run()}catch(e){toast(e.message)}
}
function audiencePreview(){
 const a=getDraft(),actor=$('#tryActor').value,mode=$('#tryMode').value
 $('#tryResult').innerHTML=!allows(scopeOf(a),actor)?empty('整篇不可见','该岗位不在整篇授权范围内。'):`<h2>${esc(a.title||'未命名知识')}</h2><p>${esc(a.answer)}</p>${steps(a)}${richRead(a,mode,actor)||'<p class="muted">本视角无可读图文。</p>'}`
}

function richAction(op,v){
 if(op=='start'){edit(null);if($('#editor'))openIngest();return}
 if(op=='import')return openIngest()
 if(op=='audience'){
  openModal('身份预览 · 当前草稿',row(rselect('tryActor',Object.fromEntries(Object.entries(roles).map(([k,r])=>[k,r[0]]))),rselect('tryMode',{article:'知识详情',course:'学习页',teacher:'讲师专页'}))+'<div id="tryResult" class="sample spacing"></div>',true)
  $('#tryActor').value=whoAmI();audiencePreview();return
 }
 if(op=='jumpSec')return focusSectionInEditor(+v,true)
 if(op=='add'){
  pages.push(freshPage('<p></p>','新标题分节'))
  dirty=true
  return mountUnifiedEditor(pages.length-1,true)
 }
 if(op=='demo'){
  appendPages([freshPage('<p>邀请客户共同核对交付清单，逐项确认资料是否齐全。</p>','共同核对','示例 · 1'),freshPage('<p>核对版本、记录差异，用模拟编号 T-12 完成复核。</p>','技术复核','示例 · 2','tech'),freshPage('<p>模拟回访 C-12，练习核实进度与约定下次联系时间。</p>','回访练习','示例 · 2','support')])
  return
 }
 const idx=v!==''&&v!=null?+v:cursor
 if(op=='secProof'&&pages[idx]?.proof){
  const b=pages[idx]
  return openModal('核对 PDF 原页',`<p class="muted">${esc(b.source)}</p><div class="proof"><img alt="PDF 页面图像" src="${esc(b.proof)}"><div class="rtext">${sanitizeBody(b.html)}</div></div>`,true)
 }
 if(op=='secSplit'){
  const b=pages[idx]
  if(!b)return
  const d=document.createElement('template');d.innerHTML=b.html
  const a=[...d.content.children].map(n=>n.outerHTML).filter(h=>pageContent({html:h}))
  if(a.length<2)return toast('请先在当前标题下用回车分成至少两段再拆分。')
  if(!confirm('将当前标题下内容拆成 '+a.length+' 个独立标题分节，并继承当前可见范围？'))return
  pages.splice(idx,1,...a.map((h,j)=>({...freshPage(h,(b.label||'正文')+' · '+(j+1),b.source),kind:b.kind,parent:rulesOf(b),scan:b.scan,proof:b.proof})))
  dirty=true;return mountUnifiedEditor(idx,true)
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
 if(/^(undo|redo|toggle\w+|setHorizontalRule)$/.test(op))return run()[op]().run()
}

document.addEventListener('mousedown',e=>{if(e.target.closest('.editorbar button'))e.preventDefault()})
document.addEventListener('click',e=>{
 const pick=e.target.closest('[data-sec-pick]')
 if(pick){
  const [idx,rule]=pick.dataset.secPick.split(':')
  if(pages[+idx]){pages[+idx].access=rule;dirty=true;refreshList()}
  closeSecPermPop();return
 }
 const openPop=e.target.closest('[data-sec-pop-open]')
 if(openPop&&isOwner()){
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
 if(id=='heading'){const cmd=rt.chain().focus();(v=='p'?cmd.setParagraph():cmd.setHeading({level:+v[1]})).run()}
 if(id=='fontSize'){const cmd=rt.chain().focus();(v?cmd.setFontSize(v):cmd.unsetFontSize()).run()}
 if(id=='rcolor')rt.chain().focus().setColor(v).run()
 if(['tryActor','tryMode'].includes(id))audiencePreview()
})
function appendPages(next){
 let pos=pages.length
 if(pages.length==1&&!pageContent(pages[0])&&!pages[0].label&&!rulesOf(pages[0]).length){pages=[];pos=0}
 pages.splice(pos,0,...next);dirty=true;mountUnifiedEditor(pages.length-1,true)
}
