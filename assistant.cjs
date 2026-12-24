const names=['buscar_producto','consultar_stock','consultar_pedido','consultar_politicas','crear_borrador_pedido','derivar_humano']
const tools=names.map(name=>({type:'function',name,strict:true,description:{
 buscar_producto:'Precio, catálogo y recomendaciones',consultar_stock:'Disponibilidad de talla y color',consultar_pedido:'Estado de pedido por número',
 consultar_politicas:'Envíos, cambios, devoluciones, recogida, horarios',crear_borrador_pedido:'Preparar un borrador de una unidad sin vender',derivar_humano:'Solicitud de persona o dato desconocido'
}[name],parameters:{type:'object',additionalProperties:false,properties:{terms:{type:'array',items:{type:'string'},description:'Palabras literales de producto, talla y color o número de pedido, sin inventar'},topic:{type:'string',enum:['envios','devoluciones','horarios','recogida','otro']}},required:['terms','topic']}}))
const handoff={text:'No puedo confirmarlo. Solicito revisión de una persona.',handoff:true}
const clean=s=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim()
function resolveCall(state,name,args,question){
 const words=clean(question).split(' ')
 if(!names.includes(name)||name==='derivar_humano'||/descuento|rebaja|plazo especial/.test(clean(question)))return handoff
 if(name==='consultar_politicas'){
 const value=state.policies?.[args.topic]
 return typeof value==='string'&&value.trim()?{text:value}:handoff
 }
 if(name==='consultar_pedido'){
 const ids=question.match(/\d+/g)||[]
 if(ids.length!==1)return handoff
 const order=state.sales.find(o=>o.number===Number(ids[0]))
 return order?.status?{text:'Pedido #'+order.number+' · '+order.status}:handoff
 }
 const terms=args.terms.flatMap(t=>clean(t).split(' ')).filter(Boolean)
 if(!terms.length||terms.some(t=>!words.includes(t)))return handoff
 const matches=state.items.filter(r=>{
 const tokens=clean([r.product,r.color,r.size].join(' ')).split(' ')
 return terms.every(t=>tokens.includes(t))
 })
 if(!matches.length)return handoff
 const format=r=>[r.product,r.color,r.size].join(' · ')+' — '+(r.price/100).toFixed(2)+' € · '+r.stock+' ud.'
 if(name==='crear_borrador_pedido'){
 if(matches.length!==1||!matches[0].stock)return handoff
 return {text:'Borrador de 1 unidad, sin reserva: '+format(matches[0]),draft:state.items.indexOf(matches[0])}
 }
 return {text:matches.slice(0,5).map(format).join('\n')}
}
function availability(){
 return process.env.OPENAI_API_KEY?.trim()?{available:true}:{
  available:false,text:'Asistente con IA no disponible: falta la clave de OpenAI en el servidor'
 }
}
async function ask(state,question){
 const status=availability()
 if(!status.available)return status
 if(typeof question!=='string'||!question.trim()||question.length>600)return handoff
 try{
 const response=await fetch('https://api.openai.com/v1/responses',{method:'POST',headers:{Authorization:'Bearer '+process.env.OPENAI_API_KEY,'Content-Type':'application/json'},body:JSON.stringify({model:process.env.OPENAI_MODEL||'gpt-4.1-mini',store:false,input:question,instructions:'Clasifica la consulta del empleado. Usa una herramienta. Si solicita una persona, hay ambigüedad o faltan datos, deriva. No inventes datos.',tools,tool_choice:'required',parallel_tool_calls:false}),signal:AbortSignal.timeout(20000)})
 const call=(await response.json()).output?.find(x=>x.type==='function_call')
 return resolveCall(state,call.name,JSON.parse(call.arguments),question)
 }catch{return handoff}
}
module.exports={ask,resolveCall,availability}
