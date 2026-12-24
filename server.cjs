const http=require('node:http'), fs=require('node:fs'),path=require('node:path')
if(fs.existsSync(path.join(__dirname,'.env')))process.loadEnvFile(path.join(__dirname,'.env'))
const handle=require('./backend.cjs')
const server=http.createServer((req,res)=>{
 if(req.url.startsWith('/api/'))return handle(req,res)
 const file=req.url==='/'?'index.html':req.url.slice(1)
 if(!/^(index\.html|style\.css|(core|demo|suppliers|filters|directory|orders|storage|sales|inventory|navigation|messages|dashboard|report|main)\.js|excel\.js|sw\.js|app\.webmanifest|gestia\.svg|icon-(192|512)\.png)$/.test(file)){res.writeHead(404);return res.end()}
 const type={html:'text/html',js:'text/javascript',css:'text/css',webmanifest:'application/manifest+json',svg:'image/svg+xml',png:'image/png'}
 res.writeHead(200,{'Content-Type':type[file.split('.')[1]],'Cache-Control':'no-cache'})
 res.end(fs.readFileSync(path.join(__dirname,'app',file)))
})
const origin=process.env.APP_ORIGIN||'http://127.0.0.1:4173'
const port=Number(process.env.PORT||new URL(origin).port||4173)
server.listen(port,'127.0.0.1',()=>{
 console.log(origin+'/  |  Ctrl+C para cerrar')
 if(process.argv.includes('--open'))require('child_process').spawn('explorer.exe',[origin+'/'])
})
