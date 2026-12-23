const {createHmac,timingSafeEqual}=require('node:crypto')
const env=process.env
function parse(payload){
 const rows=[]
 for(const entry of payload.entry||[]){
 if(payload.object==='whatsapp_business_account'&&env.WA_PHONE_ID){
 for(const {value} of entry.changes||[]){
 if(value?.metadata?.phone_number_id!==env.WA_PHONE_ID)continue
 for(const m of value.messages||[])rows.push([1,m.from,m.id,m.text?.body||'[Adjunto]',Number(m.timestamp)*1000])
 }
 }
 if(payload.object==='instagram'&&env.IG_ACCOUNT_ID&&String(entry.id)===env.IG_ACCOUNT_ID){
 for(const m of entry.messaging||[])if(m.message&&!m.message.is_echo&&m.recipient?.id===env.IG_ACCOUNT_ID)
 rows.push([2,m.sender?.id,m.message.mid,m.message.text||'[Adjunto]',Number(m.timestamp)])
 }
 }
 return rows.filter(([ch,user,id,text,time])=>/^\d+$/.test(user)&&id&&typeof text==='string'&&Number.isFinite(time))
}
async function hook(req,res,insert){
 const url=new URL(req.url,'http://localhost'),params=url.searchParams
 if(!env.META_SHOP||!env.META_SECRET||!env.META_VERIFY)return res.writeHead(503).end()
 if(req.method==='GET'){
 if(params.get('hub.mode')==='subscribe'&&params.get('hub.verify_token')===env.META_VERIFY)return res.end(params.get('hub.challenge'))
 return res.writeHead(403).end()
 }
 try{
 let size=0;const chunks=[]
 for await(const chunk of req){size+=chunk.length;if(size>1000000)throw Error();chunks.push(chunk)}
 const raw=Buffer.concat(chunks)
 const expected=Buffer.from('sha256='+createHmac('sha256',env.META_SECRET).update(raw).digest('hex'))
 const received=Buffer.from(req.headers['x-hub-signature-256']||'')
 if(received.length!==expected.length||!timingSafeEqual(received,expected))return res.writeHead(403).end()
 for(const [ch,peer,mid,body,ts] of parse(JSON.parse(raw)))await insert({shop:env.META_SHOP,ch,peer,mid,body,ts,mine:false})
 res.end('OK')
 }catch{res.writeHead(500).end()}
}
function group(rows){
 const map=new Map()
 for(const r of rows){
 const key=r.ch+':'+r.peer
 if(!map.has(key))map.set(key,{ch:r.ch,name:r.peer,peer:r.peer,thread:[],replies:[],read:r.mine,msg:r.body})
 const c=map.get(key)
 c.thread.unshift(r)
 if(!r.mine&&!c.lastIncoming)c.lastIncoming=r.ts
 }
 return Array.from(map.values(),(c,id)=>({...c,id}))
}
async function send(chat,body){
 if(!chat?.lastIncoming||Date.now()-chat.lastIncoming>=86400000||!body?.trim()||body.length>600)throw Error('message')
 const wa=chat.ch===1,account=wa?env.WA_PHONE_ID:env.IG_ACCOUNT_ID,token=wa?env.WA_TOKEN:env.IG_TOKEN
 if(!account||!token||!/^v\d+\.\d+$/.test(env.META_VERSION))throw Error('config')
 const target=wa?'graph.facebook.com':'graph.instagram.com'
 const response=await fetch('https://'+target+'/'+env.META_VERSION+'/'+account+'/messages',{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json'},body:JSON.stringify(wa?{messaging_product:'whatsapp',to:chat.peer,type:'text',text:{body}}:{recipient:{id:chat.peer},message:{text:body}}),signal:AbortSignal.timeout(15000)})
 const result=await response.json(),mid=wa?result.messages?.[0]?.id:result.message_id
 if(!response.ok||!mid)throw Error('send')
 return {shop:env.META_SHOP,ch:chat.ch,peer:chat.peer,body,mid,ts:Date.now(),mine:true}
}
module.exports={parse,hook,send,group}
