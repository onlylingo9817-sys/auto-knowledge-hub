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
 const blocks=(a?.blocks||[]).filter(b=>mode=='review'||(blockVisible(a,b,mode,actor)&&(mode!='teacher'||rulesOf(b).includes('teacher'))))
 if(!blocks.length)return ''
 const title=({review:'正文审核 · 含受限内容',teacher:'讲师专页',article:'补充阅读',course:'课程资料'})[mode]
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
function richPanel(){
 return `<section class="panel writing"><div class="between wrap"><div class="row"><h3>图文正文</h3><span id="countPages"></span></div><div class="row">${rbutton('demo','panels-top-left','混排示例','link blueText')}${rbutton('audience','eye','身份预览')}${rtools('expand:maximize-2:专注模式')}</div></div>
 <div class="studio"><div class="chapters"><div class="between"><b>内容目录</b>${rtools('add:plus:添加空白章节')}</div><div id="pageList"></div><div class="rtbar">${rtools('up:arrow-up:上移 down:arrow-down:下移 clone:copy:复制本节 remove:trash-2:移除本节')}</div></div>
 <div class="manuscript"><div class="rmeta"><input id="pageName" aria-label="章节标题" maxlength="100" placeholder="填写章节标题（可选）"><span id="parentRule"></span>${ic('lock-keyhole',15)}${rselect('pageRule',accessLabels)}${rbutton('split','scissors','按段拆分','link blueText')}</div>
 <div class="rtbar editorbar">${rtools('undo:undo-2:撤销 redo:redo-2:重做 |')}${rselect('heading',{p:'正文',h1:'标题 1',h2:'标题 2',h3:'标题 3',h4:'标题 4'})}${rselect('fontSize',{'':'字号','12px':'12','14px':'14','16px':'16','18px':'18','22px':'22','28px':'28','36px':'36'})}${rtools('toggleBold:bold:粗体 toggleItalic:italic:斜体 toggleUnderline:underline:下划线 toggleStrike:strikethrough:删除线 toggleHighlight:highlighter:高亮')}<input id="rcolor" aria-label="文字颜色" type="color" title="文字颜色" value="#285ef5">${rtools('toggleSubscript:subscript:下标 toggleSuperscript:superscript:上标 clear:eraser:清除格式 | left:text-align-start:左对齐 center:text-align-center:居中 right:text-align-end:右对齐 toggleBulletList:list:项目列表 toggleOrderedList:list-ordered:编号列表 toggleTaskList:list-checks:任务列表 toggleBlockquote:quote:引用 toggleCodeBlock:square-code:代码块 setHorizontalRule:separator-horizontal:分隔线 | link:link-2:链接 unlink:unlink:取消链接 image:image-plus:插入图片 table:table-2:插入或编辑表格 source:code-xml:编辑HTML')}</div>
 <div id="paper"></div><div class="rfoot"><span id="origin"></span><span id="nwords"></span></div></div></div>
 <div class="rhelp" id="rhelp"></div></section>`
}
function richMount(){
 pages=structuredClone(view.data.blocks||[]);if(!pages.length)pages.push(freshPage())
 cursor=0;mountPage(0)
}
function richSnapshot(){return pages.filter(pageContent).map(b=>({...b,html:sanitizeBody(b.html)}))}
const nowPage=()=>pages[cursor]
function refreshList(){
 const a={scope:$('#editor [name=scope]').value},b=nowPage()
 $('#countPages').innerHTML=tag(pages.length+' 节 · '+pages.filter(p=>rulesOf(p).length).length+' 节单独设限','blue')
 $('#pageList').innerHTML=pages.map((p,i)=>`<button type="button" class="${i==cursor?'chosen':''} ${conflicts(a,p)?'conflict':''}" data-r="pick" data-value="${i}"><span>${String(i+1).padStart(2,'0')}</span><div>${esc(p.label||'未命名章节')}<small>${conflicts(a,p)?'范围冲突':esc(ruleName(p))}</small></div></button>`).join('')
 $('#parentRule').textContent=b.parent?.length?b.parent.map(r=>accessLabels[r]).join(' ∩ ')+' ∩':''
 $('#rhelp').innerHTML=ic('shield-check',16)+'整篇 · '+scopeNames[a.scope]+'　'+(richInvalid({...a,blocks:pages})?'红色章节没有可见受众，请调整范围。':'默认按章节授权。混排时可按段拆分，子段继承原限制。图文正文不进入对外卡片或 AI。')
 $('#pageRule').options[0].textContent=b.parent?.length?'继承上级':'继承整篇'
 $('#origin').textContent=b.source||'支持粘贴图文、拖入图片，或从「导入资料」开始'
 if(b.proof)$('#origin').insertAdjacentHTML('beforeend',rbutton('proof','eye','核对原页','link blueText'))
}
function toolState(){
 if(!rt||rt.isDestroyed)return
 $('#nwords').textContent=rt.getText().replace(/\s/g,'').length+' 字'
 for(const e of $$('.editorbar button')){
  const op=e.dataset.r,n=op.replace(/^toggle([A-Z])/,(_,x)=>x.toLowerCase())
  e.classList.toggle('sel',op.startsWith('toggle')?rt.isActive(n):['left','right','center'].includes(op)?rt.isActive({textAlign:op}):op=='link'?rt.isActive('link'):op=='table'?rt.isActive('table'):false)
 }
 $('#heading').value=rt.isActive('heading')?'h'+rt.getAttributes('heading').level:'p'
 $('#fontSize').value=rt.getAttributes('textStyle').fontSize||''
}
function mountPage(i){
 rt?.destroy();rt=null;cursor=i
 const b=nowPage();$('#paper').scrollTop=0;$('#pageName').value=b.label;$('#pageRule').value=b.access;refreshList()
 $('#paper').replaceChildren()
 rt=new V.Editor({element:$('#paper'),content:sanitizeBody(b.html),extensions:[
 V.StarterKit.configure({link:{openOnClick:false,autolink:false,linkOnPaste:false},heading:{levels:[1,2,3,4]}}),V.TextStyleKit,V.TableKit.configure({table:{resizable:true}}),V.Image.configure({allowBase64:true}),V.TextAlign.configure({types:['heading','paragraph']}),V.Highlight,V.Subscript,V.Superscript,V.TaskList,V.TaskItem.configure({nested:true})],
 editorProps:{attributes:{class:'rtext',lang:'zh-CN'},transformPastedHTML:sanitizeBody,handlePaste(_,e){return dropImage(e.clipboardData)},handleDrop(_,e){return dropImage(e.dataTransfer)}},
 onUpdate({editor}){dirty=true;b.html=editor.getHTML();toolState()},onSelectionUpdate:toolState})
 toolState()
 const menu=$('#pageList'),el=$('#pageList .chosen')
 menu.scrollTop=el.offsetTop-menu.offsetTop-60;menu.scrollLeft=el.offsetLeft-menu.offsetLeft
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
 if(!rt)return
 if(op=='import')return openIngest()
 if(op=='demo'){
  appendPages([freshPage('<h2>交付前如何确认资料？</h2><p>邀请客户共同核对交付清单，逐项确认资料是否齐全。</p><blockquote>发现差异时，先说明需要核对的事项，约定反馈时间。</blockquote>','共同核对','交付培训示例 · 1'),freshPage('<p>核对版本、记录差异，用模拟编号 T-12 完成复核。</p>','技术复核','交付培训示例 · 2','tech'),freshPage('<p>模拟回访 C-12，练习核实进度与约定下次联系时间。</p>','回访练习','交付培训示例 · 2','support'),freshPage('<p>讲评重点是沟通顺序和后续跟进。</p>','讲师提示','交付培训示例 · 3','teacher')]);return
 }
 if(op=='audience'){
  openModal('身份预览 · 当前草稿',row(rselect('tryActor',Object.fromEntries(Object.entries(roles).map(([k,r])=>[k,r[0]]))),rselect('tryMode',{article:'知识详情',course:'被指派后的学习页',teacher:'讲师专页'}))+'<p class="muted">模拟岗位与使用场景。实际学习还需匹配课程版本、指派名单，讲师需有课程维护权。</p><div id="tryResult" class="sample"></div>',true)
  $('#tryActor').value=whoAmI();audiencePreview();return
 }
 if(op=='expand'){$('.writing').classList.toggle('fullscreen');return}
 if(op=='pick')return mountPage(+v)
 const b=nowPage(),run=()=>{rt.view.focus();return rt.chain().focus()}
 if(op=='proof'&&b.proof)return openModal('核对 PDF 原页',`<p class="muted">${esc(b.source)} · 仅供编辑校对，原页缩略图不随文字段落下发。</p><div class="proof"><img alt="PDF 页面图像" src="${esc(b.proof)}"><div class="rtext">${sanitizeBody(b.html)}</div></div>`,true)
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
 if(op=='source')return openModal('编辑本节 HTML',field('保留常用图文、列表和表格，过滤脚本、嵌入页和远程图片',area('rhtml',rt.getHTML(),'',12))+rbutton('applyHtml','check','应用到本节','primary'),true)
 if(op=='applyHtml'){const s=sanitizeBody($('[name=rhtml]').value);closeModal();return rt.commands.setContent(s)}
 if(['left','center','right'].includes(op))return run().setTextAlign(op).run()
 if(/^(undo|redo|toggle\w+|setHorizontalRule)$/.test(op))return run()[op]().run()
 if(op=='split'){
  const d=document.createElement('template');d.innerHTML=rt.getHTML()
  const a=[...d.content.children].map(n=>n.outerHTML).filter(h=>pageContent({html:h}))
  if(a.length<2)return toast('请先用回车分段。列表和表格会作为整体保留。')
  if(!confirm('将本节拆成 '+a.length+' 段，每段继承当前限制。确认拆分？'))return
  pages.splice(cursor,1,...a.map((h,j)=>({...freshPage(h,(b.label||'正文')+' · '+(j+1),b.source),parent:rulesOf(b),scan:b.scan,proof:b.proof})))
 }else if(op=='remove'){
  if(pageContent(b)&&!confirm('确认移除本节？'))return
  pages.splice(cursor,1);if(!pages.length)pages=[freshPage()];cursor=Math.min(pages.length-1,cursor)
 }else if(op=='clone'||op=='add'){pages.splice(++cursor,0,op=='clone'?{...b,uid:crypto.randomUUID(),label:(b.label||'正文')+' 副本'}:freshPage())}
 else if(op=='up'||op=='down'){
  const dst=cursor+(op=='up'?-1:1);if(!pages[dst])return
  pages.splice(cursor,1);pages.splice(dst,0,b);cursor=dst
 }else return
 dirty=true;mountPage(cursor)
}
document.addEventListener('mousedown',e=>{if(e.target.closest('.editorbar button'))e.preventDefault()})
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-r]')
 if(el&&isOwner())richAction(el.dataset.r,el.dataset.value)
})
document.addEventListener('keydown',e=>{if(e.target.id=='pageName'&&e.key=='Enter'){e.preventDefault();rt.commands.focus()}})
document.addEventListener('input',e=>{
 if(e.target.id=='pageName'){nowPage().label=e.target.value;refreshList()}
})
document.addEventListener('change',e=>{
 const {id,value:v}=e.target
 if(id=='pageRule'){nowPage().access=v;dirty=true;refreshList()}
 if(id=='heading'){const cmd=rt.chain().focus();(v=='p'?cmd.setParagraph():cmd.setHeading({level:+v[1]})).run()}
 if(id=='fontSize'){const cmd=rt.chain().focus();(v?cmd.setFontSize(v):cmd.unsetFontSize()).run()}
 if(id=='rcolor')rt.chain().focus().setColor(v).run()
 if(['tryActor','tryMode'].includes(id))audiencePreview()
})
function appendPages(next){
 let pos=cursor+1
 if(pages.length==1&&!pageContent(pages[0])&&!pages[0].label&&!rulesOf(pages[0]).length){pages=[];pos=0}
 pages.splice(pos,0,...next);dirty=true;mountPage(pos)
}
