const colorFor=status=>({'已发布':'teal','待生效':'blue','草稿':'gray','已退回':'red','待审核':'orange','待受理':'orange','处理中':'blue','已解决':'teal','已归档':'gray','已过期':'red','已熔断':'red','待评估':'orange','已采纳':'blue','已闭环':'teal','已忽略':'gray'}[status]||'gray')
const statusTag=s=>tag(s,colorFor(s))
const field=(label,inside,extra='')=>`<label class="field ${extra}"><span>${label}</span>${inside}</label>`
const input=(n,v='',ph='',kind='text')=>`<input type="${kind}" name="${n}" value="${esc(v)}" placeholder="${esc(ph)}">`
const area=(n,v='',ph='',rows=3)=>`<textarea name="${n}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea>`
const select=(n,l,v)=>`<select name="${n}">${opts(l,v)}</select>`
function filterBar(all,tab,selected){
 return row(...all.map(k=>btn('tab',k+' '+tab.filter(x=>k=='全部'||(k=='我的草稿'?isMyDraftItem(x):x.status==k)).length,'','chip '+(k==selected?'selected':''),k)))
}
function isMyDraftItem(x){
 return ['草稿','已退回'].includes(x?.status)&&(!x.authorRole||x.authorRole===whoAmI())
}
function docStatusLabel(a){
 if(a.recalled)return '已熔断'
 if(a.archived)return '已归档'
 if(isPendingEffective(a))return '待生效'
 if(isExpired(a))return '已过期'
 return '已发布'
}

function desk(){
 const audit=view.p=='review',tab=view.tab||(audit?'待审核':'全部'),words=view.words||'',folder=view.folder||'',gran=view.gran||'全部粒度',m=view.m||'全部车型',pos=view.pos||'全部岗位',layout=view.layout||'table'
 const allItems=[...db.review.filter(canDraft),...db.docs.filter(canEdit).map(a=>({...a,status:docStatusLabel(a)}))].filter(a=>!audit||['已退回','待审核'].includes(a.status))
 const byFolder=allItems.filter(a=>!folder||a.folder==folder||flatFolders().find(f=>f.id==a.folder)?.parent==folder)
 const list=byFolder.filter(a=>
  (tab=='全部'||(tab=='我的草稿'?isMyDraftItem(a):a.status==tab))&&
  (!view.tplFilter||view.tplFilter=='全部类型'||tplOf(a).id==view.tplFilter)&&
  (gran=='全部粒度'||(a.granularity||'standard')==gran)&&
  docMatchesCar(a,m)&&
  docMatchesPos(a,pos)&&
  (!words||norm(fullDocText(a)+a.owner+'KB'+a.id+folderName(a.folder)).includes(norm(words)))
 )
  const pg=paginate(list,'mgPg',10)
 const pageIds=pg.slice.map(a=>a.id)
 const allChecked=pageIds.length>0&&pageIds.every(id=>bulkSelected.has(id))
 const selCnt=[...bulkSelected].filter(id=>allItems.some(x=>x.id==id)).length

 const bulkBar=!audit&&selCnt?`<div class="bulkbar"><div class="row"><b>已勾选 ${selCnt} 条知识</b>${btn('bulkMoveModal','批量改目录','folder-open','outline slim')}${btn('bulkRenew','批量续期 30 天','calendar-clock','outline slim')}${btn('bulkArchive','批量归档','archive','danger slim')}</div>${btn('bulkClear','清空选择','','link subtle')}</div>`:''

 const tableView=pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr>${audit?'':'<th style="width:34px"><input type="checkbox" data-k="bulkAll" '+(allChecked?'checked':'')+' aria-label="全选当前页"></th>'}<th style="min-width:290px">知识标题 / 编号 / 类型</th><th style="width:128px">归属目录</th><th style="width:120px">车型与岗位</th><th style="width:108px">版本 / 生失效</th><th style="width:96px">状态 / 范围</th><th style="width:142px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(a=>{
  const pending=a.status=='待审核',liveDoc=['已发布','待生效','已归档','已过期','已熔断'].includes(a.status)
  const tpl=tplOf(a)
  const expTag=a.recalled?'<span class="err">已熔断</span>':isPendingEffective(a)?'<span style="color:#2054ed">生效 '+a.start+'</span>':isExpired(a)?'<span class="err">已过期 '+a.end+'</span>':isExpiring(a)?'<span style="color:#d97706">临期 '+a.end+'</span>':isStale(a)?'<span style="color:#d97706">陈旧待复核</span>':((a.start?a.start+' ~ ':'')+(a.end||'长期 · 复核 '+String(a.nextReviewAt||'').slice(5)))
  const hit=words?extractHitSnippet(a,words):null
  const impTag=a.importInfo?tag(a.importInfo.kind==='feishu'?'🔗 飞书':'📄 导入','gray'):''
  const actionHtml=pending?btn('audit','审核','circle-check','light slim',a.id):liveDoc?(a.archived?row(btn('versions','版本','','link subtle',a.id),btn('restoreArchived','恢复为草稿','rotate-ccw','outline slim',a.id)):row(btn('versions','版本','','link subtle',a.id),isExpiring(a)||isExpired(a)?btn('renew30','续期','','link blueText',a.id):'',valid(a)?btn('recall','熔断','','link err',a.id):'',btn('edit',byId(a.id)?'修订中':a.recalled?'修订恢复':'编辑','pencil-line','outline slim',a.id))):btn('edit','编辑','pencil-line','outline slim',a.id)
  return `<tr class="${bulkSelected.has(a.id)?'selrow':''}">${audit?'':`<td><input type="checkbox" data-k="bulkOne" value="${a.id}" ${bulkSelected.has(a.id)?'checked':''}></td>`}<td><div class="t-title"><button type="button" class="link-title" data-a="${liveDoc&&valid(a)?'doc':'edit'}" data-v="${a.id}">${words?highlightText(a.title||'未命名知识',words):esc(a.title||'未命名知识')}</button></div><div class="row" style="gap:5px;margin-top:4px"><small class="muted">KB-${a.id}</small>${tag(tpl.badge,tpl.color)}${impTag}${a.redline?tag('红线','red'):''}${!liveDoc&&a.note?`<small class="muted">· ${esc(a.note.slice(0,22))}</small>`:''}</div>${hit?`<div class="hit-snippet"><span class="hit-field">${esc(hit.field)}</span><span>${hit.html}</span></div>`:''}${a.recalled?'<div class="err" style="font-size:11px;margin-top:3px">熔断：'+esc(a.recallReason)+'</div>':''}${!liveDoc&&a.reason?'<div class="err" style="font-size:11px;margin-top:3px">退回：'+esc(a.reason)+'</div>':''}</td><td><div style="font-size:12px">${esc(folderShort(a.folder))}</div><small class="muted">${esc(flatFolders().find(f=>f.id==a.folder)?.parentName||'')}</small></td><td><div style="font-size:12px">${esc((a.cars||[a.m]).slice(0,2).join('/'))}</div><small class="muted">${esc(posShort(a))}</small></td><td><div style="font-size:12px">v${esc(a.v)}</div><small class="muted">${expTag}</small></td><td><div class="row" style="gap:4px">${statusTag(a.status)}${release(a)?tag('已对客','teal'):isRestricted(a)?tag(scopeNames[a.scope],'purple'):''}</div></td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${actionHtml}</div></td></tr>`
 }).join('')}</tbody></table></div>`:empty('该目录与筛选条件下暂无内容','可切换左侧目录或清空右侧筛选条件。')

 const cardView=pg.slice.length?pg.slice.map(a=>{let pending=a.status=='待审核',liveDoc=['已发布','待生效','已归档','已过期','已熔断'].includes(a.status)
  const cardAct=pending?btn('audit','审核','circle-check','light',a.id):liveDoc?(a.archived?row(btn('versions','版本','','link subtle',a.id),btn('restoreArchived','恢复为草稿','rotate-ccw','outline',a.id)):row(btn('versions','版本','','link subtle',a.id),isExpiring(a)||isExpired(a)?btn('renew30','续期30天','calendar-clock','light slim',a.id):'',valid(a)?btn('recall','熔断','','link err',a.id):'',valid(a)?btn('archive','归档','','link subtle',a.id):'',btn('edit',byId(a.id)?'查看修订':'编辑','pencil-line','outline',a.id))):btn('edit','继续编辑','pencil-line','outline',a.id)
  return `<div class="record"><div><div class="row">${statusTag(a.status)}${tag(tplOf(a).badge,tplOf(a).color)}${scopeTag(a)}<b>${esc(a.title||'未命名知识')}</b></div><div class="muted">KB-${a.id} · v${esc(a.v)} · ${esc(folderName(a.folder))} · ${esc(a.type)} · ${a.start?'生效 '+a.start+' ~ ':''}${esc(a.end||'长期有效')}</div>${a.recalled?'<p class="err">🚨 熔断原因 · '+esc(a.recallReason)+'</p>':''}${!liveDoc&&a.note?'<p>修订说明 · '+esc(a.note)+'</p>':''}${!liveDoc&&a.reason?'<p class="err">退回意见 · '+esc(a.reason)+'</p>':''}</div><div class="row">${cardAct}</div></div>`}).join(''):empty('没有符合条件的内容','可以切换状态或清空搜索关键字。')

 const rightMain=`<section class="panel" style="min-width:0"><div class="filters">${filterBar(audit?['待审核','已退回']:['全部','我的草稿','草稿','待审核','已退回','待生效','已发布','已过期','已熔断','已归档'],byFolder,tab)}<div class="row">${btn('mgLayout','','table-2','mini '+(layout=='table'?'selected':''),'table','表格视图')}${btn('mgLayout','','list','mini '+(layout=='card'?'selected':''),'card','卡片视图')}</div></div>
 <div class="toolbar-sub"><div class="row"><select aria-label="按类型筛选" data-k="tplFilter"><option value="全部类型" ${(view.tplFilter||'全部类型')=='全部类型'?'selected':''}>全部类型</option>${TEMPLATE_LIST.map(t=>`<option value="${t.id}" ${view.tplFilter==t.id?'selected':''}>${t.name}</option>`).join('')}</select><select aria-label="按粒度筛选" data-k="gran"><option value="全部粒度" ${gran=='全部粒度'?'selected':''}>全部粒度</option>${Object.entries(GRANULARITIES).map(([k,v])=>`<option value="${k}" ${gran==k?'selected':''}>${v.short}</option>`).join('')}</select>${pickTree('m',CAR_TREE,m,'全部车型','按车型筛选')}${pickTree('pos',POS_TREE,pos,'全部岗位','按岗位筛选')}</div><form class="inlineform" data-f="words">${input('q',words,'搜标题 / 正文内容 / 编号')}<button aria-label="筛选">${ic('search')}</button></form></div>
 ${bulkBar}${layout=='table'?tableView:cardView}${pg.barHtml}</section>`

 const treePane=audit?'':catalogTreePanel({selected:folder,docsPool:allItems,canCreateFolder:true,mode:'list'})
 const createActions=row(
  `<div class="create-dd-wrap">
   <button type="button" class="outline" data-a="toggleCreateDd" title="更多新建方式">更多新建 ${ic('chevron-down',14)}</button>
   ${view.createDdOpen?`<div class="create-dd-pop">
    <button type="button" data-a="openImportModal">${ic('file-up',14)}导入文件 / 飞书</button>
    <button type="button" data-r="start">${ic('table-2',14)}批量导入 CSV</button>
    <button type="button" data-a="newQa">${ic('message-circle-question-mark',14)}快速录 QA</button>
   </div>`:''}
  </div>`,
  btn('newDirectCanvas','新建知识','plus','primary')
 )
 return pageHead(names[view.p],audit?'核对适用范围、来源依据与版本差异，退回修改或发布。':'管理草稿、待审稿与已发布知识。',audit?go('manage','全部内容','files','outline'):createActions)+
 (audit?rightMain:`<div class="liblayout">${treePane}${rightMain}</div>`)
}

function bulkMoveModal(){
 const ids=[...bulkSelected].filter(id=>doc(id)&&canEdit(doc(id)))
 if(!ids.length)return toast('请勾选至少一条已发布的可编辑知识')
 openModal('批量迁移归属目录（'+ids.length+' 条）',`<form data-f="bulkMove">${field('目标二级目录',`<select name="folder">${folderOptions('prod-su7')}</select>`)}<button class="primary full spacing">确认批量迁移</button></form>`)
}
function confirmBulkMove(f){
 const folderObj=flatFolders().find(x=>x.id==f.folder)
 let n=0
 bulkSelected.forEach(id=>{const a=doc(id);if(a&&canEdit(a)){a.folder=f.folder;if(folderObj){a.d=folderObj.d;a.owner=teams[folderObj.d]};n++}})
 bulkSelected.clear();save();closeModal();render(true);toast('已将 '+n+' 条知识批量迁入「'+folderName(f.folder)+'」')
}
function bulkRenew(){
 let n=0
 bulkSelected.forEach(id=>{const a=doc(id);if(a&&canEdit(a)){const base=a.end&&a.end>today()?Date.parse(a.end):Date.parse(today());a.end=new Date(base+30*864e5).toISOString().slice(0,10);n++}})
 bulkSelected.clear();save();render(true);toast(n?'已批量续期 '+n+' 条知识（+30 天）':'请先勾选可编辑的已发布知识')
}
function bulkArchive(){
 let n=0
 bulkSelected.forEach(id=>{const a=doc(id);if(a&&canEdit(a)&&!byId(id)){a.archived=true;a.released=null;n++}})
 bulkSelected.clear();save();render(true);toast(n?'已批量归档 '+n+' 条知识':'没有可归档的选中项')
}

/* ========== 单页新建知识弹窗（手工录入可编辑 / 导入文件或飞书仅预览） ========== */
let newModalState=null
function getLastUsedTpl(){
 try{return localStorage.getItem('zq.lastTpl')||'qa'}catch{return 'qa'}
}
function setLastUsedTpl(tplId){
 try{localStorage.setItem('zq.lastTpl',tplId)}catch{}
}
function defaultQuickExtrasForTpl(tplId){
 return BODY_QUICK_SECTIONS.filter(s=>s.defaultTypes.includes(tplId)).map(s=>s.id)
}
function openDirectNewCanvas(seed={}){
 view.createDdOpen=false
 const defaultFolder=seed.folder!==undefined?seed.folder:(view.folder&&flatFolders().some(f=>f.id===view.folder)?view.folder:'')
 edit(null,{
  contentMode:'manual',
  tpl:seed.tpl||'manual',
  folder:defaultFolder,
  blocks:[freshPage('<p></p>','正文')],
  ...seed
 })
 setTimeout(()=>$('#editor [name=title]')?.focus(),30)
}
function openTemplateGalleryModal(){
 const cur=getDraft()
 const curFolder=cur?.folder||''
 const customList=ensureCustomTemplates()
 const dirTpls=customList.filter(t=>curFolder&&t.folder===curFolder)
 const otherTpls=customList.filter(t=>!curFolder||t.folder!==curFolder)
 const builtInHtml=TEMPLATE_LIST.map(t=>`<button type="button" class="new-tpl-card" data-a="applyTplFromGallery" data-v="builtin:${t.id}"><div class="row" style="gap:7px"><i class="tile ${t.color}" style="width:28px;height:28px">${ic(t.icon,15)}</i><b>${esc(t.name)}</b></div><small class="muted" style="display:block;margin-top:4px;font-size:11.5px">${esc(typeMetaOf(t.id).oneLiner)}</small></button>`).join('')
 const renderCustomCard=t=>`<button type="button" class="new-tpl-card" data-a="applyTplFromGallery" data-v="custom:${esc(t.id)}"><div class="between"><b style="font-size:13px">${esc(t.name)}</b>${t.folder?tag(folderShort(t.folder),'blue'):''}</div><small class="muted" style="display:block;margin-top:4px;font-size:11.5px">共 ${(t.blocks||[]).length} 节 · ${esc(t.author||'团队沉淀')}</small></button>`
 openModal('套用知识模板',`
  ${dirTpls.length?`<div class="new-sec-lbl">本目录推荐模板（${esc(folderShort(curFolder))}）</div><div class="new-tpl-grid" style="margin-bottom:12px">${dirTpls.map(renderCustomCard).join('')}</div>`:''}
  <div class="new-sec-lbl">标准知识模板</div>
  <div class="new-tpl-grid">${builtInHtml}</div>
  ${otherTpls.length?`<div class="new-sec-lbl" style="margin-top:12px">其他自定义模板</div><div class="new-tpl-grid">${otherTpls.map(renderCustomCard).join('')}</div>`:''}
 `,true)
 $('.modal')?.classList.add('xlwide')
}
function applyTemplateFromGallery(tplKey){
 const cur=getDraft()
 if(hasBodyUserContent()&&!confirm('套用模板将替换当前空白/已有正文结构（操作后按 ⌘Z 可撤销），确认继续？'))return
 const [kind,id]=String(tplKey||'').split(':')
 if(kind==='custom'){
  const ct=ensureCustomTemplates().find(x=>x.id===id)
  if(!ct)return
  pushDocUndo('套用模板：'+ct.name)
  const blocks=structuredClone(ct.blocks||[freshPage('<p></p>','正文')])
  applyTypeChangeToDraft(cur,ct.tpl||'manual',blocks)
  if(ct.folder&&!cur.folder)cur.folder=ct.folder
  view.data=cur;dirty=true;cur.hasUserModified=true;closeModal();render(true)
  return toast('已套用模板「'+ct.name+'」')
 }
 const nextTpl=TEMPLATES[id]||TEMPLATES.manual
 pushDocUndo('套用模板：'+nextTpl.name)
 applyTypeChangeToDraft(cur,nextTpl.id,buildTemplateBlocks({tpl:nextTpl.id}))
 view.data=cur;dirty=true;cur.hasUserModified=true;closeModal();render(true)
 toast('已套用「'+nextTpl.name+'」模板')
}
function saveAsDirTemplate(){
 view.moreMenu=false
 const cur=getDraft()
 if(!hasBodyUserContent()&&!cur.title?.trim())return toast('请先输入标题或正文内容后再保存为模板')
 const defaultName=(cur.title||'目录标准模板').slice(0,22)
 const name=prompt('将该文档结构保存为目录模板，请输入模板名称：',defaultName)
 if(!name||!name.trim())return
 const list=ensureCustomTemplates()
 list.unshift({
  id:'ctpl_'+Date.now().toString(36),
  name:name.trim(),
  folder:cur.folder||'',
  tpl:cur.tpl||'manual',
  blocks:structuredClone((cur.blocks||pages||[]).map(b=>({...b,uid:'p_'+Math.random().toString(36).slice(2,7)}))),
  author:roles[whoAmI()]?.[0]||'运营',
  createdAt:today()
 })
 save()
 toast('已保存为模板「'+name.trim()+'」'+(cur.folder?'（关联目录：'+folderShort(cur.folder)+'）':''))
}
function openTemplatePicker(seed={}){
 view.createDdOpen=false
 const defaultFolder=seed.folder!==undefined?seed.folder:(view.folder&&flatFolders().some(f=>f.id===view.folder)?view.folder:'')
 const defaultTpl=seed.tpl||getLastUsedTpl()
 const tplId=TEMPLATES[defaultTpl]?defaultTpl:'qa'
 newModalState={
  mode:seed.mode||'manual',
  tpl:tplId,
  manualPickedTpl:!!seed.tpl,
  manualPickedExtras:false,
  manualPickedAuth:!!seed.authority,
  quickExtras:defaultQuickExtrasForTpl(tplId),
  scenes:Array.isArray(seed.scenes)?[...seed.scenes]:['ai','study'],
  authority:seed.authority||(['policy','sop'].includes(tplId)?'official':'standard'),
  folder:defaultFolder,
  seed:seed||{},
  files:[],
  parsedGroups:[],
  parsedBlocks:[],
  recReasons:[],
  recommendedTpl:null,
  feishuUrl:'',
  statusMsg:''
 }
 renderNewKnowledgeModal()
}
function renderNewKnowledgeModal(){
 const st=newModalState
 if(!st)return
 const meta=typeMetaOf(st.tpl),curTpl=TEMPLATES[st.tpl]||TEMPLATES.qa
 const attSection=st.mode==='import'?`<div class="new-att-box">
  <label class="dropzone slim-dz" id="newModalDz">${ic('cloud-upload',24)}<div><b>点击选择文件或拖到这里（仅支持原件预览）</b><small>PDF · Word · PPT · HTML 课件 · 图片</small></div><input hidden type="file" id="newModalFiles" accept="${ACCEPT_BY_KIND.all}" multiple></label>
  <div class="row wrap" style="gap:6px;margin-top:8px">
   <input id="newModalFeishu" type="url" value="${esc(st.feishuUrl)}" placeholder="或粘贴飞书文档链接（https://xxx.feishu.cn/wiki/...）" style="flex:1;min-width:220px;font-size:12.5px;padding:6px 10px">
   <button type="button" class="outline slim" data-a="newModalLoadFeishu">读取飞书</button>
   <button type="button" class="light slim" data-a="newModalDemoPdf">演示 PDF</button>
  </div>
  ${st.statusMsg?`<div class="muted" style="font-size:12px;margin-top:6px">${esc(st.statusMsg)}</div>`:''}
  ${st.parsedGroups.length?`<div class="new-att-list">${st.parsedGroups.map((g,gi)=>`<div class="new-att-chip"><span>${g.kind==='feishu'?'🔗':'📄'} ${esc(g.name)}（${g.items.length} 页/节 · 只读预览）</span><button type="button" data-a="newModalRemoveAtt" data-v="${gi}" title="移除">×</button></div>`).join('')}</div>`:''}
 </div>`:''
 const extrasBox=st.mode==='manual'?`<div class="new-extras-box">
  <div class="new-sec-lbl" style="margin:10px 0 6px">快捷加入正文小节（选填，进编辑页也能随时增删）</div>
  <div class="row wrap" style="gap:8px">${BODY_QUICK_SECTIONS.map(s=>{
   const on=st.quickExtras.includes(s.id)
   return `<label class="new-extra-chip ${on?'on':''}"><input type="checkbox" data-k="newExtraChk" value="${s.id}" ${on?'checked':''}><div><b>${esc(s.btnLabel)}</b><small>${esc(s.desc)}</small></div></label>`
  }).join('')}</div>
 </div>`:''
 const recBadge=st.mode==='import'&&st.recommendedTpl?`<span class="rec-tpl-pill">✨ 推荐：${esc(TEMPLATES[st.recommendedTpl].name)}${st.recReasons.length?'（识别到 '+esc(st.recReasons.join('、'))+'）':''}</span>`:''
 const cards=TEMPLATE_LIST.map(t=>`<button type="button" class="new-tpl-card ${st.tpl===t.id?'is-active':''}" data-a="pickNewTpl" data-v="${t.id}">
  <div class="row" style="gap:7px"><i class="tile ${t.color}" style="width:28px;height:28px">${ic(t.icon,15)}</i><b>${esc(t.name)}</b></div>
 </button>`).join('')
 const folderSel=`<option value="">不确定，先留空（进编辑页再定）</option>`+folderOptions(st.folder)
 const authCur=AUTHORITY_LEVELS.find(x=>x.id===st.authority)||AUTHORITY_LEVELS[1]
 const scenesBox=`<div class="new-scene-box">
  <div class="new-sec-lbl" style="margin:10px 0 6px">应用场景 * <small class="muted" style="font-weight:400">（勾选后才会在对应场景生效，如纯前台专题可不进一线 AI 搜问）</small></div>
  <div class="row wrap" style="gap:8px">${KNOWLEDGE_SCENES.map(s=>{
   const on=(st.scenes||[]).includes(s.id)
   return `<label class="new-extra-chip ${on?'on':''}"><input type="checkbox" data-k="newSceneChk" value="${s.id}" ${on?'checked':''}><div><b>${esc(s.label)}</b><small>${esc(s.tip)}</small></div></label>`
  }).join('')}</div>
 </div>`
 const authBox=`<div class="new-auth-box">
  <div class="between wrap" style="margin:10px 0 6px"><div class="new-sec-lbl" style="margin:0">权威度 * <small class="muted" style="font-weight:400">（决定 AI 搜问优先调用顺序）</small></div><small class="muted">${esc(authCur.tip)}</small></div>
  <div class="row wrap" style="gap:8px">${AUTHORITY_LEVELS.map(a=>`<button type="button" class="chip ${st.authority===a.id?'selected':''}" data-a="pickNewAuthority" data-v="${a.id}">${esc(a.label)}</button>`).join('')}</div>
 </div>`
 const canStart=(st.mode==='manual'||st.parsedBlocks.length>0)&&(st.scenes||[]).length>0

 openModal('新建知识',`<div id="newKnowledgeModal" class="new-k-modal">
  <div class="new-sec-lbl">创编方式</div>
  <div class="new-start-grid">
   <button type="button" class="new-start-card ${st.mode==='manual'?'is-active':''}" data-a="newModalMode" data-v="manual">
    <i class="tile orange">${ic('pen-line',17)}</i>
    <div><b>手工录入（可编辑）</b><small>按知识类型生成正文骨架，支持完整排版与分段权限</small></div>
   </button>
   <button type="button" class="new-start-card ${st.mode==='import'?'is-active':''}" data-a="newModalMode" data-v="import">
    <i class="tile blue">${ic('file-text',17)}</i>
    <div><b>导入文件 / 飞书（仅预览）</b><small>保留原件只读预览，不支持正文涂改，可补充独立摘要与属性</small></div>
   </button>
  </div>
  ${attSection}
  <div class="between wrap" style="margin:12px 0 6px"><div class="new-sec-lbl" style="margin:0">知识类型</div>${recBadge}</div>
  <div class="new-tpl-grid">${cards}</div>
  <div class="new-tpl-desc"><b>${esc(curTpl.name)}：</b>${esc(meta.oneLiner)} · <span class="muted">例如：${esc(meta.example)}</span></div>
  ${extrasBox}
  ${scenesBox}
  ${authBox}
  <div class="new-folder-row">
   <label class="row" style="gap:8px;flex:1"><span>归在</span><select id="newModalFolder" style="flex:1">${folderSel}</select><small class="muted">不确定可以先空着</small></label>
  </div>
  <div class="between wrap" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
   <small class="muted">${st.mode==='import'?'导入原件支持随时转为手工编辑':'正文里写合规红线、对客话术会自动同步到搜索与对客卡片'}</small>
   <div class="row" style="gap:8px">${btn('close','取消','','outline')}<button type="button" class="primary" data-a="startNewDoc" ${canStart?'':'disabled'}>${ic('arrow-right',15)}${st.mode==='import'?'创建并预览':'开始录入'}</button></div>
  </div>
 </div>`,true)
 $('.modal')?.classList.add('xlwide')

 const dz=$('#newModalDz'),fi=$('#newModalFiles')
 if(dz){
  dz.ondragover=e=>{e.preventDefault();dz.classList.add('dragging')}
  dz.ondragleave=()=>dz.classList.remove('dragging')
  dz.ondrop=e=>{e.preventDefault();dz.classList.remove('dragging');if(e.dataTransfer.files?.length)handleNewModalFiles(e.dataTransfer.files)}
 }
 if(fi)fi.onchange=e=>e.target.files?.length&&handleNewModalFiles(e.target.files)
 if($('#newModalFolder'))$('#newModalFolder').onchange=e=>{newModalState.folder=e.target.value}
 if($('#newModalFeishu'))$('#newModalFeishu').oninput=e=>{newModalState.feishuUrl=e.target.value}
}

async function handleNewModalFiles(fileList){
 if(!newModalState)return
 newModalState.statusMsg='正在解析附件…'
 renderNewKnowledgeModal()
 for(const f of [...fileList]){
  try{
   const res=await parseSingleAttachment(f,s=>{if(newModalState){newModalState.statusMsg=s;const el=$('#newKnowledgeModal .muted');if(el)el.textContent=s}})
   newModalState.parsedGroups.push({name:res.name,title:res.title,kind:res.kind,items:res.items})
   newModalState.parsedBlocks.push(...res.items)
  }catch(e){
   toast(e.message||'解析失败')
  }
 }
 const totalPages=newModalState.parsedBlocks.length
 const rec=recommendKnowledgeType(newModalState.parsedBlocks,totalPages)
 newModalState.recommendedTpl=rec.tplId
 newModalState.recReasons=rec.reasons
 if(!newModalState.manualPickedTpl)newModalState.tpl=rec.tplId
 if(rec.tplId&&!newModalState.manualPickedExtras)newModalState.quickExtras=defaultQuickExtrasForTpl(newModalState.tpl)
 newModalState.statusMsg=totalPages?`已解析 ${newModalState.parsedGroups.length} 份文件（共 ${totalPages} 页/节）`:'未提取到可用内容'
 renderNewKnowledgeModal()
}
function handleNewModalDemoPdf(){
 if(!newModalState)return
 const items=[
  {...freshPage('<p>准备工作：交付前核对客户身份证件与订单明细。</p>','准备工作','交付操作手册.pdf · 第 1 页')},
  {...freshPage('<p>操作步骤：第一步外观检查；第二步随车物品核对并确认。</p>','标准操作步骤','交付操作手册.pdf · 第 2 页')},
  {...freshPage('<p>验收检查：双方无异议后完成电子签收。</p>','验收标准','交付操作手册.pdf · 第 3 页')}
 ]
 newModalState.parsedGroups.push({name:'交付操作手册.pdf',title:'交付操作手册',kind:'pdf',items})
 newModalState.parsedBlocks.push(...items)
 const rec=recommendKnowledgeType(newModalState.parsedBlocks,newModalState.parsedBlocks.length)
 newModalState.recommendedTpl=rec.tplId;newModalState.recReasons=rec.reasons
 if(!newModalState.manualPickedTpl)newModalState.tpl=rec.tplId
 newModalState.statusMsg='已载入演示 PDF（3 页，仅预览）'
 renderNewKnowledgeModal()
}
function handleNewModalFeishu(){
 if(!newModalState)return
 const url=(newModalState.feishuUrl||$('#newModalFeishu')?.value||'').trim()
 if(!/^https:\/\/([a-z0-9-]+\.)?feishu\.cn\/(wiki|docx)\/[a-zA-Z0-9_-]+/i.test(url)){
  return toast('请输入合法的飞书云文档链接（https://xxx.feishu.cn/wiki/... 或 /docx/...）')
 }
 const slug=url.split('/').at(-1)
 const items=[
  {...freshPage('<p>现象描述：部分车辆远程控车刷新延迟。</p>','现象与环境',url)},
  {...freshPage('<p>排查与临时规避：请先检查网络并重启 App 刷新。</p>','排查与临时规避',url)}
 ]
 newModalState.parsedGroups.push({name:'飞书 · '+slug,title:'飞书 · '+slug,kind:'feishu',url,items,snapshotHash:'fs_'+items.length})
 newModalState.parsedBlocks.push(...items)
 const rec=recommendKnowledgeType(newModalState.parsedBlocks,newModalState.parsedBlocks.length)
 newModalState.recommendedTpl=rec.tplId;newModalState.recReasons=rec.reasons
 if(!newModalState.manualPickedTpl)newModalState.tpl=rec.tplId
 newModalState.statusMsg='已读取飞书文档快照（'+items.length+' 节，仅预览）'
 renderNewKnowledgeModal()
}
function startNewKnowledgeFromModal(){
 if(!newModalState)return
 const st=newModalState
 const tplDef=TEMPLATES[st.tpl]||TEMPLATES.qa
 setLastUsedTpl(tplDef.id)
 if(st.mode==='import'&&st.parsedBlocks.length){
  const grp=st.parsedGroups[0]||{}
  const blocks=structuredClone(st.parsedBlocks)
  const extracted=extractFieldsFromBlocks(blocks,{contentMode:'import'})
  const seed={
   ...st.seed,
   contentMode:'import',
   importInfo:{kind:grp.kind||'pdf',name:grp.name||'导入原件',url:grp.url||'',pagesCount:blocks.length,syncedAt:new Date().toTimeString().slice(0,5),snapshotHash:grp.snapshotHash||''},
   tpl:tplDef.id,granularity:tplDef.granularity,type:tplDef.type,reviewCycle:tplDef.reviewCycle,
   scenes:[...(st.scenes?.length?st.scenes:['ai'])],
   authority:st.authority||'standard',
   folder:st.folder||'',
   start:today(),
   title:grp.title||grp.name?.replace(/\.[^.]+$/,'')||'',
   ref:grp.kind==='feishu'?'飞书文档 · '+(grp.title||grp.name):(grp.name||''),
   blocks,
   redline:extracted.redline||'',
   say:extracted.say||'',
   regionNotes:extracted.regionNotes||{},
   aiMarks:grp.title?['title']:[],
   _hasUserModified:true
  }
  newModalState=null;closeModal();edit(null,seed)
  toast('已创建并进入原件只读预览')
  return
 }

 const blocks=buildTemplateBlocks({tpl:tplDef.id})
 ;(st.quickExtras||[]).forEach(eid=>{
  const def=BODY_QUICK_SECTIONS.find(x=>x.id===eid)
  if(!def)return
  const exists=blocks.some(b=>eid==='redline'?isRedlineHeading(b.label):eid==='say'?isSayHeading(b.label):isRegionHeading(b.label))
  if(!exists)blocks.push(freshPage('<p></p>',def.label))
 })
 const seed={
  ...st.seed,
  contentMode:'manual',
  tpl:tplDef.id,granularity:tplDef.granularity,type:tplDef.type,reviewCycle:tplDef.reviewCycle,
  scenes:[...(st.scenes?.length?st.scenes:['ai'])],
  authority:st.authority||'standard',
  folder:st.folder||'',
  start:today(),
  blocks
 }
 newModalState=null;closeModal();edit(null,seed)
 setTimeout(()=>$('#editor [name=title]')?.focus(),30)
}

/* ========== WP9：版本分级、影响面汇总与二次编辑全状态 ========== */
function nextVer(a,level='major'){
 const parts=String(a?.v||'1.0').split('.').map(n=>+n||0)
 if(level=='minor')return parts[0]+'.'+(parts[1]||0)+'.'+((parts[2]||0)+1)
 return parts[0]+'.'+((parts[1]||0)+1)
}
function inferChangeLevel(old,a){
 if(!old)return 'major'
 if(a?.switchedTypeFrom||a?.overwroteBody)return 'major'
 if(scopeOf(old)!==scopeOf(a)||!!old.internalOnly!==!!a.internalOnly)return 'major'
 if((old.contentMode||'manual')!==(a.contentMode||'manual'))return 'major'
 const coreKeys=['title','answer','redline','steps','say','cars','positions','area','start','end']
 const coreChanged=coreKeys.some(k=>JSON.stringify(old[k]??'')!==JSON.stringify(a[k]??''))
 const normBlocks=docObj=>{
  const base=docObj.blocks?.length?docObj.blocks:buildTemplateBlocks(docObj)
  const list=(docObj.contentMode||'manual')==='manual'?hydrateSpecialSections(docObj,base):base
  return list.map(b=>[b.label||'',readPlain(b.html||''),rulesOf(b)])
 }
 const blocksChanged=JSON.stringify(normBlocks(old))!==JSON.stringify(normBlocks(a))
 return (coreChanged||blocksChanged)?'major':'minor'
}
function collectChangeReasons(old,a){
 if(!old||!a)return []
 const reasons=[]
 if(a.switchedTypeFrom)reasons.push('切换了知识类型')
 if(a.overwroteBody)reasons.push('更换了正文/原件')
 if((old.contentMode||'manual')!==(a.contentMode||'manual'))reasons.push('切换了录入/导入模式')
 if(scopeOf(old)!==scopeOf(a)||!!old.internalOnly!==!!a.internalOnly)reasons.push(scopeRank(scopeOf(a))<scopeRank(scopeOf(old))?'放宽了谁能看范围':'调整了谁能看范围')
 const labels={title:'标题',answer:'摘要结论',redline:'合规红线',steps:'操作步骤',say:'对客话术',cars:'适用车型',positions:'适用岗位',area:'适用地区',start:'生效时间',end:'失效时间'}
 for(const [k,name] of Object.entries(labels)){
  if(JSON.stringify(old[k]??'')!==JSON.stringify(a[k]??''))reasons.push(name)
 }
 const normOldBlocks=(old.contentMode||'manual')==='manual'?hydrateSpecialSections(old,old.blocks?.length?old.blocks:buildTemplateBlocks(old)):(old.blocks||[])
 const normNewBlocks=(a.blocks||[])
 if(normOldBlocks.length!==normNewBlocks.length||normNewBlocks.some((b,i)=>!normOldBlocks[i]||readPlain(b.html)!==readPlain(normOldBlocks[i].html))){
  if(!reasons.includes('更换了正文/原件'))reasons.push('正文内容')
 }
 return reasons
}
function docImpactSummary(old){
 if(!old)return {courses:[],questions:[],drills:[],signoffs:[],projects:[],card:null,total:0}
 const courses=db.classes.filter(c=>!c.retired&&c.k===old.id)
 const questions=db.diagQuestions.filter(q=>q.kb===old.id)
 const drills=db.drills.filter(d=>d.k===old.id)
 const signoffs=db.signoffs.filter(s=>s.kbId===old.id)
 const projects=projectRefsForDoc(old.id)
 const card=release(old)
 return {courses,questions,drills,signoffs,projects,card,total:courses.length+questions.length+drills.length+signoffs.length+projects.length+(card?1:0)}
}

function normalizeDocSources(d){
 const recs=structuredClone(d.sourceRecords||[])
 if(!recs.length&&(d.sources||[]).length){
  for(const s of d.sources){
   recs.push({
    id:s.id||('src_mig_'+Math.random().toString(36).slice(2,7)),
    kind:s.kind==='file'?'pdf':(s.kind||'pdf'),
    name:s.name||s.title||'历史附件',
    url:s.url||'',
    locs:(s.items||s.snapshotBlocks||[]).map((it,i)=>it.label||('p'+(i+1))),
    insertedBy:d.authorRole||'hq',
    insertedAt:Date.now(),
    insertMode:'legacy',
    access:s.access||'inherit',
    items:structuredClone(s.items||s.snapshotBlocks||[]),
    htmlRaw:s.htmlRaw||'',
    legacyUnconverted:true
   })
  }
 }
 if(!recs.length){
  if(d.fileMeta?.name){
   recs.push({id:'src_meta_f',kind:'pdf',name:d.fileMeta.name,locs:['共 '+(d.fileMeta.pages||1)+' 页'],insertedBy:d.authorRole||'hq',insertedAt:Date.now(),insertMode:'legacy',items:[],legacyUnconverted:true})
  }
  if(d.feishuUrl){
   recs.push({id:'src_meta_fs',kind:'feishu',name:'飞书文档 · '+d.feishuUrl.split('/').at(-1),url:d.feishuUrl,locs:['快照'],insertedBy:d.authorRole||'hq',insertedAt:Date.now(),insertMode:'legacy',items:[],legacyUnconverted:true})
  }
 }
 return recs
}

function cleanExpiredLocks(){
 db.editLocks||={}
 const now=Date.now()
 for(const [k,v] of Object.entries(db.editLocks)){
  if(!v||now-(v.heartbeat||0)>30*60*1000)delete db.editLocks[k]
 }
}
let lockBeatTimer=null
function startLockHeartbeat(lockKey){
 clearInterval(lockBeatTimer)
 if(!lockKey)return
 lockBeatTimer=setInterval(()=>{
  if(view.p!=='edit'||view.data?.readOnly||!db.editLocks?.[lockKey]){clearInterval(lockBeatTimer);return}
  db.editLocks[lockKey].heartbeat=Date.now()
 },60000)
}
function releaseMyEditLock(id){
 if(!id||!db.editLocks)return
 const lock=db.editLocks[String(id)]
 if(lock&&lock.actor===whoAmI())delete db.editLocks[String(id)]
 clearInterval(lockBeatTimer)
}

function autoDraftKey(){return 'zq.edAuto.'+(whoAmI()||'hq')}
function saveEdAutoDraft(cur=getDraft()){
 if(!cur||cur.readOnly||view.p!=='edit')return
 try{
  const snap={
   id:cur.id||null,
   title:cur.title||'',
   answer:cur.answer||'',
   folder:cur.folder||'',
   tpl:cur.tpl||'qa',
   cars:cur.cars||['全车系'],
   start:cur.start||'',
   end:cur.end||'',
   ref:cur.ref||'',
   similarQs:cur.similarQs||[],
   blocks:structuredClone(pages||cur.blocks||[]),
   savedAt:new Date().toTimeString().slice(0,5)
  }
  localStorage.setItem(autoDraftKey(),JSON.stringify(snap))
 }catch{}
}
function clearEdAutoDraft(){
 try{localStorage.removeItem(autoDraftKey())}catch{}
}
function edit(id,seed={}){
 const old=doc(id),draft=byId(id)
 if((old&&!canEdit(old))||(draft&&!canDraft(draft)))return toast('当前身份不能编辑此内容')
 // 已归档状态：不能直接编辑，引导恢复为草稿
 if(old&&old.archived&&!draft&&!seed._fromRestore){
  return openModal('已归档知识不可直接编辑',`<p>《${esc(old.title)}》已归档，需要先恢复为草稿才能重新编辑和发布。</p><div class="row spacing">${btn('restoreArchived','恢复为草稿','rotate-ccw','primary',old.id)}${btn('close','取消','','outline')}</div>`)
 }
 // 待审核状态：未开始批注/审理可撤回，已审理需联系退回
 if(draft?.status==='待审核'&&!seed._bypassPending){
  const activeReview=!!draft.reviewStarted||(draft.reviewComments||[]).some(c=>c.status==='open')
  if(activeReview){
   return openModal('正在审核中',`<p>《${esc(draft.title)}》审核人已开始批注或审理，暂不能撤回。如需修改，请联系审核人退回后再改。</p><div class="row spacing">${btn('audit','查看审核详情','eye','primary',draft.id)}${btn('close','知道了','','outline')}</div>`)
  }
  return openModal('提交审核后不能直接修改',`<p>《${esc(draft.title)}》当前正在等待审核，尚未开始批注。你可以先撤回为草稿再修改。</p><div class="row spacing">${btn('withdrawPendingToDraft','撤回并修改','undo-2','primary',draft.id)}${btn('audit','查看审核详情','eye','outline',draft.id)}${btn('close','取消','','outline')}</div>`)
 }

 cleanExpiredLocks()
 let readOnly=false,readOnlyReason=''
 if(draft&&draft.authorRole&&draft.authorRole!==whoAmI()&&!seed._forceEdit){
  readOnly=true
  readOnlyReason=`${roles[draft.authorRole]?.[0]||draft.authorRole} ${old?'正在修订':'创建的草稿'}，当前为只读查看`
 }
 const lock=id?db.editLocks?.[String(id)]:null
 if(!readOnly&&lock&&lock.actor!==whoAmI()){
  readOnly=true
  readOnlyReason=`${lock.actorName} 从 ${lock.since} 起正在编辑。你可以只读查看，或另存为新草稿。`
 }

 const contentMode=(seed.contentMode||draft?.contentMode||old?.contentMode||'manual')
 const tplId=seed.tpl||draft?.tpl||old?.tpl||inferTpl(seed.type?seed:old)
 const tplDef=TEMPLATES[tplId]||TEMPLATES.manual
 const allowedTiers=isHQ()?ACL_TIERS:ACL_TIERS.filter(t=>t.v===whoAmI()||t.v==='joint')
 const defaultScope=allowedTiers[0].scope
 const isNewEmpty=!id&&!draft
 const initFolder=seed.folder!==undefined?seed.folder:(old?.folder||'prod-su7')
 const initDirR=dirRuleOf(initFolder)
 const defaultScenes=Array.isArray(seed.scenes)?[...seed.scenes]:(!isHQ()?['retail_topic','study']:[...(initDirR.defaultScenes||['ai','study'])])
 const defaultAuth=seed.authority||(!isHQ()?'experience':(initDirR.defaultAuthority||(['policy','sop'].includes(tplDef.id)?'official':'standard')))
 const defaultCycle=initDirR.defaultReviewCycle||tplDef.reviewCycle||90
 const data=draft?structuredClone(draft):{
  id:id?+id:null,d:0,contentMode,importInfo:seed.importInfo||(old?.importInfo?structuredClone(old.importInfo):null),importLead:seed.importLead||old?.importLead||'',
  tpl:tplDef.id,folder:initFolder,granularity:tplDef.granularity,title:'',type:tplDef.type,
  m:'通用',cars:['全车系'],positions:positionsForAcl(defaultScope,ALL_POS_NAMES),restrictPositions:false,kps:[],
  scope:defaultScope,internalOnly:defaultScope!=='staff',
  area:'全国',customerType:'通用',srcType:'总部直发',
  scenes:defaultScenes,
  authority:defaultAuth,
  v:'1.0',hits:0,tags:'',steps:[],ref:'',answer:'',say:'',redline:'',start:isNewEmpty?today():'',end:'',note:'',
  reviewComments:[],aiMarks:[],aiHint:'',
  tplData:{},reviewCycle:defaultCycle,nextReviewAt:calcNextReview(today(),defaultCycle),
  regionNotes:{},roleNotes:{},past:[],down:0,recalled:false,recallReason:'',
  ...(old?{...structuredClone(old),tpl:old.tpl||inferTpl(old),tplData:structuredClone(old.tplData||{}),note:'',baseVer:old.v,v:old.v}:{}),...seed
 }
 data.contentMode=data.contentMode||'manual'
 if(data.contentMode==='manual'&&!seed._skipHydrate){
  const initBlocks=data.blocks?.length?data.blocks:buildTemplateBlocks(data)
  data.blocks=hydrateSpecialSections(data,initBlocks)
 }
 if(isNewEmpty){
  data.isTempDraft=true
  data.hasUserModified=!!(seed._hasUserModified)
 }
 data.readOnly=readOnly
 data.readOnlyReason=readOnlyReason
 if(!readOnly&&data.id){
  db.editLocks[String(data.id)]={actor:whoAmI(),actorName:roles[whoAmI()][0],since:new Date().toTimeString().slice(0,5),heartbeat:Date.now()}
  startLockHeartbeat(String(data.id))
 }
 let edAutoDraft=null
 if(!readOnly&&!seed._skipAutoDraft){
  try{
   const rawSnap=localStorage.getItem(autoDraftKey())
   if(rawSnap){
    const saved=JSON.parse(rawSnap)
    const hasBody=(saved.title||'').trim()||(saved.answer||'').trim()||(saved.blocks||[]).some(b=>readPlain(b.html))
    if(saved&&(saved.id||null)===(data.id||null)&&hasBody)edAutoDraft=saved
   }
  }catch{}
 }
 docUndoStack=[];textEditedSinceStruct=false
 pages=structuredClone(data.blocks||[])
 const hasOpenReview=(data.status==='已退回'||(data.reviewComments||[]).some(c=>c.status!=='resolved'))
 nav('edit',{
  id:data.id,data,
  edAutoDraft,
  edOutlineOpen:true,
  edPropsOpen:true,
  edRightTab:hasOpenReview?'comments':'props',
  edMorePropsOpen:false,
  edMoreOpen:false,
  edAutoOpen:false,
  edPropsDrawer:false,
  edReadinessOpen:false,
  edTypeMenu:false,
  showRedline:!!(data.redline||['policy','script'].includes(data.tpl)),
  showSay:!!(data.say||data.tpl==='script'),
  moreMenu:false,
  insertMenuOpen:false,
  showAiRefreshHint:false,
  structMismatchHint:'',
  suggestTechRootCause:false
 })
}

function textBigrams(str){
 const s=norm(str).replace(/\s+/g,'')
 const set=new Set()
 for(let i=0;i<s.length-1;i++)set.add(s.slice(i,i+2))
 return set
}
function docSimilarityPct(a,title,bodyText=''){
 const s1=textBigrams(title+' '+bodyText)
 const s2=textBigrams((a.title||'')+' '+(a.answer||'')+' '+(a.blocks||[]).map(b=>readPlain(b.html)).join(' '))
 if(!s1.size||!s2.size)return 0
 let inter=0
 s1.forEach(g=>{if(s2.has(g))inter++})
 const union=s1.size+s2.size-inter
 const jaccard=union?inter/union:0
 const titleHit=norm(a.title)&&norm(title)&&(norm(a.title).includes(norm(title).slice(0,5))||norm(title).includes(norm(a.title).slice(0,5)))
 return Math.min(99,Math.round(Math.max(jaccard*140,titleHit?76:0)))
}
function similarDocs(title,id,bodyText=''){
 const s=norm(title+' '+bodyText)
 if(!s||s.length<4)return []
 return db.docs.filter(x=>x.id!=id&&canRead(x))
  .map(x=>({doc:x,pct:docSimilarityPct(x,title,bodyText)}))
  .filter(x=>x.pct>=45)
  .sort((a,b)=>b.pct-a.pct)
  .slice(0,3)
}
function folderOptions(val){
 return catalogTree().map(g=>`<optgroup label="${esc(g.name)}">${g.children.map(c=>`<option value="${esc(c.id)}" ${c.id==val?'selected':''}>${esc(g.name)} / ${esc(c.name)}</option>`).join('')}</optgroup>`).join('')
}

/* ========== 正文快捷章节、导入↔手工切换 & AI 帮我填 ========== */
function getEditorPositionsLive(){
 const form=$('#editor')
 if(form)return ALL_POS_NAMES.filter(p=>form.querySelector(`input[name="pos_${p}"]`)?.checked)
 return view.data?.positions||[]
}
function addSpecialSectionToBody(secId){
 const def=BODY_QUICK_SECTIONS.find(x=>x.id===secId)
 if(!def||view.data?.readOnly||view.data?.contentMode==='import')return
 const exists=pages.findIndex(b=>secId==='redline'?isRedlineHeading(b.label):secId==='say'?isSayHeading(b.label):isRegionHeading(b.label))
 if(exists>=0)return focusSectionInEditor(exists,true)
 pushDocUndo('添加'+def.label)
 pages.push(freshPage(def.placeholderHtml||'<p></p>',def.label))
 dirty=true;if(view.data){view.data.blocks=pages;view.data.hasUserModified=true}
 mountUnifiedEditor(pages.length-1,true)
 if(typeof scheduleReadiness==='function')scheduleReadiness(true)
 toast('已插入「'+def.label+'」章节，可直接在正文编辑')
}
function convertImportToManual(){
 if(!view.data||view.data.readOnly||view.data.contentMode!=='import')return
 if(!confirm('转为手工录入后，可直接修改正文内容，但不再关联原导入文件或飞书快照。确认转换？'))return
 const cur=getDraft()
 pushDocUndo('转为手工编辑')
 cur.contentMode='manual'
 cur.blocks=hydrateSpecialSections(cur,cur.blocks||[])
 pages=structuredClone(cur.blocks)
 cur.hasUserModified=true
 view.data=cur;dirty=true
 render(true)
 if(typeof scheduleReadiness==='function')scheduleReadiness(true)
 toast('已转为手工录入模式，正文可直接编辑（⌘Z 可撤销）')
}
function syncImportedFeishu(){
 if(!view.data||view.data.readOnly||view.data.contentMode!=='import')return
 const cur=getDraft()
 pushDocUndo('同步飞书最新快照')
 const syncedAt=new Date().toTimeString().slice(0,5)
 const nextBlocks=[
  {...freshPage('<p>试驾发车前必须核验客户有效驾驶证原件并签署电子试驾协议，讲解辅助驾驶系统边界并补充夜间雨雾路线提示。严禁使用“自动驾驶”等违规表述。</p>','准备工作与安全红线',cur.importInfo?.name||'飞书文档')},
  {...freshPage('<p>遇到暴雨或路段积水超过 20 cm 时，立即改走高架备选路线，不得强行涉水。</p>','暴雨积水路段规避',cur.importInfo?.name||'飞书文档')}
 ]
 cur.blocks=nextBlocks
 pages=nextBlocks
 cur.importInfo={...(cur.importInfo||{}),kind:'feishu',pagesCount:nextBlocks.length,syncedAt}
 if(cur.baseVer)cur.overwroteBody=true
 cur.hasUserModified=true
 view.data=cur;dirty=true
 render(true)
 if(typeof scheduleReadiness==='function')scheduleReadiness(true)
 toast('已同步飞书最新快照（'+syncedAt+'）')
}

/* ========== AI 帮我填（隔离受限章节与待校对图片，识别电子发票与乱码熔断） ========== */
function aiPublicStats(draftObj){
 const a=draftObj||view.data
 const list=(pages&&pages.length)?pages:(a?.blocks||[])
 // 严禁读取：已排除页、受限章节、以及识别不清/待校对的扫描页
 const pub=list.filter(b=>!b.excluded&&rulesOf(b).length==0&&!b.needsReview&&!/data-needs-review="true"/.test(b.html||'')&&contentText(b.html).replace(/\s+/g,'').length>0)
 const bodyResCnt=list.filter(b=>rulesOf(b).length>0&&pageContent(b)).length
 const pubText=pub.map(b=>contentText(b.html)).join('\n').trim()
 const chars=pubText.replace(/\s+/g,'').length
 return {pub,resCnt:bodyResCnt,pubText,chars,ready:chars>=12}
}
function detectInvoiceOrVoucher(text){
 const isInv=/(电子发票|增值税.*发票|普通发票|专用发票|发票号码|纳税人识别号|统一社会信用代码|价税合计|开票日期)/.test(text)
 if(!isInv)return null
 const kindMatch=text.match(/电子发票（[^）]{2,10}）|增值税(?:普通|专用)发票/)
 const kind=kindMatch?kindMatch[0]:'电子发票/财务凭证'
 const numMatch=text.match(/(?:发票号码|No\.?)\s*[:：]?\s*(\d{8,24})/i)||text.match(/\b(\d{18,22})\b/)
 const dateMatch=text.match(/(20\d{2}[年/-]\d{1,2}[月/-]\d{1,2}日?)/)
 const amtMatch=text.match(/(?:价税合计|小写|合计)[^\d¥￥]{0,12}[¥￥]?\s*(\d+(?:\.\d{1,2})?)/)
 const maskedNo=numMatch?numMatch[1].slice(0,4)+'****'+numMatch[1].slice(-4):''
 const parts=[`本件为${kind}归档件`]
 if(dateMatch)parts.push(`开票日期 ${dateMatch[1]}`)
 if(maskedNo)parts.push(`发票号 ${maskedNo}（已自动隐藏中间位）`)
 if(amtMatch)parts.push(`价税合计 ¥${amtMatch[1]}`)
 const summary=parts.join('，')+'，用于财务报销或交付开票核对留档参考。'
 return {
  summary,
  hint:'已识别为电子发票：AI 已转为自然语言摘要并跳过票面印刷条款；已自动隐藏票号中间位。',
  hasTaxOrNo:!!(numMatch||/[0-9A-HJ-NPQRTUWXY]{18}/.test(text))
 }
}
function isLowQualityOcr(text){
 const clean=String(text||'').replace(/\s+/g,'')
 if(clean.length<16)return false
 const nonZh=clean.replace(/[\u4e00-\u9fa5]/g,'').length
 const ratio=nonZh/clean.length
 const zhPhrases=(text.match(/[\u4e00-\u9fa5]{6,}/g)||[]).length
 const hasBizKw=/(续航|交付|验车|补贴|金融|贴息|试驾|辅助驾驶|车机|备件|索赔|门店|客户|车型|选装|质保|规范|流程|协议)/.test(text)
 return !hasBizKw&&ratio>0.48&&zhPhrases<2
}
function cleanSummarySentence(raw){
 return raw.replace(/(?:名称|统一社会信用代码|纳税人识别号|项目名称|规格型号|单位|数量|单价|金额|税率|税额)\s*[:：]?/g,'').replace(/\s+/g,' ').trim()
}
function aiRecommendFromBody(a){
 const st=aiPublicStats(a)
 const title=(($('#editor [name=title]')?.value||a.title)||'').trim()
 const full=(title+'\n'+st.pubText).trim()
 if(!st.ready&&full.replace(/\s+/g,'').length<12)return null

 const inv=detectInvoiceOrVoucher(st.pubText+'\n'+title)
 if(inv){
  const pos=a.positions?.length?a.positions:['交付专员']
  return {
   answer:inv.summary,redline:'',cars:['全车系'],positions:pos,folder:a.folder||'ops-spec',
   simQs:['电子发票怎么核对开票信息？','交付开票凭证在哪里查？','发票信息有误如何处理？'],
   pubCnt:st.pub.length,resCnt:st.resCnt,aiHint:inv.hint,invoice:true,circuitBreak:false
  }
 }
 if(isLowQualityOcr(st.pubText)){
  return {
   answer:'',redline:'',cars:a.cars?.length?a.cars:['全车系'],positions:a.positions?.length?a.positions:['零售顾问'],
   folder:a.folder||'prod-su7',simQs:title?suggestSimilarQuestions(title,a.cars):[],
   pubCnt:st.pub.length,resCnt:st.resCnt,
   aiHint:'这份文件识别不清，AI 不会使用其中的文字，请对照原页手动补全摘要或适用说明。',
   circuitBreak:true
  }
 }
 const sentences=st.pubText.split(/[。\n！？]/).map(cleanSummarySentence).filter(x=>x.length>=10&&!/^(第\s*\d+\s*页|幻灯片\s*\d+)$/.test(x))
 const topTwo=sentences.slice(0,2).join('；')
 const answer=topTwo?(topTwo.slice(0,135)+(topTwo.endsWith('。')?'':'。')):''
 const redLineMatch=sentences.find(s=>/(严禁|禁止向客户|不可承诺|不得混用|不得承诺|自动驾驶|绝对承诺|100%)/.test(s)&&!/(不得涂改|不得转借|发票专用章)/.test(s))
 const redline=redLineMatch?(redLineMatch.endsWith('。')?redLineMatch:redLineMatch+'。'):''

 const cars=[]
 if(/新一代\s*SU7/i.test(full))cars.push('新一代 SU7')
 if(/第一代\s*SU7|老款\s*SU7/i.test(full))cars.push('第一代 SU7')
 if(/Ultra/i.test(full))cars.push('SU7 Ultra')
 if(/YU7/i.test(full))cars.push('YU7')
 if(!cars.length)cars.push('全车系')

 const pos=[]
 if(/(售价|权益|补贴|金融|贴息|续航|选装|竞品|锁单|下单|异议|话术)/.test(full))pos.push('零售顾问','DCC专员')
 if(/(试驾|智驾|辅助驾驶|路线|驾照)/.test(full))pos.push('试驾专员')
 if(/(交付|验车|PDI|提车|上牌|随车|钥匙|家充|延期)/.test(full))pos.push('交付专员')
 if(/(OTA|故障|排查|质保|保养|车机|控车|维修)/.test(full))pos.push('服务顾问','客服专员')
 if(/(备件|索赔|三包|调拨|缺货)/.test(full))pos.push('备件专员')
 if(!pos.length)pos.push('零售顾问','交付专员')
 const positions=[...new Set(pos)]

 let folder=a.folder||''
 if(!folder){
  folder='prod-su7'
  if(/(交付|验车|PDI|提车)/.test(full))folder='deliv-pdi'
  else if(/(钥匙|App|激活)/.test(full))folder='deliv-key'
  else if(/(家充|充电桩)/.test(full))folder='deliv-chg'
  else if(/(国补|地补|置换|贴息|金融|锁单权益)/.test(full))folder='sales-fin'
  else if(/(试驾|辅助驾驶)/.test(full))folder='sales-td'
  else if(/(OTA|座舱|控车|排查)/.test(full))folder='after-diag'
  else if(/(备件|三包|索赔)/.test(full))folder='after-parts'
  else if(/YU7/i.test(full))folder='prod-yu7'
  else if(/Ultra/i.test(full))folder='prod-ultra'
 }
 const simQs=suggestSimilarQuestions(title||st.pub[0]?.label||'核心口径',cars)
 return {answer,redline,cars,positions,folder,simQs,pubCnt:st.pub.length,resCnt:st.resCnt,aiHint:'',circuitBreak:false}
}

function aiAutofillAll(forceAnswer=false){
 const cur=getDraft()
 const st=aiPublicStats(cur)
 if(!st.ready){
  toast('请先在正文输入或导入有文字的内容（至少 12 个字），AI 将基于公开部分提炼')
  $('#paper .ProseMirror')?.focus()
  return
 }
 const rec=aiRecommendFromBody(cur)
 if(!rec)return toast('暂未识别到可提炼的公开正文内容')
 const marks=new Set(cur.aiMarks||[])
 cur.aiHint=rec.aiHint||''
 // 不覆盖原则：已有手填且非强制刷新时保留手填
 if(rec.answer&&(!cur.answer||marks.has('answer')||forceAnswer)){cur.answer=rec.answer;marks.add('answer')}
 if(rec.redline){
  if(cur.contentMode==='manual'){
   const idx=pages.findIndex(b=>isRedlineHeading(b.label))
   if(idx<0){pages.push(freshPage('<p>'+esc(rec.redline)+'</p>','合规红线'));cur.blocks=pages;cur.redline=rec.redline}
   else if(!readPlain(pages[idx].html)){pages[idx].html='<p>'+esc(rec.redline)+'</p>';cur.blocks=pages;cur.redline=rec.redline}
  }else if(!cur.redline){cur.redline=rec.redline}
  marks.add('redline')
 }
 if(rec.cars?.length&&(!cur.cars?.length||(cur.cars.length===1&&cur.cars[0]==='全车系')||marks.has('cars')||forceAnswer)){cur.cars=rec.cars;marks.add('cars')}
 if(cur.restrictPositions&&rec.positions?.length&&(!cur.positions?.length||marks.has('positions')||forceAnswer)){cur.positions=rec.positions;marks.add('positions')}
 if(rec.folder&&(!cur.folder||marks.has('folder'))){cur.folder=rec.folder;marks.add('folder')}
 if(rec.simQs?.length){cur.similarQs=[...new Set([...(cur.similarQs||[]),...rec.simQs])];cur.tags=cur.similarQs.join(' ');marks.add('simQs')}
 cur.aiMarks=[...marks]
 cur.hasUserModified=true
 view.showAiRefreshHint=false
 view.data=cur;dirty=true;render(true)
 if(rec.circuitBreak)return toast('这份文件识别不清，AI 不会使用其中的文字，请对照原页手动补充摘要')
 if(rec.invoice)return toast('已识别为电子发票：已生成自然语言摘要，并隐藏票号')
 toast(`AI 已基于 ${rec.pubCnt} 节公开内容帮你填好摘要与属性${st.resCnt?'（已安全隔离 '+st.resCnt+' 节受限内容）':''}`)
}
function updateEditorAiWidgets(){
 const dot=$('#aiReadyDot'),btnEl=$('#aiFillBtn')
 if(!view.data)return
 const st=aiPublicStats(view.data)
 if(dot)dot.classList.toggle('on',st.ready)
 if(btnEl)btnEl.title=st.ready?`已读取 ${st.chars} 字公开正文${st.resCnt?'（已隔离 '+st.resCnt+' 节受限内容）':''}`:'请先录入或导入正文（至少 12 个字）'
}

function collectProofItems(a){
 const out=[]
 ;(a.blocks||[]).forEach(b=>{if(b.proof)out.push({title:b.label||'原页图片',proof:b.proof,html:stripEditorMeta(b.html),rule:ruleName(b),locked:rulesOf(b).length>0,src:a.importInfo?.name||'原页导入'})})
 return out
}

/* ========== 统一大屏预览抽屉（0.5 秒直达，含发布态阅读+隐藏节占位 / 原件对照 / 前置鉴权搜问） ========== */
let pvState={tab:'read',actor:'hq',showHidden:true,viewport:'pc',proofIdx:0,probeActor:'sales',probeQ:'',probeRes:''}
function openUnifiedPreview(initialTab='read'){
 const a=getDraft()
 view.data=a
 pvState={tab:initialTab,actor:whoAmI(),showHidden:true,viewport:pvState.viewport||'pc',proofIdx:0,probeActor:whoAmI()==='hq'?'sales':whoAmI(),probeQ:pvState.probeQ||'',probeRes:''}
 renderUnifiedPreviewModal()
}
function renderUnifiedPreviewModal(){
 const a=view.data||getDraft()
 const proofs=collectProofItems(a)
 if(pvState.tab==='proof'&&!proofs.length)pvState.tab='read'
 const tabs=`<div class="pv-tabs">
  <button type="button" class="pv-tab ${pvState.tab==='read'?'on':''}" data-a="pvTab" data-v="read">${ic('eye',14)}发布态阅读</button>
  ${proofs.length?`<button type="button" class="pv-tab ${pvState.tab==='proof'?'on':''}" data-a="pvTab" data-v="proof">${ic('file-up',14)}原件对照 (${proofs.length})</button>`:''}
  <button type="button" class="pv-tab ${pvState.tab==='probe'?'on':''}" data-a="pvTab" data-v="probe">${ic('sparkles',14)}AI 搜问测试</button>
 </div>`
 let body=''
 if(pvState.tab==='read'){
  const actorOpts=Object.entries(roles).map(([k,r])=>`<option value="${k}" ${pvState.actor===k?'selected':''}>${esc(r[0])}（${r[3]}）</option>`).join('')+`<option value="external" ${pvState.actor==='external'?'selected':''}>对外客户卡片视角</option>`
  const isMob=pvState.viewport==='mobile'
  const vpToggle=`<div class="pv-vp-group"><button type="button" class="chip ${!isMob?'selected':''}" data-a="pvViewport" data-v="pc">${ic('monitor' in icons?'monitor':'eye',13)}PC 端</button><button type="button" class="chip ${isMob?'selected':''}" data-a="pvViewport" data-v="mobile">${ic('smartphone',13)}手机端</button></div>`
  const ctrl=`<div class="pv-ctrl">
   <div class="row wrap" style="gap:10px">
    <label class="row" style="gap:6px"><span class="muted" style="font-size:12.5px">模拟查看身份</span><select id="pvActor" style="width:auto;font-size:12.5px;padding:5px 9px">${actorOpts}</select></label>
    ${pvState.actor!=='external'?`<label class="row" style="gap:5px;font-size:12.5px;cursor:pointer"><input id="pvShowHidden" type="checkbox" ${pvState.showHidden?'checked':''}><span>显示隐藏节占位</span></label>`:''}
   </div>
   ${vpToggle}
  </div>`
  const wrapVp=inner=>isMob?`<div class="pv-phone-frame">${inner}</div>`:inner
  if(pvState.actor==='external'){
   const canExt=!isRestricted(a)&&!a.internalOnly&&authorityOf(a)!=='experience'
   body=ctrl+wrapVp(canExt?`<div class="customer" style="margin-top:12px"><small>${esc((a.cars||['全车系']).join(' / '))} · ${esc(a.end?'有效至 '+a.end:'长期有效')}</small><h3>${esc(a.title||'（未填写标题）')}</h3><p class="pre">${esc(a.say||a.answer||'（尚未填写对客话术或核心结论）')}</p></div><small class="muted">对外卡片仅展示对客话术与适用范围，内部步骤、合规红线与受限分节均自动隔离。</small>`:`<div class="dangerbox" style="margin-top:12px"><b>🔒 禁止转为对外客户卡片</b><p>${authorityOf(a)==='experience'?'当前权威度设为「一线实战经验」（销冠分享/实战参考），不可直接转为对外客户卡片。':'当前范围设为「'+esc(ACL_TIERS.find(t=>t.v===aclValueOf(a))?.label||'内部锁定')+'」，对外客户不可见且无法导出对外卡片。'}</p></div>`)
  }else if(!canActorReadDoc(a,pvState.actor)){
   const denyText=a.restrictPositions?('仅指定岗位可见：'+((a.positions||[]).join('、')||'暂未勾选任何岗位')):scopeNames[scopeOf(a)]
   body=ctrl+wrapVp(`<div class="dangerbox" style="margin-top:12px"><b>🚫 整篇不可见</b><p>模拟身份「${esc(roles[pvState.actor]?.[0]||pvState.actor)}」不在当前「谁能看」授权范围内（${esc(denyText)}）。</p></div>`)
  }else{
   const secHtml=(a.blocks||[]).filter(b=>!b.excluded).map(b=>{
    const vis=blockVisible(a,b,'article',pvState.actor)
    if(!vis){
     return pvState.showHidden?`<div class="pv-hidden-sec">${ic('lock-keyhole',14)}<span>此节对当前身份不可见 ·「${esc(b.label||'正文')}」仅 <b>${esc(ruleName(b))}</b> 可见</span></div>`:''
    }
    return `<div class="rblock">${row('<strong>'+esc(b.label||'正文')+'</strong>',rulesOf(b).length?tag('🔒 '+ruleName(b),'purple'):'')}<div class="rtext">${stripEditorMeta(b.html)}</div>${b.reviewNote?`<div class="tipinline">📝 补充批注：${esc(b.reviewNote)}</div>`:''}</div>`
   }).join('')
   const impTopTag=a.importInfo?tag((a.importInfo.kind==='feishu'?'🔗 引用飞书':'📄 导入原件')+' · '+a.importInfo.name.slice(0,20),'blue'):''
   const effDateText=(a.start?a.start+' ~ ':'')+(a.end?('有效至 '+a.end):'长期有效')
   body=ctrl+wrapVp(`<div class="sample" style="margin-top:12px">
    <h2 style="margin-top:0">${esc(a.title||'（未命名草稿）')}</h2>
    ${row(scopeTag(a),tag(tplOf(a).name,tplOf(a).color),impTopTag,tag(folderName(a.folder),'blue'),tag((a.cars||['全车系']).join('/'),'blue'),tag(effDateText,a.end?'orange':'gray'))}
    ${a.importLead?`<div class="summary pre"><b>导读说明</b><p>${esc(a.importLead)}</p></div>`:''}
    ${a.redline?`<div class="redline-box" style="margin-top:10px"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}
    ${a.answer?`<div class="summary pre">${esc(a.answer)}</div>`:''}
    ${secHtml||'<p class="muted">（正文暂空）</p>'}
    ${a.say&&!a.internalOnly?`<div class="speech"><b>对客话术</b><p>${esc(a.say)}</p></div>`:''}
    ${Object.keys(a.regionNotes||{}).length?`<div class="subcard spacing"><b>📍 城市差异贴士</b>${Object.entries(a.regionNotes).map(([c,t])=>`<p style="margin:4px 0;font-size:12.5px"><b>${esc(c)}：</b>${esc(t)}</p>`).join('')}</div>`:''}
   </div>`)
  }
 }else if(pvState.tab==='proof'){
  const cur=proofs[Math.min(pvState.proofIdx,proofs.length-1)]
  body=`<div class="pv-ctrl"><div class="row wrap" style="gap:5px">${proofs.map((it,i)=>`<button type="button" class="chip ${i===pvState.proofIdx?'selected':''}" data-a="pvProofIdx" data-v="${i}">${esc(it.title.slice(0,18))}${it.locked?' 🔒':''}</button>`).join('')}</div></div>
  <div class="proof spacing" style="margin-top:12px">${cur.proof?`<img alt="原页图像" src="${esc(cur.proof)}">`:`<div class="panel" style="padding:14px"><small class="muted">原件来源：${esc(cur.src)}</small></div>`}<div class="panel" style="padding:14px"><div class="between" style="margin-bottom:8px"><b>${esc(cur.title)}</b>${tag(cur.rule,cur.locked?'purple':'teal')}</div><div class="rtext">${sanitizeBody(cur.html)}</div></div></div>`
 }else{
  const actorOpts=Object.entries(roles).map(([k,r])=>`<option value="${k}" ${pvState.probeActor===k?'selected':''}>${esc(r[0])}（${r[3]}）</option>`).join('')
  body=`<div class="pv-ctrl">
   <label class="row" style="gap:6px"><span class="muted" style="font-size:12.5px">模拟提问身份</span><select id="pvProbeActor" style="width:auto;font-size:12.5px;padding:5px 9px">${actorOpts}</select></label>
   <div class="row" style="flex:1;min-width:220px;gap:6px"><input id="pvProbeQ" type="text" value="${esc(pvState.probeQ)}" placeholder="输入一线或客户口语提问测试命中…" style="flex:1;padding:6px 10px;font-size:13px">${btn('runPvProbe','测试命中','search','primary slim')}</div>
  </div>
  <div id="pvProbeBox" style="margin-top:12px">${pvState.probeRes||'<p class="muted" style="font-size:12.5px">测试会严格按「模拟提问身份」过滤权限：无权查看的章节绝不会被 AI 召回。</p>'}</div>`
 }
 openModal('预览 · '+(a.title||'未命名草稿'),tabs+body,true)
 $('.modal')?.classList.add('xlwide')
}
function runUnifiedProbe(){
 const a=view.data||getDraft()
 const q=($('#pvProbeQ')?.value||pvState.probeQ||'').trim()
 const actor=$('#pvProbeActor')?.value||pvState.probeActor||whoAmI()
 pvState.probeQ=q;pvState.probeActor=actor
 if(!q){pvState.probeRes='<div class="warn">请输入一句提问再测试。</div>';return renderUnifiedPreviewModal()}
 if(!canActorReadDoc(a,actor)){
  const denyText=a.restrictPositions?('仅指定岗位可见：'+((a.positions||[]).join('、')||'暂未勾选任何岗位')):scopeNames[scopeOf(a)]
  pvState.probeRes=`<div class="dangerbox"><b>🔒 前置鉴权拦截</b><p>提问身份「${esc(roles[actor]?.[0])}」无权查看整篇内容（${esc(denyText)}），AI 召回已直接拦截，零信息泄露。</p></div>`
  return renderUnifiedPreviewModal()
 }
 if(!hasScene(a,'ai')){
  pvState.probeRes=`<div class="warn"><b>🔕 当前未勾选「一线 AI 搜问」应用场景</b><p style="margin:4px 0 0;font-size:12.5px">已按应用场景严格隔离：当前仅用于「${esc(scenesLabelText(a))}」，不会被一线 AI 搜问召回。如需进入 AI 搜问，请在右栏勾选「一线 AI 搜问」。</p></div>`
  return renderUnifiedPreviewModal()
 }
 const kws=norm(q).split(/[\s，。？！、,?!]+/).filter(w=>w.length>=2)
 const tokens=kws.length?kws:[norm(q)]
 const hits=[],blockedHits=[]
 const checkUnit=(label,txt,visible,ruleText)=>{
  const hay=norm(label+' '+txt)
  const score=tokens.reduce((s,t)=>s+(hay.includes(t)?32:0),0)+(hay.includes(norm(q))?25:0)
  if(score>0){
   if(visible)hits.push({label,txt,score:Math.min(99,score+30),ruleText})
   else blockedHits.push({label,ruleText})
  }
 }
 ;(a.blocks||[]).forEach(b=>checkUnit(b.label||'正文',contentText(b.html),blockVisible(a,b,'article',actor),ruleName(b)))
 const metaHit=tokens.some(t=>norm(a.title+' '+a.answer+' '+(a.similarQs||[]).join(' ')).includes(t))
 hits.sort((x,y)=>y.score-x.score)
 if(hits.length||metaHit){
  const top=hits[0],auth=authorityMeta(a)
  const preview=top?highlightText(top.txt.slice(0,120),q):highlightText(a.answer||a.title,q)
  pvState.probeRes=`<div class="probe-hit"><div class="between wrap" style="gap:6px"><b>✓ 命中 ${top?'章节「'+esc(top.label)+'」':'标题 / 摘要 / 相似问'}</b><div class="row" style="gap:5px">${tag(auth.label,auth.color)}${tag((top?.score||88)+'% 匹配','teal')}</div></div><p style="font-size:13px;margin:6px 0 0;line-height:1.6">${preview}</p><small class="muted" style="display:block;margin-top:5px">排序权重：${esc(auth.tip)}</small></div>`+
   (blockedHits.length?`<div class="warn" style="margin-top:8px;font-size:12px">🔒 另检测到 ${blockedHits.length} 处受限章节包含相关词，已按「${esc(roles[actor]?.[0])}」权限隔离拦截。</div>`:'')
 }else if(blockedHits.length){
  pvState.probeRes=`<div class="warn"><b>🔒 命中内容均受权限隔离（已拦截）</b><p style="margin:4px 0 0;font-size:12.5px">仅在受限章节「${esc(blockedHits[0].label)}」（${esc(blockedHits[0].ruleText)}）出现该词，对「${esc(roles[actor]?.[0])}」不可召回，防泄密校验通过。</p></div>`
 }else{
  pvState.probeRes=`<div class="warn"><div class="between wrap"><div><b>未命中「${esc(q)}」</b><p style="margin:3px 0 0;font-size:12px">建议将该口语问法加入「相似问法」，即可立即提升检索命中率。</p></div>${btn('probeAddSimQ','+ 添加为相似问','plus','primary slim',q)}</div></div>`
 }
 renderUnifiedPreviewModal()
}

/* ========== WP5：编辑页切换知识类型（含 3 种方式 + 严格权限合并 + 隐藏字段保留） ========== */
let switchTypeState=null
function handleSwitchKnowledgeType(targetTplId){
 view.edTypeMenu=false
 const cur=getDraft()
 const prevTplId=tplOf(cur).id
 if(targetTplId===prevTplId)return render(true)
 const nextTpl=TEMPLATES[targetTplId]||TEMPLATES.manual
 const bodyHasContent=hasBodyUserContent()

 if(!bodyHasContent){
  pushDocUndo('切换为'+nextTpl.name)
  applyTypeChangeToDraft(cur,targetTplId,buildTemplateBlocks({tpl:nextTpl.id}))
  view.data=cur;dirty=true;cur.hasUserModified=true;render(true)
  return toast('已切换为「'+nextTpl.name+'」（按 ⌘Z 可撤销）')
 }
 if(targetTplId==='manual'){
  pushDocUndo('切换为'+nextTpl.name)
  const kept=pages.filter(b=>contentText(b.html)||/<(img|table|hr)\b/i.test(b.html)||rulesOf(b).length)
  applyTypeChangeToDraft(cur,'manual',kept.length?kept:buildTemplateBlocks({tpl:'manual'}))
  view.data=cur;dirty=true;cur.hasUserModified=true;render(true)
  return toast('已切换为「'+nextTpl.name+'」，原有章节已保留（按 ⌘Z 可撤销）')
 }
 const mappings=mapSectionsForTypeSwitch(pages,targetTplId)
 switchTypeState={prevTplId,targetTplId,mode:'reorganize',mappings}
 renderSwitchTypeModal()
}
function renderSwitchTypeModal(){
 const st=switchTypeState
 if(!st)return
 const prevTpl=TEMPLATES[st.prevTplId],nextTpl=TEMPLATES[st.targetTplId]
 const targetSections=[...typeMetaOf(st.targetTplId).skeleton.map(s=>s.label),'未归类']
 const mergedWarnings=[]
 if(st.mode==='reorganize'){
  const byTarget=new Map()
  st.mappings.forEach(m=>{if(!byTarget.has(m.targetLabel))byTarget.set(m.targetLabel,[]);byTarget.get(m.targetLabel).push(m)})
  for(const [tLabel,list] of byTarget.entries()){
   const locks=list.map(x=>x.access).filter(a=>a&&a!=='inherit')
   if(locks.length){
    const merged=combineStrictScope(locks)
    mergedWarnings.push(`「${tLabel}」章节将继承「${accessLabels[merged]||merged}」范围`)
   }
  }
 }
 const mapTable=st.mode==='reorganize'?`<div class="sw-map-list">
  <div class="sw-map-hd"><span>现有章节内容</span><span>将放到新类型章节</span></div>
  ${st.mappings.map((m,i)=>`<div class="sw-map-row">
   <div><b>${esc(m.sourceLabel)}</b> <small class="muted">(${m.count} 段)</small>${m.rules.length?tag('🔒 '+ruleName(m.sourcePage),'purple'):''}</div>
   <select data-sw-map="${i}">${targetSections.map(s=>`<option value="${esc(s)}" ${s===m.targetLabel?'selected':''}>${esc(s)}</option>`).join('')}</select>
  </div>`).join('')}
 </div>`:''
 const warnBox=mergedWarnings.length?`<div class="warn" style="margin:8px 0">${mergedWarnings.map(w=>'<p style="margin:2px 0">🔒 '+esc(w)+'</p>').join('')}</div>`:''
 const revNote=view.data?.baseVer?'<div class="warn" style="margin:8px 0">切换知识类型会作为「核心改版」发布。</div>':''
 const btnCls=st.mode==='reset'?'danger':'primary'
 const btnTxt=st.mode==='reset'?'清空并套用':'确认切换'

 openModal(`从「${prevTpl.name}」切换为「${nextTpl.name}」`,`<div id="switchTypeModal">
  <div class="sw-mode-list">
   <label class="sw-mode-opt ${st.mode==='reorganize'?'on':''}"><input type="radio" name="swMode" value="reorganize" ${st.mode==='reorganize'?'checked':''}><div><b>按新类型重新整理（推荐）</b><small>按标题和首句归入新章节，不丢失任何内容</small></div></label>
   <label class="sw-mode-opt ${st.mode==='keep'?'on':''}"><input type="radio" name="swMode" value="keep" ${st.mode==='keep'?'checked':''}><div><b>保留现有章节不动，只补上新类型缺少的章节</b><small>原有章节和顺序完全保留</small></div></label>
   <label class="sw-mode-opt ${st.mode==='reset'?'on':''}"><input type="radio" name="swMode" value="reset" ${st.mode==='reset'?'checked':''}><div><b>清空当前正文，直接套用新类型的空白骨架（覆盖整个编辑框）</b><small>将清除当前正文重填，可用 ⌘Z 一步撤销</small></div></label>
  </div>
  ${mapTable}${warnBox}${revNote}
  <div class="between wrap spacing" style="margin-top:12px">
   <small class="muted">${st.mode==='reset'?'切换后可按 ⌘Z 完整恢复原正文':'不会删除任何内容，切换后可按 ⌘Z 撤销'}</small>
   <div class="row" style="gap:8px">${btn('close','取消','','outline')}<button type="button" class="${btnCls}" data-a="confirmSwitchType">${ic('check',15)}${btnTxt}</button></div>
  </div>
 </div>`,true)
}
function confirmSwitchType(){
 const st=switchTypeState
 if(!st)return
 const cur=getDraft()
 const nextTpl=TEMPLATES[st.targetTplId]
 pushDocUndo('切换为'+nextTpl.name)
 let newPages=[]
 if(st.mode==='reset'){
  newPages=buildTemplateBlocks({tpl:nextTpl.id})
 }else if(st.mode==='keep'){
  const skel=typeMetaOf(nextTpl.id).skeleton
  const existingLabels=new Set(pages.map(p=>p.label))
  const missing=skel.filter(s=>!existingLabels.has(s.label)).map(s=>({...freshPage('<p></p>',s.label),kind:s.kind||''}))
  newPages=[...structuredClone(pages),...missing]
 }else{
  const skel=typeMetaOf(nextTpl.id).skeleton
  const buckets=new Map()
  skel.forEach(s=>buckets.set(s.label,{label:s.label,kind:s.kind||'',items:[]}))
  st.mappings.forEach(m=>{
   if(!buckets.has(m.targetLabel))buckets.set(m.targetLabel,{label:m.targetLabel,kind:'',items:[]})
   buckets.get(m.targetLabel).items.push(m.sourcePage)
  })
  for(const [label,grp] of buckets.entries()){
   if(label==='未归类'&&!grp.items.length)continue
   const html=grp.items.length?grp.items.map(b=>b.html||'<p></p>').join(''):'<p></p>'
   const access=combineStrictScope(grp.items.map(b=>b.access))
   const firstProof=grp.items.find(b=>b.proof)?.proof
   newPages.push({...freshPage(html,label,grp.items[0]?.source||'',access),kind:grp.kind||'',proof:firstProof})
  }
 }
 applyTypeChangeToDraft(cur,nextTpl.id,newPages)
 view.data=cur;dirty=true;cur.hasUserModified=true
 switchTypeState=null
 closeModal()
 render(true)
 toast('已切换为「'+nextTpl.name+'」（按 ⌘Z 可一步撤销）')
}
function applyTypeChangeToDraft(cur,targetTplId,nextBlocks){
 const prevTplId=tplOf(cur).id
 const nextTpl=TEMPLATES[targetTplId]||TEMPLATES.manual
 if(cur.baseVer&&!cur.switchedTypeFrom)cur.switchedTypeFrom=prevTplId
 cur.tpl=nextTpl.id;cur.granularity=nextTpl.granularity;cur.type=nextTpl.type
 if(!cur.reviewCycleEdited)cur.reviewCycle=nextTpl.reviewCycle
 cur.blocks=nextBlocks
 pages=nextBlocks
 if(targetTplId==='script')view.showSay=true
 if(['policy','script'].includes(targetTplId)||cur.redline)view.showRedline=true
}
function openApplyTypeSkeletonModal(){
 view.insertMenuOpen=false
 const curTpl=tplOf(view.data||{}).id
 const optsHtml=TEMPLATE_LIST.map(t=>`<button type="button" class="new-tpl-card ${t.id===curTpl?'is-active':''}" data-a="applySkeletonTypeDirect" data-v="${t.id}"><div class="row" style="gap:7px"><i class="tile ${t.color}" style="width:28px;height:28px">${ic(t.icon,15)}</i><b>${esc(t.name)}</b></div><small class="muted" style="font-size:11.5px;margin-top:4px;display:block">${esc(typeMetaOf(t.id).oneLiner)}</small></button>`).join('')
 openModal('套用知识类型骨架（覆盖整个编辑框）',`<p class="muted" style="margin-top:0">选择一种知识类型，将用该类型的标准章节骨架替换整个正文（可用 ⌘Z 一步撤销）。</p><div class="new-tpl-grid">${optsHtml}</div>`)
}
function applySkeletonTypeDirect(targetTplId){
 const cur=getDraft()
 const nextTpl=TEMPLATES[targetTplId]||TEMPLATES.manual
 if(hasBodyUserContent()&&!confirm(`确定用「${nextTpl.name}」的标准骨架覆盖整个正文吗？（操作后按 ⌘Z 可一步撤销）`))return
 pushDocUndo('套用'+nextTpl.name+'骨架')
 applyTypeChangeToDraft(cur,nextTpl.id,buildTemplateBlocks({tpl:nextTpl.id}))
 if(cur.baseVer)cur.overwroteBody=true
 view.data=cur;dirty=true;cur.hasUserModified=true
 closeModal();render(true)
 toast('已用「'+nextTpl.name+'」骨架覆盖正文')
}

/* ========== WP7：实时「还差 N 项」增量校验引擎（顶栏 / 弹窗 / 审核共用） ========== */
function getReadinessChecks(a,actor=whoAmI()){
 const checks=[]
 if(!a)return checks
 const tpl=tplOf(a)
 const dirR=dirRuleOf(a.folder)
 const blocks=a.blocks?.length?a.blocks:(pages||[])
 if(!a.title?.trim())checks.push({id:'C01',level:'block',message:'还没写标题',anchor:{field:'title'}})
 if(!a.folder)checks.push({id:'C02',level:'block',message:'还没选归在哪个目录',anchor:{field:'folder',layer:'auto'}})
 if(dirR.enableCars&&!a.cars?.length)checks.push({id:'C03',level:'block',message:'还没选适用车型',anchor:{field:'cars'}})
 if(a.restrictPositions&&!a.positions?.length)checks.push({id:'C04',level:'block',message:'已选「仅指定岗位可见」，请至少勾选 1 个岗位',anchor:{field:'aclTier'}})
 if(!scopeOf(a))checks.push({id:'C05',level:'block',message:'还没选谁能看',anchor:{field:'aclTier'}})
 if(!scenesOf(a).length)checks.push({id:'C13',level:'block',message:'请至少勾选 1 个应用场景',anchor:{field:'scenes'}})

 // C06：SOP 必须有操作步骤；新建非自由文档必须有正文内容
 if(tpl.id==='sop'&&a.contentMode!=='import'){
  const stepSec=blocks.find(b=>b.kind==='steps')
  if(!a.steps?.length||(stepSec&&rulesOf(stepSec).length)){
   checks.push({id:'C06',level:'block',message:'「标准操作步骤」还是空的',anchor:{field:'section',sectionIdx:Math.max(0,blocks.indexOf(stepSec))}})
  }else if(blocks.some(b=>b.kind==='steps'&&/<(table|img|pre|blockquote|hr)\b/i.test(b.html))){
   checks.push({id:'C06',level:'block',message:'步骤章节请使用列表或普通段落',anchor:{field:'section',sectionIdx:Math.max(0,blocks.indexOf(stepSec))}})
  }
 }else{
  const hasAnyContent=hasBodyUserContent(blocks)||!!a.answer?.trim()||(a.contentMode==='import'&&blocks.some(b=>!b.excluded))
  if(!hasAnyContent)checks.push({id:'C06',level:'block',message:'正文内容还是空的',anchor:{field:'section',sectionIdx:0}})
 }
 if((tpl.id==='policy'||dirR.requireEndDate)&&!a.end){
  checks.push({id:'C07',level:'block',message:dirR.requireEndDate?'该目录要求填写失效时间':'政策需要填写失效时间',anchor:{field:'end'}})
 }
 if((tpl.id==='policy'||dirR.requireRef)&&!a.ref?.trim()){
  checks.push({id:'C08',level:'block',message:dirR.requireRef?'该目录要求注明依据来源':'政策需要注明依据来源',anchor:{field:'ref'}})
 }
 if(a.start&&a.end&&a.end<a.start){
  checks.push({id:'C07b',level:'block',message:'失效时间不能早于生效时间',anchor:{field:'end'}})
 }
 if(richInvalid({...a,blocks})||(!isHQ()&&!mixedEditorAllowed({...a,blocks}))){
  const confIdx=Math.max(0,blocks.findIndex(b=>conflicts(a,b)||(!isHQ()&&rulesOf(b).some(r=>['tech','support','joint'].includes(r)&&!allows(r,actor)))))
  checks.push({id:'C09',level:'block',message:`「${blocks[confIdx]?.label||'某章节'}」的可见范围超出了整篇`,anchor:{field:'section',sectionIdx:confIdx}})
 }
 const allowedTiers=actor==='hq'?['staff_pub','staff_int','custom_pos','manager']:[actor,'joint']
 if(!allowedTiers.includes(aclValueOf(a))){
  const tierLabel=ACL_TIERS.find(t=>t.v===aclValueOf(a))?.label||scopeNames[scopeOf(a)]
  checks.push({id:'C10',level:'block',message:`你的角色不能设为「${tierLabel}」`,anchor:{field:'aclTier'}})
 }
 const scan=complianceScan({...a,blocks})
 const piiBlock=scan.find(x=>x.kind==='pii')
 if(piiBlock){
  checks.push({id:'C12',level:'block',piiType:piiBlock.piiType,piiSig:piiBlock.sig,message:piiBlock.msg,anchor:{field:'title'}})
 }

 // 建议处理（不阻断提审）
 if(a.title?.trim()&&[...db.docs,...db.review].filter(canRead).some(x=>x.id!=a.id&&norm(x.title)==norm(a.title)&&(!a.folder||x.folder===a.folder))){
  checks.push({id:'W01',level:'warn',message:'同目录下已有同名知识',anchor:{field:'title'}})
 }
 if(a.start&&a.start>today()){
  checks.push({id:'W02b',level:'warn',message:`将于 ${a.start} 生效（生效前仅后台可见，不进入一线检索）`,anchor:{field:'start'}})
 }
 if(a.end){
  if(a.end<today())checks.push({id:'W02',level:'warn',message:'失效时间早于今天，发布后会立即拦截',anchor:{field:'end'}})
  else{
   const days=Math.ceil((Date.parse(a.end)-Date.parse(today()))/864e5)
   if(days<=(db?.cfg?.expWarn||14))checks.push({id:'W02',level:'warn',message:`有效期还剩 ${days} 天`,anchor:{field:'end'}})
  }
 }
 const revImgs=blocks.filter(b=>b.needsReview||/data-needs-review="true"/.test(b.html||'')).length
 if(revImgs)checks.push({id:'W03',level:'warn',message:`有 ${revImgs} 页识别不清，以图片原样预览`,anchor:{field:'section',sectionIdx:Math.max(0,blocks.findIndex(b=>b.needsReview||/data-needs-review="true"/.test(b.html||'')))}})
 const openComments=(a.reviewComments||[]).filter(c=>c.status!=='resolved').length
 if(openComments)checks.push({id:'W07',level:'warn',message:`还有 ${openComments} 条审核意见未解决`,anchor:{field:'reviewComments'}})
 const uncat=blocks.findIndex(b=>b.label==='未归类'&&contentText(b.html))
 if(uncat>=0)checks.push({id:'W08',level:'warn',message:'「未归类」里还有内容，建议移到合适的章节',anchor:{field:'section',sectionIdx:uncat}})
 for(const w of scan.filter(x=>x.level==='warn'))checks.push({id:'W09',level:'warn',message:w.msg,anchor:{field:'answer'}})
 return checks
}

let readinessTimer=null,revBarTimer=null
function scheduleReadiness(immediate=false){
 clearTimeout(readinessTimer)
 if(immediate)return updateReadinessPillOnly()
 readinessTimer=setTimeout(updateReadinessPillOnly,480)
}
function updateReadinessPillOnly(){
 const pill=$('#edReadinessBadge')
 if(!pill||!view.data)return
 const cur=getDraft()
 if(view.p==='edit'&&!cur.readOnly&&dirty)saveEdAutoDraft(cur)
 const checks=getReadinessChecks(cur)
 const blocks=checks.filter(c=>c.level==='block'),warns=checks.filter(c=>c.level==='warn')
 const isUntouched=cur.isTempDraft&&!cur.hasUserModified
 pill.className='ed-readiness-pill '+(isUntouched?'is-idle':blocks.length?'is-block':warns.length?'is-warn':'is-ok')
 pill.innerHTML=blocks.length?`${ic('alert-circle',13)}<span>还差 ${blocks.length} 项</span>${ic('chevron-down',12)}`:warns.length?`${ic('triangle-alert',13)}<span>${warns.length} 条提醒</span>${ic('chevron-down',12)}`:`${ic('check-circle',13)}<span>可以提交 ✓</span>`
 if(view.edReadinessOpen){
  const pop=$('#edReadinessPop')
  if(pop)pop.innerHTML=renderReadinessListHtml(checks)
 }
}
function renderReadinessListHtml(checks){
 const blocks=checks.filter(c=>c.level==='block'),warns=checks.filter(c=>c.level==='warn')
 if(!blocks.length&&!warns.length)return '<div class="kp-state-note is-ok" style="margin:0">全部检查项均已通过，可以提交审核。</div>'
 const rowHtml=(c,i)=>`<div class="rd-item is-${c.level}">
  <button type="button" class="rd-jump" data-a="jumpCheckAnchor" data-v="${i}"><span>${c.level==='block'?'必须':'建议'}</span><b>${esc(c.message)}</b></button>
  ${c.id==='C12'?`<div class="row" style="gap:5px;margin-top:4px">${btn('maskPii','一键脱敏','shield-check','outline slim')}${btn('exemptPiiPrompt','说明为示例数据并放行','','link blueText')}</div>`:''}
 </div>`
 window._lastReadinessChecks=checks
 return (blocks.length?`<div class="rd-grp-lbl">必须处理（${blocks.length}）</div>${blocks.map((c,i)=>rowHtml(c,i)).join('')}`:'')+
  (warns.length?`<div class="rd-grp-lbl">建议处理（${warns.length}）</div>${warns.map((c,i)=>rowHtml(c,i)).join('')}`:'')
}
function jumpToReadinessAnchor(idx){
 const c=window._lastReadinessChecks?.[+idx]
 if(!c)return
 view.edReadinessOpen=false
 $('#edReadinessPop')?.setAttribute('hidden','')
 const anc=c.anchor||{}
 if(anc.layer==='auto'&&!view.edAutoOpen){view.edAutoOpen=true;$('#edAutoGroup')?.removeAttribute('hidden')}
 if(anc.layer==='more'&&!view.edMoreOpen){view.edMoreOpen=true;$('#edMoreGroup')?.removeAttribute('hidden')}
 if(window.innerWidth<1280){view.edPropsDrawer=true;$('.ed3-props')?.classList.add('is-drawer-open')}
 if(anc.field==='section'){return focusSectionInEditor(anc.sectionIdx||0,true)}
 if(anc.field==='reviewComments'){const el=$('#edCommentsBox');el?.scrollIntoView({behavior:'smooth',block:'center'});return}
 const target=$(`#editor [name="${anc.field}"]`)||$(`#edField_${anc.field}`)||$('#editor')
 if(target){
  target.scrollIntoView({behavior:'smooth',block:'center'})
  target.classList.add('field-flash')
  setTimeout(()=>target.classList.remove('field-flash'),2000)
  target.focus?.()
 }
}
function exemptPiiModal(){
 const cur=getDraft()
 const hits=collectPiiMatches(cur)
 const sig=hits.map(h=>h.kind+':'+h.val).join('|')
 openModal('说明为示例数据并放行',`<p class="muted" style="margin-top:0">检测到疑似敏感号码，如果确实为脱敏测试示例，请填写说明理由后放行（本次放行将记入合规审计日志）。</p><form data-f="exemptPii"><input type="hidden" name="sig" value="${esc(sig)}">${field('放行理由 *',area('reason','','例如：该号码为演示测试用虚构示例号码，非真实客户信息。',2))}<div class="row spacing"><button class="primary">确认放行</button>${btn('close','取消','','outline')}</div></form>`)
}
function confirmExemptPii(f){
 const reason=(f.reason||'').trim()
 if(!reason)return toast('请填写放行理由')
 const cur=getDraft()
 cur.piiExemptedSig=f.sig
 cur.piiExemptions=[...(cur.piiExemptions||[]),{sig:f.sig,reason,actor:whoAmI(),date:today()}]
 recordSecurityEvent('敏感号码示例数据放行 · '+reason,cur)
 view.data=cur;dirty=true;closeModal();render(true);toast('已记录放行理由并更新检查结果')
}

function scheduleRevBar(){
 clearTimeout(revBarTimer)
 revBarTimer=setTimeout(updateRevBarDom,480)
}
function updateRevBarDom(){
 const bar=$('#edRevBar')
 if(!bar||!view.data?.baseVer||!view.data?.id)return
 const old=doc(view.data.id)
 if(!old)return
 const cur=getDraft()
 const lvl=inferChangeLevel(old,cur)
 const reasons=collectChangeReasons(old,cur)
 const imp=docImpactSummary(old)
 const parts=[]
 if(imp.courses.length)parts.push(imp.courses.length+' 门课')
 if(imp.questions.length)parts.push(imp.questions.length+' 道题')
 if(imp.drills.length)parts.push(imp.drills.length+' 场演练')
 if(imp.signoffs.length)parts.push(imp.signoffs.length+' 个必签')
 if(imp.card)parts.push('1 张客户卡片')
 const impText=parts.length?parts.join('、'):'暂无下游绑定'
 const kpNotice=(old.kps||[]).length&&JSON.stringify(old.positions||[])!==JSON.stringify(cur.positions||[])?`（注：该知识在培训侧挂载了 ${old.kps.length} 个知识点，改岗后请去知识点中心核对）`:''
 bar.className='ed-rev-bar '+(lvl==='major'?'is-major':'is-minor')
 bar.innerHTML=`<div class="row wrap" style="gap:8px;min-width:0"><b>修订中 · 基于 v${esc(cur.baseVer)}</b><span>改了 ${reasons.length} 处</span>${tag(lvl==='major'?'预计「核心改版」':'预计「轻量修订」',lvl==='major'?'orange':'gray')}${reasons.length?`<small class="muted">因为改了：${esc(reasons.slice(0,3).join('、'))}</small>`:''}<small class="muted">· 影响 ${esc(impText)}${esc(kpNotice)}</small></div><div class="row" style="gap:6px;flex:none">${btn('openRevDiffDrawer','查看改动','diff','outline slim')}${btn('openRevImpactDrawer','查看影响','network','outline slim')}</div>`
}
function diffTokenPairs(oldStr,newStr){
 const a=String(oldStr||'').split(/([，。；！？、\n\s]+)/).filter(Boolean)
 const b=String(newStr||'').split(/([，。；！？、\n\s]+)/).filter(Boolean)
 if(a.length>140||b.length>140)return {left:esc(oldStr||'（空）'),right:esc(newStr||'（空）')}
 const m=a.length,n=b.length,dp=Array.from({length:m+1},()=>new Uint16Array(n+1))
 for(let i=m-1;i>=0;i--)for(let j=n-1;j>=0;j--)dp[i][j]=a[i]===b[j]?dp[i+1][j+1]+1:Math.max(dp[i+1][j],dp[i][j+1])
 const left=[],right=[]
 let i=0,j=0
 while(i<m&&j<n){
  if(a[i]===b[j]){left.push(esc(a[i]));right.push(esc(b[j]));i++;j++}
  else if(dp[i+1][j]>=dp[i][j+1]){left.push(`<del class="diff-del">${esc(a[i++])}</del>`)}
  else{right.push(`<ins class="diff-add">${esc(b[j++])}</ins>`)}
 }
 while(i<m)left.push(`<del class="diff-del">${esc(a[i++])}</del>`)
 while(j<n)right.push(`<ins class="diff-add">${esc(b[j++])}</ins>`)
 return {left:left.join('')||'（空）',right:right.join('')||'（空）'}
}
function generateAiChangeSummary(oldDoc,newDoc){
 if(!oldDoc){
  const secN=(newDoc.blocks||[]).length
  const hasFlow=(newDoc.blocks||[]).some(b=>/data-type="feishu-flowchart"/.test(b.html||''))
  return `AI 变更总结：首版发布《${newDoc.title||'未命名'}》${secN?`（共 ${secN} 个章节`+(hasFlow?'，含业务流程图':'')+'）':''}，覆盖 ${(newDoc.cars||['全车系']).join('/')}。`
 }
 const parts=[]
 const fieldMap={title:'标题',answer:'摘要结论',redline:'合规红线',say:'对客话术',folder:'归属目录',scope:'可见范围',cars:'适用车型',positions:'适用岗位',start:'生效时间',end:'失效时间'}
 Object.entries(fieldMap).forEach(([k,label])=>{
  if(JSON.stringify(oldDoc[k]??'')!==JSON.stringify(newDoc[k]??'')){
   if(k==='end')parts.push(`调整失效时间为「${newDoc.end||'长期有效'}」`)
   else if(k==='start')parts.push(`调整生效时间为「${newDoc.start||'立即生效'}」`)
   else parts.push(`更新「${label}」`)
  }
 })
 const oldB=oldDoc.blocks||[],newB=newDoc.blocks||[]
 const added=newB.filter(b=>!oldB.some(o=>o.uid===b.uid||o.label===b.label))
 const removed=oldB.filter(o=>!newB.some(b=>b.uid===o.uid||b.label===o.label))
 const changed=newB.filter(b=>{
  const o=oldB.find(x=>x.uid===b.uid||x.label===b.label)
  return o&&(readPlain(o.html)!==readPlain(b.html)||ruleName(o)!==ruleName(b))
 })
 if(added.length)parts.push(`新增章节「${added.map(x=>x.label||'正文').slice(0,2).join('、')}」`)
 if(changed.length)parts.push(`修订章节「${changed.map(x=>x.label||'正文').slice(0,2).join('、')}」`)
 if(removed.length)parts.push(`移除章节「${removed.map(x=>x.label||'正文').slice(0,2).join('、')}」`)
 const flowN=newB.filter(b=>/data-type="feishu-flowchart"/.test(b.html||'')).length
 const oldFlowN=oldB.filter(b=>/data-type="feishu-flowchart"/.test(b.html||'')).length
 if(flowN>oldFlowN)parts.push(`新增流程图 ${flowN-oldFlowN} 张`)
 return parts.length?`AI 变更总结：${parts.join('；')}。`:'AI 变更总结：校对排版与格式细节，核心口径保持不变。'
}
function renderSideBySideDiff(oldDoc,newDoc){
 if(!oldDoc||!newDoc)return '<p class="muted">暂无可比对的历史版本。</p>'
 const fmtVal=(a,k)=>k==='scope'?scopeNames[scopeOf(a)]:k==='folder'?folderName(a.folder):k==='tpl'?tplOf(a).name:Array.isArray(a[k])?a[k].join('、'):(a[k]||'')
 const fieldRows=Object.entries({title:'标题',folder:'归属目录',scope:'谁能看',answer:'摘要 / 核心结论',redline:'合规红线',say:'对客话术',cars:'适用车型',positions:'适用岗位',start:'生效时间',end:'失效时间',ref:'权威依据'}).filter(([k])=>fmtVal(oldDoc,k)!==fmtVal(newDoc,k)).map(([k,label])=>{
  const p=diffTokenPairs(fmtVal(oldDoc,k),fmtVal(newDoc,k))
  return `<div class="sbs-row"><div class="sbs-lbl">${esc(label)}</div><div class="sbs-cols"><div class="sbs-old"><small>旧版 v${esc(oldDoc.v)}</small><div class="pre">${p.left}</div></div><div class="sbs-new"><small>新版 v${esc(newDoc.v)}</small><div class="pre">${p.right}</div></div></div></div>`
 })
 const oldB=oldDoc.blocks||[],newB=newDoc.blocks||[]
 const secRows=[]
 const usedOld=new Set()
 newB.forEach(nb=>{
  const oi=oldB.findIndex((o,idx)=>!usedOld.has(idx)&&(o.uid===nb.uid||o.label===nb.label))
  const ob=oi>=0?(usedOld.add(oi),oldB[oi]):null
  const ot=ob?readPlain(ob.html):'',nt=readPlain(nb.html)
  const or=ob?ruleName(ob):'无',nr=ruleName(nb)
  if(!ob||ot!==nt||or!==nr){
   const p=diffTokenPairs(ot,nt)
   secRows.push(`<div class="sbs-row"><div class="sbs-lbl">章节：${esc(nb.label||'正文')}${or!==nr?`（可见：${esc(or)} → ${esc(nr)}）`:''}</div><div class="sbs-cols"><div class="sbs-old"><small>${ob?'旧版':'（新增章节）'}</small><div class="pre">${ob?p.left:'（原版无此章节）'}</div></div><div class="sbs-new"><small>新版</small><div class="pre">${p.right}</div></div></div></div>`)
  }
 })
 oldB.forEach((ob,idx)=>{
  if(!usedOld.has(idx)){
   secRows.push(`<div class="sbs-row"><div class="sbs-lbl">移除章节：${esc(ob.label||'正文')}</div><div class="sbs-cols"><div class="sbs-old"><small>旧版</small><div class="pre"><del class="diff-del">${esc(readPlain(ob.html))}</del></div></div><div class="sbs-new"><small>新版</small><div class="pre muted">（已删除）</div></div></div></div>`)
  }
 })
 const allRows=[...fieldRows,...secRows]
 return allRows.length?`<div class="sbs-wrap">${allRows.join('')}</div>`:'<p class="muted">两版本文字与字段内容一致。</p>'
}
function openRevDiffDrawer(){
 const cur=getDraft(),old=doc(cur.id)
 if(!old)return
 const aiSum=generateAiChangeSummary(old,cur)
 openModal('左右对照改动比对 · v'+old.v+' → 本次修订',`<div class="ai-inline-note" style="margin:0 0 10px">${ic('sparkles',14)}<span>${esc(aiSum)}</span></div>${blockChanges(old,cur)}${renderSideBySideDiff(old,cur)}`,true)
}
function openRevImpactDrawer(){
 const cur=getDraft(),old=doc(cur.id)
 if(!old)return
 const lvl=inferChangeLevel(old,cur),imp=docImpactSummary(old)
 const tip=lvl==='major'?'<div class="warn" style="margin-top:0">预计为「核心改版」：发布后以下关联内容会进入复核，原有客户卡片停用，已有学员成绩会保留。</div>':'<div class="kp-state-note is-ok" style="margin-top:0">预计为「轻量修订」：发布后不会暂停以下关联课程、题库或客户卡片。</div>'
 const list=[
  ...imp.courses.map(c=>`<div class="record"><div>${tag('课程','blue')}<b>${esc(c.title)}</b><small class="muted"> · 适用 ${esc(c.role)}</small></div></div>`),
  ...imp.questions.map(q=>`<div class="record"><div>${tag('题库','purple')}<b>${esc(q.q)}</b></div></div>`),
  ...imp.drills.map(d=>`<div class="record"><div>${tag('演练','orange')}<b>${esc(d.title)}</b></div></div>`),
  ...imp.signoffs.map(s=>`<div class="record"><div>${tag('必签','teal')}<b>${esc(s.title)}</b></div></div>`),
  ...(imp.projects||[]).map(p=>`<div class="record"><div>${tag('学堂项目','blue')}<b>${esc(p.name)}</b><small class="muted"> · ${esc(p.status)}</small></div></div>`),
  ...(imp.card?[`<div class="record"><div>${tag('对外客户卡片','teal')}<b>${esc(imp.card.title)}</b></div></div>`]:[])
 ].join('')
 openModal('下游影响范围 · 共 '+imp.total+' 项',tip+(list||'<p class="muted">当前没有关联的下游课程、题库或客户卡片。</p>'),true)
}

/* ========== 主编辑器（双模式画布 + 顶部来源与关键信息 + 右栏全展开） ========== */
function editor(){
 const a=view.data,tpl=tplOf(a),ro=!!a.readOnly,isImport=a.contentMode==='import'
 const dirR=dirRuleOf(a.folder)
 const bodyTxt=(a.answer||'')+' '+(a.blocks||[]).map(b=>readPlain(b.html)).join(' ')
 const sims=!a.id?similarDocs(a.title,a.id,bodyTxt):[]
 const cars=a.cars?.length?a.cars:(a.m&&a.m!='通用'?[a.m]:['全车系'])
 const showCarsDirectly=dirR.enableCars||!(cars.length===1&&cars[0]==='全车系')
 const refRequired=tpl.id==='policy'||dirR.requireRef
 const endRequired=tpl.id==='policy'||dirR.requireEndDate
 const simQs=a.similarQs?.length?a.similarQs:[]
 const aiMarks=new Set(a.aiMarks||[])
 const aiTag=k=>aiMarks.has(k)?'<span class="ai-pill">✨ AI</span>':''
 const outlineOpen=view.edOutlineOpen!==false
 const propsOpen=view.edPropsOpen!==false
 const morePropsOpen=!!view.edMorePropsOpen
 const st=aiPublicStats(a)
 const checks=getReadinessChecks(a)
 const blocks=checks.filter(c=>c.level==='block'),warns=checks.filter(c=>c.level==='warn')
 const isUntouched=a.isTempDraft&&!a.hasUserModified
 const pillCls=isUntouched?'is-idle':blocks.length?'is-block':warns.length?'is-warn':'is-ok'
 const pillText=blocks.length?`${ic('alert-circle',13)}<span>还差 ${blocks.length} 项</span>${ic('chevron-down',12)}`:warns.length?`${ic('triangle-alert',13)}<span>${warns.length} 条提醒</span>${ic('chevron-down',12)}`:`${ic('check-circle',13)}<span>可以提交 ✓</span>`
 const allComments=a.reviewComments||[]
 const openComments=allComments.filter(c=>c.status!=='resolved')
 const rightTab=view.edRightTab||(openComments.length?'comments':'props')

 // 顶部来源与关键信息摘要
 const imp=a.importInfo
 const sourceTopHtml=isImport&&imp?(
  imp.kind==='feishu'
   ?`<div class="ed-src-banner is-feishu">
      <div class="row wrap" style="gap:6px;min-width:0">${ic('link-2',14)}<span>引用飞书文档：<b>${esc(imp.name)}</b></span>${imp.syncedAt?`<small class="muted">· 同步于 ${esc(imp.syncedAt)}</small>`:''}</div>
      <div class="row" style="gap:8px;flex:none">
       ${imp.url?`<a href="${esc(imp.url)}" target="_blank" rel="noopener noreferrer" class="link blueText" style="font-size:12px">打开飞书原文 ↗</a>`:''}
       ${ro?'':`<button type="button" class="link blueText" style="font-size:12px" data-a="syncImportedFeishu">同步最新</button>`}
      </div>
     </div>`
   :`<div class="ed-src-banner is-file">
      <div class="row wrap" style="gap:6px;min-width:0">${ic('file-text',14)}<span>导入文件（仅预览）：<b>${esc(imp.name)}</b></span><small class="muted">· 共 ${imp.pagesCount||(a.blocks||[]).length} 页</small></div>
      ${ro?'':`<button type="button" class="link blueText" style="font-size:12px" data-a="replaceImportedFile">重新上传替换</button>`}
     </div>`
 ):''

 const curAclVal=aclValueOf(a),curAuth=authorityMeta(a),curScenes=scenesOf(a)
 const curAclLabel=curAclVal==='custom_pos'?posShort(a):(ACL_TIERS.find(t=>t.v===curAclVal)?.label||scopeNames[scopeOf(a)])
 const aclChipCls=curAclVal==='staff_pub'?'is-scope-pub':curAclVal==='manager'?'is-scope-mgr':'is-scope-int'
 const effStart=a.start||'',effEnd=a.end||''
 const effSummary=(effStart?effStart:'立即生效')+' ~ '+(effEnd?effEnd:'长期有效')+(effStart&&effStart>today()?'（待生效）':'')
 const metaStripHtml=`<div class="ed-meta-chips">
  <button type="button" class="ed-meta-chip" data-a="jumpMetaField" data-v="folder" title="点击修改归属目录">${ic('folder-open',12)}目录：<b>${esc(a.folder?folderShort(a.folder):'未指定')}</b></button>
  <button type="button" class="ed-meta-chip ${aclChipCls}" data-a="jumpMetaField" data-v="aclTier" title="点击修改谁能看">${ic('shield-check',12)}谁能看：<b id="edMetaAclText">${esc(curAclLabel)}</b></button>
  <button type="button" class="ed-meta-chip ${effStart&&effStart>today()?'is-pending':''}" data-a="jumpMetaField" data-v="start" title="点击修改生失效时间">${ic('calendar-days',12)}${esc(effSummary)}</button>
  ${showCarsDirectly?`<button type="button" class="ed-meta-chip" data-a="jumpMetaField" data-v="cars" title="点击修改适用车型">${ic('car',12)}车型：${esc(cars.slice(0,2).join('/'))}${cars.length>2?' 等'+cars.length:''}</button>`:''}
  <button type="button" class="ed-meta-chip" data-a="jumpMetaField" data-v="authority" title="点击修改权威度">${ic('award',12)}<b id="edMetaAuthText">${esc(curAuth.label)}</b></button>
  <button type="button" class="ed-meta-chip" data-a="jumpMetaField" data-v="scenes" title="点击修改应用场景">${ic('layers',12)}<b id="edMetaSceneText">${esc(scenesLabelText(a))}</b></button>
 </div>`

 const starterStripHtml=(!ro&&a.isTempDraft&&!isImport&&!hasBodyUserContent())?`<div class="ed-starter-strip">
  <span class="muted" style="font-size:12px">起稿方式：</span>
  <button type="button" class="starter-pill is-active" onclick="document.querySelector('#paper .ProseMirror')?.focus()">${ic('pen-line',13)}直接输入</button>
  <button type="button" class="starter-pill" data-a="openTemplateGallery">${ic('panels-top-left',13)}套用模板</button>
  <button type="button" class="starter-pill" data-a="openImportModal">${ic('file-up',13)}导入文件 / 飞书</button>
 </div>`:''

 // 右栏高频属性 + 低频折叠「更多设置」
 const fieldsMap={
  folder:`<div class="field" id="edField_folder" style="margin-top:8px"><div class="between" style="margin-bottom:4px"><span class="prop-lbl">归在目录 * ${aiTag('folder')}</span>${ro?'':btn('newFolderModal','+ 新建','','link blueText')}</div><select name="folder" ${ro?'disabled':''}><option value="">未指定目录</option>${folderOptions(a.folder)}</select></div>`,
  tplSelect:isImport?field('知识类型',`<input type="text" value="${esc(tpl.name)}（导入仅预览）" disabled>`):field('知识类型',`<select name="tplSelect" data-k="switchTplSelect" ${ro?'disabled':''}>${TEMPLATE_LIST.map(t=>`<option value="${t.id}" ${tpl.id==t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>`),
  ref:`<div class="field" id="edField_ref"><span>依据来源 ${refRequired?'*':''}</span><input type="text" name="ref" value="${esc(a.ref)}" placeholder="例如：交付手册 2026 第 4 章" ${ro?'disabled':''}></div>`,
  scenes:`<div class="field" id="edField_scenes"><span>应用场景 *</span><div class="ed-scene-list">${KNOWLEDGE_SCENES.map(s=>`<label class="chkchip"><input type="checkbox" name="scene_${s.id}" value="${s.id}" data-k="editSceneChk" ${curScenes.includes(s.id)?'checked':''} ${ro?'disabled':''}>${esc(s.label)}</label>`).join('')}</div><small class="muted" id="sceneTip" style="font-size:11px;display:block;margin-top:4px">${curScenes.includes('ai')?'勾选「一线 AI 搜问」后可被 AI 召回':'未勾选「一线 AI 搜问」：仅用于前台专题/学堂，不进入日常 AI 搜问'}</small></div>`,
  authority:`<div class="field" id="edField_authority"><span>权威度 *</span><select name="authority" data-k="editAuthority" ${ro?'disabled':''}>${AUTHORITY_LEVELS.map(lv=>`<option value="${lv.id}" ${curAuth.id===lv.id?'selected':''}>${esc(lv.label)}</option>`).join('')}</select><small class="muted" id="authTip" style="font-size:11px;display:block;margin-top:4px">${esc(curAuth.tip)}</small></div>`,
  startEnd:`<div class="ed-date-grid">
   <div class="field" id="edField_start" style="margin-top:0"><span>生效时间</span><input type="date" name="start" value="${esc(effStart)}" ${ro?'disabled':''}><small class="muted" style="font-size:10.5px">留空立即生效</small></div>
   <div class="field" id="edField_end" style="margin-top:0"><span>失效时间 ${endRequired?'*':''}</span><input type="date" name="end" value="${esc(effEnd)}" ${ro?'disabled':''}><small class="muted" style="font-size:10.5px">留空长期有效</small></div>
  </div>`,
  reviewCycle:field('复核周期',`<select name="reviewCycle" data-k="reviewCycleEdit" ${ro?'disabled':''}>${[[30,'每 30 天'],[90,'每 90 天'],[180,'每 180 天']].map(([d,l])=>`<option value="${d}" ${(a.reviewCycle||tpl.reviewCycle)==d?'selected':''}>${l}</option>`).join('')}</select>`),
  cars:`<div class="field" id="edField_cars"><span>适用车型 ${dirR.enableCars?'*':''} ${aiTag('cars')}</span>${cascadePickerHtml('edCars',CAR_TREE,cars,'car_','选择适用车型…','editCar')}</div>`,
  aclTier:scopePick(a),
  owner:field('内容负责人',`<input type="text" name="owner" value="${esc(a.owner||teams[a.d]||'总部运营')}" ${ro?'disabled':''}>`),
  answer:`<div class="field" id="edField_answer"><span>自定义摘要（选填）${aiTag('answer')}</span><textarea name="answer" rows="3" placeholder="留空时发布自动从正文首段提取，也可在提交弹窗里微调" ${ro?'disabled':''}>${esc(a.answer)}</textarea>${a.aiHint?`<div class="ai-inline-note">${ic('sparkles',12)}<span>${esc(a.aiHint)}</span></div>`:''}</div>`,
  simQs:`<div class="field" id="edField_simQs" style="margin-top:10px">
   <div class="between" style="margin-bottom:5px"><span style="margin:0">相似问法 (${simQs.length}) ${aiTag('simQs')}</span>${ro?'':btn('autoSimilarQ','AI 推荐','sparkles','link blueText')}</div>
   ${simQs.length?`<div class="simq-tags">${simQs.map((q,i)=>`<span class="simq-tag"><span>${esc(q)}</span>${ro?'':`<button type="button" data-a="delSimilarQ" data-v="${i}" title="移除">×</button>`}</span>`).join('')}</div>`:''}
   ${ro?'':`<div class="simq-add"><input id="newSimQ" type="text" placeholder="添加客户口语问法…">${btn('addSimilarQ','','plus','outline slim')}</div>`}
   <input type="hidden" name="tags" value="${esc(a.tags||simQs.join(' '))}">
  </div>`
 }

 const rightFieldsHtml=`
  <div class="prop-group"><div class="prop-gtitle">核心属性</div>${fieldsMap.folder}${fieldsMap.tplSelect}${fieldsMap.aclTier}${showCarsDirectly?fieldsMap.cars:''}${refRequired?fieldsMap.ref:''}</div>
  <div class="prop-group"><div class="prop-gtitle">生失效与应用场景</div>${fieldsMap.startEnd}${fieldsMap.scenes}${fieldsMap.authority}</div>
  <div class="prop-group is-last">
   <button type="button" class="more-toggle-btn" data-a="toggleEdMoreProps"><span>更多设置（摘要 / 检索词 / 复核）</span>${ic(morePropsOpen?'chevron-up':'chevron-down',14)}</button>
   ${morePropsOpen?`<div id="edMorePropsBody" style="margin-top:8px">${!showCarsDirectly?fieldsMap.cars:''}${!refRequired?fieldsMap.ref:''}${fieldsMap.reviewCycle}${fieldsMap.owner}${fieldsMap.answer}${fieldsMap.simQs}</div>`:''}
  </div>
 `

 const topStatusText=ro?'只读查看':a.status==='已退回'?`已退回${openComments.length?' · '+openComments.length+' 条意见待处理':''}`:a.baseVer?`修订中 · 基于 v${a.baseVer}`:a.isTempDraft&&!a.hasUserModified?'新建草稿':'草稿 · 自动保存'
 const revOld=a.baseVer&&a.id?doc(a.id):null
 const revBarHtml=revOld?`<div id="edRevBar" class="ed-rev-bar"></div>`:''

 // 审核意见 Tab 内容
 const commentsTabHtml=allComments.length?`<div id="edCommentsBox">
  <div class="between" style="margin-bottom:8px"><small class="muted">${openComments.length?`还有 ${openComments.length} 条待处理，点击定位跳转正文`:'全部意见均已解决 ✓'}</small></div>
  <div class="ed-comment-list">${allComments.map((c,ci)=>{
   const secIdx=pages.findIndex(p=>p.label===c.sectionLabel||p.uid===c.sectionId)
   const textMissing=secIdx<0||(c.anchorText&&!readPlain(pages[secIdx].html).includes(c.anchorText))
   const missingLabel=a.overwroteBody||a.switchedTypeFrom?'原文已变动':textMissing?'原文已删除':''
   return `<div class="ed-comment-item ${c.status==='resolved'?'is-done':''}">
    <div class="between wrap" style="gap:6px">
     <div class="row" style="gap:6px"><b>${esc(c.author||'审核人')}</b><small class="muted">${esc(c.createdAt||'')}</small>${c.sectionLabel?`<button type="button" class="link blueText" style="font-size:11.5px" data-r="jumpSec" data-value="${Math.max(0,secIdx)}">定位：${esc(c.sectionLabel)}</button>`:''}${missingLabel?tag(missingLabel,'orange'):''}</div>
     ${c.status==='resolved'?tag('已解决 ✓','teal'):(ro?'':`<div class="row" style="gap:5px"><button type="button" class="outline slim" data-a="replyCommentPrompt" data-v="${ci}">回复</button><button type="button" class="primary slim" data-a="resolveReviewComment" data-v="${ci}">已解决</button></div>`)}
    </div>
    ${c.anchorText?`<blockquote class="ed-comment-quote">${esc(c.anchorText)}</blockquote>`:''}
    <p style="margin:4px 0 0;font-size:12.5px">${esc(c.body)}</p>
    ${c.reply?`<div class="ed-comment-reply"><b>作者回复：</b>${esc(c.reply)}</div>`:''}
   </div>`
  }).join('')}</div>
  ${!openComments.length&&!ro?`<div style="margin-top:12px;padding-top:10px;border-top:1px solid var(--line)">${btn('preflight','全部已解决 · 重新提交审核','send','primary full')}</div>`:''}
 </div>`:`<div class="pos-empty" style="padding:24px 8px">当前暂无审核意见。<br><small class="muted">若文档被审核退回，批注将自动展示在此处并支持逐条定位。</small></div>`

 return `<form id="editor" data-f="editor">
 <div class="ed3-topbar">
  <div class="row" style="gap:8px;min-width:0">
   <button type="button" class="mini" data-a="toggleEdOutline" title="${outlineOpen?'收起左侧大纲':'展开左侧大纲'}" aria-label="切换目录大纲">${ic('panel-left',16)}</button>
   <button type="button" class="mini" data-a="edReturnBack" title="返回" aria-label="返回">${ic('arrow-left',16)}</button>
   <h1 class="ed3-h1">${a.id?'编辑知识 · KB-'+a.id:(isImport?'导入知识 · '+tpl.name:'新建知识')}</h1>
   ${a.status==='已退回'&&openComments.length?`<button type="button" class="tag red" data-a="jumpFirstComment">${esc(topStatusText)}</button>`:tag(topStatusText,a.status==='已退回'?'red':a.baseVer?'orange':'gray')}
  </div>
  <div class="row" style="gap:8px;flex-shrink:0;position:relative">
   <div class="ed-rd-wrap">
    <button type="button" id="edReadinessBadge" class="ed-readiness-pill ${pillCls}" data-a="toggleReadinessPop">${pillText}</button>
    <div id="edReadinessPop" class="ed-readiness-pop" ${view.edReadinessOpen?'':'hidden'}>${renderReadinessListHtml(checks)}</div>
   </div>
   ${btn('openUnifiedPreview','预览','eye','outline')}
   ${ro?'':btn('draft','保存草稿','save','outline')}
   ${ro?'':btn('preflight','提交审核','send','primary')}
   <button type="button" class="mini" data-a="toggleEdProps" title="${propsOpen?'收起右侧属性栏':'展开右侧属性栏'}" aria-label="切换右侧属性栏">${ic('sliders-horizontal' in icons?'sliders-horizontal':'settings-2',16)}</button>
   <button type="button" class="mini" data-a="toggleEdMore" title="更多操作" aria-label="更多操作">${ic('ellipsis',17)}</button>
   ${view.moreMenu?`<div class="ed3-more-pop">
    ${ro?`<button type="button" data-a="saveAsMyDraft">${ic('copy',14)}另存为我的草稿</button>`:`
     ${isImport?`<button type="button" data-a="replaceImportedFile">${ic('file-up',14)}重新导入替换</button><button type="button" data-a="convertImportToManual">${ic('pencil-line',14)}转为手工编辑</button>`:`<button type="button" data-a="openTemplateGallery">${ic('panels-top-left',14)}套用知识模板</button>`}
     <button type="button" data-a="saveAsDirTemplate">${ic('bookmark',14)}设为本目录模板</button>
     <button type="button" data-a="maskPii">${ic('shield-check',14)}全文敏感信息脱敏</button>
     <button type="button" data-a="saveAsMyDraft">${ic('copy',14)}另存为新草稿</button>
     ${a.baseVer?`<button type="button" data-a="abandonRevision" class="err">${ic('rotate-ccw',14)}放弃本次修订</button>`:''}
     ${a.id&&!a.baseVer?`<button type="button" data-a="deleteMyDraft" class="err">${ic('trash-2',14)}删除草稿</button>`:''}
    `}
    ${a.id&&doc(a.id)?`<button type="button" data-a="versions" data-v="${a.id}">${ic('history',14)}查看版本记录</button>`:''}
   </div>`:''}
  </div>
 </div>

 ${ro?`<div class="warn" style="margin:0 0 10px"><div class="between wrap"><span>🔒 ${esc(a.readOnlyReason||'当前为只读查看状态')}</span>${btn('saveAsMyDraft','另存为我的草稿','copy','primary slim')}</div></div>`:''}
 ${a.recalled?`<div class="dangerbox" style="margin:0 0 10px"><b>🚨 已紧急下架：${esc(a.recallReason||'')}</b><p>修订内容需要审核发布后才能恢复一线可见。</p></div>`:''}
 ${isExpired(a)&&a.baseVer?`<div class="warn" style="margin:0 0 10px">⚠️ 已过期：一线搜问会被拦截。修改失效时间并提交审核，发布后恢复。</div>`:''}
 ${isPendingEffective(a)&&a.baseVer?`<div class="summary" style="margin:0 0 10px">⏰ 定时生效：当前设置生效时间为 <b>${esc(a.start)}</b>，到期前不进入一线搜索。</div>`:''}
 ${view.edAutoDraft&&!ro?`<div class="summary" style="margin:0 0 10px"><div class="between wrap" style="gap:8px"><span>💾 检测到上次未保存的本地编辑快照（${esc(view.edAutoDraft.savedAt||'')}），是否恢复？</span><div class="row" style="gap:6px">${btn('restoreAutoDraft','恢复未保存内容','rotate-ccw','primary slim')}${btn('discardAutoDraft','忽略并清除','','link subtle')}</div></div></div>`:''}
 ${revBarHtml}
 ${sims.length?`<div class="${sims.some(x=>x.pct>=75)?'dangerbox':'warn'}" style="margin:0 0 10px">${sims.some(x=>x.pct>=75)?'🚨 检测到高相似重复内容（≥75%）：':'🔍 已有相似知识：'}${sims.map(x=>btn('edit',`《${esc(x.doc.title)}》(${x.pct}% 相似 · v${x.doc.v})`,'pencil-line','link blueText',x.doc.id)).join(' · ')}</div>`:''}
 ${a.reason&&!allComments.length?'<div class="warn" style="margin:0 0 10px">退回意见 · '+esc(a.reason)+'</div>':''}
 ${a.ticket?'<div class="summary" style="margin:0 0 10px">关联反馈/盲区 #'+a.ticket+' · '+esc(db.tickets.find(x=>x.id==a.ticket)?.msg)+'</div>':''}

 <div class="ed3-layout ${outlineOpen?'':'is-toc-collapsed'} ${propsOpen?'':'is-props-closed'}">
  <div class="panel ed3-toc ${outlineOpen?'':'is-hidden'}">
   <div class="between" style="margin-bottom:8px;flex-wrap:nowrap;gap:4px">
    <b style="font-size:12.5px;color:var(--ink);white-space:nowrap">大纲</b>
    <div class="row" style="gap:4px;flex-wrap:nowrap;white-space:nowrap"><span id="countPages"></span>${ro||isImport?'':rbutton('add','plus','','mini')}</div>
   </div>
   <div id="pageList" class="ed3-toc-list"></div>
   <div class="ed3-toc-foot"><small class="muted">${isImport?'点击节标题定位到对应预览页':'悬停章节可上下调序、改名、删除或加锁权限'}</small></div>
  </div>

  <div class="kbs-main ed3-center">
   <section class="panel ed-title-card">
    ${sourceTopHtml}
    <div class="ed-ctx-bar">
     ${isImport?tag(tpl.name,tpl.color):`<div class="ed-type-dd-wrap">
      <button type="button" class="ed-type-pill" data-a="toggleTypeMenu" ${ro?'disabled':''}>${ic(tpl.icon,13)}<span>${esc(tpl.name)}</span>${ro?'':ic('chevron-down',12)}</button>
      ${view.edTypeMenu&&!ro?`<div class="ed-type-pop">${TEMPLATE_LIST.map(t=>`<button type="button" class="${t.id===tpl.id?'on':''}" data-a="pickSwitchType" data-v="${t.id}"><div><b>${esc(t.name)}</b><small>${esc(typeMetaOf(t.id).oneLiner)}</small></div>${t.id===tpl.id?ic('check',14):''}</button>`).join('')}</div>`:''}
     </div>`}
     <span class="tag gray">${isImport?'导入原件（仅预览）':'手工录入'}</span>
     ${dirR.minorAutoPublish&&a.baseVer?tag('本目录支持轻量修订免审','teal'):''}
    </div>
    <input class="kbs-title-input" name="title" value="${esc(a.title)}" placeholder="请输入知识标题或客户真实问法…" ${ro?'disabled':''}>
    ${metaStripHtml}
    ${starterStripHtml}
   </section>

   ${richPanel()}
  </div>

  <div class="kbs-side ed3-props ${propsOpen?'':'is-hidden'} ${view.edPropsDrawer?'is-drawer-open':''}">
   <section class="panel ed3-prop-card">
    <div class="between ed3-prop-hd">
     <div class="ed-right-tabs">
      <button type="button" class="ed-rtab ${rightTab==='props'?'is-on':''}" data-a="setEdRightTab" data-v="props">文档属性</button>
      <button type="button" class="ed-rtab ${rightTab==='comments'?'is-on':''}" data-a="setEdRightTab" data-v="comments">审核意见${openComments.length?` <em>${openComments.length}</em>`:''}</button>
     </div>
     ${ro||rightTab!=='props'?'':`<button type="button" id="aiFillBtn" class="ai-compact-btn" data-a="aiAutofillAll"><i id="aiReadyDot" class="ai-ready-dot ${st.ready?'on':''}"></i>${ic('sparkles',13)}<span>AI 填属性</span></button>`}
    </div>
    ${rightTab==='comments'?commentsTabHtml:rightFieldsHtml}
   </section>
  </div>
 </div>
 </form>`
}

function parseKvLines(s){
 const obj={}
 String(s||'').split('\n').map(x=>x.trim()).filter(Boolean).forEach(line=>{
  const [k,...rest]=line.split(/[｜|：:]/)
  if(k&&rest.length)obj[k.trim()]=rest.join('｜').trim()
 })
 return obj
}

function getDraft(){
 const form=$('#editor')
 if(!form)return view.data
 const raw=Object.fromEntries(new FormData(form))
 const tpl=TEMPLATES[raw.tplSelect]||tplOf(view.data)
 const carsDom=!!form.querySelector('#cas_edCars')
 const cars=carsDom?CAR_OPTIONS.filter(c=>form.querySelector(`input[name="car_${c}"]`)?.checked):(view.data.cars?.length?view.data.cars:['全车系'])
 const checkedPos=ALL_POS_NAMES.filter(p=>form.querySelector(`input[name="pos_${p}"]`)?.checked)
 const kps=view.data.kps||[]
 const folder=raw.folder!==undefined?raw.folder:(view.data.folder||'')
 const folderObj=flatFolders().find(f=>f.id==folder)
 const d=folderObj?folderObj.d:(view.data.d||0)
 const m=cars.includes('全车系')||!cars.length?'通用':cars[0]
 const reviewCycle=+(raw.reviewCycle||view.data.reviewCycle||tpl.reviewCycle||90)
 const blocks=(view.data.contentMode||'manual')==='import'?structuredClone(pages||view.data.blocks||[]):richSnapshot()
 const aclVal=raw.aclTier||aclValueOf(view.data)
 const parsedAcl=raw.aclTier?parseAclValue(raw.aclTier):{scope:raw.scope||view.data.scope||'staff',internalOnly:raw.internalOnly==='1'||!!form.querySelector('input[name="internalOnly"]')?.checked,restrictPositions:!!view.data.restrictPositions}
 const posDom=!!form.querySelector('#cas_edPos')
 const positions=parsedAcl.restrictPositions?(posDom?checkedPos:(view.data.positions||[])):(!view.data._aclTierTouched&&Array.isArray(view.data.positions)?view.data.positions:positionsForAcl(aclVal,checkedPos))
 const firstPlain=blocks.filter(b=>!b.excluded&&rulesOf(b).length==0&&!b.needsReview).map(b=>contentText(b.html)).join(' ').trim()
 const rawAnswer=raw.answer!==undefined?raw.answer.trim():(view.data.answer||'')
 const simQs=view.data.similarQs?.length?view.data.similarQs:(raw.tags?raw.tags.split(/\s+/).filter(Boolean):[])
 const sceneDom=!!form.querySelector('#edField_scenes')
 const scenes=sceneDom?KNOWLEDGE_SCENES.filter(s=>form.querySelector(`input[name="scene_${s.id}"]`)?.checked).map(s=>s.id):scenesOf(view.data)
 const authority=raw.authority||authorityOf(view.data)
 const synced=typeof extractFieldsFromBlocks==='function'?extractFieldsFromBlocks(blocks,view.data):{redline:view.data.redline||'',say:view.data.say||'',regionNotes:view.data.regionNotes||{}}
 return {
  ...view.data,
  tplData:(view.data.hasUserModified&&(view.data.contentMode||'manual')==='manual')?{}:structuredClone(view.data.tplData||{}),
  steps:tpl.id==='sop'?readSteps(blocks):view.data.steps||[],
  tpl:tpl.id,
  granularity:tpl.granularity,
  title:(raw.title!==undefined?raw.title:view.data.title||'').trim(),
  importLead:raw.importLead!==undefined?raw.importLead.trim():(view.data.importLead||''),
  folder,d,owner:(raw.owner!==undefined?raw.owner.trim():view.data.owner)||teams[d]||'总部运营',
  type:tpl.type,
  scope:parsedAcl.scope,
  internalOnly:parsedAcl.internalOnly,
  scenes,
  authority,
  answer:rawAnswer,
  answerFallback:firstPlain.slice(0,140),
  redline:synced.redline,
  reviewCycle,
  nextReviewAt:calcNextReview(today(),reviewCycle),
  say:synced.say,
  regionNotes:structuredClone(synced.regionNotes||{}),
  roleNotes:structuredClone(view.data.roleNotes||{}),
  cars:cars.length?cars:['全车系'],m,
  positions,
  restrictPositions:!!parsedAcl.restrictPositions,
  kps,
  start:raw.start!==undefined?raw.start.trim():(view.data.start||''),
  end:raw.end!==undefined?raw.end.trim():(view.data.end||''),
  similarQs:simQs,
  tags:simQs.join(' ')||(raw.title||view.data.title||'').trim(),
  ref:raw.ref!==undefined?raw.ref.trim():(view.data.ref||''),
  note:(raw.note!==undefined?raw.note.trim():(view.data.note||'')),
  blocks,
  authorRole:view.data.authorRole||whoAmI(),released:null,date:today(),archived:false,recalled:false,recallReason:''
 }
}

function maskPiiInForm(){
 const f=$('#editor')
 if(!f)return
 let cnt=0
 const maskStr=s=>s.replace(/(?<![0-9])(1[3-9]\d)\d{4}(\d{4})(?![0-9])/g,(_,a,b)=>{cnt++;return a+'****'+b}).replace(/\b(\d{4})\d{10,14}(\d{4})\b/g,(_,a,b)=>{cnt++;return a+'********'+b})
 f.querySelectorAll('input[type=text],textarea').forEach(el=>{
  const next=maskStr(el.value)
  if(next!=el.value)el.value=next
 })
 pages.forEach(p=>{
  const next=maskStr(p.html)
  if(next!=p.html)p.html=next
 })
 const cur=getDraft()
 view.data=cur;dirty=true;cur.hasUserModified=true;render(true);toast(cnt?'已一键脱敏 '+cnt+' 处敏感号码':'未发现需要脱敏的手机号或身份证号')
}

function newFolderModal(defaultParent=''){
 openModal('新增二级知识目录',`<form data-f="addFolder">${field('所属一级目录',`<select name="parent">${catalogTree().map(g=>`<option value="${g.id}" ${g.id===defaultParent?'selected':''}>${esc(g.name)}</option>`).join('')}</select>`)}${field('二级目录名称 *',input('name','','例如：充电权益与家充优惠'))}<button class="primary full spacing">创建目录</button></form>`)
}
function saveNewFolder(f){
 const name=(f.name||'').trim()
 if(!name)return toast('请填写目录名称')
 const id=f.parent+'-'+Date.now().toString(36).slice(-4)
 db.customFolders||=[];db.customFolders.push({id,parent:f.parent,name});save();closeModal()
 if(view.p=='edit'&&view.data){view.data=getDraft();view.data.folder=id;view.data.hasUserModified=true}
 render(true);toast('已新建目录：'+name)
}

function detectCarsInText(fullTxt){
 const found=[]
 if(/新一代\s*SU7/i.test(fullTxt))found.push('新一代 SU7')
 if(/第一代\s*SU7|老款\s*SU7/i.test(fullTxt))found.push('第一代 SU7')
 if(/Ultra/i.test(fullTxt))found.push('SU7 Ultra')
 if(/YU7/i.test(fullTxt))found.push('YU7')
 return found
}
function preflight(){
 const a=getDraft()
 if(a.readOnly)return toast('当前为只读状态，不能提交')
 view.data=a
 const tpl=tplOf(a)
 const checks=getReadinessChecks(a)
 const blockChecks=checks.filter(c=>c.level==='block')
 const inlineFixable=new Set(['C02','C07','C08'])
 const hardBlocker=blockChecks.find(c=>!inlineFixable.has(c.id))
 if(hardBlocker){
  view.edReadinessOpen=true
  updateReadinessPillOnly()
  const pop=$('#edReadinessPop');if(pop)pop.hidden=false
  return toast(hardBlocker.message)
 }
 const missFolder=blockChecks.some(c=>c.id==='C02')
 const missEnd=blockChecks.some(c=>c.id==='C07')
 const missRef=blockChecks.some(c=>c.id==='C08')
 const warns=checks.filter(c=>c.level==='warn')
 const fullTxt=(a.title||'')+' '+(a.blocks||[]).filter(b=>!b.excluded).map(b=>contentText(b.html)).join(' ')
 const isTimeSensitive=!a.end&&/限时|截止|Q[1-4]|补贴|贴息|权益|活动|\d+月/.test(fullTxt)
 const hasInternalSensitive=aclValueOf(a)==='staff_pub'&&/内部根因|赔付底线|严禁外传|仅限内部/.test(fullTxt)
 const detectedCars=(a.cars?.length===1&&a.cars[0]==='全车系')?detectCarsInText(fullTxt):[]
 const effAnswer=a.answer||a.answerFallback||''
 const old=a.id?doc(a.id):null
 const lvl=old?inferChangeLevel(old,a):'major'
 const imp=old?docImpactSummary(old):null
 const revNote=old?`<div class="warn" style="margin:8px 0">本次预计为「<b>${lvl==='major'?'核心改版':'轻量修订'}</b>」${imp?.total?`（关联 ${imp.total} 项下游资产${lvl==='major'?'将进入复核':'不受影响'}）`:''}。</div>`:''
 const aiSummary=generateAiChangeSummary(old,a)
 const dirR=dirRuleOf(a.folder)
 const flow=approvalFlowFor(a)
 const canMinorFast=!!(old&&dirR.minorAutoPublish&&lvl==='minor'&&!missFolder&&!missEnd&&!missRef)

 const inlineFixHtml=(missFolder||missEnd||missRef)?`<div class="pf-fix-box">
  <b>⚡ 提交前还差 ${[missFolder,missEnd,missRef].filter(Boolean).length} 项必填，可在此直接补齐：</b>
  ${missFolder?field('归属目录 *',`<select name="pfFolder"><option value="">请选择二级目录…</option>${folderOptions(a.folder)}</select>`):''}
  ${missEnd?field('失效时间 *',`<input type="date" name="pfEnd" value="${esc(a.end||'')}">`):''}
  ${missRef?field('依据来源 *',`<input type="text" name="pfRef" value="${esc(a.ref||'')}" placeholder="例如：2026 Q2 销售政策通知">`):''}
 </div>`:''

 const timeWarnHtml=(!missEnd&&isTimeSensitive)?`<div class="warn pf-guard-card">
  <b>⏰ 检测到时效关键词（限时/补贴/权益/月份），但未设置失效时间</b>
  <div class="row wrap" style="gap:10px;margin-top:6px">
   <input type="date" name="pfEnd" value="${esc(a.end||'')}" style="width:auto">
   <label class="row" style="gap:5px;font-size:12px;cursor:pointer"><input type="checkbox" name="pfConfirmLongTerm"><span>确认长期有效，无需截止日</span></label>
  </div>
 </div>`:''

 const sensWarnHtml=hasInternalSensitive?`<div class="dangerbox pf-guard-card">
  <div class="between wrap" style="gap:8px">
   <div><b>🚨 涉密词范围预警</b><p style="margin:3px 0 0;font-size:12.5px">正文包含「内部根因/赔付底线/仅限内部」等字样，但当前可见范围为「全员可见（可对客）」。</p></div>
   <button type="button" class="danger slim" data-a="pfNarrowInternal">一键收窄为仅内部</button>
  </div>
 </div>`:''

 const carDetectHtml=detectedCars.length?`<div class="ai-inline-note" style="margin:8px 0;justify-content:space-between;align-items:center">
  <span>✨ 自动识别到正文涉及车型：<b>${esc(detectedCars.join('、'))}</b>（当前为全车系）</span>
  <button type="button" class="light slim" data-a="pfAcceptCars" data-v="${esc(detectedCars.join('|'))}">一键采纳</button>
 </div>`:''

 openModal(canMinorFast?'确认发布（轻量修订免审） · v'+nextVer(old,'minor'):'提交审核 · v'+a.v,`
  <div class="summary" style="margin-top:0"><b>${esc(a.title)}</b><div class="row wrap" style="gap:6px;margin-top:6px">${scopeTag(a)}${tag(tpl.name,tpl.color)}${tag(a.folder?folderShort(a.folder):'待选目录','blue')}${tag((a.cars||['全车系']).join('/'),'blue')}</div><small class="muted" style="display:block;margin-top:5px">目录负责人：${esc(dirR.owner)} · 流程：${esc(canMinorFast?'轻量修订直通发布（并通知目录负责人）':flow.name)}</small></div>
  ${inlineFixHtml}
  ${sensWarnHtml}
  ${timeWarnHtml}
  ${carDetectHtml}
  ${revNote}
  ${warns.length?`<div class="warn" style="margin:10px 0"><b>⚠️ 提交前提醒：</b>${warns.map(w=>'<p style="margin:2px 0">· '+esc(w.message)+'</p>').join('')}</div>`:(!inlineFixHtml&&!sensWarnHtml&&!timeWarnHtml?`<div class="kp-state-note is-ok" style="margin:10px 0">${ic('shield-check',14)}<span>必填信息、范围权限与敏感信息检查全部通过。</span></div>`:'')}
  <div class="field">
   <div class="between" style="margin-bottom:4px"><span>搜索摘要（✨ 自动提取，可微调）</span><small class="muted">一线搜索卡片将展示此段摘要</small></div>
   ${area('pfSummary',effAnswer,'输入 1~2 句话概括核心结论，将直接展示在搜索结果卡片中',2)}
   <div class="pf-search-preview">
    <small class="muted">🔍 搜索卡片实时预览</small>
    <b>${esc(a.title)}</b>
    <p id="pfPreviewSum">${esc(effAnswer||'（将自动截取正文首段）')}</p>
   </div>
  </div>
  <div class="field">
   <div class="between" style="margin-bottom:4px"><span>本次变更摘要（✨ AI 已自动总结，无需手写）</span><button type="button" class="link blueText" style="font-size:12px" data-a="regenAiSummary">${ic('sparkles',12)}重新总结</button></div>
   ${area('submitNote',aiSummary,'AI 自动总结本次变更内容，可按需微调',2)}
  </div>
  <div class="between spacing" style="margin-bottom:0">${btn('openUnifiedPreview','打开预览','eye','link blueText')}<div class="row" style="gap:8px">${btn('close','继续修改','','outline')}${canMinorFast?btn('submit','走常规审核','','outline')+btn('publishMinorFast','确认直接发布（免审）','check','primary'):btn('submit','确认提交审核','send','primary')}</div></div>
 `,true)
}

let savingReview=false
async function persistReview(rollback){
 savingReview=true
 const shell=$('#app'),overlay=$('#overlay')
 shell.inert=overlay.inert=true
 try{if(await save())return true}finally{savingReview=false;shell.inert=overlay.inert=false}
 db=rollback;toast('本地写入失败，本次修改未生效。');return false
}
function applyPreflightModalInputs(a){
 const pfFolder=$('.modal [name=pfFolder]')?.value
 const pfEnd=$('.modal [name=pfEnd]')?.value?.trim()
 const pfRef=$('.modal [name=pfRef]')?.value?.trim()
 const pfLong=$('.modal [name=pfConfirmLongTerm]')?.checked
 const pfSum=$('.modal [name=pfSummary]')?.value?.trim()
 if(pfFolder){a.folder=pfFolder;const fo=flatFolders().find(x=>x.id===pfFolder);if(fo)a.d=fo.d}
 if(pfEnd)a.end=pfEnd
 if(pfRef)a.ref=pfRef
 if(pfSum)a.answer=pfSum
 const dirR=dirRuleOf(a.folder),tpl=tplOf(a)
 if(!a.folder)return '请先选择归属目录'
 if((tpl.id==='policy'||dirR.requireEndDate)&&!a.end)return '请填写失效时间'
 if((tpl.id==='policy'||dirR.requireRef)&&!a.ref?.trim())return '请填写依据来源'
 if($('.modal [name=pfConfirmLongTerm]')&&!a.end&&!pfLong)return '请设置失效时间，或勾选「确认长期有效」'
 return ''
}
async function saveDraft(submit=false){
 if(savingReview)return
 const rollback=structuredClone(db)
 const a=getDraft()
 if(a.readOnly)return toast('只读状态不能保存')
 if(submit){
  const errMsg=applyPreflightModalInputs(a)
  if(errMsg)return toast(errMsg)
  const sn=$('.modal [name=submitNote]')?.value?.trim()
  const old=a.id?doc(a.id):null
  a.note=sn||generateAiChangeSummary(old,a)
  a.aiSummary=a.note
  if(!a.answer&&a.answerFallback)a.answer=a.answerFallback
  a.submittedBy=whoAmI()
  a.submittedByName=(roles[whoAmI()]?.[0]||'')+'（'+(people[db.person]?.[0]||'编制专员')+'）'
  a.submittedAt=today()
  a.approvalStep=1
  a.countersignDepts=a.countersignDepts||[]
 }
 delete a.answerFallback;delete a.isTempDraft;delete a.hasUserModified;delete a.readOnly;delete a.readOnlyReason
 a.note=a.note||(a.id?generateAiChangeSummary(doc(a.id),a):'首版发布')
 a.id=a.id||db.next++;a.status=submit?'待审核':'草稿';if(submit)delete a.reason
 db.review=[a,...db.review.filter(x=>x.id!=a.id)]
 if(a.ticket){let t=db.tickets.find(t=>t.id==a.ticket);if(t){t.related=a.id;t.state='处理中'}}
 if(submit)db.notices.unshift({text:'有新的知识等待审核 · '+a.title+'（提交人：'+(a.submittedByName||roles[whoAmI()][0])+'）',id:null,page:'review',actor:whoAmI()})
 if(!await persistReview(rollback))return
 clearEdAutoDraft();delete view.edAutoDraft
 releaseMyEditLock(a.id)
 window.finishedEdit=true
 closeModal()
 dirty=false;nav(submit?'review':'manage',{tab:a.status},true);toast(submit?'已进入分级审核队列':'草稿已保存')
}
async function publishMinorFast(){
 if(savingReview)return
 const rollback=structuredClone(db)
 const a=getDraft(),old=a.id?doc(a.id):null
 if(!old||a.readOnly)return toast('当前不满足免审直发条件')
 const errMsg=applyPreflightModalInputs(a)
 if(errMsg)return toast(errMsg)
 const sn=$('.modal [name=submitNote]')?.value?.trim()
 a.note=sn||generateAiChangeSummary(old,a)
 if(!a.answer&&a.answerFallback)a.answer=a.answerFallback
 const nextV=nextVer(old,'minor')
 const dirR=dirRuleOf(a.folder)
 const past=[{...old,past:[]},...old.past].slice(0,10)
 const keepRelease=old.released&&!isRestricted(a)&&!a.internalOnly?{...old.released,v:nextV}:null
 const compatVersions=[...new Set([...(old.compatVersions||[]),old.v])]
 const published={...a,v:nextV,compatVersions,released:keepRelease,hits:old.hits||0,down:0,date:today(),opinion:'轻量修订免审直发（已抄送目录负责人 '+dirR.owner+'）',past,status:'已发布',trainReviewPending:!!old.trainReviewPending}
 delete published.answerFallback;delete published.isTempDraft;delete published.hasUserModified;delete published.readOnly;delete published.readOnlyReason;delete published.baseVer
 db.docs=[published,...db.docs.filter(x=>x.id!=old.id)]
 db.review=db.review.filter(x=>x.id!=old.id)
 db.stats.pub++
 recordSecurityEvent('轻量修订免审直发 · v'+old.v+' → v'+nextV+'（已通知目录负责人 '+dirR.owner+'）',published)
 recordNotice('轻量修订已直发 · '+published.title+' v'+nextV+'（抄送 '+dirR.owner+'）',published.id)
 if(!await persistReview(rollback))return
 clearEdAutoDraft();delete view.edAutoDraft
 releaseMyEditLock(old.id)
 window.finishedEdit=true
 closeModal()
 dirty=false;nav('manage',{tab:'已发布'},true);toast('轻量修订已直接发布（v'+nextV+'），已通知目录负责人 '+dirR.owner)
}

function previewArticle(a,withAuditAnnotate=false){
 const blocksHtml=(a.blocks||[]).map((b,bi)=>`<div class="rblock">${row('<strong>'+esc(b.label||'正文')+'</strong>',rulesOf(b).length?tag(ruleName(b),'purple'):'',withAuditAnnotate?`<button type="button" class="link blueText" style="font-size:11.5px" data-a="addAuditComment" data-v="${esc(a.id+':'+bi)}">💬 加批注</button>`:'')}<div class="rtext">${stripEditorMeta(b.html)}</div></div>`).join('')
 const richSection=blocksHtml?`<div class="rread"><h3>正文审核 · 含受限内容</h3>${blocksHtml}</div>`:richRead(a,'review')
 const commentsHtml=(a.reviewComments||[]).length?`<div class="subcard spacing"><b>💬 段落批注 (${a.reviewComments.length})</b>${a.reviewComments.map(c=>`<div style="margin-top:6px;padding:6px 8px;border-radius:7px;background:#fffaf2;border:1px solid #ffe4b5;font-size:12px"><div class="between"><b>${esc(c.sectionLabel||'正文')} · ${esc(c.author)}</b>${tag(c.status==='resolved'?'已解决':'待处理',c.status==='resolved'?'teal':'orange')}</div><p style="margin:3px 0 0">${esc(c.body)}</p>${c.reply?`<p style="margin:3px 0 0;color:#0a7c66">作者回复：${esc(c.reply)}</p>`:''}</div>`).join('')}</div>`:''
 const effLine=(a.start?('生效 '+a.start+' ~ '):'')+(a.end?'有效至 '+a.end:'长期有效')
 const impLine=a.importInfo?(a.importInfo.kind==='feishu'?'🔗 引用飞书：'+a.importInfo.name:'📄 导入文件：'+a.importInfo.name):''
 return `<div class="sample"><h2>${esc(a.title)}</h2>${row(scopeTag(a),tag(tplOf(a).name,tplOf(a).color),tag(folderName(a.folder),'blue'),tag(a.type),tag((a.cars||[a.m]).join('/'),'blue'),tag(effLine))}${impLine?`<p class="muted" style="font-size:12.5px">${esc(impLine)}</p>`:''}${a.redline?`<div class="redline-box"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}<div class="summary pre">${esc(a.answer)}</div>${steps(a)}${richSection}${commentsHtml}${a.say&&!a.internalOnly?'<div class="speech"><b>对客话术</b><p>'+esc(a.say)+'</p></div>':'<p class="muted">仅内部使用</p>'}<p>可见与适用岗位 · ${esc(posSummary(a))}</p><p>应用场景 · ${esc(scenesLabelText(a))}　|　权威度 · ${esc(authorityMeta(a).label)}</p><p>依据来源 · ${esc(a.ref)}</p><p>相似问法 · ${esc(a.tags)}</p><p>变更摘要 · ${esc(a.note||'首版')}</p></div>`
}

function audit(id){
 if(!canDraft(byId(id))||byId(id).status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),old=doc(id)
 const autoLevel=a.changeLevel||inferChangeLevel(old,a)
 const majorVer=old?(a.v&&a.v!==old.v&&!a.baseVer?a.v:nextVer(old,'major')):'1.0'
 const minorVer=old?nextVer(old,'minor'):'1.0'
 const dirR=dirRuleOf(a.folder),flow=approvalFlowFor(a),curStep=Math.min(flow.steps.length-1,a.approvalStep||1)
 const submitter=a.submittedByName||((roles[a.authorRole||whoAmI()]?.[0]||'')+'（内容负责人）')
 const reviewerOpts=[
  {v:'dir_reviewer',label:`${dirR.reviewGroup} · 授权审核人（推荐，与提交人分离）`},
  {v:'dir_owner',label:`目录负责人：${dirR.owner}`},
  ...(flow.id==='policy'?[{v:'tian_final',label:'田老师（政策专项终审）'}]:[]),
  {v:'self_submitter',label:`🚫 ${submitter}（提交人本人 · 测试自审拦截）`}
 ]
 const curPick=a._auditReviewerPick||'dir_reviewer'
 const isSelfBlocked=curPick==='self_submitter'
 const flowBar=`<div class="subcard spacing">
  <div class="between wrap" style="gap:6px"><b>${esc(flow.name)}</b><div class="row" style="gap:6px">${tag('目录负责人：'+dirR.owner+(dirR.inherited?'（继承一级）':''),'blue')}${tag('审核分组：'+dirR.reviewGroup,'purple')}</div></div>
  <div class="flow-stepper">${flow.steps.map((s,idx)=>`<div class="flow-step ${idx<curStep?'is-done':idx===curStep?'is-cur':''}"><em>${idx<curStep?'✓':idx+1}</em><div><b>${esc(s.label)}</b><small>${esc(s.roleHint)}</small></div></div>`).join('')}</div>
  <div class="between wrap" style="gap:8px;margin-top:8px">
   <div class="row wrap" style="gap:8px"><small class="muted">提交人：<b>${esc(submitter)}</b></small><label class="row" style="gap:4px;font-size:12px"><span>当前审核身份：</span><select id="auditReviewerPick" data-k="auditReviewerPick" data-v="${id}" style="width:auto;padding:4px 8px;font-size:12px">${reviewerOpts.map(o=>`<option value="${o.v}" ${curPick===o.v?'selected':''}>${esc(o.label)}</option>`).join('')}</select></label></div>
   ${curStep<flow.steps.length-1?btn('advanceApprovalStep','推进到下一审批节点','arrow-right','outline slim',id):tag('已到终审发布节点','teal')}
  </div>
  ${`<div id="auditSelfBlockWarn" class="dangerbox" style="margin:8px 0 0" ${isSelfBlocked?'':'hidden'}><b>🚫 禁止自己审核自己</b><p style="margin:3px 0 0;font-size:12.5px">规则校验：自己发布/提交的知识不能由本人审核。请切换为审核分组其他成员或目录负责人后再发布。</p></div>`}
 </div>`
 const aiSumBox=`<div class="ai-inline-note" style="margin:8px 0">${ic('sparkles',14)}<div><b>AI 变更摘要（可微调）：</b><input id="auditAiNote" type="text" value="${esc(a.note||generateAiChangeSummary(old,a))}" style="margin-top:4px;width:100%;font-size:12.5px;padding:5px 8px"></div></div>`
 const curAclV=aclValueOf(a),curSc=scenesOf(a),curCars=a.cars?.length?a.cars:['全车系']
 const quickFixHtml=`<details class="subcard spacing audit-quickfix"><summary><b>🛠️ 审核人快捷修正属性（无需退回，发布时直接生效）</b></summary>
  <div class="aq-grid">
   <label class="field" style="margin:0"><span>归属目录</span><select name="aqFolder">${folderOptions(a.folder)}</select></label>
   <label class="field" style="margin:0"><span>谁能看</span><select name="aqAclTier">${ACL_TIERS.map(t=>`<option value="${t.v}" ${t.v===curAclV?'selected':''}>${esc(t.label)}</option>`).join('')}</select></label>
   <label class="field" style="margin:0"><span>生效时间</span><input type="date" name="aqStart" value="${esc(a.start||'')}"></label>
   <label class="field" style="margin:0"><span>失效时间</span><input type="date" name="aqEnd" value="${esc(a.end||'')}"></label>
  </div>
  <div class="field" style="margin-top:8px"><span>适用车型</span><div class="row wrap" style="gap:6px">${CAR_OPTIONS.map(c=>`<label class="chkchip"><input type="checkbox" name="aqCar" value="${esc(c)}" ${curCars.includes(c)?'checked':''}>${esc(c)}</label>`).join('')}</div></div>
  <div class="field" style="margin-top:8px"><span>应用场景</span><div class="row wrap" style="gap:6px">${KNOWLEDGE_SCENES.map(s=>`<label class="chkchip"><input type="checkbox" name="aqScene" value="${s.id}" ${curSc.includes(s.id)?'checked':''}>${esc(s.label)}</label>`).join('')}</div></div>
 </details>`
 const diffHtml=old?`<details class="subcard spacing" open><summary><b>左右对照高亮比对（旧版 v${esc(old.v)} vs 本次提交）</b></summary>${renderSideBySideDiff(old,a)}</details>`:''
 const levelBox=old?`<div class="subcard spacing"><b>变更影响级别</b><div class="row spacing" style="margin-bottom:4px"><label class="chkchip"><input type="radio" name="changeLevel" value="major" ${autoLevel=='major'?'checked':''}>核心改版（v${esc(old.v)} → v${esc(majorVer)} · 停用旧外卡并触发关联资产复核）</label><label class="chkchip"><input type="radio" name="changeLevel" value="minor" ${autoLevel=='minor'?'checked':''}>轻量修订（v${esc(old.v)} → v${esc(minorVer)} · 兼容旧版，不暂停关联题库/课程/必签）</label></div></div>`:''
 openModal('审核发布 · KB-'+id,`<h3>${old?'版本变更　v'+old.v+' → v'+(autoLevel=='minor'?minorVer:majorVer):'新增知识 · v1.0'}</h3>${flowBar}${aiSumBox}${quickFixHtml}${levelBox}${blockChanges(old,a)}${diffHtml}<div class="divider"></div>${previewArticle(a,true)}<div id="auditCommentDraftBox"></div><div class="divider"></div><label class="row spacing"><input id="alsoTrain" type="checkbox">通过后${db.classes.some(c=>c.k==id&&!c.retired)?'复核关联课程并下发复训（保留旧成绩）':'转为场景必修课'}</label><label class="row spacing"><input id="alsoSign" type="checkbox" ${isHQ()&&!isRestricted(a)?'':'disabled'}>通过后立即发起「定向必签通知」触达目标岗位</label>${field('审核意见 · 退回时必填',area('opinion','','请说明需要调整的内容（退回将直退 Owner 重走首节点）',2))}<label class="row spacing"><input type="checkbox" id="verified">已人工核对来源依据、合规红线、分段权限与对客表述</label>${row(btn('reject','退回 Owner 重审','undo-2','outline',id),btn('publish','通过并发布','check','primary',id))}`,true)
}

function openAuditCommentInput(draftId,secIdx){
 const a=byId(draftId)
 if(!a)return
 const b=(a.blocks||[])[secIdx]
 const box=$('#auditCommentDraftBox')
 if(!box)return
 box.innerHTML=`<div class="subcard" style="background:#fffaf2;border-color:#ffd79a;margin:8px 0">
  <div class="between"><b>为「${esc(b?.label||'正文')}」添加段落批注</b><button type="button" class="link subtle" onclick="this.closest('.subcard').remove()">取消</button></div>
  <input id="auditCmAnchor" type="text" placeholder="摘录要指出的原句（选填）" value="${esc(readPlain(b?.html||'').slice(0,36))}" style="margin-top:6px;font-size:12px;padding:5px 8px">
  <textarea id="auditCmBody" rows="2" placeholder="写明这一段需要修改的问题…" style="margin-top:6px;font-size:12.5px"></textarea>
  <button type="button" class="primary slim" style="margin-top:6px" data-a="saveAuditComment" data-v="${draftId}:${secIdx}">保存批注</button>
 </div>`
 $('#auditCmBody')?.focus()
}

async function decide(id,ok){
 if(savingReview||!canDraft(byId(id))||byId(id).status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),opinion=$('.modal textarea[name=opinion]')?.value.trim()||$('.modal textarea')?.value.trim()||'',old=doc(id)
 if(ok&&($('#auditReviewerPick')?.value==='self_submitter'||a._auditReviewerPick==='self_submitter'))return toast('禁止自审：自己发布的知识不能自己审核，请切换审核人')
 if(!ok&&!opinion)return toast('请填写退回意见')
 if(ok&&!$('#verified').checked)return toast('请先勾选审核确认')
 // 应用审核人快捷修正属性
 if(ok&&$('.modal .audit-quickfix')){
  const aqMods=[]
  const nf=$('.modal [name=aqFolder]')?.value
  if(nf&&nf!==a.folder){a.folder=nf;const fo=flatFolders().find(x=>x.id===nf);if(fo)a.d=fo.d;aqMods.push('目录')}
  const nacl=$('.modal [name=aqAclTier]')?.value
  if(nacl&&nacl!==aclValueOf(a)){const p=parseAclValue(nacl);a.scope=p.scope;a.internalOnly=p.internalOnly;a.restrictPositions=!!p.restrictPositions;aqMods.push('权限')}
  const ns=$('.modal [name=aqStart]')?.value??a.start,ne=$('.modal [name=aqEnd]')?.value??a.end
  if(ns!==(a.start||'')){a.start=ns;aqMods.push('生效日')}
  if(ne!==(a.end||'')){a.end=ne;aqMods.push('失效日')}
  const ncars=[...$$('.modal input[name=aqCar]:checked')].map(x=>x.value)
  if(ncars.length&&JSON.stringify(ncars)!==JSON.stringify(a.cars||[])){a.cars=ncars;a.m=ncars.includes('全车系')?'通用':ncars[0];aqMods.push('车型')}
  const nsc=[...$$('.modal input[name=aqScene]:checked')].map(x=>x.value)
  if(nsc.length&&JSON.stringify(nsc)!==JSON.stringify(scenesOf(a))){a.scenes=nsc;aqMods.push('应用场景')}
  if(aqMods.length)a._aqMods=aqMods
 }
 if(ok&&a.start&&a.end&&a.end<a.start)return toast('失效时间不能早于生效时间，请退回修改')
 if(ok&&a.end&&a.end<today())return toast('内容已过期，请退回修改')
 const editedNote=$('#auditAiNote')?.value?.trim()
 if(editedNote)a.note=editedNote
 if(ok&&a._aqMods?.length){a.note=(a.note||'')+'（审核人快捷修正：'+a._aqMods.join('、')+'）';delete a._aqMods}
 const level=old?($('.modal input[name=changeLevel]:checked')?.value||inferChangeLevel(old,a)):'major'
 const isMinor=!!old&&level==='minor'
 const nextV=!old?'1.0':isMinor?nextVer(old,'minor'):(a.v&&a.v!==old.v&&!a.baseVer?a.v:nextVer(old,'major'))
 const rollback=structuredClone(db)
 if(!ok){a.status='已退回';a.reason=opinion;a.approvalStep=0;a.reviewStarted=true;recordNotice('知识已退回 Owner · '+a.title,null,'manage')}
 else{
  const past=old?[{...old,past:[]},...old.past].slice(0,10):[]
  const keepRelease=isMinor&&old?.released&&!isRestricted(a)&&!a.internalOnly?{...old.released,v:nextV}:null
  if(old?.released&&!keepRelease)recordSecurityEvent('来源换版 · 原对外卡片停用',old)
  if(isMinor)recordSecurityEvent('轻量修订发布 · v'+old.v+' → v'+nextV+'（兼容旧版）',a)
  const compatVersions=isMinor?[...new Set([...(old.compatVersions||[]),old.v])]:[]
  const published={...a,v:nextV,compatVersions,released:keepRelease,hits:old?.hits||0,down:0,date:today(),opinion,past,status:'已发布',trainReviewPending:isMinor?!!old.trainReviewPending:!!old}
  delete published.ticket;delete published.baseVer;delete published.changeLevel;delete published.switchedTypeFrom;delete published.overwroteBody;delete published.reviewStarted;delete published._auditReviewerPick
  db.docs=[published,...db.docs.filter(x=>x.id!=id)]
  db.review=db.review.filter(x=>x.id!=id);db.stats.pub++
  if(a.ticket){const t=db.tickets.find(x=>x.id==a.ticket);if(t){
   const individual=['服务跟进','交付异常'].includes(t.kind)
   t.state=individual?'处理中':'已解决';t.response='已发布《'+a.title+'》v'+nextV+(individual?'，请单独确认客户处理结果。':'');t.related=a.id;recordNotice('反馈 #'+a.ticket+(individual?' 关联知识已发布，待确认个案':' 已解决'),a.id)
  }}
  recordNotice('已发布 · '+a.title+' v'+nextV,a.id)
 }
 const link=ok&&$('#alsoTrain')?.checked
 const doSign=ok&&$('#alsoSign')?.checked
 const affected=db.classes.filter(c=>c.k==id&&!c.retired)
 if(ok&&!isMinor&&affected.length)recordNotice('知识已更新，'+affected.length+' 门课程需复核（保留旧成绩）',null,'ticket')
 if(!await persistReview(rollback))return
 closeModal();render(true)
 if(doSign&&link&&canEdit(doc(id))){
  return openModal('发布成功 · 后续任务',row(btn('openSignCreate','发起定向必签','badge-check','primary',id),
   affected.length?btn('renewCourse','复核关联课程','refresh-cw','outline',affected[0].id):btn('buildCourse','新建课程','plus','outline',id))+'<p class="muted">课程可在反馈与到期中复核，必签可由知识详情发起。</p>')
 }
 if(doSign)return openSignCreateModal(+id)
 if(link&&canEdit(doc(id)))return buildCourse(+id,affected[0]?.id)
 toast(ok?(isMinor?'轻量修订已发布（下游题库/课程/外卡保持有效）':'已发布，全端搜索与 AI 即刻生效'):'已退回 Owner，需从首节点重审')
}

function versions(id){
 const a=doc(id)
 const list=[a,...(a.past||[])].filter(x=>x&&canRead(x)&&(isHQ()||mixedEditorAllowed(x)))
 const leftIdx=Math.min(list.length-1,Math.max(0,view.verL??1))
 const rightIdx=Math.min(list.length-1,Math.max(0,view.verR??0))
 const cmpBox=list.length>=2?`<div class="subcard spacing">
  <div class="between wrap" style="gap:8px;margin-bottom:8px"><b>左右版本差异对比（逐段高亮）</b><div class="row" style="gap:6px"><select id="verCmpL" data-k="verCmp" data-v="${id}" style="width:auto;padding:4px 8px;font-size:12px">${list.map((v,i)=>`<option value="${i}" ${i===leftIdx?'selected':''}>旧：v${esc(v.v)} (${esc(v.date)})</option>`).join('')}</select><span>对比</span><select id="verCmpR" data-k="verCmp" data-v="${id}" style="width:auto;padding:4px 8px;font-size:12px">${list.map((v,i)=>`<option value="${i}" ${i===rightIdx?'selected':''}>新：v${esc(v.v)} (${esc(v.date)})</option>`).join('')}</select></div></div>
  ${renderSideBySideDiff(list[leftIdx],list[rightIdx])}
 </div>`:''
 openModal('版本记录 · KB-'+id,cmpBox+list.map((x,i)=>`<div class="version"><div class="between"><b>v${esc(x.v)} · ${esc(x.date)}</b>${!i?statusTag(docStatusLabel(a)):byId(id)?tag('历史版本'):btn('restore','基于此版修订','undo-2','link blueText',id+'-'+i)}</div><details><summary>${esc(x.note||'查看该版内容')}</summary>${previewArticle(x)}</details></div>`).join(''),true)
}
function feedback(id='',q='',kind='内容纠错'){
 const a=doc(id)
 openModal('提交反馈 / 搜问盲区 / 合规举报',`<form data-f="feedback">${a?'<div class="summary">关联 《'+esc(a.title)+'》 v'+a.v+'</div>':''}<input type="hidden" name="id" value="${esc(id)}">${field('反馈类型',select('kind',['内容缺失','搜问盲区','内容纠错','合规风险举报','服务跟进','交付异常'],a?kind:kind=='内容纠错'?'搜问盲区':kind))}${field('问题描述 *',area('msg',q,'写明客户问法、遇到场景或合规风险点，避免填写真实客户手机号。',5))}<p class="muted">将直达「待维护与课题池」，总部可一键补录 QA、修订原文或转课题池立项。</p><div class="row spacing"><button class="primary">${ic('send')}提交工单</button>${btn('close','取消','','outline')}</div></form>`)
}
function submitTicket(kind,msg,id){
 if(!msg.trim())return toast('请填写问题描述')
 const t={id:db.tickets.length+1,kind,msg:msg.trim(),actor:whoAmI(),pos:myPosName(),region:ctx.area||'全国',hits:1,date:today(),by:roles[whoAmI()][0],state:'待受理',doc:+id,v:doc(id)?.v}
 db.tickets.unshift(t);notify('新增'+kind+' #'+t.id,null,'ticket')
 return t
}
function renew30(id){
 const a=doc(id)
 if(!a||!canEdit(a))return toast('无权续期')
 const base=a.end&&a.end>today()?Date.parse(a.end):Date.parse(today())
 a.end=new Date(base+30*864e5).toISOString().slice(0,10)
 securityEvent('续期 30 天至 '+a.end,a)
 render(true);toast('已续期 30 天，新失效日：'+a.end)
}
