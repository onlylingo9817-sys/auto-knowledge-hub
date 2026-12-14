function scored(q,scope={}){
 const full=norm(q),s=full.replace(/(小米|请问|怎么|如何|什么|哪些|需要|可以|客户|有没有|能不能|帮我|是否|为什么|汽车|的|呢|吗|了)/g,'')
 const requestDocs=/(提车|交车|交付).*(资料|证件|材料|携带|要带|带什么|准备什么|带哪些|带啥)/.test(full)
 const region=['上海','北京','杭州','深圳','广州','成都'].find(x=>full.includes(x))
 const named=parseSeries(full,scope),explicit=named[0],m=scope.m&&scope.m!='全部车型'?scope.m:named.length>1?null:explicit
 return live().filter(a=>(!m||m=='全部车型'||a.m=='通用'||a.m==m)&&(!scope.type||scope.type=='全部类型'||a.type==scope.type)&&(scope.d==null||scope.d<0||scope.d==a.d)&&(!region||a.area=='全国'||a.area==region)&&(!scope.area||scope.area=='全部地区'||a.area=='全国'||a.area==scope.area||region==a.area)).map(a=>{
 const title=norm(a.title),body=norm(a.answer+a.steps.join('')),tags=a.tags.split(/\s+/).filter(Boolean).map(norm),words=norm(title+a.tags)
 let n=!full?1:title.includes(full)?150:tags.includes(full)?120:words.includes(full)?80:body.includes(full)?20:0
 if(s.length>=2){
  if(title.includes(s))n+=42
  for(const t of tags)if(t.length>=2&&s.includes(t))n+=t.length*5
  for(let i=0;i<s.length-1;i++){const pair=s.slice(i,i+2);if(words.includes(pair))n+=4;else if(body.includes(pair))n+=.7}
 }
 if(full&&explicit==a.m)n+=2
 if(requestDocs&&a.id==109)n+=66
 if(full.length>=4&&n<6&&full.length<=6)n=0
 if(/^(销售|交付|服务|总部)(专区)?$/.test(full)&&full.startsWith(depts[a.d]))n+=60
 return {a,n}
 }).filter(x=>x.n>=(full&&full.length>1?3:1)).sort((a,b)=>b.n-a.n)
}
function parseSeries(s,scope={}){
 const list=[]
 if(/第一代|初代|老款|一代(?!代)|2024款?/.test(s.replaceAll('新一代',''))&&/su7/.test(s))list.push('第一代 SU7')
 if(/ultra/.test(s))list.push('SU7 Ultra')
 if(/新一代|新款|2026款|二代/.test(s)&&/su7/.test(s))list.push('新一代 SU7')
 if(/yu7/.test(s))list.push('YU7')
 if(!list.length&&/su7/.test(s)&&/代 SU7/.test(scope.m||''))list.push(scope.m)
 return list
}
function resolveAnswer(q,scope={},from){
 const s=norm(q),follow=/(话术|发给|怎么说|怎么讲|回复|对客|步骤|展开|详细|具体流程|下一步|具体怎么|操作方法|依据|来源)/.test(q)
 const blocked=/(底价|价格|售价|多少钱|报价|事故|自燃|起火|冒烟|受伤|刹车|制动故障|高压|报警灯|保费|贷款利率|法律|能索赔|保修期|质保|赔偿|验证码是多少|身份证号|电话是多少|什么时候提车|几天提车)/.test(q)
 if(blocked)return {q,reason:'这类问题需要专员核实最新业务信息或车辆状况，请通过官方渠道确认。当前演示无法查询具体订单、报价或判断故障。',manual:true}
 if(/yu7gt|yu7入门|yu7长续航版|[a-z]\d/.test(s.replace(/su7(?!\d)|yu7(?!gt|入门|长续航版|\d)|ota|cltc|iphone/g,''))&&!/ota/.test(s))return {q,reason:'当前资料没有覆盖该车型或配置，不能套用相近车型的答案。'}
 const hits=parseSeries(s,scope)
 const comparing=/车型对比|车型比较|怎么选|区别|对比|比较|差异|哪个好|不同|相比|和.*比/.test(s)
 const region=['上海','北京','杭州','深圳','广州','成都'].find(x=>s.includes(x))
 if(region&&scope.area&&scope.area!='全国'&&region!=scope.area)return {q,reason:'提问地区与已选地区不同，请先核对门店城市。'}
 if(/ota/.test(s)&&/\d+\.\d+/.test(s)&&!live().some(x=>norm(x.title).includes(s.match(/\d+\.\d+/)[0])))return {q,reason:'未收录该软件版本的正式说明，请查对应车辆的官方升级通知。'}
 const resolved=hits[0]||(/su7/.test(s)?null:models.includes(scope.m)?scope.m:null)
 const spec=/(能跑|续航|公里|里程|参数|配置|版本|卖点|介绍|选车|空间|前备箱|尾翼|轮胎|差别|对比|区别|怎么选|pro|max|标准版|ultra)/.test(s)&&!/(冬季|钥匙|ota|升级|提车|交付|远程|权益|手机|试驾|故障|锁单|座舱|智驾|辅助驾驶|交车|服务|预约)/.test(s)
 if(/su7(?!ultra)/.test(s)&&!hits.some(m=>m.includes('代 SU7'))&&!s.includes('ultra')&&(spec||s.endsWith('su7')))return {q,clarify:true,reason:'你指的是哪一代 SU7？同一版本名称在不同代际下的参数可能不同。'}
 if((spec||comparing)&&!resolved&&!hits.length&&!s.includes('su7')&&/(续航|标准版|pro|max)/.test(s)&&!/(冬季|冬天|实际|低温)/.test(s))return {q,choose:true,reason:'请先选择车型与代际，避免跨版本引用。'}
 if(hits.length>=2||comparing&&/(pro.*max|max.*pro|标准.*(pro|max)|车型对比|车型比较)/.test(s)){
 const ids=hits.length>=2?hits.map(m=>variants.findIndex(v=>v[0]==m&&(/pro/.test(s)?v[1]=='Pro':/max/.test(s)?v[1]=='Max':true))).map((i,j)=>i<0?variants.findIndex(x=>x[0]==hits[j]):i):variants.map((v,i)=>[v,i]).filter(([v])=>v[0]==resolved&&s.includes(norm(v[1]).replace('标准版','标准'))).map(x=>x[1])
 return {q,reason:'已识别多款配置。打开车型对比，核实资料批次与轮胎条件。',comparison:ids.slice(0,2)}
 }
 const org=/(单位|企业|公司|他人|委托|代办)/.test(s)&&/(提车|交车|交付)/.test(s)
 const pool=scored(q,{...scope,m:resolved||'全部车型',area:region||scope.area})
 const candidate=pool.find(({a})=>!org||/(单位|企业|公司|委托|他人|代办)/.test(a.title))
 let a=candidate?.n>=10?candidate.a:null
 const mode=/(话术|发给|怎么说|怎么讲|回复|对客)/.test(q)?'say':/(步骤|展开|详细|具体流程|下一步|具体怎么|操作方法)/.test(q)?'steps':'answer'
 const exact=pool.find(x=>norm(x.a.title)==s)
 if(exact)a=exact.a
 else if(follow&&valid(from)&&!hits.length&&!org&&!region)a=from
 else if(org&&!a)return {q,reason:'当前没有适用的单位或委托提车资料清单，请交付专员核对实际要求，勿套用个人流程。'}
 else if( /(\d{2}寸|\d{2}英寸|轮毂)/.test(s)&&spec&&!/19英寸钻石轮毂长续航胎/.test(s))return {q,reason:'当前资料未覆盖这个轮毂和轮胎组合，请在对应配置表核实后答复。'}
 else if(resolved&&(spec||/^(小米)?(第一代|新一代|新款|老款)?(su7|yu7)$/.test(s))){
  a=doc([101,112,113,119][models.indexOf(resolved)])
  if(/(天窗|颜色|按摩|屏幕|扬声器|尺寸|扭矩|轴距|车长|车宽|马力|天幕|冰箱|内饰|零百|充电时间|充电倍率|容量|电池)/.test(s))a=null
 }
 else if(!org&&!exact){
 const match=[[/(辅助驾驶|自动驾驶|智驾|小米had)/,122],[/(ota|系统更新|车机升级|没收到推送)/,103],[/(手机钥匙|数字钥匙|蓝牙钥匙|nfc|绑定车辆)/,106],[/(权益|退订|锁单|改配|下订)/,104],[/(澎湃|手机互联|米家|carplay|人车家|座舱|超级小爱)/,120],[/试驾/,117],[/交付流程|交车流程|验车|提车流程|交付清单/,102],[/远程控车|车控/,110],[/首保|保养/,115],[/冬天|冬季续航|低温/,108],[/家充|充电桩/,107],[/交付时间|交付延期|改约/,114]].find(x=>x[0].test(s))
 if(match)a=doc(match[1])
 else if((hits.length||/su7/.test(s))&&[101,112,113,119].includes(a?.id))a=null
 }
 if(!valid(a)||/^(销售|服务|总部|交付)(专区)?$/.test(s))return {q,reason:'暂无充分的有效依据。可以补充配置和场景，或将问题提交给总部。'}
 let specific=''
 if([101,112,113,119].includes(a.id)&&/续航|里程|公里|能跑/.test(s)){
 const matches=variants.filter(v=>v[0]==a.m && (a.m=='SU7 Ultra'||!/(pro|max|标准)/.test(s)||s.includes(norm(v[1]).replace('标准版','标准'))))
 let pick=matches.length==1?matches[0]:null
 if(!pick&&matches.includes(focusCar())&&!/尾翼|轮胎|不同|对比|各|全系/.test(s))pick=focusCar()
 if(pick&&available(pick))specific=fullVariant(pick)+'（'+pick[3]+'资料）在「'+pick[5]+'」口径下为 CLTC '+pick[4]+'。实际里程会受环境与使用条件影响。'
 else if(a.id==113)specific=[a.answer,...a.steps.slice(0,2)].join('\n')
 }
 return {q,id:a.id,v:a.v,mode,specific}
}

function logAnswer(ans){
 if(!isHQ()||ans.id&&isRestricted(doc(ans.id)))return
 db.logs.unshift({...ans,date:today()});db.logs=db.logs.slice(0,300);save()
}
function ask(q,follow=false){
 if(!q.trim())return toast('请输入问题')
 const prev=follow?doc(conversation.at(-1)?.id):null
 const last=conversation.at(-1)
 if(follow&&last?.clarify&&!/su7/i.test(q)&&/^(老款|第一代|新款|新一代|二代|初代)[呢？?]*$/.test(q.trim())){
  const m=/老款|第一代|初代/.test(q)?models[3]:models[0]
  q=last.q.replace(/su7/ig,m)
 }
 if(follow&&prev&&/代 SU7/.test(prev.m)&&!/(su7|yu7)/i.test(q)&&/^(那)?(老款|第一代|新款|新一代|二代|初代)[呢？?]*$/.test(q.trim())){
  const m=/老款|第一代|初代/.test(q)?models[3]:models[0]
  q=m+' '+(last.q.match(/Pro|Max|标准版/i)?.[0]||'')+' 续航'
 }
 if(!follow)conversation=[]
 const ans=resolveAnswer(q,ctx,prev)
 if(ans.id&&models.includes(doc(ans.id)?.m))ctx.m=doc(ans.id).m
 conversation.push(ans);logAnswer(ans)
 if(view.p!='ai')nav('ai');else {render();$('#chatinput')?.focus()}
}
function answerBox(ans,compact=false,index=0){
 const a=doc(ans.id),fresh=valid(a)&&a.v==ans.v
 const head=`<div class="between"><h3 class="blueText">${aiIcon()} AI 知识助手</h3>${tag('本地检索模拟','blue')}</div>`
 if(!fresh)return `<div class="aibox">${head}<p>${esc(ans.reason||'原引用已发生变更，旧答复停止展示。请重新提问。')}</p><div class="row">${ans.clarify||ans.choose?(ans.clarify?[models[0],models[3]]:models).map(m=>btn('chooseSeries',m,'car-front','light',m+'|'+ans.q)).join(''):ans.comparison?btn('choosePair','打开车型对比','git-compare-arrows','primary',ans.comparison.join(',')):ans.manual?btn('serviceTicket','转专员跟进','messages-square','outline',ans.q):btn('gap','提交知识缺口','message-square-plus','outline',ans.q)}${btn('rephrase','修改问题','pencil-line','link blueText',ans.q)}</div></div>`
 const primary=ans.specific||a.answer
 const text=ans.mode=='steps'?a.steps.map((s,i)=>(i+1)+'. '+s.replace('｜',' · ')).join('\n'):ans.mode=='say'?release(a)?.body||'该知识没有已审核的对客话术，请先向业务负责人确认。':primary
 const ref=`<button class="source" data-a="doc" data-v="${a.id}">${ic('file-check-2',19)}<div><b>[1] ${esc(a.title)}</b><small>${esc(a.ref)} · v${esc(a.v)} · ${esc(modelName(a.m))} / ${esc(a.area)}</small></div>${ic('chevron-right',16)}</button>`
 return `<div class="aibox">${head}<p class="pre">${esc(text)} ${btn('doc','[1]','','link blueText',a.id)}</p>${ref}${citeLinks(a.id)}<div class="between wrap"><div class="row">${release(a)?btn('copy','复制对客卡片','copy','link subtle',release(a).body):scopeTag(a)}${btn('fb','反馈','message-square-plus','link subtle',a.id)}${actionFor(a)}${practiceLink(a)}</div>${compact?btn('continue','继续追问'+ic('arrow-right',15),'','link blueText'):index==conversation.length-1?row(release(a)?btn('follow','对客怎么说？','','chip','对客怎么说？'):'',btn('follow','展开步骤','','chip','展开步骤')):''}</div></div>`
}
function search(q){
 q=q.trim()
 if(!q)return nav('lib')
 const ans=resolveAnswer(q,{m:focusCar()?.[0]});logAnswer(ans)
 nav('search',{q,ans},view.p=='search')
}
function library(){
 const {p,q='',d=-1,m='全部车型',type='全部类型',sort='相关度'}=view
 const zone=p=='zone',fav=p=='fav',recent=p=='recent',sr=p=='search'
 let items=scored(q,{m,type,d}).map(x=>x.a)
 if(fav||recent){const ids=fav?db.fav:db.recent;items=ids.map(doc).filter(a=>items.includes(a))}
 if(sort=='最多浏览')items.sort((a,b)=>b.hits-a.hits)
 if(sort=='最新发布')items.sort((a,b)=>b.date.localeCompare(a.date))
 const heads=zone?`<div class="zonebanner z${d}"><div><h1>${depts[d]}专区</h1><p>${['产品介绍、选车对比与客户沟通','交付准备、到店验车与账号开通','售后预约、车机支持与问题登记','运营通知、培训与知识治理'][d]}</p>${go(['compare','check','trouble','manage'][d],undefined,['git-compare-arrows','clipboard-check','wrench','files'][d],'primary')}</div>${art(d)}</div>`:sr?'':pageHead(names[p],fav?'收藏的有效知识，始终查看最新发布版本。':recent?'最近打开的有效知识。':'按业务、车型与内容类型查找已发布知识。',btn('fb','提交反馈','message-square-plus','outline'))
 return heads+searchForm(q)+(sr?answerBox(view.ans,true):'')+`<section class="panel lib"><div class="filters">${zone?'':row(...['全部专区',...depts].map((t,i)=>btn('filterD',t,'',i-1==d?'chip selected':'chip',i-1)))}<div class="row">${pick('m',['全部车型',...models],m,'按车型筛选')}${pick('type',['全部类型',...Object.keys(types)],type,'按知识类型筛选')}</div></div><div class="between listbar"><b>${sr?'相关知识':'知识列表'} <small>共 ${items.length} 条</small></b>${pick('sort',[sr?'相关度':fav?'收藏顺序':recent?'浏览顺序':'最新发布','最多浏览',...(sr?['最新发布']:[])],sort,'排序')}</div>${listDocs(items)}</section>`
}
function readDoc(id){
 const a=doc(id)
 if(!valid(a))return toast('该知识已归档或过期')
 db.recent=[a.id,...db.recent.filter(i=>i!==a.id)].slice(0,30);a.hits++;db.stats.read++;save();nav('detail',{id:a.id})
}
function actionFor(a){
 const t=a.id==102?'check':[101,112,113,119].includes(a.id)?'compare':a.d==2?'trouble':''
 if(t=='compare')return btn('compareV','车型对比','arrow-up-right','link blueText',focusCar()?.[0]==a.m?db.focus:variants.findIndex(v=>v[0]==a.m))
 if(t=='trouble'){const index=issues.findIndex(x=>x.id==a.id);return index<0?'':btn('diagnose','服务排查','arrow-up-right','link blueText',index)}
 return t?go(t,names[t],'arrow-up-right','link blueText'):''
}
function steps(a){
 return a.steps.map((s,i)=>{let [title,...rest]=s.split('｜');return `<div class="step"><em>${i+1}</em><div><b>${esc(title)}</b><p>${esc(rest.join('｜'))}</p></div></div>`}).join('')
}
function article(){
 const a=doc(view.id)
 if(!valid(a))return empty('内容暂不可用','请返回当前可见的知识列表。',go('lib','查看其他知识','','primary'))
 return `<div class="split"><article class="panel article"><div class="between">${row(tag(depts[a.d]+'专区','blue'),tag(a.type),scopeTag(a))}<div class="row">${favBtn(a)}${canEdit(a)?mini('edit','pencil-line','发起修订',a.id):''}</div></div><h1>${esc(a.title)}</h1><div class="muted">${esc(a.owner)}　·　${esc(a.date)} 更新　·　v${esc(a.v)}　·　${a.hits} 次浏览</div><div class="summary"><b>核心结论</b><p class="pre">${esc(a.answer)}</p></div><div class="between"><h3>${a.type=='产品手册'?'讲解要点':'操作要点'}</h3>${actionFor(a)}</div>${steps(a)}${richRead(a)}
 ${audienceFor(a)}
 <div class="row articlebar">${btn('helpful',db.likes.includes(a.id)?'已标记有用':'有帮助','thumbs-up',db.likes.includes(a.id)?'light':'outline',a.id)}${btn('fb','纠错反馈','message-square-plus','outline',a.id)}${btn('consult','基于本文追问','sparkles','primary',a.id)}</div></article>
 <div class="column">${section('适用与来源',`<dl>${[['知识编号','KB-'+a.id],['适用车型',a.m=='通用'?'全系通用':modelName(a.m)],['适用地区',a.area],['有效期至',a.end||'长期有效'],['依据',a.ref]].map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${citeLinks(a.id)}${canEdit(a)?btn('versions','版本记录','history','outline',a.id):''}`)}
 ${section('知识与培训',learnLinks(a))}${section('同专区知识',live().filter(x=>x.id!=a.id&&x.d==a.d).slice(0,4).map(x=>btn('doc',esc(x.title)+ic('chevron-right',16),'','lineitem',x.id)).join(''))}
 ${section('AI 检索信息',`<p class="muted">用同义词和用户常见问法关联知识。</p><div class="row spacing">${a.tags.split(/\s+/).map(x=>tag(x)).join('')}</div>${isHQ()&&!isRestricted(a)?btn('json','查看结构化数据','scan-text','link blueText',a.id):''}`)}</div></div>`
}
function chat(){
 return `<div class="chat"><div class="between wrap">${row(pick('aiM',['全部车型',...models],ctx.m,'限定车型'),pick('area',['全国','上海','杭州','北京','深圳','成都','广州'],ctx.area,'限定地区'))}${btn('clearChat','新对话','plus','outline')}</div>
 <div id="thread">${conversation.length?conversation.map((a,i)=>`<div class="bubble">${esc(a.q)}</div>${answerBox(a,false,i)}`).join(''):`<div class="intro"><span class="blueText">${aiIcon(45)}</span><h1>有什么可以帮你？</h1><p>基于已发布的知识作答，支持查看原文、追问步骤和生成对客话术。</p><div class="suggestions">${popular.slice(0,6).map(s=>btn('ask',s+ic('arrow-up-right',16),'','outline',s)).join('')}</div></div>`}</div>
 <div class="chatfoot"><form class="qbox" data-f="ask">${aiIcon()}<input id="chatinput" name="q" placeholder="${conversation.length?'继续追问，例如“具体步骤是什么？”':'请输入客户问题或业务场景…'}" autocomplete="off"><button class="primary" aria-label="发送">${ic('arrow-up',21)}</button></form><small>本地检索模拟 · 公开资料与流程演示，正式答复请核对引用原文</small></div></div>`
}
function toEnd(){const t=$('#thread');if(t)t.scrollTop=t.scrollHeight}
function jsonView(a){
 const str=JSON.stringify({knowledge_id:'KB-'+a.id,version:a.v,status:'published',title:a.title,domain:depts[a.d],type:a.type,applicability:{model:a.m,market:a.area,effective_from:a.date,expires_on:a.end||null},aliases:a.tags.split(/\s+/),chunks:[{anchor:'summary',audience:'internal',text:a.answer},...a.steps.map((s,i)=>({anchor:'step-'+(i+1),text:s,audience:'internal'})),...(release(a)?[{anchor:'customer',audience:'customer',text:release(a).body}]:[])],visibility:scopeOf(a),external_card:!!release(a),source:a.ref,source_links:references[a.id]||[],training:db.classes.filter(c=>active(c)&&c.k==a.id).map(c=>c.id),owner:a.owner},null,2)
 openModal('结构化知识 · KB-'+a.id,`<pre>${esc(str)}</pre>${btn('copy','复制 JSON','copy','primary',str)}`,true)
}
