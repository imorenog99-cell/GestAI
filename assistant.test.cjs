'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const vm=require('node:vm')
const handle=require('./backend.cjs')
const {resolveCall}=require('./assistant.cjs')

// Cargar el mismo catálogo de Moda Centro que se muestra en el navegador.
const ctx=vm.createContext({document:{querySelector(){},querySelectorAll:()=>[]}})
for(const file of ['core','demo','orders'])vm.runInContext(fs.readFileSync('app/'+file+'.js','utf8'),ctx)
const state=vm.runInContext('const db=seed();numberOrders(db);db',ctx)
const original=JSON.stringify(state)
const items=state.items.map(({product,size,color,price,stock})=>({product,size,color,price,stock}))
const sales=state.sales.map(({orderNumber,status})=>({orderNumber,status}))
const demo={demo:true,items,sales}
const shirt=['camiseta','negro','mediana']
const cases=[
 ['hola, queda la camiseta negra en M?','consultar_stock',shirt,/25\.00 € · 26 ud/],
 ['¿tenéis zapatillas blancas del 39?','consultar_stock',['zapatilla','blanca','39'],/69\.00 € · 33 ud/],
 ['¿cuánto cuesta la sudadera azul?','buscar_producto',['sudadera','azul'],/No puedo/],
 ['¿qué tallas hay de la camiseta negra?','consultar_stock',['camiseta','negra'],/S \(9 ud.\).*M \(26 ud.\).*XL \(17 ud.\)/],
 ['¿dónde está mi pedido 241?','consultar_pedido',['241'],/No puedo/],
 ['¿hacéis envíos a Valencia?','consultar_politicas',[],/No puedo/,'envios'],
 ['¿puedo cambiar la talla?','consultar_politicas',[],/No puedo/,'devoluciones'],
 ['quiero hablar con una persona','derivar_humano',[],/personal/],
 ['¿me haces un descuento?','buscar_producto',shirt,/personal/],
 ['tenies la camseta negra en M?','consultar_stock',shirt,/25\.00 € · 26 ud/]
]

async function post(body,headers={}){
 const host='127.0.0.1:4173'
 const req={method:'POST',url:'/api/ask',socket:{remoteAddress:'127.0.0.1'},
  headers:{origin:'http://'+host,host,'content-type':'application/json',...headers},
  async *[Symbol.asyncIterator](){yield Buffer.from(JSON.stringify(body))}}
 let code=200,result
 await handle(req,{setHeader(){},writeHead(c){code=c},end(s){result=JSON.parse(s)}})
 return {code,...result}
}
async function test(){
 for(const key of ['OPENAI_API_KEY','OPENAI_MODEL','APP_HOST','APP_ORIGIN'])delete process.env[key]
 const check={demo:true,check:true}
 assert.equal((await post(check)).text,'Asistente con IA no disponible: falta la clave de OpenAI en el servidor')
 assert.equal((await post(check,{origin:'https://example.com'})).code,400)
 assert.equal((await post(check,{'x-forwarded-for':'192.0.2.1'})).code,400)
 assert.equal((await post({check:true})).code,400)
 assert.equal((await post({...demo,question:'x'.repeat(601)})).code,400)
 let simulated,request
 global.fetch=async (url,options)=>{
  request=JSON.parse(options.body)
  return {ok:true,json:async()=>({output:[{type:'function_call',name:simulated.name,arguments:JSON.stringify(simulated.args)}]})}
 }
 process.env.OPENAI_API_KEY='simulated'
 for(const [question,name,terms,expected,topic='otro'] of cases){
  simulated={name,args:{terms,topic}}
  const result=await post({...demo,question})
  assert.equal(result.code,200)
  assert.match(result.text,expected)
  if(expected.source==='No puedo'||expected.source==='personal')assert.equal(result.handoff,true)
  console.log('Simulación:',question,result.text)
 }
 assert.equal(request.model,'gpt-4.1-mini')
 assert.equal(request.store,false)
 assert.equal(request.tool_choice,'required')
 assert.equal(request.parallel_tool_calls,false)
 assert.equal(request.input,cases.at(-1)[0])
 assert.ok(!JSON.stringify(request).includes('Lucía Pérez'))
 const stock=(q,terms)=>resolveCall(state,'consultar_stock',{terms},q)
 assert.match(stock('¿me queda alguna negra?',shirt).text,/refieres/)
 assert.match(stock('¿tenéis algo en blanco del 39?',['blanco','39']).text,/Zapatillas/)
 assert.match(stock('la negra de manga corta en mediana',shirt).text,/manga/)
 assert.match(stock('camiseta negra M',shirt).text,/26 ud/)
 assert.match(resolveCall(state,'buscar_producto',{terms:[]},'¿cuánto vale?',shirt).text,/25\.00/)
 assert.match(resolveCall(state,'consultar_pedido',{},'pedido 240').text,/#0240/)
 assert.ok(resolveCall(state,'consultar_politicas',{topic:'otro'},'políticas').handoff)
 for(const q of ['oferta especial','50%','plazo especial'])assert.ok(stock(q,shirt).handoff)
 const draft=resolveCall(state,'crear_borrador_pedido',{terms:shirt},'borrador camiseta negra M')
 assert.equal(draft.draft,1)
 assert.equal(JSON.stringify(state),original)
 global.fetch=async()=>({ok:true,json:async()=>({output:[{type:'message',text:'Stock inventado'}]})})
 assert.ok((await post({...demo,question:'hola'})).handoff)
 global.fetch=async()=>({ok:false})
 assert.equal((await post({...demo,question:'hola'})).available,false)
 console.log('OK: asistente con herramientas simuladas y aislamiento de la demo')
}
test().catch(error=>{console.error(error);process.exitCode=1})
