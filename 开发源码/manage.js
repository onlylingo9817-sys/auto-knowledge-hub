const colorFor=status=>({'已发布':'teal','草稿':'gray','已退回':'red','待审核':'orange','待受理':'orange','处理中':'blue','已解决':'teal','已归档':'gray','已过期':'red','已熔断':'red','待评估':'orange','已采纳':'blue','已闭环':'teal','已忽略':'gray'}[status]||'gray')
const statusTag=s=>tag(s,colorFor(s))
const field=(label,inside,extra='')=>`<label class="field ${extra}"><span>${label}</span>${inside}</label>`
const input=(n,v='',ph='',kind='text')=>`<input type="${kind}" name="${n}" value="${esc(v)}" placeholder="${esc(ph)}">`
const area=(n,v='',ph='',rows=3)=>`<textarea name="${n}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea>`
const select=(n,l,v)=>`<select name="${n}">${opts(l,v)}</select>`
function filterBar(all,tab,selected){
 return row(...all.map(k=>btn('tab',k+' '+tab.filter(x=>k=='全部'||x.status==k).length,'','chip '+(k==selected?'selected':''),k)))
}

function docStatusLabel(a){
 if(a.recalled)return '已熔断'
 if(a.archived)return '已归档'
 if(isExpired(a))return '已过期'
 return '已发布'
}

function desk(){
 const audit=view.p=='review',tab=view.tab||(audit?'待审核':'全部'),words=view.words||'',folder=view.folder||'',gran=view.gran||'全部粒度',m=view.m||'全部车型',pos=view.pos||'全部岗位',layout=view.layout||'table'
 const allItems=[...db.review.filter(canDraft),...db.docs.filter(canEdit).map(a=>({...a,status:docStatusLabel(a)}))].filter(a=>!audit||['已退回','待审核'].includes(a.status))
 const byFolder=allItems.filter(a=>!folder||a.folder==folder||flatFolders().find(f=>f.id==a.folder)?.parent==folder)
 const list=byFolder.filter(a=>
  (tab=='全部'||a.status==tab)&&
  (!view.tplFilter||view.tplFilter=='全部模板'||tplOf(a).id==view.tplFilter)&&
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

 const tableView=pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr>${audit?'':'<th style="width:34px"><input type="checkbox" data-k="bulkAll" '+(allChecked?'checked':'')+' aria-label="全选当前页"></th>'}<th style="min-width:290px">知识标题 / 编号 / 模板</th><th style="width:128px">归属目录</th><th style="width:120px">车型与岗位</th><th style="width:98px">版本 / 复核</th><th style="width:96px">状态 / 范围</th><th style="width:132px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(a=>{
  const pending=a.status=='待审核',liveDoc=['已发布','已归档','已过期','已熔断'].includes(a.status)
  const tpl=tplOf(a)
  const expTag=a.recalled?'<span class="err">已熔断</span>':isExpired(a)?'<span class="err">已过期 '+a.end+'</span>':isExpiring(a)?'<span style="color:#d97706">临期 '+a.end+'</span>':isStale(a)?'<span style="color:#d97706">陈旧待复核</span>':(a.end||'长期 · 复核 '+String(a.nextReviewAt||'').slice(5))
  const hit=words?extractHitSnippet(a,words):null
  return `<tr class="${bulkSelected.has(a.id)?'selrow':''}">${audit?'':`<td><input type="checkbox" data-k="bulkOne" value="${a.id}" ${bulkSelected.has(a.id)?'checked':''}></td>`}<td><div class="t-title"><button type="button" class="link-title" data-a="${liveDoc&&valid(a)?'doc':'edit'}" data-v="${a.id}">${words?highlightText(a.title||'未命名知识',words):esc(a.title||'未命名知识')}</button></div><div class="row" style="gap:5px;margin-top:4px"><small class="muted">KB-${a.id}</small>${tag(tpl.badge,tpl.color)}${a.redline?tag('红线','red'):''}${!liveDoc&&a.note?`<small class="muted">· ${esc(a.note.slice(0,22))}</small>`:''}</div>${hit?`<div class="hit-snippet"><span class="hit-field">${esc(hit.field)}</span><span>${hit.html}</span></div>`:''}${a.recalled?'<div class="err" style="font-size:11px;margin-top:3px">熔断：'+esc(a.recallReason)+'</div>':''}${!liveDoc&&a.reason?'<div class="err" style="font-size:11px;margin-top:3px">退回：'+esc(a.reason)+'</div>':''}</td><td><div style="font-size:12px">${esc(folderShort(a.folder))}</div><small class="muted">${esc(flatFolders().find(f=>f.id==a.folder)?.parentName||'')}</small></td><td><div style="font-size:12px">${esc((a.cars||[a.m]).slice(0,2).join('/'))}</div><small class="muted">${esc((a.positions||[]).slice(0,2).join('·'))}${(a.positions||[]).length>2?'等'+a.positions.length+'岗':''}</small></td><td><div style="font-size:12px">v${esc(a.v)}</div><small class="muted">${expTag}</small></td><td><div class="row" style="gap:4px">${statusTag(a.status)}${release(a)?tag('已对客','teal'):isRestricted(a)?tag(scopeNames[a.scope],'purple'):''}</div></td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${pending?btn('audit','审核','circle-check','light slim',a.id):liveDoc?row(btn('versions','版本','','link subtle',a.id),isExpiring(a)||isExpired(a)?btn('renew30','续期','','link blueText',a.id):'',valid(a)?btn('recall','熔断','','link err',a.id):'',btn('edit',byId(a.id)?'修订中':a.archived||a.recalled?'恢复':'修订','pencil-line','outline slim',a.id)):btn('edit','编辑','pencil-line','outline slim',a.id)}</div></td></tr>`
 }).join('')}</tbody></table></div>`:empty('该目录与筛选条件下暂无内容','可切换左侧目录或清空右侧筛选条件。')

 const cardView=pg.slice.length?pg.slice.map(a=>{let pending=a.status=='待审核',liveDoc=['已发布','已归档','已过期','已熔断'].includes(a.status)
  return `<div class="record"><div><div class="row">${statusTag(a.status)}${tag(GRANULARITIES[a.granularity||'standard'].short,GRANULARITIES[a.granularity||'standard'].color)}${scopeTag(a)}<b>${esc(a.title||'未命名知识')}</b></div><div class="muted">KB-${a.id} · v${esc(a.v)} · ${esc(folderName(a.folder))} · ${esc(a.type)} · ${esc(a.date)}${a.end?' · 有效至 '+a.end:''}</div>${a.recalled?'<p class="err">🚨 熔断原因 · '+esc(a.recallReason)+'</p>':''}${!liveDoc&&a.note?'<p>修订说明 · '+esc(a.note)+'</p>':''}${!liveDoc&&a.reason?'<p class="err">退回意见 · '+esc(a.reason)+'</p>':''}</div><div class="row">${pending?btn('audit','审核','circle-check','light',a.id):liveDoc?row(btn('versions','版本','','link subtle',a.id),isExpiring(a)||isExpired(a)?btn('renew30','续期30天','calendar-clock','light slim',a.id):'',valid(a)?btn('recall','熔断','','link err',a.id):'',valid(a)?btn('archive','归档','','link subtle',a.id):'',btn('edit',byId(a.id)?'查看修订':a.archived||a.recalled?'恢复修订':'修订','pencil-line','outline',a.id)):btn('edit','继续编辑','pencil-line','outline',a.id)}</div></div>`}).join(''):empty('没有符合条件的内容','可以切换状态或清空搜索关键字。')

 const rightMain=`<section class="panel" style="min-width:0"><div class="filters">${filterBar(audit?['待审核','已退回']:['全部','草稿','待审核','已退回','已发布','已过期','已熔断','已归档'],byFolder,tab)}<div class="row">${btn('mgLayout','','table-2','mini '+(layout=='table'?'selected':''),'table','表格视图')}${btn('mgLayout','','list','mini '+(layout=='card'?'selected':''),'card','卡片视图')}</div></div>
 <div class="toolbar-sub"><div class="row"><select aria-label="按模板筛选" data-k="tplFilter"><option value="全部模板" ${(view.tplFilter||'全部模板')=='全部模板'?'selected':''}>全部模板</option>${TEMPLATE_LIST.map(t=>`<option value="${t.id}" ${view.tplFilter==t.id?'selected':''}>${t.badge}</option>`).join('')}</select><select aria-label="按粒度筛选" data-k="gran"><option value="全部粒度" ${gran=='全部粒度'?'selected':''}>全部粒度</option>${Object.entries(GRANULARITIES).map(([k,v])=>`<option value="${k}" ${gran==k?'selected':''}>${v.short}</option>`).join('')}</select>${pickTree('m',CAR_TREE,m,'全部车型','按车型筛选')}${pickTree('pos',POS_TREE,pos,'全部岗位','按岗位筛选')}</div><form class="inlineform" data-f="words">${input('q',words,'搜标题 / 正文内容 / 编号')}<button aria-label="筛选">${ic('search')}</button></form></div>
 ${bulkBar}${layout=='table'?tableView:cardView}${pg.barHtml}</section>`

 const treePane=audit?'':catalogTreePanel({selected:folder,docsPool:allItems,canCreateFolder:true,mode:'list'})
 return pageHead(names[view.p],audit?'核对适用范围、来源依据与版本差异，退回修改或发布。':'管理草稿、待审稿与已发布知识。',audit?go('manage','全部内容','files','outline'):row(rbutton('start','file-up','导入资料 / CSV','outline'),btn('newQa','快速录 QA','message-circle-question-mark','light'),btn('pickTemplate','新建知识','plus','primary')))+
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

function openTemplatePicker(){
 openModal('新建知识 · 选择业务模板或快速起草',`
  <div style="margin-bottom:14px">
   <div class="between" style="margin-bottom:8px"><b style="font-size:13px">① 自由起草与多源混挂</b><small class="muted">同篇知识可自由混挂正文 + PDF/PPT + 飞书活链接 + HTML 课件</small></div>
   <div class="carrier-pick-grid">
    <button type="button" class="panel carrier-pick-card" data-a="createWithTpl" data-v="manual"><div class="row" style="gap:7px"><i class="tile orange" style="width:30px;height:30px">${ic('pen-line',15)}</i><b>空白知识文档</b></div><small>直接进入统一画布写作，随时追加附件与活源</small></button>
    <button type="button" class="panel carrier-pick-card" data-a="createWithSource" data-v="file"><div class="row" style="gap:7px"><i class="tile blue" style="width:30px;height:30px">${ic('file-up',15)}</i><b>上传 PDF / PPT</b></div><small>挂载保真原件卡片，支持按页设权与原页核对</small></button>
    <button type="button" class="panel carrier-pick-card" data-a="createWithSource" data-v="feishu"><div class="row" style="gap:7px"><i class="tile teal" style="width:30px;height:30px">${ic('link-2',15)}</i><b>关联飞书活链接</b></div><small>同步上游文档快照，永久保留本地红线与贴士</small></button>
    <button type="button" class="panel carrier-pick-card" data-a="createWithSource" data-v="html"><div class="row" style="gap:7px"><i class="tile purple" style="width:30px;height:30px">${ic('code-xml',15)}</i><b>嵌入 HTML 课件</b></div><small>安全沙箱实时预览，自动抽取纯文本供 AI 检索</small></button>
   </div>
  </div>
  <div class="divider" style="margin:14px 0"></div>
  <div class="between" style="margin-bottom:8px"><b style="font-size:13px">② 按标准业务模板在线编写</b><small class="muted">自动预置章节骨架与复核周期</small></div>
  <div class="tplgrid">${TEMPLATE_LIST.map(t=>`<button type="button" class="panel tplcard" data-a="createWithTpl" data-v="${t.id}"><div class="between"><i class="tile ${t.color}">${ic(t.icon,20)}</i>${tag(t.badge,t.color)}</div><b>${esc(t.name)}</b><p>${esc(t.desc)}</p><div class="tpl-fields">${t.fields.map(f=>`<span>· ${esc(f.short||f.label)}</span>`).join('')}</div></button>`).join('')}</div>
 `,true)
}

function nextVer(a,level='major'){
 const parts=String(a?.v||'1.0').split('.').map(n=>+n||0)
 if(level=='minor')return parts[0]+'.'+(parts[1]||0)+'.'+((parts[2]||0)+1)
 return parts[0]+'.'+((parts[1]||0)+1)
}
function inferChangeLevel(old,a){
 if(!old)return 'major'
 if(scopeOf(old)!==scopeOf(a)||!!old.internalOnly!==!!a.internalOnly)return 'major'
 const coreKeys=['title','answer','redline','steps','say','cars','positions','area','end']
 const coreChanged=coreKeys.some(k=>JSON.stringify(old[k]??'')!==JSON.stringify(a[k]??''))
 const normBlocks=docObj=>(docObj.blocks?.length?docObj.blocks:buildTemplateBlocks(docObj)).map(b=>[b.label||'',(b.html||'').trim(),rulesOf(b)])
 const blocksChanged=JSON.stringify(normBlocks(old))!==JSON.stringify(normBlocks(a))
 return (coreChanged||blocksChanged)?'major':'minor'
}
function normalizeDocSources(d){
 const list=structuredClone(d.sources||[])
 if(!list.length){
  if(d.fileMeta?.name){
   list.push({id:'src-f-init',kind:'file',name:d.fileMeta.name,pages:d.fileMeta.pages||1,expanded:false,access:'inherit',aiEnabled:true,items:[]})
  }
  if(d.feishuUrl){
   list.push({id:'src-fs-init',kind:'feishu',url:d.feishuUrl,title:'飞书云文档 · '+d.feishuUrl.split('/').at(-1),syncMode:d.feishuSyncMode||'auto_review',lastSync:d.feishuLastSync||'',snapshotHtml:'',snapshotBlocks:[],expanded:false,access:'inherit',aiEnabled:true})
  }
  if(d.htmlRaw){
   list.push({id:'src-h-init',kind:'html',name:'HTML 交互课件',htmlRaw:d.htmlRaw,sub:'preview',expanded:false,access:'inherit',aiEnabled:true})
  }
 }
 return list
}
function edit(id,seed={}){
 const old=doc(id),draft=byId(id)
 if((old&&!canEdit(old))||(draft&&!canDraft(draft)))return toast('当前身份不能修订此内容')
 if(draft?.status=='待审核')return audit(id)
 const tplId=seed.tpl||draft?.tpl||old?.tpl||inferTpl(seed.type?seed:old)
 const tplDef=TEMPLATES[tplId]||TEMPLATES.manual
 const data=draft||{
  id:id?+id:null,d:0,tpl:tplDef.id,folder:'prod-su7',granularity:tplDef.granularity,title:'',type:tplDef.type,
  m:'通用',cars:['全车系'],positions:['零售顾问','试驾专员','DCC专员'],kps:[],
  area:'全国',customerType:'通用',srcType:'总部直发',internalOnly:false,
  v:'1.0',hits:0,tags:'',steps:[],ref:'',answer:'',say:'',redline:'',end:'',note:'',
  sources:[],aiMarks:[],aiHint:'',
  tplData:{},reviewCycle:tplDef.reviewCycle,nextReviewAt:calcNextReview(today(),tplDef.reviewCycle),
  regionNotes:{},roleNotes:{},past:[],down:0,recalled:false,recallReason:'',
  ...(old?{...old,tpl:old.tpl||inferTpl(old),tplData:structuredClone(old.tplData||{}),note:'',baseVer:old.v,v:old.v}:{}),...seed
 }
 data.sources=normalizeDocSources(data)
 nav('edit',{id:data.id,data,edOutlineOpen:true,showRedline:!!data.redline||['policy','script'].includes(data.tpl),showSay:!!data.say,moreMenu:false})
}

function similarDocs(title,id){
 const s=norm(title)
 if(!s||s.length<4)return []
 return db.docs.filter(x=>x.id!=id&&canRead(x)&&(norm(x.title).includes(s.slice(0,5))||s.includes(norm(x.title).slice(0,5)))).slice(0,3)
}

function folderOptions(val){
 return catalogTree().map(g=>`<optgroup label="${esc(g.name)}">${g.children.map(c=>`<option value="${esc(c.id)}" ${c.id==val?'selected':''}>${esc(g.name)} / ${esc(c.name)}</option>`).join('')}</optgroup>`).join('')
}

/* ========== 动态 6 态：推荐岗位 → 知识点（KP）联动与冲突硬拦截 ========== */
function kpSystemOf(kp){
 const d=kp?.domain||''
 if(d==='产品与车型')return '产品/销售'
 if(d==='销售与商政')return '销售'
 if(d==='交付与上牌')return '交付'
 if(d==='售后与备件')return '售后'
 if(d==='运营与合规')return '门店管理'
 return d||'通用'
}
function getEditorPositionsLive(){
 const form=$('#editor')
 if(form)return ALL_POS_NAMES.filter(p=>form.querySelector(`input[name="pos_${p}"]`)?.checked)
 return view.data?.positions||[]
}
function analyzeKpState(positions,selectedKps){
 const pos=(positions||[]).filter(Boolean)
 const sel=(selectedKps||[]).filter(Boolean)
 const validKps=db.kps.filter(k=>(k.positions||[]).some(p=>pos.includes(p)))
 const validIds=new Set(validKps.map(k=>k.id))
 const posWithKp=pos.filter(p=>db.kps.some(k=>(k.positions||[]).includes(p)))
 const posNoKp=pos.filter(p=>!posWithKp.includes(p))
 const conflictKps=sel.filter(kid=>!validIds.has(kid)).map(kid=>db.kps.find(k=>k.id===kid)).filter(Boolean)
 const systems=[...new Set(validKps.map(kpSystemOf))]
 let state='S2'
 if(!pos.length)state='S0'
 else if(conflictKps.length)state='S5'
 else if(!validKps.length)state='S1'
 else if(posNoKp.length)state='S3'
 else if(systems.length>1)state='S4'
 return {state,validKps,validIds,posWithKp,posNoKp,conflictKps,systems}
}
function renderKpDynamicHtml(positions,selectedKps,aiMarked=false){
 const st=analyzeKpState(positions,selectedKps)
 const sel=selectedKps||[]
 const multiSys=st.systems.length>1
 const pills=sel.map(kid=>{
  const k=db.kps.find(x=>x.id==kid)
  const isConf=!st.validIds.has(kid)
  const prefix=multiSys&&k&&!isConf?`[${kpSystemOf(k)}] `:''
  return `<span class="tag ${isConf?'red':'purple'} kp-pill" title="${isConf?'与当前所选岗位冲突，请移除或补回对应岗位':esc(k?.name||kid)}">${isConf?'⚠ ':''}${esc(prefix+kid)}${k?' · '+esc(k.name.slice(0,11)):''}<button type="button" data-a="removeDocKp" data-v="${esc(kid)}" title="解绑">×</button></span>`
 }).join('')
 const head=`<div class="between" style="margin-bottom:6px"><span class="prop-lbl">关联知识点${aiMarked?' <em class="ai-pill">✨ AI</em>':''}</span>${st.validKps.length?`<button type="button" class="link blueText" style="font-size:12px" data-a="pickDocKpModal">+ 绑定${multiSys?'（多体系）':''}</button>`:''}</div>`
 if(st.state==='S0'){
  return head+`<div class="kp-state-note is-muted">${ic('info',13)}<span>请先选择「推荐适用岗位」，系统将动态匹配对应岗位知识点体系。</span></div>`+(sel.length?`<div class="row wrap spacing" style="gap:5px;margin-top:6px">${pills}</div><div class="kp-conflict-bar"><small class="err">已绑 ${sel.length} 个知识点未匹配任何岗位</small><div class="row" style="gap:6px;margin-top:5px">${btn('fixKpRemoveConflict','一键移除','','danger slim')}${btn('fixKpRestorePos','补回对应岗位','','outline slim')}</div></div>`:'')
 }
 if(st.state==='S1'){
  return head+`<div class="kp-state-note is-info">${ic('info',13)}<span>所选岗位（${esc(st.posNoKp.join('、'))}）暂未启用通用知识点体系，无需绑定。</span></div>`
 }
 if(st.state==='S5'){
  const needPos=[...new Set(st.conflictKps.flatMap(k=>k.positions||[]))].slice(0,3)
  return head+`<div class="row wrap" style="gap:5px">${pills}</div>
   <div class="kp-conflict-bar">
    <b>⚠ 岗位与知识点冲突（${st.conflictKps.length} 项）</b>
    <small>标红知识点不属于当前所选岗位，提交审核将被拦截。</small>
    <div class="row wrap" style="gap:6px;margin-top:6px">
     ${btn('fixKpRemoveConflict','一键移除冲突 KP','','danger slim')}
     ${btn('fixKpRestorePos','补回岗位（'+esc(needPos.join('/'))+'）','','outline slim')}
    </div>
   </div>`
 }
 return head+
  (pills?`<div class="row wrap" style="gap:5px">${pills}</div>`:`<div class="kp-empty-row"><small class="muted">暂未绑定（已就绪 ${st.validKps.length} 个可选知识点）</small></div>`)+
  (st.state==='S3'?`<small class="muted" style="display:block;margin-top:5px;font-size:11px;line-height:1.45">注：${esc(st.posNoKp.join('、'))} 暂未启用知识点体系，仅对 ${esc(st.posWithKp.join('、'))} 挂载。</small>`:'')+
  (st.state==='S4'?`<small class="muted" style="display:block;margin-top:5px;font-size:11px;line-height:1.45">已自动聚合 ${st.systems.length} 套岗位体系（${esc(st.systems.join(' / '))}）。</small>`:'')
}
function refreshKpDynamicBox(){
 const box=$('#kpDynamicBox')
 if(!box||!view.data)return
 const pos=getEditorPositionsLive()
 box.innerHTML=renderKpDynamicHtml(pos,view.data.kps||[],(view.data.aiMarks||[]).includes('kps'))
}
function fixKpRemoveConflict(){
 const cur=getDraft()
 const st=analyzeKpState(cur.positions,cur.kps)
 cur.kps=(cur.kps||[]).filter(kid=>st.validIds.has(kid))
 view.data=cur;dirty=true;render(true);toast('已移除冲突知识点')
}
function fixKpRestorePos(){
 const cur=getDraft()
 const st=analyzeKpState(cur.positions,cur.kps)
 const toAdd=st.conflictKps.map(k=>k.positions?.[0]).filter(Boolean)
 cur.positions=[...new Set([...(cur.positions||[]),...toAdd])]
 view.data=cur;dirty=true;render(true);toast('已自动补回对应岗位：'+toAdd.join('、'))
}

/* ========== 多源素材混排（PDF/PPT/Word + 飞书活链接 + HTML 课件，自由 0~N 叠加） ========== */
function sourceReadableBy(s,actor){
 if(!s)return false
 if(!s.access||s.access==='inherit')return true
 return allows(s.access,actor)
}
function collectPublicSources(a){
 const list=a?.sources||[]
 const texts=[]
 let pubSources=0,resCnt=0
 for(const s of list){
  if(s.aiEnabled===false)continue
  if(s.access&&s.access!=='inherit'){resCnt++;continue}
  if(s.kind==='file'){
   const items=s.items||[]
   const pubItems=items.filter(it=>it.aiEnabled!==false&&(!it.access||it.access==='inherit'))
   resCnt+=items.filter(it=>it.access&&it.access!=='inherit').length
   const t=pubItems.map(it=>contentText(it.html||'')).filter(Boolean).join('\n')
   if(t){texts.push(t);pubSources++}
  }else if(s.kind==='feishu'){
   const bks=s.snapshotBlocks||[]
   const pubBks=bks.filter(b=>!b.access||b.access==='inherit')
   resCnt+=bks.filter(b=>b.access&&b.access!=='inherit').length
   const t=pubBks.length?pubBks.map(b=>contentText(b.html||'')).filter(Boolean).join('\n'):readPlain(s.snapshotHtml||'')
   if(t){texts.push(t);pubSources++}
  }else if(s.kind==='html'){
   const t=readPlain(s.htmlRaw||'')
   if(t){texts.push(t);pubSources++}
  }
 }
 return {texts,pubSources,resCnt}
}

function aiPublicStats(draftObj){
 const a=draftObj||view.data
 const list=(pages&&pages.length)?pages:(a?.blocks||[])
 const pub=list.filter(b=>rulesOf(b).length==0&&contentText(b.html).replace(/\s+/g,'').length>0)
 const bodyResCnt=list.filter(b=>rulesOf(b).length>0&&pageContent(b)).length
 const src=collectPublicSources(a)
 const pubText=[...pub.map(b=>contentText(b.html)),...src.texts].join('\n').trim()
 const chars=pubText.replace(/\s+/g,'').length
 return {pub,pubSources:src.pubSources,resCnt:bodyResCnt+src.resCnt,pubText,chars,ready:chars>=12}
}

/* ========== AI 拟人化摘要与体裁路由器（防电子发票 / 低质 OCR 直灌） ========== */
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
  hint:'已识别为电子发票/财务凭证：AI 已转为自然语言摘要并跳过票面印刷条款；检测到票号/税号，建议核对是否需要脱敏。',
  hasTaxOrNo:!!(numMatch||/[0-9A-HJ-NPQRTUWXY]{18}/.test(text))
 }
}
function isLowQualityOcr(text){
 const clean=text.replace(/\s+/g,'')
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

 // 1) 体裁路由：电子发票 / 财务凭证
 const inv=detectInvoiceOrVoucher(st.pubText+'\n'+title)
 if(inv){
  const pos=a.positions?.length?a.positions:['交付专员']
  const kpSt=analyzeKpState(pos,[])
  return {
   answer:inv.summary,redline:'',cars:['全车系'],positions:pos,folder:a.folder||'ops-spec',
   kps:kpSt.validKps.slice(0,1).map(k=>k.id),
   simQs:['电子发票怎么核对开票信息？','交付开票凭证在哪里查？','发票信息有误如何处理？'],
   pubCnt:st.pub.length+st.pubSources,resCnt:st.resCnt,aiHint:inv.hint,invoice:true,circuitBreak:false
  }
 }

 // 2) 体裁路由：高噪声/纯数字表 OCR 熔断
 if(isLowQualityOcr(st.pubText)){
  return {
   answer:'',redline:'',cars:a.cars?.length?a.cars:['全车系'],positions:a.positions?.length?a.positions:['零售顾问'],
   folder:a.folder||'prod-su7',kps:[],simQs:title?suggestSimilarQuestions(title,a.cars):[],
   pubCnt:st.pub.length+st.pubSources,resCnt:st.resCnt,
   aiHint:'原件以数字表格或扫描件为主，AI 已主动熔断避免生成乱码摘要；请人工用 1 句话补充业务适用说明。',
   circuitBreak:true
  }
 }

 // 3) 正常业务知识：政策 / SOP / 手册 / QA / 话术
 const sentences=st.pubText.split(/[。\n！？]/).map(cleanSummarySentence).filter(x=>x.length>=10&&!/^(第\s*\d+\s*页|幻灯片\s*\d+)$/.test(x))
 const topTwo=sentences.slice(0,2).join('；')
 const answer=topTwo?(topTwo.slice(0,135)+(topTwo.endsWith('。')?'':'。')):''
 // 仅高置信度业务红线（排除票据印刷“不得涂改/不得转借”等误报）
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

 let folder=a.folder||'prod-su7'
 if(/(交付|验车|PDI|提车)/.test(full))folder='del-pdi'
 else if(/(钥匙|App|激活)/.test(full))folder='del-app'
 else if(/(家充|充电桩)/.test(full))folder='del-charge'
 else if(/(国补|地补|置换|贴息|金融|锁单权益)/.test(full))folder='sale-promo'
 else if(/(试驾|辅助驾驶)/.test(full))folder='sale-drive'
 else if(/(OTA|座舱|控车|排查)/.test(full))folder='svc-ota'
 else if(/(备件|三包|索赔)/.test(full))folder='svc-parts'
 else if(/YU7/i.test(full))folder='prod-yu7'
 else if(/Ultra/i.test(full))folder='prod-ultra'

 // KP 严格限定在当前推荐岗位的 ValidKPs 内，绝不兜底 ['KP-P01']
 const validPool=analyzeKpState(positions,[]).validKps
 const kpHits=validPool.map(k=>{
  const kw=(k.name+' '+k.domain+' '+k.cars.join(' ')+' '+k.positions.join(' ')).split(/[\s、,/·]+/).filter(w=>w.length>=2)
  const score=kw.reduce((s,w)=>s+(full.includes(w)?1:0),0)
  return {k,score}
 }).filter(x=>x.score>0).sort((x,y)=>y.score-x.score).slice(0,2).map(x=>x.k.id)

 const simQs=suggestSimilarQuestions(title||st.pub[0]?.label||'核心口径',cars)
 return {answer,redline,cars,positions,folder,kps:kpHits,simQs,pubCnt:st.pub.length+st.pubSources,resCnt:st.resCnt,aiHint:'',circuitBreak:false}
}

function aiAutofillAll(){
 const cur=getDraft()
 const st=aiPublicStats(cur)
 if(!st.ready){
  toast('请先在中间画布输入正文（≥12 字）或挂载一份文件/飞书/HTML 素材，AI 将读取公开内容自动补齐属性')
  $('#paper .ProseMirror')?.focus()
  return
 }
 const rec=aiRecommendFromBody(cur)
 if(!rec)return toast('暂未识别到可提炼的公开正文或素材内容')
 const marks=new Set(cur.aiMarks||[])
 cur.aiHint=rec.aiHint||''
 if(rec.answer){cur.answer=rec.answer;marks.add('answer')}
 if(rec.redline){cur.redline=rec.redline;marks.add('redline');view.showRedline=true}
 if(rec.cars?.length){cur.cars=rec.cars;marks.add('cars')}
 if(rec.positions?.length){cur.positions=rec.positions;marks.add('positions')}
 if(rec.folder){cur.folder=rec.folder;marks.add('folder')}
 // 保留与新岗位兼容的原有 KP，再并入合法推荐 KP
 const validSet=analyzeKpState(cur.positions,[]).validIds
 const kept=(cur.kps||[]).filter(kid=>validSet.has(kid))
 const mergedKps=[...new Set([...kept,...(rec.kps||[])])]
 if(mergedKps.length){cur.kps=mergedKps;marks.add('kps')}else cur.kps=kept
 if(rec.simQs?.length){cur.similarQs=[...new Set([...(cur.similarQs||[]),...rec.simQs])];cur.tags=cur.similarQs.join(' ');marks.add('simQs')}
 cur.aiMarks=[...marks]
 view.data=cur;dirty=true;render(true)
 if(rec.circuitBreak)return toast('原件为高噪声/表格扫描件，AI 已熔断避免生成乱码摘要，请手动补充 1 句话说明')
 if(rec.invoice)return toast('已识别为电子发票：已生成自然语言摘要，并跳过票面印刷条款')
 toast(`AI 已基于 ${rec.pubCnt} 处公开内容自动补齐属性${st.resCnt?'（已安全隔离 '+st.resCnt+' 处受限内容）':''}`)
}

function updateEditorAiWidgets(){
 const dot=$('#aiReadyDot')
 const btnEl=$('#aiFillBtn')
 if(!view.data)return
 const st=aiPublicStats(view.data)
 if(dot)dot.classList.toggle('on',st.ready)
 if(btnEl){
  btnEl.title=st.ready?`已读取 ${st.chars} 字公开内容${st.resCnt?'（已隔离 '+st.resCnt+' 处受限内容）':''}`:'请先输入正文或挂载素材（≥12 字）'
 }
}

/* ========== 多源素材卡片操作 ========== */
function addSourceCard(kind){
 const cur=getDraft()
 cur.sources=[...(cur.sources||[])]
 if(kind==='file'){
  view.data=cur
  return openIngest('file','source')
 }
 if(kind==='feishu'){
  cur.sources.push({id:'src-fs-'+Date.now().toString(36),kind:'feishu',url:'',title:'待绑定飞书云文档',syncMode:'auto_review',lastSync:'',snapshotHtml:'',snapshotBlocks:[],expanded:true,access:'inherit',aiEnabled:true})
 }else if(kind==='html'){
  cur.sources.push({id:'src-h-'+Date.now().toString(36),kind:'html',name:'HTML 交互课件 #'+(cur.sources.filter(s=>s.kind==='html').length+1),htmlRaw:'',sub:'source',expanded:true,access:'inherit',aiEnabled:true})
 }
 view.data=cur;dirty=true;render(true)
}
function loadSourceSample(kind){
 const cur=getDraft()
 cur.sources=[...(cur.sources||[])]
 if(kind==='file'){
  cur.sources.push({
   id:'src-f-'+Date.now().toString(36),kind:'file',name:'2026_冬季商政与续航手册.pdf',pages:3,expanded:true,access:'inherit',aiEnabled:true,
   items:[
    {label:'第 1 页 · 续航与权益口径',html:'<p>新一代 SU7 Pro 19 英寸轮毂 CLTC 续航 902 km，YU7 标配高效热泵空调，冬季通勤建议结合地库预热说明。严禁向客户口头承诺固定实际续航里程或保证地方补贴 100% 发放。</p>',access:'inherit',aiEnabled:true},
    {label:'第 2 页 · 金融贴息边界',html:'<p>当月锁单客户可享官方金融贴息方案，置换补贴需核对开票地与上牌地最新政策窗口。</p>',access:'inherit',aiEnabled:true},
    {label:'第 3 页 · 热泵低温标定参数',html:'<p>内部核验：热泵低温标定参数与电池保温日志仅限技术专员排查使用，不对外展示。</p>',access:'tech',aiEnabled:true}
   ]
  })
  if(!cur.ref)cur.ref='2026 冬季商政与续航手册.pdf'
 }else if(kind==='invoice'){
  cur.sources.push({
   id:'src-inv-'+Date.now().toString(36),kind:'file',name:'电子发票_2611700000009665011.pdf',pages:1,expanded:true,access:'inherit',aiEnabled:true,
   items:[
    {label:'第 1 页',html:'<p>电子发票（普通发票） 发票号码: 2611700000009665011 开票日期: 2026年12月12日 销售方信息统一社会信用代码/纳税人识别号: 91110108MA01XXXXXX 名称: 小米汽车销售服务有限公司 购买方信息统一社会信用代码/纳税人识别号: 名称: 个人车主 价税合计(小写) ¥215900.00 备注: 本发票不得涂改。</p>',access:'inherit',aiEnabled:true}
   ]
  })
  if(!cur.title)cur.title='交付开票电子普通发票归档样例'
  if(!cur.ref)cur.ref='电子发票原件归档'
 }else if(kind==='feishu'){
  cur.sources.push({
   id:'src-fs-'+Date.now().toString(36),kind:'feishu',url:'https://mi.feishu.cn/wiki/YU7DriveRedline2026',title:'YU7 试驾路线核验与辅助驾驶答复红线',
   syncMode:'auto_review',lastSync:today()+' 14:30',expanded:true,access:'inherit',aiEnabled:true,
   snapshotBlocks:[
    {label:'试驾前核验与合规红线',html:'<p>试驾前必须核验客户有效驾驶证与试驾协议，讲解 YU7 辅助驾驶系统边界并演示接管方式。严禁使用“自动驾驶”“完全脱手”等违规表述。</p>',access:'inherit'},
    {label:'内部测试车辆调度记录',html:'<p>试驾车软件内部标定版本号仅限技术组维护排查。</p>',access:'tech'}
   ]
  })
  if(!cur.ref)cur.ref='飞书知识库 · YU7DriveRedline2026'
 }else if(kind==='html'){
  const sampleHtml=`<h2>新一代 SU7 选装与金融权益速查卡</h2><p>本交互卡片用于展厅平板端快速对照新一代 SU7 标准版、Pro、Max 选装差异与锁单权益。严禁承诺非官方渠道赠品或固定交付日期。</p><table><thead><tr><th>版本</th><th>CLTC 续航</th><th>核心权益</th></tr></thead><tbody><tr><td>标准版</td><td>720 km</td><td>基础金融贴息</td></tr><tr><td>Pro 版</td><td>902 km</td><td>长续航首选 + 选装抵扣</td></tr><tr><td>Max 版</td><td>835 km</td><td>高性能双电机 + 碳纤维选装包</td></tr></tbody></table>`
  cur.sources.push({id:'src-h-'+Date.now().toString(36),kind:'html',name:'su7-选装速查卡.html',htmlRaw:sampleHtml,sub:'preview',expanded:true,access:'inherit',aiEnabled:true})
  if(!cur.ref)cur.ref='展厅 H5 交互课件 · su7-选装速查卡.html'
 }
 view.data=cur;dirty=true;render(true)
 toast('已追加素材卡片（可与正文及其他素材自由混挂）')
}
function syncFeishuSource(sid){
 const cur=getDraft()
 const s=(cur.sources||[]).find(x=>x.id===sid)
 if(!s)return
 const url=($(`[data-src-url="${sid}"]`)?.value||s.url||'').trim()
 if(!url||!/^https:\/\/([a-z0-9-]+\.)?feishu\.cn\/(wiki|docx)\//i.test(url)){
  return toast('请输入合法的飞书云文档链接（https://xxx.feishu.cn/wiki/... 或 /docx/...）')
 }
 s.url=url
 s.title='飞书云文档 · '+url.split('/').at(-1)
 s.lastSync=today()+' '+new Date().toTimeString().slice(0,5)
 if(!s.snapshotBlocks?.length){
  s.snapshotBlocks=[
   {label:'飞书同步 · 核心执行口径',html:'<p>交付前请完成预约确认、订单核对、外观内饰、随车物品、账号激活与签收六步核验。严禁发现缺件时口头承诺先签收后补发。</p>',access:'inherit'},
   {label:'飞书同步 · 内部工单边界',html:'<p>异常工单号与技术复核记录仅限技术组内部留痕。</p>',access:'tech'}
  ]
 }
 if(!cur.ref)cur.ref='飞书同步 · '+url.split('/').at(-1)
 view.data=cur;dirty=true;render(true)
 toast('飞书快照已同步；主正文、摘要、红线与城市贴士保持原样不被覆盖 ✓')
}
function unlinkFeishuToBody(sid){
 const cur=getDraft()
 const idx=(cur.sources||[]).findIndex(x=>x.id===sid)
 if(idx<0)return
 const s=cur.sources[idx]
 const toAppend=(s.snapshotBlocks||[]).map(b=>freshPage(b.html,b.label,s.url||'飞书转正文',b.access||'inherit'))
 cur.sources.splice(idx,1)
 view.data=cur;dirty=true
 if(toAppend.length){
  pages=[...pages,...toAppend]
  cur.blocks=pages
 }
 render(true)
 toast(toAppend.length?'已断链并将 '+toAppend.length+' 节飞书快照合入正文':'已解除飞书活链接')
}
function renderSourcesZoneHtml(a){
 const list=a.sources||[]
 const cardHtml=s=>{
  const permTag=s.access&&s.access!=='inherit'?tag('🔒 '+accessLabels[s.access],'purple'):''
  if(s.kind==='file'){
   const items=s.items||[]
   const resPages=items.filter(it=>it.access&&it.access!=='inherit').length
   return `<div class="src-card ${s.expanded?'is-open':''}">
    <div class="src-row" data-a="sourceToggle" data-v="${esc(s.id)}">
     <i class="tile blue src-ic">${ic('file-up',15)}</i>
     <div class="src-meta"><b>${esc(s.name)}</b><small>${items.length||s.pages||1} 页${resPages?' · '+resPages+' 页设限':''} · 原件保真</small></div>
     <div class="row src-ops" onclick="event.stopPropagation()">
      ${permTag}
      <label class="src-ai-chk" title="是否纳入 AI 摘要与检索"><input type="checkbox" data-src-ai="${esc(s.id)}" ${s.aiEnabled!==false?'checked':''}>AI</label>
      <select class="src-perm-sel" data-src-perm="${esc(s.id)}" aria-label="素材权限">${Object.entries(accessLabels).slice(0,4).map(([k,v])=>`<option value="${k}" ${(s.access||'inherit')==k?'selected':''}>${v}</option>`).join('')}</select>
      <button type="button" class="mini" data-a="sourceToggle" data-v="${esc(s.id)}" title="${s.expanded?'收起':'展开'}">${ic(s.expanded?'chevron-up':'chevron-down',14)}</button>
      <button type="button" class="mini" data-a="sourceRemove" data-v="${esc(s.id)}" title="移除素材">${ic('trash-2',14)}</button>
     </div>
    </div>
    ${s.expanded?`<div class="src-body">
     ${items.length?`<div class="src-pages">${items.map((it,pi)=>`<div class="src-page-item ${it.access&&it.access!=='inherit'?'is-lock':''}">
      ${it.proof?`<img src="${esc(it.proof)}" alt="${esc(it.label)}" class="src-page-thumb" data-a="sourceProof" data-v="${esc(s.id)}:${pi}">`:''}
      <div style="flex:1;min-width:0">
       <div class="between" style="gap:6px"><b style="font-size:12px">${esc(it.label)}</b><select class="src-perm-sel" data-src-item-perm="${esc(s.id)}:${pi}" aria-label="单页权限">${Object.entries(accessLabels).slice(0,4).map(([k,v])=>`<option value="${k}" ${(it.access||'inherit')==k?'selected':''}>${v}</option>`).join('')}</select></div>
       <small class="muted" style="display:block;margin-top:2px;line-height:1.45">${esc(readPlain(it.html||'').slice(0,110))}${readPlain(it.html||'').length>110?'…':''}</small>
      </div>
     </div>`).join('')}</div>`:'<small class="muted">已关联原文件元数据。</small>'}
    </div>`:''}
   </div>`
  }
  if(s.kind==='feishu'){
   const bks=s.snapshotBlocks||[]
   return `<div class="src-card ${s.expanded?'is-open':''}">
    <div class="src-row" data-a="sourceToggle" data-v="${esc(s.id)}">
     <i class="tile teal src-ic">${ic('link-2',15)}</i>
     <div class="src-meta"><b>${esc(s.title||'飞书活链接')}</b><small>${s.lastSync?'已同步 · '+esc(s.lastSync)+' · '+bks.length+' 节快照':'待输入链接拉取同步'} · 同步不覆盖主正文与红线</small></div>
     <div class="row src-ops" onclick="event.stopPropagation()">
      ${permTag}
      <label class="src-ai-chk" title="是否纳入 AI 摘要与检索"><input type="checkbox" data-src-ai="${esc(s.id)}" ${s.aiEnabled!==false?'checked':''}>AI</label>
      <button type="button" class="outline slim" data-a="sourceSyncFeishu" data-v="${esc(s.id)}">${ic('refresh-cw',13)}同步</button>
      <button type="button" class="mini" data-a="sourceToggle" data-v="${esc(s.id)}">${ic(s.expanded?'chevron-up':'chevron-down',14)}</button>
      <button type="button" class="mini" data-a="sourceRemove" data-v="${esc(s.id)}" title="移除">${ic('trash-2',14)}</button>
     </div>
    </div>
    ${s.expanded?`<div class="src-body">
     <div class="row wrap" style="gap:6px;margin-bottom:8px">
      <input type="text" data-src-url="${esc(s.id)}" value="${esc(s.url||'')}" placeholder="https://xxx.feishu.cn/wiki/... 或 /docx/..." style="flex:1;min-width:200px;font-size:12.5px;padding:6px 9px">
      <select data-src-syncmode="${esc(s.id)}" style="width:auto;font-size:12px;padding:6px 8px">
       <option value="auto_review" ${(s.syncMode||'auto_review')=='auto_review'?'selected':''}>上游变更自动进待审</option>
       <option value="daily" ${s.syncMode=='daily'?'selected':''}>每日定时同步</option>
       <option value="manual" ${s.syncMode=='manual'?'selected':''}>仅手动拉取</option>
      </select>
      ${btn('sourceUnlinkFeishu','断链转正文','unlink','link subtle',s.id)}
     </div>
     ${bks.length?`<div class="src-pages">${bks.map(b=>`<div class="src-page-item ${b.access&&b.access!=='inherit'?'is-lock':''}"><div style="flex:1"><div class="between"><b style="font-size:12px">${esc(b.label)}</b>${b.access&&b.access!=='inherit'?tag('🔒 '+accessLabels[b.access],'purple'):tag('公开快照','teal')}</div><small class="muted">${esc(readPlain(b.html).slice(0,110))}</small></div></div>`).join('')}</div>`:'<small class="muted">粘贴飞书链接并点「同步」，快照将独立存放于此，绝不覆盖上方正文和下方红线。</small>'}
    </div>`:''}
   </div>`
  }
  const sub=s.sub||'preview'
  const safeHtml=sanitizeBody(s.htmlRaw||'')
  const plain=readPlain(safeHtml)
  return `<div class="src-card ${s.expanded?'is-open':''}">
   <div class="src-row" data-a="sourceToggle" data-v="${esc(s.id)}">
    <i class="tile purple src-ic">${ic('code-xml',15)}</i>
    <div class="src-meta"><b>${esc(s.name||'HTML 课件')}</b><small>安全沙箱渲染 · 已抽 ${plain.length} 字检索文本</small></div>
    <div class="row src-ops" onclick="event.stopPropagation()">
     ${permTag}
     <label class="src-ai-chk" title="是否纳入 AI 摘要与检索"><input type="checkbox" data-src-ai="${esc(s.id)}" ${s.aiEnabled!==false?'checked':''}>AI</label>
     <button type="button" class="mini" data-a="sourceToggle" data-v="${esc(s.id)}">${ic(s.expanded?'chevron-up':'chevron-down',14)}</button>
     <button type="button" class="mini" data-a="sourceRemove" data-v="${esc(s.id)}" title="移除">${ic('trash-2',14)}</button>
    </div>
   </div>
   ${s.expanded?`<div class="src-body">
    <div class="row" style="gap:5px;margin-bottom:8px">
     ${btn('sourceHtmlSub','沙箱预览','eye','chip '+(sub=='preview'?'selected':''),s.id+':preview')}
     ${btn('sourceHtmlSub','HTML 源码','code-xml','chip '+(sub=='source'?'selected':''),s.id+':source')}
     ${btn('sourceHtmlSub','AI 纯文本','scan-text','chip '+(sub=='text'?'selected':''),s.id+':text')}
    </div>
    ${sub=='preview'?(s.htmlRaw?`<div class="html-sandbox-wrap"><iframe class="html-sandbox" sandbox="" title="HTML 安全预览" srcdoc="${esc('<!doctype html><html><head><meta charset=utf-8><style>body{font-family:system-ui,sans-serif;padding:14px 18px;color:#20232c;line-height:1.65;margin:0;font-size:13.5px}h1,h2{color:#172337;border-bottom:1px dashed #e5eaf2;padding-bottom:5px;margin-top:12px}h2:first-child{margin-top:0}table{border-collapse:collapse;width:100%;margin:8px 0}td,th{border:1px solid #dfe5ef;padding:6px 8px;text-align:left}th{background:#f5f7fb}</style></head><body>'+safeHtml+'</body></html>')}"></iframe></div>`:'<small class="muted">请先切到「HTML 源码」粘贴内容。</small>'):''}
    ${sub=='source'?`<textarea data-src-html="${esc(s.id)}" rows="7" style="font-family:ui-monospace,monospace;font-size:12px" placeholder="粘贴 HTML 课件源码…">${esc(s.htmlRaw||'')}</textarea><div class="between" style="margin-top:6px"><small class="muted">沙箱自动过滤脚本并抽取纯文本供 AI 检索</small>${btn('sourceHtmlApply','应用并预览','check','primary slim',s.id)}</div>`:''}
    ${sub=='text'?`<div class="src-plain-box">${esc(plain||'暂无可抽取文本')}</div>`:''}
   </div>`:''}
  </div>`
 }
 return `<section id="sourcesZone" class="panel src-zone">
  <div class="between wrap" style="gap:8px">
   <div class="row" style="gap:7px"><b>📎 关联素材与活源</b><small class="muted">${list.length?`已挂载 ${list.length} 项（可自由混挂多种格式）`:'可选 · 支持同篇混挂 PDF/PPT、飞书活链接与 HTML 课件'}</small></div>
   <div class="row wrap" style="gap:6px">
    ${btn('addSourceCard','+ 文件','file-up','outline slim','file')}
    ${btn('addSourceCard','+ 飞书','link-2','outline slim','feishu')}
    ${btn('addSourceCard','+ HTML','code-xml','outline slim','html')}
    <details class="src-sample-menu"><summary>示例素材</summary><div class="src-sample-pop">
     <button type="button" data-a="loadSourceSample" data-v="file">PDF 冬季商政手册（含技术密级页）</button>
     <button type="button" data-a="loadSourceSample" data-v="invoice">电子发票 PDF（测防 OCR 直灌）</button>
     <button type="button" data-a="loadSourceSample" data-v="feishu">飞书活链接（试驾红线协同稿）</button>
     <button type="button" data-a="loadSourceSample" data-v="html">HTML 展厅交互速查卡</button>
    </div></details>
   </div>
  </div>
  ${list.length?`<div class="src-list">${list.map(cardHtml).join('')}</div>`:''}
 </section>`
}

/* ========== 统一大屏预览抽屉（随时可点，0.5 秒直达，含隐藏节占位 + 原件对照 + AI 搜问测试） ========== */
let pvState={tab:'read',actor:'hq',showHidden:true,proofIdx:0,probeActor:'sales',probeQ:'',probeRes:''}
function collectProofItems(a){
 const out=[]
 ;(a.blocks||[]).forEach(b=>{if(b.proof)out.push({title:b.label||'正文原页',proof:b.proof,html:b.html,rule:ruleName(b),locked:rulesOf(b).length>0,src:b.source||'正文导入'})})
 ;(a.sources||[]).forEach(s=>{
  if(s.kind==='file')(s.items||[]).forEach(it=>{if(it.proof)out.push({title:`${s.name} · ${it.label}`,proof:it.proof,html:it.html,rule:it.access&&it.access!=='inherit'?accessLabels[it.access]:'继承整篇',locked:!!(it.access&&it.access!=='inherit'),src:s.name})})
  if(s.kind==='feishu'&&(s.snapshotBlocks||[]).length)out.push({title:`飞书快照 · ${s.title}`,proof:'',html:s.snapshotBlocks.map(b=>`<h4>${esc(b.label)}</h4>`+b.html).join(''),rule:s.access&&s.access!=='inherit'?accessLabels[s.access]:'继承整篇',locked:!!(s.access&&s.access!=='inherit'),src:s.url})
 })
 return out
}
function openUnifiedPreview(initialTab='read'){
 const a=getDraft()
 view.data=a
 pvState={tab:initialTab,actor:whoAmI(),showHidden:true,proofIdx:0,probeActor:whoAmI()==='hq'?'sales':whoAmI(),probeQ:pvState.probeQ||'',probeRes:''}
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
  const ctrl=`<div class="pv-ctrl">
   <label class="row" style="gap:6px"><span class="muted" style="font-size:12.5px">模拟查看身份</span><select id="pvActor" style="width:auto;font-size:12.5px;padding:5px 9px">${actorOpts}</select></label>
   ${pvState.actor!=='external'?`<label class="row" style="gap:5px;font-size:12.5px;cursor:pointer"><input id="pvShowHidden" type="checkbox" ${pvState.showHidden?'checked':''}><span>显示隐藏节占位</span></label>`:''}
  </div>`
  if(pvState.actor==='external'){
   const canExt=!isRestricted(a)&&!a.internalOnly
   body=ctrl+(canExt?`<div class="customer" style="margin-top:12px"><small>${esc((a.cars||['全车系']).join(' / '))} · ${esc(a.end?'有效至 '+a.end:'长期有效')}</small><h3>${esc(a.title||'（未填写标题）')}</h3><p class="pre">${esc(a.say||a.answer||'（尚未填写对客讲解话术或核心结论）')}</p></div><small class="muted">对外卡片仅展示对客话术与适用范围，内部步骤、合规红线与受限分节均自动隔离。</small>`:`<div class="dangerbox" style="margin-top:12px"><b>🔒 禁止转为对外客户卡片</b><p>当前密级为「${esc(ACL_TIERS.find(t=>t.v===aclValueOf(a))?.label||'内部锁定')}」，对外客户不可见且无法导出对外卡片。</p></div>`)
  }else if(!allows(scopeOf(a),pvState.actor)){
   body=ctrl+`<div class="dangerbox" style="margin-top:12px"><b>🚫 整篇不可见</b><p>模拟身份「${esc(roles[pvState.actor]?.[0]||pvState.actor)}」不在当前密级授权范围内（${esc(scopeNames[scopeOf(a)])}）。</p></div>`
  }else{
   const secHtml=(a.blocks||[]).map(b=>{
    const vis=blockVisible(a,b,'article',pvState.actor)
    if(!vis){
     return pvState.showHidden?`<div class="pv-hidden-sec">${ic('lock-keyhole',14)}<span>章节「${esc(b.label||'正文')}」仅 <b>${esc(ruleName(b))}</b> 可见，当前视角（${esc(roles[pvState.actor]?.[0])}）已隐藏</span></div>`:''
    }
    return `<div class="rblock">${row('<strong>'+esc(b.label||'正文')+'</strong>',rulesOf(b).length?tag('🔒 '+ruleName(b),'purple'):'')}<div class="rtext">${sanitizeBody(b.html)}</div></div>`
   }).join('')
   const srcHtml=(a.sources||[]).map(s=>{
    const vis=sourceReadableBy(s,pvState.actor)
    if(!vis)return pvState.showHidden?`<div class="pv-hidden-sec">${ic('lock-keyhole',14)}<span>关联素材「${esc(s.name||s.title)}」仅 <b>${esc(accessLabels[s.access])}</b> 可见，当前视角已隐藏</span></div>`:''
    if(s.kind==='html'&&s.htmlRaw)return `<div class="rblock">${row('<strong>📎 '+esc(s.name)+'</strong>',tag('HTML 课件','purple'))}<div class="rtext">${sanitizeBody(s.htmlRaw)}</div></div>`
    const subItems=(s.items||s.snapshotBlocks||[]).map(it=>{
     const itVis=!it.access||it.access==='inherit'||allows(it.access,pvState.actor)
     if(!itVis)return pvState.showHidden?`<div class="pv-hidden-sec">${ic('lock-keyhole',13)}<span>素材分节「${esc(it.label)}」仅 <b>${esc(accessLabels[it.access])}</b> 可见，已隐藏</span></div>`:''
     return `<div style="margin-top:6px"><small class="muted"><b>${esc(it.label)}</b></small><div class="rtext">${sanitizeBody(it.html||'')}</div></div>`
    }).join('')
    return `<div class="rblock">${row('<strong>📎 '+esc(s.name||s.title)+'</strong>',tag(s.kind==='feishu'?'飞书快照':'原件保真','blue'))}${subItems||'<small class="muted">已挂载原件</small>'}</div>`
   }).join('')
   body=ctrl+`<div class="sample" style="margin-top:12px">
    <h2 style="margin-top:0">${esc(a.title||'（未命名草稿）')}</h2>
    ${row(scopeTag(a),tag(folderName(a.folder),'blue'),tag((a.cars||['全车系']).join('/'),'blue'),a.end?tag('有效至 '+a.end,'orange'):tag('长期有效','gray'))}
    ${a.redline?`<div class="redline-box" style="margin-top:10px"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}
    ${a.answer?`<div class="summary pre">${esc(a.answer)}</div>`:'<p class="muted">（暂未填写摘要）</p>'}
    ${secHtml||'<p class="muted">（正文暂空）</p>'}
    ${srcHtml}
    ${a.say&&!a.internalOnly?`<div class="speech"><b>对客讲解参考</b><p>${esc(a.say)}</p></div>`:''}
    ${Object.keys(a.regionNotes||{}).length?`<div class="subcard spacing"><b>📍 城市差异贴士</b>${Object.entries(a.regionNotes).map(([c,t])=>`<p style="margin:4px 0;font-size:12.5px"><b>${esc(c)}：</b>${esc(t)}</p>`).join('')}</div>`:''}
   </div>`
  }
 }else if(pvState.tab==='proof'){
  const cur=proofs[Math.min(pvState.proofIdx,proofs.length-1)]
  body=`<div class="pv-ctrl"><div class="row wrap" style="gap:5px">${proofs.map((it,i)=>`<button type="button" class="chip ${i===pvState.proofIdx?'selected':''}" data-a="pvProofIdx" data-v="${i}">${esc(it.title.slice(0,18))}${it.locked?' 🔒':''}</button>`).join('')}</div></div>
  <div class="proof spacing" style="margin-top:12px">${cur.proof?`<img alt="原页图像" src="${esc(cur.proof)}">`:`<div class="panel" style="padding:14px"><small class="muted">飞书云文档源：${esc(cur.src)}</small></div>`}<div class="panel" style="padding:14px"><div class="between" style="margin-bottom:8px"><b>${esc(cur.title)}</b>${tag(cur.rule,cur.locked?'purple':'teal')}</div><div class="rtext">${sanitizeBody(cur.html)}</div></div></div>`
 }else{
  const actorOpts=Object.entries(roles).map(([k,r])=>`<option value="${k}" ${pvState.probeActor===k?'selected':''}>${esc(r[0])}（${r[3]}）</option>`).join('')
  body=`<div class="pv-ctrl">
   <label class="row" style="gap:6px"><span class="muted" style="font-size:12.5px">模拟提问身份</span><select id="pvProbeActor" style="width:auto;font-size:12.5px;padding:5px 9px">${actorOpts}</select></label>
   <div class="row" style="flex:1;min-width:220px;gap:6px"><input id="pvProbeQ" type="text" value="${esc(pvState.probeQ)}" placeholder="输入一线或客户口语提问测试命中…" style="flex:1;padding:6px 10px;font-size:13px">${btn('runPvProbe','测试命中','search','primary slim')}</div>
  </div>
  <div id="pvProbeBox" style="margin-top:12px">${pvState.probeRes||'<p class="muted" style="font-size:12.5px">测试会严格按「模拟提问身份」执行前置鉴权过滤：无权访问的章节与素材绝不会被 AI 召回。</p>'}</div>`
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
 if(!allows(scopeOf(a),actor)){
  pvState.probeRes=`<div class="dangerbox"><b>🔒 前置鉴权拦截</b><p>提问身份「${esc(roles[actor]?.[0])}」无权访问整篇文档（${esc(scopeNames[scopeOf(a)])}），AI 召回已直接拦截，零信息泄露。</p></div>`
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
 ;(a.sources||[]).forEach(s=>{
  if(s.aiEnabled===false)return
  const sVis=sourceReadableBy(s,actor)
  if(s.kind==='html')checkUnit('HTML · '+s.name,readPlain(s.htmlRaw||''),sVis,s.access&&s.access!=='inherit'?accessLabels[s.access]:'全员')
  ;(s.items||s.snapshotBlocks||[]).forEach(it=>{
   const itVis=sVis&&(!it.access||it.access==='inherit'||allows(it.access,actor))
   checkUnit((s.name||s.title)+' · '+it.label,readPlain(it.html||''),itVis,it.access&&it.access!=='inherit'?accessLabels[it.access]:'全员')
  })
 })
 const metaHit=tokens.some(t=>norm(a.title+' '+a.answer+' '+(a.similarQs||[]).join(' ')).includes(t))
 hits.sort((x,y)=>y.score-x.score)
 if(hits.length||metaHit){
  const top=hits[0]
  const preview=top?highlightText(top.txt.slice(0,120),q):highlightText(a.answer||a.title,q)
  pvState.probeRes=`<div class="probe-hit"><div class="between"><b>✓ 命中 ${top?'切片「'+esc(top.label)+'」':'标题 / 摘要 / 相似问'}</b>${tag((top?.score||88)+'% 匹配','teal')}</div><p style="font-size:13px;margin:6px 0 0;line-height:1.6">${preview}</p></div>`+
   (blockedHits.length?`<div class="warn" style="margin-top:8px;font-size:12px">🔒 另检测到 ${blockedHits.length} 处受限内容包含相关词，已按「${esc(roles[actor]?.[0])}」权限前置过滤拦截。</div>`:'')
 }else if(blockedHits.length){
  pvState.probeRes=`<div class="warn"><b>🔒 命中内容均受权限隔离（已拦截）</b><p style="margin:4px 0 0;font-size:12.5px">仅在受限章节「${esc(blockedHits[0].label)}」（${esc(blockedHits[0].ruleText)}）出现该词，对「${esc(roles[actor]?.[0])}」不可召回，防泄密校验通过。</p></div>`
 }else{
  pvState.probeRes=`<div class="warn"><div class="between wrap"><div><b>未命中「${esc(q)}」</b><p style="margin:3px 0 0;font-size:12px">建议将该口语问法加入「搜索相似问」，即可立即提升检索与 AI 命中率。</p></div>${btn('probeAddSimQ','+ 添加为相似问','plus','primary slim',q)}</div></div>`
 }
 renderUnifiedPreviewModal()
}

/* ========== 极简三栏平铺编辑页（0 Tab · 权限 5→1 · 预览随时直达） ========== */
function editor(){
 const a=view.data,tpl=tplOf(a)
 const sims=!a.id?similarDocs(a.title,a.id):[]
 const cars=a.cars?.length?a.cars:(a.m&&a.m!='通用'?[a.m]:['全车系'])
 const pos=Array.isArray(a.positions)?a.positions:['零售顾问']
 const kpsSel=a.kps||[]
 const simQs=a.similarQs?.length?a.similarQs:[]
 const regionEntries=Object.entries(a.regionNotes||{})
 const issues=complianceScan(a)
 const hasPii=issues.some(x=>x.kind=='pii')
 const aiMarks=new Set(a.aiMarks||[])
 const aiTag=k=>aiMarks.has(k)?'<span class="ai-pill">✨ AI</span>':''
 const outlineOpen=view.edOutlineOpen!==false
 const answerRequired=['qa','script','policy'].includes(tpl.id)
 const showRedline=!!(a.redline||view.showRedline||['policy','script'].includes(tpl.id))
 const canPublic=aclValueOf(a)==='staff_pub'
 const showSay=canPublic&&!!(a.say||view.showSay)
 const st=aiPublicStats(a)

 return `<form id="editor" data-f="editor">
 <div class="ed3-topbar">
  <div class="row" style="gap:8px;min-width:0">
   <button type="button" class="mini" data-a="toggleEdOutline" title="${outlineOpen?'收起左侧目录':'展开左侧目录'}" aria-label="切换目录大纲">${ic('panel-left',16)}</button>
   <h1 class="ed3-h1">${a.id?'编辑文档 · KB-'+a.id:'新建文档 · '+tpl.badge}</h1>
   ${tag('v'+a.v,'gray')}
  </div>
  <div class="row" style="gap:8px;flex-shrink:0;position:relative">
   ${btn('openUnifiedPreview','预览','eye','outline')}
   ${btn('draft','保存草稿','save','outline')}
   ${btn('preflight','提交审核','send','primary')}
   <button type="button" class="mini" data-a="toggleEdMore" title="更多操作" aria-label="更多操作">${ic('ellipsis',17)}</button>
   ${view.moreMenu?`<div class="ed3-more-pop">
    <button type="button" data-r="import">${ic('file-up',14)}导入资料到正文 / CSV 批导</button>
    <button type="button" data-a="applyTplSkeleton">${ic('panels-top-left',14)}套用模板正文骨架</button>
    <button type="button" data-a="maskPii">${ic('shield-check',14)}全文 PII 敏感信息脱敏</button>
   </div>`:''}
  </div>
 </div>

 ${hasPii?`<div class="dangerbox" style="margin:0 0 10px"><div class="between wrap"><span>🚫 检测到疑似明文手机号/敏感信息，请脱敏后再提审。</span>${btn('maskPii','🔒 一键脱敏','shield-check','danger slim')}</div></div>`:''}
 ${sims.length?`<div class="warn" style="margin:0 0 10px">🔍 已有相似文档：${sims.map(x=>btn('edit','修订《'+esc(x.title)+'》(v'+x.v+')','pencil-line','link blueText',x.id)).join(' · ')}</div>`:''}
 ${a.reason?'<div class="warn" style="margin:0 0 10px">退回意见 · '+esc(a.reason)+'</div>':''}
 ${a.ticket?'<div class="summary" style="margin:0 0 10px">关联反馈/盲区 #'+a.ticket+' · '+esc(db.tickets.find(x=>x.id==a.ticket)?.msg)+'</div>':''}

 <div class="ed3-layout ${outlineOpen?'':'is-toc-collapsed'}">
  <!-- 左栏：轻量可折叠目录大纲（悬浮锁图标按需改局部权限） -->
  <div class="panel ed3-toc ${outlineOpen?'':'is-hidden'}">
   <div class="between" style="margin-bottom:8px;flex-wrap:nowrap;gap:4px">
    <b style="font-size:12.5px;color:var(--ink);white-space:nowrap">目录大纲</b>
    <div class="row" style="gap:4px;flex-wrap:nowrap;white-space:nowrap"><span id="countPages"></span>${rbutton('add','plus','','mini')}</div>
   </div>
   <div id="pageList" class="ed3-toc-list"></div>
   <div class="ed3-toc-foot"><small class="muted">悬浮标题点锁标可设局部权限</small></div>
  </div>

  <!-- 中间主画布：纯粹内容区（标题 + 单框正文 + 多源混挂 + 全宽摘要/按需红线） -->
  <div class="kbs-main ed3-center">
   <section class="panel ed-title-card">
    <input class="kbs-title-input" name="title" value="${esc(a.title)}" placeholder="请输入知识标题或客户真实问法…">
   </section>

   ${richPanel()}

   ${renderSourcesZoneHtml(a)}

   <section class="panel ed-sum-card">
    <div class="field" style="margin-top:0">
     <div class="between"><span>知识摘要 / 核心结论 ${answerRequired?'*':'<small class="muted" style="font-weight:400">（选填 · 留空发布时自动提取）</small>'} ${aiTag('answer')}</span></div>
     ${area('answer',a.answer,'用 1~2 句话说明核心结论与适用前提；也可点右侧「✨ AI 一键补齐」基于公开正文和素材提炼。',3)}
    </div>
    ${a.aiHint?`<div class="ai-inline-note">${ic('sparkles',13)}<span>${esc(a.aiHint)}</span></div>`:''}

    ${showRedline?`<div class="ed-redline-wrap">
     <div class="between" style="margin-bottom:5px"><span class="ed-redline-lbl">${ic('triangle-alert',14)}合规红线 / 禁用承诺 ${aiTag('redline')}</span>${!a.redline?`<button type="button" class="link subtle" style="font-size:11.5px" data-a="toggleRedlineBox">收起</button>`:''}</div>
     ${area('redline',a.redline||'','例如：严禁承诺固定实际续航、保证地方补贴 100% 发放或使用“自动驾驶”表述。',2)}
    </div>`:`<button type="button" class="ed-add-dashed" data-a="toggleRedlineBox">${ic('triangle-alert',14)}<span>+ 添加合规红线警示（如有禁用承诺或法规红线）</span></button>`}

    <div id="sayZone" class="${canPublic?'':'is-hidden'}">
     ${showSay?`<div class="field" style="margin-top:12px"><div class="between"><span>对客讲解话术（仅「允许转对客」时可用）</span>${!a.say?`<button type="button" class="link subtle" style="font-size:11.5px" data-a="toggleSayBox">收起</button>`:''}</div>${area('say',a.say,'只填写可直接转述给客户的自然口语，严禁含内部步骤或工单号。',2)}</div>`:`<button type="button" class="ed-add-dashed is-neutral" data-a="toggleSayBox">${ic('message-square-text',14)}<span>+ 添加对客讲解参考话术（可选）</span></button>`}
    </div>
   </section>
  </div>

  <!-- 右栏：296px 平铺属性栏（0 Tab，三组核心治理一屏直达） -->
  <div class="kbs-side ed3-props">
   <section class="panel ed3-prop-card">
    <div class="between ed3-prop-hd">
     <b style="font-size:13px;white-space:nowrap">文档属性</b>
     <button type="button" id="aiFillBtn" class="ai-compact-btn" data-a="aiAutofillAll"><i id="aiReadyDot" class="ai-ready-dot ${st.ready?'on':''}"></i>${ic('sparkles',13)}<span>AI 一键补齐</span></button>
    </div>

    <!-- 组 1：归属与依据 -->
    <div class="prop-group">
     <div class="prop-gtitle">归属与依据</div>
     <div class="field"><div class="between" style="margin-bottom:4px"><span class="prop-lbl">归属目录 * ${aiTag('folder')}</span>${btn('newFolderModal','+ 新建','','link blueText')}</div><select name="folder">${folderOptions(a.folder)}</select></div>
     ${field('文档模板',`<select name="tplSelect" data-k="switchTplSelect">${TEMPLATE_LIST.map(t=>`<option value="${t.id}" ${tpl.id==t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>`)}
     ${field('权威依据 *',input('ref',a.ref,'例如：交付手册 2026 第 4 章'))}
    </div>

    <!-- 组 2：分类与分发 -->
    <div class="prop-group">
     <div class="prop-gtitle">分类与分发</div>
     <div class="field">
      <span>适用车型 * ${aiTag('cars')}</span>
      ${cascadePickerHtml('edCars',CAR_TREE,cars,'car_','选择适用车型…','editCar')}
     </div>
     <div class="field">
      <span>推荐适用岗位 * ${aiTag('positions')}</span>
      ${cascadePickerHtml('edPos',POS_TREE,pos,'pos_','选择推荐适用岗位…','editPos')}
      <small class="muted" style="font-size:11px;margin-top:4px;line-height:1.4">仅用于搜索加权与培训分发，不限制其他员工查阅</small>
     </div>
     <div id="kpDynamicBox" class="field" style="margin-top:10px">
      ${renderKpDynamicHtml(pos,kpsSel,aiMarks.has('kps'))}
     </div>
     <div class="field" style="margin-top:10px">
      <div class="between" style="margin-bottom:5px"><span style="margin:0">搜索相似问 (${simQs.length}) ${aiTag('simQs')}</span>${btn('autoSimilarQ','AI 推荐','sparkles','link blueText')}</div>
      ${simQs.length?`<div class="simq-tags">${simQs.map((q,i)=>`<span class="simq-tag"><span>${esc(q)}</span><button type="button" data-a="delSimilarQ" data-v="${i}" title="移除">×</button></span>`).join('')}</div>`:''}
      <div class="simq-add"><input id="newSimQ" type="text" placeholder="添加客户口语问法…">${btn('addSimilarQ','','plus','outline slim')}</div>
      <input type="hidden" name="tags" value="${esc(a.tags||simQs.join(' '))}">
     </div>
    </div>

    <!-- 组 3：密级与时效（唯一权限总开关） -->
    <div class="prop-group is-last">
     <div class="prop-gtitle">密级与时效</div>
     ${scopePick(a)}
     ${field('下线时间',input('end',a.end,'','date'))}
     <div class="field" style="margin-top:10px">
      <div class="between" style="margin-bottom:5px"><span style="margin:0">城市差异贴士 (${regionEntries.length})</span></div>
      ${regionEntries.map(([city,tip])=>`<div class="city-tip-row"><b>${esc(city)}</b><span>${esc(tip)}</span><button type="button" data-a="delCityTip" data-v="${esc(city)}" title="移除">×</button></div>`).join('')}
      <div class="city-tip-add">
       <select id="newTipCity" aria-label="选择城市" style="width:74px;flex:none;padding:5px 6px;font-size:12px">${AREAS.filter(c=>c!=='全国').map(c=>`<option>${c}</option>`).join('')}</select>
       <input id="newTipText" type="text" placeholder="补充当地差异说明…" style="flex:1;min-width:0;padding:5px 8px;font-size:12px">
       ${btn('addCityTip','','plus','outline slim')}
      </div>
     </div>
    </div>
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

function syncSourceInputsInto(sources){
 return (sources||[]).map(s=>{
  const copy=structuredClone(s)
  if(copy.kind==='feishu'){
   const u=$(`[data-src-url="${copy.id}"]`)
   const sm=$(`[data-src-syncmode="${copy.id}"]`)
   if(u)copy.url=u.value.trim()
   if(sm)copy.syncMode=sm.value
  }else if(copy.kind==='html'){
   const h=$(`[data-src-html="${copy.id}"]`)
   if(h)copy.htmlRaw=h.value
  }
  return copy
 })
}

function getDraft(){
 const form=$('#editor')
 if(!form)return view.data
 const raw=Object.fromEntries(new FormData(form))
 const tpl=TEMPLATES[raw.tplSelect]||tplOf(view.data)
 const cars=CAR_OPTIONS.filter(c=>form.querySelector(`input[name="car_${c}"]`)?.checked)
 const positions=ALL_POS_NAMES.filter(p=>form.querySelector(`input[name="pos_${p}"]`)?.checked)
 const kps=view.data.kps||[]
 const folder=raw.folder||view.data.folder||'prod-su7'
 const folderObj=flatFolders().find(f=>f.id==folder)
 const d=folderObj?folderObj.d:0
 const m=cars.includes('全车系')||!cars.length?'通用':cars[0]
 const reviewCycle=+(raw.reviewCycle||view.data.reviewCycle||tpl.reviewCycle||90)
 const blocks=richSnapshot()
 const sources=syncSourceInputsInto(view.data.sources||[])
 const parsedAcl=raw.aclTier?parseAclValue(raw.aclTier):{scope:raw.scope||view.data.scope||'staff',internalOnly:raw.internalOnly==='1'||!!form.querySelector('input[name="internalOnly"]')?.checked}
 const firstPlain=blocks.filter(b=>rulesOf(b).length==0).map(b=>contentText(b.html)).join(' ').trim()||collectPublicSources({sources}).texts.join(' ').trim()
 const rawAnswer=(raw.answer||'').trim()
 const simQs=view.data.similarQs?.length?view.data.similarQs:(raw.tags?raw.tags.split(/\s+/).filter(Boolean):[])
 return {
  ...view.data,
  steps:tpl.id==='sop'?readSteps(blocks):view.data.steps||[],
  tpl:tpl.id,
  granularity:tpl.granularity,
  title:(raw.title||'').trim(),
  folder,d,owner:teams[d],
  type:tpl.type,
  scope:parsedAcl.scope,
  internalOnly:parsedAcl.internalOnly,
  answer:rawAnswer,
  answerFallback:firstPlain.slice(0,140),
  redline:raw.redline!=null?raw.redline.trim():(view.data.redline||''),
  reviewCycle,
  nextReviewAt:calcNextReview(today(),reviewCycle),
  say:raw.say!=null?raw.say.trim():(view.data.say||''),
  regionNotes:structuredClone(view.data.regionNotes||{}),
  cars:cars.length?cars:['全车系'],m,
  positions,
  kps,
  end:(raw.end||'').trim(),
  similarQs:simQs,
  tags:simQs.join(' ')||(raw.title||'').trim(),
  ref:(raw.ref||'').trim(),
  sources,
  note:(raw.note!=null?raw.note.trim():(view.data.note||'')),
  blocks,
  authorRole:whoAmI(),released:null,date:today(),archived:false,recalled:false,recallReason:''
 }
}

function maskPiiInForm(){
 const f=$('#editor')
 if(!f)return
 let cnt=0
 const maskStr=s=>s.replace(/(1[3-9]\d)\d{4}(\d{4})/g,(_,a,b)=>{cnt++;return a+'****'+b}).replace(/\b(\d{4})\d{10,14}(\d{4})\b/g,(_,a,b)=>{cnt++;return a+'********'+b})
 f.querySelectorAll('input[type=text],textarea').forEach(el=>{
  const next=maskStr(el.value)
  if(next!=el.value)el.value=next
 })
 pages.forEach(p=>{
  const next=maskStr(p.html)
  if(next!=p.html)p.html=next
 })
 const cur=getDraft()
 ;(cur.sources||[]).forEach(s=>{
  (s.items||[]).forEach(it=>{if(it.html)it.html=maskStr(it.html)})
  ;(s.snapshotBlocks||[]).forEach(b=>{if(b.html)b.html=maskStr(b.html)})
  if(s.htmlRaw)s.htmlRaw=maskStr(s.htmlRaw)
 })
 view.data=cur;dirty=true;render(true);toast(cnt?'已一键脱敏 '+cnt+' 处敏感号码':'未发现需要脱敏的手机号或票号')
}

function newFolderModal(){
 openModal('新增二级知识目录',`<form data-f="addFolder">${field('所属一级目录',`<select name="parent">${BASE_CATALOG.map(g=>`<option value="${g.id}">${esc(g.name)}</option>`).join('')}</select>`)}${field('二级目录名称 *',input('name','','例如：充电权益与家充优惠'))}<button class="primary full spacing">创建目录</button></form>`)
}
function saveNewFolder(f){
 const name=(f.name||'').trim()
 if(!name)return toast('请填写目录名称')
 const id=f.parent+'-'+Date.now().toString(36).slice(-4)
 db.customFolders||=[];db.customFolders.push({id,parent:f.parent,name});save();closeModal()
 if(view.p=='edit'&&view.data){view.data=getDraft();view.data.folder=id}
 render(true);toast('已新建目录：'+name)
}

function preflight(){
 const a=getDraft()
 const tpl=tplOf(a)
 const answerRequired=['qa','script','policy'].includes(tpl.id)
 if(!a.title?.length){$('#editor [name=title]')?.focus();return toast('请填写知识标题')}
 if(!a.positions?.length)return toast('请至少选择 1 个推荐适用岗位')
 if(answerRequired&&!a.answer?.length){$('#editor [name=answer]')?.focus();return toast('请填写知识摘要 / 核心结论')}
 if(!a.ref?.length){$('#editor [name=ref]')?.focus();return toast('请填写权威依据')}
 // 岗位与知识点冲突硬拦截
 const kpSt=analyzeKpState(a.positions,a.kps)
 if(kpSt.conflictKps.length)return toast('存在 '+kpSt.conflictKps.length+' 个与当前所选岗位冲突的知识点，请先在右侧一键移除或补回对应岗位')
 const hasBody=a.blocks?.some(b=>contentText(b.html)||/<(img|table)\b/i.test(b.html))
 const hasSrc=(a.sources||[]).length>0
 if(a.tpl==='sop'&&a.blocks.some(b=>b.kind==='steps'&&/<(table|img|pre|blockquote|hr)\b/i.test(b.html)))return toast('步骤节请用列表或普通段落，图表和引用可另建章节')
 if(a.tpl==='sop'&&(!a.steps.length||a.blocks.some(b=>b.kind==='steps'&&rulesOf(b).length)))return toast('请填写对本文读者可见的标准操作步骤')
 if(!hasBody&&!hasSrc)return toast('请先在正文区填写内容，或挂载至少 1 份关联素材')
 if(!isHQ()&&!mixedEditorAllowed(a))return toast('包含其他岗位专属内容，请调整分段范围后再提审')
 if(richInvalid(a))return toast('有标题与整篇密级冲突，请点击标红锁标调整')
 if(a.end&&a.end<today())return toast('下线时间不能早于今天')
 const scan=complianceScan(a)
 const blocker=scan.find(x=>x.level=='block')
 if(blocker)return toast(blocker.msg)
 if([...db.docs,...db.review].filter(canRead).some(x=>x.id!=a.id&&norm(x.title)==norm(a.title)&&x.area==a.area&&x.m==a.m))return toast('已有同名知识，请检查适用范围或修订原文')
 const warns=scan.filter(x=>x.level=='warn')
 const effAnswer=a.answer||a.answerFallback||''
 openModal('提交审核 · v'+a.v,`
  <div class="summary" style="margin-top:0"><b>${esc(a.title)}</b><div class="row wrap" style="gap:6px;margin-top:6px">${scopeTag(a)}${tag(folderShort(a.folder),'blue')}${tag((a.cars||['全车系']).join('/'),'blue')}${tag((a.positions||[]).slice(0,3).join('·'),'gray')}</div></div>
  ${!a.answer&&effAnswer?`<div class="ai-inline-note" style="margin:8px 0">${ic('sparkles',13)}<span>摘要已留空，发布时将自动提取首段作为摘要：「${esc(effAnswer.slice(0,55))}…」</span></div>`:''}
  ${warns.length?`<div class="dangerbox" style="margin:10px 0"><b>⚠️ 合规红线提醒（请人工复核再提审）：</b>${warns.map(w=>'<p>· '+esc(w.msg)+'</p>').join('')}</div>`:`<div class="kp-state-note is-ok" style="margin:10px 0">${ic('shield-check',14)}<span>必填字段、PII 脱敏、岗位知识点一致性与合规词校验全部通过。</span></div>`}
  ${field('本次修订说明',input('submitNote',a.note||(a.id?'修订正文与口径':'首版发布'),'简述本次修改要点，将记录到版本历史'))}
  ${field('内容复核周期',`<select name="submitCycle">${[[30,'每 30 天复核'],[90,'每 90 天复核'],[180,'每 180 天复核']].map(([d,l])=>`<option value="${d}" ${(a.reviewCycle||tpl.reviewCycle)==d?'selected':''}>${l}</option>`).join('')}</select>`)}
  <div class="between spacing" style="margin-bottom:0">${btn('openUnifiedPreview','打开大屏预览','eye','link blueText')}<div class="row" style="gap:8px">${btn('close','继续修改','','outline')}${btn('submit','确认提交审核','send','primary')}</div></div>
 `)
}

let savingReview=false
async function persistReview(rollback){
 savingReview=true
 const shell=$('#app'),overlay=$('#overlay')
 shell.inert=overlay.inert=true
 try{if(await save())return true}finally{savingReview=false;shell.inert=overlay.inert=false}
 db=rollback;toast('本地写入失败，本次修改未生效。');return false
}
async function saveDraft(submit=false){
 if(savingReview)return
 const rollback=structuredClone(db)
 const a=getDraft()
 if(submit){
  const sn=$('.modal [name=submitNote]')?.value?.trim()
  const sc=$('.modal [name=submitCycle]')?.value
  if(sn)a.note=sn
  if(sc){a.reviewCycle=+sc;a.nextReviewAt=calcNextReview(today(),+sc)}
  if(!a.answer&&a.answerFallback)a.answer=a.answerFallback
 }
 delete a.answerFallback
 a.note=a.note||(a.id?'修订正文与口径':'首版发布')
 a.id=a.id||db.next++;a.status=submit?'待审核':'草稿';if(submit)delete a.reason
 db.review=[a,...db.review.filter(x=>x.id!=a.id)]
 if(a.ticket){let t=db.tickets.find(t=>t.id==a.ticket);if(t){t.related=a.id;t.state='处理中'}}
 if(submit)db.notices.unshift({text:'有新的知识等待审核 · '+a.title,id:null,page:'review',actor:whoAmI()})
 if(!await persistReview(rollback))return
 window.finishedEdit=true
 closeModal()
 dirty=false;nav(submit?'review':'manage',{tab:a.status},true);toast(submit?'已进入审核队列':'草稿已保存')
}

function previewArticle(a){
 const srcCnt=(a.sources||[]).length
 return `<div class="sample"><h2>${esc(a.title)}</h2>${row(scopeTag(a),tag(GRANULARITIES[a.granularity||'standard'].short,GRANULARITIES[a.granularity||'standard'].color),tag(folderName(a.folder),'blue'),tag(a.type),tag((a.cars||[a.m]).join('/'),'blue'),tag(a.end?'有效至 '+a.end:'长期有效'))}${a.redline?`<div class="redline-box"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}<div class="summary pre">${esc(a.answer)}</div>${steps(a)}${richRead(a,'review')}${srcCnt?`<div class="subcard spacing"><b>📎 关联素材 (${srcCnt})</b>${a.sources.map(s=>`<p style="margin:4px 0;font-size:12.5px">· ${esc(s.name||s.title)}（${s.kind==='file'?'原件':s.kind==='feishu'?'飞书活链接':'HTML课件'}）</p>`).join('')}</div>`:''}${a.say&&!a.internalOnly?'<div class="speech"><b>讲解参考</b><p>'+esc(a.say)+'</p></div>':'<p class="muted">仅内部使用</p>'}<p>推荐岗位 · ${esc((a.positions||[]).join('、'))}</p><p>关联知识点 · ${esc((a.kps||[]).join('、')||'无')}</p><p>来源 · ${esc(a.ref)}</p><p>AI 检索别名 · ${esc(a.tags)}</p><p>修订说明 · ${esc(a.note||'首版')}</p></div>`
}

function audit(id){
 if(!canDraft(byId(id))||byId(id).status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),old=doc(id)
 const kpConflict=analyzeKpState(a.positions||[],a.kps||[]).conflictKps
 const autoLevel=a.changeLevel||inferChangeLevel(old,a)
 const majorVer=old?(a.v&&a.v!==old.v&&!a.baseVer?a.v:nextVer(old,'major')):'1.0'
 const minorVer=old?nextVer(old,'minor'):'1.0'
 const changes=old?Object.entries({scope:'可见范围',folder:'归属目录',granularity:'知识粒度',title:'标题',type:'类型',answer:'核心结论',redline:'合规红线',steps:'操作步骤',say:'讲解参考',ref:'依据',tags:'检索别名',cars:'适用车型',positions:'推荐岗位',kps:'关联KP',area:'地区',end:'有效期'}).filter(([k])=>String(old[k])!=String(a[k])).map(([k,t])=>`<div class="difference"><b>${t}</b><del>${esc(k=='scope'?scopeNames[scopeOf(old)]:k=='folder'?folderName(old.folder):Array.isArray(old[k])?old[k].join('、'):old[k]||'空')}</del><ins>${esc(k=='scope'?scopeNames[scopeOf(a)]:k=='folder'?folderName(a.folder):Array.isArray(a[k])?a[k].join('、'):a[k]||'空')}</ins></div>`).join(''):''
 const levelBox=old?`<div class="subcard spacing"><b>变更影响级别</b><div class="row spacing" style="margin-bottom:4px"><label class="chkchip"><input type="radio" name="changeLevel" value="major" ${autoLevel=='major'?'checked':''}>核心改版（v${esc(old.v)} → v${esc(majorVer)} · 停用旧外卡并触发关联资产复核）</label><label class="chkchip"><input type="radio" name="changeLevel" value="minor" ${autoLevel=='minor'?'checked':''}>轻量修订（v${esc(old.v)} → v${esc(minorVer)} · 兼容旧版，不暂停关联题库/课程/必签）</label></div></div>`:''
 openModal('审核发布 · KB-'+id,`<h3>${old?'版本变更　v'+old.v+' → v'+(autoLevel=='minor'?minorVer:majorVer):'新增知识 · v1.0'}</h3>${kpConflict.length?`<div class="dangerbox"><b>🚫 岗位与知识点冲突</b><p>知识点 ${esc(kpConflict.map(k=>k.id).join('、'))} 与当前推荐岗位不匹配，请退回修改后再发布。</p></div>`:''}${levelBox}${blockChanges(old,a)}${changes||'<p class="muted">请核对完整内容、合规红线与发布依据。</p>'}<div class="divider"></div>${previewArticle(a)}<div class="divider"></div><label class="row spacing"><input id="alsoTrain" type="checkbox">通过后${db.classes.some(c=>c.k==id&&!c.retired)?'复核关联课程并下发复训（保留旧成绩）':'转为场景必修课'}</label><label class="row spacing"><input id="alsoSign" type="checkbox" ${isHQ()&&!isRestricted(a)?'':'disabled'}>通过后立即发起「定向必签通知」触达目标岗位</label>${field('审核意见 · 退回时必填',area('opinion','','请说明需要调整的内容',2))}<label class="row spacing"><input type="checkbox" id="verified">已人工核对来源依据、合规红线、分段权限与对客表述</label>${row(btn('reject','退回修改','undo-2','outline',id),btn('publish','通过并发布','check','primary',id))}`,true)
}

async function decide(id,ok){
 if(savingReview||!canDraft(byId(id))||byId(id).status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),opinion=$('.modal textarea').value.trim(),old=doc(id)
 if(!ok&&!opinion)return toast('请填写退回意见')
 if(ok&&analyzeKpState(a.positions||[],a.kps||[]).conflictKps.length)return toast('存在与岗位冲突的知识点，无法发布，请退回修改')
 if(ok&&!$('#verified').checked)return toast('请先勾选审核确认')
 if(ok&&a.end&&a.end<today())return toast('内容已过期，请退回修改')
 const level=old?($('.modal input[name=changeLevel]:checked')?.value||inferChangeLevel(old,a)):'major'
 const isMinor=!!old&&level==='minor'
 const nextV=!old?'1.0':isMinor?nextVer(old,'minor'):(a.v&&a.v!==old.v&&!a.baseVer?a.v:nextVer(old,'major'))
 const rollback=structuredClone(db)
 if(!ok){a.status='已退回';a.reason=opinion;recordNotice('知识已退回 · '+a.title,null,'manage')}
 else{
  const past=old?[{...old,past:[]},...old.past].slice(0,10):[]
  const keepRelease=isMinor&&old?.released&&!isRestricted(a)&&!a.internalOnly?{...old.released,v:nextV}:null
  if(old?.released&&!keepRelease)recordSecurityEvent('来源换版 · 原对外卡片停用',old)
  if(isMinor)recordSecurityEvent('轻量修订发布 · v'+old.v+' → v'+nextV+'（兼容旧版）',a)
  const compatVersions=isMinor?[...new Set([...(old.compatVersions||[]),old.v])]:[]
  const published={...a,v:nextV,compatVersions,released:keepRelease,hits:old?.hits||0,down:0,date:today(),opinion,past,status:'已发布',trainReviewPending:isMinor?!!old.trainReviewPending:!!old}
  delete published.ticket;delete published.baseVer;delete published.changeLevel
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
 toast(ok?(isMinor?'轻量修订已发布（下游题库/课程/外卡保持有效）':'已发布，全端搜索与 AI 即刻生效'):'已退回，作者可继续修改')
}

function versions(id){
 const a=doc(id)
 openModal('版本记录 · KB-'+id,[a,...a.past].map((x,i)=>!canRead(x)||(!isHQ()&&!mixedEditorAllowed(x))?'':`<div class="version"><div class="between"><b>v${esc(x.v)} · ${esc(x.date)}</b>${!i?statusTag(docStatusLabel(a)):byId(id)?tag('历史版本'):btn('restore','基于此版修订','undo-2','link blueText',id+'-'+i)}</div><details><summary>${esc(x.note||'查看该版内容')}</summary>${previewArticle(x)}</details></div>`).join(''),true)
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
