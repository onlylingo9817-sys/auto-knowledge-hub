let incoming=[],sessionNo=0,ingestTarget='body'
const ingestButton=(k,t,icon='',cls='outline')=>`<button type="button" class="${cls}" data-import="${k}">${icon?ic(icon,17):''}${t}</button>`
function openIngest(tab='file',target='body'){
 ingestTarget=target||'body'
 csvBatch=[]
 incoming=[];sessionNo++
 const file=`<label class="dropzone">${ic('cloud-upload',32)}<strong>点击选择文件，或拖到这里</strong><span>PDF · Word (.docx) · PowerPoint (.pptx) · CSV 批量 QA · HTML · Markdown · TXT · 图片</span><small>每次一个文件，最多 25 MB。CSV 支持按「标题,结论,对客话术,合规红线,检索别名」批量生成微知识 QA 草稿。</small><input hidden type="file" id="uploadDoc" accept=".pdf,.docx,.pptx,.csv,.tsv,.html,.htm,.md,.markdown,.txt,.png,.jpg,.jpeg,.webp,.gif"></label><div class="row spacing">${ingestButton('sampleCsv','载入 CSV 批导 QA 样例','table-2','light')}</div>`
 const url=`<div class="field"><span>飞书云文档或知识库链接</span><input id="feishuLink" type="url" placeholder="https://xxx.feishu.cn/wiki/…"></div><p id="linkInfo" class="muted">支持 docx 和 wiki 中的新版文档。${location.protocol=='file:'?'本地文件模式可粘贴原文或选择导出文件，自动读取需启动配套连接器。':'自动读取使用本机连接器的飞书授权。'}</p>${row(ingestButton('load','读取飞书正文','cloud-upload','primary'),ingestButton('exported','选择导出文件','file-up'))}<input type="file" id="uploadDoc" hidden accept=".pdf,.docx,.pptx,.html,.htm,.txt,.md">`
 const paste=`<div class="between wrap spacing"><b>${tab=='link'?'或粘贴有权使用的原文':'粘贴资料'}</b>${rselect('pasteFormat',{rich:'保留排版',html:'HTML 源码',md:'Markdown',txt:'纯文本'})}</div><div id="pasteBox" contenteditable="true" class="rtext" data-placeholder="从网页、飞书或 Word 复制图文到这里"></div>${ingestButton('parse','解析粘贴内容','scan-text',tab=='link'?'outline':'primary')}`
 openModal('导入资料',`<div id="ingest">${row(...Object.entries({file:['上传文件','file-up'],link:['飞书链接','link-2'],paste:['粘贴 / HTML','code-xml']}).map(([k,[s,icon]])=>ingestButton(k,s,icon,k==tab?'chip selected':'chip')))}<div id="intake">${tab=='file'?file:(tab=='link'?url:'')+paste}</div><div id="intakeStatus" role="status"></div><div id="parsed"></div></div>`,true)
 const dz=$('.dropzone')
 if(dz){
 dz.ondragover=e=>{e.preventDefault();dz.classList.add('dragging')}
 dz.ondragleave=()=>dz.classList.remove('dragging')
 dz.ondrop=e=>{e.preventDefault();dz.classList.remove('dragging');if(e.dataTransfer.files[0])parseIngest(e.dataTransfer.files[0])}
 }
 if($('#uploadDoc'))$('#uploadDoc').onchange=e=>e.target.files[0]&&parseIngest(e.target.files[0])
 if($('#feishuLink'))$('#feishuLink').oninput=e=>{
  try{const l=feishuInfo();$('#linkInfo').textContent=(l.includes('/wiki/')?'知识库节点':'新版文档')+' · '+l.split('/').at(-1)+'　已识别，尚未读取正文。'}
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
 if(doc.numPages>120)throw Error('演示版最多处理 120 页，请按章节分开导入。')
 for(let n=1;n<=doc.numPages;n++){
 status('正在解析 PDF · '+n+' / '+doc.numPages+' 页')
 const p=await doc.getPage(n),items=(await p.getTextContent()).items
 let str='',y=null
 for(const t of items){
 if(!t.str)continue
 if(y!=null&&Math.abs(t.transform[5]-y)>Math.max(t.height*.5,3))str+='\n'
 str+=t.str+(t.hasEOL?'\n':'');y=t.transform[5]
 }
 const scan=!str.trim()||str.includes('\uFFFD'),cv=document.createElement('canvas'),orig=p.getViewport({scale:1}),vp=p.getViewport({scale:(scan?1550:760)/Math.max(orig.width,orig.height)})
 cv.width=Math.ceil(vp.width);cv.height=Math.ceil(vp.height)
 await p.render({canvasContext:cv.getContext('2d'),viewport:vp}).promise
 const thumb=cv.toDataURL('image/jpeg',.84),label='第 '+n+' 页'
 all.push({...freshPage((scan?'<img src="'+thumb+'">':'')+plainBody(str),label,src+' · '+label),thumb,scan})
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
 // Resolve the presentation manifest. Filenames stay unchanged when authors reorder slides.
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
 return {...freshPage(plainBody(text.join('\n')),name,src+' · '+name),noText:!text.length}
 }).filter(Boolean)
}
async function parseIngest(f,online=false){
 const id=++sessionNo,check=()=>id==sessionNo&&$('#ingest'),status=s=>{if(!check())throw Error('取消');$('#intakeStatus').textContent=s}
 incoming=[];$('#parsed').innerHTML=''
 try{
 status('正在读取…')
 const url=feishuInfo();if($('#feishuLink')&&!url)throw Error('请先填写飞书链接，作为来源保留。')
 let src=url||f?.name||'粘贴资料',title=f?.name.replace(/\.[^.]+$/,'')||'',out=[],note='',h=''
 if(url&&f)src+=' · '+f.name
 if(online){
 if(location.protocol=='file:')throw Error('当前为离线模式。可粘贴原文或选择导出文件，也可启动同目录的飞书连接器后访问本地服务。')
 const r=await fetch('/api/feishu',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url})})
 const x=await r.json();if(!r.ok)throw Error(x.error||'飞书未授权')
 title=x.title||'飞书文档';h=plainBody(x.content);note='读取了飞书文本快照，图片和复杂表格请从导出文件补充。'
 }else if(f){
 if(f.size>25*1024**2)throw Error('文件超过 25 MB，请拆分后重试。')
 const kind=f.name.split('.').pop().toLowerCase()
 if(kind=='pdf'){out=await parsePdf(await f.arrayBuffer(),src,status);note='有文本层的页面提取文字，原页可在编辑时核对。扫描页以图片导入，需另做 OCR 或手工补录。'}
 else if(kind=='docx'){const result=await V.mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()},{externalFileAccess:false});h=result.value;note='已转换 Word 正文。请复核浮动图形、表格和批注。'}
 else if(kind=='pptx'){out=slides(await f.arrayBuffer(),src);note='按演示文稿页序提取文字，跳过隐藏页，不含备注、动画和图片。纯图课件可导出 PDF 后解析。'}
 else if(['png','webp','jpg','jpeg','gif'].includes(kind)){h='<img src="'+await photoSrc(f)+'">';note='图片按静态图导入，可在下方补录正文。'}
 else if(['csv','tsv'].includes(kind)){return parseCsvQueue(await f.text(),src,status)}
 else if(['txt','md','markdown','html','htm'].includes(kind)){
 const t=await f.text();h=kind=='txt'?plainBody(t):kind.startsWith('ht')?t:V.marked.parse(t)
 }else throw Error('暂不支持该类型，旧版 Office 文件请另存为 docx 或 pptx。')
 }else{
 const p=$('#pasteBox'),s=p.innerText.trim(),fmt=$('#pasteFormat').value
 h=fmt=='html'?s:fmt=='md'?V.marked.parse(s):fmt=='txt'?plainBody(s):p.innerHTML
 if(url)note='来源为手工粘贴的飞书快照，未在线校验。'
 }
 if(h){out=divideSections(h,src);if(!title)title=out[0]?.label?.startsWith('正文 ')?'':out[0]?.label}
 if(!check())return
 if(out.length>600)throw Error('章节过多，请分批导入。')
 if(!out.some(pageContent))throw Error('没有提取到可用内容，请检查文件或粘贴原文。')
 incoming=out;$('#intake').hidden=true
 status(note||'按一级、二级标题分节。已过滤脚本、外部图片和不支持的样式，请核对结果。')
 $('#parsed').innerHTML=`<div class="between wrap spacing"><b>${esc(title||'解析结果')} · ${out.length} 节</b>${row(ingestButton('all','全选','','link blueText'),ingestButton('none','清空','','link blueText'),ingestButton('retry','重新选择','','link'))}</div><div id="choices">${out.map((b,i)=>`<label class="importItem"><input type="checkbox" value="${i}" ${b.noText?'disabled':'checked'}>${b.thumb?'<img src="'+b.thumb+'" alt="页面原图" title="点击放大">':''}<div><b>${esc(b.label)}</b>　${b.scan||b.noText?tag(b.scan?'需人工识别':'无可提取文字','orange'):tag(readPlain(b.html).length+' 字','blue')}<p>${esc(readPlain(b.html).slice(0,150))}</p></div></label>`).join('')}</div><div class="between wrap spacing">${row('批量范围',rselect('batchRule',accessLabels))}${ingestButton('commit','导入所选','check','primary')}</div><small>插入当前章节之后，已有内容保留。请另外填写可供检索的摘要。</small>`
 $('#parsed').dataset.title=title
 $('#parsed').dataset.src=src
 updatePicked()
 }catch(e){if(check())status(e.name=='PasswordException'?'文件已加密，请提供可读取的副本。':e.message||'解析失败，请检查文件。')}
}
function updatePicked(){const n=$$('#choices input:checked').length,btn=$('[data-import=commitCsv],[data-import=commit]');if(!btn)return;btn.disabled=!n;btn.textContent='导入所选（'+n+'）'}
document.addEventListener('change',e=>{if(e.target.closest('#choices'))updatePicked()})
document.addEventListener('click',e=>{
 if(e.target.matches('#choices img')){e.preventDefault();e.target.classList.toggle('zoom');return}
 const k=e.target.closest('[data-import]')?.dataset.import
 if(!k)return
 if(k=='sampleCsv')return parseCsvQueue('标题,核心结论,讲解参考,合规红线,AI检索别名\nYU7 后排放倒能放露营床垫吗？,后排座椅放倒后可形成较平整储物空间，具体床垫尺寸请结合实车实测确认，不承诺非官方配件适配。,YU7 后排支持放倒扩展空间，建议带常用露营装备到店实车体验尺寸。,严禁承诺非官方第三方露营床垫完全贴合或免改装使用。,YU7 露营 床垫 后排放倒 尺寸\n异地购车上牌补贴怎么算？,地方置换与消费补贴按开票地或上牌地最新政策窗口执行，须逐笔核对城市细则。,异地购车涉及开票地与上牌地政策差异，我先按您的落户城市为您核对当期条款。,严禁口头保证异地开票100%可领本地补贴。,异地购车 异地上牌 地补 补贴','批导QA样例.csv',s=>{$('#intakeStatus').textContent=s})
 if(k=='commitCsv'){
  const checked=[...$$('#choices input:checked')].map(x=>csvBatch[+x.value]).filter(Boolean)
  if(!checked.length)return toast('请至少选择一条 QA')
  const folder=$('#csvFolder').value,kp=$('#csvKp').value
  const folderObj=flatFolders().find(f=>f.id==folder)
  const d=folderObj?folderObj.d:0
  return commitWorkflow(()=>checked.forEach(item=>{
   db.review.unshift({id:db.next++,d,folder,granularity:'qa',type:'高频 QA',title:item.title,m:'通用',cars:['全车系'],positions:['零售顾问','DCC专员'],kps:kp?[kp]:[],area:'全国',customerType:'通用',srcType:'PDF/课件解析',internalOnly:false,v:'1.0',hits:0,tags:item.tags||item.title,answer:item.answer,steps:[],say:item.say,redline:item.redline,ref:'CSV 批量导入 · '+item.src,end:'',note:'CSV 批量导入微知识 QA',regionNotes:{},roleNotes:{},past:[],down:0,status:'草稿',authorRole:whoAmI(),date:today()})
  }),()=>{csvBatch=[];closeModal();nav('manage',{tab:'草稿'},true);toast('已批量生成 '+checked.length+' 条微知识 QA 草稿！')})
 }
 if(!rt&&!['file','link','paste'].includes(k))return
 if(['file','link','paste'].includes(k))return openIngest(k,ingestTarget)
 if(k=='exported')return $('#uploadDoc').click()
 if(k=='parse'||k=='load')return parseIngest(null,k=='load')
 if(k=='retry'){sessionNo++;$('#parsed').innerHTML='';$('#intakeStatus').textContent='';$('#intake').hidden=false;if($('#uploadDoc'))$('#uploadDoc').value='';return}
 if(k=='all'||k=='none'){$$('#choices input:enabled').forEach(x=>x.checked=k=='all');return updatePicked()}
 if(k=='commit'){
 const selected=$$('#choices input:checked').map(x=>{const {thumb,...b}=incoming[+x.value];return {...b,proof:thumb&&!b.scan?thumb:undefined,access:$('#batchRule').value}})
 const {src,title}=$('#parsed').dataset,fields=$('#editor').elements
 if(!selected.length)return
 if(fields.title&&!fields.title.value&&selected.every(b=>b.access=='inherit')&&src!='粘贴资料'&&!src.startsWith('https://'))fields.title.value=title
 if(fields.ref&&!fields.ref.value)fields.ref.value=src.startsWith('https://')?'飞书文档 · 见分节来源':selected.every(b=>b.access=='inherit')?src:'内部课件 · 见分节来源'
 if(view.data&&!view.data.note)view.data.note='导入并整理 '+selected.length+' 节图文资料'
 if(ingestTarget==='source'&&view.data){
  const cur=getDraft()
  cur.sources=[...(cur.sources||[]),{
   id:'src-'+Date.now().toString(36),kind:'file',name:src||title||'附件资料',
   pages:selected.length,expanded:true,access:'inherit',aiEnabled:true,
   items:selected.map(b=>({label:b.label,html:b.html,proof:b.proof,scan:b.scan,access:b.access||'inherit',aiEnabled:true}))
  }]
  cur.fileMeta={name:src,pages:selected.length}
  view.data=cur;dirty=true;incoming=[];ingestTarget='body';closeModal();render(true)
  return toast('已挂载文件素材「'+src+'」（'+selected.length+' 页），可点右上角「✨ AI 一键补齐」')
 }
 if(view.data&&selected.some(b=>b.proof)){
  view.data.fileMeta={name:src,pages:selected.length}
  view.data.sources=view.data.sources||[]
  if(!view.data.sources.some(s=>s.kind=='file'&&s.name==src)){
   view.data.sources.push({
    id:'src-'+Date.now().toString(36),kind:'file',name:src,pages:selected.length,expanded:false,access:'inherit',aiEnabled:true,
    items:selected.map(b=>({label:b.label,html:b.html,proof:b.proof,scan:b.scan,access:b.access||'inherit',aiEnabled:true}))
   })
  }
 }
 appendPages(selected);incoming=[];ingestTarget='body';closeModal();toast('已导入 '+selected.length+' 节，可点击右上角「✨ AI 一键补齐」生成摘要与标签')
 }
})

let csvBatch=[]
function splitCsvRow(line,sep=','){
 const res=[];let cur='',inQ=false
 for(let i=0;i<line.length;i++){
  const ch=line[i]
  if(ch=='"'){if(inQ&&line[i+1]=='"'){cur+='"';i++}else inQ=!inQ}
  else if(ch==sep&&!inQ){res.push(cur.trim());cur=''}
  else cur+=ch
 }
 res.push(cur.trim());return res
}
function parseCsvQueue(text,src,status){
 const lines=text.replace(/^\uFEFF/,'').split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
 if(lines.length<2)return status('CSV 至少需要包含表头与 1 行数据。')
 const sep=lines[0].includes('\t')?'\t':','
 const rows=lines.slice(1).map(l=>splitCsvRow(l,sep)).filter(r=>r[0]&&r[1]).map(r=>({title:r[0],answer:r[1],say:r[2]||'',redline:r[3]||'',tags:r[4]||r[0],src}))
 if(!rows.length)return status('未能解析出有效 QA 行，请按「标题,核心结论,讲解参考,合规红线,AI检索别名」格式整理。')
 csvBatch=rows;$('#intake').hidden=true
 status('已解析 '+rows.length+' 条微知识 QA，勾选后可一键统一赋目录与知识点(KP)并批量进入草稿箱。')
 $('#parsed').innerHTML=`<div class="between wrap spacing"><b>CSV 批量微知识 QA · ${rows.length} 条</b>${ingestButton('retry','重新选择','','link')}</div><div id="choices">${rows.map((r,i)=>`<label class="importItem"><input type="checkbox" value="${i}" checked><div><b>${esc(r.title)}</b> ${r.redline?tag('含红线','red'):''}<p>${esc(r.answer)}</p></div></label>`).join('')}</div><div class="between wrap spacing"><div class="row"><span>统一归属目录</span><select id="csvFolder">${folderOptions('prod-yu7')}</select><span>关联 KP</span><select id="csvKp"><option value="">暂不绑定</option>${db.kps.map(k=>`<option value="${k.id}">${k.id} · ${esc(k.name.slice(0,12))}</option>`).join('')}</select></div>${ingestButton('commitCsv','批量入草稿箱（'+rows.length+'）','check','primary')}</div>`
}
