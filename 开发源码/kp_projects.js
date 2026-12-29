/* ========== 知识点与备料(KP) · 六模式双栏穿梭选择器 · 学习项目与补训核销 · 人员与效果大盘 ========== */

function kpAssets(id){
 const docs=db.docs.filter(a=>canRead(a)&&effective(a)&&(a.kps||[]).includes(id))
 const qa=docs.filter(a=>a.granularity=='qa')
 const std=docs.filter(a=>a.granularity!='qa')
 const qs=db.diagQuestions.filter(q=>assetCurrent(q)&&linkedKps(q).includes(id))
 const cls=db.classes.filter(c=>active(c)&&linkedKps(c).includes(id))
 const prjs=db.projects.filter(p=>(p.kps||[]).includes(id))
 const drills=(db.drills||[]).filter(d=>assetCurrent(d)&&linkedKps(d).includes(id))
 const alert=docs.some(a=>a.trainReviewPending)
 const missing=[]
 if(!docs.length)missing.push('缺知识')
 if(!cls.length&&!prjs.length)missing.push('缺课程')
 if(!qs.length)missing.push('缺考题')
 if(!drills.length)missing.push('缺演练')
 return {docs,qa,std,qs,cls,prjs,drills,alert,missing}
}

/* ---------- 1. 知识点与备料 (KP：知识 / 课程 / 题库 / 演练四维挂载) ---------- */
function kpEmptyBox(title,desc,actsHtml='',prereqHtml=''){
 return `<div class="empty kp-empty">${ic('inbox',34)}<b>${esc(title)}</b><p class="kp-empty-desc">${esc(desc)}</p>${prereqHtml}${actsHtml?`<div class="row kp-empty-acts">${actsHtml}</div>`:''}</div>`
}

function kpPage(){
 if(typeof ensureCoachData==='function')ensureCoachData()
 if(view.kpView==='drillEdit'&&isOwner()&&typeof drillEditorPage==='function')return drillEditorPage()
 // 向后兼容旧路由：kpTab='qa'|'std' 自动透明映射到 'docs' 并预选对应子筛选
 if(view.kpTab==='qa'||view.kpTab==='std'){
  view.kpDocType=view.kpTab
  view.kpTab='docs'
 }
 const kpTab=['docs','course','q','drill'].includes(view.kpTab)?view.kpTab:'docs'
 view.kpTab=kpTab
 const kpDocType=['all','qa','std'].includes(view.kpDocType)?view.kpDocType:'all'
 const kpQStatus=['all','pending','confirmed'].includes(view.kpQStatus)?view.kpQStatus:'all'
 const kpTreeFilter=view.kpTreeFilter==='gap'?'gap':'all'
 const kpBizFilter=KP_BIZ_LINES.includes(view.kpBizFilter)?view.kpBizFilter:'all'
 const kpBizCnt=b=>db.kps.filter(k=>kpBizLinesOf(k).includes(b)).length
 const kpQ=norm(view.kpQ||''),kpTreeQ=norm(view.kpTreeQ||'')

 const selId=view.kpId||db.kps[0]?.id
 const kp=db.kps.find(k=>k.id==selId)||db.kps[0]
 if(!kp)return empty('暂无知识点','可联系总部运营新增知识点')
 const st=kpAssets(kp.id)
 const courseCnt=st.cls.length+st.prjs.length
 const unadopted=typeof collectUnadoptedSubs==='function'?collectUnadoptedSubs(kp.id):[]
 const gapKpsCount=db.kps.filter(k=>k.status!=='planned'&&kpAssets(k.id).missing.length>0).length
 const pubPending=typeof badgeFor==='function'?badgeFor('publish'):0

 const domains=[...new Set([...(typeof KP_DOMAINS!=='undefined'?KP_DOMAINS:[]),...db.kps.map(k=>k.domain)].filter(Boolean))]
 const leftList=`<div class="panel folder-tree kp-tree">
  <div class="between"><b style="white-space:nowrap">知识点目录 (${db.kps.length})</b>${isHQ()?btn('newKpModal','+ 新增','','link blueText'):''}</div>
  <div class="tree-search">${ic('search',14)}<input type="text" data-k="kpTreeQ" value="${esc(view.kpTreeQ||'')}" placeholder="搜索 KP 编号或名称…"></div>
  <div class="kp-tree-filters" role="group" aria-label="知识点目录筛选">
   ${btn('kpTreeFilter',`全部 (${db.kps.length})`,'','kp-tf-chip '+(kpTreeFilter==='all'?'on':''),'all')}
   ${btn('kpTreeFilter',`仅看待补 (${gapKpsCount})`,'','kp-tf-chip '+(kpTreeFilter==='gap'?'on':''),'gap')}
  </div>
  <div class="kp-biz-filters" role="group" aria-label="按业务线筛选">
   <button type="button" class="kp-biz-chip ${kpBizFilter==='all'?'on':''}" data-a="kpBizFilter" data-v="all">全部业务线</button>
   ${KP_BIZ_LINES.map(b=>`<button type="button" class="kp-biz-chip ${kpBizFilter===b?'on':''}" data-a="kpBizFilter" data-v="${b}" title="${esc(b)} · ${esc(KP_BIZ_LINE_LABELS[b]||b)}">${esc(b)} <small>${kpBizCnt(b)}</small></button>`).join('')}
  </div>
  <div class="tree-scroll">${domains.map((dom,di)=>{
   const list=db.kps.filter(k=>{
    if(k.domain!=dom)return false
    if(kpTreeFilter==='gap'&&(k.status==='planned'||!kpAssets(k.id).missing.length))return false
    if(kpBizFilter!=='all'&&!kpBizLinesOf(k).includes(kpBizFilter))return false
    if(kpTreeQ&&!norm(k.id+k.name+k.domain+kpBizLineText(k)).includes(kpTreeQ))return false
    return true
   })
   if(!list.length)return ''
   const open=!!kpTreeQ||kpTreeFilter==='gap'||(treeCollapsed['kp:'+dom]===undefined?(dom===kp.domain||di<2||list.some(k=>!kpAssets(k.id).missing.length)):!treeCollapsed['kp:'+dom])
   return `<div class="tree-group"><button type="button" class="tree-parent" data-a="toggleTree" data-v="kp:${esc(dom)}" aria-expanded="${open?'true':'false'}"><span>${open?'▾ ':'▸ '}${esc(dom)}</span><em>${list.length}</em></button>${open?list.map(k=>{
    const a=kpAssets(k.id)
    const cNum=a.cls.length+a.prjs.length
    const confQs=a.qs.filter(q=>q.reviewStatus!=='pending').length
    const isRedGap=k.level==='redline'&&(!a.docs.length||!confQs)
    const badgeHtml=a.alert
     ?'<span class="kp-alert">复核</span>'
     :k.status==='planned'
      ?'<span class="kp-alert kp-alert-planned">规划中</span>'
      :isRedGap
       ?'<span class="kp-alert kp-alert-redline">红线待补</span>'
       :a.missing.length
        ?`<span class="kp-alert kp-alert-gap">缺 ${a.missing.length} 项</span>`
        :'<span class="kp-ok-dot" title="备料齐全" aria-label="备料齐全"></span>'
    return `<button type="button" class="tree-child kp-node ${k.id==kp.id?'chosen':''}" data-a="openKp" data-v="${k.id}"><div class="kp-node-body"><div class="kp-node-hd"><span class="kp-code">${esc(k.id)}</span>${badgeHtml}</div><div class="kp-name">${esc(k.name)}</div><small class="muted kp-node-meta">${a.docs.length}知 · ${cNum}课 · ${a.qs.length}题 · ${a.drills.length}演</small></div></button>`
   }).join(''):''}</div>`
  }).join('')||`<p class="muted" style="padding:14px 8px;text-align:center">${kpTreeFilter==='gap'?'所有知识点均已备料齐全 ✓':'无匹配知识点'}</p>`}</div>
 </div>`

 const tabDefs=[
  ['docs',`关联知识 (${st.docs.length})`],
  ['course',`课程与项目 (${courseCnt})`],
  ['q',`关联题库 (${st.qs.length})`],
  ['drill',`情景演练 (${st.drills.length})`]
 ]

 const healthSteps=[
  ['docs','知识',st.docs.length],
  ['course','课程/项目',courseCnt],
  ['q','题库',st.qs.length],
  ['drill','情景演练',st.drills.length]
 ]

 const pendTotal=st.qs.filter(q=>q.reviewStatus==='pending').length
 const confTotal=st.qs.length-pendTotal
 const rawCount=kpTab==='docs'?st.docs.length:kpTab==='course'?courseCnt:kpTab==='q'?st.qs.length:st.drills.length
 const hasRawData=rawCount>0

 let subChipsHtml=''
 let toolbarCtaHtml=''
 let tabContent=''

 if(kpTab==='docs'){
  subChipsHtml=`<div class="kp-sub-chips" role="group" aria-label="知识类型筛选">${[
   ['all',`全部 (${st.docs.length})`],
   ['qa',`微知识 QA (${st.qa.length})`],
   ['std',`标准知识 (${st.std.length})`]
  ].map(([k,l])=>btn('kpDocType',l,'','kp-sub-chip '+(kpDocType===k?'on':''),k)).join('')}</div>`
  toolbarCtaHtml=isOwner()?[
   btn('bindKpDocsModal','关联已有知识','link-2','light slim',kp.id),
   btn('newQaForKp','新建 QA','plus','outline slim',kp.id),
   btn('newStdForKp','新建标准知识','plus','outline slim',kp.id)
  ].join(''):''

  if(!hasRawData){
   tabContent=kpEmptyBox(
    '暂未挂载知识',
    '为本知识点挂载标准知识或高频微知识 QA 后，可统一沉淀对客口径并一键生成考题与情景演练。',
    isOwner()?[
     btn('bindKpDocsModal','关联已有知识','link-2','light',kp.id),
     btn('newQaForKp','新建 QA','plus','primary',kp.id),
     btn('newStdForKp','新建标准知识','plus','outline',kp.id)
    ].join(''):''
   )
  }else{
   const src=kpDocType==='qa'?st.qa:kpDocType==='std'?st.std:st.docs
   const filtered=src.filter(a=>!kpQ||norm(fullDocText(a)+'KB'+a.id).includes(kpQ))
   const pg=paginate(filtered,'kpPg',10)
   tabContent=pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:250px">标题与正文摘录</th><th style="width:125px">归属目录</th><th style="width:105px">车型</th><th style="width:68px">版本</th><th style="width:136px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(a=>{
    const hit=view.kpQ?extractHitSnippet(a,view.kpQ):null
    const kindTag=a.granularity==='qa'?tag('微知识 QA','orange'):tag('标准知识','blue')
    return `<tr><td><div class="row wrap" style="gap:6px;margin-bottom:3px">${kindTag}<button type="button" class="link-title" data-a="doc" data-v="${a.id}">${view.kpQ?highlightText(a.title,view.kpQ):esc(a.title)}</button></div>${hit?`<div class="hit-snippet"><span class="hit-field">${esc(hit.field)}</span><span>${hit.html}</span></div>`:`<div class="muted" style="font-size:12px">KB-${a.id} · ${esc(a.answer.slice(0,55))}…</div>`}</td><td><small>${esc(folderShort(a.folder))}</small></td><td><small>${esc((a.cars||[a.m]).slice(0,2).join('/'))}</small></td><td><small>v${esc(a.v)}</small></td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${isOwner()?btn('unbindKpDoc','解绑','','link subtle',kp.id+':'+a.id):''}${btn('doc','查看','arrow-up-right','outline slim',a.id)}</div></td></tr>`
   }).join('')}</tbody></table></div>${pg.barHtml}`
   :kpEmptyBox(
    kpQ?'未找到匹配的知识':kpDocType==='qa'?'当前暂无微知识 QA':'当前暂无标准知识',
    kpQ?'可尝试调整搜索词或重置筛选条件查看本知识点下全部关联知识。':'可切换至「全部」查看已挂载知识，或点击上方按钮直接新建。',
    btn('kpResetFilter','查看全部关联知识','rotate-ccw','outline slim')
   )
  }
 }else if(kpTab==='course'){
  toolbarCtaHtml=isOwner()?[
   btn('bindKpCoursesModal','关联课程/项目','link-2','light slim',kp.id),
   btn('buildCourse','新建课程','plus','outline slim',st.docs[0]?.id||'')
  ].join(''):''

  if(!hasRawData){
   tabContent=kpEmptyBox(
    '暂未关联课程或学习项目',
    '挂载已有场景课、学习项目，或基于本知识点快速新建一门场景课。',
    isOwner()?[
     btn('bindKpCoursesModal','关联课程/项目','link-2','light',kp.id),
     btn('buildCourse','新建课程','plus','primary',st.docs[0]?.id||'')
    ].join(''):''
   )
  }else{
   const rows=[
    ...st.cls.map(c=>({kind:'场景课',id:c.id,pub:c.published!==false,title:c.title,meta:`KB-${c.k} v${c.v} · ${c.role} · ${c.questions.length}题 · 截止 ${c.due}`,act:'roster',v:c.id,label:'明细'})),
    ...st.prjs.map(p=>({kind:'学习项目',id:p.id,pub:true,title:p.name,meta:`${p.status} · 目标：${p.goal.name}`,act:'go',v:'projects',label:'项目'}))
   ].filter(r=>!kpQ||norm(r.title+r.meta).includes(kpQ))
   const pg=paginate(rows,'kpPg',10)
   tabContent=pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:92px">类型</th><th>名称与摘要</th><th style="width:92px">上架状态</th><th style="width:190px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(r=>`<tr><td>${tag(r.kind,r.kind=='学习项目'?'blue':'teal')}</td><td><b>${esc(r.title)}</b><div class="muted" style="font-size:12px;margin-top:3px">${esc(r.meta)}</div></td><td>${r.kind=='场景课'?tag(r.pub?'已上架':'待上架',r.pub?'teal':'orange'):(()=>{const pr=db.projects.find(x=>x.id===r.id);return pr?tag(flowLabel(pr),flowCls(pr)):tag('—','gray')})()}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${r.kind=='场景课'&&canPublishAsset(classOf(r.id))?(r.pub?btn('togglePubClass','下架','','link blueText',r.id):btn('goPublishQueue','前往上架队列审批','cloud-upload','link blueText','')):''}${btn(r.act,r.label,'arrow-up-right','outline slim',r.v)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`
   :kpEmptyBox('未找到匹配的课程或项目','可清空搜索关键词后查看全部已关联课程与项目。',btn('kpResetFilter','重置搜索','rotate-ccw','outline slim'))
  }
 }else if(kpTab==='q'){
  subChipsHtml=`<div class="kp-sub-chips" role="group" aria-label="考题状态筛选">${[
   ['all',`全部 (${st.qs.length})`],
   ['pending',`待确认 (${pendTotal})`],
   ['confirmed',`已入库 (${confTotal})`]
  ].map(([k,l])=>btn('kpQStatus',l,'','kp-sub-chip '+(kpQStatus===k?'on':''),k)).join('')}</div>`
  toolbarCtaHtml=isOwner()?[
   btn('bindKpQsModal','关联已有考题','link-2','light slim',kp.id),
   btn('kpParseOpen','智能导入考题','file-up','outline slim',kp.id),
   st.docs.length?btn('openKpAiGen','智能出题工作台','sparkles','primary slim',kp.id):'',
   btn('newDiagQModal','新增考题','plus','outline slim',kp.id)
  ].join(''):''

  const parsePanelHtml=(isOwner()&&view.kpParseOpen&&typeof kpParseImportPanelHtml==='function')?kpParseImportPanelHtml(kp.id):''
  const diffDocsForKp=st.docs.filter(d=>d&&(d.trainReviewPending||st.qs.some(q=>+q.kb===+d.id&&q.v&&String(q.v)!==String(d.v))))
  const diffQCount=st.qs.filter(q=>{const d=doc(q.kb);return d&&(d.trainReviewPending||(q.v&&String(q.v)!==String(d.v)))}).length
  const diffBannerHtml=(isOwner()&&diffDocsForKp.length&&diffQCount>0)?`<div class="warn" style="margin-bottom:10px"><div class="between wrap" style="gap:8px"><span>检测到 <b>${diffQCount}</b> 道题所依知识已换版，建议进行 AI 差量复核</span>${btn('kpDiffOpen',view.kpDiffOpenId?'收起差量复核':'点此 AI 差量复核','sparkles','outline slim',String(diffDocsForKp[0].id))}</div></div>${view.kpDiffOpenId&&typeof aiDiffPanelHtml==='function'?aiDiffPanelHtml(doc(view.kpDiffOpenId)||diffDocsForKp[0],'kp'):''}`:''

  if(!hasRawData){
   const noDocPrereq=!st.docs.length?`<div class="kp-empty-prereq">${ic('lightbulb',15)}<span>当前知识点尚未挂载知识，建议先关联至少 1 篇知识，再一键生成考题或基于依据出题。</span></div>`:''
   tabContent=parsePanelHtml+kpEmptyBox(
    '暂未挂载考题',
    st.docs.length?`已挂载 ${st.docs.length} 篇知识，可直接打开智能出题工作台生成草稿，或智能导入/关联/手工新增考题。`:'挂入考题后，一线可通过本点诊断测与错题补训检验掌握度。',
    isOwner()?(st.docs.length?[
     btn('openKpAiGen','智能出题工作台','sparkles','primary',kp.id),
     btn('kpParseOpen','智能导入考题','file-up','outline',kp.id),
     btn('bindKpQsModal','关联已有考题','link-2','light',kp.id),
     btn('newDiagQModal','新增考题','plus','outline',kp.id)
    ].join(''):[
     btn('kpTab','去关联知识','arrow-right','primary','docs'),
     btn('kpParseOpen','智能导入考题','file-up','outline',kp.id),
     btn('bindKpQsModal','关联已有考题','link-2','light',kp.id),
     btn('newDiagQModal','新增考题','plus','outline',kp.id)
    ].join('')):'',
    noDocPrereq
   )
  }else{
   const byStatus=kpQStatus==='pending'?st.qs.filter(q=>q.reviewStatus==='pending'):kpQStatus==='confirmed'?st.qs.filter(q=>q.reviewStatus!=='pending'):st.qs
   const filtered=byStatus.filter(q=>!kpQ||norm(q.q+q.why+q.opts.join('')).includes(kpQ))
   const pendQs=filtered.filter(q=>q.reviewStatus==='pending')
   const pg=paginate(filtered,'kpPg',10)
   const pendBar=pendQs.length&&isOwner()?`<div class="warn" style="margin-bottom:10px"><div class="between wrap" style="gap:8px"><span>⏳ 当前有 <b>${pendQs.length}</b> 道自动生成题目待人工确认入库（确认前不进入随机诊断抽题）</span>${btn('confirmAllKpQs','一键全部确认入库','check','primary slim',kp.id)}</div></div>`:''
   tabContent=parsePanelHtml+diffBannerHtml+pendBar+(pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:250px">场景题干与解析</th><th style="width:180px">标准答案</th><th style="width:88px">依据</th><th style="width:170px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map((q,i)=>{
    const tpBadge=typeof qTypeLabel==='function'?tag(qTypeLabel(q),qTypeTagColor(q)):''
    const ansTxt=qAnsLabel(q)
    const ansPrev=Array.isArray(q.ans)?q.ans.map(x=>q.opts[x]?.slice(0,8)).filter(Boolean).join('/'):String(q.opts[q.ans]||'').slice(0,16)
    return `<tr><td><div class="row wrap" style="gap:6px">${tpBadge}${q.reviewStatus==='pending'?tag('待确认','orange'):''}<b>${(pg.page-1)*pg.size+i+1}. ${esc(q.q)}</b></div><div class="muted" style="font-size:12px;margin-top:3px">解析：${esc(q.why)}</div></td><td><span class="tag teal">${esc(ansTxt)} · ${esc(ansPrev)}</span></td><td>${btn('doc','KB-'+q.kb,'book-open','link blueText',q.kb)}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${isOwner()&&q.reviewStatus==='pending'?btn('confirmKpQ','确认入库','check','primary slim',q.id):''}${isOwner()?btn('editDiagQ','编辑','','link blueText',kp.id+':'+q.id):''}${isOwner()?btn('unbindKpQ','解绑','','link subtle',kp.id+':'+q.id):''}</div></td></tr>`
   }).join('')}</tbody></table></div>${pg.barHtml}`
   :kpEmptyBox(
    kpQ?'未找到匹配的考题':kpQStatus==='pending'?'当前没有待确认考题':'当前没有已入库考题',
    '可切换状态筛选或重置搜索查看本知识点下全部考题。',
    btn('kpResetFilter','查看全部考题','rotate-ccw','outline slim')
   ))
  }
 }else{
  toolbarCtaHtml=isOwner()?[
   btn('bindKpDrillsModal','关联已有演练','link-2','light slim',kp.id),
   st.docs.length?btn('newDrillAiModal','AI 生成演练脚本','sparkles','outline slim',kp.id):'',
   btn('newDrillModal','新建情景演练','plus','primary slim',kp.id)
  ].join(''):''

  if(!hasRawData){
   const noDocPrereq=!st.docs.length?`<div class="kp-empty-prereq">${ic('lightbulb',15)}<span>当前知识点尚未挂载知识，建议先关联至少 1 篇知识作为话术依据，再创建情景演练。</span></div>`:''
   tabContent=kpEmptyBox(
    '暂未挂载情景演练',
    st.docs.length?'可关联已有演练场景，或结合本知识点话术口径新建多轮对练。':'挂入情景演练后，一线可在展厅/交付场景下进行实战口语通关。',
    isOwner()?(st.docs.length?[
     btn('bindKpDrillsModal','关联已有演练','link-2','light',kp.id),
     btn('newDrillModal','新建情景演练','plus','primary',kp.id)
    ].join(''):[
     btn('kpTab','去关联知识','arrow-right','primary','docs'),
     btn('bindKpDrillsModal','关联已有演练','link-2','light',kp.id),
     btn('newDrillModal','新建情景演练','plus','outline',kp.id)
    ].join('')):'',
    noDocPrereq
   )
  }else{
   const filtered=st.drills.filter(d=>!kpQ||norm(d.title+d.label+d.role+d.turns.map(t=>t[0]).join('')).includes(kpQ))
   const pg=paginate(filtered,'kpPg',10)
   tabContent=pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:240px">演练场景与客户原话</th><th style="width:95px">场景类型</th><th style="width:90px">上架状态</th><th style="width:254px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(d=>`<tr><td><b>${esc(d.title)}</b><div class="muted" style="font-size:12px;margin-top:3px">${esc(d.role)} · ${d.turns.length} 轮对话 · KB-${d.k}</div></td><td>${tag(d.label,'orange')}</td><td>${tag(d.published!==false?'已上架':'待上架',d.published!==false?'teal':'orange')}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${canPublishAsset(d)?(d.published!==false?btn('togglePubDrill','下架','','link blueText',d.id):btn('goPublishQueue','前往上架队列审批','cloud-upload','link blueText','')):''}${availableCase(d)?btn('startCoach','去演练','circle-play','light slim',d.id):''}${isOwner()?btn('editDrillModal','编辑','','link blueText',kp.id+':'+d.id):''}${isOwner()?btn('unbindKpDrill','解绑','','link subtle',kp.id+':'+d.id):''}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`
   :kpEmptyBox('未找到匹配的情景演练','可清空搜索关键词查看全部已挂载情景演练。',btn('kpResetFilter','重置搜索','rotate-ccw','outline slim'))
  }
 }

 const toolbarHtml=hasRawData?`<div class="kp-toolbar">
  <div class="kp-toolbar-left">
   ${subChipsHtml}
   <form class="inlineform kp-search-form" data-f="kpSearch">${input('q',view.kpQ||'','在当前页签内搜索…')}${view.kpQ?`<button type="button" class="kp-search-clear" data-a="kpClearSearch" title="清空搜索" aria-label="清空搜索">${ic('x',14)}</button>`:''}<button class="kp-search-submit" aria-label="搜索">${ic('search',15)}</button></form>
  </div>
  ${toolbarCtaHtml?`<div class="kp-toolbar-right">${toolbarCtaHtml}</div>`:''}
 </div>`:''

 const kpLv=(typeof KP_LEVELS!=='undefined'&&KP_LEVELS[kp.level])||null
 const kpStoreLabel=Array.isArray(kp.storeTypes)&&kp.storeTypes.length
  ?(kp.storeTypes.length>=5?'全业态门店':kp.storeTypes.map(t=>typeof storeTypeShort==='function'?storeTypeShort(t):t).join('/'))
  :''
 const kpChannelTag=kp.channelScope==='split'?tag('区分直营/授权','orange'):kp.channelScope==='all'?tag('直营/授权通用','gray'):''
 const kpScopeHtml=kp.scope?`<p class="kp-hero-scope muted">${esc(kp.scope)}</p>`:''
 const kpPrepHtml=(st.missing.length&&kp.prepPriority)?`<div class="kp-hero-prep"><small class="muted">4 维备料建议：</small>${tag(kp.prepPriority,'orange')}<small class="muted">当前缺口：${esc(st.missing.join(' / '))}</small></div>`:''
 const rightPane=`<div class="column kp-right-col">
  <section class="panel kp-hero-panel">
   <div class="kp-hero-head">
    <div class="kp-hero-main">
     <div class="row kp-hero-title-row">${tag(kp.id,'purple')}${tag(kp.domain,'blue')}${kpBizLinesOf(kp).map(b=>`<span class="kp-biz-tag" title="业务线：${esc(KP_BIZ_LINE_LABELS[b]||b)}">${tag(b,'gray')}</span>`).join('')}${kpLv?tag(kpLv.label,kpLv.color):''}${kp.status==='planned'?tag('规划中','gray'):''}${kpChannelTag}${st.alert?tag('源知识换版待复核','orange'):(kp.level==='redline'&&(!st.docs.length||!st.qs.filter(q=>q.reviewStatus!=='pending').length))?tag('红线待补','red'):st.missing.length?tag('备料缺口 '+st.missing.length+' 项','orange'):tag('备料齐全 ✓','teal')}<h2 class="kp-hero-title">${esc(kp.name)}</h2></div>
     ${kpScopeHtml}
     <p class="muted kp-hero-meta">车型：${esc((kp.cars||['全车系']).join(' / '))} · 岗位：${esc((kp.positions||[]).join('、'))}${kpStoreLabel?` · 门店：${esc(kpStoreLabel)}`:''} · 达标线：${kp.passScore||80} 分 · 归口：${esc(kp.owner||'')}</p>
    </div>
    <div class="row kp-hero-acts">${isOwner()?btn('editKpModal','编辑知识点','pencil-line','outline slim',kp.id):''}${isOwner()?btn('delKpModal','删除知识点','trash-2','danger slim',kp.id):''}${btn('openDiag','本点诊断测','gauge','primary slim',kp.id)}${availableCase(st.drills[0])?btn('startCoach','体验演练','messages-square','light slim',st.drills[0].id):''}</div>
   </div>
   ${kpPrepHtml}
   <div class="kp-health-row" role="tablist" aria-label="四维备料快捷定位">${healthSteps.map(([k,lbl,cnt])=>{
    const ok=cnt>0,isOn=kpTab===k
    return `<button type="button" class="kp-pill-stat ${ok?'ok':'miss'} ${isOn?'is-active':''}" data-a="kpTab" data-v="${k}" aria-pressed="${isOn?'true':'false'}"><i class="kp-pill-dot" aria-hidden="true">${ok?'✓':'○'}</i><span>${lbl}</span><b>${cnt}</b>${ok?'':'<em>· 待补</em>'}</button>`
   }).join('')}</div>
   ${((kp.subPoints||[]).length||isOwner())?`<div class="kp-subpoints-row"><small class="muted">高频易错细项（入店辅导联动）：</small>${(kp.subPoints||[]).length?kp.subPoints.map(s=>tag(s,'blue')).join(''):'<small class="muted">暂未配置</small>'}${isOwner()?btn('editKpSubModal','管理细项','plus','kp-sub-manage-btn',kp.id,'维护高频易错细项'):''}</div>`:''}
   ${unadopted.length?`<div class="warn" style="margin:12px 0 0"><div style="margin-bottom:6px"><b>一线入店辅导新提报问题（未入标准细项）：</b></div>${unadopted.map(u=>`<div class="between wrap" style="gap:8px;margin-top:4px"><span>· <b>${esc(u.text)}</b> <small class="muted">（出现 ${u.count} 次 · ${esc(u.stores.join('、'))}）</small></span>${isOwner()?btn('adoptSubPoint','纳入细项','plus','light slim',kp.id+'|'+u.text):''}</div>`).join('')}</div>`:''}
   ${st.alert?`<div class="warn" style="margin:12px 0 0">关联源知识发生换版或熔断，请复核下方题库与课程。${btn('go','去换版复核','arrow-right','link blueText','ticket')}</div>`:''}
  </section>
  <section class="panel kp-content-panel">
   <div class="kp-tab-bar" role="tablist" aria-label="知识点备料维度">${tabDefs.map(([k,l])=>btn('kpTab',l,'','kp-tab-btn '+(kpTab===k?'selected':''),k)).join('')}</div>
   ${toolbarHtml}
   <div class="kp-tab-body">${tabContent}</div>
  </section>
 </div>`

 const canPub=maySeePage('publish')
 const kpView=(view.kpView==='publish'&&canPub)?'publish':'kb'
 const pubLabel=`课程与演练上架队列${pubPending?`<span class="kp-pub-badge">${pubPending}</span>`:''}`
 const headCta=kpView==='publish'
  ?row(btn('kpView','返回知识点备料库','arrow-left','outline','kb'),isHQ()?btn('newKpModal','新增知识点','plus','outline'):'')
  :row(canPub?btn('kpView',pubLabel,'cloud-upload','outline kp-pub-btn','publish'):'',isHQ()?btn('newKpModal','新增知识点','plus','primary'):'')
 const viewSwitchBar=canPub?`<div class="panel sub-nav-bar"><div class="between wrap" style="gap:8px"><div class="tabs">${[
  ['kb',`知识点备料库 (${db.kps.length})`],
  ['publish',`课程与演练上架队列${pubPending?' ('+pubPending+' 待上架)':''}`]
 ].map(([k,l])=>btn('kpView',l,'',kpView===k?'chosen':'',k)).join('')}</div><small class="muted">${kpView==='publish'?'统一管理场景课与情景演练的定稿上架、推送可见范围与推荐位（题库题目确认入库即生效）':'按知识点统一备料：知识、场景课、题库与情景演练四维挂载'}</small></div></div>`:''
 if(kpView==='publish'){
  return pageHead('知识点与备料 · 课程与演练上架队列','统一管理场景课与情景演练的定稿上架与推送范围（题库题目在知识点下「确认入库」即生效；培训班次与考评实施请前往「学习项目」）。',headCta)+
  viewSwitchBar+
  publishContentHtml()
 }
 return pageHead('知识点与备料','按知识点统一挂载知识、场景课、题库与情景演练，并管理备料定稿上架。',headCta)+
 viewSwitchBar+
 `<div class="liblayout kp-layout">${leftList}${rightPane}</div>`
}

function aiGenKpQs(kpId){
 if(!isOwner())return toast('当前身份无权生成考题')
 const st=kpAssets(kpId)
 if(!st.docs.length){
  toast('请先为本知识点关联至少 1 篇知识')
  view.kpTab='docs';render(true);return
 }
 const drafts=typeof generateQuestionsFromDocs==='function'?generateQuestionsFromDocs(st.docs,[kpId]):[]
 const existSet=new Set(st.qs.map(x=>x.q))
 let maxNum=(db.diagQuestions||[]).reduce((mx,x)=>Math.max(mx,+String(x.id).replace(/\D/g,'')||0),0)
 const added=[]
 drafts.forEach(item=>{
  if(existSet.has(item.q))return
  const id='DQ-'+(++maxNum)
  db.diagQuestions.push({id,kp:kpId,kps:[kpId],kb:item.kb,v:item.v,q:item.q,opts:item.opts,ans:item.ans,why:item.why,genSource:'auto',reviewStatus:item.reviewStatus||'pending'})
  added.push(id)
 })
 view.kpTab='q';view.kpQStatus='all';view.kpPg=1
 if(!added.length){render(true);return toast('当前挂载知识对应考题已全部生成，无需重复添加')}
 save();render(true);toast(`已基于 ${st.docs.length} 篇知识生成 ${added.length} 道待确认考题，请核对后入库`)
}

/* ========== 通用六模式双栏穿梭关联选择器（搜索 + 筛选 + 分页 + 预览 + 右栏防重） ========== */
let linkerState=null

function openLinker(mode,targetId){
 if(!isOwner())return toast("当前身份无法维护关联")
 let title='',selected=new Set()
 const kp=db.kps.find(k=>k.id==targetId)
 if(mode=='kp_docs'){
  title=`关联知识到 ${kp.id} · ${kp.name}`
  live().filter(canEdit).filter(a=>(a.kps||[]).includes(targetId)).forEach(a=>selected.add(String(a.id)))
 }else if(mode=='kp_courses'){
  title=`关联课程与项目到 ${kp.id} · ${kp.name}`
  db.classes.filter(c=>canPublishAsset(c)&&(c.kp==targetId||(c.kps||[]).includes(targetId))).forEach(c=>selected.add('c:'+c.id))
  db.projects.filter(p=>(p.kps||[]).includes(targetId)).forEach(p=>selected.add('p:'+p.id))
 }else if(mode=='kp_questions'){
  title=`关联题库到 ${kp.id} · ${kp.name}`
  ;db.diagQuestions.filter(q=>assetCurrent(q)&&canEdit(doc(q.kb))).filter(q=>q.kp==targetId||(q.kps||[]).includes(targetId)).forEach(q=>selected.add(q.id))
 }else if(mode=='kp_drills'){
  title=`关联情景演练到 ${kp.id} · ${kp.name}`
  ;db.drills.filter(canPublishAsset).filter(d=>(d.kps||[]).includes(targetId)).forEach(d=>selected.add(d.id))
 }else if(mode=='doc_kps'){
  const a=doc(targetId)
  title=`管理知识点挂载 · KB-${a.id} ${a.title.slice(0,22)}`
  ;(a.kps||[]).forEach(k=>selected.add(k))
 }else if(mode=='edit_kps'){
  const cur=getDraft()
  title='为当前编辑文档绑定知识点'
  ;(cur.kps||[]).forEach(k=>selected.add(k))
 }
 linkerState={mode,targetId,title,selected,q:'',filter:'全部',onlyUnbound:false,pg:1,previewId:null}
 renderLinkerModal()
}

function linkerCandidates(){
 const {mode,q,filter,onlyUnbound,selected}=linkerState
 const nq=norm(q)
 let all=[]
 if(mode=='kp_docs'){
  all=live().filter(canEdit).map(a=>{
   const hit=q?extractHitSnippet(a,q):{field:'核心结论',html:esc((a.answer||'').slice(0,86))}
   return {
    id:String(a.id),title:a.title,badge:tplOf(a).badge,badgeColor:tplOf(a).color,
    meta:`KB-${a.id} · ${folderShort(a.folder)} · ${(a.cars||[a.m]).slice(0,2).join('/')} · v${a.v}`,
    filterKey:tplOf(a).badge,
    searchText:fullDocText(a)+'KB'+a.id+folderName(a.folder),
    snippetField:hit.field,snippetHtml:hit.html,
    previewHtml:()=>`<div class="lk-prev-body"><div class="row">${tag(tplOf(a).badge,tplOf(a).color)}${tag(folderName(a.folder),'blue')}${scopeTag(a)}</div><h4>${esc(a.title)}</h4>${a.redline?`<div class="redline-mini">合规红线：${esc(a.redline)}</div>`:''}<p><b>核心结论：</b>${esc(a.answer)}</p>${(a.steps||[]).length?`<p><b>要点：</b>${esc(a.steps.slice(0,3).join(' / '))}</p>`:''}</div>`
   }
  })
 }else if(mode=='kp_courses'){
  const cls=db.classes.filter(c=>canPublishAsset(c)).map(c=>{
   const a=doc(c.k)
   return {
    id:'c:'+c.id,title:c.title,badge:'场景课',badgeColor:'teal',
    meta:`KB-${c.k} v${c.v} · ${c.role} · ${c.questions.length} 题 · ${c.published===false?'待上架':'已上架'}`,
    filterKey:'场景课',
    searchText:c.title+c.role+(a?fullDocText(a):'')+c.questions.map(x=>x[0]).join(' '),
    snippetField:'包含情景题',snippetHtml:highlightText(c.questions.map(x=>x[0]).join(' / ').slice(0,85),q),
    previewHtml:()=>`<div class="lk-prev-body"><div class="row">${tag('场景课','teal')}${tag(c.role,'blue')}${tag(c.published===false?'待上架':'已上架',c.published===false?'orange':'teal')}</div><h4>${esc(c.title)}</h4><p class="muted">依据：KB-${c.k} ${esc(a?.title||'')} (v${c.v}) · 截止 ${esc(c.due)}</p>${c.questions.map((x,i)=>`<p style="margin:4px 0">${i+1}. ${esc(x[0])}</p>`).join('')}</div>`
   }
  })
  const prjs=db.projects.filter(()=>isHQ()).map(p=>({
   id:'p:'+p.id,title:p.name,badge:'学习项目',badgeColor:'blue',
   meta:`${p.id} · ${p.status} · ${p.positions.slice(0,2).join('、')}`,
   filterKey:'学习项目',
   searchText:p.name+p.id+p.goal.name+p.modules.join(' ')+p.positions.join(' '),
   snippetField:'目标与模块',snippetHtml:highlightText(`${p.goal.name}（目标${p.goal.target}%）· ${p.modules.join(' / ')}`,q),
   previewHtml:()=>`<div class="lk-prev-body"><div class="row">${tag('学习项目','blue')}${tag(p.status,'orange')}</div><h4>${esc(p.name)}</h4><p><b>目标：</b>${esc(p.goal.name)}（${p.goal.base}% → ${p.goal.target}%）</p><p><b>模块：</b>${esc(p.modules.join(' · '))}</p></div>`
  }))
  all=[...cls,...prjs]
 }else if(mode=='kp_questions'){
  all=db.diagQuestions.filter(q=>assetCurrent(q)&&canEdit(doc(q.kb))).map(item=>{
   const a=doc(item.kb)
   const ansIdxArr=typeof qAnsArray==='function'?qAnsArray(item):(Array.isArray(item.ans)?item.ans:[item.ans])
   const ansOptTxt=ansIdxArr.map(ai=>item.opts?.[ai]||'').filter(Boolean).join('、')
   return {
    id:item.id,title:item.q,badge:item.kp||'未归属',badgeColor:'purple',
    meta:`${item.id} · 依据 KB-${item.kb} · 答案 ${qAnsLabel(item)}`,
    filterKey:item.kp||'未归属',
    searchText:item.id+item.q+item.why+item.opts.join(' ')+'KB'+item.kb,
    snippetField:'答案与解析',snippetHtml:highlightText(`${qAnsLabel(item)}：${ansOptTxt||'—'} · ${item.why}`.slice(0,90),q),
    previewHtml:()=>`<div class="lk-prev-body"><div class="row">${tag(item.id,'purple')}${a?tag('KB-'+a.id+' '+a.title.slice(0,18),'blue'):''}</div><h4>${esc(item.q)}</h4>${item.opts.map((o,i)=>`<p style="margin:3px 0">${ansIdxArr.includes(i)?'<b>✓ ':'· '}${'ABCDEF'[i]||String(i+1)}. ${esc(o)}${ansIdxArr.includes(i)?'</b>':''}</p>`).join('')}<p class="muted" style="margin-top:6px">解析：${esc(item.why)}</p></div>`
   }
  })
 }else if(mode=='kp_drills'){
  all=db.drills.filter(canPublishAsset).map(d=>({
   id:d.id,title:d.title,badge:d.label,badgeColor:'orange',
   meta:`${d.id} · ${d.role} · ${d.turns.length} 轮对话 · KB-${d.k}`,
   filterKey:d.label,
   searchText:d.id+d.title+d.label+d.role+d.turns.map(t=>t[0]+' '+t[2]).join(' '),
   snippetField:'第1轮客户原话',snippetHtml:highlightText(d.turns[0]?.[0]||'',q),
   previewHtml:()=>`<div class="lk-prev-body"><div class="row">${tag(d.label,'orange')}${tag(d.published!==false?'已上架':'待上架',d.published!==false?'teal':'orange')}</div><h4>${esc(d.title)}</h4><p class="muted">客户画像：${esc(d.role)} · 依据 KB-${d.k}</p>${d.turns.map((t,i)=>`<p style="margin:4px 0"><b>回合 ${i+1}：</b>“${esc(t[0])}”<br><span class="muted">必说点：${t[1].map(x=>esc(x[0])).join('、')}</span></p>`).join('')}</div>`
  }))
 }else{
  const edPos=mode=='edit_kps'?(typeof getDraft==='function'?getDraft().positions:getEditorPositionsLive()):null
  const validSet=edPos&&edPos.length?new Set(db.kps.filter(k=>(k.positions||[]).some(p=>edPos.includes(p))).map(k=>k.id)):null
  const pool=mode=='edit_kps'&&validSet?db.kps.filter(k=>validSet.has(k.id)||selected.has(k.id)):db.kps
  all=pool.map(k=>{
   const a=kpAssets(k.id)
   const isConf=mode=='edit_kps'&&validSet&&!validSet.has(k.id)
   const sysName=typeof kpSystemOf==='function'?kpSystemOf(k):k.domain
   return {
    id:k.id,title:`${k.id} · ${k.name}`,badge:isConf?'⚠ 与当前岗位冲突':sysName,badgeColor:isConf?'red':'purple',
    meta:`适用岗位：${k.positions.join('、')} · ${a.docs.length}知 / ${a.cls.length}课 / ${a.qs.length}题 / ${a.drills.length}演`,
    filterKey:isConf?'冲突项':sysName,
    searchText:k.id+k.name+k.domain+sysName+k.positions.join(' ')+a.docs.map(d=>d.title).join(' '),
    snippetField:'已挂知识',snippetHtml:a.docs.length?highlightText(a.docs.map(d=>d.title).join(' / ').slice(0,85),q):'<span class="muted">暂未挂载知识</span>',
    previewHtml:()=>`<div class="lk-prev-body"><div class="row">${tag(k.id,'purple')}${tag(sysName,'blue')}${isConf?tag('与当前所选岗位不匹配，请取消勾选','red'):''}</div><h4>${esc(k.name)}</h4><p class="muted">适用岗位：${esc(k.positions.join('、'))} · 适用车型：${esc(k.cars.join('/'))}</p><div><b>已挂载 (${a.docs.length}知 · ${a.qs.length}题 · ${a.drills.length}演)：</b>${a.docs.slice(0,4).map(d=>`<p style="margin:3px 0">· KB-${d.id} ${esc(d.title)}</p>`).join('')||'<p class="muted">暂无</p>'}</div></div>`
   }
  })
 }
 const filterOpts=['全部',...new Set(all.map(x=>x.filterKey))]
 const filtered=all.filter(x=>(filter=='全部'||x.filterKey==filter)&&(!onlyUnbound||!selected.has(x.id))&&(!nq||norm(x.title+x.searchText).includes(nq)))
 return {all,filtered,filterOpts}
}

function renderLinkerModal(){
 if(!linkerState)return
 const {title,selected,q,filter,onlyUnbound,pg,previewId}=linkerState
 const {all,filtered,filterOpts}=linkerCandidates()
 const size=6,pages=Math.max(1,Math.ceil(filtered.length/size)),page=Math.min(pages,Math.max(1,pg))
 linkerState.pg=page
 const slice=filtered.slice((page-1)*size,page*size)
 const selectedItems=all.filter(x=>selected.has(x.id))

 const html=`<div class="linker-wrap">
  <div class="linker-grid">
   <div class="linker-left">
    <div class="linker-bar">
     <div class="tree-search" style="flex:1;margin:0">${ic('search',14)}<input id="lkSearch" type="text" value="${esc(q)}" placeholder="搜标题、正文或编号…"></div>
     <select id="lkFilter" aria-label="分类筛选">${filterOpts.map(o=>`<option ${o==filter?'selected':''}>${esc(o)}</option>`).join('')}</select>
     <label class="row" style="gap:5px;font-size:12px;white-space:nowrap"><input id="lkUnbound" type="checkbox" ${onlyUnbound?'checked':''}>只看未挂载</label>
    </div>
    <div class="linker-list">${slice.length?slice.map(x=>{
     const isSel=selected.has(x.id),isPrev=previewId==x.id
     return `<div class="lk-item ${isSel?'is-sel':''}">
      <label class="lk-check"><input type="checkbox" data-lk-toggle="${esc(x.id)}" ${isSel?'checked':''}></label>
      <div class="lk-info" data-lk-toggle="${esc(x.id)}">
       <div class="row" style="gap:6px"><b>${q?highlightText(x.title,q):esc(x.title)}</b>${tag(x.badge,x.badgeColor)}${isSel?tag('已挂载 ✓','teal'):''}</div>
       <small class="muted">${esc(x.meta)}</small>
       <div class="hit-snippet" style="margin-top:4px"><span class="hit-field">${esc(x.snippetField)}</span><span>${x.snippetHtml}</span></div>
      </div>
      <button type="button" class="outline slim" data-lk-prev="${esc(x.id)}">${isPrev?'收起':'预览'}</button>
     </div>${isPrev?x.previewHtml():''}`
    }).join(''):'<div class="empty" style="padding:28px 10px"><b>没有匹配项</b><span>可调整搜索词或取消勾选“只看未挂载”</span></div>'}</div>
    <div class="linker-pager"><small class="muted">共 ${filtered.length} 条 · 第 ${page}/${pages} 页</small><div class="row">${btn('lkPage','上一页','chevron-left','outline slim '+(page<=1?'disabled':''),Math.max(1,page-1))}${btn('lkPage','下一页','chevron-right','outline slim '+(page>=pages?'disabled':''),Math.min(pages,page+1))}</div></div>
   </div>

   <div class="linker-right">
    <div class="between" style="margin-bottom:8px"><b>已挂载清单 (${selectedItems.length})</b></div>
    <div class="linker-picked">${selectedItems.length?selectedItems.map(x=>`<div class="lk-picked-row"><div><b>${esc(x.title)}</b><small class="muted">${esc(x.badge)}</small></div><button type="button" data-lk-toggle="${esc(x.id)}" title="移除">×</button></div>`).join(''):'<p class="muted" style="font-size:12.5px;padding:12px 0">暂未挂载，请在左侧勾选添加。</p>'}</div>
   </div>
  </div>
  <div class="between spacing" style="margin-bottom:0;padding-top:12px;border-top:1px solid var(--line)">
   <small class="muted">已选 ${selectedItems.length} 项</small>
   <div class="row">${btn('close','取消','','outline')}${btn('lkSave','保存绑定 ('+selectedItems.length+')','check','primary')}</div>
  </div>
 </div>`
 openModal(title,html,true)
 $('.modal')?.classList.add('xlwide')
}

function saveLinker(){
 if(!isOwner())return toast('当前角色无权修改关联')
 if(!linkerState)return
 const {mode,targetId,selected}=linkerState
 if(mode=='kp_docs'){
  live().filter(canEdit).forEach(a=>{a.kps||=[];if(selected.has(String(a.id))){if(!a.kps.includes(targetId))a.kps.push(targetId)}else a.kps=a.kps.filter(x=>x!=targetId)})
  save();toast('已更新知识关联，共 '+selected.size+' 条')
 }else if(mode=='kp_courses'){
  db.classes.filter(c=>canPublishAsset(c)).forEach(c=>{
   c.kps=c.kps||(c.kp?[c.kp]:[])
   if(selected.has('c:'+c.id)){if(!c.kps.includes(targetId))c.kps.push(targetId);if(!c.kp)c.kp=targetId}
   else{c.kps=c.kps.filter(x=>x!=targetId);if(c.kp==targetId)c.kp=c.kps[0]||''}
  })
  db.projects.filter(()=>isHQ()).forEach(p=>{p.kps||=[];if(selected.has('p:'+p.id)){if(!p.kps.includes(targetId))p.kps.push(targetId)}else p.kps=p.kps.filter(x=>x!=targetId)})
  save();toast('已更新课程与项目关联，共 '+selected.size+' 项')
 }else if(mode=='kp_questions'){
  ;db.diagQuestions.filter(q=>assetCurrent(q)&&canEdit(doc(q.kb))).forEach(q=>{
   q.kps=q.kps||(q.kp?[q.kp]:[])
   if(selected.has(q.id)){if(!q.kps.includes(targetId))q.kps.push(targetId);if(!q.kp)q.kp=targetId}
   else{q.kps=q.kps.filter(x=>x!=targetId);if(q.kp==targetId)q.kp=q.kps[0]||''}
  })
  save();toast('已更新题库关联，共 '+selected.size+' 题')
 }else if(mode=='kp_drills'){
  ;db.drills.filter(canPublishAsset).forEach(d=>{
   d.kps||=[]
   if(selected.has(d.id)){if(!d.kps.includes(targetId))d.kps.push(targetId)}
   else d.kps=d.kps.filter(x=>x!=targetId)
  })
  save();toast('已更新情景演练关联，共 '+selected.size+' 个')
 }else if(mode=='doc_kps'){
  const a=doc(targetId)
  if(canEdit(a)){a.kps=[...selected];save();toast('已更新知识点挂载（'+selected.size+' 个）')}
 }else if(mode=='edit_kps'){
  const cur=getDraft();cur.kps=[...selected];cur.hasUserModified=true;view.data=cur;dirty=true;toast('已绑定 '+selected.size+' 个知识点')
 }
 linkerState=null;closeModal();render(true)
}

function bindKpDocsModal(kpId){openLinker('kp_docs',kpId)}
function bindKpCoursesModal(kpId){openLinker('kp_courses',kpId)}
function bindKpQsModal(kpId){openLinker('kp_questions',kpId)}
function bindKpDrillsModal(kpId){openLinker('kp_drills',kpId)}
function pickDocKpModal(){
 const cur=typeof getDraft==='function'?getDraft():view.data
 if(cur)view.data=cur
 openLinker('edit_kps',null)
}
function manageDocKpModal(docId){openLinker('doc_kps',docId)}

function kpBizChecksHtml(selected=[]){
 const sel=new Set((Array.isArray(selected)?selected:[]).map(x=>String(x).trim()).filter(Boolean))
 return `<div class="row wrap kp-biz-check-row" style="gap:10px">${KP_BIZ_LINES.map(b=>`<label class="cmp-fchk"><input type="checkbox" name="bizLine_${b}" value="${b}" ${sel.has(b)?'checked':''}><span>${esc(b)} · ${esc(KP_BIZ_LINE_LABELS[b]||b)}</span></label>`).join('')}</div>`
}
function kpScopeFieldsHtml(opts={}){
 const selPos=Array.isArray(opts.positions)&&opts.positions.length?opts.positions:['零售顾问']
 const selCars=Array.isArray(opts.cars)&&opts.cars.length?opts.cars:['全车系']
 const curLevel=['redline','core','elective'].includes(opts.level)?opts.level:'core'
 const curStatus=opts.status==='planned'?'planned':'active'
 return `<div class="field"><span>适用岗位（多选）</span>${cascadePickerHtml('kpPosPick',POS_TREE,selPos,'kpPos_','选择适用岗位…','')}</div>
 <div class="field"><span>适用车型（多选）</span>${cascadePickerHtml('kpCarPick',CAR_TREE,selCars,'kpCar_','选择适用车型…','')}</div>
 <div class="twocol">${field('管控等级（红线/核心/选修）',`<select name="level"><option value="redline" ${curLevel==='redline'?'selected':''}>红线强控</option><option value="core" ${curLevel==='core'?'selected':''}>核心能力</option><option value="elective" ${curLevel==='elective'?'selected':''}>进阶选修</option></select>`)}${field('启用状态',`<select name="status"><option value="active" ${curStatus==='active'?'selected':''}>启用（纳入备料完整率）</option><option value="planned" ${curStatus==='planned'?'selected':''}>规划中（暂不计入分母）</option></select>`)}</div>
 ${field('适用范围说明',area('scope',opts.scope||'','说明本知识点覆盖的业务边界与红线要求',2))}`
}
function newKpModal(){
 if(!isHQ()){toast('仅总部运营可新增知识点');return false}
 const domOpts=[...new Set([...(typeof KP_DOMAINS!=='undefined'?KP_DOMAINS:BASE_CATALOG.map(g=>g.name))])]
 openModal('新增知识点',`<form data-f="addKp">${field('知识点名称 *',input('name','','例如：冬季用车续航与热泵保养口径'))}<div class="twocol">${field('所属能力域',select('domain',domOpts,domOpts[0]))}${field('归口部门',select('owner',teams,'产品营销部'))}</div>${field('业务线（可多选）',kpBizChecksHtml(['通']))}${kpScopeFieldsHtml({positions:['零售顾问'],cars:['全车系'],level:'core',status:'active',scope:''})}${field('达标分数线',input('passScore',String(db.cfg?.passScore||80),'','number'))}${field('高频易错细项（每行一条，用于入店辅导精准定位，选填）',area('subPoints','','例如：\n一代/新一代配置混淆\n20寸轮毂续航衰减口径\n冬季低温续航异议应对',4))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">创建知识点</button></div></form>`,true)
}
function addKp(f){
 if(!isHQ()){toast('仅总部运营可新增知识点');return false}
 if(!f.name.trim()){toast('请填写知识点名称');return false}
 if(Array.isArray(f.positions)&&!f.positions.length){toast('请至少选择 1 个适用岗位');return false}
 const subPoints=String(f.subPoints||'').split('\n').map(s=>s.trim()).filter(Boolean)
 const bizLines=kpBizLinesFromForm(f)
 const finalBizLines=bizLines.length?bizLines:['通']
 const positions=Array.isArray(f.positions)&&f.positions.length?f.positions:['零售顾问']
 const cars=Array.isArray(f.cars)&&f.cars.length?f.cars:['全车系']
 const id=nextSeqId(db.kps,'KP-X')
 db.kps.push({id,status:f.status==='planned'?'planned':'active',name:f.name.trim(),domain:f.domain,bizLine:finalBizLines.join('/'),bizLines:finalBizLines,scope:String(f.scope||'').trim(),cars,positions,storeTypes:['experience','integrated'],channelScope:'all',owner:f.owner,passScore:+f.passScore||80,level:['redline','core','elective'].includes(f.level)?f.level:'core',prepPriority:'',subPoints})
 save();closeModal();nav('kp',{kpId:id},true);toast('已创建知识点 '+id)
 return true
}
function editKpModal(kpId,focusSub=false){
 if(!isOwner())return toast('当前身份不能维护知识点')
 const kp=(db.kps||[]).find(k=>k.id===kpId)
 if(!kp)return
 const domOpts=[...new Set([...(typeof KP_DOMAINS!=='undefined'?KP_DOMAINS:BASE_CATALOG.map(g=>g.name)),kp.domain].filter(Boolean))]
 openModal('编辑知识点 · '+kp.id,`<form data-f="saveEditKp"><input type="hidden" name="id" value="${esc(kp.id)}">${field('知识点名称 *',input('name',kp.name,''))}<div class="twocol">${field('所属能力域',select('domain',domOpts,kp.domain||domOpts[0]))}${field('归口部门',select('owner',teams,kp.owner||'产品营销部'))}</div>${field('业务线（可多选）',kpBizChecksHtml(kpBizLinesOf(kp)))}${kpScopeFieldsHtml({positions:kp.positions,cars:kp.cars,level:kp.level,status:kp.status,scope:kp.scope})}${field('达标分数线',input('passScore',String(kp.passScore||80),'','number'))}${field('高频易错细项（每行一条，仅用于入店辅导定位与复盘聚合；知识/考题/课程仍挂载在主知识点下）',area('subPoints',(kp.subPoints||[]).join('\n'),'每行一条易错细项，例如：\n一代/新一代配置混淆\n20寸轮毂续航衰减口径',4))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">保存知识点修改</button></div></form>`,true)
 if(focusSub){
  const ta=$('form[data-f="saveEditKp"] textarea[name="subPoints"]')
  if(ta){ta.focus();ta.setSelectionRange(ta.value.length,ta.value.length)}
 }
}
function saveEditKp(f){
 if(!isOwner()){toast('当前身份不能维护知识点');return false}
 const kp=(db.kps||[]).find(k=>k.id===f.id)
 if(!kp)return false
 if(!f.name.trim())return toast('请填写知识点名称')
 if(Array.isArray(f.positions)&&!f.positions.length)return toast('请至少选择 1 个适用岗位')
 kp.name=f.name.trim()
 kp.domain=f.domain||kp.domain
 kp.owner=f.owner||kp.owner
 const hasBizFields=Object.keys(f||{}).some(k=>k.startsWith('bizLine_'))
 const pickedBiz=kpBizLinesFromForm(f)
 if(hasBizFields){
  const finalBiz=pickedBiz.length?pickedBiz:kpBizLinesOf(kp)
  kp.bizLines=finalBiz
  kp.bizLine=finalBiz.join('/')
 }
 if(f.status==='active'||f.status==='planned')kp.status=f.status
 if(['redline','core','elective'].includes(f.level))kp.level=f.level
 if(f.scope!==undefined)kp.scope=String(f.scope||'').trim()
 if(Array.isArray(f.positions))kp.positions=[...f.positions]
 if(Array.isArray(f.cars))kp.cars=f.cars.length?f.cars:['全车系']
 kp.passScore=+f.passScore||kp.passScore||80
 kp.subPoints=String(f.subPoints||'').split('\n').map(s=>s.trim()).filter(Boolean)
 save();closeModal();render(true);toast('已更新知识点 '+kp.id)
 return true
}

function diagAnsSubsets(){
 const out=[]
 const letters=['A','B','C','D']
 for(let mask=1;mask<(1<<letters.length);mask++){
  const arr=[]
  letters.forEach((l,i)=>{if(mask&(1<<i))arr.push(l)})
  out.push(arr.join('、'))
 }
 return out
}
function diagAnsSelectOptions(type,curVal){
 const vals=type==='multi'?diagAnsSubsets():(type==='bool'?['A','B']:['A','B','C','D'])
 const all=curVal&&!vals.includes(curVal)?[curVal,...vals]:vals
 return all.map(v=>`<option value="${esc(v)}" ${v===curVal?'selected':''}>${esc(v)}</option>`).join('')
}
function diagAnsChecksHtml(type,ansIndices){
 const sel=new Set(Array.isArray(ansIndices)?ansIndices:[+ansIndices||0])
 const labels=['A','B','C','D']
 return labels.map((l,i)=>`<label class="chkchip diag-ans-chk-item" data-dq-ans-row="${i}" ${type==='bool'&&i>=2?'hidden':''}><input type="${type==='multi'?'checkbox':'radio'}" name="diagAnsPick" value="${i}" data-diag-ans-chk ${sel.has(i)?'checked':''}><span>${l} · <small class="muted" data-dq-opt-text="${i}"></small></span></label>`).join('')
}
function refreshDiagOptTextLabels(formEl){
 const root=formEl||$('form[data-f="addDiagQ"]')
 if(!root)return
 for(let i=0;i<4;i++){
  const inp=root.querySelector(`input[name="o${i}"]`)
  root.querySelectorAll(`[data-dq-opt-text="${i}"]`).forEach(el=>{el.textContent=inp?.value||''})
 }
}
function newDiagQModal(kpId,qid=''){
 const docs=live().filter(a=>typeof canReviewOrEdit==='function'?canReviewOrEdit(a):canEdit(a)),existing=qid?db.diagQuestions.find(x=>x.id==qid):null
 if(!docs.length||qid&&!docs.some(x=>x.id===existing?.kb))return toast('请先核对维护权限和依据状态')
 const curType=existing?qTypeOf(existing):'single'
 const ansArr=existing?qAnsArray(existing).map(Number):[0]
 const ansLbl=curType==='multi'?ansArr.map(i=>'ABCDEF'[i]).filter(Boolean).join('、'):'ABCDEF'[ansArr[0]]||'A'
 const oVals=curType==='bool'?[existing?.opts?.[0]||'正确',existing?.opts?.[1]||'错误',existing?.opts?.[2]||'',existing?.opts?.[3]||'']:[0,1,2,3].map(i=>existing?.opts?.[i]||'')
 const typeLabel=curType==='multi'?'多选题':curType==='bool'?'判断题':'单选题'
 openModal(existing?'编辑考题 · '+existing.id:'新增考题 · '+kpId,`<form data-f="addDiagQ" class="diag-q-form">
 <input type="hidden" name="kp" value="${esc(kpId||existing?.kp||db.kps[0]?.id)}"><input type="hidden" name="qid" value="${esc(qid)}">
 <div class="twocol">${field('关联依据知识',`<input type="search" class="sel-filter-inp" data-k="kbSelectFilter" placeholder="搜索知识编号 / 标题 / 车型…" autocomplete="off" aria-label="筛选依据知识"><select name="kb">${docs.map(d=>`<option data-version="${esc(d.v)}" data-q="${esc(norm('KB-'+d.id+' '+d.title+' '+(d.cars||[d.m]).join(' ')))}" value="${d.id}" ${(existing?.kb||docs[0]?.id)==d.id?'selected':''}>KB-${d.id} v${esc(d.v)} · ${esc(d.title)}</option>`).join('')}</select>`)}${field('题型',`<select name="qType" data-k="diagQType" aria-label="题型"><option value="single" ${curType==='single'?'selected':''}>单选</option><option value="multi" ${curType==='multi'?'selected':''}>多选</option><option value="bool" ${curType==='bool'?'selected':''}>判断</option></select><small class="muted">当前题型：${typeLabel}</small>`)}</div>
 ${field('场景题干 *',area('q',existing?.q||'','例如：客户询问 20 寸轮毂续航时应如何回应？',2))}
 <div class="diag-opt-grid">
  ${[0,1,2,3].map(i=>`<div data-dq-opt-row="${i}" ${curType==='bool'&&i>=2?'hidden':''}>${field(i<2?`选项 ${'ABCD'[i]} *`:`选项 ${'ABCD'[i]}（选填）`,`<input type="text" name="o${i}" value="${esc(oVals[i])}" data-dq-opt-input="${i}" ${curType==='bool'&&i>=2?'disabled':''}>`)}</div>`).join('')}
 </div>
 <div class="field diag-ans-field"><span>正确选项（${curType==='multi'?'勾选所有正确项，至少 1 项':curType==='bool'?'选择「正确」或「错误」':'选择 1 个正确项'}）</span>
  <div id="diagAnsCheckGroup" class="row wrap diag-ans-checks">${diagAnsChecksHtml(curType,ansArr)}</div>
  <div class="diag-ans-select-row" style="margin-top:8px;display:flex;align-items:center;gap:8px;flex-wrap:wrap"><small class="muted">同步答案标签：</small><select name="ans" id="diagAnsSelect" aria-label="正确选项标签" style="width:auto;min-width:110px">${diagAnsSelectOptions(curType,ansLbl)}</select><small class="muted">上方勾选与下拉自动双向同步</small></div>
 </div>
 ${field('解析与依据 *',area('why',existing?.why||'','说明为什么选该项',2))}
 <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">${existing?'保存修改':'保存并挂入知识点'}</button></div>
</form>`,true)
 setTimeout(()=>refreshDiagOptTextLabels(),0)
}
function updateDiagQTypeUI(typeRaw,prevTypeRaw){
 const type=typeRaw==='multi'?'multi':typeRaw==='bool'?'bool':'single'
 const form=$('form[data-f="addDiagQ"]');if(!form)return
 for(let i=0;i<4;i++){
  const row=form.querySelector(`[data-dq-opt-row="${i}"]`)
  const inp=form.querySelector(`[data-dq-opt-input="${i}"]`)
  if(!row||!inp)continue
  const hide=type==='bool'&&i>=2
  row.hidden=hide;inp.disabled=hide
  if(type==='bool'){
   if(i===0&&(prevTypeRaw!=='bool'||!inp.value))inp.value='正确'
   if(i===1&&(prevTypeRaw!=='bool'||!inp.value))inp.value='错误'
  }
 }
 const curChecked=[...form.querySelectorAll('[data-diag-ans-chk]:checked')].map(x=>+x.value)
 let nextAns
 if(type==='bool')nextAns=[0]
 else if(type==='multi')nextAns=curChecked.length?curChecked:[0,2]
 else nextAns=[curChecked[0]??0]
 const grp=$('#diagAnsCheckGroup');if(grp)grp.innerHTML=diagAnsChecksHtml(type,nextAns)
 const lbl=type==='multi'?nextAns.map(i=>'ABCDEF'[i]).join('、'):'ABCDEF'[nextAns[0]]
 const sel=form.querySelector('select[name="ans"]')
 if(sel)sel.innerHTML=diagAnsSelectOptions(type,lbl)
 refreshDiagOptTextLabels(form)
}
function syncDiagAnsFromChecks(formEl){
 const form=formEl||$('form[data-f="addDiagQ"]');if(!form)return
 const type=form.querySelector('[name="qType"]')?.value||'single'
 let idx=[...form.querySelectorAll('[data-diag-ans-chk]:checked')].map(x=>+x.value).sort((a,b)=>a-b)
 if(type!=='multi')idx=idx.slice(0,1)
 const lbl=type==='multi'?idx.map(i=>'ABCDEF'[i]).join('、'):'ABCDEF'[idx[0]]||'A'
 const sel=form.querySelector('select[name="ans"]')
 if(sel){sel.innerHTML=diagAnsSelectOptions(type,lbl);sel.value=lbl}
}
function syncDiagAnsFromSelect(selEl){
 const form=selEl.closest('form');if(!form)return
 const type=form.querySelector('[name="qType"]')?.value||'single'
 const parts=String(selEl.value||'A').split('、').map(s=>'ABCDEF'.indexOf(s.trim())).filter(i=>i>=0)
 const arr=parts.length?parts:[0]
 form.querySelectorAll('[data-diag-ans-chk]').forEach(chk=>{chk.checked=type==='multi'?arr.includes(+chk.value):+chk.value===arr[0]})
}
function addDiagQ(f,formEl){
 if(!reviewedSource(f.kb))return toast("请核对知识依据和维护权限")
 const qType=f.qType==='multi'?'multi':f.qType==='bool'?'bool':'single'
 let opts
 if(qType==='bool')opts=[(f.o0||'正确').trim()||'正确',(f.o1||'错误').trim()||'错误']
 else{
  opts=[f.o0,f.o1,f.o2,f.o3].map(s=>(s||'').trim())
  while(opts.length>(qType==='single'?3:2)&&!opts[opts.length-1])opts.pop()
  if(qType==='single'&&(!opts[0]||!opts[1]||!opts[2]))return toast('单选题请填写完整题干和前 3 个选项')
  if(qType==='multi'&&opts.length<2)return toast('多选题请至少填写 2 个选项')
 }
 if(!f.q.trim()||!opts[0]||!opts[1])return toast('请填写完整题干和选项')
 let ans
 if(qType==='bool'){
  const chkEl=formEl?formEl.querySelector('[data-diag-ans-chk]:checked'):null
  const chkIdx=chkEl?+chkEl.value:NaN
  if(Number.isInteger(chkIdx)&&chkIdx>=0)ans=chkIdx===1?1:0
  else ans=String(f.ans)==='B'?1:0
 }else if(qType==='multi'){
  const fromChk=formEl?[...formEl.querySelectorAll('[data-diag-ans-chk]:checked')].map(el=>+el.value):[]
  const raw=String(f.ans??'A、C').trim()
  const fromStr=raw.includes('、')?raw.split('、').map(s=>'ABCDEF'.indexOf(s.trim())).filter(i=>i>=0&&i<opts.length):[(Math.max(0,'ABCDEF'.indexOf(raw)))]
  const arr=(fromChk.length?fromChk:fromStr).filter(i=>i<opts.length)
  ans=[...new Set(arr.length?arr:[0])].sort((a,b)=>a-b)
 }else{
  const chkEl=formEl?formEl.querySelector('[data-diag-ans-chk]:checked'):null
  const fromChk=chkEl?+chkEl.value:NaN
  const raw=String(f.ans??'A').trim()
  ans=Number.isInteger(fromChk)&&fromChk>=0?fromChk:Math.max(0,'ABCDEF'.indexOf(raw.split('、')[0]))
  if(ans>=opts.length)ans=0
 }
 if(f.qid){
  const q=db.diagQuestions.find(x=>x.id==f.qid)
  if(!q||!(typeof canReviewOrEdit==='function'?canReviewOrEdit(doc(q.kb)):canEdit(doc(q.kb))))return toast('原题来源不可维护')
  if(q){
   q.version=(q.version||1)+1;q.reviewedBy=whoAmI();q.reviewedAt=today();q.kb=+f.kb;q.v=doc(f.kb).v;q.q=f.q.trim();q.opts=opts;q.ans=ans
   if(qType==='multi')q.qType='multi';else if(qType==='bool')q.qType='bool';else delete q.qType
   q.why=f.why.trim()||'请对照原文依据'
   if(typeof syncDocReviewTaskDone==='function')syncDocReviewTaskDone(q.kb,'review_question',q.id,`已复核诊断题 ${q.id} 并同步至 KB-${q.kb} v${q.v}`)
  }
  save();closeModal();render(true);toast('已保存考题修改');return
 }
 const rec={id:nextSeqId(db.diagQuestions,'DQ-'),kp:f.kp,kps:[f.kp],kb:+f.kb,v:doc(f.kb).v,q:f.q.trim(),opts,ans,why:f.why.trim()||'请对照原文依据'}
 if(qType!=='single')rec.qType=qType
 db.diagQuestions.push(rec)
 save();closeModal();render(true);toast('已新增考题并挂载至 '+f.kp)
}

function newDrillModal(kpId='',drillId='',autoAiDraft=null){
 const docs=live().filter(a=>typeof canReviewOrEdit==='function'?canReviewOrEdit(a):canEdit(a)),existing=drillId?drillById(drillId):null
 if(!docs.length||drillId&&!docs.some(x=>x.id===existing?.k))return toast('请先核对维护权限和依据状态')
 const targetKp=kpId||existing?.kps?.[0]||view.kpId||db.kps[0]?.id||''
 const returnTo={p:view.p==='kp'?'kp':(view.p||'kp'),kpTab:view.kpTab||'drill',kpView:view.kpView==='drillEdit'?'':(view.kpView||''),kpId:view.kpId||targetKp}
 closeModal()
 nav('kp',{kpView:'drillEdit',kpId:targetKp,drillEditor:{kpId:targetKp,drillId:drillId||'',autoAiDraft:autoAiDraft||null,returnTo}})
}
function drillEditorPage(){
 const ed=view.drillEditor||{}
 const kpId=ed.kpId||view.kpId||db.kps[0]?.id||''
 const drillId=ed.drillId||''
 const docs=live().filter(a=>typeof canReviewOrEdit==='function'?canReviewOrEdit(a):canEdit(a)),existing=drillId?drillById(drillId):null
 if(!docs.length||drillId&&!docs.some(x=>x.id===existing?.k)){
  return pageHead('情景演练编辑','当前没有可维护的依据知识，请先返回核对权限与状态。',btn('drillEditorBack','返回','arrow-left','outline slim'))
 }
 const dft=ed.autoAiDraft||null
 const t1=dft?[[dft.t1q],parseMustPts(dft.t1p),dft.t1s]:(existing?.turns?.[0]||['',[['','']],''])
 const t1q=dft?dft.t1q:t1[0],t1pText=dft?dft.t1p:((t1[1]||[]).map(([n,k])=>n+'='+k).join('\n')),t1s=dft?dft.t1s:t1[2]
 const t2=existing?.turns?.[1]||['',[['','']],'']
 const t2q=dft?dft.t2q:t2[0],t2pText=dft?dft.t2p:((t2[1]||[]).map(([n,k])=>n+'='+k).join('\n')),t2s=dft?dft.t2s:t2[2]
 const selKb=dft?.kb||existing?.k||docs[0]?.id
 const aiBar=isOwner()?`<div class="ai-drill-bar"><div class="ai-demo-banner" style="margin:0 0 8px">${ic('sparkles',14)}<span>${esc(typeof AI_DEMO_NOTICE!=='undefined'?AI_DEMO_NOTICE:'演示版智能生成草稿，须人工核对后上架')}</span></div><div class="between wrap" style="gap:8px"><small class="muted">选定「依据知识」后一键生成客户画像、2 轮追问、必说点与示范口语（默认待上架）</small>${btn('aiGenDrillScript','AI 生成演练脚本','sparkles','outline slim',kpId)}</div></div>`:''
 return pageHead(existing?'编辑情景演练 · '+existing.id:'新建情景演练',
  `关联知识点：${esc(kpId||'未指定')} · 独立整页工作台编辑，保存后默认待上架，需人工核对后发布给一线。`,
  row(btn('drillEditorBack','返回','arrow-left','outline slim'))
 )+`<form data-f="saveDrill" id="drillEditorForm" class="drill-editor-form">
  <input type="hidden" name="id" value="${esc(drillId)}">
  <input type="hidden" name="kp" value="${esc(kpId)}">
  <div class="drill-editor-grid">
   <div class="drill-editor-col">
    <section class="panel">
     <h3 style="margin:0 0 8px">基础信息与依据知识</h3>
     ${field('演练标题 *',input('title',dft?.title||existing?.title||'','例如：冬季续航打折异议应对'))}
     <div class="twocol">
      ${field('场景标签',select('label',['展厅销售','交付现场','服务咨询','试驾安全','商政政策'],dft?.label||existing?.label||'展厅销售'))}
      ${field('客户画像 *',input('role',dft?.role||existing?.role||'','例如：北方首购 · 关注冬季通勤'))}
     </div>
     ${field('依据知识',`<input type="search" class="sel-filter-inp" data-k="kbSelectFilter" placeholder="搜索知识编号 / 标题 / 车型…" autocomplete="off" aria-label="筛选依据知识"><select name="kb">${docs.map(d=>`<option data-version="${esc(d.v)}" data-q="${esc(norm('KB-'+d.id+' '+d.title+' '+(d.cars||[d.m]).join(' ')))}" value="${d.id}" ${selKb==d.id?'selected':''}>KB-${d.id} v${esc(d.v)} · ${esc(d.title)}</option>`).join('')}</select>`)}
    </section>
    <section class="panel">
     <h3 style="margin:0 0 8px">禁说红线词与 AI 草稿</h3>
     ${field('禁说红线词（逗号分隔，人工核对）',input('forbidden',dft?.forbidden?dft.forbidden.join('、'):(existing?.forbidden?existing.forbidden.join('、'):''),'例如：自动驾驶、绝对保证、口头承诺'))}
     ${aiBar}
     <div class="drill-editor-actions">
      ${btn('drillEditorBack','取消返回','','outline')}
      <button type="submit" class="primary">${existing?'保存演练':'创建并挂入知识点（默认待上架）'}</button>
     </div>
    </section>
   </div>
   <div class="drill-editor-col">
    <section class="panel">
     <h3 style="margin:0 0 4px">回合 1 · 首次异议 / 提问</h3>
     ${field('客户原话 *',area('t1q',t1q,'客户提出的问题或异议',2))}
     ${field('必说点（每行：点名=关键词1,关键词2）*',area('t1p',t1pText,'先问通勤环境=通勤,里程,地库,充电',3))}
     ${field('示范口语 *',area('t1s',t1s,'推荐的规范口语答复',3))}
    </section>
    <section class="panel">
     <h3 style="margin:0 0 4px">回合 2 · 深度追问（选填）</h3>
     <small class="muted">留空则为单回合演练。</small>
     ${field('客户追问',area('t2q',t2q,'客户的进一步追问',2))}
     ${field('必说点（每行：点名=关键词1,关键词2）',area('t2p',t2pText,'不承诺固定折扣=不能,无法,受影响,工况',3))}
     ${field('示范口语',area('t2s',t2s,'推荐的收口答复',3))}
    </section>
   </div>
  </div>
 </form>`
}
function parseMustPts(text){
 return String(text||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const [n,...r]=l.split(/[=＝:：]/);return [n.trim(),(r.join('=')||n).trim()]})
}
function saveDrill(f){
 if(!reviewedSource(f.kb))return toast("请核对知识依据和维护权限")
 if(!f.title.trim()||!f.t1q.trim())return toast('请填写演练标题与第 1 轮客户原话')
 const turns=[[f.t1q.trim(),parseMustPts(f.t1p).length?parseMustPts(f.t1p):[['核对前提','核对,确认,前提']],f.t1s.trim()||'请对照依据原文回应。']]
 if(f.t2q.trim())turns.push([f.t2q.trim(),parseMustPts(f.t2p).length?parseMustPts(f.t2p):[['给出下一步','预约,核实,跟进']],f.t2s.trim()||'请按规范跟进处理。'])
 const forbidden=String(f.forbidden||'').split(/[,，、;；]/).map(s=>s.trim()).filter(Boolean)
 const ret=view.drillEditor?.returnTo
 db.drills||=[]
 if(f.id){
  const d=drillById(f.id)
  if(!d||!(typeof canReviewOrEdit==='function'?canReviewOrEdit(doc(d.k)):canEdit(doc(d.k))))return toast('原演练来源不可维护')
  if(d){
   d.reviewedBy=whoAmI();d.reviewedAt=today();d.title=f.title.trim();d.label=f.label;d.role=f.role.trim()||'门店客户';d.k=+f.kb;d.v=doc(f.kb).v;d.published=d.featured=false;d.turns=turns
   if(forbidden.length)d.forbidden=forbidden
   if(typeof syncDocReviewTaskDone==='function')syncDocReviewTaskDone(d.k,'review_drill',d.id,`已复核情景演练 ${d.id} 并同步至 KB-${d.k} v${d.v}`)
  }
  save();closeModal()
  if(ret&&view.kpView==='drillEdit')nav(ret.p||'kp',{kpTab:ret.kpTab||'drill',kpView:ret.kpView||'',kpId:ret.kpId||f.kp,drillEditor:null},true)
  else render(true)
  toast('已更新情景演练');return
 }
 const id='DR-'+String(db.drills.length+1).padStart(2,'0')
 db.drills.unshift({id,k:+f.kb,v:doc(f.kb).v,kps:f.kp?[f.kp]:[],icon:'messages-square',label:f.label,title:f.title.trim(),role:f.role.trim()||'门店客户',published:false,featured:false,turns,...(forbidden.length?{forbidden}:{})})
 save();closeModal()
 if(ret&&view.kpView==='drillEdit')nav(ret.p||'kp',{kpTab:ret.kpTab||'drill',kpView:ret.kpView||'',kpId:ret.kpId||f.kp,drillEditor:null},true)
 else render(true)
 toast('已创建情景演练 '+id+'（可前往上架发布）')
}

/* ---------- 2. 学习项目全流程（全部项目 / 报名审批与分班 / 补训核销 / 培训日历） ---------- */
function calWeeks(){
 const base='2026-12-08',out=[]
 for(let i=0;i<6;i++){const d=new Date(Date.parse(base)+i*7*864e5);out.push(d.toISOString().slice(0,10))}
 return out
}
function flowLabel(p){
 if(p.status=='已结项')return '已结项'
 if(p.status=='未生效')return '未生效'
 if(p.status=='待结项')return '评估中'
 if(p.due&&p.due<today())return '已截止'
 if(p.goal&&(p.goal.dir==='低'?p.goal.current<=p.goal.target:p.goal.current>=p.goal.target))return '观察期'
 return '已生效'
}
function flowCls(p){
 const f=flowLabel(p)
 return f=='已结项'?'teal':f=='观察期'?'blue':f=='评估中'?'purple':f=='未生效'?'gray':f=='已截止'?'red':'orange'
}
function projectStatusKey(p){
 if(p.status==='已结项')return '已结项'
 if(p.status==='未生效'||(p.start&&p.start>today()))return '未生效'
 if(p.due&&p.due<today())return '已截止'
 return '进行中'
}
function projectGoalOf(p){return p?.goal||{name:'业务指标达标率',unit:'%',base:0,target:0,current:0,dir:'高'}}
function projectTrendOf(p){
 const g=projectGoalOf(p)
 return p?.trend||{before:[g.base,g.base,g.base,g.base],after:[g.current],control:[g.base,g.base,g.base,g.base]}
}
function validEnrollmentCount(p){return db.enrollments.filter(e=>e.projId===p.id&&e.status!=='已取消').length}
function projectEffectMetrics(p){
 const es=db.enrollments.filter(e=>e.projId===p.id&&e.status!=='已取消')
 const approved=es.filter(e=>e.status==='已通过'||e.grad)
 const assigned=approved.filter(e=>e.cls)
 const signed=approved.filter(e=>e.signed)
 const grads=approved.filter(e=>e.grad)
 const totalAttempts=db.attemptLog.filter(a=>a.projId===p.id)
 const passAttempts=totalAttempts.filter(a=>a.passed)
 const paper=(p.paperQIds||[]).map(id=>db.diagQuestions.find(q=>q.id===id)).filter(Boolean)
 const validPaper=paper.filter(q=>assetCurrent(q)&&q.reviewStatus!=='pending')
 const validDocs=(p.learnDocIds||[]).filter(id=>valid(doc(id))&&effective(doc(id))&&!doc(id).recalled)
 const pct=(a,b)=>b?Math.round(100*a/b)+'%':'—'
 return {total:es.length,approved:approved.length,assigned:assigned.length,signed:signed.length,grads:grads.length,
  approvalRate:pct(approved.length,es.length),assignRate:pct(assigned.length,approved.length),signRate:pct(signed.length,approved.length),gradRate:pct(grads.length,approved.length),
  examAttempts:totalAttempts.length,examPassRate:pct(passAttempts.length,totalAttempts.length),validPaper:validPaper.length,paperTotal:paper.length,validDocs:validDocs.length,docTotal:(p.learnDocIds||[]).length}
}
function projectReviewStale(p){
 const docs=(p.learnDocIds||[]).map(doc).filter(Boolean)
 const qs=(p.paperQIds||[]).map(id=>db.diagQuestions.find(q=>q.id===id)).filter(Boolean)
 const kpOverlap=(db.docs||[]).some(a=>a.trainReviewPending&&(a.kps||[]).some(k=>(p.kps||[]).includes(k)))
 return !!p.reviewPending||docs.some(a=>a.trainReviewPending||!effective(a)||a.recalled||!valid(a))||qs.some(q=>!assetCurrent(q))||kpOverlap
}

/* ---------- 线下班次结构：概览条 / 管理班次 / 批量分班 ---------- */
function classOverviewBarHtml(p,opt={}){
 if(!p||!p.hasOffline)return ''
 const canManage=typeof canManageProjectClasses==='function'&&canManageProjectClasses(p)
 const classes=Array.isArray(p.classes)?p.classes:[]
 const stats=classes.map(cls=>{
  const cnt=classAssignedCount(p,cls),cap=classCapOf(p,cls),full=cap>0&&cnt>=cap
  return {cls,cnt,cap,full}
 })
 const fullCnt=stats.filter(x=>x.full).length
 const totalAssigned=stats.reduce((s,x)=>s+x.cnt,0)
 const totalCap=stats.some(x=>!x.cap)?0:stats.reduce((s,x)=>s+x.cap,0)
 const autoCollapse=classes.length>4&&!opt.hideOpen&&!view.clsOvExpanded
 const ovQ=norm(view.clsOvQ||''),ovFull=!!view.clsOvFullOnly
 const visible=stats.filter(x=>(!ovQ||norm(x.cls).includes(ovQ))&&(!ovFull||x.full))
 const items=visible.map(({cls,cnt,cap,full})=>`<span class="cls-ov-item ${full?'is-full':''}">${tag(cls,'blue')}<em>${cap?`已分 ${cnt}/${cap} 人`:`已分 ${cnt} 人（不限）`}</em>${full?tag('已满','red'):''}</span>`)
 const emptyText=p.classPub?'当前 0 班次，请先新建班次':'0 班次待建班 · 先收报名，管理端审批后按实际人数新建班次并分班'
 const canOpen=isHQ()&&!p.classPub&&!opt.hideOpen&&p.status!=='已结项'
 const canManageBtn=canManage&&!opt.hideManage
 const toggleBtn=classes.length>4&&!opt.hideOpen?btn('clsOvToggle',autoCollapse?`展开全部 ${classes.length} 个班次`:'收起班次','','outline slim',p.id):''
 // F6：弹窗内（hideOpen）由 clsMgrQ 承担筛选，避免渲染无效的 clsOvQ 死控件抢焦点
 const filterRow=!opt.hideOpen&&!autoCollapse&&classes.length>4?`<div class="row wrap cls-ov-filter" style="gap:6px;margin-top:6px"><input type="search" data-k="clsOvQ" value="${esc(view.clsOvQ||'')}" placeholder="搜班次名/地区…" style="max-width:190px;padding:4px 8px;font-size:12px"><label class="chkchip"><input type="checkbox" data-k="clsOvFullOnly" ${ovFull?'checked':''}>仅看已满 (${fullCnt})</label></div>`:''
 return `<div class="cls-overview" data-cls-overview="${esc(p.id)}">
  <div class="cls-overview-hd"><b>班次与容量概览</b>${classes.length?tag(`共 ${classes.length} 班 · 已满 ${fullCnt} 班 · ${totalCap?`${totalAssigned}/${totalCap}`:`已分 ${totalAssigned}`}`,fullCnt?'orange':'gray'):''}${p.classPub?tag('班次已开放','teal'):tag('待开班','orange')}${!isHQ()&&!p.classPub?'<small class="muted">待总部开放班次与签到</small>':''}${opt.hideName?'':`<small class="muted">${esc(p.name)}</small>`}<span class="cls-overview-acts">${toggleBtn}${canOpen?btn('openProjClasses',classes.length?'一键开班通知':'先建班再开班','calendar-check',classes.length?'primary slim':'light slim',p.id):''}${canManageBtn?btn('manageClassesModal','管理班次','settings-2','outline slim',p.id):''}</span></div>
  ${filterRow}
  ${autoCollapse?'':`<div class="cls-overview-list">${classes.length?(items.join('')||'<span class="muted cls-ov-empty">当前筛选无匹配班次</span>'):`<span class="muted cls-ov-empty">${esc(emptyText)}</span>`}</div>`}
 </div>`
}
function syncProjectClassMeta(p){
 if(!p)return
 p.classCaps=normalizeClassCaps(p.classes||[],p.classCaps||{})
 if(p.nodeConfig&&typeof p.nodeConfig==='object'){
  p.nodeConfig.classCaps=structuredClone(p.classCaps)
  if(!p.nodeConfig.classPlanMode)p.nodeConfig.classPlanMode=(p.classes||[]).length?'preset':'after_signup'
  for(const m of (p.nodeConfig.modules||[])){
   for(const n of (m.nodes||[])){
    if(n.k!=='signup'||n.rel!=='线下班次培训')continue
    n.classCaps=structuredClone(p.classCaps)
    n.classesText=(p.classes||[]).join('\n')
   }
  }
 }
}
function manageClassesModal(projId){
 const prevModalScroll=modal&&$('.modal-body')?$('.modal-body').scrollTop:0
 const p=db.projects.find(x=>x.id===projId)
 if(!p)return toast('未找到学习项目')
 if(!canManageProjectClasses(p))return toast('仅总部运营或本大区区域培训老师可管理项目班次结构')
 if(!p.hasOffline)return toast('该项目未配置线下班次')
 const classes=Array.isArray(p.classes)?p.classes:[]
 const mgrQ=norm(view.clsMgrQ||''),mgrFull=!!view.clsMgrFullOnly
 const filteredClasses=classes.filter(cls=>{
  if(mgrQ&&!norm(cls).includes(mgrQ))return false
  if(mgrFull){const cap=classCapOf(p,cls),cnt=classAssignedCount(p,cls);if(!(cap>0&&cnt>=cap))return false}
  return true
 })
 const showMgrPager=filteredClasses.length>10
 const rows=filteredClasses.map(cls=>{
  const cnt=classAssignedCount(p,cls),cap=classCapOf(p,cls),full=cap>0&&cnt>=cap
  return `<div class="cls-row" data-cls-row="${esc(cls)}">
   <div class="cls-row-hd"><b>${esc(cls)}</b><span class="muted">${cap?`已分 ${cnt} / 上限 ${cap} 人`:`已分 ${cnt} 人（不限）`}</span>${full?tag('已满','red'):''}${cnt?tag(cnt+' 人已分','blue'):tag('空班','gray')}</div>
   <div class="cls-row-forms">
    <form class="cls-inline-form cls-single-row-form" data-f="classRowSave" style="flex:1"><input type="hidden" name="pid" value="${esc(p.id)}"><input type="hidden" name="oldName" value="${esc(cls)}"><label class="field"><span>班次名称</span><input name="name" value="${esc(cls)}" required maxlength="40"></label><label class="field"><span>单班容量（留空/0 不限）</span><input name="cap" type="number" min="0" step="1" value="${cap||''}" placeholder="不限"></label><button type="submit" class="primary slim">保存</button></form>
    <div class="cls-row-del">${btn('classDel','删除空班','trash-2','outline slim',p.id+'|'+cls)}</div>
   </div>
  </div>`
 }).join('')
 const mgrFilterBar=classes.length>2?`<div class="row wrap" style="gap:8px;margin-bottom:6px"><input type="search" data-k="clsMgrQ" data-cls-pid="${esc(p.id)}" value="${esc(view.clsMgrQ||'')}" placeholder="搜索班次名称或省市…" style="flex:1;min-width:160px;padding:6px 10px;font-size:12.5px"><label class="chkchip"><input type="checkbox" data-k="clsMgrFullOnly" data-cls-pid="${esc(p.id)}" ${mgrFull?'checked':''}>仅看已满</label><small class="muted">${filteredClasses.length}/${classes.length} 班</small></div>`:''
 openModal('管理班次 · '+p.name,`<div class="cls-manage">
  ${classOverviewBarHtml(p,{hideManage:true,hideOpen:true,hideName:true})}
  ${mgrFilterBar}
  <p class="muted" style="margin:0;font-size:12px;line-height:1.55">班次改名会自动同步迁移已分班学员与单班容量；仅无未取消报名记录的空班可删除；单班上限留空或 0 表示不限。</p>
  <div class="cls-manage-list">${rows||`<p class="muted cls-ov-empty" style="margin:0;padding:10px 2px">${classes.length?'当前搜索无匹配班次':'当前 0 班次，请在下方新建第一个线下班次'}</p>`}</div>
  ${showMgrPager?`<small class="muted">共 ${filteredClasses.length} 班，建议使用上方搜索框快速定位。</small>`:''}
  <form class="cls-add-form" data-f="classAdd">
   <input type="hidden" name="pid" value="${esc(p.id)}">
   <div class="cls-add-grid">
    <label class="field"><span>新建班次名称 *</span><input name="name" required maxlength="40" placeholder="例如：华东 2 班（上海）"></label>
    <label class="field"><span>单班容量（选填，留空/0 不限）</span><input name="cap" type="number" min="0" step="1" placeholder="不限"></label>
    <button class="primary">新建班次</button>
   </div>
  </form>
 </div>`)
 if(prevModalScroll>0&&$('.modal-body'))$('.modal-body').scrollTop=prevModalScroll
}
function parseClassCap(raw){
 const s=String(raw??'').trim()
 if(!s||s==='0')return {ok:true,cap:0}
 if(!/^\d+$/.test(s))return {ok:false,cap:0}
 const n=+s
 return Number.isFinite(n)&&n>0?{ok:true,cap:n}:{ok:false,cap:0}
}
function addProjectClass(f){
 const p=db.projects.find(x=>x.id===f.pid)
 if(!p)return toast('未找到学习项目')
 if(!canManageProjectClasses(p))return toast('当前角色无权新建项目班次')
 const name=String(f.name??f.className??'').trim()
 if(!name)return toast('请填写班次名称')
 if((p.classes||[]).includes(name))return toast(`班次「${name}」已存在，请勿重复创建`)
 const parsed=parseClassCap(f.cap??f.capacity)
 if(!parsed.ok)return toast('单班容量请输入正整数，留空或 0 表示不限')
 const msg=`已新建班次「${name}」${parsed.cap?`（单班上限 ${parsed.cap} 人）`:'（不限容量）'}`
 return commitWorkflow(()=>{
  p.classes=[...(p.classes||[]),name]
  p.classCaps={...(p.classCaps||{})}
  if(parsed.cap)p.classCaps[name]=parsed.cap;else delete p.classCaps[name]
  syncProjectClassMeta(p)
  p.log??=[];p.log.unshift(`${today()} ${roles[whoAmI()][0]}新建线下班次「${name}」${parsed.cap?`（上限 ${parsed.cap} 人）`:'（不限容量）'}`)
 },()=>{render(true);manageClassesModal(p.id);toast(msg)})
}
function saveProjectClassRow(f){
 const p=db.projects.find(x=>x.id===f.pid)
 if(!p)return toast('未找到学习项目')
 if(!canManageProjectClasses(p))return toast('当前角色无权管理项目班次')
 const oldName=String(f.oldName||'').trim(),newName=String(f.name||'').trim()
 if(!oldName||!(p.classes||[]).includes(oldName))return toast('原班次不存在或已被删除')
 if(!newName)return toast('请填写新的班次名称')
 if(p.classes.some(c=>c!==oldName&&c===newName))return toast(`班次「${newName}」已存在，请勿重名`)
 const parsed=parseClassCap(f.cap)
 if(!parsed.ok)return toast('单班容量请输入正整数，留空或 0 表示不限')
 const cnt=classAssignedCount(p,oldName)
 if(parsed.cap>0&&parsed.cap<cnt)return toast(`当前已分 ${cnt} 人，上限不可小于已分人数`)
 const renamed=newName!==oldName
 let moved=0
 return commitWorkflow(()=>{
  moved=0
  if(renamed){
   p.classes=(p.classes||[]).map(c=>c===oldName?newName:c)
   const caps={...(p.classCaps||{})}
   if(Object.prototype.hasOwnProperty.call(caps,oldName)){caps[newName]=caps[oldName];delete caps[oldName]}
   p.classCaps=caps
   db.enrollments.forEach(e=>{if(e.projId===p.id&&e.cls===oldName){e.cls=newName;moved++}})
  }
  p.classCaps={...(p.classCaps||{})}
  if(parsed.cap)p.classCaps[newName]=parsed.cap;else delete p.classCaps[newName]
  syncProjectClassMeta(p)
  p.log??=[];p.log.unshift(`${today()} ${roles[whoAmI()][0]}保存班次「${newName}」${renamed?`（原「${oldName}」，迁移 ${moved} 人）`:''} · 容量 ${parsed.cap||'不限'}`)
 },()=>{render(true);manageClassesModal(p.id);toast(`已保存班次「${newName}」${renamed?`（原「${oldName}」已同步迁移）`:''}与容量设置`)})
}
function renameProjectClass(f){
 const p=db.projects.find(x=>x.id===f.pid)
 if(!p)return toast('未找到学习项目')
 if(!canManageProjectClasses(p))return toast('当前角色无权重命名项目班次')
 const oldName=String(f.oldName??f.old??f.cls??'').trim()
 const newName=String(f.newName??f.name??'').trim()
 if(!oldName||!(p.classes||[]).includes(oldName))return toast('原班次不存在或已被删除')
 if(!newName)return toast('请填写新的班次名称')
 if(newName===oldName)return toast('新班次名称与原名相同')
 if((p.classes||[]).some(c=>c!==oldName&&c===newName))return toast(`班次「${newName}」已存在，请勿重名`)
 let moved=0
 return commitWorkflow(()=>{
  moved=0
  p.classes=(p.classes||[]).map(c=>c===oldName?newName:c)
  const caps={...(p.classCaps||{})}
  if(Object.prototype.hasOwnProperty.call(caps,oldName)){caps[newName]=caps[oldName];delete caps[oldName]}
  p.classCaps=caps
  db.enrollments.forEach(e=>{
   if(e.projId===p.id&&e.cls===oldName){e.cls=newName;moved++}
  })
  syncProjectClassMeta(p)
  p.log??=[];p.log.unshift(`${today()} ${roles[whoAmI()][0]}将班次「${oldName}」重命名为「${newName}」（同步迁移 ${moved} 条报名记录）`)
 },()=>{render(true);manageClassesModal(p.id);toast(`已将班次「${oldName}」重命名为「${newName}」，同步迁移 ${moved} 名学员`)})
}
function saveProjectClassCap(f){
 const p=db.projects.find(x=>x.id===f.pid)
 if(!p)return toast('未找到学习项目')
 if(!canManageProjectClasses(p))return toast('当前角色无权修改项目单班容量')
 const cls=String(f.cls??f.className??'').trim()
 if(!cls||!(p.classes||[]).includes(cls))return toast('班次不存在或已被删除')
 const parsed=parseClassCap(f.cap??f.capacity)
 if(!parsed.ok)return toast('单班容量请输入正整数，留空或 0 表示不限')
 const cnt=classAssignedCount(p,cls)
 if(parsed.cap>0&&parsed.cap<cnt)return toast(`当前已分 ${cnt} 人，上限不可小于已分人数`)
 return commitWorkflow(()=>{
  p.classCaps={...(p.classCaps||{})}
  if(parsed.cap)p.classCaps[cls]=parsed.cap;else delete p.classCaps[cls]
  syncProjectClassMeta(p)
  p.log??=[];p.log.unshift(`${today()} ${roles[whoAmI()][0]}将班次「${cls}」单班容量设为${parsed.cap?` ${parsed.cap} 人`:'不限'}`)
 },()=>{render(true);manageClassesModal(p.id);toast(parsed.cap?`已将「${cls}」单班上限设为 ${parsed.cap} 人`:`已将「${cls}」设为不限容量`)})
}
function deleteProjectClass(v){
 const raw=String(v??'')
 const idx=raw.indexOf('|')
 const pid=idx>=0?raw.slice(0,idx):raw,cls=idx>=0?raw.slice(idx+1):''
 const p=db.projects.find(x=>x.id===pid)
 if(!p)return toast('未找到学习项目')
 if(!canManageProjectClasses(p))return toast('当前角色无权删除项目班次')
 if(!cls||!(p.classes||[]).includes(cls))return toast('班次不存在或已被删除')
 const cnt=classAssignedCount(p,cls)
 if(cnt>0)return toast(`该班已有 ${cnt} 名学员，请先改派后再删除`)
 return commitWorkflow(()=>{
  p.classes=(p.classes||[]).filter(c=>c!==cls)
  p.classCaps={...(p.classCaps||{})};delete p.classCaps[cls]
  syncProjectClassMeta(p)
  p.log??=[];p.log.unshift(`${today()} ${roles[whoAmI()][0]}删除空班「${cls}」`)
 },()=>{render(true);manageClassesModal(p.id);toast(`已删除空班「${cls}」`)})
}

let batchAssignState=null
const CLASS_AREA_KEYWORDS={
 '华东':['上海','杭州','宁波','温州','苏州','南京','无锡','常州','合肥','福州','厦门','泉州','南昌','济南','青岛','浙江','江苏','安徽','福建','江西','山东','华东'],
 '华北':['北京','天津','石家庄','唐山','保定','太原','呼和浩特','包头','河北','山西','内蒙古','华北'],
 '华南':['广州','深圳','东莞','佛山','珠海','南宁','柳州','海口','三亚','广东','广西','海南','华南'],
 '西南':['成都','重庆','贵阳','昆明','拉萨','四川','贵州','云南','西藏','西南'],
 '西北':['西安','咸阳','兰州','西宁','银川','乌鲁木齐','陕西','甘肃','青海','宁夏','新疆','西北'],
 '华中':['武汉','宜昌','长沙','株洲','郑州','洛阳','湖北','湖南','河南','华中'],
 '东北':['沈阳','大连','长春','哈尔滨','辽宁','吉林','黑龙江','东北']
}
function classRegionGroupOf(raw){
 const s=String(raw||'').trim()
 if(!s||s==='全国')return ''
 if(typeof CITY_TO_REGION!=='undefined'&&CITY_TO_REGION[s]&&CITY_TO_REGION[s]!=='全国')return CITY_TO_REGION[s]
 for(const [g,arr] of Object.entries(CLASS_AREA_KEYWORDS)){if(arr.some(k=>s.includes(k)))return g}
 return ''
}
function classMatchScore(clsName,e){
 let raw=[e?.city,e?.province,e?.area].map(x=>String(x||'').trim()).filter(Boolean)
 if(!raw.length)raw=[people[e?.person]?.[3],people[e?.person]?.[2]].map(x=>String(x||'').trim()).filter(Boolean)
 let best=0
 for(const t of raw){
  if(t.length>=2&&clsName.includes(t))best=Math.max(best,5)
  const g=classRegionGroupOf(t)
  if(!g)continue
  if(clsName.includes(g))best=Math.max(best,3)
  const kws=CLASS_AREA_KEYWORDS[g]||[]
  if(kws.some(k=>clsName.includes(k)))best=Math.max(best,2)
 }
 return best
}
function matchingClassesFor(p,e){
 const classes=p.classes||[]
 return classes.map((c,idx)=>({c,idx,score:classMatchScore(c,e)})).filter(x=>x.score>0).sort((a,b)=>b.score-a.score||a.idx-b.idx).map(x=>x.c)
}
function computeSmartAutoTargets(p,students,classes){
 const temp={}
 classes.forEach(c=>{temp[c]=classAssignedCount(p,c)})
 const out={}
 for(const e of students){
  const cands=matchingClassesFor(p,e)
  let chosen=''
  if(cands.length){
   if(e.cls&&cands.includes(e.cls))chosen=e.cls
   else chosen=cands.find(c=>{const cap=classCapOf(p,c);return !cap||(temp[c]||0)<cap})||cands[0]
   if(e.cls&&e.cls!==chosen&&temp[e.cls]!=null)temp[e.cls]=Math.max(0,temp[e.cls]-1)
   if(chosen&&e.cls!==chosen)temp[chosen]=(temp[chosen]||0)+1
  }
  out[e.id]=chosen
 }
 return out
}
function computeBatchAssignPlan(st){
 const p=db.projects.find(x=>x.id===st?.projId)
 const classes=Array.isArray(p?.classes)?p.classes:[]
 const students=(st?.ids||[]).map(id=>db.enrollments.find(e=>e.id===id)).filter(e=>e&&e.projId===p?.id)
 const current={}
 classes.forEach(c=>{current[c]=classAssignedCount(p,c)})
 const rows=[],errors=[]
 let summary=[]
 if(!p)return {p:null,classes,students,rows,summary,errors:['未找到学习项目']}
 if(st.mode==='smart'){
  const auto=computeSmartAutoTargets(p,students,classes)
  const final={...current}
  let assigned=0
  for(const e of students){
   const hasManual=Object.prototype.hasOwnProperty.call(st.manual||{},e.id)
   const target=hasManual?String(st.manual[e.id]||''):(auto[e.id]||'')
   if(target&&!classes.includes(target)){
    errors.push(`学员 ${e.name} 的目标班次无效`)
    rows.push({e,target:'',auto:auto[e.id]||'',manual:hasManual})
    continue
   }
   if(target&&target!==e.cls){
    if(e.cls&&final[e.cls]!=null)final[e.cls]=Math.max(0,final[e.cls]-1)
    final[target]=(final[target]||0)+1
   }
   if(target)assigned++
   rows.push({e,target,auto:auto[e.id]||'',manual:hasManual})
  }
  for(const c of classes){
   const cap=classCapOf(p,c)
   if(cap>0&&(final[c]||0)>cap&&rows.some(r=>r.target===c&&r.e.cls!==c))errors.push(`班次「${c}」容量不足：上限 ${cap} 人，本次分配后 ${final[c]} 人（已计入改派腾出名额）`)
  }
  if(!assigned)errors.push('请至少为 1 名学员选择目标班次')
  summary=classes.map(c=>({cls:c,before:current[c],after:final[c]??current[c],cap:classCapOf(p,c)}))
 }else{
  const target=String(st.target||'')
  const okTarget=!!target&&classes.includes(target)
  if(!okTarget)errors.push('请选择有效的目标班次')
  let moveIn=0
  for(const e of students){
   rows.push({e,target:okTarget?target:'',auto:'',manual:false})
   if(okTarget&&e.cls!==target)moveIn++
  }
  const before=okTarget?current[target]:0,cap=okTarget?classCapOf(p,target):0
  const after=before+moveIn
  if(okTarget&&cap>0&&after>cap)errors.push(`班次「${target}」容量不足：当前已分 ${before} 人，本次将分入 ${moveIn} 人，上限 ${cap} 人，请调整或改选班次`)
  if(okTarget)summary=[{cls:target,before,after,cap}]
 }
 return {p,classes,students,rows,summary,errors}
}
function batchAssignModal(projId,ids){
 const p=db.projects.find(x=>x.id===projId)
 if(!p)return toast('未找到学习项目')
 if(!canBatchAssignProject(p))return toast('当前角色无权批量分班该项目')
 if(!p.hasOffline)return toast('该项目未配置线下班次')
 if(!(p.classes||[]).length){
  toast('当前项目 0 班次，请先新建班次后再批量分班')
  if(canManageProjectClasses(p))return manageClassesModal(p.id)
  return
 }
 let idList
 if(Array.isArray(ids))idList=ids.map(String)
 else if(typeof ids==='string'&&ids)idList=ids.split(',').map(s=>s.trim()).filter(Boolean)
 else idList=((view.enBatchProj===p.id||view.prjFilter===p.id)?Array.from(view.enBatchSel||[]):[]).map(String)
 idList=[...new Set(idList)]
 if(!idList.length)return toast('请先勾选可分班学员')
 const bad=idList.filter(id=>{
  const e=db.enrollments.find(x=>x.id===id)
  return !e||e.projId!==p.id||!canBatchAssignEnrollment(e,p)
 })
 if(bad.length){
  if(Array.isArray(ids)||typeof ids==='string')return toast(`含 ${bad.length} 名不可操作或不在权限范围的学员，已拦截批量分班`)
  idList=idList.filter(id=>!bad.includes(id))
  if(!idList.length)return toast('所选学员不在当前角色可操作范围内，已拦截批量分班')
 }
 batchAssignState={projId:p.id,ids:idList,mode:'uniform',target:'',manual:{}}
 renderBatchAssignModal()
}
function setBatchAssignMode(v){
 if(!batchAssignState)return
 batchAssignState.mode=v==='smart'?'smart':'uniform'
 renderBatchAssignModal()
}
function renderBatchAssignModal(){
 const st=batchAssignState
 if(!st)return
 const p=db.projects.find(x=>x.id===st.projId)
 if(!p){batchAssignState=null;closeModal();return toast('项目不存在')}
 const plan=computeBatchAssignPlan(st)
 const changes=plan.rows.filter(r=>r.target&&r.target!==r.e.cls)
 const over=plan.errors.length>0
 const canSubmit=!over&&changes.length>0
 const classOpts=(cur)=> (p.classes||[]).map(c=>`<option value="${esc(c)}" ${cur===c?'selected':''}>${esc(classOptionLabel(p,c))}</option>`).join('')
 let modeBody=''
 if(st.mode==='smart'){
  const auto=computeSmartAutoTargets(p,plan.students,p.classes||[])
  const unmatchedOnly=!!st.unmatchedOnly
  const filteredRows=plan.students.filter(e=>{
   if(!unmatchedOnly)return true
   const hasManual=Object.prototype.hasOwnProperty.call(st.manual||{},e.id)
   const target=hasManual?String(st.manual[e.id]||''):(auto[e.id]||'')
   return !target
  })
  const rows=filteredRows.map(e=>{
   const hasManual=Object.prototype.hasOwnProperty.call(st.manual||{},e.id)
   const target=hasManual?String(st.manual[e.id]||''):(auto[e.id]||'')
   const autoCls=auto[e.id]||''
   const region=[e.city,e.province,e.area].filter(Boolean).filter((x,i,a)=>a.indexOf(x)===i).join(' · ')||people[e.person]?.[3]||'—'
   const matchTag=target?(hasManual?tag('手动指定','blue'):tag('智能匹配','teal')):tag('未匹配 · 请手动选择或跳过','orange')
   return `<tr><td><b>${esc(e.name)}</b><div class="muted" style="font-size:11.5px">${esc(e.pos||'')} · 当前：${esc(e.cls||'未分班')}</div></td><td><small>${esc(region)}</small></td><td>${matchTag}${autoCls&&hasManual&&target!==autoCls?`<div class="muted" style="font-size:11px">自动建议：${esc(autoCls)}</div>`:''}</td><td><select data-ba-manual="${esc(e.id)}" aria-label="选择 ${esc(e.name)} 的目标班次"><option value="" ${target===''?'selected':''}>跳过本次分班</option>${classOpts(target)}</select></td></tr>`
  }).join('')
  const unmatchedCnt=plan.students.filter(e=>{const hasManual=Object.prototype.hasOwnProperty.call(st.manual||{},e.id);return !(hasManual?String(st.manual[e.id]||''):(auto[e.id]||''))}).length
  const summaryRows=plan.summary.map(x=>{
   const overRow=x.cap>0&&x.after>x.cap
   return `<div class="ba-cap-row ${overRow?'is-over':''}"><b>${esc(x.cls)}</b><span>当前已分 ${x.before} → 本次分配后 ${x.after} 人 · ${x.cap?`上限 ${x.cap} 人`:'不限容量'}</span>${overRow?tag('超限','red'):(x.cap&&x.after>=x.cap?tag('已满','orange'):'')}</div>`
  }).join('')
  modeBody=`<div class="ba-summary">按学员地区 / 省分 / 城市与班次名关键词自动预匹配（覆盖 7 大区 / 28 省）；未匹配或需调整的学员可在行内下拉手动补选或跳过，容量按「改派腾出名额后」的目标班次聚合校验。</div>
   <div class="row wrap" style="gap:8px;margin:4px 0"><label class="chkchip"><input type="checkbox" data-k="baUnmatchedOnly" ${unmatchedOnly?'checked':''}>仅看未匹配 (${unmatchedCnt})</label></div>
   <div class="table-wrap ba-table-wrap"><table class="ba-table"><thead><tr><th style="min-width:120px">学员 / 当前班次</th><th style="min-width:90px">地区 / 城市</th><th style="min-width:100px">匹配结果</th><th style="min-width:150px">目标班次</th></tr></thead><tbody>${rows||'<tr><td colspan="4"><p class="muted" style="margin:0;padding:8px">当前筛选暂无学员</p></td></tr>'}</tbody></table></div>
   <div class="ba-cap-list">${summaryRows}</div>`
 }else{
  const target=st.target||''
  const valid=!!target&&(p.classes||[]).includes(target)
  const before=valid?classAssignedCount(p,target):0
  const cap=valid?classCapOf(p,target):0
  const moveIn=valid?plan.rows.filter(r=>r.e.cls!==target).length:0
  const after=before+moveIn
  const remaining=cap?cap-after:'不限'
  const overCap=cap>0&&after>cap
  const rows=plan.students.map(e=>{
   const t=valid?target:''
   return `<tr><td><b>${esc(e.name)}</b><div class="muted" style="font-size:11.5px">${esc(e.pos||'')}</div></td><td><small>${esc([e.city,e.province,e.area].filter(Boolean).join(' · ')||people[e.person]?.[3]||'—')}</small></td><td>${esc(e.cls||'未分班')}</td><td>${t&&t===e.cls?`${esc(t)} ${tag('已在班内','gray')}`:`${esc(t||'—')} ${tag('将分入','blue')}`}</td></tr>`
  }).join('')
  modeBody=`<label class="field" style="margin-top:0"><span>目标班次 *</span><select data-ba-target><option value="">请选择目标班次</option>${classOpts(target)}</select></label>
   <div class="ba-summary ${overCap?'is-over':''}">${valid?`当前已分 ${before} / 上限 ${cap||'不限'} · 本次将分入 ${moveIn} 人 · 剩余 ${remaining}`:'请选择目标班次后查看容量预估'}</div>
   <div class="table-wrap ba-table-wrap"><table class="ba-table"><thead><tr><th style="min-width:120px">学员</th><th style="min-width:100px">地区 / 城市</th><th style="min-width:100px">当前班次</th><th style="min-width:130px">目标班次</th></tr></thead><tbody>${rows||'<tr><td colspan="4"><p class="muted" style="margin:0;padding:8px">暂无可分班学员</p></td></tr>'}</tbody></table></div>`
 }
 const errHtml=plan.errors.length?`<div class="ba-foot-msg">${esc(plan.errors[0])}</div>`:''
 openModal(`批量分班 · ${p.name}（已选 ${st.ids.length} 人）`,`<form class="ba-modal-body" data-f="batchAssignSubmit"><input type="hidden" name="pid" value="${esc(p.id)}"><input type="hidden" name="mode" value="${esc(st.mode)}">
  <div class="ba-tabs" role="group" aria-label="批量分班模式">
   <button type="button" class="chip ${st.mode==='uniform'?'selected':''}" data-a="baMode" data-v="uniform">模式 A · 统一分入指定班次</button>
   <button type="button" class="chip ${st.mode==='smart'?'selected':''}" data-a="baMode" data-v="smart">模式 B · 按地区智能匹配班次</button>
  </div>
  ${modeBody}
  ${errHtml}
  <div class="row spacing" style="justify-content:flex-end;margin-bottom:0"><button type="button" class="outline" data-a="close">取消</button><button type="submit" class="primary" ${canSubmit?'':'disabled'}>确认批量分班${changes.length?`（${changes.length} 人）`:''}</button></div>
 </form>`,true)
}
function submitBatchAssign(f){
 const st=batchAssignState
 const p=db.projects.find(x=>x.id===(st?.projId||f?.pid))
 if(!p)return toast('未找到学习项目')
 if(!canBatchAssignProject(p))return toast('当前角色无权批量分班该项目')
 if(!st)return toast('批量分班会话已失效，请重新打开')
 for(const id of (st.ids||[])){
  const e=db.enrollments.find(x=>x.id===id)
  if(!e||e.projId!==p.id||!canBatchAssignEnrollment(e,p))return toast(`${e?.name||'所选学员'} 不在当前角色可操作范围或状态已变更，批量分班已拦截`)
 }
 const plan=computeBatchAssignPlan(st)
 if(plan.errors.length)return toast(plan.errors[0])
 const changes=plan.rows.filter(r=>r.target&&r.target!==r.e.cls)
 if(!changes.length)return toast('没有需要调整班次的学员')
 for(const r of changes){
  const act=r.e.cls?'reassign':'assign'
  if(!enrollmentAllowed(r.e,p,act))return toast(`学员 ${r.e.name} 当前状态或权限已变更，批量分班已拦截`)
 }
 const cnt=changes.length
 return commitWorkflow(()=>{
  for(const r of changes){
   const old=r.e.cls
   r.e.cls=r.target
   r.e.actions??=[]
   r.e.actions.push({action:old?'reassign':'assign',value:r.target,actor:whoAmI(),person:db.person,at:new Date().toISOString()})
   p.log??=[]
   p.log.unshift(`${today()} ${roles[whoAmI()][0]}${old?'批量改派':'批量分班'}：将 ${r.e.name} ${old?`由「${old}」改派至`:'分入'}班次「${r.target}」`)
  }
 },()=>{
  batchAssignState=null
  view.enBatchSel=[]
  closeModal();render(true);toast(`已完成 ${cnt} 人批量分班`)
 })
}
function projectLoadSubHtml(){
  const weeks=calWeeks()
  const limit=(db.cfg&&db.cfg.limit)||10
  const stores=[...new Set(people.map((x,i)=>({x,i})).filter(({x,i})=>x[1]!=='总部运营'&&x[1]!=='区域培训老师'&&personInScope(i)).map(({x})=>x[2]).filter(Boolean))]
  const allCalRows=stores.map(st=>{
   const staff=people.filter(x=>x[2]==st&&x[1]!=='总部运营'&&x[1]!=='区域培训老师')
   const storePos=new Set(staff.map(x=>x[1]))
   const storeCity=(staff[0]||[])[3]||''
   const sm=typeof storeMetaOf==='function'?storeMetaOf(st):{region:cityToRegion(storeCity),province:cityToProvince(storeCity),channel:'direct',storeType:'experience'}
   const vals=weeks.map(w=>{
    const act=db.projects.filter(p=>p.status!='已结项'&&p.status!='已下线'&&(p.start||'2026-12-01')<=w&&w<=(p.due||'2026-12-31')&&(p.positions||[]).some(pos=>storePos.has(pos))&&(!p.areas?.length||p.areas.includes('全国')||p.areas.includes(cityToRegion(storeCity))||p.areas.includes(storeCity))).length
    const remCnt=(db.remedials||[]).filter(r=>!r.done&&people[r.person]?.[2]==st&&r.due>=w).length
    return act+remCnt
   })
   return {st,city:storeCity,region:sm.region,province:sm.province,channel:sm.channel,storeType:sm.storeType,vals,peak:Math.max(0,...vals)}
  })
  const isMgr=typeof isManager==='function'&&isManager()
  const calReg=isMgr?'全部':(view.calRegion||'全部')
  const calProv=isMgr?'全部':(view.calProvince||'全部')
  const calCh=isMgr?'全部':(view.calChannel||'全部')
  const calStType=isMgr?'全部':(view.calStoreType||'全部')
  const calOverOnly=!!view.calOverOnly,calQ=norm(view.calQ||'')
  const calProvs=['全部',...new Set(allCalRows.map(r=>r.province).filter(Boolean))]
  const calRegs=['全部',...new Set(allCalRows.map(r=>r.region).filter(Boolean))]
  const rows=allCalRows.filter(r=>
   (calReg==='全部'||r.region===calReg)&&
   (calProv==='全部'||r.province===calProv)&&
   (calCh==='全部'||r.channel===calCh)&&
   (calStType==='全部'||r.storeType===calStType)&&
   (!calOverOnly||r.peak>limit)&&
   (!calQ||norm((r.st||'')+' '+(r.city||'')+' '+(r.province||'')).includes(calQ))
  ).sort((a,b)=>b.peak-a.peak||a.st.localeCompare(b.st,'zh-Hans-CN'))
  const calDirty=(!isMgr&&(calReg!=='全部'||calProv!=='全部'||calCh!=='全部'||calStType!=='全部'))||calOverOnly||!!calQ
  const calPg=paginate(rows,'calPg',10)
  const hot=allCalRows.reduce((n,r)=>n+r.vals.filter(v=>v>limit).length,0)
  const calOrgFilters=isMgr
   ?managerScopeBadgeHtml()
   :`${pick('calRegion',calRegs,calReg,'大区')}${pick('calProvince',calProvs,calProv,'省份')}<select data-k="calChannel" aria-label="渠道"><option value="全部" ${calCh==='全部'?'selected':''}>全部渠道</option><option value="direct" ${calCh==='direct'?'selected':''}>直营</option><option value="authorized" ${calCh==='authorized'?'selected':''}>授权</option></select><select data-k="calStoreType" aria-label="门店类型"><option value="全部" ${calStType==='全部'?'selected':''}>全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}" ${calStType===k?'selected':''}>${esc(v.short)}</option>`).join('')}</select>`
  let body=`<div class="between wrap" style="gap:8px;margin-bottom:8px"><small class="muted">门店 × 周在途任务负载视图</small>${typeof canViewResourcesTab==='function'&&canViewResourcesTab()?btn('projSub','年度/季度排期与预算 ↗','calendar-days','outline slim','resources|plan'):''}</div><div class="kpis"><section class="panel"><div class="muted">覆盖门店</div><h1>${rows.length}</h1><small>在途任务按门店 × 周统计</small></section><section class="panel"><div class="muted">每店每周上限</div><h1>${limit}</h1><small>培训配置可调</small></section><section class="panel"><div class="muted">超限格数</div><h1 style="color:${hot?'#d94342':'#0cad8f'}">${hot}</h1><small>超限需错开下发</small></section><section class="panel"><div class="muted">统计周期</div><h1>${weeks.length}</h1><small>${weeks[0]} 起共 ${weeks.length} 周</small></section></div>`+
  section('门店在途任务（门店 × 周，按峰值倒序）',`<div class="between wrap" style="gap:8px;margin-bottom:10px"><div class="row wrap" style="gap:8px">${calOrgFilters}<label class="chkchip"><input type="checkbox" data-k="calOverOnly" ${calOverOnly?'checked':''}>仅看超限门店</label>${calDirty?btn('resetCalFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><div class="row wrap" style="gap:8px"><form class="inlineform${view.calQ?' has-clear':''}" data-f="calSearch">${input('q',view.calQ||'','搜门店名 / 城市')}${view.calQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="calQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form><small class="muted">共 ${rows.length} 家</small></div></div><div class="tblwrap table-wrap"><table class="cms-table"><thead><tr><th class="col-sticky" style="min-width:180px">门店</th>${weeks.map(w=>`<th style="width:78px;text-align:center">${w.slice(5)}</th>`).join('')}<th style="width:70px;text-align:center">峰值</th></tr></thead><tbody>${calPg.slice.map(r=>`<tr><td class="col-sticky"><b>${esc(r.st)}</b><div class="muted" style="font-size:12px">${esc(r.province)} · ${esc(r.city)}</div></td>${r.vals.map(v=>`<td style="text-align:center"><span class="tag ${v>limit?'red':v>=limit-1?'orange':'gray'}">${v}</span></td>`).join('')}<td style="text-align:center"><b>${r.peak}</b></td></tr>`).join('')||`<tr><td colspan="${weeks.length+2}"><p class="muted" style="padding:10px">当前筛选暂无门店</p></td></tr>`}</tbody></table></div>${calPg.barHtml}<p class="muted" style="margin-top:8px">每店每周在途任务 = 现有学习任务下发 + 本次新增项目的叠加；同一批人同周超过 ${limit} 条需错开。</p>`)+
  section('按周下发节奏',`<div class="row wrap">${weeks.map(w=>{const n=db.projects.filter(p=>(p.start||'')<=w&&w<=(p.due||'')).length;return `<div class="subcard" style="min-width:120px"><small class="muted">${w}</small><b>${n} 个项目在途</b></div>`}).join('')}</div>`)
 return body
}

function projSubTarget(v){
 let raw=String(v||'').split('|')
 if(raw[0]==='projects')raw=raw.slice(1)
 let sub=raw[0]||'list',filter=raw[1]||'',q=raw[2]||'',resTab=''
 if(sub==='calendar'){sub='resources';resTab='load';filter=''}
 else if(sub==='resources'){resTab=['plan','lecturers','resources','load'].includes(raw[1])?raw[1]:'';filter=''}
 return {sub,prjFilter:filter,enQ:q,...(sub==='list'&&filter?{prjQ:filter}:{}),...(resTab?{resTab}:{})}
}
function applyProjSubView(v,useNav=false){
 const t=projSubTarget(v)
 if(useNav)return nav('projects',t)
 const prevFilter=view.prjFilter||''
 view.sub=t.sub;view.prjFilter=t.prjFilter||'';view.enQ=t.enQ||''
 if(t.resTab)view.resTab=t.resTab
 if((view.prjFilter||'')!==prevFilter){view.enBatchSel=[];view.enBatchProj=view.prjFilter||''}
}

function projectsPage(){
 const pubOnly=typeof canViewEnrollmentPrivacy==='function'?!canViewEnrollmentPrivacy():isExpert()
 const rawSub=view.sub||'list'
 const canRes=typeof canViewResourcesTab==='function'&&canViewResourcesTab()
 const mappedSub=rawSub==='calendar'?(canRes?'resources':'list'):rawSub
 const sub=pubOnly&&(mappedSub==='approve'||mappedSub==='remedial')?'pubprog':mappedSub
 const scopedEns=db.enrollments.filter(enrollmentInScope)
 const pendApps=scopedEns.filter(e=>e.status=='待审批'||e.status=='取消待审'||e.status=='候补')
 const openRem=(db.remedials||[]).filter(r=>!r.done&&personInScope(r.person))
 const tabs=[
  ['list',`全部项目 (${db.projects.length})`],
  ['approve',`报名审批与候补 (${pendApps.length})`],
  ['remedial',`补训核销 (${openRem.length})`],
  ...(canRes?[['resources','排期与讲师']]:[])
 ]
 let body=''
 if(sub=='list'){
  const pq=norm(view.prjQ||'')
  const stF=view.prjStatus||'全部',tyF=view.prjType||'全部',modeF=view.prjMode||'全部',alertOnly=!!view.prjAlertOnly
  const types=[...new Set(db.projects.map(p=>p.type).filter(Boolean))]
  const list=db.projects.filter(p=>{
   const stOk=stF=='全部'||projectStatusKey(p)===stF
   const tyOk=tyF=='全部'||p.type===tyF
   const modeOk=modeF=='全部'||(modeF==='offline'?!!p.hasOffline:p.signup===modeF)
   const alertOk=!alertOnly||(projectReviewStale(p)||(!!p.hasOffline&&!p.classPub))
   const qOk=!pq||norm((p.name||'')+(p.id||'')+(projectGoalOf(p).name||'')+(p.positions||[]).join('')+(p.kps||[]).join('')+(p.approver||'')).includes(pq)
   return stOk&&tyOk&&modeOk&&alertOk&&qOk
  })
  const prjDirty=stF!=='全部'||tyF!=='全部'||modeF!=='全部'||alertOnly||!!pq
  const pg=paginate(list,'prjPg',10)
  body=`<div class="panel"><div class="between wrap" style="gap:10px"><div class="row wrap" style="gap:8px"><select data-k="prjStatus" aria-label="状态筛选">${['全部','未生效','进行中','已截止','已结项'].map(s=>`<option value="${s}" ${stF===s?'selected':''}>状态：${s}</option>`).join('')}</select><select data-k="prjType" aria-label="培训类型筛选"><option value="全部" ${tyF=='全部'?'selected':''}>培训类型：全部</option>${types.map(t=>`<option value="${esc(t)}" ${tyF===t?'selected':''}>${esc(t)}</option>`).join('')}</select><select data-k="prjMode" aria-label="参与或开班方式筛选"><option value="全部" ${modeF==='全部'?'selected':''}>方式：全部</option><option value="报名制" ${modeF==='报名制'?'selected':''}>报名制</option><option value="指派制" ${modeF==='指派制'?'selected':''}>指派制</option><option value="offline" ${modeF==='offline'?'selected':''}>含线下班次</option></select><label class="chkchip"><input type="checkbox" data-k="prjAlertOnly" ${alertOnly?'checked':''}>仅看待办/异常</label>${prjDirty?btn('resetPrjFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}<small class="muted">共 ${list.length} 个项目</small></div><form class="inlineform prj-search-form${view.prjQ?' has-clear':''}" data-f="prjSearch">${input('q',view.prjQ||'','搜项目名 / 编号 / KP / 岗位 / 审批人')}${view.prjQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="prjQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form></div></div>`+
  (pg.slice.map(p=>{
   const goal=projectGoalOf(p),ens=scopedEns.filter(e=>e.projId==p.id&&e.status!=='已取消'),grads=ens.filter(e=>e.grad).length,met=goal.dir=='低'?goal.current<=goal.target:goal.current>=goal.target
   const seatStr=p.quota>0?`在训席位上限 ${formalSeatCount(p.id)}/${p.quota} · 候补 ${waitlistQueue(p.id).length}`:`${ens.length} 人报名 · ${grads} 人结业`
   const eff=projectEffectMetrics(p),stale=projectReviewStale(p)
   const stageHtml=p.type==='新人训'&&p.stages?.length?`<div class="row wrap" style="gap:6px;margin-top:8px"><small class="muted">新人训阶段规则：</small>${p.stages.map(s=>tag(`${s.name}→${s.gate}`,'blue')).join('')}${p.maxSignupAttempts?tag(`限报 ${p.maxSignupAttempts} 次`,'gray'):''}</div>`:''
   return `<section class="panel${pq&&(norm(p.id)===pq||norm(p.name).includes(pq))?' row-locate':''}"><div class="between wrap" style="gap:10px"><div><div class="row wrap">${tag(flowLabel(p),flowCls(p))}${tag(p.sub||p.type||'未分类','orange')}${tag(p.signup=='报名制'?('报名制 · 在训席位上限 '+(p.quota||0)):'指派制',p.signup=='报名制'?'blue':'gray')}${p.topicId?tag('课题 '+p.topicId,'purple'):''}${p.hasOffline?tag('线上+线下班次','blue'):''}${p.hasOffline&&!p.classPub?tag('班次尚未开放','orange'):''}${stale?tag('源知识换版待复核','red'):''}${p.staffTag&&p.staffTag!=='全员'?tag(p.staffTag,'purple'):''}<h3><button type="button" class="link-title" data-a="viewProjDetail" data-v="${p.id}">${esc(p.name)}</button></h3></div><p class="muted" style="margin-top:6px">覆盖岗位：${esc((p.positions||[]).join('、'))}${p.stores?.length?' · 指定门店：'+esc(p.stores.join('、')):''} · 关联 KP：${esc((p.kps||[]).join(' / '))} · 审批人：${esc(p.approver)} · 下发周期 ${esc(p.start||'—')} ~ ${esc(p.due)} · 对照 ${esc(p.rel||'—')} ${esc((relMethodsAll()[p.rel]||{}).n||'')} · 观察 ${p.cycle||21} 天</p>${stageHtml}</div><div class="row wrap" style="gap:6px">${isHQ()&&p.status!='已结项'?btn('editProj','编辑','pencil-line','outline slim',p.id):''}${p.hasOffline&&!p.classPub&&isHQ()&&p.status!=='已结项'?btn('openProjClasses','开放班次与签到','calendar-check','light slim',p.id):''}${isHQ()&&p.signup==='指派制'&&p.status!='已结项'?btn('syncProjRoster','按范围同步/补派','user-plus','outline slim',p.id):''}${isHQ()&&p.status!='已结项'?btn('closeProjModal','结项与调优','check-check','primary slim',p.id):''}${pubOnly?'':btn('projSub','报名与候补 ('+ens.length+')','users','outline slim','projects|approve|'+p.id)}${btn('viewProjDetail','查看详情','eye','outline slim',p.id)}${btn('go','看效果','trending-up','light slim','effect|'+p.id)}</div></div>
   ${p.hasOffline?classOverviewBarHtml(p,{hideName:true,hideOpen:true}):''}
   <div class="kpis spacing" style="grid-template-columns:repeat(4,1fr)">
    <div class="subcard"><small class="muted">核心指标</small><b>${esc(goal.name)}</b></div>
    <div class="subcard"><small class="muted">基线 → 目标 → 当前</small><b>${goal.base}${goal.unit} → ${goal.target}${goal.unit} → <span style="color:${met?'#0cad8f':'#df520a'}">${goal.current}${goal.unit}</span></b></div>
    <div class="subcard"><small class="muted">在训席位 / 参训结业</small><b>${seatStr}</b></div>
    <div class="subcard"><small class="muted">学习模块与资源来源</small><b>${esc((p.modules||[]).join(' · '))}</b>${(p.learnDocIds?.length||p.paperQIds?.length)?`<div class="muted" style="font-size:11.5px;margin-top:4px">${p.learnDocIds?.length?'学堂知识：'+p.learnDocIds.map(id=>'KB-'+id).join('、'):''}${p.learnDocIds?.length&&p.paperQIds?.length?' · ':''}${p.paperQIds?.length?'组卷：'+p.paperQIds.length+' 题':''}</div>`:''}${eff.paperTotal||(p.nodeConfig?.examEnabled)?`<div class="row wrap" style="gap:5px;margin-top:5px">${tag(`有效 ${eff.validPaper}/${eff.paperTotal} 题`,eff.validPaper===eff.paperTotal&&eff.paperTotal?'teal':'orange')}${eff.docTotal?tag(`有效资料 ${eff.validDocs}/${eff.docTotal} 篇`,eff.validDocs===eff.docTotal?'teal':'orange'):''}</div>`:''}</div>
   </div>
   ${p.conclusion?`<div class="speech"><b>结项结论：</b>${esc(p.conclusion)}</div>`:''}
   ${pubOnly?'':`<details><summary>流转日志 (${(p.log||[]).length})</summary>${(p.log||[]).map(l=>`<p class="logitem">${esc(l)}</p>`).join('')}</details>`}</section>`
  }).join('')||empty('暂无匹配学习项目'))+pg.barHtml
 }else if(sub=='approve'){
  const enQ=norm(view.enQ||''),enSt=view.enSt||'全部',prjFilter=view.prjFilter||''
  const batchProj=prjFilter?db.projects.find(p=>p.id===prjFilter):null
  const batchOn=!!batchProj&&!!batchProj.hasOffline
  const enClsFilter=batchOn?(view.enClsFilter||'all'):'all'
  const enMatchSt=(e,s)=>s=='全部'||(s=='已闭环'||s=='已结业'?!!e.grad:e.status===s)
  const stOpts=['全部','待审批','取消待审','候补','已通过','已闭环','已取消']
  const filteredEn=scopedEns.filter(e=>{
   if(!enMatchSt(e,enSt))return false
   if(prjFilter&&e.projId!==prjFilter)return false
   if(enClsFilter==='unassigned'&&!(e.status==='已通过'&&!e.grad&&!e.cls))return false
   if(enClsFilter==='unsigned'&&!(e.status==='已通过'&&!e.grad&&!e.signed))return false
   if(enQ&&!norm(e.name+e.pos+e.city+(db.projects.find(x=>x.id==e.projId)?.name||'')+(e.cancelReason||'')).includes(enQ))return false
   return true
  })
  const focusName=enQ?norm(enQ):''
  const locEn=focusName?filteredEn.find(e=>norm(e.name).includes(focusName)):null
  const focusId=locEn?locEn.id:(filteredEn.length?filteredEn[0].id:'')
  const enPg=paginate(filteredEn,'enPg',10)
  const adminSignable=scopedEns.filter(e=>{const p=db.projects.find(x=>x.id==e.projId);return enrollmentAllowed(e,p,'adminSign')})
  const prjOpt=db.projects.filter(p=>scopedEns.some(e=>e.projId===p.id)||p.hasOffline)
  const canBatch=batchOn&&typeof canBatchAssignProject==='function'&&canBatchAssignProject(batchProj)
  const batchEligibleAll=batchOn?scopedEns.filter(e=>canBatchAssignEnrollment(e,batchProj)):[]
  const batchEligibleIds=new Set(batchEligibleAll.map(e=>e.id))
  const selIds=new Set((batchOn&&view.enBatchProj===prjFilter?(view.enBatchSel||[]):[]).filter(id=>batchEligibleIds.has(id)))
  const pageEligible=enPg.slice.filter(e=>batchOn&&batchEligibleIds.has(e.id)).map(e=>e.id)
  const pageAllSel=pageEligible.length>0&&pageEligible.every(id=>selIds.has(id))
  const overviewHtml=batchOn?classOverviewBarHtml(batchProj):''
  const batchBtnHtml=canBatch?btn('batchAssignModal',`批量分班 (已选 ${selIds.size} 人)`,'users-round','light slim',batchProj.id):''
  const batchSelPageHtml=canBatch&&pageEligible.length?btn('batchSelPage',pageAllSel?'取消全选':'全选本页',pageAllSel?'square-check-big':'list-checks','outline slim batch-sel-page',pageEligible.join(',')):''
  const clsQuickChips=batchOn?`<div class="row wrap" style="gap:6px">${[['unassigned','待分班'],['unsigned','待签到']].map(([k,l])=>btn('enClsFilter',l,'','chip '+(enClsFilter===k?'selected':''),k)).join('')}</div>`:''
  const enDirty=enSt!=='全部'||!!prjFilter||!!enQ||enClsFilter!=='all'
  body=section('报名审批 · 候补自动递补 · 取消参训审批',`<div class="between wrap approve-toolbar" style="margin-bottom:12px;gap:8px"><div class="row wrap" style="gap:6px">${stOpts.map(s=>{const n=s==='全部'?scopedEns.length:scopedEns.filter(x=>enMatchSt(x,s)).length;return btn('enSt',`${s} (${n})`,'','chip '+(enSt===s?'selected':''),s)}).join('')}${clsQuickChips}${enDirty?btn('resetEnFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><div class="row wrap" style="gap:8px;flex:1 1 auto;justify-content:flex-end">${adminSignable.length?btn('batchAdminSign',`批量点名签到 (${adminSignable.length}人)`,'check-check','light slim',''):''}${batchBtnHtml}${batchSelPageHtml}<select data-k="prjFilter" aria-label="按项目筛选"><option value="">全部项目</option>${prjOpt.map(p=>`<option value="${esc(p.id)}" ${prjFilter===p.id?'selected':''}>${esc(p.name)}</option>`).join('')}</select><form class="inlineform approve-search-form${view.enQ?' has-clear':''}" data-f="enSearch">${input('q',view.enQ||'','搜索学员 / 城市 / 项目 / 原因')}${view.enQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="enQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form></div></div>`+overviewHtml+(enPg.slice.length?`<div class="tblwrap approve-table-wrap"><table class="cms-table approve-table"><thead><tr>${batchOn?`<th style="width:36px"><input type="checkbox" data-ba-all="${esc(pageEligible.join(','))}" ${pageAllSel?'checked':''} ${pageEligible.length?'':'disabled'} aria-label="全选当前页可分班学员"></th>`:''}<th>学员 / 岗位 / 城市</th><th>报名项目与席位</th><th style="width:150px">分班 / 签到 / 成绩</th><th style="width:105px">状态</th><th style="width:210px;text-align:right">操作</th></tr></thead><tbody>${enPg.slice.map(e=>{
   const p=db.projects.find(x=>x.id==e.projId)
   const wPos=waitlistPos(e)
   const seatInfo=p?.quota>0?`在训席位上限 ${formalSeatCount(p.id)}/${p.quota} · 候补 ${waitlistQueue(p.id).length}`:''
   let clsMain=e.cls||'未分班',clsHint=''
   if(p?.hasOffline&&e.status==='已通过'&&!e.grad){
    if(!p.classPub){
     if(e.cls){clsMain=`已预分班（${e.cls}）· 待开班${isHQ()?'':' · 待总部开放班次与签到'}`}
     else{clsHint=`已通过 · ${(p.classes||[]).length?'待分班':'待建班/分班'}${isHQ()?'':' · 待总部开放班次与签到'}`}
    }else{
     clsHint=(p.classes||[]).length?(e.signed?'已签到✓':(e.cls?'待签到':'待分班')):'当前 0 班次，请先新建班次'
    }
   }else{clsHint=e.signed?'已签到✓':'未签到'}
   const located = (focusId&&e.id===focusId) || (focusName&&norm(e.name).includes(focusName))
   const pickCell=batchOn?`<td data-lbl="选择">${batchEligibleIds.has(e.id)?`<input type="checkbox" data-ba-pick="${esc(e.id)}" ${selIds.has(e.id)?'checked':''} aria-label="选择 ${esc(e.name)}">`:'<span class="muted">—</span>'}</td>`:''
   return `<tr data-proj-id="${esc(e.projId)}" ${located?'class="row-locate"':''}>${pickCell}<td data-lbl="学员 / 岗位 / 城市"><b>${esc(e.name)}</b><div class="muted" style="font-size:12px">${esc(e.pos)} · ${esc(e.city)} · ${esc(e.at)}</div>${e.cancelReason?`<div class="muted" style="font-size:11.5px;color:#b45309;margin-top:2px">取消原因：${esc(e.cancelReason)}（${esc(e.cancelBy||'发起')}）</div>`:''}</td><td data-lbl="报名项目与席位"><div>${esc(p?.name||e.projId)}</div>${seatInfo?`<small class="muted">${seatInfo}</small>`:''}${p?.hasOffline&&!p.classPub&&isHQ()&&p?.status!=='已结项'?btn('openProjClasses','开放班次与签到','calendar-check','light slim',p.id):''}</td><td data-lbl="分班 / 签到 / 成绩"><div style="font-size:12px">${esc(clsMain)}</div><small class="muted">${clsHint?esc(clsHint)+' · ':''}${e.score!=null?e.score+'分':'待录分'}</small></td><td data-lbl="状态">${statusTag(e.grad?'已闭环':e.status)}${wPos?`<div style="margin-top:4px">${tag('候补 #'+wPos,'orange')}</div>`:''}</td><td data-lbl="操作" class="approve-acts"><div class="row" style="justify-content:flex-end;gap:6px">${enrollmentButtons(e,p)}</div></td></tr>`
  }).join('')}</tbody></table></div>${enPg.barHtml}`:empty('暂无匹配报名记录')))
 }else if(sub=='pubprog'){
  body=section('项目公开进度概览（仅汇总指标，不含学员个人明细）',`<div class="tblwrap"><table class="cms-table"><thead><tr><th>学习项目</th><th>项目状态</th><th>参与方式</th><th style="text-align:right">正式参训 / 结业汇总</th></tr></thead><tbody>${db.projects.map(p=>{const ensAll=db.enrollments.filter(e=>e.projId===p.id&&e.status==='已通过'),grads=ensAll.filter(e=>e.grad).length;return `<tr><td><b>${esc(p.name)}</b></td><td>${tag(flowLabel(p),flowCls(p))}</td><td>${esc(p.signup||'指派制')}</td><td style="text-align:right">${ensAll.length} / ${grads}</td></tr>`}).join('')}</tbody></table></div>`)
 }else if(sub==='calendar'){
  body=projectLoadSubHtml()
 }else if(sub=='resources'){
  body=typeof projectsResourcesTabHtml==='function'?projectsResourcesTabHtml(view.sub==='calendar'?'load':null):empty('排期与讲师模块加载中')
 }else{
  const remAll=(db.remedials||[]).filter(r=>personInScope(r.person)),rf=view.remSrc||'全部',rst=view.remSt||'all',rq=norm(view.remQ||'')
  const remSrcAll=remAll.map(r=>r.src).filter(Boolean)
  const srcList=['全部',...new Set(remSrcAll)]
  const ingN=remAll.filter(r=>!r.done).length,doneN=remAll.filter(r=>r.done).length,ovN=remAll.filter(r=>!r.done&&r.due<today()).length
  const filtered=remAll.filter(r=>{
   const per=people[r.person]||['员工',''],kp=db.kps.find(k=>k.id==r.kp)
   const stOk=rst=='all'||(rst=='done'?r.done:rst=='overdue'?!r.done&&r.due<today():!r.done)
   return (rf=='全部'||r.src==rf)&&stOk&&(!rq||norm((per[0]||'')+(per[1]||'')+(per[2]||'')+(r.kp||'')+(kp?.name||'')+(r.reason||'')).includes(rq))
  })
  const remDirty=rf!=='全部'||rst!=='all'||!!rq
  const pg=paginate(filtered,'remPg',10)
  body=`<div class="kpis"><section class="panel"><div class="muted">进行中补训</div><h1>${ingN}</h1><small>按人 × 知识点追踪</small></section><section class="panel"><div class="muted">已核销关闭</div><h1 style="color:#0cad8f">${doneN}</h1><small>复测或实操达标自动关闭</small></section><section class="panel"><div class="muted">逾期需催办</div><h1 style="color:${ovN?'#d94342':'inherit'}">${ovN}</h1><small>超截止日未核销</small></section><section class="panel"><div class="muted">触发来源</div><h1>${srcList.length-1} 类</h1><small>${esc(srcList.slice(1).join(' / '))}</small></section></div>`+
  section('人 × 知识点统一补训核销',`<div class="between wrap" style="margin-bottom:12px;gap:8px"><div class="row wrap" style="gap:8px"><select data-k="remSrc" aria-label="来源筛选">${srcList.map(o=>`<option ${o==rf?'selected':''}>${esc(o)}</option>`).join('')}</select><select data-k="remSt" aria-label="状态筛选"><option value="all" ${rst=='all'?'selected':''}>全部状态</option><option value="open" ${rst=='open'?'selected':''}>进行中</option><option value="overdue" ${rst=='overdue'?'selected':''}>已逾期</option><option value="done" ${rst=='done'?'selected':''}>已核销</option></select>${remDirty?btn('resetRemFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><div class="row wrap" style="gap:8px"><form class="inlineform prj-search-form${view.remQ?' has-clear':''}" data-f="remSearch">${input('q',view.remQ||'','搜学员 / 门店 / 知识点')}${view.remQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="remQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form>${canCoachManage()?btn('newRemModal','指派补训','plus','primary slim'):''}</div></div>`+(pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:155px">学员 / 岗位</th><th style="min-width:210px">知识点与触发原因</th><th style="width:95px">来源</th><th style="width:100px">截止日</th><th style="width:90px">状态</th><th style="width:175px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(r=>{
   const per=people[r.person]||['员工',''],kp=db.kps.find(k=>k.id==r.kp),ov=!r.done&&r.due<today()
   const canVerify=canCoachManage()&&personInScope(r.person)&&(typeof canManageCorpusPerson!=='function'||canManageCorpusPerson(r.person))
   return `<tr><td><button type="button" class="person-chip" data-a="openPerson" data-v="${r.person}">${esc(per[0])}</button><div class="muted" style="font-size:12px">${esc(per[1])} · ${esc(per[3]||'')}</div></td><td><div class="row" style="gap:6px">${tag(r.kp,'purple')}<b>${esc(kp?.name||r.kp)}</b></div><div class="muted" style="font-size:12px;margin-top:3px">${esc(r.reason)}${r.verifyNote?` · 验收备注：${esc(r.verifyNote)}`:''}</div></td><td>${tag(r.src,r.src=='换版重考'?'orange':r.src=='实操回炉'?'blue':'purple')}</td><td><small style="color:${ov?'#d94342':''}">${esc(r.due)}</small></td><td>${r.done?tag('已核销','teal'):ov?tag('已逾期','red'):tag('进行中','orange')}</td><td style="text-align:right">${r.done?`<small class="muted">${esc(r.doneAt)}${r.evidence==='offline-verify'?' · 线下验收':''}</small>`:`<div class="row" style="justify-content:flex-end;gap:6px">${btn('remindRem','催办','bell','outline slim',r.id)}${canVerify?btn('openVerifyRemModal','验收核销','check-circle-2','primary slim',r.id):''}</div>`}</td></tr>`
  }).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无匹配补训记录')))
 }
 return pageHead('学习项目','统一承载新人训、新品认证、专题考评与课程下发实施。',row(isHQ()?btn('newProjModal','新建学习项目','plus','outline slim'):''))+
 regionScopeBarHtml()+
 `<div class="panel">${row(...(pubOnly?tabs.filter(([k])=>k==='list'):tabs).map(([k,label])=>btn('projSub',label,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function remKpOptionsForPerson(personIdx,defKp=''){
 const p=people[+personIdx]
 const posName=p?p[1]:''
 const matched=posName?(db.kps||[]).filter(k=>Array.isArray(k.positions)&&k.positions.includes(posName)):[]
 const optionsHtml=matched.length
  ? matched.map(k=>`<option value="${k.id}" ${k.id===defKp?'selected':''}>${k.id} · ${esc(k.name)}</option>`).join('')
  : `<option value="">暂无适用知识点</option>`
 const hintHtml=posName
  ? (matched.length
   ? `当前岗位「<b>${esc(posName)}</b>」适用 <b>${matched.length}</b> 个知识点`
   : `<span style="color:#b45309">当前岗位「<b>${esc(posName)}</b>」暂无适用知识点，请先配置 KP 岗位映射后再指派</span>`)
  : '请选择学员'
 return {matched,count:matched.length,posName,optionsHtml,hintHtml}
}
function newRemModal(personArg=''){
 const [personIdx='',defKp='']=String(personArg||'').split('|')
 const validPeople=people.map((p,i)=>({p,i})).filter(({p,i})=>p[1]!=='总部运营'&&p[1]!=='区域培训老师'&&personInScope(i))
 const initIdx=validPeople.some(x=>String(x.i)===String(personIdx))?String(personIdx):String(validPeople[0]?.i??'')
 const kpInfo=remKpOptionsForPerson(initIdx,defKp)
 openModal('指派补训任务（人 × 知识点）',`<form data-f="addRem">${field('搜索筛选学员（支持姓名 / 工号 / 门店）',`<input type="search" data-k="remPersonQ" placeholder="输入关键词过滤下方学员下拉…" autocomplete="off">`)}${field('学员 *',`<select name="person" data-rem-person-sel data-k="remPersonChange">${validPeople.map(({p,i})=>{const eid=typeof empIdFor==='function'?empIdFor(i):'';return `<option value="${i}" ${String(i)===initIdx?'selected':''}>${esc(p[0])} · ${esc(p[1])} (${esc(p[2]||'')})${eid?' · '+esc(eid):''}</option>`}).join('')}</select>`)}${field('关联知识点 *',`<select name="kp" data-rem-kp-sel>${kpInfo.optionsHtml}</select><small id="remKpHint" class="muted" style="display:block;margin-top:4px;font-size:12px">${kpInfo.hintHtml}</small>`)}${field('触发来源',select('src',['错题专项','换版重考','入店辅导补训','实操回炉','随堂小测补训'],defKp?'入店辅导补训':'错题专项'))}${field('截止日期',input('due',new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),'','date'))}${field('补训说明 *',area('reason','','说明需补学的口径或实操项',2))}<button class="primary full spacing" data-rem-submit ${kpInfo.count===0?'disabled':''}>创建并下发补训</button></form>`)
}
function addRem(f){
 if(!canCoachManage())return toast('当前角色无权指派补训')
 if(!people[+f.person]||!personInScope(+f.person))return toast('目标学员不在当前管理范围')
 if(!db.kps.some(k=>k.id===f.kp&&k.positions.includes(people[+f.person][1])))return toast('请核对学员和适用岗位')
 const id=nextSeqId(db.remedials,'RM-')
 const r={id,person:+f.person,kp:f.kp,src:f.src,reason:f.reason.trim()||'定向巩固补训',due:f.due||today(),done:false,doneAt:''}
 r.targets=remTargets(r).filter(t=>assetCurrent(t)&&personAllows(doc(t.kb??t.k),r.person))
 if(r.src==='实操回炉')r.targets=r.targets.filter(t=>classOf(t.id).published!==false&&members(classOf(t.id)).includes(r.person)).slice(0,1)
 if(!r.targets.length)return toast('请先配置有效的复测题或实操课')
 return commitWorkflow(()=>{
  db.remedials.unshift(r)
  db.notices.unshift({text:'补训任务 · '+r.kp+' · '+r.reason,recipient:r.person,page:'learn'})
  if(typeof syncRemedialTask==='function')syncRemedialTask(r)
 },()=>{closeModal();render(true);toast('已下发补训任务 '+id)})
}

function openVerifyRemModal(remId){
 const r=(db.remedials||[]).find(x=>x.id===remId)
 if(!r||r.done)return toast('该补训任务不存在或已核销')
 if(!(isHQ()||isManager()||isRegional())||!canCoachManage()||!personInScope(r.person)||(typeof canManageCorpusPerson==='function'&&!canManageCorpusPerson(r.person))){
  return toast('当前角色无权验收核销该员工的补训任务')
 }
 const per=people[r.person]||['员工',''],kp=db.kps.find(k=>k.id===r.kp)
 openModal('线下带教验收核销 · '+r.id,
  `<div class="summary" style="margin-top:0"><b>${esc(per[0])}（${esc(per[1])} · ${esc(per[2]||'')}）</b><p style="margin:6px 0 0">补训知识点：<b>${esc(r.kp)} · ${esc(kp?.name||'')}</b> · 来源：${esc(r.src)}<br><small class="muted">原因：${esc(r.reason)}</small></p></div>`+
  `<form data-f="confirmVerifyRem"><input type="hidden" name="remId" value="${esc(r.id)}">${field('线下验收备注 *',area('verifyNote','已完成店长/带教导师现场口头抽查与实操复核，确认掌握标准口径与红线。','请填写线下带教验收情况与核销依据',3))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="submit" class="primary">确认验收核销</button></div></form>`)
}
function confirmVerifyRem(f){
 const remId=String(f.remId||'').trim()
 const r=(db.remedials||[]).find(x=>x.id===remId)
 if(!r||r.done)return toast('该补训任务不存在或已核销')
 if(!(isHQ()||isManager()||isRegional())||!canCoachManage()||!personInScope(r.person)||(typeof canManageCorpusPerson==='function'&&!canManageCorpusPerson(r.person))){
  return toast('当前角色无权验收核销该员工的补训任务')
 }
 const note=String(f.verifyNote||'').trim()
 if(!note)return toast('请填写线下验收备注')
 return commitWorkflow(()=>{
  Object.assign(r,{done:true,doneAt:today(),evidence:'offline-verify',verifyNote:note,verifiedBy:whoAmI()})
  if(typeof syncRemedialTaskDone==='function')syncRemedialTaskDone(r.id,'offline-verify')
  db.notices.unshift({text:`补训已线下验收核销 · ${r.kp}（${note.slice(0,36)}）`,recipient:r.person,page:'learn'})
 },()=>{closeModal();render(true);toast(`已完成补训 ${r.id} 线下验收核销 ✓`)})
}

function newProjModal(seed={}){return openProjectForm(seed)}
function closeProjModal(pid){
 if(!isHQ())return toast('仅总部运营可操作')
 const p=db.projects.find(x=>x.id==pid)
 if(!p)return
 const goal=projectGoalOf(p),met=goal.dir==='低'?goal.current<=goal.target:goal.current>=goal.target
 openModal('项目结项与调优 · '+p.id,`<div class="summary"><b>${esc(p.name)}</b><p>目标指标：${esc(goal.name)}（基线 ${goal.base}% → 目标 ${goal.target}% → 当前 ${goal.current}%）</p></div><form data-f="closeProject"><input type="hidden" name="pid" value="${pid}">${field('结项决策 *',select('decision',['达标复制推广至全国','未达标 · 发起定向回炉补训','业务变更 · 终止归档'],met?'达标复制推广至全国':'未达标 · 发起定向回炉补训'))}${field('复盘说明 *',area('note','','总结前后指标变化、高频错题与下一步动作',3))}<button class="primary full spacing">确认结项</button></form>`)
}
function viewProjectDetail(pid){
 const p=db.projects.find(x=>x.id===pid)
 if(!p)return toast('未找到学习项目')
 const m=projectEffectMetrics(p),stale=projectReviewStale(p)
 const ens=db.enrollments.filter(e=>e.projId===p.id&&e.status!=='已取消')
 const rows=[
  ['真实报名（排除已取消）',m.total+' 人'],['审批通过率',m.approvalRate+'（'+m.approved+'/'+m.total+'）'],
  ['分班率',m.assignRate+'（'+m.assigned+'/'+m.approved+'）'],['签到率',m.signRate+'（'+m.signed+'/'+m.approved+'）'],
  ['考试通过率',m.examPassRate+(m.examAttempts?'（'+m.examAttempts+' 次作答）':'')],['结业率',m.gradRate+'（'+m.grads+'/'+m.approved+'）'],
  ['有效资料 / 试题比',(m.validDocs+'/'+m.docTotal+' 篇')+' · '+(m.validPaper+'/'+m.paperTotal+' 题')]
 ]
 const card=(label,val,spanAll=false)=>`<div class="subcard pf-detail-kpi"${spanAll?' style="grid-column:1/-1"':''}><small class="muted">${esc(label)}</small><b>${esc(val)}</b></div>`
 openModal('学习项目详情 · '+p.id,`<div class="row wrap" style="gap:6px;margin-bottom:10px">${tag(flowLabel(p),flowCls(p))}${tag(p.sub||p.type||'未分类','orange')}${tag(p.signup||'指派制',p.signup==='报名制'?'blue':'gray')}${p.hasOffline&&!p.classPub?tag('班次尚未开放','orange'):''}${stale?tag('源知识换版待复核','red'):''}</div><h3 style="margin:0 0 6px">${esc(p.name)}</h3><p class="muted">周期：${esc(p.start||'—')} ~ ${esc(p.due)} · 覆盖：${esc((p.positions||[]).join('、'))}${p.stores?.length?' · 门店：'+esc(p.stores.join('、')):''}</p><div class="kpis pf-detail-kpis">${rows.map(([l,v],i)=>card(l,v,rows.length%2===1&&i===rows.length-1)).join('')}</div>${m.docTotal===0&&m.paperTotal===0?'<p class="muted" style="font-size:12px;margin:6px 0 0">说明：该项目尚未挂载必学资料或结业考卷，当前结业状态以线下带教/人工核销记录为准。</p>':''}${p.hasOffline?classOverviewBarHtml(p,{hideOpen:true,hideName:true}):''}<div class="row spacing">${isHQ()?btn('editProj','编辑项目','pencil-line','outline',p.id):''}${isHQ()&&p.hasOffline&&!p.classPub&&p.status!=='已结项'?btn('openProjClasses','开放班次与签到','calendar-check','primary',p.id):''}${btn('projSub','报名与候补','users','outline','projects|approve|'+p.id)}${btn('go','看效果','trending-up','outline','effect|'+p.id)}</div>`,true)
 $('.modal')?.classList.add('pf-detail-modal')
}
function closeProject(f){
 if(!isHQ())return toast('仅总部运营可操作')
 const p=db.projects.find(x=>x.id==f.pid)
 if(!p)return
 p.log??=[]
 const note=(f.note||'').trim()
 if(!note)return toast('请填写复盘说明')
 p.status='已结项';p.conclusion=f.decision+' · '+note
 p.log.unshift(today()+' 项目结项：'+p.conclusion)
 if(f.decision.includes('回炉')){
  const tpId='TP-'+String(db.topicsPool.length+1).padStart(2,'0')
  const goal=projectGoalOf(p)
  db.topicsPool.unshift({id:tpId,title:'【回炉补训】'+p.name,src:'项目结项复盘回流',kp:(p.kps||[])[0]||'KP-P01',positions:p.positions||[],metric:goal.name+' 补齐至 '+goal.target+'%',priority:'高',flow:'待评估',projectId:'',note:note,date:today()})
  toast('已结项，并生成回炉课题 '+tpId)
 }else toast('项目已结项归档')
 save();closeModal();render(true)
}

/* ---------- 3. 5 分钟诊断测 & 错题本逐题巩固 ---------- */
function openDiagModal(kpFilter='',opt={}){
 const targetPerson=opt.targetPerson!=null?+opt.targetPerson:db.person
 if(!people[targetPerson])return toast('学员信息不存在')
 const items=diagnosticItems(kpFilter,{...opt,targetPerson})
 if(!items.length)return toast('当前岗位暂无可用题目')
 diagnostic={
  id:crypto.randomUUID(),
  startedAt:new Date().toISOString(),
  actor:whoAmI(),
  person:targetPerson,
  isProxy:opt.targetPerson!=null&&+opt.targetPerson!==db.person,
  stayOnPage:opt.stayOnPage!==undefined?!!opt.stayOnPage:(view.p==='learn'),
  caseId:opt.caseId||'',
  kbId:+(opt.kbId||0),
  items,
  tasks:db.remedials.filter(r=>!r.done&&r.person===targetPerson).map(r=>r.id),
  source:opt.source||'diag',
  signId:opt.signId||''
 }
 const qs=items.map(({q,kp})=>({...q,kp}))
 const isSignQuiz=opt.source==='signoff_quiz'
 const isDocQuiz=opt.source==='doc_quiz'
 const isProxy=opt.source==='coach_proxy'||diagnostic.isProxy
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const kpLabel=kid=>fl&&(typeof kpDisplayName==='function')?kpDisplayName(kid):kid
 const modalTitle=opt.title||(isSignQuiz?`必签随堂小测（${qs.length} 题）`:isDocQuiz?`随堂快测（${qs.length} 题）`:isProxy?`现场摸底代测 · ${people[targetPerson][0]}（${qs.length} 题）`:(kpFilter?`知识点定向复测 · ${kpLabel(kpFilter)}（${qs.length} 题）`:`岗位摸底 / 查漏测（${qs.length} 题）`))
 const subHint=isProxy
  ?`<div class="warn" style="margin:0 0 12px"><b>👤 现场代测对象：${esc(people[targetPerson][0])}（${esc(people[targetPerson][1])} · ${esc(people[targetPerson][2]||'')}）</b><p style="margin:4px 0 0"><b>提示：现场代测提交后将同步更新该员工对应知识点认知分</b>，不会切换你当前的登录身份；交卷后留在入店辅导页并即时刷新诊断行。</p></div>`
  :`<p class="muted">${isSignQuiz?'严格抽取本必签知识与关联知识点考题；交卷后留在当前页查看得分与解析，答错自动入错题本。':isDocQuiz?'优先抽取与当前知识直接绑定的高频考题；交卷后留在当前页查看得分与解析，答错自动入错题本。':'提交后留在当前视图并展示成绩与逐题解析，同步刷新知识点掌握度与补训状态。'}</p>`
 openModal(modalTitle,`${subHint}<form data-f="submitDiag"><input type="hidden" name="qids" value="${qs.map(q=>q.id).join(',')}">${qs.map((q,i)=>{
  const tp=typeof qTypeOf==='function'?qTypeOf(q):'single'
  const isMulti=tp==='multi'
  const tpTag=typeof qTypeLabel==='function'&&tp!=='single'?tag(qTypeLabel(q),qTypeTagColor(q))+' ':''
  return `<div class="question"><h4>${i+1}. ${tag(kpLabel(q.kp),'purple')} ${tpTag}${esc(q.q)}</h4>${q.opts.map((o,k)=>`<label class="choice"><input type="${isMulti?'checkbox':'radio'}" name="dq_${q.id}" value="${k}">${esc(o)}</label>`).join('')}${isMulti?'<small class="muted" style="display:block;margin-top:4px">提示：本题为多选题，请选择全部正确选项</small>':''}</div>`
 }).join('')}<button class="primary full spacing">${isSignQuiz?'提交随堂小测':isDocQuiz?'提交快测查看解析':isProxy?'提交代测并刷新诊断行':'提交答卷'}</button></form>`,true)
}
function mistakeKey(m){return `${m.qid}|${m.kp||''}`}
function ensureMistakeState(focusArg=''){
 if(focusArg!=='__KEEP__'){
  window.__mistakeState={focusKey:String(focusArg||''),revealAll:false,answers:{},submitted:{},revealed:{},passedSession:[]}
  return window.__mistakeState
 }
 window.__mistakeState=window.__mistakeState||{focusKey:'',revealAll:false,answers:{},submitted:{},revealed:{},passedSession:[]}
 if(!window.__mistakeState.revealed)window.__mistakeState.revealed={}
 if(!Array.isArray(window.__mistakeState.passedSession))window.__mistakeState.passedSession=[]
 return window.__mistakeState
}
function openMistakesModal(focusArg=''){
 const st=ensureMistakeState(focusArg)
 const rawList=(db.mistakes?.[db.person]||[]).filter(m=>!m.fixed)
 const passedList=Array.isArray(st.passedSession)?st.passedSession:[]
 if(!rawList.length&&!passedList.length){
  closeModal();return toast('错题本已全部巩固清空')
 }
 const clearedRemKps=[...new Set(passedList.map(x=>x.kp).filter(Boolean))].filter(kp=>{
  const hasLeft=rawList.some(m=>m.kp===kp)
  const hasOpenRem=(db.remedials||[]).some(r=>!r.done&&+r.person===+db.person&&r.kp===kp&&r.src!=='实操回炉'&&r.src!=='情景陪练')
  return !hasLeft&&hasOpenRem
 })
 const flMis=typeof isFrontlineRole==='function'&&isFrontlineRole()
 const kpMisLbl=kid=>flMis&&(typeof kpDisplayName==='function')?kpDisplayName(kid,'知识点'):(kid||'知识点')
 const passedBannerHtml=passedList.length?`<div class="summary" style="margin:0 0 10px">
  <div class="between wrap" style="gap:6px"><b>本次答对已巩固 ✓（${passedList.length} 题）</b>${tag(rawList.length?`剩余 ${rawList.length} 题待巩固`:'错题本已全部清空 🎉','teal')}</div>
  ${passedList.map(item=>`<p style="margin:5px 0 0;font-size:12.5px">${tag(kpMisLbl(item.kp),'purple')} ${esc(item.q||item.qid)} ${tag('答对已巩固 ✓','teal')}${item.revealedBefore?'<span class="muted" style="margin-left:6px">（已参考解析巩固，建议点击定向复测独立验证）</span>':''}</p>`).join('')}
  ${clearedRemKps.map(kp=>`<div class="between wrap" style="gap:8px;margin-top:8px;padding-top:8px;border-top:1px solid #d7e3ff"><span style="font-size:12.5px"><b>${esc(kpMisLbl(kp))}</b> 本点错题已巩固完毕，点此完成定向复测即可核销补训</span>${btn('fixMistake','定向复测核销补训','gauge','primary slim',kp)}</div>`).join('')}
 </div>`:''
 if(!rawList.length){
  return openModal('错题本单题自测巩固',`${passedBannerHtml}<div class="row spacing" style="justify-content:flex-end;margin-bottom:0">${btn('close','完成关闭','check','primary')}</div>`,true)
 }
 const list=st.focusKey?[...rawList.filter(m=>mistakeKey(m)===st.focusKey),...rawList.filter(m=>mistakeKey(m)!==st.focusKey)]:rawList
 const bodyHtml=list.map(m=>{
  const key=mistakeKey(m)
  const isFocus=st.focusKey&&key===st.focusKey
  const q=db.diagQuestions.find(x=>x.id==m.qid),a=doc(m.kb)
  const validQ=!!(q&&questionFor(q,m.kp)&&q.kb===m.kb)
  if(!validQ){
   return `<div class="subcard spacing mistake-card${isFocus?' is-focus':''}"><div class="between wrap" style="gap:6px"><div class="row wrap" style="gap:6px">${tag(kpMisLbl(m.kp),'purple')}${tag('依据待复核','orange')}</div><div class="row wrap" style="gap:6px">${a?btn('doc','查看最新知识','book-open','outline slim',a.id):''}${btn('fixMistake','定向复测','refresh-cw','outline slim',m.kp||'')}${btn('ackStaleMistake','标记已阅已知悉','check','light slim',key)}</div></div><h4 class="spacing">${esc(q?.q||'原关联题库或依据已变更')}</h4><p class="muted">${flMis?'该题关联的知识依据已变更或失效，暂不支持原题重练。请核对最新知识后定向复测，或确认已阅并移出错题本。':`该题关联的知识依据已变更或失效（原引用 KB-${esc(m.kb)}），暂不支持原题重练。请核对最新知识后定向复测，或确认已阅并移出错题本。`}</p></div>`
  }
  const tp=typeof qTypeOf==='function'?qTypeOf(q):'single'
  const isMulti=tp==='multi'
  const picked=st.answers[key]
  const pickedArr=Array.isArray(picked)?picked:(picked!=null?[+picked]:[])
  const rightArr=typeof qAnsArray==='function'?qAnsArray(q):(Array.isArray(q.ans)?q.ans:[+q.ans])
  const sub=st.submitted[key]
  const isWrong=!!(sub&&sub.attempted&&!sub.ok)
  const isRight=!!(sub&&sub.attempted&&sub.ok)
  const isRevealed=!!st.revealed[key]
  const showAns=!!st.revealAll||isRevealed||!!(sub&&sub.attempted)
  const opts=Array.isArray(q.opts)&&q.opts.length?q.opts:[]
  const optsHtml=opts.length
   ?`<div class="column" style="gap:6px;margin-top:8px">${opts.map((o,i)=>{
     const sel=isMulti?pickedArr.includes(i):picked===i
     const cls=['choice','mistake-opt']
     if(sel)cls.push('is-selected')
     if(sub&&sub.attempted&&rightArr.includes(i))cls.push('correct')
     else if(isWrong&&sel&&!rightArr.includes(i))cls.push('incorrect')
     return `<button type="button" class="${cls.join(' ')}" data-a="pickMistakeOpt" data-v="${esc(key+'|'+i)}"><b>${tp==='bool'?(i===0?'对':'错'):('ABCD'[i]||i+1)}</b><span>${esc(o)}</span></button>`
    }).join('')}</div><div class="row wrap" style="gap:8px;margin-top:10px">${btn('submitMistakeRetry','提交本题作答','check','primary slim',key)}${!showAns?btn('revealMistakeOne','查看参考答案与解析','eye','outline slim',key):''}${isWrong?tag('答错未核销 · 请再巩固','red'):''}${isRight?tag('答对已核销','teal'):''}</div>`
   :`<div class="row wrap" style="gap:8px;margin-top:8px">${!showAns?btn('revealMistakeOne','先想一想 → 查看参考答案与金牌话术','eye','primary slim',key):''}</div>`
  const ansTextStr=rightArr.map(i=>opts[i]).filter(Boolean).join('；')||'请参照下方金牌话术'
  const ansBlock=showAns?`<div class="mistake-answer-box spacing">${isWrong?`<div class="warn" style="margin-bottom:8px">回答有误，本次未核销。请对照解析与知识原文后再试一次。${a?btn('doc','查看原文','book-open','link blueText',a.id):''}</div>`:(isRevealed&&!sub?.attempted?`<p class="muted" style="margin:0 0 8px;font-size:12px">已展开参考答案，可重新独立作答巩固。</p>`:'')}<p><b>正确做法：</b>${esc(ansTextStr)}</p><p class="muted">解析：${esc(q.why||'暂无解析')}</p>${a?.say?`<div class="speech" style="margin:10px 0 0"><b>${flMis?'示范话术':'示范话术（KB-'+esc(a.id)+'）'}</b><p>${esc(a.say)}</p></div>`:''}</div>`:`<p class="muted" style="margin-top:8px;font-size:12px">已默认隐藏答案与解析，请先独立作答${isMulti?'（多选题需全选正确）':''}或点击展开。</p>`
  return `<div class="subcard spacing mistake-card${isFocus?' is-focus':''}" data-mistake-key="${esc(key)}"><div class="between wrap" style="gap:6px"><div class="row wrap" style="gap:6px">${isFocus?tag('当前重练','blue'):''}${typeof qTypeLabel==='function'&&tp!=='single'?tag(qTypeLabel(q),qTypeTagColor(q)):''}${tag(kpMisLbl(m.kp),'purple')}${tag('未巩固','red')}</div>${btn('fixMistake',flMis?'本点定向复测':'KP 定向复测','gauge','link blueText',m.kp)}</div><h4 class="spacing">${esc(q.q)}</h4>${optsHtml}${ansBlock}</div>`
 }).join('')
 const headBar=`${passedBannerHtml}<div class="between wrap" style="gap:8px;margin-bottom:8px"><small class="muted">共 <b>${list.length}</b> 道未巩固错题 · 默认遮答案自测，选对后自动核销（错答不会核销）</small>${btn('toggleMistakeRevealAll',st.revealAll?'隐藏全部答案 / 解析':'查看全部答案 / 解析',st.revealAll?'eye-off':'eye','outline slim')}</div>`
 openModal('错题本单题自测巩固',headBar+bodyHtml,true)
}

/* ---------- 4. 人员与效果大盘（效果大盘 / 人员与就绪度 / 全员错题集） ---------- */
function trendSvg(p){
 const goal=projectGoalOf(p),trend=projectTrendOf(p)
 const b=trend.before,a=trend.after.length?[...trend.after.slice(0,-1),goal.current]:[goal.current],ctrl=trend.control
 const exp=[...b,...a],cLine=[...b.slice(0,4),...ctrl]
 const w=560,h=190,pl=38,pr=16,pt=18,pb=26
 const all=[...exp,...cLine,goal.target]
 const mn=Math.max(0,Math.floor(Math.min(...all)-5)),mx=Math.min(100,Math.ceil(Math.max(...all)+5))
 const X=i=>pl+i*(w-pl-pr)/(exp.length-1),Y=v=>pt+(h-pt-pb)*(1-(v-mn)/(mx-mn||1))
 const poly=(arr,color,dash='')=>`<polyline fill="none" stroke="${color}" stroke-width="2.5" ${dash?'stroke-dasharray="5 4"':''} points="${arr.map((v,i)=>X(i)+','+Y(v)).join(' ')}"/>`+arr.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="3.2" fill="${color}"/>`).join('')
 const cutX=X(b.length-1)+14
 return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px;height:auto">
  ${[0,1,2,3].map(k=>{const v=Math.round(mn+(mx-mn)*k/3);return `<line x1="${pl}" x2="${w-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#edf1f7"/><text x="${pl-8}" y="${Y(v)+4}" font-size="11" fill="#8995a8" text-anchor="end">${v}%</text>`}).join('')}
  <line x1="${pl}" x2="${w-pr}" y1="${Y(goal.target)}" y2="${Y(goal.target)}" stroke="#0cad8f" stroke-dasharray="3 3"/><text x="${w-pr}" y="${Y(goal.target)-5}" font-size="10" fill="#0cad8f" text-anchor="end">目标线 ${goal.target}%</text>
  <line x1="${cutX}" x2="${cutX}" y1="${pt}" y2="${h-pb}" stroke="#ff6600" stroke-dasharray="4 3"/><text x="${cutX+4}" y="${pt+10}" font-size="11" fill="#ff6600">培训开始</text>
  ${poly(cLine,'#9aa7bb',true)}${poly(exp,'#f35d13',false)}
  ${exp.map((_,i)=>`<text x="${X(i)}" y="${h-6}" font-size="10" fill="#8995a8" text-anchor="middle">W${i+1}</text>`).join('')}
 </svg><div class="row muted" style="font-size:12px"><span><b style="color:#f35d13">━</b> 参训门店（${goal.base}% → ${goal.current}%）</span><span><b style="color:#9aa7bb">┅</b> 对照组</span><span><b style="color:#0cad8f">┅</b> 目标线</span></div>`
}

/* ---------- 4. 员工 5 维双圈能力雷达图 + 人员与效果大盘 ---------- */
function evalDimsOf(){return db.evalDims?.length?db.evalDims:DEFAULT_EVAL_DIMS}
function drillMatchesDim(c,d){
 if(!c||!d)return false
 const dr=typeof drillById==='function'?drillById(c.drillId):(db.drills||[]).find(x=>x.id===c.drillId)
 const tDims=Array.isArray(dr?.targetDims)?dr.targetDims:(Array.isArray(c.targetDims)?c.targetDims:[])
 if(tDims.includes(d.dk))return true
 const kps=[...(Array.isArray(dr?.kps)?dr.kps:[]),...(Array.isArray(c.kps)?c.kps:[]),...(c.kp?[c.kp]:[])]
 return kps.some(k=>(d.kps||[]).includes(k))
}
function personRadarItems(idx){
 const dims=evalDimsOf()
 const hasCog=!!(db.readiness?.[+idx]?.scores&&Object.keys(db.readiness[+idx].scores).length)
 const scores=hasCog?db.readiness[+idx].scores:{}
 const field=db.fieldScores?.[+idx]||{}
 const hasField=Object.keys(field).length>0
 const rdyVal=typeof calcReadiness==='function'?calcReadiness(idx).val:null
 const activeCorpus=typeof corpusSignalsList==='function'
  ?corpusSignalsList().filter(x=>+x.personIdx===+idx&&x.disputeStatus!=='pending'&&x.disputeStatus!=='accepted'&&x.mustHitRate!=null&&Number.isFinite(+x.mustHitRate))
  :[]
 const hasCorpus=activeCorpus.length>0
 const coachingList=Array.isArray(db.coaching)?db.coaching:[]
 const hasDrill=coachingList.some(c=>+c.person===+idx&&Number.isFinite(+c.score))
 if((+idx===9&&!hasCog&&!hasCorpus&&!hasDrill)||(!hasCog&&!hasCorpus&&!hasField&&!hasDrill)){
  return dims.map(d=>({dk:d.dk,label:d.name,weight:d.weight,val:null,innerVal:null,target:d.target||76,gap:false,untested:true,hasCorpusDemo:false,cogVal:null,drillVal:null,innerSource:'none'}))
 }
 return dims.map(d=>{
  const kpVals=d.kps.map(k=>scores[k]).filter(v=>v!=null&&Number.isFinite(+v)).map(Number)
  const cogAvg=kpVals.length?Math.round(kpVals.reduce((a,b)=>a+b,0)/kpVals.length):(rdyVal!=null?rdyVal:null)
  const dimDrills=coachingList.filter(c=>+c.person===+idx&&Number.isFinite(+c.score)&&drillMatchesDim(c,d))
  const drillAvg=dimDrills.length?Math.round(dimDrills.reduce((s,c)=>s+Math.max(0,Math.min(100,+c.score)),0)/dimDrills.length):null
  const outer=(cogAvg!=null&&drillAvg!=null)?Math.round(cogAvg*0.7+drillAvg*0.3):(cogAvg!=null?cogAvg:drillAvg)
  const dimCorpus=activeCorpus.filter(x=>d.kps.includes(x.kp))
  const hasCorpusDemo=dimCorpus.some(x=>x.isDemoSlot!==false)
  const corpusAvg=dimCorpus.length?Math.round(dimCorpus.reduce((s,x)=>s+Math.max(0,Math.min(100,+x.mustHitRate)),0)/dimCorpus.length):null
  const baseInner=field[d.dk]!=null&&Number.isFinite(+field[d.dk])?Math.round(field[d.dk]):null
  const inner=corpusAvg!=null?corpusAvg:baseInner
  const untested=outer==null&&inner==null
  const gap=outer!=null&&inner!=null&&(outer-inner>=15)
  return {dk:d.dk,label:d.name,weight:d.weight,val:outer,innerVal:inner,target:d.target||76,gap,untested,hasCorpusDemo,cogVal:cogAvg,drillVal:drillAvg,innerSource:dimCorpus.length?'corpus':(baseInner!=null?'biz_eval':'none')}
 })
}
function groupRadarItems(indices){
 const dims=evalDimsOf()
 const all=indices.map(personRadarItems)
 return dims.map((d,i)=>{
  const outVals=all.map(r=>r[i].val).filter(v=>v!=null)
  const inVals=all.map(r=>r[i].innerVal).filter(v=>v!=null)
  const outAvg=outVals.length?Math.round(outVals.reduce((s,v)=>s+v,0)/outVals.length):null
  const inAvg=inVals.length?Math.round(inVals.reduce((s,v)=>s+v,0)/inVals.length):null
  const gap=outAvg!=null&&inAvg!=null&&(outAvg-inAvg>=15)
  return {dk:d.dk,label:d.name,weight:d.weight,val:outAvg,innerVal:inAvg,target:d.target||76,gap,untested:outAvg==null&&inAvg==null}
 })
}
function renderRadarSeriesSvg(vals,stroke,fill,strokeW,pt){
 const n=vals.length
 const validIdx=vals.map((v,i)=>(v!=null&&Number.isFinite(+v))?i:-1).filter(i=>i>=0)
 if(!validIdx.length)return ''
 if(validIdx.length===n){
  return `<polygon points="${vals.map((v,i)=>pt(i,v).join(',')).join(' ')}" fill="${fill}" stroke="${stroke}" stroke-width="${strokeW}"/>`
 }
 let out=''
 for(let i=0;i<n;i++){
  const j=(i+1)%n
  if(vals[i]!=null&&vals[j]!=null){
   const p1=pt(i,vals[i]),p2=pt(j,vals[j])
   out+=`<line x1="${p1[0]}" y1="${p1[1]}" x2="${p2[0]}" y2="${p2[1]}" stroke="${stroke}" stroke-width="${strokeW}" stroke-linecap="round"/>`
  }
 }
 validIdx.forEach(i=>{const p=pt(i,vals[i]);out+=`<circle cx="${p[0]}" cy="${p[1]}" r="3.4" fill="${stroke}"/>`})
 vals.forEach((v,i)=>{
  if(v==null||!Number.isFinite(+v)){
   const p=pt(i,50)
   out+=`<circle class="radar-untested-point" cx="${p[0]}" cy="${p[1]}" r="4" fill="#fff" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="2.5 2"/>`
  }
 })
 return out
}
function renderDualRadarSvg(items,opt={}){
 const n=items.length,W=opt.w||300,H=opt.h||260,cx=W/2,cy=H/2+4,R=opt.r||86
 if(!n)return '<p class="muted">暂无评价维度</p>'
 const safeVal=v=>v==null?0:Math.max(0,Math.min(100,+v||0))
 const pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n,rr=R*safeVal(v)/100;return [+(cx+rr*Math.cos(a)).toFixed(1),+(cy+rr*Math.sin(a)).toFixed(1)]}
 const grid=[25,50,75,100].map(g=>`<polygon points="${items.map((_,i)=>pt(i,g).join(',')).join(' ')}" fill="none" stroke="#e9edf4" stroke-width="1"/>`).join('')
 const axes=items.map((_,i)=>{const p=pt(i,100);return `<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="#e9edf4"/>`}).join('')
 const tgt=`<polygon points="${items.map((it,i)=>pt(i,it.target).join(',')).join(' ')}" fill="none" stroke="#98a2b3" stroke-width="1.3" stroke-dasharray="4 3"/>`
 const hasAnyOuter=items.some(it=>it.val!=null)
 const hasAnyInner=items.some(it=>it.innerVal!=null)
 const outer=renderRadarSeriesSvg(items.map(it=>it.val),'#2b6fe0','rgba(43,111,224,.12)',1.8,pt)
 const inner=renderRadarSeriesSvg(items.map(it=>it.innerVal),'#f35d13','rgba(243,93,19,.22)',2.2,pt)
 const allUntested=!hasAnyOuter&&!hasAnyInner
 const centerHint=allUntested?`<g><rect x="${cx-36}" y="${cy-12}" width="72" height="24" rx="12" fill="#f3f5f9" stroke="#d5dce8"/><text x="${cx}" y="${cy+1}" font-size="11" fill="#6b788e" font-weight="600" text-anchor="middle" dominant-baseline="middle">未测评</text></g>`:''
 const dots=items.map((it,i)=>{
  const a=-Math.PI/2+i*2*Math.PI/n,cos=Math.cos(a)
  const lp=pt(i,116)
  const anchor=cos>0.25?'start':cos<-0.25?'end':'middle'
  return `<text x="${lp[0]}" y="${lp[1]}" font-size="11.5" fill="${it.untested?'#8c98ad':it.gap?'#c8323a':'#4f5e75'}" font-weight="${it.gap?'700':'500'}" text-anchor="${anchor}" dominant-baseline="middle">${esc(it.label)}</text>`
 }).join('')
 const showCorpusLegend=opt.corpusLegend||items.some(it=>it.hasCorpusDemo)
 const legendInner=showCorpusLegend?'内圈：实战评估（外部语料分析（示例）+ 业务评估）':'实战评估分（橙内圈）'
 const legendOuter=showCorpusLegend?'外圈：学/考与演练（本系统实时）':'学/考与演练就绪度（蓝外圈）'
 const hasPartialNull=items.some(it=>(it.val!=null||it.innerVal!=null)&&(it.val==null||it.innerVal==null))
 const untestedLegend=hasPartialNull?'<span><i style="border:1.5px dashed #94a3b8;background:#fff"></i>空心虚线点：该维度未测评</span>':''
 return `<div class="radar-box"><svg viewBox="-30 -10 ${W+60} ${H+20}" style="width:100%;max-width:${W+16}px;height:auto">${grid}${axes}${tgt}${outer}${inner}${dots}${centerHint}</svg><div class="radar-legend"><span><i style="background:#2b6fe0"></i>${esc(legendOuter)}</span><span><i style="background:#f35d13"></i>${esc(legendInner)}</span><span><i style="background:#98a2b3"></i>${esc(opt.baseLabel||'岗位目标线（全城标尺）')}（虚线）</span>${untestedLegend}</div></div>`
}
function dimScoreTableHtml(items,baseLabel='标尺',opt={}){
 const comp=opt.compliance
 const fl=typeof isFrontlineRole==='function'&&isFrontlineRole()
 return `<div class="tblwrap radar-tbl-wrap"><table class="cms-table radar-tbl"><thead><tr><th>能力维度</th><th style="width:54px">权重</th><th style="width:62px">学/考</th><th style="width:62px">实战</th><th style="width:68px">${esc(baseLabel)}</th><th style="width:82px">诊断</th></tr></thead><tbody>${items.map(it=>{
  const status=(it.dk==='d5'&&comp?.level==='red')?tag('红灯待纠偏','red'):(it.dk==='d5'&&comp?.level==='yellow')?tag('黄灯需关注','orange'):it.untested?tag('未测评','gray'):it.gap?tag(fl?'学考已过 · 实战待练':'凹角预警','red'):((it.innerVal??it.val)>=it.target?tag('达标','teal'):tag('待提升','orange'))
  return `<tr><td data-label="能力维度"><b>${esc(it.label)}</b></td><td data-label="权重"><small class="muted">${it.weight}%</small></td><td data-label="学/考">${it.val!=null?`<b style="color:#2b6fe0">${it.val}</b>`:'<span class="muted">未测评</span>'}</td><td data-label="实战">${it.innerVal!=null?`<b style="color:${it.gap?'#d94342':'#f35d13'}">${it.innerVal}</b>`:'<span class="muted">未测评</span>'}</td><td data-label="${esc(baseLabel)}"><small class="muted">${it.target}</small></td><td data-label="诊断">${status}</td></tr>`
 }).join('')}</tbody></table></div>`
}

function personBaselineInfo(idx,mode='national'){
 const p=people[+idx]
 const dims=evalDimsOf()
 const defaultMap={}
 dims.forEach(d=>{defaultMap[d.dk]=d.target||76})
 if(!p||mode!=='store'){
  return {mode:'national',label:'岗位目标线（全城标尺）',shortLabel:'目标线',map:defaultMap,hasSample:true,count:0,note:'',isNoStore:false}
 }
 const noStore=typeof isNoStorePerson==='function'?isNoStorePerson(idx):false
 const allStaff=typeof statsStaffIndices==='function'?statsStaffIndices():people.map((_,i)=>i)
 const peerIndices=noStore
  ?allStaff.filter(i=>people[i]?.[1]===p[1])
  :allStaff.filter(i=>people[i]?.[2]===p[2])
 const peersWithScore=peerIndices.filter(i=>{
  const it=personRadarItems(i)
  return it.some(x=>x.innerVal!=null||x.val!=null)
 })
 if(noStore){
  if(peersWithScore.length>=2){
   const grp=groupRadarItems(peersWithScore)
   const map={}
   grp.forEach(g=>{map[g.dk]=g.innerVal!=null?g.innerVal:g.target})
   return {mode:'store',label:'同岗位均值（无固定门店）',shortLabel:'同岗位均值',map,hasSample:true,count:peersWithScore.length,note:`按同岗位 ${peersWithScore.length} 人聚合（无固定门店）`,isNoStore:true}
  }
  return {mode:'store',label:'目标标尺',shortLabel:'目标标尺',map:defaultMap,hasSample:false,count:peersWithScore.length,note:'暂无同岗位均值样本，已回退目标标尺',isNoStore:true}
 }
 if(peersWithScore.length>=2){
  const grp=groupRadarItems(peersWithScore)
  const map={}
  grp.forEach(g=>{map[g.dk]=g.innerVal!=null?g.innerVal:g.target})
  return {mode:'store',label:'本店均值',shortLabel:'本店均值',map,hasSample:true,count:peersWithScore.length,note:`按本店 ${peersWithScore.length} 人实时聚合`,isNoStore:false}
 }
 return {mode:'store',label:'目标标尺',shortLabel:'目标标尺',map:defaultMap,hasSample:false,count:peersWithScore.length,note:'本店有效样本不足，已回退目标标尺',isNoStore:false}
}

function personCoachActionBtnsHtml(idx){
 if(!canCoachManage())return ''
 const p=people[idx]||[]
 const openCase=(db.storeCases||[]).find(c=>c.store===p[2]&&c.stage!=='已结项')
 return btn('coachForPerson','记巡店观察','notebook-pen','outline slim',idx)+
  (openCase?btn('openCoachCase','打开本店辅导档案','building-2','outline slim',openCase.id):'')+
  btn('newRemForPerson','指派补训','plus','primary slim',idx)+
  btn('asPerson','切换学员视角','arrow-right','outline slim',idx)
}
function openPersonModal(idx){
 const p=people[idx]
 if(!p)return
 if(['tech','support'].includes(whoAmI()))return toast('当前角色仅可查看省 / 店聚合统计，不开放个人明细')
 if(isManager()&&!managerStores().includes(p[2]))return toast('仅可查看管理门店内员工档案')
 if(isRegional()&&!regionMatch(p[3]||'',myRegion()))return toast('仅可查看本大区人员档案')
 if(['sales','testdrive','dcc','delivery','service','parts'].includes(whoAmI())&&+idx!==+db.person)return toast('仅可查看本人档案')
 const rdy=calcReadiness(idx)
 const pBaseMode=view.personRadarBase==='store'?'store':'national'
 const baseInfo=personBaselineInfo(idx,pBaseMode)
 const rawRadar=personRadarItems(idx)
 const radar=rawRadar.map(it=>({...it,target:baseInfo.map[it.dk]??it.target}))
 const concave=radar.filter(x=>x.gap)
 const capScore=typeof personPracticeScoreOf==='function'?personPracticeScoreOf(idx):null
 const comp=typeof personComplianceOf==='function'?personComplianceOf(idx):null
 const sigs=typeof corpusSignalsList==='function'?corpusSignalsList().filter(x=>+x.personIdx===+idx&&x.disputeStatus!=='accepted'):[]
 const firstSig=sigs[0]||null
 const winTxt=firstSig&&typeof corpusTimeWindowText==='function'?corpusTimeWindowText(firstSig):''
 const storeDisp=typeof personStoreDisplay==='function'?personStoreDisplay(idx):(p[2]||'')
 const mis=(db.mistakes?.[idx]||[]).filter(m=>!m.fixed)
 const ens=db.enrollments.filter(e=>e.person==idx&&e.status!=='已取消')
 const rems=(db.remedials||[]).filter(r=>r.person==idx)
 const manualWeak=(db.personWeakNotes?.[idx]||[])
 const storeLogs=(db.storeCoaching||[]).filter(s=>s.target&&s.target.includes(p[0]))
 const storeBaseBtnLabel=(typeof isNoStorePerson==='function'&&isNoStorePerson(idx))?'同岗位均值':'本店均值'
 const radarBaseToggle=`<div class="row wrap" style="gap:6px">${btn('personRadarBase','全城标尺','','chip '+(pBaseMode==='national'?'selected':''),idx+'|national')}${btn('personRadarBase',storeBaseBtnLabel,'','chip '+(pBaseMode==='store'?'selected':''),idx+'|store')}</div>`
 const evCompareSec=sigs.length?`<div class="subcard spacing"><h4>外部语料证据与对照（示例）${winTxt?` <small class="muted" style="font-weight:400">${esc(winTxt)}</small>`:''}</h4>${sigs.map(sg=>{const kpObj=db.kps.find(k=>k.id===sg.kp);const sc=complianceLightOf(sg);return `<div class="corpus-modal-sig"><div class="row wrap" style="gap:6px;margin-bottom:4px">${tag(sg.kp,'purple')}<b>${esc(kpObj?.name||'')}</b>${complianceBadgeHtml(sc)}<small class="muted">抽检 ${sg.sampleCount||0} 通 · 命中 ${sg.mustHitRate}%</small></div>${sg.excerpt?`<p class="corpus-excerpt-inline">脱敏摘录：${esc(sg.excerpt)}</p>`:''}${typeof corpusCasesCompareHtml==='function'?corpusCasesCompareHtml(sg):''}${typeof corpusTagsStripHtml==='function'?corpusTagsStripHtml(sg):''}</div>`}).join('')}</div>`:''
 const weakNotesSec=`<div class="subcard spacing"><div class="between wrap"><h4>入店辅导标注短板与巡店记录 (${manualWeak.length+storeLogs.length})</h4>${canCoachManage()?btn('editPersonWeakModal','+ 标注/编辑短板','pencil-line','outline slim','|'+idx):''}</div>${manualWeak.length?manualWeak.map(w=>`<div class="row wrap" style="gap:6px;margin-top:6px;font-size:12.5px">${tag('入店辅导标注','orange')}${w.kp?tag(w.kp,'purple'):''}<b>${esc(w.subPoint||w.note||'现场薄弱项')}</b>${w.note&&w.subPoint?`<span class="muted">· ${esc(w.note)}</span>`:''}<small class="muted">（${esc(w.by||'培训老师')} · ${esc(w.at||'')}）</small></div>`).join(''):''}${storeLogs.length?storeLogs.map(s=>`<div class="row wrap" style="gap:6px;margin-top:6px;font-size:12.5px">${tag('巡店观察','blue')}${s.kp?tag(s.kp,'purple'):''}<span>${esc(s.customSub||s.subPoint||s.obs.slice(0,36))}</span><small class="muted">（${esc(s.date)}）</small></div>`).join(''):''}${!manualWeak.length&&!storeLogs.length?'<p class="muted" style="margin-top:6px">暂无入店辅导标注或巡店观察记录</p>':''}</div>`
 openModal(`人员档案 · ${p[0]}（${p[1]}）`,
  `<div class="between wrap spacing"><div><div class="row wrap" style="gap:6px">${tag(p[1],'blue')}${tag(p[3]||'全国','gray')}${capScore!=null?tag('实战综合 '+capScore+' 分',capScore>=75?'teal':'orange'):tag('未测评','gray')}${comp?complianceBadgeHtml(comp):''}<small class="muted">${esc(storeDisp)} · 入职 ${p[4]||'-'} 天</small></div>${comp?`<div class="muted" style="font-size:11.5px;margin-top:4px">主轨能力分与副轨合规灯号解耦 · ${esc(comp.summaryText||'')}</div>`:''}</div><div class="row wrap" style="gap:6px">${btn('openPersonPage','整页双栏档案 ↗','maximize-2','outline slim',idx)}${personCoachActionBtnsHtml(idx)}</div></div>`+
  `<div class="subcard spacing"><div class="between wrap" style="gap:8px"><h4>5 维双圈能力雷达与各维度评分</h4>${radarBaseToggle}</div>${baseInfo.note||winTxt?`<div class="muted" style="font-size:11.5px;margin-top:4px">${baseInfo.note?esc(baseInfo.note):''}${baseInfo.note&&winTxt?' · ':''}${winTxt?esc(winTxt):''}</div>`:''}<div class="radar-grid spacing" style="margin-bottom:0">${renderDualRadarSvg(radar,{w:270,h:238,r:82,baseLabel:baseInfo.label})}${dimScoreTableHtml(radar,baseInfo.shortLabel,{compliance:comp})}</div>${concave.length?`<div class="warn" style="margin-top:10px">凹角预警：<b>${esc(concave.map(c=>c.label).join('、'))}</b> 理论学考已达标但现场实战偏低（差 ≥15 分），建议安排情景演练或入店带教。</div>`:''}${typeof personEvalIssuesPanelHtml==='function'?personEvalIssuesPanelHtml(idx,{isSelf:['sales','testdrive','dcc','delivery','service','parts'].includes(whoAmI())&&+idx===+db.person,compact:true}):''}</div>`+
  evCompareSec+
  `<div class="subcard spacing"><h4>各知识点就绪度（均值：${rdy.val!=null?rdy.val+' 分':'待摸底'}）</h4>${rdy.items.length?rdy.items.map(x=>`<div style="margin-top:8px"><div class="between"><span>${tag(x.kid,'purple')} ${esc(x.kp.name)}</span><b>${x.val} / ${x.kp.passScore} 分</b></div><div class="progress"><i style="width:${x.val}%;background:${x.pass?'#0cad8f':x.val>=65?'#ed8b2d':'#d94342'}"></i></div></div>`).join(''):'<p class="muted" style="margin-top:6px">尚未完成线上摸底测（可由实战分与入店辅导标注补齐画像）</p>'}</div>`+
  weakNotesSec+
  `<div class="twocol">`+
  `<div class="subcard"><h4>未巩固错题 (${mis.length})</h4>${mis.length?mis.map(m=>{const q=db.diagQuestions.find(x=>x.id==m.qid);return `<p style="font-size:12.5px;margin-top:6px">${tag(m.kp,'red')} ${esc(q?.q||m.qid)}</p>`}).join(''):'<p class="muted" style="margin-top:6px">暂无未巩固错题</p>'}</div>`+
  `<div class="subcard"><h4>参训项目与补训 (${ens.length+rems.length})</h4>${ens.map(e=>{const pr=db.projects.find(x=>x.id==e.projId);return `<p style="font-size:12.5px;margin-top:6px">${tag(e.grad?'已结业':e.status,'blue')} ${esc(pr?.name||e.projId)}${e.score!=null?' · '+e.score+'分':''}</p>`}).join('')}${rems.map(r=>`<p style="font-size:12.5px;margin-top:6px">${tag(r.done?'已核销':'补训中',r.done?'teal':'orange')} ${esc(r.kp)} · ${esc(r.src)}</p>`).join('')||(!ens.length?'<p class="muted" style="margin-top:6px">暂无记录</p>':'')}</div>`+
  `</div>`+
  (typeof personReadHistoryHtml==='function'?personReadHistoryHtml(idx):''),true)
}

function buildKbOpsRows(catFilter='全部',days=0){
 const cutoff=days?new Date(Date.parse(today())-days*864e5).toISOString().slice(0,10):''
 const tree=catalogTree()
 const knownIds=new Set(tree.flatMap(g=>(g.children||[]).map(c=>c.id)))
 const livePool=(typeof live==='function'?live():db.docs.filter(effective))
 const readableDocs=db.docs.filter(a=>!a.archived&&(typeof canRead!=='function'||canRead(a)))
 const buildStat=(id,name,owner,fMatch)=>{
  const allDocs=readableDocs.filter(a=>fMatch(a)&&(!cutoff||a.date>=cutoff))
  const pubDocs=livePool.filter(a=>fMatch(a))
  const expCnt=allDocs.filter(a=>isExpired(a)||isExpiring(a)||isStale(a)).length
  const hits=allDocs.reduce((s,a)=>s+(a.hits||0),0)
  const down=allDocs.reduce((s,a)=>s+(a.down||0),0)
  const ticketsCnt=db.tickets.filter(t=>t.doc&&fMatch({folder:doc(t.doc)?.folder})).length
  const signs=db.signoffs.filter(s=>fMatch({folder:doc(s.kbId)?.folder}))
  const validRates=signs.map(s=>signProgress(s).rate).filter(r=>r!==null)
  const signRate=validRates.length?Math.round(validRates.reduce((acc,r)=>acc+r,0)/validRates.length):null
  const overdueTasks=signs.filter(s=>!s.closed&&s.due<today()&&signProgress(s).rate!==null&&signProgress(s).rate<100).length
  return {id,name,owner,pub:pubDocs.length,total:allDocs.length,hits,down,expCnt,ticketsCnt,signRate,overdueTasks}
 }
 const rows=tree.filter(g=>catFilter==='全部'||g.id===catFilter).map(g=>{
  const fIds=new Set((g.children||[]).map(c=>c.id))
  const rule=dirRuleOf(g.id)
  return buildStat(g.id,g.name,rule.owner,a=>fIds.has(a.folder))
 })
 if((catFilter==='全部'||catFilter==='__UNFILED__')&&livePool.some(a=>!knownIds.has(a.folder))){
  rows.push(buildStat('__UNFILED__','未归类','待归口',a=>!knownIds.has(a.folder)))
 }
 return rows
}
function kbOpsBoardHtml(){
 const opsCat=view.opsCat||'全部',opsDays=+(view.opsDays||0)
 const rows=buildKbOpsRows(opsCat,opsDays)
 const sumPub=rows.reduce((s,r)=>s+r.pub,0),sumHits=rows.reduce((s,r)=>s+r.hits,0),sumDown=rows.reduce((s,r)=>s+r.down,0),sumExp=rows.reduce((s,r)=>s+r.expCnt,0)
 const validOpsRates=rows.map(r=>r.signRate).filter(v=>v!==null)
 const avgSign=validOpsRates.length?Math.round(validOpsRates.reduce((s,v)=>s+v,0)/validOpsRates.length):null
 const overdueCnt=rows.reduce((s,r)=>s+r.overdueTasks,0)
 const knownIds=new Set(catalogTree().flatMap(g=>(g.children||[]).map(c=>c.id)))
 const hasUnfiled=live().some(a=>!knownIds.has(a.folder))
 return `<div class="kpis kb-ops-kpis" data-live-total="${live().length}" data-sum-pub="${sumPub}">
  <section class="panel"><div class="muted">生效知识总量</div><h1>${sumPub}</h1><small>跨 ${rows.filter(r=>r.id!=='__UNFILED__').length} 个归口目录${rows.some(r=>r.id==='__UNFILED__')?' + 未归类':''} · 与前台有效口径一致</small></section>
  <section class="panel"><div class="muted">累计阅读 / 点踩</div><h1>${sumHits}</h1><small>点踩反馈 ${sumDown} 次</small></section>
  <section class="panel"><div class="muted">临期 / 待复核</div><h1 style="color:${sumExp?'#d97706':'#0a9382'}">${sumExp}</h1><small>需负责人及时续期复核</small></section>
  <section class="panel"><div class="muted">必签已知悉 / 逾期</div><h1>${avgSign==null?'—':avgSign+'%'}</h1><small>${overdueCnt?overdueCnt+' 项任务逾期':'暂无逾期任务'}</small></section>
 </div>`+
 section('周度知识运营与部门通晒看板',`<div class="between wrap" style="margin-bottom:12px;gap:8px">
  <div class="row wrap" style="gap:8px">
   <select data-k="opsCat" style="width:auto">${[['全部','全部一级目录'],...catalogTree().map(g=>[g.id,g.name]),...((opsCat==='__UNFILED__'||hasUnfiled)?[['__UNFILED__','未归类']]:[])].map(([v,l])=>`<option value="${v}" ${opsCat===v?'selected':''}>${esc(l)}</option>`).join('')}</select>
   <select data-k="opsDays" style="width:auto">${[[0,'全部时间'],[7,'近 7 天更新'],[30,'近 30 天更新']].map(([v,l])=>`<option value="${v}" ${opsDays===v?'selected':''}>${l}</option>`).join('')}</select>
  </div>
  ${btn('exportKbOpsCsv','导出通晒报表 (CSV)','file-spreadsheet','primary slim')}
 </div>
 <div class="tblwrap kb-ops-table-wrap"><table class="cms-table kb-ops-table"><thead><tr><th>一级归口目录</th><th>目录负责人</th><th>生效发布</th><th>阅读量</th><th>点踩</th><th>临期/待复核</th><th>反馈工单</th><th>已知悉率</th><th>逾期任务</th></tr></thead><tbody>${rows.map(r=>`<tr data-ops-row="${esc(r.id)}"><td><b>${esc(r.name)}</b></td><td><small>${esc(r.owner)}</small></td><td><b>${r.pub}</b> 条</td><td>${r.hits}</td><td>${r.down?tag(r.down+' 次','orange'):'<span class="muted">0</span>'}</td><td>${r.expCnt?tag(r.expCnt+' 条','red'):tag('健康','teal')}</td><td>${r.ticketsCnt}</td><td>${r.signRate==null?'<span class="muted">—</span>':tag(r.signRate+'%',r.signRate>=80?'teal':'orange')}</td><td>${r.overdueTasks?tag(r.overdueTasks+' 项','red'):'<span class="muted">0</span>'}</td></tr>`).join('')}</tbody></table></div>`)
}
function kbOpsPage(){
 const backBar=`<div class="panel kb-ops-backbar" style="padding:10px 16px"><div class="between wrap" style="gap:8px">${btn('go','← 返回知识库管理','','link blueText','manage')}<small class="muted">知识管理 · 知识运营通晒（按当前角色可读范围统计，与知识库前台有效口径对账）</small></div></div>`
 return backBar+pageHead('知识运营通晒','从知识管理视角按归口目录汇总有效知识的发布、阅读、必签与工单表现；统计范围严格限定为当前角色可读的生效文档。','')+kbOpsBoardHtml()
}
function exportKbOpsCsv(){
 if(!isHQ())return toast('仅总部运营可导出知识运营通晒报表')
 const rows=buildKbOpsRows(view.opsCat||'全部',+(view.opsDays||0))
 const safe=v=>{const s=String(v??'');const g=/^[=+\-@\t\r]/.test(s)?"'"+s:s;return `"${g.replace(/"/g,'""')}"`}
 const headers=['一级目录','目录负责人','生效发布量','统计期内文档数','累计阅读量','累计点踩','临期或待复核','反馈工单数','必签已知悉率(%)','逾期任务数']
 const lines=[headers.join(','),...rows.map(r=>[r.name,r.owner,r.pub,r.total,r.hits,r.down,r.expCnt,r.ticketsCnt,r.signRate==null?'—':r.signRate,r.overdueTasks].map(safe).join(','))]
 const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`知擎知识运营通晒报表_${today()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 toast('已导出知识运营通晒 CSV 报表')
}
function statsPage(){
 const actor=whoAmI()
 // 兼容直接带 statProj 进入：直落「项目效果走势」Tab（changePage 的 effect|xxx 路由同样走这里，角色无权则自动回退）
 const rawSub=view.statSub||(view.statProj?'effect':'')
 const sub=statsResolveSub(rawSub,actor)
 const range=['7d','30d','all'].includes(view.statRange)?view.statRange:'all'
 const vm=statsViewModel({actor,range})
 const allStaff=people.map((p,idx)=>({p,idx})).filter(({p})=>!['总部运营','区域培训老师'].includes(p[1]))
 const staffList=allStaff.filter(({idx})=>personInScope(idx))
 const tabKeys=statsRoleTabKeys(actor)
 const tabLabel=k=>(STATS_TAB_DEFS.find(x=>x[0]===k)||[k,k])[1]
 const readTipTxt='知识库管理覆盖率按目标岗位在岗受众统计，学情看板阅读数含全部浏览留痕'
 const tabBar=`<div class="panel stat-tab-bar"><div class="row wrap" style="gap:6px">${tabKeys.map(k=>btn('statSub',tabLabel(k),'','chip '+(sub===k?'selected':''),k)).join('')}</div></div>`
 const rangeBar=(sub==='province'||sub==='store'||sub==='people')?`<div class="panel stat-range-bar"><div class="between wrap" style="gap:8px"><div class="row wrap" style="gap:8px"><span class="muted" style="font-weight:600">阅读与活跃时间范围</span><span class="mg-help stat-help" tabindex="0" title="${esc(readTipTxt)}" aria-label="${esc(readTipTxt)}">?</span><select data-k="statRange" aria-label="阅读与活跃时间范围">${[['all','全部时间'],['7d','近 7 天'],['30d','近 30 天']].map(([v,l])=>`<option value="${v}" ${range===v?'selected':''}>${l}</option>`).join('')}</select><small class="muted">口径基准日 ${today()}${range==='all'?'':' · 自 '+statsRangeCutoff(range)+' 起（含今日）'}；篇数按文档去重、次数按阅读留痕累计</small></div>${statsBreadcrumbHtml(sub,vm)}</div></div>`:''
 const pctCell=(n,d)=>d?(Math.round(100*n/d)+'%'):'—'
 let body=''
 if(sub==='person'){
  body=typeof statsPersonPageHtml==='function'?statsPersonPageHtml(actor,vm):empty('人员能力档案模块加载中')
 }else if(sub==='roi'){
  body=typeof statsRoiViewHtml==='function'?statsRoiViewHtml(actor,vm):empty('ROI 对照模块加载中')
 }else if(sub==='kp'){
  const kpFilter=['active','weak','need_gap'].includes(view.statKpFilter)?view.statKpFilter:'active'
  const statKpDomain=view.statKpDomain||'全部'
  const statKpQ=norm(view.statKpQ||'')
  const allDomainOpts=['全部',...new Set((db.kps||[]).map(k=>k.domain).filter(Boolean))]
  const rawRows=typeof statsKpRows==='function'?statsKpRows({actor,filter:kpFilter}):[]
  const rows=rawRows.filter(r=>(statKpDomain==='全部'||r.domain===statKpDomain)&&(!statKpQ||norm((r.id||'')+' '+(r.name||'')+' '+(r.domain||'')).includes(statKpQ)))
  const kpDirty=kpFilter!=='active'||statKpDomain!=='全部'||!!statKpQ
  const kpPg=paginate(rows,'stKpPg',10)
  const lvLabel=lv=>lv==='redline'?tag('红线强控','red'):lv==='elective'?tag('进阶选修','gray'):tag('核心能力','blue')
  const stLabel=st=>st==='planned'?tag('规划中','gray'):tag('启用','teal')
  const filterBar=`<div class="between wrap stat-kp-filters" style="gap:8px;margin-bottom:10px"><div class="row wrap" style="gap:6px">${[
   ['active','全部活跃知识点'],
   ['weak','最薄弱 Top'],
   ['need_gap','有需求缺备料']
  ].map(([k,l])=>btn('statKpFilter',l,'','chip '+(kpFilter===k?'selected':''),k)).join('')}<select data-k="statKpDomain" aria-label="能力域筛选">${allDomainOpts.map(d=>`<option value="${esc(d)}" ${statKpDomain===d?'selected':''}>${d==='全部'?'全部能力域':esc(d)}</option>`).join('')}</select>${kpDirty?btn('resetStatKpFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><div class="row wrap" style="gap:8px"><form class="inlineform${view.statKpQ?' has-clear':''}" data-f="statKpSearch">${input('q',view.statKpQ||'','搜 KP 编号 / 名称')}${view.statKpQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="statKpQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form><small class="muted">共 ${rows.length} 个</small></div></div>`
  const tableHtml=rows.length?`<div class="table-wrap"><table class="cms-table stat-table stat-kp-table resp-card-table"><thead><tr><th class="col-sticky">知识点 / 所属域</th><th>等级/状态</th><th>4 维备料</th><th>学考人数/均分</th><th>实战均分</th><th>未巩固错题</th><th>待补训</th><th>课题/辅导</th><th style="text-align:right">操作</th></tr></thead><tbody>${kpPg.slice.map(r=>{
   const prepTxt=`${r.docs}知 · ${r.courseCnt}课/项 · ${r.qs}题 · ${r.drills}演`
   const gapHtml=r.redlineGap?tag('红线待补','red'):r.missing.length?`<small class="muted">${esc(r.missing.join('·'))}</small>`:tag('齐全','teal')
   return `<tr><td class="col-sticky" data-lbl="知识点"><div class="row wrap" style="gap:4px">${tag(r.id,'purple')}<b>${esc(r.name)}</b></div><small class="muted">${esc(r.domain)}</small></td><td data-lbl="等级/状态"><div class="row wrap" style="gap:4px">${lvLabel(r.level)}${stLabel(r.status)}</div></td><td data-lbl="4维备料"><div style="font-size:12px">${prepTxt}</div><div>${gapHtml}</div></td><td data-lbl="学考人数/均分">${r.learnCount?`<b>${r.learnCount}</b> 人 / <b>${r.learnAvg}</b> 分`:'<span class="muted">—</span>'}</td><td data-lbl="实战均分">${r.fieldAvg!=null?`<b>${r.fieldAvg}</b> 分`:'<span class="muted">—</span>'}</td><td data-lbl="未巩固错题">${r.openMistakes?tag(r.openMistakes+' 题','orange'):'<span class="muted">0</span>'}</td><td data-lbl="待补训">${r.openRemedials?tag(r.openRemedials+' 项','orange'):'<span class="muted">0</span>'}</td><td data-lbl="课题/辅导">${r.demand?`<b>${r.demand}</b> <small class="muted">(${r.topicDemand}课/${r.coachDemand}辅)</small>`:'<span class="muted">0</span>'}</td><td style="text-align:right" data-lbl="操作">${btn('openKp','去备料 ↗','arrow-up-right','outline slim',r.id)}</td></tr>`
  }).join('')}</tbody></table></div>${kpPg.barHtml}`:empty('当前筛选暂无匹配知识点','可切换上方快捷筛选查看其他知识点')
  body=section('知识点能力与备料分析',filterBar+tableHtml)
 }else if(sub==='effect'){
  const records=db.logs.filter(x=>!x.id||canRead(doc(x.id))),n=records.length,bad=records.filter(x=>!x.id&&!x.blocked)
  const signRates=db.signoffs.map(s=>signProgress(s).rate)
  const avgSign=signRates.length?Math.round(signRates.reduce((a,b)=>a+b,0)/signRates.length):100
  const rdyVals=staffList.map(({idx})=>calcReadiness(idx).val).filter(v=>v!=null)
  const avgRdy=rdyVals.length?Math.round(rdyVals.reduce((a,b)=>a+b,0)/rdyVals.length):0
  const ensScope=db.enrollments.filter(enrollmentInScope)
  const denomScope=ensScope.filter(e=>!['已取消','待审批','候补'].includes(e.status))
  const grads=ensScope.filter(e=>e.grad).length
  const kpis=[
   ['有效知识 / 微QA',live().length+' 条','含 '+live().filter(a=>a.granularity=='qa').length+' 条 QA · 发布 '+db.stats.pub+' 次','library-big'],
   ['AI 命中与拦截',n?Math.round(100-100*bad.length/n)+'%':'—',records.filter(x=>x.blocked).length+' 次拦截 · '+bad.length+' 条盲区','sparkles'],
   ['定向必签率',avgSign+'%',db.signoffs.length+' 项必签 · '+db.signLogs.length+' 份回执','badge-check'],
   [activeRegionScope()+'平均就绪度',avgRdy?avgRdy+' 分':'—',grads+' / '+denomScope.length+' 项项目结业','gauge']
  ]
  const projFocus=db.projects.find(p=>p.id==view.statProj)||db.projects[0]
  const countByCat=catalogTree().map(g=>({name:g.name,n:live().filter(a=>g.children.some(c=>c.id==a.folder)).length}))
  const allMis=Object.entries(db.mistakes||{}).filter(([pIdx])=>personInScope(+pIdx)).flatMap(([,list])=>list).filter(m=>!m.fixed)
  const misByKp=db.kps.map(k=>({k,n:allMis.filter(m=>m.kp==k.id).length})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n)
  body=`<div class="kpis">${kpis.map(([t,num,s,ico],i)=>`<section class="panel"><div class="between">${t}<i class="tile ${palette[i]}">${ic(ico)}</i></div><h1>${num}</h1><small>${s}</small></section>`).join('')}</div>`+
  `<div class="twocol">`+
  (projFocus?section('培训前后业务指标走势',`<div class="between wrap spacing"><b>${esc(projFocus.name)}</b><select data-k="statProj">${db.projects.map(p=>`<option value="${p.id}" ${p.id==projFocus.id?'selected':''}>${esc(p.id+' · '+p.name)}</option>`).join('')}</select></div>${trendSvg(projFocus)}<div class="row wrap spacing">${projFocus.status!='已结项'&&isHQ()?btn('closeProjModal','结项调优决策','check-check','primary slim',projFocus.id):tag(projFocus.conclusion||'已结项','teal')}${['hq','regional','manager'].includes(actor)?btn('statSub','查看训战 ROI 对照 ↗','trending-up','outline slim','roi'):''}${go('projects','查看全部项目','arrow-up-right','link blueText')}</div>`):'')+
  section('知识分布与高频薄弱知识点',
   countByCat.map((g,i)=>`<div class="bar row"><span>${esc(g.name)}</span><div class="progress ${palette[i]}"><i style="width:${g.n/Math.max(1,...countByCat.map(x=>x.n))*100}%"></i></div><b>${g.n}</b></div>`).join('')+
   `<div class="divider"></div><h4>未巩固高频错题（${esc(activeRegionScope())}）</h4>`+
   (misByKp.length?misByKp.map(({k,n})=>`<div class="record"><div><b>${esc(k.id+' · '+k.name)}</b><small class="muted" style="display:block;margin-top:4px">${n} 人次未巩固</small></div>${isHQ()?btn('remedialForKp','发起回炉补训','refresh-cw','light slim',k.id):btn('openKp','查看知识点','arrow-up-right','outline slim',k.id)}</div>`).join(''):'<p class="muted">当前无聚集性错题。</p>'))+
  `</div>`+
  section('近期提问、拦截与盲区日志',n?records.slice(0,10).map(x=>`<div class="record">${row(tag(branchStatus(x),x.blocked?'red':x.id?'teal':branchStatus(x)=='未命中'?'orange':'blue'),esc(x.q))}${x.id?btn('doc','KB-'+x.id+' v'+x.v,'book-open','link blueText',x.id):x.blocked?tag('已拦截','red'):branchStatus(x)=='未命中'?btn('gap','登记盲区','plus','link blueText',x.q):btn('search','查看','arrow-up-right','link blueText',x.q)}</div>`).join(''):empty('暂无提问记录'))
 }else if(sub==='province'){
  const rows=vm.provinceRows
  const pvPg=paginate(rows,'stProvPg',10)
  const totals=rows.reduce((a,r)=>{['stores','physicalStores','virtualStores','headcount','signDone','signReq','grad','enrTotal','assessSum','assessN','drillPass','drillTotal','readDocsSum','views','needTrain'].forEach(k=>a[k]+=(+r[k]||0));return a},{stores:0,physicalStores:0,virtualStores:0,headcount:0,signDone:0,signReq:0,grad:0,enrTotal:0,assessSum:0,assessN:0,drillPass:0,drillTotal:0,readDocsSum:0,views:0,needTrain:0})
  const totalAssess=totals.assessN?Math.round(totals.assessSum/totals.assessN):null
  const totalRead=totals.headcount?+(totals.readDocsSum/totals.headcount).toFixed(1):0
  const scopeName=statsScopeLabel(actor,vm)
  body=`<div class="kpis">
   <section class="panel"><div class="muted">覆盖省份 / 实体门店</div><h1>${rows.length} <small class="muted" style="font-size:14px;font-weight:500">省 · ${totals.physicalStores} 店</small></h1><small>${esc(scopeName)}在岗目标人群${totals.virtualStores?`（另含 ${totals.virtualStores} 个线上直管中心）`:''}</small></section>
   <section class="panel"><div class="muted">在岗人数</div><h1>${totals.headcount}</h1><small>${esc(statsRangeLabel(range))} · 累计阅读 ${totals.views} 次</small></section>
   <section class="panel"><div class="muted">必签完成率</div><h1 style="color:${totals.signReq&&totals.signDone/totals.signReq>=0.8?'#0a9382':'#d97706'}">${totals.signReq?pctCell(totals.signDone,totals.signReq):'—'}</h1><small>${totals.signDone} / ${totals.signReq} 项已知悉</small></section>
   <section class="panel"><div class="muted">待补训人数</div><h1 style="color:${totals.needTrain?'#d94342':'#0a9382'}">${totals.needTrain}</h1><small>人 · 按未核销补训统计</small></section>
  </div>`+
  section('省区学情排行（点击任意省份下钻门店）',
   `<p class="muted stat-note">聚合口径：省份严格由门店汇总而来、门店严格由人员明细聚合而来（实体门店数不含线上直管中心，人数/阅读/必签等合计保留全量）；阅读指标随上方时间范围联动刷新。</p>`+
   `<div class="table-wrap"><table class="cms-table stat-table"><thead><tr>${statSortTh('province','province','省份（所属大区）','headcount',-1,'position:sticky;left:0;z-index:2;background:#fff')}${statSortTh('province','physicalStores','实体门店数','headcount',-1,'width:98px')}${statSortTh('province','headcount','在岗人数','headcount',-1,'width:86px')}${statSortTh('province','signRate','必签完成率','headcount',-1)}${statSortTh('province','gradRate','项目结业率','headcount',-1)}${statSortTh('province','assessAvg','考核均分','headcount',-1,'width:86px')}${statSortTh('province','drillRate','演练达标率','headcount',-1)}${statSortTh('province','readPer','人均文章阅读篇数','headcount',-1)}${statSortTh('province','needTrain','待补训人数','headcount',-1,'width:94px')}</tr></thead><tbody>${pvPg.slice.map(p=>`<tr class="stat-row" data-a="statDrillProvince" data-v="${esc(p.province)}" title="点击下钻查看 ${esc(p.province)} 门店明细"><td class="col-sticky"><b>${esc(p.province)}</b> <small class="muted">${esc(p.region||'')}</small></td><td>${p.physicalStores}${p.virtualStores?`<small class="muted"> +${p.virtualStores}线上</small>`:''}</td><td>${p.headcount}</td><td>${p.signReq?`${tag(p.signRate+'%',p.signRate>=80?'teal':'orange')}<small class="muted"> ${p.signDone}/${p.signReq}</small>`:'<span class="muted">—</span>'}</td><td>${p.enrTotal?`${tag((p.gradRate??0)+'%',p.gradRate>=80?'teal':p.gradRate>=50?'blue':'orange')}<small class="muted"> ${p.grad}/${p.enrTotal}</small>`:'<span class="muted">—</span>'}</td><td>${p.assessAvg!=null?`<b>${p.assessAvg}</b>`:'<span class="muted">—</span>'}</td><td>${p.drillTotal?`${tag(p.drillRate+'%',p.drillRate>=60?'teal':'orange')}<small class="muted"> ${p.drillPass}/${p.drillTotal}</small>`:'<span class="muted">—</span>'}</td><td><b>${p.readPer}</b> 篇</td><td>${p.needTrain?tag(p.needTrain+' 人','orange'):'<span class="muted">0</span>'}</td></tr>`).join('')||`<tr><td colspan="9"><p class="muted" style="padding:12px">当前范围内暂无人员数据</p></td></tr>`}</tbody>${rows.length?`<tfoot><tr class="stat-total"><td class="col-sticky"><b>合计（${esc(scopeName)} · ${rows.length} 省）</b></td><td>${totals.physicalStores}${totals.virtualStores?`<small class="muted"> +${totals.virtualStores}线上</small>`:''}</td><td>${totals.headcount}</td><td>${totals.signReq?`<b>${pctCell(totals.signDone,totals.signReq)}</b> <small class="muted">${totals.signDone}/${totals.signReq}</small>`:'—'}</td><td>${totals.enrTotal?`<b>${pctCell(totals.grad,totals.enrTotal)}</b> <small class="muted">${totals.grad}/${totals.enrTotal}</small>`:'—'}</td><td>${totalAssess!=null?`<b>${totalAssess}</b>`:'—'}</td><td>${totals.drillTotal?`<b>${pctCell(totals.drillPass,totals.drillTotal)}</b> <small class="muted">${totals.drillPass}/${totals.drillTotal}</small>`:'—'}</td><td><b>${totalRead}</b> 篇</td><td><b>${totals.needTrain}</b> 人</td></tr></tfoot>`:''}</table></div>${pvPg.barHtml}`
  )
 }else if(sub==='store'){
  const rows=vm.storeRows
  const stPg=paginate(rows,'stStorePg',10)
  const regionChoices=actor==='regional'?[myRegion()]:['全部大区',...new Set(vm.allStores.map(s=>s.region).filter(Boolean))]
  const scopeName=statsScopeLabel(actor,vm)
  body=`<div class="kpis">
   <section class="panel"><div class="muted">纳入门店 / 中心</div><h1>${rows.length}</h1><small>${esc(scopeName)} · 共 ${rows.reduce((s,r)=>s+r.headcount,0)} 人在岗</small></section>
   <section class="panel"><div class="muted">必签完成率</div><h1>${rows.some(r=>r.signReq)?pctCell(rows.reduce((s,r)=>s+r.signDone,0),rows.reduce((s,r)=>s+r.signReq,0)):'—'}</h1><small>按门店人员目标汇总</small></section>
   <section class="panel"><div class="muted">人均阅读篇数</div><h1>${(()=>{const hc=rows.reduce((s,r)=>s+r.headcount,0);return hc?+(rows.reduce((s,r)=>s+r.readDocsSum,0)/hc).toFixed(1):0})()}</h1><small>${esc(statsRangeLabel(range))} · 累计 ${rows.reduce((s,r)=>s+r.views,0)} 次</small></section>
   <section class="panel"><div class="muted">待补训人数</div><h1 style="color:${rows.some(r=>r.needTrain)?'#d94342':'#0a9382'}">${rows.reduce((s,r)=>s+r.needTrain,0)}</h1><small>人 · 含 ${rows.filter(r=>r.behind).length} 家落后门店</small></section>
  </div>`+
  section('门店红黑榜（点击任意门店下钻人员明细）',
   `<p class="muted stat-note">聚合口径：门店严格由人员明细聚合；点击表头可正 / 倒序排序；点「入店辅导 ↗」直达对应门店辅导档案。</p>`+
   `<div class="between wrap stat-filters" style="gap:8px;margin-bottom:10px"><div class="row wrap" style="gap:8px">${actor==='regional'?tag('大区：'+myRegion(),'purple'):`<select data-k="statRegion" aria-label="按大区筛选">${regionChoices.map(v=>`<option value="${esc(v)}" ${vm.filters.region===v?'selected':''}>${v==='全部大区'?'全部大区':esc(v)+'大区'}</option>`).join('')}</select>`}<select data-k="statProvince" aria-label="按省份筛选"><option value="">全部省份</option>${vm.provinces.map(v=>`<option value="${esc(v)}" ${vm.filters.province===v?'selected':''}>${esc(v)}</option>`).join('')}</select><select data-k="statChannel" aria-label="按渠道筛选"><option value="全部" ${vm.filters.channel==='全部'?'selected':''}>全部渠道</option><option value="direct" ${vm.filters.channel==='direct'?'selected':''}>直营门店</option><option value="authorized" ${vm.filters.channel==='authorized'?'selected':''}>授权经销</option></select><select data-k="statStoreType" aria-label="按门店类型筛选"><option value="全部" ${vm.filters.storeType==='全部'?'selected':''}>全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}" ${vm.filters.storeType===k?'selected':''}>${esc(v.short)}</option>`).join('')}</select><form class="inlineform${view.statStoreQ?' has-clear':''}" data-f="statStoreSearch">${input('q',view.statStoreQ||'','搜门店 / 城市')}${view.statStoreQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="statStoreQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form><label class="chkchip"><input type="checkbox" data-k="statBehindOnly" ${view.statBehindOnly?'checked':''}>仅看落后或有待补训</label>${btn('statQuick','落后 Top20','','chip '+(vm.filters.quick==='top20'?'selected':''),'top20')}${btn('statQuick','零阅读','','chip '+(vm.filters.quick==='zero'?'selected':''),'zero')}${(vm.filters.province||vm.filters.channel!=='全部'||vm.filters.storeType!=='全部'||view.statStoreQ||view.statBehindOnly||vm.filters.quick||(actor!=='regional'&&vm.filters.region&&vm.filters.region!=='全部大区'))?btn('resetStatStoreFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><small class="muted">共 ${rows.length} 家</small></div>`+
   (rows.length?`<div class="table-wrap"><table class="cms-table stat-table resp-card-table stat-store-table"><thead><tr>${statSortTh('store','store','门店（省 / 市）','headcount',-1,'position:sticky;left:0;z-index:2;background:#fff')}${statSortTh('store','headcount','在岗人数','headcount',-1,'width:84px')}${statSortTh('store','signRate','必签率','headcount',-1)}${statSortTh('store','gradRate','项目结业率','headcount',-1)}${statSortTh('store','assessAvg','考核均分','headcount',-1,'width:86px')}${statSortTh('store','readPer','人均阅读篇数','headcount',-1)}${statSortTh('store','needTrain','待补训人数','headcount',-1,'width:94px')}${statSortTh('store','coachState','在途入店辅导状态','headcount',-1)}<th style="width:112px;text-align:right">操作</th></tr></thead><tbody>${stPg.slice.map(s=>{const vc=!!s.isVirtualCenter;const coachTag=vc?tag('线上直管中心（非实体店）','purple'):(s.coachHasCase?(s.coachState==='已结项'?tag('已结项','teal'):tag(s.coachState,s.coachState==='30天陪跑'?'blue':s.coachState==='现场辅导'?'orange':'gray')):'<span class="muted">暂无辅导档案</span>');const storeSub=vc?'线上直管 / 无固定门店':`${esc(s.province)} · ${esc(s.city)}`;const opCell=vc?`<span class="muted" style="font-size:12px">线上辅导</span>`:`<button type="button" class="outline slim stat-coach-btn" data-a="statStoreCoach" data-v="${esc(s.store)}">入店辅导 ↗</button>`;return `<tr class="stat-row" data-a="statDrillStore" data-v="${esc(s.store)}" title="点击下钻查看 ${esc(s.store)} 人员明细"><td class="col-sticky" data-lbl="门店"><b>${esc(s.store)}</b>${vc?` ${tag('非实体店','gray')}`:''}<div class="muted" style="font-size:12px">${storeSub}</div></td><td data-lbl="在岗人数">${s.headcount}</td><td data-lbl="必签率">${s.signReq?`${tag(s.signRate+'%',s.signRate>=80?'teal':'orange')}<small class="muted"> ${s.signDone}/${s.signReq}</small>`:'<span class="muted">—</span>'}</td><td data-lbl="项目结业率">${s.enrTotal?`${tag((s.gradRate??0)+'%',s.gradRate>=80?'teal':s.gradRate>=50?'blue':'orange')}<small class="muted"> ${s.grad}/${s.enrTotal}</small>`:'<span class="muted">—</span>'}</td><td data-lbl="考核均分">${s.assessAvg!=null?`<b>${s.assessAvg}</b>`:'<span class="muted">—</span>'}</td><td data-lbl="人均阅读"><b>${s.readPer}</b> 篇</td><td data-lbl="待补训">${s.needTrain?tag(s.needTrain+' 人','orange'):'<span class="muted">0</span>'}</td><td data-lbl="在途辅导状态">${coachTag}${!vc&&s.coachHasCase&&s.coachDue?`<div class="muted" style="font-size:11.5px">${esc(s.coachDue)}</div>`:''}</td><td style="text-align:right" data-lbl="操作">${opCell}</td></tr>`}).join('')}</tbody></table></div>${stPg.barHtml}`:empty('暂无匹配门店','请调整大区 / 省份 / 关键词或取消「仅看落后」筛选'))
  )
 }else{
  const baseRows=vm.peopleRows
  const quadFilter=view.statCorpusQuad||'all'
  const rankMode=view.statPplRank==='practice'?'practice':'mastery'
  const quadCounts={all:baseRows.length,gap_practice:0,gap_basic:0,non_ability:0,benchmark:0,reviewing:0}
  const hasNoStoreRows=vm.allPeople.some(r=>r.isNoStore)
  // 预先计算双榜排名（按掌握度 / 按实战能力分，统一复用 personPracticeScoreOf 确保方舟零假分不占排名位）
  const practiceScoreOf=idx=>{
   if(typeof personPracticeScoreOf==='function')return personPracticeScoreOf(idx)
   const items=personRadarItems(idx).filter(x=>x&&x.innerVal!=null)
   if(!items.length)return null
   const ws=items.reduce((s,x)=>s+(+x.weight||0),0)||1
   return Math.round(items.reduce((s,x)=>s+(+x.weight||0)*(+x.innerVal||0),0)/ws)
  }
  const masteryRankMap=new Map(),practiceRankMap=new Map()
  baseRows.filter(r=>r.rdy!=null).sort((a,b)=>b.rdy-a.rdy).forEach((r,i)=>masteryRankMap.set(r.idx,i+1))
  baseRows.map(r=>({idx:r.idx,sc:practiceScoreOf(r.idx)})).filter(x=>x.sc!=null).sort((a,b)=>b.sc-a.sc).forEach((x,i)=>practiceRankMap.set(x.idx,i+1))
  // 预计算门店均值与同岗位均值（用于 |Δ基准| >= 6 热力底色，无可用基准不误标）
  const storeAvgMap=new Map(),posAvgMap=new Map()
  vm.allPeople.forEach(r=>{
   if(r.assessAvg==null)return
   if(!r.isNoStore&&r.store){
    const cur=storeAvgMap.get(r.store)||{sum:0,n:0}
    cur.sum+=r.assessAvg;cur.n++;storeAvgMap.set(r.store,cur)
   }
   const pCur=posAvgMap.get(r.pos)||{sum:0,n:0}
   pCur.sum+=r.assessAvg;pCur.n++;posAvgMap.set(r.pos,pCur)
  })
  const rowsWithQuad=baseRows.map(r=>{
   const sum=typeof personCorpusSummary==='function'?personCorpusSummary(r.idx):null
   const comp=typeof personComplianceOf==='function'?personComplianceOf(r.idx):null
   const pScore=practiceScoreOf(r.idx)
   const mRank=masteryRankMap.get(r.idx)||null
   const pRank=practiceRankMap.get(r.idx)||null
   let heatCls='',heatTip=''
   if(r.assessAvg!=null){
    const ref=r.isNoStore?posAvgMap.get(r.pos):storeAvgMap.get(r.store)
    if(ref&&ref.n>=2){
     const avg=Math.round(ref.sum/ref.n)
     const diff=r.assessAvg-avg
     const lbl=r.isNoStore?'同岗位均值':'本店均值'
     if(diff<=-6){heatCls='cell-heat-weak';heatTip=`较${lbl} ${diff} 分（基准 ${avg}）`}
     else if(diff>=6){heatCls='cell-heat-strong';heatTip=`较${lbl} +${diff} 分（基准 ${avg}）`}
    }
   }
   if(sum){
    if(sum.counts.gap_practice>0)quadCounts.gap_practice++
    if(sum.counts.gap_basic>0)quadCounts.gap_basic++
    if(sum.counts.non_ability>0)quadCounts.non_ability++
    if(sum.counts.benchmark>0)quadCounts.benchmark++
    if(sum.pendingDisputeCount>0)quadCounts.reviewing++
   }
   return {...r,corpusSum:sum,compliance:comp,practiceScore:pScore,mRank,pRank,heatCls,heatTip}
  })
  let rows=quadFilter==='all'?rowsWithQuad:rowsWithQuad.filter(r=>{
   const sum=r.corpusSum
   if(!sum)return false
   if(quadFilter==='reviewing')return sum.pendingDisputeCount>0
   return sum.counts[quadFilter]>0
  })
  if(!view.statSort||view.statSort.tab!=='people'){
   rows=[...rows].sort((a,b)=>{
    const va=rankMode==='practice'?a.practiceScore:a.rdy
    const vb=rankMode==='practice'?b.practiceScore:b.rdy
    if(va==null&&vb==null)return 0
    if(va==null)return 1
    if(vb==null)return -1
    return (vb-va)||a.name.localeCompare(b.name,'zh-Hans-CN')
   })
  }
  const pplPg=paginate(rows,'stPplPg',10)
  const careCnt=rows.filter(r=>r.needTrain||r.lowRead).length
  const rdyVals=rows.map(r=>r.rdy).filter(v=>v!=null)
  const avgRdy=rdyVals.length?Math.round(rdyVals.reduce((a,b)=>a+b,0)/rdyVals.length):null
  const readTotal=rows.reduce((s,r)=>s+r.readDocs,0)
  const perCap=rows.length?+(readTotal/rows.length).toFixed(1):0
  const viewTotal=rows.reduce((s,r)=>s+r.views,0)
  const isMgr=actor==='manager'
  const rawRadarBase=view.radarBase||'national'
  const regionScope=activeRegionScope()
  const hasRegionBase=isMgr||(!!regionScope&&regionScope!=='全国')
  const rBase=hasRegionBase&&(rawRadarBase==='region'||rawRadarBase==='store')?'region':'national'
  const natRadar=groupRadarItems(statsStaffIndices())
  const regPool=isMgr?statsStaffIndices().filter(i=>people[i][2]===managerStore()):statsStaffIndices().filter(i=>personInScope(i))
  const regRadar=groupRadarItems(regPool)
  const baseRadar=rBase==='region'?regRadar:natRadar
  const regionBaseLabel=isMgr?'本店均值':(regionScope+'均值')
  const baseLabel=rBase==='region'?regionBaseLabel:'全国均值'
  const radarBaseBtns=btn('radarBase','对比全国均值','','chip '+(rBase==='national'?'selected':''),'national')+(hasRegionBase?btn('radarBase','对比'+regionBaseLabel,'','chip '+(rBase==='region'?'selected':''),isMgr?'store':'region'):'')
  const grpRadar=groupRadarItems(rows.map(r=>r.idx)).map((it,i)=>({...it,target:baseRadar[i]?.innerVal??it.target}))
  const scopeName=actor==='manager'?managerStore():statsScopeLabel(actor,vm)
  const quadStripHtml=`<div class="corpus-quad-bar" role="group" aria-label="四象限短板诊断筛选"><span class="muted" style="font-size:12px;font-weight:600;white-space:nowrap">四象限诊断</span>${[['all','全部',quadCounts.all],['gap_practice','知行断层',quadCounts.gap_practice],['gap_basic','基础薄弱',quadCounts.gap_basic],['non_ability','非能力因素',quadCounts.non_ability],['benchmark','标杆示范',quadCounts.benchmark],['reviewing','待复核误判',quadCounts.reviewing]].map(([k,lbl,cnt])=>`<button type="button" class="chip corpus-q-chip${quadFilter===k?' selected':''}" data-a="statCorpusQuad" data-v="${k}">${lbl}${cnt?` <b>${cnt}</b>`:''}</button>`).join('')}<span class="corpus-rank-toggle">${btn('statPplRank','按掌握度','','chip slim '+(rankMode==='mastery'?'selected':''),'mastery')}${btn('statPplRank','按实战能力分','','chip slim '+(rankMode==='practice'?'selected':''),'practice')}</span><span class="corpus-slot-chip">外部语料分析（示例）</span></div>`
  body=`<div class="kpis">
   <section class="panel"><div class="muted">${esc(scopeName)}在岗人员</div><h1>${rows.length}</h1><small>范围内 ${vm.allPeople.length} 人 · 当前筛选 ${rows.length} 人</small></section>
   <section class="panel"><div class="muted">待补训 / 低阅读</div><h1 style="color:${careCnt?'#d94342':'#0a9382'}">${careCnt}</h1><small>未核销补训或${esc(statsRangeLabel(range))} 0 篇阅读</small></section>
   <section class="panel"><div class="muted">平均就绪度</div><h1>${avgRdy!=null?avgRdy+' 分':'—'}</h1><small>达标线 ${db.cfg?.passScore||80} 分 · 主轨能力分与副轨合规灯号解耦</small></section>
   <section class="panel"><div class="muted">人均阅读篇数</div><h1>${perCap}</h1><small>${esc(statsRangeLabel(range))} · 累计 ${viewTotal} 次</small></section>
  </div>`+
  section('全员学情明细（点击姓名打开个人能力档案）',
   (()=>{
    const mgrFilterDropdowns=isMgr?tag('本店：'+scopeName,'blue'):`<select data-k="statProvince" aria-label="按省份筛选"><option value="">全部省份</option>${vm.provinces.map(v=>`<option value="${esc(v)}" ${vm.filters.province===v?'selected':''}>${esc(v)}</option>`).join('')}</select><select data-k="statStore" aria-label="按门店筛选"><option value="">全部门店</option>${hasNoStoreRows?`<option value="__NO_STORE__" ${vm.filters.store==='__NO_STORE__'?'selected':''}>无门店 / 线上直管</option>`:''}${vm.storeOptions.map(v=>`<option value="${esc(v)}" ${vm.filters.store===v?'selected':''}>${esc(v)}</option>`).join('')}</select><select data-k="statChannel" aria-label="按渠道筛选"><option value="全部" ${vm.filters.channel==='全部'?'selected':''}>全部渠道</option><option value="direct" ${vm.filters.channel==='direct'?'selected':''}>直营</option><option value="authorized" ${vm.filters.channel==='authorized'?'selected':''}>授权</option></select><select data-k="statStoreType" aria-label="按门店类型筛选"><option value="全部" ${vm.filters.storeType==='全部'?'selected':''}>全部门店类型</option>${Object.entries(typeof STORE_TYPES!=='undefined'?STORE_TYPES:{}).map(([k,v])=>`<option value="${k}" ${vm.filters.storeType===k?'selected':''}>${esc(v.short)}</option>`).join('')}</select>`
    const filterHtml=`<div class="between wrap stat-filters stat-ppl-filters" style="gap:6px;margin-bottom:6px;padding:8px 10px;background:#f8fafc;border-radius:10px"><div class="row wrap" style="gap:6px">${mgrFilterDropdowns}<select data-k="statPos" aria-label="按岗位筛选">${vm.posOptions.map(v=>`<option value="${esc(v)}" ${vm.filters.pos===v?'selected':''}>${v==='全部岗位'?'全部岗位':esc(v)}</option>`).join('')}</select><form class="inlineform${view.statPplQ?' has-clear':''}" data-f="statPplSearch">${input('q',view.statPplQ||'','搜姓名 / 工号 / 门店 / 岗位')}${view.statPplQ?`<button type="button" class="inline-clear" data-a="clearSearch" data-v="statPplQ" aria-label="清空">×</button>`:''}<button type="submit" aria-label="搜索">${ic('search')}</button></form><label class="chkchip"><input type="checkbox" data-k="statPplCare" ${view.statPplCare?'checked':''}>仅看待补训或低阅读</label>${btn('statQuick','低分 Top20','','chip '+(vm.filters.quick==='top20'?'selected':''),'top20')}${btn('statQuick','零阅读','','chip '+(vm.filters.quick==='zero'?'selected':''),'zero')}${(vm.filters.province||vm.filters.store||vm.filters.channel!=='全部'||vm.filters.storeType!=='全部'||(vm.filters.pos&&vm.filters.pos!=='全部岗位')||view.statPplQ||view.statPplCare||vm.filters.quick||quadFilter!=='all')?btn('resetStatPplFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><div class="row">${btn('exportStatsCsv','导出 CSV','file-spreadsheet','primary slim')}</div></div>`
    const thead='<thead><tr>'+statSortTh('people','name','姓名 / 岗位','rdy',-1,'position:sticky;left:0;z-index:2;background:#fff')+statSortTh('people','province','省 · 店','rdy',-1)+statSortTh('people','rdy','岗位就绪度','rdy',-1)+'<th>四象限与合规</th>'+statSortTh('people','signDone','必签完成（已签/应签）','rdy',-1)+statSortTh('people','grad','<span class="th-long">参训项目（结业/参训）</span><span class="th-short">结业/参训</span>','rdy',-1)+statSortTh('people','assessAvg','考核均分','rdy',-1)+'<th>文章阅读（篇数/次）<small class="th-sub">最近活跃时间</small></th>'+statSortTh('people','openRem','待补训','rdy',-1)+'</tr></thead>'
    const bodyRows=pplPg.slice.map(r=>{
     const cs=r.corpusSum,diagOpen=view.statCorpusDetailIdx===String(r.idx)
     const diagCell=cs?`<div class="row wrap stat-badge-row" style="gap:3px">${tag(cs.primaryLabel,cs.primaryTone)}${cs.primaryKp?`<small class="muted">${esc(cs.primaryKp)}</small>`:''}${cs.pendingDisputeCount?tag('待复核 '+cs.pendingDisputeCount,'purple'):''}</div><button type="button" class="link" style="font-size:11px;margin-top:2px" data-a="toggleStatCorpusDetail" data-v="${r.idx}">${diagOpen?'收起依据':'诊断与派单'}</button>`:'<span class="muted">未测评</span>'
     const rankHint=(r.mRank!=null||r.pRank!=null)?`<div class="stat-rank-hint">${r.mRank!=null?`掌#${r.mRank}`:'掌—'} / ${r.pRank!=null?`实#${r.pRank}`:'实—'}</div>`:''
     const compCell=typeof complianceBadgeHtml==='function'?complianceBadgeHtml(r.compliance):'<span class="muted">—</span>'
     const storeLine=r.isNoStore?`<div class="stat-store-line">${esc(r.storeDisplay)}</div><small class="muted">线上直管 / 无固定门店</small>`:`<div class="stat-store-line">${esc(r.province)} · ${esc(r.store)}</div><small class="muted">${esc(r.city)}</small>`
     return `<tr class="stat-person-row${diagOpen?' is-detail-open':''}"><td class="col-sticky" data-lbl="人员"><div class="row" style="gap:4px;align-items:center;flex-wrap:nowrap"><button type="button" class="person-chip" data-a="openPerson" data-v="${r.idx}">${esc(r.name)}</button><button type="button" class="link" style="font-size:10.5px;padding:0 2px;white-space:nowrap" data-a="openPersonPage" data-v="${r.idx}" title="在整页双栏工作台打开完整档案">整页↗</button></div><div class="muted" style="font-size:11.5px">${esc(r.pos)}</div>${rankHint}</td><td data-lbl="省 · 店">${storeLine}</td><td data-lbl="岗位就绪度">${r.rdy!=null?tag(r.rdy+' 分',r.rdy>=(db.cfg?.passScore||80)?'teal':r.rdy>=65?'orange':'red'):tag('待诊断','gray')}</td><td data-lbl="四象限与合规">${diagCell}<div style="margin-top:3px">${compCell}</div></td><td class="stat-num-cell" data-lbl="必签完成">${r.signReq?`<b>${r.signDone}</b>/${r.signReq}<small class="muted"> (${r.signRate}%)</small>`:'<span class="muted">—</span>'}</td><td class="stat-num-cell" data-lbl="结业/参训">${r.enrTotal?`<b>${r.grad}</b>/${r.enrTotal}`:'<span class="muted">—</span>'}</td><td class="stat-num-cell ${r.heatCls}" data-lbl="考核均分" ${r.heatTip?`title="${esc(r.heatTip)}"`:''}>${r.assessAvg!=null?`<b>${r.assessAvg}</b>`:'<span class="muted">—</span>'}</td><td data-lbl="阅读与活跃"><div>${tag(r.readDocs+'篇/'+r.views+'次',r.readDocs===0?'red':r.readDocs<2?'orange':'teal')}</div><small class="muted">${r.lastAt?esc(r.lastAt.slice(0,10)):'暂无阅读'}</small></td><td data-lbl="待补训">${r.openRem?tag('补训 '+r.openRem,'orange'):r.lowRead?tag('低阅读','orange'):'<span class="muted">0</span>'}</td></tr>`
    }).join('')
    const tablePart=rows.length?`<div class="table-wrap"><table class="cms-table stat-table stat-people-table resp-card-table">${thead}<tbody>${bodyRows}</tbody></table></div>${pplPg.barHtml}${(()=>{const dr=pplPg.slice.find(x=>String(x.idx)===String(view.statCorpusDetailIdx));return dr&&typeof statsCorpusRowDetailHtml==='function'?statsCorpusRowDetailHtml(dr):''})()}`:empty('暂无匹配人员','请调整省份 / 门店 / 岗位 / 四象限诊断 / 时间范围或取消「仅看待补训或低阅读」')
    return filterHtml+quadStripHtml+`<p class="muted stat-note">口径：${esc(statsRangeLabel(range))}；主轨能力分与副轨合规灯号解耦。${actor==='manager'?'已锁定本店全员（隐藏固定组织下拉）。':actor==='regional'?'已按本大区范围隔离。':''}</p>`+tablePart
   })()
  )+
  section('群体 5 维双圈能力雷达与均值对比',`<div class="between wrap" style="margin-bottom:10px"><small class="muted">对比当前筛选人员与全国 / ${isMgr?'本店':'本区'}实战均值，快速定位门店薄弱人（主轨能力分与副轨合规灯号解耦）</small><div class="row">${radarBaseBtns}</div></div><div class="radar-grid">${renderDualRadarSvg(grpRadar,{w:300,h:255,r:88,baseLabel})}${dimScoreTableHtml(grpRadar,baseLabel)}</div>`,isHQ()?btn('goCfgDims','调整维度权重','settings-2','link blueText'):'')
 }
 const statsViewBtns=[
  ['hq','regional','manager','tech','support'].includes(actor)?btn('statSub','按知识点','network',sub==='kp'?'primary slim':'outline slim','kp'):'',
  ['hq','regional','manager'].includes(actor)?btn('statSub','训战 ROI 对照','trending-up',sub==='roi'?'primary slim':'outline slim','roi'):''
 ].filter(Boolean).join('')
 const statsOpBtns=[
  btn('openKbOpsStats','前往知识运营通晒 ↗','chart-column-big','outline slim'),
  isHQ()?btn('toggleCorpusIngest','导入语料结果','upload','outline slim'):'',
  maySeePage('trainHome')?btn('goTopicsPool','课题池','lightbulb','outline slim'):'',
  maySeePage('projects')?go('projects','学习项目','briefcase-business','outline slim'):''
 ].filter(Boolean).join('')
 const statsHeadActions=`<div class="stats-head-actions"><div class="stats-head-group"><span class="stats-head-grp-label">专项视图（页内切换）</span><div class="row wrap" style="gap:6px">${statsViewBtns}</div></div><div class="stats-head-group stats-head-ops"><span class="stats-head-grp-label">操作 / 跨页跳转</span><div class="row wrap" style="gap:6px">${statsOpBtns}</div></div></div>`
 return pageHead('学情与效果','按省份 / 门店 / 人员三级下钻与项目效果走势追踪学情，阅读与活跃口径按角色自动隔离。',statsHeadActions)+
 (typeof statsCorpusIngestPanelHtml==='function'?statsCorpusIngestPanelHtml():'')+
 regionScopeBarHtml()+
 tabBar+
 ((sub==='kp'||sub==='roi')?`<div class="panel" style="padding:10px 16px">${btn('statSub','← 返回学情总览','arrow-left','link blueText',statsResolveSub('',actor))}</div>`:'')+
 rangeBar+body
}

function scanKpReferences(kpId){
 const hasArr=(arr,k)=>Array.isArray(arr)&&arr.includes(k)
 const docs=(db.docs||[]).filter(a=>hasArr(a.kps,kpId)||a.kp===kpId)
 const qs=(db.diagQuestions||[]).filter(q=>q.kp===kpId||hasArr(q.kps,kpId))
 const courses=(db.classes||[]).filter(c=>c.kp===kpId||hasArr(c.kps,kpId))
 const drills=(db.drills||[]).filter(d=>d.kp===kpId||hasArr(d.kps,kpId))
 const projects=(db.projects||[]).filter(p=>p.kp===kpId||hasArr(p.kps,kpId))
 const topics=(db.topicsPool||[]).filter(tp=>tp.kp===kpId||hasArr(tp.kps,kpId))
 const remedials=(db.remedials||[]).filter(r=>r.kp===kpId)
 const lecturers=(db.lecturers||[]).filter(l=>hasArr(l.kps,kpId))
 const vehicles=(db.vehicles||[]).filter(v=>hasArr(v.kps,kpId))
 const tasks=(db.tasks||[]).filter(t=>(t.objectType==='kp'&&(t.objectId===kpId||t.targetId===kpId))||t.kp===kpId||hasArr(t.kps,kpId))
 const cases=(db.storeCases||[]).filter(c=>c.kp===kpId||(c.pdcas||[]).some(pd=>pd.kp===kpId))
 const items=[
  {key:'docs',label:'知识文档',count:docs.length,names:docs.slice(0,4).map(d=>d.title)},
  {key:'qs',label:'题库 / 诊断考题',count:qs.length,names:qs.slice(0,4).map(q=>q.q)},
  {key:'courses',label:'课程与场景课',count:courses.length,names:courses.slice(0,4).map(c=>c.title)},
  {key:'drills',label:'情景对练脚本',count:drills.length,names:drills.slice(0,4).map(d=>d.title)},
  {key:'projects',label:'学习项目',count:projects.length,names:projects.slice(0,4).map(p=>p.name)},
  {key:'topics',label:'培训课题池',count:topics.length,names:topics.slice(0,4).map(tp=>tp.title)},
  {key:'remedials',label:'关联补训任务',count:remedials.length,names:remedials.slice(0,4).map(r=>r.reason||r.id)},
  {key:'lecturers',label:'讲师可授配置',count:lecturers.length,names:lecturers.slice(0,4).map(l=>l.name)},
  {key:'vehicles',label:'车型挂载配置',count:vehicles.length,names:vehicles.slice(0,4).map(v=>v.name)},
  {key:'tasks',label:'关联待办任务',count:tasks.length,names:tasks.slice(0,4).map(t=>t.title||t.id)},
  {key:'cases',label:'门店辅导与改进项',count:cases.length,names:cases.slice(0,4).map(c=>c.id)}
 ].filter(x=>x.count>0)
 const total=items.reduce((s,x)=>s+x.count,0)
 return {total,items}
}
function delKpModal(kpId){
 if(!isOwner()){toast('当前身份不能删除知识点');return false}
 const kp=(db.kps||[]).find(k=>k.id===kpId)
 if(!kp){toast('未找到该知识点');return false}
 const refs=scanKpReferences(kpId)
 const detailHtml=refs.items.length?refs.items.map(it=>`<div style="padding:6px 0;border-bottom:1px dashed #eef2f7;font-size:12.5px"><b>${esc(it.label)}：${it.count} 项</b><div class="muted" style="margin-top:2px;overflow-wrap:anywhere">${it.names.map(n=>esc(String(n||''))).join('、')}${it.count>it.names.length?' 等':''}</div></div>`).join(''):'<p class="muted" style="font-size:12.5px;margin:4px 0 0">当前全站无其他对象引用该知识点。</p>'
 openModal(`删除知识点确认 · ${kp.id}`,`
  <div class="kp-del-confirm" data-kp-id="${esc(kp.id)}">
   <p style="margin:0 0 8px;font-size:13.5px">确定删除知识点「<b>${esc(kp.name)}</b>」（<b>${esc(kp.id)}</b>）吗？</p>
   <div class="subcard" style="margin:8px 0 10px;padding:10px 12px;max-height:260px;overflow:auto">
    <div class="between"><b style="font-size:12.5px">全站引用扫描明细</b>${tag('共 '+refs.total+' 处引用','orange')}</div>
    ${detailHtml}
   </div>
   <p class="muted" style="margin:0 0 12px;font-size:12.5px">确认删除后将同步解除上述文档、题库、课程、对练、学习项目与讲师配置中的知识点挂载，并清理关联补训/待办引用，不会留下悬挂引用。</p>
   <div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button type="button" class="danger" data-a="kpDelConfirm" data-v="${esc(kp.id)}">${ic('trash-2',14)}确认删除知识点</button></div>
  </div>`,true)
 return true
}
function promptDeleteKp(kpId){return delKpModal(kpId)}
function openDelKpModal(kpId){return delKpModal(kpId)}
function deleteKp(kpId){
 if(!isOwner()){toast('当前身份不能删除知识点');return false}
 if(!(db.kps||[]).some(k=>k.id===kpId)){toast('未找到该知识点');return false}
 const cleanObj=o=>{
  if(!o||typeof o!=='object')return
  if(Array.isArray(o.kps)&&o.kps.includes(kpId))o.kps=o.kps.filter(x=>x!==kpId)
  if(o.kp===kpId)o.kp=(Array.isArray(o.kps)&&o.kps[0])||''
 }
 ;(db.docs||[]).forEach(cleanObj)
 ;(db.diagQuestions||[]).forEach(cleanObj)
 ;(db.classes||[]).forEach(cleanObj)
 ;(db.drills||[]).forEach(cleanObj)
 ;(db.projects||[]).forEach(cleanObj)
 ;(db.topicsPool||[]).forEach(cleanObj)
 ;(db.vehicles||[]).forEach(cleanObj)
 ;(db.lecturers||[]).forEach(cleanObj)
 ;(db.storeCoaching||[]).forEach(x=>{if(x&&x.kp===kpId)x.kp=''})
 ;(db.storeCases||[]).forEach(c=>{if(c.kp===kpId)c.kp='';(c.pdcas||[]).forEach(pd=>{if(pd.kp===kpId)pd.kp=''})})
 const removedRemIds=new Set((db.remedials||[]).filter(r=>r.kp===kpId).map(r=>r.id))
 db.remedials=(db.remedials||[]).filter(r=>r.kp!==kpId)
 db.tasks=(db.tasks||[]).filter(t=>{
  if(removedRemIds.has(t.objectId)||removedRemIds.has(t.sourceObjectId))return false
  return !((t.objectType==='kp'&&(t.objectId===kpId||t.targetId===kpId))||t.kp===kpId||(Array.isArray(t.kps)&&t.kps.includes(kpId)))
 })
 db.kps=db.kps.filter(k=>k.id!==kpId)
 if(view.kpId===kpId)delete view.kpId
 save()
 return true
}
function confirmDeleteKp(kpId){
 if(!isOwner()){toast('当前身份不能删除知识点');return false}
 const ok=deleteKp(kpId)
 if(ok){closeModal();render(true);toast('已删除知识点并同步清理全站引用')}
 return ok
}

function filterBuildCourseKpLabels(qRaw){
 const q=norm(qRaw||'')
 document.querySelectorAll('#buildCourseKpGrid [data-bckp-q]').forEach(lb=>{lb.hidden=!!q&&!String(lb.dataset.bckpQ||'').includes(q)})
}
