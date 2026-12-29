function docMatchesCar(a,m){
 if(!m||m=='全部车型')return true
 const cars=a.cars?.length?a.cars:[a.m||'通用']
 return cars.includes('全车系')||cars.includes('通用')||cars.includes(m)||a.m==m
}
function docMatchesPos(a,pos){
 if(!pos||pos=='全部岗位')return true
 if(!a.positions?.length)return true
 return a.positions.includes(pos)
}
function tagTreeFlatOptions(){
 const trees=Array.isArray(db.tagTrees)?db.tagTrees:ensureTagTrees()
 const out=[]
 const walk=(nodes,prefix,depth)=>{
  ;(nodes||[]).forEach(n=>{
   if(!n||!n.name)return
   const full=prefix?prefix+' / '+n.name:n.name
   out.push({id:n.id,path:full,name:n.name,level:depth})
   walk(n.children,full,depth+1)
  })
 }
 walk(trees,'',1)
 return out
}
function docTagPaths(a){
 const list=Array.isArray(a?.tagPaths)?a.tagPaths.filter(x=>typeof x==='string'&&x.trim()):[]
 if(a?.tagPath&&typeof a.tagPath==='string'&&!list.includes(a.tagPath))list.push(a.tagPath)
 return list
}
function docMatchesTagPath(a,filter){
 if(!filter||filter==='全部专题标签')return true
 return docTagPaths(a).some(p=>p===filter||p.startsWith(filter+' / '))
}
function docTagBadgesHtml(a){
 const tps=docTagPaths(a)
 return tps.length?`<span class="doc-tag-badges" style="display:flex;flex-wrap:wrap;gap:4px;margin-top:5px;max-width:100%">${tps.map(p=>tag('🏷 '+p,'teal')).join('')}</span>`:''
}

// 过期与熔断政策显式拦截检测（绝不静默消失！）
function findBlockedDocs(q){
 const full=norm(q)
 if(!full||full.length<2)return []
 return db.docs.filter(a=>canRead(a)&&hasScene(a,'ai')&&(isExpired(a)||a.recalled)).map(a=>{
  const text=norm(a.title+a.tags+a.answer)
  let n=text.includes(full)?100:0
  for(const t of (a.tags||'').split(/\s+/).filter(Boolean).map(norm))if(t.length>=2&&full.includes(t))n+=t.length*6
  for(let i=0;i<full.length-1;i++)if(text.includes(full.slice(i,i+2)))n+=4
  return {a,n}
 }).filter(x=>x.n>=12).sort((a,b)=>b.n-a.n).map(x=>x.a)
}

// 提取当前用户有权查看的完整结构化片段（严格过滤无权查看的受限分节，绝不越权检索）
function readableSegments(a){
 const segs=[]
 if(a.title)segs.push({field:'标题',text:a.title})
 if(a.answer)segs.push({field:'核心结论',text:a.answer})
 if(a.redline)segs.push({field:'合规红线',text:a.redline})
 if(!a._bodyCanonical&&a.steps?.length)segs.push({field:'操作步骤',text:a.steps.map(s=>s.replace('｜','：')).join('；')})
 const visBlocks=(a.blocks||[]).filter(b=>!b.excluded&&(a._bodyCanonical||b.kind!=='steps')&&blockVisible(a,b,'article',whoAmI()))
 visBlocks.forEach(b=>{const txt=readPlain(b.html);if(txt)segs.push({field:'正文 · '+(b.label||'章节'),text:txt})})
 if(!a._bodyCanonical){
  const td=a.tplData||{},tpl=tplOf(a)
  tpl.fields.forEach(f=>{if(td[f.k]&&(!f.internal||isOwner()||isManager()))segs.push({field:f.short||f.label,text:td[f.k]})})
 }
 if(a.say&&!a.internalOnly)segs.push({field:'对客话术',text:a.say})
 if(a.regionNotes)Object.entries(a.regionNotes).forEach(([c,v])=>segs.push({field:c+'贴士',text:v}))
 if(Array.isArray(a.similarQs)&&a.similarQs.length)segs.push({field:'相似问法',text:a.similarQs.join('；')})
 if(a.tags)segs.push({field:'相似问',text:a.tags})
 const tagPaths=docTagPaths(a)
 if(tagPaths.length)segs.push({field:'专题标签',text:tagPaths.join('；')})
 return segs
}

function fullDocText(a){return readableSegments(a).map(s=>s.text).join('\n')}

// 精准定位命中的正文上下文片段，并对命中词做【高亮+加粗】
function extractHitSnippet(a,q){
 const raw=(q||'').trim()
 if(!raw)return {field:'',html:esc((a.answer||'').slice(0,110))}
 const tokens=raw.split(/\s+/).filter(Boolean)
 const keys=[...new Set([raw,...tokens.filter(t=>t.length>=2)])].sort((x,y)=>y.length-x.length)
 const segs=readableSegments(a)
 let best=null
 // 优先寻找正文/结论/红线/步骤里的精确命中，以便把命中的正文句子直接亮出来
 const ordered=[...segs.filter(s=>s.field!='标题'&&s.field!='相似问'),...segs.filter(s=>s.field=='标题'||s.field=='相似问')]
 for(const seg of ordered){
  const lower=seg.text.toLowerCase()
  for(const k of keys){
   const idx=lower.indexOf(k.toLowerCase())
   if(idx>=0){
    const start=Math.max(0,idx-26),end=Math.min(seg.text.length,idx+k.length+78)
    const slice=(start>0?'…':'')+seg.text.slice(start,end)+(end<seg.text.length?'…':'')
    best={field:seg.field,html:highlightText(slice,raw)}
    break
   }
  }
  if(best)break
 }
 if(!best){
  // 2-gram 模糊命中回退
  const clean=norm(raw)
  for(const seg of ordered){
   const lower=seg.text.toLowerCase()
   for(let i=0;i<clean.length-1;i++){
    const pair=clean.slice(i,i+2)
    const idx=lower.indexOf(pair)
    if(idx>=0){
     const start=Math.max(0,idx-24),end=Math.min(seg.text.length,idx+80)
     const slice=(start>0?'…':'')+seg.text.slice(start,end)+(end<seg.text.length?'…':'')
     best={field:seg.field,html:highlightText(slice,raw)}
     break
    }
   }
   if(best)break
  }
 }
 return best||{field:'核心结论',html:highlightText((a.answer||'').slice(0,110),raw)}
}

function compileSearchRules(){
 const list=typeof searchRulesAll==='function'?searchRulesAll():[]
 const out=[]
 list.forEach(r=>{
  if(!r||r.enabled===false||!r.pattern)return
  try{out.push({...r,re:new RegExp(r.pattern,'i')})}catch{}
 })
 return out
}

function scored(q,scope={}){
 const full=norm(q),s=full.replace(/(小米|请问|怎么|如何|什么|哪些|需要|可以|客户|有没有|能不能|帮我|是否|为什么|汽车|的|呢|吗|了)/g,'')
 const region=AREAS.slice(1).find(x=>full.includes(x))
 const named=parseSeries(full,scope),explicit=named[0],m=scope.m&&scope.m!='全部车型'?scope.m:named.length>1?null:explicit
 const activeRules=full?compileSearchRules().filter(r=>(+r.boost||0)>0&&r.re.test(full)):[]
 return (scope.pool||live()).filter(a=>
  docMatchesCar(a,m)&&
  docMatchesPos(a,scope.pos)&&
  (!scope.scene||hasScene(a,scope.scene))&&
  (!scope.type||scope.type=='全部类型'||a.type==scope.type)&&
  (!scope.gran||scope.gran=='全部粒度'||(a.granularity||'standard')==scope.gran)&&
  (!scope.folder||a.folder==scope.folder||flatFolders().find(f=>f.id==a.folder)?.parent==scope.folder)&&
  (!scope.onlyPublic||!!release(a))&&
  (!scope.onlyRedline||!!a.redline)&&
  docMatchesTagPath(a,scope.tagPath)&&
  (scope.d==null||scope.d<0||scope.d==a.d)&&
  (!region||a.area=='全国'||a.area==region||a.regionNotes?.[region])&&
  (!scope.area||scope.area=='全部地区'||a.area=='全国'||a.area==scope.area||region==a.area)
 ).map(a=>{
  const title=norm(a.title),body=norm(fullDocText(a)),tags=(a.tags||'').split(/\s+/).filter(Boolean).map(norm)
  const simQs=(Array.isArray(a.similarQs)?a.similarQs:[]).map(norm).filter(Boolean)
  const simBlob=simQs.join(' ')
  const words=norm(title+a.tags+simBlob)
  let n=!full?1:title.includes(full)?150:simQs.some(sq=>sq===full)?145:tags.includes(full)?120:simQs.some(sq=>sq.includes(full)||(sq.length>=3&&full.includes(sq)))?115:words.includes(full)?80:body.includes(full)?65:0
  if(s.length>=2){
   if(title.includes(s))n+=42
   if(body.includes(s))n+=30
   for(const sq of simQs){if(sq.length>=2&&(sq.includes(s)||s.includes(sq)))n+=45}
   for(const t of tags)if(t.length>=2&&s.includes(t))n+=t.length*5
   for(let i=0;i<s.length-1;i++){const pair=s.slice(i,i+2);if(words.includes(pair))n+=4;else if(body.includes(pair))n+=1.2}
  }
  if(full&&explicit&&docMatchesCar(a,explicit)&&!(a.cars||[]).includes('全车系'))n+=8
  for(const r of activeRules){
   const hitDoc=(r.docId&&a.id==r.docId)||(r.folder&&a.folder===r.folder)||(r.type&&a.type===r.type)
   if(hitDoc)n+=Number(r.boost)||0
  }
  if(full.length>=4&&n<6&&full.length<=6)n=0
  if(/^(销售|服务|总部|交付)(专区)?$/.test(full)&&full.startsWith(depts[a.d]))n+=60
  if(n>0&&docMatchesPos(a,myPosName())&&!isHQ())n+=2
  if(n>0&&full)n=Math.max(1,n+authorityMeta(a).boost)
  const hit=full?extractHitSnippet(a,q):{field:'核心结论',html:esc((a.answer||'').slice(0,110))}
  return {a,n,hitField:hit.field,snippetHtml:hit.html}
 }).filter(x=>x.n>=(full&&full.length>1?3:1)).sort((a,b)=>b.n-a.n)
}

function parseSeries(s,scope={}){
 const list=[]
 // 优先匹配名称更长的自定义/新增车型（如 YU7 GT、SU7 L 等），避免被短车系名截胡
 const customHits=models.filter(m=>!['新一代 SU7','第一代 SU7','SU7 Ultra','YU7'].includes(m)).sort((a,b)=>b.length-a.length)
 customHits.forEach(m=>{const nm=norm(m.replace(/^小米/,''));if(nm.length>=2&&s.includes(nm))list.push(m)})
 if(/第一代|初代|老款|一代(?!代)|2024款?/.test(s.replaceAll('新一代',''))&&/su7/.test(s)&&models.includes('第一代 SU7'))list.push('第一代 SU7')
 if(/ultra/.test(s)&&models.includes('SU7 Ultra'))list.push('SU7 Ultra')
 if(/新一代|新款|2026款|二代/.test(s)&&/su7/.test(s)&&models.includes('新一代 SU7'))list.push('新一代 SU7')
 if(/yu7/.test(s)&&!list.some(x=>/yu7/i.test(x))&&models.includes('YU7'))list.push('YU7')
 if(!list.length&&/su7/.test(s)&&/代 SU7/.test(scope.m||''))list.push(scope.m)
 return [...new Set(list)]
}

function highlightText(text,q){
 const safe=esc(text||'')
 const raw=(q||'').trim()
 if(!raw||raw.length<2)return safe
 const tokens=raw.split(/\s+/).filter(x=>x.length>=2)
 const keys=[...new Set([raw,...tokens])].sort((a,b)=>b.length-a.length)
 const pattern=keys.slice(0,5).map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')
 return String(text||'').split(new RegExp('('+pattern+')','ig')).map((part,i)=>
  i%2?`<mark class="hit-hl"><strong>${esc(part)}</strong></mark>`:esc(part)).join('')
}

function resolveAnswer(q,scope={},from){
 const s=norm(q),follow=/(话术|发给|怎么说|怎么讲|回复|对客|步骤|展开|详细|具体流程|下一步|具体怎么|操作方法|依据|来源)/.test(q)
 // 优先拦截过期与熔断下架政策！
 const blockedDocs=findBlockedDocs(q)
 if(blockedDocs.length){
  const b=blockedDocs[0]
  return {q,blocked:b.id,reason:b.recalled?`🚨《${b.title}》已紧急熔断下架（原因：${b.recallReason}），严禁继续对外承诺或引用！`:`⚠️《${b.title}》已于 ${b.end} 失效过期，严禁向客户承诺该旧方案！请查阅当期有效政策或催总部更新替代口径。`}
 }
 const blocked=/(底价|价格|售价|多少钱|报价|事故|自燃|起火|冒烟|受伤|刹车|制动故障|高压|报警灯|保费|贷款利率|法律|能索赔|保修期|质保|赔偿|验证码是多少|身份证号|电话是多少|什么时候提车|几天提车)/.test(q)
 if(blocked)return {q,reason:'这类问题需要专员核实最新业务信息或车辆状况，请通过官方渠道确认。当前演示无法查询具体订单、报价或判断故障。',manual:true}
 const hits=parseSeries(s,scope)
 if(!hits.length&&/yu7gt|yu7入门|yu7长续航版|[a-z]\d/.test(s.replace(/20(?:英)?寸/g,'').replace(/su7(?!\d)|yu7(?!gt|入门|长续航版|\d)|ota|cltc|iphone/g,''))&&!/ota/.test(s))return {q,reason:'当前资料没有覆盖该车型或配置，不能套用相近车型的答案。'}
 const comparing=/车型对比|车型比较|怎么选|区别|对比|比较|差异|哪个好|不同|相比|和.*比/.test(s)
 const region=AREAS.slice(1).find(x=>s.includes(x))
 if(region&&scope.area&&scope.area!='全国'&&region!=scope.area)return {q,reason:'提问地区与已选地区不同，请先核对门店城市。'}
 if(/ota/.test(s)&&/\d+\.\d+/.test(s)&&!live().some(x=>hasScene(x,'ai')&&norm(x.title).includes(s.match(/\d+\.\d+/)[0])))return {q,reason:'未收录该软件版本的正式说明，请查对应车辆的官方升级通知。'}
 const resolved=hits[0]||(/su7/.test(s)?null:models.includes(scope.m)?scope.m:null)
 const spec=/(能跑|续航|公里|里程|参数|配置|版本|卖点|介绍|选车|空间|前备箱|尾翼|轮胎|差别|对比|区别|怎么选|pro|max|标准版|ultra)/.test(s)&&!/(冬季|钥匙|ota|升级|提车|交付|远程|权益|手机|试驾|故障|锁单|座舱|智驾|辅助驾驶|交车|服务|预约|20寸|20英寸)/.test(s)
 if(/su7(?!ultra)/.test(s)&&!hits.some(m=>m.includes('代 SU7'))&&!s.includes('ultra')&&(spec||s.endsWith('su7')))return {q,clarify:true,reason:'你指的是哪一代 SU7？同一版本名称在不同代际下的参数不同，为防错请先确认代际。'}
 if((spec||comparing)&&!resolved&&!hits.length&&!s.includes('su7')&&/(续航|标准版|pro|max)/.test(s)&&!/(冬季|冬天|实际|低温)/.test(s))return {q,choose:true,reason:'请先选择车型与代际，避免跨版本引用。'}
 if(hits.length>=2||comparing&&/(pro.*max|max.*pro|标准.*(pro|max)|车型对比|车型比较)/.test(s)){
  const ids=hits.length>=2?hits.map(m=>variants.findIndex(v=>v[0]==m&&(/pro/.test(s)?v[1]=='Pro':/max/.test(s)?v[1]=='Max':true))).map((i,j)=>i<0?variants.findIndex(x=>x[0]==hits[j]):i):variants.map((v,i)=>[v,i]).filter(([v])=>v[0]==resolved&&s.includes(norm(v[1]).replace('标准版','标准'))).map(x=>x[1])
  return {q,reason:'已识别多款配置。打开车型对比，核实资料批次与轮胎条件。',comparison:ids.slice(0,2)}
 }
 const org=/(单位|企业|公司|他人|委托|代办)/.test(s)&&/(提车|交车|交付)/.test(s)
 const pool=scored(q,{...scope,scene:'ai',m:resolved||'全部车型',area:region||scope.area})
 const eligible=id=>pool.find(x=>x.a.id===id)?.a
 const candidate=pool.find(({a})=>!org||/(单位|企业|公司|委托|他人|代办)/.test(a.title))
 let a=candidate?.n>=10?candidate.a:null
 const mode=/(话术|发给|怎么说|怎么讲|回复|对客)/.test(q)?'say':/(步骤|展开|详细|具体流程|下一步|具体怎么|操作方法)/.test(q)?'steps':'answer'
 const routeRules=compileSearchRules().filter(r=>r.route)
 const seriesRoute=routeRules.find(r=>r.requireSeries&&r.re.test(s))
 const exact=pool.find(x=>norm(x.a.title)==s||(Array.isArray(x.a.similarQs)&&x.a.similarQs.some(sq=>norm(sq)===s)))
 if(exact)a=exact.a
 else if(seriesRoute){
  if(!resolved)return {q,clarify:true,reason:seriesRoute.clarifyMsg||'请先明确车型和代际，再核对选装组合。'}
  a=seriesRoute.docId?eligible(seriesRoute.docId):pool.find(x=>(!seriesRoute.folder||x.a.folder===seriesRoute.folder)&&(!seriesRoute.type||x.a.type===seriesRoute.type))?.a
  if(!a)return {q,reason:seriesRoute.missMsg||'该车型暂无适用的配置依据，请核对对应版本配置表。'}
 }
 else if(follow&&valid(from)&&hasScene(from,'ai')&&doc(from.id)?.v===from.v&&!hits.length&&!org&&!region&&scored('',{...scope,scene:'ai'}).some(x=>x.a.id===from.id))a=doc(from.id)
 else if(org&&!a)return {q,reason:'当前没有适用的单位或委托提车资料清单，请交付专员核对实际要求，勿套用个人流程。'}
 else if(/(\d{2}寸|\d{2}英寸|轮毂)/.test(s)&&spec&&!/19英寸钻石轮毂长续航胎/.test(s))return {q,reason:'当前资料未覆盖这个轮毂和轮胎组合，请在对应配置表核实后答复。'}
 else if(resolved&&(spec||norm(resolved.replace(/^小米/,''))===s||/^(小米)?(第一代|新一代|新款|老款)?(su7|yu7)$/.test(s)||/(天窗|颜色|按摩|屏幕|扬声器|尺寸|扭矩|轴距|车长|车宽|马力|天幕|冰箱|内饰|零百|充电时间|充电倍率|容量|电池|露营|床垫)/.test(s))){
  const vp=typeof VEHICLE_PROFILES!=='undefined'?VEHICLE_PROFILES[resolved]:null
  const vDocId=(vp&&vp.status!=='已下线')?vp.docId:0
  a=vDocId?eligible(vDocId):null
  if(/(天窗|颜色|按摩|屏幕|扬声器|尺寸|扭矩|轴距|车长|车宽|马力|天幕|冰箱|内饰|零百|充电时间|充电倍率|容量|电池|露营|床垫)/.test(s))a=null
 }
 else if(!org&&!exact){
  const matchRule=routeRules.find(r=>!r.requireSeries&&r.re.test(s))
  if(matchRule&&!(/销冠|实战|案例/.test(s)&&candidate?.n>=40&&authorityOf(candidate.a)==='experience')){
   a=matchRule.docId?eligible(matchRule.docId):pool.find(x=>(!matchRule.folder||x.a.folder===matchRule.folder)&&(!matchRule.type||x.a.type===matchRule.type))?.a
  }
  else if((hits.length||/su7/.test(s))&&Object.values(VEHICLE_PROFILES||{}).some(p=>p.docId===a?.id)&&!docMatchesCar(a,resolved))a=null
 }
 if(!valid(a)||/^(销售|服务|总部|交付)(专区)?$/.test(s))return {q,reason:'暂无充分的有效依据（已记录为一线搜问盲区线索）。你可以补充条件，或一键上报总部补录知识。'}
 let specific=''
 const vehDocIds=Object.values(VEHICLE_PROFILES||{}).filter(p=>p.status!=='已下线').map(p=>p.docId).filter(Boolean)
 if(vehDocIds.includes(a.id)&&/续航|里程|公里|能跑/.test(s)){
  const matches=variants.filter(v=>v[0]==a.m && VEHICLE_PROFILES[v[0]]?.status!=='已下线' && (a.m=='SU7 Ultra'||!/(pro|max|标准)/.test(s)||s.includes(norm(v[1]).replace('标准版','标准'))))
  let pickV=matches.length==1?matches[0]:null
  if(!pickV&&matches.includes(focusCar())&&!/尾翼|轮胎|不同|对比|各|全系/.test(s))pickV=focusCar()
  if(pickV&&available(pickV))specific=fullVariant(pickV)+'（'+pickV[3]+'资料）在「'+pickV[5]+'」口径下为 CLTC '+pickV[4]+'。实际里程会受环境与使用条件影响。'
  else if(a.id==113)specific=[a.answer,...a.steps.slice(0,2)].join('\n')
 }
 return {q,id:a.id,v:a.v,mode,specific,region:region||ctx.area}
}

function logAnswer(ans){
 if(ans.id&&isRestricted(doc(ans.id)))return
 db.logs.unshift({...ans,date:today()});db.logs=db.logs.slice(0,300);save()
}
function ask(q,follow=false){
 if(!q.trim())return toast('请输入问题')
 const last=conversation.at(-1)
 const prev=follow?doc(last?.id):null
 if(prev&&(!valid(prev)||last.v!==prev.v))return toast('原引用已变更，请重新检索')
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

function replacementDocOf(a){
 if(!a)return null
 if(a.replacedBy){
  const rep=doc(a.replacedBy)
  if(rep&&valid(rep)&&rep.id!==a.id)return rep
 }
 if(a.folder){
  const same=live().filter(x=>x.folder===a.folder&&x.id!==a.id).sort((x,y)=>String(y.date||'').localeCompare(String(x.date||'')))
  if(same.length)return same[0]
 }
 return null
}

function blockedBannerHtml(q){
 const list=findBlockedDocs(q)
 if(!list.length)return ''
 return list.map(b=>{
  const rep=replacementDocOf(b)
  return `<div class="dangerbox"><div class="between wrap"><b>${b.recalled?'🚨 已熔断下架禁言拦截':'⚠️ 已过期政策拦截'} · 《${esc(b.title)}》</b>${tag(b.recalled?'已熔断':'已于 '+b.end+' 失效','red')}</div><p>${esc(b.recalled?'下架原因：'+b.recallReason:'该政策已过有效期，严禁继续向客户承诺或引用旧口径。')}</p>${b.redline?`<p><b>合规红线：</b>${esc(b.redline)}</p>`:''}<div class="row wrap" style="gap:8px">${rep?btn('doc',`查看当期有效口径：《${esc(rep.title)}》→`,'arrow-right','primary',rep.id):''}${btn('gap','催总部更新替代方案','message-square-plus','danger',b.title+' 替代方案咨询')}${canEdit(b)?btn('edit','修订并重新发布','pencil-line','outline',b.id):''}</div></div>`
 }).join('')
}

function answerBox(ans,compact=false,index=0){
 if(ans.blocked){
  const b=doc(ans.blocked)
  const rep=b?replacementDocOf(b):null
  return `<div class="dangerbox"><div class="between wrap"><h3>${ic('triangle-alert',19)} ${b?.recalled?'合规熔断拦截':'过期政策拦截'}</h3>${tag('严禁对客承诺','red')}</div><p>${esc(ans.reason)}</p>${b?.redline?`<p><b>红线警示：</b>${esc(b.redline)}</p>`:''}<div class="row wrap" style="gap:8px">${rep?btn('doc',`查看当期有效口径：《${esc(rep.title)}》→`,'arrow-right','primary',rep.id):''}${btn('gap','催总部补充替代方案','message-square-plus','danger',ans.q)}${btn('rephrase','修改问题','pencil-line','outline',ans.q)}</div></div>`
 }
 const a=doc(ans.id),fresh=valid(a)&&a.v==ans.v
 const head=`<div class="between wrap"><h3 class="blueText">${aiIcon()} AI 知识助手</h3><div class="row">${tag('AI 总结仅供参考 · 请对照原文核验','blue')}${compact?btn('toggleAi','关闭 AI，仅看原文','eye','link subtle'):''}</div></div>`
 const compactFollowForm=compact?`<form class="quick-follow-form" data-f="searchFollow">${aiIcon(18)}<input type="text" name="q" placeholder="基于上方结论一键追问，如：对客怎么说？展开步骤？" autocomplete="off"><button type="submit" class="primary slim">一键追问</button></form>`:''
 if(!fresh)return `<div class="aibox">${head}<p>${esc(ans.reason||'原引用已发生变更，旧答复停止展示。请重新提问。')}</p><div class="row wrap">${ans.clarify||ans.choose?(ans.clarify?[models[0],models[3]]:models).map(m=>btn('chooseSeries',m,'car-front','light',m+'|'+ans.q)).join(''):ans.comparison?btn('choosePair','打开车型对比','git-compare-arrows','primary',ans.comparison.join(',')):ans.manual?row(btn('serviceTicket','转运营建单跟进','messages-square','outline',ans.q),btn('gap','提报搜问盲区','message-square-plus','primary',ans.q)):btn('gap','上报搜问盲区','message-square-plus','primary',ans.q)}${btn('rephrase','修改问题','pencil-line','link blueText',ans.q)}</div>${compactFollowForm}</div>`
 const primary=ans.specific||a.answer
 const text=ans.mode=='steps'?(a.steps||[]).map((s,i)=>(i+1)+'. '+s.replace('｜',' · ')).join('\n'):ans.mode=='say'?release(a)?.body||'该知识暂无已审核的对客卡片，或已锁定为内部规范，请核对后再沟通。':primary
 const areaTip=(ans.region&&ans.region!='全国'&&a.regionNotes?.[ans.region])?`<div class="tipinline">📍 ${esc(ans.region)}本地贴士：${esc(a.regionNotes[ans.region])}</div>`:''
 const roleTip=a.roleNotes?.[myPosName()]?`<div class="tipinline">👤 ${esc(myPosName())}提醒：${esc(a.roleNotes[myPosName()])}</div>`:''
 const auth=authorityMeta(a)
 const expNotice=auth.id==='experience'?`<div class="warn" style="margin:8px 0"><b>💡 一线实战经验参考</b><p style="margin:3px 0 0;font-size:12.5px">源自内部实战分享/经验专栏，非总部强制政策；对外沟通请以官方口径为准。</p></div>`:''
 const ref=`<button class="source" data-a="${compact?'jumpOrig':'doc'}" data-v="${a.id}">${ic('file-check-2',19)}<div><b>[1] ${esc(a.title)}</b><small>${esc(auth.label)} · ${esc(folderName(a.folder))} · ${esc(GRANULARITIES[a.granularity||'standard'].short)} · v${esc(a.v)} · ${esc((a.cars||[a.m]).join('/'))}</small></div>${ic('chevron-right',16)}</button>`
 const quickChips=compact?row(release(a)?btn('searchQuickFollow','对客怎么说？','','chip','对客怎么说？'):'',(a.steps||[]).length?btn('searchQuickFollow','展开步骤','','chip','展开步骤'):''):''
 const tsInlineHtml=isTroubleshootDoc(a)?renderTroubleshootPanelHtml(a, 'ai:'+index+':'+a.id, {queryText:ans.q||''}):''
 return `<div class="aibox">${head}<div class="row" style="gap:6px;margin-bottom:6px">${tag(auth.label,auth.color)}${tag(scenesLabelText(a),'gray')}</div>${expNotice}<p class="pre">${esc(text)} ${btn(compact?'jumpOrig':'doc','[1]','','link blueText',a.id)}</p>${tsInlineHtml}${a.redline?`<div class="redline-box"><b>⚠️ 合规红线</b><p>${esc(a.redline)}</p></div>`:''}${areaTip}${roleTip}${ref}${citeLinks(a.id)}<div class="between wrap"><div class="row">${release(a)?btn('copy','复制已审对客口语','copy','link blueText',release(a).body):scopeTag(a)}${btn('fb','纠错反馈','message-square-plus','link subtle',a.id)}${actionFor(a)}${practiceLink(a)}</div>${compact?row(quickChips,btn('continue','进入多轮追问'+ic('arrow-right',15),'','link blueText')):index==conversation.length-1?row(release(a)?btn('follow','对客怎么说？','','chip','对客怎么说？'):'',btn('follow','展开步骤','','chip','展开步骤')):''}</div>${compactFollowForm}</div>`
}

function search(q){
 q=q.trim()
 if(!q)return nav('lib')
 const effM=(ctx.m&&ctx.m!='全部车型')?ctx.m:(focusCar()?.[0]||'全部车型')
 const ans=resolveAnswer(q,{m:effM,area:ctx.area});logAnswer(ans)
 nav('search',{q,ans,expanded:{}},view.p=='search')
}

function relatedVehicleQuickCardHtml(q,ans,hitList=[]){
 if(typeof VEHICLE_PROFILES==='undefined')return ''
 const cand=[]
 const pushM=m=>{
  if(!m||m==='通用'||m==='全车系'||m==='全部车型'||cand.includes(m))return
  const vp=VEHICLE_PROFILES[m]
  if(!vp)return
  if(typeof vehIsVisibleToFrontline==='function'&&!vehIsVisibleToFrontline(vp))return
  cand.push(m)
 }
 parseSeries(norm(q||''),{m:ctx.m}).forEach(pushM)
 if(ans?.id){
  const ad=doc(ans.id)
  if(ad){pushM(ad.m);(ad.cars||[]).forEach(pushM)}
 }
 if(ctx.m&&ctx.m!=='全部车型')pushM(ctx.m)
 hitList.slice(0,3).forEach(x=>{pushM(x.a.m);(x.a.cars||[]).forEach(pushM)})
 const picked=cand.slice(0,2)
 if(!picked.length)return ''
 return `<section class="panel sr-veh-strip" aria-label="关联车型快捷卡"><div class="between wrap" style="margin-bottom:8px"><div class="row" style="gap:6px">${ic('car-front',16,'blueText')}<b>关联车型快捷卡</b><small class="muted">展厅快查核心版型与续航口径</small></div>${btn('go','查看全部车型库 →','','link blueText','models')}</div><div class="sr-veh-grid">${picked.map(m=>{
  const vp=VEHICLE_PROFILES[m]||{}
  const vs=(typeof variants!=='undefined'?variants:[]).filter(v=>v[0]===m)
  const vIdx=typeof variants!=='undefined'?Math.max(0,variants.findIndex(v=>v[0]===m)):0
  const pt=typeof powertrainMeta==='function'?powertrainMeta(vp.powertrain):{short:'纯电'}
  const specLine=vs.length?vs.slice(0,3).map(v=>`${v[1]} ${v[4]}`).join(' · '):(vp.tagline||vp.bodyType||'')
  return `<div class="sr-veh-card"><div class="between wrap" style="gap:6px"><div class="row wrap" style="gap:6px"><b>${esc(m)}</b>${tag(vp.status||'在售主力',vp.status==='历史保有'?'gray':'teal')}${tag(pt.short||'纯电','blue')}</div><div class="row" style="gap:6px">${btn('openModel','车型档案','car-front','light slim',m)}${btn('compareV','车型对比','git-compare-arrows','outline slim',vIdx)}</div></div>${specLine?`<div class="muted" style="font-size:12.5px;margin-top:6px">${esc(specLine)}</div>`:''}${vp.sales?.redline?`<div class="sr-veh-rl">⚠️ ${esc(String(vp.sales.redline).slice(0,72))}</div>`:''}</div>`
 }).join('')}</div></section>`
}

function catalogTreePanel({selected='',docsPool=live(),canCreateFolder=false,showUnfiled=false}={}){
 const allKnownFIds=new Set(catalogTree().flatMap(g=>(g.children||[]).map(c=>c.id)))
 const unfiledCnt=showUnfiled?docsPool.filter(a=>!allKnownFIds.has(a.folder)).length:0
 const tree=catalogTree(),tq=norm(view.treeQ||'')
 const expandAll=!!tq
 return `<div class="panel folder-tree">
  <div class="between"><b style="white-space:nowrap">知识目录 (${docsPool.length})</b><div class="row" style="gap:4px">${selected?btn('pickFolder','全部','','link blueText',''):''}${canCreateFolder&&isOwner()?btn('newFolderModal','+ 新建','','link blueText'):''}</div></div>
  <div class="tree-search">${ic('search',14)}<input type="text" data-k="treeQ" value="${esc(view.treeQ||'')}" placeholder="按目录名称快速定位…"></div>
  <div class="tree-scroll">
   <button type="button" class="tree-parent ${!selected?'chosen':''}" data-a="pickFolder" data-v="" style="margin-bottom:6px"><span>全部有效知识</span><em>${docsPool.length}</em></button>
   ${tree.map(g=>{
   const gDocs=docsPool.filter(a=>g.children.some(c=>c.id==a.folder))
   const matchGroup=!tq||norm(g.name).includes(tq)
   const childrenHtml=g.children.map(c=>{
    const cDocs=docsPool.filter(a=>a.folder==c.id)
    if(tq&&!matchGroup&&!norm(c.name).includes(tq))return ''
    return `<div class="tree-child-row"><button type="button" class="tree-child ${selected==c.id?'chosen':''}" data-a="pickFolder" data-v="${esc(c.id)}"><span>${esc(c.name)}</span><em>${cDocs.length}</em></button>${canCreateFolder&&isOwner()?`<button type="button" class="tree-add-btn" data-a="pickTemplateInFolder" data-v="${esc(c.id)}" title="在此目录新建知识" aria-label="在${esc(c.name)}新建知识">+</button>`:''}</div>`
   }).join('')
   if(tq&&!matchGroup&&!childrenHtml)return ''
   const gOpen=expandAll||!treeCollapsed['g:'+g.id]
   return `<div class="tree-group"><div class="tree-parent-row"><button type="button" class="tree-caret" data-a="toggleTree" data-v="g:${g.id}" aria-label="展开或折叠">${gOpen?'▾':'▸'}</button><button type="button" class="tree-parent ${selected==g.id?'chosen':''}" data-a="pickFolder" data-v="${esc(g.id)}"><span>${esc(g.name)}</span><em>${gDocs.length}</em></button></div>${gOpen?childrenHtml:''}</div>`
  }).join('')||'<p class="muted" style="padding:12px;text-align:center">无匹配目录</p>'}
  ${showUnfiled&&unfiledCnt>0&&!tq?`<div class="tree-unfiled-wrap" style="margin-top:6px;padding-top:6px;border-top:1px dashed var(--line)"><button type="button" class="tree-parent tree-unfiled ${selected==='__UNFILED__'?'chosen':''}" data-a="pickFolder" data-v="__UNFILED__"><span>未归类 (${unfiledCnt})</span><em>${unfiledCnt}</em></button></div>`:''}</div>
 </div>`
}

function searchOrigCards(hits,q){
 const expanded=view.expanded||{}
 if(!hits.length)return empty('未检索到有效知识','可调整关键词或提交反馈',btn('gap','提交内容缺失','message-square-plus','primary',q))
 return hits.map(({a,hitField,snippetHtml})=>{
  const isOpen=!!expanded[a.id]
  return `<div class="origcard" id="orig-${a.id}"><div class="between wrap"><div class="row wrap">${tag(tplOf(a).badge,tplOf(a).color)}${tag(authorityMeta(a).badge,authorityMeta(a).color)}${tag('命中：'+hitField,'orange')}${scopeTag(a)}<b>${highlightText(a.title,q)}</b>${docTagBadgesHtml(a)}</div><div class="row">${btn('toggleOrig',isOpen?'收起正文':'展开正文',isOpen?'chevron-up':'chevron-down','outline slim',a.id)}${btn('doc','打开详情','arrow-up-right','light slim',a.id)}</div></div><div class="meta"><span>${esc(folderName(a.folder))}</span><i></i><span>场景：${esc(scenesLabelText(a))}</span><i></i><span>岗位：${esc(posShort(a))}</span><i></i><span>v${esc(a.v)} · ${esc(a.date)}</span></div><p class="excerpt">${snippetHtml||highlightText(a.answer,q)}</p>${a.redline?`<div class="redline-mini">合规红线：${highlightText(a.redline,q)}</div>`:''}${isOpen?`<div class="origexpand">${richRead(a)}</div>`:''}</div>`
 }).join('')
}

function library(){
 const {p,q='',d=-1,m='全部车型',pos='全部岗位',type='全部类型',gran='全部粒度',sceneFilter='',folder='',onlyPublic=false,onlyRedline=false,includeArchived=false,sort:rawSort}=view
 const zone=p=='zone',fav=p=='fav',recent=p=='recent',sr=p=='search'
 const sort=rawSort||(fav?'收藏顺序':recent?'浏览顺序':'最新发布')
 const useAi=db.cfg?.useAi!==false
 const basePool=includeArchived?db.docs.filter(a=>canRead(a)&&a.s!='draft'):live()
 const effectiveM=sr&&ctx.m&&ctx.m!='全部车型'?ctx.m:m
 let hitList=scored(q,{m:effectiveM,pos,type,gran,scene:sceneFilter,folder,onlyPublic,onlyRedline,d,pool:basePool,tagPath:view.tagPath})
 if(fav||recent){const ids=fav?db.fav:db.recent;hitList=ids.map(id=>hitList.find(x=>x.a.id==id)).filter(Boolean)}
 if(sort=='最多浏览')hitList.sort((a,b)=>b.a.hits-a.a.hits)
 if(sort=='最新发布')hitList.sort((a,b)=>b.a.date.localeCompare(a.a.date))
 const items=hitList.map(x=>x.a)
 const pg=paginate(items,'libPg',10)

 const modeBar=!sr?`<div class="between wrap panel lib-mode-bar" style="padding:10px 14px"><div class="row wrap" style="gap:6px">${btn('go','全部知识 ('+live().length+')','library','chip '+(p=='lib'?'selected':''),'lib')}${btn('go','我的收藏 ('+db.fav.filter(id=>valid(doc(id))).length+')','star','chip '+(fav?'selected':''),'fav')}${btn('go','最近浏览','clock-3','chip '+(recent?'selected':''),'recent')}</div><div class="row">${btn('fb','提交反馈','message-square-plus','outline slim')}</div></div>`:''

 const heads=zone?`<div class="zonebanner z${d}"><div><h1>${depts[d]}专区</h1><p>${['产品参数、商政权益、试驾规范与话术','交付准备、到店验车、数字钥匙与异常处理','车机排查、保养预约与备件协同','运营通知、门店晨会与知识治理'][d]}</p>${d===1?(valid(doc(102))?btn('doc','查看交付 SOP','book-open','primary',102):go('learn','进入学习中心','book-marked','primary')):go(['compare','','trouble','manage'][d],undefined,['git-compare-arrows','','wrench','files'][d],'primary')}</div>${art(d)}</div>`:sr?'':pageHead(names[p],'按目录与专区浏览知识文档（问具体问题推荐用顶部 AI 搜问）。',btn('go','打开 AI 搜问','sparkles','light slim','ai'))

 const searchTools=sr?`<div class="between wrap sr-tools-bar"><label class="row"><input type="checkbox" data-k="useAi" ${useAi?'checked':''}><b>同时开启 AI 总结</b></label><div class="row wrap" style="gap:8px"><span class="muted">搜问上下文（与 AI 搜问同步）：</span>${pick('aiM',['全部车型',...models],ctx.m,'限定车型')}${pick('area',AREAS,ctx.area,'切换地区贴士')}</div></div>`:''

 const folderTrail=()=>{
  if(!folder)return zone?depts[d]+'专区':fav?'我的收藏':recent?'最近浏览':'全部知识'
  const tree=catalogTree(),grp=tree.find(g=>g.id==folder)
  if(grp)return `${btn('pickFolder','全部知识','','link subtle','')} / <b>${esc(grp.name)}</b>`
  const sub=flatFolders().find(f=>f.id==folder)
  const parent=sub?tree.find(g=>g.id==sub.parent):null
  return `${btn('pickFolder','全部知识','','link subtle','')}${parent?' / '+btn('pickFolder',esc(parent.name),'','link subtle',parent.id):''} / <b>${esc(sub?.name||folderName(folder))}</b>`
 }

 let contentBody=''
 if(sr){
  const cited=hitList.findIndex(x=>x.a.id===view.ans?.id&&x.a.v===view.ans.v)
  view.citedPage=cited<0?null:Math.floor(cited/(+view.srPgSize||10))+1
  const srPg=paginate(hitList,'srPg',10)
  const skipDupBanner=useAi&&!!view.ans?.blocked
  contentBody=(skipDupBanner?'':blockedBannerHtml(q))+searchTools+(useAi?(!view.ans?.id||cited>=0?answerBox(view.ans,true):'<p>原引用已更新或不在当前筛选范围，请重新检索。</p>'):'')+relatedVehicleQuickCardHtml(q,view.ans,hitList)+`<section class="panel lib"><div class="between listbar" style="margin-top:0;border-top:0"><b>命中原文依据列表 <small>共 ${hitList.length} 条 · 点击「展开正文」就地核验</small></b>${pick('sort',['相关度','最新发布','最多浏览'],sort,'排序')}</div>${searchOrigCards(srPg.slice,q)}${srPg.barHtml}</section>`
 }else{
  const libSortOpts=[...(q?['相关度']:[]),fav?'收藏顺序':recent?'浏览顺序':'最新发布','最多浏览']
  const hasLibFilter=gran!=='全部粒度'||sceneFilter||onlyPublic||onlyRedline||includeArchived||folder||(m&&m!=='全部车型')||(pos&&pos!=='全部岗位')||(type&&type!=='全部类型')||(view.tagPath&&view.tagPath!=='全部专题标签')||!!q
  const granSelect=`<select class="lib-filter-sel" aria-label="按粒度筛选" data-k="gran"><option value="全部粒度" ${gran=='全部粒度'?'selected':''}>全部粒度</option>${Object.entries(GRANULARITIES).map(([k,v])=>`<option value="${k}" ${gran==k?'selected':''}>${esc(v.short)}</option>`).join('')}</select>`
  const sceneSelect=`<select class="lib-filter-sel" aria-label="按场景筛选" data-k="sceneFilter"><option value="" ${!sceneFilter?'selected':''}>全部场景</option>${KNOWLEDGE_SCENES.map(s=>`<option value="${esc(s.id)}" ${sceneFilter===s.id?'selected':''}>${esc(s.label)}</option>`).join('')}</select>`
  contentBody=`<div class="liblayout ${view.mobTreeOpen?'mob-tree-open':''}"><button type="button" class="outline slim mob-tree-toggle" data-a="toggleMobTree">${ic('list-tree',14)} ${view.mobTreeOpen?'收起目录筛选':'目录筛选'}${folder?'（已选：'+esc(folderName(folder))+'）':''}</button>${catalogTreePanel({selected:folder,docsPool:basePool})}<section class="panel lib"><div class="filters lib-filters-box">${btn('toggleMobLibFilter',view.mobFilterOpen?'收起筛选 ▴':'筛选 ▾','sliders-horizontal','outline slim mob-filter-toggle')}<div class="lib-sub-filters ${view.mobFilterOpen?'is-open':''}"><div class="row wrap lib-chip-row">${btn('togglePublic','💬 可对客','','chip '+(onlyPublic?'selected':''))}${btn('toggleRedline','⚠️ 含红线','','chip '+(onlyRedline?'selected':''))}${btn('toggleIncludeArchived','📦 含历史归档','','chip '+(includeArchived?'selected':''))}${hasLibFilter?btn('resetLibFilters','重置筛选','rotate-ccw','link filter-reset-btn',''):''}</div><div class="row wrap lib-select-row">${granSelect}${sceneSelect}${pickTree('m',CAR_TREE,m,'全部车型','按车型筛选')}${pickTree('pos',POS_TREE,pos,'全部岗位','按岗位筛选')}${pick('type',['全部类型',...Object.keys(types)],type,'按类型筛选')}<select class="lib-filter-sel lib-tag-sel" aria-label="按专题标签筛选" data-k="tagPath">${['全部专题标签',...tagTreeFlatOptions().map(o=>o.path)].map(k=>`<option value="${esc(k)}" ${(view.tagPath||'全部专题标签')===k?'selected':''}>${esc(k)}</option>`).join('')}</select></div></div></div><div class="between listbar"><div class="row wrap" style="gap:6px;align-items:center"><span>${folderTrail()}</span><small class="muted">共 ${items.length} 条${includeArchived?'（含历史归档）':'（仅生效中）'}</small></div>${pick('sort',libSortOpts,sort,'排序')}</div>${listDocs(pg.slice,q)}${pg.barHtml}</section></div>`
 }
 return heads+modeBar+searchForm(q)+contentBody
}

function resolveDocViewSource(source){
 if(VIEW_SOURCES.includes(source))return source
 const p=view?.p
 if(p==='ai'||p==='search')return 'AI搜问'
 if(p==='home')return '首页推荐'
 if(p==='mySignoff'||p==='signoff')return '定向必签'
 if(['learn','course','projects','projectForm','coach'].includes(p))return '学习项目'
 return '知识中心'
}
function nextViewLogId(logs=db.viewLogs||[]){
 const max=logs.reduce((m,l)=>{const n=parseInt(String(l.id||'').replace(/^VL-/,''),10);return Number.isFinite(n)&&n>m?n:m},0)
 return 'VL-'+String(max+1).padStart(3,'0')
}
function recordDocView(docId,source,opt={}){
 const a=doc(docId)
 if(!a||typeof db==='undefined')return null
 const src=VIEW_SOURCES.includes(source)?source:'知识中心'
 const dayStr=today()
 const now=new Date()
 const at=dayStr+' '+String(now.getHours()).padStart(2,'0')+':'+String(now.getMinutes()).padStart(2,'0')
 if(!Array.isArray(db.viewLogs))db.viewLogs=[]
 const person=+db.person
 // 同人同篇同日合并：views += 1，并刷新最新时间 / 版本 / 来源
 // 采用不可变更新（新建记录对象替换原数组项），避免外部/调用方持有的旧快照被原地篡改，也便于变更追溯
 const existingIdx=db.viewLogs.findIndex(l=>+l.person===person&&+l.docId===+a.id&&String(l.at||'').slice(0,10)===dayStr)
 let rec
 if(existingIdx>=0){
  const prev=db.viewLogs[existingIdx]
  rec={...prev,views:(+prev.views||1)+1,at,docVersion:a.v,source:src}
  db.viewLogs[existingIdx]=rec
 }else{
  rec={id:nextViewLogId(db.viewLogs),person,docId:+a.id,docVersion:a.v,at,source:src,views:1}
  db.viewLogs.unshift(rec)
 }
 if(!opt.silent)save()
 return rec
}
function readDoc(id,source){
 const a=doc(id)
 if(!a||!canRead(a))return toast('无权查看该知识')
 if(!valid(a)&&!view.includeArchived)return toast(a?.recalled?'该知识已熔断下架，严禁继续引用':isPendingEffective(a)?'该知识将于 '+a.start+' 生效，暂未对一线开放':'该知识已归档或过期（可在知识库勾选「含历史归档」查看）')
 const src=resolveDocViewSource(source)
 if(valid(a)){
  const sameOpen=view.p==='detail'&&+view.id===+a.id&&(view.docSource||'知识中心')===src
  db.recent=[a.id,...db.recent.filter(i=>i!==a.id)].slice(0,30);a.hits++;db.stats.read++
  if(!sameOpen)recordDocView(a.id,src,{silent:true})
  if(typeof markProjectDocRead==='function')markProjectDocRead(a.id)
  save()
 }
 nav('detail',{id:a.id,city:ctx.area,allowArchived:!!view.includeArchived,docSource:src})
}

function actionFor(a){
 const t=a.id==102?'check':[101,112,113,119,126].includes(a.id)?'compare':a.d==2?'trouble':''
 if(t=='compare')return btn('compareV','车型对比','arrow-up-right','link blueText',focusCar()?.[0]==a.m?db.focus:Math.max(0,variants.findIndex(v=>v[0]==a.m)))
 if(t=='trouble'){const index=issues.findIndex(x=>x.id==a.id);return index<0?'':btn('diagnose','服务排查','arrow-up-right','link blueText',index)}
 return t?go(t,names[t],'arrow-up-right','link blueText'):''
}

function steps(a){
 return (a.steps||[]).filter(Boolean).map((s,i)=>{let [title,...rest]=s.split('｜');return `<div class="step"><em>${i+1}</em><div><b>${esc(title)}</b><p>${esc(rest.join('｜'))}</p></div></div>`}).join('')
}

function cityNoteModal(id){
 openModal('添加城市贴士',`<form data-f="addCityNote"><input type="hidden" name="id" value="${id}">${field('选择城市',select('city',AREAS.slice(1),'上海'))}${field('贴士内容 *',area('note','','例如：上海地补需核验沪牌额度及开票日期窗口。',4))}<button class="primary full spacing">保存</button></form>`)
}
function saveCityNote(f){
 const a=doc(f.id)
 if(!a||!canEdit(a)||!f.note.trim())return toast('请填写城市贴士内容')
 a.regionNotes||={};a.regionNotes[f.city]=f.note.trim();save();closeModal();render(true);toast('已更新 '+f.city+' 本地贴士，主文档保持唯一口径')
}

function articleBodyHtml(a,inlineWiki=false){
 const tpl=tplOf(a)
 const importBadge=a.importInfo?tag((a.importInfo.kind==='feishu'?'🔗 引用飞书':'📄 导入原件')+' · '+a.importInfo.name.slice(0,18),'blue'):''
 const effSpan=(a.start?('生效 '+a.start+' ~ '):'')+(a.end?('有效至 '+a.end):'长期有效')
 const hasTopAnswer=!!(a.answer&&String(a.answer).trim())
 const topSummary=hasTopAnswer?`<div class="doc-summary-card"><div class="doc-summary-hd"><span>💡</span><b>核心结论 / 摘要</b></div><p class="pre">${esc(a.answer.trim())}</p></div>`:''
 const isTsDoc=isTroubleshootDoc(a)
 const tsHtml=isTsDoc?renderTroubleshootPanelHtml(a,'detail:'+a.id):''
 const card=release(a)
 const customBlocks=isTsDoc?(a.blocks||[]).filter(b=>!['适用现象与应急提示','分步排查说明','对客话术与红线边界','事件背景与环境'].includes(b.label)&&contentText(b.html||'').trim()):[]
 const bodyHtml=isTsDoc
  ?(customBlocks.length?`<details class="ts-extra-body-wrap" style="margin-top:12px;background:#f8fafc;border:1px solid #e2e8f0;border-radius:8px;padding:10px 12px"><summary style="cursor:pointer;color:var(--muted);font-size:12.5px;font-weight:600">▸ 查看补充说明</summary><div style="margin-top:8px">${customBlocks.map(b=>b.html).join('')}</div></details>`:'')
  :richRead(a,'article')
 const hasSayInBody=/data-doc-sec="say"/.test(bodyHtml)
 const quickRelBtn=actionFor(a)
 return `<article class="panel article"><div class="between wrap article-hd-bar">${row(tag(tpl.badge,tpl.color),tag(authorityMeta(a).label,authorityMeta(a).color),tag(folderName(a.folder),'blue'),scopeTag(a),importBadge)}<div class="row art-head-acts" style="flex-wrap:nowrap;flex-shrink:0">${favBtn(a)}${inlineWiki?btn('doc','全屏打开','maximize-2','outline slim',a.id):''}${canEdit(a)?(a.archived?btn('restoreArchived','恢复为草稿','rotate-ccw','outline slim',a.id):row(btn('edit','去知识管理编辑 ↗','arrow-up-right','outline slim',a.id),btn('recall','熔断下架','triangle-alert','danger slim',a.id))):''}</div></div>
 <h1>${esc(a.title)}</h1>
 <div class="muted">KB-${a.id} · ${esc(tpl.name)} · ${esc(a.owner)} · 车型：${esc((a.cars||[a.m]).join('/'))} · ${esc(effSpan)} · v${esc(a.v)} · 下次复核：${esc(a.nextReviewAt||'—')} · ${a.hits} 次浏览${a.down?' · 👎 '+a.down:''}</div>
 ${docTagPaths(a).length?`<div class="row wrap" style="gap:6px;align-items:center;margin-top:8px"><small class="muted">专题标签：</small>${docTagBadgesHtml(a)}</div>`:''}
 ${isStale(a)?`<div class="warn"><div class="between wrap"><span>本知识已超过计划复核日（${esc(a.nextReviewAt)}），请确认口径是否仍然有效。</span>${canEdit(a)?btn('confirmFresh','确认仍有效','check','outline slim',a.id):''}</div></div>`:''}
 ${topSummary}
 ${tsHtml}
 ${bodyHtml}
 <div class="row articlebar articlebar-split"><div class="row articlebar-group art-fb-group">${btn('helpful',db.likes.includes(a.id)?'已标记有用':'👍 有帮助','thumbs-up',db.likes.includes(a.id)?'light':'outline',a.id)}${btn('dislike','👎 没帮助','thumbs-down',(db.dislikes||[]).includes(a.id)?'danger':'outline',a.id)}${btn('fb','纠错 / 合规举报','triangle-alert','outline',a.id)}</div><div class="row articlebar-group art-act-group">${btn('consult','基于本文追问','sparkles','primary',a.id)}${card&&!hasSayInBody?btn('customer','对客展示','expand','outline',a.id):''}${quickRelBtn}${isHQ()&&signSource(a)?btn('openSignCreate','发起定向必签','badge-check','light',a.id):''}</div></div>
 ${typeof learnLinks==='function'?learnLinks(a):''}
 ${(()=>{const fbList=db.tickets.filter(t=>t.doc==a.id),showAll=!!view.showAllFb,shown=showAll?fbList:fbList.slice(0,4);return fbList.length?`<section class="subcard spacing"><div class="between wrap"><b>💬 互动反馈与处理进展 (${fbList.length})</b>${fbList.length>4?btn('toggleShowAllFb',showAll?'收起部分反馈':'展开全部 '+fbList.length+' 条','','link blueText'):''}</div><div style="margin-top:6px;display:flex;flex-direction:column;gap:6px">${shown.map(t=>`<div style="padding:7px 9px;border-radius:8px;background:#f8fafc;border:1px solid #e2e8f0;font-size:12.5px"><div class="between"><span>${tag(t.state,t.state=='已解决'?'teal':'orange')} <b>${esc(t.by)}</b> · ${esc(t.date)}</span><small class="muted">已推送发布人：${esc(a.owner)}</small></div><p style="margin:4px 0 0">${esc(t.msg)}</p>${t.response?`<p style="margin:4px 0 0;color:#0a7c66">处理答复：${esc(t.response)}</p>`:''}</div>`).join('')}</div></section>`:''})()}
 </article>`
}

function article(){
 const a=doc(view.id)
 const isHist=a&&canRead(a)&&!valid(a)&&view.allowArchived
 if(!valid(a)&&!isHist){
  const canSuggestRep=a&&canRead(a)&&(isExpired(a)||a.recalled||a.archived)
  const rep=canSuggestRep?replacementDocOf(a):null
  const acts=row(
   rep?btn('doc',`查看当期有效口径：《${esc(rep.title)}》→`,'arrow-right','primary',rep.id):'',
   canSuggestRep?btn('gap','催总部补充替代方案','message-square-plus','outline',a.title+' 替代方案咨询'):'',
   go('lib','查看其他知识','',rep?'outline':'primary')
  )
  return empty('内容暂不可用','该知识尚未生效、已过期、已熔断下架或不在当前角色可见范围内。',acts)
 }
 const tpl=tplOf(a)
 const projRefs=projectRefsForDoc(a.id)
 const sub=flatFolders().find(f=>f.id==a.folder)
 const parent=sub?catalogTree().find(g=>g.id==sub.parent):null
 const sameFolderDocs=live().filter(x=>x.id!=a.id&&x.folder==a.folder)
 const srcLabels={lib:'← 返回知识库',search:'← 返回搜索结果',ai:'← 返回 AI 搜问',home:'← 返回工作台',mySignoff:'← 返回我的必签',learn:'← 返回我的学习',manage:'← 返回知识库管理',models:'← 返回车型详情',vehDetail:'← 返回车型详情',coach:'← 返回情景演练',course:'← 返回课程详情',fav:'← 返回我的收藏',recent:'← 返回最近浏览',zone:'← 返回业务专区',signoff:'← 返回必签管理',tasks:'← 返回任务中心'}
 const lastP=stack.length?stack[stack.length-1]?.p:''
 const backText=(lastP&&lastP!=='detail'&&lastP!=='edit')?(srcLabels[lastP]||(names[lastP]&&maySeePage(lastP)?'← 返回'+names[lastP]:'')):''
 const backBtn=backText?btn('articleBack',backText,'','link blueText',lastP):btn('articleBack','← 返回知识库','','link blueText','lib')
 const crumb=`<div class="between wrap panel article-crumb" style="padding:10px 16px;margin-bottom:14px"><div class="row wrap" style="gap:6px;font-size:13px">${backBtn}${parent?'<span class="muted">/</span>'+btn('openFolderInLib',esc(parent.name),'','link subtle',parent.id):''}${sub?'<span class="muted">/</span>'+btn('openFolderInLib',esc(sub.name),'','link subtle',sub.id):''}</div><small class="muted">KB-${a.id} · v${esc(a.v)}</small></div>`
 const histRep=isHist?replacementDocOf(a):null
 const histBanner=isHist?`<div class="dangerbox" style="margin-bottom:14px"><b>${a.recalled?'🚨 历史熔断下架文档':'⚠️ 历史过期 / 已归档文档'}</b><p style="margin-top:4px">${a.recalled?'该文档已熔断下架（'+esc(a.recallReason)+'），仅供内部追溯查阅，严禁对客引用！':'该文档已过期或归档，仅供内部查阅老款/历史口径，请勿作为当前政策向客户承诺。'}</p><div class="row wrap" style="gap:8px;margin-top:8px">${histRep?btn('doc',`查看当期有效口径：《${esc(histRep.title)}》→`,'arrow-right','primary slim',histRep.id):''}${btn('gap','催总部补充替代方案','message-square-plus','outline slim',a.title+' 替代方案咨询')}</div></div>`:''
 return crumb+histBanner+`<div class="split">${articleBodyHtml(a,false)}
 <div class="column">
 ${section('适用条件与来源',`<dl>${[['知识编号','KB-'+a.id],['知识类型',tpl.name],['应用场景',scenesLabelText(a)],['权威度',authorityMeta(a).label],...(projRefs.length?[['消费去向','学堂项目：'+projRefs.map(p=>p.id+' '+p.name).join('、')]]:[]),['归属目录',folderName(a.folder)],...(docTagPaths(a).length?[['专题标签',docTagPaths(a).join('；')]]:[]),['适用车型',(a.cars||[a.m]).join(' / ')],['可见与适用岗位',posSummary(a)],['生效时间',a.start||'立即生效'],['失效时间',a.end||'长期有效'],['权威依据',a.importInfo?(a.importInfo.kind==='feishu'?'飞书文档 · '+a.importInfo.name:a.importInfo.name):(a.ref||'—')]].map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>${(()=>{const kpIds=[...(a.kps||[])].filter(Boolean);return `<div class="doc-kp-rel-box" style="margin-top:10px;padding-top:10px;border-top:1px dashed var(--line)"><div class="between" style="margin-bottom:6px"><b style="font-size:12.5px">关联知识点 (KP)</b><small class="muted">${kpIds.length} 个</small></div>${kpIds.length?`<div class="row wrap" style="gap:6px">${kpIds.map(kid=>{const k=(db.kps||[]).find(x=>x.id===kid);const lbl=k?k.id+' · '+String(k.name||'').slice(0,8):kid;return maySeePage('kp')?btn('openKp',lbl,'network','outline slim kp-rel-chip',kid,'前往知识点备料与出题'):tag(lbl,'purple')}).join('')}</div>`:'<small class="muted">暂未绑定知识点</small>'}</div>`})()}${citeLinks(a.id)}${canEdit(a)?row(btn('versions','版本记录','history','outline',a.id),isExpiring(a)?btn('renew30','续期 30 天','calendar-clock','light',a.id):'',isHQ()&&!isRestricted(a)&&!a.internalOnly&&authorityOf(a)!=='experience'&&!release(a)?btn('publicEdit','制作对外卡片','plus','outline',a.id):''):''}`)}
 ${section(`同目录知识 (${sameFolderDocs.length+1})`,sameFolderDocs.slice(0,5).map(x=>btn('doc',esc(x.title)+ic('chevron-right',16),'','lineitem',x.id)).join('')||'<p class="muted">该目录下暂无其他条目</p>',sub?btn('openFolderInLib','查看本目录全部 →','','link blueText',sub.id):'')}
 ${section('相似问与检索词',`<div class="row spacing">${(a.tags||'').split(/\s+/).filter(Boolean).map(x=>tag(x)).join('')}</div>${isHQ()&&!isRestricted(a)?btn('json','查看结构化数据','scan-text','link blueText',a.id):''}`)}
 </div></div>`
}

function chat(){
 return `<div class="chat"><div class="between wrap">${row(pick('aiM',['全部车型',...models],ctx.m,'限定车型'),pick('area',AREAS,ctx.area,'限定地区'))}${btn('clearChat','新对话','plus','outline')}</div>
 <div id="thread">${conversation.length?conversation.map((a,i)=>`<div class="bubble">${esc(a.q)}</div>${answerBox(a,false,i)}`).join(''):`<div class="intro"><span class="blueText">${aiIcon(45)}</span><h1>有什么可以帮你？</h1><p>基于已审知识库作答：自动拦截过期/熔断政策、支持两代防错追问、提示合规红线与城市贴士。</p><div class="suggestions">${popular.slice(0,6).map(s=>btn('ask',s+ic('arrow-up-right',16),'','outline',s)).join('')}</div></div>`}</div>
 <div class="chatfoot"><form class="qbox" data-f="ask">${aiIcon()}<input id="chatinput" name="q" placeholder="${conversation.length?'继续追问，例如“对客怎么说？”“具体步骤是什么？”':'试试问“10月免息还能用吗？”或“20寸轮毂续航”……'}" autocomplete="off"><button class="primary" aria-label="发送">${ic('arrow-up',21)}</button></form><small>AI 回答仅供参考 · 请对照原文引用核验 · 过期/下架政策自动强制拦截</small></div></div>`
}
function toEnd(){const t=$('#thread');if(t)t.scrollTop=t.scrollHeight}
function isTroubleshootDoc(a){
 return Boolean(a&&tplOf(a).id==='troubleshoot')
}
const TS_MAX_VIDEO_BYTES=8*1024*1024
const TS_MAX_VIDEO_DATA_LEN=Math.ceil(TS_MAX_VIDEO_BYTES*4/3)+64
function isSafeTsVideoSrc(src){
 const s=String(src||'').trim()
 if(/^data:video\/(?:mp4|webm);base64,[a-z0-9+/=]+$/i.test(s)){
  return s.length<=TS_MAX_VIDEO_DATA_LEN
 }
 return /^https:\/\/[^\s"'<>]+\.(mp4|webm)(\?[^\s"'<>]*)?$/i.test(s)
}
function getTsData(a){
 if(!a)return {emergencyText:'',q1:null,q2:null,steps:[]}
 const raw=a.troubleshoot||(a.tpl==='troubleshoot'?{emergencyText:a.answer||'按规则执行 30 秒应急对客告知与初步判定。',steps:[{id:'st1',title:'初始检查步骤',script:a.say||'请向客户说明处理要求。',why:'初步确认情况。',scope:'all'}]}:{})
 const steps=Array.isArray(raw.steps)?raw.steps:(Array.isArray(a.steps)?a.steps.map((st,idx)=>({id:'st_'+idx,title:String(st).split('｜')[0]||'步骤 '+(idx+1),script:String(st).split('｜')[1]||'',why:'标准动作',scope:'all'})):[])
 return {...raw,steps}
}
function tsScopeBadgeText(ts,step){
 const sc=step?.scope||'all'
 if(sc==='all')return '全场景通用'
 if(sc==='all_q1'){
  const q1Name=String(ts?.q1?.label||'问1').replace(/(系统|类型)$/,'')||String(ts?.q1?.label||'问1')
  const q2l=ts?.q2?.options?.find(o=>o.id===step.q2)?.label
  return q2l?`同步全部${q1Name} · ${q2l}`:`同步全部${q1Name}`
 }
 const q1l=ts?.q1?.options?.find(o=>o.id===step.q1)?.label
 const q2l=ts?.q2?.options?.find(o=>o.id===step.q2)?.label
 return [q1l,q2l].filter(Boolean).join(' × ')||'仅当前组合独有'
}
function getTsMatchedSteps(ts,q1Val,q2Val){
 const allSteps=Array.isArray(ts?.steps)?ts.steps:[]
 const matched=allSteps.filter(s=>{
  const sc=s.scope||'all'
  if(sc==='all')return true
  if(sc==='all_q1'){
   if(!ts?.q2)return true
   return !s.q2||s.q2===q2Val
  }
  const matchQ1=!ts?.q1||!s.q1||s.q1===q1Val
  const matchQ2=!ts?.q2||!s.q2||s.q2===q2Val
  return matchQ1&&matchQ2
 })
 const rankOf=s=>{
  const sc=s.scope||'all'
  if(sc==='this')return 0
  if(sc==='all_q1')return 1
  return 2
 }
 return matched.map((s,i)=>({s,i,r:rankOf(s)})).sort((a,b)=>a.r-b.r||a.i-b.i).map(x=>x.s)
}
function inferDefaultTsFacets(ts,queryText=''){
 const q=String(queryText||'').toLowerCase()
 const kwMap={
  ios:['iphone','苹果','ios'],
  mi:['小米','红米','澎湃','hyperos'],
  hw:['华为','鸿蒙','harmony'],
  android:['安卓','android','三星','oppo','vivo'],
  unlock:['不解锁','打不开','无法解锁','靠近'],
  bind:['换机','绑定','重绑','连不上'],
  share:['共享','家人','分享'],
  home:['家充','家用','私桩'],
  super:['超充','自营','小米桩'],
  third:['第三方','国网','特来电','星星','快充站'],
  trip:['跳枪','中断','停充','中途'],
  lock:['拔不下来','拔不出','卡住','锁死','拉环','拔枪']
 }
 const pickOpt=facet=>{
  const opts=facet?.options||[]
  if(!opts.length)return null
  if(q){
   const direct=opts.find(o=>o.label&&q.includes(String(o.label).toLowerCase()))
   if(direct)return direct.id
   const aliased=opts.find(o=>(kwMap[o.id]||[]).some(k=>q.includes(k)))
   if(aliased)return aliased.id
  }
  return opts[0].id
 }
 return {q1:pickOpt(ts?.q1),q2:pickOpt(ts?.q2)}
}
function findTsDocBySessionKey(key){
 if(!key)return view.data||null
 const parts=String(key).split(':')
 const lastId=parts[parts.length-1]
 if(lastId&&/^\d+$/.test(lastId)){
  return doc(+lastId)||byId(+lastId)||view.data||null
 }
 return view.data||null
}
function buildTsTraceText(a,ts,session,matchedSteps){
 const q1Label=ts?.q1?(ts.q1.options?.find(o=>o.id===session.q1)?.label||'全部'):''
 const q2Label=ts?.q2?(ts.q2.options?.find(o=>o.id===session.q2)?.label||'全部'):''
 const facetSummary=[q1Label,q2Label].filter(Boolean).join(' × ')||'全场景'
 const stepTraces=(matchedSteps||[]).map((s,idx)=>{
  const status=session.doneSteps?.[s.id]?'[已验证正常]':session.skippedSteps?.[s.id]?'[已按分支跳过]':session.abnSteps?.[s.id]?'[标记异常]':'[待排查]'
  const note=session.noteMap?.[s.id]?`(备注:${session.noteMap[s.id]})`:''
  return `${idx+1}.${s.title}${status}${note}`
 }).join(' -> ')
 const ver=a?.v?'v'+a.v:'v1.0'
 return `【排障轨迹摘要】文档：${a?.title||'排障引导'}（${ver}） | 条件：${facetSummary} | 步骤：${stepTraces||'无'}`
}
function renderTsPresetSvg(preset,large=false){
 const sizeStyle=large?'width:100%;max-height:70vh;':'width:100%;max-height:160px;'
 if(preset==='ios_loc'){
  return `<svg viewBox="0 0 320 160" class="ts-preset-svg" style="${sizeStyle}background:#f0f7ff;border-radius:8px;border:1px solid #bfdbfe"><rect x="10" y="10" width="300" height="140" rx="8" fill="#ffffff" stroke="#93c5fd" stroke-width="1.5"/><text x="25" y="35" font-size="13" font-weight="bold" fill="#1e40af">iOS 权限与定位服务设置指引</text><rect x="25" y="48" width="270" height="30" rx="5" fill="#eff6ff" stroke="#ef4444" stroke-width="1.2" stroke-dasharray="4 2"/><text x="35" y="68" font-size="12" fill="#1e3a8a">蓝牙 (Bluetooth): 始终允许 [已开启 ✓]</text><rect x="25" y="85" width="270" height="30" rx="5" fill="#eff6ff" stroke="#ef4444" stroke-width="1.2" stroke-dasharray="4 2"/><text x="35" y="105" font-size="12" fill="#1e3a8a">位置权限 (Location): 使用期间及后台 [始终 ✓]</text><rect x="25" y="122" width="270" height="22" rx="4" fill="#dbeafe"/><text x="35" y="137" font-size="11" fill="#1d4ed8">提示：后台App刷新保持开启以确保低功耗蓝牙广播</text></svg>`
 }
 if(preset==='mi_bat'){
  return `<svg viewBox="0 0 320 160" class="ts-preset-svg" style="${sizeStyle}background:#f0fdf4;border-radius:8px;border:1px solid #bbf7d0"><rect x="10" y="10" width="300" height="140" rx="8" fill="#ffffff" stroke="#86efac" stroke-width="1.5"/><text x="25" y="35" font-size="13" font-weight="bold" fill="#166534">系统省电策略与后台保活设置</text><rect x="25" y="50" width="270" height="36" rx="5" fill="#f0fdf4" stroke="#ef4444" stroke-width="1.2" stroke-dasharray="4 2"/><text x="35" y="72" font-size="12" fill="#15803d">省电策略：设置为「无限制 / 允许后台运行」</text><rect x="25" y="95" width="270" height="36" rx="5" fill="#f0fdf4"/><text x="35" y="117" font-size="12" fill="#15803d">自启动权限：开启允许系统后台自启动握手</text></svg>`
 }
 if(preset==='nfc_card'){
  return `<svg viewBox="0 0 320 160" class="ts-preset-svg" style="${sizeStyle}background:#fff7ed;border-radius:8px;border:1px solid #fed7aa"><rect x="10" y="10" width="300" height="140" rx="8" fill="#ffffff" stroke="#fdba74" stroke-width="1.5"/><text x="25" y="35" font-size="13" font-weight="bold" fill="#9a3412">实体 NFC 卡片贴卡解绑与验卡区域</text><rect x="25" y="50" width="130" height="85" rx="6" fill="#ffedd5" stroke="#f97316"/><text x="40" y="85" font-size="12" font-weight="bold" fill="#c2410c">NFC 钥匙卡</text><text x="40" y="105" font-size="11" fill="#ea580c">贴近 B 柱感应区</text><rect x="170" y="50" width="125" height="85" rx="6" fill="#f8fafc" stroke="#ef4444" stroke-width="1.5" stroke-dasharray="4 2"/><text x="182" y="85" font-size="12" font-weight="bold" fill="#475569">B 柱感应区 📶</text><text x="182" y="105" font-size="11" fill="#64748b">停留 1-2 秒响应</text></svg>`
 }
 if(preset==='charge_ring'){
  return `<svg viewBox="0 0 320 160" class="ts-preset-svg" style="${sizeStyle}background:#faf5ff;border-radius:8px;border:1px solid #e9d5ff"><rect x="10" y="10" width="300" height="140" rx="8" fill="#ffffff" stroke="#c084fc" stroke-width="1.5"/><text x="25" y="35" font-size="13" font-weight="bold" fill="#6b21a8">充电口指示灯环状态与锁止位置</text><circle cx="80" cy="95" r="32" fill="#f3e8ff" stroke="#a855f7" stroke-width="3"/><circle cx="80" cy="95" r="18" fill="#9333ea"/><text x="130" y="75" font-size="12" font-weight="bold" fill="#7e22ce">🔵 蓝色呼吸：正在建立握手</text><text x="130" y="98" font-size="12" font-weight="bold" fill="#15803d">🟢 绿色长亮：正常充电中</text><text x="130" y="121" font-size="12" font-weight="bold" fill="#b91c1c">🔴 红色闪烁：未插紧或拔枪未解锁</text></svg>`
 }
 return ''
}
function renderTsDemoVideo(preset,stepId,sessionKey,frames=[]){
 if(!view.tsDemoState)view.tsDemoState={}
 const key=sessionKey+':'+stepId
 const st=view.tsDemoState[key]||{activeIdx:0,playing:false}
 view.tsDemoState[key]=st
 const frameList=Array.isArray(frames)&&frames.length?frames:(preset==='nfc_unlock'?['帧 1：拿出实体 NFC 卡片','帧 2：对准主驾 B 柱感应区','帧 3：刷卡车辆蜂鸣解锁']:preset==='ios_perm'?['帧 1：打开手机系统设置','帧 2：找到 App 允许蓝牙/定位','帧 3：返回 App 自动恢复连接']:['帧 1：打开后备箱右侧检修盖','帧 2：找到绿色应急解锁拉环','帧 3：匀速轻拉拉环拔下充电枪'])
 const safeIdx=Math.max(0,Math.min(frameList.length-1,st.activeIdx||0))
 const curFrame=frameList[safeIdx]||frameList[0]
 return `<div class="ts-demo-card" style="border:1px solid var(--line);border-radius:8px;padding:10px;background:var(--panel,#f8fafc);margin:8px 0">
  <div class="between wrap" style="gap:6px;margin-bottom:6px">
   <b style="font-size:12.5px;color:var(--brand,#2563eb)">🎬 离线步骤演示动画 (${safeIdx+1}/${frameList.length})</b>
   <button type="button" class="btn outline slim" data-a="tsDemoPlay" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(stepId)}" data-ts-total="${frameList.length}">${st.playing?'⏸ 暂停演示':'▶ 播放下一帧'}</button>
  </div>
  <div style="background:#0f172a;color:#f8fafc;padding:20px;border-radius:6px;text-align:center;font-size:13.5px;min-height:75px;display:flex;align-items:center;justify-content:center;box-shadow:inset 0 0 10px rgba(0,0,0,0.5)">
   <span>${esc(curFrame)}</span>
  </div>
  <div class="row wrap" style="gap:4px;margin-top:6px;justify-content:center">
   ${frameList.map((f,idx)=>`<button type="button" class="ts-chip ${safeIdx===idx?'is-active':''}" data-a="tsDemoPlay" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(stepId)}" data-ts-frame="${idx}" data-ts-total="${frameList.length}" style="font-size:11px;padding:2px 8px">${idx+1}</button>`).join('')}
  </div>
 </div>`
}
function renderTsMediaHtml(item,stepId,sessionKey){
 if(!item)return ''
 if(item.kind==='demo_video'||item.preset){
  if(item.kind==='demo_video')return renderTsDemoVideo(item.preset,stepId,sessionKey,item.frames)
  const svg=renderTsPresetSvg(item.preset)
  if(svg)return `<div class="ts-media-wrap" style="margin:8px 0"><div class="ts-preset-click" data-a="tsPreviewMedia" data-ts-preset="${esc(item.preset)}" data-ts-title="${esc(item.title||item.desc||'内置红框指引图卡')}" style="cursor:pointer" title="点击放大预览图卡">${svg}</div><div class="ts-media-lbl muted" style="font-size:11.5px;margin-top:2px">${esc(item.title||item.desc||'点击可放大预览图卡')}</div></div>`
 }
 if(item.kind==='image'&&item.src){
  const src=String(item.src).trim()
  const okSrc=/^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[a-z0-9+/=]+$/i.test(src)||/^https:\/\/[^\s"'<>]+$/i.test(src)
  if(!okSrc)return ''
  return `<div class="ts-media-wrap" style="margin:8px 0"><img src="${esc(src)}" alt="${esc(item.title||'')}" data-a="tsPreviewMedia" data-v="${esc(src)}" data-ts-title="${esc(item.title||item.desc||'图片预览')}" style="max-width:100%;max-height:220px;border-radius:8px;cursor:pointer;object-fit:cover;border:1px solid var(--line)"><div class="ts-media-lbl muted" style="font-size:11.5px;margin-top:2px">${esc(item.title||item.desc||'点击可放大预览图卡')}</div></div>`
 }
 if(item.kind==='video'&&item.src){
  const src=String(item.src).trim()
  if(isSafeTsVideoSrc(src)){
   return `<div class="ts-media-wrap" style="margin:8px 0"><video controls playsinline preload="metadata" style="max-width:100%;max-height:240px;border-radius:8px;width:100%" src="${esc(src)}"></video><div class="ts-media-lbl muted" style="font-size:11.5px;margin-top:2px">${esc(item.title||'操作演示视频')}</div></div>`
  }
  if(/^https:\/\/[^\s"'<>]+$/i.test(src)){
   return `<div class="ts-media-wrap" style="margin:8px 0;padding:10px;border:1px solid var(--line);border-radius:8px;background:var(--panel,#f8fafc)"><div class="between"><b>📹 ${esc(item.title||'操作演示视频')}</b><a href="${esc(src)}" target="_blank" rel="noopener noreferrer" class="btn outline slim">打开视频外链 ↗</a></div></div>`
  }
 }
 return ''
}
function renderTroubleshootPanelHtml(a,sessionKey='detail:'+a.id,opts={}){
 const ts=getTsData(a)
 const allSteps=ts.steps||[]
 const isRo=!!opts.readOnly
 if(isRo){
  const q1Summary=ts.q1?`${ts.q1.label||'提问一'}：${(ts.q1.options||[]).map(o=>o.label).join(' / ')}`:''
  const q2Summary=ts.q2?`${ts.q2.label||'提问二'}：${(ts.q2.options||[]).map(o=>o.label).join(' / ')}`:''
  const scopeLabelOf=s=>tsScopeBadgeText(ts,s)
  return `<div class="ts-panel ts-panel-ro panel" style="border:1px solid #93c5fd;background:#f0f7ff;padding:14px;border-radius:10px;margin:12px 0">
   <div class="between wrap" style="gap:6px;margin-bottom:10px">
    <b style="color:#1e40af;font-size:14px">🛠️ 排障引导卡预览（审核只读视图 · 共 ${allSteps.length} 步）</b>
    ${tag('v'+(a.v||'1.0'),'blue')}
   </div>
   <div class="ts-emergency-card" style="background:#ffffff;border:1px solid #bfdbfe;border-radius:8px;padding:10px 12px;margin-bottom:10px">
    <b style="color:#1d4ed8;font-size:13px">⚡ 30 秒应急救场指引</b>
    <p style="margin:4px 0 0;font-size:12.5px;color:#1e3a8a;line-height:1.5">${esc(ts.emergencyText||a.answer||'按规则执行 30 秒应急对客告知与初步判定。')}</p>
    ${ts.tempNotice&&ts.tempNotice.until>=today()?`<div class="ts-temp-notice" style="margin-top:6px;padding:6px 8px;background:#fef3c7;border:1px solid #fde68a;border-radius:6px;font-size:12px;color:#92400e">📢 <b>临时公告：</b>${esc(ts.tempNotice.text)}（有效至 ${esc(ts.tempNotice.until)}）</div>`:''}
   </div>
   ${(q1Summary||q2Summary)?`<div class="ts-facets-box" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:8px 12px;margin-bottom:10px;font-size:12px;color:#334155">
    ${q1Summary?`<div><b>分流问1：</b>${esc(q1Summary)}</div>`:''}
    ${q2Summary?`<div style="margin-top:3px"><b>分流问2：</b>${esc(q2Summary)}</div>`:''}
   </div>`:''}
   <div class="ts-steps-box" style="display:flex;flex-direction:column;gap:8px">
    ${allSteps.length?allSteps.map((step,idx)=>{
     const targetTitle=step.altAction==='jump'&&step.altTarget?(allSteps.find(x=>x.id===step.altTarget)?.title||step.altTarget):''
     const mediaHtml=(step.media||[]).map(m=>renderTsMediaHtml(m,step.id,sessionKey)).join('')
     return `<div class="ts-step-card" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:10px 12px">
      <div class="between wrap" style="gap:6px;margin-bottom:6px">
       <b style="font-size:13px;color:#1e3a8a">步骤 ${idx+1}：${esc(step.title||'未命名步骤')}</b>
       ${tag(scopeLabelOf(step),'blue')}
      </div>
      ${mediaHtml}
      <div style="font-size:12.5px;color:#0f172a;background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:7px 9px;margin-bottom:6px"><b>💬 对客话术：</b>${esc(step.script||'无特定口播话术')}</div>
      <div style="font-size:12px;color:#475569;margin-bottom:4px">💡 <b>底层原理：</b>${esc(step.why||'标准校验动作。')}</div>
      ${step.altAction==='jump'&&step.altTarget?`<div style="font-size:12px;color:#6d28d9;margin-top:4px">↷ <b>轻量跳步：</b>${esc(step.altLabel||'跳至目标步')} → ${esc(targetTitle)}</div>`:''}
      ${step.redline?`<div class="ts-redline-box" style="background:#fef2f2;border:1px solid #fca5a5;border-radius:6px;padding:6px 9px;margin-top:6px;font-size:12px;color:#991b1b"><b>⚠️ 强制红线：</b>${esc(step.redlineText||'请严格确认合规要求')}</div>`:''}
     </div>`
    }).join(''):'<p class="muted" style="margin:0;font-size:12.5px">（暂未配置排查步骤）</p>'}
   </div>
  </div>`
 }
 if(!view.tsSessions)view.tsSessions={}
 const defaults=inferDefaultTsFacets(ts,opts.queryText||'')
 let session=view.tsSessions[sessionKey]
 if(!session){
  session={q1:defaults.q1,q2:defaults.q2,queryText:opts.queryText||'',focusStepId:null,doneSteps:{},skippedSteps:{},abnSteps:{},noteMap:{},rlChecked:{}}
  view.tsSessions[sessionKey]=session
 }else{
  if(opts.queryText&&!session.queryText)session.queryText=opts.queryText
  if(ts.q1?.options?.length&&!ts.q1.options.some(o=>o.id===session.q1))session.q1=defaults.q1
  if(ts.q2?.options?.length&&!ts.q2.options.some(o=>o.id===session.q2))session.q2=defaults.q2
  if(!ts.q1)session.q1=null
  if(!ts.q2)session.q2=null
 }
 const matchedSteps=getTsMatchedSteps(ts,session.q1,session.q2)
 const focusStepId=session.focusStepId&&matchedSteps.some(s=>s.id===session.focusStepId)?session.focusStepId:(matchedSteps[0]?.id||null)
 const q1Label=ts.q1?(ts.q1.options?.find(o=>o.id===session.q1)?.label||'全部'):''
 const q2Label=ts.q2?(ts.q2.options?.find(o=>o.id===session.q2)?.label||'全部'):''
 const facetSummary=[q1Label,q2Label].filter(Boolean).join(' × ')||'全场景'
 const cntThis=matchedSteps.filter(s=>(s.scope||'all')==='this').length
 const cntQ2=matchedSteps.filter(s=>(s.scope||'all')==='all_q1').length
 const cntAll=matchedSteps.filter(s=>(s.scope||'all')==='all').length
 const fgParts=[]
 if(cntThis)fgParts.push(`${cntThis} 步专属`)
 if(cntQ2)fgParts.push(`${cntQ2} 步同现象`)
 if(cntAll)fgParts.push(`${cntAll} 步通用`)
 const fgBreakdown=fgParts.length?`（含 ${fgParts.join(' · ')}）`:''
 const traceText=buildTsTraceText(a,ts,session,matchedSteps)
 return `<div class="ts-panel panel" style="border:1px solid #93c5fd;background:#f0f7ff;padding:16px;border-radius:10px;margin-bottom:16px">
  <div class="ts-emergency-card" style="background:#ffffff;border:1px solid #bfdbfe;border-radius:8px;padding:12px 14px;margin-bottom:12px">
   <div class="between wrap" style="gap:6px;margin-bottom:4px">
    <b style="color:#1d4ed8;font-size:14px">⚡ 30 秒应急救场指引</b>
    <button type="button" class="btn link blueText slim" data-a="tsCopyScript" data-v="${esc(ts.emergencyText||a.answer||'')}">一键复制应急话术</button>
   </div>
   <p style="margin:0;font-size:13px;color:#1e3a8a;line-height:1.5">${esc(ts.emergencyText||a.answer||'按规则执行 30 秒应急对客告知与初步判定。')}</p>
   ${ts.tempNotice&&ts.tempNotice.until>=today()?`<div class="ts-temp-notice" style="margin-top:8px;padding:6px 10px;background:#fef3c7;border:1px solid #fde68a;border-radius:6px;font-size:12px;color:#92400e">📢 <b>临时公告：</b>${esc(ts.tempNotice.text)} <small class="muted">（有效期至 ${esc(ts.tempNotice.until)}）</small></div>`:''}
  </div>
  ${(ts.q1||ts.q2)?`<div class="ts-facets-box" style="background:#ffffff;border:1px solid #e2e8f0;border-radius:8px;padding:10px 14px;margin-bottom:12px">
   ${ts.q1?`<div class="ts-facet-row" style="margin-bottom:6px"><b style="font-size:12.5px;color:#334155">${esc(ts.q1.label||'提问一')}：</b><div class="row wrap" style="gap:6px;display:inline-flex;margin-left:6px">${(ts.q1.options||[]).map(o=>`<button type="button" class="ts-chip ${session.q1===o.id?'is-active':''}" data-a="tsSelFacet" data-ts-key="${esc(sessionKey)}" data-ts-facet="q1" data-ts-val="${esc(o.id)}">${esc(o.label)}</button>`).join('')}</div></div>`:''}
   ${ts.q2?`<div class="ts-facet-row"><b style="font-size:12.5px;color:#334155">${esc(ts.q2.label||'提问二')}：</b><div class="row wrap" style="gap:6px;display:inline-flex;margin-left:6px">${(ts.q2.options||[]).map(o=>`<button type="button" class="ts-chip ${session.q2===o.id?'is-active':''}" data-a="tsSelFacet" data-ts-key="${esc(sessionKey)}" data-ts-facet="q2" data-ts-val="${esc(o.id)}">${esc(o.label)}</button>`).join('')}</div></div>`:''}
   <small class="muted" style="display:block;margin-top:6px;font-size:11px">已选「${esc(facetSummary)}」：命中 ${matchedSteps.length} 步${esc(fgBreakdown)}</small>
  </div>`:''}
  <div class="ts-steps-box" style="display:flex;flex-direction:column;gap:10px;margin-bottom:12px">
   ${matchedSteps.map((step,sIdx)=>{
    const isFocus=step.id===focusStepId;
    const isDone=session.doneSteps[step.id];
    const isSkipped=session.skippedSteps[step.id];
    const isAbn=session.abnSteps[step.id];
    const mediaHtml=(step.media||[]).map(m=>renderTsMediaHtml(m,step.id,sessionKey)).join('');
    if(!isFocus){
     return `<div class="ts-step-compact ${isDone?'is-done':''} ${isSkipped?'is-skipped':''} ${isAbn?'is-abn':''}" style="background:#ffffff;border:1px solid #cbd5e1;border-radius:8px;padding:8px 12px;cursor:pointer" data-a="tsFocusStep" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(step.id)}">
      <div class="between wrap" style="gap:6px">
       <span style="font-size:13px;font-weight:600;${isSkipped?'text-decoration:line-through;color:#94a3b8':isDone?'color:#15803d':isAbn?'color:#b91c1c':''}">${sIdx+1}. ${esc(step.title)} ${isDone?'✓':isSkipped?'(已跳过)':isAbn?'⚠️':''}</span>
       <small class="link blueText" style="font-size:12px">展开排查 ∨</small>
      </div>
     </div>`
    }
    const rlNeed=step.redline;
    const rlPass=!rlNeed||session.rlChecked[step.id];
    return `<div class="ts-step-card is-active" style="background:#ffffff;border:2px solid #3b82f6;border-radius:8px;padding:14px;box-shadow:0 2px 6px rgba(59,130,246,0.15)">
     <div class="between wrap" style="gap:6px;margin-bottom:8px">
      <b style="font-size:14px;color:#1e3a8a">📌 焦点步骤 ${sIdx+1}：${esc(step.title)}</b>
      ${tag(tsScopeBadgeText(ts,step),'blue')}
     </div>
     ${mediaHtml}
     <div class="ts-script-box" style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:6px;padding:10px;margin-bottom:8px">
      <div class="between" style="margin-bottom:4px"><b style="font-size:12.5px;color:#334155">💬 对客口播话术</b><button type="button" class="btn link blueText slim" data-a="tsCopyScript" data-v="${esc(step.script||'')}">一键复制</button></div>
      <p style="margin:0;font-size:13px;color:#0f172a;line-height:1.5">${esc(step.script||'无特定口播话术')}</p>
     </div>
     <div class="ts-why-box" style="font-size:12px;color:#475569;margin-bottom:8px">💡 <b>底层原理：</b>${esc(step.why||'标准校验动作。')}</div>
     <div class="ts-note-box" style="margin-bottom:8px">
      <input type="text" class="ts-input" data-ts-note-input="1" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(step.id)}" placeholder="输入报错码或现场排查备注（可选）" value="${esc(session.noteMap[step.id]||'')}" style="width:100%;padding:6px 10px;border:1px solid #cbd5e1;border-radius:6px;font-size:12px">
     </div>
     ${step.redline?`<div class="ts-redline-box" style="background:#fef2f2;border:1px solid #fca5a5;border-radius:6px;padding:8px 10px;margin-bottom:10px">
      <label class="row" style="gap:6px;cursor:pointer;font-size:12.5px;color:#991b1b">
       <input type="checkbox" data-a="tsToggleRl" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(step.id)}" ${session.rlChecked[step.id]?'checked':''}>
       <b>⚠️ 强制红线确认：</b><span>${esc(step.redlineText||'请严格确认合规要求')}</span>
      </label>
     </div>`:''}
     <div class="row wrap" style="gap:8px">
      <button type="button" class="btn primary slim" data-a="tsStepOk" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(step.id)}" ${!rlPass?'disabled title="请先勾选强制红线确认"':''}>✓ 已解决</button>
      <button type="button" class="btn outline slim" data-a="tsStepNext" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(step.id)}" ${!rlPass?'disabled title="请先勾选强制红线确认"':''}>正常·下一步 ↓</button>
      ${(step.altAction==='jump'&&step.altTarget)?`<button type="button" class="btn purple slim" data-a="tsStepJump" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(step.id)}" data-ts-target="${esc(step.altTarget)}" ${!rlPass?'disabled title="请先勾选强制红线确认"':''}>${esc(step.altLabel||'跳至目标步 ↷')}</button>`:''}
      <button type="button" class="btn danger slim" data-a="tsStepAbn" data-ts-key="${esc(sessionKey)}" data-ts-step="${esc(step.id)}">⚠ 标记异常</button>
     </div>
    </div>`
   }).join('')}
  </div>
  <div class="ts-trace-footer" style="background:#ffffff;border:1px solid #bfdbfe;border-radius:8px;padding:12px">
   <b style="font-size:12.5px;color:#1e40af">📋 结构化排障轨迹摘要</b>
   <p class="ts-trace-text" data-ts-trace-for="${esc(sessionKey)}" style="margin:4px 0 8px;font-size:12px;color:#334155;background:#f8fafc;padding:8px;border-radius:6px;word-break:break-all">${esc(traceText)}</p>
   <div class="row wrap" style="gap:8px">
    <button type="button" class="btn primary slim" data-a="tsCopyTrace" data-ts-key="${esc(sessionKey)}">复制排障轨迹（供粘贴进工单系统）</button>
    <button type="button" class="btn outline slim" data-a="tsResetRun" data-ts-key="${esc(sessionKey)}">重置本次排障</button>
   </div>
  </div>
 </div>`
}
function jsonView(a){
 const str=JSON.stringify({knowledge_id:'KB-'+a.id,version:a.v,granularity:a.granularity||'standard',folder:folderName(a.folder),status:'published',title:a.title,type:a.type,applicability:{cars:a.cars||[a.m],positions:a.positions||[],customer_type:a.customerType||'通用',market:a.area,effective_from:a.date,expires_on:a.end||null},kps:a.kps||[],redline:a.redline||null,region_notes:a.regionNotes||{},role_notes:a.roleNotes||{},aliases:(a.tags||'').split(/\s+/).filter(Boolean),visibility:scopeOf(a),internal_only:!!a.internalOnly,external_card:!!release(a),source:a.ref,owner:a.owner},null,2)
 openModal('结构化知识 · KB-'+a.id,`<pre>${esc(str)}</pre>${btn('copy','复制结构化数据','copy','primary',str)}`,true)
}
