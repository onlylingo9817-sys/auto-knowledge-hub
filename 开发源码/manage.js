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
 <div class="toolbar-sub"><div class="row"><select aria-label="按模板筛选" data-k="tplFilter"><option value="全部模板" ${(view.tplFilter||'全部模板')=='全部模板'?'selected':''}>全部模板</option>${TEMPLATE_LIST.map(t=>`<option value="${t.id}" ${view.tplFilter==t.id?'selected':''}>${t.badge}</option>`).join('')}</select><select aria-label="按粒度筛选" data-k="gran"><option value="全部粒度" ${gran=='全部粒度'?'selected':''}>全部粒度</option>${Object.entries(GRANULARITIES).map(([k,v])=>`<option value="${k}" ${gran==k?'selected':''}>${v.short}</option>`).join('')}</select>${pick('m',['全部车型',...models],m,'按车型筛选')}${pick('pos',['全部岗位',...ALL_POS_NAMES],pos,'按岗位筛选')}</div><form class="inlineform" data-f="words">${input('q',words,'搜标题 / 正文内容 / 编号')}<button aria-label="筛选">${ic('search')}</button></form></div>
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
 openModal('选择文档模板',`<p class="muted" style="margin-bottom:14px">按内容形态选择模板，将自动预置对应的章节结构。</p><div class="tplgrid">${TEMPLATE_LIST.map(t=>`<button type="button" class="panel tplcard" data-a="createWithTpl" data-v="${t.id}"><div class="between"><i class="tile ${t.color}">${ic(t.icon,20)}</i>${tag(t.badge,t.color)}</div><b>${esc(t.name)}</b><p>${esc(t.desc)}</p><div class="tpl-fields">${t.fields.map(f=>`<span>· ${esc(f.short||f.label)}</span>`).join('')}</div></button>`).join('')}</div>`,true)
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
  tplData:{},reviewCycle:tplDef.reviewCycle,nextReviewAt:calcNextReview(today(),tplDef.reviewCycle),
  regionNotes:{},roleNotes:{},past:[],down:0,recalled:false,recallReason:'',
  ...(old?{...old,tpl:old.tpl||inferTpl(old),tplData:structuredClone(old.tplData||{}),note:'',baseVer:old.v,v:old.v}:{}),...seed
 }
 nav('edit',{id:data.id,data})
}

function similarDocs(title,id){
 const s=norm(title)
 if(!s||s.length<4)return []
 return db.docs.filter(x=>x.id!=id&&canRead(x)&&(norm(x.title).includes(s.slice(0,5))||s.includes(norm(x.title).slice(0,5)))).slice(0,3)
}

function folderOptions(val){
 return catalogTree().map(g=>`<optgroup label="${esc(g.name)}">${g.children.map(c=>`<option value="${esc(c.id)}" ${c.id==val?'selected':''}>${esc(g.name)} / ${esc(c.name)}</option>`).join('')}</optgroup>`).join('')
}

function readinessBar(a){
 const checks=[
  ['标题',!!(a.title||'').trim(),'title'],
  ['二级目录',!!a.folder,'folder'],
  ['适用车型',!!(a.cars?.length),'cars'],
  ['核心结论',!!(a.answer||'').trim(),'answer'],
  ['适用岗位',!!(a.positions?.length),'positions']
 ]
 const issues=complianceScan(a)
 const hasPii=issues.some(x=>x.kind=='pii')
 return `<div class="panel readybar"><div class="between wrap"><div class="row"><b style="font-size:13px">发布就绪检查：</b>${checks.map(([label,ok,k])=>`<button type="button" class="chip ${ok?'okchip':'misschip'}" data-a="focusField" data-v="${k}">${ok?'✓':'○'} ${label}</button>`).join('')}</div>${hasPii?btn('maskPii','🔒 一键脱敏手机号','shield-check','danger slim'):''}</div>${issues.length?`<div class="spacing">${issues.map(i=>`<div class="${i.level=='block'?'dangerbox':'warn'}" style="margin:6px 0;padding:10px 14px">${i.level=='block'?'🚫 阻断项：':'⚠️ 合规提醒：'}${esc(i.msg)}</div>`).join('')}</div>`:''}</div>`
}

function editor(){
 const a=view.data,tpl=tplOf(a)
 const sims=!a.id?similarDocs(a.title,a.id):[]
 const cars=a.cars?.length?a.cars:(a.m&&a.m!='通用'?[a.m]:['全车系'])
 const pos=a.positions?.length?a.positions:['零售顾问']
 const kpsSel=a.kps||[]
 const simQs=a.similarQs?.length?a.similarQs:[]
 const rNotesStr=Object.entries(a.regionNotes||{}).map(([k,v])=>k+'｜'+v).join('\n')
 const issues=complianceScan(a)
 const hasPii=issues.some(x=>x.kind=='pii')

 return `<form id="editor" data-f="editor">
 <div class="pagehead" style="margin-bottom:14px">
  <div>
   <h1>${a.id?'编辑文档 · KB-'+a.id:'新建文档 · '+tpl.badge}</h1>
   <div class="muted">v${esc(a.v)} · 正文按章节编辑并独立控权，草稿不进入一线检索。</div>
  </div>
  ${row(rbutton('import','file-up','导入资料 / CSV','outline'),rbutton('audience','eye','身份预览','outline'),btn('draft','暂存草稿','save','outline'),btn('preflight','预览并提审','send','primary'))}
 </div>

 ${hasPii?`<div class="dangerbox" style="margin:0 0 14px"><div class="between wrap"><span>🚫 检测到疑似明文手机号/敏感信息，请脱敏后再提审。</span>${btn('maskPii','🔒 一键脱敏','shield-check','danger slim')}</div></div>`:''}
 ${sims.length?`<div class="warn" style="margin:0 0 14px">🔍 已有相似文档：${sims.map(x=>btn('edit','修订《'+esc(x.title)+'》(v'+x.v+')','pencil-line','link blueText',x.id)).join(' · ')}</div>`:''}
 ${a.reason?'<div class="warn" style="margin:0 0 14px">退回意见 · '+esc(a.reason)+'</div>':''}
 ${a.ticket?'<div class="summary" style="margin:0 0 14px">关联反馈/盲区 #'+a.ticket+' · '+esc(db.tickets.find(x=>x.id==a.ticket)?.msg)+'</div>':''}

 <div class="kbs-layout">
  <!-- 左侧 72% 主写作画布 -->
  <div class="kbs-main">
   <section class="panel kbs-headcard">
    <div class="kbs-titlebar">
     <input class="kbs-title-input" name="title" value="${esc(a.title)}" placeholder="请输入知识标题或客户真实问法…">
     ${btn('extractAi','提炼摘要','sparkles','light slim')}
    </div>
    <div class="kbs-tagrow">
     <span class="kbs-taglbl">* 适用车型</span>
     <div class="checkgrid" style="margin:0">${CAR_OPTIONS.map(c=>`<label class="chkchip"><input type="checkbox" name="car_${esc(c)}" data-k="editCar" value="${esc(c)}" ${cars.includes(c)?'checked':''}>${esc(c)}</label>`).join('')}</div>
    </div>
    <div class="kbs-tagrow">
     <span class="kbs-taglbl">* 适用岗位</span>
     <div class="checkgrid" style="margin:0">${ALL_POS_NAMES.map(p=>`<label class="chkchip"><input type="checkbox" name="pos_${esc(p)}" ${pos.includes(p)?'checked':''}>${esc(p)}</label>`).join('')}</div>
    </div>
    <div class="kbs-tagrow">
     <span class="kbs-taglbl">关联知识点</span>
     <div class="row" style="gap:6px">${kpsSel.map(kid=>{const k=db.kps.find(x=>x.id==kid);return `<span class="tag purple kp-pill">${esc(kid)}${k?' · '+esc(k.name):''}<button type="button" data-a="removeDocKp" data-v="${esc(kid)}" title="解绑">×</button></span>`}).join('')}${btn('pickDocKpModal','绑定知识点','plus','outline slim')}</div>
    </div>
   </section>

   <!-- 主角：分节富文本正文工作区 -->
   ${richPanel()}

   <!-- 精简底部：仅保留搜索直答摘要与合规红线（2 栏极简） -->
   <section class="panel" style="padding:16px 20px">
    <div class="twocol">
     ${field('核心结论 *',area('answer',a.answer,'用 1~2 句话直接给出结论与前提；也可点上方「提炼摘要」自动生成。',2))}
     ${field('合规红线（选填）',area('redline',a.redline||'','例如：严禁承诺固定实际续航或使用“自动驾驶”表述。',2))}
    </div>
   </section>
  </div>

  <!-- 右侧 28% 极简 3 张卡：目录 / 相似问 / 知识配置 -->
  <div class="kbs-side">
   <!-- 1. 章节锚点目录卡（点击平滑滚动定位） -->
   <section class="panel kbs-card">
    <div class="between"><b>📑 目录</b><div class="row" style="gap:6px"><span id="countPages"></span>${rbutton('add','plus','加一节','link blueText')}</div></div>
    <div id="pageList" style="margin:10px 0"></div>
    <div class="between" style="border-top:1px solid var(--line);padding-top:8px">
     <small class="muted">点击目录定位章节</small>
     ${btn('applyTplSkeleton','套用模板骨架','panels-top-left','link blueText')}
    </div>
   </section>

   <!-- 2. 相似问（替代杂乱检索词） -->
   <section class="panel kbs-card">
    <div class="between"><b>💬 相似问（共 ${simQs.length} 条）</b>${btn('autoSimilarQ','智能推荐','sparkles','link blueText')}</div>
    <div class="simq-list">${simQs.length?simQs.map((q,i)=>`<div class="simq-item"><span>${esc(q)}</span><button type="button" data-a="delSimilarQ" data-v="${i}" title="移除">${ic('x',13)}</button></div>`).join(''):'<small class="muted">添加客户常见口语问法，提升搜索与 AI 命中率。</small>'}</div>
    <div class="simq-add"><input id="newSimQ" type="text" placeholder="输入客户常见问法…">${btn('addSimilarQ','添加','plus','outline slim')}</div>
    <input type="hidden" name="tags" value="${esc(a.tags||simQs.join(' '))}">
   </section>

   <!-- 3. 极简知识配置（只留最核心的 5 项，低频项全部折叠） -->
   <section class="panel kbs-card">
    <b>⚙️ 知识配置</b>
    ${field('* 归属目录 '+btn('newFolderModal','+ 新建','','link blueText'),`<select name="folder">${folderOptions(a.folder)}</select>`)}
    ${field('* 文档模板',`<select name="tplSelect" data-k="switchTplSelect">${TEMPLATE_LIST.map(t=>`<option value="${t.id}" ${tpl.id==t.id?'selected':''}>${esc(t.name)}</option>`).join('')}</select>`)}
    ${scopePick(a)}
    <label class="row" style="margin:8px 0 4px;font-size:12.5px"><input type="checkbox" name="internalOnly" ${a.internalOnly?'checked':''}><span>仅内部规范（不可对外发布）</span></label>
    ${field('下线时间',input('end',a.end,'','date'))}
    ${field('权威依据 *',input('ref',a.ref,'例如：交付手册 2026 第 4 章'))}
    <details class="more-cfg"><summary>更多配置</summary>
     ${field('对客讲解参考',area('say',a.say,'只填写可直接转述给客户的话术。',2))}
     ${field('城市贴士（每行：城市｜贴士）',area('regionNotes',rNotesStr,'上海｜沪牌政策以当月窗口为准',2))}
     ${field('复核周期',`<select name="reviewCycle">${[[30,'每 30 天复核'],[90,'每 90 天复核'],[180,'每 180 天复核']].map(([d,l])=>`<option value="${d}" ${(a.reviewCycle||tpl.reviewCycle)==d?'selected':''}>${l}</option>`).join('')}</select>`)}
     ${field('修订说明',input('note',a.note,'注明本次修改要点'))}
    </details>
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
 const firstPlain=blocks.filter(b=>rulesOf(b).length==0).map(b=>contentText(b.html)).join(' ').trim()
 const answer=(raw.answer||'').trim()||(tpl.id==='sop'?'':firstPlain.slice(0,140))
 const simQs=view.data.similarQs?.length?view.data.similarQs:(raw.tags?raw.tags.split(/\s+/).filter(Boolean):[])
 return {
  ...view.data,
  steps:tpl.id==='sop'?readSteps(blocks):view.data.steps||[],
  tpl:tpl.id,
  granularity:tpl.granularity,
  title:(raw.title||'').trim(),
  folder,d,owner:teams[d],
  type:tpl.type,
  scope:raw.scope||view.data.scope||'staff',
  internalOnly:!!form.querySelector('input[name="internalOnly"]')?.checked,
  answer,
  redline:(raw.redline||'').trim(),
  reviewCycle,
  nextReviewAt:calcNextReview(today(),reviewCycle),
  say:(raw.say||'').trim(),
  regionNotes:parseKvLines(raw.regionNotes),
  cars:cars.length?cars:['全车系'],m,
  positions:positions.length?positions:['零售顾问'],
  kps,
  end:(raw.end||'').trim(),
  similarQs:simQs,
  tags:simQs.join(' ')||(raw.title||'').trim(),
  ref:(raw.ref||'').trim(),
  note:(raw.note||'').trim()||(view.data.id?'修订正文与口径':'首版发布'),
  blocks,
  authorRole:whoAmI(),released:null,date:today(),archived:false,recalled:false,recallReason:''
 }
}

function maskPiiInForm(){
 const f=$('#editor')
 if(!f)return
 let cnt=0
 f.querySelectorAll('input[type=text],textarea').forEach(el=>{
  const next=el.value.replace(/(1[3-9]\d)\d{4}(\d{4})/g,(_,a,b)=>{cnt++;return a+'****'+b})
  if(next!=el.value)el.value=next
 })
 pages.forEach(p=>{
  const next=p.html.replace(/(1[3-9]\d)\d{4}(\d{4})/g,(_,a,b)=>{cnt++;return a+'****'+b})
  if(next!=p.html){p.html=next;if(rt&&p===nowPage())rt.commands.setContent(sanitizeBody(next))}
 })
 view.data=getDraft();dirty=true;render(true);toast(cnt?'已一键脱敏 '+cnt+' 处疑似手机号':'未发现明文手机号')
}

function extractSummaryFromPublic(){
 const pubBlocks=(pages||[]).filter(b=>rulesOf(b).length==0&&pageContent(b))
 if(!pubBlocks.length)return toast('请先在图文正文区添加非受限公开章节，受限章节严禁自动提炼')
 const txt=pubBlocks.map(b=>contentText(b.html)).join('\n')
 const firstLine=txt.split(/[。\n]/).map(x=>x.trim()).find(x=>x.length>8)||txt.slice(0,80)
 const f=$('#editor').elements
 if(!f.answer.value.trim())f.answer.value=firstLine+'。'
 if(!f.tags.value.trim())f.tags.value=pubBlocks.map(b=>b.label).filter(Boolean).join(' ')
 view.data=getDraft();dirty=true;render(true);toast('已安全跳过受限章节，仅从 '+pubBlocks.length+' 节公开正文提炼摘要')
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
 for(const [n,k] of Object.entries({title:'标题',answer:'一句话结论',ref:'权威依据'})){
  if(!a[n]?.length){$('#editor [name='+n+']')?.focus();return toast('请填写'+k)}
 }
 if(a.tpl==='sop'&&a.blocks.some(b=>b.kind==='steps'&&/<(table|img|pre|blockquote|hr)\b/i.test(b.html)))return toast('步骤节请用列表或普通段落，图表和引用可另建章节')
 if(a.tpl==='sop'&&(!a.steps.length||a.blocks.some(b=>b.kind==='steps'&&rulesOf(b).length)))return toast('请填写对本文读者可见的标准操作步骤')
 if(!a.blocks?.some(b=>contentText(b.html)||/<(img|table)\b/i.test(b.html)))return toast('请先在正文区填写至少一节内容')
 if(!isHQ()&&!mixedEditorAllowed(a))return toast('包含其他岗位专属内容，请调整分段范围后再提审')
 if(richInvalid(a))return toast('有内容与整篇范围冲突，请调整标红的章节')
 if(a.end&&a.end<today())return toast('失效日期不能早于今天')
 const scan=complianceScan(a)
 const blocker=scan.find(x=>x.level=='block')
 if(blocker)return toast(blocker.msg)
 if([...db.docs,...db.review].filter(canRead).some(x=>x.id!=a.id&&norm(x.title)==norm(a.title)&&x.area==a.area&&x.m==a.m))return toast('已有同名知识，请检查适用范围或修订原文')
 const warns=scan.filter(x=>x.level=='warn')
 openModal('发布前合规预览 · v'+a.v,previewArticle(a)+(warns.length?`<div class="dangerbox"><b>⚠️ 合规红线提醒（请人工复核再提审）：</b>${warns.map(w=>'<p>· '+esc(w.msg)+'</p>').join('')}</div>`:`<div class="summary">✓ 必填字段、PII 脱敏与高危合规词校验全部通过。请核对出处与对客口径。</div>`)+row(btn('close','继续修改','','outline'),btn('submit','确认提交审核','send','primary')),true)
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
 a.id=a.id||db.next++;a.status=submit?'待审核':'草稿';if(submit)delete a.reason
 db.review=[a,...db.review.filter(x=>x.id!=a.id)]
 if(a.ticket){let t=db.tickets.find(t=>t.id==a.ticket);if(t){t.related=a.id;t.state='处理中'}}
 if(submit)db.notices.unshift({text:'有新的知识等待审核 · '+a.title,id:null,page:'review',actor:whoAmI()})
 if(!await persistReview(rollback))return
 window.finishedEdit=true
 dirty=false;nav(submit?'review':'manage',{tab:a.status},true);toast(submit?'已进入审核队列':'草稿已保存')
}

function previewArticle(a){
 return `<div class="sample"><h2>${esc(a.title)}</h2>${row(scopeTag(a),tag(GRANULARITIES[a.granularity||'standard'].short,GRANULARITIES[a.granularity||'standard'].color),tag(folderName(a.folder),'blue'),tag(a.type),tag((a.cars||[a.m]).join('/'),'blue'),tag(a.end?'有效至 '+a.end:'长期有效'))}${a.redline?`<div class="redline-box"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}<div class="summary pre">${esc(a.answer)}</div>${steps(a)}${richRead(a,'review')}${a.say&&!a.internalOnly?'<div class="speech"><b>讲解参考</b><p>'+esc(a.say)+'</p></div>':'<p class="muted">仅内部使用</p>'}<p>适用岗位 · ${esc((a.positions||[]).join('、'))}</p><p>关联知识点 · ${esc((a.kps||[]).join('、')||'无')}</p><p>来源 · ${esc(a.ref)}</p><p>AI 检索别名 · ${esc(a.tags)}</p><p>修订说明 · ${esc(a.note||'首版')}</p></div>`
}

function audit(id){
 if(!canDraft(byId(id))||byId(id).status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),old=doc(id)
 const autoLevel=a.changeLevel||inferChangeLevel(old,a)
 const majorVer=old?(a.v&&a.v!==old.v&&!a.baseVer?a.v:nextVer(old,'major')):'1.0'
 const minorVer=old?nextVer(old,'minor'):'1.0'
 const changes=old?Object.entries({scope:'可见范围',folder:'归属目录',granularity:'知识粒度',title:'标题',type:'类型',answer:'核心结论',redline:'合规红线',steps:'操作步骤',say:'讲解参考',ref:'依据',tags:'检索别名',cars:'适用车型',positions:'适用岗位',kps:'关联KP',area:'地区',end:'有效期'}).filter(([k])=>String(old[k])!=String(a[k])).map(([k,t])=>`<div class="difference"><b>${t}</b><del>${esc(k=='scope'?scopeNames[scopeOf(old)]:k=='folder'?folderName(old.folder):Array.isArray(old[k])?old[k].join('、'):old[k]||'空')}</del><ins>${esc(k=='scope'?scopeNames[scopeOf(a)]:k=='folder'?folderName(a.folder):Array.isArray(a[k])?a[k].join('、'):a[k]||'空')}</ins></div>`).join(''):''
 const levelBox=old?`<div class="subcard spacing"><b>变更影响级别</b><div class="row spacing" style="margin-bottom:4px"><label class="chkchip"><input type="radio" name="changeLevel" value="major" ${autoLevel=='major'?'checked':''}>核心改版（v${esc(old.v)} → v${esc(majorVer)} · 停用旧外卡并触发关联资产复核）</label><label class="chkchip"><input type="radio" name="changeLevel" value="minor" ${autoLevel=='minor'?'checked':''}>轻量修订（v${esc(old.v)} → v${esc(minorVer)} · 兼容旧版，不暂停关联题库/课程/必签）</label></div></div>`:''
 openModal('审核发布 · KB-'+id,`<h3>${old?'版本变更　v'+old.v+' → v'+(autoLevel=='minor'?minorVer:majorVer):'新增知识 · v1.0'}</h3>${levelBox}${blockChanges(old,a)}${changes||'<p class="muted">请核对完整内容、合规红线与发布依据。</p>'}<div class="divider"></div>${previewArticle(a)}<div class="divider"></div><label class="row spacing"><input id="alsoTrain" type="checkbox">通过后${db.classes.some(c=>c.k==id&&!c.retired)?'复核关联课程并下发复训（保留旧成绩）':'转为场景必修课'}</label><label class="row spacing"><input id="alsoSign" type="checkbox" ${isHQ()&&!isRestricted(a)?'':'disabled'}>通过后立即发起「定向必签通知」触达目标岗位</label>${field('审核意见 · 退回时必填',area('opinion','','请说明需要调整的内容',2))}<label class="row spacing"><input type="checkbox" id="verified">已人工核对来源依据、合规红线、分段权限与对客表述</label>${row(btn('reject','退回修改','undo-2','outline',id),btn('publish','通过并发布','check','primary',id))}`,true)
}

async function decide(id,ok){
 if(savingReview||!canDraft(byId(id))||byId(id).status!='待审核')return toast('当前没有可审核的稿件')
 const a=byId(id),opinion=$('.modal textarea').value.trim(),old=doc(id)
 if(!ok&&!opinion)return toast('请填写退回意见')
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
