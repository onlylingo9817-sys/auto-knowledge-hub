async function copyText(s){
 try{await navigator.clipboard.writeText(s);toast('已复制到剪贴板')}
 catch{let t=document.createElement('textarea');t.value=s;document.body.append(t);t.select();const ok=document.execCommand('copy');t.remove();if(ok)toast('已复制到剪贴板');else openModal('长按或选中文本复制',area('copy',s,'',6))}
}
function customer(text){openModal('对客展示',`<div class="customer"><small>小米汽车 · 接待演示，请以实际配置为准</small><p class="pre">${esc(text)}</p></div>${btn('copy','复制给客户','copy','primary full',text)}`)}
function toggle(arr,id){const i=arr.indexOf(id);if(i<0)arr.unshift(id);else arr.splice(i,1);save();return i<0}
function globalSearch(){
 if($('#search')){$('#search').focus();$('#search').select();return}
 openModal('搜索全部知识',searchForm()+`<div class="row spacing">${heroTopics.map(t=>btn('search',t,'','chip',t)).join('')}</div>`)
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
 const seed={ticket:t.id,...(orig?{}:{title:t.msg.split('\n')[0].slice(0,45),type:'常见问题',d:a?.d??0})}
 edit(orig?t.doc:null,seed)
}
function handle(act,v){
 const id=+v,t=db.tickets.find(x=>x.id==id)
 if(!guardAction(act,id,t))return toast('该内容暂不可用')
 switch(act){
 case 'go':changePage(v);return
 case 'grant':return grantCourse(id)
 case 'roleDialog':return roleDialog()
 case 'switchActor':return switchActor(v)
 case 'publicPortal':return publicPortal()
 case 'publicEdit':return publicEdit(id)
 case 'publicAudit':return cardCheck(id)
 case 'withdraw':return cardCheck(id,true)
 case 'releaseCard':case 'rejectCard':case 'unpublishCard':return cardChange(id,act)
 case 'exportPublic':return exportPublic()
 case 'menu':more=!more;document.body.classList.toggle('showmenu',more);return
 case 'collapse':collapsed=!collapsed;document.body.classList.toggle('compact',collapsed);return
 case 'back':return back()
 case 'preview':return preview(v||'phone')
 case 'endPreview':return endPreview()
 case 'find':return globalSearch()
 case 'close':return closeModal()
 case 'search':return search(v)
 case 'doc':return readDoc(id)
 case 'ask':return ask(v)
 case 'rephrase':{const input=$('#chatinput')||$('#search');input.value=v;input.focus();input.select();return}
 case 'diffModels':{const ids=v.split(',').filter(Boolean).map(m=>variants.findIndex(x=>x[0]==m));return nav('compare',{l:ids[0]??0,r:ids[1]??1})}
 case 'follow':return ask(v,true)
 case 'consult':ctx.m=doc(id).m=='通用'?'全部车型':doc(id).m;ctx.area=doc(id).area;conversation=[{q:doc(id).title,id,v:doc(id).v,mode:'answer'}];return nav('ai')
 case 'continue':ctx.m=doc(view.ans?.id)?.m||'全部车型';if(ctx.m=='通用')ctx.m='全部车型';ctx.area='全国';conversation=[view.ans];return nav('ai')
 case 'clearChat':conversation=[];render();$('#chatinput').focus();return
 case 'copy':return copyText(v)
 case 'customer':return release(doc(id))?customer(release(doc(id)).body):toast('暂无有效对外卡片')
 case 'showCompare':return customer(v)
 case 'json':return jsonView(doc(id))
 case 'helpful':toast(toggle(db.likes,id)?'已记录，感谢反馈':'已取消标记');break
 case 'fav':toast(toggle(db.fav,id)?'已加入我的收藏':'已取消收藏');break
 case 'zone':return nav('zone',{d:id})
 case 'filterD':view.d=id;break
 case 'modelDocs':return nav('lib',{m:v})
 case 'homeTab':homeTab=id;break
 case 'switchHot':hotPage=1-hotPage;break
 case 'all':return nav(homeTab==2?'recent':'lib',{sort:homeTab==1?'最多浏览':'最新发布'})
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
 ticket.order=o.id;o.ticket=ticket.id;o.events.push('已转服务工单 #'+ticket.id);save();nav('ticket');return toast('请在服务工单中跟进处理')
 }
 case 'subject':task().subject=true;task().events.push('已核对'+task().who+'资料');save();break
 case 'finish':return finishDelivery()
 case 'renewList':{
 const o=task();o.events.push('复核新版 v'+doc(102).v+'，旧版已核验 '+o.done.length+' 项');o.done=[];o.v=doc(102).v;save();break}
 case 'startCoach':closeModal();return startCoach(id)
 case 'recordCoach':{const [n,f]=v.split('-');return recordCoach(+n,f=='1')}
 case 'shareCoach':{
 const r=coaching().find(x=>x.id==id)
 r.shared=true;notify('有新的接待陪练等待点评',null,'training');closeModal();render(true);return toast('已提交，可前往培训管理查看')
 }
 case 'course':return nav('course',{id})
 case 'readCourse':{
 const c=classOf(id);c.progress[db.person]={read:true,attempts:[]};save();render(true);$('.question')?.scrollIntoView({block:'center'});return}
 case 'practice':{
 const c=classOf(id),p=student(c)
 p.exercise||={ix:1,v:c.v,who:'本人提车',note:'训练要求 · 登记的附件异常已由库管补齐，请填写复核结果，完成全部项目。',block:'随车附件缺件，暂停签收',done:[],events:['培训模拟单 · 仅供实操','登记异常 · 随车附件缺失']}
 save();return nav('check',{practice:id})
 }
 case 'buildCourse':return buildCourse(id)
 case 'renewCourse':return buildCourse(classOf(id).k,id)
 case 'asPerson':db.person=id;save();return nav('learn')
 case 'roster':return roster(id)
 case 'showSlide':{const [cid,j,show]=v.split('-');return huddle(+cid,+j,!!show)}
 case 'remind':{
 const c=classOf(id),ids=members(c).filter(i=>!student(c,i).passed)
 ids.forEach(i=>db.notices.unshift({text:'学习提醒 · '+people[i][0]+'，请完成「'+c.title+'」',person:i,course:id,page:'learn'}))
 save();toast('已生成 '+ids.length+' 条本地学习提醒');break}
 case 'trainFeedback':{
 const [cid,j]=v.split('-'),c=classOf(cid)
 return feedback(c.k,'培训错题 · '+c.title+'\n'+c.questions[j][0]+'\n建议补充更直观的场景讲解。','内容纠错')
 }

 case 'diagnose':return nav('trouble',{issue:id})
 case 'issue':view.issue=id;view.answers=[];break
 case 'answer':(view.answers||=[]).push(v);break
 case 'prevStep':view.answers.pop();break
 case 'serviceTicket':return feedback(view.p=='trouble'?issues[view.issue||0].id:'',v,'服务跟进')
 case 'doneIssue':(db.tasks.services||=[]).unshift(v);view.answers=[];save();toast('服务记录已保存');break
 case 'new':return edit(null)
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
 case 'gap':return feedback('',v,'内容缺失')
 case 'fb':return feedback(v,view.q||conversation.slice().reverse().find(x=>view.p=='ai'&&x.id==id)?.q||'')
 case 'accept':t.state='处理中';save();view.tab='处理中';toast('已受理，可回复解决或转为知识');break
 case 'resolve':return openModal('回复并解决 #'+id,`<p>${esc(t.msg)}</p>${field('处理结果 *',area('result','','填写核实结论和跟进说明'))}${btn('resolved','确认解决','check','primary',id)}`)
 case 'resolved':{
  let response=$('.modal textarea').value.trim();if(!response)return toast('请填写处理结果')
  t.state='已解决';t.response=response;
 if(t.order){const o=db.orders.find(o=>o.id==t.order);if(o&&o.ticket==t.id){o.events.push('服务已回复 · '+response+' · 等待交付复核');delete o.ticket;notify('DEL-'+o.id+' 服务已处理，请交付复核',null,'work')}}
 view.tab='已解决';notify('工单 #'+id+' 已解决',null,'ticket');closeModal();toast('已记录处理结果');break}
 case 'convert':if(!doc(t.doc))return convert(t,false)
 return openModal('转为知识',`<p>原反馈已关联《${esc(doc(t.doc).title)}》。可修订原文或针对新场景单独建文，知识缺口和内容纠错会随发布关闭，服务跟进和交付异常需单独回复解决。</p><div class="row spacing">${btn('convertOld','修订原文','pencil-line','outline',id)}${btn('convertNew','新建独立知识','plus','primary',id)}</div>`)
 case 'convertOld':return convert(t,true)
 case 'convertNew':return convert(t,false)
 case 'readAll':db.notices.filter(noticeVisible).forEach(n=>n.read=true);save();break
 case 'notice':{const n=db.notices[id];n.read=true;save();if(n.course){db.person=n.person;save();return nav('course',{id:n.course})}if(valid(doc(n.id)))return readDoc(n.id);return nav(n.page||'manage')}
 case 'anchor':return $('#s'+id).scrollIntoView({behavior:'smooth'})
 case 'print':return window.print()
 case 'reset':return openModal('恢复演示数据',`<p>将清空本地新增内容、工单和演示进度，恢复初始示例。此操作无法撤销。</p><div class="row spacing">${btn('confirmReset','确认恢复','rotate-ccw','danger')}${btn('close','取消','','outline')}</div>`)
 case 'confirmReset':db=initial();accessInit();richInit();save();conversation=[];homeTab=hotPage=0;ctx.m='全部车型';ctx.area='全国';changePage('home');return toast('已恢复初始数据')
 default:return
 }
 render(true)
}
document.addEventListener('click',event=>{
 const b=event.target.closest('[data-a]')
 if(b)handle(b.dataset.a,b.dataset.v||'')
})
document.addEventListener('submit',e=>{
 e.preventDefault()
 const f=e.target.dataset.f,x=Object.fromEntries(new FormData(e.target))
 if(f=='grant')return saveGrant(x)
 if(f=='card')return submitCard(x)
 if(f=='coach')return submitCoach(x)
 if(f=='coachReply')return coachReply(x)
 if(f=='newOrder')return newOrder(x)
 if(f=='block')return saveBlock(x)
 if(f=='makeCourse')return makeCourse(x)
 if(f=='quiz')return quiz(x)
 if(f=='search')search(x.q)
 if(f=='ask')ask(x.q,true)
 if(f=='words'){view.words=x.q;render()}
 if(f=='editor')preflight()
 if(f=='feedback'){
 const t=submitTicket(x.kind,x.msg,x.id)
 if(!t)return
 closeModal();nav('ticket');toast('工单 #'+t.id+' 已提交')
 }
})
document.addEventListener('input',e=>{
 if(e.target.closest('#editor'))dirty=true
 if(e.target.id=='handoff'){task().note=e.target.value.trim();save()}
})
document.addEventListener('change',e=>{
 const el=e.target,k=el.dataset.k,v=el.value
 if(!k)return
 if(k=='scope'){refreshList();$('#scopeTip').textContent=scopeTip(v);return}
 if(k=='focusCar'){setFocus(el.selectedIndex-1);toast('已更新接待车型')}
 else if(k=='person'&&isHQ()){db.person=el.selectedIndex;save()}
 else if(k=='courseDoc'){const a=doc(v);$('#courseRoster').innerHTML=rosterFields(a);el.form.elements.role.value=a.scope=='tech'?'技术':a.scope=='support'?'客服':'全员';$('#sampleSource').innerHTML=esc(a.answer)+'<p>'+esc(a.steps.join('　'))+'</p>';el.form.elements.title.value=a.title;el.form.elements.verified.checked=false;return}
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
startApp(()=>{accessInit();richInit();ctx.m=focusCar()?.[0]||'全部车型';if(embedded){const init=parent.startFrom();view=init.view;stack=init.stack;conversation=init.conversation;Object.assign(ctx,init.ctx);homeTab=init.homeTab}
render()})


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
 if(!found.length&&!q)return
 const d=document.createElement('div');d.id='matches';d.setAttribute('aria-label','搜索联想')
 d.innerHTML=`${q?btn('search','<span>搜索并提问「'+esc(q)+'」</span>'+ic('corner-down-left',16),'sparkles','match query',q):''}${found.length?'<small>'+(q?'直接打开知识':'最近浏览')+'</small>':''}${found.map(a=>btn('doc','<span>'+esc(a.title)+'</span>'+tag(depts[a.d]),types[a.type],'match',a.id)).join('')}`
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
