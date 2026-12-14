const ic=(n,z=18,cls='')=>`<svg class="ico ${cls}" width="${z}" height="${z}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[n]||''}</svg>`
const aiIcon=(n=23)=>`<svg width="${n}" height="${n}" viewBox="0 0 28 28" fill="currentColor" aria-hidden="true"><path d="M12 3Q13 3 13.5 6Q15 13 22 14Q25 15 22 16Q15 17 13.5 24Q12 28 11 24Q10 17 3 16Q-1 15 3 14Q10 12 11 6Q11 3 12 3Z"/><path d="M22 0Q23 6 28 6Q23 7 22 12Q21 7 16 6Q21 5 22 0Z"/></svg>`
const btn=(action,label,ico='',cls='',data='',title='')=>`<button type="button" data-a="${action}" data-v="${esc(data)}" class="${cls}" ${title?'title="'+esc(title)+'" aria-label="'+esc(title)+'"':''}>${ico?ic(ico):''}${label}</button>`
const mini=(act,ico,label,id='',cls='')=>btn(act,'',ico,'mini '+cls,id,label)
const go=(p,label=names[p],icon='',cls='')=>btn('go',label,icon,cls,p)
const tag=(s,c='gray')=>`<span class="tag ${c}">${esc(s)}</span>`
const opts=(list,v)=>list.map(k=>`<option ${k==v?'selected':''}>${esc(k)}</option>`).join('')
const pick=(name,list,value,label=name)=>`<select aria-label="${label}" data-k="${name}">${opts(list,value)}</select>`
const empty=(title,sub='',action='')=>`<div class="empty">${ic('inbox',35)}<b>${title}</b><span>${sub}</span>${action}</div>`
const row=(...things)=>`<div class="row">${things.join('')}</div>`
const section=(title,content,more='',cls='')=>`<section class="panel ${cls}"><div class="sectionhead"><h3>${title}</h3>${more}</div>${content}</section>`
const pageHead=(t,sub,cta='')=>`<div class="pagehead"><div><h1>${t}</h1><div class="muted">${sub}</div></div>${cta}</div>`
const brand=`<div class="brand"><svg viewBox="0 0 36 36" width="33" height="33" aria-hidden="true"><rect x="0" y="0" width="36" height="36" rx="10.5" fill="#ff6600"/><path fill="white" d="M6.8 11.5h10q5.7 0 5.7 5.7v7.4h-3.6V17q0-2.2-2.5-2.2h-6v9.8H6.8zm6.1 5.8h3.5v7.3h-3.5zM25 11.5h3.7v13.1H25z"/></svg><b>小米汽车知识库</b></div>`
function side(){
 let active=({zone:'lib',search:'lib',detail:'lib',compare:'models',edit:'manage'})[view.p]||view.p
 return `<aside>${brand}<div class="side-scroll">${groups.map((g,i)=>`<div class="navgroup"><small>${['工作空间','总部运营'][i]}</small>${g.filter(([p])=>maySeePage(p)).map(([p,icon])=>{const n=p=='learn'?pendingCourses().length:p=='review'?db.review.filter(a=>canDraft(a)&&a.status=='待审核').length:0;return btn('go',`<span>${names[p]}</span>${n?'<em>'+n+'</em>':''}`,icon,active==p?'active':'',p,names[p])}).join('')}</div>`).join('')}</div><div class="side-bottom">${isHQ()?btn('go','<span>方案说明</span>','book-open-text',view.p=='plan'?'active':'','plan','方案说明'):''}${btn('go','<span>演示指南</span>','circle-question-mark',view.p=='guide'?'active':'','guide','演示指南')}</div><div class="profile" data-a="roleDialog" title="切换演示身份"><span class="avatar">${roles[whoAmI()][0][0]}</span><div><b>${roles[whoAmI()][0]}</b><small>切换演示身份</small></div>${ic('chevrons-up-down',15)}</div></aside>`
}
function header(){
 const p=view.p,bar=stack.length?mini('back','arrow-left','返回上一页'):''
 return `<header><div class="row navtitle">${mini('collapse','panel-left','展开或收起导航','','desktop')}${mini('menu','menu','打开导航','','mobile')}<i class="vline"></i>${bar}<strong>${p=='zone'?depts[view.d]+'专区':p=='edit'&&!view.id?'新建知识':names[p]}</strong></div><div class="actions">${btn('go','<span>'+roles[whoAmI()][0]+'</span>','shield-check','scopeBtn','access','可见范围与演示身份')}${p=='home'?'<div class="vehicle">'+ic('car-front',17)+contextPicker()+'</div>':''}${p!='home'?mini('find','search','全局搜索') :''}${embedded?'':btn('preview','<span>多端预览</span>','monitor-smartphone','soft preview-btn')}${mini('go','bell','消息中心','inbox',db.notices.some(n=>!n.read&&noticeVisible(n))?'unread':'')}<i class="vline"></i>${isOwner()?btn('new','<span>新建知识</span>','plus','primary new','','新建知识'):btn('publicPortal','对外预览','eye','light slim')}</div></header>`
}
function footnav(){return `<nav class="footnav">${[['home','house','工作台'],['lib','library-big','知识'],['ai','sparkles','AI 问答'],['fav','star','收藏'],['more','menu','更多']].map(([p,i,n])=>btn(p=='more'?'menu':'go',n,i,view.p==p?'current':'',p)).join('')}</nav>`}
const renderers={home,access:accessPage,coach:coachingPage,work,learn:learning,training,course:coursePage,lib:library,fav:library,recent:library,zone:library,search:library,detail:article,ai:chat,models:catalog,compare,check:checklist,trouble,manage:desk,review:desk,edit:editor,ticket:tickets,stats:statsPage,plan:planPage,inbox,guide}
function render(keep=false){
 if(typeof rt!=='undefined'&&rt){rt.destroy();rt=null}
 if($("#matches"))hideMatches()
 if(!maySeePage(view.p))view={p:'access'}
 const y=scrollY
 document.body.className=(collapsed?'compact ':'')+(more?'showmenu ':'')+(embedded?'embedded':'')
 $('#app').innerHTML=side()+`<div class="shade navshade" data-a="menu"></div><div class="stage">${header()}<main>${renderers[view.p]()}</main></div>`+footnav()
 document.title=(view.p=='home'?'工作台':names[view.p])+' · 小米汽车知识库 · 概念演示'
 if(view.p=='edit')richMount()
 if(view.p=='plan')$$('.prose h2').forEach((x,i)=>x.id='s'+i)
 window.scrollTo(0,keep?y:(view.y||0))
 if(view.p=='ai'&&!keep)toEnd()
}
function allowLeave(){return !dirty||confirm('尚有未保存的编辑，确认离开？')}
function nav(p,extra={},replace=false){
 if(!allowLeave())return
 $('#toast').classList.remove('on');if(!replace&&view.p!='edit'){stack.push({...view,y:scrollY});if(stack.length>30)stack.shift()}
 view={p,...extra};more=false;dirty=false;closeModal();render()
}
function back(){
 if(!allowLeave())return
 view=stack.pop()||{p:'home'};dirty=false;more=false;closeModal();render()
}
function toast(msg){clearTimeout(toastTimer);$('#toast').textContent=msg;$('#toast').classList.add('on');toastTimer=setTimeout(()=>$('#toast').classList.remove('on'),2600)}
function openModal(title,content,wide=false){
 modal={title};$('#overlay').innerHTML=`<div class="shade" data-a="close"></div><div class="modal ${wide?'wide':''}" role="dialog" aria-modal="true" aria-label="${esc(title)}"><div class="sectionhead"><h3>${esc(title)}</h3>${mini('close','x','关闭')}</div>${content}</div>`
 document.body.style.overflow='hidden';if(!wide)$('.modal input:not([type=hidden]),.modal textarea')?.focus({preventScroll:true})
}
function closeModal(){if($('#ingest')){incoming=[];sessionNo++}modal=null;$('#overlay').innerHTML='';if(!$('#preview').innerHTML)document.body.style.overflow=''}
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
 return `<form data-f="search" class="qbox ${hero?'heroform':''}">${hero?aiIcon(25):ic('search',20)}<input id="search" autocomplete="off" aria-controls="matches" aria-expanded="false" name="q" value="${esc(s)}" placeholder="搜索知识，或直接向 AI 提问…" aria-label="搜索知识或提问"><kbd>⌘ K</kbd><button class="primary" title="搜索并提问" aria-label="搜索并提问">${ic('arrow-right',22)}</button></form>`
}
function home(){
 const tools=[['compare','git-compare-arrows'],['check','clipboard-check'],['trouble','wrench'],['learn','award']]
 return `<section class="hero"><div class="herotext"><h1><span class="largehello">你好，今天想了解什么？</span><span class="tinyhello">你好，<br>想了解什么？</span></h1>${searchForm('',true)}<div class="hot"><span>热门搜索</span>${heroTopics.map(t=>btn('search',t,'','',t)).join('')}</div></div></section>
 <div class="zones">${depts.map((n,i)=>`<button class="zone z${i}" data-a="zone" data-v="${i}"><div><b>${n}专区 ${ic('chevron-right',17)}</b><span>${zones[i]}</span></div>${art(i)}</button>`).join('')}</div>
 <div class="homegrid"><section class="panel feed"><div class="sectionhead"><div class="tabs">${['最新发布','热门知识','最近浏览'].map((t,i)=>btn('homeTab',t,'',i===homeTab?'chosen':'',i)).join('')}</div>${btn('all','查看全部'+ic('chevron-right',15),'','link subtle')}</div>${listDocs([live(),[...live()].sort((a,b)=>b.hits-a.hits),db.recent.map(doc).filter(valid)][homeTab].slice(0,6))}</section>
 <div class="column">${section('快捷工具',`<div class="tools">${tools.map(([p,icon],i)=>`<button data-a="${p=='fb'?'fb':'go'}" data-v="${p=='fb'?'':p}"><i class="tile ${['blue','teal','orange','purple'][i]}">${ic(icon,22)}</i>${names[p]||'提交反馈'}</button>`).join('')}</div>`,'','quick')}
 ${learningWidget()}${section('热门提问 '+ic('flame',18,'fire'),popular.slice(hotPage*5,hotPage*5+5).map((s,i)=>`<button class="rank" data-a="ask" data-v="${s}"><em>0${i+1}</em><span>${s}</span>${ic('chevron-right',15)}</button>`).join(''),btn('switchHot','换一批','refresh-cw','link subtle'),'trending')}</div></div>`
}
function listDocs(items){
 return items.length?items.map(a=>`<div class="docrow"><button class="doc" data-a="doc" data-v="${a.id}"><i class="tile ${palette[Object.keys(types).indexOf(a.type)]}">${ic(types[a.type],21)}</i><div><div class="doctitle"><b>${esc(a.title)}</b>${isRestricted(a)?tag(scopeNames[a.scope],'purple'):a.date==today()?tag('新','blue'):''}</div><div class="meta"><span>${depts[a.d]}专区</span><i></i><span>${esc(a.type)}</span><i></i><span>${esc(a.date)}</span></div></div></button><span class="views">${ic('eye',15)}${a.hits.toLocaleString('en-US')}</span>${favBtn(a)}</div>`).join(''):empty('暂无相关知识','可调整筛选条件或提交反馈',btn('fb','提交反馈','message-square-plus','outline'))
}
function favBtn(a){return mini('fav','star',db.fav.includes(a.id)?'取消收藏':'收藏',a.id,db.fav.includes(a.id)?'gold':'')}
function inbox(){return pageHead('消息中心','接收知识更新、审核与反馈处理结果。',btn('readAll','全部已读','check-check','outline'))+section('全部消息',db.notices.map((n,i)=>!noticeVisible(n)?'':btn('notice','<span>'+esc(n.text)+'</span>'+ic('chevron-right',16),n.read?'mail-open':'mail','lineitem '+(!n.read?'blueText':''),i)).join(''))}
function planPage(){return pageHead('产品与落地方案','业务流程、知识结构、AI 检索、治理机制与验收指标。',btn('print','打印方案','file-text','outline'))+`<div class="planlayout"><section class="panel toc">${Array.from($('#plan').content.querySelectorAll('h2')).map((h,i)=>btn('anchor',h.textContent,'','',i)).join('')}</section><article class="panel prose">${$('#plan').innerHTML}</article></div>`}
function guide(){
 return pageHead('演示指南','小米汽车业务场景概念原型，非官方系统。车型取自公开资料，人员、流程、活动与任务均为演示。')+section('建议按以下顺序体验',[
 ['search','01　查知识、看出处','试搜「SU7 续航」，确认代际后查看 AI 引用，打开原文与公开出处。','SU7 续航'],
 ['go','02　销售选车','任选两款车型或配置，只看差异，生成客户对比摘要。','compare'],
 ['go','03　跨端交付','勾选交付清单，登记异常。点顶栏「多端预览」，在手机继续完成。','check'],
 ['go','04　服务支持','选择服务现象，按分支排查，未解决时生成服务记录。','trouble'],
 ['ask','05　知识缺口','试问未知问题，提交缺失反馈。总部认领后转为草稿，补充依据并提交审核。','宠物出行套装如何购买？'],
 ['go','06　审核与回流','在审核发布中比较差异，退回或发布。在工作台搜索新标题，检查命中与通知。','review'],
 ['go','07　运营复盘','查看本地提问、知识缺口、内容发布及反馈工单。','stats'],
 ['go','08　岗位学习','完成课程及场景测验，交付课在独立训练单中完成实操。','learn'],
 ['go','09　培训运营','查看名单与错题，发布手机钥匙修订稿后，回到培训管理复核旧题并指派复训。','training'],
 ['go','10　晨会带教','选择课程的晨会带教，先投屏题目，再揭晓选项分布与讲解，分角色复述。','training'],
 ['go','11　接待陪练','在销售、交付或服务场景中完成两轮对话，可将练习提交店长点评。','coach'],
 ['go','12　验证可见范围','切换技术、客服或销售身份核对检索结果。对外预览只显示已审核卡片。','access'],
 ['go','13　阅读完整方案','了解生产环境的数据结构、接入方案与实施步骤。','plan']
 ].map(([a,t,s,v])=>btn(a,`<div><b>${t}</b><p>${s}</p></div>${ic('chevron-right')}`,'','guideitem',v)).join(''))+section('原型边界',`<p>AI 使用浏览器内关键词匹配与已审答案模拟，未调用模型。工单、审核与通知不会发送到外部系统。没有登录和权限限制，请勿输入真实个人资料。头图为 AI 生成示意图。公开资料链接需联网查阅，流程演示不可作为小米官方制度。跨端预览共享本页数据，独立设备之间没有联网同步。</p><p>${local?'本机使用浏览器本地存储，清理浏览数据可能导致进度丢失。':'此环境无法持久保存，进度仅保留到关闭页面。'}点击下方按钮可恢复初始示例。</p>${btn('reset','恢复演示数据','rotate-ccw','outline')}`)
}
