// Node.js 20+，仅供本机单用户试用。授权凭证只在服务进程内使用。
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {pathToFileURL} from 'node:url'
const origin='http://127.0.0.1:17645'
export async function readFeishu(input,token,request=fetch){
 let u
 try{u=new URL(input)}catch{}
 const m=u?.pathname.match(/^\/(wiki|docx)\/([a-zA-Z0-9_-]{1,200})\/?$/)
 if(!m||u.protocol!=='https:'||!/(^|\.)feishu\.cn$/.test(u.hostname)||u.username||u.password||u.port)throw Error('请使用飞书 docx 或 wiki 链接。')
 if(!token)throw Error('连接器尚未配置飞书访问凭证。可先粘贴原文或导入导出文件。')
 async function api(path){
  let res,data
  try{
   res=await request('https://open.feishu.cn/open-apis/'+path,{headers:{Authorization:'Bearer '+token},redirect:'error',signal:AbortSignal.timeout(15000)})
   data=await res.json()
  }catch{throw Error('飞书连接失败或超时，请检查网络。')}
  if(!res.ok||data.code!==0)throw Error('飞书读取失败，请检查凭证有效期、文档阅读权限及应用授权。')
  return data.data
 }
 let id=m[2],title=''
 if(m[1]=='wiki'){
  const {node}=await api('wiki/v2/spaces/get_node?token='+encodeURIComponent(id))
  if(node?.obj_type!='docx'||!/^[a-zA-Z0-9_-]+$/.test(node.obj_token))throw Error('该知识库节点不是新版文档，请导出文件后导入。')
  id=node.obj_token;title=node.title
 }
 const base='docx/v1/documents/'+id
 const result=await api(base+'/raw_content')
 if(typeof result?.content!='string'||!result.content.trim())throw Error('文档没有可读取的文字，请使用导出文件。')
 if(!title)try{title=(await api(base)).document?.title}catch{}
 return {title:title||'飞书文档',content:result.content}
}
export function connector(token){
 return createServer(async(req,res)=>{
 const send=(code,message,type='application/json')=>{
 res.writeHead(code,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-store','X-Frame-Options':'SAMEORIGIN','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'})
 res.end(type=='application/json'?JSON.stringify(message):message)
 }
 if(req.headers.host!==origin.slice(7))return send(403,{error:'只允许本机访问'})
 if(req.method=='GET'&&req.url=='/'){
 try{return send(200,await readFile(new URL('知擎汽车知识库.html',import.meta.url)),'text/html')}
 catch{return send(404,{error:'请把连接器与知识库 HTML 放在同一目录。'})}
 }
 if(req.method!='POST'||req.url!='/api/feishu'||req.headers.origin!==origin||req.headers['content-type']!='application/json')return send(403,{error:'请求来源或类型不匹配'})
 let body=''
 try{
 for await(const chunk of req){body+=chunk;if(body.length>4096)return send(413,{error:'链接过长'})}
 const input=JSON.parse(body)
 return send(200,await readFeishu(input.url,token))
 }catch(e){return send(400,{error:e instanceof SyntaxError?'请检查输入内容。':e.message})}
 })
}
if(process.argv[1]&&pathToFileURL(process.argv[1]).href===import.meta.url){
 const server=connector(process.env.FEISHU_ACCESS_TOKEN)
 delete process.env.FEISHU_ACCESS_TOKEN
 server.on('error',()=>console.error('无法启动，请检查本机端口 17645 是否已被占用。'))
 server.listen(17645,'127.0.0.1',()=>console.log('请用浏览器打开 '+origin+' ，使用完毕后按 Ctrl+C 关闭服务。'))
}
