/* ========== 培训全链路与知识目录治理专属页面：工作台美学目录治理台 / 培训工作台 / 课题池 / 上架发布 / 学习项目 / 配置中心 ========== */

/* ---------- 0. 知识治理 → 目录与标签（重构版：清晰目录树 + 简化责权继承 + 300+ 岗位级联选择 + 横向标签体系） ---------- */
let posPickerState=null

function selectCfgDir(id){
 view.dirTab='dirs';view.cfgDirId=id;render(true)
}
function saveDirRule(f){
 const rules=ensureDirRules()
 const isChild=flatFolders().some(x=>x.id===f.dirId)
 const curRule=dirRuleOf(f.dirId)
 if(f.dirName&&f.dirName.trim()){
  db.folderOverrides||={}
  db.folderOverrides[f.dirId]={...(db.folderOverrides[f.dirId]||{}),name:f.dirName.trim()}
 }
 if(isChild&&f.parentId){
  const cur=flatFolders().find(x=>x.id===f.dirId)
  if(cur&&cur.parent!==f.parentId){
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
   requireEndDate:curRule.requireEndDate,
   requireRef:curRule.requireRef,
   enableCars:curRule.enableCars,
   minorAutoPublish:curRule.minorAutoPublish
  }
 }
 save();render(true);toast('目录配置已保存')
}
function enableDirCustomRule(id){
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
 const rules=ensureDirRules()
 delete rules[id]
 save();render(true);toast('已恢复继承一级目录责权')
}
function moveChildFolder(childId,targetParentId){
 const cur=flatFolders().find(x=>x.id===childId)
 if(!cur||cur.parent===targetParentId)return
 db.folderOverrides||={}
 db.folderOverrides[childId]={...(db.folderOverrides[childId]||{}),parent:targetParentId}
 save();render(true);toast(`已将「${cur.name}」归入「${catalogTree().find(g=>g.id===targetParentId)?.name||targetParentId}」`)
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
function removeDirScopeChip(dirId,target,kind,key){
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
 if(!posPickerState)return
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
 const hit=findTagNode(f.tagId);if(!hit)return
 const name=(f.name||'').trim();if(!name)return toast('标签名称不能为空')
 hit.node.name=name
 if(hit.level===1)hit.node.desc=(f.desc||'').trim()
 save();render(true);toast('标签信息已保存')
}
function addInlineChildTag(f){
 const name=(f.childName||'').trim();if(!name)return toast('请输入下级标签名称')
 const hit=findTagNode(f.parentId);if(!hit)return
 if(hit.level>=4)return toast('已达到最大层级（4 级）')
 hit.node.children||=[]
 const id='tag-'+Date.now().toString(36).slice(-5)
 hit.node.children.push({id,name,children:[]})
 delete treeCollapsed['tag_'+hit.node.id]
 save();render(true);toast(`已添加 ${hit.level+1} 级标签：${name}`)
}
function deleteTagNode(id){
 const hit=findTagNode(id);if(!hit)return
 const idx=hit.siblings.findIndex(x=>x.id===id)
 if(idx>=0)hit.siblings.splice(idx,1)
 if(view.cfgTagId===id)view.cfgTagId=hit.parent?.id||ensureTagTrees()[0]?.id||''
 save();render(true);toast('已删除标签：'+hit.node.name)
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
       <div class="row wrap" style="gap:10px;align-items:center">
        <input type="text" name="dirName" class="cat-name-inp" value="${esc(selObj?.name||'')}" aria-label="目录名称">
        ${isChild?`<select name="parentId" class="cat-parent-sel" title="调整所属一级目录">${tree.map(g=>`<option value="${esc(g.id)}" ${selObj?.parent===g.id?'selected':''}>归属一级：${esc(g.name)}</option>`).join('')}</select>`:''}
        <button type="submit" class="outline slim">${ic('check',14)}保存名称</button>
       </div>
      </div>
      <div class="row wrap" style="gap:8px;align-items:center">
       <div class="cat-kpi"><b>${liveDocs.length}</b><small>生效知识</small></div>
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
       <div class="cat-perm-act"><small class="muted">交时生效</small></div>
      </div>
     </div>
    </div>`}
   </form>

   <div class="panel cat-card">
    <div class="between" style="margin-bottom:8px">
     <b style="font-size:15px">本目录生效知识（${liveDocs.length}）</b>
     ${btn('go','前往内容管理筛选 →','','link blueText','manage')}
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
   <div class="cat-tree-hint"><small class="muted">支持多个专题根，最多 4 级（L1 → L4）</small></div>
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
  ${btn('go','前往内容管理 '+ic('chevron-right',14),'','link subtle','manage')}
 </div>`+
 mainBody
}

/* ---------- 1. 培训工作台（闭环总览 + 今日待办分流 + 流程规则） ---------- */
function trainHomePage(){
 const sub=view.thSub||'work'
 const pendTopics=(db.topicsPool||[]).filter(t=>t.flow=='待评估')
 const unpubCls=db.classes.filter(c=>canPublishAsset(c)&&c.published===false)
 const unpubDr=(db.drills||[]).filter(d=>canPublishAsset(d)&&!d.published)
 const ensScope=db.enrollments.filter(enrollmentInScope)
 const pendApps=ensScope.filter(e=>e.status=='待审批'||e.status=='取消待审')
 const openRem=(db.remedials||[]).filter(r=>!r.done&&personInScope(r.person))
 const ovRem=openRem.filter(r=>r.due<today())
 const coachScope=db.storeCoaching.filter(coachingInScope)
 const waitClose=db.projects.filter(p=>p.status=='待结项')
 const gapKps=db.kps.filter(k=>kpAssets(k.id).missing.length>0)
 const pubCnt=db.classes.filter(c=>canPublishAsset(c)&&c.published!==false).length+(db.drills||[]).filter(d=>canPublishAsset(d)&&d.published!==false).length

 const chainNodes=[
  ['01 发现问题','课题池',`${(db.topicsPool||[]).length} 个`,`${pendTopics.length} 待评估`,'topics'],
  ['02 知识备料','知识点与备料',`${db.kps.length} 点`,`${gapKps.length} 个有缺口`,'kp'],
  ...(maySeePage('publish')?[['03 定稿上架','上架发布',`${pubCnt} 已上架`,`${unpubCls.length+unpubDr.length} 待上架`,'publish']]:[]),
  ['04 组织实施','学习项目',`${db.projects.length} 项目`,`${pendApps.length} 待审 · ${openRem.length} 补训`,'projects'],
  ['05 门店落地','门店入店辅导',`${(db.storeCases||[]).filter(coachingInScope).filter(c=>c.stage!=='已结项').length} 家在途`,`${coachScope.length} 条观察`,'storeCoach'],
  ['06 效果闭环','人员与效果',`${db.projects.filter(p=>p.status=='已结项').length} 已结项`,`${waitClose.length} 待结项`,'stats']
 ]

 const tabs=[['work','今日待办'],['overview','闭环总览'],['rules','三层边界与规则']]
 let body=''
 if(sub=='work'){
  const todos=[
   ...pendTopics.map(t=>({grp:'发现课题',tag:'待评估',color:'orange',title:t.title,meta:`${t.id} · ${t.kp} · ${t.src}`,act:'go',v:'topics',label:'去评估'})),
   ...unpubCls.map(c=>({grp:'定稿待上架',tag:'场景课',color:'blue',title:c.title,meta:`KB-${c.k} v${c.v} · ${c.role}`,act:'togglePubClass',v:c.id,label:'立即上架'})),
   ...unpubDr.map(d=>({grp:'定稿待上架',tag:'情景演练',color:'purple',title:d.title,meta:`${d.id} · ${(d.kps||[]).join('/')} · ${d.label}`,act:'togglePubDrill',v:d.id,label:'立即上架'})),
   ...pendApps.map(e=>({grp:'审批与补训',tag:e.status=='取消待审'?'取消待审':'待审批',color:e.status=='取消待审'?'purple':'orange',title:`${e.name}（${e.pos}）${e.status=='取消待审'?'取消参训审批':'报名审批'}`,meta:`${e.city} · ${db.projects.find(p=>p.id==e.projId)?.name||e.projId}${e.cancelReason?' · 原因：'+e.cancelReason:''}`,act:'goProjSub',v:'approve',label:'去审批'})),
   ...ovRem.map(r=>({grp:'审批与补训',tag:'逾期补训',color:'red',title:`${people[r.person]?.[0]||'学员'} · ${r.kp} 逾期未核销`,meta:`${r.src} · 截止 ${r.due}`,act:'goProjSub',v:'remedial',label:'去核销'})),
   ...waitClose.map(p=>({grp:'效果结项',tag:'待结项',color:'teal',title:p.name,meta:`${p.goal.name}：${p.goal.base}% → ${p.goal.current}%（目标 ${p.goal.target}%）`,act:'closeProjModal',v:p.id,label:'结项调优'})),
   ...gapKps.slice(0,4).map(k=>({grp:'备料缺口',tag:kpAssets(k.id).missing[0],color:'orange',title:`${k.id} · ${k.name}`,meta:`缺少：${kpAssets(k.id).missing.join(' / ')}`,act:'openKp',v:k.id,label:'去补齐'}))
  ]
  const fGrp=view.thGrp||'全部'
  const grps=['全部','发现课题','定稿待上架','审批与补训','效果结项','备料缺口']
  const list=todos.filter(x=>fGrp=='全部'||x.grp==fGrp)
  const pg=paginate(list,'thPg',10)
  body=section('待处理事项',`<div class="row" style="margin-bottom:12px">${grps.map(g=>{const n=g=='全部'?todos.length:todos.filter(x=>x.grp==g).length;return btn('thGrp',`${g} (${n})`,'','chip '+(fGrp==g?'selected':''),g)}).join('')}</div>`+
   (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:105px">分类</th><th>事项内容</th><th style="width:110px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(x=>`<tr><td>${tag(x.tag,x.color)}</td><td><b>${esc(x.title)}</b><div class="muted" style="font-size:12px;margin-top:3px">${esc(x.meta)}</div></td><td style="text-align:right">${btn(x.act,x.label,'arrow-right','outline slim',x.v)}</td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('今日待办已全部处理完毕')))
 }else if(sub=='overview'){
  const grads=ensScope.filter(e=>e.grad).length
  const rdyVals=people.map((p,i)=>p[1]==='总部运营'||p[1]==='区域培训老师'||!personInScope(i)?null:calcReadiness(i).val).filter(v=>v!=null)
  const avgRdy=rdyVals.length?Math.round(rdyVals.reduce((a,b)=>a+b,0)/rdyVals.length):0
  body=`<div class="kpis"><section class="panel"><div class="muted">${activeRegionScope()}平均就绪度</div><h1>${avgRdy||'—'} 分</h1><small>达标线 ${db.cfg?.passScore||80} 分</small></section><section class="panel"><div class="muted">学习项目结业</div><h1>${grads} / ${ensScope.length}</h1><small>${db.projects.length} 个学习项目</small></section><section class="panel"><div class="muted">知识点备料完整率</div><h1>${Math.round(100*(db.kps.length-gapKps.length)/Math.max(1,db.kps.length))}%</h1><small>${db.kps.length-gapKps.length} / ${db.kps.length} 点齐全</small></section><section class="panel"><div class="muted">待核销补训</div><h1>${openRem.length}</h1><small>逾期 ${ovRem.length} 项</small></section></div>`+
  section('知识点备料健康度一览',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>知识点</th><th style="width:70px">知识</th><th style="width:70px">课程</th><th style="width:70px">题库</th><th style="width:70px">演练</th><th style="width:120px">状态</th><th style="width:90px;text-align:right">操作</th></tr></thead><tbody>${db.kps.map(k=>{const a=kpAssets(k.id);return `<tr><td><div class="row" style="gap:6px">${tag(k.id,'purple')}<b>${esc(k.name)}</b></div></td><td>${a.docs.length}</td><td>${a.cls.length}</td><td>${a.qs.length}</td><td>${a.drills.length}</td><td>${a.missing.length?tag(a.missing.join('·'),'orange'):tag('齐全','teal')}</td><td style="text-align:right">${btn('openKp','管理','arrow-up-right','outline slim',k.id)}</td></tr>`}).join('')}</tbody></table></div>`)
 }else{
  body=section('知识 / 课件与备料 / 学习项目边界',`<div class="twocol">
   <div class="subcard"><h4>1. 知识（KB · 归属知识治理）</h4><p class="muted" style="margin-top:6px">面向一线随时查用的单一事实来源（SOP、政策、高频 QA、话术卡、产品手册）。按 5×19 归口目录维护，分 Minor/Major 版本发布。</p></div>
   <div class="subcard"><h4>2. 教学备料（课程 / 题库 / 演练 · 挂在 KP 下）</h4><p class="muted" style="margin-top:6px">基于源知识加工出的教学与考核资产，全部挂在知识点（KP）下并绑定源知识版本，需在「上架发布」确认上架后一线可见。</p></div>
   <div class="subcard"><h4>3. 学习项目（Project · 组织实施与效果闭环）</h4><p class="muted" style="margin-top:6px">面向特定人群、带业务目标、对照方式与时间周期的培训活动，按需组合「学习 / 练习 / 考试 / 检核 / 报名分班 / 情景演练」6 类节点。</p></div>
   <div class="subcard"><h4>4. 双圈雷达评估与人 × KP 补训核销</h4><p class="muted" style="margin-top:6px">5 大能力维度对比理论学考（蓝外圈）与实战开口（橙内圈），识别凹角短板并派发补训，复测达标后自动核销。</p></div>
  </div>`)
 }

 return pageHead('培训工作台','串联课题发现、备料上架、项目实施、入店辅导与效果调优。',row(isHQ()?btn('newTopicModal','提报课题','plus','outline'):'',isHQ()?btn('newProjModal','新建学习项目','plus','primary'):''))+
 regionScopeBarHtml()+
 `<section class="panel"><div class="chain-bar">${chainNodes.map(([step,name,num,subt,pg])=>`<button type="button" class="chain-step" data-a="go" data-v="${pg}"><small>${step}</small><b>${name}</b><strong>${num}</strong><span>${subt}</span></button>`).join('')}</div></section>`+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('thSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

/* ---------- 2. 独立课题池 ---------- */
function topicsPage(){
 const q=norm(view.tpQ||''),fl=view.tpFlow||'全部',pr=view.tpPri||'全部',srcF=view.tpSrc||'全部'
 const all=db.topicsPool||[]
 const srcOpts=['全部',...new Set(all.map(t=>t.src).filter(Boolean))]
 const list=all.filter(t=>(fl=='全部'||t.flow==fl)&&(pr=='全部'||t.priority==pr)&&(srcF=='全部'||t.src==srcF)&&(!q||norm(t.id+t.title+t.note+t.src+t.kp+t.metric).includes(q)))
 const pg=paginate(list,'tpPg',10)
 return pageHead('课题池','汇聚场景化讲车、区域高频搜索、新人训成绩与一线盲区问题，评估后转为学习项目或知识补齐。',row(isHQ()?btn('newTopicModal','提报课题','plus','primary'):''))+
 `<section class="panel"><div class="between wrap" style="margin-bottom:12px"><div class="row">${['全部','待评估','已采纳','已忽略'].map(s=>{const n=s=='全部'?all.length:all.filter(x=>x.flow==s).length;return btn('tpFlow',`${s} (${n})`,'','chip '+(fl==s?'selected':''),s)}).join('')}<select data-k="tpSrc" aria-label="来源筛选">${srcOpts.map(o=>`<option value="${esc(o)}" ${o==srcF?'selected':''}>来源：${esc(o)}</option>`).join('')}</select><select data-k="tpPri" aria-label="优先级筛选">${['全部','高','中','低'].map(o=>`<option value="${o}" ${o==pr?'selected':''}>优先级：${o}</option>`).join('')}</select></div><form class="inlineform" data-f="tpSearch">${input('q',view.tpQ||'','搜索课题名称、来源或知识点')}<button aria-label="搜索">${ic('search')}</button></form></div>`+
 (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:260px">课题与痛点依据</th><th style="width:95px">关联 KP</th><th style="width:125px">来源</th><th style="width:82px">优先级</th><th style="width:85px">状态</th><th style="width:210px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(t=>`<tr><td><button type="button" class="link-title" data-a="viewTopic" data-v="${t.id}">${esc(t.title)}</button><div class="muted" style="font-size:12px;margin-top:3px">${esc(t.id)} · 目标：${esc(t.metric)} · ${esc(t.date)}</div></td><td>${btn('openKp',t.kp,'','link blueText',t.kp)}</td><td><small>${esc(t.src)}</small></td><td>${tag(t.priority,t.priority=='高'?'red':t.priority=='中'?'orange':'gray')}</td><td>${statusTag(t.flow)}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${t.flow=='待评估'&&isHQ()?row(btn('topicAdopt','立项','briefcase-business','primary slim',t.id),btn('topicToQa','补QA','','light slim',t.id),btn('topicIgnore','暂缓','','outline slim',t.id)):t.projectId?btn('go','看项目 '+t.projectId,'arrow-up-right','outline slim','projects'):btn('viewTopic','详情','','outline slim',t.id)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无匹配课题'))+`</section>`
}

function viewTopicModal(id){
 const t=(db.topicsPool||[]).find(x=>x.id==id)
 if(!t)return
 const kp=db.kps.find(k=>k.id==t.kp)
 openModal(`课题详情 · ${t.id}`,`<div class="row spacing">${statusTag(t.flow)}${tag('优先级 '+t.priority,t.priority=='高'?'red':'orange')}${tag(t.kp,'purple')}<small class="muted">${esc(t.date)} · ${esc(t.src)}</small></div><h3>${esc(t.title)}</h3><p class="muted" style="margin-top:6px">目标岗位：${esc(t.positions.join('、'))} · 预期指标：${esc(t.metric)}</p>${kp?`<p class="muted">关联知识点：${esc(kp.id+' · '+kp.name)}</p>`:''}<div class="summary spacing"><b>痛点证据与依据</b><p>${esc(t.note)}</p></div><div class="row spacing">${t.flow=='待评估'&&isHQ()?row(btn('topicAdopt','采纳并建学习项目','briefcase-business','primary',t.id),btn('topicToQa','先补微知识 QA','plus','light',t.id),btn('topicIgnore','暂缓','','outline',t.id)):t.projectId?btn('go','查看关联学习项目 '+t.projectId,'arrow-up-right','primary','projects'):''}${btn('openKp','查看知识点','network','outline',t.kp)}</div>`)
}

/* ---------- 3. 上架发布队列（定稿 ≠ 上架 + 推荐位配置） ---------- */
function storeCatalog(){
 const seen=new Set(),out=[]
 people.forEach(p=>{
  if(p[1]==='总部运营'||p[1]==='区域培训老师'||!p[2]||seen.has(p[2]))return
  seen.add(p[2]);out.push({store:p[2],city:p[3]||'',region:cityToRegion(p[3]||'')})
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
function openPushScopeModal(kind,id){
 const item=kind==='c'?classOf(+id):drillById(id)
 if(!item||!canPublishAsset(item))return toast('无权调整该内容的推送范围')
 const sc=item.pushScope||{mode:'all',regions:[],stores:[],people:[]}
 const stores=storeCatalog()
 const staff=people.map((p,i)=>({p,i})).filter(({p})=>p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 openModal('配置推送可见范围 · '+item.title,`<form data-f="savePushScope"><input type="hidden" name="kind" value="${esc(kind)}"><input type="hidden" name="id" value="${esc(id)}"><div class="row spacing" style="margin-top:0"><label class="chkchip"><input type="radio" name="mode" value="all" ${sc.mode!=='custom'?'checked':''}>全员（按岗位默认）</label><label class="chkchip"><input type="radio" name="mode" value="custom" ${sc.mode==='custom'?'checked':''}>指定范围（区域 / 门店 / 个人）</label></div><p class="muted" style="font-size:12px;margin-bottom:10px">默认全员零配置；仅需定向灰度或单店补训时勾选「指定范围」，三层取并集生效。</p>${field('1. 按大区',`<div class="row wrap">${REGION_LIST.map(r=>`<label class="chkchip"><input type="checkbox" name="reg_${esc(r)}" ${(sc.regions||[]).includes(r)?'checked':''}>${esc(r)}</label>`).join('')}</div>`)}${field('2. 按门店',`<div class="row wrap">${stores.map(s=>`<label class="chkchip"><input type="checkbox" name="st_${esc(s.store)}" ${(sc.stores||[]).includes(s.store)?'checked':''}>${esc(s.store)}（${esc(s.region)}）</label>`).join('')}</div>`)}${field('3. 按个人（MID / 姓名）',`<div class="row wrap">${staff.map(({p,i})=>`<label class="chkchip"><input type="checkbox" name="per_${i}" ${(sc.people||[]).includes(i)?'checked':''}>${esc(p[0])}·${esc(p[1])}</label>`).join('')}</div>`)}<button class="primary full spacing">保存推送可见范围</button></form>`,true)
}
function savePushScope(f,formEl){
 const item=f.kind==='c'?classOf(+f.id):drillById(f.id)
 if(!item||!canPublishAsset(item))return toast('无权修改')
 if(f.mode!=='custom'){
  item.pushScope={mode:'all',regions:[],stores:[],people:[]}
 }else{
  const regions=REGION_LIST.filter(r=>formEl.querySelector(`input[name="reg_${CSS.escape(r)}"]`)?.checked)
  const stores=storeCatalog().map(s=>s.store).filter(st=>formEl.querySelector(`input[name="st_${CSS.escape(st)}"]`)?.checked)
  const ppl=people.map((_,i)=>i).filter(i=>formEl.querySelector(`input[name="per_${i}"]`)?.checked)
  if(!regions.length&&!stores.length&&!ppl.length)return toast('指定范围至少勾选 1 个大区、门店或个人')
  item.pushScope={mode:'custom',regions,stores,people:ppl}
 }
 save();closeModal();render(true);toast('已更新推送可见范围：'+formatPushScope(item.pushScope))
}

function publishPage(){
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

 return pageHead('上架发布','管理已定稿的课程与情景演练上架状态、推送可见范围（区域/门店/个人）及首页推荐位。',row(isOwner()?btn('buildCourse','新建课程','plus','outline'):'',isOwner()?btn('newDrillModal','新建演练','plus','primary'):''))+
 `<section class="panel"><div class="between wrap" style="margin-bottom:12px"><div class="row">${[['wait',`待上架 (${counts.wait})`],['on',`已上架 (${counts.on})`],['feat',`首页推荐位 (${counts.feat})`],['all',`全部 (${counts.all})`]].map(([k,l])=>btn('pubTab',l,'','chip '+(tab==k?'selected':''),k)).join('')}<select data-k="pubKp" aria-label="知识点筛选"><option value="全部" ${kpF=='全部'?'selected':''}>全部知识点</option>${db.kps.map(k=>`<option value="${k.id}" ${kpF==k.id?'selected':''}>${k.id} · ${esc(k.name)}</option>`).join('')}</select></div><form class="inlineform" data-f="pubSearch">${input('q',view.pubQ||'','搜索课程或演练名称')}<button aria-label="搜索">${ic('search')}</button></form></div>`+
 (pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:92px">类型</th><th style="min-width:220px">内容标题与依据</th><th style="width:115px">关联 KP</th><th style="width:140px">推送可见范围</th><th style="width:85px">状态</th><th style="width:240px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(x=>`<tr><td>${tag(x.kind,x.kind=='场景课'?'teal':'orange')}</td><td><b>${esc(x.title)}</b>${x.featured?tag('首页推荐','blue'):''}<div class="muted" style="font-size:12px;margin-top:3px">${esc(x.meta)}</div></td><td>${x.kps.map(k=>tag(k,'purple')).join(' ')||'<span class="muted">未挂载</span>'}</td><td>${tag(formatPushScope(x.pushScope),x.pushScope?.mode==='custom'?'blue':'gray')}</td><td>${tag(x.published?'已上架':'待上架',x.published?'teal':'orange')}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${btn('openPushScope','范围','','outline slim',x.ck+':'+x.id)}${x.published?btn(x.kind=='场景课'?'toggleFeatClass':'toggleFeatDrill',x.featured?'取消推荐':'设推荐','','outline slim',x.id):''}${btn(x.kind=='场景课'?'togglePubClass':'togglePubDrill',x.published?'下架':'确认上架',x.published?'archive':'cloud-upload',(x.published?'outline':'primary')+' slim',x.id)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('当前分类下暂无内容'))+`</section>`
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
function generateQuestionsFromDocs(docs,kpIds=[]){
 const out=[],mainKp=kpIds[0]||db.kps[0]?.id||'KP-P01'
 ;(docs||[]).forEach(a=>{
  const kp=(a.kps&&a.kps[0])||mainKp
  if(a.redline?.trim()){
   out.push({
    kb:a.id,v:a.v,kp,
    q:`围绕《${a.title.slice(0,20)}》，以下哪项违反合规红线或禁言边界？`,
    opts:['严格按官方口径与核验步骤执行',a.redline.slice(0,36)+'（误将其当成可行话术）','未核实前如实向客户说明边界'],
    ans:1,
    why:`依据 KB-${a.id} 合规红线：${a.redline.slice(0,80)}`
   })
  }
  const ansText=(a.answer||a.say||'按官方标准口径核验执行').replace(/\s+/g,' ').trim()
  out.push({
   kb:a.id,v:a.v,kp,
   q:`在「${a.title.slice(0,22)}」场景中，以下哪项核心答复/做法最符合要求？`,
   opts:[ansText.slice(0,44),'凭个人经验直接口头承诺即可，无需核对','一律跳过核验步骤直接办理'],
   ans:0,
   why:`出自 KB-${a.id}（v${a.v}）：${ansText.slice(0,85)}`
  })
 })
 return out.slice(0,4)
}
function commitPaperQuestionsToBank(node,items){
 const kp=pfDraft?.kps?.[0]||'KP-P01'
 const kps=pfDraft?.kps?.length?[...pfDraft.kps]:[kp]
 const newIds=[]
 let maxNum=db.diagQuestions.reduce((mx,x)=>Math.max(mx,+String(x.id).replace(/\D/g,'')||0),0)
 items.forEach(item=>{
  const id='DQ-'+(++maxNum)
  db.diagQuestions.push({id,kp:item.kp||kp,kps,kb:item.kb,v:item.v,q:item.q,opts:item.opts,ans:item.ans,why:item.why})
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
   {k:'signup',name:'报名任务',rel:isOff?'线下班次培训':'无',signup:type=='新人训'||type=='进阶训'?'报名制':'指派制',quota:40,approver:'门店店长',signMode:'现场扫码签到',classesText:'华东 1 班（上海静安）\n华北 1 班（北京朝阳）',classPub:true},
   {k:'drill',name:'情景演练',rel:hasDrill?'有情景演练':'无',times:2,passScore:80}
  ]
 }]
}

function initProjectForm(seed={}){
 const type=seed.type||'新品训'
 const sub=TRAIN_SUBS[type]?(seed.sub||TRAIN_SUBS[type][0]):''
 const defKey=sub||type
 const def=TYPE_DEF[defKey]||TYPE_DEF['新品训']
 const start=today()
 const end=new Date(Date.parse(start)+10*864e5).toISOString().slice(0,10)
 pfDraft={
  name:seed.name||'',
  topicId:seed.topicId||'',
  type,sub,
  start,end,
  finishType:1,finishDays:7,finishTime:end,
  guide:'',
  positions:seed.positions?.length?[...seed.positions]:['零售顾问','试驾专员'],
  staffTag:'全员',
  regions:['华东','华北'],
  stores:[],
  useMid:false,mids:'',
  kps:seed.kps?.length?[...seed.kps]:['KP-P01'],
  goalMain:seed.goalName||def.main,
  goalAux:[...(def.aux||[])],
  goalBase:70,goalTarget:92,goalDir:'高',
  cycle:def.cycle||21,
  rel:def.rel||'E',
  modules:defaultModulesForType(type,sub,seed.kps?.length?seed.kps:['KP-P01']),
  maxSignupAttempts:2,
  newbieStages:structuredClone(DEFAULT_NEWBIE_STAGES),
  openTile:null,
  modDirty:false,
  grayOn:false,grayPct:50,grayDays:14
 }
}

function openProjectForm(seed={}){
 if(!isHQ())return toast('仅总部运营可新建学习项目')
 initProjectForm(seed)
 nav('projectForm')
}

function applyPfType(type,sub=''){
 if(!pfDraft)return
 pfDraft.type=type
 pfDraft.sub=TRAIN_SUBS[type]?(sub||TRAIN_SUBS[type][0]):''
 const def=TYPE_DEF[pfDraft.sub||pfDraft.type]||TYPE_DEF['新品训']
 pfDraft.goalMain=def.main
 pfDraft.goalAux=[...(def.aux||[])]
 pfDraft.rel=def.rel
 pfDraft.cycle=def.cycle
 if(!pfDraft.modDirty)pfDraft.modules=defaultModulesForType(pfDraft.type,pfDraft.sub,pfDraft.kps)
 pfDraft.openTile=null
}

function pfNodeSummary(n){
 if(n.rel=='无')return '未启用'
 if(n.k=='learn'&&n.rel=='学堂内容')return `学堂内容 · ${(n.docIds||[]).length?'已选 '+n.docIds.length+' 篇知识':'待选定知识'}`
 if(n.k=='learn'&&n.rel=='清河大学课程')return `${n.rel}${n.extCourseId?' · '+n.extCourseId:' · 待填课号'}`
 if(n.k=='signup'&&n.rel=='线下班次培训')return `${n.signup} · ${n.signup=='报名制'?'名额 '+n.quota:'全员指派'} · ${n.approver}审批`
 if(n.k=='exam')return `共 ${(n.paperQIds||[]).length} 题 · 及格 ${n.passScore||80} 分 · 补考 ${n.retake||2} 次`
 if(n.k=='drill')return `演练 ${n.times||2} 次 · 通关 ${n.passScore||80} 分`
 return n.rel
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
 const F=pfDraft
 const defKey=F.sub||F.type
 const def=TYPE_DEF[defKey]||TYPE_DEF['新品训']
 const offNode=pfOfflineNode()
 const estPeople=Math.max(12,F.regions.length*18+F.positions.length*6+(F.useMid?F.mids.split(/[\n,，\s]+/).filter(Boolean).length:0))
 const targetCount=offNode&&offNode.signup=='报名制'?+offNode.quota||0:estPeople
 const maxLoad=Math.min(14,db.projects.filter(p=>p.status!='已结项').length+1)
 const limit=db.cfg?.limit||10
 const goalOk=F.goalDir=='低'?Number(F.goalTarget)<Number(F.goalBase):Number(F.goalTarget)>Number(F.goalBase)
 const activeNodes=F.modules.flatMap(m=>m.nodes.filter(n=>n.rel!='无'))
 const secOk={
  base:!!F.name.trim()&&F.start<=F.end,
  cover:F.positions.length>0&&(F.regions.length>0||(F.useMid&&F.mids.trim())),
  goal:!!F.goalMain&&goalOk&&F.kps.length>0,
  mod:activeNodes.length>0,
  gray:!F.grayOn||(F.grayPct>=10&&F.grayPct<=90)
 }
 const secLabels={base:'基础信息',cover:'覆盖人群',goal:'培训目标',mod:'学习模块',gray:'下发方式'}
 const miss=Object.keys(secLabels).filter(k=>!secOk[k])
 const rules=[
  {ok:F.kps.length>0,must:true,l:'至少关联 1 个知识点（KP）'},
  {ok:activeNodes.some(n=>n.k=='exam'||n.k=='drill'),must:false,l:'建议包含「考试」或「情景演练」检验掌握度'},
  {ok:!['新人训','进阶训'].includes(F.type)||!!offNode,must:false,l:F.type+'建议配置线下班次与报名分班'}
 ]
 const indOpts=[...new Set([...(db.indicators||[]).filter(i=>i.on).map(i=>i.name),...Object.values(TYPE_DEF).map(v=>v.main)])]

 const leftNav=`<div class="panel pf-nav">${Object.entries(secLabels).map(([k,l],i)=>`<button type="button" class="pf-nav-item ${secOk[k]?'ok':''}" data-a="pfJump" data-v="${k}"><i>${secOk[k]?'✓':i+1}</i><span>${l}</span></button>`).join('')}</div>`

 const sec1=`<section class="panel pf-sec" id="pf_base"><div class="pf-sech"><i>1</i><h3>基础信息</h3></div>
  <div class="pf-grid">
   <div class="pf-full">${field('项目名称 *',`<input name="pf_name" data-pf="name" value="${esc(F.name)}" maxlength="30" placeholder="例如：新一代 SU7 商政口径与试驾红线通关营">`)}</div>
   <div class="pf-full">${field('参考课题（可选，选中自动带入指标与岗位）',`<select data-pf-topic="1"><option value="">不参考，直接新建</option>${(db.topicsPool||[]).map(t=>`<option value="${t.id}" ${F.topicId==t.id?'selected':''}>${t.id} · [${t.priority}] ${esc(t.title)}</option>`).join('')}</select>`)}</div>
   <div class="pf-full"><div class="field"><span>培训类型 *（决定默认主指标、对照方式与推荐学习模块）</span>
    <div class="pf-type-grid">${TRAIN_TYPES.map(t=>`<button type="button" class="pf-type-opt ${F.type==t?'on':''}" data-a="pfType" data-v="${esc(t)}"><b>${esc(t)}</b><small>${({'新品训':'线上认证 + 展厅','专题训':'线上学练考','新人训':'线下班次 + 考核','进阶训':'线上 + 线下班次','入店辅导':'驻店陪访为主'})[t]||'自定义类型'}</small></button>`).join('')}</div>
    ${TRAIN_SUBS[F.type]?`<div class="row spacing" style="margin-bottom:0">${TRAIN_SUBS[F.type].map(s=>btn('pfSub',s,'','chip '+(F.sub==s?'selected':''),s)).join('')}</div>`:''}
   </div></div>
   <div>${field('项目下发周期 *',`<div class="row" style="flex-wrap:nowrap"><input type="date" data-pf="start" value="${esc(F.start)}"><span>~</span><input type="date" data-pf="end" value="${esc(F.end)}"></div>`)}</div>
   <div>${field('项目完成截止 *',`<div class="row" style="flex-wrap:nowrap"><select data-pf="finishType" style="width:115px"><option value="1" ${F.finishType==1?'selected':''}>灵活天数</option><option value="2" ${F.finishType==2?'selected':''}>指定日期</option></select>${F.finishType==1?`<span>下发后</span><input type="number" data-pf="finishDays" value="${F.finishDays}" style="width:72px"><span>天</span>`:`<input type="date" data-pf="finishTime" value="${esc(F.finishTime)}">`}</div>`)}</div>
   <div class="pf-full">${field('学员引导语（选填）',`<textarea data-pf="guide" rows="2" placeholder="向参训学员说明本次学习目标与时间安排…">${esc(F.guide)}</textarea>`)}</div>
  </div>
 </section>`

 const sec2=`<section class="panel pf-sec" id="pf_cover"><div class="pf-sech"><i>2</i><h3>覆盖人群</h3></div>
  <div class="pf-grid">
   <div class="pf-full"><div class="field"><span>覆盖岗位 *（多级按岗群筛选）</span>${cascadePickerHtml('pfPos',POS_TREE,F.positions,'pfpos_','选择覆盖岗位…','pfPos')}</div></div>
   <div><div class="field"><span>人员标签</span><div class="row">${['全员','新人（入职≤90天）'].map(x=>`<label class="chkchip"><input type="radio" name="pf_staffTag" data-pf="staffTag" value="${x}" ${F.staffTag==x?'checked':''}>${x}</label>`).join('')}</div></div></div>
   <div><div class="field"><span>门店大区 *</span><div class="row">${REGION_LIST.map(r=>`<label class="chkchip"><input type="checkbox" data-pf-reg="${esc(r)}" ${F.regions.includes(r)?'checked':''}>${esc(r)}</label>`).join('')}</div></div></div>
   <div class="pf-full"><div class="field"><span>指定门店（可选，不选则覆盖所选大区全部门店）</span><div class="row wrap">${storeCatalog().filter(s=>!F.regions.length||F.regions.includes(s.region)).map(s=>`<label class="chkchip"><input type="checkbox" data-pf-store="${esc(s.store)}" ${(F.stores||[]).includes(s.store)?'checked':''}>${esc(s.store)}（${esc(s.region)}）</label>`).join('')||'<small class="muted">请先勾选门店大区</small>'}</div></div></div>
   <div class="pf-full"><label class="row" style="font-size:13px"><input type="checkbox" data-pf="useMid" ${F.useMid?'checked':''}><span>另外指定人员 MID 名单</span></label>${F.useMid?`<textarea data-pf="mids" rows="2" style="margin-top:8px" placeholder="输入 MID，逗号或换行分隔…">${esc(F.mids)}</textarea>`:''}</div>
  </div>
  <div class="row spacing" style="margin-bottom:0">${tag(`预估受训 ${targetCount} 人`,targetCount>=20?'teal':'orange')}${tag(`最忙门店叠加在途 ${maxLoad} 项（上限 ${limit}）`,maxLoad>limit?'red':'teal')}</div>
 </section>`

 const sec3=`<section class="panel pf-sec" id="pf_goal"><div class="pf-sech"><i>3</i><h3>培训目标</h3><small class="muted">提交后锁定指标与口径快照</small></div>
  <div class="pf-grid">
   <div>${field('主指标 *',`<select data-pf="goalMain">${indOpts.map(x=>`<option value="${esc(x)}" ${F.goalMain==x?'selected':''}>${esc(x)}${def.main==x?'（类型推荐）':''}</option>`).join('')}</select>`)}</div>
   <div>${field('对照方式',`<select data-pf="rel">${Object.entries(REL_METHOD).map(([k,v])=>`<option value="${k}" ${F.rel==k?'selected':''}>${k} · ${esc(v.n)}（可信度${v.trust}${def.rel==k?' · 推荐':''}）</option>`).join('')}</select>`)}</div>
   <div class="pf-full"><div class="field"><span>辅助指标（只观测，不影响达标判定）</span><div class="row">${indOpts.filter(x=>x!=F.goalMain).slice(0,5).map(x=>`<label class="chkchip"><input type="checkbox" data-pf-aux="${esc(x)}" ${F.goalAux.includes(x)?'checked':''}>${esc(x)}</label>`).join('')}</div></div></div>
   <div>${field('当前基线 (%)',`<input type="number" step="0.1" data-pf="goalBase" value="${F.goalBase}">`)}</div>
   <div>${field('目标值 (%) *',`<div class="row" style="flex-wrap:nowrap"><input type="number" step="0.1" data-pf="goalTarget" value="${F.goalTarget}" style="width:110px">${[5,8,10].map(d=>btn('pfPlus','+'+d+'pt','','outline slim',d)).join('')}</div>`)}</div>
   <div>${field('观察周期（天）*',`<input type="number" data-pf="cycle" value="${F.cycle}">`)}</div>
   <div>${field('指标方向',`<select data-pf="goalDir"><option value="高" ${F.goalDir=='高'?'selected':''}>越高越好</option><option value="低" ${F.goalDir=='低'?'selected':''}>越低越好</option></select>`)}</div>
   <div class="pf-full"><div class="field"><span>关联知识点（KP，决定关联课件/题库/演练范围）*</span><div class="checkgrid">${db.kps.map(k=>`<label class="chkchip"><input type="checkbox" data-pf-kp="${k.id}" ${F.kps.includes(k.id)?'checked':''}>${k.id} · ${esc(k.name.slice(0,12))}</label>`).join('')}</div></div></div>
  </div>
 </section>`

 const renderNodeEditor=(mi,ni,n)=>{
  const spec=NODE_KINDS.find(x=>x.k==n.k)||{subs:['无']}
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
     <div class="row" style="gap:6px;margin-bottom:8px"><input type="text" data-pf-node="${mi}:${ni}:learnQ" value="${esc(n.learnQ||'')}" placeholder="按标题、编号筛选可选知识（输入后回车或失焦过滤）…" style="flex:1;padding:6px 10px;font-size:12.5px"></div>
     <div class="pf-pick-list">${pool.slice(0,25).map(a=>{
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
    let modeBody=''
    if(pMode==='select'){
     modeBody=`<div class="row" style="gap:6px;margin-bottom:8px"><input type="text" data-pf-node="${mi}:${ni}:qFilter" value="${esc(n.qFilter||'')}" placeholder="按题干、KP 或 KB 编号筛题（输入后回车或失焦）…" style="flex:1;padding:6px 10px;font-size:12.5px"></div>
     <div class="pf-pick-list">${allQs.map(q=>{
      const on=qSet.has(q.id)
      return `<label class="pf-pick-row ${on?'is-on':''}"><div class="row" style="align-items:flex-start;gap:8px;flex:1"><input type="checkbox" data-a="pfPaperPick" data-v="${mi}:${ni}:${q.id}" ${on?'checked':''}><div><b>${esc(q.id)} · ${esc(q.q)}</b><div class="muted" style="font-size:11.5px;margin-top:2px">依据：KB-${q.kb} · KP：${esc(linkedKps(q).join(' / ')||'未绑定')} · 答案 ${'ABC'[q.ans]}</div></div></div>${linkedKps(q).some(k=>F.kps.includes(k))?tag('本KP推荐','teal'):''}</label>`
     }).join('')||'<p class="muted" style="padding:10px;text-align:center">暂无匹配考题</p>'}</div>`
    }else if(pMode==='import'){
     const kbOpts=(kbDocs.length?kbDocs:live().slice(0,5)).map(d=>`<option value="${d.id}" ${String(n.importKb||'')===String(d.id)?'selected':''}>KB-${d.id} · ${esc(d.title.slice(0,22))}</option>`).join('')
     modeBody=`<div class="twocol" style="margin-bottom:8px">
      <div>${field('关联依据知识 *',`<select data-pf-node="${mi}:${ni}:importKb">${kbOpts}</select>`)}</div>
      <div class="row" style="align-items:flex-end;justify-content:flex-end;padding-bottom:2px">${btn('pfPaperSampleImport','填入 2 道示例题','sparkles','outline slim',`${mi}:${ni}`)}</div>
     </div>
     <textarea rows="4" data-pf-node="${mi}:${ni}:importText" placeholder="每行一题，竖线分隔：题干 | 选项A | 选项B | 选项C | 正确答案(A/B/C) | 解析说明">${esc(n.importText||'')}</textarea>
     <div class="between wrap" style="margin-top:8px"><small class="muted">导入确认后将同步写入关联知识点的全局题库（可在后续项目复用）</small>${btn('pfPaperDoImport','解析导入并入卷','file-up','primary slim',`${mi}:${ni}`)}</div>`
    }else{
     const drafts=n.genDrafts||[]
     modeBody=`<div class="between wrap" style="gap:8px;margin-bottom:8px">
      <small class="muted">来源知识：${kbDocs.length?kbDocs.map(d=>'KB-'+d.id).join('、'):'请先在上方「学习」或 KP 选择来源知识'}</small>
      ${btn('pfPaperDoGen','根据学习内容生成题目草稿','sparkles','primary slim',`${mi}:${ni}`)}
     </div>
     ${drafts.length?`<div style="display:flex;flex-direction:column;gap:6px">${drafts.map((g,gi)=>`<div class="pf-q-chip"><div><b>待入卷 ${gi+1}. ${esc(g.q)}</b><div class="muted" style="font-size:11.5px;margin-top:2px">选项：${g.opts.map((o,oi)=>('ABC'[oi])+'.'+esc(o)).join('　')} · 答案 <b>${'ABC'[g.ans]}</b> · 依据 KB-${g.kb}</div></div></div>`).join('')}</div>
     <div class="row" style="justify-content:flex-end;margin-top:8px">${btn('pfPaperCommitGen','确认全部入卷并存入 KP 题库','check','primary slim',`${mi}:${ni}`)}</div>`:'<p class="muted" style="font-size:12px">点击上方按钮，自动读取「学习」节点绑定的知识结论与合规红线生成考题草稿。</p>'}`
    }
    extra=`<div class="twocol spacing">${field('及格分数线',`<input type="number" data-pf-node="${mi}:${ni}:passScore" value="${n.passScore||80}">`)}${field('允许补考次数',`<input type="number" data-pf-node="${mi}:${ni}:retake" value="${n.retake||2}">`)}</div>
    <div class="pf-subpanel">
     <div class="between wrap"><b>组卷配置 · 已入卷 ${paperObjs.length} 题</b><small class="muted">组卷题目同步关联源知识与 KP 题库</small></div>
     <div class="pf-paper-tabs">
      ${[['select','① 从题库选择'],['import','② 批量导入题目'],['generate','③ 根据学习内容生成']].map(([mKey,mLbl])=>`<button type="button" class="chip ${pMode===mKey?'selected':''}" data-a="pfPaperMode" data-v="${mi}:${ni}:${mKey}">${mLbl}</button>`).join('')}
     </div>
     ${modeBody}
     <div style="margin-top:10px">
      <b style="font-size:12px;color:var(--sub)">已组试卷清单 (${paperObjs.length} 题)</b>
      <div style="display:flex;flex-direction:column;gap:5px;margin-top:6px">${paperObjs.map((q,qi)=>`<div class="pf-q-chip"><div><b>${qi+1}. ${esc(q.q)}</b><div class="muted" style="font-size:11px">依据 KB-${q.kb} · ${esc(q.kp||'')} · 答案 ${'ABC'[q.ans]}</div></div>${btn('pfPaperPick','移出','','link subtle',`${mi}:${ni}:${q.id}`)}</div>`).join('')||'<small class="muted">暂未选入题目</small>'}</div>
     </div>
    </div>`
   }else if(n.k=='drill')extra=`<div class="twocol spacing">${field('要求演练次数',`<input type="number" data-pf-node="${mi}:${ni}:times" value="${n.times||2}">`)}${field('通关分数线',`<input type="number" data-pf-node="${mi}:${ni}:passScore" value="${n.passScore||80}">`)}</div>`
   else if(n.k=='signup'&&n.rel=='线下班次培训'){
    extra=`<div class="pf-grid spacing">
     <div>${field('参与方式',`<select data-pf-node="${mi}:${ni}:signup"><option value="报名制" ${n.signup=='报名制'?'selected':''}>报名制（学员自助报名+审批）</option><option value="指派制" ${n.signup=='指派制'?'selected':''}>指派制（直接下发名单）</option></select>`)}</div>
     <div>${field('报名名额上限',`<input type="number" data-pf-node="${mi}:${ni}:quota" value="${n.quota||40}">`)}</div>
     <div>${field('报名审批人',`<select data-pf-node="${mi}:${ni}:approver">${['门店店长','总部运营'].map(x=>`<option ${n.approver==x?'selected':''}>${x}</option>`).join('')}</select>`)}</div>
     <div>${field('签到核验方式',`<select data-pf-node="${mi}:${ni}:signMode">${['现场扫码签到','线下点名录入','学员本人定位签到'].map(x=>`<option ${n.signMode==x?'selected':''}>${x}</option>`).join('')}</select>`)}</div>
     <div class="pf-full">${field('预设线下班次（每行一个班次名称）',`<textarea rows="2" data-pf-node="${mi}:${ni}:classesText">${esc(n.classesText||'华东 1 班（上海静安）\n华北 1 班（北京朝阳）')}</textarea>`)}</div>
     <div class="pf-full"><label class="row" style="font-size:13px"><input type="checkbox" data-pf-node="${mi}:${ni}:classPub" ${n.classPub!==false?'checked':''}><span>发布项目时同步开放班次报名与分班</span></label></div>
    </div>`
   }else extra=`<div class="spacing">${field('完成/检核标准',`<input type="text" data-pf-node="${mi}:${ni}:rule" value="${esc(n.rule||'')}">`)}</div>`
  }
  return `<div class="pf-node-drawer"><div class="between"><b>配置任务节点 · ${esc(n.name)}</b><div class="row">${spec.subs.map(s=>btn('pfNodeRel',s,'','chip '+(n.rel==s?'selected':''),`${mi}:${ni}:${s}`)).join('')}</div></div>${extra}</div>`
 }

 const sec4=`<section class="panel pf-sec" id="pf_mod"><div class="between wrap"><div class="pf-sech" style="margin:0"><i>4</i><h3>学习模块与线下班次配置</h3></div>${btn('pfResetMod','恢复类型推荐配置','rotate-ccw','outline slim')}</div>
  <p class="muted" style="margin:8px 0 12px">点击下方 6 类任务磁贴开启/配置参数；选择「报名任务 → 线下班次培训」可完整配置报名制、名额、审批人与分班。</p>
  ${F.modules.map((m,mi)=>{
   const openIdx=F.openTile&&F.openTile[0]==mi?F.openTile[1]:-1
   return `<div class="pf-mod-card"><div class="between" style="margin-bottom:10px"><input class="pf-mod-name" data-pf-modname="${mi}" value="${esc(m.name)}" placeholder="模块名称…">${F.modules.length>1?btn('pfDelMod','删除模块','trash-2','link subtle',mi):''}</div>
    <div class="pf-tile-grid">${m.nodes.map((n,ni)=>`<button type="button" class="pf-tile ${n.rel!='无'?'on':''} ${openIdx==ni?'editing':''}" data-a="pfTile" data-v="${mi}:${ni}"><div class="between" style="width:100%"><b>${esc(n.name)}</b><span class="pf-dot">${n.rel!='无'?'已启':'未启'}</span></div><small>${esc(pfNodeSummary(n))}</small></button>`).join('')}</div>
    ${openIdx>=0?renderNodeEditor(mi,openIdx,m.nodes[openIdx]):''}
   </div>`
  }).join('')}
  ${btn('pfAddMod','+ 新增学习模块','','outline slim')}
  ${F.type==='新人训'?`<div class="subcard spacing" style="margin-bottom:0"><div class="between wrap" style="margin-bottom:8px"><b>新人训三阶段权限解锁规则（训前 / 训中 / 训后）</b><div class="row" style="gap:6px"><small class="muted">每人最多报名次数</small><input type="number" min="1" max="5" data-pf="maxSignupAttempts" value="${F.maxSignupAttempts||2}" style="width:64px"></div></div><p class="muted" style="font-size:12px;margin-bottom:8px">仅配置触发规则与权限节点名称，不替代外部 IAM 审批；未按期报名将触发预警/关停零售通权限。</p><div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:95px">阶段</th><th>阶段任务</th><th>完成解锁 / 触发权限规则</th></tr></thead><tbody>${(F.newbieStages||[]).map((s,si)=>`<tr><td>${tag(s.name,'blue')}</td><td><input type="text" data-pf-stage="${si}:task" value="${esc(s.task)}"></td><td><input type="text" data-pf-stage="${si}:gate" value="${esc(s.gate)}"></td></tr>`).join('')}</tbody></table></div></div>`:''}
 </section>`

 const sec5=`<section class="panel pf-sec" id="pf_gray"><div class="pf-sech"><i>5</i><h3>下发方式与灰度对照</h3></div>
  <div class="row">${`<label class="chkchip"><input type="radio" name="pf_gray" data-pf-gray="0" ${!F.grayOn?'checked':''}>一次性全量下发</label><label class="chkchip"><input type="radio" name="pf_gray" data-pf-gray="1" ${F.grayOn?'checked':''}>分批灰度下发（留出对照批评估效果）</label>`}</div>
  ${F.grayOn?`<div class="twocol spacing">${field('首批灰度比例 (%)',`<input type="number" min="10" max="90" data-pf="grayPct" value="${F.grayPct}">`)}${field('灰度观察天数',`<input type="number" min="7" max="60" data-pf="grayDays" value="${F.grayDays}">`)}</div><p class="muted">系统将按门店随机切分首批约 ${Math.round(targetCount*F.grayPct/100)} 人参训，其余约 ${Math.max(0,targetCount-Math.round(targetCount*F.grayPct/100))} 人进入对照批暂不干预。</p>`:''}
 </section>`

 const rightSum=`<div class="pf-sum">
  <section class="panel kbs-card"><h3>实时概览</h3>
   <dl class="pf-kv">
    <dt>项目</dt><dd><b>${esc(F.name)||'<span class="muted">未命名</span>'}</b></dd>
    <dt>类型</dt><dd>${esc(F.sub?F.type+' · '+F.sub:F.type)}</dd>
    <dt>周期</dt><dd>${esc(F.start)} ~ ${esc(F.end)}</dd>
    <dt>覆盖</dt><dd>${esc(F.regions.join('、')||'未选')} · 预估 ${targetCount} 人</dd>
    <dt>主指标</dt><dd>${esc(F.goalMain)}<br><b>${F.goalBase}% → ${F.goalTarget}%</b> ${goalOk?tag('合理','teal'):tag('需调整','orange')}</dd>
    <dt>对照</dt><dd>${F.rel} · ${esc(REL_METHOD[F.rel]?.n||'')}（${esc(REL_METHOD[F.rel]?.trust||'')}）</dd>
    <dt>线下</dt><dd>${offNode?`${offNode.signup} · ${offNode.approver}审批`:'纯线上学习'}</dd>
   </dl>
  </section>
  <section class="panel kbs-card"><h3>规则校验</h3>${rules.map(r=>`<div class="pf-rule ${r.ok?'ok':r.must?'err':'warn'}"><b>${r.ok?'✓':r.must?'!':'·'}</b><span>${esc(r.l)}</span></div>`).join('')}</section>
  <section class="panel kbs-card"><h3>任务节点预览</h3>${F.modules.map((m,i)=>`<div style="margin-top:8px"><b style="font-size:12.5px">${i+1}. ${esc(m.name)}</b><div class="row" style="gap:5px;margin-top:4px">${m.nodes.filter(n=>n.rel!='无').map(n=>tag(n.name+'·'+n.rel,'blue')).join('')||'<small class="muted">暂无启用节点</small>'}</div></div>`).join('')}</section>
 </div>`

 const dock=`<div class="panel pf-dock"><div class="row">${miss.length?`<span class="muted">待完善：${miss.map(k=>secLabels[k]).join('、')}</span>`:tag('必填项已完整，可发布','teal')}</div><div class="row">${go('projects','取消返回','','outline')}${btn('submitProjectForm','创建并发布学习项目','check','primary')}</div></div>`

 return pageHead('新建学习项目','配置项目基础信息、多级覆盖人群、目标口径、学习模块（含线下报名分班）与灰度对照。',go('projects','返回项目列表','arrow-left','outline'))+
 `<div class="pf-layout">${leftNav}<div class="pf-main">${sec1}${sec2}${sec3}${sec4}${sec5}${dock}</div>${rightSum}</div>`
}

function submitProjectForm(){
 if(!pfDraft)return
 const F=pfDraft
 if(!F.name.trim())return toast('请填写项目名称')
 if(!F.positions.length)return toast('请至少选择 1 个覆盖岗位')
 if(!F.kps.length)return toast('请至少关联 1 个知识点（KP）')
 const offNode=pfOfflineNode()
 const id='PRJ-'+String(db.projects.length+1).padStart(2,'0')
 const modLabels=F.modules.flatMap(m=>m.nodes.filter(n=>n.rel!='无').map(n=>{
  if(n.k==='learn'&&n.rel==='学堂内容')return `学习：学堂内容(${(n.docIds||[]).length}篇)`
  if(n.k==='exam')return `考试：${(n.paperQIds||[]).length}题`
  return n.name+'：'+n.rel
 }))
 const learnDocIds=[...new Set(F.modules.flatMap(m=>m.nodes.filter(n=>n.k==='learn'&&n.rel==='学堂内容').flatMap(n=>n.docIds||[]).map(Number)))]
 const paperQIds=[...new Set(F.modules.flatMap(m=>m.nodes.filter(n=>n.k==='exam'&&n.rel!=='无').flatMap(n=>n.paperQIds||[])))]
 const extCourses=F.modules.flatMap(m=>m.nodes.filter(n=>n.k==='learn'&&n.rel==='清河大学课程').map(n=>({id:n.extCourseId||'',url:n.extCourseUrl||''})))
 const classes=offNode?String(offNode.classesText||'').split('\n').map(s=>s.trim()).filter(Boolean):[]
 const base=+F.goalBase||70,target=+F.goalTarget||92
 return commitWorkflow(()=>{
  db.projects.unshift({
   id,name:F.name.trim(),topicId:F.topicId||'',kps:[...F.kps],positions:[...F.positions],
   areas:F.regions.length?[...F.regions]:['全国'],
   stores:[...(F.stores||[])],
   learnDocIds,paperQIds,extCourses,
   goal:{name:F.goalMain,unit:'%',base,target,current:base,dir:F.goalDir||'高'},
   modules:modLabels.length?modLabels:['知识与QA学习','KP诊断测验'],
   hasOffline:!!offNode,classPub:offNode?offNode.classPub!==false:false,
   classes:classes.length?classes:(offNode?['华东 1 班','华北 1 班']:[]),
   approver:offNode?.approver||'门店店长',
   status:'进行中',start:F.start,due:F.end,
   type:F.type,sub:F.sub,signup:offNode?.signup||'指派制',
   ...(F.type==='新人训'?{maxSignupAttempts:+F.maxSignupAttempts||2,stages:structuredClone(F.newbieStages||DEFAULT_NEWBIE_STAGES)}:{}),
   roster:F.useMid?'导入名单(MID)':'按覆盖角色',quota:offNode?+offNode.quota||0:0,
   rel:F.rel,cycle:+F.cycle||21,grayOn:!!F.grayOn,
   trend:{before:[base-3,base-1,base,base],after:[base+1,base+3,base+5,base+7],control:[base-2,base,base+1,base+1]},
   conclusion:'',log:[`${today()} 总部通过全页表单创建学习项目（${F.type}${F.sub?'·'+F.sub:''} / 对照 ${F.rel}）`]
  })
  if(F.topicId){const tp=db.topicsPool.find(x=>x.id==F.topicId);if(tp){tp.flow='已采纳';tp.projectId=id}}
  db.notices.unshift({text:'新学习项目开放 · '+F.name.trim(),id:null,page:'learn'})
 },()=>{pfDraft=null;nav('projects',{sub:'list'},true);toast('学习项目 '+id+' 已发布')})
}

/* ---------- 5. 培训配置中心（纯粹聚焦培训：考核与指标库 / 培训类型与模块 / 评价维度与权重 / 演示数据） ---------- */
function configPage(){
 const sub=view.cfgSub||'rules'
 const tabs=[['rules','指标库与阈值'],['typeDef','培训类型与模块'],['dims','评价维度与权重'],['data','演示数据与工作区']]
 let body=''
 if(sub=='rules'){
  body=`<div class="twocol">`+
  section('考核与预警阈值',`<form data-f="saveCfg">${field('默认知识点达标线（分）',input('passScore',String(db.cfg?.passScore||80),'','number'))}${field('政策临期提前预警天数',input('expWarn',String(db.cfg?.expWarn||14),'','number'))}${field('单次诊断测抽题数',input('diagCount',String(db.cfg?.diagCount||5),'','number'))}${field('每店每周在途任务上限',input('limit',String(db.cfg?.limit||10),'','number'))}${field('飞书待办反馈摘要推送频率',select('feishuDigest',['每日 09:00','每周一 09:00','关闭'],db.cfg?.feishuDigest||'每日 09:00'))}<button class="primary spacing">保存配置</button></form>`)+
  section('评估指标库',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>指标名称与口径</th><th style="width:75px">目标</th><th style="width:85px;text-align:right">状态</th></tr></thead><tbody>${(db.indicators||[]).map(ind=>`<tr><td><b>${esc(ind.name)}</b><div class="muted" style="font-size:12px">${esc(ind.src)} · ${esc(ind.formula)}</div></td><td>${ind.target}%</td><td style="text-align:right">${btn('toggleIndicator',ind.on?'已启用':'已停用','',(ind.on?'light':'outline')+' slim',ind.id)}</td></tr>`).join('')}</tbody></table></div>`,btn('newIndicatorModal','新增指标','plus','outline slim'))+
  `</div>`
 }else if(sub=='typeDef'){
  const rows=Object.entries(TYPE_DEF)
  body=`<div class="twocol">`+
  section('培训类型默认值',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>培训类型</th><th>主指标</th><th>辅助指标</th><th style="width:150px">对照方式</th><th style="width:80px">观察周期</th><th style="width:110px;text-align:right">操作</th></tr></thead><tbody>${rows.map(([k,v])=>`<tr><td><b>${esc(k)}</b>${TRAIN_SUBS[k]?`<div class="muted" style="font-size:12px">${TRAIN_SUBS[k].join(' / ')}</div>`:''}</td><td>${esc(v.main)}</td><td class="muted" style="font-size:12px">${v.aux.join(' / ')}</td><td>${tag(v.rel,v.rel=='A'||v.rel=='B'?'teal':v.rel=='F'||v.rel=='G'?'red':'blue')} ${esc(REL_METHOD[v.rel].n)}<div class="muted" style="font-size:12px">可信度 ${REL_METHOD[v.rel].trust}</div></td><td>${v.cycle} 天</td><td style="text-align:right">${db.customTrainTypes?.[k]?row(btn('editTrainType','编辑','','link blueText',k),btn('delTrainType','删除','','link err',k)):'<span class="muted">系统内置</span>'}</td></tr>`).join('')}</tbody></table></div>`,btn('newTypeModal','新增培训类型','plus','outline slim'))+
  section('学习模块类型（6 类标准节点）',NODE_KINDS.map(n=>`<div class="row spacing" style="justify-content:space-between"><div class="row" style="gap:8px">${tag(n.name,'blue')}<small class="muted">${esc(n.subs.join(' / '))}</small></div><small class="muted">节点</small></div>`).join(''))+
  `</div>`+
  section('对照方式可信度（A–G）',`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:60px">代号</th><th style="width:160px">对照方式</th><th style="width:80px">可信度</th><th>说明</th></tr></thead><tbody>${Object.entries(REL_METHOD).map(([k,v])=>`<tr><td><b>${k}</b></td><td>${esc(v.n)}</td><td>${tag(v.trust,v.trust=='高'?'teal':v.trust=='中'?'blue':'red')}</td><td class="muted" style="font-size:12px">${esc(v.why)}</td></tr>`).join('')}</tbody></table></div>`)
 }else if(sub=='dims'){
  const dims=evalDimsOf()
  body=section('员工能力评价维度与双圈雷达权重',`<form data-f="saveEvalDims"><div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:150px">能力维度</th><th style="width:110px">权重 (%)</th><th style="width:110px">全城标尺</th><th>关联知识点（决定外圈学/考分）</th></tr></thead><tbody>${dims.map(d=>`<tr><td><b>${esc(d.name)}</b></td><td><input type="number" name="wt_${d.dk}" value="${d.weight}" style="width:76px"></td><td><input type="number" name="tg_${d.dk}" value="${d.target}" style="width:76px"></td><td>${d.kps.map(k=>tag(k,'purple')).join(' ')}</td></tr>`).join('')}</tbody></table></div><div class="between spacing" style="margin-bottom:0"><small class="muted">权重总计：${dims.reduce((s,d)=>s+Number(d.weight||0),0)}% · 实时驱动群体与个人双圈雷达图</small><button class="primary">保存维度配置</button></div></form>`)
 }else{
  body=workspacePanel()+section('本地存储与演示数据',`<p>当前数据存储于本地浏览器（共 ${db.docs.length} 条知识、${db.kps.length} 个知识点、${db.classes.length} 门课程、${(db.drills||[]).length} 个演练、${db.projects.length} 个学习项目）。</p><div class="row spacing">${btn('reset','恢复初始演示数据','rotate-ccw','danger')}</div>`)
 }
 return pageHead('配置中心','维护培训指标库、考核阈值、培训类型、能力维度权重与工作区数据。',go('catalogCfg','管理知识目录 →','list-tree','outline'))+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('cfgSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function newTypeModal(editKey=''){
 const cur=editKey&&TYPE_DEF[editKey]?TYPE_DEF[editKey]:null
 openModal(cur?'编辑培训类型 · '+editKey:'新增培训类型',`<form data-f="addTrainType"><input type="hidden" name="origKey" value="${esc(editKey)}">${field('类型名称 *',input('name',editKey,'例如：季度复训'))}${field('主指标 *',select('main',(db.indicators||[]).map(i=>i.name).concat([...new Set(Object.values(TYPE_DEF).map(v=>v.main))]),cur?.main||TYPE_DEF['新品训'].main))}${field('辅助指标',input('aux',(cur?.aux||[]).join(' / '),'用 / 分隔，例如：试驾→锁单率'))}<div class="twocol">${field('对照方式',`<select name="rel">${Object.entries(REL_METHOD).map(([k,v])=>`<option value="${k}" ${(cur?.rel||'A')===k?'selected':''}>${k} ${v.n}</option>`).join('')}</select>`)}${field('观察周期（天）',input('cycle',String(cur?.cycle||21),'','number'))}</div><button class="primary full spacing">保存类型</button></form>`)
}
function addTrainType(f){
 const name=(f.name||'').trim()
 if(!name)return toast('请填写类型名称')
 const origKey=(f.origKey||'').trim()
 const def={main:f.main||'考试通过率',aux:String(f.aux||'').split('/').map(x=>x.trim()).filter(Boolean),rel:f.rel||'A',cycle:+f.cycle||21}
 if(origKey&&origKey!==name){
  if(db.customTrainTypes?.[origKey])delete db.customTrainTypes[origKey]
  delete TYPE_DEF[origKey]
  const oi=TRAIN_TYPES.indexOf(origKey)
  if(oi>=0)TRAIN_TYPES.splice(oi,1,name)
  if(typeof pfDraft!=='undefined'&&pfDraft?.type===origKey)pfDraft.type=name
 }
 TYPE_DEF[name]=def
 if(!TRAIN_TYPES.includes(name))TRAIN_TYPES.push(name)
 db.customTrainTypes||={};db.customTrainTypes[name]=def
 save();closeModal();render(true);toast(origKey?'已更新培训类型':'已新增培训类型')
}

function newIndicatorModal(){
 openModal('新增业务评估指标',`<form data-f="addIndicator">${field('指标名称 *',input('name','','例如：试驾预约转化率'))}${field('数据来源 *',input('src','门店运营 / BI 看板'))}${field('计算口径（分子 ÷ 分母）*',input('formula','','成功转化数 ÷ 总接待数'))}<div class="twocol">${field('目标值 (%)',input('target','90','','number'))}${field('方向',select('dir',['高','低'],'高'))}</div><button class="primary full spacing">保存并启用</button></form>`)
}
function addIndicator(f){
 if(!f.name.trim())return toast('请填写指标名称')
 db.indicators||=[]
 db.indicators.push({id:'IND-'+String(db.indicators.length+1).padStart(2,'0'),name:f.name.trim(),src:f.src.trim()||'人工录入',cat:'biz',formula:f.formula.trim()||'达标数 ÷ 总数',dir:f.dir||'高',target:+f.target||90,on:true})
 save();closeModal();render(true);toast('已新增评估指标')
}
