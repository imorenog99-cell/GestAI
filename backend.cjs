const env=process.env
const assistant=require('./assistant.cjs')
let demoCalls=[]
function localAssistant(req){
 return req.socket?.remoteAddress==='127.0.0.1' &&
  /^127\.0\.0\.1:\d+$/.test(req.headers.host) &&
  req.headers.origin==='http://'+req.headers.host &&
  !Object.keys(req.headers).some(k=>k==='forwarded'||k.startsWith('x-forwarded-'))
}
function demoAsk(body){
 if(body.check)return assistant.availability()
 const {question,items,sales,policies}=body
 if(typeof question!=='string'||!question.trim()||question.length>600||
    !Array.isArray(items)||!Array.isArray(sales))throw Error('consulta')
 if(!assistant.availability().available)return assistant.availability()
 const now=Date.now()
 demoCalls=demoCalls.filter(t=>now-t<60000)
 if(demoCalls.length>=12)throw Error('límite')
 demoCalls.push(now)
 return assistant.ask({items,sales,policies},question,body.previous)
}
async function sb(path,token,body){
 const key=env.SUPABASE_PUBLISHABLE_KEY
 if(!key||!/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(env.SUPABASE_URL))throw Error('config')
 const r=await fetch(env.SUPABASE_URL+path,{method:body?'POST':'GET',headers:{apikey:key,'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(15000)})
 if(!r.ok)throw Error('Supabase')
 return r.json()
}
async function workspace(token){
 if(!token)throw Error('auth')
 const rows=await sb('/rest/v1/g_workspace?select=shop,name,state,revision',token)
 if(rows.length!==1)throw Error('membership')
 return rows[0]
}
const meta=require('./meta.cjs')
async function insert(message){
 const secret=env.SUPABASE_SECRET_KEY
 if(!secret)throw Error('config')
 const response=await fetch(env.SUPABASE_URL+'/rest/v1/g_messages',{method:'POST',headers:{apikey:secret,Prefer:'resolution=ignore-duplicates','Content-Type':'application/json'},body:JSON.stringify(message)})
 if(!response.ok)throw Error('database')
}
async function chats(token){
 return meta.group(await sb('/rest/v1/g_messages?select=*&order=ts.desc&limit=500',token))
}
async function route(path,body,token,local=false){
 if(path==='ask'&&!token&&local&&body.demo===true)return demoAsk(body)
 if(path==='login'){
 const {access_token}=await sb('/auth/v1/token?grant_type=password',null,{email:body.email,password:body.password})
 return {...await workspace(access_token),token:access_token}
 }
 if(!token)throw Error('auth')
 if(path==='chats')return chats(token)
 if(path==='send'){
 const db=await workspace(token)
 const [member]=await sb('/rest/v1/g_members?select=can_edit',token)
 if(!member?.can_edit||db.shop!==env.META_SHOP)throw Error('membership')
 const chat=(await chats(token)).find(c=>c.peer===body.peer&&c.ch===body.ch)
 await insert(await meta.send(chat,body.text))
 return chats(token)
 }
 if(path==='ask'){
  const {state}=await workspace(token)
  return body.check?assistant.availability():assistant.ask(state,body.question,body.previous)
 }
 if(path==='save')return {revision:await sb('/rest/v1/rpc/g_save',token,body)}
 throw Error('route')
}
function allowed(headers,config=env){
 const origin=config.APP_ORIGIN||'http://127.0.0.1:4173'
 const url=new URL(origin)
 if(!['https:','http:'].includes(url.protocol)||origin!==url.origin)return false
 return headers.origin===origin&&headers.host===(config.APP_HOST||url.host)
}
module.exports=async function handle(req,res){
 res.setHeader('Cache-Control','no-store')
 res.setHeader('Content-Type','application/json')
 try{
 if(req.url.split('?')[0]==='/api/meta')return await meta.hook(req,res,insert)
 if(req.method!=='POST'||!allowed(req.headers,env)||req.headers['content-type']!=='application/json')throw Error('origin')
 let size=0;const chunks=[]
 for await(const chunk of req){size+=chunk.length;if(size>6000000)throw Error('size');chunks.push(chunk)}
 const body=JSON.parse(Buffer.concat(chunks).toString())
 const token=req.headers.authorization?.match(/^Bearer (.+)$/)?.[1]
 res.end(JSON.stringify(await route(req.url.slice(5),body,token,localAssistant(req))))
 }catch{res.writeHead(400);res.end('{"error":"Operación no disponible"}')}
}
module.exports.route=route
module.exports.allowed=allowed
