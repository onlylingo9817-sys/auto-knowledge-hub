const ic=(n,z=18,cls='')=>`<svg class="ico ${cls}" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]||''}</svg>`
const aiIcon=(n=23)=>`<svg width="${n}" height="${n}" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true"><path d="M12 3Q13 3 13.5 6Q15 13 22 14Q25 15 22 16Q15 17 13.5 24Q12 28 11 24Q10 17 3 16Q-1 15 3 14Q10 12 11 6Q11 3 12 3Z"/><path d="M22 0Q23 6 28 6Q23 7 22 12Q21 7 16 6Q21 5 22 0Z"/></svg>`
const btn=(action,label,ico='',cls='',data='',title='')=>`<button type="button" data-a="${action}" data-v="${esc(data)}" class="${cls}" ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}>${ico?ic(ico):''}${label}</button>`
const mini=(act,ico,label,id='',cls='')=>btn(act,'',ico,'mini '+cls,id,label)
const go=(p,label=names[p],icon='',cls='')=>btn('go',label,icon,cls,p)
const tag=(s,c='gray')=>`<span class="tag ${c}">${esc(s)}</span>`
const opts=(list,v)=>list.map(k=>`<option ${k==v?'selected':''}>${esc(k)}</option>`).join('')
const pick=(name,list,value,label=name)=>`<select aria-label="${label}" data-k="${name}">${opts(list,value)}</select>`
// 单选多级级联筛选器（悬浮上级预览下级，点击末级立即筛选；用于工具栏车型/岗位筛选）
function pickTree(name,tree,value,allLabel,label=name){
 const groups=tree.filter(g=>g.id!=='all')
 const allItems=groups.flatMap(g=>g.items)
 const isFiltered=value&&value!==allLabel
 const curItem=isFiltered?allItems.find(x=>x.v===value):null
 const activeGrp=(curItem&&groups.find(g=>g.items.some(x=>x.v===curItem.v))?.id)||groups[0]?.id||''
 const colTitles=name==='m'?['车系分类','具体车型']:['岗位分组','具体岗位']
 const cid='pt_'+name
 return `<div class="cas-wrap cas-single ${isFiltered?'has-val':''}" data-cas-id="${esc(cid)}" data-cas-single="${esc(name)}" data-cas-all-label="${esc(allLabel)}">
  <button type="button" class="cas-trigger cas-single-trigger" data-cas-toggle="${esc(cid)}" aria-label="${esc(label)}">
   <span class="cas-single-val">${esc(curItem?curItem.label:allLabel)}</span>
   <span class="cas-caret">${isFiltered?`<i class="cas-single-clear" data-cas-pick="${esc(name)}:${esc(allLabel)}" title="重置为${esc(allLabel)}">×</i>`:''}${ic('chevron-down',14)}</span>
  </button>
  <div class="cas-pop cas-miller" id="cas_${esc(cid)}" hidden>
   <div class="cas-head">
    <span>悬浮上级预览下级，点击末级立即筛选</span>
    <div class="cas-head-ops">
     <button type="button" data-cas-pick="${esc(name)}:${esc(allLabel)}">${esc(allLabel)}</button>
    </div>
   </div>
   <div class="cas-cols">
    <div class="cas-col cas-col-l">
     <div class="cas-col-hd">${esc(colTitles[0])}</div>
     <div class="cas-col-body">${groups.map(g=>{
      const hasSel=g.items.some(x=>x.v===value)
      return `<div class="cas-grp-row ${g.id===activeGrp?'is-active':''} ${hasSel?'has-sel':''}" data-cas-grp-row="${esc(cid)}:${esc(g.id)}">
       <span class="cas-grp-name">${esc(g.name)}</span>
       ${hasSel?'<i class="cas-dot"></i>':''}
       <span class="cas-arrow">${ic('chevron-right',14)}</span>
      </div>`
     }).join('')}</div>
    </div>
    <div class="cas-col cas-col-r">
     <div class="cas-col-hd">${esc(colTitles[1])}</div>
     <div class="cas-col-body">${groups.map(g=>`<div class="cas-pane" data-cas-pane="${esc(cid)}:${esc(g.id)}" ${g.id===activeGrp?'':'hidden'}>${g.items.map(it=>{
      const on=it.v===value
      const m=String(it.label).match(/^(.+?)[（(](.+?)[）)]$/)
      const mainTxt=m?m[1]:it.label,subTxt=m?m[2]:''
      return `<button type="button" class="cas-opt ${on?'is-sel':''}" data-cas-pick="${esc(name)}:${esc(it.v)}">
       <span class="cas-opt-txt">${esc(mainTxt)}${subTxt?`<small class="cas-opt-sub">${esc(subTxt)}</small>`:''}</span>
       ${on?ic('check',14):''}
      </button>`
     }).join('')}</div>`).join('')}</div>
    </div>
   </div>
  </div>
 </div>`
}
const empty=(title,sub='',action='')=>`<div class="empty">${ic('inbox',35)}<b>${title}</b><span>${sub}</span>${action}</div>`
const row=(...things)=>`<div class="row">${things.join('')}</div>`
const section=(title,content,more='',cls='')=>`<section class="panel ${cls}"><div class="sectionhead"><h3>${title}</h3>${more}</div>${content}</section>`
const pageHead=(t,sub,cta='',cls='')=>`<div class="pagehead${cls?' '+cls:''}"><div><h1>${t}</h1><div class="muted">${sub}</div></div>${cta}</div>`

// 通用多级级联多选器（Miller 左右分栏：悬浮上级预览下级、勾选上级联动末级、支持全选末级/清空/搜索）
function cascadePickerHtml(id,tree,selected,namePrefix,placeholder='请选择…',dataK='',opt={}){
 const sel=new Set(selected||[])
 const allItems=tree.flatMap(g=>g.items)
 const pills=[...sel].map(v=>{
  const item=allItems.find(x=>x.v===v)
  return `<span class="cas-pill">${esc(item?item.label:v)}<button type="button" data-cas-rm="${esc(id)}:${esc(v)}" title="移除">×</button></span>`
 }).join('')
 const isCar=id==='edCars'||id==='aqCars'||namePrefix==='car_'||namePrefix==='aqCar_'||String(namePrefix).startsWith('kpCar')
 const titleMap={pfKp:['能力域','知识点'],pfStore:['大区','门店'],pfPos:['岗位分组','具体岗位']}
 const colTitles=isCar?['车系分类','适用车型']:(titleMap[id]||['岗位分组','具体岗位'])
 const hint=opt.hint||(isCar?'悬浮上级选项预览下级；勾选车系自动选中该范围内全部车型':'悬浮上级选项预览下级；勾选分组自动选中该范围内全部岗位')
 const activeGrp=(tree.find(g=>g.items.some(x=>sel.has(x.v)))||tree[0])?.id||''
 return `<div class="cas-wrap ${opt.cls||''}" data-cas-id="${esc(id)}" data-cas-ph="${esc(placeholder)}" ${opt.selectMode?'data-cas-select-mode="1"':''}>
  <div class="cas-trigger" data-cas-toggle="${esc(id)}" tabindex="0">
   <div class="cas-pills">${pills||`<span class="muted">${esc(placeholder)}</span>`}</div>
   <span class="cas-caret">${sel.size?`<em>${sel.size}</em>`:''}${ic('chevron-down',15)}</span>
  </div>
  <div class="cas-pop cas-miller" id="cas_${esc(id)}" hidden>
   <div class="cas-head">
    <span>${esc(hint)}</span>
    <div class="cas-head-ops">
     <button type="button" data-cas-select-all="${esc(id)}">全选末级</button>
     <button type="button" data-cas-clear="${esc(id)}">清空</button>
    </div>
   </div>
   <div class="cas-search-bar">${ic('search',14)}<input type="text" data-cas-q="${esc(id)}" placeholder="搜索分类或具体名称…"></div>
   <div class="cas-cols">
    <div class="cas-col cas-col-l">
     <div class="cas-col-hd">${esc(colTitles[0])}</div>
     <div class="cas-col-body">${tree.map(g=>{
      const cnt=g.items.filter(x=>sel.has(x.v)).length
      const gAll=g.items.length>0&&cnt===g.items.length
      return `<div class="cas-grp-row ${g.id===activeGrp?'is-active':''} ${cnt?'has-sel':''}" data-cas-grp-row="${esc(id)}:${esc(g.id)}">
       <input type="checkbox" data-cas-all="${esc(id)}:${esc(g.id)}" ${gAll?'checked':''}>
       <span class="cas-grp-name">${esc(g.name)}</span>
       ${cnt?`<em class="cas-grp-cnt">${cnt}/${g.items.length}</em>`:''}
       <span class="cas-arrow">${ic('chevron-right',14)}</span>
      </div>`
     }).join('')}</div>
    </div>
    <div class="cas-col cas-col-r">
     <div class="cas-col-hd">${esc(colTitles[1])}</div>
     <div class="cas-col-body">${tree.map(g=>`<div class="cas-pane" data-cas-pane="${esc(id)}:${esc(g.id)}" ${g.id===activeGrp?'':'hidden'}>${g.items.map(it=>{
      const m=String(it.label).match(/^(.+?)[（(](.+?)[）)]$/)
      const mainTxt=m?m[1]:it.label,subTxt=m?m[2]:''
      const fullMain=opt.noTruncate?`<span class="cas-item-txt cas-full">${esc(mainTxt)}</span>`:`<span class="cas-item-txt">${esc(mainTxt)}</span>`
      const subMeta=it.sub||subTxt
      return `<label class="cas-item ${sel.has(it.v)?'is-sel':''}" data-cas-label="${esc(g.name+' '+it.label+' '+(it.sub||'')+' '+it.v)}"><input type="checkbox" name="${esc(namePrefix+it.v)}" value="${esc(it.v)}" ${dataK?'data-k="'+esc(dataK)+'"':''} data-cas-item="${esc(id)}:${esc(g.id)}" ${sel.has(it.v)?'checked':''}>${fullMain}${subMeta?`<small class="cas-opt-sub">${esc(subMeta)}</small>`:''}</label>`
     }).join('')}</div>`).join('')}</div>
    </div>
   </div>
   <div class="cas-foot"><small class="muted">已选 ${sel.size} 项${opt.doneHint?' · '+esc(opt.doneHint):''}</small><button type="button" class="primary slim" data-cas-done="${esc(id)}">完成</button></div>
  </div>
 </div>`
}
const brand=`<div class="brand"><svg viewBox="0 0 36 36" width="33" height="33" aria-hidden="true"><rect x="0" y="0" width="36" height="36" rx="10.5" fill="#ff6600"/><path fill="white" d="M6.8 11.5h10q5.7 0 5.7 5.7v7.4h-3.6V17q0-2.2-2.5-2.2h-6v9.8H6.8zm6.1 5.8h3.5v7.3h-3.5zM25 11.5h3.7v13.1H25z"/></svg><b>知擎知识与培训</b></div>`

function badgeFor(p){
 if(p=='tasks')return typeof openTasksForMe==='function'?openTasksForMe().length:0
 // 一线/店长侧「我的学习」红点仅计补训与进行中项目（learnOnlyTotal），必签单独计入「我的必签」，绝不双计
 if(p=='learn')return (isHQ()||isRegional())?0:(typeof myLearningTodoSummary==='function'?myLearningTodoSummary(db.person).learnOnlyTotal:(pendingCourses().length+((db.remedials||[]).filter(r=>!r.done&&r.person===db.person).length)))
 if(p=='review')return db.review.filter(a=>canDraft(a)&&a.status=='待审核').length+(typeof pendingVehReviews==='function'?pendingVehReviews().length:0)
 if(p=='ticket')return db.tickets.filter(t=>visibleTicket(t)&&t.state!='已解决').length+(typeof pendingReviewDocs==='function'?pendingReviewDocs():db.docs.filter(a=>canEdit(a)&&a.trainReviewPending)).length
 if(p=='topics')return 0
 if(p=='publish')return [...db.classes,...db.drills].filter(x=>canPublishAsset(x)&&x.published===false).length
 if(p=='kp')return maySeePage('publish')?badgeFor('publish'):0
 // 学习项目红点仅统计需当前视角审批的强待办（待审批/取消待审），不混入监控类统计数
 if(p=='projects')return db.enrollments.filter(e=>(e.status==='待审批'||e.status==='取消待审')&&(typeof enrollmentInScope!=='function'||enrollmentInScope(e))).length
 if(p=='mySignoff')return typeof myPendingSignoffs==='function'?myPendingSignoffs().length:0
 if(p=='signoff')return (isHQ()||isRegional())?0:myPendingSignoffs().length
 return 0
}
function moduleBadge(m){
 return m.items.filter(([p])=>p!=='tasks'&&maySeePage(p)).reduce((s,[p])=>s+badgeFor(p),0)
}

function paginate(items,pageKey='pg',defaultSize=10){
 const size=+(view[pageKey+'Size']||defaultSize)
 const total=items.length
 const pages=Math.max(1,Math.ceil(total/size))
 const page=Math.min(pages,Math.max(1,+(view[pageKey]||1)))
 const start=(page-1)*size
 const slice=items.slice(start,start+size)
 const nums=[]
 for(let i=1;i<=pages;i++){
  if(i==1||i==pages||Math.abs(i-page)<=1)nums.push(i)
  else if(nums.at(-1)!='…')nums.push('…')
 }
 const barHtml=total?`<div class="pager"><div class="row"><span class="muted">共 <b>${total}</b> 条 · 第 ${page}/${pages} 页</span><select aria-label="每页条数" data-k="${pageKey}Size">${[10,20,50].map(n=>`<option value="${n}" ${n==size?'selected':''}>${n} 条/页</option>`).join('')}</select></div><div class="row">${btn('setPage','上一页','chevron-left','outline slim '+(page<=1?'disabled':''),pageKey+':'+Math.max(1,page-1))}${nums.map(n=>n=='…'?'<span class="muted">…</span>':btn('setPage',String(n),'','slim '+(n==page?'primary':'outline'),pageKey+':'+n)).join('')}${btn('setPage','下一页','chevron-right','outline slim '+(page>=pages?'disabled':''),pageKey+':'+Math.min(pages,page+1))}</div></div>`:''
 return {slice,total,page,pages,size,barHtml}
}

function side(){
 const curModId=moduleOfPage(view.p),isGlobalCfg=view.p==='config'
 const curMod=TOP_MODULES.find(m=>m.id==curModId)||TOP_MODULES[0]
 const visMods=visibleTopModules()
 let active=({zone:'lib',search:'lib',detail:'lib',fav:'lib',recent:'lib',check:'models',trouble:'lib',course:'learn',edit:'manage',projectForm:'projects',topics:'trainHome',publish:'kp',kpAiGen:'kp',training:'storeCoach',cmpEdit:'vehAdmin',cmpAiImport:'vehAdmin',vehTplMgr:'vehAdmin',kbOps:'manage'})[view.p]||view.p
 const visItems=curMod.items.filter(([p])=>maySeePage(p)&&!(isExpert()&&curModId==='train'&&(p==='storeCoach'||p==='projects')))
 const mobileSwitch=visMods.length>1?`<div class="side-mod-switch">${visMods.map(m=>btn('switchModule',m.label,m.icon,m.id==curModId&&!isGlobalCfg?'active':'',m.id)).join('')}</div>`:''
 const renderNavBtn=([p,icon])=>{const n=badgeFor(p);let t=names[p];if(p==='learn'&&typeof myLearningTodoSummary==='function'){const s=myLearningTodoSummary(db.person);t=`我的学习 · 补训与项目待办 ${s.learnOnlyTotal} 项（必签另计于「我的必签」）`}return btn('go',`<span>${names[p]}</span>${n?'<em>'+n+'</em>':''}`,icon,active==p?'active':'',p,t)}
 const fromMod=(['workhub','gov','train'].includes(view.configFromMod)?view.configFromMod:(moduleOfPage(stack.at(-1)?.p||'manage')))
 const cfgBackMap={workhub:['home','返回工作台'],train:['trainHome','返回培训管理'],gov:['manage','返回知识管理']}
 const [cfgBackP,cfgBackLbl]=cfgBackMap[fromMod]||cfgBackMap.gov
 const globalCfgNav=`<small class="nav-sub-label first">全局设置</small>`+
  btn('cfgSub',`<span>自动化任务流转规则</span>`,'list-checks',(view.cfgSub||'taskRules')==='taskRules'?'active':'','taskRules','自动化任务流转规则')+
  btn('cfgSub',`<span>系统状态与角色权限</span>`,'shield-check',view.cfgSub==='data'?'active':'','data','系统状态与角色权限')+
  `<div class="nav-sub-sep"></div>`+btn('go',`<span>${cfgBackLbl}</span>`,'arrow-left','',''+cfgBackP,cfgBackLbl)
 const foldHint=!isGlobalCfg&&curModId==='train'?'<div class="nav-fold-hint" style="padding:4px 12px 6px;font-size:11.5px;color:#7d899a;line-height:1.5">课题池位于「培训总览」内 · 上架发布位于「知识点与备料」内</div>':''
 const navBody=isGlobalCfg?globalCfgNav:Array.isArray(curMod.groups)&&curMod.groups.length
  ? curMod.groups.map((g,gi)=>{
     const gItems=visItems.filter(([p])=>g.items.includes(p))
     if(!gItems.length)return ''
     return `${gi>0?'<div class="nav-sub-sep"></div>':''}<small class="nav-sub-label ${gi===0?'first':''}">${g.label}</small>${gItems.map(renderNavBtn).join('')}${curModId==='train'?foldHint:''}`
    }).join('')
  : `<small>${curMod.label}</small>${visItems.map(renderNavBtn).join('')}${foldHint}`
 return `<aside>${brand}${mobileSwitch}<div class="side-scroll"><div class="navgroup">${navBody}</div></div><div class="side-bottom side-pair">${isHQ()?btn('go','<span>方案</span>','book-open-text',view.p=='plan'?'active':'','plan','方案说明'):''}${btn('go','<span>指南</span>','circle-question-mark',view.p=='guide'?'active':'','guide','演示指南')}</div><div class="profile" data-a="roleDialog" title="切换岗位身份"><span class="avatar">${roles[whoAmI()][0][0]}</span><div><b>${roles[whoAmI()][0]}</b><small>${roles[whoAmI()][3]} · 切换身份</small></div>${ic('chevrons-up-down',15)}</div></aside>`
}

let memoryBannerClosed=false
function memoryBannerHtml(){
 if(!memoryOnly||memoryBannerClosed)return ''
 return `<div id="memoryBanner" class="memory-banner" role="status"><span class="memory-banner-text">当前预览环境禁用了浏览器本地存储，修改仅本次有效、刷新后会重置；如需保存，请下载到本地打开。</span><button type="button" class="memory-banner-close" id="memoryBannerClose" aria-label="关闭提示" title="关闭提示">${ic('x',16)}</button></div>`
}
document.addEventListener('click',e=>{
 if(!e.target.closest('#memoryBannerClose'))return
 memoryBannerClosed=true
 $('#memoryBanner')?.remove()
})

function header(){
 const p=view.p,bar=stack.length?mini('back','arrow-left','返回上一页'):''
 const curModId=moduleOfPage(p),visMods=visibleTopModules()
 const topNav=visMods.length>1?`<nav class="topnav" aria-label="一级导航">${visMods.map(m=>{const n=moduleBadge(m);return btn('switchModule',`<span>${m.label}</span>${n?'<em>'+n+'</em>':''}`,m.icon,(m.id==curModId&&p!=='config')?'active':'',m.id)}).join('')}</nav>`:`<strong class="single-title">${p=='zone'?depts[view.d]+'专区':p=='edit'&&!view.id?'新建知识':names[p]}</strong>`
 const primaryCta=['manage','review','edit'].includes(p)?'':curModId=='train'&&isHQ()
  ?btn('newProjModal','<span>新建项目</span>','plus','primary new')
  :isOwner()
   ?btn('pickTemplate','<span>新建知识</span>','plus','primary new')
   :btn('go','<span>AI 搜问</span>','sparkles','primary new','ai','AI 搜问')
 const taskCnt=badgeFor('tasks')
 const cfgGear=maySeePage('config')?mini('go','settings-2','全局设置','config',p==='config'?'active':''):''
 return `<header><div class="row navtitle">${mini('collapse','panel-left','展开或收起导航','','desktop')}${mini('menu','menu','打开导航','','mobile')}${bar}<i class="vline desktop"></i>${topNav}</div><div class="actions">${btn('roleDialog','<span>'+roles[whoAmI()][0]+'</span>','shield-check','scopeBtn','','切换演示身份')}${p!='home'?mini('find','search','全局搜索 (⌘K)'):''}${embedded?'':row(btn('splitPreview',splitPhone?'<span>关闭分屏</span>':'<span>手机分屏</span>','smartphone',splitPhone?'light preview-btn':'soft preview-btn'),btn('preview','<span>多端</span>','monitor-smartphone','soft preview-btn','','多端预览'))}${btn('go',`<span>任务</span>${taskCnt?'<em>'+taskCnt+'</em>':''}`,'clipboard-check','soft preview-btn task-nav-btn '+(p=='tasks'?'active':''),'tasks','任务中心')}${cfgGear}${mini('go','bell','消息中心','inbox',db.notices.some(n=>!n.read&&noticeVisible(n))?'unread':'')}<i class="vline"></i>${primaryCta}</div></header>`
}

function footnav(){return `<nav class="footnav">${[['home','house','工作台'],['lib','library-big','知识'],['ai','sparkles','AI 搜问'],['learn','book-marked','学习'],['more','menu','更多']].map(([p,i,n])=>btn(p=='more'?'menu':'go',n,i,view.p==p?'current':'',p)).join('')}</nav>`}

const renderers={home,access:accessPage,coach:coachingPage,learn:learning,training,storeCoach:storeCoachPage,course:coursePage,lib:library,fav:library,recent:library,zone:library,search:library,detail:article,ai:chat,models:catalog,vehAdmin:vehAdminPage,cmpEdit:cmpEditPage,cmpAiImport:cmpAiImportPage,vehTplMgr:vehTplMgrPage,compare,check:checklist,trouble,manage:desk,review:desk,catalogCfg:catalogCfgPage,edit:editor,ticket:tickets,stats:statsPage,plan:planPage,inbox,guide,kp:kpPage,kpAiGen:kpAiGenPage,projects:projectsPage,projectForm:projectFormPage,signoff:signoffPage,mySignoff:mySignoffPage,trainHome:trainHomePage,topics:topicsPage,publish:publishPage,kbConfig:kbConfigPage,trainConfig:trainConfigPage,config:configPage,tasks:taskCenterPage,kbOps:kbOpsPage}

function render(keep=false){
 if(typeof rt!=='undefined'&&rt){rt.destroy();rt=null}
 if($("#matches"))hideMatches()
 if(!maySeePage(view.p))view={p:'home'}
 if(typeof syncTrainingTasks==='function')syncTrainingTasks()
 if(view.p==='topics')view={...view,p:'trainHome',thMain:'topics'}
 else if(view.p==='publish')view={...view,p:'kp',kpView:'publish'}
 else if(view.p==='training')view={...view,p:'storeCoach',scMain:'daily'}
 if(view.p==='stats'&&view.statSub==='kbops'){view={...view,p:'kbOps'};delete view.statSub}
 const y=scrollY
 const mgWrapScroll=view.p==='manage'?(document.querySelector('.table-wrap')?.scrollLeft||0):0
 document.body.className=(collapsed?'compact ':'')+(more?'showmenu ':'')+(embedded?'embedded ':'')+(splitPhone&&!embedded?'split-open':'')
 $('#app').innerHTML=side()+`<div class="shade navshade" data-a="menu"></div><div class="stage">${memoryBannerHtml()}${header()}<main>${renderers[view.p]()}</main></div>`+footnav()
 const nextMgWrap=document.querySelector('.table-wrap')
 if(view.p==='manage'&&nextMgWrap&&mgWrapScroll)nextMgWrap.scrollLeft=mgWrapScroll
 document.title=(view.p=='home'?'工作台':names[view.p])+' · 知擎汽车知识库与培训全链路'
 if(view.p=='edit'){richMount();if(typeof updateRevBarDom==='function')updateRevBarDom()}
 if(typeof hydrateFeishuBlocks==='function')hydrateFeishuBlocks(document)
 if(view.p=='plan')$$('.prose h2').forEach((x,i)=>x.id='s'+i)
 window.scrollTo(0,keep?y:(view.y||0))
 if(view.p==='manage'&&view.mgRowMenu&&typeof positionMgMorePop==='function')positionMgMorePop()
 if(view.pfTplOpen&&typeof pfPositionTplPop==='function')pfPositionTplPop()
 if(view.p=='ai'&&!keep)toEnd()
 syncSplitFrame()
}

function allowLeave(){
 if(view.p==='edit'&&view.data?.isTempDraft&&!view.data?.hasUserModified)return true
 if(view.p==='projectForm'&&typeof pfDraft!=='undefined'&&pfDraft&&pfDraft._dirty){
  if(!confirm('项目表单有尚未保存的修改，确认离开并放弃未保存内容？'))return false
  pfDraft._dirty=false;return true
 }
 return view.p!=='edit'||!dirty||confirm('尚有未保存的编辑，确认离开？')
}
function nav(p,extra={},replace=false){
 if(!allowLeave())return
 if(p==='topics'){
  if(!maySeePage('topics')){p='home';extra={}}
  else{p='trainHome';extra={thMain:'topics',...extra}}
 }else if(p==='publish'){
  if(!maySeePage('publish')){p='home';extra={}}
  else{p='kp';extra={kpView:'publish',...extra}}
 }else if(p==='training'){
  if(!maySeePage('training')){p='home';extra={}}
  else{p='storeCoach';extra={scMain:'daily',...extra}}
 }
 if(p==='stats'&&extra&&extra.statSub==='kbops'){const {statSub,...rest}=extra;p='kbOps';extra=rest}
 if(p!=='edit'&&p!=='projectForm'&&typeof pfStudyDocReturnCtx!=='undefined'&&pfStudyDocReturnCtx)pfStudyDocReturnCtx=null
 if(p==='kbConfig'&&(extra?.kbCfgSub==='vehTpl'||extra?.kbCfgSub==='dicts')){
  const targetSub=extra.kbCfgSub==='dicts'?'dicts':'fields'
  p='vehTplMgr';extra={...extra,vehTplMgrTab:targetSub};delete extra.kbCfgSub
 }
 if(p==='config'&&(extra?.cfgSub==='vehTpl'||extra?.cfgSub==='dicts')){
  const targetSub=extra.cfgSub==='dicts'?'dicts':'fields'
  p='vehTplMgr';extra={...extra,vehTplMgrTab:targetSub};delete extra.cfgSub
 }
 if(p==='projects'&&extra?.sub==='calendar'){extra={...extra,sub:'resources',resTab:'load'}}
 if(p==='config'){
  const fromM=view.p==='config'?(view.configFromMod||'gov'):moduleOfPage(view.p)
  extra={...extra,configFromMod:['workhub','gov','train'].includes(fromM)?fromM:'workhub'}
 }
 if(p==='config'&&extra?.cfgSub){
  const kbMap={knowTpl:'knowTpl',searchCfg:'searchCfg'}
  const trMap={rules:'rules',dims:'rules',typeDef:'trainDict',projTpl:'projTpl',qRule:'qRule',trainDict:'trainDict'}
  if(kbMap[extra.cfgSub]){p='kbConfig';extra={...extra,kbCfgSub:kbMap[extra.cfgSub]};delete extra.cfgSub}
  else if(trMap[extra.cfgSub]){p='trainConfig';extra={...extra,trainCfgSub:trMap[extra.cfgSub]};delete extra.cfgSub}
 }
 if(typeof vehCompReturnCtx!=='undefined'&&vehCompReturnCtx){
  const keepCompCtx=(p==='vehAdmin'&&extra&&!extra.modelId&&extra.vehAdminTab==='comp')||p==='cmpEdit'||p==='cmpAiImport';
  if(!keepCompCtx)vehCompReturnCtx=null;
 }
 if(view.p==='edit'&&view.data?.id&&typeof releaseMyEditLock==='function')releaseMyEditLock(view.data.id)
 $('#toast').classList.remove('on');if(!replace&&view.p!='edit'){stack.push({...view,y:scrollY});if(stack.length>30)stack.shift()}
 // F4：跨页保留统一组织范围态，确保学情 / 入店辅导 / 学习项目口径一致
 const scopeState={}
 for(const k of ['regScope','scopeChannel','scopeStoreType'])if(view[k]!==undefined)scopeState[k]=view[k]
 // Item 43：从单车详情进入全局参数字段主表时自动记录返回上下文（含维护态与 Tab），不触碰车辆草稿
 if(p==='vehTplMgr'&&extra&&!Object.prototype.hasOwnProperty.call(extra,'_fieldDictBack')&&(view.p==='vehAdmin'||view.p==='models')&&view.modelId){
  extra={...extra,_fieldDictBack:{p:view.p,modelId:view.modelId,vehEditMode:!!view.vehEditMode,vehTab:view.vehTab||'spec',vehAdminTab:view.vehAdminTab||'own',vehMasterUnlocked:!!view.vehMasterUnlocked,vehColdDismissed:!!view.vehColdDismissed,vehDiffOnly:!!view.vehDiffOnly,vehSpecOpen:view.vehSpecOpen?structuredClone(view.vehSpecOpen):undefined}}
 }
 view={...scopeState,p,...extra};more=false;dirty=false;closeModal();render()
}
function back(){
 if(!allowLeave())return
 if(view.p==='edit'&&view.data?.id&&typeof releaseMyEditLock==='function')releaseMyEditLock(view.data.id)
 view=stack.pop()||{p:'home'};dirty=false;more=false;closeModal();render()
}
function toast(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('on');toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),2800)}
function openModal(title,content,wide=false){
 if(view){view.edTypeMenu=false;view.insertMenuOpen=false;view.moreMenu=false;view.edReadinessOpen=false}
 $$('.ed-type-pop,.ins-dd-pop,.ed3-more-pop,#secPermPop').forEach(x=>x.remove())
 if($('#edReadinessPop'))$('#edReadinessPop').hidden=true
 modal={title};$('#overlay').innerHTML=`<div class="shade" data-a="close"></div><div class="modal ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sectionhead modal-hd"><h3>${esc(title)}</h3>${mini('close','x','关闭')}</div><div class="modal-body">${content}</div></div>`
 if(typeof hydrateFeishuBlocks==='function')hydrateFeishuBlocks($('#overlay'))
 document.body.style.overflow='hidden';if(!wide)$('.modal input:not([type=hidden]),.modal textarea')?.focus({preventScroll:true})
}
function closeModal(){if($('#ingest')){incoming=[];sessionNo++}if(typeof linkerState!=='undefined')linkerState=null;if(typeof posPickerState!=='undefined')posPickerState=null;if(typeof batchAssignState!=='undefined')batchAssignState=null;if(typeof view!=='undefined'&&view)view.readHistModal=null;modal=null;$('#overlay').innerHTML='';if(!$('#preview').innerHTML)document.body.style.overflow=''}

function art(i){
 const [a,b,c]=[['#aacfff','#528aff','#2054ed'],['#8aeee2','#37d5be','#07ad9e'],['#ffda9e','#ffaf5c','#ff761e'],['#d7c5ff','#aa84ff','#7446ed']][i]
 const g='url(#g'+i+')',h='url(#h'+i+')',w='url(#w'+i+')'
 const bar=(x,y,t,s=16)=>`<path fill="${g}" d="M${x} ${y}l${s} -7v${-t}l${-s} 7z"/><path fill="${h}" d="M${x} ${y}l-10 -6v${-t}l10 6z"/><path fill="${w}" d="M${x} ${y-t}l-10 -6 16 -7 10 6z"/>`
 return `<svg class="art" aria-hidden="true" viewBox="0 0 112 96"><defs><linearGradient id="g${i}" x1=".25" x2=".7" y2="1"><stop stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient><linearGradient id="h${i}" x2=".7" y2="1"><stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><linearGradient id="w${i}" x2=".5" y2="1"><stop stop-color="white"/><stop offset="1" stop-color="${a}"/></linearGradient></defs><ellipse cx="60" cy="81" rx="37" ry="7" fill="${c}" opacity=".12" style="filter:blur(4px)"/>${[
`<g transform="translate(0,2)"><path d="M15 64 75 39 101 56 41 85Z" fill="${a}" opacity=".5"/>${bar(39,78,19)}${bar(60,68,32)}${bar(81,58,42)}<path d="M13 53 33 31 45 33 68 9M54 10 69 8 69 22" stroke="${g}" stroke-linecap="round" stroke-linejoin="round" stroke-width="5" fill="none"/></g>`,
`<path fill="${h}" d="M19 26 54 44V84L19 65Z"/><path fill="${g}" d="M54 44 91 26V65L54 84Z"/><path fill="${w}" d="M19 26 55 9 91 26 54 45Z"/><path fill="white" opacity=".77" d="M32 20 42 15 77 33V49l-10 5v-16Z"/><path stroke="white" opacity=".8" stroke-width="4" d="M26 57 40 64"/><circle cx="83" cy="67" r="16" fill="${g}" stroke="#effffd" stroke-width="3"/><path d="m76 67 5 5 10-10" fill="none" stroke="white" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>`,
`<g transform="translate(3,2) rotate(12 44 47)"><path d="M9 46 20 27 43 27 55 46 43 66 20 66Z" fill="${h}"/><circle cx="32" cy="46" r="10" fill="#fff5e9" stroke="${a}" stroke-width="4"/></g><path id="sp" d="M81 15A22 22 0 0 0 52 40L25 66C15 78 30 92 42 81L69 55A22 22 0 0 0 94 26L80 39 68 36 66 26Z" fill="${g}"/><use href="#sp" x="-4" y="-5" fill="${h}" style="filter:brightness(1.11)"/><path d="M77 10A22 22 0 0 0 48 35L21 61C11 73 26 87 38 76L65 50A22 22 0 0 0 90 21L76 34 64 31 62 21Z" fill="${h}"/><circle cx="29" cy="68" r="5" fill="#fff" stroke="${b}" stroke-width="2"/>`,
`<path d="M38 17 64 6 86 17 60 29Z" fill="${w}"/><path d="M38 17 60 29V85L38 73Z" fill="${h}"/><path d="M60 29 86 17V72L60 85Z" fill="${g}"/><path d="M15 44 34 35 53 45 34 55Z" fill="${w}"/><path d="M15 44 34 55V82L15 71Z" fill="${h}"/><path d="M34 55 53 45V72L34 82Z" fill="${g}"/>${[0,10,20,30].map(x=>`<path d="M66 ${36+x}l14 -6" stroke="white" opacity=".8" stroke-width="4"/>`).join('')}<path d="M39 60l9-5m-9 14 9-5" stroke="white" stroke-width="3"/><path fill="${h}" d="m80 57 11 5v19l-11 -5z"/><path fill="${w}" d="m80 57 11 -5 11 5 -11 5z"/><path fill="${g}" d="M91 62l11 -5v18l-11 6z"/>`][i]}</svg>`
}

function searchForm(s='',hero=false){
 return `<form data-f="search" class="qbox ${hero?'heroform':''}">${hero?aiIcon(25):ic('search',20)}<input id="search" autocomplete="off" aria-controls="matches" aria-expanded="false" name="q" value="${esc(s)}" placeholder="搜索知识、政策、排查指引，或直接提问…" aria-label="搜索知识或提问"><kbd>⌘ K</kbd><button class="primary" title="搜索并提问" aria-label="搜索并提问">${ic('arrow-right',22)}</button></form>`
}

function roleQuickTools(){
 const r=whoAmI()
 if(r=='manager')return [['storeCoach','building-2','入店辅导'],['coachDaily','award','晨会带教'],['projects','briefcase-business','报名审批'],['stats','chart-no-axes-combined','效果大盘']]
 if(r=='testdrive')return [['doc:127','triangle-alert','试驾红线'],['compare','git-compare-arrows','车型对比'],['coach','messages-square','接待陪练'],['learn','gauge','诊断与学习']]
 if(r=='delivery')return [['doc:102','book-open','交付 SOP'],['models','car-front','车型库'],['learn','gauge','诊断与学习'],['coach','messages-square','接待陪练']]
 if(r=='service'||r=='parts')return [['trouble','wrench','服务排查'],['lib','library-big','知识目录'],['coach','messages-square','接待陪练'],['learn','gauge','诊断与学习']]
 return [['compare','git-compare-arrows','车型对比'],['models','car-front','车型库'],['trouble','wrench','服务排查'],['learn','gauge','诊断与学习']]
}

function managerCockpitHtml(){
 if(whoAmI()!=='manager')return ''
 if(typeof ensureCoachData==='function')ensureCoachData()
 const mgrIdx=roles.manager?.[2]??db.person
 const mgr=people[mgrIdx]||current()
 const mgrStores=typeof managerStores==='function'?managerStores():[]
 const myStore=(view.mgrActiveStore&&mgrStores.includes(view.mgrActiveStore))?view.mgrActiveStore:(typeof managerStore==='function'?managerStore():(mgr[2]||''))
 const mgrStoreSwitch=mgrStores.length>1?`<select data-k="mgrActiveStore" aria-label="切换管理门店">${mgrStores.map(st=>`<option value="${esc(st)}" ${st===myStore?'selected':''}>${esc(st)}</option>`).join('')}</select>`:tag(myStore||'未分配门店','blue')
 const storeStaff=people.map((p,idx)=>({p,idx})).filter(({p})=>p[2]===myStore&&p[1]!=='总部运营'&&p[1]!=='区域培训老师')
 const frontline=storeStaff.filter(({p})=>p[1]!=='门店店长')

 // 1. 新政必签进度（按本店全员与当前有效必签动态聚合）
 const activeSigns=(db.signoffs||[]).filter(s=>typeof signCurrent==='function'?signCurrent(s):true)
 const signStaffStats=storeStaff.map(({p,idx})=>{
  const req=activeSigns.filter(s=>{
   const kb=doc(s.kbId)
   return s.positions.includes(p[1])&&(!kb||personAllows(kb,idx))
  })
  const unsigned=req.filter(s=>!(db.signLogs||[]).some(l=>l.signId===s.id&&l.person===idx))
  return {idx,name:p[0],pos:p[1],reqCnt:req.length,unsignedCnt:unsigned.length}
 }).filter(x=>x.reqCnt>0)
 const signDoneStaff=signStaffStats.filter(x=>x.unsignedCnt===0)
 const signPendingStaff=signStaffStats.filter(x=>x.unsignedCnt>0)

 // 2. 人员薄弱与补训（动态聚合本店一线未核销补训 + 四源诊断薄弱项）
 const weakStaff=frontline.map(({p,idx})=>{
  const openRems=(db.remedials||[]).filter(r=>!r.done&&r.person===idx)
  const diag=typeof aggregatePersonDiagnosis==='function'?aggregatePersonDiagnosis(idx,myStore):{weakTags:[]}
  const tags=[]
  openRems.forEach(r=>{
   const ov=r.due&&r.due<today()
   tags.push({txt:`${r.kp}${ov?'(逾期补训)':'(待补训)'}`,color:ov?'red':'orange'})
  })
  ;(diag.weakTags||[]).forEach(w=>{
   if(tags.length<3&&!tags.some(t=>t.txt.includes(w.kp||w.label))){
    tags.push({txt:(w.kp?w.kp+' ':'')+String(w.label||'').slice(0,12),color:'purple'})
   }
  })
  return {idx,name:p[0],pos:p[1],remCnt:openRems.length,tags}
 }).filter(x=>x.remCnt>0||x.tags.length>0)
 const totalStoreOpenRems=weakStaff.reduce((s,x)=>s+x.remCnt,0)

 // 3. 今日晨会与入店辅导（动态读取本店入店辅导档案与在途整改）
 const myCase=(db.storeCases||[]).find(c=>c.store===myStore&&c.stage!=='已结项')||(db.storeCases||[]).find(c=>c.store===myStore)
 const pdcas=myCase?.pdcas||[]
 const pdDone=pdcas.filter(x=>x.done).length
 const pdOpen=pdcas.length-pdDone
 const huddleCourse=(db.classes||[]).find(c=>typeof courseOwner==='function'&&courseOwner(c)&&active(c)&&c.published!==false)
 const m=myCase?.metric

 return `<section class="panel mgr-cockpit" id="mgrCockpit" aria-label="本店今日驾驶舱">
  <div class="between wrap mgr-cockpit-hd">
   <div class="row wrap" style="gap:8px">
    ${ic('building-2',19,'blueText')}
    <b>本店今日驾驶舱</b>
    ${mgrStoreSwitch}
    <small class="muted">店长 ${esc(mgr[0])} · 本店在编 ${storeStaff.length} 人 · 每日必看 3 件事</small>
   </div>
   <div class="row wrap" style="gap:6px">
    ${btn('go','效果大盘','chart-no-axes-combined','link blueText','stats')}
   </div>
  </div>
  <div class="mgr-cockpit-grid">
   <div class="mgr-cockpit-col">
    <div class="between wrap" style="gap:6px">
     <span class="mgr-col-title">${ic('badge-check',15,'blueText')} 1. 新政必签进度</span>
     ${tag(signPendingStaff.length?`${signPendingStaff.length} 人待签`:'全员已签 ✓',signPendingStaff.length?'orange':'teal')}
    </div>
    <div class="mgr-kpi-line"><b>${signDoneStaff.length} / ${signStaffStats.length}</b> <small class="muted">人已全签（在途新政 ${activeSigns.length} 项）</small></div>
    <div class="mgr-col-body">${signPendingStaff.length
     ?`<div class="muted" style="font-size:12px;margin-bottom:4px">未签人员名单：</div><div class="row wrap" style="gap:5px">${signPendingStaff.map(x=>`<span class="tag orange">${esc(x.name)} · 欠 ${x.unsignedCnt} 项</span>`).join('')}</div>`
     :'<small class="muted">本店全员已完成当前新政必签确认 ✓</small>'}</div>
    <div class="mgr-col-acts">${btn('go','去催签 / 查看签收','badge-check','primary slim','signoff')}</div>
   </div>
   <div class="mgr-cockpit-col">
    <div class="between wrap" style="gap:6px">
     <span class="mgr-col-title">${ic('gauge',15,'blueText')} 2. 人员薄弱与补训</span>
     ${tag(totalStoreOpenRems?`${totalStoreOpenRems} 项补训`:`${weakStaff.length} 人待关注`,totalStoreOpenRems?'red':weakStaff.length?'orange':'teal')}
    </div>
    <div class="mgr-kpi-line"><b>${weakStaff.length} / ${frontline.length}</b> <small class="muted">位一线存在补训或薄弱知识点</small></div>
    <div class="mgr-col-body">${weakStaff.length
     ?`<div class="mgr-weak-list">${weakStaff.slice(0,3).map(x=>`<div class="mgr-weak-row"><button type="button" class="person-chip" data-a="openPerson" data-v="${x.idx}">${esc(x.name)}</button><div class="row wrap" style="gap:4px">${x.tags.slice(0,2).map(t=>tag(t.txt,t.color)).join('')}</div></div>`).join('')}</div>`
     :'<small class="muted">本店一线当前无逾期补训与薄弱告警 ✓</small>'}</div>
    <div class="mgr-col-acts">${weakStaff.length?btn('openPerson','查看档案','user-round','outline slim',weakStaff[0].idx):btn('go','查看档案','user-round','outline slim','stats')}${btn('goProjSub','跟进补训','clipboard-check','light slim','remedial')}</div>
   </div>
   <div class="mgr-cockpit-col">
    <div class="between wrap" style="gap:6px">
     <span class="mgr-col-title">${ic('award',15,'blueText')} 3. 今日晨会与入店辅导</span>
     ${myCase?tag(myCase.stage,myCase.stage==='已结项'?'teal':'blue'):tag('暂无在途辅导','gray')}
    </div>
    <div class="mgr-kpi-line">${myCase?`<b>${pdDone} / ${pdcas.length}</b> <small class="muted">项整改已验收${pdOpen?`（${pdOpen} 项在途）`:''}</small>`:'<b>—</b> <small class="muted">当前无在途 30 天辅导档案</small>'}</div>
    <div class="mgr-col-body">${myCase&&m
     ?`<small class="muted" style="display:block">${esc(m.name)}：<b>${m.base}${m.unit} → ${m.current}${m.unit}</b>（目标 ${m.target}${m.unit}）</small><small class="muted" style="display:block;margin-top:3px">辅导周期：${esc(myCase.startDate)} ~ ${esc(myCase.dueDate)}</small>`
     :'<small class="muted">可随时开启 10 分钟晨会投屏带教或记录巡店观察</small>'}</div>
    <div class="mgr-col-acts">${myCase?btn('openCoachCase','打开入店辅导','building-2','outline slim',myCase.id):btn('go','打开入店辅导','building-2','outline slim','storeCoach')}${huddleCourse?btn('showSlide','开启 10 分钟晨会','circle-play','primary slim',huddleCourse.id+'-0'):btn('goStoreCoachDaily','开启 10 分钟晨会','circle-play','primary slim','')}</div>
   </div>
  </div>
 </section>`
}

function home(){
 const tools=roleQuickTools()
 const posFilter=isHQ()||isManager()?[...live()].sort((a,b)=>b.date.localeCompare(a.date)):live().filter(a=>docMatchesPos(a,myPosName())&&hasScene(a,'ai'))
 const lists=[posFilter,[...live()].sort((a,b)=>b.hits-a.hits),db.recent.map(doc).filter(valid),db.fav.map(doc).filter(valid)]
 const heroSec=`<section class="hero"><div class="herotext"><h1><span class="largehello">你好，${esc(roles[whoAmI()][0])}，今天想查什么？</span><span class="tinyhello">你好，<br>想查什么？</span></h1>${searchForm('',true)}<div class="hero-ctx-bar"><span class="muted">搜问上下文：</span>${pick('aiM',['全部车型',...models],ctx.m,'限定车型')}${pick('area',AREAS,ctx.area,'限定城市')}${btn('go','多轮 AI 搜问 →','sparkles','link blueText','ai')}</div><div class="hot"><span>热门搜索</span>${heroTopics.map(t=>btn('search',t,'','',t)).join('')}</div></div></section>`
 return `<div class="home-top-stack">${heroSec}${signoffBannerHtml()}${managerCockpitHtml()}${typeof homeTasksCardHtml==='function'?homeTasksCardHtml():''}</div>`+`
 <div class="zones">${depts.map((n,i)=>`<button class="zone z${i}" data-a="zone" data-v="${i}"><div><b>${n}专区 ${ic('chevron-right',17)}</b><span>${zones[i]} · ${live().filter(a=>a.d==i).length} 条</span></div>${art(i)}</button>`).join('')}</div>
 <div class="homegrid"><section class="panel feed"><div class="sectionhead"><div class="tabs">${[isHQ()||isManager()?'最新发布':'本岗推荐','热门知识','最近浏览','★ 我的收藏'].map((t,i)=>btn('homeTab',t,'',i===homeTab?'chosen':'',i)).join('')}</div>${btn('all','进入二级目录库'+ic('chevron-right',15),'','link subtle')}</div>${listDocs(lists[homeTab].slice(0,7))}</section>
 <div class="column">${section('本岗快捷工具',`<div class="tools">${tools.map(([p,icon,label],i)=>{const isDoc=p.startsWith('doc:');return `<button data-a="${isDoc?'doc':p==='coachDaily'?'goStoreCoachDaily':'go'}" data-v="${isDoc?p.slice(4):p==='coachDaily'?'':p}"><i class="tile ${['blue','teal','orange','purple'][i]}">${ic(icon,22)}</i>${label}</button>`}).join('')}</div>`,'','quick')}
 ${learningWidget()}${section('热门提问 '+ic('flame',18,'fire'),popular.slice(hotPage*5,hotPage*5+5).map((s,i)=>`<button class="rank" data-a="ask" data-v="${s}"><em>0${i+1}</em><span>${s}</span>${ic('chevron-right',15)}</button>`).join(''),btn('switchHot','换一批','refresh-cw','link subtle'),'trending')}</div></div>`
}

function listDocs(items,q=''){
 return items.length?items.map(a=>{
  const tpl=tplOf(a),hit=q?extractHitSnippet(a,q):null
  return `<div class="docrow"><button class="doc" data-a="doc" data-v="${a.id}"><i class="tile ${palette[Math.max(0,Object.keys(types).indexOf(a.type))%palette.length]}">${ic(types[a.type]||'book-open',21)}</i><div><div class="doctitle"><b>${q?highlightText(a.title,q):esc(a.title)}</b>${tag(tpl.badge,tpl.color)}${a.redline?tag('红线','red'):''}${isRestricted(a)?tag(scopeNames[a.scope],'purple'):a.date==today()?tag('新','blue'):''}</div>${typeof docTagBadgesHtml==='function'?docTagBadgesHtml(a):''}<div class="meta"><span>${esc(folderName(a.folder))}</span><i></i><span>${esc((a.cars||[a.m]).slice(0,2).join('/'))}</span><i></i><span>${esc(a.type)}</span><i></i><span>${esc(a.date)}</span></div>${hit?`<div class="hit-snippet"><span class="hit-field">${esc(hit.field)}</span><span>${hit.html}</span></div>`:''}</div></button><span class="views">${ic('eye',15)}${a.hits.toLocaleString('en-US')}</span>${favBtn(a)}</div>`
 }).join(''):empty('暂无相关知识','可调整筛选条件或提交反馈',btn('fb','提交反馈','message-square-plus','outline'))
}

function favBtn(a){return mini('fav','star',db.fav.includes(a.id)?'取消收藏':'收藏',a.id,db.fav.includes(a.id)?'gold':'')}
function inbox(){return pageHead('消息中心','接收必签新政、知识更新、熔断警示、审批与反馈结果。',btn('readAll','全部已读','check-check','outline'))+section('全部消息',db.notices.map((n,i)=>!noticeVisible(n)?'':btn('notice','<span>'+esc(n.text)+'</span>'+ic('chevron-right',16),n.read?'mail-open':'mail','lineitem '+(!n.read?'blueText':''),i)).join(''))}
function planPage(){return pageHead('产品与落地方案','业务流程、知识结构、权限治理与实施说明。',btn('print','打印方案','file-text','outline'))+`<div class="planlayout"><section class="panel toc">${Array.from($('#plan').content.querySelectorAll('h2')).map((h,i)=>btn('anchor',h.textContent,'','',i)).join('')}</section><article class="panel prose">${$('#plan').innerHTML}</article></div>`}

function guide(){
 return pageHead('演示指南','小米汽车知识库与培训工作台演示路径。')+section('快速体验',[
  ['search','01　过期政策强制红条拦截 + 双模对照','试搜「10月免息」，体验过期方案红条禁用拦截；关闭「AI总结」体验纯原文零幻觉检索与就地展开。','10月免息'],
  ['search','02　微知识 QA 与代际防错','试搜「20寸轮毂」查看 L1 微知识 QA，再搜「SU7 续航」体验代际澄清追问与城市差异贴士。','20寸轮毂'],
  ['go',`03　${names.kp}聚合微 QA`,'打开「'+names.kp+'」，查看 1 个 KP 如何同时聚合标准手册 + N 条微知识 QA + 题库 + 课程，避免碎片化建课。','kp'],
  ['go',`04　${names.signoff}与手机分屏联调`,'点顶栏「手机分屏」，在左侧发起或查看「'+names.signoff+'」，观察右侧一线端置顶签收与回执进度联动。','signoff'],
  ['go',`05　${names.ticket}与课题池（发现 → 立项）`,'在「'+names.ticket+'」将一线搜问盲区一键转课题池，或把待评估课题采纳立项为带业务目标的学习项目。','ticket'],
  ['go',`06　${names.projects}（报名 → 审批 → 分班 → 结业）`,'在「'+names.projects+'」审批顾宁的报名、分配班次并录成绩结业；也可切一线角色自助报名签到。','projects'],
  ['go',`07　5 分钟诊断测 + 岗位就绪度 + 错题本`,'打开「'+names.learn+'」，完成 5 分钟诊断测刷新就绪度，查看错题本中的金牌话术并一键巩固。','learn'],
  ['go',`08　10 分钟晨会带教 + 入店辅导 + 双轮陪练`,'在「门店辅导 → 日常带教与晨会」开启投屏晨会与演练点评，在「门店辅导 → 入店辅导档案」管理千店规模入店辅导档案与随手观察。','storeCoach'],
  ['go',`09　四层角色隔离 + 岗位×地区透视矩阵`,'打开「'+names.access+' → 岗位×地区透视矩阵」，切换岗位与城市，验证总部零越权且可一键切角色实测。','access'],
  ['go',`10　${names.stats} + 培训前后指标折线 + 回炉补训`,'打开「'+names.stats+'」，查看参训门店 vs 对照组前后走势折线图，体验项目结项（复制推广 / 回炉补训）。','stats']
 ].map(([a,t,s,v])=>btn(a,`<div><b>${t}</b><p>${s}</p></div>${ic('chevron-right')}`,'','guideitem',v)).join(''))+
 section('原型存储与重置',`<p>本版本将知擎原有功能与 V6/V7 培训全链路融为一体，数据持久化于当前浏览器（LocalStorage + IndexedDB 自动切换）。</p>${btn('reset','恢复初始演示数据','rotate-ccw','outline')}`)
}
