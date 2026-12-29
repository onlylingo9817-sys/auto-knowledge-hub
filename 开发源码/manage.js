const colorFor=status=>({'已发布':'teal','待生效':'blue','草稿':'gray','已退回':'red','待审核':'orange','待受理':'orange','处理中':'blue','已解决':'teal','已归档':'gray','已过期':'red','已熔断':'red','待评估':'orange','已采纳':'blue','已闭环':'teal','已忽略':'gray'}[status]||'gray')
const statusTag=s=>tag(s,colorFor(s))
const field=(label,inside,extra='')=>`<label class="field ${extra}"><span>${label}</span>${inside}</label>`
const input=(n,v='',ph='',kind='text')=>`<input type="${kind}" name="${n}" value="${esc(v)}" placeholder="${esc(ph)}">`
const area=(n,v='',ph='',rows=3)=>`<textarea name="${n}" rows="${rows}" placeholder="${esc(ph)}">${esc(v)}</textarea>`
const select=(n,l,v)=>`<select name="${n}">${opts(l,v)}</select>`
let pfStudyDocReturnCtx=null
function filterBar(all,tab,selected,opt={}){
 return row(...all.map(k=>{
  const cnt=tab.filter(x=>k=='全部'||(k=='我的草稿'?isMyDraftItem(x):x.status==k)).length
  return btn('tab',k+' '+cnt,'','chip '+(k==selected?'selected':'')+(opt.compactZero&&cnt===0?' is-zero':''),k)
 }))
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

/* 内容管理表格：每行 1 个主操作 + ⋯ 更多菜单（低频 / 高危动作收口，菜单 fixed 夹紧视口） */
const MG_LIVE_STATUSES=['已发布','待生效','已归档','已过期','已熔断']
function mgIsLiveRow(a){return MG_LIVE_STATUSES.includes(a?.status)}
function mgExpCellHtml(a){
 const line=(txt,cls='')=>`<span class="c-exp-line${cls?' '+cls:''}">${esc(txt)}</span>`
 if(a.recalled)return line('已熔断','is-err')
 if(isPendingEffective(a))return line('生效 '+a.start,'is-blue')
 if(isExpired(a))return line('已过期 '+a.end,'is-err')
 if(isExpiring(a))return line('临期 '+a.end,'is-warn')
 if(isStale(a))return line('陈旧待复核','is-warn')
 const out=[]
 if(a.start)out.push(line('生效 '+a.start))
 if(a.end)out.push(line('至 '+a.end))
 else out.push(line('长期'))
 if(a.nextReviewAt)out.push(line('复核 '+String(a.nextReviewAt).slice(5)))
 return out.join('')
}
function mgIsMineItem(x){return isMyDraftItem(x)||x?.authorRole===whoAmI()||x?.submittedBy===whoAmI()}
function mgRowMenuItems(a){
 if(!a)return []
 if(['草稿','已退回'].includes(a.status))return canDraft(a)?[{act:'mgPreviewDraft',label:'预览',icon:'eye'},{act:'mgDeleteDraftModal',label:'删除草稿',icon:'trash-2',danger:true}]:[]
 if(!mgIsLiveRow(a))return []
 const items=[]
 // D1/O4：仅生效文档 && 具备阅读明细权限（hq / manager / regional）才提供入口；tech / support 不渲染
 if(valid(a)&&!(typeof isExpert==='function'&&isExpert())&&typeof guardAction==='function'&&guardAction('openDocReadDrawer',a.id))items.push({act:'openDocReadDrawer',label:'阅读明细',icon:'bar-chart-3'})
 items.push({act:'versions',label:'版本记录',icon:'clock-3'})
 if(a.archived)items.push({act:'restoreArchived',label:'恢复为草稿',icon:'rotate-ccw'})
 else{
  if(isExpiring(a)||isExpired(a))items.push({act:'renew30',label:'续期 30 天',icon:'calendar-clock'})
  if(valid(a))items.push({act:'archive',label:'归档',icon:'archive'})
  if(valid(a))items.push({act:'recall',label:'紧急熔断',icon:'triangle-alert',danger:true})
 }
 return items
}
function closeMgMorePop(){view.mgRowMenu=null;document.querySelectorAll('.mg-more-pop').forEach(p=>p.remove())}
function positionMgMorePop(){
 const pop=document.querySelector('.mg-more-pop')
 if(!pop||!view.mgRowMenu)return
 const trg=document.querySelector('[data-a="mgRowMenu"][data-v="'+view.mgRowMenu+'"]')
 if(!trg)return
 const r=trg.getBoundingClientRect()
 const pw=pop.offsetWidth||184,ph=pop.offsetHeight||176
 const vw=window.innerWidth,vh=window.innerHeight,gap=6,edge=8
 let left=r.right-pw
 left=Math.max(edge,Math.min(left,vw-pw-edge))
 let top=r.bottom+gap
 if(top+ph>vh-edge)top=r.top-ph-gap
 top=Math.max(edge,Math.min(top,vh-ph-edge))
 pop.style.left=Math.round(left)+'px'
 pop.style.top=Math.round(top)+'px'
 pop.style.visibility='visible'
}

function desk(){
 const audit=view.p=='review',tab=view.tab||(audit?'待审核':'全部'),words=view.words||'',folder=view.folder||'',gran=view.gran||'全部粒度',m=view.m||'全部车型',pos=view.pos||'全部岗位',layout=view.layout||((typeof window!=='undefined'&&window.innerWidth<=760)?'card':'table'),readFilter=view.readFilter||'全部'
 const mgMineOnly=!!view.mgMineOnly||tab==='我的草稿'
 const allItems=[...db.review.filter(canDraft),...db.docs.filter(canEdit).map(a=>({...a,status:docStatusLabel(a)}))].filter(a=>!audit||['已退回','待审核'].includes(a.status))
 const allFolderIds=new Set(flatFolders().map(f=>f.id))
 const byFolder=allItems.filter(a=>!folder||(folder==='__UNFILED__'?!allFolderIds.has(a.folder):(a.folder==folder||flatFolders().find(f=>f.id==a.folder)?.parent==folder)))
 const list=byFolder.filter(a=>
  (tab=='全部'||(tab=='我的草稿'?isMyDraftItem(a):a.status==tab))&&
  (!mgMineOnly||isMyDraftItem(a)||a.authorRole===whoAmI()||a.submittedBy===whoAmI())&&
  (!view.tplFilter||view.tplFilter=='全部类型'||tplOf(a).id==view.tplFilter)&&
  (gran=='全部粒度'||(a.granularity||'standard')==gran)&&
  docMatchesCar(a,m)&&
  docMatchesPos(a,pos)&&
  docMatchesTagPath(a,view.tagPath)&&
  (!words||norm(fullDocText(a)+a.owner+'KB'+a.id+folderName(a.folder)).includes(norm(words)))&&
  (audit||docMatchesReadFilter(a,readFilter))
 )
  const pg=paginate(list,'mgPg',10)
 const pageIds=pg.slice.filter(mgIsLiveRow).map(a=>a.id)
 const allChecked=pageIds.length>0&&pageIds.every(id=>bulkSelected.has(id))
 const selCnt=[...bulkSelected].filter(id=>allItems.some(x=>x.id==id&&mgIsLiveRow(x))).length

 const bulkBar=!audit&&selCnt?`<div class="bulkbar"><div class="row"><b>已勾选 ${selCnt} 条知识</b>${btn('bulkMoveModal','批量改目录','folder-open','outline slim')}${btn('bulkRenew','批量续期 30 天','calendar-clock','outline slim')}${btn('bulkArchive','批量归档','archive','danger slim')}</div>${btn('bulkClear','清空选择','','link subtle')}</div>`:''

 const menuRow=view.mgRowMenu?pg.slice.find(a=>+a.id===+view.mgRowMenu):null
 const menuItems=menuRow?mgRowMenuItems(menuRow):[]
 const mgMenuHtml=menuItems.length?`<div class="mg-more-pop" role="menu" aria-label="更多操作">${menuItems.map(m=>`<button type="button" role="menuitem" data-a="${m.act}" data-v="${menuRow.id}" class="mg-more-item${m.danger?' is-danger':''}">${ic(m.icon,14)}<span>${m.label}</span></button>`).join('')}</div>`:''
 const colgroup=audit?`<colgroup><col style="width:28%"><col style="width:13%"><col style="width:12%"><col style="width:13%"><col style="width:12%"><col style="width:10%"><col style="width:12%"></colgroup>`:`<colgroup><col style="width:3.5%"><col style="width:18%"><col style="width:13%"><col style="width:10%"><col style="width:14%"><col style="width:11%"><col style="width:11.5%"><col style="width:19%"></colgroup>`

 const tableView=pg.slice.length?`<div class="tblwrap table-wrap"><table class="cms-table manage-table">${colgroup}<thead><tr>${audit?'':'<th style="padding-left:8px;padding-right:4px"><input type="checkbox" data-k="bulkAll" '+(allChecked?'checked':'')+' aria-label="全选当前页"></th>'}<th>知识标题 / 编号 / 类型</th><th>归属目录</th><th>车型与岗位</th><th>版本 / 生失效</th>${audit?'<th>提交人</th>':'<th>阅读覆盖</th>'}<th>状态 / 范围</th><th style="text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(a=>{
  const pending=a.status=='待审核',liveDoc=mgIsLiveRow(a)
  const tpl=tplOf(a)
  const expHtml=mgExpCellHtml(a)
  const hit=words?extractHitSnippet(a,words):null
  const impTag=a.importInfo?tag(a.importInfo.kind==='feishu'?'🔗 飞书':'📄 导入','gray'):''
  const rowMenuItems=mgRowMenuItems(a)
  const openMenu=rowMenuItems.length&&view.mgRowMenu==a.id
  const mainLabel=pending?'审核':(liveDoc?(byId(a.id)?'修订中':a.recalled?'修订恢复':'编辑'):'编辑')
  const dirLockHint=pending?!canReviewDir(a.folder)?tag('限指定审核角色','orange'):'':!canEditDir(a.folder)?tag('目录限编','orange'):''
  const actionHtml=`${dirLockHint}${rowMenuItems.length?btn('mgRowMenu',ic('ellipsis',16),'','mini mg-more-btn'+(openMenu?' is-open':''),a.id,'更多操作'):''}${btn(pending?'audit':'edit',mainLabel,'','outline slim mg-main-act',a.id)}`
  const parentName=flatFolders().find(f=>f.id==a.folder)?.parentName||''
  const carsFull=(a.cars||[a.m]).join(' / ')
  return `<tr class="${bulkSelected.has(a.id)?'selrow':''}">${audit?'':`<td>${liveDoc?`<input type="checkbox" data-k="bulkOne" value="${a.id}" ${bulkSelected.has(a.id)?'checked':''}>`:''}</td>`}<td class="c-title"><div class="t-title"><button type="button" class="link-title" data-a="${liveDoc&&valid(a)?'doc':'edit'}" data-v="${a.id}">${words?highlightText(a.title||'未命名知识',words):esc(a.title||'未命名知识')}</button></div><div class="t-meta"><small class="muted">KB-${a.id}</small>${tag(tpl.badge,tpl.color)}${impTag}${!liveDoc&&doc(a.id)?tag('关联线上 v'+doc(a.id).v,'blue'):''}${a.redline?tag('红线','red'):''}</div>${typeof docTagBadgesHtml==='function'?docTagBadgesHtml(a):''}${a.note?`<div class="t-note muted" title="${esc(a.note)}">${esc(a.note)}</div>`:''}${hit?`<div class="hit-snippet"><span class="hit-field">${esc(hit.field)}</span><span>${hit.html}</span></div>`:''}${a.recalled?'<div class="err" style="font-size:11px;margin-top:3px">熔断：'+esc(a.recallReason)+'</div>':''}${!liveDoc&&a.reason?'<div class="err" style="font-size:11px;margin-top:3px">退回：'+esc(a.reason)+'</div>':''}</td><td class="c-folder"><div class="c-folder-name">${esc(folderShort(a.folder))}</div><small class="muted c-folder-parent">${esc(parentName)}</small></td><td class="c-cars"><div class="c-cars-main" title="${esc(carsFull)}">${esc((a.cars||[a.m]).slice(0,2).join(' / '))}</div><small class="muted c-pos" title="${esc((a.positions||[]).join('、'))}">${esc(posShort(a).replace(/·/g,' · '))}</small></td><td class="c-ver"><div class="c-ver-main">v${esc(a.v)}</div><small class="muted c-exp">${expHtml}</small></td>${audit?`<td class="c-submitter"><small>${esc(a.submittedByName||(roles[a.authorRole||'hq']?.[0]||a.owner||'—'))}</small></td>`:`<td>${typeof docCoverageCellHtml==='function'?docCoverageCellHtml(a):''}</td>`}<td class="c-status"><div class="row c-status-row">${statusTag(a.status)}${release(a)?tag('已对客','teal'):isRestricted(a)?tag(scopeNames[a.scope],'purple'):''}</div></td><td class="c-actions"><div class="mg-acts">${actionHtml}</div></td></tr>`
 }).join('')}</tbody></table></div>${mgMenuHtml}`:empty('该目录与筛选条件下暂无内容','可切换左侧目录或清空右侧筛选条件。')

 const cardView=pg.slice.length?pg.slice.map(a=>{let pending=a.status=='待审核',liveDoc=mgIsLiveRow(a)
  const cardAct=pending?btn('audit','审核','circle-check','light',a.id):liveDoc?(a.archived?row(btn('versions','版本','','link subtle',a.id),btn('restoreArchived','恢复为草稿','rotate-ccw','outline',a.id)):row(btn('versions','版本','','link subtle',a.id),isExpiring(a)||isExpired(a)?btn('renew30','续期30天','calendar-clock','light slim',a.id):'',valid(a)?btn('recall','熔断','','link err',a.id):'',valid(a)?btn('archive','归档','','link subtle',a.id):'',btn('edit',byId(a.id)?'查看修订':'编辑','pencil-line','outline',a.id))):btn('edit','继续编辑','pencil-line','outline',a.id)
  return `<div class="record"><div><div class="row">${statusTag(a.status)}${tag(tplOf(a).badge,tplOf(a).color)}${scopeTag(a)}<b>${esc(a.title||'未命名知识')}</b></div>${typeof docTagBadgesHtml==='function'?docTagBadgesHtml(a):''}<div class="muted">KB-${a.id} · v${esc(a.v)} · ${esc(folderName(a.folder))} · ${esc(a.type)} · ${a.start?'生效 '+a.start+' ~ ':''}${esc(a.end||'长期有效')}</div><div class="read-cov-line">${typeof docCoverageMiniHtml==='function'?docCoverageMiniHtml(a):''}</div>${a.recalled?'<p class="err">🚨 熔断原因 · '+esc(a.recallReason)+'</p>':''}${!liveDoc&&a.note?'<p>修订说明 · '+esc(a.note)+'</p>':''}${!liveDoc&&a.reason?'<p class="err">退回意见 · '+esc(a.reason)+'</p>':''}</div><div class="row">${cardAct}</div></div>`}).join(''):empty('没有符合条件的内容','可以切换状态或清空搜索关键字。')

 const readFilterBar=audit?'':`<div class="read-filter-bar" role="group" aria-label="阅读覆盖筛选"><span class="muted mg-read-label" title="阅读覆盖">阅读覆盖</span>${[['全部','全部'],['zero','零浏览沉睡文档'],['low','低覆盖(<50%)']].map(([k,l])=>btn('mgReadFilter',l,'','chip mg-read-chip '+(readFilter===k?'selected':''),k)).join('')}<span class="mg-help" tabindex="0" title="覆盖率 = 目标受众已读人数 ÷ 应覆盖人数（按文档可见范围与适用岗位）；低覆盖不含零浏览" aria-label="覆盖率 = 目标受众已读人数 ÷ 应覆盖人数（按文档可见范围与适用岗位）；低覆盖不含零浏览">?</span></div>`
 const rightMain=`<section class="panel" style="min-width:0"><div class="filters mg-tabs-row">${(()=>{const mgMain=['全部','草稿','待审核','已发布','已过期'],mgMore=['已退回','待生效','已熔断','已归档'],mgMoreOpen=!!view.mgMoreStatusOpen||mgMore.includes(tab),effTab=tab==='我的草稿'?'草稿':tab;const chip=k=>{const cnt=byFolder.filter(x=>k==='全部'||x.status===k).length;return btn('tab',k+' '+cnt,'','chip '+(effTab===k?'selected':'')+(mgMore.includes(k)?' mg-more-status-chip':''),k)};return `<div class="row wrap mg-status-chips" style="gap:5px">${(audit?['待审核','已退回']:mgMain).map(chip).join('')}${!audit&&mgMoreOpen?mgMore.map(chip).join(''):''}${!audit?btn('toggleMgMoreStatus',mgMoreOpen?'收起更多状态 ▴':'更多状态 ▾','','chip mg-more-toggle'):''}${!audit?btn('toggleMgMineOnly',mgMineOnly?'仅看我负责 ✓':'仅看我负责','','chip '+(mgMineOnly?'selected':'')):''}</div>`})()}<div class="row mg-view-toggle">${btn('mgLayout','','table-2','mini '+(layout=='table'?'selected':''),'table','表格视图')}${btn('mgLayout','','list','mini '+(layout=='card'?'selected':''),'card','卡片视图')}</div></div>
 <div class="toolbar-sub mg-filter-row"><div class="row wrap mg-filter-fields">${audit?`<select class="mg-filter-sel" style="width:auto;max-width:130px" aria-label="按归属目录筛选" data-k="folder"><option value="" ${!folder?'selected':''}>全部目录</option>${flatFolders().map(fl=>`<option value="${esc(fl.id)}" ${folder===fl.id?'selected':''}>${esc(fl.name)}</option>`).join('')}</select>`:''}<select class="mg-filter-sel" aria-label="按类型筛选" data-k="tplFilter"><option value="全部类型" ${(view.tplFilter||'全部类型')=='全部类型'?'selected':''}>全部类型</option>${templatesAll().map(t=>`<option value="${t.id}" ${view.tplFilter==t.id?'selected':''}>${t.name}</option>`).join('')}</select><select class="mg-filter-sel" aria-label="按粒度筛选" data-k="gran"><option value="全部粒度" ${gran=='全部粒度'?'selected':''}>全部粒度</option>${Object.entries(GRANULARITIES).map(([k,v])=>`<option value="${k}" ${gran==k?'selected':''}>${v.short}</option>`).join('')}</select>${pickTree('m',CAR_TREE,m,'全部车型','按车型筛选')}${pickTree('pos',POS_TREE,pos,'全部岗位','按岗位筛选')}<select class="mg-filter-sel" style="width:104px" aria-label="按专题标签筛选" data-k="tagPath">${['全部专题标签',...tagTreeFlatOptions().map(o=>o.path)].map(k=>`<option value="${esc(k)}" ${(view.tagPath||'全部专题标签')===k?'selected':''}>${esc(k)}</option>`).join('')}</select>${readFilterBar}${(folder||(view.tplFilter&&view.tplFilter!=='全部类型')||gran!=='全部粒度'||(m&&m!=='全部车型')||(pos&&pos!=='全部岗位')||(view.tagPath&&view.tagPath!=='全部专题标签')||(readFilter&&readFilter!=='全部')||!!words||(!audit&&tab!=='全部')||(audit&&tab!=='待审核'))?btn('resetMgFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><form class="inlineform mg-search${words?' has-clear':''}" data-f="words">${input('q',words,'搜标题 / 正文 / 编号')}${words?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="words" aria-label="清空">×</button>`:''}<button type="submit" aria-label="筛选">${ic('search')}</button></form></div>
 ${bulkBar}${layout=='table'?tableView:cardView}${pg.barHtml}</section>`

 const treePane=audit?'':catalogTreePanel({selected:folder,docsPool:allItems,canCreateFolder:true,mode:'list',showUnfiled:true})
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
 return pageHead(names[view.p],audit?'核对适用范围、来源依据与版本差异，退回修改或发布。':'管理草稿、待审稿与已发布知识。',audit?go('manage','全部内容','files','outline'):row(isHQ()?btn('openKbOpsStats','知识运营通晒','chart-column-big','outline'):'',createActions))+
 (audit?((typeof renderVehReviewPanel==='function'?renderVehReviewPanel():'')+rightMain):`<div class="liblayout mg-liblayout ${view.mobTreeOpen?'mob-tree-open':''}"><button type="button" class="outline slim mob-tree-toggle" data-a="toggleMobTree">${ic('list-tree',14)} ${view.mobTreeOpen?'收起目录筛选':'目录筛选'}${folder?'（已选：'+esc(folder==='__UNFILED__'?'未归类':folderName(folder))+'）':''}</button>${treePane}${rightMain}</div>`)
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
 const targets=[...bulkSelected].map(id=>doc(id)).filter(a=>a&&canEdit(a)&&!byId(a.id)&&!a.archived)
 if(!targets.length)return toast('没有可归档的选中项')
 if(!confirm(`确认批量归档所选的 ${targets.length} 条已发布知识？归档后将从一线检索中移除。`))return
 targets.forEach(a=>{a.archived=true;a.released=null;if(typeof securityEvent==='function')securityEvent('批量归档并停用',a)})
 if(typeof emitChangeEvent==='function')emitChangeEvent({action:'doc.bulk_archive',objectType:'doc',objectId:targets.map(a=>a.id).join(','),level:'major',summary:`批量归档 ${targets.length} 条知识`,payload:{ids:targets.map(a=>a.id)}})
 bulkSelected.clear();save();render(true);toast(`已批量归档 ${targets.length} 条知识`)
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
 const dirTpl=defaultFolder&&typeof dirRuleOf==='function'?dirRuleOf(defaultFolder)?.knowledgeTemplateId:''
 const resolvedTpl=seed.tpl||(dirTpl&&tplById(dirTpl)?dirTpl:'manual')
 const initBlocks=seed.blocks||(dirTpl&&tplById(dirTpl)?buildTemplateBlocks({tpl:resolvedTpl}):[freshPage('<p></p>','正文')])
 edit(null,{
  contentMode:'manual',
  tpl:resolvedTpl,
  folder:defaultFolder,
  blocks:initBlocks,
  ...seed
 })
 setTimeout(()=>$('#editor [name=title]')?.focus(),30)
}
function openTemplateGalleryModal(){
 const cur=getDraft()
 const curFolder=cur?.folder||''
 const allPub=templatesAll()
 const customList=allPub.filter(t=>!t.builtIn||t.customTpl)
 const stdList=allPub.filter(t=>t.builtIn&&!t.customTpl)
 const dirTpls=customList.filter(t=>curFolder&&t.folder===curFolder)
 const otherTpls=customList.filter(t=>!curFolder||t.folder!==curFolder)
 const builtInHtml=stdList.map(t=>`<button type="button" class="new-tpl-card" data-a="applyTplFromGallery" data-v="builtin:${esc(t.id)}"><div class="row" style="gap:7px"><i class="tile ${t.color||'blue'}" style="width:28px;height:28px">${ic(t.icon||'file-text',15)}</i><b>${esc(t.name)}</b></div><small class="muted" style="display:block;margin-top:4px;font-size:11.5px">${esc(t.desc||typeMetaOf(t.id).oneLiner)}</small></button>`).join('')
 const renderCustomCard=t=>`<button type="button" class="new-tpl-card" data-a="applyTplFromGallery" data-v="custom:${esc(t.id)}"><div class="between"><b style="font-size:13px">${esc(t.name)}</b>${t.folder?tag(folderShort(t.folder),'blue'):''}</div><small class="muted" style="display:block;margin-top:4px;font-size:11.5px">共 ${(t.sections||t.blocks||[]).length} 节 · ${esc(t.author||'团队沉淀')}</small></button>`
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
  const ct=templatesAll().find(x=>x.id===id)
  if(!ct)return
  pushDocUndo('套用模板：'+ct.name)
  const blocks=Array.isArray(ct.blocks)&&ct.blocks.length?ct.blocks.map(b=>({...structuredClone(b),uid:'p_'+Math.random().toString(36).slice(2,7)})):buildTemplateBlocks({tpl:ct.id})
  const baseId=TEMPLATES[ct.tpl]?ct.tpl:(ct.baseTplId&&TEMPLATES[ct.baseTplId]?ct.baseTplId:ct.tpl)
  applyTypeChangeToDraft(cur,baseId&&TEMPLATES[baseId]?baseId:'manual',blocks)
  if(ct.folder&&!cur.folder)cur.folder=ct.folder
  view.data=cur;dirty=true;cur.hasUserModified=true;closeModal();render(true)
  return toast('已套用模板「'+ct.name+'」')
 }
 const nextTpl=tplById(id)||TEMPLATES.manual
 pushDocUndo('套用模板：'+nextTpl.name)
 applyTypeChangeToDraft(cur,nextTpl.id,buildTemplateBlocks({tpl:nextTpl.id}))
 view.data=cur;dirty=true;cur.hasUserModified=true;closeModal();render(true)
 toast('已套用「'+nextTpl.name+'」模板')
}
function saveAsDirTemplate(nameArg=''){
 view.moreMenu=false
 if(!isOwner()){toast('仅总部或内容负责人可保存知识模板');return false}
 const cur=getDraft()
 if(!hasBodyUserContent()&&!cur.title?.trim())return toast('请先输入标题或正文内容后再保存为模板')
 const defaultName=(cur.title||'目录标准模板').slice(0,22)
 if(typeof nameArg==='string'&&nameArg.trim())return saveDirCustomTemplate({name:nameArg.trim()})
 openModal('设为本目录模板',`<form data-f="saveDirCustomTpl">${field('模板名称 *',input('name',defaultName,'输入模板名称'))}<p class="muted">保存后写入统一「知识模板库」，在模板库与「检索与配置 → 知识模板配置」中同步可见。</p><div class="row spacing"><button type="submit" class="primary">保存模板</button>${btn('close','取消','','outline')}</div></form>`)
 return true
}
function saveDirCustomTemplate(f){
 if(!isOwner()){toast('仅总部或内容负责人可保存知识模板');return false}
 const name=(f?.name||'').trim()
 if(!name)return toast('请填写模板名称')
 const cur=getDraft()
 const rawBlocks=(cur.blocks||pages||[]).map(b=>({...structuredClone(b),uid:'p_'+Math.random().toString(36).slice(2,7)}))
 const sections=rawBlocks.map(b=>({label:b.label||'正文',access:rulesOf(b)[0]||'inherit',defaultHtml:b.html||'<p></p>'}))
 const list=ensureKnowledgeTemplates()
 const item={
  id:'ktpl-c'+Date.now().toString(36),name,badge:'自定义',icon:'file-text',color:'purple',
  granularity:cur.granularity||'standard',type:cur.type||'产品手册',reviewCycle:cur.reviewCycle||90,
  needRich:true,needSteps:false,desc:'由编辑器「设为本目录模板」沉淀的自定义模板',
  fields:[],sections,blocks:rawBlocks,folder:cur.folder||'',tpl:cur.tpl||'manual',baseTplId:cur.tpl||'manual',
  author:roles[whoAmI()]?.[0]||'运营',createdAt:today(),builtIn:false,customTpl:true,version:1,status:'published'
 }
 list.push(item)
 save();closeModal();render(true)
 toast('已保存为模板「'+name+'」'+(cur.folder?'（关联目录：'+folderShort(cur.folder)+'）':'')+'，已同步至知识模板配置')
 return true
}
function openSlimImportModal(seed={}){
 view.createDdOpen=false
 const defaultFolder=seed.folder!==undefined?seed.folder:(view.folder&&flatFolders().some(f=>f.id===view.folder)?view.folder:'')
 newModalState={
  mode:'import',
  tpl:seed.tpl||'manual',
  manualPickedTpl:!!seed.tpl,
  manualPickedExtras:false,
  manualPickedAuth:!!seed.authority,
  quickExtras:[],
  scenes:Array.isArray(seed.scenes)?[...seed.scenes]:['ai','study'],
  authority:seed.authority||'standard',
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
function openTemplatePicker(seed={}){
 if(seed&&seed.mode==='import')return openSlimImportModal(seed)
 return openDirectNewCanvas(seed)
}
function renderNewKnowledgeModal(){
 const st=newModalState
 if(!st)return
 const recTplObj=st.recommendedTpl?(tplById(st.recommendedTpl)||TEMPLATES.manual):null
 const recBadge=recTplObj?`<div class="summary" style="margin-top:10px;padding:8px 12px;font-size:12.5px">✨ 已自动识别为 <b>${esc(recTplObj.name)}</b>${st.recReasons.length?'（识别到 '+esc(st.recReasons.join('、'))+'）':''}，归属目录、权限、应用场景与权威度请在进入预览页后右侧栏核对。</div>`:''
 const canStart=st.parsedBlocks.length>0

 openModal('导入文件 / 飞书（仅预览）',`<div id="newKnowledgeModal" class="new-k-modal new-k-slim">
  <div class="new-att-box" style="margin-top:0">
   <label class="dropzone slim-dz" id="newModalDz">${ic('cloud-upload',24)}<div><b>点击选择文件或拖到这里（仅原件预览，选 CSV 自动切批量导入）</b><small>PDF · Word · PPT · HTML 课件 · 图片 · CSV 批量 QA</small></div><input hidden type="file" id="newModalFiles" accept="${ACCEPT_BY_KIND.all}" multiple></label>
   <div class="row wrap" style="gap:6px;margin-top:10px">
    <input id="newModalFeishu" type="url" value="${esc(st.feishuUrl)}" placeholder="粘贴飞书云文档链接（https://xxx.feishu.cn/wiki/... 或 /docx/...）" style="flex:1;min-width:220px;font-size:12.5px;padding:7px 10px">
    <button type="button" class="outline slim" data-a="newModalLoadFeishu">读取飞书</button>
    <button type="button" class="light slim" data-a="newModalDemoPdf">演示 PDF</button>
    <button type="button" class="soft slim" data-a="newModalDemoCsv">CSV 批量样例</button>
   </div>
   ${st.statusMsg?`<div class="muted" style="font-size:12px;margin-top:8px">${esc(st.statusMsg)}</div>`:''}
   ${st.parsedGroups.length?`<div class="new-att-list" style="margin-top:8px">${st.parsedGroups.map((g,gi)=>`<div class="new-att-chip"><span>${g.kind==='feishu'?'🔗':'📄'} ${esc(g.name)}（${g.items.length} 页/节 · 只读预览）</span><button type="button" data-a="newModalRemoveAtt" data-v="${gi}" title="移除">×</button></div>`).join('')}</div>`:''}
  </div>
  ${recBadge}
  <div class="between wrap" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)">
   <small class="muted">导入原件支持随时转为手工编辑；所有属性在预览页右栏直接维护</small>
   <div class="row" style="gap:8px">${btn('close','取消','','outline')}<button type="button" class="primary" data-a="startNewDoc" ${canStart?'':'disabled'}>${ic('arrow-right',15)}创建并进入预览</button></div>
  </div>
 </div>`,false)
 setTimeout(()=>{
  const m=document.querySelector('.modal')
  if(m){m.classList.remove('xlwide');m.style.width='min(620px,94vw)'}
 },0)

 const dz=$('#newModalDz'),fi=$('#newModalFiles')
 if(dz){
  dz.ondragover=e=>{e.preventDefault();dz.classList.add('dragging')}
  dz.ondragleave=()=>dz.classList.remove('dragging')
  dz.ondrop=e=>{e.preventDefault();dz.classList.remove('dragging');if(e.dataTransfer.files?.length)handleNewModalFiles(e.dataTransfer.files)}
 }
 if(fi)fi.onchange=e=>e.target.files?.length&&handleNewModalFiles(e.target.files)
 if($('#newModalFeishu'))$('#newModalFeishu').oninput=e=>{newModalState.feishuUrl=e.target.value}
}

async function handleNewModalFiles(fileList){
 if(!newModalState)return
 const arr=[...fileList]
 // 若选择 CSV/TSV 文件，自动分流至 CSV 批量导入预览
 if(arr.length===1&&/\.(csv|tsv)$/i.test(arr[0].name||'')){
  newModalState=null
  closeModal()
  openIngest({tab:'file',preFile:arr})
  return
 }
 newModalState.statusMsg='正在解析附件…'
 renderNewKnowledgeModal()
 for(const f of arr){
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
 if(!newModalState.manualPickedAuth)newModalState.authority=['policy','sop'].includes(newModalState.tpl)?'official':'standard'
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
 const tplDef=tplById(st.tpl)||TEMPLATES.qa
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
  const list=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(docObj):(docObj.blocks||[])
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
 const normOldBlocks=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(old):(old.blocks||[])
 const normNewBlocks=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(a):(a.blocks||[])
 if(normOldBlocks.length!==normNewBlocks.length||normNewBlocks.some((b,i)=>!normOldBlocks[i]||readPlain(b.html)!==readPlain(normOldBlocks[i].html))){
  if(!reasons.includes('更换了正文/原件'))reasons.push('正文内容')
 }
 return reasons
}
function docImpactSummary(old){
 if(!old)return {courses:[],questions:[],drills:[],signoffs:[],projects:[],kps:[],vehicles:[],card:null,total:0}
 const courses=db.classes.filter(c=>!c.retired&&c.k===old.id)
 const questions=db.diagQuestions.filter(q=>q.kb===old.id)
 const drills=db.drills.filter(d=>d.k===old.id)
 const signoffs=db.signoffs.filter(s=>s.kbId===old.id)
 const projects=projectRefsForDoc(old.id)
 const kps=old.kps||[]
 const vehicles=(db.vehicles||[]).filter(v=>old.m===v.name||(old.cars||[]).includes(v.name))
 const card=release(old)
 return {courses,questions,drills,signoffs,projects,kps,vehicles,card,total:courses.length+questions.length+drills.length+signoffs.length+projects.length+kps.length+vehicles.length+(card?1:0)}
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
 const targetDirId=seed.folder!==undefined?seed.folder:(draft?.folder||old?.folder||'')
 if(targetDirId&&!canEditDir(targetDirId,whoAmI())){toast('当前岗位不在该目录编写与维护范围内（目录规则限制），无权编辑');return false}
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
 const tplDef=tplById(tplId)||TEMPLATES.manual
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
  reviewComments:[],aiMarks:[],aiHint:'',tagPaths:[],
  tplData:{},reviewCycle:defaultCycle,nextReviewAt:calcNextReview(today(),defaultCycle),
  regionNotes:{},roleNotes:{},past:[],down:0,recalled:false,recallReason:'',
  ...(old?{...structuredClone(old),tpl:old.tpl||inferTpl(old),tplData:structuredClone(old.tplData||{}),note:'',baseVer:old.v,v:old.v}:{}),...seed
 }
 data.contentMode=data.contentMode||'manual'
 if(data.contentMode==='manual'&&!seed._skipHydrate){
  if(seed.blocks){
   data.blocks=hydrateSpecialSections(data,seed.blocks)
  }else if(old||draft){
   const hydrated=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(data):(data.blocks||[])
   data.blocks=hydrated.length?hydrated:buildTemplateBlocks(data)
  }else{
   const initBlocks=data.blocks?.length?data.blocks:buildTemplateBlocks(data)
   data.blocks=hydrateSpecialSections(data,initBlocks)
  }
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
   const redHtml='<div data-type="feishu-callout" data-theme="danger" data-icon="⚠️"><p>'+esc(rec.redline)+'</p></div>'
   if(idx<0){pages.push(freshPage(redHtml,'合规红线'));cur.blocks=pages;cur.redline=rec.redline}
   else if(!readPlain(pages[idx].html)){pages[idx].html=redHtml;cur.blocks=pages;cur.redline=rec.redline}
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
   const secHtml=(a.blocks||[]).filter(b=>!b.excluded&&(pageContent(b)||(a.contentMode==='import'&&b.proof))).map(b=>{
    const vis=blockVisible(a,b,'article',pvState.actor)
    if(!vis){
     return pvState.showHidden?`<div class="pv-hidden-sec">${ic('lock-keyhole',14)}<span>此节对当前身份不可见 ·「${esc(b.label||'正文')}」仅 <b>${esc(ruleName(b))}</b> 可见</span></div>`:''
    }
    let bodyHtml=stripEditorMeta(b.html)
    if(isRedlineHeading(b.label)&&!/data-type="feishu-callout"/i.test(bodyHtml))bodyHtml=`<div data-type="feishu-callout" data-theme="danger" data-icon="⚠️" class="fc-callout">${bodyHtml}</div>`
    else if(isSayHeading(b.label)&&!/data-type="feishu-callout"/i.test(bodyHtml))bodyHtml=`<div data-type="feishu-callout" data-theme="speech" data-icon="💬" class="fc-callout">${bodyHtml}</div>`
    const proofImg=a.contentMode==='import'&&b.proof?`<div class="imp-pv-img"><img src="${esc(b.proof)}" alt="导入页面原图"></div>`:''
    return `<div class="rblock">${row('<strong>'+esc(b.label||'正文')+'</strong>',rulesOf(b).length?tag('🔒 '+ruleName(b),'purple'):'')}${proofImg?proofImg:`<div class="rtext">${bodyHtml}</div>`}${b.reviewNote?`<div class="tipinline">📝 补充批注：${esc(b.reviewNote)}</div>`:''}</div>`
   }).join('')
   const impTopTag=a.importInfo?tag((a.importInfo.kind==='feishu'?'🔗 引用飞书':'📄 导入原件')+' · '+a.importInfo.name.slice(0,20),'blue'):''
   const effDateText=(a.start?a.start+' ~ ':'')+(a.end?('有效至 '+a.end):'长期有效')
   body=ctrl+wrapVp(`<div class="sample" style="margin-top:12px">
    <h2 style="margin-top:0">${esc(a.title||'（未命名草稿）')}</h2>
    ${row(scopeTag(a),tag(tplOf(a).name,tplOf(a).color),impTopTag,tag(folderName(a.folder),'blue'),tag((a.cars||['全车系']).join('/'),'blue'),tag(effDateText,a.end?'orange':'gray'))}
    ${a.answer?.trim()?`<div class="doc-summary-card"><div class="doc-summary-hd"><span>💡</span><b>核心结论 / 摘要</b></div><p class="pre">${esc(a.answer.trim())}</p></div>`:''}
    ${isTroubleshootDoc(a)?renderTroubleshootPanelHtml(a,'preview:'+(a.id||'draft')):''}
    ${a.contentMode==='import'&&a.importLead?.trim()?`<div class="imp-lead-read"><b>导读说明</b><p>${esc(a.importLead.trim())}</p></div>`:''}
    ${secHtml||'<p class="muted">（正文暂空）</p>'}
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
 const nextTpl=tplById(targetTplId)||TEMPLATES.manual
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
 const prevTpl=tplById(st.prevTplId)||TEMPLATES.manual,nextTpl=tplById(st.targetTplId)||TEMPLATES.manual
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
 const nextTpl=tplById(st.targetTplId)||TEMPLATES.manual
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
 const nextTpl=tplById(targetTplId)||TEMPLATES.manual
 if(cur.baseVer&&!cur.switchedTypeFrom)cur.switchedTypeFrom=prevTplId
 cur.tpl=nextTpl.id;cur.granularity=nextTpl.granularity;cur.type=nextTpl.type
 if(!cur.reviewCycleEdited)cur.reviewCycle=nextTpl.reviewCycle
 if(targetTplId!=='troubleshoot'){
  delete cur.troubleshoot
 }else if(!cur.troubleshoot){
  cur.troubleshoot={emergencyText:cur.answer||'',tempNotice:null,q1:{label:'分类提问',options:[{id:'opt1',label:'场景一'},{id:'opt2',label:'场景二'}]},q2:null,steps:[]}
 }
 cur.blocks=nextBlocks
 pages=nextBlocks
 if(targetTplId==='script')view.showSay=true
 if(['policy','script'].includes(targetTplId)||cur.redline)view.showRedline=true
}
function openApplyTypeSkeletonModal(){
 view.insertMenuOpen=false
 const curTpl=tplOf(view.data||{}).id
 const optsHtml=templatesAll().map(t=>`<button type="button" class="new-tpl-card ${t.id===curTpl?'is-active':''}" data-a="applySkeletonTypeDirect" data-v="${t.id}"><div class="row" style="gap:7px"><i class="tile ${t.color||'blue'}" style="width:28px;height:28px">${ic(t.icon||'file-text',15)}</i><b>${esc(t.name)}</b></div><small class="muted" style="font-size:11.5px;margin-top:4px;display:block">${esc(t.desc||typeMetaOf(t.id).oneLiner)}</small></button>`).join('')
 openModal('套用知识类型骨架（覆盖整个编辑框）',`<p class="muted" style="margin-top:0">选择一种知识类型，将用该类型的标准章节骨架替换整个正文（可用 ⌘Z 一步撤销）。</p><div class="new-tpl-grid">${optsHtml}</div>`)
}
function applySkeletonTypeDirect(targetTplId){
 const cur=getDraft()
 const nextTpl=tplById(targetTplId)||TEMPLATES.manual
 if(hasBodyUserContent()&&!confirm(`确定用「${nextTpl.name}」的标准骨架覆盖整个正文吗？（操作后按 ⌘Z 可一步撤销）`))return
 pushDocUndo('套用'+nextTpl.name+'骨架')
 applyTypeChangeToDraft(cur,nextTpl.id,buildTemplateBlocks({tpl:nextTpl.id}))
 if(cur.baseVer)cur.overwroteBody=true
 view.data=cur;dirty=true;cur.hasUserModified=true
 closeModal();render(true)
 toast('已用「'+nextTpl.name+'」骨架覆盖正文')
}

/* ========== WP7：实时「还差 N 项」增量校验引擎（顶栏 / 弹窗 / 审核共用） ========== */
function hasImportSource(a){
 return !!(a?.importInfo?.name?.trim()||a?.importInfo?.url?.trim())
}
function isRefRequired(a){
 if(!a||hasImportSource(a))return false
 if(authorityOf(a)!=='official')return false
 return tplOf(a).id==='policy'||!!dirRuleOf(a.folder).requireRef
}
function effectiveDocRef(a){
 const raw=(a?.ref||'').trim()
 if(raw)return raw
 if(a?.importInfo?.kind==='feishu')return a.importInfo.url?.trim()||a.importInfo.name?.trim()||''
 return a?.importInfo?.name?.trim()||''
}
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

 // C06：SOP 必须有操作步骤；排障引导做专属完整性检查；新建非自由文档必须有正文内容
 if(tpl.id==='troubleshoot'){
  const ts=a.troubleshoot||{}
  const tsSteps=Array.isArray(ts.steps)?ts.steps:[]
  if(!String(ts.emergencyText||'').trim()){
   checks.push({id:'C_TS1',level:'block',message:'排障「30 秒应急救场提示」还是空的',anchor:{field:'tsEmergency'}})
  }
  if(!tsSteps.length){
   checks.push({id:'C_TS2',level:'block',message:'排障引导至少需要配置 1 个排查步骤',anchor:{field:'tsSteps'}})
  }
  if(tsSteps.some(s=>s.redline&&!String(s.redlineText||'').trim())){
   checks.push({id:'C_TS3',level:'block',message:'已启用强制红线的步骤未填写红线确认说明',anchor:{field:'tsSteps'}})
  }
  if(tsSteps.length&&(ts.q1?.options?.length||ts.q2?.options?.length)&&typeof getTsMatchedSteps==='function'){
   const q1List=ts.q1?.options?.length?ts.q1.options:[{id:null,label:''}]
   const q2List=ts.q2?.options?.length?ts.q2.options:[{id:null,label:''}]
   const uncovered=[]
   q1List.forEach(o1=>q2List.forEach(o2=>{
    if(!getTsMatchedSteps(ts,o1.id,o2.id).length){
     uncovered.push([o1.label,o2.label].filter(Boolean).join(' × '))
    }
   }))
   if(uncovered.length){
    checks.push({id:'W_TS_COV',level:'warn',message:`有 ${uncovered.length} 个分流组合暂无命中步骤（${uncovered.slice(0,3).join('、')}${uncovered.length>3?'…':''}）`,anchor:{field:'tsSteps'}})
   }
  }
 }else if(tpl.id==='sop'&&a.contentMode!=='import'){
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
 if(isRefRequired(a)&&!effectiveDocRef(a)){
  checks.push({id:'C08',level:'block',message:'官方强制口径需要注明依据来源',anchor:{field:'ref'}})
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
  ${(c.id==='C_TS2'||c.id==='W_TS_COV')?`<div class="row" style="gap:5px;margin-top:4px">${btn('tsEdFixCoverage','一键补齐通用排查步','sparkles','outline slim')}</div>`:''}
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
 if(anc.field==='tsEmergency'){const el=$('.ts-editor-panel [data-ts-ed-field="emergencyText"]')||$('.ts-editor-panel');if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.focus?.()};return}
 if(anc.field==='tsSteps'){const el=$('.ts-ed-steps-section')||$('.ts-editor-panel');el?.scrollIntoView({behavior:'smooth',block:'center'});return}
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
 if(imp.projects.length)parts.push(imp.projects.length+' 个项目')
 if(imp.kps.length)parts.push(imp.kps.length+' 个知识点')
 if(imp.vehicles.length)parts.push(imp.vehicles.length+' 款车型')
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
 const oldB=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(oldDoc):(oldDoc.blocks||[]),newB=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(newDoc):(newDoc.blocks||[])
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
 const oldB=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(oldDoc):(oldDoc.blocks||[]),newB=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(newDoc):(newDoc.blocks||[])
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
  ...(imp.kps||[]).map(k=>`<div class="record"><div>${tag('知识点','purple')}<b>${esc(k)}</b><small class="muted"> · ${esc((db.kps||[]).find(x=>x.id===k)?.name||'')}</small></div></div>`),
  ...(imp.vehicles||[]).map(v=>`<div class="record"><div>${tag('关联车型','orange')}<b>${esc(v.name)}</b><small class="muted"> · ${esc(v.status||'')}</small></div></div>`),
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
 const refRequired=isRefRequired(a)
 const impHasSrc=hasImportSource(a)
 const refDisplayVal=a.ref||(impHasSrc?effectiveDocRef(a):'')
 const refTipText=impHasSrc?'已复用顶部原件来源，可按需补充备注':(refRequired?'请填发文公告号 / 归口部门 / 原创制定':'选填；原创经验可留空或填归口部门')
 const refPlaceholder=impHasSrc?'已复用原件来源，可补充备注':(refRequired?'例如：发文公告号 / 归口部门 / 原创制定':'选填；可填归口部门或留空')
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
 // 精简画布顶部胶囊：只保留版本/状态、谁能看与生失效时间（去掉与右栏重复的目录/车型/权威度/应用场景胶囊）
 const metaStripHtml=`<div class="ed-meta-chips">
  <span class="ed-meta-chip is-static">${ic('history',12)}版本 <b>v${esc(a.v||'1.0')}</b></span>
  <button type="button" class="ed-meta-chip ${aclChipCls}" data-a="jumpMetaField" data-v="aclTier" title="点击定位修改谁能看">${ic('shield-check',12)}谁能看：<b id="edMetaAclText">${esc(curAclLabel)}</b></button>
  <button type="button" class="ed-meta-chip ${effStart&&effStart>today()?'is-pending':''}" data-a="jumpMetaField" data-v="start" title="点击定位修改生失效时间">${ic('calendar-days',12)}${esc(effSummary)}</button>
 </div>`

 const starterStripHtml=(!ro&&a.isTempDraft&&!isImport&&!hasBodyUserContent())?`<div class="ed-starter-strip">
  <span class="muted" style="font-size:12px">起稿方式：</span>
  <button type="button" class="starter-pill is-active" onclick="document.querySelector('#paper .ProseMirror')?.focus()">${ic('pen-line',13)}直接输入</button>
  <button type="button" class="starter-pill" data-a="openTemplateGallery">${ic('panels-top-left',13)}套用模板</button>
  <button type="button" class="starter-pill" data-a="openImportModal">${ic('file-up',13)}导入文件 / 飞书</button>
 </div>`:''

 // 右栏按 4 组默认全展开，取消「更多设置」折叠，关键字段一屏可见
 const boundKps=(a.kps||[]).map(kid=>db.kps.find(k=>k.id===kid)||{id:kid,name:''})
 const fieldsMap={
  folder:`<div class="field" id="edField_folder" style="margin-top:8px"><div class="between" style="margin-bottom:4px"><span class="prop-lbl">归在目录 * ${aiTag('folder')}</span>${ro?'':btn('newFolderModal','+ 新建','','link blueText')}</div><select name="folder" ${ro?'disabled':''}><option value="">未指定目录</option>${folderOptions(a.folder)}</select></div>`,
  tplSelect:isImport?field('知识类型',`<input type="text" value="${esc(tpl.name)}（导入仅预览）" disabled>`):field('知识类型',`<select name="tplSelect" data-k="switchTplSelect" ${ro?'disabled':''}>${templatesAll().map(t=>`<option value="${t.id}" ${tpl.id==t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>`),
  cars:`<div class="field" id="edField_cars"><span>适用车型 ${dirR.enableCars?'*':''} ${aiTag('cars')}</span>${cascadePickerHtml('edCars',CAR_TREE,cars,'car_','选择适用车型…','editCar')}</div>`,
  kps:`<div class="field" id="edField_kps">
   <div class="between" style="margin-bottom:5px"><span style="margin:0">关联知识点 (${boundKps.length})</span>${ro?'':btn('pickDocKpModal','选择关联','network','link blueText')}</div>
   ${boundKps.length?`<div class="ed-kp-chips">${boundKps.map(k=>`<span class="ed-kp-chip"><b>${esc(k.id)}</b>${k.name?' · '+esc(k.name.slice(0,12)):''}${ro?'':`<button type="button" data-a="removeDocKp" data-v="${esc(k.id)}" title="移除">×</button>`}</span>`).join('')}</div>`:`<div class="muted" style="font-size:11.5px;padding:4px 0">暂未关联知识点，点击右上角可多选绑定</div>`}
  </div>`,
  answer:`<div class="field" id="edField_answer"><div class="between" style="margin-bottom:4px"><span style="margin:0">搜索摘要 ${aiTag('answer')}</span>${ro?'':btn('extractAnswerFromBody','一键提取','sparkles','link blueText')}</div><textarea name="answer" rows="3" placeholder="留空时发布自动从正文首段提取，也可点「一键提取」或手动精修" ${ro?'disabled':''}>${esc(a.answer)}</textarea>${a.aiHint?`<div class="ai-inline-note">${ic('sparkles',12)}<span>${esc(a.aiHint)}</span></div>`:''}</div>`,
  simQs:`<div class="field" id="edField_simQs" style="margin-top:10px">
   <div class="between" style="margin-bottom:5px"><span style="margin:0">相似问法 (${simQs.length}) ${aiTag('simQs')}</span>${ro?'':btn('autoSimilarQ','AI 推荐','sparkles','link blueText')}</div>
   ${simQs.length?`<div class="simq-tags">${simQs.map((q,i)=>`<span class="simq-tag"><span>${esc(q)}</span>${ro?'':`<button type="button" data-a="delSimilarQ" data-v="${i}" title="移除">×</button>`}</span>`).join('')}</div>`:''}
   ${ro?'':`<div class="simq-add"><input id="newSimQ" type="text" placeholder="添加客户口语问法…">${btn('addSimilarQ','','plus','outline slim')}</div>`}
   <input type="hidden" name="tags" value="${esc(a.tags||simQs.join(' '))}">
  </div>`,
  aclTier:scopePick(a),
  scenes:`<div class="field" id="edField_scenes"><span>应用场景 *</span><div class="ed-scene-list">${KNOWLEDGE_SCENES.map(s=>`<label class="chkchip"><input type="checkbox" name="scene_${s.id}" value="${s.id}" data-k="editSceneChk" ${curScenes.includes(s.id)?'checked':''} ${ro?'disabled':''}>${esc(s.label)}</label>`).join('')}</div><small class="muted" id="sceneTip" style="font-size:11px;display:block;margin-top:4px">${curScenes.includes('ai')?'勾选「一线 AI 搜问」后可被 AI 召回':'未勾选「一线 AI 搜问」：仅用于前台专题/学堂，不进入日常 AI 搜问'}</small></div>`,
  authority:`<div class="field" id="edField_authority"><span>权威度 *</span><select name="authority" data-k="editAuthority" ${ro?'disabled':''}>${AUTHORITY_LEVELS.map(lv=>`<option value="${lv.id}" ${curAuth.id===lv.id?'selected':''}>${esc(lv.label)}</option>`).join('')}</select><small class="muted" id="authTip" style="font-size:11px;display:block;margin-top:4px">${esc(curAuth.tip)}</small></div>`,
  startEnd:`<div class="ed-date-grid">
   <div class="field" id="edField_start" style="margin-top:0"><span>生效时间</span><input type="date" name="start" value="${esc(effStart)}" ${ro?'disabled':''}><small class="muted" style="font-size:10.5px">留空立即生效</small></div>
   <div class="field" id="edField_end" style="margin-top:0"><span>失效时间 ${endRequired?'*':''}</span><input type="date" name="end" value="${esc(effEnd)}" ${ro?'disabled':''}><small class="muted" style="font-size:10.5px">留空长期有效</small></div>
  </div>`,
  ref:`<div class="field ed-field-ref" id="edField_ref"><span id="refLabel">依据来源${refRequired?' *':''}</span><input type="text" name="ref" value="${esc(refDisplayVal)}" placeholder="${esc(refPlaceholder)}" ${ro?'disabled':''}><small class="muted" id="refTip" style="font-size:11px;display:block;margin-top:4px">${esc(refTipText)}</small></div>`,
  reviewCycle:field('复核周期',`<select name="reviewCycle" data-k="reviewCycleEdit" ${ro?'disabled':''}>${[[30,'每 30 天'],[90,'每 90 天'],[180,'每 180 天']].map(([d,l])=>`<option value="${d}" ${(a.reviewCycle||tpl.reviewCycle)==d?'selected':''}>${l}</option>`).join('')}</select>`),
  owner:field('内容负责人',`<input type="text" name="owner" value="${esc(a.owner||teams[a.d]||'总部运营')}" ${ro?'disabled':''}>`),
  tagTrees:(()=>{
   const opts=tagTreeFlatOptions(),curTps=Array.isArray(a.tagPaths)?a.tagPaths:[]
   return `<div class="field" id="edField_tagTrees" style="margin-top:10px">
    <div class="between tagtree-hd" style="margin-bottom:5px;flex-wrap:nowrap;align-items:center;gap:8px"><span style="margin:0;white-space:nowrap">专题标签 (<em id="tagTreeSelCnt" class="muted" style="font-style:normal">${curTps.length}</em>)</span>${ro?'':`<span class="muted" style="font-size:11px;white-space:nowrap;flex:none">可多选</span>`}</div>
    ${curTps.length?`<div class="row wrap" style="gap:4px;margin-bottom:6px">${curTps.map(p=>ro?tag(p,'teal'):`<button type="button" class="tag teal tagtree-rm-chip" data-a="removeDocTagPath" data-v="${esc(p)}" title="移除该标签">${esc(p)} ×</button>`).join('')}</div>`:''}
    <div class="tagtree-pick-box" style="max-height:190px;overflow-y:auto;border:1px solid var(--line);border-radius:8px;padding:6px 8px;display:flex;flex-direction:column;gap:4px;background:var(--panel,#fff)">
     ${opts.map(o=>`<label class="row tagtree-opt" style="gap:6px;font-size:12px;flex-wrap:nowrap;align-items:flex-start;cursor:pointer"><input type="checkbox" name="tagPathPick" value="${esc(o.path)}" data-k="editTagPathChk" ${curTps.includes(o.path)?'checked':''} ${ro?'disabled':''} style="flex:none;margin-top:2px"><span style="flex:1;min-width:0;overflow-wrap:anywhere">${esc(o.path)}</span></label>`).join('')||'<small class="muted">暂无自定义标签树</small>'}
    </div>
   </div>`
  })()
 }

 const rightFieldsHtml=`
  <div class="prop-group"><div class="prop-gtitle">1. 归属与关联</div>${fieldsMap.folder}${fieldsMap.tplSelect}${fieldsMap.cars}${fieldsMap.kps}${fieldsMap.tagTrees}</div>
  <div class="prop-group"><div class="prop-gtitle">2. 摘要与 AI 检索</div>${fieldsMap.answer}${fieldsMap.simQs}</div>
  <div class="prop-group"><div class="prop-gtitle">3. 权限、场景与时效</div>${fieldsMap.aclTier}${fieldsMap.scenes}${fieldsMap.authority}${fieldsMap.startEnd}</div>
  <div class="prop-group is-last"><div class="prop-gtitle">4. 治理与复核</div>${fieldsMap.ref}${fieldsMap.reviewCycle}${fieldsMap.owner}</div>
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

 const isTsDoc=tpl.id==='troubleshoot'||tplOf(a).id==='troubleshoot'
 return `<form id="editor" data-f="editor">
 ${pfStudyDocReturnCtx?`<div class="pf-study-doc-return panel" data-pf-return="1" style="margin-bottom:12px;padding:10px 14px;border-color:#bfdbfe;background:#eff6ff"><div class="between wrap" style="gap:10px"><div><b style="color:#1d4ed8">来自学习项目草稿《${esc(pfStudyDocReturnCtx.projName)}》</b><p class="muted" style="margin:2px 0 0;font-size:12px">正在为该项目「学习资料」节点新建专题知识。保存草稿后可一键返回项目表单并自动勾选到该资料节点，原项目表单内容完整保留。</p></div><div class="row wrap" style="gap:8px">${btn('pfCancelStudyDocReturn','暂不保存 · 返回项目草稿','','outline slim','')}${btn('pfSaveDocAndBack','保存草稿并返回项目','check','primary slim','')}</div></div></div>`:''}
 <div class="ed3-topbar">
  <div class="row" style="gap:8px;min-width:0">
   ${isTsDoc?'':`<button type="button" class="mini" data-a="toggleEdOutline" title="${outlineOpen?'收起左侧大纲':'展开左侧大纲'}" aria-label="切换目录大纲">${ic('panel-left',16)}</button>`}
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

 <div class="ed3-layout ${isTsDoc?'is-ts-mode':(outlineOpen?'':'is-toc-collapsed')} ${propsOpen?'':'is-props-closed'}">
  <div class="panel ed3-toc ${(outlineOpen&&!isTsDoc)?'':'is-hidden'}">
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
      ${view.edTypeMenu&&!ro?`<div class="ed-type-pop">${templatesAll().map(t=>`<button type="button" class="${t.id===tpl.id?'on':''}" data-a="pickSwitchType" data-v="${t.id}"><div><b>${esc(t.name)}</b><small>${esc(t.desc||typeMetaOf(t.id).oneLiner)}</small></div>${t.id===tpl.id?ic('check',14):''}</button>`).join('')}</div>`:''}
     </div>`}
     <span class="tag gray">${isImport?'导入原件（仅预览）':'手工录入'}</span>
     ${dirR.minorAutoPublish&&a.baseVer?tag('本目录支持轻量修订免审','teal'):''}
    </div>
    <input class="kbs-title-input" name="title" value="${esc(a.title)}" placeholder="请输入知识标题或客户真实问法…" ${ro?'disabled':''}>
    ${metaStripHtml}
    ${starterStripHtml}
   </section>

   ${isTsDoc?renderTroubleshootEditorPanelHtml(a,ro):''}

   ${isTsDoc?`<details id="tsEdRichSection" style="margin-top:4px;background:#f8fafc;border:1px solid #cbd5e1;border-radius:8px;padding:10px 14px">
    <summary style="cursor:pointer;font-size:12.5px;color:#475569;font-weight:600">▸ 高级：查看或补充传统正文说明（已自动同步，通常无需手写）</summary>
    <div style="margin-top:12px">
     ${richPanel()}
    </div>
   </details>`:richPanel()}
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

function extractAnswerFromBody(){
 if(!view.data||view.data.readOnly)return
 const cur=getDraft()
 const rec=aiRecommendFromBody(cur)
 const extracted=(rec?.answer||cur.answerFallback||'').trim()
 if(!extracted)return toast('请先在正文输入内容后再提取摘要')
 cur.answer=extracted
 if(rec?.aiHint)cur.aiHint=rec.aiHint
 cur.aiMarks=[...new Set([...(cur.aiMarks||[]),'answer'])]
 cur.hasUserModified=true
 view.data=cur;dirty=true
 render(true)
 toast('已从公开正文一键提取搜索摘要')
}

function getDraft(){
 const form=$('#editor')
 if(!form)return view.data
 const raw=Object.fromEntries(new FormData(form))
 const tpl=tplById(raw.tplSelect)||tplOf(view.data)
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
 const tagPickDom=!!form.querySelector('input[name="tagPathPick"]')
 const tagPaths=tagPickDom?[...form.querySelectorAll('input[name="tagPathPick"]:checked')].map(el=>el.value):(Array.isArray(view.data.tagPaths)?[...view.data.tagPaths]:[])
 const authority=raw.authority||authorityOf(view.data)
 const synced=typeof extractFieldsFromBlocks==='function'?extractFieldsFromBlocks(blocks,view.data):{redline:view.data.redline||'',say:view.data.say||'',regionNotes:view.data.regionNotes||{},roleNotes:view.data.roleNotes||{}}
 const draft={
  ...view.data,
  _bodyCanonical:(view.data.contentMode||'manual')==='manual',
  tplData:view.data._resetTplData?{}:structuredClone(view.data.tplData||{}),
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
  roleNotes:structuredClone(synced.roleNotes||{}),
  cars:cars.length?cars:['全车系'],m,
  positions,
  restrictPositions:!!parsedAcl.restrictPositions,
  kps,
  start:raw.start!==undefined?raw.start.trim():(view.data.start||''),
  end:raw.end!==undefined?raw.end.trim():(view.data.end||''),
  similarQs:simQs,tagPaths,
  tags:simQs.join(' ')||(raw.title||view.data.title||'').trim(),
  ref:raw.ref!==undefined?raw.ref.trim():(view.data.ref||''),
  note:(raw.note!==undefined?raw.note.trim():(view.data.note||'')),
  blocks,
  authorRole:view.data.authorRole||whoAmI(),released:null,date:today(),archived:false,recalled:false,recallReason:''
 }
 if(tpl.id==='troubleshoot'&&draft.troubleshoot)syncTroubleshootToDraft(draft,false)
 return draft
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
function getTsEdActiveFacet(ts){
 const q1Opts=ts?.q1?.options||[]
 const q2Opts=ts?.q2?.options||[]
 if(!view.tsEdFacet)view.tsEdFacet={q1:null,q2:null}
 const q1=q1Opts.length?(q1Opts.some(o=>o.id===view.tsEdFacet.q1)?view.tsEdFacet.q1:q1Opts[0].id):null
 const q2=q2Opts.length?(q2Opts.some(o=>o.id===view.tsEdFacet.q2)?view.tsEdFacet.q2:q2Opts[0].id):null
 view.tsEdFacet.q1=q1
 view.tsEdFacet.q2=q2
 return {q1,q2}
}
function syncTroubleshootToDraft(a,syncPages=false){
 if(!a||tplOf(a).id!=='troubleshoot'||!a.troubleshoot)return a
 const ts=a.troubleshoot
 const emg=String(ts.emergencyText||'').trim()
 const stepsList=Array.isArray(ts.steps)?ts.steps:[]
 const defaultSkel='按规则执行 30 秒应急对客告知与初步判定。'
 const defaultEdSkel='30秒应急处理：指导用户开启App蓝牙权限与位置服务，靠近车门解封。'
 const prevEmg=a._lastTsSyncedEmg||''
 const isAutoAnswer=v=>!v||v===defaultSkel||v===defaultEdSkel||v===prevEmg||v.startsWith('按规则执行 30 秒应急对客告知')
 const curAns=String(a.answer||'').trim()
 if(emg&&isAutoAnswer(curAns)){
  a.answer=emg
 }
 if(syncPages&&emg&&typeof document!=='undefined'){
  const ansEl=document.querySelector('#editor [name="answer"]')
  if(ansEl&&isAutoAnswer(String(ansEl.value||'').trim())){
   ansEl.value=emg
  }
 }
 a._lastTsSyncedEmg=emg
 const stepSummaryText=stepsList.map((s,i)=>`${i+1}. ${s.title||'步骤'+(i+1)}${s.script?'：'+s.script:''}`).join('；')
 a.answerFallback=(emg||stepSummaryText).slice(0,140)
 a.steps=stepsList.map(s=>`${s.title||'排查步骤'}｜${s.script||''}`)
 const rlList=stepsList.filter(s=>s.redline&&String(s.redlineText||'').trim()).map(s=>s.redlineText.trim())
 if(rlList.length&&(!a.redline||a.redline===a._lastTsSyncedRl)){
  a.redline=rlList.join('；')
  a._lastTsSyncedRl=a.redline
 }
 const emgHtml=`<h3>适用现象与应急提示</h3><p>${esc(emg||defaultSkel)}</p>`
 const stepsHtml=stepsList.length
  ?`<h3>分步排查说明</h3><ol>${stepsList.map(s=>`<li><strong>${esc(s.title||'排查步骤')}</strong>${s.script?'：'+esc(s.script):''}</li>`).join('')}</ol>`
  :`<h3>分步排查说明</h3><p>暂无排查步骤</p>`
 const boundaryHtml=rlList.length
  ?`<h3>对客话术与红线边界</h3><div data-type="feishu-callout" data-theme="danger" data-icon="⚠️"><p><strong>强制红线：</strong>${esc(rlList.join('；'))}</p></div>`
  :`<h3>对客话术与红线边界</h3><p>按排障引导分步执行标准话术，如涉及红线操作必须严格按规范确认。</p>`
 const syncBlockList=list=>{
  if(!Array.isArray(list)||!list.length)return [
   freshPage(emgHtml,'适用现象与应急提示',a.ref||'排障引导模板'),
   freshPage(stepsHtml,'分步排查说明',a.ref||'排障引导模板'),
   freshPage(boundaryHtml,'对客话术与红线边界',a.ref||'排障引导模板')
  ]
  const map={'适用现象与应急提示':emgHtml,'分步排查说明':stepsHtml,'对客话术与红线边界':boundaryHtml}
  let matchedAny=false
  const next=list.map(b=>{
   if(map[b.label]){matchedAny=true;return {...b,html:map[b.label]}}
   return b
  })
  return matchedAny?next:list
 }
 a.blocks=syncBlockList(a.blocks)
 if(syncPages&&Array.isArray(pages)){
  pages=syncBlockList(pages)
 }
 return a
}
function renderTroubleshootEditorPanelHtml(a,ro=false){
 const ts=a.troubleshoot||{
  emergencyText:a.answer||'30秒应急处理：指导用户开启App蓝牙权限与位置服务，靠近车门解封。',
  tempNotice:null,
  q1:{label:'手机系统',options:[{id:'ios',label:'iPhone'},{id:'mi',label:'小米'}]},
  q2:null,
  steps:[]
 }
 if(!a.troubleshoot)a.troubleshoot=ts

 if(view.tsEdPreviewMode){
  return `<div class="ts-editor-panel panel" style="border:2px solid #2563eb;background:#eff6ff;padding:16px;border-radius:10px;margin-bottom:16px">
   <div class="between wrap" style="gap:8px;margin-bottom:12px;padding-bottom:8px;border-bottom:1px solid #bfdbfe">
    <b style="font-size:14px;color:#1e40af">👁️ 客服视角实时预览（只读试跑模式）</b>
    <button type="button" class="btn primary slim" data-a="tsEdTogglePreview">↩️ 返回编辑模式</button>
   </div>
   ${renderTroubleshootPanelHtml(a,'ed_preview:'+(a.id||'draft'),{queryText:a.title||''})}
  </div>`
 }

 const parseAreaOpen=!!view.tsEdParseOpen
 const q1Opts=ts.q1?.options||[]
 const q2Opts=ts.q2?.options||[]
 const qCount=ts.q1?(ts.q2?2:1):0
 const activeFacet=getTsEdActiveFacet(ts)
 const allSteps=Array.isArray(ts.steps)?ts.steps:[]

 allSteps.forEach(s=>{
  if(s.altAction==='jump'){
   const others=allSteps.filter(o=>o.id!==s.id)
   if(others.length&&(!s.altTarget||!others.some(o=>o.id===s.altTarget))){
    s.altTarget=others[0].id
   }
  }
 })

 const visibleSteps=(typeof getTsMatchedSteps==='function')?getTsMatchedSteps(ts,activeFacet.q1,activeFacet.q2):allSteps
 const q1CurLabel=q1Opts.find(o=>o.id===activeFacet.q1)?.label||''
 const q2CurLabel=q2Opts.find(o=>o.id===activeFacet.q2)?.label||''
 const curComboLabel=[q1CurLabel,q2CurLabel].filter(Boolean).join(' × ')||
 '全场景（0 问线性）'

 if(!view.tsEdActiveStepId||!visibleSteps.some(s=>s.id===view.tsEdActiveStepId)){
  const firstThis=visibleSteps.find(s=>(s.scope||'all')==='this')
  view.tsEdActiveStepId=(firstThis||visibleSteps[0])?.id||null
 }
 const cntThis=visibleSteps.filter(s=>(s.scope||'all')==='this').length
 const cntQ2=visibleSteps.filter(s=>(s.scope||'all')==='all_q1').length
 const cntAll=visibleSteps.filter(s=>(s.scope||'all')==='all').length
 const breakdownParts=[]
 if(cntThis)breakdownParts.push(`${cntThis} 步专属`)
 if(cntQ2)breakdownParts.push(`${cntQ2} 步同现象`)
 if(cntAll)breakdownParts.push(`${cntAll} 步通用`)
 const breakdownStr=breakdownParts.length?`含 ${breakdownParts.join(' · ')}`:`本篇共 ${allSteps.length} 步`
 const q1ShortLabel=String(ts.q1?.label||'问1').replace(/(系统|类型)$/,'')||String(ts.q1?.label||'问1')

 return `<div class="ts-editor-panel panel" style="border:1px solid #3b82f6;background:#f0f7ff;padding:16px;border-radius:10px;margin-bottom:16px">
  <div class="between wrap" style="gap:8px;margin-bottom:12px;border-bottom:1px solid #bfdbfe;padding-bottom:8px">
   <div>
    <b style="font-size:15px;color:#1e40af;display:block">🛠️ 排障引导编排区</b>
    <small style="color:#3b82f6;font-size:11.5px">排障引导模式：步骤即正文，保存/提审时自动同步检索文本，无需另写传统正文</small>
   </div>
   ${ro?'':`<div class="row wrap" style="gap:6px">
    <button type="button" class="btn outline slim" data-a="tsEdParseOld">${parseAreaOpen?'收起拆解':'⚡ 粘贴老文档拆解'}</button>
    <button type="button" class="btn primary slim" data-a="tsEdTogglePreview">👁 客服视角预览</button>
   </div>`}
  </div>

  ${parseAreaOpen&&!ro?`<div class="ts-ed-parse-box" style="background:#ffffff;border:1px solid #93c5fd;border-radius:8px;padding:12px;margin-bottom:12px">
   <b style="font-size:12.5px;color:#1d4ed8">粘贴老文档一键智能拆解排障步骤：</b>
   <textarea id="tsParseInput" rows="4" style="width:100%;margin-top:6px;padding:8px;font-size:12px;border:1px solid #cbd5e1;border-radius:6px" placeholder="粘贴存量老文档正文，系统将按行自动识别「应急：」以及包含「严禁/必须/红线/步骤」的句子生成草稿步骤…"></textarea>
   <div class="row wrap" style="gap:6px;margin-top:6px;justify-content:flex-end">
    <button type="button" class="btn primary slim" data-a="tsEdDoParse">开始智能拆解</button>
   </div>
  </div>`:''}

  <div class="field" style="margin:0 0 12px">
   <b style="font-size:12.5px;color:#1e3a8a">30 秒应急救场提示文案 *</b>
   <input type="text" data-ts-ed-field="emergencyText" value="${esc(ts.emergencyText||'')}" placeholder="例如：30秒应急救场：确认 App 保持后台运行，蓝牙与定位权限已开启…" ${ro?'disabled':''} style="width:100%;padding:6px 10px;border:1px solid #93c5fd;border-radius:6px;margin-top:4px">
  </div>

  <div class="ts-ed-facets-section" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:12px">
   <div class="between wrap" style="gap:8px;margin-bottom:8px">
    <div class="row wrap" style="gap:8px;align-items:center">
     <b style="font-size:13px;color:#0f172a">🎯 分流提问（点选即切换当前编辑的场景）</b>
     <span style="font-size:12px;color:#64748b">提问结构：</span>
     <div class="ts-ed-qseg">
      <button type="button" class="btn ${qCount===0?'primary':'outline'} slim" data-a="tsEdSetQCount" data-v="0">0 问纯清单</button>
      <button type="button" class="btn ${qCount===1?'primary':'outline'} slim" data-a="tsEdSetQCount" data-v="1">1 问分流</button>
      <button type="button" class="btn ${qCount===2?'primary':'outline'} slim" data-a="tsEdSetQCount" data-v="2">2 问分流</button>
     </div>
    </div>
   </div>

   ${qCount===0?`<small class="muted" style="display:block;font-size:12px">当前为 0 问线性排查模式，所有步骤按顺序统一展示。如需按车型/手机/故障现象分流，可点击上方切换为 1 问或 2 问。</small>`:''}

   ${ts.q1?`<div class="ts-ed-qrow" style="background:#f8fafc;padding:8px 10px;border-radius:6px;margin-bottom:${ts.q2?'8px':'0'}">
    <div class="row wrap" style="gap:8px;align-items:center">
     <b style="font-size:12.5px;color:#334155">问 1：</b>
     <input type="text" data-ts-ed-field="q1Label" value="${esc(ts.q1.label||'')}" placeholder="如：手机系统" ${ro?'disabled':''} style="width:110px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:12px">
     <span style="font-size:12px;color:#475569">选项:</span>
     ${q1Opts.map(o=>`<button type="button" class="ts-chip ${activeFacet.q1===o.id?'is-active':''}" data-a="tsEdSelFacet" data-ts-facet="q1" data-ts-val="${esc(o.id)}" style="font-size:11.5px;padding:3px 9px;cursor:pointer">${esc(o.label)}${ro?'':`<span class="ts-chip-del" data-a="tsEdDelOption" data-ts-facet="q1" data-ts-optid="${esc(o.id)}" title="删除选项" aria-label="删除选项">×</span>`}</button>`).join('')}
     ${ro?'':`<button type="button" class="btn link blueText slim" data-a="tsEdAddOption" data-ts-facet="q1" style="font-size:12px">+ 加选项</button>`}
    </div>
   </div>`:''}

   ${ts.q2?`<div class="ts-ed-qrow" style="background:#f8fafc;padding:8px 10px;border-radius:6px">
    <div class="row wrap" style="gap:8px;align-items:center">
     <b style="font-size:12.5px;color:#334155">问 2：</b>
     <input type="text" data-ts-ed-field="q2Label" value="${esc(ts.q2.label||'')}" placeholder="如：核心现象" ${ro?'disabled':''} style="width:110px;padding:3px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:12px">
     <span style="font-size:12px;color:#475569">选项:</span>
     ${q2Opts.map(o=>`<button type="button" class="ts-chip ${activeFacet.q2===o.id?'is-active':''}" data-a="tsEdSelFacet" data-ts-facet="q2" data-ts-val="${esc(o.id)}" style="font-size:11.5px;padding:3px 9px;cursor:pointer">${esc(o.label)}${ro?'':`<span class="ts-chip-del" data-a="tsEdDelOption" data-ts-facet="q2" data-ts-optid="${esc(o.id)}" title="删除选项" aria-label="删除选项">×</span>`}</button>`).join('')}
     ${ro?'':`<button type="button" class="btn link blueText slim" data-a="tsEdAddOption" data-ts-facet="q2" style="font-size:12px">+ 加现象</button>`}
    </div>
   </div>`:''}

   <div class="ts-ed-facet-summary" style="text-align:right;margin-top:6px;font-size:11.5px;color:#64748b">已选「<b>${esc(curComboLabel)}</b>」：命中 <b>${visibleSteps.length}</b> 步（${esc(breakdownStr)}）</div>
  </div>

  <div class="ts-ed-steps-section" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:12px">
   <div class="between wrap" style="gap:8px;margin-bottom:10px">
    <b style="font-size:13px;color:#0f172a">🪜 当前场景排查步骤 (${visibleSteps.length} 步 · 共 ${allSteps.length} 个节点)</b>
    ${ro?'':`<button type="button" class="btn primary slim" data-a="tsEdAddStep">+ 新增排查步骤</button>`}
   </div>

   ${allSteps.length===0?`<div class="ts-empty-starter" style="padding:16px;background:#f8fafc;border:1px dashed #93c5fd;border-radius:10px">
    <b style="font-size:14px;color:#1e40af;display:block;margin-bottom:4px">✨ 新建排障引导，请选择快速起步方式</b>
    <p style="font-size:12px;color:#64748b;margin:0">选一个最贴近当前场景的起步方式，1 秒生成排障骨架</p>
    <div class="ts-starter-grid">
     <button type="button" class="ts-starter-card" data-a="tsEdParseOld"><b>✨ 粘贴老文档拆解</b><small>粘贴存量图文或长文本，自动抽取应急提示与排查步骤</small></button>
     <button type="button" class="ts-starter-card is-primary" data-a="tsEdInitPreset" data-v="0"><b>📋 0 问 3 步极简清单</b><small>不分场景，直接生成 3 个线性标准排查节点</small></button>
     <button type="button" class="ts-starter-card is-primary" data-a="tsEdInitPreset" data-v="2"><b>🔀 2 问场景分流起步</b><small>预置「手机系统 × 核心现象」分流骨架、跳步与红线</small></button>
    </div>
   </div>`:(!visibleSteps.length?`<div style="padding:16px;text-align:center;background:#f8fafc;border:1px dashed #cbd5e1;border-radius:8px;font-size:12.5px;color:#64748b">
    <p style="margin:0 0 8px">当前场景「${esc(curComboLabel)}」暂未命中任何排查步骤。</p>
    ${ro?'':`<div class="row wrap" style="justify-content:center;gap:8px"><button type="button" class="btn primary slim" data-a="tsEdAddStep">+ 为当前场景新增步骤</button><button type="button" class="btn outline slim" data-a="tsEdFixCoverage">一键补充全场景通用步</button></div>`}
   </div>`:`<div class="column" style="gap:10px">
    ${visibleSteps.map((s,idx)=>{
     const isExpanded=s.id===view.tsEdActiveStepId
     const sc=s.scope||'all'
     const scopeBadge=typeof tsScopeBadgeText==='function'?tsScopeBadgeText(ts,s):(sc==='all'?'全场景通用':sc==='all_q1'?'同步全部问1':'仅当前组合独有')

     if(!isExpanded){
      return `<div class="ts-ed-step-bar ts-ed-step-item" style="border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;background:#ffffff;display:flex;align-items:center;justify-content:space-between;gap:8px;cursor:pointer" data-a="tsEdFocusStep" data-ts-step="${esc(s.id)}">
       <div class="row wrap" style="gap:6px;align-items:center">
        <b style="font-size:13px;color:#1e3a8a">步骤 ${idx+1} · ${esc(s.title||'未命名步骤')}</b>
        ${tag(scopeBadge,'blue')}
        ${(s.media||[]).some(m=>m.preset||m.kind==='image')?tag('含图卡','teal'):''}
        ${(s.media||[]).some(m=>m.kind==='video'||m.kind==='demo_video')?tag('含视频','purple'):''}
        ${s.altAction==='jump'?tag('含跳步','orange'):''}
        ${s.redline?tag('含红线','red'):''}
       </div>
       <div class="row" style="gap:4px">
        ${ro?'':`
         <button type="button" class="btn outline slim" data-a="tsEdMoveStep" data-ts-step="${esc(s.id)}" data-v="up" ${idx===0?'disabled':''}>↑</button>
         <button type="button" class="btn outline slim" data-a="tsEdMoveStep" data-ts-step="${esc(s.id)}" data-v="down" ${idx===(visibleSteps.length-1)?'disabled':''}>↓</button>
         <button type="button" class="btn link blueText slim" data-a="tsEdFocusStep" data-ts-step="${esc(s.id)}">编辑 ✎</button>
        `}
       </div>
      </div>`
     }

     return `<div class="ts-ed-step-card is-active ts-ed-step-item" style="border:2px solid #3b82f6;border-radius:8px;padding:14px;background:#ffffff;box-shadow:0 2px 6px rgba(59,130,246,0.1)">
      <div class="between wrap" style="gap:6px;margin-bottom:12px;background:#f0f7ff;padding:8px 12px;border-radius:6px">
       <div class="row wrap" style="gap:6px;align-items:center">
        <b style="font-size:13.5px;color:#1e40af">📌 步骤 ${idx+1}（当前聚焦）</b>
        ${tag(scopeBadge,'blue')}
       </div>
       ${ro?'':`
        <div class="row" style="gap:4px">
         <button type="button" class="btn outline slim" data-a="tsEdMoveStep" data-ts-step="${esc(s.id)}" data-v="up" ${idx===0?'disabled':''}>↑ 上移</button>
         <button type="button" class="btn outline slim" data-a="tsEdMoveStep" data-ts-step="${esc(s.id)}" data-v="down" ${idx===(visibleSteps.length-1)?'disabled':''}>↓ 下移</button>
         <button type="button" class="btn danger slim" data-a="tsEdDelStep" data-ts-step="${esc(s.id)}">× 删除步骤</button>
        </div>
       `}
      </div>

      <div class="column" style="gap:12px">
       <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:10px 12px">
        <b style="font-size:12.5px;color:#0f172a;display:block;margin-bottom:8px">1️⃣ 说什么（对客话术与原理）</b>
        <div class="column" style="gap:8px">
         <div>
          <small class="muted">步骤标题 *</small>
          <input type="text" data-ts-ed-field="title" data-ts-step="${esc(s.id)}" value="${esc(s.title||'')}" ${ro?'disabled':''} style="width:100%;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;margin-top:2px;font-size:12.5px">
         </div>
         <div>
          <small class="muted">对客口播话术 *</small>
          <textarea rows="2" data-ts-ed-field="script" data-ts-step="${esc(s.id)}" ${ro?'disabled':''} style="width:100%;padding:6px 8px;border:1px solid #cbd5e1;border-radius:4px;margin-top:2px;font-size:12.5px">${esc(s.script||'')}</textarea>
         </div>
         <div>
          <small class="muted">底层原理 (why) (选填)</small>
          <input type="text" data-ts-ed-field="why" data-ts-step="${esc(s.id)}" value="${esc(s.why||'')}" ${ro?'disabled':''} placeholder="例如：蓝牙钥匙依赖低功耗蓝牙广播" style="width:100%;padding:5px 8px;border:1px solid #cbd5e1;border-radius:4px;margin-top:2px;font-size:12px">
         </div>
        </div>
       </div>

       <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:10px 12px">
        <b style="font-size:12.5px;color:#0f172a;display:block;margin-bottom:8px">2️⃣ 给客户看什么（图片 / 视频）</b>
        ${(s.media||[]).length?`<div class="row wrap" style="gap:6px;margin-bottom:8px">
         ${(s.media||[]).map((m,mIdx)=>`<span class="ts-chip" style="font-size:11.5px;background:#e2e8f0;padding:3px 8px">${m.preset?'内置:'+esc(m.preset):m.kind==='image'?'图片':m.kind==='video'?'视频':'演示'} ${esc(m.title||'')}${ro?'':`<button type="button" class="ts-chip-del-dark" data-a="tsEdDelMedia" data-ts-step="${esc(s.id)}" data-ts-midx="${mIdx}" title="移除" aria-label="移除" style="margin-left:4px">×</button>`}</span>`).join('')}
        </div>`:''}
        ${ro?'':`<div class="row wrap" style="gap:8px">
         <button type="button" class="btn outline slim" data-a="tsEdOpenAddPhotoModal" data-ts-step="${esc(s.id)}">🖼️ 添加图片</button>
         <button type="button" class="btn outline slim" data-a="tsEdOpenAddVideoModal" data-ts-step="${esc(s.id)}">🎬 添加视频</button>
         <input type="file" accept="image/*" data-ts-upload-photo="1" data-ts-step="${esc(s.id)}" style="display:none">
         <input type="file" accept="video/mp4,video/webm" data-ts-upload-video="1" data-ts-step="${esc(s.id)}" style="display:none">
        </div>`}
       </div>

       <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:10px 12px">
        <b style="font-size:12.5px;color:#0f172a;display:block;margin-bottom:8px">3️⃣ 规则与分支</b>
        <div class="row wrap" style="gap:10px;align-items:center">
         <div class="row" style="gap:4px;align-items:center">
          <small class="muted">适用范围</small>
          <select data-ts-ed-field="scope" data-ts-step="${esc(s.id)}" ${ro?'disabled':''} style="padding:4px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:12px">
           <option value="all" ${sc==='all'?'selected':''}>全场景通用</option>
           <option value="all_q1" ${sc==='all_q1'?'selected':''}>${esc(q2CurLabel?`同步全部${q1ShortLabel} · ${q2CurLabel}`:`同步全部${q1ShortLabel}`)}</option>
           <option value="this" ${sc==='this'?'selected':''}>仅当前组合独有</option>
          </select>
         </div>

         <div class="row" style="gap:4px;align-items:center">
          <small class="muted">异常/否时</small>
          <select data-ts-ed-field="altAction" data-ts-step="${esc(s.id)}" ${ro?'disabled':''} style="padding:4px 8px;border:1px solid #cbd5e1;border-radius:4px;font-size:12px">
           <option value="none" ${s.altAction!=='jump'?'selected':''}>默认标记异常</option>
           <option value="jump" ${s.altAction==='jump'?'selected':''}>跳至某步</option>
          </select>
         </div>

         ${s.altAction==='jump'?`
          <input type="text" data-ts-ed-field="altLabel" data-ts-step="${esc(s.id)}" value="${esc(s.altLabel||'')}" placeholder="跳步文案（如：没带卡片）" ${ro?'disabled':''} style="width:130px;padding:4px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:12px">
          <select data-ts-ed-field="altTarget" data-ts-step="${esc(s.id)}" ${ro?'disabled':''} style="padding:4px 6px;border:1px solid #cbd5e1;border-radius:4px;font-size:12px">
           ${allSteps.filter(other=>other.id!==s.id).map(other=>`<option value="${esc(other.id)}" ${s.altTarget===other.id?'selected':''}>${esc(other.title||'未命名步骤')}</option>`).join('')}
          </select>
         `:''}

         <label class="row" style="gap:4px;cursor:pointer;font-size:12px;color:#991b1b;margin-left:auto">
          <input type="checkbox" data-ts-ed-field="redline" data-ts-step="${esc(s.id)}" ${s.redline?'checked':''} ${ro?'disabled':''}>
          <b>高危红线</b>
         </label>
        </div>

        ${s.redline?`<div style="margin-top:8px;background:#fef2f2;border:1px solid #fca5a5;padding:8px 10px;border-radius:6px">
         <small class="muted" style="color:#991b1b">强制红线确认文案 *</small>
         <input type="text" data-ts-ed-field="redlineText" data-ts-step="${esc(s.id)}" value="${esc(s.redlineText||'')}" placeholder="例如：删除旧配对属高敏重置，必须先向客户确认无实体卡" ${ro?'disabled':''} style="width:100%;margin-top:2px;padding:4px 8px;border:1px solid #fca5a5;border-radius:4px;font-size:12px">
        </div>`:''}
       </div>
      </div>
     </div>`
    }).join('')}
   </div>`)}
  </div>
 </div>`
}

function preflight(){
 const dirCheckFolder=$('#editor [name=folder]')?.value||view.data?.folder||''
 if(dirCheckFolder&&!canEditDir(dirCheckFolder,whoAmI())){toast('仅目录编写与维护岗位范围内的角色可提交该目录审核');return false}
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
 const tsCovWarn=warns.find(w=>w.id==='W_TS_COV')
 const tsCovHtml=tsCovWarn?`<div class="warn pf-guard-card">
  <div class="between wrap" style="gap:8px">
   <div><b>🛠️ 排障分流覆盖缺口提醒</b><p style="margin:3px 0 0;font-size:12.5px">${esc(tsCovWarn.message)}</p></div>
   <button type="button" class="outline slim" data-a="tsEdFixCoverage">一键补齐通用排查步</button>
  </div>
 </div>`:''

 openModal(canMinorFast?'确认发布（轻量修订免审） · v'+nextVer(old,'minor'):'提交审核 · v'+a.v,`
  <div class="summary" style="margin-top:0"><b>${esc(a.title)}</b><div class="row wrap" style="gap:6px;margin-top:6px">${scopeTag(a)}${tag(tpl.name,tpl.color)}${tag(a.folder?folderShort(a.folder):'待选目录','blue')}${tag((a.cars||['全车系']).join('/'),'blue')}</div><small class="muted" style="display:block;margin-top:5px">目录负责人：${esc(dirR.owner)} · 流程：${esc(canMinorFast?'轻量修订直通发布（并通知目录负责人）':flow.name)}</small></div>
  ${inlineFixHtml}
  ${sensWarnHtml}
  ${timeWarnHtml}
  ${carDetectHtml}
  ${tsCovHtml}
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
 try{if(await save()||memoryOnly)return true}finally{savingReview=false;shell.inert=overlay.inert=false}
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
 if(isRefRequired(a)&&!effectiveDocRef(a))return '请填写依据来源'
 if($('.modal [name=pfConfirmLongTerm]')&&!a.end&&!pfLong)return '请设置失效时间，或勾选「确认长期有效」'
 return ''
}
async function pfSaveDocAndBack(){
 if(!isOwner()){toast('仅内容管理岗位可保存知识草稿');return false}
 if(!pfStudyDocReturnCtx)return back()
 const ctxInfo={...pfStudyDocReturnCtx}
 if(!pfDraft){pfStudyDocReturnCtx=null;nav('projectForm',{},true);return true}
 const d=getDraft()
 const beforeIds=new Set(db.review.map(r=>r.id))
 const beforeId=d?.id
 let savedId=(beforeId&&byId(beforeId))?+beforeId:null
 if(!savedId||d?.hasUserModified||dirty){
  window.finishedEdit=false
  await saveDraft(false)
  if(!window.finishedEdit){toast('草稿尚未保存成功，请检查内容后再返回项目');return false}
  const newRec=db.review.find(r=>!beforeIds.has(r.id))||(beforeId?byId(beforeId):null)
  savedId=newRec?+newRec.id:null
 }
 if(savedId&&Number.isInteger(ctxInfo.mi)&&ctxInfo.mi>=0){
  const node=pfDraft?.modules?.[ctxInfo.mi]?.nodes?.[ctxInfo.ni]
  if(node&&node.k==='learn'){node.docIds=[...new Set([...(node.docIds||[]).map(Number),savedId])];node._docsTouched=true;pfDraft.modDirty=true}
 }
 pfStudyDocReturnCtx=null
 dirty=false;pfDraft._dirty=false
 nav('projectForm',{},true)
 toast(savedId?'已保存知识草稿并自动勾选到学习项目资料节点':'已返回学习项目表单')
 return true
}
function pfCancelStudyDocReturn(){
 pfStudyDocReturnCtx=null
 dirty=false
 if(typeof pfDraft!=='undefined'&&pfDraft)pfDraft._dirty=false
 nav('projectForm',{},true)
 return true
}

async function saveDraft(submit=false){
 if(savingReview)return
 const dirCheckFolder=$('#editor [name=folder]')?.value||view.data?.folder||''
 if(dirCheckFolder&&!canEditDir(dirCheckFolder,whoAmI())){toast('仅目录编写与维护岗位范围内的角色可保存该目录知识');return false}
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
  a.submittedByPerson=db.person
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
 if(a.topicId){const tp=(db.topicsPool||[]).find(t=>t.id===a.topicId);if(tp&&!tp.projectId){tp.flow='已采纳';tp.sourceDocId=a.id}}
 clearEdAutoDraft();delete view.edAutoDraft
 releaseMyEditLock(a.id)
 window.finishedEdit=true
 closeModal()
 dirty=false;nav(submit?'review':'manage',{tab:a.status},true);toast(submit?'已进入分级审核队列':'草稿已保存')
}
async function publishMinorFast(){
 if(savingReview)return
 const dirCheckFolder=$('#editor [name=folder]')?.value||view.data?.folder||''
 if(dirCheckFolder&&!canEditDir(dirCheckFolder,whoAmI())){toast('仅目录编写与维护岗位范围内的角色可发布该目录修订');return false}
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
 if(typeof emitChangeEvent==='function')emitChangeEvent({action:'doc.publish.minor',objectType:'doc',objectId:published.id,level:'minor',summary:'轻量修订免审直发：'+published.title+' v'+nextV,payload:{title:published.title,folder:published.folder,v:nextV}})
 if(!await persistReview(rollback))return
 clearEdAutoDraft();delete view.edAutoDraft
 releaseMyEditLock(old.id)
 window.finishedEdit=true
 closeModal()
 dirty=false;nav('manage',{tab:'已发布'},true);toast('轻量修订已直接发布（v'+nextV+'），已通知目录负责人 '+dirR.owner)
}

function previewArticle(a,withAuditAnnotate=false){
 const resolved=typeof resolvedDocBlocks==='function'?resolvedDocBlocks(a):(a.blocks||[])
 const blocksHtml=resolved.map((b,bi)=>{
  let bodyHtml=stripEditorMeta(b.html)
  if(isRedlineHeading(b.label)&&!/data-type="feishu-callout"/i.test(bodyHtml))bodyHtml=`<div data-type="feishu-callout" data-theme="danger" data-icon="⚠️" class="fc-callout">${bodyHtml}</div>`
  else if(isSayHeading(b.label)&&!/data-type="feishu-callout"/i.test(bodyHtml))bodyHtml=`<div data-type="feishu-callout" data-theme="speech" data-icon="💬" class="fc-callout">${bodyHtml}</div>`
  const proofImg=a.contentMode==='import'&&b.proof?`<div class="imp-pv-img"><img src="${esc(b.proof)}" alt="导入页面原图"></div>`:''
  const bodyPart=proofImg?`${proofImg}${typeof importTextFold==='function'?importTextFold(bodyHtml):''}`:`<div class="rtext">${bodyHtml}</div>`
  return `<div class="rblock audit-para-block">${row('<strong>'+esc(b.label||'正文')+'</strong>',rulesOf(b).length?tag(ruleName(b),'purple'):'',withAuditAnnotate?`<button type="button" class="link blueText" style="font-size:11.5px" data-a="addAuditComment" data-v="${esc(a.id+':'+bi)}">💬 加批注</button>`:'')}${bodyPart}</div>${withAuditAnnotate?`<div class="audit-inline-cm-slot" id="auditCmSlot-${bi}"></div>`:''}`
 }).join('')
 const richSection=blocksHtml?`<div class="rread"><h3>正文审核 · 含受限内容</h3>${blocksHtml}</div>`:richRead(a,'review')
 const commentsHtml=(a.reviewComments||[]).length?`<div class="subcard spacing"><b>💬 段落批注 (${a.reviewComments.length})</b>${a.reviewComments.map(c=>`<div style="margin-top:6px;padding:6px 8px;border-radius:7px;background:#fffaf2;border:1px solid #ffe4b5;font-size:12px"><div class="between"><b>${esc(c.sectionLabel||'正文')} · ${esc(c.author)}</b>${tag(c.status==='resolved'?'已解决':'待处理',c.status==='resolved'?'teal':'orange')}</div><p style="margin:3px 0 0">${esc(c.body)}</p>${c.reply?`<p style="margin:3px 0 0;color:#0a7c66">作者回复：${esc(c.reply)}</p>`:''}</div>`).join('')}</div>`:''
 const effLine=(a.start?('生效 '+a.start+' ~ '):'')+(a.end?'有效至 '+a.end:'长期有效')
 const impLine=a.importInfo?(a.importInfo.kind==='feishu'?'🔗 引用飞书：'+a.importInfo.name:'📄 导入文件：'+a.importInfo.name):''
 const tsPreviewHtml=typeof isTroubleshootDoc==='function'&&isTroubleshootDoc(a)?renderTroubleshootPanelHtml(a,'audit:'+(a.id||'draft'),{readOnly:true}):''
 return `<div class="sample"><h2>${esc(a.title)}</h2>${row(scopeTag(a),tag(tplOf(a).name,tplOf(a).color),tag(folderName(a.folder),'blue'),tag(a.type),tag((a.cars||[a.m]).join('/'),'blue'),tag(effLine))}${impLine?`<p class="muted" style="font-size:12.5px">${esc(impLine)}</p>`:''}${a.answer?.trim()?`<div class="doc-summary-card"><div class="doc-summary-hd"><span>💡</span><b>核心结论 / 摘要</b></div><p class="pre">${esc(a.answer.trim())}</p></div>`:''}${tsPreviewHtml}${richSection}${commentsHtml}<p>可见与适用岗位 · ${esc(posSummary(a))}</p><p>应用场景 · ${esc(scenesLabelText(a))}　|　权威度 · ${esc(authorityMeta(a).label)}</p><p>依据来源 · ${esc(a.ref)}</p><p>相似问法 · ${esc(a.tags)}</p><p>变更摘要 · ${esc(a.note||'首版')}</p></div>`
}

function isSelfReviewer(a){
 if(!a||!a.submittedBy)return false
 return a.submittedBy===whoAmI()&&(a.submittedByPerson==null||a.submittedByPerson===db.person)
}

function audit(id){
 const a0=byId(id)
 if(a0&&!canReviewDir(a0.folder,whoAmI())){toast('当前角色不在该目录审核规则范围内（仅限指定审核角色/目录负责人）');return false}
 if(!canDraft(a0)||a0.status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),old=doc(id)
 const autoLevel=a.changeLevel||inferChangeLevel(old,a)
 const majorVer=old?(a.v&&a.v!==old.v&&!a.baseVer?a.v:nextVer(old,'major')):'1.0'
 const minorVer=old?nextVer(old,'minor'):'1.0'
 const dirR=dirRuleOf(a.folder),flow=approvalFlowFor(a),curStep=Math.min(flow.steps.length-1,a.approvalStep||1)
 const isFinalStep=curStep>=flow.steps.length-1
 const submitter=a.submittedByName||((roles[a.authorRole||whoAmI()]?.[0]||'')+'（内容负责人）')
 const curReviewerName=(roles[whoAmI()]?.[0]||'')+'（'+(people[db.person]?.[0]||'审核专员')+'）'
 const isSelfBlocked=isSelfReviewer(a)
 const flowBar=`<div class="subcard spacing">
  <div class="between wrap" style="gap:6px"><b>${esc(flow.name)}</b><div class="row" style="gap:6px">${tag('目录负责人：'+dirR.owner+(dirR.inherited?'（继承一级）':''),'blue')}${tag('审核分组：'+dirR.reviewGroup,'purple')}</div></div>
  <div class="flow-stepper">${flow.steps.map((s,idx)=>`<div class="flow-step ${idx<curStep?'is-done':idx===curStep?'is-cur':''}"><em>${idx<curStep?'✓':idx+1}</em><div><b>${esc(s.label)}</b><small>${esc(s.roleHint)}</small></div></div>`).join('')}</div>
  <div class="between wrap" style="gap:8px;margin-top:8px">
   <div class="row wrap" style="gap:10px"><small class="muted">提交人：<b>${esc(submitter)}</b></small><small class="muted">当前审核人：<b>${esc(curReviewerName)}</b></small></div>
   ${isFinalStep?tag('已到终审发布节点','teal'):tag(`当前第 ${curStep+1} / ${flow.steps.length} 审批节点 · 待流转`,'blue')}
  </div>
  ${isSelfBlocked?`<div id="auditSelfBlockWarn" class="dangerbox" style="margin:8px 0 0"><div class="between wrap" style="gap:8px"><div><b>🚫 禁止自己审核自己</b><p style="margin:3px 0 0;font-size:12.5px">规则校验：本稿件由当前登录账号提交，不能由本人审批发布。请切换为审核分组其他成员或目录审核人后再操作。</p></div>${btn('switchReviewerIdentity','切换为目录审核人身份','user-round','outline slim',id)}</div></div>`:''}
 </div>`
 const aiSumBox=`<div class="ai-inline-note audit-ai-note" style="margin:8px 0;display:flex;width:100%"><span style="flex:none;display:inline-flex">${ic('sparkles',14)}</span><div style="flex:1;min-width:0"><b style="display:block">AI 变更摘要（可微调）：</b><input id="auditAiNote" type="text" value="${esc(a.note||generateAiChangeSummary(old,a))}" style="display:block;margin-top:4px;width:100%;box-sizing:border-box;font-size:12.5px;padding:5px 8px"></div></div>`
 const curAclV=aclValueOf(a),curSc=scenesOf(a),curCars=a.cars?.length?a.cars:['全车系']
 const quickFixHtml=`<details class="subcard spacing audit-quickfix"><summary><b>🛠️ 审核人快捷修正属性（无需退回，发布时直接生效）</b></summary>
  <div class="aq-grid">
   <label class="field" style="margin:0"><span>归属目录</span><select name="aqFolder">${folderOptions(a.folder)}</select></label>
   <label class="field" style="margin:0"><span>谁能看</span><select name="aqAclTier">${ACL_TIERS.map(t=>`<option value="${t.v}" ${t.v===curAclV?'selected':''}>${esc(t.label)}</option>`).join('')}</select></label>
   <label class="field" style="margin:0"><span>生效时间</span><input type="date" name="aqStart" value="${esc(a.start||'')}"></label>
   <label class="field" style="margin:0"><span>失效时间</span><input type="date" name="aqEnd" value="${esc(a.end||'')}"></label>
  </div>
  <div class="field" style="margin-top:8px"><span>适用车型</span>${cascadePickerHtml('aqCars',CAR_TREE,curCars,'aqCar_','选择适用车型…','aqCar')}</div>
  <div class="field" style="margin-top:8px"><span>应用场景</span><div class="row wrap" style="gap:6px">${KNOWLEDGE_SCENES.map(s=>`<label class="chkchip"><input type="checkbox" name="aqScene" value="${s.id}" ${curSc.includes(s.id)?'checked':''}>${esc(s.label)}</label>`).join('')}</div></div>
 </details>`
 const diffHtml=old?`<details class="subcard spacing" open><summary><b>左右对照高亮比对（旧版 v${esc(old.v)} vs 本次提交）</b></summary>${renderSideBySideDiff(old,a)}</details>`:''
 const levelBox=old?`<div class="subcard spacing"><b>变更影响级别</b><div class="row spacing" style="margin-bottom:4px"><label class="chkchip"><input type="radio" name="changeLevel" value="major" ${autoLevel=='major'?'checked':''}>核心改版（v${esc(old.v)} → v${esc(majorVer)} · 停用旧外卡并触发关联资产复核）</label><label class="chkchip"><input type="radio" name="changeLevel" value="minor" ${autoLevel=='minor'?'checked':''}>轻量修订（v${esc(old.v)} → v${esc(minorVer)} · 兼容旧版，不暂停关联题库/课程/必签）</label></div></div>`:''
 const primaryActionBtn=isFinalStep
  ?btn('publish','通过并发布','check','primary',id)
  :btn('advanceApprovalStep','通过并转下一审批节点','arrow-right','primary',id)
 openModal('审核发布 · KB-'+id,`<h3>${old?'版本变更　v'+old.v+' → v'+(autoLevel=='minor'?minorVer:majorVer):'新增知识 · v1.0'}</h3>${flowBar}${aiSumBox}${quickFixHtml}${levelBox}${blockChanges(old,a)}${diffHtml}<div class="divider"></div>${previewArticle(a,true)}<div class="divider"></div><label class="row spacing"><input id="alsoTrain" type="checkbox">通过后${db.classes.some(c=>c.k==id&&!c.retired)?'复核关联课程并下发复训（保留旧成绩）':'转为场景必修课'}</label><label class="row spacing"><input id="alsoSign" type="checkbox" ${isHQ()&&!isRestricted(a)?'':'disabled'}>通过后立即发起「定向必签通知」触达目标岗位</label><div id="auditCommentDraftBox"></div><div class="modal-foot audit-sticky-foot" style="position:sticky;bottom:0;background:#fff;z-index:10;padding:10px 0 12px;margin:14px 0 0;box-shadow:0 -8px 18px rgba(15,23,42,.08);display:flex;align-items:center;gap:10px">
 <label class="row" style="font-size:12.5px;flex:none;white-space:nowrap;margin:0"><input type="checkbox" id="verified">已人工核对确认</label>
 <textarea name="opinion" rows="1" placeholder="审核意见（退回时必填）" style="flex:1;min-width:120px;padding:7px 10px;font-size:12.5px;border-radius:8px;border:1px solid #dce2ed"></textarea>
 <div class="row" style="flex:none;flex-wrap:nowrap;gap:8px;margin-left:auto">${btn('reject','退回负责人重审','undo-2','outline slim',id)}${primaryActionBtn}</div>
</div>`,true)
 $('.modal')?.classList.add('audit-modal')
}

function openAuditCommentInput(draftId,secIdx){
 const a=byId(draftId)
 if(!a)return
 const b=(a.blocks||[])[secIdx]
 document.querySelectorAll('.audit-inline-cm-slot').forEach(x=>{x.innerHTML=''})
 const box=$(`#auditCmSlot-${secIdx}`)||$('#auditCommentDraftBox')
 if(!box)return
 box.removeAttribute('hidden')
 box.innerHTML=`<div class="subcard audit-inline-cm-card" style="background:#fffaf2;border-color:#ffd79a;margin:6px 0 10px;padding:10px 12px">
  <div class="between"><b style="font-size:12.5px">段落批注 · ${esc(b?.label||'正文')}</b><button type="button" class="link subtle" data-a="closeAuditInlineCm">取消</button></div>
  <input id="auditCmAnchor" type="text" placeholder="摘录要指出的原句（选填）" value="${esc(readPlain(b?.html||'').slice(0,36))}" style="margin-top:6px;width:100%;box-sizing:border-box;font-size:12px;padding:5px 8px">
  <textarea id="auditCmBody" rows="2" placeholder="写明这一段需要修改的问题…" style="margin-top:6px;width:100%;box-sizing:border-box;font-size:12.5px"></textarea>
  <div class="row" style="margin-top:6px;justify-content:flex-end"><button type="button" class="primary slim" data-a="saveAuditComment" data-v="${draftId}:${secIdx}">保存批注</button></div>
 </div>`
 $('#auditCmBody')?.focus({preventScroll:true})
}

async function decide(id,ok){
 const d0=byId(id)
 if(!d0||!canReviewDir(d0.folder,whoAmI())){toast('当前角色不在该目录审核规则范围内，无权审批或驳回');return false}
 if(savingReview||!canDraft(d0)||d0.status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),opinion=$('.modal textarea[name=opinion]')?.value.trim()||$('.modal textarea')?.value.trim()||'',old=doc(id)
 if(ok&&isSelfReviewer(a))return toast('禁止自审：自己提交的知识不能由本人审核，请先切换为其他审核人身份')
 const flow=approvalFlowFor(a),curStep=Math.min(flow.steps.length-1,a.approvalStep||1)
 if(ok&&curStep<flow.steps.length-1)return toast('当前尚未到达终审节点，请点击「通过并转下一审批节点」逐级审批')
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
  const ncars=[...$$('.modal input[name^="aqCar_"]:checked,.modal input[name=aqCar]:checked')].map(x=>x.value)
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
 if(!ok){a.status='已退回';a.reason=opinion;a.approvalStep=0;a.reviewStarted=true;recordNotice('知识已退回负责人 · '+a.title,null,'manage')}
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
  if(a.topicId){const tp=(db.topicsPool||[]).find(t=>t.id===a.topicId);if(tp&&!tp.projectId){tp.flow='已采纳';tp.sourceDocId=a.id}}
  if(a.ticket){const t=db.tickets.find(x=>x.id==a.ticket);if(t){
   const individual=['服务跟进','交付异常'].includes(t.kind)
   t.state=individual?'处理中':'已解决';t.response='已发布《'+a.title+'》v'+nextV+(individual?'，请单独确认客户处理结果。':'');t.related=a.id;recordNotice('反馈 #'+a.ticket+(individual?' 关联知识已发布，待确认个案':' 已解决'),a.id)
   if(typeof syncTicketTaskStatus==='function')syncTicketTaskStatus(a.ticket,individual?'in_progress':'done',t.response)
  }}
  recordNotice('已发布 · '+a.title+' v'+nextV,a.id)
  if(typeof emitChangeEvent==='function'){
   emitChangeEvent({action:isMinor?'doc.publish.minor':'doc.publish.major',objectType:'doc',objectId:published.id,level:isMinor?'minor':'major',summary:(isMinor?'轻量修订发布：':'核心改版发布：')+published.title+' v'+nextV,payload:{title:published.title,folder:published.folder,v:nextV}})
  }
 }
 const link=ok&&$('#alsoTrain')?.checked
 const doSign=ok&&$('#alsoSign')?.checked
 const affected=db.classes.filter(c=>c.k==id&&!c.retired)
 if(ok&&!isMinor&&affected.length)recordNotice('知识已更新，'+affected.length+' 门课程需复核（保留旧成绩）',null,'ticket')
 if(!await persistReview(rollback))return
 closeModal();render(true)
 if(doSign&&link&&canEdit(doc(id))){
  return openModal('发布成功 · 后续任务',row(btn('openSignCreate','发起定向必签','badge-check','primary',id),
   affected.length?btn('renewCourse','复核关联课程','refresh-cw','outline',affected[0].id):btn('buildCourse','新建课程','plus','outline',id))+'<p class="muted">课程可在反馈与工单中复核，必签可由知识详情发起。</p>')
 }
 if(doSign)return openSignCreateModal(+id)
 if(link&&canEdit(doc(id)))return buildCourse(+id,affected[0]?.id)
 toast(ok?(isMinor?'轻量修订已发布（下游题库/课程/外卡保持有效）':'已发布，全端搜索与 AI 即刻生效'):'已退回负责人，需从首节点重审')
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
 openModal('提交反馈 / 搜问盲区 / 合规举报',`<form data-f="feedback">${a?'<div class="summary">关联 《'+esc(a.title)+'》 v'+a.v+'</div>':''}<input type="hidden" name="id" value="${esc(id)}">${field('反馈类型',select('kind',['内容缺失','搜问盲区','内容纠错','合规风险举报','服务跟进','交付异常'],a?kind:kind=='内容纠错'?'搜问盲区':kind))}${field('问题描述 *',area('msg',q,'写明客户问法、遇到场景或合规风险点，避免填写真实客户手机号。',5))}<p class="muted">将直达「反馈与工单」，总部可一键补录 QA、修订原文或转课题池立项。</p><div class="row spacing"><button class="primary">${ic('send')}提交工单</button>${btn('close','取消','','outline')}</div></form>`)
}
function submitTicket(kind,msg,id){
 if(!msg.trim())return toast('请填写问题描述')
 const dueDays=kind==='合规风险举报'?1:kind==='内容纠错'?3:(kind==='搜问盲区'||kind==='内容缺失')?7:5
 const targetDoc=doc(id)
 const dirOwner=targetDoc?.folder&&typeof dirRuleOf==='function'?dirRuleOf(targetDoc.folder)?.owner:''
 const assignee=dirOwner||targetDoc?.owner||'总部运营'
 const assigneeRole=targetDoc&&scopeOf(targetDoc)==='tech'?'tech':targetDoc&&scopeOf(targetDoc)==='support'?'support':'hq'
 const dueAt=typeof addDays==='function'?addDays(today(),dueDays):''
 const nextId=Math.max(0,...db.tickets.map(x=>+x.id||0))+1
 const t={id:nextId,kind,msg:msg.trim(),actor:whoAmI(),pos:myPosName(),region:ctx.area||'全国',hits:1,date:today(),dueAt,assignee,assigneeRole,by:roles[whoAmI()][0],state:'待受理',doc:+id,v:targetDoc?.v}
 db.tickets.unshift(t)
 if(typeof emitChangeEvent==='function'){
  emitChangeEvent({action:'ticket.created',objectType:'ticket',objectId:t.id,level:'major',summary:`[${kind}] ${t.msg.slice(0,40)}`,payload:{title:`工单 #${t.id} · ${kind}`,folder:targetDoc?.folder||'',dueDays,kind,docId:+id||0,assignee,assigneeRole}})
 }
 notify('新增'+kind+' #'+t.id,null,'ticket',assigneeRole&&assigneeRole!=='hq'?{targetRoles:[assigneeRole,'hq']}:{targetRole:'hq'})
 return t
}
function renew30(id){
 const a=doc(id)
 if(!a||!canEdit(a))return toast('无权续期')
 const base=a.end&&a.end>today()?Date.parse(a.end):Date.parse(today())
 a.end=new Date(base+30*864e5).toISOString().slice(0,10)
 if(typeof emitChangeEvent==='function')emitChangeEvent({action:'doc.renew',objectType:'doc',objectId:a.id,level:'info',summary:'知识续期 30 天至 '+a.end,payload:{title:a.title,end:a.end}})
 securityEvent('续期 30 天至 '+a.end,a)
 render(true);toast('已续期 30 天，新失效日：'+a.end)
}
