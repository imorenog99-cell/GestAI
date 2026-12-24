const assert=require('node:assert/strict')
const {route}=require('./backend.cjs')
async function test(){
 process.env.SUPABASE_URL='https://test.supabase.co'
 process.env.SUPABASE_PUBLISHABLE_KEY='test'
 let rows=[]
 global.fetch=async (url,opts)=>({ok:true,json:async()=>url.includes('token?')?{access_token:'abc'}:url.includes('g_save')?2:rows})
 await assert.rejects(route('login',{}))
 rows=[{shop:'one',state:{items:[],sales:[]}}]
 assert.equal((await route('login',{})).shop,'one')
 await assert.rejects(route('save',{}))
 assert.equal((await route('save',{},'abc')).revision,2)
 console.log('OK: contrato simulado de acceso')
}
test()
const {resolveCall}=require('./assistant.cjs')
const db={items:[{product:'Polo',color:'rojo',size:'M',price:1234,stock:2}],sales:[{number:42,status:'Enviado'}]}
const terms={terms:['Polo','rojo','M']}
assert.match(resolveCall(db,'consultar_stock',terms,'Polo rojo M').text,/12.34/)
assert.ok(resolveCall(db,'consultar_politicas',{topic:'envios'},'Envíos').handoff)
assert.ok(resolveCall(db,'consultar_pedido',{},'Pedido 99').handoff)
assert.equal(resolveCall(db,'crear_borrador_pedido',terms,'Polo rojo M').draft,0)
assert.equal(db.items[0].stock,2)
assert.ok(resolveCall(db,'derivar_humano',{},'persona').handoff)
console.log('OK: herramientas sin efectos en inventario')
const meta=require('./meta.cjs')
process.env.WA_PHONE_ID='111'
const rows=meta.parse({object:'whatsapp_business_account',entry:[{changes:[{value:{metadata:{phone_number_id:'111'},messages:[{from:'123',id:'a',timestamp:10,text:{body:'hola'}}]}}]}]})
assert.equal(rows.length,1)
assert.equal(meta.group([{ch:1,peer:'123',ts:1},{ch:2,peer:'123',ts:2}]).length,2)
assert.rejects(meta.send({lastIncoming:1},'prueba'))
console.log('OK: canales separados y mensajes caducados')
async function webhookTest(){
 const env=process.env
 env.META_SHOP='shop';env.META_SECRET='test-only';env.META_VERIFY='verify-test';env.IG_ACCOUNT_ID='111'
 const bytes=Buffer.from(JSON.stringify({object:'instagram',entry:[{id:'111',messaging:[{timestamp:123,sender:{id:'222'},recipient:{id:'111'},message:{mid:'msg',text:'Hola'}}]}]}))
 const req={url:'/api/meta',method:'POST',headers:{},async *[Symbol.asyncIterator](){yield bytes}}
 let status=200,received=[]
 const res={writeHead(code){status=code;return this},end(){}}
 await meta.hook(req,res,row=>received.push(row))
 assert.equal(status,403);assert.equal(received.length,0)
 req.headers['x-hub-signature-256']='sha256='+require('node:crypto').createHmac('sha256','test-only').update(bytes).digest('hex')
 await meta.hook(req,res,row=>received.push(row))
 assert.equal(received[0].body,'Hola')
 assert.equal(received[0].ch,2)
 env.IG_ACCOUNT_ID='other'
 await meta.hook(req,res,row=>received.push(row))
 assert.equal(received.length,1)
 console.log('OK: firma y cuenta de destino simuladas')
}
webhookTest()
const {allowed}=require('./backend.cjs')
const local={host:'127.0.0.1:4173',origin:'http://127.0.0.1:4173'}
const other={host:'demo.example:8043',origin:'https://demo.example:8043'}
const cfg={APP_ORIGIN:other.origin,APP_HOST:other.host}
assert.ok(allowed(local,{}))
assert.ok(allowed(other,cfg))
assert.ok(allowed(other,{APP_ORIGIN:other.origin}))
assert.ok(!allowed(other,{}))
assert.ok(!allowed({...other,origin:local.origin},cfg))
assert.ok(!allowed({...other,host:local.host},cfg))
assert.ok(!allowed({host:other.host},cfg))
console.log('OK: host y origen configurables')
const fs=require('node:fs')
const sql=fs.readFileSync('supabase.sql','utf8').replace(/--.*/g,'').toLowerCase()
const apiSource=fs.readFileSync('backend.cjs','utf8')
const endpoints=[...apiSource.matchAll(/\/rest\/v1\/(rpc\/)?(g_\w+)/g)]
assert.ok(endpoints.length>=4)
for(const [,rpc,name] of endpoints){
 assert.ok(sql.includes('create '+(rpc?'function':'table')+' public.'+name+'('),name)
 if(!rpc)assert.ok(sql.includes('alter table public.'+name+' enable row level security'))
}
assert.ok(sql.includes('grant execute on function public.g_save(bigint,jsonb) to authenticated'))
assert.ok(sql.includes('m.shop=w.shop and m.can_edit'))
console.log('OK: contrato SQL estático y RLS')

// Aislar el transporte simulado de las demás pruebas del backend.
require('node:child_process').execFileSync(process.execPath,[require.resolve('./assistant.test.cjs')],{stdio:'inherit'})
