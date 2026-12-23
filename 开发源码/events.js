async function copyText(s){
 try{await navigator.clipboard.writeText(s);toast('已复制到剪贴板')}
 catch{let t=document.createElement('textarea');t.value=s;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(ok)toast('已复制到剪贴板');else openModal('长按或选中文本复制',area('copy',s,'',6))}
}
function customer(text){openModal('对客展示',`<div class="customer"><small>小米汽车 · 已审对外卡片，请以实际配置为准</small><p class="pre">${esc(text)}</p></div>${btn('copy','复制给客户','copy','primary full',text)}`)}
function toggle(arr,id){const i=arr.indexOf(id);if(i<0)arr.unshift(id);else arr.splice(i,1);save();return i<0}

function globalSearch(){
 openModal('⌘K 全局速搜（支持双模检索与过期拦截）',searchForm()+`<div class="between wrap spacing"><label class="row"><input type="checkbox" data-k="useAi" ${db.cfg?.useAi!==false?'checked':''}><span>同时开启 AI 智能总结</span></label><small class="muted">按 Enter 立即检索</small></div><div class="row spacing">${heroTopics.map(t=>btn('search',t,'','chip',t)).join('')}</div>${db.recent.length?`<div class="divider"></div><small class="muted">最近浏览</small>${db.recent.map(doc).filter(valid).slice(0,4).map(a=>btn('doc',`<span>${esc(a.title)}</span>${tag(folderShort(a.folder))}`,types[a.type]||'book-open','lineitem',a.id)).join('')}`:''}`,true)
}

function changePage(p){
 if(p=='home'){if(!allowLeave())return;stack=[];dirty=false;nav(p,{},true)}
 else if(p=='check')nav('check')
 else nav(p)
}
function archive(id){
 if(byId(id))return toast('已有在途修订，请先完成审核')
 openModal('确认归档',`<p>归档《${esc(doc(id).title)}》后，一线搜索和 AI 问答将停止引用。可从内容管理恢复修订并重新发布。</p><div class="row spacing">${btn('confirmArchive','确认归档','archive','danger',id)}${btn('close','取消','','outline')}</div>`)
}
function convert(t,orig){
 const a=doc(t.doc)
 if(orig&&byId(t.doc))return toast('原文已有修订，请先处理或另建知识')
 closeModal()
 // KCS 在流捕获：按工单类型自动匹配最合适的标准模板与初始结构字段
 const autoTpl=t.kind=='服务跟进'?'trouble':t.kind=='交付异常'?'sop':t.kind=='合规风险举报'?'policy':'qa'
 const tplDef=TEMPLATES[autoTpl]
 const tplData=autoTpl=='trouble'?{symptom:t.msg}:autoTpl=='qa'?{condition:'源自一线搜问盲区 #'+t.id}:{}
 const seed={ticket:t.id,...(orig?{}:{tpl:autoTpl,granularity:tplDef.granularity,title:t.msg.split('\n')[0].slice(0,45),type:tplDef.type,d:a?.d??0,folder:a?.folder||'prod-yu7',tplData})}
 edit(orig?t.doc:null,seed)
}

function handle(act,v){
 const id=+v,t=db.tickets.find(x=>x.id==id)
 if(!guardAction(act,id,t))return toast('当前角色暂无该项操作权限')
 switch(act){
 case 'go':changePage(v);return
 case 'switchModule':{
  const mod=TOP_MODULES.find(m=>m.id==v)
  if(!mod)return
  const target=maySeePage(mod.home)?mod.home:(mod.items.find(([p])=>maySeePage(p))?.[0]||'home')
  return changePage(target)
 }
 case 'grant':return grantCourse(id)
 case 'roleDialog':return roleDialog()
 case 'switchActor':return switchActor(v)
 case 'accessSub':view.sub=v;break
 case 'pickSimPos':view.simPos=v;break
 case 'publicPortal':return publicPortal()
 case 'publicEdit':return publicEdit(id)
 case 'publicAudit':return cardCheck(id)
 case 'withdraw':return cardCheck(id,true)
 case 'releaseCard':case 'rejectCard':case 'unpublishCard':return cardChange(id,act)
 case 'exportPublic':return exportPublic()
 case 'recall':return recallModal(id)
 case 'renew30':return renew30(id)
 case 'menu':more=!more;document.body.classList.toggle('showmenu',more);return
 case 'collapse':collapsed=!collapsed;document.body.classList.toggle('compact',collapsed);return
 case 'back':return back()
 case 'preview':return preview(v||'phone')
 case 'splitPreview':return toggleSplitPhone()
 case 'refreshSplit':{const fr=$('#splitDock iframe');if(fr)fr.srcdoc='<!doctype html>'+template;return}
 case 'endPreview':return endPreview()
 case 'find':return globalSearch()
 case 'close':return closeModal()
 case 'search':return search(v)
 case 'doc':return readDoc(id)
 case 'ask':return ask(v)
 case 'rephrase':{const input=$('#chatinput')||$('#search');if(input){input.value=v;input.focus();input.select()}return}
 case 'diffModels':{const ids=v.split(',').filter(Boolean).map(m=>variants.findIndex(x=>x[0]==m));return nav('compare',{l:ids[0]??0,r:ids[1]??1})}
 case 'follow':return ask(v,true)
 case 'consult':ctx.m=doc(id).m=='通用'?'全部车型':doc(id).m;ctx.area=doc(id).area;conversation=[{q:doc(id).title,id,v:doc(id).v,mode:'answer'}];return nav('ai')
 case 'continue':ctx.m=doc(view.ans?.id)?.m||'全部车型';if(ctx.m=='通用')ctx.m='全部车型';ctx.area='全国';conversation=[view.ans];return nav('ai')
 case 'clearChat':conversation=[];render();$('#chatinput')?.focus();return
 case 'copy':return copyText(v)
 case 'customer':return release(doc(id))?customer(release(doc(id)).body):toast('暂无有效对外卡片')
 case 'showCompare':return customer(v)
 case 'json':return jsonView(doc(id))
 case 'helpful':toast(toggle(db.likes,id)?'已标记有帮助，感谢反馈':'已取消标记');break
 case 'dislike':{
  db.dislikes||=[]
  const added=toggle(db.dislikes,id)
  const a=doc(id)
  if(a){a.down=Math.max(0,(a.down||0)+(added?1:-1));save()}
  if(added)return feedback(id,'对《'+a.title+'》点踩反馈：希望补充更清晰的执行口径或场景举例。','内容纠错')
  toast('已取消点踩');break
 }
 case 'fav':toast(toggle(db.fav,id)?'已加入我的收藏':'已取消收藏');break
 case 'zone':return nav('zone',{d:id})
 case 'filterD':view.d=id;break
 case 'pickFolder':view.folder=v;view.mgPg=1;view.libPg=1;break
 case 'openFolderInLib':return nav('lib',{folder:v,libPg:1})
 case 'toggleIncludeArchived':view.includeArchived=!view.includeArchived;view.libPg=1;break
 case 'toggleTree':treeCollapsed[v]=!treeCollapsed[v];break
 case 'setLibMode':if(view.p!='lib')return nav('lib',{libMode:v});view.libMode=v;break
 case 'wikiDoc':view.wikiId=+v;if(doc(+v)){db.recent=[+v,...db.recent.filter(i=>i!==+v)].slice(0,30);doc(+v).hits++;save()}break
 case 'mgLayout':view.layout=v;break
 case 'setPage':{const [pk,num]=v.split(':');view[pk]=+num;break}
 case 'bulkMoveModal':return bulkMoveModal()
 case 'bulkRenew':return bulkRenew()
 case 'bulkArchive':return bulkArchive()
 case 'bulkClear':bulkSelected.clear();break
 case 'kpTab':view.kpTab=v;view.kpPg=1;break
 case 'filterGran':view.gran=v;break
 case 'filterScene':view.sceneFilter=v;view.libPg=1;break
 case 'togglePublic':view.onlyPublic=!view.onlyPublic;break
 case 'toggleRedline':view.onlyRedline=!view.onlyRedline;break
 case 'toggleAi':db.cfg.useAi=!db.cfg.useAi;save();break
 case 'toggleOrig':view.expanded||={};view.expanded[id]=!view.expanded[id];break
 case 'jumpOrig':{
  if(!valid(doc(id))||doc(id).v!==view.ans?.v||!view.citedPage)return toast('引用已变化，请重新检索')
  view.srPg=view.citedPage;view.expanded||={};view.expanded[id]=true;render(true)
  setTimeout(()=>{const el=$('#orig-'+id);if(el){el.scrollIntoView({behavior:'smooth',block:'center'});el.classList.add('flash');setTimeout(()=>el.classList.remove('flash'),1200)}},30)
  return
 }
 case 'addCityNote':return cityNoteModal(id)
 case 'modelDocs':return nav('lib',{m:v})
 case 'openModel':window.scrollTo(0,0);if(view.p!=='models')return nav('models',{modelId:v||''});view.modelId=v||'';view.modelDocType='全部';delete view.vehSpecOpen;delete view.vehQaOpen;delete view.vehQaCat;delete view.vehQaQuery;delete view.vehShowAllRedlines;delete view.vehDrawer;break
 case 'setModelFilter':view.modelFilter=v;break
 case 'setModelPt':view.modelPt=v;break
 case 'setModelDocType':view.modelDocType=v;break
 case 'newVehicleWizard':return openVehicleWizardModal('blank')
 case 'vehWizardPreset':return openVehicleWizardModal(v||'blank')
 case 'editVehSec':{const [mn,sk]=v.split('|');return openVehicleSectionModal(mn,sk)}
 case 'setVehStatus':{const [mn,st]=v.split('|');return setVehicleStatus(mn,st)}
 case 'vehTab':view.vehTab=v;break
 case 'vehToggleDiffOnly':view.vehDiffOnly=(view.vehDiffOnly===false);break
 case 'vehToggleSpecGrp':{const [gid,next]=v.split('|');view.vehSpecOpen=view.vehSpecOpen||{};view.vehSpecOpen[gid]=next==='1';break}
 case 'vehToggleAllRedlines':view.vehShowAllRedlines=!view.vehShowAllRedlines;break
 case 'vehQaCat':view.vehQaCat=v;break
 case 'vehToggleQa':{const idx=v.lastIndexOf('|'),qk=idx>=0?v.slice(0,idx):v,next=idx>=0?v.slice(idx+1):'1';view.vehQaOpen=view.vehQaOpen||{};view.vehQaOpen[qk]=next==='1';break}
 case 'vehToggleEditMode':view.vehEditMode=!view.vehEditMode;delete view.vehDrawer;break
 case 'vehSmartSync':return openVehSmartSyncModal(v)
 case 'vehPreviewSrc':return openVehSourceDrawer(v)
 case 'vehCloseDrawer':return closeVehDrawer()
 case 'vehOpenAddMod':{const [mn,sc,tb]=v.split('|');return openVehAddModDrawer(mn,sc||'template',tb||'spec')}
 case 'vehOpenFieldDrawer':{const [mn,mid,fid,ai]=v.split('|');return openVehFieldDrawer(mn,mid,fid||'',ai==='ai')}
 case 'vehDrawerType':return vehDrawerChangeType(v)
 case 'vehDrawerAddRow':return vehDrawerAddRow()
 case 'vehDrawerDelRow':return vehDrawerDelRow(v)
 case 'vehDrawerAiFetch':return fetchVehDrawerAi(true)
 case 'vehDrawerAdoptAi':return adoptVehDrawerAi(Number(v))
 case 'vehToggleMod':{const [mn,mid,sc]=v.split('|');return toggleVehMod(mn,mid,sc||'template')}
 case 'vehMoveMod':{const [mn,mid,dir,sc]=v.split('|');return moveVehMod(mn,mid,dir,sc||'template')}
 case 'vehDelMod':{const [mn,mid,sc]=v.split('|');return deleteVehCustomMod(mn,mid,sc||'template')}
 case 'vehDelField':{const [mn,mid,fid]=v.split('|');return deleteVehField(mn,mid,fid)}
 case 'cmpPreset':{const p=CMP_PRESETS.find(x=>x.id===v);if(p){const cols=resolvePresetCols(p);if(cols.length>=2){view.cmpCols=cols;delete view.l;delete view.r}};break}
 case 'cmpAdd':{const cols=comparisonCols();if(cols.length>=4)return toast('最多同屏对比 4 款车型');const next=variants.findIndex((_,i)=>!cols.includes(i));view.cmpCols=[...cols,next>=0?next:0];break}
 case 'cmpRemove':{const cols=comparisonCols();if(cols.length<=2)return;cols.splice(+v,1);view.cmpCols=cols;break}
 case 'scrollCmpSec':{const el=document.getElementById(v);if(el)el.scrollIntoView({behavior:'smooth',block:'start'});return}
 case 'homeTab':homeTab=id;break
 case 'switchHot':hotPage=1-hotPage;break
 case 'all':return nav(homeTab==2?'recent':homeTab==3?'fav':'lib',{sort:homeTab==1?'最多浏览':'最新发布'})
 case 'compareV':return nav('compare',{l:id})
 case 'chooseSeries':{
  const [model,...parts]=v.split('|'),q=parts.join('|')
  const revised=/su7/i.test(q)?q.replace(/su7/ig,model):model+' '+q
  if(view.p=='ai'){ctx.m=model;return ask(revised,true)}
  return search(revised)
 }
 case 'choosePair':{const ix=v?v.split(',').map(Number):[];return nav('compare',{l:ix[0]??1,r:ix[1]??4})}
 case 'useVariant':setFocus(id);toast('已切换当前接待车型');break
 case 'handoff':return blockForm(false)
 case 'resolveTask':return blockForm(true)
 case 'resetSelfCheck':view.selfCheckDone=[];save();break
 case 'subject':task().subject=true;task().events.push('已核对'+task().who+'资料');save();break
 case 'finish':return finishDelivery()
 case 'renewList':{
  const o=task();o.events.push('复核新版 v'+doc(102).v+'，旧版已核验 '+o.done.length+' 项');o.done=[];o.v=doc(102).v;save();break}
 case 'startCoach':closeModal();return startCoach(v)
 case 'recordCoach':{const [n,f]=v.split('-');return recordCoach(+n,f=='1')}
 case 'trSub':view.trSub=v;view.trPg=1;break
 case 'viewCoachLog':return viewCoachLog(v)
 case 'coachLogStatus':{const [sid,st]=v.split(':'),s=db.storeCoaching.find(x=>x.id==sid);if(s){s.status=st;save();closeModal();render(true);toast('已更新状态为：'+st)};return}
 case 'shareCoach':{
  const r=coaching().find(x=>x.id==id)
  r.shared=true;notify('有新的接待陪练等待店长点评',null,'training');closeModal();render(true);return toast('已提交，店长/总部可在培训与晨会查看点评')
 }
 case 'course':return nav('course',{id})
 case 'readCourse':{
  const c=classOf(id);if(student(c).read)return;c.progress[db.person]={read:true,attempts:[]};save();render(true);$('.question')?.scrollIntoView({block:'center'});return}
 case 'practice':{
  const c=classOf(id),p=student(c)
  if(!c.practice||!p.exam)return toast('请先通过考试')
  if(p.exercise?.closed&&practiceTasks(c).length){
   p.pastExercises??=[]
   p.pastExercises.push(p.exercise);delete p.exercise
  }
  p.exercise||={tasks:practiceTasks(c),ix:1,v:c.v,who:'本人提车',note:'训练要求 · 登记的附件异常已由库管补齐，请填写复核结果，完成全部项目。',block:'随车附件缺件，暂停签收',done:[],events:['培训模拟单 · 仅供实操','登记异常 · 随车附件缺失']}
  save();return nav('check',{practice:id})
 }
 case 'buildCourse':return buildCourse(id)
 case 'renewCourse':return buildCourse(classOf(id).k,id)
 case 'asPerson':db.person=id;save();return nav('learn')
 case 'roster':return roster(id)
 case 'showSlide':{const [cid,j,show]=v.split('-');return huddle(+cid,+j,!!show)}
 case 'huddleVote':{
  const [cid,j,opt,rev]=v.split('-')
  const vk=cid+'-'+j;db.huddleVotes||={};db.huddleVotes[vk]||=[0,0,0];db.huddleVotes[vk][+opt]++;save()
  return huddle(+cid,+j,rev=='1')
 }
 case 'remind':{
  const c=classOf(id),ids=members(c).filter(i=>!student(c,i).passed)
  ids.forEach(i=>db.notices.unshift({text:'学习提醒 · '+people[i][0]+'，请完成「'+c.title+'」',person:i,course:id,page:'learn'}))
  save();toast('已生成 '+ids.length+' 条本地学习提醒');break}
 case 'trainFeedback':{
  const [cid,j]=v.split('-'),c=classOf(cid)
  return feedback(c.k,'培训错题 · '+c.title+'\n'+c.questions[j][0]+'\n建议补充更直观的场景讲解。','内容纠错')
 }
 case 'editKpModal':return editKpModal(v)
 case 'editCoachLog':closeModal();return addCoachLogModal('edit:'+v)
 case 'addCoachLogModal':return addCoachLogModal(v)
 case 'openCoachCase':closeModal();if(view.p!=='storeCoach')return nav('storeCoach',{caseId:v||''});view.caseId=v||'';break
 case 'caseStage':view.caseStage=v;view.casePg=1;break
 case 'toggleCaseMine':view.caseMine=!view.caseMine;view.casePg=1;break
 case 'caseView':view.caseView=v;break
 case 'scTab':view.scTab=v;break
 case 'logCat':view.logCat=v;view.logPg=1;break
 case 'pickCoachStaff':{const inp=$('.modal input[name="target"]');if(inp){inp.value=v;$$('#coachStaffChips .chip').forEach(b=>b.classList.toggle('selected',b.dataset.v===v))};return}
 case 'dispatchStoreDiag':{
  const c=(db.storeCases||[]).find(x=>x.id===v)
  if(!c)return
  const staff=people.map((p,idx)=>({p,idx})).filter(({p})=>p[2]===c.store&&p[1]!=='总部运营'&&p[1]!=='区域培训老师')
  const pending=staff.filter(({idx})=>calcReadiness(idx).val==null)
  const targets=pending.length?pending:staff
  targets.forEach(({p,idx})=>db.notices.unshift({text:`入店辅导摸底诊断通知 · 请 ${p[0]} 在「我的学习」完成 5 分钟岗位诊断测`,recipient:idx,page:'learn'}))
  save();toast(`已向 ${targets.map(x=>x.p[0]).join('、')} 发送 5 分钟岗位诊断测通知`);return
 }
 case 'dispatchPersonDiag':{
  const [cid,pIdx]=v.split('|'),p=people[+pIdx]
  if(!p)return
  db.notices.unshift({text:`入店辅导摸底诊断通知 · 请 ${p[0]} 在「我的学习」完成 5 分钟岗位诊断测`,recipient:+pIdx,page:'learn'})
  save();toast(`已向 ${p[0]} 发送 5 分钟诊断测通知（对方在「我的学习」可直接开始）`);return
 }
 case 'startDiagForPerson':{
  const idx=+v
  if(!people[idx])return
  db.person=idx;save()
  return openDiagModal('')
 }
 case 'newCoachCaseModal':return newCoachCaseModal()
 case 'setCaseStage':{const [cid,st]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid);if(c){c.stage=st;save();toast('已切换辅导阶段为：'+st)};break}
 case 'toggleCaseCheck':{const [cid,ck]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid);if(c){c.checks||={};const cur=c.checks[ck]||{bad:false,note:''};cur.bad=!cur.bad;c.checks[ck]=cur;save()};break}
 case 'checkToPdca':{const [cid,ck]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid),ch=COACH_CHECKS.find(x=>x.k===ck);if(ch){const note=c?.checks?.[ck]?.note||'';return addPdcaModal(cid,{fromCheck:ck,cat:ch.cat,kp:ch.defKp||'',tag:ch.defTag||'',title:ch.defTitle,action:note?`针对「${note}」制定纠偏并抽检核销`:''})};return}
 case 'addPdcaModal':return addPdcaModal(v)
 case 'togglePdcaDone':{const [cid,pid]=v.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid),p=c?.pdcas?.find(x=>x.id===pid);if(p){p.done=!p.done;save();toast(p.done?'改进项已标记达成':'已恢复为进行中')};break}
 case 'dispatchPdca':{const [cid,pid]=v.split('|');return dispatchPdcaModal(cid,pid)}
 case 'addWeekReviewModal':return addWeekReviewModal(v)
 case 'coachSummaryModal':return coachSummaryModal(v)
 case 'remindCaseTasks':{const c=(db.storeCases||[]).find(x=>x.id===v);if(c){const open=caseDispatchedRems(c).filter(r=>!r.done);open.forEach(r=>db.notices.unshift({text:'入店辅导补训提醒 · '+r.kp+' · '+r.reason,recipient:r.person,page:'learn'}));save();toast('已向 '+open.length+' 位未完成学员发送提醒')};return}
 case 'adoptSubPoint':{const idx=v.indexOf('|'),kid=v.slice(0,idx),txt=v.slice(idx+1),kp=db.kps.find(k=>k.id===kid);if(kp&&txt){kp.subPoints||=[];if(!kp.subPoints.includes(txt))kp.subPoints.push(txt);save();toast('已将「'+txt+'」正式纳入 '+kid+' 高频易错细项')};break}
 case 'diagnose':return nav('trouble',{issue:id})
 case 'issue':view.issue=id;view.answers=[];break
 case 'answer':(view.answers||=[]).push(v);break
 case 'prevStep':view.answers.pop();break
 case 'serviceTicket':return feedback(view.p=='trouble'?issues[view.issue||0].id:'',v,'服务跟进')
 case 'doneIssue':(db.tasks.services||=[]).unshift(v);view.answers=[];save();toast('服务记录已保存');break
 case 'delServiceLog':if(Array.isArray(db.tasks.services)){db.tasks.services.splice(+v,1);save();toast('已删除记录')};break
 case 'clearServiceLogs':if(confirm('确定清空已完成的服务记录吗？')){db.tasks.services=[];save();toast('已清空记录')};break
 case 'toggleShowAllFb':view.showAllFb=!view.showAllFb;break
 case 'clearNeedsReview':{const p=pages[+v];if(p){p.needsReview=false;p.html=(p.html||'').replace(/\s*data-needs-review="true"/g,'');if(view.data){view.data.blocks=pages;view.data.hasUserModified=true};dirty=true;if(typeof scheduleReadiness==='function')scheduleReadiness(true);toast('已标记为已校对')};break}
 case 'restoreAutoDraft':{const snap=view.edAutoDraft;if(snap&&view.data){Object.assign(view.data,{title:snap.title??view.data.title,answer:snap.answer??view.data.answer,folder:snap.folder||view.data.folder,tpl:snap.tpl||view.data.tpl,cars:snap.cars?.length?snap.cars:view.data.cars,start:snap.start??view.data.start,end:snap.end??view.data.end,ref:snap.ref??view.data.ref,similarQs:snap.similarQs||view.data.similarQs,blocks:structuredClone(snap.blocks||view.data.blocks||[]),hasUserModified:true});pages=structuredClone(view.data.blocks||[]);clearEdAutoDraft();delete view.edAutoDraft;dirty=true;toast('已恢复本地编辑快照')};break}
 case 'discardAutoDraft':clearEdAutoDraft();delete view.edAutoDraft;break
 case 'editTrainType':return newTypeModal(v)
 case 'delTrainType':{if(db.customTrainTypes?.[v]){delete db.customTrainTypes[v];delete TYPE_DEF[v];const idx=TRAIN_TYPES.indexOf(v);if(idx>=0)TRAIN_TYPES.splice(idx,1);if(typeof pfDraft!=='undefined'&&pfDraft?.type===v)applyPfType(TRAIN_TYPES[0]||'新品训');save();toast('已删除自定义培训类型')};break}

 /* 创作台 & 审核流增强（v4 写时极简 + 交时防呆 + 管时下沉） */
 case 'toggleCreateDd':{view.createDdOpen=!view.createDdOpen;break}
 case 'newDirectCanvas':return openDirectNewCanvas()
 case 'openImportModal':return openTemplatePicker({mode:'import'})
 case 'openTemplateGallery':return openTemplateGalleryModal()
 case 'applyTplFromGallery':return applyTemplateFromGallery(v)
 case 'saveAsDirTemplate':return saveAsDirTemplate()
 case 'pickTemplate':return openTemplatePicker()
 case 'pickTemplateInFolder':return openDirectNewCanvas({folder:v})
 case 'newModalMode':{if(newModalState){newModalState.mode=v;renderNewKnowledgeModal()};return}
 case 'pickNewTpl':{if(newModalState){newModalState.tpl=v;newModalState.manualPickedTpl=true;if(!newModalState.manualPickedExtras)newModalState.quickExtras=defaultQuickExtrasForTpl(v);if(!newModalState.manualPickedAuth)newModalState.authority=['policy','sop'].includes(v)?'official':'standard';renderNewKnowledgeModal()};return}
 case 'pickNewAuthority':{if(newModalState){newModalState.authority=v;newModalState.manualPickedAuth=true;renderNewKnowledgeModal()};return}
 case 'newModalRemoveAtt':{
  if(newModalState){
   newModalState.parsedGroups.splice(+v,1)
   newModalState.parsedBlocks=newModalState.parsedGroups.flatMap(g=>g.items)
   const rec=recommendKnowledgeType(newModalState.parsedBlocks,newModalState.parsedBlocks.length)
   newModalState.recommendedTpl=newModalState.parsedBlocks.length?rec.tplId:null;newModalState.recReasons=rec.reasons
   if(!newModalState.manualPickedTpl&&newModalState.recommendedTpl)newModalState.tpl=newModalState.recommendedTpl
   renderNewKnowledgeModal()
  }
  return
 }
 case 'newModalLoadFeishu':return handleNewModalFeishu()
 case 'newModalDemoPdf':return handleNewModalDemoPdf()
 case 'startNewDoc':return startNewKnowledgeFromModal()
 case 'addSpecialSection':return addSpecialSectionToBody(v)
 case 'convertImportToManual':return convertImportToManual()
 case 'syncImportedFeishu':return syncImportedFeishu()
 case 'replaceImportedFile':return openIngest({tab:'file',mode:'replaceImport',targetTplId:tplOf(view.data||{}).id})
 case 'toggleEdOutline':{
  view.data=getDraft();view.edOutlineOpen=view.edOutlineOpen===false;break
 }
 case 'toggleEdProps':{
  view.data=getDraft()
  if(window.innerWidth<1180){view.edPropsDrawer=!view.edPropsDrawer;$('.ed3-props')?.classList.toggle('is-drawer-open',view.edPropsDrawer);return}
  view.edPropsOpen=view.edPropsOpen===false;break
 }
 case 'setEdRightTab':{view.data=getDraft();view.edRightTab=v;break}
 case 'toggleEdMoreProps':{view.data=getDraft();view.edMorePropsOpen=!view.edMorePropsOpen;break}
 case 'jumpMetaField':{
  view.data=getDraft()
  view.edPropsOpen=true;view.edRightTab='props'
  if(window.innerWidth<1180)view.edPropsDrawer=true
  render(true)
  setTimeout(()=>{
   const target=$(`#edField_${v}`)||$(`#editor [name="${v}"]`)
   if(target){target.scrollIntoView({behavior:'smooth',block:'center'});target.classList.add('field-flash');setTimeout(()=>target.classList.remove('field-flash'),1800);target.querySelector?.('select,input')?.focus?.()}
  },30)
  return
 }
 case 'toggleImportExclude':{
  const p=pages[+v]
  if(p){p.excluded=!p.excluded;if(view.data){view.data.blocks=structuredClone(pages);view.data.hasUserModified=true};dirty=true;toast(p.excluded?'已排除该页（不参与搜索与 AI 召回）':'已恢复该页')}
  break
 }
 case 'toggleEdMore':{
  view.data=getDraft();view.moreMenu=!view.moreMenu;break
 }
 case 'openApplyTypeSkeletonModal':return openApplyTypeSkeletonModal()
 case 'applySkeletonTypeDirect':return applySkeletonTypeDirect(v)
 case 'toggleTypeMenu':{view.data=getDraft();view.edTypeMenu=!view.edTypeMenu;break}
 case 'pickSwitchType':return handleSwitchKnowledgeType(v)
 case 'confirmSwitchType':return confirmSwitchType()
 case 'toggleEdPropsDrawer':{view.edPropsDrawer=!view.edPropsDrawer;$('.ed3-props')?.classList.toggle('is-drawer-open',view.edPropsDrawer);return}
 case 'toggleReadinessPop':{
  view.edReadinessOpen=!view.edReadinessOpen
  const pop=$('#edReadinessPop')
  if(pop){pop.hidden=!view.edReadinessOpen;if(view.edReadinessOpen)pop.innerHTML=renderReadinessListHtml(getReadinessChecks(getDraft()))}
  return
 }
 case 'jumpCheckAnchor':return jumpToReadinessAnchor(v)
 case 'jumpCheckAnchorFolder':{
  if(window.innerWidth<1280){view.edPropsDrawer=true;$('.ed3-props')?.classList.add('is-drawer-open')}
  const el=$('#editor [name="folder"]');el?.scrollIntoView({behavior:'smooth',block:'center'});el?.focus();return
 }
 case 'exemptPiiPrompt':return exemptPiiModal()
 case 'edReturnBack':return stack.length?back():nav('manage')
 case 'withdrawPendingToDraft':{
  const d=byId(id)
  if(d){d.status='草稿';save();closeModal();return edit(id)}
  return
 }
 case 'restoreArchived':{
  const a=doc(id)
  if(!a||!canEdit(a))return toast('无权恢复')
  const restored={...structuredClone(a),archived:false,status:'草稿',authorRole:whoAmI(),note:'从已归档恢复修订',baseVer:a.v}
  db.review=[restored,...db.review.filter(x=>x.id!=id)];save();closeModal();return edit(id,{_fromRestore:true})
 }
 case 'abandonRevision':{
  if(!confirm('放弃后修订内容会被删除，线上版本不受影响，确认放弃？'))return
  const curId=view.data?.id
  if(curId){db.review=db.review.filter(x=>x.id!=curId);releaseMyEditLock(curId);save()}
  clearEdAutoDraft();delete view.edAutoDraft
  dirty=false;view.moreMenu=false
  return curId&&valid(doc(curId))?readDoc(curId):nav('manage',{},true)
 }
 case 'deleteMyDraft':{
  if(!confirm('确定删除这篇草稿吗？删除后无法恢复。'))return
  const curId=view.data?.id
  if(curId){db.review=db.review.filter(x=>x.id!=curId);releaseMyEditLock(curId);save()}
  clearEdAutoDraft();delete view.edAutoDraft
  dirty=false;return nav('manage',{tab:'草稿'},true)
 }
 case 'saveAsMyDraft':{
  const cur=getDraft()
  const copy={...structuredClone(cur),id:null,status:'草稿',authorRole:whoAmI(),title:(cur.title||'未命名知识')+' - 副本',v:'1.0',reviewComments:[],past:[],readOnly:false,readOnlyReason:'',isTempDraft:false,hasUserModified:true}
  delete copy.baseVer;delete copy.switchedTypeFrom;delete copy.overwroteBody
  dirty=false;closeModal()
  return edit(null,copy)
 }
 case 'openRevDiffDrawer':return openRevDiffDrawer()
 case 'openRevImpactDrawer':return openRevImpactDrawer()
 case 'addAuditComment':{
  const [did,si]=v.split(':');return openAuditCommentInput(+did,+si)
 }
 case 'saveAuditComment':{
  const [did,si]=v.split(':'),a=byId(+did),b=(a?.blocks||[])[+si]
  const body=($('#auditCmBody')?.value||'').trim(),anchor=($('#auditCmAnchor')?.value||'').trim()
  if(!body)return toast('请填写批注意见')
  a.reviewComments||=[]
  a.reviewComments.push({id:'cm_'+Date.now().toString(36),kbId:a.id,baseVersion:a.v,sectionId:b?.uid||'',sectionLabel:b?.label||'正文',anchorText:anchor,body,author:roles[whoAmI()][0],createdAt:today(),status:'open',reply:''})
  a.reviewStarted=true;save();return audit(+did)
 }
 case 'replyCommentPrompt':{
  const cur=getDraft(),c=cur.reviewComments?.[+v]
  if(!c)return
  const reply=prompt('回复审核意见：',c.reply||'')
  if(reply!==null){c.reply=reply.trim();view.data=cur;dirty=true;cur.hasUserModified=true;render(true)}
  return
 }
 case 'resolveReviewComment':{
  const cur=getDraft(),c=cur.reviewComments?.[+v]
  if(c){c.status='resolved';c.resolvedAt=today();view.data=cur;dirty=true;cur.hasUserModified=true;render(true);toast('已标记为已解决')}
  return
 }
 case 'jumpFirstComment':{
  const cur=view.data,open=(cur?.reviewComments||[]).find(c=>c.status!=='resolved')
  if(open){
   const si=pages.findIndex(p=>p.label===open.sectionLabel||p.uid===open.sectionId)
   if(si>=0)focusSectionInEditor(si,true)
  }
  $('#edCommentsBox')?.scrollIntoView({behavior:'smooth',block:'center'});return
 }
 case 'openUnifiedPreview':return openUnifiedPreview('read')
 case 'pvTab':{pvState.tab=v;return renderUnifiedPreviewModal()}
 case 'pvViewport':{pvState.viewport=v;return renderUnifiedPreviewModal()}
 case 'pvProofIdx':{pvState.proofIdx=+v;return renderUnifiedPreviewModal()}
 case 'pfNarrowInternal':{
  const cur=getDraft()
  cur.scope='staff';cur.internalOnly=true;cur._aclTierTouched=true
  view.data=cur;dirty=true;render(true);return preflight()
 }
 case 'pfAcceptCars':{
  const cur=getDraft()
  const picked=v.split('|').filter(Boolean)
  if(picked.length){cur.cars=picked;cur.m=picked[0];view.data=cur;dirty=true;render(true)}
  return preflight()
 }
 case 'publishMinorFast':return publishMinorFast()
 case 'runPvProbe':return runUnifiedProbe()
 case 'probeAddSimQ':{
  const cur=view.data||getDraft()
  cur.similarQs=[...new Set([...(cur.similarQs||[]),v])]
  cur.tags=cur.similarQs.join(' ')
  view.data=cur;dirty=true;cur.hasUserModified=true
  pvState.probeRes=`<div class="probe-hit"><b>✓ 已将「${esc(v)}」添加至相似问法</b><p style="margin:4px 0 0;font-size:12.5px">再次搜索该口语问法即可直接命中本知识。</p></div>`
  renderUnifiedPreviewModal();toast('已添加到相似问法');return
 }
 case 'aiAutofillAll':return aiAutofillAll()
 case 'createWithTpl':{const t=TEMPLATES[v]||TEMPLATES.manual;closeModal();return edit(null,{tpl:t.id,granularity:t.granularity,type:t.type,reviewCycle:t.reviewCycle,blocks:buildTemplateBlocks({tpl:t.id})})}
 case 'addSimilarQ':{
  const inp=$('#newSimQ'),val=(inp?.value||'').trim()
  if(!val)return toast('请输入一条相似问法')
  const cur=getDraft();cur.similarQs=[...(cur.similarQs||[]),val];cur.tags=cur.similarQs.join(' ');view.data=cur;dirty=true;cur.hasUserModified=true;break
 }
 case 'delSimilarQ':{
  const cur=getDraft();cur.similarQs=(cur.similarQs||[]).filter((_,i)=>i!=id);cur.tags=cur.similarQs.join(' ');view.data=cur;dirty=true;cur.hasUserModified=true;break
 }
 case 'autoSimilarQ':{
  const cur=getDraft(),st=aiPublicStats(cur)
  if(!st.ready&&!(cur.title||'').trim()){
   toast('请先在中间画布输入标题或正文内容，AI 才能基于正文推荐贴合的客户相似问')
   $('#paper .ProseMirror')?.focus()
   return
  }
  const gen=suggestSimilarQuestions(cur.title||st.pub[0]?.label||'',cur.cars)
  const merged=[...new Set([...(cur.similarQs||[]),...gen])]
  cur.similarQs=merged;cur.tags=merged.join(' ');cur.aiMarks=[...new Set([...(cur.aiMarks||[]),'simQs'])]
  view.data=cur;dirty=true;cur.hasUserModified=true;toast('已基于正文智能推荐 '+gen.length+' 条高频相似问');break
 }
 case 'confirmFresh':{const a=doc(id);if(a&&canEdit(a)){a.nextReviewAt=calcNextReview(today(),a.reviewCycle||90);securityEvent('复核确认仍有效 · 顺延至 '+a.nextReviewAt,a);toast('已确认内容有效，下次复核日顺延至 '+a.nextReviewAt)};break}
 case 'new':return openTemplatePicker()
 case 'newQa':return edit(null,{tpl:'qa',granularity:'qa',type:'高频 QA',folder:'prod-su7'})
 case 'newQaForKp':{const kp=db.kps.find(k=>k.id==v);return openTemplatePicker({tpl:'qa',kps:[v],positions:kp?.positions||['零售顾问'],cars:kp?.cars||['全车系']})}
 case 'newStdForKp':{const kp=db.kps.find(k=>k.id==v);return openTemplatePicker({tpl:'sop',kps:[v],positions:kp?.positions||['零售顾问'],cars:kp?.cars||['全车系']})}
 case 'maskPii':return maskPiiInForm()
 case 'newFolderModal':return newFolderModal()
 case 'edit':return edit(id)
 case 'draft':return saveDraft()
 case 'preflight':return preflight()
 case 'submit':return saveDraft(true)
 case 'versions':return versions(id)
 case 'restore':{
  const [k,j]=v.split('-'),a=doc(k),old=a.past[j-1];if(!canEdit(a)||!canRead(old)||(!isHQ()&&!mixedEditorAllowed(old)))return toast('没有该版本的查看范围');return edit(k,{...old,past:a.past,v:nextVer(a),note:'基于 v'+old.v+' 恢复修订'})}
 case 'archive':return archive(id)
 case 'confirmArchive':doc(id).archived=true;doc(id).released=null;securityEvent('归档并停用',doc(id));notify('已归档 · '+doc(id).title,null,'manage');closeModal();toast('已归档，已从检索中移除');break
 case 'audit':return audit(id)
 case 'regenAiSummary':{
  const a=getDraft(),old=a.id?doc(a.id):null
  const txt=generateAiChangeSummary(old,a)
  const el=$('.modal [name=submitNote]')
  if(el)el.value=txt
  toast('已重新生成 AI 变更摘要');return
 }
 case 'advanceApprovalStep':{
  const a=byId(id);if(!a)return
  const flow=approvalFlowFor(a)
  if((a.approvalStep||1)<flow.steps.length-1){a.approvalStep=(a.approvalStep||1)+1;save();return audit(id)}
  return
 }
 case 'editDirRule':return selectCfgDir(v)
 case 'editDirRuleFromModal':closeModal();return selectCfgDir(v)
 case 'cfgTab':view.dirTab=v;break
 case 'tagSub':view.tagSub=v;break
 case 'toggleCfgTree':treeCollapsed['cfg_'+v]=!treeCollapsed['cfg_'+v];break
 case 'newPrimaryFolderModal':return newPrimaryFolderModal()
 case 'newFolderInParent':return newFolderModal(v)
 case 'moveFolderUp':return reorderChildFolder(v,-1)
 case 'moveFolderDown':return reorderChildFolder(v,1)
 case 'enableDirCustomRule':return enableDirCustomRule(v)
 case 'resetDirInherit':return resetDirInherit(v)
 case 'toggleDirCoOwner':{
  const [did,person]=v.split('|'),rules=ensureDirRules(),cur=dirRuleOf(did)
  const list=(cur.coOwners||[]).includes(person)?cur.coOwners.filter(x=>x!==person):[...(cur.coOwners||[]),person]
  rules[did]={...(rules[did]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:list,approvalFlow:cur.approvalFlow,editScope:cur.editScope,reviewRoles:cur.reviewRoles,viewScopeObj:cur.viewScopeObj}
  save();toast('已更新目录协管员');break
 }
 case 'setDirFlow':{
  const [did,fl]=v.split('|'),rules=ensureDirRules(),cur=dirRuleOf(did)
  rules[did]={...(rules[did]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:cur.coOwners,approvalFlow:fl,editScope:cur.editScope,reviewRoles:cur.reviewRoles,viewScopeObj:cur.viewScopeObj}
  save();toast('已切换目录审批流');break
 }
 case 'toggleDirReviewRole':{
  const [did,role]=v.split('|'),rules=ensureDirRules(),cur=dirRuleOf(did)
  const list=cur.reviewRoles.includes(role)?cur.reviewRoles.filter(x=>x!==role):[...cur.reviewRoles,role]
  if(!list.length)return toast('至少保留 1 个审批角色')
  rules[did]={...(rules[did]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:cur.coOwners,approvalFlow:cur.approvalFlow,editScope:cur.editScope,reviewRoles:list,viewScopeObj:cur.viewScopeObj}
  save();toast('已更新审批角色');break
 }
 case 'setDirViewScope':{
  const [did,sc]=v.split('|'),rules=ensureDirRules(),cur=dirRuleOf(did)
  const nextObj=sc==='all'
   ?{mode:'all',channels:[],types:[],positions:[]}
   :(cur.viewScope==='all'?{mode:'custom',channels:['销售'],types:[],positions:[]}:cur.viewScopeObj)
  rules[did]={...(rules[did]||{}),...(cur.isChild?{customRule:true}:{}),dept:cur.dept,owner:cur.owner,coOwners:cur.coOwners,approvalFlow:cur.approvalFlow,editScope:cur.editScope,reviewRoles:cur.reviewRoles,viewScopeObj:nextObj}
  save();break
 }
 case 'toggleDirDefScene':{
  const [did,sc]=v.split('|'),cur=dirRuleOf(did)
  const list=cur.defaultScenes.includes(sc)?cur.defaultScenes.filter(x=>x!==sc):[...cur.defaultScenes,sc]
  if(!list.length)return toast('至少保留 1 个默认应用场景')
  patchDirAuthRule(did,{defaultScenes:list});toast('已更新默认应用场景');break
 }
 case 'toggleDirAuthFlag':{
  const [did,flag]=v.split('|'),cur=dirRuleOf(did)
  patchDirAuthRule(did,{[flag]:!cur[flag]});toast('已更新目录创作规则');break
 }
 case 'rmDirScopeChip':{
  const parts=v.split('|')
  return removeDirScopeChip(parts[0],parts[1],parts[2],parts.slice(3).join('|'))
 }
 case 'openPosPicker':{
  const [did,target]=v.split('|')
  return openPosScopePicker(did,target)
 }
 case 'ppChannel':if(posPickerState){posPickerState.channel=v;posPickerState.typeKey='';return renderPosScopePickerModal()}return
 case 'ppType':if(posPickerState){posPickerState.typeKey=v;return renderPosScopePickerModal()}return
 case 'ppClearQ':if(posPickerState){posPickerState.q='';return renderPosScopePickerModal()}return
 case 'ppSelectAll':if(posPickerState){
  if(posPickerState.selected.size>=ORG_TOTAL_POS)posPickerState.selected.clear()
  else ORG_POSITIONS.forEach(p=>posPickerState.selected.add(p.name))
  return renderPosScopePickerModal()
 }return
 case 'ppToggleCh':if(posPickerState){
  const chObj=ORG_CHANNELS.find(c=>c.channel===v);if(!chObj)return
  const allNames=chObj.types.flatMap(t=>t.items)
  const allOn=allNames.every(n=>posPickerState.selected.has(n))
  allNames.forEach(n=>allOn?posPickerState.selected.delete(n):posPickerState.selected.add(n))
  return renderPosScopePickerModal()
 }return
 case 'ppToggleType':if(posPickerState){
  const [ch,tp]=v.split('::')
  const tObj=ORG_CHANNELS.find(c=>c.channel===ch)?.types.find(t=>t.type===tp);if(!tObj)return
  const allOn=tObj.items.every(n=>posPickerState.selected.has(n))
  tObj.items.forEach(n=>allOn?posPickerState.selected.delete(n):posPickerState.selected.add(n))
  return renderPosScopePickerModal()
 }return
 case 'ppToggleVisible':if(posPickerState){
  const st=posPickerState,q=norm(st.q||'')
  const pool=ORG_POSITIONS.filter(p=>(st.channel==='全部'||p.channel===st.channel)&&(!st.typeKey||p.typeKey===st.typeKey)&&(!q||norm(p.name+p.type+p.channel).includes(q)))
  const allOn=pool.length>0&&pool.every(p=>st.selected.has(p.name))
  pool.forEach(p=>allOn?st.selected.delete(p.name):st.selected.add(p.name))
  return renderPosScopePickerModal()
 }return
 case 'ppTogglePos':if(posPickerState){
  if(posPickerState.selected.has(v))posPickerState.selected.delete(v)
  else posPickerState.selected.add(v)
  return renderPosScopePickerModal()
 }return
 case 'ppRemoveChip':if(posPickerState){
  const idx=v.indexOf('|'),kind=v.slice(0,idx),key=v.slice(idx+1)
  if(kind==='all')posPickerState.selected.clear()
  else if(kind==='channel')ORG_CHANNELS.find(c=>c.channel===key)?.types.forEach(t=>t.items.forEach(n=>posPickerState.selected.delete(n)))
  else if(kind==='type'){const [ch,tp]=key.split('::');ORG_CHANNELS.find(c=>c.channel===ch)?.types.find(t=>t.type===tp)?.items.forEach(n=>posPickerState.selected.delete(n))}
  else posPickerState.selected.delete(key)
  return renderPosScopePickerModal()
 }return
 case 'ppClearAll':if(posPickerState){posPickerState.selected.clear();return renderPosScopePickerModal()}return
 case 'ppConfirm':return confirmPosScopePicker()
 case 'orgPosCh':view.orgPosCh=v;view.orgPosType='全部';view.orgPosPg=1;break
 case 'viewOrgPosDirs':return viewOrgPosDirsModal(v)
 case 'newTagRoot':return newTagNodeModal('')
 case 'newTagChild':return newTagNodeModal(v)
 case 'selectTagNode':view.cfgTagId=v;break
 case 'toggleTagTree':treeCollapsed['tag_'+v]=!treeCollapsed['tag_'+v];break
 case 'delTagNode':return deleteTagNode(v)
 case 'exportKbOpsCsv':return exportKbOpsCsv()
 case 'verifyTaskOk':{const [sid,pid]=v.split(':');return verifyTaskSignoff(sid,+pid,true)}
 case 'verifyTaskNo':{const [sid,pid]=v.split(':');return verifyTaskSignoff(sid,+pid,false)}
 case 'remindSignoff':return remindSignoff(v)
 case 'reject':return decide(id,false)
 case 'publish':return decide(id,true)
 case 'tab':view.tab=v;break
 case 'gap':return feedback('',v,'搜问盲区')
 case 'fb':return feedback(v,view.q||conversation.slice().reverse().find(x=>view.p=='ai'&&x.id==id)?.q||'')
 case 'accept':t.state='处理中';save();view.tab='处理中';toast('已受理，可补知识或转课题池');break
 case 'resolve':return openModal('回复并解决 #'+id,`<p>${esc(t.msg)}</p>${field('处理结果 *',area('result','','填写核实结论和跟进说明'))}${btn('resolved','确认解决','check','primary',id)}`)
 case 'resolved':{
  let response=$('.modal textarea').value.trim();if(!response)return toast('请填写处理结果')
  t.state='已解决';t.response=response

  view.tab='已解决';notify('工单 #'+id+' 已解决',null,'ticket');closeModal();toast('已记录处理结果');break}
 case 'convert':if(!doc(t.doc))return convert(t,false)
  return openModal('转为知识',`<p>原反馈已关联《${esc(doc(t.doc).title)}》。可修订原文或针对新场景快速新建微知识 QA。</p><div class="row spacing">${btn('convertOld','修订原文','pencil-line','outline',id)}${btn('convertNew','新建微知识 QA','plus','primary',id)}</div>`)
 case 'convertOld':return convert(t,true)
 case 'convertNew':return convert(t,false)

 /* 定向必签 + 课题池 + 待维护 */
 case 'openSignRead':return openSignRead(v)
 case 'confirmSign':return confirmSign(v)
 case 'openSignCreate':return openSignCreateModal(v)
 case 'signToProject':{const s=db.signoffs.find(x=>x.id==v);return newProjModal({name:'【未签速通训】'+s.title,positions:s.positions,kps:doc(s.kbId)?.kps||['KP-P01'],goalName:'必签与核心口径达标率'})}
 case 'hubSub':view.sub=v;break
 case 'newTopicModal':return newTopicModal()
 case 'ticketToTopic':return ticketToTopic(id)
 case 'topicAdopt':{const tp=db.topicsPool.find(x=>x.id==v);return newProjModal({topicId:tp.id,name:tp.title,kps:[tp.kp],positions:tp.positions,goalName:tp.metric})}
 case 'topicToQa':{const tp=db.topicsPool.find(x=>x.id==v);tp.flow='已采纳';save();return edit(null,{tpl:'qa',granularity:'qa',type:'高频 QA',title:tp.title,kps:[tp.kp],positions:tp.positions,note:'源自课题 '+tp.id})}
 case 'topicIgnore':{const tp=db.topicsPool.find(x=>x.id==v);if(tp){tp.flow='已忽略';save();toast('已暂缓该课题')};break}
 case 'clearReviewFlag':{const a=doc(id);if(!valid(a)||!canEdit(a)||reviewAssets(a).pending)return toast('请先完成关联资产复核');if(a){a.trainReviewPending=false;save();toast('已确认关联课程与 KP 口径一致 ✓')};break}

 /* KP 知识点 + 学习项目审批分班 + 补训核销 + 演练/题库/上架/配置 */
 case 'openKp':closeModal();if(!maySeePage('kp'))return openLearningPoint(v);return nav('kp',{kpId:v})
 case 'bindKpDocsModal':return bindKpDocsModal(v)
 case 'bindKpCoursesModal':return bindKpCoursesModal(v)
 case 'bindKpQsModal':return bindKpQsModal(v)
 case 'bindKpDrillsModal':return bindKpDrillsModal(v)
 case 'manageDocKp':return manageDocKpModal(id)
 case 'lkPage':if(linkerState){linkerState.pg=+v;renderLinkerModal()};return
 case 'lkSave':return saveLinker()
 case 'unbindKpDoc':{const [kid,did]=v.split(':'),a=doc(did);if(a){a.kps=(a.kps||[]).filter(x=>x!=kid);save();toast('已解除该知识与 '+kid+' 的关联')};break}
 case 'unbindKpQ':{const [kid,qid]=v.split(':'),q=db.diagQuestions.find(x=>x.id==qid);if(q){q.kps=(q.kps||(q.kp?[q.kp]:[])).filter(x=>x!=kid);if(q.kp==kid)q.kp=q.kps[0]||'';save();toast('已解除考题关联')};break}
 case 'unbindKpDrill':{const [kid,did]=v.split(':'),d=drillById(did);if(d){d.kps=(d.kps||[]).filter(x=>x!=kid);save();toast('已解除情景演练关联')};break}
 case 'editDiagQ':{const [kid,qid]=v.split(':');return newDiagQModal(kid,qid)}
 case 'newDrillModal':return newDrillModal(v)
 case 'editDrillModal':{const [kid,did]=v.split(':');return newDrillModal(kid,did)}
 case 'togglePubClass':return toggleAsset(classOf(id),false)
 case 'toggleFeatClass':return toggleAsset(classOf(id),true)
 case 'togglePubDrill':return toggleAsset(drillById(v),false)
 case 'toggleFeatDrill':return toggleAsset(drillById(v),true)
 case 'thSub':view.thSub=v;view.thPg=1;break
 case 'thGrp':view.thGrp=v;view.thPg=1;break
 case 'goProjSub':return nav('projects',{sub:v})
 case 'tpFlow':view.tpFlow=v;view.tpPg=1;break
 case 'viewTopic':return viewTopicModal(v)
 case 'pubTab':view.pubTab=v;view.pubPg=1;break
 case 'cfgSub':view.cfgSub=v;break
 case 'delCustomFolder':{
  const cf=(db.customFolders||[]).find(f=>f.id==v)
  const fallback=catalogTree().find(g=>g.id==cf?.parent)?.children?.find(c=>c.id!=v)?.id||flatFolders().find(c=>c.id!=v)?.id||'ops-spec'
  let moved=0
  ;[...db.docs,...db.review].forEach(a=>{if(a.folder==v){a.folder=fallback;moved++}})
  db.customFolders=(db.customFolders||[]).filter(f=>f.id!=v)
  if(view.cfgDirId==v)view.cfgDirId=null
  save();toast('已删除自定义目录'+(moved?'，已将 '+moved+' 篇知识迁入「'+folderName(fallback)+'」':''));break
 }
 case 'addCourseQ':{
  const wrap=$('#courseQsWrap')
  if(!wrap)return
  const next=+(wrap.dataset.nextIdx||wrap.children.length)
  wrap.dataset.nextIdx=next+1
  wrap.insertAdjacentHTML('beforeend',courseQBlockHtml(next,['',['','',''],0,''],true))
  wrap.querySelectorAll('.course-q-item').forEach((el,idx)=>{const num=el.querySelector('.cq-num');if(num)num.textContent=idx+1})
  return
 }
 case 'delCourseQ':{
  const wrap=$('#courseQsWrap'),item=wrap?.querySelector(`.course-q-item[data-cq-idx="${v}"]`)
  if(!wrap||!item||wrap.querySelectorAll('.course-q-item').length<=1)return toast('至少保留 1 道情境题')
  item.remove()
  wrap.querySelectorAll('.course-q-item').forEach((el,idx)=>{const num=el.querySelector('.cq-num');if(num)num.textContent=idx+1})
  return
 }
 case 'toggleIndicator':{const ind=(db.indicators||[]).find(x=>x.id==v);if(ind){ind.on=!ind.on;save();toast(ind.on?'已启用指标':'已停用指标')};break}
 case 'newIndicatorModal':return newIndicatorModal()
 case 'newTypeModal':return newTypeModal()
 case 'goCfgDims':return nav('config',{cfgSub:'dims'})
 case 'pfJump':$('#pf_'+v)?.scrollIntoView({behavior:'smooth',block:'start'});return
 case 'pfType':applyPfType(v);break
 case 'pfSub':applyPfType(pfDraft.type,v);break
 case 'pfPlus':if(pfDraft){const step=pfDraft.goalDir=='低'?-Number(v):Number(v);pfDraft.goalTarget=Math.max(0,Math.min(100,+(Number(pfDraft.goalBase||70)+step).toFixed(1)))};break
 case 'pfTile':{const [mi,ni]=v.split(':').map(Number);const n=pfDraft.modules[mi].nodes[ni];if(n.rel=='无'){const sp=NODE_KINDS.find(x=>x.k==n.k);n.rel=n.k=='signup'?'线下班次培训':(sp?.subs?.[1]||'有')}pfDraft.openTile=(pfDraft.openTile&&pfDraft.openTile[0]==mi&&pfDraft.openTile[1]==ni)?null:[mi,ni];pfDraft.modDirty=true;break}
 case 'pfNodeRel':{const [mi,ni,...r]=v.split(':'),rel=r.join(':');pfDraft.modules[+mi].nodes[+ni].rel=rel;pfDraft.modDirty=true;break}
 case 'pfResetMod':if(pfDraft){pfDraft.modDirty=false;pfDraft.modules=defaultModulesForType(pfDraft.type,pfDraft.sub,pfDraft.kps);pfDraft.openTile=null;toast('已恢复该类型推荐模块')};break
 case 'pfAddMod':if(pfDraft){pfDraft.modules.push({...defaultModulesForType(pfDraft.type,pfDraft.sub,pfDraft.kps)[0],name:'学习模块 '+(pfDraft.modules.length+1)});pfDraft.modDirty=true};break
 case 'pfDelMod':if(pfDraft&&pfDraft.modules.length>1){pfDraft.modules.splice(+v,1);pfDraft.openTile=null;pfDraft.modDirty=true};break
 case 'pfLearnPick':{
  const [mi,ni,did]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(n){n.docIds=n.docIds||[];n.docIds=n.docIds.includes(did)?n.docIds.filter(x=>x!==did):[...n.docIds,did];pfDraft.modDirty=true}
  break
 }
 case 'pfNewStudyDoc':return openTemplatePicker({tpl:'script',scenes:['study','retail_topic'],authority:'experience',kps:[...(pfDraft?.kps||['KP-S01'])]})
 case 'pfPaperMode':{
  const [mi,ni,mKey]=v.split(':'),n=pfDraft?.modules[+mi]?.nodes[+ni]
  if(n)n.paperMode=mKey
  break
 }
 case 'pfPaperPick':{
  const [mi,ni,qid]=v.split(':'),n=pfDraft?.modules[+mi]?.nodes[+ni]
  if(n){n.paperQIds=n.paperQIds||[];n.paperQIds=n.paperQIds.includes(qid)?n.paperQIds.filter(x=>x!==qid):[...n.paperQIds,qid];pfDraft.modDirty=true}
  break
 }
 case 'pfPaperSampleImport':{
  const [mi,ni]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(n){n.importText='客户说“听说要改款先观望”时第一步应如何回应？ | 共情接住并核算在手权益与交车周期 | 直接反驳绝对不改款 | 让客户等明年再来看 | A | 出自销冠分享破局三步法\n对“一线实战经验”类话术，对外沟通时应注意什么？ | 仅作内部打法参考，官方政策以总部口径为准 | 当成正式促销政策直接书面承诺 | 可直接导出对外客户卡片 | A | 经验分享不可替代官方强制政策';toast('已填入 2 道示例题，点击「解析导入并入卷」即可存入题库')}
  break
 }
 case 'pfPaperDoImport':{
  const [mi,ni]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(!n)break
  const raw=(n.importText||'').trim()
  if(!raw)return toast('请先输入或填入要导入的题目')
  const learnDocs=pfBoundLearnDocs(pfDraft),kbId=+(n.importKb||learnDocs[0]?.id||live()[0]?.id||101),srcDoc=doc(kbId)||live()[0]
  const kp=pfDraft.kps?.[0]||srcDoc?.kps?.[0]||'KP-P01'
  const lines=raw.split('\n').map(l=>l.trim()).filter(Boolean)
  const parsed=[]
  for(const l of lines){
   const parts=l.split('|').map(x=>x.trim())
   if(parts.length<5)return toast('每行至少包含：题干 | A | B | C | 答案(A/B/C)')
   const ans='ABC'.indexOf((parts[4]||'A').toUpperCase())
   if(ans<0||!parts[0]||!parts[1]||!parts[2]||!parts[3])return toast('请检查题干、三个选项及答案 A/B/C 格式')
   parsed.push({q:parts[0],opts:[parts[1],parts[2],parts[3]],ans,why:parts[5]||'依据导入课程内容与 KB-'+srcDoc.id})
  }
  const newIds=commitPaperQuestionsToBank(n,parsed.map(it=>({...it,kp,kb:srcDoc.id,v:srcDoc.v})))
  n.importText='';n.paperMode='select'
  toast(`已导入 ${newIds.length} 道题并同步沉淀至 ${kp} 题库`)
  break
 }
 case 'pfPaperDoGen':{
  const [mi,ni]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(!n)break
  const lDocs=pfBoundLearnDocs(pfDraft)
  const srcDocs=lDocs.length?lDocs:db.docs.filter(a=>effective(a)&&canRead(a)&&(a.kps||[]).some(k=>(pfDraft.kps||[]).includes(k))).slice(0,2)
  if(!srcDocs.length)return toast('请先在上方「学习」节点或 KP 中关联至少 1 篇知识')
  n.genDrafts=generateQuestionsFromDocs(srcDocs,pfDraft.kps||[])
  toast(`已根据 ${srcDocs.length} 篇学习内容生成 ${n.genDrafts.length} 道题目草稿`)
  break
 }
 case 'pfPaperCommitGen':{
  const [mi,ni]=v.split(':').map(Number),n=pfDraft?.modules[mi]?.nodes[ni]
  if(!n||!(n.genDrafts||[]).length)return toast('请先生成题目草稿')
  const newIds=commitPaperQuestionsToBank(n,n.genDrafts)
  n.genDrafts=[];n.paperMode='select'
  toast(`已将生成的 ${newIds.length} 道题入卷并同步存至 KP 题库`)
  break
 }
 case 'submitProjectForm':return submitProjectForm()
 case 'statSub':view.statSub=v;break
 case 'openPerson':return openPersonModal(+v)
 case 'togglePplCare':view.pplCare=!view.pplCare;view.pplPg=1;break
 case 'newRemModal':return newRemModal()
 case 'newRemForPerson':closeModal();return newRemModal(v)
 case 'remindRem':{
  const r=db.remedials.find(x=>x.id===v&&!x.done)
  if(!r||!canCoachManage())return toast('无法催办')
  return commitWorkflow(()=>db.notices.unshift({text:'补训催办 · '+r.kp,recipient:r.person,page:'learn'}),()=>toast('已向 '+people[r.person][0]+' 发送催办提醒'))
 }
 case 'pickDocKpModal':return pickDocKpModal()
 case 'removeDocKp':{const cur=getDraft();cur.kps=(cur.kps||[]).filter(x=>x!=v);view.data=cur;dirty=true;break}
 case 'newKpModal':return newKpModal()
 case 'newDiagQModal':return newDiagQModal(v)
 case 'projSub':view.sub=v;break
 case 'newProjModal':return newProjModal()
 case 'closeProjModal':return closeProjModal(v)
 case 'enrollProj':return enrollProject(v)
 case 'openProjExam':{const [pid,eid]=v.split('|');return openProjectExamModal(pid,eid)}
 case 'approveEnroll':{
  const pos=v.lastIndexOf('-')
  return enrollmentChange(v.slice(0,pos),v.slice(pos+1))
 }
 case 'reqCancelEnroll':return openCancelEnrollModal(v)
 case 'setRegionScope':view.regScope=v;view.pplPg=1;view.enPg=1;view.remPg=1;view.trPg=1;break
 case 'openPushScope':{const [kind,oid]=v.split(':');return openPushScopeModal(kind,oid)}
 case 'feishuDigest':return feishuDigestModal()
 case 'sendFeishuDigest':{db.notices.unshift({text:'已推送飞书待办反馈摘要（'+activeRegionScope()+'）',id:null,page:'ticket'});save();closeModal();render(true);return toast('已模拟推送待办摘要至飞书群')}
 case 'enSt':view.enSt=v;view.enPg=1;break
 case 'radarBase':view.radarBase=v;break
 case 'coachForPerson':closeModal();return addCoachLogModal(v)
 case 'signInProj':return enrollmentChange(v,'sign')
 case 'assignClass':return enrollmentForm(v,'assign')
 case 'gradeEnroll':return enrollmentForm(v,'grade')
 case 'openDiag':return openDiagModal(v)
 case 'openMistakes':return openMistakesModal()
 case 'fixMistake':return openDiagModal(v)
 case 'remedialForKp':{const k=db.kps.find(x=>x.id==v);return newProjModal({name:'【回炉补训】'+k.name,kps:[k.id],positions:k.positions,goalName:k.name+' 达标率'})}

 case 'readAll':db.notices.filter(noticeVisible).forEach(n=>n.read=true);save();break
 case 'notice':{const n=db.notices[id];if(!n||!noticeVisible(n))return;n.read=true;save();if(n.signId)return openSignRead(n.signId);if(n.course){db.person=n.person;save();return nav('course',{id:n.course})}if(n.page=='signoff')return nav('signoff');if(valid(doc(n.id)))return readDoc(n.id);return nav(n.page||'manage')}
 case 'anchor':return $('#s'+id)?.scrollIntoView({behavior:'smooth'})
 case 'print':return window.print()
 case 'legacyPreview':return previewLegacy()
 case 'legacyImport':return importLegacy()
 case 'workspaceSwitch':return switchWorkspace()
 case 'reset':return openModal('恢复演示数据',`<p>将清空本地新增内容、工单、签收和学习进度，恢复初始示例。此操作无法撤销。</p><div class="row spacing">${btn('confirmReset','确认恢复','rotate-ccw','danger')}${btn('close','取消','','outline')}</div>`)
 case 'confirmReset':db=initial();ensureVehicles();prepareAssets();accessInit();richInit();save();conversation=[];homeTab=hotPage=0;ctx.m='全部车型';ctx.area='全国';changePage('home');return toast('已恢复初始演示数据')
 default:return
 }
 render(true)
}

function closeAllCascades(exceptPop=null){
 $$('.cas-pop').forEach(p=>{
  if(p!==exceptPop){
   p.hidden=true
   p.closest('.cas-wrap')?.classList.remove('is-open')
  }
 })
}
function activateCascadeGroup(cid,gid){
 const pop=$('#cas_'+cid)
 if(!pop)return
 pop.querySelectorAll('[data-cas-grp-row]').forEach(r=>r.classList.toggle('is-active',r.dataset.casGrpRow===cid+':'+gid))
 if(!pop.classList.contains('is-searching')){
  pop.querySelectorAll('[data-cas-pane]').forEach(p=>{p.hidden=p.dataset.casPane!==cid+':'+gid})
 }
}
function syncCascadeBoundState(cid,pop){
 if(cid==='pfPos'&&typeof pfDraft!=='undefined'&&pfDraft){
  pfDraft.positions=[...pop.querySelectorAll('input[data-cas-item]:checked')].map(x=>x.value)
  render(true)
 }
 if(cid==='edCars'||cid==='edPos'){
  dirty=true
  if(view.data){view.data.hasUserModified=true;if(cid==='edPos')view.data.positions=getEditorPositionsLive()}
  if(cid==='edPos'&&$('#editor [name=aclTier]'))syncEditorAclMeta($('#editor [name=aclTier]').value,getEditorPositionsLive())
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  if(typeof scheduleRevBar==='function')scheduleRevBar()
 }
}
document.addEventListener('mouseover',event=>{
 const grpRow=event.target.closest('[data-cas-grp-row]')
 if(grpRow){
  const [cid,gid]=grpRow.dataset.casGrpRow.split(':')
  activateCascadeGroup(cid,gid)
 }
})
document.addEventListener('click',event=>{
 const kppClr=event.target.closest('[data-kpp-clear]')
 if(kppClr){
  event.stopPropagation()
  const wrap=kppClr.closest('.kpp-wrap')
  if(wrap){
   const hid=wrap.querySelector('input[name="kp"]'),valEl=wrap.querySelector('.kpp-val'),pop=wrap.querySelector('.kpp-pop')
   if(hid)hid.value=''
   if(valEl){valEl.textContent='暂不关联主知识点 / 待定（点击搜索）';valEl.classList.add('muted')}
   kppClr.hidden=true
   wrap.querySelectorAll('.kpp-opt').forEach(o=>o.classList.toggle('is-sel',o.classList.contains('kpp-none')))
   if(pop)pop.hidden=true
   const subSel=$('#coachSubSel');if(subSel)subSel.innerHTML=kpSubOptionsHtml('')
  }
  return
 }
 const kppTog=event.target.closest('[data-kpp-toggle]')
 if(kppTog){
  event.stopPropagation()
  const pid=kppTog.dataset.kppToggle,pop=$('#kpp_'+pid)
  $$('.kpp-pop').forEach(p=>{if(p!==pop)p.hidden=true})
  if(pop){
   pop.hidden=!pop.hidden
   if(!pop.hidden){const qi=pop.querySelector('[data-kpp-q]');if(qi){qi.value='';qi.dispatchEvent(new Event('input',{bubbles:true}));qi.focus()}}
  }
  return
 }
 const kppPick=event.target.closest('[data-kpp-pick]')
 if(kppPick){
  event.stopPropagation()
  const [pid,kpId]=kppPick.dataset.kppPick.split('|')
  const wrap=document.querySelector(`.kpp-wrap[data-kpp-id="${pid}"]`)
  if(wrap){
   const hid=wrap.querySelector('input[name="kp"]'),valEl=wrap.querySelector('.kpp-val'),clr=wrap.querySelector('.kpp-clr'),pop=wrap.querySelector('.kpp-pop')
   const kp=kpId?(db.kps||[]).find(k=>k.id===kpId):null
   if(hid)hid.value=kpId||''
   if(valEl){valEl.textContent=kp?`${kp.id} · ${kp.name}`:'暂不关联主知识点 / 待定（点击搜索）';valEl.classList.toggle('muted',!kp)}
   if(clr)clr.hidden=!kp
   wrap.querySelectorAll('.kpp-opt').forEach(o=>o.classList.toggle('is-sel',o===kppPick))
   if(pop)pop.hidden=true
   const subSel=$('#coachSubSel');if(subSel)subSel.innerHTML=kpSubOptionsHtml(kpId||'')
  }
  return
 }
 if(!event.target.closest('.kpp-wrap'))$$('.kpp-pop').forEach(p=>{p.hidden=true})
 const casPick=event.target.closest('[data-cas-pick]')
 if(casPick){
  event.stopPropagation()
  const raw=casPick.dataset.casPick,idx=raw.indexOf(':')
  const k=raw.slice(0,idx),val=raw.slice(idx+1)
  view[k]=val;view.libPg=1;view.mgPg=1;view.pplPg=1
  closeAllCascades()
  render(true)
  return
 }
 const casRm=event.target.closest('[data-cas-rm]')
 if(casRm){
  event.stopPropagation()
  const [cid,val]=casRm.dataset.casRm.split(':')
  const pop=$('#cas_'+cid)
  const box=pop?.querySelector(`input[data-cas-item][value="${CSS.escape(val)}"]`)
  if(box){box.checked=false;box.dispatchEvent(new Event('change',{bubbles:true}))}
  return
 }
 const casAllBtn=event.target.closest('[data-cas-select-all]')
 if(casAllBtn){
  event.stopPropagation()
  const cid=casAllBtn.dataset.casSelectAll,pop=$('#cas_'+cid)
  if(pop){
   pop.querySelectorAll('input[data-cas-item]').forEach(box=>{box.checked=!(cid==='edCars'&&box.value==='全车系')})
   refreshCascadeTrigger(cid)
   syncCascadeBoundState(cid,pop)
  }
  return
 }
 const casClrBtn=event.target.closest('[data-cas-clear]')
 if(casClrBtn){
  event.stopPropagation()
  const cid=casClrBtn.dataset.casClear,pop=$('#cas_'+cid)
  if(pop){
   pop.querySelectorAll('input[data-cas-item]').forEach(box=>{box.checked=false})
   refreshCascadeTrigger(cid)
   syncCascadeBoundState(cid,pop)
  }
  return
 }
 const casGrpRow=event.target.closest('[data-cas-grp-row]')
 if(casGrpRow&&event.target.tagName!=='INPUT'){
  const [cid,gid]=casGrpRow.dataset.casGrpRow.split(':')
  activateCascadeGroup(cid,gid)
  return
 }
 const casTg=event.target.closest('[data-cas-toggle]')
 if(casTg){
  const cid=casTg.dataset.casToggle,pop=$('#cas_'+cid),wrap=casTg.closest('.cas-wrap')
  closeAllCascades(pop)
  if(pop){
   const willOpen=pop.hidden
   pop.hidden=!willOpen
   wrap?.classList.toggle('is-open',willOpen)
   if(willOpen){
    if(!wrap?.dataset.casSingle)refreshCascadeTrigger(cid)
    const wRect=wrap.getBoundingClientRect()
    const pW=Math.min(pop.offsetWidth||440,window.innerWidth-24)
    const pH=pop.offsetHeight||320
    let left=wRect.left
    if(left+pW>window.innerWidth-12)left=Math.max(12,wRect.right-pW)
    let top=wRect.bottom+6
    if(top+pH>window.innerHeight-12&&wRect.top-pH-6>12)top=wRect.top-pH-6
    pop.style.left=left+'px'
    pop.style.top=top+'px'
    pop.querySelector('input[type=text]')?.focus()
   }
  }
  return
 }
 if(!event.target.closest('.cas-wrap'))closeAllCascades()
 if(view.createDdOpen&&!event.target.closest('.create-dd-wrap')){view.createDdOpen=false;$('.create-dd-pop')?.remove()}
 if(view.moreMenu&&!event.target.closest('.ed3-more-pop,[data-a="toggleEdMore"]')){view.moreMenu=false;$('.ed3-more-pop')?.remove()}
 if(view.insertMenuOpen&&!event.target.closest('.ins-dd-wrap')){view.insertMenuOpen=false;$('#insertDdPop')?.remove()}
 if(view.edTypeMenu&&!event.target.closest('.ed-type-dd-wrap')){view.edTypeMenu=false;$('.ed-type-pop')?.remove()}
 if(view.edReadinessOpen&&!event.target.closest('.ed-rd-wrap')){view.edReadinessOpen=false;$('#edReadinessPop')?.setAttribute('hidden','')}
 if(linkerState){
  const pv=event.target.closest('[data-lk-prev]')
  if(pv){const id=pv.dataset.lkPrev;linkerState.previewId=linkerState.previewId==id?null:id;renderLinkerModal();return}
  const tg=event.target.closest('[data-lk-toggle]')
  if(tg&&event.target.tagName!='INPUT'){
   const id=tg.dataset.lkToggle
   if(linkerState.selected.has(id))linkerState.selected.delete(id);else linkerState.selected.add(id)
   renderLinkerModal();return
  }
 }
 const b=event.target.closest('[data-a]')
 if(b)handle(b.dataset.a,b.dataset.v||'')
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target.dataset.f,x=Object.fromEntries(new FormData(e.target))
 if(f=='enrollment')return enrollmentChange(x.id,x.action,x.value)
 if(f=='submitCancelEnroll')return submitCancelEnroll(x)
 if(f=='savePushScope')return savePushScope(x,e.target)
 if(f=='grant')return saveGrant(x)
 if(f=='card')return submitCard(x)
 if(f=='recallDoc')return confirmRecall(x)
 if(f=='addCityNote')return saveCityNote(x)
 if(f=='addFolder')return saveNewFolder(x)
 if(f=='addPrimaryFolder')return saveNewPrimaryFolder(x)
 if(f=='addDirGroup')return saveNewDirGroup(x)
 if(f=='saveDirRule')return saveDirRule(x)
 if(f=='addTagNode')return saveTagNode(x)
 if(f=='saveTagNodeDetail')return saveTagNodeDetail(x)
 if(f=='addInlineChildTag')return addInlineChildTag(x)
 if(f=='orgPosSearch'){view.orgPosQ=x.q;view.orgPosPg=1;render(true);return}
 if(f=='submitTaskSignoff')return submitTaskSignoff(x)
 if(f=='exemptPii')return confirmExemptPii(x)
 if(f=='bulkMove')return confirmBulkMove(x)
 if(f=='kpSearch'){view.kpQ=x.q;view.kpPg=1;render(true);return}
 if(f=='enSearch'){view.enQ=x.q;view.enPg=1;render(true);return}
 if(f=='tkSearch'){view.tkQ=x.q;view.tkPg=1;render(true);return}
 if(f=='drSearch'){view.drQ=x.q;render(true);return}
 if(f=='trSearch'){view.trQ=x.q;view.trPg=1;render(true);return}
 if(f=='prjSearch'){view.prjQ=x.q;view.prjPg=1;render(true);return}
 if(f=='remSearch'){view.remQ=x.q;view.remPg=1;render(true);return}
 if(f=='pplSearch'){view.pplQ=x.q;view.pplPg=1;render(true);return}
 if(f=='misSearch'){view.misQ=x.q;view.misPg=1;render(true);return}
 if(f=='tpSearch'){view.tpQ=x.q;view.tpPg=1;render(true);return}
 if(f=='pubSearch'){view.pubQ=x.q;view.pubPg=1;render(true);return}
 if(f=='saveDrill')return saveDrill(x)
 if(f=='addRem')return addRem(x)
 if(f=='addIndicator')return addIndicator(x)
 if(f=='addTrainType')return addTrainType(x)
 if(f=='saveEvalDims'){
  if(!isHQ())return toast('仅总部运营可修改评价维度')
  const nextDims=evalDimsOf().map(d=>({...d,weight:Math.max(0,+x['wt_'+d.dk]||0),target:Math.max(0,Math.min(100,+x['tg_'+d.dk]||0))}))
  const totalWt=nextDims.reduce((s,d)=>s+d.weight,0)
  if(totalWt!==100)return toast('权重总计必须等于 100%，当前为 '+totalWt+'%')
  db.evalDims=nextDims
  save();render(true);return toast('能力评价维度配置已保存')
 }
 if(f=='saveCfg'){if(!isHQ()||!Number.isInteger(+x.diagCount)||+x.diagCount<1||+x.passScore<1||+x.passScore>100)return toast('请填写正整数题量及 1 至 100 分的达标线');db.cfg.passScore=+x.passScore||80;db.cfg.expWarn=+x.expWarn||14;db.cfg.diagCount=+x.diagCount||5;if(x.limit)db.cfg.limit=+x.limit||10;if(x.feishuDigest)db.cfg.feishuDigest=x.feishuDigest;save();render(true);return toast('配置已保存')}
 if(f=='createSignoff')return createSignoff(x,e.target)
 if(f=='addTopic')return addTopic(x)
 if(f=='addKp')return addKp(x)
 if(f=='saveEditKp')return saveEditKp(x)
 if(f=='caseSearch'){view.caseQ=x.q;view.casePg=1;render(true);return}
 if(f=='logSearch'){view.logQ=x.q;view.logPg=1;render(true);return}
 if(f=='saveKpDocs')return saveKpDocs(x,e.target)
 if(f=='saveKpCourses')return saveKpCourses(x,e.target)
 if(f=='saveDocKps')return saveDocKps(x,e.target)
 if(f=='addDiagQ')return addDiagQ(x)
 if(f=='addProject')return addProject(x,e.target)
 if(f=='closeProject')return closeProject(x)
 if(f=='submitDiag')return submitDiag(x)
 if(f=='submitProjExam')return submitProjectExam(x)
 if(f=='addCoachLog')return saveCoachLog(x)
 if(f=='saveNewCoachCase')return saveNewCoachCase(x)
 if(f=='saveAddPdca')return saveAddPdca(x)
 if(f=='confirmDispatchPdca')return confirmDispatchPdca(x,e.target)
 if(f=='saveWeekReview')return saveWeekReview(x)
 if(f=='saveCoachSummary')return saveCoachSummary(x)
 if(f=='saveNewVehicle')return saveNewVehicle(x)
 if(f=='saveVehicleSection')return saveVehicleSection(x)
 if(f=='saveVehFieldDrawer')return saveVehFieldDrawer()
 if(f=='addVehCustomMod')return addVehCustomMod(x)
 if(f=='applyVehSmartSync')return applyVehSmartSync(x)
 if(f=='vehQaSearch'){view.vehQaQuery=(x.q||'').trim();render(true);return}
 if(f=='modelSearch'){view.modelQuery=(x.q||'').trim();render(true);return}
 if(f=='coach')return submitCoach(x)
 if(f=='coachReply')return coachReply(x)
 if(f=='block')return saveBlock(x)
 if(f=='makeCourse')return makeCourse(x)
 if(f=='quiz')return quiz(x)
 if(f=='search'){closeModal();search(x.q);return}
 if(f=='ask')ask(x.q,true)
 if(f=='words'){view.words=x.q;render()}
 if(f=='editor')preflight()
 if(f=='feedback'){
  const t=submitTicket(x.kind,x.msg,x.id)
  if(!t)return
  closeModal();nav('ticket',{sub:'blind'});toast('工单 #'+t.id+' 已提交至待维护工作台')
 }
})
document.addEventListener('input',e=>{
 if(e.target.dataset.k==='coachLogStore'){const dl=$('#coachTargetList'),chips=$('#coachStaffChips'),cur=$('.modal input[name="target"]')?.value||'';if(dl)dl.innerHTML=storeStaffOptionsHtml(e.target.value);if(chips)chips.innerHTML=storeStaffChipsHtml(e.target.value,cur);return}
 if(e.target.dataset.kppQ){
  const pid=e.target.dataset.kppQ,q=norm(e.target.value),pop=$('#kpp_'+pid)
  if(!pop)return
  pop.querySelectorAll('.kpp-grp').forEach(grp=>{
   let any=false
   grp.querySelectorAll('.kpp-opt').forEach(opt=>{const hit=!q||norm(opt.dataset.kppLabel||'').includes(q);opt.hidden=!hit;if(hit)any=true})
   grp.hidden=!any
  })
  return
 }
 if(e.target.dataset.casQ){
  const cid=e.target.dataset.casQ,q=norm(e.target.value),pop=$('#cas_'+cid)
  if(!pop)return
  if(q){
   pop.classList.add('is-searching')
   pop.querySelectorAll('.cas-pane').forEach(pane=>{
    let any=false
    pane.querySelectorAll('.cas-item').forEach(it=>{const hit=norm(it.dataset.casLabel||'').includes(q);it.hidden=!hit;if(hit)any=true})
    pane.hidden=!any
   })
  }else{
   pop.classList.remove('is-searching')
   pop.querySelectorAll('.cas-item').forEach(it=>{it.hidden=false})
   const actRow=pop.querySelector('.cas-grp-row.is-active')||pop.querySelector('.cas-grp-row')
   if(actRow){const [,gid]=actRow.dataset.casGrpRow.split(':');activateCascadeGroup(cid,gid)}
  }
  return
 }
 if(pfDraft&&e.target.dataset.pf&&['INPUT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='checkbox'&&e.target.type!=='radio'){
  pfDraft[e.target.dataset.pf]=e.target.value;return
 }
 if(pfDraft&&e.target.dataset.pfModname!=null){pfDraft.modules[+e.target.dataset.pfModname].name=e.target.value;pfDraft.modDirty=true;return}
 if(pfDraft&&e.target.dataset.pfStage){
  const [si,prop]=e.target.dataset.pfStage.split(':');if(pfDraft.newbieStages?.[+si])pfDraft.newbieStages[+si][prop]=e.target.value;return
 }
 if(pfDraft&&e.target.dataset.pfNode&&['INPUT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='checkbox'){
  const [mi,ni,prop]=e.target.dataset.pfNode.split(':');pfDraft.modules[+mi].nodes[+ni][prop]=e.target.value;pfDraft.modDirty=true;return
 }
 if(e.target.id=='lkSearch'&&linkerState){
  const pos=e.target.selectionStart
  linkerState.q=e.target.value;linkerState.pg=1;renderLinkerModal()
  const inp=$('#lkSearch');if(inp){inp.focus();inp.setSelectionRange(pos,pos)}
  return
 }
 if(e.target.name==='pfSummary'){
  const pv=$('#pfPreviewSum');if(pv)pv.textContent=e.target.value.trim()||'（将自动截取正文首段）'
  return
 }
 if(e.target.dataset.impNote!=null){
  const p=pages[+e.target.dataset.impNote]
  if(p){p.reviewNote=e.target.value;if(view.data)view.data.blocks=structuredClone(pages);dirty=true}
  return
 }
 if(e.target.closest('#editor')){
  dirty=true
  if(view.data)view.data.hasUserModified=true
  if(typeof scheduleReadiness==='function')scheduleReadiness()
  if(typeof scheduleRevBar==='function')scheduleRevBar()
 }
 if(e.target.id=='handoff'){task().note=e.target.value.trim();save()}
 if(e.target.dataset.k=='treeQ'||e.target.dataset.k=='kpTreeQ'||e.target.dataset.k=='cfgTreeQ'||e.target.dataset.k=='cfgTagQ'){
  const k=e.target.dataset.k,pos=e.target.selectionStart
  view[k]=e.target.value;render(true)
  const next=$(`[data-k="${k}"]`);if(next){next.focus();next.setSelectionRange(pos,pos)}
 }
})
function refreshCascadeTrigger(cid){
 const wrap=document.querySelector(`.cas-wrap[data-cas-id="${cid}"]`),pop=$('#cas_'+cid)
 if(!wrap||!pop)return
 const checked=[...pop.querySelectorAll('input[data-cas-item]:checked')]
 pop.querySelectorAll('input[data-cas-all]').forEach(gBox=>{
  const gid=gBox.dataset.casAll.split(':')[1]
  const all=[...pop.querySelectorAll(`input[data-cas-item="${cid}:${gid}"]`)]
  const cnt=all.filter(x=>x.checked).length
  gBox.checked=all.length>0&&cnt===all.length
  gBox.indeterminate=cnt>0&&cnt<all.length
  const row=gBox.closest('.cas-grp-row')
  if(row){
   row.classList.toggle('has-sel',cnt>0)
   let cntEl=row.querySelector('.cas-grp-cnt')
   if(cnt>0){
    if(!cntEl){cntEl=document.createElement('em');cntEl.className='cas-grp-cnt';row.querySelector('.cas-arrow')?.before(cntEl)}
    cntEl.textContent=cnt+'/'+all.length
   }else if(cntEl)cntEl.remove()
  }
 })
 pop.querySelectorAll('.cas-item').forEach(it=>{
  const box=it.querySelector('input[data-cas-item]')
  it.classList.toggle('is-sel',!!box?.checked)
 })
 const pillsEl=wrap.querySelector('.cas-pills'),caretEl=wrap.querySelector('.cas-caret')
 const ph=wrap.dataset.casPh||'请选择…'
 if(pillsEl)pillsEl.innerHTML=checked.length?checked.map(x=>`<span class="cas-pill">${esc(x.closest('label')?.querySelector('.cas-item-txt')?.textContent||x.value)}<button type="button" data-cas-rm="${esc(cid)}:${esc(x.value)}" title="移除">×</button></span>`).join(''):`<span class="muted">${esc(ph)}</span>`
 if(caretEl)caretEl.innerHTML=(checked.length?`<em>${checked.length}</em>`:'')+ic('chevron-down',15)
}
document.addEventListener('change',e=>{
 const el=e.target,k=el.dataset.k,v=el.value
 if(el.dataset.aChange==='autoSaveDirRule'){
  const form=el.closest('form[data-f=saveDirRule]')
  if(form)return saveDirRule(Object.fromEntries(new FormData(form)))
 }
 if(k==='orgPosType'){view.orgPosType=v;view.orgPosPg=1;return render(true)}
 if(el.id==='pvActor'){pvState.actor=v;return renderUnifiedPreviewModal()}
 if(el.id==='pvShowHidden'){pvState.showHidden=el.checked;return renderUnifiedPreviewModal()}
 if(el.id==='pvProbeActor'){pvState.probeActor=v;pvState.probeQ=$('#pvProbeQ')?.value||'';return runUnifiedProbe()}
 if(e.target.name==='swMode'&&switchTypeState){
  switchTypeState.mode=v;return renderSwitchTypeModal()
 }
 if(e.target.dataset.swMap!=null&&switchTypeState){
  const m=switchTypeState.mappings[+e.target.dataset.swMap]
  if(m)m.targetLabel=v
  return renderSwitchTypeModal()
 }
 if(el.dataset.k==='newExtraChk'&&newModalState){
  const checked=el.checked
  newModalState.manualPickedExtras=true
  if(checked)newModalState.quickExtras=[...new Set([...(newModalState.quickExtras||[]),v])]
  else newModalState.quickExtras=(newModalState.quickExtras||[]).filter(x=>x!==v)
  el.closest('.new-extra-chip')?.classList.toggle('on',checked)
  return
 }
 if(el.dataset.k==='newSceneChk'&&newModalState){
  const checked=el.checked
  if(checked)newModalState.scenes=[...new Set([...(newModalState.scenes||[]),v])]
  else newModalState.scenes=(newModalState.scenes||[]).filter(x=>x!==v)
  el.closest('.new-extra-chip')?.classList.toggle('on',checked)
  const btnEl=$('[data-a="startNewDoc"]')
  if(btnEl)btnEl.disabled=!((newModalState.mode==='manual'||newModalState.parsedBlocks.length>0)&&(newModalState.scenes||[]).length>0)
  return
 }
 if(el.dataset.k==='editSceneChk'){
  const form=$('#editor')
  const checkedScenes=form?KNOWLEDGE_SCENES.filter(s=>form.querySelector(`input[name="scene_${s.id}"]`)?.checked).map(s=>s.id):[]
  if(view.data){view.data.scenes=checkedScenes;view.data.hasUserModified=true}
  if($('#edMetaSceneText'))$('#edMetaSceneText').textContent=scenesLabelText({scenes:checkedScenes})
  if($('#sceneTip'))$('#sceneTip').textContent=checkedScenes.includes('ai')?'勾选「一线 AI 搜问」后可被 AI 召回':'未勾选「一线 AI 搜问」：仅用于前台专题/学堂，不进入日常 AI 搜问'
  dirty=true
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  return
 }
 if(el.dataset.casAll){
  const [cid,gid]=el.dataset.casAll.split(':'),pop=$('#cas_'+cid)
  if(cid==='edCars'&&el.checked){
   if(gid==='all')pop?.querySelectorAll('input[data-cas-item]').forEach(b=>{if(b.value!=='全车系')b.checked=false})
   else{const allB=pop?.querySelector('input[data-cas-item][value="全车系"]');if(allB)allB.checked=false}
  }
  pop?.querySelectorAll(`input[data-cas-item="${cid}:${gid}"]`).forEach(box=>{box.checked=el.checked})
  refreshCascadeTrigger(cid)
  syncCascadeBoundState(cid,pop)
  return
 }
 if(el.dataset.casItem){
  const [cid]=el.dataset.casItem.split(':'),pop=$('#cas_'+cid)
  if(cid==='edCars'){
   if(v==='全车系'&&el.checked)pop.querySelectorAll('input[data-cas-item]').forEach(b=>{if(b.value!=='全车系')b.checked=false})
   else if(v!=='全车系'&&el.checked){const allB=pop.querySelector('input[data-cas-item][value="全车系"]');if(allB)allB.checked=false}
  }
  refreshCascadeTrigger(cid)
  syncCascadeBoundState(cid,pop)
  return
 }
 if(pfDraft){
  if(el.dataset.pfTopic){const tp=(db.topicsPool||[]).find(x=>x.id==v);pfDraft.topicId=v;if(tp){pfDraft.name=tp.title;pfDraft.kps=[tp.kp];pfDraft.positions=[...tp.positions];pfDraft.goalMain=tp.metric.split(/\s+/)[0]||pfDraft.goalMain};render(true);return}
  if(el.dataset.pf){pfDraft[el.dataset.pf]=el.type==='checkbox'?el.checked:el.dataset.pf=='finishType'?+v:v;if(el.tagName==='SELECT'||el.type==='checkbox'||el.type==='radio'||el.type==='date')render(true);return}
  if(el.dataset.pfReg){const r=el.dataset.pfReg;pfDraft.regions=el.checked?[...new Set([...pfDraft.regions,r])]:pfDraft.regions.filter(x=>x!=r);render(true);return}
  if(el.dataset.pfStore){const st=el.dataset.pfStore;pfDraft.stores=el.checked?[...new Set([...(pfDraft.stores||[]),st])]:(pfDraft.stores||[]).filter(x=>x!=st);render(true);return}
  if(el.dataset.pfAux){const a=el.dataset.pfAux;pfDraft.goalAux=el.checked?[...new Set([...pfDraft.goalAux,a])]:pfDraft.goalAux.filter(x=>x!=a);render(true);return}
  if(el.dataset.pfKp){const kid=el.dataset.pfKp;pfDraft.kps=el.checked?[...new Set([...pfDraft.kps,kid])]:pfDraft.kps.filter(x=>x!=kid);render(true);return}
  if(el.dataset.pfGray!=null){pfDraft.grayOn=el.dataset.pfGray=='1';render(true);return}
  if(el.dataset.pfNode){const [mi,ni,prop]=el.dataset.pfNode.split(':');pfDraft.modules[+mi].nodes[+ni][prop]=el.type==='checkbox'?el.checked:v;pfDraft.modDirty=true;if(el.tagName==='SELECT'||el.type==='checkbox'||prop==='learnQ'||prop==='qFilter')render(true);return}
 }
 if(linkerState){
  if(el.dataset.lkToggle){const id=el.dataset.lkToggle;if(el.checked)linkerState.selected.add(id);else linkerState.selected.delete(id);renderLinkerModal();return}
  if(el.id=='lkFilter'){linkerState.filter=v;linkerState.pg=1;renderLinkerModal();return}
  if(el.id=='lkUnbound'){linkerState.onlyUnbound=el.checked;linkerState.pg=1;renderLinkerModal();return}
 }
 if(el.closest('#editor')&&!k&&['folder','start','end','ref','owner','title','answer'].includes(el.name)){
  dirty=true;if(view.data)view.data.hasUserModified=true
  if(['start','end','ref'].includes(el.name)){view.data=getDraft();const strip=$('.ed-meta-chips');if(strip){render(true);return}}
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  if(typeof scheduleRevBar==='function')scheduleRevBar()
  return
 }
 if(!k)return
 if(el.dataset.checkNote){const [cid,ck]=el.dataset.checkNote.split('|'),c=(db.storeCases||[]).find(x=>x.id===cid);if(c){c.checks||={};c.checks[ck]||={bad:true,note:''};c.checks[ck].note=el.value.trim();save();toast('已保存异常说明')}return}
 if(k==='coachLogStore'){const dl=$('#coachTargetList'),chips=$('#coachStaffChips'),cur=$('.modal input[name="target"]')?.value||'';if(dl)dl.innerHTML=storeStaffOptionsHtml(v);if(chips)chips.innerHTML=storeStaffChipsHtml(v,cur);return}
 if(['caseCity','caseOwner','caseAlert'].includes(k)){view[k]=v;view.casePg=1;return render(true)}
 if(k=='coachCat'){const isCap=v==='能力与话术',kpW=$('#coachKpWrap'),tagW=$('#coachTagWrap'),tagSel=$('#coachTagSel');if(kpW)kpW.hidden=!isCap;if(tagW)tagW.hidden=isCap;if(tagSel&&!isCap){const list=COACH_OPS_TAGS[v]||COACH_OPS_TAGS['运营与合规'];tagSel.innerHTML=list.map(t=>`<option value="${esc(t)}">${esc(t)}</option>`).join('')}return}
 if(k=='coachKp'){const subSel=$('#coachSubSel');if(subSel)subSel.innerHTML=kpSubOptionsHtml(v);return}
 if(k=='signSource')return changeSignSource(el)
 if(k=='auditReviewerPick'){const a=byId(+el.dataset.v);if(a){a._auditReviewerPick=v;const w=$('#auditSelfBlockWarn');if(w)w.hidden=v!=='self_submitter'}return}
 if(k=='verCmp'){view.verL=+($('#verCmpL')?.value??1);view.verR=+($('#verCmpR')?.value??0);return versions(+el.dataset.v)}
 if(k=='aclTier'){
  const parsed=parseAclValue(v)
  const f=$('#editor')
  if(f){
   const sc=f.querySelector('input[name="scope"]'),io=f.querySelector('input[name="internalOnly"]')
   if(sc)sc.value=parsed.scope
   if(io)io.value=parsed.internalOnly?'1':''
  }
  const cBox=$('#customPosBox')
  if(cBox)cBox.hidden=v!=='custom_pos'
  if(view.data){
   view.data._aclTierTouched=true
   view.data.restrictPositions=!!parsed.restrictPositions
   if(!parsed.restrictPositions)view.data.positions=positionsForAcl(v,getEditorPositionsLive())
   else view.data.positions=getEditorPositionsLive()
  }
  const livePos=v==='custom_pos'?getEditorPositionsLive():positionsForAcl(v,[])
  if($('#scopeTip'))$('#scopeTip').textContent=aclTip(v)
  syncEditorAclMeta(v,livePos)
  dirty=true;if(view.data)view.data.hasUserModified=true;refreshList()
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  if(typeof scheduleRevBar==='function')scheduleRevBar()
  return
 }
 if(k=='scope'){refreshList();if($('#scopeTip'))$('#scopeTip').textContent=scopeTip(v);return}
 if(k=='reviewCycleEdit'){
  if(view.data){view.data.reviewCycle=+v;view.data.reviewCycleEdited=true;view.data.hasUserModified=true}
  dirty=true;render(true);return
 }
 if(k=='switchTplSelect'){return handleSwitchKnowledgeType(v)}
 if(k=='editAuthority'){
  const meta=AUTHORITY_LEVELS.find(x=>x.id===v)||AUTHORITY_LEVELS[1]
  if(view.data){view.data.authority=v;view.data.hasUserModified=true}
  if($('#authTip'))$('#authTip').textContent=meta.tip
  if($('#edMetaAuthText'))$('#edMetaAuthText').textContent=meta.label
  dirty=true
  if(typeof scheduleReadiness==='function')scheduleReadiness(true)
  return
 }
 if(k=='editCar'){
  const form=$('#editor')
  if(v=='全车系'&&el.checked)CAR_OPTIONS.slice(1).forEach(c=>{const box=form.querySelector(`input[name="car_${c}"]`);if(box)box.checked=false})
  else if(v!='全车系'&&el.checked){const allBox=form.querySelector('input[name="car_全车系"]');if(allBox)allBox.checked=false}
  dirty=true;return
 }
 if(k=='bulkAll'){
  $$('[data-k="bulkOne"]').forEach(box=>{const bid=+box.value;if(el.checked)bulkSelected.add(bid);else bulkSelected.delete(bid)})
  render(true);return
 }
 if(k=='bulkOne'){const bid=+v;if(el.checked)bulkSelected.add(bid);else bulkSelected.delete(bid);render(true);return}
 if(k=='treeQ'||k=='kpTreeQ')return
 if(k.endsWith('Size')){view[k]=+v;view[k.replace('Size','')]=1;render(true);return}
 if(k=='useAi'){db.cfg.useAi=el.checked;save();render(true);return}
 if(k=='tpSrc'){view.tpSrc=v;view.tpPg=1;return render(true)}
 if(k=='vehCloneSrc'){
  const src=(db.vehicles||[]).find(x=>x.name===v),form=$('#vehWizardForm')
  if(src&&form){
   const set=(n,val)=>{const inp=form.elements[n];if(inp)inp.value=val||''}
   set('bodyType',src.bodyType);set('tagline',src.tagline);set('targetUsers',src.targetUsers)
   set('redline',src.sales?.redline);set('trimsText',formatTrimsText(src.trims))
   set('highlights',src.sales?.highlights);set('optionNotes',src.sales?.optionNotes)
   set('objText',formatObjectionsText(src.sales?.objections))
   set('powerArch',src.power?.arch);set('smartAdas',src.smart?.adas)
   set('deliveryAcc',src.delivery?.accessories);set('serviceParts',src.service?.partsNote)
   let hid=form.elements['_cloneFrom']
   if(!hid){hid=document.createElement('input');hid.type='hidden';hid.name='_cloneFrom';form.append(hid)}
   hid.value=src.name
   toast('已继承「'+src.name+'」的版型与基础维度，请填写新车名与差异项')
  }
  return
 }
 if(k=='focusCar'){setFocus(el.selectedIndex-1);toast('已更新接待车型')}
 else if(k=='person'&&(isHQ()||isManager()||isRegional())){db.person=el.selectedIndex;save()}
 else if(k=='courseDoc'){const a=doc(v);$('#courseRoster').innerHTML=rosterFields(a);el.form.elements.role.value=a.scope=='tech'?'技术专员':a.scope=='support'?'客服专员':a.positions?.[0]||'全员';$('#sampleSource').innerHTML=esc(a.answer)+'<p>'+esc((a.steps||[]).join('　'))+'</p>';el.form.elements.title.value=a.title;el.form.elements.verified.checked=false;return}
 else if(k=='selfCheckStep'){const i=+v,arr=view.selfCheckDone||[];view.selfCheckDone=el.checked?[...new Set([...arr,i])]:arr.filter(x=>x!==i);return render(true)}
 else if(k=='step')toggle(task().done,+v)
 else if(k=='car'){task().model=v;save()}
 else if(k=='cmpCol'){const cols=comparisonCols();cols[+el.dataset.col]=+el.value;view.cmpCols=cols}
 else if(k=='diff')view.diff=el.checked
 else if(k=='l'||k=='r'){
  const i=el.selectedIndex,[l,r]=comparisonIds()
  if(k=='l'&&i==r)view.r=l
  if(k=='r'&&i==l)view.l=r
  view[k]=i
 }else if(k=='aiM'||k=='area'){ctx[k=='aiM'?'m':'area']=v;conversation=[]}
 else view[k]=v
 render(true)
})
document.addEventListener('keydown',e=>{
 if(modal&&$('#newKnowledgeModal')&&e.key==='Enter'&&e.target.tagName!=='TEXTAREA'&&e.target.id!=='newModalFeishu'){
  e.preventDefault();startNewKnowledgeFromModal();return
 }
 if(!modal&&view.p=='edit'&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='s'){e.preventDefault();saveDraft();return}
 if(!modal&&view.p=='edit'&&e.key=='Escape'&&$('.writing.fullscreen')){richAction('expand');return}
 if(e.target.closest('.ProseMirror')&&(e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();richAction('link');return}
 if(e.key=='Escape'){
  if(modal)closeModal()
  else if($('#preview iframe'))endPreview()
  else if(more)handle('menu','')
  else if(embedded)parent.endPreview()
 }
 if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'){e.preventDefault();if(!modal)globalSearch()}
})
startApp(()=>{ensureVehicles();accessInit();richInit();ctx.m=focusCar()?.[0]||'全部车型';if(embedded){const init=parent.startFrom(window.name);view=init.view;stack=init.stack;conversation=init.conversation;Object.assign(ctx,init.ctx);homeTab=init.homeTab}
render();if(!embedded)checkLegacy()})

let chosenIndex=-1
function hideMatches(){
 $('#matches')?.remove()
 $('#search')?.setAttribute('aria-expanded','false')
 chosenIndex=-1
}
function showMatches(el){
 if(el.closest('.modal'))return
 hideMatches()
 const q=el.value.trim()
 const found=q?scored(q).slice(0,4).map(x=>x.a):db.recent.map(doc).filter(valid).slice(0,3)
 const blocked=q?findBlockedDocs(q).slice(0,1):[]
 if(!found.length&&!blocked.length&&!q)return
 const d=document.createElement('div');d.id='matches';d.setAttribute('aria-label','搜索联想')
 d.innerHTML=`${q?btn('search','<span>搜索并提问「'+esc(q)+'」</span>'+ic('corner-down-left',16),'sparkles','match query',q):''}${blocked.map(b=>btn('search','<span>⚠️ '+esc(b.title)+'</span>'+tag(b.recalled?'已熔断':'已过期','red'),'triangle-alert','match',q)).join('')}${found.length?'<small>'+(q?'直接打开有效知识':'最近浏览')+'</small>':''}${found.map(a=>btn('doc','<span>'+esc(a.title)+'</span>'+tag(folderShort(a.folder)),types[a.type]||'book-open','match',a.id)).join('')}`
 const rect=el.form.getBoundingClientRect()
 el.setAttribute('aria-expanded','true')
 const below=innerHeight-rect.bottom-14,above=rect.top-78
 d.style.left=rect.left+'px';d.style.width=rect.width+'px'
 if(above>below&&below<200){d.style.bottom=(innerHeight-rect.top+6)+'px';d.style.maxHeight=above+'px'}
 else{d.style.top=(rect.bottom+6)+'px';d.style.maxHeight=Math.max(100,below)+'px'}
 d.addEventListener('mousedown',e=>e.preventDefault())
 d.addEventListener('click',hideMatches)
 document.body.append(d)
}
document.addEventListener('input',e=>{if(e.target.id=='search'&&!e.isComposing)showMatches(e.target)})
document.addEventListener('compositionend',e=>{if(e.target.id=='search')showMatches(e.target)})
document.addEventListener('focusin',e=>{if(e.target.id=='search')showMatches(e.target);else if(!e.target.closest('#matches'))hideMatches()})
document.addEventListener('pointerdown',e=>{if(!e.target.closest('#matches,.qbox'))hideMatches()})
document.addEventListener('keydown',e=>{
 if(!$('#matches')||e.isComposing||e.target.id!='search')return
 const items=$$('#matches button')
 if(e.key=='Escape'){e.preventDefault();e.stopImmediatePropagation();hideMatches();return}
 if(e.key=='Enter'&&chosenIndex>=0){e.preventDefault();items[chosenIndex].click();return}
 if(e.key=='Enter'||e.key=='Tab'){hideMatches();return}
 if(e.key!='ArrowDown'&&e.key!='ArrowUp')return
 e.preventDefault()
 chosenIndex=e.key=='ArrowDown'?(chosenIndex+1)%items.length:chosenIndex<1?items.length-1:chosenIndex-1
 items.forEach((b,i)=>b.classList.toggle('focus',i==chosenIndex))
 items[chosenIndex].scrollIntoView({block:'nearest'})
},true)
window.addEventListener('scroll',hideMatches,{passive:true})
window.addEventListener('resize',()=>{hideMatches();closeAllCascades()})
document.addEventListener('scroll',e=>{if(!e.target?.closest?.('.cas-pop'))closeAllCascades()},true)

let dragFolderId=null
document.addEventListener('dragstart',e=>{
 const row=e.target.closest('[data-drag-folder]')
 if(row){dragFolderId=row.dataset.dragFolder;e.dataTransfer.effectAllowed='move'}
})
document.addEventListener('dragover',e=>{
 const grp=e.target.closest('[data-drop-parent]')
 if(grp&&dragFolderId){e.preventDefault();grp.classList.add('is-drop-over')}
})
document.addEventListener('dragleave',e=>{
 const grp=e.target.closest('[data-drop-parent]')
 if(grp&&!grp.contains(e.relatedTarget))grp.classList.remove('is-drop-over')
})
document.addEventListener('drop',e=>{
 const grp=e.target.closest('[data-drop-parent]')
 $$('.cfg-grp-node.is-drop-over').forEach(x=>x.classList.remove('is-drop-over'))
 if(grp&&dragFolderId){e.preventDefault();moveChildFolder(dragFolderId,grp.dataset.dropParent);dragFolderId=null}
})
document.addEventListener('dragend',()=>{dragFolderId=null;$$('.cfg-grp-node.is-drop-over').forEach(x=>x.classList.remove('is-drop-over'))})
