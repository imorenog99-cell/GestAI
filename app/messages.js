'use strict';

const channels=['Todos','WhatsApp','Instagram']
const contacts=[
 [['Lucía Pérez',1,'¿Queda la camiseta negra en M?'],['Mario Ruiz',2,'¿Hacéis envíos a Valencia?'],['Ana Vidal',1,'¿Puedo pasar a recoger el pedido hoy?'],['Sofía Gil',2,'Gracias por la ayuda.']],
 [['Carlos Díaz',2,'¿Tenéis zapatillas blancas del 39?'],['Mar Ortega',1,'¿A qué hora cerráis?']]
]
contacts.push(clients.map((n,i)=>[n,1+i%2,['¿Tenéis la camiseta negra en M?','¿Hacéis envíos a Bilbao?','¿Puedo cambiar la talla?','¿Cuándo sale mi pedido?','¿Tenéis botas en el 39?','¿Abrís los sábados?','¿Hay más colores?','¿Puedo reservar una prenda?'][i%8]]))
let selected=-1,filter=0
const chatKey=()=>key()+'.chats'
function conversations(){
 if(cloud)return (cloud.chats||[]).map(c=>({...c,human:data.handoffs?.[c.ch+':'+c.peer]}))
 const saved=JSON.parse(localStorage.getItem(chatKey())||'{}')
 return contacts[$('#shop').selectedIndex].map(([name,ch,msg],id)=>({name,ch,msg,id,read:id===3||id>6,replies:[],...saved[id],customerId:$('#shop').selectedIndex===2?demoId(id):null}))
}
function chatList(list){
 return list.map(c=>`<button class="contact ${selected===c.id&&page===4?'chosen':''}" data-chat="${c.id}"><span class="avatar ch${c.ch}">${escapeText(c.name.slice(0,2))}</span><span class="preview"><b>${escapeText(c.name)}</b> <em class="ch${c.ch}">${channels[c.ch]}</em><span>${c.human?"Atención humana · ":""}${escapeText(c.replies.length?'Tú: '+c.replies.at(-1):c.msg)}</span></span>${c.read?'':'<i aria-label="Sin leer"></i>'}</button>`).join('')
}
function inbox(){
 const list=conversations(), c=list[selected]
 view.innerHTML=`${cloud?'<button data-refresh>Actualizar mensajes</button>'+ (data.requests||[]).map(r=>'<p class="notice">Revisión humana · '+escapeText(r.question)+'</p>').join(''):'<p class="notice">Demo · No se envían mensajes a Meta.</p>'}
 <div class="inbox ${c?'opened':''}"><section class="people"><div class="filters">${channels.map((name,i)=>`<button class="${filter===i?'accent':'light'}" data-channel="${i}">${name}</button>`).join('')}</div>
 ${chatList(list.filter(x=>!filter||x.ch===filter))}</section>
 <section class="thread">${c?`<div class="tools"><button class="light" data-back>← Lista</button><b>${escapeText(c.name)}</b><em class="ch${c.ch}">${channels[c.ch]}</em></div>
 <button class="light" data-human>${c.human?'Cerrar derivación':'Derivar a una persona'}</button>
 <div class="messages">${c.thread?c.thread.map(r=>'<p class="'+(r.mine?'mine':'')+'">'+escapeText(r.body)+'</p>').join(''):'<p>'+escapeText(c.msg)+'</p>'}${c.replies.map(r=>'<p class="mine">'+escapeText(r)+'</p>').join('')}</div>
 <form id="respond"><input required maxlength="600" aria-label="Respuesta de prueba" placeholder="Escribe una respuesta…"><button>${cloud?'Enviar':'Simular envío'}</button></form>`:'<h2>Selecciona una conversación</h2><p>Aquí verás los mensajes del cliente.</p>'}</section></div>`
 if(c){
 const log=$('.messages')
 log.scrollTop=log.scrollHeight
 $('#respond').onsubmit=e=>{
 e.preventDefault()
 const msg=$('#respond input').value.trim()
 if(!msg)return
 updateChat(c.id,msg);$('#respond input').focus()
 }
 }
}
async function refreshMessages(chat,msg){
 const session=cloud
 try{
 const list=await api(msg?'send':'chats',msg?{peer:chat.peer,ch:chat.ch,text:msg}:{})
 if(session!==cloud)return
 cloud.chats=list
 selected=chat?list.findIndex(c=>c.peer===chat.peer&&c.ch===chat.ch):-1
 render()
 }catch{alert('No se pudo confirmar la operación. Actualiza antes de volver a enviar.')}
}
function updateChat(id,msg,toggle=false){
 const chats=conversations()
 if(cloud){
 const c=chats[id]
 if(toggle){const next=structuredClone(data);next.handoffs??={};next.handoffs[c.ch+':'+c.peer]=!c.human;return cloudSave(next)}
 if(msg){if(confirm('¿Enviar la respuesta a '+c.peer+'?'))refreshMessages(c,msg);return}
 cloud.chats[id].read=true;selected=id;page=4;render();return
 }
 if(toggle)chats[id].human=!chats[id].human
 chats[id].read=true
 if(msg)chats[id].replies.push(msg)
 try{localStorage.setItem(chatKey(),JSON.stringify(chats))}catch{alert('No se pudo guardar la conversación.');return}
 selected=id;page=4;render()
}

function answer(items,q){
 const intro='Soy el asistente automatizado. '
 const unknown=intro+'No puedo confirmarlo. Indica producto, color y talla o consulta al personal.'
 const text=fold(q).replace(/\btenies\b/g,'teneis').replace(/\bcamseta\b/g,'camiseta').replace(/\bmediana\b/g,'m').replace(/[¿?¡!,.:;]/g,' ').replace(/\s+/g,' ').trim()
 if(/\b(persona|humano|humana|agente|empleado|alguien)\b/.test(text))return intro+'Puedes consultar al personal. La demo no conecta con personas reales.'
 if(/%|descuento|oferta|plazo|entrega|envio|devolucion|rebaja|promocion|cupon|cambiar/.test(text))return intro+'No puedo confirmarlo. Consulta al personal de la tienda.'
 if(/\bpedido\b/.test(text)){
 const id=text.match(/#?\d+/)?.[0]
 const name=text.split(/pedido (?:de |del )/)[1]
 const matches=data.sales.filter(s=>id?Number(s.orderNumber?.slice(1))===Number(id.replace('#','')):name&&(' '+fold(s.customer)+' ').includes(' '+name+' '))
 if(matches.length>1)return intro+'Hay varios pedidos. Indica el número para consultar uno.'
 const r=matches[0]
 return r&&statuses.includes(r.status)?intro+'Pedido '+r.orderNumber+' · '+r.status+'.':intro+'No puedo confirmarlo. Comprueba el número de pedido o consulta al personal.'
 }
 const sizes=/\btallas\b/.test(text)
 const tokenize=v=>fold(v).split(/\s+/).filter(Boolean).map(w=>({azules:'azul',blancas:'blanco',blanca:'blanco',negros:'negra',negro:'negra'})[w]||(w.length>3?w.replace(/s$/,''):w))
 const key=words=>words.sort().join(' ')
 const wanted=key(tokenize(text.replace(/\b(alguna|algo|queda|quedan|teneis|hay|tienes|tiene|tienen|en|talla|tallas|del|de|la|las|los|el|cuanto|cuesta|cuestan|precio|que|por|favor|hola|una|un|me|puedes|decir|cual|es|disponibles|disponible)\b/g,' ')))
 const hits=items.filter(r=>key(tokenize([r.product,r.color,sizes?'':r.size].join(' ')))===wanted)
 if(sizes&&hits.length){
 const available=hits.filter(r=>r.stock>0).map(r=>r.size+' ('+r.stock+' ud.)')
 return intro+(available.length?'Tallas disponibles: '+available.join(', '):'Todas las tallas están agotadas.')
 }
 if(!hits.length&&wanted){
  const options=items.filter(r=>wanted.split(' ').every(w=>tokenize([r.product,r.color,r.size].join(' ')).includes(w)))
  const products=[...new Set(options.map(r=>r.product))]
  if(products.length>1)return intro+'¿A qué producto te refieres? '+products.slice(0,4).join(', ')+'…'
  if(options.length===1)hits.push(options[0])
 }
 if(hits.length!==1)return unknown
 const r=hits[0]
 return intro+label(r)+' · '+(r.stock?r.stock+' ud.':'agotado')+' · '+money(r.price)
}

function assistantSnapshot(db){
 return {
  demo:true,
  items:db.items.map(({product,color,size,stock,price})=>({product,color,size,stock,price})),
  sales:db.sales.map(({orderNumber,number,status})=>({orderNumber,number,status})),
  policies:db.policies
 }
}

function assistantView(items,request=location.protocol==='file:'?null:api){
 view.innerHTML=`<form id="query"><label>Pregunta por productos o pedidos<input required maxlength="600" value="¿Queda camiseta negra en talla M?"></label>
 <button>Consultar</button></form><p id="aiStatus" role="status"></p>
 <p class="line" id="reply" role="status" hidden></p><small id="assistantMode"></small>`
 const form=$('#query'),input=$('#query input'),button=$('#query button')
 const mode=$('#assistantMode'),status=$('#aiStatus'),reply=$('#reply')
 let previous=[]
 const demo=!cloud
 const fallback='Demo local: responde solo con los datos de la demo. Sin IA ni envío de mensajes.'
 const offline='Asistente con IA no disponible: no se pudo contactar con el servidor.'
 function unavailable(message){
  previous=[]
  status.textContent=message
  mode.textContent=demo?fallback:''
 }
 async function query(check){
  const question=input.value.trim()
  if(!check&&(!question||input.value.length>600))return
  reply.hidden=true
  button.disabled=true
  try{
   if(!request){
    unavailable('Abre Datika con Iniciar.cmd para conectar con el servidor de IA.')
   }else{
    status.textContent=check?'Comprobando disponibilidad…':'Consultando…'
    const body=check?{demo,check:true}:{question,previous,...(demo?assistantSnapshot(data):{})}
    const result=await request('ask',body)
    if(!form.isConnected)return
    if(result.available!==false){
     status.textContent=''
     mode.textContent='Asistente automatizado · OpenAI interpreta la consulta. Los datos se comprueban en la tienda.'
     if(!check){
      previous=result.context||[]
      reply.textContent=result.text
      reply.hidden=false
     }
     return
    }
    unavailable(result.text)
   }
  }catch{
   unavailable(offline)
  }finally{
   button.disabled=false
  }
  if(demo&&!check&&form.isConnected){
   reply.textContent=answer(items,question)
   reply.hidden=false
  }
 }
 form.onsubmit=e=>{e.preventDefault();if(!button.disabled)query(false)}
 query(true)
}
