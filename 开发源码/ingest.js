let incoming=[],incomingGroups=[],sessionNo=0,ingestTarget='body',ingestOpts={},pendingOrgPlan=null,csvBatch=[]
const ingestButton=(k,t,icon='',cls='outline')=>`<button type="button" class="${cls}" data-import="${k}">${icon?ic(icon,17):''}${t}</button>`
const ACCEPT_BY_KIND={
 all:'.pdf,.doc,.docx,.ppt,.pptx,.csv,.tsv,.html,.htm,.zip,.md,.markdown,.txt,.png,.jpg,.jpeg,.webp,.gif',
 pdf:'.pdf',
 docx:'.doc,.docx',
 pptx:'.ppt,.pptx',
 html:'.html,.htm,.zip',
 image:'.png,.jpg,.jpeg,.webp,.gif'
}
function hasBodyUserContent(list=pages){
 return (list||[]).some(b=>contentText(b.html||'')||/<(img|table|hr)\b/i.test(b.html||''))
}
function detectAttachmentKind(name=''){
 const ext=(name.split('.').pop()||'').toLowerCase()
 if(ext==='pdf')return 'pdf'
 if(ext==='doc'||ext==='docx')return 'docx'
 if(ext==='ppt'||ext==='pptx')return 'pptx'
 if(ext==='html'||ext==='htm'||ext==='zip')return 'html'
 if(['png','jpg','jpeg','webp','gif'].includes(ext))return 'image'
 if(['csv','tsv'].includes(ext))return 'csv'
 return 'text'
}

function openIngest(tabOrOpts='file',target='body'){
 const opts=typeof tabOrOpts==='object'&&tabOrOpts!==null?tabOrOpts:{tab:tabOrOpts,target}
 const tab=opts.tab||'file'
 ingestTarget=opts.target||'body'
 ingestOpts=opts
 csvBatch=[]
 pendingOrgPlan=null
 if(!opts.keepIncoming){incoming=[];incomingGroups=[]}
 sessionNo++
 const kindFilter=opts.kindFilter||'all'
 const accept=ACCEPT_BY_KIND[kindFilter]||ACCEPT_BY_KIND.all
 const curTplId=opts.targetTplId||tplOf(view.data||{}).id||'manual'
 const kindTip=kindFilter==='pdf'?'选择 PDF 文件（按页勾选，识别不清的页将转为图片待校对）':kindFilter==='docx'?'选择 Word 文档（.doc / .docx）':kindFilter==='pptx'?'选择 PPT 课件（自动跳过隐藏页与讲师备注）':kindFilter==='html'?'选择 HTML 课件或包含 HTML 的 ZIP 包':'支持 PDF · Word (.docx) · PPT (.pptx) · HTML 课件 · 图片 · CSV 批量 QA'
 const file=`<label class="dropzone">${ic('cloud-upload',32)}<strong>点击选择文件，或拖到这里</strong><span>${esc(kindTip)}</span><small>单文件不超过 25 MB，PDF 不超过 120 页。CSV 支持批量生成高频 QA 草稿。</small><input hidden type="file" id="uploadDoc" accept="${accept}" multiple></label><div class="row wrap spacing" style="gap:8px">${ingestButton('sampleCsv','载入 CSV 批量 QA 样例','table-2','light')}${ingestButton('samplePdf','载入演示 PDF 讲义','file-text','light')}${ingestButton('sampleInvoice','载入电子发票样例','file-check','light')}</div>`
 const url=`<div class="field"><span>飞书云文档或知识库链接</span><input id="feishuLink" type="url" placeholder="https://xxx.feishu.cn/wiki/… 或 /docx/…"></div><p id="linkInfo" class="muted">支持 docx 和 wiki 文档。${location.protocol=='file:'?'本地演示模式可直接载入模拟快照或粘贴正文，连接本机连接器后可读取实时文档。':'自动读取使用本机连接器的飞书授权。'}</p><div class="row wrap" style="gap:8px">${ingestButton('load','读取飞书文档','cloud-upload','primary')}${ingestButton('loadDemoFeishu','载入飞书演示快照','link-2','light')}${ingestButton('exported','选择导出文件','file-up')}</div><input type="file" id="uploadDoc" hidden accept=".pdf,.docx,.pptx,.html,.htm,.txt,.md">`
 const paste=`<div class="between wrap spacing"><b>${tab=='link'?'或粘贴有权使用的原文':'粘贴资料'}</b>${rselect('pasteFormat',{rich:'保留排版',html:'HTML 源码',md:'Markdown',txt:'纯文本'})}</div><div id="pasteBox" contenteditable="true" class="rtext" data-placeholder="从网页、飞书或 Word 复制图文到这里"></div>${ingestButton('parse','解析粘贴内容','scan-text',tab=='link'?'outline':'primary')}`

 openModal(opts.mode==='replaceImport'?'替换导入原件':'导入文件 / 飞书或批量 QA',`<div id="ingest" class="ingest-v3">
  <div class="row wrap" style="gap:6px;margin-bottom:10px">${Object.entries({file:['上传文件','file-up'],link:['飞书文档','link-2'],paste:['粘贴 / HTML','code-xml']}).map(([k,[s,icon]])=>ingestButton(k,s,icon,k==tab?'chip selected':'chip')).join('')}</div>
  <div id="intake">${tab=='file'?file:(tab=='link'?url:'')+paste}</div>
  <div id="intakeStatus" role="status"></div>
  <div id="parsed" data-cur-tpl="${esc(curTplId)}"></div>
 </div>`,true)
 $('.modal')?.classList.add('xlwide')

 const dz=$('.dropzone')
 if(dz){
  dz.ondragover=e=>{e.preventDefault();dz.classList.add('dragging')}
  dz.ondragleave=()=>dz.classList.remove('dragging')
  dz.ondrop=e=>{e.preventDefault();dz.classList.remove('dragging');if(e.dataTransfer.files?.length)parseIngest(e.dataTransfer.files)}
 }
 if($('#uploadDoc'))$('#uploadDoc').onchange=e=>e.target.files?.length&&parseIngest(e.target.files)
 if($('#feishuLink'))$('#feishuLink').oninput=e=>{
  try{const l=feishuInfo();$('#linkInfo').textContent=(l.includes('/wiki/')?'知识库节点':'新版文档')+' · '+l.split('/').at(-1)+'　已识别，点击「读取飞书文档」解析。'}
  catch{$('#linkInfo').textContent='请提供 https://…feishu.cn/docx/… 或 /wiki/… 链接。'}
 }
 if($('#pasteBox')){
  $('#pasteBox').ondrop=e=>e.preventDefault()
  $('#pasteBox').onpaste=e=>{
   e.preventDefault();const h=e.clipboardData.getData('text/html')
   if(h&&$('#pasteFormat').value=='rich')document.execCommand('insertHTML',false,sanitizeBody(h))
   else document.execCommand('insertText',false,e.clipboardData.getData('text/plain'))
  }
 }
 if(opts.preFile)parseIngest(opts.preFile)
 else if(opts.preParsed?.length){
  incoming=opts.preParsed
  incomingGroups=opts.preGroups||[{name:opts.preTitle||'已上传附件',kind:opts.preKind||'pdf',items:opts.preParsed}]
  renderParsedChoiceUI(opts.preTitle||'已上传附件',opts.preTitle||'已上传附件','已读取 '+opts.preParsed.length+' 节，请勾选需要插入的内容。')
 }else if(opts.preFeishuUrl){
  if($('#feishuLink'))$('#feishuLink').value=opts.preFeishuUrl
  parseIngest(null,false,{demoFeishuUrl:opts.preFeishuUrl})
 }
}

function feishuInfo(){
 const v=$('#feishuLink')?.value.trim()
 if(!v)return ''
 let u;try{u=new URL(v)}catch{}
 const m=u?.pathname.match(/^\/(wiki|docx)\/([a-zA-Z0-9_-]+)\/?$/)
 if(!u||!m||u.protocol!='https:'||!/(^|\.)feishu\.cn$/.test(u.hostname)||u.username||u.password||u.port)throw Error('请检查飞书链接，支持 docx 或 wiki。')
 return u.origin+'/'+m[1]+'/'+m[2]
}
const plainBody=t=>t.trim().split(/\n+/).map(p=>'<p>'+esc(p.trim())+'</p>').join('')
function divideSections(h,source){
 const d=document.createElement('template');d.innerHTML=sanitizeBody(h)
 for(const box of [...d.content.querySelectorAll('div')].reverse()){
  if(box.querySelector('h1,h2'))box.replaceWith(...box.childNodes)
 }
 const res=[];let chunk='',label=''
 function add(){if(label&&!pageContent({html:chunk}))chunk='<p>'+esc(label)+'</p>';if(pageContent({html:chunk}))res.push(freshPage(chunk,label||'正文 '+(res.length+1),source));chunk=''}
 for(const n of d.content.childNodes){
  if(/^H[12]$/.test(n.nodeName)){add();label=n.textContent.trim().slice(0,70);continue}
  chunk+=n.outerHTML||plainBody(n.textContent)
 }
 add();return res
}
async function photoSrc(f){
 if(!/^image\/(gif|jpeg|png|webp)$/i.test(f.type)||f.size>25*1024**2)throw Error('请选择 25 MB 内的 PNG、JPG、GIF 或 WebP 图片。')
 const im=await createImageBitmap(f),cv=document.createElement('canvas'),scale=Math.min(1,1680/Math.max(im.width,im.height))
 cv.width=Math.round(scale*im.width);cv.height=Math.round(scale*im.height)
 cv.getContext('2d').drawImage(im,0,0,cv.width,cv.height);im.close()
 return cv.toDataURL('image/webp',.87)
}
async function parsePdf(data,src,status){
 const pdf=V.pdf
 if(!pdf.GlobalWorkerOptions.workerSrc?.startsWith('blob:')){
  const bytes=Uint8Array.from(atob($('#pdfWorker').textContent),c=>c.charCodeAt(0))
  pdf.GlobalWorkerOptions.workerSrc=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}))
 }
 const job=pdf.getDocument({data,useSystemFonts:true,isEvalSupported:false,disableFontFace:false})
 try{
  const doc=await job.promise,all=[]
  if(doc.numPages>120)throw Error('单份 PDF 最多处理 120 页，请分批选择页码导入。')
  for(let n=1;n<=doc.numPages;n++){
   status('正在解析 PDF · '+n+' / '+doc.numPages+' 页')
   const p=await doc.getPage(n),items=(await p.getTextContent()).items
   let str='',y=null
   for(const t of items){
    if(!t.str)continue
    if(y!=null&&Math.abs(t.transform[5]-y)>Math.max(t.height*.5,3))str+='\n'
    str+=t.str+(t.hasEOL?'\n':'');y=t.transform[5]
   }
   const lowQuality=(typeof isLowQualityOcr==='function'&&isLowQualityOcr(str))
   const scan=!str.trim()||str.includes('\uFFFD')||lowQuality
   const cv=document.createElement('canvas'),orig=p.getViewport({scale:1}),vp=p.getViewport({scale:(scan?1550:760)/Math.max(orig.width,orig.height)})
   cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height)
   await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise
   const thumb=cv.toDataURL('image/jpeg',.84),label='第 '+n+' 页'
   // 识别不清 / 扫描页仅插入图片并标记待校对，绝不把乱码文本灌入正文
   const bodyHtml=scan?'<img src="'+thumb+'" alt="'+esc(src+' · '+label)+'">':plainBody(str)
   all.push({...freshPage(bodyHtml,label,src+' · '+label),thumb,scan,needsReview:scan,srcLoc:'p'+n})
   p.cleanup()
  }
  return all
 }finally{await job.destroy()}
}
function slides(data,src){
 let bytes=0
 const zip=V.unzipSync(new Uint8Array(data),{filter:x=>{
  if(!/^ppt\/(slides\/slide\d+\.xml|presentation\.xml|_rels\/presentation\.xml\.rels)$/.test(x.name))return false
  bytes+=x.originalSize
  if(bytes>20e6)throw Error('幻灯片过大，请分批导入。')
  return true
 }})
 function xmlAt(path){
  if(!zip[path])throw Error('缺少幻灯片或放映顺序，建议另存为 PPTX 再导入。')
  const xml=new DOMParser().parseFromString(V.strFromU8(zip[path]),'application/xml')
  if(xml.querySelector('parsererror'))throw Error('课件格式异常，请检查 PPTX 文件。')
  return xml
 }
 const rels=new Map()
 for(const link of xmlAt('ppt/_rels/presentation.xml.rels').getElementsByTagNameNS('*','Relationship')){
  const path=(link.getAttribute('Target')||'').replace(/^\/ppt\/|^\.\//,'')
  if(link.getAttribute('TargetMode')!=='External'&&/^slides\/slide\d+\.xml$/.test(path))
   rels.set(link.getAttribute('Id'),'ppt/'+path)
 }
 const list=xmlAt('ppt/presentation.xml').getElementsByTagNameNS('*','sldIdLst')[0]
 const items=[...(list?.children||[])].filter(x=>x.localName==='sldId')
 if(items.length>600)throw Error('课件超过 600 页，请分批导入。')
 return items.map((entry,i)=>{
  const id=[...entry.attributes].find(x=>x.localName==='id'&&x.namespaceURI)?.value
  const xml=xmlAt(rels.get(id))
  if(['0','false','off'].includes(xml.documentElement.getAttribute('show')))return null
  const text=[...xml.getElementsByTagNameNS('*','p')].map(n=>[...n.getElementsByTagNameNS('*','t')].map(x=>x.textContent).join('')).filter(Boolean)
  const name='幻灯片 '+(i+1)
  return {...freshPage(plainBody(text.join('\n')),name,src+' · '+name),noText:!text.length,srcLoc:'s'+(i+1)}
 }).filter(Boolean)
}

async function parseSingleAttachment(f,status){
 if(f.size>25*1024**2)throw Error(`「${f.name}」超过 25 MB，请拆分后重试。`)
 const kind=f.name.split('.').pop().toLowerCase()
 const src=f.name
 let out=[],note='',h='',realKind=detectAttachmentKind(src)
 if(kind=='pdf'){
  out=await parsePdf(await f.arrayBuffer(),src,status)
  note='有文本层的页面已转为段落；识别不清或扫描页以图片插入并标为「待校对」。'
 }else if(kind=='docx'){
  const result=await V.mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()},{externalFileAccess:false})
  h=result.value;note='已转换 Word 章节结构、列表、表格和图片。'
 }else if(kind=='pptx'){
  out=slides(await f.arrayBuffer(),src)
  note='已按放映顺序提取幻灯片文字，跳过隐藏页、废弃页与讲师备注。'
 }else if(kind=='zip'){
  const zip=V.unzipSync(new Uint8Array(await f.arrayBuffer()))
  const htmlEntry=Object.entries(zip).find(([k])=>/\.html?$/i.test(k))
  if(!htmlEntry)throw Error('ZIP 压缩包内未找到 .html 课件文件。')
  h=V.strFromU8(htmlEntry[1]);realKind='html';note='已从 ZIP 中提取 HTML 课件并清理脚本。'
 }else if(['png','webp','jpg','jpeg','gif'].includes(kind)){
  h='<img src="'+await photoSrc(f)+'">';note='图片已转为可插入正文图块。'
 }else if(['txt','md','markdown','html','htm'].includes(kind)){
  const t=await f.text();h=kind=='txt'?plainBody(t):kind.startsWith('ht')?t:V.marked.parse(t)
 }else throw Error('暂不支持该格式，旧版 Office 文件请另存为 docx 或 pptx。')
 if(h)out=divideSections(h,src)
 if(out.length>600)throw Error('单次超过 600 个章节，请分批导入。')
 out.forEach((b,i)=>{if(!b.srcLoc)b.srcLoc='s'+(i+1)})
 return {name:src,title:src.replace(/\.[^.]+$/,''),kind:realKind,items:out,note}
}

async function parseIngest(fileOrList,online=false,extra={}){
 const id=++sessionNo,check=()=>id==sessionNo&&$('#ingest'),status=s=>{if(!check())throw Error('取消');if($('#intakeStatus'))$('#intakeStatus').textContent=s}
 incoming=[];incomingGroups=[];if($('#parsed'))$('#parsed').innerHTML=''
 try{
  status('正在解析内容…')
  const files=fileOrList?(fileOrList instanceof FileList||Array.isArray(fileOrList)?[...fileOrList]:[fileOrList]):[]
  if(files.length===1&&['csv','tsv'].includes((files[0].name.split('.').pop()||'').toLowerCase())){
   return parseCsvQueue(await files[0].text(),files[0].name,status)
  }
  const url=extra.demoFeishuUrl||feishuInfo()
  if($('#feishuLink')&&!url&&!files.length&&!extra.demoFeishu)throw Error('请先填写飞书文档链接。')
  let title='',src='',note=''
  if(files.length){
   const expectedKind=ingestOpts.kindFilter
   for(const f of files){
    const detected=detectAttachmentKind(f.name)
    if(expectedKind&&expectedKind!=='all'&&expectedKind!==detected&&!(expectedKind==='docx'&&detected==='text')){
     toast('已按真实格式解析：'+f.name)
    }
    const res=await parseSingleAttachment(f,status)
    if(!check())return
    incomingGroups.push(res)
    incoming.push(...res.items)
    if(!title)title=res.title
    src=src?(src+' 等 '+files.length+' 份文件'):res.name
    note=res.note||note
   }
  }else if(extra.demoFeishu||extra.demoFeishuUrl){
   const fUrl=url||'https://mi.feishu.cn/wiki/YU7DriveRedline2026'
   const noPerm=/noauth|denied/i.test(fUrl)
   const items=[
    {...freshPage('<p>试驾发车前必须核验客户有效驾驶证原件并签署试驾协议，讲解辅助驾驶系统边界并演示接管方式。严禁使用“自动驾驶”“完全脱手”等违规表述。</p>','准备工作与安全红线',fUrl),srcLoc:'f1'},
    {...freshPage('<p>步骤一：核验驾照原件；步骤二：沿报备体验路线出发并演示辅助驾驶提示。</p>','标准执行步骤',fUrl),srcLoc:'f2'},
    ...(noPerm?[{...freshPage('<p></p>','内部车辆调度与标定参数（无权限）',fUrl),noPerm:true,srcLoc:'f3'}]:[{...freshPage('<p>完成试驾后引导客户填写试驾反馈，约定后续跟进时间。</p>','验收与跟进',fUrl),srcLoc:'f3'}])
   ]
   title=fUrl.split('/').at(-1)||'飞书文档快照'
   src=fUrl
   incomingGroups=[{name:title,kind:'feishu',url:fUrl,items,snapshotHash:'fs_'+items.length}]
   incoming=items
   note='已读取飞书文档快照（之后飞书原文更新不会自动改动正文）。'
  }else if(online){
   if(location.protocol=='file:')throw Error('当前为离线模式。可点击「载入飞书演示快照」体验，或粘贴正文 / 选择导出文件。')
   const r=await fetch('/api/feishu',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url})})
   const x=await r.json();if(!r.ok)throw Error(x.error||'飞书未授权')
   title=x.title||'飞书文档';src=url
   const items=divideSections(plainBody(x.content),url)
   incomingGroups=[{name:title,kind:'feishu',url,items,snapshotHash:'fs_'+items.length}]
   incoming=items
   note='已读取飞书文档快照，可在下方勾选章节转为正文。'
  }else{
   const p=$('#pasteBox'),s=p?.innerText.trim()||'',fmt=$('#pasteFormat')?.value||'rich'
   const h=fmt=='html'?s:fmt=='md'?V.marked.parse(s):fmt=='txt'?plainBody(s):(p?.innerHTML||'')
   const items=divideSections(h,url||'粘贴资料')
   title=items[0]?.label?.startsWith('正文 ')?'粘贴内容':(items[0]?.label||'粘贴内容')
   src=url||'粘贴资料'
   incomingGroups=[{name:src,kind:url?'feishu':'html',url:url||'',items}]
   incoming=items
   note='已按标题分段并清理脚本与外链资源。'
  }
  if(!check())return
  if(!incoming.some(b=>pageContent(b)||b.noPerm))throw Error('没有提取到可用内容，请检查文件或粘贴原文。')
  renderParsedChoiceUI(title,src,note)
 }catch(e){
  if(check())status(e.name=='PasswordException'?'文件已加密，请提供可读取的副本。':(e.message||'解析失败，请检查文件。'))
 }
}

function renderParsedChoiceUI(title,src,note){
 const docObj=view.data||{}
 const curScope=scopeOf(docObj)
 const rec=recommendKnowledgeType(incoming,incoming.length)
 const curTplId=ingestOpts.targetTplId||(view.p==='edit'?tplOf(docObj).id:rec.tplId)||'manual'
 const allowedRules=Object.entries(accessLabels).filter(([k])=>!conflicts({scope:curScope},{access:k}))
 $('#intake').hidden=true
 $('#intakeStatus').textContent=note||'请勾选需要保留到只读预览的页或章节。'
 let idxOffset=0
 const groupsHtml=incomingGroups.map(grp=>{
  const rows=grp.items.map(b=>{
   const i=idxOffset++
   const disabled=b.noText||b.noPerm
   const badge=b.noPerm?tag('你没有这一节的飞书权限','red'):b.scan||b.needsReview?tag('⚠ 识别不清 · 仅以图片预览','orange'):b.noText?tag('无可用文字','gray'):tag(readPlain(b.html).length+' 字','blue')
   return `<label class="importItem ${b.noPerm?'is-noperm':''}"><input type="checkbox" value="${i}" ${disabled?'disabled':'checked'}>${b.thumb?'<img src="'+b.thumb+'" alt="页面原图" title="点击放大">':''}<div><b>${esc(b.label)}</b>　${badge}<p>${esc(b.noPerm?'无权读取此节点，已跳过':b.needsReview?'识别质量不足，仅保留原页图片预览':readPlain(b.html).slice(0,140))}</p></div></label>`
  }).join('')
  return `<div class="ingest-grp"><div class="ingest-grp-hd"><b>${esc(grp.name)}</b><small class="muted">${grp.items.length} 页/节</small></div>${rows}</div>`
 }).join('')

 const tplOpts=TEMPLATE_LIST.map(t=>`<option value="${t.id}" ${curTplId===t.id?'selected':''}>${esc(t.name)}${t.id===rec.tplId?'（推荐）':''}</option>`).join('')
 $('#parsed').innerHTML=`
  <div class="between wrap spacing"><b>${esc(title||'解析结果')} · 共 ${incoming.length} 节</b>${row(ingestButton('all','全选','','link blueText'),ingestButton('none','清空','','link blueText'),ingestButton('textOnly','只选有文字的页','','link blueText'),ingestButton('retry','重新选择','','link'))}</div>
  <div id="choices">${groupsHtml}</div>
  <div class="ingest-footer">
   <div class="summary" style="margin:0 0 8px;padding:7px 10px;font-size:12px">导入后的内容将保持为<b>只读原件预览</b>，不进富文本正文涂改；进入详情页后可补充独立摘要与发布属性。</div>
   <div class="between wrap" style="gap:10px">
    <div class="row wrap" style="gap:10px">
     <label class="row" style="gap:5px;font-size:12.5px"><span class="muted">知识类型</span><select id="insertTargetTpl" style="width:auto;font-size:12.5px;padding:4px 8px">${tplOpts}</select></label>
     <label class="row" style="gap:5px;font-size:12.5px"><span class="muted">页面初始范围</span><select id="batchRule" style="width:auto;font-size:12.5px;padding:4px 8px">${allowedRules.map(([k,v])=>`<option value="${k}">${esc(v)}</option>`).join('')}</select></label>
    </div>
    <div class="row" style="gap:8px">${ingestButton('cancelModal','取消','','outline')}${ingestButton('commit','导入并预览','check','primary')}</div>
   </div>
  </div>`
 $('#parsed').dataset.title=title
 $('#parsed').dataset.src=src
 updatePicked()
}

function updatePicked(){
 const n=$$('#choices input:checked').length
 const btn=$('[data-import=commitCsv],[data-import=commit]')
 if(!btn)return
 btn.disabled=!n
 btn.textContent=$('[data-import=commitCsv]')?('批量生成草稿（'+n+'）'):('导入 '+n+' 节并预览')
}

function getCheckedIncoming(){
 return $$('#choices input:checked').map(x=>{
  const i=+x.value
  const item=incoming[i]
  if(!item)return null
  const grp=incomingGroups.find(g=>g.items.includes(item))
  return {...item,_groupName:grp?.name||'',_groupKind:grp?.kind||'pdf',_groupUrl:grp?.url||'',_snapshotHash:grp?.snapshotHash||'',proof:item.thumb||item.proof,access:combineStrictScope([item.access,$('#batchRule')?.value])}
 }).filter(Boolean)
}

function executeImportAsPreview(selected,targetTplId,src,title){
 const firstGrp=incomingGroups[0]||{}
 const kind=firstGrp.kind||selected[0]?._groupKind||'pdf'
 const name=firstGrp.name||title||src||'导入原件'
 const url=firstGrp.url||selected[0]?._groupUrl||''
 const builtBlocks=selected.map(b=>({...freshPage(sanitizeBody(b.html||'<p></p>'),b.label,b.source||name,b.access||'inherit'),proof:b.proof,scan:b.scan,needsReview:!!b.needsReview}))
 const importInfo={kind,name,url,pagesCount:builtBlocks.length,syncedAt:new Date().toTimeString().slice(0,5),snapshotHash:firstGrp.snapshotHash||''}
 const extracted=extractFieldsFromBlocks(builtBlocks,{contentMode:'import'})
 const nextTpl=TEMPLATES[targetTplId]||TEMPLATES.manual

 if(ingestOpts.mode==='replaceImport'&&view.p==='edit'&&view.data){
  const cur=getDraft()
  pushDocUndo('替换导入原件')
  cur.contentMode='import'
  cur.importInfo=importInfo
  cur.blocks=builtBlocks
  pages=builtBlocks
  if(!cur.ref)cur.ref=kind==='feishu'?'飞书文档 · '+name:name
  if(extracted.redline&&!cur.redline)cur.redline=extracted.redline
  if(extracted.say&&!cur.say)cur.say=extracted.say
  if(cur.baseVer)cur.overwroteBody=true
  cur.hasUserModified=true
  view.data=cur;dirty=true
  incoming=[];incomingGroups=[];ingestOpts={};closeModal();render(true)
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  return toast('已替换为新导入原件（仅预览）')
 }

 const seed={
  contentMode:'import',
  importInfo,
  tpl:nextTpl.id,granularity:nextTpl.granularity,type:nextTpl.type,reviewCycle:nextTpl.reviewCycle,
  title:title||name.replace(/\.[^.]+$/,''),
  ref:kind==='feishu'?'飞书文档 · '+name:name,
  start:today(),
  blocks:builtBlocks,
  redline:extracted.redline||'',
  say:extracted.say||'',
  regionNotes:extracted.regionNotes||{},
  _hasUserModified:true
 }
 incoming=[];incomingGroups=[];ingestOpts={};closeModal()
 edit(null,seed)
 toast('已导入 '+builtBlocks.length+' 节（原件只读预览）')
}

document.addEventListener('change',e=>{
 if(e.target.closest('#choices'))updatePicked()
})

document.addEventListener('click',e=>{
 if(e.target.matches('#choices img')){e.preventDefault();e.target.classList.toggle('zoom');return}
 const btnEl=e.target.closest('[data-import]')
 const k=btnEl?.dataset.import
 if(!k)return
 if(k==='cancelModal')return closeModal()
 if(k=='sampleCsv')return parseCsvQueue('标题,核心结论,讲解参考,合规红线,AI检索别名\nYU7 后排放倒能放露营床垫吗？,后排座椅放倒后可形成较平整储物空间，具体床垫尺寸请结合实车实测确认，不承诺非官方配件适配。,YU7 后排支持放倒扩展空间，建议带常用露营装备到店实车体验尺寸。,严禁承诺非官方第三方露营床垫完全贴合或免改装使用。,YU7 露营 床垫 后排放倒 尺寸\n异地购车上牌补贴怎么算？,地方置换与消费补贴按开票地或上牌地最新政策窗口执行，须逐笔核对城市细则。,异地购车涉及开票地与上牌地政策差异，我先按您的落户城市为您核对当期条款。,严禁口头保证异地开票100%可领本地补贴。,异地购车 异地上牌 地补 补贴','批导QA样例.csv',s=>{$('#intakeStatus').textContent=s})
 if(k=='samplePdf'){
  const items=[
   {...freshPage('<p>新一代 SU7 Pro 19 英寸轮毂 CLTC 续航 902 km，YU7 标配高效热泵空调。准备阶段需核对客户意向车型与当前城市地补窗口。</p>','准备工作与续航口径','2026_冬季商政与续航手册.pdf · 第 1 页'),srcLoc:'p1'},
   {...freshPage('<p>操作步骤：第一步核对下订日期；第二步在系统校验金融贴息方案，严禁向客户口头承诺固定实际续航里程。</p>','标准步骤与权益边界','2026_冬季商政与续航手册.pdf · 第 2 页'),srcLoc:'p2'},
   {...freshPage('<p>验收检查：确认客户理解工况差异后再预约试驾。内部核验：热泵低温标定参数仅限技术排查使用。</p>','验收检查与内部备注','2026_冬季商政与续航手册.pdf · 第 3 页','tech'),srcLoc:'p3'}
  ]
  incoming=items
  incomingGroups=[{name:'2026_冬季商政与续航手册.pdf',kind:'pdf',items}]
  return renderParsedChoiceUI('2026 冬季商政与续航手册','2026_冬季商政与续航手册.pdf','已读取 3 页，请勾选需要插入的页面。')
 }
 if(k=='sampleInvoice'){
  const items=[{...freshPage('<p>电子发票（普通发票） 发票号码: 2611700000009665011 开票日期: 2026年12月12日 销售方信息统一社会信用代码/纳税人识别号: 91110108MA01XXXXXX 名称: 小米汽车销售服务有限公司 价税合计(小写) ¥215900.00 备注: 本发票不得涂改。</p>','第 1 页 · 电子发票','电子发票_2611700000009665011.pdf · 第 1 页'),srcLoc:'p1'}]
  incoming=items
  incomingGroups=[{name:'电子发票_2611700000009665011.pdf',kind:'pdf',items}]
  return renderParsedChoiceUI('交付开票电子普通发票归档样例','电子发票_2611700000009665011.pdf','已识别 1 页电子发票。')
 }
 if(k=='loadDemoFeishu')return parseIngest(null,false,{demoFeishu:true})
 if(k=='commitCsv'){
  const checked=[...$$('#choices input:checked')].map(x=>csvBatch[+x.value]).filter(Boolean)
  if(!checked.length)return toast('请至少选择一条 QA')
  const folder=$('#csvFolder').value,kp=$('#csvKp').value
  const folderObj=flatFolders().find(f=>f.id==folder)
  const d=folderObj?folderObj.d:0
  return commitWorkflow(()=>checked.forEach(item=>{
   db.review.unshift({id:db.next++,d,folder,tpl:'qa',granularity:'qa',type:'高频 QA',title:item.title,m:'通用',cars:['全车系'],positions:['零售顾问','DCC专员'],kps:kp?[kp]:[],area:'全国',customerType:'通用',srcType:'PDF/课件解析',internalOnly:false,v:'1.0',hits:0,tags:item.tags||item.title,answer:item.answer,steps:[],say:item.say,redline:item.redline,ref:'CSV 批量导入 · '+item.src,end:'',note:'CSV 批量导入微知识 QA',regionNotes:{},roleNotes:{},past:[],down:0,status:'草稿',authorRole:whoAmI(),date:today()})
  }),()=>{csvBatch=[];closeModal();nav('manage',{tab:'草稿'},true);toast('已批量生成 '+checked.length+' 条高频 QA 草稿！')})
 }
 if(['file','link','paste'].includes(k))return openIngest({...ingestOpts,tab:k,keepIncoming:false})
 if(k=='exported')return $('#uploadDoc').click()
 if(k=='parse'||k=='load')return parseIngest(null,k=='load')
 if(k=='retry'){sessionNo++;$('#parsed').innerHTML='';$('#intakeStatus').textContent='';$('#intake').hidden=false;if($('#uploadDoc'))$('#uploadDoc').value='';return}
 if(k=='all'||k=='none'){$$('#choices input:enabled').forEach(x=>x.checked=k=='all');return updatePicked()}
 if(k=='textOnly'){$$('#choices input:enabled').forEach(x=>{const it=incoming[+x.value];x.checked=!!it&&!it.scan&&!it.noText&&!it.noPerm});return updatePicked()}
 if(k=='commit'){
  const selected=getCheckedIncoming()
  const {src,title}=$('#parsed').dataset
  if(!selected.length)return
  const targetTplId=$('#insertTargetTpl')?.value||tplOf(view.data||{}).id||'manual'
  executeImportAsPreview(selected,targetTplId,src,title)
 }
})

function parseCsvMatrix(text,sep=','){
 const rows=[];let row=[],cur='',inQ=false
 for(let i=0;i<text.length;i++){
  const ch=text[i]
  if(ch=='"'){
   if(inQ&&text[i+1]=='"'){cur+='"';i++}
   else inQ=!inQ
  }else if(ch==sep&&!inQ){
   row.push(cur.trim());cur=''
  }else if((ch=='\n'||ch=='\r')&&!inQ){
   if(ch=='\r'&&text[i+1]=='\n')i++
   row.push(cur.trim())
   if(row.some(Boolean))rows.push(row)
   row=[];cur=''
  }else{
   cur+=ch
  }
 }
 if(cur.length||row.length){row.push(cur.trim());if(row.some(Boolean))rows.push(row)}
 return rows
}
function parseCsvQueue(text,src,status){
 const clean=text.replace(/^\uFEFF/,'')
 const firstLine=clean.split(/\r?\n/,1)[0]||''
 const sep=firstLine.includes('\t')?'\t':','
 const matrix=parseCsvMatrix(clean,sep)
 if(matrix.length<2)return status('CSV 至少需要包含表头与 1 行数据。')
 const hdr=matrix[0].map(h=>h.trim())
 const findCol=(re,fb)=>{const idx=hdr.findIndex(h=>re.test(h));return idx>=0?idx:fb}
 const cTitle=findCol(/^(标题|问题|问法|title)$/i,0)
 const cAnswer=findCol(/^(核心结论|答复|结论|回答|answer)$/i,1)
 const cSay=findCol(/^(讲解参考|话术|对客话术|say)$/i,2)
 const cRedline=findCol(/^(合规红线|红线|注意事项|redline)$/i,3)
 const cTags=findCol(/^(AI检索别名|关键词|相似问|别名|tags)$/i,4)
 const rows=matrix.slice(1).map(r=>({title:r[cTitle]||'',answer:r[cAnswer]||'',say:r[cSay]||'',redline:r[cRedline]||'',tags:r[cTags]||r[cTitle]||'',src})).filter(r=>r.title&&r.answer)
 if(!rows.length)return status('未能解析出有效 QA 行，请按「标题,核心结论,讲解参考,合规红线,AI检索别名」格式整理。')
 csvBatch=rows;$('#intake').hidden=true
 status('已解析 '+rows.length+' 条高频 QA，勾选后可统一选择目录与知识点并批量入草稿箱。')
 $('#parsed').innerHTML=`<div class="between wrap spacing"><b>CSV 批量高频 QA · ${rows.length} 条</b>${ingestButton('retry','重新选择','','link')}</div><div id="choices">${rows.map((r,i)=>`<label class="importItem"><input type="checkbox" value="${i}" checked><div><b>${esc(r.title)}</b> ${r.redline?tag('含红线','red'):''}<p>${esc(r.answer)}</p></div></label>`).join('')}</div><div class="between wrap spacing"><div class="row"><span>统一归属目录</span><select id="csvFolder">${folderOptions('prod-yu7')}</select><span>关联知识点</span><select id="csvKp"><option value="">暂不绑定</option>${db.kps.map(k=>`<option value="${k.id}">${k.id} · ${esc(k.name.slice(0,12))}</option>`).join('')}</select></div>${ingestButton('commitCsv','批量入草稿箱（'+rows.length+'）','check','primary')}</div>`
}
