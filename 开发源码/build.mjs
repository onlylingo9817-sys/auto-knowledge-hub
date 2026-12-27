import {buildSync} from 'esbuild'
import fs from 'node:fs'
import {marked} from 'marked'
const dir='..',read=f=>fs.readFileSync(f,'utf8'),lucide='node_modules/lucide-static/',icons={}
for(const name of new Set(read('icons').trim().split(/\s+/))) {
 try {icons[name]=read(lucide+'icons/'+name+'.svg').split(/<svg[^>]*>/)[1].split('</svg>')[0].trim()}catch{console.log("bad icon",name)}
}
const plan=read('plan.md')
let html=read("base.html").replace("/*STYLE*/",()=>read("style.css").replace("IMGDATA",()=>fs.readFileSync('cover.webp').toString("base64"))).replace("/*ICON*/",()=>JSON.stringify(icons)).replace("<!--LICENSE-->",()=>'<!--\n'+read(lucide+'LICENSE')+'\n-->').replace("<!--PLAN-->",()=>marked.parse(plan)).replace("/*APP*/",()=>['data','task_engine','structure_rules','shell','task_center','read','tools','manage','operations','vehicle_tpl','training','coach','visibility','signoff_governance','kp_projects','stats_views','corpus_diag','roi_plan','train_pages','train_ai','rich','ingest','workflow','workspace','events'].map(f=>read(f+'.js')).join('\n'))
const bundle=buildSync({entryPoints:['vendor.js'],bundle:true,minify:true,write:false,platform:'browser',target:'chrome110',format:'iife'}).outputFiles[0].contents
const worker=fs.readFileSync('node_modules/pdfjs-dist/legacy/build/pdf.worker.min.mjs').toString('base64')
html=html.replace('</head>',()=>'<script src="data:text/javascript;base64,'+Buffer.from(bundle).toString('base64')+'"></script><script id="pdfWorker" type="application/octet-stream">'+worker+'</script></head>')
fs.writeFileSync(process.env.OUT || (dir+'/知擎汽车知识库.html'), html)
fs.writeFileSync(dir+'/产品与落地方案.md',plan)
console.log('built',html.length)
