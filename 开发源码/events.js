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
 else if(p=='check')currentOrder()?.state=='待接单'?nav('work'):nav('check',{order:db.oid})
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
 case 'newOrder':return orderForm(id)
 case 'openOrder':{
  const o=db.orders.find(x=>x.id==id)
  if(o.state=='待接单'){o.events.push('交付已接单');o.state='交付中'}
  db.oid=id;setFocus(o.ix);return nav('check',{order:id})
 }
 case 'trace':return openModal('流转记录 · DEL-'+id,db.orders.find(o=>o.id==id).events.map(e=>`<p class="logitem">${esc(e)}</p>`).join(''))
 case 'handoff':return blockForm(false)
 case 'resolveTask':return blockForm(true)
 case 'escalate':{
  const o=task(),ticket=submitTicket('交付异常','DEL-'+o.id+' · '+allCars[o.ix]+'\n'+o.block,102)
  ticket.order=o.id;o.ticket=ticket.id;o.events.push('已转服务工单 #'+ticket.id);save();nav('ticket',{sub:'blind'});return toast('请在待维护工作台跟进处理')
 }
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
 case 'addCoachLogModal':return addCoachLogModal()
 case 'diagnose':return nav('trouble',{issue:id})
 case 'issue':view.issue=id;view.answers=[];break
 case 'answer':(view.answers||=[]).push(v);break
 case 'prevStep':view.answers.pop();break
 case 'serviceTicket':return feedback(view.p=='trouble'?issues[view.issue||0].id:'',v,'服务跟进')
 case 'doneIssue':(db.tasks.services||=[]).unshift(v);view.answers=[];save();toast('服务记录已保存');break

 /* 创作台 & 审核流增强（v3 极简三栏平铺 + 多源混排 + 动态 KP + 统一预览） */
 case 'pickTemplate':return openTemplatePicker()
 case 'createWithSource':{
  closeModal()
  const t=TEMPLATES.manual
  edit(null,{tpl:t.id,granularity:t.granularity,type:t.type,reviewCycle:t.reviewCycle,blocks:[freshPage('<p></p>','正文内容')]})
  if(v==='file')return openIngest('file','source')
  return addSourceCard(v)
 }
 case 'toggleEdOutline':{
  view.data=getDraft();view.edOutlineOpen=view.edOutlineOpen===false;break
 }
 case 'toggleEdMore':{
  view.data=getDraft();view.moreMenu=!view.moreMenu;break
 }
 case 'openUnifiedPreview':return openUnifiedPreview('read')
 case 'pvTab':{pvState.tab=v;return renderUnifiedPreviewModal()}
 case 'pvProofIdx':{pvState.proofIdx=+v;return renderUnifiedPreviewModal()}
 case 'runPvProbe':return runUnifiedProbe()
 case 'probeAddSimQ':{
  const cur=view.data||getDraft()
  cur.similarQs=[...new Set([...(cur.similarQs||[]),v])]
  cur.tags=cur.similarQs.join(' ')
  view.data=cur;dirty=true
  pvState.probeRes=`<div class="probe-hit"><b>✓ 已将「${esc(v)}」添加至搜索相似问</b><p style="margin:4px 0 0;font-size:12.5px">再次搜索该口语问法即可直接命中本知识。</p></div>`
  renderUnifiedPreviewModal();toast('已添加到搜索相似问');return
 }
 case 'addSourceCard':return addSourceCard(v)
 case 'loadSourceSample':return loadSourceSample(v)
 case 'sourceToggle':{
  const cur=getDraft()
  const s=(cur.sources||[]).find(x=>x.id===v)
  if(s)s.expanded=!s.expanded
  view.data=cur;break
 }
 case 'sourceRemove':{
  const cur=getDraft()
  cur.sources=(cur.sources||[]).filter(x=>x.id!==v)
  view.data=cur;dirty=true;toast('已移除关联素材');break
 }
 case 'sourceSyncFeishu':return syncFeishuSource(v)
 case 'sourceUnlinkFeishu':return unlinkFeishuToBody(v)
 case 'sourceHtmlSub':{
  const [sid,sub]=v.split(':')
  const cur=getDraft()
  const s=(cur.sources||[]).find(x=>x.id===sid)
  if(s)s.sub=sub
  view.data=cur;break
 }
 case 'sourceHtmlApply':{
  const cur=getDraft()
  const s=(cur.sources||[]).find(x=>x.id===v)
  if(s){s.htmlRaw=$(`[data-src-html="${v}"]`)?.value||s.htmlRaw||'';s.sub='preview'}
  view.data=cur;dirty=true;toast('HTML 沙箱预览与检索文本已更新');break
 }
 case 'sourceProof':{
  const [sid,pi]=v.split(':')
  const s=(view.data?.sources||[]).find(x=>x.id===sid)
  const it=s?.items?.[+pi]
  if(it?.proof)return openModal('核对原页 · '+it.label,`<div class="proof"><img alt="原页图像" src="${esc(it.proof)}"><div class="rtext">${sanitizeBody(it.html||'')}</div></div>`,true)
  return
 }
 case 'toggleRedlineBox':{view.data=getDraft();view.showRedline=!view.showRedline;break}
 case 'toggleSayBox':{view.data=getDraft();view.showSay=!view.showSay;break}
 case 'addCityTip':{
  const city=$('#newTipCity')?.value,tip=($('#newTipText')?.value||'').trim()
  if(!tip)return toast('请先输入该城市的差异贴士说明')
  const cur=getDraft()
  cur.regionNotes={...(cur.regionNotes||{}),[city]:tip}
  view.data=cur;dirty=true;toast('已添加「'+city+'」城市贴士');break
 }
 case 'delCityTip':{
  const cur=getDraft()
  if(cur.regionNotes)delete cur.regionNotes[v]
  view.data=cur;dirty=true;break
 }
 case 'fixKpRemoveConflict':return fixKpRemoveConflict()
 case 'fixKpRestorePos':return fixKpRestorePos()
 case 'aiAutofillAll':return aiAutofillAll()
 case 'createWithTpl':{const t=TEMPLATES[v]||TEMPLATES.manual;closeModal();return edit(null,{tpl:t.id,granularity:t.granularity,type:t.type,reviewCycle:t.reviewCycle,blocks:buildTemplateBlocks({tpl:t.id})})}
 case 'applyTplSkeleton':{
  const cur=getDraft()
  view.moreMenu=false
  if(pages.some(pageContent)&&!confirm('将当前正文替换为「'+tplOf(cur).name+'」标准分节骨架？（建议先保存草稿）'))return
  cur.blocks=buildTemplateBlocks(cur);view.data=cur;dirty=true;render(true);toast('已套用「'+tplOf(cur).name+'」标准正文分节骨架');return
 }
 case 'addSimilarQ':{
  const inp=$('#newSimQ'),val=(inp?.value||'').trim()
  if(!val)return toast('请输入一条相似问法')
  const cur=getDraft();cur.similarQs=[...(cur.similarQs||[]),val];cur.tags=cur.similarQs.join(' ');view.data=cur;dirty=true;break
 }
 case 'delSimilarQ':{
  const cur=getDraft();cur.similarQs=(cur.similarQs||[]).filter((_,i)=>i!=id);cur.tags=cur.similarQs.join(' ');view.data=cur;dirty=true;break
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
  view.data=cur;dirty=true;toast('已基于正文智能推荐 '+gen.length+' 条高频相似问');break
 }
 case 'switchTpl':{const t=TEMPLATES[v]||TEMPLATES.manual;view.data=getDraft();view.data.tpl=t.id;view.data.granularity=t.granularity;view.data.type=t.type;view.data.reviewCycle=t.reviewCycle;dirty=true;break}
 case 'confirmFresh':{const a=doc(id);if(a&&canEdit(a)){a.nextReviewAt=calcNextReview(today(),a.reviewCycle||90);securityEvent('复核确认仍有效 · 顺延至 '+a.nextReviewAt,a);toast('已确认内容有效，下次复核日顺延至 '+a.nextReviewAt)};break}
 case 'new':return openTemplatePicker()
 case 'newQa':return edit(null,{tpl:'qa',granularity:'qa',type:'高频 QA',folder:'prod-su7'})
 case 'newQaForKp':{const kp=db.kps.find(k=>k.id==v);return edit(null,{tpl:'qa',granularity:'qa',type:'高频 QA',kps:[v],positions:kp?.positions||['零售顾问'],cars:kp?.cars||['全车系']})}
 case 'switchGran':{view.data=getDraft();view.data.granularity=v;if(v=='qa'&&view.data.type=='产品手册')view.data.type='高频 QA';dirty=true;break}
 case 'focusField':{const el=$(`#editor [name="${v}"]`)||$('#editor');el.scrollIntoView({behavior:'smooth',block:'center'});el.focus?.();return}
 case 'maskPii':return maskPiiInForm()
 case 'extractAi':return extractSummaryFromPublic()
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
  if(t.order){const o=db.orders.find(o=>o.id==t.order);if(o&&o.ticket==t.id){o.events.push('服务已回复 · '+response+' · 等待交付复核');delete o.ticket;notify('DEL-'+o.id+' 服务已处理，请交付复核',null,'work')}}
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
 case 'topicToQa':{const tp=db.topicsPool.find(x=>x.id==v);tp.flow='已采纳';save();return edit(null,{granularity:'qa',type:'高频 QA',title:tp.title,kps:[tp.kp],positions:tp.positions,note:'源自课题 '+tp.id})}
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
 case 'delCustomFolder':{db.customFolders=(db.customFolders||[]).filter(f=>f.id!=v);save();toast('已删除自定义目录');break}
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
 case 'pfResetMod':if(pfDraft){pfDraft.modDirty=false;pfDraft.modules=defaultModulesForType(pfDraft.type,pfDraft.sub);pfDraft.openTile=null;toast('已恢复该类型推荐模块')};break
 case 'pfAddMod':if(pfDraft){pfDraft.modules.push({...defaultModulesForType(pfDraft.type,pfDraft.sub)[0],name:'学习模块 '+(pfDraft.modules.length+1)});pfDraft.modDirty=true};break
 case 'pfDelMod':if(pfDraft&&pfDraft.modules.length>1){pfDraft.modules.splice(+v,1);pfDraft.openTile=null;pfDraft.modDirty=true};break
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
 case 'approveEnroll':{
  const pos=v.lastIndexOf('-')
  return enrollmentChange(v.slice(0,pos),v.slice(pos+1))
 }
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
 case 'confirmReset':db=initial();prepareAssets();accessInit();richInit();save();conversation=[];homeTab=hotPage=0;ctx.m='全部车型';ctx.area='全国';changePage('home');return toast('已恢复初始演示数据')
 default:return
 }
 render(true)
}

document.addEventListener('click',event=>{
 const casRm=event.target.closest('[data-cas-rm]')
 if(casRm){
  event.stopPropagation()
  const [cid,val]=casRm.dataset.casRm.split(':')
  const pop=$('#cas_'+cid)
  const box=pop?.querySelector(`input[data-cas-item][value="${CSS.escape(val)}"]`)
  if(box){box.checked=false;box.dispatchEvent(new Event('change',{bubbles:true}))}
  return
 }
 const casTg=event.target.closest('[data-cas-toggle]')
 if(casTg){
  const cid=casTg.dataset.casToggle,pop=$('#cas_'+cid)
  $$('.cas-pop').forEach(p=>{if(p!==pop)p.hidden=true})
  if(pop){pop.hidden=!pop.hidden;if(!pop.hidden)pop.querySelector('input[type=text]')?.focus()}
  return
 }
 if(!event.target.closest('.cas-wrap'))$$('.cas-pop').forEach(p=>p.hidden=true)
 if(view.moreMenu&&!event.target.closest('.ed3-more-pop,[data-a="toggleEdMore"]')){view.moreMenu=false;$('.ed3-more-pop')?.remove()}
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
 if(f=='grant')return saveGrant(x)
 if(f=='card')return submitCard(x)
 if(f=='recallDoc')return confirmRecall(x)
 if(f=='addCityNote')return saveCityNote(x)
 if(f=='addFolder')return saveNewFolder(x)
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
  db.evalDims=evalDimsOf().map(d=>({...d,weight:Math.max(0,+x['wt_'+d.dk]||d.weight),target:Math.max(0,Math.min(100,+x['tg_'+d.dk]||d.target))}))
  save();render(true);return toast('能力评价维度配置已保存')
 }
 if(f=='saveCfg'){if(!isHQ()||!Number.isInteger(+x.diagCount)||+x.diagCount<1||+x.passScore<1||+x.passScore>100)return toast('请填写正整数题量及 1 至 100 分的达标线');db.cfg.passScore=+x.passScore||80;db.cfg.expWarn=+x.expWarn||14;db.cfg.diagCount=+x.diagCount||5;if(x.limit)db.cfg.limit=+x.limit||10;save();render(true);return toast('配置已保存')}
 if(f=='createSignoff')return createSignoff(x,e.target)
 if(f=='addTopic')return addTopic(x)
 if(f=='addKp')return addKp(x)
 if(f=='saveKpDocs')return saveKpDocs(x,e.target)
 if(f=='saveKpCourses')return saveKpCourses(x,e.target)
 if(f=='saveDocKps')return saveDocKps(x,e.target)
 if(f=='addDiagQ')return addDiagQ(x)
 if(f=='addProject')return addProject(x,e.target)
 if(f=='closeProject')return closeProject(x)
 if(f=='submitDiag')return submitDiag(x)
 if(f=='addCoachLog')return saveCoachLog(x)
 if(f=='coach')return submitCoach(x)
 if(f=='coachReply')return coachReply(x)
 if(f=='newOrder')return newOrder(x)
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
 if(e.target.dataset.casQ){
  const cid=e.target.dataset.casQ,q=norm(e.target.value),pop=$('#cas_'+cid)
  pop?.querySelectorAll('.cas-grp').forEach(g=>{
   let any=false
   g.querySelectorAll('.cas-item').forEach(it=>{const hit=!q||norm(it.dataset.casLabel||'').includes(q);it.hidden=!hit;if(hit)any=true})
   g.hidden=!any
  })
  return
 }
 if(pfDraft&&e.target.dataset.pf&&['INPUT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='checkbox'&&e.target.type!=='radio'){
  pfDraft[e.target.dataset.pf]=e.target.value;return
 }
 if(pfDraft&&e.target.dataset.pfModname!=null){pfDraft.modules[+e.target.dataset.pfModname].name=e.target.value;pfDraft.modDirty=true;return}
 if(pfDraft&&e.target.dataset.pfNode&&['INPUT','TEXTAREA'].includes(e.target.tagName)&&e.target.type!=='checkbox'){
  const [mi,ni,prop]=e.target.dataset.pfNode.split(':');pfDraft.modules[+mi].nodes[+ni][prop]=e.target.value;pfDraft.modDirty=true;return
 }
 if(e.target.id=='lkSearch'&&linkerState){
  const pos=e.target.selectionStart
  linkerState.q=e.target.value;linkerState.pg=1;renderLinkerModal()
  const inp=$('#lkSearch');if(inp){inp.focus();inp.setSelectionRange(pos,pos)}
  return
 }
 if(e.target.closest('#editor'))dirty=true
 if(e.target.id=='handoff'){task().note=e.target.value.trim();save()}
 if(e.target.dataset.k=='treeQ'||e.target.dataset.k=='kpTreeQ'){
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
  gBox.checked=all.length>0&&all.every(x=>x.checked)
 })
 const pillsEl=wrap.querySelector('.cas-pills'),caretEl=wrap.querySelector('.cas-caret')
 if(pillsEl)pillsEl.innerHTML=checked.length?checked.map(x=>`<span class="cas-pill">${esc(x.closest('label')?.querySelector('span')?.textContent||x.value)}<button type="button" data-cas-rm="${esc(cid)}:${esc(x.value)}" title="移除">×</button></span>`).join(''):'<span class="muted">请选择…</span>'
 if(caretEl)caretEl.innerHTML=(checked.length?`<em>${checked.length}</em>`:'')+ic('chevron-down',15)
}
document.addEventListener('change',e=>{
 const el=e.target,k=el.dataset.k,v=el.value
 if(el.id==='pvActor'){pvState.actor=v;return renderUnifiedPreviewModal()}
 if(el.id==='pvShowHidden'){pvState.showHidden=el.checked;return renderUnifiedPreviewModal()}
 if(el.id==='pvProbeActor'){pvState.probeActor=v;pvState.probeQ=$('#pvProbeQ')?.value||'';return runUnifiedProbe()}
 if(el.dataset.srcAi){
  const cur=getDraft(),s=(cur.sources||[]).find(x=>x.id===el.dataset.srcAi)
  if(s)s.aiEnabled=el.checked
  view.data=cur;dirty=true;updateEditorAiWidgets();return
 }
 if(el.dataset.srcPerm){
  const cur=getDraft(),s=(cur.sources||[]).find(x=>x.id===el.dataset.srcPerm)
  if(s)s.access=v
  view.data=cur;dirty=true;render(true);return
 }
 if(el.dataset.srcItemPerm){
  const [sid,pi]=el.dataset.srcItemPerm.split(':')
  const cur=getDraft(),s=(cur.sources||[]).find(x=>x.id===sid)
  if(s?.items?.[+pi])s.items[+pi].access=v
  view.data=cur;dirty=true;render(true);return
 }
 if(el.dataset.casAll){
  const [cid,gid]=el.dataset.casAll.split(':'),pop=$('#cas_'+cid)
  pop?.querySelectorAll(`input[data-cas-item="${cid}:${gid}"]`).forEach(box=>{box.checked=el.checked})
  refreshCascadeTrigger(cid)
  if(cid=='pfPos'&&pfDraft){pfDraft.positions=[...pop.querySelectorAll('input[data-cas-item]:checked')].map(x=>x.value);render(true)}
  if(cid=='edCars'||cid=='edPos'){dirty=true;if(cid=='edPos')refreshKpDynamicBox()}
  return
 }
 if(el.dataset.casItem){
  const [cid]=el.dataset.casItem.split(':'),pop=$('#cas_'+cid)
  if(cid=='edCars'){
   if(v=='全车系'&&el.checked)pop.querySelectorAll('input[data-cas-item]').forEach(b=>{if(b.value!='全车系')b.checked=false})
   else if(v!='全车系'&&el.checked){const allB=pop.querySelector('input[data-cas-item][value="全车系"]');if(allB)allB.checked=false}
  }
  refreshCascadeTrigger(cid)
  if(cid=='pfPos'&&pfDraft){pfDraft.positions=[...pop.querySelectorAll('input[data-cas-item]:checked')].map(x=>x.value);render(true)}
  if(cid=='edCars'||cid=='edPos'){dirty=true;if(cid=='edPos')refreshKpDynamicBox()}
  return
 }
 if(pfDraft){
  if(el.dataset.pfTopic){const tp=(db.topicsPool||[]).find(x=>x.id==v);pfDraft.topicId=v;if(tp){pfDraft.name=tp.title;pfDraft.kps=[tp.kp];pfDraft.positions=[...tp.positions];pfDraft.goalMain=tp.metric.split(/\s+/)[0]||pfDraft.goalMain};render(true);return}
  if(el.dataset.pf){pfDraft[el.dataset.pf]=el.type==='checkbox'?el.checked:el.dataset.pf=='finishType'?+v:v;if(el.tagName==='SELECT'||el.type==='checkbox'||el.type==='radio'||el.type==='date')render(true);return}
  if(el.dataset.pfReg){const r=el.dataset.pfReg;pfDraft.regions=el.checked?[...new Set([...pfDraft.regions,r])]:pfDraft.regions.filter(x=>x!=r);render(true);return}
  if(el.dataset.pfAux){const a=el.dataset.pfAux;pfDraft.goalAux=el.checked?[...new Set([...pfDraft.goalAux,a])]:pfDraft.goalAux.filter(x=>x!=a);render(true);return}
  if(el.dataset.pfKp){const kid=el.dataset.pfKp;pfDraft.kps=el.checked?[...new Set([...pfDraft.kps,kid])]:pfDraft.kps.filter(x=>x!=kid);render(true);return}
  if(el.dataset.pfGray!=null){pfDraft.grayOn=el.dataset.pfGray=='1';render(true);return}
  if(el.dataset.pfNode){const [mi,ni,prop]=el.dataset.pfNode.split(':');pfDraft.modules[+mi].nodes[+ni][prop]=el.type==='checkbox'?el.checked:v;pfDraft.modDirty=true;if(el.tagName==='SELECT'||el.type==='checkbox')render(true);return}
 }
 if(linkerState){
  if(el.dataset.lkToggle){const id=el.dataset.lkToggle;if(el.checked)linkerState.selected.add(id);else linkerState.selected.delete(id);renderLinkerModal();return}
  if(el.id=='lkFilter'){linkerState.filter=v;linkerState.pg=1;renderLinkerModal();return}
  if(el.id=='lkUnbound'){linkerState.onlyUnbound=el.checked;linkerState.pg=1;renderLinkerModal();return}
 }
 if(!k)return
 if(k=='signSource')return changeSignSource(el)
 if(k=='aclTier'){
  const parsed=parseAclValue(v)
  const f=$('#editor')
  if(f){
   const sc=f.querySelector('input[name="scope"]'),io=f.querySelector('input[name="internalOnly"]')
   if(sc)sc.value=parsed.scope
   if(io)io.value=parsed.internalOnly?'1':''
  }
  if($('#scopeTip'))$('#scopeTip').textContent=aclTip(v)
  $('#sayZone')?.classList.toggle('is-hidden',v!=='staff_pub')
  dirty=true;refreshList();return
 }
 if(k=='scope'){refreshList();if($('#scopeTip'))$('#scopeTip').textContent=scopeTip(v);return}
 if(k=='switchTplSelect'){
  const t=TEMPLATES[v]||TEMPLATES.manual
  const cur=getDraft();cur.tpl=t.id;cur.granularity=t.granularity;cur.type=t.type;cur.reviewCycle=t.reviewCycle
  view.data=cur;dirty=true;render(true);toast('已切换模板为「'+t.badge+'」，可在右上「···」套用标准骨架');return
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
 if(k=='focusCar'){setFocus(el.selectedIndex-1);toast('已更新接待车型')}
 else if(k=='person'&&(isHQ()||isManager())){db.person=el.selectedIndex;save()}
 else if(k=='courseDoc'){const a=doc(v);$('#courseRoster').innerHTML=rosterFields(a);el.form.elements.role.value=a.scope=='tech'?'技术专员':a.scope=='support'?'客服专员':a.positions?.[0]||'全员';$('#sampleSource').innerHTML=esc(a.answer)+'<p>'+esc((a.steps||[]).join('　'))+'</p>';el.form.elements.title.value=a.title;el.form.elements.verified.checked=false;return}
 else if(k=='step')toggle(task().done,+v)
 else if(k=='car'){task().model=v;save()}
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
startApp(()=>{accessInit();richInit();ctx.m=focusCar()?.[0]||'全部车型';if(embedded){const init=parent.startFrom(window.name);view=init.view;stack=init.stack;conversation=init.conversation;Object.assign(ctx,init.ctx);homeTab=init.homeTab}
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
window.addEventListener('resize',hideMatches)
