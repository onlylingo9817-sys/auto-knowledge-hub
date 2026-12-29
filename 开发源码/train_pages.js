/* ========== 培训全链路与知识目录治理专属页面：工作台美学目录治理台 / 培训工作台 / 课题池 / 上架发布 / 学习项目 / 业务规则配置 ========== */

/* ---------- 0. 知识治理 → 目录与标签（重构版：清晰目录树 + 简化责权继承 + 300+ 岗位级联选择 + 横向标签体系） ---------- */
let posPickerState=null

function selectCfgDir(id){
 view.dirTab='dirs';view.cfgDirId=id;render(true)
}
function saveDirRule(f){
 if(!isHQ())return toast('仅总部运营可修改目录规则')
 const rules=ensureDirRules()
 const isChild=flatFolders().some(x=>x.id===f.dirId)
 const curRule=dirRuleOf(f.dirId)
 const oldObj=isChild?flatFolders().find(x=>x.id===f.dirId):catalogTree().find(g=>g.id===f.dirId)
 const oldName=oldObj?.name||''
 const oldParent=isChild?oldObj?.parent:''
 let renamed=false,moved=false,nextName=oldName,nextParent=oldParent
 if(f.dirName&&f.dirName.trim()){
  nextName=f.dirName.trim()
  if(nextName!==oldName)renamed=true
  db.folderOverrides||={}
  db.folderOverrides[f.dirId]={...(db.folderOverrides[f.dirId]||{}),name:nextName}
 }
 if(isChild&&f.parentId){
  const cur=flatFolders().find(x=>x.id===f.dirId)
  if(cur&&cur.parent!==f.parentId){
   moved=true;nextParent=f.parentId
   db.folderOverrides||={}
   db.folderOverrides[f.dirId]={...(db.folderOverrides[f.dirId]||{}),parent:f.parentId}
  }
 }
 if(!isChild||!curRule.inherited){
  const prev=rules[f.dirId]||{}
  rules[f.dirId]={
   ...prev,
   customRule:isChild?true:undefined,
   owner:f.owner||curRule.owner,
   coOwners:curRule.coOwners||[],
   approvalFlow:f.approvalFlow||curRule.approvalFlow||'standard',
   editScope:curRule.editScope,
   reviewRoles:curRule.reviewRoles,
   viewScopeObj:curRule.viewScopeObj,
   defaultScenes:curRule.defaultScenes,
   defaultAuthority:f.defaultAuthority||curRule.defaultAuthority||'standard',
   defaultReviewCycle:+(f.defaultReviewCycle||curRule.defaultReviewCycle||90),
   knowledgeTemplateId:f.knowledgeTemplateId!==undefined?f.knowledgeTemplateId:(curRule.knowledgeTemplateId||''),
   requireEndDate:curRule.requireEndDate,
   requireRef:curRule.requireRef,
   enableCars:curRule.enableCars,
   minorAutoPublish:curRule.minorAutoPublish
  }
 }
 const imp=(renamed||moved)?computeDirImpact(f.dirId):null
 if(renamed&&typeof emitChangeEvent==='function'){
  emitChangeEvent({
   action:'dir.renamed',objectType:'dir',objectId:f.dirId,level:imp.total>0?'major':'info',
   summary:`目录改名：「${oldName}」→「${nextName}」（影响已发布 ${imp.docs.length} 篇、待审/草稿 ${imp.reviews.length} 条、课程 ${imp.courses.length} 门）`,
   payload:{title:`${oldName} → ${nextName}`,folder:f.dirId,oldName,newName:nextName,docCount:imp.docs.length,reviewCount:imp.reviews.length,courseCount:imp.courses.length,drillCount:imp.drills.length,targetId:'rename:'+f.dirId}
  })
  recordNotice(`目录改名通知：「${oldName}」已更名为「${nextName}」，影响 ${imp.docs.length+imp.reviews.length} 条内容`,0,'catalogCfg')
 }
 if(moved&&typeof emitChangeEvent==='function'){
  const fromLbl=catalogTree().find(g=>g.id===oldParent)?.name||oldParent
  const toLbl=catalogTree().find(g=>g.id===nextParent)?.name||nextParent
  emitChangeEvent({
   action:'dir.moved',objectType:'dir',objectId:f.dirId,level:imp.total>0?'major':'info',
   summary:`目录移动：「${nextName}」由「${fromLbl}」移至「${toLbl}」（影响已发布 ${imp.docs.length} 篇、待审/草稿 ${imp.reviews.length} 条、课程 ${imp.courses.length} 门）`,
   payload:{title:`${nextName}：${fromLbl} → ${toLbl}`,folder:f.dirId,fromParent:oldParent,toParent:nextParent,docCount:imp.docs.length,reviewCount:imp.reviews.length,courseCount:imp.courses.length,drillCount:imp.drills.length,targetId:'move:'+f.dirId}
  })
  recordNotice(`目录移动通知：「${nextName}」已归入「${toLbl}」，请相关作者核对归属与权限继承`,0,'catalogCfg')
 }
 save();render(true);toast(renamed||moved?`目录变更已保存（影响 ${imp.docs.length+imp.reviews.length} 条内容，已触发联动事件）`:'目录配置已保存')
}
function enableDirCustomRule(id){
 if(!isHQ()){toast('仅总部运营可修改目录规则');return false}
 const rules=ensureDirRules()
 const cur=dirRuleOf(id)
 rules[id]={
  customRule:true,
  owner:cur.owner,
  coOwners:[...(cur.coOwners||[])],
  approvalFlow:cur.approvalFlow||'standard',
  editScope:structuredClone(cur.editScope),
  reviewRoles:[...cur.reviewRoles],
  viewScopeObj:structuredClone(cur.viewScopeObj),
  defaultScenes:[...(cur.defaultScenes||['ai','study'])],
  defaultAuthority:cur.defaultAuthority||'standard',
  defaultReviewCycle:cur.defaultReviewCycle||90,
  requireEndDate:!!cur.requireEndDate,
  requireRef:!!cur.requireRef,
  enableCars:cur.enableCars!==false,
  minorAutoPublish:!!cur.minorAutoPublish
 }
 save();render(true);toast('已切换为本目录独立配置')
}
function patchDirAuthRule(dirId,patch){
 if(!isHQ()){toast('仅总部运营可修改目录规则');return false}
 const rules=ensureDirRules(),cur=dirRuleOf(dirId)
 rules[dirId]={
  ...(rules[dirId]||{}),
  ...(cur.isChild?{customRule:true}:{}),
  owner:cur.owner,coOwners:[...(cur.coOwners||[])],approvalFlow:cur.approvalFlow,
  editScope:structuredClone(cur.editScope),reviewRoles:[...cur.reviewRoles],viewScopeObj:structuredClone(cur.viewScopeObj),
  defaultScenes:[...(cur.defaultScenes||['ai','study'])],
  defaultAuthority:cur.defaultAuthority||'standard',
  defaultReviewCycle:cur.defaultReviewCycle||90,
  requireEndDate:!!cur.requireEndDate,
  requireRef:!!cur.requireRef,
  enableCars:cur.enableCars!==false,
  minorAutoPublish:!!cur.minorAutoPublish,
  ...patch
 }
 save();render(true)
}
function resetDirInherit(id){
 if(!isHQ()){toast('仅总部运营可重置目录规则');return false}
 const rules=ensureDirRules()
 delete rules[id]
 save();render(true);toast('已恢复继承一级目录责权')
}
function moveChildFolder(childId,targetParentId){
 const cur=flatFolders().find(x=>x.id===childId)
 if(!cur||cur.parent===targetParentId)return
 const oldParent=cur.parent
 const fromLbl=catalogTree().find(g=>g.id===oldParent)?.name||oldParent
 const toLbl=catalogTree().find(g=>g.id===targetParentId)?.name||targetParentId
 const imp=computeDirImpact(childId)
 db.folderOverrides||={}
 db.folderOverrides[childId]={...(db.folderOverrides[childId]||{}),parent:targetParentId}
 if(typeof emitChangeEvent==='function'){
  emitChangeEvent({
   action:'dir.moved',objectType:'dir',objectId:childId,level:imp.total>0?'major':'info',
   summary:`目录移动：「${cur.name}」由「${fromLbl}」移至「${toLbl}」（影响已发布 ${imp.docs.length} 篇、待审/草稿 ${imp.reviews.length} 条、课程 ${imp.courses.length} 门）`,
   payload:{title:`${cur.name}：${fromLbl} → ${toLbl}`,folder:childId,fromParent:oldParent,toParent:targetParentId,docCount:imp.docs.length,reviewCount:imp.reviews.length,courseCount:imp.courses.length,drillCount:imp.drills.length,targetId:'move:'+childId}
  })
  recordNotice(`目录移动通知：「${cur.name}」已由「${fromLbl}」移至「${toLbl}」，影响 ${imp.docs.length+imp.reviews.length} 条内容`,0,'catalogCfg')
 }
 save();render(true);toast(`已将「${cur.name}」归入「${toLbl}」`+(imp.total?`（影响 ${imp.total} 项资产，已生成核验任务）`:''))
}
function reorderChildFolder(childId,dir){
 const cur=flatFolders().find(x=>x.id===childId);if(!cur)return
 const grp=catalogTree().find(g=>g.id===cur.parent);if(!grp)return
 const idx=grp.children.findIndex(c=>c.id===childId),swap=idx+dir
 if(swap<0||swap>=grp.children.length)return
 db.folderOverrides||={}
 grp.children.forEach((c,i)=>{db.folderOverrides[c.id]={...(db.folderOverrides[c.id]||{}),order:i}})
 db.folderOverrides[childId].order=swap
 db.folderOverrides[grp.children[swap].id].order=idx
 save();render(true)
}
function newPrimaryFolderModal(){
 openModal('新增一级目录',`<form data-f="addPrimaryFolder">${field('一级目录名称 *',input('name','','例如：智能制造与供应链'))}${field('主负责人（目录管理员）',`<select name="owner">${DIR_OWNER_CANDIDATES.map(o=>`<option value="${esc(o)}">${esc(o)}</option>`).join('')}</select>`)}<button class="primary full spacing">创建一级目录</button></form>`)
}
function saveNewPrimaryFolder(f){
 const name=(f.name||'').trim();if(!name)return toast('请填写一级目录名称')
 const id='cat-'+Date.now().toString(36).slice(-4)
 db.customPrimaryFolders||=[];db.customPrimaryFolders.push({id,name,d:3,children:[]})
 ensureDirRules()[id]={
  owner:f.owner||DIR_OWNER_CANDIDATES[0],
  coOwners:[],
  approvalFlow:'standard',
  editScope:{mode:'custom',channels:[],types:['总部::知识与培训运营类'],positions:[]},
  reviewRoles:['目录负责人','业务复核岗'],
  viewScopeObj:{mode:'all',channels:[],types:[],positions:[]}
 }
 view.cfgDirId=id;view.dirTab='dirs';save();closeModal();render(true);toast('已新增一级目录：'+name)
}
function computeDirImpact(dirId){
 const grp=catalogTree().find(g=>g.id===dirId)
 const folderIds=new Set(grp?(grp.children||[]).map(c=>c.id):[dirId])
 const docs=(db.docs||[]).filter(a=>folderIds.has(a.folder)&&!a.archived)
 const reviews=(db.review||[]).filter(a=>folderIds.has(a.folder))
 const docIds=new Set(docs.map(a=>a.id))
 const courses=(db.classes||[]).filter(c=>!c.retired&&docIds.has(c.k))
 const drills=(db.drills||[]).filter(d=>docIds.has(d.k))
 const signoffs=(db.signoffs||[]).filter(s=>docIds.has(s.kbId))
 return {docs,reviews,courses,drills,signoffs,total:docs.length+reviews.length+courses.length+drills.length+signoffs.length}
}
function openDirImpactModal(dirId){
 const isChild=flatFolders().some(x=>x.id===dirId)
 const obj=isChild?flatFolders().find(x=>x.id===dirId):catalogTree().find(g=>g.id===dirId)
 if(!obj)return toast('未找到目录')
 const imp=computeDirImpact(dirId)
 openModal('目录变更影响面预览 · '+obj.name,`
  <div class="summary" style="margin-top:0">对目录「<b>${esc(obj.name)}</b>」执行改名、跨一级移动或删除时，将联动通知目录负责人并按影响面生成核验任务。</div>
  <div class="kpis" style="margin:10px 0">
   <div class="panel kpi"><small>已发布知识</small><strong>${imp.docs.length}</strong></div>
   <div class="panel kpi"><small>待审/草稿</small><strong>${imp.reviews.length}</strong></div>
   <div class="panel kpi"><small>关联课程</small><strong>${imp.courses.length}</strong></div>
   <div class="panel kpi"><small>演练 / 必签</small><strong>${imp.drills.length} / ${imp.signoffs.length}</strong></div>
  </div>
  ${imp.docs.length?`<div class="subcard"><b>受影响知识（前 6 篇）</b>${imp.docs.slice(0,6).map(a=>`<p style="margin:4px 0 0;font-size:12.5px">KB-${a.id} · ${esc(a.title)}（v${esc(a.v)}）</p>`).join('')}</div>`:'<p class="muted">当前目录下暂无已发布知识。</p>'}
  <div class="row spacing">${btn('close','知道了','','primary')}</div>
 `)
}
function openDelFolderModal(dirId){
 if(!isHQ())return toast('仅总部运营可删除自定义目录')
 const cf=(db.customFolders||[]).find(f=>f.id===dirId)
 if(!cf)return toast('未找到该自定义目录')
 const imp=computeDirImpact(dirId)
 const targets=flatFolders().filter(f=>f.id!==dirId)
 const defTarget=targets.find(f=>f.parent===cf.parent)?.id||targets[0]?.id||'ops-spec'
 openModal('删除目录影响面确认 · '+cf.name,`<form data-f="confirmDelFolder">
  <input type="hidden" name="dirId" value="${esc(dirId)}">
  <div class="warn" style="margin-top:0">删除自定义目录「<b>${esc(cf.name)}</b>」前，需将其下全部知识与草稿迁移至目标目录，并在删除后自动生成目录迁移复核任务。</div>
  <div class="kpis" style="margin:10px 0">
   <div class="panel kpi"><small>已发布知识</small><strong>${imp.docs.length}</strong></div>
   <div class="panel kpi"><small>待审/草稿</small><strong>${imp.reviews.length}</strong></div>
   <div class="panel kpi"><small>关联课程</small><strong>${imp.courses.length}</strong></div>
   <div class="panel kpi"><small>关联演练</small><strong>${imp.drills.length}</strong></div>
  </div>
  ${field('迁移目标目录 *',`<select name="targetFolder">${targets.map(f=>`<option value="${esc(f.id)}" ${f.id===defTarget?'selected':''}>${esc(f.full)}</option>`).join('')}</select>`)}
  <div class="row spacing"><button class="danger">确认迁移并删除目录</button>${btn('close','取消','','outline')}</div>
 </form>`)
}
function confirmDelFolder(f){
 if(!isHQ())return toast('仅总部运营可删除自定义目录')
 const dirId=f.dirId,target=f.targetFolder
 const cf=(db.customFolders||[]).find(x=>x.id===dirId)
 if(!cf)return toast('目录不存在')
 if(!target||target===dirId)return toast('请选择有效的迁移目标目录')
 let movedDocs=0,movedReviews=0
 return runTaskMutation(()=>{
  ;(db.docs||[]).forEach(a=>{if(a.folder===dirId){a.folder=target;movedDocs++}})
  ;(db.review||[]).forEach(a=>{if(a.folder===dirId){a.folder=target;movedReviews++}})
  db.customFolders=(db.customFolders||[]).filter(x=>x.id!==dirId)
  if(view.cfgDirId===dirId)view.cfgDirId=null
  if(typeof emitChangeEvent==='function'){
   emitChangeEvent({
    action:'dir.deleted',objectType:'dir',objectId:dirId,level:'major',
    summary:`删除目录「${cf.name}」，已迁出 ${movedDocs} 篇文档、${movedReviews} 条草稿至「${folderName(target)}」`,
    payload:{title:cf.name+' → '+folderShort(target),folder:target,docCount:movedDocs,reviewCount:movedReviews}
   })
  }
 },()=>{closeModal();render(true);toast(`已删除目录「${cf.name}」，迁移 ${movedDocs+movedReviews} 条内容至「${folderShort(target)}」并生成复核任务`)})
}
function removeDirScopeChip(dirId,target,kind,key){
 if(!isHQ()){toast('仅总部运营可修改目录规则');return false}
 const rules=ensureDirRules(),cur=dirRuleOf(dirId)
 const scopeKey=target==='edit'?'editScope':'viewScopeObj'
 const set=resolveScopeSet(cur[scopeKey])
 if(kind==='channel'){
  ORG_CHANNELS.find(c=>c.channel===key)?.types.forEach(t=>t.items.forEach(n=>set.delete(n)))
 }else if(kind==='type'){
  const [ch,tp]=key.split('::')
  ORG_CHANNELS.find(c=>c.channel===ch)?.types.find(t=>t.type===tp)?.items.forEach(n=>set.delete(n))
 }else if(kind==='pos'){
  set.delete(key)
 }
 const next=compactPosScope(set)
 if(target==='edit'&&!set.size)return toast('编写与维护至少保留 1 个岗位')
 rules[dirId]={...(rules[dirId]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:cur.coOwners,approvalFlow:cur.approvalFlow,editScope:cur.editScope,reviewRoles:cur.reviewRoles,viewScopeObj:cur.viewScopeObj,[scopeKey]:next}
 save();render(true)
}

/* ---------- 300+ 岗位级联穿梭选择器（渠道 × 岗位类型 × 岗位名称） ---------- */
function openPosScopePicker(dirId,target){
 const cur=dirRuleOf(dirId)
 const scopeObj=target==='edit'?cur.editScope:cur.viewScopeObj
 const initSet=resolveScopeSet(scopeObj)
 posPickerState={
  dirId,
  target,
  channel:'全部',
  typeKey:'',
  q:'',
  selected:new Set(initSet)
 }
 renderPosScopePickerModal()
}
function renderPosScopePickerModal(){
 if(!posPickerState)return
 const st=posPickerState
 const isEdit=st.target==='edit'
 const dirName=flatFolders().find(f=>f.id===st.dirId)?.name||catalogTree().find(g=>g.id===st.dirId)?.name||st.dirId
 const q=norm(st.q||'')
 const visibleChannels=st.channel==='全部'?ORG_CHANNELS:ORG_CHANNELS.filter(c=>c.channel===st.channel)
 const visibleTypes=visibleChannels.flatMap(c=>c.types)
 const activeTypeKey=st.typeKey&&visibleTypes.some(t=>t.key===st.typeKey)?st.typeKey:''
 const listPool=ORG_POSITIONS.filter(p=>{
  if(st.channel!=='全部'&&p.channel!==st.channel)return false
  if(activeTypeKey&&p.typeKey!==activeTypeKey)return false
  if(q&&!norm(p.name+p.type+p.channel).includes(q))return false
  return true
 })
 const activeChObj=st.channel==='全部'?null:ORG_CHANNELS.find(c=>c.channel===st.channel)
 const activeChSelCnt=activeChObj?activeChObj.types.reduce((s,t)=>s+t.items.filter(n=>st.selected.has(n)).length,0):0
 const activeChAll=activeChObj&&activeChSelCnt===activeChObj.count
 const poolAllSel=listPool.length>0&&listPool.every(p=>st.selected.has(p.name))
 const sum=summarizePosScope(compactPosScope(st.selected))

 const bodyHtml=`<div class="pos-picker-wrap">
  <div class="pos-picker-top">
   <div class="pos-ch-tabs">
    <button type="button" class="pos-ch-tab ${st.channel==='全部'?'is-active':''}" data-a="ppChannel" data-v="全部">全部渠道 <em>${st.selected.size}/${ORG_TOTAL_POS}</em></button>
    ${ORG_CHANNELS.map(c=>{
     const cnt=c.types.reduce((s,t)=>s+t.items.filter(n=>st.selected.has(n)).length,0)
     return `<button type="button" class="pos-ch-tab ${st.channel===c.channel?'is-active':''}" data-a="ppChannel" data-v="${esc(c.channel)}">${esc(c.channel)} <em>${cnt}/${c.count}</em></button>`
    }).join('')}
   </div>
   <div class="pos-picker-search">${ic('search',15)}<input type="text" id="ppSearchInp" value="${esc(st.q||'')}" placeholder="搜索岗位名称或岗位类型（共 ${ORG_TOTAL_POS} 岗）…">${st.q?`<button type="button" class="pos-search-clr" data-a="ppClearQ" aria-label="清空">${ic('x',13)}</button>`:''}</div>
  </div>
  <div class="pos-picker-grid">
   <div class="pos-col pos-col-types">
    <div class="pos-col-hd">
     <b>岗位类型（${visibleTypes.length} 类）</b>
     ${activeChObj?`<button type="button" class="link blueText" data-a="ppToggleCh" data-v="${esc(activeChObj.channel)}">${activeChAll?'取消整渠道':'全选'+esc(activeChObj.channel)}</button>`:`<button type="button" class="link blueText" data-a="ppSelectAll">${st.selected.size===ORG_TOTAL_POS?'全不选':'全选全部'}</button>`}
    </div>
    <div class="pos-col-body">
     <button type="button" class="pos-type-row ${!activeTypeKey?'is-active':''}" data-a="ppType" data-v="">
      <span class="pos-type-name">全部类型</span>
      <em>${st.channel==='全部'?ORG_TOTAL_POS:activeChObj.count}</em>
     </button>
     ${visibleTypes.map(t=>{
      const selCnt=t.items.filter(n=>st.selected.has(n)).length
      const allOn=selCnt===t.count,partOn=selCnt>0&&!allOn
      return `<div class="pos-type-row ${activeTypeKey===t.key?'is-active':''}">
       <button type="button" class="pos-chk ${allOn?'is-on':partOn?'is-part':''}" data-a="ppToggleType" data-v="${esc(t.key)}" title="整类全选/取消">${allOn?ic('check',12):partOn?ic('minus',12):''}</button>
       <button type="button" class="pos-type-pick" data-a="ppType" data-v="${esc(t.key)}">
        <span class="pos-type-name">${st.channel==='全部'?`<small class="muted">${esc(t.channel)}·</small>`:''}${esc(t.type)}</span>
        <em class="${selCnt?'has-sel':''}">${selCnt}/${t.count}</em>
       </button>
      </div>`
     }).join('')}
    </div>
   </div>

   <div class="pos-col pos-col-items">
    <div class="pos-col-hd">
     <b>岗位名称（匹配 ${listPool.length} 岗）</b>
     ${listPool.length?`<button type="button" class="link blueText" data-a="ppToggleVisible">${poolAllSel?'取消当前列表':'全选当前列表'}</button>`:''}
    </div>
    <div class="pos-col-body">
     ${listPool.length?listPool.map(p=>{
      const on=st.selected.has(p.name)
      return `<button type="button" class="pos-item-row ${on?'is-on':''}" data-a="ppTogglePos" data-v="${esc(p.name)}">
       <span class="pos-chk ${on?'is-on':''}">${on?ic('check',12):''}</span>
       <span class="pos-item-name">${esc(p.name)}${p.core?'<span class="pos-core-dot">常用</span>':''}</span>
       <small class="muted pos-item-meta">${esc(p.channel)} · ${esc(p.type)}</small>
      </button>`
     }).join(''):'<div class="pos-empty">无匹配岗位，请更换关键词或切换渠道</div>'}
    </div>
   </div>

   <div class="pos-col pos-col-sel">
    <div class="pos-col-hd">
     <b>已选范围（${st.selected.size} / ${ORG_TOTAL_POS} 岗）</b>
     ${st.selected.size?`<button type="button" class="link err" data-a="ppClearAll">清空</button>`:''}
    </div>
    <div class="pos-col-body">
     ${sum.chips.length?sum.chips.map(ch=>`<div class="pos-sel-chip is-${ch.kind}">
      <div>
       <b>${esc(ch.label)}</b>
       ${ch.kind==='pos'&&ch.sub?`<small class="muted">${esc(ch.sub)}</small>`:ch.kind!=='pos'?`<small class="muted">含 ${ch.count} 个岗位</small>`:''}
      </div>
      <button type="button" class="pos-sel-rm" data-a="ppRemoveChip" data-v="${esc(ch.kind+'|'+ch.key)}" aria-label="移除">${ic('x',13)}</button>
     </div>`).join(''):'<div class="pos-empty">尚未选择任何岗位</div>'}
    </div>
   </div>
  </div>
  <div class="pos-picker-ft">
   <small class="muted">支持按渠道、按岗位类型整选或按具体岗位微调，已选整类将自动合并展示</small>
   <div class="row" style="gap:8px">
    <button type="button" class="outline" data-a="close">取消</button>
    <button type="button" class="primary" data-a="ppConfirm">${ic('check',14)}确认应用（覆盖 ${st.selected.size} 岗）</button>
   </div>
  </div>
 </div>`

 openModal(`${isEdit?'配置编写与维护岗位':'配置查阅范围岗位'} · ${dirName}`,bodyHtml,'modal-xl')
 const inp=$('#ppSearchInp')
 if(inp){
  inp.oninput=e=>{
   const val=e.target.value,pos=e.target.selectionStart
   posPickerState.q=val
   renderPosScopePickerModal()
   const nInp=$('#ppSearchInp');if(nInp){nInp.focus();try{nInp.setSelectionRange(pos,pos)}catch{}}
  }
 }
}
function confirmPosScopePicker(){
 if(!isHQ()){toast('仅总部运营可修改目录规则');return false}
 if(!posPickerState)return false
 const {dirId,target,selected}=posPickerState
 if(target==='edit'&&!selected.size)return toast('编写与维护至少需要选择 1 个岗位')
 const rules=ensureDirRules(),cur=dirRuleOf(dirId)
 const scopeKey=target==='edit'?'editScope':'viewScopeObj'
 const nextScope=compactPosScope(selected)
 rules[dirId]={
  ...(rules[dirId]||{}),
  ...(cur.isChild?{customRule:true}:{}),
  dept:cur.dept,
  owner:cur.owner,
  coOwners:cur.coOwners,
  approvalFlow:cur.approvalFlow,
  editScope:cur.editScope,
  reviewRoles:cur.reviewRoles,
  viewScopeObj:cur.viewScopeObj,
  [scopeKey]:nextScope
 }
 posPickerState=null
 save();closeModal();render(true)
 toast(target==='edit'?`已更新编写权限（覆盖 ${selected.size} 岗）`:`已更新查阅范围（覆盖 ${selected.size} 岗）`)
}

/* ---------- 自定义 4 级标签树管理 ---------- */
function newTagNodeModal(parentId=''){
 const pHit=parentId?findTagNode(parentId):null
 const nextLv=pHit?pHit.level+1:1
 if(nextLv>4)return toast('自定义标签最多支持 4 级')
 const title=pHit?`在「${pHit.node.name}」下新增 ${nextLv} 级标签`:'新增一级标签体系（专题根）'
 openModal(title,`<form data-f="addTagNode">
  <input type="hidden" name="parentId" value="${esc(parentId)}">
  ${field('标签名称 *',input('name','',nextLv===1?'例如：2026 渠道专项 / 区域政策专题':`输入 ${nextLv} 级标签名称`))}
  ${nextLv===1?field('用途说明（可选）',input('desc','','例如：用于跨目录聚合相关知识')) :''}
  <button class="primary full spacing">创建 ${nextLv} 级标签</button>
 </form>`)
}
function saveTagNode(f){
 if(!isHQ()){toast('仅总部运营可维护自定义标签');return false}
 const name=(f.name||'').trim();if(!name)return toast('请填写标签名称')
 const trees=ensureTagTrees()
 const id='tag-'+Date.now().toString(36).slice(-5)
 if(!f.parentId){
  trees.push({id,name,desc:(f.desc||'').trim(),children:[]})
  view.cfgTagId=id;view.dirTab='tags';save();closeModal();render(true);return toast('已新增一级标签体系：'+name)
 }
 const pHit=findTagNode(f.parentId)
 if(!pHit)return
 if(pHit.level>=4)return toast('自定义标签最多支持 4 级')
 pHit.node.children||=[]
 pHit.node.children.push({id,name,children:[]})
 delete treeCollapsed['tag_'+pHit.node.id]
 view.cfgTagId=id;save();closeModal();render(true);toast(`已新增 ${pHit.level+1} 级标签：${name}`)
}
function saveTagNodeDetail(f){
 if(!isHQ()){toast('仅总部运营可维护自定义标签');return false}
 const hit=findTagNode(f.tagId);if(!hit)return
 const name=(f.name||'').trim();if(!name)return toast('标签名称不能为空')
 hit.node.name=name
 if(hit.level===1)hit.node.desc=(f.desc||'').trim()
 save();render(true);toast('标签信息已保存')
}
function addInlineChildTag(f){
 if(!isHQ()){toast('仅总部运营可维护自定义标签');return false}
 const name=(f.childName||'').trim();if(!name)return toast('请输入下级标签名称')
 const hit=findTagNode(f.parentId);if(!hit)return
 if(hit.level>=4)return toast('已达到最大层级（4 级）')
 hit.node.children||=[]
 const id='tag-'+Date.now().toString(36).slice(-5)
 hit.node.children.push({id,name,children:[]})
 delete treeCollapsed['tag_'+hit.node.id]
 save();render(true);toast(`已添加 ${hit.level+1} 级标签：${name}`)
}
function findTagNodeWithPath(id,nodes=ensureTagTrees(),prefix=''){
 for(const n of (nodes||[])){
  const p=prefix?prefix+' / '+n.name:n.name
  if(n.id===id)return {path:p,node:n}
  const sub=findTagNodeWithPath(id,n.children||[],p)
  if(sub)return sub
 }
 return null
}
function collectTagSubtreePaths(node,prefixPath){
 const out=[prefixPath]
 ;(node?.children||[]).forEach(ch=>out.push(...collectTagSubtreePaths(ch,prefixPath+' / '+ch.name)))
 return out
}
function tagNodeRefInfo(id){
 const info=findTagNodeWithPath(id)
 const subPaths=info?collectTagSubtreePaths(info.node,info.path):[]
 const docPaths=a=>typeof docTagPaths==='function'?docTagPaths(a):(a.tagPaths||[])
 const docRefs=(db.docs||[]).filter(a=>docPaths(a).some(dp=>subPaths.some(sp=>dp===sp||dp.startsWith(sp+' / '))))
 return {info,subPaths,docRefs,descCount:Math.max(0,subPaths.length-1)}
}
function deleteTagNode(id){
 if(!isHQ()){toast('仅总部运营可维护自定义标签');return false}
 const hit=findTagNode(id);if(!hit){toast('未找到该标签');return false}
 const refs=tagNodeRefInfo(id)
 openModal('删除标签确认 · '+hit.node.name,`
  <div class="tag-del-confirm" data-tag-id="${esc(id)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定删除标签「<b>${esc(hit.node.name)}</b>」吗？${refs.descCount?`（含 ${refs.descCount} 个下级子标签）`:''}</p>
   <div class="subcard" style="margin:8px 0 10px;padding:10px 12px">
    <div class="between"><b style="font-size:12.5px">引用影响预览</b>${tag('知识文档引用 '+refs.docRefs.length+' 篇',refs.docRefs.length?'orange':'teal')}</div>
    ${refs.docRefs.length?`<div class="muted" style="margin-top:6px;font-size:12px;max-height:120px;overflow:auto">${refs.docRefs.slice(0,8).map(d=>`<div>· KB-${esc(d.id)} ${esc(d.title)}</div>`).join('')}${refs.docRefs.length>8?`<div>… 等共 ${refs.docRefs.length} 篇知识</div>`:''}</div>`:'<p class="muted" style="margin:6px 0 0;font-size:12px">当前没有知识文档引用该标签。</p>'}
    <p class="muted" style="margin:8px 0 0;font-size:12px">安全处理说明：确认删除后将从标签树移除该标签及下级标签，并同步解除知识文档中对应的标签路径挂载，正文内容不受影响。</p>
   </div>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="tagNodeDelConfirm" data-v="${esc(id)}">${ic('trash-2',14)}确认删除标签</button></div>
  </div>`)
 return false
}
function confirmDeleteTagNode(id){
 if(!isHQ()){toast('仅总部运营可维护自定义标签');return false}
 const hit=findTagNode(id);if(!hit){toast('未找到该标签');return false}
 const refs=tagNodeRefInfo(id)
 const idx=hit.siblings.findIndex(x=>x.id===id)
 if(idx<0)return false
 hit.siblings.splice(idx,1)
 const cleanPaths=a=>{if(Array.isArray(a.tagPaths))a.tagPaths=a.tagPaths.filter(dp=>!refs.subPaths.some(sp=>dp===sp||dp.startsWith(sp+' / ')))}
 ;(db.docs||[]).forEach(cleanPaths);(db.review||[]).forEach(cleanPaths)
 if(view.cfgTagId===id)view.cfgTagId=hit.parent?.id||ensureTagTrees()[0]?.id||''
 save();closeModal();render(true);toast('已删除标签并同步清理文档挂载：'+hit.node.name)
 return true
}
function tagNodeMatchesQ(node,q){
 if(!q)return true
 if(norm(node.name+(node.desc||'')).includes(q))return true
 return (node.children||[]).some(c=>tagNodeMatchesQ(c,q))
}
function renderTagTreeNodes(nodes,selId,tq,level=1){
 return nodes.filter(n=>tagNodeMatchesQ(n,tq)).map(n=>{
  const hasKids=(n.children||[]).length>0
  const open=!!tq||!treeCollapsed['tag_'+n.id]
  const lvTag=`L${level}`
  return `<div class="tag-tree-node">
   <div class="cat-p-row tag-lv-${level} ${selId===n.id?'is-active':''}">
    ${hasKids?`<button type="button" class="tree-caret" data-a="toggleTagTree" data-v="${esc(n.id)}" aria-label="展开或收起">${open?'▾':'▸'}</button>`:'<span class="tag-leaf-spacer"></span>'}
    <button type="button" class="cat-node-btn" data-a="selectTagNode" data-v="${esc(n.id)}">
     <span class="tag-lv-pill is-l${level}">${lvTag}</span>
     <span class="cat-name ${level===1?'is-primary':''}">${esc(n.name)}</span>
     ${hasKids?`<em class="cat-cnt">${n.children.length}</em>`:''}
    </button>
    ${level<4?`<button type="button" class="cat-add-btn" data-a="newTagChild" data-v="${esc(n.id)}" title="新增 ${level+1} 级标签">+</button>`:''}
   </div>
   ${hasKids&&open?`<div class="tag-tree-kids">${renderTagTreeNodes(n.children,selId,tq,level+1)}</div>`:''}
  </div>`
 }).join('')
}
function viewOrgPosDirsModal(posName){
 const info=ORG_POS_BY_NAME[posName]
 if(!info)return
 const allDirs=flatFolders()
 const readable=allDirs.filter(f=>resolveScopeSet(dirRuleOf(f.id).viewScopeObj).has(posName))
 const editable=allDirs.filter(f=>resolveScopeSet(dirRuleOf(f.id).editScope).has(posName))
 openModal(`${posName} · 目录权限明细`,
  `<div class="row wrap spacing" style="gap:6px">${tag(info.channel+'渠道','blue')}${tag(info.type,'gray')}${info.core?tag('一线核心岗','teal'):''}</div>
   <div class="subcard spacing"><b>可编写与维护目录（${editable.length} 个）</b><div class="row wrap" style="gap:6px;margin-top:8px">${editable.length?editable.map(f=>`<button type="button" class="chip" data-a="editDirRuleFromModal" data-v="${esc(f.id)}">${esc(f.full)}</button>`).join(''):'<small class="muted">无编写权限</small>'}</div></div>
   <div class="subcard"><b>可查阅目录（${readable.length} / ${allDirs.length} 个）</b><div class="row wrap" style="gap:6px;margin-top:8px">${readable.length?readable.map(f=>`<button type="button" class="chip" data-a="editDirRuleFromModal" data-v="${esc(f.id)}">${esc(f.full)}</button>`).join(''):'<small class="muted">无查阅权限</small>'}</div></div>`
 )
}

/* ---------- 主页面：目录与标签 ---------- */
function catalogCfgPage(){
 const tree=catalogTree()
 const sub=['dirs','tags','pos'].includes(view.dirTab)?view.dirTab:'dirs'
 const tq=norm(view.cfgTreeQ||'')
 const selId=view.cfgDirId&&(tree.some(g=>g.id===view.cfgDirId)||flatFolders().some(f=>f.id===view.cfgDirId))?view.cfgDirId:(tree[0]?.id||'prod')
 const totalFolders=flatFolders().length
 const tagTrees=ensureTagTrees()
 const totalTags=countTagNodes(tagTrees)

 let mainBody=''
 if(sub==='dirs'){
  const isChild=flatFolders().some(f=>f.id===selId)
  const selObj=isChild?flatFolders().find(f=>f.id===selId):tree.find(g=>g.id===selId)
  const r=dirRuleOf(selId)
  const folderDocs=isChild?db.docs.filter(a=>a.folder===selId):db.docs.filter(a=>selObj?.children?.some(c=>c.id===a.folder))
  const liveDocs=folderDocs.filter(effective)
  const pendingCnt=db.review.filter(a=>(isChild?a.folder===selId:selObj?.children?.some(c=>c.id===a.folder))&&a.status==='待审核').length
  const editSum=summarizePosScope(r.editScope)
  const viewSum=summarizePosScope(r.viewScopeObj)
  const flowObj=APPROVAL_FLOWS[r.approvalFlow]||APPROVAL_FLOWS.standard
  const locked=isChild&&r.inherited

  const leftTree=`<div class="panel cat-tree-pane">
   <div class="between" style="margin-bottom:10px;gap:6px">
    <b>归口目录树</b>
    <button type="button" class="link blueText" data-a="newPrimaryFolderModal">+ 一级目录</button>
   </div>
   <div class="tree-search">${ic('search',14)}<input type="text" data-k="cfgTreeQ" value="${esc(view.cfgTreeQ||'')}" placeholder="搜目录名称或负责人…"></div>
   <div class="cat-tree-hint"><small class="muted">拖拽二级目录可调整归属一级</small></div>
   <div class="cat-tree-list">${tree.map(g=>{
    const gr=dirRuleOf(g.id),gDocs=live().filter(a=>g.children.some(c=>c.id==a.folder)).length
    const gOpen=!!tq||!treeCollapsed['cfg_'+g.id]
    const kids=g.children.filter(c=>!tq||norm(g.name+c.name+dirRuleOf(c.id).owner).includes(tq))
    if(tq&&!norm(g.name+gr.owner).includes(tq)&&!kids.length)return ''
    return `<div class="cfg-grp-node" data-drop-parent="${esc(g.id)}">
     <div class="cat-p-row ${selId===g.id?'is-active':''}">
      <button type="button" class="tree-caret" data-a="toggleCfgTree" data-v="${esc(g.id)}" aria-label="展开或收起">${gOpen?'▾':'▸'}</button>
      <button type="button" class="cat-node-btn" data-a="editDirRule" data-v="${esc(g.id)}">
       <span class="cat-ico">${ic('folder-open',15)}</span>
       <span class="cat-name is-primary">${esc(g.name)}</span>
       <em class="cat-cnt">${gDocs}</em>
      </button>
      <button type="button" class="cat-add-btn" data-a="newFolderInParent" data-v="${esc(g.id)}" title="在此目录新增二级目录">+</button>
     </div>
     ${gOpen?`<div class="cat-c-list">${kids.map((c,ci)=>{
      const cr=dirRuleOf(c.id),cnt=live().filter(a=>a.folder===c.id).length
      return `<div class="cat-c-row ${selId===c.id?'is-active':''}" draggable="true" data-drag-folder="${esc(c.id)}">
       <button type="button" class="cat-node-btn" data-a="editDirRule" data-v="${esc(c.id)}">
        <span class="cat-name">${esc(c.name)}</span>
        ${!cr.inherited?'<span class="cat-custom-dot" title="已独立配置责权">独立</span>':''}
        <em class="cat-cnt">${cnt}</em>
       </button>
       <div class="cat-c-ops">
        ${ci>0?`<button type="button" data-a="moveFolderUp" data-v="${esc(c.id)}" title="上移">↑</button>`:''}
        ${ci<kids.length-1?`<button type="button" data-a="moveFolderDown" data-v="${esc(c.id)}" title="下移">↓</button>`:''}
       </div>
      </div>`
     }).join('')||'<small class="muted" style="padding:6px 12px;display:block">暂无二级目录</small>'}</div>`:''}
    </div>`
   }).join('')}</div>
  </div>`

  const rightInspector=`<section class="cat-inspector">
   <form data-f="saveDirRule" class="cat-form-stack">
    <input type="hidden" name="dirId" value="${esc(selId)}">
    <div class="panel cat-hero-card">
     <div class="cat-hero-top">
      <div style="flex:1;min-width:240px">
       <div class="row wrap" style="gap:6px;margin-bottom:8px">
        ${tag(isChild?'二级目录':'一级目录',isChild?'blue':'purple')}
        ${isChild?`<span class="muted" style="font-size:12.5px">隶属：${esc(selObj?.parentName||'')}</span>`:`<span class="muted" style="font-size:12.5px">包含 ${selObj?.children?.length||0} 个二级目录</span>`}
        ${pendingCnt?tag(pendingCnt+' 条待审核','orange'):''}
       </div>
       <div class="cat-base-box" style="background:#f8fbff;border:1px solid #dbeafe;border-radius:10px;padding:10px 12px">
        <div class="between wrap" style="gap:6px;margin-bottom:6px"><b style="font-size:12.5px;color:#1d4ed8">基础信息（目录名称与归属一级）</b><small class="muted" id="catAutoSaveTip">改名离开输入框或切换归属一级自动保存</small></div>
        <div class="row wrap" style="gap:10px;align-items:center">
         <input type="text" name="dirName" class="cat-name-inp" value="${esc(selObj?.name||'')}" aria-label="目录名称">
         ${isChild?`<select name="parentId" class="cat-parent-sel" title="调整所属一级目录">${tree.map(g=>`<option value="${esc(g.id)}" ${selObj?.parent===g.id?'selected':''}>归属一级：${esc(g.name)}</option>`).join('')}</select>`:''}
         <button type="submit" class="outline slim">${ic('check',14)}保存名称</button>
        </div>
       </div>
      </div>
      <div class="row wrap" style="gap:8px;align-items:center">
       <div class="cat-kpi"><b>${liveDocs.length}</b><small>生效知识</small></div>
       ${btn('dirImpactModal','影响面','git-compare-arrows','outline slim',selId)}
       ${isChild?btn('pickTemplateInFolder','在此新建','plus','primary slim',selId):''}
       ${isChild&&(db.customFolders||[]).some(x=>x.id===selId)?btn('delCustomFolder','删除','trash-2','link err',selId):''}
      </div>
     </div>
    </div>

    <div class="panel cat-card">
     <div class="between wrap" style="gap:10px;margin-bottom:${locked?'12px':'14px'}">
      <div>
       <b style="font-size:15px">目录负责人</b>
       <small class="muted" style="display:block;margin-top:2px">明确本目录管理员，负责人默认承担内容审批兜底与异常升级</small>
      </div>
      ${isChild?(locked
       ?`<div class="row" style="gap:8px">${tag('继承一级「'+r.parentName+'」','gray')}${btn('enableDirCustomRule','改为独立配置','settings-2','outline slim',selId)}</div>`
       :`<div class="row" style="gap:8px">${tag('本目录独立配置','blue')}${btn('resetDirInherit','恢复继承一级','rotate-ccw','link subtle',selId)}</div>`
      ):''}
     </div>
     ${locked?`<div class="cat-inherit-banner">
      <div class="cat-inherit-grid">
       <div><small class="muted">主负责人</small><b>${esc(r.owner)}</b></div>
       <div><small class="muted">审批流</small><b>${esc(flowObj.short)}</b></div>
       <div><small class="muted">编写权限</small><b>${esc(scopeTextSummary(r.editScope))}</b></div>
       <div><small class="muted">查阅范围</small><b>${esc(scopeTextSummary(r.viewScopeObj))}</b></div>
       <div><small class="muted">创作字段与免审</small><b>${r.enableCars?'含车型':'无车型'} · ${r.requireEndDate?'必填有效期':'有效期选填'} · ${r.minorAutoPublish?'轻量修订免审':'修订需审'}</b></div>
      </div>
     </div>`:`
     <div style="max-width:420px">
      ${field('主负责人（目录管理员）',`<select name="owner" data-a-change="autoSaveDirRule">${DIR_OWNER_CANDIDATES.map(o=>`<option value="${esc(o)}" ${r.owner===o?'selected':''}>${esc(o)}</option>`).join('')}</select>`)}
     </div>
     <div style="margin-top:12px">
      <small class="muted" style="display:block;margin-bottom:6px">协管员（可选，协助维护目录与审批兜底）</small>
      <div class="row wrap" style="gap:6px">${DIR_OWNER_CANDIDATES.filter(o=>o!==r.owner).map(o=>{
       const on=(r.coOwners||[]).includes(o),short=o.split('（')[0]
       return `<button type="button" class="chkchip ${on?'is-on':''}" data-a="toggleDirCoOwner" data-v="${esc(selId+'|'+o)}">${on?ic('check',12):''}${esc(short)}</button>`
      }).join('')}</div>
     </div>
     ${!isChild&&selObj?.children?.length?`<div class="cat-child-strip"><small class="muted">下属子目录继承状态：</small>${selObj.children.map(c=>{
      const cr=dirRuleOf(c.id)
      return `<button type="button" class="cat-mini-pill ${cr.inherited?'':'is-custom'}" data-a="editDirRule" data-v="${esc(c.id)}">${esc(c.name)}${cr.inherited?'':' · 独立'}</button>`
     }).join('')}</div>`:''}
     `}
    </div>

    ${locked?'':`<div class="panel cat-card">
     <div class="between wrap" style="margin-bottom:14px">
      <div>
       <b style="font-size:15px">目录权限与审批规则</b>
       <small class="muted" style="display:block;margin-top:2px">按组织岗位体系（4 渠道 · ${ORG_TOTAL_POS} 岗）配置编写、审批与查阅边界</small>
      </div>
     </div>

     <div class="cat-perm-list">
      <div class="cat-perm-row">
       <div class="cat-perm-label">
        <i class="tile blue cat-perm-ico">${ic('square-pen',15)}</i>
        <div><b>编写与维护</b><small class="muted">新建、修订与下线</small></div>
       </div>
       <div class="cat-perm-val">
        <div class="cat-scope-chips">${editSum.chips.map(ch=>`<span class="cat-scope-chip is-${ch.kind}"><span>${esc(ch.label)}${ch.kind!=='pos'&&ch.kind!=='all'?` <em>(${ch.count}岗)</em>`:''}</span>${ch.kind!=='all'?`<button type="button" data-a="rmDirScopeChip" data-v="${esc(selId+'|edit|'+ch.kind+'|'+ch.key)}" aria-label="移除">${ic('x',12)}</button>`:''}</span>`).join('')||'<span class="muted">未配置</span>'}</div>
       </div>
       <div class="cat-perm-act">
        <small class="muted">覆盖 ${editSum.total} 岗</small>
        <button type="button" class="outline slim" data-a="openPosPicker" data-v="${esc(selId+'|edit')}">选择岗位</button>
       </div>
      </div>

      <div class="cat-perm-row">
       <div class="cat-perm-label">
        <i class="tile purple cat-perm-ico">${ic('circle-check-big',15)}</i>
        <div><b>审核与发布</b><small class="muted">强制不可自审</small></div>
       </div>
       <div class="cat-perm-val">
        <div class="row wrap" style="gap:6px;margin-bottom:8px">
         ${Object.values(APPROVAL_FLOWS).map(fl=>`<button type="button" class="chip ${r.approvalFlow===fl.id?'selected':''}" data-a="setDirFlow" data-v="${esc(selId+'|'+fl.id)}">${esc(fl.short)}</button>`).join('')}
        </div>
        <div class="cat-flow-inline">${flowObj.steps.map((s,i)=>`<span><em>${i+1}</em>${esc(s.label)}</span>`).join('<i class="cat-flow-sep">→</i>')}</div>
        <div class="row wrap" style="gap:6px;margin-top:8px">
         ${REVIEW_ROLE_POOL.map(role=>{
          const on=r.reviewRoles.includes(role)
          return `<button type="button" class="chkchip ${on?'is-on':''}" data-a="toggleDirReviewRole" data-v="${esc(selId+'|'+role)}">${on?ic('check',12):''}${esc(role)}</button>`
         }).join('')}
        </div>
       </div>
       <div class="cat-perm-act">
        <small class="muted">${flowObj.steps.length} 级节点</small>
       </div>
      </div>

      <div class="cat-perm-row">
       <div class="cat-perm-label">
        <i class="tile teal cat-perm-ico">${ic('eye',15)}</i>
        <div><b>查阅范围</b><small class="muted">知识阅读与AI检索</small></div>
       </div>
       <div class="cat-perm-val">
        <div class="row wrap" style="gap:6px;margin-bottom:8px">
         ${btn('setDirViewScope',`全员可见（${ORG_TOTAL_POS} 岗）`,'','chip '+(r.viewScope==='all'?'selected':''),selId+'|all')}
         ${btn('setDirViewScope','指定渠道 / 岗位','','chip '+(r.viewScope==='custom'?'selected':''),selId+'|custom')}
        </div>
        ${r.viewScope==='all'
         ?`<small class="muted">销售、交付、服务、总部 4 大渠道共 ${ORG_TOTAL_POS} 个内部岗位均可查阅及被 AI 检索命中。</small>`
         :`<div class="cat-scope-chips">${viewSum.chips.map(ch=>`<span class="cat-scope-chip is-${ch.kind}"><span>${esc(ch.label)}${ch.kind!=='pos'&&ch.kind!=='all'?` <em>(${ch.count}岗)</em>`:''}</span><button type="button" data-a="rmDirScopeChip" data-v="${esc(selId+'|view|'+ch.kind+'|'+ch.key)}" aria-label="移除">${ic('x',12)}</button></span>`).join('')||'<span class="muted">尚未指定岗位，点击右侧选择</span>'}</div>`}
       </div>
       <div class="cat-perm-act">
        <small class="muted">${viewSum.total} / ${ORG_TOTAL_POS} 岗</small>
        <button type="button" class="outline slim" data-a="openPosPicker" data-v="${esc(selId+'|view')}">选择岗位</button>
       </div>
      </div>
     </div>
    </div>

    <div class="panel cat-card">
     <div class="between wrap" style="margin-bottom:14px">
      <div>
       <b style="font-size:15px">创作与发布默认规则</b>
       <small class="muted" style="display:block;margin-top:2px">新建归入本目录的知识自动继承以下默认值与必填开关，减少一线作者手动填表</small>
      </div>
     </div>
     <div class="cat-perm-list">
      <div class="cat-perm-row">
       <div class="cat-perm-label">
        <i class="tile orange cat-perm-ico">${ic('sparkles',15)}</i>
        <div><b>默认分发与权威度</b><small class="muted">新建草稿自动继承</small></div>
       </div>
       <div class="cat-perm-val">
        <div class="row wrap" style="gap:6px;margin-bottom:8px">
         ${[['ai','AI 搜问'],['study','学堂教材'],['retail_topic','零售专题']].map(([sc,lb])=>{
          const on=(r.defaultScenes||[]).includes(sc)
          return `<button type="button" class="chkchip ${on?'is-on':''}" data-a="toggleDirDefScene" data-v="${esc(selId+'|'+sc)}">${on?ic('check',12):''}${esc(lb)}</button>`
         }).join('')}
        </div>
        <div class="row wrap" style="gap:8px;align-items:center">
         <select name="defaultAuthority" data-a-change="autoSaveDirRule" style="width:auto;min-width:140px">
          <option value="official" ${r.defaultAuthority==='official'?'selected':''}>默认权威：官方口径</option>
          <option value="standard" ${r.defaultAuthority==='standard'?'selected':''}>默认权威：标准规范</option>
          <option value="experience" ${r.defaultAuthority==='experience'?'selected':''}>默认权威：一线经验</option>
         </select>
         <select name="defaultReviewCycle" data-a-change="autoSaveDirRule" style="width:auto;min-width:140px">
          ${[30,60,90,180,365].map(c=>`<option value="${c}" ${+(r.defaultReviewCycle||90)===c?'selected':''}>默认复核：${c} 天</option>`).join('')}
         </select>
         <select name="knowledgeTemplateId" data-a-change="autoSaveDirRule" style="width:auto;min-width:160px">
          <option value="" ${!r.knowledgeTemplateId?'selected':''}>默认知识模板：不限定</option>
          ${(typeof templatesAll==='function'?templatesAll():[]).map(t=>`<option value="${esc(t.id)}" ${r.knowledgeTemplateId===t.id?'selected':''}>默认模板：${esc(t.name)}</option>`).join('')}
         </select>
        </div>
       </div>
       <div class="cat-perm-act"><small class="muted">自动带入</small></div>
      </div>

      <div class="cat-perm-row">
       <div class="cat-perm-label">
        <i class="tile teal cat-perm-ico">${ic('settings-2',15)}</i>
        <div><b>字段开关与发布防呆</b><small class="muted">控制编辑器展示与免审</small></div>
       </div>
       <div class="cat-perm-val">
        <div class="row wrap" style="gap:6px">
         <button type="button" class="chkchip ${r.enableCars?'is-on':''}" data-a="toggleDirAuthFlag" data-v="${esc(selId+'|enableCars')}">${r.enableCars?ic('check',12):''}启用适用车型字段</button>
         <button type="button" class="chkchip ${r.requireEndDate?'is-on':''}" data-a="toggleDirAuthFlag" data-v="${esc(selId+'|requireEndDate')}">${r.requireEndDate?ic('check',12):''}强制填写失效日期</button>
         <button type="button" class="chkchip ${r.requireRef?'is-on':''}" data-a="toggleDirAuthFlag" data-v="${esc(selId+'|requireRef')}">${r.requireRef?ic('check',12):''}强制填写依据来源</button>
         <button type="button" class="chkchip ${r.minorAutoPublish?'is-on':''}" data-a="toggleDirAuthFlag" data-v="${esc(selId+'|minorAutoPublish')}">${r.minorAutoPublish?ic('check',12):''}轻量修订免审直发（抄送负责人）</button>
        </div>
       </div>
       <div class="cat-perm-act"><small class="muted">即时生效</small></div>
      </div>
     </div>
    </div>`}
   </form>

   <div class="panel cat-card">
    <div class="between" style="margin-bottom:8px">
     <b style="font-size:15px">本目录生效知识（${liveDocs.length}）</b>
     ${btn('go','前往知识库管理筛选 →','','link blueText','manage')}
    </div>
    ${liveDocs.length?liveDocs.slice(0,5).map(a=>{
     const tpl=tplOf(a)
     return `<div class="docrow"><button class="doc" data-a="doc" data-v="${a.id}"><i class="tile ${palette[Math.max(0,Object.keys(types).indexOf(a.type))%palette.length]}">${ic(types[a.type]||'book-open',18)}</i><div><div class="doctitle"><b>${esc(a.title)}</b>${tag(tpl.badge,tpl.color)}</div><div class="meta"><span>KB-${a.id}</span><i></i><span>v${esc(a.v)}</span><i></i><span>${esc(a.owner)}</span></div></div></button>${btn('edit','编辑','pencil-line','outline slim',a.id)}</div>`
    }).join(''):'<p class="muted" style="padding:10px 0;margin:0">该目录下暂无已发布知识。</p>'}
   </div>
  </section>`

  mainBody=`<div class="cat-workbench">${leftTree}${rightInspector}</div>`
 }else if(sub==='tags'){
  const tagQ=norm(view.cfgTagQ||'')
  const selTagHit=(view.cfgTagId&&findTagNode(view.cfgTagId))||(tagTrees[0]?findTagNode(tagTrees[0].id):null)
  const selTagId=selTagHit?.node?.id||''

  const leftTagTree=`<div class="panel cat-tree-pane">
   <div class="between" style="margin-bottom:10px;gap:6px">
    <b>自定义标签树</b>
    <button type="button" class="link blueText" data-a="newTagRoot">+ 一级专题</button>
   </div>
   <div class="tree-search">${ic('search',14)}<input type="text" data-k="cfgTagQ" value="${esc(view.cfgTagQ||'')}" placeholder="搜索任意层级标签名称…"></div>
   <div class="cat-tree-hint"><small class="muted">支持多个专题根，最多 4 级（一级～四级）</small></div>
   <div class="cat-tree-list">${tagTrees.length?renderTagTreeNodes(tagTrees,selTagId,tagQ,1):'<small class="muted" style="padding:12px">暂无自定义标签，点击右上角新增一级专题</small>'}</div>
  </div>`

  const rightTagDetail=selTagHit?`<section class="cat-inspector">
   <form data-f="saveTagNodeDetail" class="panel cat-hero-card">
    <input type="hidden" name="tagId" value="${esc(selTagHit.node.id)}">
    <div class="cat-hero-top">
     <div style="flex:1;min-width:240px">
      <div class="row wrap" style="gap:6px;margin-bottom:8px;align-items:center">
       ${tag(`L${selTagHit.level} · ${['','一级专题根','二级标签','三级标签','四级末梢标签'][selTagHit.level]}`,selTagHit.level===1?'purple':selTagHit.level===2?'blue':selTagHit.level===3?'teal':'orange')}
       <span class="muted" style="font-size:12.5px">${selTagHit.path.map(x=>esc(x.name)).join(' / ')}</span>
      </div>
      <div class="row wrap" style="gap:10px;align-items:center">
       <input type="text" name="name" class="cat-name-inp" value="${esc(selTagHit.node.name)}" aria-label="标签名称">
       <button type="submit" class="outline slim">${ic('check',14)}保存名称</button>
      </div>
      ${selTagHit.level===1?`<div style="margin-top:10px;max-width:520px">${input('desc',selTagHit.node.desc||'','填写该专题标签体系的适用说明（可选）')}</div>`:''}
     </div>
     <div class="row wrap" style="gap:8px;align-items:center">
      ${selTagHit.level<4?btn('newTagChild',`新增 L${selTagHit.level+1} 标签`,'plus','primary slim',selTagHit.node.id):tag('已达最大层级（4 级）','gray')}
      ${btn('delTagNode','删除','trash-2','link err',selTagHit.node.id)}
     </div>
    </div>
   </form>

   <div class="panel cat-card">
    <div class="between wrap" style="gap:10px;margin-bottom:12px">
     <div>
      <b style="font-size:15px">${selTagHit.level<4?`下级标签（L${selTagHit.level+1} · 共 ${(selTagHit.node.children||[]).length} 项）`:'四级末梢标签说明'}</b>
      <small class="muted" style="display:block;margin-top:2px">${selTagHit.level<4?'可直接在此快速追加下级标签，或点击任意下级进入继续展开':'当前已到第 4 级，可直接在知识编辑时按完整路径打标'}</small>
     </div>
    </div>
    ${selTagHit.level<4?`
     <form data-f="addInlineChildTag" class="row wrap" style="gap:8px;margin-bottom:14px">
      <input type="hidden" name="parentId" value="${esc(selTagHit.node.id)}">
      <input type="text" name="childName" placeholder="输入新的 L${selTagHit.level+1} 标签名称，回车即可添加…" style="flex:1;min-width:220px;max-width:380px">
      <button type="submit" class="outline slim">${ic('plus',14)}快速添加</button>
     </form>
     ${(selTagHit.node.children||[]).length?`<div class="tag-child-grid">${selTagHit.node.children.map(ch=>`<div class="tag-child-card">
      <button type="button" class="tag-child-main" data-a="selectTagNode" data-v="${esc(ch.id)}">
       <span class="tag-lv-pill is-l${selTagHit.level+1}">L${selTagHit.level+1}</span>
       <b>${esc(ch.name)}</b>
       <small class="muted">${(ch.children||[]).length?`${ch.children.length} 个下级`:selTagHit.level+1<4?'暂无下级':'末梢'}</small>
      </button>
      <div class="row" style="gap:4px">
       ${selTagHit.level+1<4?`<button type="button" class="link blueText" data-a="newTagChild" data-v="${esc(ch.id)}">+ L${selTagHit.level+2}</button>`:''}
       <button type="button" class="link err" data-a="delTagNode" data-v="${esc(ch.id)}">删除</button>
      </div>
     </div>`).join('')}</div>`:'<p class="muted" style="margin:4px 0 0">当前暂无下级标签。</p>'}
    `:`<div class="cat-inherit-banner"><small class="muted">完整标签路径</small><div style="margin-top:4px;font-weight:600;color:var(--ink)">${selTagHit.path.map(x=>esc(x.name)).join('  /  ')}</div></div>`}
   </div>
  </section>`:`<section class="panel cat-card">${empty('点击左上角「+ 一级专题」创建自定义标签体系')}</section>`

  mainBody=`<div class="cat-workbench">${leftTagTree}${rightTagDetail}</div>`
 }else{
  const chF=view.orgPosCh||'全部'
  const tpF=view.orgPosType||'全部'
  const pq=norm(view.orgPosQ||'')
  const availTypes=(chF==='全部'?ORG_CHANNELS:ORG_CHANNELS.filter(c=>c.channel===chF)).flatMap(c=>c.types)
  const filtered=ORG_POSITIONS.filter(p=>{
   if(chF!=='全部'&&p.channel!==chF)return false
   if(tpF!=='全部'&&p.typeKey!==tpF)return false
   if(pq&&!norm(p.name+p.type+p.channel).includes(pq))return false
   return true
  })
  const pg=paginate(filtered,'orgPosPg',15)
  const allFolders=flatFolders()
  const dirViewSets=allFolders.map(f=>resolveScopeSet(dirRuleOf(f.id).viewScopeObj))
  const dirEditSets=allFolders.map(f=>resolveScopeSet(dirRuleOf(f.id).editScope))

  mainBody=`<section class="panel cat-card">
   <div class="between wrap" style="gap:10px;margin-bottom:14px">
    <div>
     <b>岗位权限反查（${ORG_TOTAL_POS} 岗）</b>
     <small class="muted" style="display:block;margin-top:3px">按渠道与二级岗位（岗位类型 → 岗位名称）反查各岗位当前可查阅与可编写的知识目录</small>
    </div>
    <form class="inlineform" data-f="orgPosSearch">${input('q',view.orgPosQ||'','搜索岗位名称或类型…')}<button aria-label="搜索">${ic('search',15)}</button></form>
   </div>
   <div class="row wrap" style="gap:8px;margin-bottom:14px">
    ${['全部',...ORG_CHANNELS.map(c=>c.channel)].map(ch=>{
     const cnt=ch==='全部'?ORG_TOTAL_POS:ORG_CHANNELS.find(x=>x.channel===ch).count
     return `<button type="button" class="chip ${chF===ch?'selected':''}" data-a="orgPosCh" data-v="${esc(ch)}">${esc(ch)} (${cnt})</button>`
    }).join('')}
    <select data-k="orgPosType" aria-label="按岗位类型筛选" style="width:auto;min-width:190px">
     <option value="全部" ${tpF==='全部'?'selected':''}>全部岗位类型（${availTypes.length} 类）</option>
     ${availTypes.map(t=>`<option value="${esc(t.key)}" ${tpF===t.key?'selected':''}>${chF==='全部'?esc(t.channel)+' · ':''}${esc(t.type)} (${t.count})</option>`).join('')}
    </select>
   </div>
   <div class="tblwrap"><table class="cms-table">
    <thead><tr><th style="width:90px">渠道</th><th style="width:190px">岗位类型（一级）</th><th>岗位名称（二级）</th><th style="width:120px">可查阅目录</th><th style="width:120px">可编写目录</th><th style="width:120px;text-align:right">操作</th></tr></thead>
    <tbody>${pg.slice.map(p=>{
     const chColor=ORG_CHANNELS.find(c=>c.channel===p.channel)?.color||'gray'
     const vCnt=dirViewSets.filter(s=>s.has(p.name)).length
     const eCnt=dirEditSets.filter(s=>s.has(p.name)).length
     return `<tr>
      <td>${tag(p.channel,chColor)}</td>
      <td>${esc(p.type)}</td>
      <td><b>${esc(p.name)}</b>${p.core?`<span class="pos-core-dot" style="margin-left:6px">常用</span>`:''}</td>
      <td>${vCnt} / ${allFolders.length}</td>
      <td>${eCnt?tag(eCnt+' 个目录','blue'):'<span class="muted">仅查阅</span>'}</td>
      <td style="text-align:right"><button type="button" class="link blueText" data-a="viewOrgPosDirs" data-v="${esc(p.name)}">查看目录</button></td>
     </tr>`
    }).join('')}</tbody>
   </table></div>
   ${pg.barHtml}
  </section>`
 }

 const headActions=sub==='dirs'
  ?row(btn('newPrimaryFolderModal','新增一级目录','plus','outline'),btn('newFolderModal','新增二级目录','plus','primary'))
  :(sub==='tags'?btn('newTagRoot','新增一级专题标签','plus','primary'):'')

 return pageHead('目录与标签','维护知识归口目录、岗位权限与多级自定义专题标签。',headActions)+
 `<div class="cat-tabs-bar">
  <div class="tabs">
   <button type="button" class="${sub==='dirs'?'chosen':''}" data-a="cfgTab" data-v="dirs">${ic('list-tree',15)}目录管理 <small>(${tree.length} 一级 · ${totalFolders} 二级)</small></button>
   <button type="button" class="${sub==='tags'?'chosen':''}" data-a="cfgTab" data-v="tags">${ic('tags',15)}自定义标签 <small>(${tagTrees.length} 专题 · ${totalTags} 项)</small></button>
   <button type="button" class="${sub==='pos'?'chosen':''}" data-a="cfgTab" data-v="pos">${ic('users',15)}岗位权限反查 <small>(${ORG_TOTAL_POS} 岗)</small></button>
  </div>
  ${btn('go','前往知识库管理 '+ic('chevron-right',14),'','link subtle','manage')}
 </div>`+
 mainBody
}

/* ---------- 1. 培训总览与课题（总览与待办 ｜ 课题池） ---------- */
function trainHomePage(){
 const mainTab=view.thMain==='topics'?'topics':'home'
 const sub=view.thSub==='overview'?'overview':'work'
 const expertView=isExpert()
 const pendTopics=(db.topicsPool||[]).filter(t=>t.flow=='待评估')
 const unpubCls=db.classes.filter(c=>canPublishAsset(c)&&c.published===false)
 const unpubDr=(db.drills||[]).filter(d=>canPublishAsset(d)&&!d.published)
 const ensScope=db.enrollments.filter(enrollmentInScope)
 const pendApps=ensScope.filter(e=>e.status=='待审批'||e.status=='取消待审')
 const openRem=(db.remedials||[]).filter(r=>!r.done&&personInScope(r.person))
 const ovRem=openRem.filter(r=>r.due<today())
 const coachScope=db.storeCoaching.filter(coachingInScope)
 const waitClose=db.projects.filter(p=>p.status=='待结项')
 const gapKps=db.kps.filter(k=>k.status!=='planned'&&kpAssets(k.id).missing.length>0)
 const activeKps=db.kps.filter(k=>k.status!=='planned')
 const plannedKps=db.kps.filter(k=>k.status==='planned')
 const pubCnt=db.classes.filter(c=>canPublishAsset(c)&&c.published!==false).length+(db.drills||[]).filter(d=>canPublishAsset(d)&&d.published!==false).length

 const allChainNodes=[
  ['01 发现问题','课题池',`${(db.topicsPool||[]).length} 个`,`${pendTopics.length} 待评估`,'topics'],
  ['02 知识备料','知识点与备料',`${db.kps.length} 点`,`${gapKps.length} 个有缺口`,'kp'],
  ...(maySeePage('publish')?[['03 定稿上架','课程与演练上架队列',`${pubCnt} 已上架`,`${unpubCls.length+unpubDr.length} 待上架`,'publish']]:[]),
  ['04 组织实施','学习项目',`${db.projects.length} 项目`,`${pendApps.length} 待审 · ${openRem.length} 补训`,'projects'],
  ['05 门店落地','门店辅导',`${(db.storeCases||[]).filter(coachingInScope).filter(c=>c.stage!=='已结项').length} 家在途`,`${coachScope.length} 条观察`,'storeCoach'],
  ['06 效果闭环','学情与效果',`${db.projects.filter(p=>p.status=='已结项').length} 已结项`,`${waitClose.length} 待结项`,'stats']
 ]
 const chainNodes=expertView?allChainNodes.filter(x=>x[4]==='kp'||x[4]==='publish'):allChainNodes

 const topTabsBar=`<div class="panel sub-nav-bar"><div class="between wrap" style="gap:8px"><div class="tabs">${[
  ['home','总览与待办'],
  ['topics',`课题池 (${(db.topicsPool||[]).length}${pendTopics.length?' · '+pendTopics.length+' 待评估':''})`]
 ].map(([k,l])=>btn('thMain',l,'',mainTab===k?'chosen':'',k)).join('')}</div><small class="muted">${mainTab==='topics'?'汇聚区域高频搜索、讲车盲区与工单问题，评估后一键转项目或补 QA':'串联课题发现、备料上架、项目实施、门店辅导与效果闭环'}</small></div></div>`

 if(mainTab==='topics'){
  return pageHead('培训总览','汇聚场景化讲车、区域高频搜索、新人训成绩与一线盲区问题，评估后转为学习项目或知识补齐。',row(isHQ()?btn('newTopicModal','提报课题','plus','primary'):'',isHQ()?btn('newProjModal','新建学习项目','plus','outline'):''))+
  regionScopeBarHtml()+
  topTabsBar+
  topicsContentHtml()
 }

 const tabs=[['work','今日待办'],['overview','闭环总览']]
 let body=''
 if(sub=='work'){
  const allTasks=typeof syncTrainingTasks==='function'?syncTrainingTasks():(db.tasks||[])
  const todos=allTasks
   .filter(t=>typeof trainTaskVisibleInHome==='function'?trainTaskVisibleInHome(t):(isTaskOpen(t)&&t.domain==='train'))
   .map(t=>{
    const isRev=['review_course','review_question','review_drill'].includes(t.type)
    return {
     taskId:t.id,
     grp:t.trainGroup||(isRev?'换版复核':'审批与补训'),
     tag:t.trainTag||(TASK_TYPE_META[t.type]?.label||'待办'),
     color:t.trainColor||(TASK_TYPE_META[t.type]?.color||'blue'),
     title:t.title,
     meta:`${t.detail||''} · 责任人：${t.assignee||'培训运营负责人'} · 截止 ${t.dueAt||'-'}`,
     act:t.trainAct||'go',
     v:t.trainActVal!==undefined?t.trainActVal:(isRev?'ticket':'tasks'),
     label:t.trainActLabel||'去处理'
    }
   })
  const fGrp=view.thGrp||'全部'
  const grps=['全部','管理决策','定稿待上架','审批与补训','效果结项','换版复核']
  const matchGrp=x=>fGrp==='全部'||x.grp===fGrp||(fGrp==='管理决策'&&['定稿待上架','审批与补训','效果结项','换版复核'].includes(x.grp)&&!/本人复测|本人学习|我的补训/.test(x.title))
  const list=todos.filter(matchGrp)
  const pg=paginate(list,'thPg',10)
  const expertCards=expertView?`<div class="twocol" style="margin-bottom:12px"><div class="subcard"><div class="between"><b>本专业知识点备料</b>${tag(gapKps.length+' 个待补','orange')}</div><p class="muted" style="margin:6px 0 10px">维护本专业关联知识与题库、课程备料。</p>${btn('go','进入知识点备料','arrow-right','primary slim','kp')}</div><div class="subcard"><div class="between"><b>换版复核</b>${tag(todos.filter(x=>x.grp==='换版复核').length+' 项待复核','blue')}</div><p class="muted" style="margin:6px 0 10px">核对源知识换版后的关联教学资产。</p>${btn('go','查看换版复核工单','arrow-right','outline slim','ticket')}</div></div>`:''
  body=section('待处理事项（与任务中心实时同步 · 聚焦管理决策）',expertCards+`<p class="muted" style="margin:0 0 10px;font-size:12.5px">分工说明：任务中心收本人需立即办结的强待办；此处聚合上架、审批、结项与换版复核等团队管理决策事项。</p><div class="between wrap" style="gap:8px;margin-bottom:12px"><div class="row wrap">${grps.map(g=>{const n=g=='全部'?todos.length:g=='管理决策'?todos.filter(x=>['定稿待上架','审批与补训','效果结项','换版复核'].includes(x.grp)).length:todos.filter(x=>x.grp==g).length;return btn('thGrp',`${g} (${n})`,'','chip '+(fGrp==g?'selected':''),g)}).join('')}</div>${btn('go','在任务中心查看全部 →','clipboard-check','link blueText','tasks')}</div>`+
   (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:105px">分类</th><th>事项内容</th><th style="width:110px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(x=>`<tr><td>${tag(x.tag,x.color)}</td><td><b>${esc(x.title)}</b><div class="muted" style="font-size:12px;margin-top:3px">${esc(x.meta)}</div></td><td style="text-align:right">${btn(x.act,x.label,'arrow-right','outline slim',x.v)}</td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('今日待办已全部处理完毕')))
 }else{
  const grads=ensScope.filter(e=>e.grad).length
  const activeEns=ensScope.filter(e=>!['已取消','待审批','候补'].includes(e.status))
  const rdyVals=people.map((p,i)=>p[1]==='总部运营'||p[1]==='区域培训老师'||!personInScope(i)?null:calcReadiness(i).val).filter(v=>v!=null)
  const avgRdy=rdyVals.length?Math.round(rdyVals.reduce((a,b)=>a+b,0)/rdyVals.length):0
  const topGaps=[...gapKps].sort((a,b)=>{const ra=a.level==='redline'?0:1,rb=b.level==='redline'?0:1;return ra-rb||kpAssets(b.id).missing.length-kpAssets(a.id).missing.length}).slice(0,5)
  body=`<div class="kpis"><section class="panel"><div class="muted">${activeRegionScope()}平均就绪度</div><h1>${avgRdy||'—'} 分</h1><small>达标线 ${db.cfg?.passScore||80} 分</small></section><section class="panel"><div class="muted">学习项目结业</div><h1>${grads} / ${activeEns.length}</h1><small>${db.projects.length} 个学习项目</small></section><section class="panel"><div class="muted">知识点备料完整率</div><h1>${Math.round(100*(activeKps.length-gapKps.length)/Math.max(1,activeKps.length))}%</h1><small>${activeKps.length-gapKps.length} / ${activeKps.length} 点齐全（另有 ${plannedKps.length} 个规划中）</small></section><section class="panel"><div class="muted">待核销补训</div><h1>${openRem.length}</h1><small>逾期 ${ovRem.length} 项</small></section></div>`+
  section('红线 / 高缺口待补 Top 5',`<div class="between wrap" style="margin-bottom:8px;gap:8px"><small class="muted">仅展示最需优先补齐的 ${topGaps.length} 个缺口知识点，全量诊断请前往学情与效果。</small>${btn('goStatsKp','查看全部知识点诊断 ↗','arrow-right','primary slim')}</div><div class="table-wrap"><table class="cms-table kp-gap-top5-table"><thead><tr><th>知识点</th><th style="width:66px">知识</th><th style="width:108px">课程/项目</th><th style="width:150px">缺口状态</th><th style="width:86px;text-align:right">操作</th></tr></thead><tbody>${topGaps.map(k=>{const a=kpAssets(k.id);const cTotal=a.cls.length+a.prjs.length;const confQs=a.qs.filter(q=>q.reviewStatus!=='pending').length;const redGap=k.level==='redline'&&(!a.docs.length||!confQs);const stHtml=redGap?tag('红线待补','red'):tag(a.missing.join('·')||'待补','orange');return `<tr data-gap-kp="${esc(k.id)}"><td><div class="row wrap" style="gap:6px">${tag(k.id,'purple')}<b>${esc(k.name)}</b></div></td><td>${a.docs.length}</td><td title="课程 ${a.cls.length} · 项目 ${a.prjs.length}"><b>${cTotal}</b> <small class="muted">(${a.cls.length}+${a.prjs.length})</small></td><td>${stHtml}</td><td style="text-align:right">${btn('openKp','去补料','arrow-up-right','outline slim',k.id)}</td></tr>`}).join('')||'<tr><td colspan="5" style="text-align:center;padding:18px">当前所有启用知识点备料齐全</td></tr>'}</tbody></table></div>`)
 }

 return pageHead('培训总览',expertView?'聚焦本专业知识点备料、定稿上架与换版复核。':'串联课题发现、备料上架、项目实施、门店辅导与效果闭环。',row(btn('trainRulesModal','ⓘ 口径说明','info','outline slim'),...(!expertView?[isHQ()?btn('newTopicModal','提报课题','plus','outline'):'',isHQ()?btn('newProjModal','新建学习项目','plus','primary'):'']:[]).filter(Boolean)))+
 (expertView?'':regionScopeBarHtml())+
 topTabsBar+
 `<section class="panel"><div class="chain-bar">${chainNodes.map(([step,name,num,subt,pg])=>`<button type="button" class="chain-step" data-a="go" data-v="${pg}"><small>${step}</small><b>${name}</b><strong>${num}</strong><span>${subt}</span></button>`).join('')}</div></section>`+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('thSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function trainRulesModal(){
 openModal('三层边界与规则 · 口径说明',`<div class="twocol">
  <div class="subcard"><h4>1. 知识（归属知识管理）</h4><p class="muted" style="margin-top:6px">面向一线随时查用的单一事实来源（SOP、政策、高频 QA、话术卡、产品手册），按 5×19 归口目录维护并分版本发布。</p></div>
  <div class="subcard"><h4>2. 教学备料（挂在知识点下）</h4><p class="muted" style="margin-top:6px">由源知识加工出的课程、题库与情景演练，绑定源知识版本，在「知识点与备料 → 上架发布」确认上架后对一线可见。</p></div>
  <div class="subcard"><h4>3. 学习项目（组织实施）</h4><p class="muted" style="margin-top:6px">承载新人训、新品认证与专题考评，组合学习、练习、考试、检核、报名分班与情景演练节点推进结业。</p></div>
  <div class="subcard"><h4>4. 双圈雷达与补训核销</h4><p class="muted" style="margin-top:6px">对比理论学考与实战开口识别短板并派发补训，复测达标后自动核销。</p></div>
 </div><div class="modal-foot"><button type="button" class="primary" data-a="close">知道了</button></div>`,true)
}

/* ---------- 2. 课题池面板（已并入「培训总览与课题 → 课题池」Tab，保留 topicsPage 兼容） ---------- */
function topicsContentHtml(){
 const q=norm(view.tpQ||''),fl=view.tpFlow||'全部',pr=view.tpPri||'全部',srcF=view.tpSrc||'全部'
 const all=db.topicsPool||[]
 const srcOpts=['全部',...new Set(all.map(t=>t.src).filter(Boolean))]
 const list=all.filter(t=>(fl=='全部'||t.flow==fl)&&(pr=='全部'||t.priority==pr)&&(srcF=='全部'||t.src==srcF)&&(!q||norm(t.id+t.title+t.note+t.src+t.kp+t.metric+(t.projectId||'')).includes(q)))
 const pg=paginate(list,'tpPg',10)
 return `<section class="panel"><div class="between wrap" style="margin-bottom:12px"><div class="row">${['全部','待评估','已采纳','已忽略'].map(s=>{const n=s=='全部'?all.length:all.filter(x=>x.flow==s).length;return btn('tpFlow',`${s} (${n})`,'','chip '+(fl==s?'selected':''),s)}).join('')}<select data-k="tpSrc" aria-label="来源筛选">${srcOpts.map(o=>`<option value="${esc(o)}" ${o==srcF?'selected':''}>来源：${esc(o)}</option>`).join('')}</select><select data-k="tpPri" aria-label="优先级筛选">${['全部','高','中','低'].map(o=>`<option value="${o}" ${o==pr?'selected':''}>优先级：${o}</option>`).join('')}</select></div><form class="inlineform" data-f="tpSearch">${input('q',view.tpQ||'','搜索课题名称、来源或知识点')}<button aria-label="搜索">${ic('search')}</button></form></div>`+
 (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:260px">课题与痛点依据</th><th style="width:110px">关联 KP</th><th style="width:125px">来源</th><th style="width:82px">优先级</th><th style="width:85px">状态</th><th style="width:210px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(t=>`<tr><td><button type="button" class="link-title" data-a="viewTopic" data-v="${t.id}">${esc(t.title)}</button><div class="muted" style="font-size:12px;margin-top:3px">${esc(t.id)} · 目标：${esc(t.metric)} · ${esc(t.date)}</div></td><td>${t.kp?btn('openKp',t.kp,'','link blueText',t.kp):(isHQ()?btn('assignTopicKpModal','待归因 KP','','chip',t.id):tag('待归因 KP','orange'))}</td><td><small>${esc(t.src)}</small></td><td>${tag(t.priority,t.priority=='高'?'red':t.priority=='中'?'orange':'gray')}</td><td>${statusTag(t.flow)}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${t.flow=='待评估'&&isHQ()?row(btn('topicAdopt','立项','briefcase-business','primary slim',t.id),btn('topicToQa','补QA','','light slim',t.id),btn('topicIgnore','暂缓','','outline slim',t.id)):t.projectId?btn('goProjSub','看项目 '+t.projectId,'arrow-up-right','outline slim','list|'+t.projectId+'|'+t.id):btn('viewTopic','详情','','outline slim',t.id)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无匹配课题'))+`</section>`
}
function topicsPage(){
 view.thMain='topics'
 return trainHomePage()
}

function viewTopicModal(id){
 const t=(db.topicsPool||[]).find(x=>x.id==id)
 if(!t)return
 const kp=t.kp?db.kps.find(k=>k.id==t.kp):null
 openModal(`课题详情 · ${t.id}`,`<div class="row spacing">${statusTag(t.flow)}${tag('优先级 '+t.priority,t.priority=='高'?'red':'orange')}${t.kp?tag(t.kp,'purple'):tag('待归因 KP','orange')}<small class="muted">${esc(t.date)} · ${esc(t.src)}</small></div><h3>${esc(t.title)}</h3><p class="muted" style="margin-top:6px">目标岗位：${esc(t.positions.join('、'))} · 预期指标：${esc(t.metric)}</p>${kp?`<p class="muted">关联知识点：${esc(kp.id+' · '+kp.name)}</p>`:'<p class="muted">关联知识点：待运营补选归因 KP</p>'}<div class="summary spacing"><b>痛点证据与依据</b><p>${esc(t.note)}</p></div><div class="row spacing">${t.flow=='待评估'&&isHQ()?row(btn('topicAdopt','采纳并建学习项目','briefcase-business','primary',t.id),btn('topicToQa','先补微知识 QA','plus','light',t.id),btn('topicIgnore','暂缓','','outline',t.id)):t.projectId?btn('goProjSub','查看关联学习项目 '+t.projectId,'arrow-up-right','primary','list|'+t.projectId+'|'+t.id):''}${t.kp?btn('openKp','查看知识点','network','outline',t.kp):(isHQ()?btn('assignTopicKpModal','补选归因 KP','network','outline',t.id):'')}</div>`)
}
function assignTopicKpModal(id){
 if(!isHQ())return toast('仅总部运营可归因知识点')
 const t=(db.topicsPool||[]).find(x=>x.id==id)
 if(!t)return
 openModal(`补选归因知识点 · ${t.id}`,`<form data-f="saveTopicKp"><input type="hidden" name="id" value="${esc(t.id)}"><p class="muted" style="margin-top:0">${esc(t.title)}</p>${field('关联知识点 (KP)',`<select name="kp"><option value="">暂不归因</option>${(db.kps||[]).map(k=>`<option value="${esc(k.id)}" ${t.kp===k.id?'selected':''}>${esc(k.id)} · ${esc(k.name)}</option>`).join('')}</select>`)}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">保存归因</button></div></form>`)
}
function saveTopicKp(f){
 if(!isHQ())return toast('仅总部运营可归因知识点')
 const t=(db.topicsPool||[]).find(x=>x.id==f.id)
 if(!t)return
 t.kp=String(f.kp||'').trim()
 save();closeModal();render(true);toast(t.kp?'已归因至 '+t.kp:'已清除课题归因 KP')
}

/* ---------- 3. 上架发布队列（定稿 ≠ 上架 + 推荐位配置） ---------- */
const storeCatalog=()=>{
 const seen=new Set(),out=[]
 people.forEach((p,idx)=>{
  if(p[1]==='总部运营'||p[1]==='区域培训老师'||!p[2]||seen.has(p[2]))return
  seen.add(p[2]);out.push({store:p[2],city:p[3]||'',province:personProvince(idx),region:cityToRegion(p[3]||'')})
 })
 return out
}
function formatPushScope(sc){
 if(!sc||sc.mode==='all')return '全员（按岗位）'
 const parts=[]
 if(sc.regions?.length)parts.push('大区:'+sc.regions.join('/'))
 if(sc.stores?.length)parts.push('门店:'+sc.stores.length+'家')
 if(sc.people?.length)parts.push('个人:'+sc.people.length+'人')
 return parts.length?parts.join(' · '):'全员（按岗位）'
}
function pushScopeReachPreview(formEl){
 if(!formEl)return {count:0,stores:0}
 const mode=formEl.querySelector('input[name="mode"]:checked')?.value||'all'
 const regs=[...formEl.querySelectorAll('input[name^="reg_"]:checked')].map(el=>el.name.slice(4))
 const provs=[...formEl.querySelectorAll('input[name^="prov_"]:checked')].map(el=>el.name.slice(5))
 const ch=formEl.querySelector('[name="psChannel"]')?.value||'全部'
 const stType=formEl.querySelector('[name="psStoreType"]')?.value||'全部'
 const stores=[...formEl.querySelectorAll('input[name^="st_"]:checked')].map(el=>el.name.slice(3))
 const ppl=[...formEl.querySelectorAll('input[name^="per_"]:checked')].map(el=>+el.name.slice(4))
 const pasteTokens=String(formEl.querySelector('[name="psPaste"]')?.value||'').split(/[\n,，;\s]+/).map(s=>s.trim()).filter(Boolean)
 const matched=people.map((p,i)=>({p,i})).filter(({p,i})=>{
  if(p[1]==='总部运营'||p[1]==='区域培训老师')return false
  if(mode!=='custom')return true
  const sm=typeof storeMetaOf==='function'?storeMetaOf(p[2]):{region:cityToRegion(p[3]),province:personProvince(i),channel:'direct',storeType:'experience',code:''}
  const eid=typeof empIdFor==='function'?empIdFor(i):''
  if(pasteTokens.some(tk=>tk===eid||tk===p[0]||tk===sm.code||tk===p[2]))return true
  if(ppl.includes(i)||stores.includes(p[2]))return true
  if(regs.length&&regs.includes(sm.region))return true
  if(provs.length&&provs.includes(sm.province))return true
  if((ch!=='全部'||stType!=='全部')&&(ch==='全部'||sm.channel===ch)&&(stType==='全部'||sm.storeType===stType))return true
  return false
 })
 return {count:matched.length,stores:new Set(matched.map(x=>x.p[2]).filter(Boolean)).size}
}
function pushScopeReachCount(sc){
 const staff=people.map((p,i)=>({p,i})).filter(({p})=>p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 const mode=sc?.mode||'all'
 if(mode!=='custom')return {count:staff.length,stores:new Set(staff.map(x=>x.p[2]).filter(Boolean)).size}
 const regs=sc.regions||[],provs=sc.provinces||[],ch=sc.channel||'全部',stType=sc.storeType||'全部',stores=sc.stores||[],ppl=sc.people||[]
 const pasteTokens=String(sc.paste||'').split(/[\n,，;\s]+/).map(s=>s.trim()).filter(Boolean)
 const matched=staff.filter(({p,i})=>{
  const sm=typeof storeMetaOf==='function'?storeMetaOf(p[2]):{region:cityToRegion(p[3]),province:personProvince(i),channel:'direct',storeType:'experience',code:''}
  const eid=typeof empIdFor==='function'?empIdFor(i):''
  if(pasteTokens.some(tk=>tk===eid||tk===p[0]||tk===sm.code||tk===p[2]))return true
  if(ppl.includes(i)||stores.includes(p[2]))return true
  if(regs.length&&regs.includes(sm.region))return true
  if(provs.length&&provs.includes(sm.province))return true
  if((ch!=='全部'||stType!=='全部')&&(ch==='全部'||sm.channel===ch)&&(stType==='全部'||sm.storeType===stType))return true
  return false
 })
 return {count:matched.length,stores:new Set(matched.map(x=>x.p[2]).filter(Boolean)).size}
}
function openPushScopeModal(kind,id){
 const item=kind==='c'?classOf(+id):drillById(id)
 if(!item||!canPublishAsset(item))return toast('无权调整该内容的推送范围')
 const sc=item.pushScope||{mode:'all',regions:[],provinces:[],channel:'全部',storeType:'全部',stores:[],people:[],paste:''}
 const stores=storeCatalog()
 const staff=people.map((p,i)=>({p,i})).filter(({p})=>p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 const allProvs=[...new Set(staff.map(({i})=>personProvince(i)).filter(Boolean))]
 const initReach=pushScopeReachCount(sc)
 const initCnt=initReach.count,initStores=initReach.stores
 openModal('配置推送可见范围 · '+item.title,`<form data-f="savePushScope" class="ps-form"><input type="hidden" name="kind" value="${esc(kind)}"><input type="hidden" name="id" value="${esc(id)}"><div class="row spacing" style="margin-top:0"><label class="chkchip"><input type="radio" name="mode" data-k="psRule" value="all" ${sc.mode!=='custom'?'checked':''}>全员（按岗位默认）</label><label class="chkchip"><input type="radio" name="mode" data-k="psRule" value="custom" ${sc.mode==='custom'?'checked':''}>条件规则圈人 + 微调</label></div><div id="psReachBar" class="scope-reach" style="margin-bottom:10px">实时预计命中：<b>${initCnt}</b> 人 · <b>${initStores}</b> 家门店（直营/授权按下方规则生效）</div><div class="ps-custom-body">${field('1. 按大区 / 省分',`<div class="row wrap">${REGION_LIST.map(r=>`<label class="chkchip"><input type="checkbox" data-k="psRule" name="reg_${esc(r)}" ${(sc.regions||[]).includes(r)?'checked':''}>${esc(r)}</label>`).join('')}</div><div class="row wrap" style="margin-top:6px">${allProvs.map(pr=>`<label class="chkchip"><input type="checkbox" data-k="psRule" name="prov_${esc(pr)}" ${(sc.provinces||[]).includes(pr)?'checked':''}>${esc(pr)}</label>`).join('')}</div>`)}${field('2. 按渠道 / 门店类型',`<div class="twocol"><select name="psChannel" data-k="psRule"><option value="全部" ${(sc.channel||'全部')==='全部'?'selected':''}>全部渠道（直营 + 授权）</option><option value="direct" ${sc.channel==='direct'?'selected':''}>仅直营门店</option><option value="authorized" ${sc.channel==='authorized'?'selected':''}>仅授权经销</option></select><select name="psStoreType" data-k="psRule"><option value="全部" ${(sc.storeType||'全部')==='全部'?'selected':''}>全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}" ${sc.storeType===k?'selected':''}>${esc(v.label)}</option>`).join('')}</select></div>`)}${field('3. 批量粘贴工号 / 门店编码（支持逗号/换行分隔，自动并集命中）',`<textarea name="psPaste" data-k="psRule" rows="2" placeholder="例如：MI-10001, SH-JA-001, HZ-BJ-002">${esc(sc.paste||'')}</textarea>`)}${field('4. 搜索微调门店 / 人员（仅展示匹配项，告别全量平铺）',`<input type="search" data-k="psFilter" placeholder="输入店名、姓名、工号或城市过滤…" style="margin-bottom:6px"><div class="ps-mini-list"><div class="muted" style="font-size:11.5px;margin-bottom:4px">门店（${stores.length} 家）</div><div class="row wrap ps-pick-grid" data-ps-grid="store">${stores.map(s=>`<label class="chkchip" data-ps-lbl="${esc(norm(s.store+' '+s.city+' '+s.province+' '+s.region))}"><input type="checkbox" data-k="psRule" name="st_${esc(s.store)}" ${(sc.stores||[]).includes(s.store)?'checked':''}>${esc(s.store)}</label>`).join('')}</div><div class="muted" style="font-size:11.5px;margin:8px 0 4px">人员（${staff.length} 人）</div><div class="row wrap ps-pick-grid" data-ps-grid="person">${staff.map(({p,i})=>{const eid=typeof empIdFor==='function'?empIdFor(i):'';return `<label class="chkchip" data-ps-lbl="${esc(norm(p[0]+' '+eid+' '+p[1]+' '+p[2]))}"><input type="checkbox" data-k="psRule" name="per_${i}" ${(sc.people||[]).includes(i)?'checked':''}>${esc(p[0])}·${esc(p[1])}</label>`}).join('')}</div></div>`)}</div><button class="primary full spacing">保存推送可见范围</button></form>`,true)
}
function savePushScope(f,formEl){
 const item=f.kind==='c'?classOf(+f.id):drillById(f.id)
 if(!item||!canPublishAsset(item))return toast('无权修改')
 if(f.mode!=='custom'){
  item.pushScope={mode:'all',regions:[],provinces:[],channel:'全部',storeType:'全部',stores:[],people:[],paste:''}
 }else{
  const regions=REGION_LIST.filter(r=>formEl.querySelector(`input[name="reg_${CSS.escape(r)}"]`)?.checked)
  const provinces=[...formEl.querySelectorAll('input[name^="prov_"]:checked')].map(el=>el.name.slice(5))
  const channel=f.psChannel||'全部'
  const storeType=f.psStoreType||'全部'
  const paste=(f.psPaste||'').trim()
  const stores=storeCatalog().map(s=>s.store).filter(st=>formEl.querySelector(`input[name="st_${CSS.escape(st)}"]`)?.checked)
  const ppl=people.map((_,i)=>i).filter(i=>formEl.querySelector(`input[name="per_${i}"]`)?.checked)
  if(!regions.length&&!provinces.length&&channel==='全部'&&storeType==='全部'&&!paste&&!stores.length&&!ppl.length)return toast('指定范围至少设置 1 项条件（大区/省分/渠道/门店类型/名单）')
  item.pushScope={mode:'custom',regions,provinces,channel,storeType,stores,people:ppl,paste}
 }
 save();closeModal();render(true);toast('已更新推送可见范围：'+formatPushScope(item.pushScope))
}

function publishContentHtml(){
 const tab=view.pubTab||'wait',q=norm(view.pubQ||''),kpF=view.pubKp||'全部'
 const items=[
  ...db.classes.filter(c=>canPublishAsset(c)).map(c=>({kind:'场景课',ck:'c',key:'c:'+c.id,id:c.id,title:c.title,kps:c.kps||(c.kp?[c.kp]:[]),role:c.role,pushScope:c.pushScope,meta:`依据 KB-${c.k} v${c.v} · ${c.questions.length} 题 · 截止 ${c.due}`,published:c.published!==false,featured:!!c.featured})),
  ...(db.drills||[]).filter(canPublishAsset).map(d=>({kind:'情景演练',ck:'d',key:'d:'+d.id,id:d.id,title:d.title,kps:d.kps||[],role:d.label,pushScope:d.pushScope,meta:`${d.id} · ${d.turns.length} 轮对话 · 依据 KB-${d.k}`,published:d.published!==false,featured:!!d.featured}))
 ]
 const counts={
  wait:items.filter(x=>!x.published).length,
  on:items.filter(x=>x.published).length,
  feat:items.filter(x=>x.published&&x.featured).length,
  all:items.length
 }
 const filtered=items.filter(x=>{
  const tabOk=tab=='all'||(tab=='wait'?!x.published:tab=='on'?x.published:x.published&&x.featured)
  const kpOk=kpF=='全部'||x.kps.includes(kpF)
  return tabOk&&kpOk&&(!q||norm(x.title+x.kind+x.role+x.meta+x.kps.join('')).includes(q))
 })
 const pg=paginate(filtered,'pubPg',10)

 return `<div class="summary" style="margin:0"><div class="between wrap" style="gap:8px"><div><b>备料统一发布定位：课程与演练上架队列（场景课 · 情景演练定稿上架）</b><p style="margin:4px 0 0;font-size:12.5px">此处唯一承接挂在知识点下的场景课与情景演练定稿上架、推送范围与推荐位配置（题库题目在知识点下审核「确认入库」即生效，无需二次上架）；如需开展新人训、新品认证或带周期考评，请前往 ${btn('go','学习项目 →','','link blueText','projects')}</p></div><div class="row" style="gap:6px">${isOwner()?btn('buildCourse','新建场景课','plus','outline slim'):''}${isOwner()?btn('newDrillModal','新建情景演练','plus','primary slim'):''}</div></div></div>`+
 `<section class="panel"><div class="between wrap" style="margin-bottom:12px"><div class="row">${[['wait',`待上架 (${counts.wait})`],['on',`已上架 (${counts.on})`],['feat',`首页推荐位 (${counts.feat})`],['all',`全部 (${counts.all})`]].map(([k,l])=>btn('pubTab',l,'','chip '+(tab==k?'selected':''),k)).join('')}<select data-k="pubKp" aria-label="知识点筛选"><option value="全部" ${kpF=='全部'?'selected':''}>全部知识点</option>${db.kps.map(k=>`<option value="${k.id}" ${kpF==k.id?'selected':''}>${k.id} · ${esc(k.name)}</option>`).join('')}</select></div><form class="inlineform" data-f="pubSearch">${input('q',view.pubQ||'','搜索课程或演练名称')}<button aria-label="搜索">${ic('search')}</button></form></div>`+
 (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:92px">类型</th><th style="min-width:220px">内容标题与依据</th><th style="width:115px">关联 KP</th><th style="width:140px">推送可见范围</th><th style="width:85px">状态</th><th style="width:240px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(x=>`<tr><td>${tag(x.kind,x.kind=='场景课'?'teal':'orange')}</td><td><b>${esc(x.title)}</b>${x.featured?tag('首页推荐','blue'):''}<div class="muted" style="font-size:12px;margin-top:3px">${esc(x.meta)}</div></td><td>${x.kps.map(k=>tag(k,'purple')).join(' ')||'<span class="muted">未挂载</span>'}</td><td>${tag(formatPushScope(x.pushScope),x.pushScope?.mode==='custom'?'blue':'gray')}</td><td>${tag(x.published?'已上架':'待上架',x.published?'teal':'orange')}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${btn('openPushScope','范围','','outline slim',x.ck+':'+x.id)}${x.published?btn(x.kind=='场景课'?'toggleFeatClass':'toggleFeatDrill',x.featured?'取消推荐':'设推荐','','outline slim',x.id):''}${btn(x.kind=='场景课'?'togglePubClass':'togglePubDrill',x.published?'下架':'确认上架',x.published?'archive':'cloud-upload',(x.published?'outline':'primary')+' slim',x.id)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('当前分类下暂无内容'))+`</section>`
}
function publishPage(){
 if(!maySeePage('publish'))return home()
 view.kpView='publish'
 return kpPage()
}

/* ---------- 4. 独立全页「新建学习项目」（完整还原 V6 五步配置 + 6 类学习模块 + 线下报名分班 + 灰度对照 + 右侧实时概览） ---------- */
let pfDraft=null

function pfDefaultDocsForKps(kpIds=[]){
 const set=new Set(kpIds)
 return db.docs.filter(a=>effective(a)&&canRead(a)&&hasScene(a,'study')&&(a.kps||[]).some(k=>set.has(k))).slice(0,2).map(a=>a.id)
}
function pfDefaultPaperQsForKps(kpIds=[]){
 const set=new Set(kpIds)
 return db.diagQuestions.filter(q=>assetCurrent(q)&&linkedKps(q).some(k=>set.has(k))).slice(0,3).map(q=>q.id)
}
function pfBoundLearnDocs(F){
 const ids=new Set()
 ;(F?.modules||[]).forEach(m=>m.nodes.forEach(n=>{if(n.k==='learn'&&n.rel==='学堂内容')(n.docIds||[]).forEach(id=>ids.add(+id))}))
 return [...ids].map(doc).filter(a=>a&&effective(a)&&canRead(a))
}
function pfRecommendedRefs(kps){
 const list=[...(kps||[])]
 return {docs:pfDefaultDocsForKps(list),paperQs:pfDefaultPaperQsForKps(list)}
}
function generateQuestionsFromDocs(docs,kpIds=[],ruleOverride=null){
 const rule={...(typeof questionGenRuleOf==='function'?questionGenRuleOf():{maxCount:4,types:['redline','core'],kpStrategy:'doc_first',requireConfirm:true}),...(ruleOverride||{})}
 const maxCount=Math.max(1,Math.min(20,+rule.maxCount||4))
 const qTypes=Array.isArray(rule.types)&&rule.types.length?rule.types:['redline','core']
 const kpStrategy=rule.kpStrategy||'doc_first'
 const reviewStatus=rule.requireConfirm!==false?'pending':'confirmed'
 const out=[],mainKp=kpIds[0]||db.kps[0]?.id||'KP-P01'
 const resolveKps=a=>{
  if(kpStrategy==='primary_only')return [mainKp]
  if(kpStrategy==='project_all')return [...new Set([...(kpIds||[]),...(a.kps||[])].filter(Boolean))]
  const docKp=(a.kps&&a.kps[0])||mainKp
  return [...new Set([docKp,...(kpIds||[])].filter(Boolean))]
 }
 ;(docs||[]).forEach(a=>{
  const kps=resolveKps(a),kp=kps[0]||mainKp
  if(qTypes.includes('redline')&&a.redline?.trim()){
   out.push({
    kb:a.id,v:a.v,kp,kps,qType:'redline',genSource:'auto',reviewStatus,
    q:`围绕《${a.title.slice(0,20)}》，以下哪项违反合规红线或禁言边界？`,
    opts:['严格按官方口径与核验步骤执行',a.redline.slice(0,36)+'（误将其当成可行话术）','未核实前如实向客户说明边界'],
    ans:1,
    why:`依据 KB-${a.id} 合规红线：${a.redline.slice(0,80)}`
   })
  }
  if(qTypes.includes('core')){
   const ansText=(a.answer||a.say||'按官方标准口径核验执行').replace(/\s+/g,' ').trim()
   out.push({
    kb:a.id,v:a.v,kp,kps,qType:'core',genSource:'auto',reviewStatus,
    q:`在「${a.title.slice(0,22)}」场景中，以下哪项核心答复/做法最符合要求？`,
    opts:[ansText.slice(0,44),'凭个人经验直接口头承诺即可，无需核对','一律跳过核验步骤直接办理'],
    ans:0,
    why:`出自 KB-${a.id}（v${a.v}）：${ansText.slice(0,85)}`
   })
  }
  if(qTypes.includes('steps')&&Array.isArray(a.steps)&&a.steps.length>=2){
   const s0=a.steps[0].replace('｜','：').slice(0,38)
   const s1=a.steps[1].replace('｜','：').slice(0,38)
   out.push({
    kb:a.id,v:a.v,kp,kps,qType:'steps',genSource:'auto',reviewStatus,
    q:`执行《${a.title.slice(0,18)}》标准步骤时，以下哪项先后顺序正确？`,
    opts:[`先「${s0}」，再「${s1}」`,`直接跳过第一步执行「${s1}」`,'由门店自行决定顺序无需核验'],
    ans:0,
    why:`依据 KB-${a.id} 标准步骤（v${a.v}）：步骤 1 ${s0} → 步骤 2 ${s1}`
   })
  }
 })
 return out.slice(0,maxCount)
}
function commitPaperQuestionsToBank(node,items,forceConfirm=false){
 const rule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{kpStrategy:'doc_first',requireConfirm:true}
 const kp=pfDraft?.kps?.[0]||'KP-P01'
 const defaultKps=pfDraft?.kps?.length?[...pfDraft.kps]:[kp]
 const newIds=[]
 let maxNum=db.diagQuestions.reduce((mx,x)=>Math.max(mx,+String(x.id).replace(/\D/g,'')||0),0)
 items.forEach(item=>{
  const id='DQ-'+(++maxNum)
  const itemKps=Array.isArray(item.kps)&&item.kps.length?item.kps:(rule.kpStrategy==='primary_only'?[kp]:defaultKps)
  const reviewStatus=forceConfirm?'confirmed':(item.reviewStatus||(item.genSource==='auto'&&rule.requireConfirm!==false?'pending':'confirmed'))
  const rec={id,kp:item.kp||itemKps[0]||kp,kps:itemKps,kb:item.kb,v:item.v,q:item.q,opts:item.opts,ans:item.ans,qType:item.qType||(Array.isArray(item.ans)?'multi':'single'),why:item.why,excerpt:item.excerpt||'',genSource:item.genSource||'manual',reviewStatus}
  if(reviewStatus==='confirmed'){rec.confirmedAt=today();rec.confirmedBy=roles[whoAmI()][0]}
  db.diagQuestions.push(rec)
  newIds.push(id)
 })
 node.paperQIds=[...new Set([...(node.paperQIds||[]),...newIds])]
 pfDraft.modDirty=true;save()
 return newIds
}

function defaultModulesForType(type,sub='',kps=['KP-P01']){
 const isOff=['新品训','新人训','进阶训','入店辅导'].includes(type)
 const hasDrill=['新品训','专题训','进阶训','入店辅导'].includes(type)
 return [{
  name:type=='新人训'?'入门必修与实车通关':type=='入店辅导'?'驻店陪访与复盘':'核心口径学习与考练',
  nodes:[
   {k:'learn',name:'学习',rel:'学堂内容',rule:'完成阅读并确认红线',docIds:pfDefaultDocsForKps(kps),learnSceneOnly:true,learnQ:'',extCourseId:'',extCourseUrl:''},
   {k:'practice',name:'练习',rel:type=='专题训'?'有作业':'无',rule:'提交 1 份真实脱敏话术'},
   {k:'exam',name:'考试',rel:'有考试',passScore:db.cfg?.passScore||80,retake:2,paperQIds:pfDefaultPaperQsForKps(kps),paperMode:'select',qFilter:'',importText:'',importKb:'',genDrafts:[]},
   {k:'check',name:'检核',rel:type=='入店辅导'?'有检核':'无',rule:'录音质检 / 现场抽检达标'},
   {k:'signup',name:'报名任务',rel:isOff?'线下班次培训':'无',signup:type=='新人训'||type=='进阶训'?'报名制':'指派制',quota:40,approver:'门店店长',signMode:'现场扫码签到',classesText:'华东 1 班（上海静安）\n华北 1 班（北京朝阳）',classPub:true,classPlanMode:'preset',classCaps:{}},
   {k:'drill',name:'情景演练',rel:hasDrill?'有情景演练':'无',times:2,passScore:80}
  ]
 }]
}

function pfBuildNodeConfig(F){
 const nodes=(F?.modules||[]).flatMap(m=>m.nodes||[])
 const ex=nodes.find(n=>n.k==='exam'&&n.rel!=='无')||null
 const dr=nodes.find(n=>n.k==='drill'&&n.rel!=='无')||null
 const sg=nodes.find(n=>n.k==='signup'&&n.rel==='线下班次培训')||null
 const drillIds=[...new Set(nodes.filter(n=>n.k==='drill'&&n.rel!=='无').flatMap(n=>n.drillIds||[]))]
 return {
  modules:structuredClone(F?.modules||[]),
  examEnabled:!!ex,
  practiceEnabled:nodes.some(n=>n.k==='practice'&&n.rel!=='无'),
  checkEnabled:nodes.some(n=>n.k==='check'&&n.rel!=='无'),
  drillEnabled:!!dr,
  drillIds,
  signMode:sg?.signMode||F?.signMode||'现场扫码签到',
  classPlanMode:sg?(sg.classPlanMode==='after_signup'?'after_signup':'preset'):'preset',
  classCaps:sg&&sg.classCaps&&typeof sg.classCaps==='object'?structuredClone(sg.classCaps):{},
  passScore:ex?(+ex.passScore||80):null,
  retake:ex?(ex.retake!=null?+ex.retake:2):null,
  drillTimes:dr?(+dr.times||2):null,
  drillPassScore:dr?(+dr.passScore||80):null
 }
}

function pfEnsureOfflineDefaults(mods,tpl){
 for(const m of (mods||[])){
  for(const n of (m.nodes||[])){
   if(n.k!=='signup')continue
   if(!n.classPlanMode)n.classPlanMode=tpl?.classPlanMode==='after_signup'?'after_signup':'preset'
   if(!n.classCaps||typeof n.classCaps!=='object')n.classCaps=structuredClone(tpl?.classCaps||{})
   if(n.classesText==null)n.classesText=n.classPlanMode==='after_signup'?'':'华东 1 班（上海静安）\n华北 1 班（北京朝阳）'
  }
 }
 return mods
}

function initProjectForm(seed={}){
 const existing=seed.editId?db.projects.find(p=>p.id===seed.editId):null
 if(existing&&seed.tplId){
  const editId=existing.id,keepName=seed.name||existing.name||'',keepTopic=seed.topicId??existing.topicId??''
  initProjectForm({...seed,editId:'',name:keepName,topicId:keepTopic})
  pfDraft.editId=editId
  pfDraft.name=keepName
  pfDraft.topicId=keepTopic
  pfDraft.templateId=seed.tplId
  pfDraft._dirty=true
  pfDraft.modDirty=true
  pfDraft.openTile=null
  return
 }
 if(existing){
  const origModStr=(existing.modules||[]).join(' ')
  const origKps=existing.kps||['KP-P01']
  const hasNC=!!(existing.nodeConfig&&Array.isArray(existing.nodeConfig.modules)&&existing.nodeConfig.modules.length)
  const mods=hasNC?structuredClone(existing.nodeConfig.modules):defaultModulesForType(existing.type||'新品训',existing.sub||'',origKps)
  const findNode=k=>{for(const m of mods){const hit=(m.nodes||[]).find(n=>n.k===k);if(hit)return hit}return null}
  const ln=findNode('learn'),ex=findNode('exam'),sg=findNode('signup'),dr=findNode('drill')
  if(ln)ln.docIds=[...(existing.learnDocIds||[])]
  if(ln){
   const ext=(existing.extCourses||[])[0]
   if(ext){ln.extCourseId=ext.id||'';ln.extCourseUrl=ext.url||''}
  }
  if(ex){
   ex.paperQIds=[...(existing.paperQIds||[])]
   if(!hasNC)ex.rel=(existing.paperQIds?.length||/考试|测验/.test(origModStr))?'有考试':'无'
  }
  if(dr){
   if(existing.nodeConfig?.drillIds?.length)dr.drillIds=[...(existing.nodeConfig.drillIds||[])]
   if(!hasNC)dr.rel=/演练/.test(origModStr)?(dr.rel&&dr.rel!=='无'?dr.rel:'有情景演练'):'无'
  }
  if(sg){
   sg.rel=existing.hasOffline?'线下班次培训':'无'
   sg.signup=existing.signup??'指派制'
   sg.quota=existing.quota??40
   sg.approver=existing.approver??'门店店长'
   sg.signMode=existing.signMode??existing.nodeConfig?.signMode??sg.signMode??'现场扫码签到'
   const exClasses=Array.isArray(existing.classes)?existing.classes:[]
   if(existing.hasOffline&&exClasses.length){
    // 有实际班次时回填 preset 与实际班次，避免编辑保存误清空；空班次则回填「先收报名后建班」
    sg.classPlanMode='preset'
    sg.classesText=exClasses.join('\n')
    sg.classPub=existing.classPub!==false
   }else if(existing.hasOffline){
    sg.classPlanMode='after_signup'
    sg.classesText=''
    sg.classPub=false
   }else{
    sg.classPlanMode='preset'
    if(sg.classesText==null)sg.classesText=''
    sg.classPub=false
   }
   sg.classCaps=structuredClone(existing.classCaps||existing.nodeConfig?.classCaps||{})
  }
  pfDraft={
   editId:existing.id,
   templateId:existing.templateId||'',
   name:existing.name||'',
   topicId:existing.topicId||'',
   type:existing.type||'新品训',
   sub:existing.sub||'',
   start:existing.start||today(),
   end:existing.due||today(),
   finishType:existing.finishType??(existing.finishDays?1:2),finishDays:existing.finishDays??7,finishTime:existing.finishTime||existing.due||today(),
   guide:existing.guide??'',
   positions:[...(existing.positions||['零售顾问'])],
   staffTag:existing.staffTag||'全员',
   areaNationwide:(existing.areas||[]).includes('全国')||!(existing.areas||[]).length,
   regions:(existing.areas||[]).filter(a=>REGION_LIST.includes(a)).length?existing.areas.filter(a=>REGION_LIST.includes(a)):[...REGION_LIST],
   stores:[...(existing.stores||[])],
   useMid:String(existing.roster||'').startsWith('导入名单')||!!existing.useMid,mids:existing.mids??'',
   kps:[...origKps],
   goalMain:existing.goal?.name??'考试通过率',
   goalAux:[...(existing.goalAux||[])],
   goalBase:existing.goal?.base??70,goalTarget:existing.goal?.target??92,goalDir:existing.goal?.dir||'高',
   cycle:existing.cycle||21,
   rel:existing.rel||'E',
   modules:mods,
   maxSignupAttempts:existing.maxSignupAttempts??2,
   newbieStages:structuredClone(existing.stages??DEFAULT_NEWBIE_STAGES),
   openTile:null,
   modDirty:false,
   _dirty:false,
   grayOn:!!existing.grayOn,grayPct:existing.grayPct??50,grayDays:existing.grayDays??14
  }
  return
 }
 const tpl=seed.tplId?projectTemplatesAll().find(x=>x.id===seed.tplId):null
 const typesList=trainTypesAll().filter(t=>t!=='入店辅导')
 const type=seed.type||tpl?.type||typesList[0]||'新品训'
 const subs=trainSubsOf(type)
 const sub=subs?(seed.sub||tpl?.sub||subs[0]):''
 const defKey=sub||type
 const def=typeDefOf(defKey)
 const defaultStart=today()
 const start=tpl?.start||defaultStart
 const end=new Date(Date.parse(start)+10*864e5).toISOString().slice(0,10)
 const seedKps=(seed.kps||[]).filter(k=>k&&db.kps.some(x=>x.id===k))
 const initKps=seedKps.length?[...seedKps]:(tpl?.kps?.length?[...tpl.kps]:['KP-P01'])
 const finishType=tpl?.finishType??1
 const finishDays=tpl?.finishDays??7
 const finishTime=tpl?.finishTime||(finishType==1?new Date(Date.parse(start)+finishDays*864e5).toISOString().slice(0,10):end)
 pfDraft={
  editId:'',
  templateId:tpl?.id||'',
  name:seed.name||'',
  topicId:seed.topicId||'',
  type,sub,
  start,end:finishType==1?finishTime:finishTime,finishType,finishDays,finishTime,
  guide:tpl?.guide||'',
  positions:seed.positions?.length?[...seed.positions]:(tpl?.positions?.length?[...tpl.positions]:['零售顾问','试驾专员']),
  staffTag:seed.staffTag||tpl?.staffTag||'全员',
  areaNationwide:!!tpl?.areaNationwide,
  regions:tpl?.regions?.length?[...tpl.regions]:['华东','华北'],
  stores:[...(tpl?.stores||[])],
  useMid:!!tpl?.useMid,mids:tpl?.mids||'',
  kps:initKps,
  goalMain:seed.goalName||tpl?.goalMain||def.main,
  goalAux:[...(tpl?.goalAux||def.aux||[])],
  goalBase:tpl?.goalBase??70,goalTarget:tpl?.goalTarget??92,goalDir:tpl?.goalDir||'高',
  cycle:tpl?.cycle||def.cycle||21,
  rel:tpl?.rel||def.rel||'E',
  modules:pfEnsureOfflineDefaults(tpl?.modules?.length?structuredClone(tpl.modules):defaultModulesForType(type,sub,initKps),tpl),
  maxSignupAttempts:tpl?.maxSignupAttempts??2,
  newbieStages:structuredClone(tpl?.newbieStages||DEFAULT_NEWBIE_STAGES),
  openTile:null,
  modDirty:!!tpl?.modules?.length,
  _dirty:false,
  grayOn:!!tpl?.grayOn,grayPct:tpl?.grayPct||50,grayDays:tpl?.grayDays||14
 }
}

function applyProjectTemplate(tplId){
 const tpl=projectTemplatesAll().find(x=>x.id===tplId)
 if(!tpl)return toast('未找到该项目模板')
 const editId=pfDraft?.editId||''
 const apply=()=>{
  const keepName=pfDraft?.name||''
  const keepTopic=pfDraft?.topicId||''
  const editSource=editId?db.projects.find(p=>p.id===editId):null
  initProjectForm({ ...(editSource?{editId:''}:{editId:''}), tplId:tpl.id, name:keepName, topicId:keepTopic })
  if(editId){
   pfDraft.editId=editId
   pfDraft.name=keepName||editSource?.name||pfDraft.name||''
  }else{
   pfDraft.editId=''
  }
  pfDraft.topicId=keepTopic
  pfDraft.templateId=tpl.id
  pfDraft._dirty=true
  pfDraft.modDirty=true
  pfDraft.openTile=null
  view.pfTplOpen=false
  view.pfTplQ=''
  render(true)
  toast(`已套用项目模板「${tpl.name}」${keepName?'（已保留当前项目名）':''}`)
 }
 if(pfDraft?._dirty){
  if(!confirm(`套用模板「${tpl.name}」将覆盖当前模块与覆盖范围配置（保留当前项目名与参考课题），确认继续？`))return
 }
 apply()
}

function openSaveProjTplModal(){
 if(!isHQ()||!pfDraft)return toast('仅总部运营可保存项目模板')
 openModal('将当前项目配置存为可复用模板',`<form data-f="saveProjTpl">
  ${field('模板名称 *',input('name',pfDraft.name?pfDraft.name+'模板':'','例如：季度新品通关模板'))}
  ${field('模板说明',input('desc','','适用培训场景与默认目标说明'))}
  <div class="row spacing"><button class="primary">保存项目模板</button>${btn('close','取消','','outline')}</div>
 </form>`)
}

function saveProjectTemplate(f){
 if(!isHQ()||!pfDraft)return toast('仅总部运营可保存项目模板')
 const name=(f.name||'').trim()
 if(!name)return toast('请填写模板名称')
 const F=pfDraft
 const tpls=projectTemplatesAll()
 const tpl={
  id:'ptpl-'+Date.now().toString(36).slice(-5),
  name,desc:(f.desc||'').trim()||`${F.type}${F.sub?' · '+F.sub:''}标准模板`,
  type:F.type,sub:F.sub||'',positions:[...(F.positions||[])],regions:[...(F.regions||[])],areaNationwide:!!F.areaNationwide,
  kps:[...(F.kps||[])],goalMain:F.goalMain,goalAux:[...(F.goalAux||[])],
  goalBase:+F.goalBase||70,goalTarget:+F.goalTarget||92,goalDir:F.goalDir||'高',
  rel:F.rel,cycle:+F.cycle||21,guide:F.guide||'',staffTag:F.staffTag||'全员',
  modules:structuredClone(F.modules||[]),grayOn:!!F.grayOn,grayPct:F.grayPct||50,grayDays:F.grayDays||14,
  classPlanMode:(()=>{const n=pfOfflineNode();return n&&n.classPlanMode==='after_signup'?'after_signup':'preset'})(),
  classCaps:(()=>{const n=pfOfflineNode();return structuredClone(n?.classCaps||{})})(),
  maxSignupAttempts:+F.maxSignupAttempts||2,newbieStages:structuredClone(F.newbieStages||DEFAULT_NEWBIE_STAGES),
  stores:[...(F.stores||[])],useMid:!!F.useMid,mids:F.mids||'',topicId:F.topicId||'',
  builtIn:false,createdAt:today()
 }
 return runTaskMutation(()=>{
  if(!Array.isArray(db.projectTemplates))db.projectTemplates=[]
  db.projectTemplates.unshift(tpl)
  F.templateId=tpl.id
 },()=>{closeModal();render(true);toast(`已保存学习项目模板「${name}」`)})
}

function openProjectForm(seed={}){
 if(!isHQ())return toast('仅总部运营可新建学习项目')
 dirty=false;initProjectForm(seed)
 nav('projectForm')
}

function pfDraftDue(F){
 if(!F)return today()
 return F.finishType===1?(F.start?addDays(F.start,+F.finishDays||0):(F.end||today())):(F.finishTime||F.end||today())
}
function pfSyncDraftEnd(){
 if(!pfDraft)return
 pfDraft.end=pfDraftDue(pfDraft)
}

function applyPfType(type,sub=''){
 if(!pfDraft)return
 const previousKps=[...(pfDraft.kps||[])]
 pfDraft.type=type
 const subs=trainSubsOf(type)
 pfDraft.sub=subs?(sub||subs[0]):''
 const def=typeDefOf(pfDraft.sub||pfDraft.type)
 pfDraft.goalMain=def.main
 pfDraft.goalAux=[...(def.aux||[])]
 pfDraft.rel=def.rel
 pfDraft.cycle=def.cycle
 if(!pfDraft.modDirty)pfDraft.modules=defaultModulesForType(pfDraft.type,pfDraft.sub,pfDraft.kps)
 pfDraft.openTile=null
 if(JSON.stringify(previousKps)!==JSON.stringify(pfDraft.kps))pfSyncNodeRecommendations(previousKps)
}

function pfSyncNodeRecommendations(previousKps){
 if(!pfDraft)return
 const prevRec=pfRecommendedRefs(previousKps||[]),nextRec=pfRecommendedRefs(pfDraft.kps||[])
 const same=(a,b)=>JSON.stringify([...(a||[])].map(String).sort())===JSON.stringify([...(b||[])].map(String).sort())
 ;(pfDraft.modules||[]).forEach(m=>(m.nodes||[]).forEach(n=>{
  if(n.k==='learn'&&n.rel==='学堂内容'){
   if(!n._docsTouched&&same(n.docIds,prevRec.docs))n.docIds=[...nextRec.docs]
   else if(!same(n.docIds,prevRec.docs))n._docsTouched=true
  }
  if(n.k==='exam'&&n.rel!=='无'){
   if(!n._paperTouched&&(same(n.paperQIds,prevRec.paperQs)||!(n.paperQIds||[]).length))n.paperQIds=[...nextRec.paperQs]
   else if(!same(n.paperQIds,prevRec.paperQs))n._paperTouched=true
  }
 }))
}

function pfNodeSummary(n){
 if(n.rel=='无')return '未启用'
 if(n.k=='learn'&&n.rel=='学堂内容')return `学堂内容 · ${(n.docIds||[]).length?'已选 '+n.docIds.length+' 篇知识':'待选定知识'}`
 if(n.k=='learn'&&n.rel=='清河大学课程')return `${n.rel}${n.extCourseId?' · '+n.extCourseId:' · 待填课号'}`
 if(n.k=='signup'&&n.rel=='线下班次培训')return `${n.signup} · ${n.signup=='报名制'?'在训席位上限 '+n.quota:'全员指派'} · ${n.classPlanMode==='after_signup'?'先收报名后建班':`预设 ${String(n.classesText||'').split('\n').map(s=>s.trim()).filter(Boolean).length} 班`} · ${n.approver}审批`
 if(n.k=='exam')return `共 ${(n.paperQIds||[]).length} 题 · 及格 ${n.passScore||80} 分 · 补考 ${n.retake||2} 次`
 if(n.k=='drill')return `演练 ${n.times||2} 次 · 通关 ${n.passScore||80} 分${(n.drillIds||[]).length?' · 已选 '+n.drillIds.length+' 个剧本':''}`
 return n.rel
}

function projectTemplateComboHtml(F,projTpls){
 const cur=projTpls.find(t=>t.id===F.templateId)||null
 const grouped=Object.entries(projTpls.reduce((out,t)=>{const key=t.type||'其他';(out[key]??=[]).push(t);return out},{}))
 const q=norm(view.pfTplQ||'')
 return `<div class="pf-tpl-box">
  <div class="between wrap" style="gap:8px">
   <div class="pf-tpl-combo" data-pf-tpl-combo>
    <div class="pf-tpl-field">
     <button type="button" class="pf-tpl-trigger" data-a="pfTplToggle" aria-expanded="${view.pfTplOpen?'true':'false'}">
      <span class="pf-tpl-trigger-main">${cur?`<b>${esc(cur.name)}</b><small>${esc(cur.desc||'')}</small>`:'<span class="muted">选择培训项目模板（可搜索按类型分组）…</span>'}</span>
      <span class="row" style="gap:6px">${ic('chevron-down',15)}</span>
     </button>
     ${cur?`<button type="button" class="pf-tpl-clear" data-a="pfTplClear" title="清空当前模板" aria-label="清空当前模板">×</button>`:''}
    </div>
    ${view.pfTplOpen?`<div class="pf-tpl-pop" role="listbox" aria-label="项目模板列表">
     <div class="pf-tpl-search">${ic('search',15)}<input type="text" data-pf-tpl-q value="${esc(view.pfTplQ||'')}" placeholder="搜索模板名称、类型或说明…" autocomplete="off"><button type="button" data-a="pfTplSearchClear">清空</button></div>
     <div class="pf-tpl-list">${grouped.map(([type,list])=>{
      const hit=list.filter(t=>!q||norm(t.name+' '+type+' '+(t.desc||'')+' '+(t.modules||[]).map(m=>m.name).join(' ')).includes(q))
      if(!hit.length)return ''
      return `<div class="pf-tpl-group" ${hit.length?'':'hidden'}><div class="pf-tpl-group-hd"><b>${esc(type)}</b><small>${hit.length} 套</small></div>${hit.map(t=>`<button type="button" class="pf-tpl-opt ${F.templateId===t.id?'is-sel':''}" data-a="applyProjTpl" data-v="${esc(t.id)}" data-pf-tpl-label="${esc(t.name+' '+type+' '+(t.desc||''))}"><span><b>${esc(t.name)}</b><small>${esc(t.desc||'按该类型推荐模块与指标')}</small></span><em>${(t.modules||[]).reduce((n,m)=>n+(m.nodes||[]).filter(x=>x.rel!=='无').length,0)||'推荐'} 模块</em></button>`).join('')}</div>`
     }).join('')||'<div class="empty" style="padding:22px 10px"><b>没有匹配的模板</b><span>可调整关键词，或保存当前配置为新模板。</span></div>'}</div>
    </div>`:''}
   </div>
   <div class="row" style="gap:6px">${btn('saveProjTplModal','存为项目模板','bookmark','outline slim')}${isHQ()?btn('pfManageTemplates','管理模板库','settings-2','link blueText',''):''}</div>
  </div>
 </div>`
}

function pfKpTreeHtml(F){
 const byDomain={}
 ;(db.kps||[]).forEach(k=>{
  const a=typeof kpAssets==='function'?kpAssets(k.id):{docs:[],qs:[]}
  const confQs=(a.qs||[]).filter(q=>q.reviewStatus!=='pending').length
  const flags=[]
  if(k.level==='redline'&&(!a.docs.length||!confQs))flags.push('红线待补')
  else if(!confQs)flags.push('暂无考题')
  if(k.status==='planned')flags.push('规划中')
  const flagTxt=flags.length?` [${flags.join('·')}]`:''
  ;(byDomain[k.domain||'其他']??=[]).push({v:k.id,label:`${k.id} · ${k.name}${flagTxt}`,sub:`岗位：${(k.positions||[]).join('、')} · 车型：${(k.cars||[]).join('/')} · 达标 ${k.passScore||80} 分${flags.length?' · '+flags.join('/'):''}`,kp:k})
 })
 return Object.entries(byDomain).map(([name,items])=>({id:name,name,items}))
}

function pfStoreTreeHtml(F){
 const stores=(typeof storeCatalog==='function'?storeCatalog():[]).filter(s=>!F.regions.length||F.regions.includes(s.region))
 const byRegion={}
 stores.forEach(s=>{(byRegion[s.region||'其他']??=[]).push({v:s.store,label:s.store,sub:s.city||s.region})})
 return Object.entries(byRegion).map(([name,items])=>({id:name,name,items}))
}

function pfFilterStoreTree(tree,q){
 if(!q)return tree
 return tree.map(g=>({...g,items:g.items.filter(it=>norm(it.v+' '+it.label+' '+(it.sub||'')+' '+g.name).includes(q))})).filter(g=>g.items.length)
}

function pfFilterKpTree(tree,q){
 if(!q)return tree
 return tree.map(g=>({...g,items:g.items.filter(it=>norm(it.v+' '+it.label+' '+(it.sub||'')+' '+g.name).includes(q))})).filter(g=>g.items.length)
}

function pfListFilter(tree,q){
 if(!q)return tree
 return tree.map(g=>({...g,items:g.items.filter(it=>norm(it.v+' '+it.label+' '+(it.sub||'')+' '+g.name).includes(q))})).filter(g=>g.items.length)
}

function pfOfflineNode(){
 for(const m of (pfDraft?.modules||[])){
  const n=m.nodes.find(x=>x.k=='signup'&&x.rel=='线下班次培训')
  if(n)return n
 }
 return null
}

function projectFormPage(){
 if(!pfDraft)initProjectForm()
 if(pfDraft)pfSyncDraftEnd()
 const F=pfDraft
 const defKey=F.sub||F.type
 const def=typeDefOf(defKey)
 const relMap=relMethodsAll()
 const typesList=trainTypesAll()
 const typeSubs=trainSubsOf(F.type)
 const projTpls=projectTemplatesAll()
 const offNode=pfOfflineNode()
 const realHitPeople=people.map((p,i)=>({p,i})).filter(({p,i})=>{
  if(p[1]==='总部运营'||p[1]==='区域培训老师')return false
  if((F.positions||[]).length&&!F.positions.includes(p[1]))return false
  const sm=typeof storeMetaOf==='function'?storeMetaOf(p[2]):{region:cityToRegion(p[3]),channel:'direct',storeType:'experience'}
  if(!F.areaNationwide&&(F.regions||[]).length&&!F.regions.includes(sm.region))return false
  if((F.stores||[]).length&&!F.stores.includes(p[2]))return false
  if(F.channel&&F.channel!=='全部'&&sm.channel!==F.channel)return false
  if(F.storeType&&F.storeType!=='全部'&&sm.storeType!==F.storeType)return false
  if(F.staffTag&&F.staffTag!=='全员'&&F.staffTag.includes('新人')&&!(+p[4]<=90))return false
  return true
 })
 const realHitStores=new Set(realHitPeople.map(x=>x.p[2]).filter(Boolean)).size
 const estPeople=realHitPeople.length
 const targetCount=offNode&&offNode.signup=='报名制'?+offNode.quota||0:estPeople
 const maxLoad=Math.min(14,db.projects.filter(p=>p.status!='已结项').length+1)
 const limit=db.cfg?.limit||10
 const goalOk=F.goalDir=='低'?Number(F.goalTarget)<Number(F.goalBase):Number(F.goalTarget)>Number(F.goalBase)
 const activeNodes=F.modules.flatMap(m=>m.nodes.filter(n=>n.rel!='无'))
 const validKps=(F.kps||[]).filter(k=>k&&db.kps.some(x=>x.id===k))
 const secOk={
  base:!!F.name.trim()&&F.start<=pfDraftDue(F),
  cover:F.positions.length>0&&validKps.length>0&&(F.areaNationwide||F.regions.length>0||(F.useMid&&F.mids.trim())),
  mod:activeNodes.length>0,
  adv:!!F.goalMain&&goalOk&&(!F.grayOn||(F.grayPct>=10&&F.grayPct<=90))
 }
 const secLabels={base:'基础信息',cover:'人群与知识点',mod:'学习与考核',adv:'进阶评估（可选）'}
 const miss=Object.keys(secLabels).filter(k=>!secOk[k])
 const rules=[
  {ok:validKps.length>0,must:true,l:'至少关联 1 个知识点（KP）'},
  {ok:activeNodes.some(n=>n.k=='exam'||n.k=='drill'),must:false,l:'建议包含「考试」或「情景演练」检验掌握度'},
  {ok:!['新人训','进阶训'].includes(F.type)||!!offNode,must:false,l:F.type+'建议配置线下班次与报名分班'}
 ]
 const indOpts=[...new Set([...(db.indicators||[]).filter(i=>i.on).map(i=>i.name),...Object.values(typeDefAll()).map(v=>v.main),...(F.goalMain?[F.goalMain]:[])])]
 const refTopics=(db.topicsPool||[]).filter(t=>!t.projectId||t.projectId===F.editId)

 const leftNav=`<div class="panel pf-nav">${Object.entries(secLabels).map(([k,l],i)=>`<button type="button" class="pf-nav-item ${secOk[k]?'ok':''}" data-a="pfJump" data-v="${k}"><i>${secOk[k]?'✓':i+1}</i><span>${l}</span></button>`).join('')}</div>`

 const sec1=`<section class="panel pf-sec" id="pf_base"><div class="pf-sech"><i>1</i><h3>基础信息</h3></div>
  <div class="pf-grid">
   <div class="pf-full"><div class="field" style="margin:0"><span>项目模板（套用后将覆盖默认模块与指标，保留项目名）${F.templateId&&projTpls.find(t=>t.id===F.templateId)?tag('当前模板：'+(projTpls.find(t=>t.id===F.templateId).name||''),'blue'):'<em class="muted" style="font-style:normal;font-weight:400;margin-left:6px">未套用模板 · 自定义配置</em>'}</span>${projectTemplateComboHtml(F,projTpls)}</div></div>
   <div class="pf-full">${field('项目名称 *',`<input name="pf_name" data-pf="name" value="${esc(F.name)}" maxlength="30" placeholder="例如：新一代 SU7 商政口径与试驾红线通关营">`)}</div>
   <div class="pf-full">${field('参考课题（可选，已排除其他项目已采纳课题；可点击刷新）',`<div class="row" style="gap:6px"><select data-pf-topic="1" style="flex:1"><option value="">不参考，直接新建</option>${refTopics.map(t=>`<option value="${t.id}" ${F.topicId==t.id?'selected':''}>${t.id} · [${t.priority}] ${esc(t.title)}${t.projectId&&t.projectId!==F.editId?' · 已被 '+t.projectId+' 采纳':''}</option>`).join('')}</select>${btn('pfRefreshRefTopics','刷新可用课题','refresh-cw','outline slim')}</div>`)}</div>
   <div class="pf-full"><div class="field"><span>培训类型 *（决定默认主指标、对照方式与推荐学习模块）</span>
    <div class="pf-type-grid">${typesList.filter(t=>t!=='入店辅导').map(t=>`<button type="button" class="pf-type-opt ${F.type==t?'on':''}" data-a="pfType" data-v="${esc(t)}"><b>${esc(t)}</b><small>${({'新品训':'线上认证 + 展厅','专题训':'线上学练考','新人训':'线下班次 + 考核','进阶训':'线上 + 线下班次'})[t]||'自定义类型'}</small></button>`).join('')}</div>
    <div class="muted" style="font-size:12px;margin-top:6px">需要开展单店 30 天驻店陪跑与体检整改？请直接前往 ${go('storeCoach','门店入店辅导 →','','link blueText')} 统一建档管理（避免与常规学习项目重复建档）。</div>
    ${typeSubs?`<div class="row spacing" style="margin-bottom:0">${typeSubs.map(s=>btn('pfSub',s,'','chip '+(F.sub==s?'selected':''),s)).join('')}</div>`:''}
   </div></div>
  <div>${field('项目开始日期 *',`<input type="date" data-pf="start" value="${esc(F.start)}">`)}</div>
   <div>${field('项目完成截止 *',`<div class="row" style="flex-wrap:nowrap"><select data-pf="finishType" style="width:115px"><option value="1" ${F.finishType==1?'selected':''}>灵活天数</option><option value="2" ${F.finishType==2?'selected':''}>指定日期</option></select>${F.finishType==1?`<span>下发后</span><input type="number" data-pf="finishDays" value="${F.finishDays}" style="width:72px"><span>天</span>`:`<input type="date" data-pf="finishTime" value="${esc(F.finishTime)}">`}</div>`)}</div>
   <div class="pf-full">${field('学员引导语（选填）',`<textarea data-pf="guide" rows="2" placeholder="向参训学员说明本次学习目标与时间安排…">${esc(F.guide)}</textarea>`)}</div>
  </div>
 </section>`

 const sec2=`<section class="panel pf-sec" id="pf_cover"><div class="pf-sech"><i>2</i><h3>覆盖人群与关联知识点</h3></div>
  <div class="pf-grid">
   <div class="pf-full"><div class="field"><span>覆盖岗位 *（多级按岗群筛选）</span>${cascadePickerHtml('pfPos',POS_TREE,F.positions,'pfpos_','选择覆盖岗位…','pfPos')}</div></div>
   <div class="pf-full"><div class="field"><span>关联知识点 *（可搜索分类多选，决定学习资料、题库与情景演练范围）</span>${cascadePickerHtml('pfKp',pfKpTreeHtml(F),F.kps,'pfkp_','搜索并选择知识点…','',{noTruncate:true,cls:'cas-long',hint:'支持按编号 / 名称 / 岗位 / 车型搜索；勾选后保持弹层打开可连续多选',doneHint:'点外部或完成关闭'})}${(()=>{const emptyQsKps=(F.kps||[]).filter(kid=>!db.diagQuestions.some(q=>assetCurrent(q)&&q.reviewStatus!=='pending'&&linkedKps(q).includes(kid)));return emptyQsKps.length?`<div class="warn pf-empty-kp-warn" style="margin:8px 0 0;padding:8px 10px;font-size:12px">提示：所选知识点 <b>${emptyQsKps.map(esc).join('、')}</b> 暂无已入库考题，发布后将无法开考/需先补题。</div>`:''})()}</div></div>
   <div><div class="field"><span>人员标签</span><div class="row">${['全员','新人（入职≤90天）'].map(x=>`<label class="chkchip"><input type="radio" name="pf_staffTag" data-pf="staffTag" value="${x}" ${F.staffTag==x?'checked':''}>${x}</label>`).join('')}</div></div></div>
   <div><div class="field"><span>门店大区 *</span><div class="row wrap" style="gap:6px">${REGION_LIST.map(r=>`<label class="chkchip"><input type="checkbox" data-pf-reg="${esc(r)}" ${F.regions.includes(r)?'checked':''}>${esc(r)}</label>`).join('')}<label class="chkchip" title="勾选全国即覆盖全国所有大区与门店；取消任一大区则恢复按大区圈选" style="border-color:#205af1;background:#f0f5ff"><input type="checkbox" data-pf="areaNationwide" ${F.areaNationwide?'checked':''}><b>全国</b></label></div></div></div>
   <div class="pf-full"><div class="field"><span>指定门店（可搜索按大区 / 城市多选；不选则覆盖所选大区全部门店）</span>${cascadePickerHtml('pfStore',pfStoreTreeHtml(F),F.stores||[],'pfstore_','搜索并选择门店…','',{hint:'按大区与城市分组；勾选后保持弹层打开可连续多选',doneHint:'支持跨区连续点选'})}</div></div>
   <div class="pf-full"><label class="row" style="font-size:13px"><input type="checkbox" data-pf="useMid" ${F.useMid?'checked':''}><span>另外指定人员工号名单</span></label>${F.useMid?`<textarea data-pf="mids" rows="2" style="margin-top:8px" placeholder="输入工号，逗号或换行分隔…">${esc(F.mids)}</textarea>`:''}</div>
  </div>
  <div class="row spacing" style="margin-bottom:0">${tag(`真实命中 ${estPeople} 人 · ${realHitStores} 家门店`,estPeople>0?'teal':'orange')}${offNode&&offNode.signup=='报名制'?tag(`在训席位上限 ${targetCount} 人`,'blue'):''}${tag(`最忙门店叠加在途 ${maxLoad} 项（上限 ${limit}）`,maxLoad>limit?'red':'teal')}</div>
 </section>`

 const sec3=`<div class="pf-grid">
   <div>${field('主指标 *',`<select data-pf="goalMain">${indOpts.map(x=>`<option value="${esc(x)}" ${F.goalMain==x?'selected':''}>${esc(x)}${def.main==x?'（类型推荐）':''}</option>`).join('')}</select>`)}</div>
   <div>${field('对照方式',`<select data-pf="rel">${Object.entries(relMap).map(([k,v])=>`<option value="${k}" ${F.rel==k?'selected':''}>${k} · ${esc(v.n)}（可信度${v.trust}${def.rel==k?' · 推荐':''}）</option>`).join('')}</select>`)}</div>
   <div class="pf-full"><div class="field"><span>辅助指标（只观测，不影响达标判定）</span><div class="row">${indOpts.filter(x=>x!=F.goalMain).slice(0,5).map(x=>`<label class="chkchip"><input type="checkbox" data-pf-aux="${esc(x)}" ${F.goalAux.includes(x)?'checked':''}>${esc(x)}</label>`).join('')}</div></div></div>
   <div>${field('当前基线 (%)',`<input type="number" step="0.1" data-pf="goalBase" value="${F.goalBase}">`)}</div>
   <div>${field('目标值 (%) *',`<div class="row" style="flex-wrap:nowrap"><input type="number" step="0.1" data-pf="goalTarget" value="${F.goalTarget}" style="width:110px">${[5,8,10].map(d=>btn('pfPlus','+'+d+'pt','','outline slim',d)).join('')}</div>`)}</div>
   <div>${field('观察周期（天）*',`<input type="number" data-pf="cycle" value="${F.cycle}">`)}</div>
   <div>${field('指标方向',`<select data-pf="goalDir"><option value="高" ${F.goalDir=='高'?'selected':''}>越高越好</option><option value="低" ${F.goalDir=='低'?'selected':''}>越低越好</option></select>`)}</div>
  </div>`

 const renderNodeEditor=(mi,ni,n)=>{
  const spec=nodeKindsAll().find(x=>x.k==n.k)||{subs:['无']}
  let extra=''
  if(n.rel!='无'){
   if(n.k=='learn'&&n.rel=='学堂内容'){
    const selDocs=new Set((n.docIds||[]).map(Number)),lq=norm(n.learnQ||''),sceneOnly=n.learnSceneOnly!==false
    const pool=db.docs.filter(a=>effective(a)&&canRead(a)&&(!sceneOnly||hasScene(a,'study')||hasScene(a,'retail_topic')||selDocs.has(a.id))&&(!lq||norm(a.title+a.tags+'kb'+a.id).includes(lq)))
     .sort((a,b)=>(Number(selDocs.has(b.id))-Number(selDocs.has(a.id)))||(Number((b.kps||[]).some(k=>F.kps.includes(k)))-Number((a.kps||[]).some(k=>F.kps.includes(k)))))
    extra=`<div class="spacing">${field('完成/检核标准',`<input type="text" data-pf-node="${mi}:${ni}:rule" value="${esc(n.rule||'')}">`)}</div>
    <div class="pf-subpanel">
     <div class="between wrap" style="gap:8px;margin-bottom:8px">
      <b>绑定学堂知识 / 专题内容（已选 ${selDocs.size} 篇）</b>
      <div class="row" style="gap:8px">
       <label class="row" style="font-size:12px;gap:4px"><input type="checkbox" data-pf-node="${mi}:${ni}:learnSceneOnly" ${sceneOnly?'checked':''}><span>优先显示「学堂/专题」场景</span></label>
       ${btn('pfNewStudyDoc','+ 新建专题知识','plus','outline slim',`${mi}:${ni}`)}
      </div>
     </div>
     <div class="row" style="gap:6px;margin-bottom:8px"><input type="text" data-pf-node="${mi}:${ni}:learnQ" value="${esc(n.learnQ||'')}" placeholder="实时搜索知识点标题、编号、标签或依据…" style="flex:1;padding:6px 10px;font-size:12.5px"></div>
     <div class="pf-pick-list" data-pf-list="docs:${mi}:${ni}">${pool.slice(0,120).map(a=>{
      const on=selDocs.has(a.id),auth=authorityMeta(a)
      return `<label class="pf-pick-row ${on?'is-on':''}"><div class="row" style="align-items:flex-start;gap:8px;flex:1;min-width:0"><input type="checkbox" data-a="pfLearnPick" data-v="${mi}:${ni}:${a.id}" ${on?'checked':''}><div style="min-width:0"><div><b>KB-${a.id} · ${esc(a.title)}</b></div><div class="row wrap" style="gap:4px;margin-top:3px">${tag(auth.badge,auth.color)}${tag(scenesLabelText(a),'gray')}${(a.kps||[]).some(k=>F.kps.includes(k))?tag('本KP推荐','teal'):''}</div></div></div>${btn('doc','原文','','link blueText',a.id)}</label>`
     }).join('')||'<p class="muted" style="padding:10px;text-align:center">暂无匹配的知识，可取消勾选仅看学堂场景或新建一篇</p>'}</div>
    </div>`
   }else if(n.k=='learn'&&n.rel=='清河大学课程'){
    extra=`<div class="pf-grid spacing">
     <div>${field('清河大学课程编号 *',`<input type="text" data-pf-node="${mi}:${ni}:extCourseId" value="${esc(n.extCourseId||'')}" placeholder="例如：QH-2026-S08">`) }</div>
     <div>${field('完成/检核标准',`<input type="text" data-pf-node="${mi}:${ni}:rule" value="${esc(n.rule||'')}">`)}</div>
     <div class="pf-full">${field('外部课程链接或同步说明',`<input type="text" data-pf-node="${mi}:${ni}:extCourseUrl" value="${esc(n.extCourseUrl||'')}" placeholder="https://qinghe.mi.com/course/...">`)}</div>
    </div>`
   }else if(n.k=='exam'){
    const qIds=n.paperQIds||[],qSet=new Set(qIds),pMode=n.paperMode||'select',qf=norm(n.qFilter||'')
    const learnDocs=pfBoundLearnDocs(F)
    const kbDocs=learnDocs.length?learnDocs:db.docs.filter(a=>effective(a)&&canRead(a)&&(a.kps||[]).some(k=>F.kps.includes(k))).slice(0,5)
    const allQs=db.diagQuestions.filter(q=>assetCurrent(q)&&(!qf||norm(q.id+q.q+'kb'+q.kb+(q.kp||'')).includes(qf)))
     .sort((a,b)=>(Number(qSet.has(b.id))-Number(qSet.has(a.id)))||(Number(linkedKps(b).some(k=>F.kps.includes(k)))-Number(linkedKps(a).some(k=>F.kps.includes(k)))))
    const paperObjs=qIds.map(id=>db.diagQuestions.find(q=>q.id===id)).filter(Boolean)
    const pendingInPaper=paperObjs.filter(q=>q.reviewStatus==='pending')
    let modeBody=''
    if(pMode==='select'){
     modeBody=`<div class="row" style="gap:6px;margin-bottom:8px"><input type="text" data-pf-node="${mi}:${ni}:qFilter" value="${esc(n.qFilter||'')}" placeholder="实时搜索题干、知识点或依据知识编号…" style="flex:1;padding:6px 10px;font-size:12.5px"></div>
     ${pendingInPaper.length?`<div class="warn" style="margin-bottom:8px;padding:8px 10px;font-size:12px"><div class="between wrap" style="gap:6px"><span>本卷有 <b>${pendingInPaper.length}</b> 道待确认考题，确认入库后方可进入在线考试。</span>${btn('confirmPaperPendingQs',`确认本卷待审题入库 (${pendingInPaper.length} 道)`,'check-check','light slim',`${mi}:${ni}`)}</div></div>`:''}
     <div class="pf-pick-list" data-pf-list="qs:${mi}:${ni}">${allQs.map(q=>{
      const on=qSet.has(q.id)
      const isPend=q.reviewStatus==='pending'
      return `<label class="pf-pick-row ${on?'is-on':''}"><div class="row" style="align-items:flex-start;gap:8px;flex:1"><input type="checkbox" data-a="pfPaperPick" data-v="${mi}:${ni}:${q.id}" ${on?'checked':''}><div><b>${esc(q.id)} · ${esc(q.q)}</b><div class="muted" style="font-size:11.5px;margin-top:2px">依据：KB-${q.kb} · KP：${esc(linkedKps(q).join(' / ')||'未绑定')} · 答案 ${esc(qAnsLabel(q))}</div></div></div><div class="row" style="gap:4px">${isPend?tag('待确认','orange'):''}${linkedKps(q).some(k=>F.kps.includes(k))?tag('本KP推荐','teal'):''}</div></label>`
     }).join('')||'<p class="muted" style="padding:10px;text-align:center">暂无匹配考题</p>'}</div>`
    }else if(pMode==='import'){
     const kbOpts=(kbDocs.length?kbDocs:live().slice(0,5)).map(d=>`<option value="${d.id}" ${String(n.importKb||'')===String(d.id)?'selected':''}>KB-${d.id} · ${esc(d.title.slice(0,22))}</option>`).join('')
     modeBody=`<div class="twocol" style="margin-bottom:8px">
      <div>${field('关联依据知识 *',`<select data-pf-node="${mi}:${ni}:importKb">${kbOpts}</select>`)}</div>
      <div class="row" style="align-items:flex-end;justify-content:flex-end;padding-bottom:2px">${btn('pfPaperSampleImport','填入 2 道示例题','sparkles','outline slim',`${mi}:${ni}`)}</div>
     </div>
     <textarea rows="4" data-pf-node="${mi}:${ni}:importText" placeholder="支持三种格式自动解析：竖线（题干 | A | B | C | 答案 | 解析）、自由文本（1. 题干 / A. 选项 / 答案：AB / 解析：...）、Tab/CSV 表格粘贴">${esc(n.importText||'')}</textarea>
     <div class="between wrap" style="margin-top:8px"><small class="muted">导入确认后按题库规则同步写入关联知识点的全局题库（默认待确认，自动去重）</small>${btn('pfPaperDoImport','智能解析导入并入卷','file-up','primary slim',`${mi}:${ni}`)}</div>`
    }else{
     const drafts=n.genDrafts||[]
     const qRule=typeof questionGenRuleOf==='function'?questionGenRuleOf():{requireConfirm:true}
     modeBody=`<div class="between wrap" style="gap:8px;margin-bottom:8px">
      <small class="muted">来源知识：${kbDocs.length?kbDocs.map(d=>'KB-'+d.id).join('、'):'请先在上方「学习」或 KP 选择来源知识'}</small>
      <div class="row wrap" style="gap:6px">${isOwner()?btn('pfOpenAiWorkbench','打开智能出题工作台','sparkles','outline slim',`${mi}:${ni}`):''}${btn('pfPaperDoGen','快速生成草稿','sparkles','primary slim',`${mi}:${ni}`)}</div>
     </div>
     ${drafts.length?`<div style="display:flex;flex-direction:column;gap:6px">${drafts.map((g,gi)=>`<div class="pf-q-chip"><div><b>待入卷 ${gi+1}. ${typeof qTypeLabel==='function'?tag(qTypeLabel(g),qTypeTagColor(g))+' ':''}${esc(g.q)}</b><div class="muted" style="font-size:11.5px;margin-top:2px">选项：${g.opts.map((o,oi)=>('ABCD'[oi])+'.'+esc(o)).join('　')} · 答案 <b>${esc(qAnsLabel(g))}</b> · 依据 KB-${g.kb}</div></div></div>`).join('')}</div>
     <div class="row" style="justify-content:flex-end;margin-top:8px">${btn('pfPaperCommitGen',qRule.requireConfirm!==false?'提交入卷（进入待确认队列）':'确认全部入卷并存入 KP 题库','check','primary slim',`${mi}:${ni}`)}</div>`:'<p class="muted" style="font-size:12px">点击「打开智能出题工作台」可逐题编辑/换一题/查看原文溯源，或点「快速生成草稿」。</p>'}`
    }
    extra=`<div class="twocol spacing">${field('及格分数线',`<input type="number" data-pf-node="${mi}:${ni}:passScore" value="${n.passScore||80}">`)}${field('允许补考次数',`<input type="number" data-pf-node="${mi}:${ni}:retake" value="${n.retake||2}">`)}</div>
    <div class="pf-subpanel">
     <div class="between wrap"><b>组卷配置 · 已入卷 ${paperObjs.length} 题</b><small class="muted">组卷题目同步关联源知识与 KP 题库</small></div>
     <div class="pf-paper-tabs">
      ${[['select','① 从题库选择'],['import','② 批量导入题目'],['generate','③ 根据学习内容生成']].map(([mKey,mLbl])=>`<button type="button" class="chip ${pMode===mKey?'selected':''}" data-a="pfPaperMode" data-v="${mi}:${ni}:${mKey}">${mLbl}</button>`).join('')}
     </div>
     ${modeBody}
     <div style="margin-top:10px">
      <div class="between wrap" style="gap:6px"><b style="font-size:12px;color:var(--sub)">已组试卷清单 (${paperObjs.length} 题${pendingInPaper.length?` · 含 ${pendingInPaper.length} 题待确认`:''})</b>${pendingInPaper.length?btn('confirmPaperPendingQs',`确认本卷待审题入库 (${pendingInPaper.length} 道)`,'check-check','light slim',`${mi}:${ni}`):''}</div>
      <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px">${paperObjs.map((q,qi)=>`<div class="pf-q-chip"><div><b>${qi+1}. ${esc(q.q)}</b> ${q.reviewStatus==='pending'?tag('待确认 · 开考将跳过','orange'):''}<div class="muted" style="font-size:11px">依据 KB-${q.kb} · ${esc(q.kp||'')} · 答案 ${esc(qAnsLabel(q))}</div></div>${btn('pfPaperPick','移出','','link subtle',`${mi}:${ni}:${q.id}`)}</div>`).join('')||'<small class="muted">暂未选入题目</small>'}</div>
     </div>
    </div>`
   }else if(n.k=='drill'){
    const chosen=new Set(n.drillIds||[])
    const drillPool=(db.drills||[]).filter(d=>d.published!==false&&(d.kps||[]).some(k=>F.kps.includes(k))||chosen.has(d.id))
    const dq=norm(n.drillQ||'')
    const shown=drillPool.filter(d=>!dq||norm(d.id+d.title+d.label+(d.kps||[]).join(' ')).includes(dq))
    extra=`<div class="twocol spacing">${field('要求演练次数',`<input type="number" data-pf-node="${mi}:${ni}:times" value="${n.times||2}">`)}${field('通关分数线',`<input type="number" data-pf-node="${mi}:${ni}:passScore" value="${n.passScore||80}">`)}</div>
    <div class="pf-subpanel">
     <div class="between wrap" style="gap:8px;margin-bottom:8px"><b>关联演练剧本（可搜索多选，已选 ${chosen.size} 个）</b><small class="muted">仅展示已上架且匹配当前知识点的剧本</small></div>
     <div class="row" style="gap:6px;margin-bottom:8px"><input type="text" data-pf-node="${mi}:${ni}:drillQ" value="${esc(n.drillQ||'')}" placeholder="实时搜索编号、标题、场景或知识点筛选…" style="flex:1;padding:6px 10px;font-size:12.5px"></div>
     <div class="pf-pick-list pf-drill-list" data-pf-list="drills:${mi}:${ni}">${shown.map(d=>{
      const on=chosen.has(d.id)
      return `<label class="pf-pick-row ${on?'is-on':''}"><div class="row" style="align-items:flex-start;gap:8px;flex:1;min-width:0"><input type="checkbox" data-a="pfDrillPick" data-v="${mi}:${ni}:${esc(d.id)}" ${on?'checked':''}><div style="min-width:0"><b>${esc(d.id)} · ${esc(d.title)}</b><div class="muted" style="font-size:11.5px;margin-top:2px">${esc(d.label||'情景演练')} · ${esc(d.role||'')} · ${d.turns?.length||0} 轮 · ${(d.kps||[]).join(' / ')}</div></div></div>${d.published===false?tag('待上架','orange'):tag('可演练','teal')}</label>`
     }).join('')||'<p class="muted" style="padding:10px;text-align:center">当前关键词下暂无可用演练剧本</p>'}</div>
    </div>`}
   else if(n.k=='signup'&&n.rel=='线下班次培训'){
    const planMode=n.classPlanMode==='after_signup'?'after_signup':'preset'
    extra=`<div class="pf-grid spacing">
     <div>${field('参与方式',`<select data-pf-node="${mi}:${ni}:signup"><option value="报名制" ${n.signup=='报名制'?'selected':''}>报名制（学员自助报名+审批）</option><option value="指派制" ${n.signup=='指派制'?'selected':''}>指派制（直接下发名单）</option></select>`)}</div>
     <div>${field('在训席位上限（不含已结业）',`<input type="number" data-pf-node="${mi}:${ni}:quota" value="${n.quota||40}">`)}</div>
     <div>${field('报名审批人',`<select data-pf-node="${mi}:${ni}:approver">${[...new Set(['门店店长','总部运营','区域老师',...(n.approver?[n.approver]:[])])].map(x=>`<option ${n.approver==x?'selected':''}>${x}</option>`).join('')}</select>`)}</div>
     <div>${field('签到核验方式',`<select data-pf-node="${mi}:${ni}:signMode">${['现场扫码签到','线下点名录入','学员本人定位签到'].map(x=>`<option ${n.signMode==x?'selected':''}>${x}</option>`).join('')}</select>`)}</div>
     <div class="pf-full">${field('班次规划方式',`<select data-pf-node="${mi}:${ni}:classPlanMode"><option value="preset" ${planMode==='preset'?'selected':''}>建项时预设班次</option><option value="after_signup" ${planMode==='after_signup'?'selected':''}>先收报名，后按人数建班</option></select>`)}</div>
     ${planMode==='after_signup'
      ?`<div class="pf-full"><div class="summary" style="margin:0;padding:10px 12px;font-size:12.5px;line-height:1.55">发布后学员即可报名、管理端先审批，收齐名单后在「报名审批与候补」台按实际人数新建班次并批量分班，最后一键开班通知学员。</div></div>`
      :`<div class="pf-full">${field('预设线下班次（每行一个班次名称）',`<textarea rows="2" data-pf-node="${mi}:${ni}:classesText">${esc(n.classesText==null?'华东 1 班（上海静安）\n华北 1 班（北京朝阳）':n.classesText)}</textarea>`)}</div>`}
     <div class="pf-full"><label class="row" style="font-size:13px;align-items:flex-start"><input type="checkbox" data-pf-node="${mi}:${ni}:classPub" ${planMode!=='after_signup'&&n.classPub!==false?'checked':''} ${planMode==='after_signup'?'disabled':''}><span>发布时同步开放班次与签到（不勾选则先收报名与审批，管理端可先建班与预分班，待一键开班后统一通知并开放签到）</span></label></div>
     ${F.modules.filter(m=>m.nodes.filter(x=>x.k=='signup'&&x.rel=='线下班次培训').length).length>1||F.modules.some(m=>m.nodes.filter(x=>x.k=='signup'&&x.rel=='线下班次培训').length>1)?`<div class="pf-full"><div class="warn" style="margin:0;font-size:12px">检测到多个线下报名模块同时启用。建议只保留 1 套报名/名额配置，其余模块改为「无」，避免多套名额与审批规则冲突。</div>${btn('pfCollapseOffline','仅保留首套线下报名','check','light slim',`${mi}:${ni}`)}</div>`:''}
    </div>`
   }else extra=`<div class="spacing">${field('完成/检核标准',`<input type="text" data-pf-node="${mi}:${ni}:rule" value="${esc(n.rule||'')}">`)}</div>`
  }
  return `<div class="pf-node-drawer"><div class="between"><b>配置任务节点 · ${esc(n.name)}</b><div class="row">${spec.subs.map(s=>btn('pfNodeRel',s,'','chip '+(n.rel==s?'selected':''),`${mi}:${ni}:${s}`)).join('')}</div></div>${extra}</div>`
 }

 const sec4=`<section class="panel pf-sec" id="pf_mod"><div class="between wrap"><div class="pf-sech" style="margin:0"><i>3</i><h3>学习资料、考核与线下班次配置</h3></div>${btn('pfResetMod','恢复类型推荐配置','rotate-ccw','outline slim')}</div>
  <p class="muted" style="margin:8px 0 12px">点击下方 6 类任务磁贴开启/配置参数；选择「报名任务 → 线下班次培训」可完整配置报名制、在训席位上限、审批人与分班。</p>
  ${F.modules.map((m,mi)=>{
   const openIdx=F.openTile&&F.openTile[0]==mi?F.openTile[1]:-1
   return `<div class="pf-mod-card"><div class="between" style="margin-bottom:10px"><input class="pf-mod-name" data-pf-modname="${mi}" value="${esc(m.name)}" placeholder="模块名称…">${F.modules.length>1?btn('pfDelMod','删除模块','trash-2','link subtle',mi):''}</div>
    <div class="pf-tile-grid">${m.nodes.map((n,ni)=>`<button type="button" class="pf-tile ${n.rel!='无'?'on':''} ${openIdx==ni?'editing':''}" data-a="pfTile" data-v="${mi}:${ni}"><div class="between" style="width:100%"><b>${esc(n.name)}</b><span class="pf-dot">${n.rel!='无'?'已启':'未启'}</span></div><small>${esc(pfNodeSummary(n))}</small></button>`).join('')}</div>
    ${openIdx>=0?renderNodeEditor(mi,openIdx,m.nodes[openIdx]):''}
   </div>`
  }).join('')}
  ${btn('pfAddMod','+ 新增学习模块','','outline slim')}
  ${F.type==='新人训'?`<div class="subcard spacing" style="margin-bottom:0"><div class="between wrap" style="margin-bottom:8px"><b>新人训三阶段权限解锁规则（训前 / 训中 / 训后）</b><div class="row" style="gap:6px"><small class="muted">每人最多报名次数</small><input type="number" min="1" max="5" data-pf="maxSignupAttempts" value="${F.maxSignupAttempts||2}" style="width:64px"></div></div><p class="muted" style="font-size:12px;margin-bottom:8px">目标权限说明（仅示意，不替代系统权限中心）；未按期报名将触发预警/关停零售通权限。</p><div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:95px">阶段</th><th>阶段任务</th><th>完成解锁 / 触发权限规则</th></tr></thead><tbody>${(F.newbieStages||[]).map((s,si)=>`<tr><td>${tag(s.name,'blue')}</td><td><input type="text" data-pf-stage="${si}:task" value="${esc(s.task)}"></td><td><input type="text" data-pf-stage="${si}:gate" value="${esc(s.gate)}"></td></tr>`).join('')}</tbody></table></div></div>`:''}
 </section>`

 const secAdv=`<details class="panel pf-sec pf-adv-fold" id="pf_adv">
  <summary class="pf-adv-sum">
   <div class="row wrap" style="gap:8px"><i class="pf-adv-idx">4</i><b>进阶效果评估与灰度对照（可选，已按类型自动预填）</b>${tag(F.goalMain+' '+F.goalBase+'%→'+F.goalTarget+'%','blue')}${tag('对照 '+F.rel+' · 观察 '+F.cycle+'天','gray')}</div>
   <span class="muted" style="font-size:12px">展开调整指标、对照组或灰度比例 ▾</span>
  </summary>
  <div class="pf-adv-body">
   ${sec3}
   <div class="divider"></div>
   <div class="field"><span>下发方式与灰度对照</span>
    <div class="row">${`<label class="chkchip"><input type="radio" name="pf_gray" data-pf-gray="0" ${!F.grayOn?'checked':''}>一次性全量下发</label><label class="chkchip"><input type="radio" name="pf_gray" data-pf-gray="1" ${F.grayOn?'checked':''}>分批灰度下发（留出对照批评估效果）</label>`}</div>
   </div>
   ${F.grayOn?`<div class="twocol spacing">${field('首批灰度比例 (%)',`<input type="number" min="10" max="90" data-pf="grayPct" value="${F.grayPct}">`)}${field('灰度观察天数',`<input type="number" min="7" max="60" data-pf="grayDays" value="${F.grayDays}">`)}</div><p class="muted">系统将按门店随机切分首批约 ${Math.round(targetCount*F.grayPct/100)} 人参训，其余约 ${Math.max(0,targetCount-Math.round(targetCount*F.grayPct/100))} 人进入对照批暂不干预。</p>`:''}
  </div>
 </details>`

 const rightSum=`<div class="pf-sum" id="pfSum">
  <section class="panel kbs-card"><h3>实时概览</h3>
   <dl class="pf-kv" id="pfSumKv">
    <dt>项目</dt><dd><b>${esc(F.name)||'<span class="muted">未命名</span>'}</b></dd>
    <dt>类型</dt><dd>${esc(F.sub?F.type+' · '+F.sub:F.type)}</dd>
    <dt>周期</dt><dd>${esc(F.start)} ~ ${esc(pfDraftDue(F))}</dd>
    <dt>覆盖</dt><dd>${F.areaNationwide?'全国（全部大区）':esc(F.regions.join('、')||'未选')} · 预估 ${targetCount} 人</dd>
    <dt>主指标</dt><dd>${esc(F.goalMain)}<br><b>${F.goalBase}% → ${F.goalTarget}%</b> ${goalOk?tag('合理','teal'):tag('需调整','orange')}</dd>
    <dt>对照</dt><dd>${F.rel} · ${esc(relMap[F.rel]?.n||'')}（${esc(relMap[F.rel]?.trust||'')}）</dd>
    <dt>线下</dt><dd>${offNode?`${offNode.signup} · ${offNode.approver}审批`:'纯线上学习'}</dd>
   </dl>
  </section>
  <section class="panel kbs-card"><h3>规则校验</h3>${rules.map(r=>`<div class="pf-rule ${r.ok?'ok':r.must?'err':'warn'}"><b>${r.ok?'✓':r.must?'!':'·'}</b><span>${esc(r.l)}</span></div>`).join('')}</section>
  <section class="panel kbs-card"><h3>任务节点预览</h3>${F.modules.map((m,i)=>`<div style="margin-top:8px"><b style="font-size:12.5px">${i+1}. ${esc(m.name)}</b><div class="row" style="gap:5px;margin-top:4px">${m.nodes.filter(n=>n.rel!='无').map(n=>tag(n.name+'·'+n.rel,'blue')).join('')||'<small class="muted">暂无启用节点</small>'}</div></div>`).join('')}</section>
 </div>`

 const dock=`<div class="panel pf-dock" id="pfDock"><div class="row" id="pfDockStatus">${miss.length?`<span class="muted">待完善：${miss.map(k=>secLabels[k]).join('、')}</span>`:tag('核心配置已完整，可发布','teal')}</div><div class="row">${btn('cancelProjectForm','取消返回','','outline')}${btn('submitProjectForm',F.editId?'保存项目修改':'创建并发布学习项目','check','primary')}</div></div>`

 return pageHead(F.editId?'编辑学习项目 · '+F.editId:'新建学习项目','先填核心设置（名称、覆盖人群与学习考核），进阶效果评估与灰度对照已按类型自动预填并收起。',go('projects','返回项目列表','arrow-left','outline'))+
 `<div class="pf-layout">${leftNav}<div class="pf-main">${sec1}${sec2}${sec4}${secAdv}${dock}</div>${rightSum}</div>`
}

function submitProjectForm(){
 if(!isHQ())return toast('仅总部运营可操作')
 if(!pfDraft)return
 const F=pfDraft
 if(!F.name.trim())return toast('请填写项目名称')
 if(!F.positions.length)return toast('请至少选择 1 个覆盖岗位')
 const validKps=(F.kps||[]).filter(k=>k&&db.kps.some(x=>x.id===k))
 if(!validKps.length)return toast('请至少关联 1 个知识点（KP）')
 const offNode=pfOfflineNode()
 const afterSignup=!!offNode&&offNode.classPlanMode==='after_signup'
 const nc=pfBuildNodeConfig(F)
 nc.classPlanMode=afterSignup?'after_signup':'preset'
 const areas=F.areaNationwide||!F.regions.length?['全国']:[...F.regions]
 const due=pfDraftDue(F)
 F.end=due
 if(due<F.start)return toast('项目完成截止不能早于下发开始日期')
 const modLabels=F.modules.flatMap(m=>m.nodes.filter(n=>n.rel!='无').map(n=>{
  if(n.k==='learn'&&n.rel==='学堂内容')return `学习：学堂内容(${(n.docIds||[]).length}篇)`
  if(n.k==='exam')return `考试：${(n.paperQIds||[]).length}题`
  return n.name+'：'+n.rel
 }))
 const learnDocIds=[...new Set(F.modules.flatMap(m=>m.nodes.filter(n=>n.k==='learn'&&n.rel==='学堂内容').flatMap(n=>n.docIds||[]).map(Number)))]
 const paperQIds=[...new Set(F.modules.flatMap(m=>m.nodes.filter(n=>n.k==='exam'&&n.rel!=='无').flatMap(n=>n.paperQIds||[])))]
 const extCourses=F.modules.flatMap(m=>m.nodes.filter(n=>n.k==='learn'&&n.rel==='清河大学课程').map(n=>({id:n.extCourseId||'',url:n.extCourseUrl||''})))
 const classes=offNode&&!afterSignup?String(offNode.classesText==null?'华东 1 班（上海静安）\n华北 1 班（北京朝阳）':offNode.classesText).split('\n').map(s=>s.trim()).filter(Boolean):[]
 let classCaps=offNode&&!afterSignup?normalizeClassCaps(classes,offNode.classCaps):{}
 nc.classCaps=structuredClone(classCaps)
 const classPub=offNode?(afterSignup?false:offNode.classPub!==false):false
 const moduleNodes=F.modules.flatMap(m=>m.nodes||[])
 const suggested={docs:pfDefaultDocsForKps(validKps),paperQs:pfDefaultPaperQsForKps(validKps)}
 if(suggested.paperQs.length){
  moduleNodes.filter(n=>n.k==='exam'&&n.rel!=='无'&&!(n.paperQIds||[]).length).forEach(n=>{n.paperQIds=[...suggested.paperQs]})
  const ncQ=[...new Set(moduleNodes.filter(n=>n.k==='exam'&&n.rel!=='无').flatMap(n=>n.paperQIds||[]))]
  nc.paperQIds=ncQ
 }
 if(suggested.docs.length){
  moduleNodes.filter(n=>n.k==='learn'&&n.rel==='学堂内容'&&!(n.docIds||[]).length).forEach(n=>{n.docIds=[...suggested.docs]})
 }
 const tplRef=F.templateId?projectTemplatesAll().find(x=>x.id===F.templateId):null
 const base=+(F.goalBase??tplRef?.goalBase??70),target=+(F.goalTarget??tplRef?.goalTarget??92)
 if(F.editId){
  const cur=db.projects.find(p=>p.id===F.editId)
  if(!cur)return toast('未找到待编辑的学习项目')
  return commitWorkflow(()=>{
   cur.name=F.name.trim()
   cur.type=F.type||cur.type
   cur.sub=F.sub??cur.sub
   cur.topicId=F.topicId||''
   cur.start=F.start;cur.due=due;cur.finishType=F.finishType;cur.finishDays=+F.finishDays||7;cur.finishTime=F.finishTime||due
   cur.positions=[...F.positions];cur.kps=[...validKps]
   cur.staffTag=F.staffTag||'全员'
   cur.areas=areas
   cur.stores=[...(F.stores||[])]
   cur.mids=F.mids??''
   cur.roster=F.useMid?'导入名单(工号)':(cur.roster||'按覆盖角色')
   cur.learnDocIds=learnDocIds;cur.paperQIds=paperQIds;cur.extCourses=extCourses
   if(F.modDirty)cur.modules=modLabels.length?modLabels:cur.modules
   cur.hasOffline=!!offNode;cur.classPub=classPub
   if(offNode){
    const assigned=db.enrollments.filter(e=>e.projId===cur.id&&e.status==='已通过'&&!e.grad&&e.cls)
    if(!classes.length&&assigned.length&&Array.isArray(cur.classes)&&cur.classes.length){
     cur.pendingClassClear=true
     cur.log??=[];cur.log.unshift(`${today()} 清空班次待迁移：仍有 ${assigned.length} 名未结业已分班学员，原班次暂保留`)
     cur.pendingClassNotice=`检测到 ${assigned.length} 名未结业已分班学员，未直接清空班次；请在审批页改派后再清空`
     classCaps=normalizeClassCaps(cur.classes,cur.classCaps||offNode.classCaps)
    }else{
     cur.classes=classes;cur.pendingClassClear=false;cur.classCaps=classCaps
    }
    cur.classPlanMode=afterSignup?'after_signup':'preset'
   }else{cur.classes=[];cur.classCaps={};cur.classPlanMode='preset'}
   nc.classCaps=structuredClone(cur.classCaps||{})
   nc.classPlanMode=cur.classPlanMode||'preset'
   cur.approver=offNode?.approver||cur.approver
   cur.signup=offNode?.signup||cur.signup
   cur.quota=offNode?+offNode.quota||0:0
   cur.signMode=nc.signMode;cur.nodeConfig=nc
   if(F.type==='新人训'){
    cur.maxSignupAttempts=+F.maxSignupAttempts||2
    cur.stages=structuredClone(F.newbieStages||DEFAULT_NEWBIE_STAGES)
   }
   cur.rel=F.rel||cur.rel;cur.cycle=+(F.cycle||cur.cycle||21);cur.grayOn=!!F.grayOn
   cur.grayPct=F.grayPct??50;cur.grayDays=F.grayDays??14
   cur.goal={...(cur.goal||{}),name:F.goalMain||cur.goal?.name||'考试通过率',base,target,dir:F.goalDir||cur.goal?.dir||'高'}
   cur.log??=[];cur.log.unshift(`${today()} 总部更新项目配置（周期 ${F.start} ~ ${due} · 资料 ${learnDocIds.length} 篇 · 考题 ${paperQIds.length} 题）`)
  },()=>{
   const note=cur.pendingClassNotice||'';cur.pendingClassNotice=''
   pfDraft=null;dirty=false;nav('projects',{sub:'list'},true)
   toast(note||`已保存学习项目 ${cur.id} 修改`)
  })
 }
 const id=nextSeqId(db.projects,'PRJ-')
 return commitWorkflow(()=>{
  const created={
   id,name:F.name.trim(),templateId:F.templateId||'',topicId:F.topicId||'',kps:[...validKps],positions:[...F.positions],
   areas,
   stores:[...(F.stores||[])],
   staffTag:F.staffTag||'全员',mids:F.useMid?(F.mids||''):'',
   useMid:!!F.useMid,
   learnDocIds,paperQIds,extCourses,signMode:nc.signMode,nodeConfig:nc,
   goal:{name:F.goalMain||tplRef?.goalMain||'考试通过率',unit:'%',base,target,current:base,dir:F.goalDir||tplRef?.goalDir||'高'},
   modules:modLabels.length?modLabels:['知识与QA学习','KP诊断测验'],
   hasOffline:!!offNode,classPub,
   classes,
   classCaps:structuredClone(classCaps),
   classPlanMode:afterSignup?'after_signup':'preset',
   approver:offNode?.approver||'门店店长',
   status:F.start>today()?'未生效':'进行中',start:F.start,due,finishType:F.finishType,finishDays:+F.finishDays||7,finishTime:F.finishTime||due,
   type:F.type||tplRef?.type||'新品训',sub:F.sub??tplRef?.sub??'',signup:offNode?.signup||'指派制',
   ...(F.type==='新人训'?{maxSignupAttempts:+F.maxSignupAttempts||2,stages:structuredClone(F.newbieStages||DEFAULT_NEWBIE_STAGES)}:{}),
   roster:F.useMid?'导入名单(工号)':'按覆盖角色',mids:F.useMid?(F.mids||''):'',quota:offNode?+offNode.quota||0:0,
   rel:F.rel||tplRef?.rel||'E',cycle:+(F.cycle||tplRef?.cycle||21),grayOn:!!F.grayOn,grayPct:F.grayPct??50,grayDays:F.grayDays??14,
   trend:{before:[base-3,base-1,base,base],after:[base+1,base+3,base+5,base+7],control:[base-2,base,base+1,base+1]},
   conclusion:'',log:[`${today()} 总部通过全页表单创建学习项目（${F.type}${F.sub?'·'+F.sub:''} / 对照 ${F.rel}${tplRef?' / 模板：'+tplRef.name:''}）`]
  }
  db.projects.unshift(created)
  if(F.topicId){const tp=db.topicsPool.find(x=>x.id==F.topicId);if(tp){tp.flow='已采纳';tp.projectId=id}}
  if(created.signup==='指派制')syncProjectAssignments(created,true)
  if(created.status==='进行中'){
   const targets=projectScopePeople(created)
   targets.forEach(idx=>db.notices.unshift({text:'新学习项目开放 · '+F.name.trim(),recipient:idx,page:'learn'}))
   if(!targets.length)db.notices.unshift({text:'新学习项目开放（暂无匹配学员） · '+F.name.trim(),recipient:db.person,page:'learn'})
  }
 },()=>{pfDraft=null;dirty=false;nav('projects',{sub:'list'},true);toast('学习项目 '+id+' 已发布')})
}

/* ---------- 5. 域内配置页与轻量全局设置（方案 A：配置按域拆回各后台 + 顶栏齿轮收口为全局设置） ---------- */

// 5A. 知识治理 → 知识与检索配置（kbConfig）
function kbConfigPage(){
 const sub=(view.kbCfgSub==='searchCfg'||view.kbCfgSub==='knowTpl')?view.kbCfgSub:'knowTpl'
 const tabs=[
  ['knowTpl','知识模板配置'],
  ['searchCfg','AI 语料与检索评测']
 ]
 const body=sub==='searchCfg'?searchConfigPanel():knowTplConfigPanel()
 return pageHead('检索与配置','集中管理知识正文模板、AI 搜问加权规则与语料评测集；参数字段与能源字典已统一归口「车型与竞品 → 参数字段管理」。',
  row(go('catalogCfg','管理知识目录 →','list-tree','outline'),go('config','全局设置','settings-2','outline slim'))
 )+
 `<div class="panel cfg-groups"><div class="cfg-grp"><span class="cfg-grp-lbl">知识管理配置</span><div class="row wrap" style="gap:6px">${tabs.map(([k,l])=>btn('kbCfgSub',l,'','chip '+(sub==k?'selected':''),k)).join('')}</div></div></div>`+body
}

// 5B. 培训 → 培训规则与配置（trainConfig）
function trainConfigPage(){
 const sub=view.trainCfgSub||'rules'
 const tabs=[
  ['rules','考核阈值与指标库'],
  ['projTpl','学习项目模板'],
  ['qRule','题库生成规则'],
  ['trainDict','培训类型与模块字典']
 ]
 let body=''
 if(sub==='rules'){
  const dims=evalDimsOf()
  body=`<div class="twocol">`+
  section('考核与任务负荷阈值',`<form data-f="saveCfg">${field('默认知识点达标线（分）',input('passScore',String(db.cfg?.passScore||80),'','number'))}${field('单次摸底测抽题数',input('diagCount',String(db.cfg?.diagCount||5),'','number'))}${field('每店每周在途任务上限',input('limit',String(db.cfg?.limit||10),'','number'))}<button class="primary spacing">保存配置</button></form>`)+
  section('评估指标库',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>指标名称与口径</th><th style="width:75px">目标</th><th style="width:85px;text-align:right">状态</th></tr></thead><tbody>${(db.indicators||[]).map(ind=>`<tr><td><b>${esc(ind.name)}</b><div class="muted" style="font-size:12px">${esc(ind.src)} · ${esc(ind.formula)}</div></td><td>${ind.target}%</td><td style="text-align:right">${btn('toggleIndicator',ind.on?'已启用':'已停用','',(ind.on?'light':'outline')+' slim',ind.id)}</td></tr>`).join('')}</tbody></table></div>`,btn('newIndicatorModal','新增指标','plus','outline slim'))+
  `</div>`+
  `<div id="trainCfgDims" style="margin-top:14px">`+
  section('员工能力评价维度与双圈雷达权重',`<form data-f="saveEvalDims"><div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:150px">能力维度</th><th style="width:110px">权重 (%)</th><th style="width:110px">全城标尺</th><th>关联知识点（决定外圈学/考分）</th></tr></thead><tbody>${dims.map(d=>`<tr><td><b>${esc(d.name)}</b></td><td><input type="number" name="wt_${d.dk}" value="${d.weight}" style="width:76px"></td><td><input type="number" name="tg_${d.dk}" value="${d.target}" style="width:76px"></td><td>${d.kps.map(k=>tag(k,'purple')).join(' ')}</td></tr>`).join('')}</tbody></table></div><div class="between spacing" style="margin-bottom:0"><small class="muted">权重总计：${dims.reduce((s,d)=>s+Number(d.weight||0),0)}% · 实时驱动群体与个人双圈雷达图</small><button class="primary">保存维度配置</button></div></form>`)+
  `</div>`
 }else if(sub==='projTpl'){
  const pTpls=projectTemplatesAll()
  body=section(`学习项目模板库（共 ${pTpls.length} 套）`,
   `<p class="muted" style="margin-top:0">将高频复用项目沉淀为标准模板，新建学习项目时一键套用默认目标、对照方式与学习模块组合。内置模板可编辑与重命名，自定义模板可删除。</p><div class="tblwrap"><table class="cms-table"><thead><tr><th>模板名称</th><th>培训类型</th><th>默认目标</th><th>对照/周期</th><th style="width:220px;text-align:right">操作</th></tr></thead><tbody>${pTpls.map(t=>`<tr><td><b>${esc(t.name)}</b><div class="muted" style="font-size:12px">${esc(t.desc||'')}</div>${t.builtIn?tag('内置模板','gray'):tag('自定义','teal')}</td><td>${tag(t.sub||t.type,'blue')}</td><td>${esc(t.goalMain)}（${t.goalBase}%→${t.goalTarget}%）</td><td>${esc(t.rel)} · ${t.cycle} 天</td><td style="text-align:right">${row(btn('editProjTpl','编辑 / 重命名','pencil-line','outline slim',t.id),btn('newProjFromTpl','由此新建','plus','outline slim',t.id),!t.builtIn?btn('delProjTpl','删除','','link err',t.id):'')}</td></tr>`).join('')}</tbody></table></div>`,
   btn('newProjModal','新建学习项目','plus','primary slim'))
 }else if(sub==='qRule'){
  const qRule=questionGenRuleOf()
  body=section('智能出题规则配置',`<p class="muted" style="margin-top:0">配置从知识正文自动生成考试题目时的最大题量、题型组合、知识点归属策略与入库审核开关。</p><form data-f="saveQuestionGenRule">
   ${field('单次最多生成题量（1–20 题）',`<input type="number" name="maxCount" min="1" max="20" value="${qRule.maxCount||4}">`)}
   <div class="field"><span>自动生成题型（多选）</span><div class="row wrap" style="gap:8px">
    <label class="chkchip"><input type="checkbox" name="qt_redline" value="1" ${(qRule.types||[]).includes('redline')?'checked':''}>合规红线纠错题</label>
    <label class="chkchip"><input type="checkbox" name="qt_core" value="1" ${(qRule.types||[]).includes('core')?'checked':''}>核心口径单选题</label>
    <label class="chkchip"><input type="checkbox" name="qt_steps" value="1" ${(qRule.types||[]).includes('steps')?'checked':''}>标准步骤顺序题</label>
   </div></div>
   ${field('知识点绑定策略',`<select name="kpStrategy">
    <option value="doc_first" ${qRule.kpStrategy==='doc_first'?'selected':''}>优先文档归属知识点（兼容项目知识点）</option>
    <option value="project_all" ${qRule.kpStrategy==='project_all'?'selected':''}>绑定项目全部关联知识点</option>
    <option value="primary_only" ${qRule.kpStrategy==='primary_only'?'selected':''}>仅绑定主知识点</option>
   </select>`)}
   <label class="row spacing"><input type="checkbox" name="requireConfirm" value="1" ${qRule.requireConfirm!==false?'checked':''}><span>自动生成题目先进入题库「待确认」队列，人工确认后投入正式测验</span></label>
   <button class="primary spacing">保存出题规则</button>
  </form>`)
 }else{
  const tDefs=typeDefAll(),subsMap=trainSubsAll(),relMap=relMethodsAll(),nKinds=nodeKindsAll()
  const rows=Object.entries(tDefs)
  body=`<div class="twocol">`+
  section('培训类型与子类字典',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>培训类型</th><th>主指标</th><th>辅助指标</th><th style="width:150px">对照方式</th><th style="width:75px">周期</th><th style="width:110px;text-align:right">操作</th></tr></thead><tbody>${rows.map(([k,v])=>{const rm=relMap[v.rel]||{n:v.rel,trust:'中'};return `<tr><td><b>${esc(k)}</b>${subsMap[k]?.length?`<div class="muted" style="font-size:12px">${esc(subsMap[k].join(' / '))}</div>`:''}</td><td>${esc(v.main)}</td><td class="muted" style="font-size:12px">${esc((v.aux||[]).join(' / '))}</td><td>${tag(v.rel,v.rel=='A'||v.rel=='B'?'teal':v.rel=='F'||v.rel=='G'?'red':'blue')} ${esc(rm.n)}<div class="muted" style="font-size:12px">可信度 ${esc(rm.trust)}</div></td><td>${v.cycle} 天</td><td style="text-align:right">${row(btn('editTrainType','编辑','','link blueText',k),!TYPE_DEF[k]?btn('delTrainType','删除','','link err',k):'')}</td></tr>`}).join('')}</tbody></table></div>`,btn('newTypeModal','新增培训类型','plus','primary slim'))+
  section('学习模块节点种类',`<div class="column" style="gap:8px">${nKinds.map(n=>`<div class="between wrap" style="padding:8px 0;border-bottom:1px solid var(--line)"><div class="row wrap" style="gap:8px">${tag(n.name,'blue')}<small class="muted">${esc((n.subs||[]).join(' / '))}</small></div><div class="row" style="gap:6px">${btn('editNodeKindModal','编辑','','link blueText',n.k)}${!NODE_KINDS.some(x=>x.k===n.k)?btn('delNodeKind','删除','','link err',n.k):''}</div></div>`).join('')}</div>`,btn('newNodeKindModal','新增节点种类','plus','outline slim'))+
  `</div>`+
  `<div style="margin-top:14px">`+
  section('效果对照方式与可信度',`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:55px">代号</th><th style="width:130px">对照方式</th><th style="width:72px">可信度</th><th>说明</th><th style="width:95px;text-align:right">操作</th></tr></thead><tbody>${Object.entries(relMap).map(([k,v])=>`<tr><td><b>${esc(k)}</b></td><td>${esc(v.n)}</td><td>${tag(v.trust,v.trust=='高'?'teal':v.trust=='中'?'blue':'red')}</td><td class="muted" style="font-size:12px">${esc(v.why)}</td><td style="text-align:right">${row(btn('editRelMethodModal','编辑','','link blueText',k),!REL_METHOD[k]?btn('delRelMethod','删除','','link err',k):'')}</td></tr>`).join('')}</tbody></table></div>`,btn('newRelMethodModal','新增对照方式','plus','outline slim'))+
  `</div>`
 }
 return pageHead('培训配置','集中维护考核阈值与指标库、学习项目模板、智能出题规则及培训类型与模块字典，修改后即时生效。',
  go('config','全局设置','settings-2','outline slim')
 )+
 `<div class="panel cfg-groups"><div class="cfg-grp"><span class="cfg-grp-lbl">培训配置项</span><div class="row wrap" style="gap:6px">${tabs.map(([k,l])=>btn('trainCfgSub',l,'','chip '+(sub==k?'selected':''),k)).join('')}</div></div></div>`+body
}

// 5C. 顶栏右上角齿轮 → 轻量全局设置（config）
function rolePermOverviewHtml(){
 const maySeeFor=(rk,p)=>{
  const hq=rk==='hq',own=hq||rk==='tech'||rk==='support',mgr=rk==='manager',reg=rk==='regional',exp=rk==='tech'||rk==='support'
  if(['manage','review','edit','publish','vehAdmin','cmpEdit','cmpAiImport','vehTplMgr','kpAiGen'].includes(p))return own
  if(['kp','projects','signoff','access','training','storeCoach','trainHome','topics'].includes(p))return own||mgr||reg
  if(['stats','ticket'].includes(p))return hq||mgr||reg||exp
  if(['plan','config','kbConfig','trainConfig','catalogCfg','projectForm'].includes(p))return hq
  return true
 }
 const rows=Object.entries(roles).map(([rk,info])=>{
  const mods=TOP_MODULES.filter(m=>m.items.some(([p])=>maySeeFor(rk,p))).map(m=>m.label)
  const hasCfg=maySeeFor(rk,'config')
  const hasKbCfg=maySeeFor(rk,'kbConfig')
  const hasTrCfg=maySeeFor(rk,'trainConfig')
  const hasVehAdmin=maySeeFor(rk,'vehAdmin')
  const tags=[
   hasVehAdmin?tag('车型后台维护','blue'):'',
   hasKbCfg?tag('检索与配置','purple'):'',
   hasTrCfg?tag('培训规则配置','teal'):'',
   hasCfg?tag('全局设置','orange'):'',
   mods.length===1?tag('纯前台一线视野','gray'):''
  ].filter(Boolean).join(' ')
  const scopeDesc=typeof actorScopeDescriptor==='function'?actorScopeDescriptor(rk):{label:'—'}
  return `<tr><td><b>${esc(info[0])}</b></td><td>${tag(info[3],info[3]==='L1'?'orange':info[3]==='L2'?'purple':info[3]==='L3'?'blue':'gray')}</td><td><small>${esc(scopeDesc.label)}</small></td><td>${mods.map(m=>tag(m,'blue')).join(' ')}</td><td>${tags||'<span class="muted">区域/门店治理与培训管理</span>'}</td></tr>`
 })
 return section('11 角色权限与前后台隔离概览',`<p class="muted" style="margin-top:0">前后台彻底分离：一线岗位顶栏仅展示「工作台」，治理与培训后台按岗位职责精准放权。纯函数按角色参数计算，渲染过程不修改当前登录身份。</p><div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:155px">角色名称</th><th style="width:68px">层级</th><th style="width:155px">组织覆盖口径</th><th style="width:205px">顶栏可见模块</th><th>关键后台权限</th></tr></thead><tbody>${rows.join('')}</tbody></table></div>`)
}

function configPage(){
 const sub=(view.cfgSub==='data'||view.cfgSub==='system')?'data':'taskRules'
 const tabs=[
  ['taskRules','自动化任务流转规则'],
  ['data','系统状态与角色权限概览']
 ]
 const shortcuts=`<div class="panel cfg-shortcuts-grid cfg-shortcut-strip" style="padding:8px 14px;margin-bottom:10px">
  <div class="row wrap" style="gap:8px;align-items:center"><b>检索与配置</b><small class="muted">知识模板、预警与飞书摘要（演示模拟）、单句实测与 ${searchEvalAll().length} 条语料评测集</small>${btn('go','前往检索与配置 →','arrow-right','link blueText slim','kbConfig')}</div>
  <div class="row wrap" style="gap:8px;align-items:center"><b>培训配置</b><small class="muted">考核阈值、项目模板、出题规则与培训字典</small>${btn('go','前往培训配置 →','arrow-right','link blueText slim','trainConfig')}</div>
 </div>`
 let body=''
 if(sub==='taskRules'){
  body=taskRulesConfigPanel()
 }else{
  body=rolePermOverviewHtml()+workspacePanel()+section('本地存储与演示数据',`<p>当前数据存储于本地浏览器（版本 v${db.schemaVersion||8} · 共 ${db.docs.length} 条知识、${db.kps.length} 个知识点、${db.classes.length} 门课程、${(db.drills||[]).length} 个演练、${db.projects.length} 个学习项目、${(db.tasks||[]).length} 条待办任务）。</p><div class="row spacing">${btn('reset','恢复初始演示数据','rotate-ccw','danger')}${typeof hasV7Backup==='function'&&hasV7Backup()?btn('restoreV7Backup','恢复迁移前数据（v7 备份）','history','outline'):''}</div>`)
 }
 return pageHead('全局设置','集中管理自动化任务流转规则、系统存储状态与角色权限概览（独立全局入口，业务域配置请前往对应后台模块）。')+
 shortcuts+
 `<div class="panel cfg-groups cfg-desktop-tabs"><div class="cfg-grp"><span class="cfg-grp-lbl">全局配置项</span><div class="row wrap" style="gap:6px">${tabs.map(([k,l])=>btn('cfgSub',l,'','chip '+(sub==k?'selected':''),k)).join('')}</div></div></div>`+body
}

function newTypeModal(editKey=''){
 const tDefs=typeDefAll(),relMap=relMethodsAll(),subs=trainSubsOf(editKey)||[]
 const cur=editKey&&tDefs[editKey]?tDefs[editKey]:null
 openModal(cur?'编辑培训类型 · '+editKey:'新增培训类型',`<form data-f="addTrainType"><input type="hidden" name="origKey" value="${esc(editKey)}">${field('类型名称 *',input('name',editKey,'例如：季度复训'))}${field('子类列表（选填，用 / 或逗号分隔）',input('subs',subs.join(' / '),'例如：春季复训 / 冬季专项'))}${field('主指标 *',select('main',[...new Set((db.indicators||[]).map(i=>i.name).concat(Object.values(tDefs).map(v=>v.main)))],cur?.main||tDefs['新品训']?.main||'考试通过率'))}${field('辅助指标',input('aux',(cur?.aux||[]).join(' / '),'用 / 分隔，例如：试驾→锁单率'))}<div class="twocol">${field('对照方式',`<select name="rel">${Object.entries(relMap).map(([k,v])=>`<option value="${k}" ${(cur?.rel||'A')===k?'selected':''}>${k} ${esc(v.n)}</option>`).join('')}</select>`)}${field('观察周期（天）',input('cycle',String(cur?.cycle||21),'','number'))}</div><button class="primary full spacing">保存类型</button></form>`)
}
function addTrainType(f){
 if(!isHQ()){toast('仅总部运营可维护培训类型');return false}
 const name=(f.name||'').trim()
 if(!name)return toast('请填写类型名称')
 const dicts=ensureTrainDicts()
 const origKey=(f.origKey||'').trim()
 const def={main:f.main||'考试通过率',aux:String(f.aux||'').split('/').map(x=>x.trim()).filter(Boolean),rel:f.rel||'A',cycle:+f.cycle||21}
 const subs=String(f.subs||'').split(/[\/,，]/).map(x=>x.trim()).filter(Boolean)
 if(origKey&&origKey!==name){
  delete dicts.typeDef[origKey];delete dicts.trainSubs[origKey]
  const oi=dicts.trainTypes.indexOf(origKey)
  if(oi>=0)dicts.trainTypes.splice(oi,1,name)
  if(typeof pfDraft!=='undefined'&&pfDraft?.type===origKey)pfDraft.type=name
 }
 dicts.typeDef[name]=def
 if(!dicts.trainTypes.includes(name))dicts.trainTypes.push(name)
 if(subs.length){
  dicts.trainSubs[name]=subs
  subs.forEach(s=>{if(!dicts.typeDef[s])dicts.typeDef[s]=structuredClone(def)})
 }else if(dicts.trainSubs[name]){
  delete dicts.trainSubs[name]
 }
 save();closeModal();render(true);toast(origKey?'已更新培训类型与子类字典':'已新增培训类型并即时生效')
 return true
}
function delTrainType(k){
 if(!isHQ()){toast('仅总部运营可删除培训类型');return false}
 const dicts=ensureTrainDicts()
 if(!k||!dicts.typeDef[k]){toast('未找到该培训类型');return false}
 const subs=dicts.trainSubs[k]||[]
 const prjRefs=(db.projects||[]).filter(p=>p.type===k||(p.sub&&subs.includes(p.sub)))
 const tplRefs=typeof projectTemplatesAll==='function'?projectTemplatesAll().filter(t=>t.type===k||(t.sub&&subs.includes(t.sub))):[]
 openModal('删除培训类型确认 · '+k,`
  <div class="train-type-del-confirm" data-tt-key="${esc(k)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定删除培训类型「<b>${esc(k)}</b>」吗？</p>
   <div class="subcard" style="margin:8px 0 10px;padding:10px 12px">
    <div class="between wrap" style="gap:6px"><b style="font-size:12.5px">引用影响预览</b><span>${tag('学习项目 '+prjRefs.length+' 个',prjRefs.length?'orange':'teal')}${tag('项目模板 '+tplRefs.length+' 个',tplRefs.length?'orange':'gray')}${tag('子类字典 '+subs.length+' 项','blue')}</span></div>
    ${prjRefs.length?`<div class="muted" style="margin-top:6px;font-size:12px">${prjRefs.slice(0,5).map(p=>`<div>· ${esc(p.id)} ${esc(p.name)}</div>`).join('')}</div>`:''}
    ${subs.length?`<p class="muted" style="margin:6px 0 0;font-size:12px">包含子类：${subs.map(esc).join('、')}</p>`:''}
    <p class="muted" style="margin:8px 0 0;font-size:12px">说明：仅从培训类型字典移除该类型及子类配置；已被学习项目引用的历史类型名称作为快照保留，不会删除学习项目本身。</p>
   </div>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="trainTypeDelConfirm" data-v="${esc(k)}">${ic('trash-2',14)}确认删除培训类型</button></div>
  </div>`)
 return false
}
function confirmDelTrainType(k){
 if(!isHQ()){toast('仅总部运营可删除培训类型');return false}
 const dicts=ensureTrainDicts()
 if(!k||!dicts.typeDef[k]){toast('未找到该培训类型');return false}
 delete dicts.typeDef[k];delete dicts.trainSubs[k]
 dicts.trainTypes=(dicts.trainTypes||[]).filter(x=>x!==k)
 if(typeof pfDraft!=='undefined'&&pfDraft?.type===k)applyPfType(dicts.trainTypes[0]||'新品训')
 save();closeModal();render(true);toast('已删除自定义培训类型');return true
}

function openNodeKindModal(editKey=''){
 if(!isHQ())return toast('仅总部运营可维护节点种类')
 const cur=editKey?nodeKindsAll().find(x=>x.k===editKey):null
 openModal(cur?'编辑学习模块节点 · '+cur.name:'新增学习模块节点种类',`<form data-f="saveNodeKind">
  <input type="hidden" name="origKey" value="${esc(editKey)}">
  <div class="twocol">
   ${field('节点编码（英文）*',input('k',cur?.k||'','例如：workshop'))}
   ${field('节点名称 *',input('name',cur?.name||'','例如：工作坊'))}
  </div>
  ${field('可选配置项（用 / 或逗号分隔，建议含「无」）*',input('subs',(cur?.subs||['无','线上工作坊','门店共创']).join(' / '),'无 / 线上工作坊 / 门店共创'))}
  <div class="row spacing"><button class="primary">保存节点种类</button>${btn('close','取消','','outline')}</div>
 </form>`)
}
function saveNodeKind(f){
 if(!isHQ())return toast('仅总部运营可维护节点种类')
 const k=(f.k||'').trim().toLowerCase().replace(/[^a-z0-9_-]/g,'')
 const name=(f.name||'').trim()
 const subs=String(f.subs||'').split(/[\/,，]/).map(x=>x.trim()).filter(Boolean)
 if(!k||!name||!subs.length)return toast('请填写节点编码、名称和至少 1 个配置项')
 const dicts=ensureTrainDicts()
 const list=dicts.nodeKinds
 const orig=(f.origKey||'').trim()
 const idx=list.findIndex(x=>x.k===(orig||k))
 if(idx>=0)list[idx]={k,name,subs}
 else list.push({k,name,subs})
 save();closeModal();render(true);toast('已保存学习模块节点种类：'+name)
}
function delNodeKind(k){
 if(!isHQ()){toast('仅总部运营可维护节点种类');return false}
 const dicts=ensureTrainDicts()
 const cur=(dicts.nodeKinds||[]).find(x=>x.k===k)
 if(!cur){toast('未找到该节点种类');return false}
 const prjRefs=(db.projects||[]).filter(p=>(p.nodeConfig?.modules||[]).some(m=>(m.nodes||[]).some(n=>n.k===k)))
 openModal('删除节点种类确认 · '+cur.name,`
  <div class="node-kind-del-confirm" data-nk-key="${esc(k)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定删除学习模块节点种类「<b>${esc(cur.name)}</b>」（编码 ${esc(k)}）吗？</p>
   <div class="subcard" style="margin:8px 0 10px;padding:10px 12px">
    <div class="between"><b style="font-size:12.5px">引用影响预览</b>${tag('学习项目引用 '+prjRefs.length+' 个',prjRefs.length?'orange':'teal')}</div>
    ${prjRefs.length?`<div class="muted" style="margin-top:6px;font-size:12px">${prjRefs.slice(0,5).map(p=>`<div>· ${esc(p.id)} ${esc(p.name)}</div>`).join('')}</div>`:'<p class="muted" style="margin:6px 0 0;font-size:12px">当前没有学习项目节点配置引用该种类。</p>'}
    <p class="muted" style="margin:8px 0 0;font-size:12px">说明：仅从新建项目的可选节点种类字典移除，不删除存量项目已保存的节点。</p>
   </div>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="nodeKindDelConfirm" data-v="${esc(k)}">${ic('trash-2',14)}确认删除节点种类</button></div>
  </div>`)
 return false
}
function confirmDelNodeKind(k){
 if(!isHQ()){toast('仅总部运营可维护节点种类');return false}
 const dicts=ensureTrainDicts()
 if(!(dicts.nodeKinds||[]).some(x=>x.k===k)){toast('未找到该节点种类');return false}
 dicts.nodeKinds=dicts.nodeKinds.filter(x=>x.k!==k)
 save();closeModal();render(true);toast('已删除节点种类')
 return true
}

function openRelMethodModal(editKey=''){
 if(!isHQ())return toast('仅总部运营可维护对照方式')
 const cur=editKey?relMethodsAll()[editKey]:null
 openModal(cur?'编辑对照方式 · '+editKey:'新增对照方式',`<form data-f="saveRelMethod">
  <input type="hidden" name="origKey" value="${esc(editKey)}">
  <div class="twocol">
   ${field('代号（如 H）*',input('k',editKey,'例如：H'))}
   ${field('对照方式名称 *',input('n',cur?.n||'','例如：区域配对抽样'))}
  </div>
  ${field('可信度 *',select('trust',['高','中','低'],cur?.trust||'中'))}
  ${field('说明 *',input('why',cur?.why||'','说明对照组选取方式与适用边界'))}
  <div class="row spacing"><button class="primary">保存对照方式</button>${btn('close','取消','','outline')}</div>
 </form>`)
}
function saveRelMethod(f){
 if(!isHQ())return toast('仅总部运营可维护对照方式')
 const k=(f.k||'').trim().toUpperCase().replace(/[^A-Z0-9_-]/g,'')
 const n=(f.n||'').trim(),why=(f.why||'').trim()
 if(!k||!n)return toast('请填写代号与对照方式名称')
 const dicts=ensureTrainDicts()
 const orig=(f.origKey||'').trim()
 if(orig&&orig!==k)delete dicts.relMethods[orig]
 dicts.relMethods[k]={n,trust:f.trust||'中',why:why||n}
 save();closeModal();render(true);toast('已保存对照方式：'+k+' · '+n)
}
function delRelMethod(k){
 if(!isHQ()){toast('仅总部运营可维护对照方式');return false}
 const dicts=ensureTrainDicts()
 if(!dicts.relMethods||!dicts.relMethods[k]){toast('未找到该对照方式');return false}
 const prjRefs=(db.projects||[]).filter(p=>p.rel===k)
 const typeRefs=Object.entries(dicts.typeDef||{}).filter(([name,d])=>d&&d.rel===k).map(([name])=>name)
 openModal('删除对照方式确认 · '+k,`
  <div class="rel-method-del-confirm" data-rm-key="${esc(k)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定删除效果对照方式「<b>${esc(k)} · ${esc(dicts.relMethods[k].n||'')}</b>」吗？</p>
   <div class="subcard" style="margin:8px 0 10px;padding:10px 12px">
    <div class="between wrap" style="gap:6px"><b style="font-size:12.5px">引用影响预览</b><span>${tag('学习项目 '+prjRefs.length+' 个',prjRefs.length?'orange':'teal')}${tag('培训类型 '+typeRefs.length+' 个',typeRefs.length?'orange':'gray')}</span></div>
    ${typeRefs.length?`<p class="muted" style="margin:6px 0 0;font-size:12px">引用该对照方式的培训类型：${typeRefs.map(esc).join('、')}</p>`:''}
    <p class="muted" style="margin:8px 0 0;font-size:12px">说明：仅从对照方式字典移除该代号，历史项目与培训类型已保存的对照代号作为快照保留。</p>
   </div>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="relMethodDelConfirm" data-v="${esc(k)}">${ic('trash-2',14)}确认删除对照方式</button></div>
  </div>`)
 return false
}
function confirmDelRelMethod(k){
 if(!isHQ()){toast('仅总部运营可维护对照方式');return false}
 const dicts=ensureTrainDicts()
 if(!dicts.relMethods||!dicts.relMethods[k]){toast('未找到该对照方式');return false}
 delete dicts.relMethods[k]
 save();closeModal();render(true);toast('已删除对照方式 '+k)
 return true
}

function saveQuestionGenRule(f){
 if(!isHQ())return toast('仅总部运营可维护出题规则')
 const types=[]
 if(f.qt_redline)types.push('redline')
 if(f.qt_core)types.push('core')
 if(f.qt_steps)types.push('steps')
 if(!types.length)return toast('请至少选择 1 种自动生成题型')
 const dicts=ensureTrainDicts()
 dicts.questionGenRule={
  maxCount:Math.max(1,Math.min(20,+f.maxCount||4)),
  types,
  kpStrategy:f.kpStrategy||'doc_first',
  requireConfirm:!!f.requireConfirm
 }
 save();render(true);toast('题库自动生成规则已保存并生效')
}

function newIndicatorModal(){
 openModal('新增业务评估指标',`<form data-f="addIndicator">${field('指标名称 *',input('name','','例如：试驾预约转化率'))}${field('数据来源 *',input('src','门店运营 / BI 看板'))}${field('计算口径（分子 ÷ 分母）*',input('formula','','成功转化数 ÷ 总接待数'))}<div class="twocol">${field('目标值 (%)',input('target','90','','number'))}${field('方向',select('dir',['高','低'],'高'))}</div><button class="primary full spacing">保存并启用</button></form>`)
}
function addIndicator(f){
 if(!isHQ()){toast('仅总部运营可新增评估指标');return false}
 if(!f.name.trim())return toast('请填写指标名称')
 db.indicators||=[]
 db.indicators.push({id:'IND-'+String(db.indicators.length+1).padStart(2,'0'),name:f.name.trim(),src:f.src.trim()||'人工录入',cat:'biz',formula:f.formula.trim()||'达标数 ÷ 总数',dir:f.dir||'高',target:+f.target||90,on:true})
 save();closeModal();render(true);toast('已新增评估指标')
}

function autoSaveDirBase(dirId){
 if(!isHQ()||!dirId)return
 const form=document.querySelector('form[data-f="saveDirRule"]')
 if(!form)return
 const inp=form.querySelector('[name="dirName"]'),sel=form.querySelector('[name="parentId"]')
 const cur=flatFolders().find(x=>x.id===dirId)||catalogTree().find(g=>g.id===dirId)
 if(!cur||!inp)return
 const name=(inp.value||'').trim()
 if(!name){inp.value=cur.name||'';return}
 const isChild=flatFolders().some(x=>x.id===dirId)
 const parent=sel?sel.value:(cur.parent||'')
 if(name===(cur.name||'')&&(!isChild||parent===(cur.parent||'')))return
 saveDirRule({dirId,dirName:name,...(parent?{parentId:parent}:{})})
}
