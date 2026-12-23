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
 if(!cls.length)missing.push('缺课程')
 if(!qs.length)missing.push('缺考题')
 if(!drills.length)missing.push('缺演练')
 return {docs,qa,std,qs,cls,prjs,drills,alert,missing}
}

/* ---------- 1. 知识点与备料 (KP：知识 / 课程 / 题库 / 演练四维挂载) ---------- */
function kpPage(){
 if(typeof ensureCoachData==='function')ensureCoachData()
 const selId=view.kpId||db.kps[0]?.id
 const kp=db.kps.find(k=>k.id==selId)||db.kps[0]
 const kpTab=view.kpTab||'qa',kpQ=norm(view.kpQ||''),kpTreeQ=norm(view.kpTreeQ||'')
 const st=kpAssets(kp.id)
 const unadopted=typeof collectUnadoptedSubs==='function'?collectUnadoptedSubs(kp.id):[]

 const domains=[...new Set(db.kps.map(k=>k.domain))]
 const leftList=`<div class="panel folder-tree">
  <div class="between"><b style="white-space:nowrap">知识点目录 (${db.kps.length})</b>${isHQ()?btn('newKpModal','+ 新增','','link blueText'):''}</div>
  <div class="tree-search">${ic('search',14)}<input type="text" data-k="kpTreeQ" value="${esc(view.kpTreeQ||'')}" placeholder="搜索 KP 编号或名称…"></div>
  <div class="tree-scroll">${domains.map(dom=>{
   const list=db.kps.filter(k=>k.domain==dom&&(!kpTreeQ||norm(k.id+k.name+k.domain).includes(kpTreeQ)))
   if(!list.length)return ''
   const open=!!kpTreeQ||!treeCollapsed['kp:'+dom]
   return `<div class="tree-group"><button type="button" class="tree-parent" data-a="toggleTree" data-v="kp:${esc(dom)}"><span>${open?'▾ ':'▸ '}${esc(dom)}</span><em>${list.length}</em></button>${open?list.map(k=>{
    const a=kpAssets(k.id)
    return `<button type="button" class="tree-child kp-node ${k.id==kp.id?'chosen':''}" data-a="openKp" data-v="${k.id}"><div><span class="kp-code">${esc(k.id)}</span>${a.alert?'<span class="kp-alert">复核</span>':a.missing.length?'<span class="kp-alert">待补</span>':''}<div class="kp-name">${esc(k.name)}</div><small class="muted">${a.docs.length}知 · ${a.cls.length}课 · ${a.qs.length}题 · ${a.drills.length}演</small></div></button>`
   }).join(''):''}</div>`
  }).join('')||'<p class="muted" style="padding:12px;text-align:center">无匹配知识点</p>'}</div>
 </div>`

 const tabDefs=[
  ['qa',`微知识 QA (${st.qa.length})`],
  ['std',`标准知识 (${st.std.length})`],
  ['course',`课程与项目 (${st.cls.length+st.prjs.length})`],
  ['q',`关联题库 (${st.qs.length})`],
  ['drill',`情景演练 (${st.drills.length})`]
 ]

 let tabContent=''
 if(kpTab=='std'||kpTab=='qa'){
  const src=kpTab=='qa'?st.qa:st.std
  const filtered=src.filter(a=>!kpQ||norm(fullDocText(a)+'KB'+a.id).includes(kpQ))
  const pg=paginate(filtered,'kpPg',10)
  tabContent=(pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:260px">标题与正文摘录</th><th style="width:130px">归属目录</th><th style="width:105px">车型</th><th style="width:72px">版本</th><th style="width:140px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(a=>{
   const hit=view.kpQ?extractHitSnippet(a,view.kpQ):null
   return `<tr><td><button type="button" class="link-title" data-a="doc" data-v="${a.id}">${view.kpQ?highlightText(a.title,view.kpQ):esc(a.title)}</button>${hit?`<div class="hit-snippet"><span class="hit-field">${esc(hit.field)}</span><span>${hit.html}</span></div>`:`<div class="muted" style="font-size:12px;margin-top:3px">KB-${a.id} · ${esc(a.answer.slice(0,55))}…</div>`}</td><td><small>${esc(folderShort(a.folder))}</small></td><td><small>${esc((a.cars||[a.m]).slice(0,2).join('/'))}</small></td><td><small>v${esc(a.v)}</small></td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${isOwner()?btn('unbindKpDoc','解绑','','link subtle',kp.id+':'+a.id):''}${btn('doc','查看','arrow-up-right','outline slim',a.id)}</div></td></tr>`
  }).join('')}</tbody></table></div>${pg.barHtml}`:empty(kpTab=='qa'?'暂未挂载微知识 QA':'暂未挂载标准知识',isOwner()?row(btn('bindKpDocsModal','关联已有知识','link-2','light',kp.id),btn(kpTab=='qa'?'newQaForKp':'newStdForKp',kpTab=='qa'?'新建 QA':'新建标准知识','plus','primary',kp.id)):''))
 }else if(kpTab=='course'){
  const rows=[
   ...st.cls.map(c=>({kind:'场景课',id:c.id,pub:c.published!==false,title:c.title,meta:`KB-${c.k} v${c.v} · ${c.role} · ${c.questions.length}题 · 截止 ${c.due}`,act:'roster',v:c.id,label:'明细'})),
   ...st.prjs.map(p=>({kind:'学习项目',id:p.id,pub:true,title:p.name,meta:`${p.status} · 目标：${p.goal.name}`,act:'go',v:'projects',label:'项目'}))
  ].filter(r=>!kpQ||norm(r.title+r.meta).includes(kpQ))
  const pg=paginate(rows,'kpPg',10)
  tabContent=pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:92px">类型</th><th>名称与摘要</th><th style="width:92px">上架状态</th><th style="width:170px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(r=>`<tr><td>${tag(r.kind,r.kind=='学习项目'?'blue':'teal')}</td><td><b>${esc(r.title)}</b><div class="muted" style="font-size:12px;margin-top:3px">${esc(r.meta)}</div></td><td>${r.kind=='场景课'?tag(r.pub?'已上架':'待上架',r.pub?'teal':'orange'):tag('运行中','blue')}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${r.kind=='场景课'&&canPublishAsset(classOf(r.id))?btn('togglePubClass',r.pub?'下架':'上架','','link blueText',r.id):''}${btn(r.act,r.label,'arrow-up-right','outline slim',r.v)}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂未关联课程或学习项目',isOwner()?row(btn('bindKpCoursesModal','关联已有课程','link-2','light',kp.id),btn('buildCourse','新建课程','plus','primary',st.docs[0]?.id||'')):'')
 }else if(kpTab=='q'){
  const filtered=st.qs.filter(q=>!kpQ||norm(q.q+q.why+q.opts.join('')).includes(kpQ))
  const pg=paginate(filtered,'kpPg',10)
  tabContent=pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:260px">场景题干与解析</th><th style="width:185px">标准答案</th><th style="width:90px">依据</th><th style="width:130px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map((q,i)=>`<tr><td><b>${(pg.page-1)*pg.size+i+1}. ${esc(q.q)}</b><div class="muted" style="font-size:12px;margin-top:3px">解析：${esc(q.why)}</div></td><td><span class="tag teal">${'ABC'[q.ans]} · ${esc(q.opts[q.ans].slice(0,16))}</span></td><td>${btn('doc','KB-'+q.kb,'book-open','link blueText',q.kb)}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${isOwner()?btn('editDiagQ','编辑','','link blueText',kp.id+':'+q.id):''}${isOwner()?btn('unbindKpQ','解绑','','link subtle',kp.id+':'+q.id):''}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂未挂载考题',isOwner()?row(btn('bindKpQsModal','关联已有考题','link-2','light',kp.id),btn('newDiagQModal','新增考题','plus','primary',kp.id)):'')
 }else{
  const filtered=st.drills.filter(d=>!kpQ||norm(d.title+d.label+d.role+d.turns.map(t=>t[0]).join('')).includes(kpQ))
  const pg=paginate(filtered,'kpPg',10)
  tabContent=pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:250px">演练场景与客户原话</th><th style="width:95px">场景类型</th><th style="width:90px">上架状态</th><th style="width:190px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(d=>`<tr><td><b>${esc(d.title)}</b><div class="muted" style="font-size:12px;margin-top:3px">${esc(d.role)} · ${d.turns.length} 轮对话 · KB-${d.k}</div></td><td>${tag(d.label,'orange')}</td><td>${tag(d.published!==false?'已上架':'待上架',d.published!==false?'teal':'orange')}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${availableCase(d)?btn('startCoach','去演练','circle-play','light slim',d.id):''}${isOwner()?btn('editDrillModal','编辑','','link blueText',kp.id+':'+d.id):''}${isOwner()?btn('unbindKpDrill','解绑','','link subtle',kp.id+':'+d.id):''}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂未挂载情景演练',isOwner()?row(btn('bindKpDrillsModal','关联已有演练','link-2','light',kp.id),btn('newDrillModal','新增演练','plus','primary',kp.id)):'')
 }

 const tabBarCta=isOwner()?(
  kpTab=='qa'||kpTab=='std'?row(btn('bindKpDocsModal','关联知识','link-2','light slim',kp.id),btn(kpTab=='qa'?'newQaForKp':'newStdForKp',kpTab=='qa'?'新建 QA':'新建标准知识','plus','outline slim',kp.id)):
  kpTab=='course'?row(btn('bindKpCoursesModal','关联课程/项目','link-2','light slim',kp.id),btn('buildCourse','新建课程','plus','outline slim',st.docs[0]?.id||'')):
  kpTab=='q'?row(btn('bindKpQsModal','关联已有考题','link-2','light slim',kp.id),btn('newDiagQModal','新增考题','plus','outline slim',kp.id)):
  row(btn('bindKpDrillsModal','关联已有演练','link-2','light slim',kp.id),btn('newDrillModal','新增演练','plus','outline slim',kp.id))
 ):''

 const rightPane=`<div class="column" style="min-width:0">
  <section class="panel"><div class="between wrap"><div><div class="row">${tag(kp.id,'purple')}${tag(kp.domain,'blue')}${st.alert?tag('源知识换版待复核','orange'):st.missing.length?tag('备料缺口 '+st.missing.length+' 项','orange'):tag('备料齐全 ✓','teal')}<h2 style="margin:0 4px">${esc(kp.name)}</h2></div><p class="muted" style="margin-top:6px">车型：${esc(kp.cars.join(' / '))} · 岗位：${esc(kp.positions.join('、'))} · 达标线：${kp.passScore} 分 · 归口：${esc(kp.owner)}</p>
   <div class="kp-health-row">
    <span class="kp-pill-stat ${st.docs.length?'ok':'miss'}">知识 ${st.docs.length}</span>
    <span class="kp-pill-stat ${(st.cls.length+st.prjs.length)?'ok':'miss'}">课程/项目 ${st.cls.length+st.prjs.length}</span>
    <span class="kp-pill-stat ${st.qs.length?'ok':'miss'}">题库 ${st.qs.length}</span>
    <span class="kp-pill-stat ${st.drills.length?'ok':'miss'}">情景演练 ${st.drills.length}</span>
   </div>
   ${(kp.subPoints||[]).length?`<div class="row wrap" style="gap:6px;margin-top:8px"><small class="muted">高频易错细项（入店辅导联动）：</small>${kp.subPoints.map(s=>tag(s,'blue')).join('')}</div>`:''}
  </div><div class="row">${isOwner()?btn('editKpModal','编辑知识点','pencil-line','outline slim',kp.id):''}${btn('openDiag','本点诊断测','gauge','primary slim',kp.id)}${availableCase(st.drills[0])?btn('startCoach','体验演练','messages-square','light slim',st.drills[0].id):''}</div></div>
  ${unadopted.length?`<div class="warn" style="margin:12px 0 0"><div style="margin-bottom:6px"><b>一线入店辅导新提报问题（未入标准细项）：</b></div>${unadopted.map(u=>`<div class="between wrap" style="gap:8px;margin-top:4px"><span>· <b>${esc(u.text)}</b> <small class="muted">（出现 ${u.count} 次 · ${esc(u.stores.join('、'))}）</small></span>${isOwner()?btn('adoptSubPoint','纳入细项','plus','light slim',kp.id+'|'+u.text):''}</div>`).join('')}</div>`:''}
  ${st.alert?`<div class="warn" style="margin:12px 0 0">关联源知识发生换版或熔断，请复核下方题库与课程。${btn('go','去换版复核','arrow-right','link blueText','ticket')}</div>`:''}</section>
  <section class="panel"><div class="between wrap" style="margin-bottom:12px"><div class="row">${tabDefs.map(([k,l])=>btn('kpTab',l,'','chip '+(kpTab==k?'selected':''),k)).join('')}</div><div class="row">${tabBarCta}<form class="inlineform" data-f="kpSearch">${input('q',view.kpQ||'','在当前页签内搜索')}<button aria-label="搜索">${ic('search')}</button></form></div></div>${tabContent}</section>
 </div>`

 return pageHead('知识点与备料','按知识点统一挂载知识、课程、题库与情景演练。',row(isOwner()?go('publish','上架发布队列','cloud-upload','outline'):'',isHQ()?btn('newKpModal','新增知识点','plus','primary'):''))+
 `<div class="liblayout">${leftList}${rightPane}</div>`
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
   return {
    id:item.id,title:item.q,badge:item.kp||'未归属',badgeColor:'purple',
    meta:`${item.id} · 依据 KB-${item.kb} · 答案 ${'ABC'[item.ans]}`,
    filterKey:item.kp||'未归属',
    searchText:item.id+item.q+item.why+item.opts.join(' ')+'KB'+item.kb,
    snippetField:'答案与解析',snippetHtml:highlightText(`${'ABC'[item.ans]}：${item.opts[item.ans]} · ${item.why}`.slice(0,90),q),
    previewHtml:()=>`<div class="lk-prev-body"><div class="row">${tag(item.id,'purple')}${a?tag('KB-'+a.id+' '+a.title.slice(0,18),'blue'):''}</div><h4>${esc(item.q)}</h4>${item.opts.map((o,i)=>`<p style="margin:3px 0">${i==item.ans?'<b>✓ ':'· '}${'ABC'[i]}. ${esc(o)}${i==item.ans?'</b>':''}</p>`).join('')}<p class="muted" style="margin-top:6px">解析：${esc(item.why)}</p></div>`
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
  const edPos=mode=='edit_kps'?getEditorPositionsLive():null
  const validSet=edPos?new Set(db.kps.filter(k=>(k.positions||[]).some(p=>edPos.includes(p))).map(k=>k.id)):null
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
  const cur=getDraft();cur.kps=[...selected];view.data=cur;dirty=true;toast('已绑定 '+selected.size+' 个知识点')
 }
 linkerState=null;closeModal();render(true)
}

function bindKpDocsModal(kpId){openLinker('kp_docs',kpId)}
function bindKpCoursesModal(kpId){openLinker('kp_courses',kpId)}
function bindKpQsModal(kpId){openLinker('kp_questions',kpId)}
function bindKpDrillsModal(kpId){openLinker('kp_drills',kpId)}
function pickDocKpModal(){
 const pos=typeof getEditorPositionsLive==='function'?getEditorPositionsLive():(view.data?.positions||[])
 if(!pos.length)return toast('请先选择「推荐适用岗位」，再动态匹配对应知识点')
 openLinker('edit_kps',null)
}
function manageDocKpModal(docId){openLinker('doc_kps',docId)}

function newKpModal(){
 openModal('新增知识点',`<form data-f="addKp">${field('知识点名称 *',input('name','','例如：冬季用车续航与热泵保养口径'))}<div class="twocol">${field('所属能力域',select('domain',BASE_CATALOG.map(g=>g.name),'产品与车型'))}${field('归口部门',select('owner',teams,'产品营销部'))}</div>${field('达标分数线',input('passScore',String(db.cfg?.passScore||80),'','number'))}${field('高频易错细项（每行一条，用于入店辅导精准定位，选填）',area('subPoints','','例如：\n一代/新一代配置混淆\n20寸轮毂续航衰减口径\n冬季低温续航异议应对',4))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">创建知识点</button></div></form>`)
}
function addKp(f){
 if(!f.name.trim())return toast('请填写知识点名称')
 const id='KP-X'+String(db.kps.length+1).padStart(2,'0')
 const subPoints=String(f.subPoints||'').split('\n').map(s=>s.trim()).filter(Boolean)
 db.kps.push({id,name:f.name.trim(),domain:f.domain,cars:['全车系'],positions:['零售顾问'],owner:f.owner,passScore:+f.passScore||80,subPoints})
 save();closeModal();nav('kp',{kpId:id},true);toast('已创建知识点 '+id)
}
function editKpModal(kpId){
 const kp=(db.kps||[]).find(k=>k.id===kpId)
 if(!kp)return
 openModal('编辑知识点 · '+kp.id,`<form data-f="saveEditKp"><input type="hidden" name="id" value="${esc(kp.id)}">${field('知识点名称 *',input('name',kp.name,''))}<div class="twocol">${field('所属能力域',select('domain',BASE_CATALOG.map(g=>g.name),kp.domain||'产品与车型'))}${field('归口部门',select('owner',teams,kp.owner||'产品营销部'))}</div>${field('达标分数线',input('passScore',String(kp.passScore||80),'','number'))}${field('高频易错细项（每行一条，仅用于入店辅导定位与复盘聚合；知识/考题/课程仍挂载在主知识点下）',area('subPoints',(kp.subPoints||[]).join('\n'),'每行一条易错细项，例如：\n一代/新一代配置混淆\n20寸轮毂续航衰减口径',5))}<div class="modal-foot"><button type="button" class="outline" data-a="close">取消</button><button class="primary">保存知识点修改</button></div></form>`)
}
function saveEditKp(f){
 const kp=(db.kps||[]).find(k=>k.id===f.id)
 if(!kp)return
 if(!f.name.trim())return toast('请填写知识点名称')
 kp.name=f.name.trim()
 kp.domain=f.domain||kp.domain
 kp.owner=f.owner||kp.owner
 kp.passScore=+f.passScore||kp.passScore||80
 kp.subPoints=String(f.subPoints||'').split('\n').map(s=>s.trim()).filter(Boolean)
 save();closeModal();render(true);toast('已更新知识点 '+kp.id)
}

function newDiagQModal(kpId,qid=''){
 const docs=live().filter(canEdit),existing=qid?db.diagQuestions.find(x=>x.id==qid):null
 if(!docs.length||qid&&!docs.some(x=>x.id===existing?.kb))return toast('请先核对维护权限和依据状态')
 openModal(existing?'编辑考题 · '+existing.id:'新增考题 · '+kpId,`<form data-f="addDiagQ"><input type="hidden" name="kp" value="${esc(kpId||existing?.kp||db.kps[0]?.id)}"><input type="hidden" name="qid" value="${esc(qid)}">${field('关联依据知识',`<select name="kb">${docs.map(d=>`<option data-version="${esc(d.v)}" value="${d.id}" ${(existing?.kb||docs[0]?.id)==d.id?'selected':''}>KB-${d.id} v${esc(d.v)} · ${esc(d.title)}</option>`).join('')}</select>`)}${field('场景题干 *',area('q',existing?.q||'','例如：客户询问 20 寸轮毂续航时应如何回应？',2))}${field('选项 A *',input('o0',existing?.opts?.[0]||''))}${field('选项 B *',input('o1',existing?.opts?.[1]||''))}${field('选项 C *',input('o2',existing?.opts?.[2]||''))}${field('正确选项',select('ans',['A','B','C'],'ABC'[existing?.ans||0]))}${field('解析与依据 *',area('why',existing?.why||'','说明为什么选该项',2))}<button class="primary full spacing">${existing?'保存修改':'保存并挂入知识点'}</button></form>`,true)
}
function addDiagQ(f){
 if(!reviewedSource(f.kb))return toast("请核对知识依据和维护权限")
 if(!f.q.trim()||!f.o0.trim()||!f.o1.trim()||!f.o2.trim())return toast('请填写完整题干和 3 个选项')
 if(f.qid){
  const q=db.diagQuestions.find(x=>x.id==f.qid)
  if(!q||!canEdit(doc(q.kb)))return toast('原题来源不可维护')
  if(q){q.version=(q.version||1)+1;q.reviewedBy=whoAmI();q.reviewedAt=today();q.kb=+f.kb;q.v=doc(f.kb).v;q.q=f.q.trim();q.opts=[f.o0.trim(),f.o1.trim(),f.o2.trim()];q.ans='ABC'.indexOf(f.ans);q.why=f.why.trim()||'请对照原文依据'}
  save();closeModal();render(true);toast('已保存考题修改');return
 }
 db.diagQuestions.push({id:'DQ-'+(db.diagQuestions.length+1),kp:f.kp,kps:[f.kp],kb:+f.kb,v:doc(f.kb).v,q:f.q.trim(),opts:[f.o0.trim(),f.o1.trim(),f.o2.trim()],ans:'ABC'.indexOf(f.ans),why:f.why.trim()||'请对照原文依据'})
 save();closeModal();render(true);toast('已新增考题并挂载至 '+f.kp)
}

function newDrillModal(kpId='',drillId=''){
 const docs=live().filter(canEdit),existing=drillId?drillById(drillId):null
 if(!docs.length||drillId&&!docs.some(x=>x.id===existing?.k))return toast('请先核对维护权限和依据状态')
 const t1=existing?.turns?.[0]||['',[['','']],''],t2=existing?.turns?.[1]||['',[['','']],'']
 const fmtPts=pts=>(pts||[]).map(([n,k])=>n+'='+k).join('\n')
 openModal(existing?'编辑情景演练 · '+existing.id:'新增情景演练',`<form data-f="saveDrill"><input type="hidden" name="id" value="${esc(drillId)}"><input type="hidden" name="kp" value="${esc(kpId||existing?.kps?.[0]||db.kps[0]?.id)}"><div class="twocol">${field('演练标题 *',input('title',existing?.title||'','例如：冬季续航打折异议应对'))}${field('场景标签',select('label',['展厅销售','交付现场','服务咨询','试驾安全','商政政策'],existing?.label||'展厅销售'))}</div><div class="twocol">${field('客户画像 *',input('role',existing?.role||'','例如：北方首购 · 关注冬季通勤'))}${field('依据知识',`<select name="kb">${docs.map(d=>`<option data-version="${esc(d.v)}" value="${d.id}" ${(existing?.k||docs[0]?.id)==d.id?'selected':''}>KB-${d.id} v${esc(d.v)} · ${esc(d.title)}</option>`).join('')}</select>`)}</div>
 <div class="subcard spacing"><h4>回合 1</h4>${field('客户原话 *',area('t1q',t1[0],'客户提出的问题或异议',2))}${field('必说点（每行：点名=关键词1,关键词2）*',area('t1p',fmtPts(t1[1]),'先问通勤环境=通勤,里程,地库,充电',2))}${field('示范口语 *',area('t1s',t1[2],'推荐的规范口语答复',2))}</div>
 <div class="subcard spacing"><h4>回合 2（选填，留空则单回合演练）</h4>${field('客户追问',area('t2q',t2[0],'客户的进一步追问',2))}${field('必说点（每行：点名=关键词1,关键词2）',area('t2p',fmtPts(t2[1]),'不承诺固定折扣=不能,无法,受影响,工况',2))}${field('示范口语',area('t2s',t2[2],'推荐的收口答复',2))}</div>
 <button class="primary full spacing">${existing?'保存演练':'创建并挂入知识点（默认待上架）'}</button></form>`,true)
}
function parseMustPts(text){
 return String(text||'').split('\n').map(l=>l.trim()).filter(Boolean).map(l=>{const [n,...r]=l.split(/[=＝:：]/);return [n.trim(),(r.join('=')||n).trim()]})
}
function saveDrill(f){
 if(!reviewedSource(f.kb))return toast("请核对知识依据和维护权限")
 if(!f.title.trim()||!f.t1q.trim())return toast('请填写演练标题与第 1 轮客户原话')
 const turns=[[f.t1q.trim(),parseMustPts(f.t1p).length?parseMustPts(f.t1p):[['核对前提','核对,确认,前提']],f.t1s.trim()||'请对照依据原文回应。']]
 if(f.t2q.trim())turns.push([f.t2q.trim(),parseMustPts(f.t2p).length?parseMustPts(f.t2p):[['给出下一步','预约,核实,跟进']],f.t2s.trim()||'请按规范跟进处理。'])
 db.drills||=[]
 if(f.id){
  const d=drillById(f.id)
  if(!d||!canEdit(doc(d.k)))return toast('原演练来源不可维护')
  if(d){d.reviewedBy=whoAmI();d.reviewedAt=today();d.title=f.title.trim();d.label=f.label;d.role=f.role.trim()||'门店客户';d.k=+f.kb;d.v=doc(f.kb).v;d.published=d.featured=false;d.turns=turns}
  save();closeModal();render(true);toast('已更新情景演练');return
 }
 const id='DR-'+String(db.drills.length+1).padStart(2,'0')
 db.drills.unshift({id,k:+f.kb,v:doc(f.kb).v,kps:f.kp?[f.kp]:[],icon:'messages-square',label:f.label,title:f.title.trim(),role:f.role.trim()||'门店客户',published:false,featured:false,turns})
 save();closeModal();render(true);toast('已创建情景演练 '+id+'（可前往上架发布）')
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
 if(p.goal&&p.goal.current>=p.goal.target&&p.goal.dir!='低')return '观察期'
 return '已生效'
}
function flowCls(p){
 const f=flowLabel(p)
 return f=='已结项'?'teal':f=='观察期'?'blue':f=='评估中'?'purple':f=='未生效'?'gray':'orange'
}
function projectsPage(){
 const sub=view.sub||'list'
 const scopedEns=db.enrollments.filter(enrollmentInScope)
 const pendApps=scopedEns.filter(e=>e.status=='待审批'||e.status=='取消待审')
 const openRem=(db.remedials||[]).filter(r=>!r.done&&personInScope(r.person))
 const tabs=[
  ['list',`全部项目 (${db.projects.length})`],
  ['approve',`报名审批与候补 (${pendApps.length})`],
  ['remedial',`补训核销 (${openRem.length})`],
  ['calendar','培训日历']
 ]
 let body=''
 if(sub=='list'){
  const pq=norm(view.prjQ||'')
  const list=db.projects.filter(p=>!pq||norm(p.name+p.id+p.goal.name+p.positions.join('')+(p.kps||[]).join('')).includes(pq))
  const pg=paginate(list,'prjPg',10)
  body=`<div class="panel"><div class="between wrap"><small class="muted">按项目名、编号、岗位或关联知识点检索</small><form class="inlineform" data-f="prjSearch">${input('q',view.prjQ||'','搜索学习项目')}<button aria-label="搜索">${ic('search')}</button></form></div></div>`+
  (pg.slice.map(p=>{
   const ens=scopedEns.filter(e=>e.projId==p.id),grads=ens.filter(e=>e.grad).length,met=p.goal.dir=='低'?p.goal.current<=p.goal.target:p.goal.current>=p.goal.target
   const seatStr=p.quota>0?`正式 ${formalSeatCount(p.id)}/${p.quota} · 候补 ${waitlistQueue(p.id).length}`:`${ens.length} 人报名 · ${grads} 人结业`
   const stageHtml=p.type==='新人训'&&p.stages?.length?`<div class="row wrap" style="gap:6px;margin-top:8px"><small class="muted">新人训阶段规则：</small>${p.stages.map(s=>tag(`${s.name}→${s.gate}`,'blue')).join('')}${p.maxSignupAttempts?tag(`限报 ${p.maxSignupAttempts} 次`,'gray'):''}</div>`:''
   return `<section class="panel"><div class="between wrap"><div><div class="row">${tag(flowLabel(p),flowCls(p))}${tag(p.sub||p.type||'未分类','orange')}${tag(p.signup=='报名制'?('报名制 · 名额 '+(p.quota||0)):'指派制',p.signup=='报名制'?'blue':'gray')}${p.topicId?tag('课题 '+p.topicId,'purple'):''}${p.hasOffline?tag('线上+线下班次','blue'):''}<h3>${esc(p.name)}</h3></div><p class="muted" style="margin-top:6px">覆盖岗位：${esc(p.positions.join('、'))}${p.stores?.length?' · 指定门店：'+esc(p.stores.join('、')):''} · 关联 KP：${esc((p.kps||[]).join(' / '))} · 审批人：${esc(p.approver)} · 下发周期 ${esc(p.start||'—')} ~ ${esc(p.due)} · 对照 ${esc(p.rel||'—')} ${esc((REL_METHOD[p.rel]||{}).n||'')} · 观察 ${p.cycle||21} 天</p>${stageHtml}</div><div class="row">${isHQ()&&p.status!='已结项'?btn('closeProjModal','结项与调优','check-check','primary slim',p.id):''}${btn('projSub','报名与候补 ('+ens.length+')','users','outline slim','approve')}${go('stats','看效果','trending-up','light slim')}</div></div>
   <div class="kpis spacing" style="grid-template-columns:repeat(4,1fr)">
    <div class="subcard"><small class="muted">核心指标</small><b>${esc(p.goal.name)}</b></div>
    <div class="subcard"><small class="muted">基线 → 目标 → 当前</small><b>${p.goal.base}${p.goal.unit} → ${p.goal.target}${p.goal.unit} → <span style="color:${met?'#0cad8f':'#df520a'}">${p.goal.current}${p.goal.unit}</span></b></div>
    <div class="subcard"><small class="muted">席位 / 参训结业</small><b>${seatStr}</b></div>
    <div class="subcard"><small class="muted">学习模块与资源来源</small><b>${esc(p.modules.join(' · '))}</b>${(p.learnDocIds?.length||p.paperQIds?.length)?`<div class="muted" style="font-size:11.5px;margin-top:4px">${p.learnDocIds?.length?'学堂知识：'+p.learnDocIds.map(id=>'KB-'+id).join('、'):''}${p.learnDocIds?.length&&p.paperQIds?.length?' · ':''}${p.paperQIds?.length?'组卷：'+p.paperQIds.length+' 题':''}</div>`:''}</div>
   </div>
   ${p.conclusion?`<div class="speech"><b>结项结论：</b>${esc(p.conclusion)}</div>`:''}
   <details><summary>流转日志 (${p.log.length})</summary>${p.log.map(l=>`<p class="logitem">${esc(l)}</p>`).join('')}</details></section>`
  }).join('')||empty('暂无匹配学习项目'))+pg.barHtml
 }else if(sub=='approve'){
  const enQ=norm(view.enQ||''),enSt=view.enSt||'全部'
  const stOpts=['全部','待审批','取消待审','候补','已通过','已取消']
  const filteredEn=scopedEns.filter(e=>(enSt==='全部'||e.status===enSt)&&(!enQ||norm(e.name+e.pos+e.city+(db.projects.find(x=>x.id==e.projId)?.name||'')+(e.cancelReason||'')).includes(enQ)))
  const enPg=paginate(filteredEn,'enPg',10)
  body=section('报名审批 · 候补自动递补 · 取消参训审批',`<div class="between wrap" style="margin-bottom:12px;gap:8px"><div class="row wrap">${stOpts.map(s=>{const n=s==='全部'?scopedEns.length:scopedEns.filter(x=>x.status===s).length;return btn('enSt',`${s} (${n})`,'','chip '+(enSt===s?'selected':''),s)}).join('')}</div><form class="inlineform" data-f="enSearch">${input('q',view.enQ||'','搜索学员 / 城市 / 项目 / 原因')}<button aria-label="搜索">${ic('search')}</button></form></div>`+(enPg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th>学员 / 岗位 / 城市</th><th>报名项目与席位</th><th style="width:150px">分班 / 签到 / 成绩</th><th style="width:105px">状态</th><th style="width:210px;text-align:right">操作</th></tr></thead><tbody>${enPg.slice.map(e=>{
   const p=db.projects.find(x=>x.id==e.projId)
   const wPos=waitlistPos(e)
   const seatInfo=p?.quota>0?`正式 ${formalSeatCount(p.id)}/${p.quota} · 候补 ${waitlistQueue(p.id).length}`:''
   return `<tr><td><b>${esc(e.name)}</b><div class="muted" style="font-size:12px">${esc(e.pos)} · ${esc(e.city)} · ${esc(e.at)}</div>${e.cancelReason?`<div class="muted" style="font-size:11.5px;color:#b45309;margin-top:2px">取消原因：${esc(e.cancelReason)}（${esc(e.cancelBy||'发起')}）</div>`:''}</td><td><div>${esc(p?.name||e.projId)}</div>${seatInfo?`<small class="muted">${seatInfo}</small>`:''}</td><td><div style="font-size:12px">${esc(e.cls||'未分班')}</div><small class="muted">${e.signed?'已签到✓':'未签到'} · ${e.score!=null?e.score+'分':'待录分'}</small></td><td>${statusTag(e.grad?'已闭环':e.status)}${wPos?`<div style="margin-top:4px">${tag('候补 #'+wPos,'orange')}</div>`:''}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${enrollmentButtons(e,p)}</div></td></tr>`
  }).join('')}</tbody></table></div>${enPg.barHtml}`:empty('暂无匹配报名记录')))
 }else if(sub=='calendar'){
  const weeks=calWeeks()
  const limit=(db.cfg&&db.cfg.limit)||10
  const stores=[...new Set(people.map((x,i)=>({x,i})).filter(({x,i})=>x[1]!=='总部运营'&&x[1]!=='区域培训老师'&&personInScope(i)).map(({x})=>x[2]).filter(Boolean))]
  const rows=stores.map(st=>{
   const staff=people.filter(x=>x[2]==st&&x[1]!=='总部运营'&&x[1]!=='区域培训老师')
   const storePos=new Set(staff.map(x=>x[1]))
   const storeCity=(staff[0]||[])[3]||''
   return {st,vals:weeks.map(w=>{
    const act=db.projects.filter(p=>p.status!='已结项'&&p.status!='已下线'&&(p.start||'2026-12-01')<=w&&w<=(p.due||'2026-12-31')&&(p.positions||[]).some(pos=>storePos.has(pos))&&(!p.areas?.length||p.areas.includes('全国')||p.areas.includes(cityToRegion(storeCity))||p.areas.includes(storeCity))).length
    const remCnt=(db.remedials||[]).filter(r=>!r.done&&people[r.person]?.[2]==st&&r.due>=w).length
    return act+remCnt
   })}
  })
  const hot=rows.reduce((n,r)=>n+r.vals.filter(v=>v>limit).length,0)
  body=`<div class="kpis"><section class="panel"><div class="muted">覆盖门店</div><h1>${rows.length}</h1><small>在途任务按门店 × 周统计</small></section><section class="panel"><div class="muted">每店每周上限</div><h1>${limit}</h1><small>配置中心可调</small></section><section class="panel"><div class="muted">超限格数</div><h1 style="color:${hot?'#d94342':'#0cad8f'}">${hot}</h1><small>超限需错开下发</small></section><section class="panel"><div class="muted">统计周期</div><h1>${weeks.length}</h1><small>${weeks[0]} 起共 ${weeks.length} 周</small></section></div>`+
  section('门店在途任务（门店 × 周）',`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:180px">门店</th>${weeks.map(w=>`<th style="width:78px;text-align:center">${w.slice(5)}</th>`).join('')}<th style="width:70px;text-align:center">峰值</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.st)}</b><div class="muted" style="font-size:12px">${esc((people.find(x=>x[2]==r.st)||[])[3]||'')}</div></td>${r.vals.map(v=>`<td style="text-align:center"><span class="tag ${v>limit?'red':v>=limit-1?'orange':'gray'}">${v}</span></td>`).join('')}<td style="text-align:center"><b>${Math.max(...r.vals)}</b></td></tr>`).join('')}</tbody></table></div><p class="muted" style="margin-top:8px">每店每周在途任务 = 现有学习任务下发 + 本次新增项目的叠加；同一批人同周超过 ${limit} 条需错开。</p>`)+
  section('按周下发节奏',`<div class="row wrap">${weeks.map(w=>{const n=db.projects.filter(p=>(p.start||'')<=w&&w<=(p.due||'')).length;return `<div class="subcard" style="min-width:120px"><small class="muted">${w}</small><b>${n} 个项目在途</b></div>`}).join('')}</div>`)
 }else{
  const remAll=(db.remedials||[]).filter(r=>personInScope(r.person)),rf=view.remSrc||'全部',rst=view.remSt||'all',rq=norm(view.remQ||'')
  const ingN=remAll.filter(r=>!r.done).length,doneN=remAll.filter(r=>r.done).length,ovN=remAll.filter(r=>!r.done&&r.due<today()).length
  const filtered=remAll.filter(r=>{
   const per=people[r.person]||['员工',''],kp=db.kps.find(k=>k.id==r.kp)
   const stOk=rst=='all'||(rst=='done'?r.done:rst=='overdue'?!r.done&&r.due<today():!r.done)
   return (rf=='全部'||r.src==rf)&&stOk&&(!rq||norm(per[0]+per[1]+r.kp+(kp?.name||'')+r.reason).includes(rq))
  })
  const pg=paginate(filtered,'remPg',10)
  body=`<div class="kpis"><section class="panel"><div class="muted">进行中补训</div><h1>${ingN}</h1><small>按人 × 知识点追踪</small></section><section class="panel"><div class="muted">已核销关闭</div><h1 style="color:#0cad8f">${doneN}</h1><small>复测或实操达标自动关闭</small></section><section class="panel"><div class="muted">逾期需催办</div><h1 style="color:${ovN?'#d94342':'inherit'}">${ovN}</h1><small>超截止日未核销</small></section><section class="panel"><div class="muted">触发来源</div><h1>3 类</h1><small>换版重考 / 实操回炉 / 错题专项</small></section></div>`+
  section('人 × 知识点统一补训核销',`<div class="between wrap" style="margin-bottom:12px"><div class="row"><select data-k="remSrc" aria-label="来源筛选">${['全部','错题专项','换版重考','实操回炉'].map(o=>`<option ${o==rf?'selected':''}>${o}</option>`).join('')}</select><select data-k="remSt" aria-label="状态筛选"><option value="all" ${rst=='all'?'selected':''}>全部状态</option><option value="open" ${rst=='open'?'selected':''}>进行中</option><option value="overdue" ${rst=='overdue'?'selected':''}>已逾期</option><option value="done" ${rst=='done'?'selected':''}>已核销</option></select></div><div class="row"><form class="inlineform" data-f="remSearch">${input('q',view.remQ||'','搜学员或知识点')}<button aria-label="搜索">${ic('search')}</button></form>${canCoachManage()?btn('newRemModal','指派补训','plus','primary slim'):''}</div></div>`+(pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="width:155px">学员 / 岗位</th><th style="min-width:210px">知识点与触发原因</th><th style="width:95px">来源</th><th style="width:100px">截止日</th><th style="width:90px">状态</th><th style="width:175px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(r=>{
   const per=people[r.person]||['员工',''],kp=db.kps.find(k=>k.id==r.kp),ov=!r.done&&r.due<today()
   return `<tr><td><button type="button" class="person-chip" data-a="openPerson" data-v="${r.person}">${esc(per[0])}</button><div class="muted" style="font-size:12px">${esc(per[1])} · ${esc(per[3]||'')}</div></td><td><div class="row" style="gap:6px">${tag(r.kp,'purple')}<b>${esc(kp?.name||r.kp)}</b></div><div class="muted" style="font-size:12px;margin-top:3px">${esc(r.reason)}</div></td><td>${tag(r.src,r.src=='换版重考'?'orange':r.src=='实操回炉'?'blue':'purple')}</td><td><small style="color:${ov?'#d94342':''}">${esc(r.due)}</small></td><td>${r.done?tag('已核销','teal'):ov?tag('已逾期','red'):tag('进行中','orange')}</td><td style="text-align:right">${r.done?`<small class="muted">${esc(r.doneAt)}</small>`:`<div class="row" style="justify-content:flex-end;gap:6px">${btn('remindRem','催办','bell','outline slim',r.id)}</div>`}</td></tr>`
  }).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无匹配补训记录')))
 }
 return pageHead('学习项目','管理学习项目、报名审批候补递补与补训核销。',row(isHQ()?btn('newProjModal','新建学习项目','plus','primary'):''))+
 regionScopeBarHtml()+
 `<div class="panel">${row(...tabs.map(([k,label])=>btn('projSub',label,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}

function newRemModal(personIdx=''){
 openModal('指派补训任务（人 × 知识点）',`<form data-f="addRem">${field('学员 *',`<select name="person">${people.map((p,i)=>p[1]==='总部运营'||p[1]==='区域培训老师'||!personInScope(i)?'':`<option value="${i}" ${String(i)==String(personIdx)?'selected':''}>${esc(p[0])} · ${esc(p[1])} (${esc(p[2]||'')})</option>`).join('')}</select>`)}${field('关联知识点 *',`<select name="kp">${db.kps.map(k=>`<option value="${k.id}">${k.id} · ${esc(k.name)}</option>`).join('')}</select>`)}${field('触发来源',select('src',['错题专项','换版重考','实操回炉'],'错题专项'))}${field('截止日期',input('due',new Date(Date.parse(today())+7*864e5).toISOString().slice(0,10),'','date'))}${field('补训说明 *',area('reason','','说明需补学的口径或实操项',2))}<button class="primary full spacing">创建并下发补训</button></form>`)
}
function addRem(f){
 if(!canCoachManage()||!people[+f.person]||!db.kps.some(k=>k.id===f.kp&&k.positions.includes(people[+f.person][1])))return toast('请核对学员和适用岗位')
 const id='RM-'+String(db.remedials.length+1).padStart(2,'0')
 const r={id,person:+f.person,kp:f.kp,src:f.src,reason:f.reason.trim()||'定向巩固补训',due:f.due||today(),done:false,doneAt:''}
 r.targets=remTargets(r).filter(t=>assetCurrent(t)&&personAllows(doc(t.kb??t.k),r.person))
 if(r.src==='实操回炉')r.targets=r.targets.filter(t=>classOf(t.id).published!==false&&members(classOf(t.id)).includes(r.person)).slice(0,1)
 if(!r.targets.length)return toast('请先配置有效的复测题或实操课')
 return commitWorkflow(()=>{
  db.remedials.unshift(r)
  db.notices.unshift({text:'补训任务 · '+r.kp+' · '+r.reason,recipient:r.person,page:'learn'})
 },()=>{closeModal();render(true);toast('已下发补训任务 '+id)})
}

function newProjModal(seed={}){return openProjectForm(seed)}
function addProject(f,formEl){
 if(!f.name.trim())return toast('请填写项目名称')
 const kps=db.kps.map(k=>k.id).filter(id=>formEl.querySelector(`input[name="pkp_${id}"]`)?.checked)
 const positions=ALL_POS_NAMES.filter(p=>formEl.querySelector(`input[name="ppos_${p}"]`)?.checked)
 const id='PRJ-'+String(db.projects.length+1).padStart(2,'0')
 const base=+f.base||70,target=+f.target||92
 db.projects.unshift({id,name:f.name.trim(),topicId:f.topicId||'',kps:kps.length?kps:['KP-P01'],positions:positions.length?positions:['零售顾问'],areas:['全国'],goal:{name:f.goalName.trim()||'业务指标达标率',unit:'%',base,target,current:base+4,dir:'高'},modules:['知识与QA学习','KP诊断测验',...(f.hasOffline?['线下班次实操']:[])],hasOffline:!!f.hasOffline,classPub:true,classes:['华东 1 班','华北 1 班'],approver:f.approver,status:'进行中',due:f.due||today(),trend:{before:[base-3,base-1,base,base],after:[base+2,base+4,base+6,base+8],control:[base-2,base,base+1,base+1]},conclusion:'',log:[today()+' 总部创建项目并开放一线报名'],type:f.ptype||'新品训',sub:'',signup:f.psignup||'指派制',roster:f.psignup=='报名制'?'清河大学报名':'按覆盖角色',quota:+f.pquota||0,rel:f.prel||'E',cycle:(TYPE_DEF[f.ptype]||{}).cycle||21,start:f.pstart||today()})
 if(f.topicId){const tp=db.topicsPool.find(x=>x.id==f.topicId);if(tp){tp.flow='已采纳';tp.projectId=id}}
 notify('新学习项目开放报名 · '+f.name.trim(),null,'learn')
 save();closeModal();nav('projects',{sub:'list'},true);toast('学习项目 '+id+' 已发布')
}

function closeProjModal(pid){
 const p=db.projects.find(x=>x.id==pid)
 if(!p)return
 openModal('项目结项与调优 · '+p.id,`<div class="summary"><b>${esc(p.name)}</b><p>目标指标：${esc(p.goal.name)}（基线 ${p.goal.base}% → 目标 ${p.goal.target}% → 当前 ${p.goal.current}%）</p></div><form data-f="closeProject"><input type="hidden" name="pid" value="${pid}">${field('结项决策 *',select('decision',['达标复制推广至全国','未达标 · 发起定向回炉补训','业务变更 · 终止归档'],p.goal.current>=p.goal.target?'达标复制推广至全国':'未达标 · 发起定向回炉补训'))}${field('复盘说明 *',area('note','','总结前后指标变化、高频错题与下一步动作',3))}<button class="primary full spacing">确认结项</button></form>`)
}
function closeProject(f){
 const p=db.projects.find(x=>x.id==f.pid)
 if(!p)return
 p.status='已结项';p.conclusion=f.decision+' · '+(f.note.trim()||'已完成效果复盘')
 p.log.unshift(today()+' 项目结项：'+p.conclusion)
 if(f.decision.includes('回炉')){
  const tpId='TP-'+String(db.topicsPool.length+1).padStart(2,'0')
  db.topicsPool.unshift({id:tpId,title:'【回炉补训】'+p.name,src:'项目结项复盘回流',kp:p.kps[0]||'KP-P01',positions:p.positions,metric:p.goal.name+' 补齐至 '+p.goal.target+'%',priority:'高',flow:'待评估',projectId:'',note:f.note.trim()||'原项目部分指标未达标，回流课题池做定向补训。',date:today()})
  toast('已结项，并生成回炉课题 '+tpId)
 }else toast('项目已结项归档')
 save();closeModal();render(true)
}

/* ---------- 3. 5 分钟诊断测 & 错题本逐题巩固 ---------- */
function openDiagModal(kpFilter=''){
 const items=diagnosticItems(kpFilter)
 if(!items.length)return toast('当前岗位暂无可用诊断题')
 diagnostic={id:crypto.randomUUID(),startedAt:new Date().toISOString(),actor:whoAmI(),person:db.person,items,tasks:db.remedials.filter(r=>!r.done&&r.person===db.person).map(r=>r.id)}
 const qs=items.map(({q,kp})=>({...q,kp}))
 openModal('岗位诊断测（'+qs.length+' 题）',`<p class="muted">提交后自动刷新岗位就绪度，答错题目记入错题本并附示范话术。</p><form data-f="submitDiag"><input type="hidden" name="qids" value="${qs.map(q=>q.id).join(',')}">${qs.map((q,i)=>`<div class="question"><h4>${i+1}. ${tag(q.kp,'purple')} ${esc(q.q)}</h4>${q.opts.map((o,k)=>`<label class="choice"><input type="radio" name="dq_${q.id}" value="${k}">${esc(o)}</label>`).join('')}</div>`).join('')}<button class="primary full spacing">提交诊断测</button></form>`,true)
}
function openMistakesModal(){
 const list=(db.mistakes?.[db.person]||[]).filter(m=>!m.fixed)
 if(!list.length)return toast('错题本已全部巩固清空')
 openModal('错题本巩固',list.map(m=>{
  const q=db.diagQuestions.find(x=>x.id==m.qid),a=doc(m.kb)
  if(!q||!questionFor(q,m.kp)||q.kb!==m.kb)return tag("依据待复核")
  return `<div class="subcard spacing"><div class="between">${tag(m.kp,'purple')}${btn('fixMistake','复测巩固','check','light slim',m.kp)}</div><h4 class="spacing">${esc(q.q)}</h4><p><b>正确做法：</b>${esc(q.opts[q.ans])}</p><p class="muted">解析：${esc(q.why)}</p>${a?.say?`<div class="speech" style="margin:10px 0"><b>示范话术（KB-${a.id}）</b><p>${esc(a.say)}</p></div>`:''}</div>`
 }).join(''),true)
}

/* ---------- 4. 人员与效果大盘（效果大盘 / 人员与就绪度 / 全员错题集） ---------- */
function trendSvg(p){
 const b=p.trend.before,a=p.trend.after.length?[...p.trend.after.slice(0,-1),p.goal.current]:[p.goal.current],ctrl=p.trend.control
 const exp=[...b,...a],cLine=[...b.slice(0,4),...ctrl]
 const w=560,h=190,pl=38,pr=16,pt=18,pb=26
 const all=[...exp,...cLine,p.goal.target]
 const mn=Math.max(0,Math.floor(Math.min(...all)-5)),mx=Math.min(100,Math.ceil(Math.max(...all)+5))
 const X=i=>pl+i*(w-pl-pr)/(exp.length-1),Y=v=>pt+(h-pt-pb)*(1-(v-mn)/(mx-mn||1))
 const poly=(arr,color,dash='')=>`<polyline fill="none" stroke="${color}" stroke-width="2.5" ${dash?'stroke-dasharray="5 4"':''} points="${arr.map((v,i)=>X(i)+','+Y(v)).join(' ')}"/>`+arr.map((v,i)=>`<circle cx="${X(i)}" cy="${Y(v)}" r="3.2" fill="${color}"/>`).join('')
 const cutX=X(b.length-1)+14
 return `<svg viewBox="0 0 ${w} ${h}" style="width:100%;max-width:${w}px;height:auto">
  ${[0,1,2,3].map(k=>{const v=Math.round(mn+(mx-mn)*k/3);return `<line x1="${pl}" x2="${w-pr}" y1="${Y(v)}" y2="${Y(v)}" stroke="#edf1f7"/><text x="${pl-8}" y="${Y(v)+4}" font-size="11" fill="#8995a8" text-anchor="end">${v}%</text>`}).join('')}
  <line x1="${pl}" x2="${w-pr}" y1="${Y(p.goal.target)}" y2="${Y(p.goal.target)}" stroke="#0cad8f" stroke-dasharray="3 3"/><text x="${w-pr}" y="${Y(p.goal.target)-5}" font-size="10" fill="#0cad8f" text-anchor="end">目标线 ${p.goal.target}%</text>
  <line x1="${cutX}" x2="${cutX}" y1="${pt}" y2="${h-pb}" stroke="#ff6600" stroke-dasharray="4 3"/><text x="${cutX+4}" y="${pt+10}" font-size="11" fill="#ff6600">培训开始</text>
  ${poly(cLine,'#9aa7bb',true)}${poly(exp,'#f35d13',false)}
  ${exp.map((_,i)=>`<text x="${X(i)}" y="${h-6}" font-size="10" fill="#8995a8" text-anchor="middle">W${i+1}</text>`).join('')}
 </svg><div class="row muted" style="font-size:12px"><span><b style="color:#f35d13">━</b> 参训门店（${p.goal.base}% → ${p.goal.current}%）</span><span><b style="color:#9aa7bb">┅</b> 对照组</span><span><b style="color:#0cad8f">┅</b> 目标线</span></div>`
}

/* ---------- 4. 员工 5 维双圈能力雷达图 + 人员与效果大盘 ---------- */
function evalDimsOf(){return db.evalDims?.length?db.evalDims:DEFAULT_EVAL_DIMS}
function personRadarItems(idx){
 const dims=evalDimsOf()
 const scores=db.readiness?.[idx]?.scores||{}
 const field=db.fieldScores?.[idx]||{}
 const rdyVal=calcReadiness(idx).val
 return dims.map(d=>{
  const kpVals=d.kps.map(k=>scores[k]).filter(v=>v!=null)
  const outer=kpVals.length?Math.round(kpVals.reduce((a,b)=>a+b,0)/kpVals.length):(rdyVal!=null?rdyVal:Math.max(60,(field[d.dk]||74)+6))
  const inner=field[d.dk]!=null?Math.round(field[d.dk]):Math.max(55,outer-6)
  const gap=outer-inner>=15
  return {dk:d.dk,label:d.name,weight:d.weight,val:outer,innerVal:inner,target:d.target||76,gap}
 })
}
function groupRadarItems(indices){
 const dims=evalDimsOf()
 const all=indices.map(personRadarItems)
 return dims.map((d,i)=>{
  const outAvg=all.length?Math.round(all.reduce((s,r)=>s+r[i].val,0)/all.length):0
  const inAvg=all.length?Math.round(all.reduce((s,r)=>s+r[i].innerVal,0)/all.length):0
  return {dk:d.dk,label:d.name,weight:d.weight,val:outAvg,innerVal:inAvg,target:d.target||76,gap:outAvg-inAvg>=15}
 })
}
function renderDualRadarSvg(items,opt={}){
 const n=items.length,W=opt.w||300,H=opt.h||260,cx=W/2,cy=H/2+4,R=opt.r||86
 if(!n)return '<p class="muted">暂无评价维度</p>'
 const pt=(i,v)=>{const a=-Math.PI/2+i*2*Math.PI/n,rr=R*Math.max(0,Math.min(100,v))/100;return [+(cx+rr*Math.cos(a)).toFixed(1),+(cy+rr*Math.sin(a)).toFixed(1)]}
 const grid=[25,50,75,100].map(g=>`<polygon points="${items.map((_,i)=>pt(i,g).join(',')).join(' ')}" fill="none" stroke="#e9edf4" stroke-width="1"/>`).join('')
 const axes=items.map((_,i)=>{const p=pt(i,100);return `<line x1="${cx}" y1="${cy}" x2="${p[0]}" y2="${p[1]}" stroke="#e9edf4"/>`}).join('')
 const tgt=`<polygon points="${items.map((it,i)=>pt(i,it.target).join(',')).join(' ')}" fill="none" stroke="#98a2b3" stroke-width="1.3" stroke-dasharray="4 3"/>`
 const outer=`<polygon points="${items.map((it,i)=>pt(i,it.val).join(',')).join(' ')}" fill="rgba(43,111,224,.12)" stroke="#2b6fe0" stroke-width="1.8"/>`
 const inner=`<polygon points="${items.map((it,i)=>pt(i,it.innerVal).join(',')).join(' ')}" fill="rgba(243,93,19,.22)" stroke="#f35d13" stroke-width="2.2"/>`
 const dots=items.map((it,i)=>{
  const a=-Math.PI/2+i*2*Math.PI/n,cos=Math.cos(a)
  const p=pt(i,it.innerVal),lp=pt(i,116)
  const anchor=cos>0.25?'start':cos<-0.25?'end':'middle'
  return `<circle cx="${p[0]}" cy="${p[1]}" r="${it.gap?4.3:3.2}" fill="${it.gap?'#d94342':'#f35d13'}"/><text x="${lp[0]}" y="${lp[1]}" font-size="11.5" fill="${it.gap?'#c8323a':'#4f5e75'}" font-weight="${it.gap?'700':'500'}" text-anchor="${anchor}" dominant-baseline="middle">${esc(it.label)}</text>`
 }).join('')
 return `<div class="radar-box"><svg viewBox="-30 -10 ${W+60} ${H+20}" style="width:100%;max-width:${W+16}px;height:auto">${grid}${axes}${tgt}${outer}${inner}${dots}</svg><div class="radar-legend"><span><i style="background:#2b6fe0"></i>学/考掌握度（蓝外圈）</span><span><i style="background:#f35d13"></i>实战开口分（橙内圈）</span><span><i style="background:#98a2b3"></i>${esc(opt.baseLabel||'全城标尺')}（虚线）</span></div></div>`
}
function dimScoreTableHtml(items,baseLabel='标尺'){
 return `<div class="tblwrap"><table class="cms-table radar-tbl"><thead><tr><th>能力维度</th><th style="width:54px">权重</th><th style="width:56px">学/考</th><th style="width:56px">实战</th><th style="width:68px">${esc(baseLabel)}</th><th style="width:82px">诊断</th></tr></thead><tbody>${items.map(it=>`<tr><td><b>${esc(it.label)}</b></td><td><small class="muted">${it.weight}%</small></td><td><b style="color:#2b6fe0">${it.val}</b></td><td><b style="color:${it.gap?'#d94342':'#f35d13'}">${it.innerVal}</b></td><td><small class="muted">${it.target}</small></td><td>${it.gap?tag('凹角预警','red'):it.innerVal>=it.target?tag('达标','teal'):tag('待提升','orange')}</td></tr>`).join('')}</tbody></table></div>`
}

function openPersonModal(idx){
 const p=people[idx]
 if(!p)return
 const rdy=calcReadiness(idx)
 const radar=personRadarItems(idx)
 const concave=radar.filter(x=>x.gap)
 const capScore=Math.round(radar.reduce((s,x)=>s+x.innerVal*x.weight,0)/Math.max(1,radar.reduce((s,x)=>s+x.weight,0)))
 const mis=(db.mistakes?.[idx]||[]).filter(m=>!m.fixed)
 const ens=db.enrollments.filter(e=>e.person==idx)
 const rems=(db.remedials||[]).filter(r=>r.person==idx)
 openModal(`人员档案 · ${p[0]}（${p[1]}）`,
  `<div class="between wrap spacing"><div><div class="row">${tag(p[1],'blue')}${tag(p[3]||'全国','gray')}${tag('实战综合 '+capScore+' 分',capScore>=75?'teal':'orange')}<small class="muted">${esc(p[2]||'')} · 入职 ${p[4]||'-'} 天</small></div></div><div class="row">${canCoachManage()?btn('coachForPerson','入店辅导','notebook-pen','outline slim',idx):''}${btn('newRemForPerson','指派补训','plus','primary slim',idx)}${canCoachManage()?btn('asPerson','切换学员视角','arrow-right','outline slim',idx):''}</div></div>`+
  `<div class="subcard spacing"><h4>5 维双圈能力雷达与各维度评分</h4><div class="radar-grid spacing" style="margin-bottom:0">${renderDualRadarSvg(radar,{w:270,h:238,r:82})}${dimScoreTableHtml(radar)}</div>${concave.length?`<div class="warn" style="margin-top:10px">凹角预警：<b>${esc(concave.map(c=>c.label).join('、'))}</b> 理论学考已达标但现场实战偏低（差 ≥15 分），建议安排情景演练或入店带教。</div>`:''}</div>`+
  `<div class="subcard spacing"><h4>各知识点就绪度（均值：${rdy.val!=null?rdy.val+' 分':'待诊断'}）</h4>${rdy.items.length?rdy.items.map(x=>`<div style="margin-top:8px"><div class="between"><span>${tag(x.kid,'purple')} ${esc(x.kp.name)}</span><b>${x.val} / ${x.kp.passScore} 分</b></div><div class="progress"><i style="width:${x.val}%;background:${x.pass?'#0cad8f':x.val>=65?'#ed8b2d':'#d94342'}"></i></div></div>`).join(''):'<p class="muted" style="margin-top:6px">尚未完成岗位诊断测</p>'}</div>`+
  `<div class="twocol">`+
  `<div class="subcard"><h4>未巩固错题 (${mis.length})</h4>${mis.length?mis.map(m=>{const q=db.diagQuestions.find(x=>x.id==m.qid);return `<p style="font-size:12.5px;margin-top:6px">${tag(m.kp,'red')} ${esc(q?.q||m.qid)}</p>`}).join(''):'<p class="muted" style="margin-top:6px">暂无未巩固错题</p>'}</div>`+
  `<div class="subcard"><h4>参训项目与补训 (${ens.length+rems.length})</h4>${ens.map(e=>{const pr=db.projects.find(x=>x.id==e.projId);return `<p style="font-size:12.5px;margin-top:6px">${tag(e.grad?'已结业':e.status,'blue')} ${esc(pr?.name||e.projId)}</p>`}).join('')}${rems.map(r=>`<p style="font-size:12.5px;margin-top:6px">${tag(r.done?'已核销':'补训中',r.done?'teal':'orange')} ${esc(r.kp)} · ${esc(r.src)}</p>`).join('')||(!ens.length?'<p class="muted" style="margin-top:6px">暂无记录</p>':'')}</div>`+
  `</div>`,true)
}

function buildKbOpsRows(catFilter='全部',days=0){
 const cutoff=days?new Date(Date.parse(today())-days*864e5).toISOString().slice(0,10):''
 return BASE_CATALOG.filter(g=>catFilter==='全部'||g.id===catFilter).map(g=>{
  const fIds=new Set(g.children.map(c=>c.id))
  const allDocs=db.docs.filter(a=>fIds.has(a.folder)&&(!cutoff||a.date>=cutoff))
  const liveDocs=allDocs.filter(effective)
  const expCnt=allDocs.filter(a=>isExpired(a)||isExpiring(a)||isStale(a)).length
  const hits=allDocs.reduce((s,a)=>s+(a.hits||0),0)
  const down=allDocs.reduce((s,a)=>s+(a.down||0),0)
  const ticketsCnt=db.tickets.filter(t=>t.doc&&fIds.has(doc(t.doc)?.folder)).length
  const signs=db.signoffs.filter(s=>fIds.has(doc(s.kbId)?.folder))
  const signRate=signs.length?Math.round(signs.reduce((acc,s)=>acc+signProgress(s).rate,0)/signs.length):100
  const overdueTasks=signs.filter(s=>s.due<today()&&signProgress(s).rate<100).length
  const rule=dirRuleOf(g.id)
  return {id:g.id,name:g.name,owner:rule.owner,pub:liveDocs.length,total:allDocs.length,hits,down,expCnt,ticketsCnt,signRate,overdueTasks}
 })
}
function exportKbOpsCsv(){
 const rows=buildKbOpsRows(view.opsCat||'全部',+(view.opsDays||0))
 const headers=['一级目录','目录负责人','生效发布量','统计期内文档数','累计阅读量','累计点踩','临期或待复核','反馈工单数','必签已知悉率(%)','逾期任务数']
 const lines=[headers.join(','),...rows.map(r=>[r.name,r.owner,r.pub,r.total,r.hits,r.down,r.expCnt,r.ticketsCnt,r.signRate,r.overdueTasks].map(v=>`"${String(v).replace(/"/g,'""')}"`).join(','))]
 const blob=new Blob(['\ufeff'+lines.join('\n')],{type:'text/csv;charset=utf-8'})
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`知擎知识运营通晒报表_${today()}.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 toast('已导出知识运营通晒 CSV 报表')
}
function statsPage(){
 const rawSub=view.statSub||'effect'
 const sub=(!isHQ()&&rawSub==='kbops')?'effect':rawSub
 const allStaff=people.map((p,idx)=>({p,idx})).filter(({p})=>p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 const staffList=allStaff.filter(({idx})=>personInScope(idx))
 const tabs=[
  ['effect','效果大盘'],
  ...(isHQ()?[['kbops','知识运营通晒']]:[]),
  ['people','人员与就绪度 ('+staffList.length+')'],
  ['mistakes','全员错题集']
 ]
 let body=''
 if(sub=='kbops'){
  const opsCat=view.opsCat||'全部',opsDays=+(view.opsDays||0)
  const rows=buildKbOpsRows(opsCat,opsDays)
  const sumPub=rows.reduce((s,r)=>s+r.pub,0),sumHits=rows.reduce((s,r)=>s+r.hits,0),sumDown=rows.reduce((s,r)=>s+r.down,0),sumExp=rows.reduce((s,r)=>s+r.expCnt,0)
  const avgSign=rows.length?Math.round(rows.reduce((s,r)=>s+r.signRate,0)/rows.length):100
  const overdueCnt=rows.reduce((s,r)=>s+r.overdueTasks,0)
  body=`<div class="kpis">
   <section class="panel"><div class="muted">生效知识总量</div><h1>${sumPub}</h1><small>跨 ${rows.length} 个归口目录</small></section>
   <section class="panel"><div class="muted">累计阅读 / 点踩</div><h1>${sumHits}</h1><small>点踩反馈 ${sumDown} 次</small></section>
   <section class="panel"><div class="muted">临期 / 待复核</div><h1 style="color:${sumExp?'#d97706':'#0a9382'}">${sumExp}</h1><small>需Owner及时续期复核</small></section>
   <section class="panel"><div class="muted">必签已知悉 / 逾期</div><h1>${avgSign}%</h1><small>${overdueCnt?overdueCnt+' 项任务逾期':'暂无逾期任务'}</small></section>
  </div>`+
  section('周度知识运营与部门通晒看板',`<div class="between wrap" style="margin-bottom:12px;gap:8px">
   <div class="row wrap" style="gap:8px">
    <select data-k="opsCat" style="width:auto">${[['全部','全部一级目录'],...BASE_CATALOG.map(g=>[g.id,g.name])].map(([v,l])=>`<option value="${v}" ${opsCat===v?'selected':''}>${esc(l)}</option>`).join('')}</select>
    <select data-k="opsDays" style="width:auto">${[[0,'全部时间'],[7,'近 7 天更新'],[30,'近 30 天更新']].map(([v,l])=>`<option value="${v}" ${opsDays===v?'selected':''}>${l}</option>`).join('')}</select>
   </div>
   ${btn('exportKbOpsCsv','导出通晒报表 (CSV)','file-spreadsheet','primary slim')}
  </div>
  <div class="tblwrap"><table class="cms-table"><thead><tr><th>一级归口目录</th><th>目录负责人</th><th>生效发布</th><th>阅读量</th><th>点踩</th><th>临期/待复核</th><th>反馈工单</th><th>已知悉率</th><th>逾期任务</th></tr></thead><tbody>${rows.map(r=>`<tr><td><b>${esc(r.name)}</b></td><td><small>${esc(r.owner)}</small></td><td><b>${r.pub}</b> 条</td><td>${r.hits}</td><td>${r.down?tag(r.down+' 次','orange'):'<span class="muted">0</span>'}</td><td>${r.expCnt?tag(r.expCnt+' 条','red'):tag('健康','teal')}</td><td>${r.ticketsCnt}</td><td>${tag(r.signRate+'%',r.signRate>=80?'teal':'orange')}</td><td>${r.overdueTasks?tag(r.overdueTasks+' 项','red'):'<span class="muted">0</span>'}</td></tr>`).join('')}</tbody></table></div>`)
 }else if(sub=='effect'){
  const records=db.logs.filter(x=>!x.id||canRead(doc(x.id))),n=records.length,bad=records.filter(x=>!x.id&&!x.blocked)
  const signRates=db.signoffs.map(s=>signProgress(s).rate)
  const avgSign=signRates.length?Math.round(signRates.reduce((a,b)=>a+b,0)/signRates.length):100
  const rdyVals=staffList.map(({idx})=>calcReadiness(idx).val).filter(v=>v!=null)
  const avgRdy=rdyVals.length?Math.round(rdyVals.reduce((a,b)=>a+b,0)/rdyVals.length):0
  const ensScope=db.enrollments.filter(enrollmentInScope)
  const grads=ensScope.filter(e=>e.grad).length
  const kpis=[
   ['有效知识 / 微QA',live().length+' 条','含 '+live().filter(a=>a.granularity=='qa').length+' 条 QA · 发布 '+db.stats.pub+' 次','library-big'],
   ['AI 命中与拦截',n?Math.round(100-100*bad.length/n)+'%':'—',records.filter(x=>x.blocked).length+' 次拦截 · '+bad.length+' 条盲区','sparkles'],
   ['定向必签率',avgSign+'%',db.signoffs.length+' 项必签 · '+db.signLogs.length+' 份回执','badge-check'],
   [activeRegionScope()+'平均就绪度',avgRdy?avgRdy+' 分':'—',grads+' / '+ensScope.length+' 项项目结业','gauge']
  ]
  const projFocus=db.projects.find(p=>p.id==view.statProj)||db.projects[0]
  const countByCat=BASE_CATALOG.map(g=>({name:g.name,n:live().filter(a=>g.children.some(c=>c.id==a.folder)).length}))
  const allMis=Object.entries(db.mistakes||{}).filter(([pIdx])=>personInScope(+pIdx)).flatMap(([,list])=>list).filter(m=>!m.fixed)
  const misByKp=db.kps.map(k=>({k,n:allMis.filter(m=>m.kp==k.id).length})).filter(x=>x.n>0).sort((a,b)=>b.n-a.n)
  body=`<div class="kpis">${kpis.map(([t,num,s,ico],i)=>`<section class="panel"><div class="between">${t}<i class="tile ${palette[i]}">${ic(ico)}</i></div><h1>${num}</h1><small>${s}</small></section>`).join('')}</div>`+
  `<div class="twocol">`+
  (projFocus?section('培训前后业务指标走势',`<div class="between wrap spacing"><b>${esc(projFocus.name)}</b><select data-k="statProj">${db.projects.map(p=>`<option value="${p.id}" ${p.id==projFocus.id?'selected':''}>${esc(p.id+' · '+p.name)}</option>`).join('')}</select></div>${trendSvg(projFocus)}<div class="row spacing">${projFocus.status!='已结项'&&isHQ()?btn('closeProjModal','结项调优决策','check-check','primary slim',projFocus.id):tag(projFocus.conclusion||'已结项','teal')}${go('projects','查看全部项目','arrow-up-right','link blueText')}</div>`):'')+
  section('知识分布与高频薄弱知识点',
   countByCat.map((g,i)=>`<div class="bar row"><span>${esc(g.name)}</span><div class="progress ${palette[i]}"><i style="width:${g.n/Math.max(1,...countByCat.map(x=>x.n))*100}%"></i></div><b>${g.n}</b></div>`).join('')+
   `<div class="divider"></div><h4>未巩固高频错题（${esc(activeRegionScope())}）</h4>`+
   (misByKp.length?misByKp.map(({k,n})=>`<div class="record"><div><b>${esc(k.id+' · '+k.name)}</b><small class="muted" style="display:block;margin-top:4px">${n} 人次未巩固</small></div>${isHQ()?btn('remedialForKp','发起回炉补训','refresh-cw','light slim',k.id):btn('openKp','查看知识点','arrow-up-right','outline slim',k.id)}</div>`).join(''):'<p class="muted">当前无聚集性错题。</p>'))+
  `</div>`+
  section('近期提问、拦截与盲区日志',n?records.slice(0,10).map(x=>`<div class="record">${row(tag(branchStatus(x),x.blocked?'red':x.id?'teal':branchStatus(x)=='未命中'?'orange':'blue'),esc(x.q))}${x.id?btn('doc','KB-'+x.id+' v'+x.v,'book-open','link blueText',x.id):x.blocked?tag('已拦截','red'):branchStatus(x)=='未命中'?btn('gap','登记盲区','plus','link blueText',x.q):btn('search','查看','arrow-up-right','link blueText',x.q)}</div>`).join(''):empty('暂无提问记录'))
 }else if(sub=='people'){
  const pq=norm(view.pplQ||''),pPos=view.pplPos||'全部',onlyCare=!!view.pplCare,rBase=view.radarBase||'national'
  const rows=staffList.map(({p,idx})=>{
   const rdy=calcReadiness(idx),mis=(db.mistakes?.[idx]||[]).filter(m=>!m.fixed).length,rem=(db.remedials||[]).filter(r=>r.person==idx&&!r.done).length
   const care=(rdy.val!=null&&rdy.val<(db.cfg?.passScore||80))||mis>0||rem>0
   return {idx,name:p[0],pos:p[1],store:p[2]||'-',city:p[3]||'-',hire:p[4]||0,rdy:rdy.val,mis,rem,care}
  })
  const careCnt=rows.filter(r=>r.care).length
  const filtered=rows.filter(r=>(pPos=='全部'||r.pos==pPos)&&(!onlyCare||r.care)&&(!pq||norm(r.name+r.pos+r.store+r.city).includes(pq)))
  const pg=paginate(filtered,'pplPg',10)
  const natRadar=groupRadarItems(allStaff.map(x=>x.idx))
  const regRadar=groupRadarItems(staffList.map(x=>x.idx))
  const baseRadar=rBase==='region'?regRadar:natRadar
  const baseLabel=rBase==='region'?(activeRegionScope()+'均值'):'全国均值'
  const grpRadar=groupRadarItems(filtered.map(r=>r.idx)).map((it,i)=>({...it,target:baseRadar[i]?.innerVal??it.target}))
  const scopedOpenRem=(db.remedials||[]).filter(r=>!r.done&&personInScope(r.person)).length
  body=`<div class="kpis"><section class="panel"><div class="muted">${esc(activeRegionScope())}人员</div><h1>${rows.length}</h1><small>覆盖 ${new Set(rows.map(r=>r.store)).size} 家门店/中心</small></section><section class="panel"><div class="muted">需重点关注</div><h1 style="color:#d94342">${careCnt}</h1><small>就绪度未达标 / 有错题 / 补训中</small></section><section class="panel"><div class="muted">已测平均分</div><h1>${Math.round(rows.filter(r=>r.rdy!=null).reduce((s,r)=>s+r.rdy,0)/Math.max(1,rows.filter(r=>r.rdy!=null).length))} 分</h1><small>达标线 ${db.cfg?.passScore||80} 分</small></section><section class="panel"><div class="muted">在训补学项</div><h1>${scopedOpenRem}</h1><small>按人 × KP 核销</small></section></div>`+
  section('群体 5 维双圈能力雷达与均值对比',`<div class="between wrap" style="margin-bottom:10px"><small class="muted">对比当前筛选人员与全国/本区实战均值，快速定位门店薄弱人</small><div class="row">${btn('radarBase','对比全国均值','','chip '+(rBase==='national'?'selected':''),'national')}${btn('radarBase','对比'+activeRegionScope()+'均值','','chip '+(rBase==='region'?'selected':''),'region')}</div></div><div class="radar-grid">${renderDualRadarSvg(grpRadar,{w:300,h:255,r:88,baseLabel})}${dimScoreTableHtml(grpRadar,baseLabel)}</div>`,isHQ()?btn('goCfgDims','调整维度权重','settings-2','link blueText'):'')+
  section('人员与岗位就绪度明细（支持直达入店辅导）',`<div class="between wrap" style="margin-bottom:12px"><div class="row">${pickTree('pplPos',POS_TREE,pPos,'全部岗位','按岗位筛选')}${btn('togglePplCare',onlyCare?'✓ 仅看需关注':'仅看需关注','','chip '+(onlyCare?'selected':''))}</div><form class="inlineform" data-f="pplSearch">${input('q',view.pplQ||'','搜姓名、门店或城市')}<button aria-label="搜索">${ic('search')}</button></form></div>`+(pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th>姓名 / 岗位</th><th>门店与城市</th><th style="width:110px">就绪度</th><th style="width:105px">未巩固错题</th><th style="width:105px">待核销补训</th><th style="width:230px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(r=>`<tr><td><button type="button" class="person-chip" data-a="openPerson" data-v="${r.idx}">${esc(r.name)}</button><div class="muted" style="font-size:12px">${esc(r.pos)} · 入职 ${r.hire} 天</div></td><td><div>${esc(r.store)}</div><small class="muted">${esc(r.city)}</small></td><td>${r.rdy!=null?tag(r.rdy+' 分',r.rdy>=(db.cfg?.passScore||80)?'teal':r.rdy>=65?'orange':'red'):tag('待诊断','gray')}</td><td>${r.mis?tag(r.mis+' 题','red'):'<span class="muted">0</span>'}</td><td>${r.rem?tag(r.rem+' 项','orange'):'<span class="muted">0</span>'}</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${btn('openPerson','档案','eye','outline slim',r.idx)}${canCoachManage()?btn('coachForPerson','辅导','notebook-pen','outline slim',r.idx):''}${canCoachManage()?btn('newRemForPerson','补训','plus','light slim',r.idx):''}</div></td></tr>`).join('')}</tbody></table></div>${pg.barHtml}`:empty('暂无匹配人员')))
 }else{
  const mq=norm(view.misQ||'')
  const allEntries=Object.entries(db.mistakes||{}).filter(([pIdx])=>personInScope(+pIdx)).flatMap(([pIdx,list])=>list.map(m=>({...m,person:+pIdx})))
  const agg=db.kps.map(k=>{
   const items=allEntries.filter(m=>m.kp==k.id)
   const open=items.filter(m=>!m.fixed)
   const staffN=new Set(open.map(m=>m.person)).size
   const qIds=[...new Set(open.map(m=>m.qid))]
   return {k,total:items.length,openCnt:open.length,staffN,qIds}
  }).filter(x=>x.total>0&&(!mq||norm(x.k.id+x.k.name).includes(mq))).sort((a,b)=>b.openCnt-a.openCnt)
  const pg=paginate(agg,'misPg',10)
  body=section(`错题集（${esc(activeRegionScope())} · 按知识点聚合）`,`<div class="between wrap" style="margin-bottom:12px"><small class="muted">聚合诊断与测验错题，快速定位共性薄弱口径</small><form class="inlineform" data-f="misSearch">${input('q',view.misQ||'','搜索知识点编号或名称')}<button aria-label="搜索">${ic('search')}</button></form></div>`+(pg.slice.length?`<div class="tblwrap"><table class="cms-table"><thead><tr><th style="min-width:260px">知识点与高频错题</th><th style="width:95px">涉及人数</th><th style="width:95px">未巩固数</th><th style="width:95px">历史累计</th><th style="width:165px;text-align:right">操作</th></tr></thead><tbody>${pg.slice.map(x=>{
   const sampleQ=db.diagQuestions.find(q=>q.id==x.qIds[0])
   return `<tr><td><div class="row" style="gap:6px">${tag(x.k.id,'purple')}<b>${esc(x.k.name)}</b></div>${sampleQ?`<div class="muted" style="font-size:12px;margin-top:4px">高频题：${esc(sampleQ.q)}</div>`:''}</td><td><b>${x.staffN}</b> 人</td><td>${x.openCnt?tag(x.openCnt+' 次','red'):tag('已清零','teal')}</td><td>${x.total} 次</td><td style="text-align:right"><div class="row" style="justify-content:flex-end;gap:6px">${btn('openKp','看题库','arrow-up-right','outline slim',x.k.id)}${isHQ()&&x.openCnt?btn('remedialForKp','发起回炉','refresh-cw','light slim',x.k.id):''}</div></td></tr>`
  }).join('')}</tbody></table></div>${pg.barHtml}`:empty('当前暂无未巩固错题')))
 }
 return pageHead('人员与效果','追踪培训前后指标、人员就绪度与错题聚合（按角色自动隔离大区口径）。',row(go('topics','课题池','lightbulb','outline'),go('projects','学习项目','briefcase-business','primary')))+
 regionScopeBarHtml()+
 `<div class="panel">${row(...tabs.map(([k,l])=>btn('statSub',l,'','chip '+(sub==k?'selected':''),k)))}</div>`+body
}
