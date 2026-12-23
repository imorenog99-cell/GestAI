'use strict';
const $=s=>document.querySelector(s), view=$('#view'), editor=$('#editor')
const tabs=[...document.querySelectorAll('nav button')]
const money=n=>(n/100).toLocaleString('es-ES',{style:'currency',currency:'EUR'})
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const label=r=>[r.product,r.color,r.size].join(' · ')
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
const key=()=> 'gestion.demo.v1.'+$('#shop').selectedIndex
const statuses=['Pendiente','Enviado','Entregado']
const clients=['Lucía','Marcos','Ana','Sergio','Nerea','Iván','Rocío','Elena','Julia','Luis','Bruno','Celia','Raúl','Lola','Mario','Inés','Alba','Hugo','Carla','Leo','Eva','Clara','Mateo','Irene'].map((n,i)=>n+' '+['Pérez','Romero','Fuentes','Mora','Ríos','Soto','Rey'][i%7])
function seed(){
 const suppliers=['Trama Norte','Calzado Alba','Denim Sur','Lino Mar','Punto Verde','Senda Urbana'].map((name,i)=>({name,email:'pedidos'+(i+1)+'@example.com'}))
 const items=[]
 ;['Camiseta','Zapatillas','Vaquero','Camisa','Jersey','Sudadera','Polo','Botines','Falda','Vestido','Cárdigan','Chaqueta'].forEach((product,i)=>{
 const price=[2500,6900,4990,3400,3900,4500,2800,8900,3700,6200,5400,7900][i]
 for(const color of (i%2?['Blanco','Arena']:['Negra','Azul'])){
 for(const size of (i%6===1?['38','39','40','41']:['S','M','L','XL'])){
 items.push({product,color,size,price,cost:Math.round(price*.44),stock:(items.length*17+9)%43,supplier:suppliers[i%6].name})
 }} })
 const sales=Array.from({length:240},(_,i)=>{
 const r=items[(i*37+Math.floor(i/7))%items.length],quantity=1+(i%5===0?2:i%3===0?1:0)
 const date=new Date();date.setDate(date.getDate()-Math.floor(i/8));if(i>=8)date.setHours(18-i%8,i%60)
 return {name:label(r),quantity,customer:clients[i%clients.length],cost:r.cost*quantity,price:r.price*quantity,date:+date,status:statuses[i<6?0:i<18?1:2]}
 })
 return {items,sales,suppliers}
}
function customers(){return [...new Set(data.sales.map(s=>s.customer).filter(Boolean))]}
function directory(){
 if(page===5)view.innerHTML=(clientFilter?'<button class="light" data-clients>← Todos los clientes</button>':'')+(customers().filter(n=>!clientFilter||clientFilter===n).map(n=>{
 const orders=data.sales.filter(s=>s.customer===n)
 const id=conversations().findIndex(c=>c.name===n)
 return `<section><div class="tools"><b>${escapeText(n)}</b>${id<0?'':'<button data-chat="'+id+'">Abrir chat</button>'}</div>${orders.length} compras · ${money(orders.reduce((t,s)=>t+s.price,0))}<details ${clientFilter?'open':''}><summary>Pedidos</summary>${orders.map(s=>'<p><button class="light" data-order="'+data.sales.indexOf(s)+'">'+orderNo(data.sales.indexOf(s))+' · '+(s.status||'Entregado')+'</button> '+escapeText(s.name)+' × '+(s.quantity||1)+' · '+money(s.price)+'</p>').join('')}</details></section>`
 }).join('')||'Añade un cliente al registrar una venta.')
 if(page===6){
 view.innerHTML='<form class="line" id="vendor"><label>Proveedor<input name="vendorName" required maxlength="60"></label><label>Correo<input type="email" name="email" maxlength="120"></label><button>Añadir proveedor</button></form>'+data.suppliers.map(v=>{
 const list=data.items.filter(r=>r.supplier===v.name)
 return `<section><h2>${escapeText(v.name)}</h2>${escapeText(v.email)}<p>${list.length} variantes · ${list.reduce((t,r)=>t+r.stock,0)} unidades · ${list.filter(r=>r.stock<=2).length} por reponer</p><details><summary>Ver productos</summary>${list.map(r=>'<p>'+escapeText(label(r))+' · '+r.stock+' ud.</p>').join('')}</details></section>`
 }).join('')
 $('#vendor').onsubmit=e=>{
 e.preventDefault()
 const form=new FormData(e.target),name=form.get('vendorName').trim()
 if(!name||data.suppliers.some(v=>norm(v.name)===norm(name)))return alert('Indica un nombre único.')
 save({...data,suppliers:[...data.suppliers,{name,email:form.get('email')}]})
 }
 }
}
let stage=0, clientFilter='', query=''
const orderNo=i=>'#'+String(data.sales.length-i).padStart(4,'0')
function historyPage(){
 view.innerHTML='<button onclick="tabs[1].click()">Registrar venta</button><h2>Historial de ventas</h2>'+ (data.sales.map((s,i)=>`<div class="line"><div><b>${escapeText(s.customer||'Sin cliente')}</b><br>${escapeText(s.name)} × ${s.quantity||1}<br><small>${new Date(s.date).toLocaleDateString('es-ES')}</small></div>${money(s.price)} <button class="light" data-order="${i}">Pedido ${orderNo(i)}</button></div>`).join('')||'Aún no hay ventas.')
}
function orderList(){
 const list=data.sales.map((s,i)=>{
 const state=s.status||'Entregado',pos=statuses.indexOf(state)
 if(stage&&stage!==pos+1)return ''
 if(!norm([orderNo(i),s.customer,s.name].join(' ')).includes(norm(query)))return ''
 const timeline=statuses.map((st,j)=>{
 const stamp=j===0?s.date:s.events?.[st]
 return `<li class="${j<=pos?'done':''}">${j<=pos?'✓ ':''}${st} <small>${stamp?new Date(stamp).toLocaleString('es-ES'):j<=pos?'Fecha sin registrar':''}</small></li>`
 }).join('')
 return `<section class="ticket"><div class="tools"><b>Pedido ${orderNo(i)}</b><span class="badge state${pos}">${state}</span></div>
 ${s.customer?'<button class="buyer" data-customer="'+i+'">'+escapeText(s.customer)+' →</button>':'<button class="light" data-assign="'+i+'">Asignar cliente</button>'}
 <div class="tools"><span>${escapeText(s.name)} × ${s.quantity||1}</span><b>${money(s.price)}</b></div>
 <div class="tools"><details><summary>Seguimiento · ${new Date(s.date).toLocaleDateString('es-ES')}</summary><ul>${timeline}</ul></details>
 ${pos<2&&s.customer?'<button data-advance="'+i+'">Marcar '+statuses[pos+1].toLowerCase()+'</button>':''}</div></section>`
 }).join('')
 $('#tickets').innerHTML=list||'<p>No hay pedidos con estos filtros.</p>'
}
function orderPage(){
 view.innerHTML='<input id="findOrder" type="search" aria-label="Buscar pedido" placeholder="Número, cliente o producto"><div class="stages">'+['Todos',...statuses].map((s,i)=>'<button class="'+(stage===i?'accent':'light')+'" data-stage="'+i+'">'+s+' · '+data.sales.filter(r=>!i||(r.status||'Entregado')===s).length+'</button>').join('')+'</div><div id="tickets"></div>'
 $('#findOrder').value=query
 $('#findOrder').oninput=e=>{query=e.target.value;orderList()}
 orderList()
}

function sample(second){
 return {sales:[],items:[
 {product:'Camiseta',color:'Negra',size:'M',cost:1100,price:second?3000:2500,stock:second?6:1},
 {product:'Camiseta',color:'Negra',size:'L',cost:1100,price:2500,stock:4},
 {product:'Zapatillas',color:'Blancas',size:'39',cost:3900,price:6900,stock:2}
 ]}
}
let page=0,data,raw,index
function load(){
 try{
 raw=localStorage.getItem(key())
 data=raw===null?($('#shop').selectedIndex===2?seed():sample($('#shop').selectedIndex)):JSON.parse(raw)
 data.suppliers??=[]
 if(raw===null&&$('#shop').selectedIndex===2){raw=JSON.stringify(data);localStorage.setItem(key(),raw)}
 render()
 }catch{view.textContent='No se pueden leer los datos. Abre la app desde el inicio local y permite el almacenamiento.'}
}
function save(next){
 try{
 if(localStorage.getItem(key())!==raw){load();alert('Los datos han cambiado. Revisa la tienda y vuelve a intentarlo.');return}
 const value=JSON.stringify(next)
 localStorage.setItem(key(),value)
 raw=value;data=next;render()
 }catch{alert('No se pudo guardar. Comprueba el espacio y los permisos del navegador.')}
}
function sale(db,i,quantity=1,customer=""){
 const r=db.items[i]
 if(!r||!Number.isInteger(quantity)||quantity<1||r.stock<quantity)return null
 const next=structuredClone(db)
 next.items[i].stock-=quantity
 next.sales.unshift({name:label(r),quantity,customer:customer.trim(),status:statuses[0],price:r.price*quantity,cost:r.cost*quantity,date:Date.now()})
 return next
}
function row(r,i){
 return '<div class="line"><div><b>'+escapeText(label(r))+'</b><br>'+money(r.price)+' · <span class="'+(r.stock<=2?'low':'')+'">'+r.stock+' ud.</span></div>'+
 (page===1?'<button class="light" data-edit="'+i+'">Editar</button>':'')+
 '<button data-sell="'+i+'" '+(r.stock?'':'disabled')+'>'+(r.stock?'Vender':'Agotado')+'</button></div>'
}
const paths=['M3 10 12 3l9 7v11h-7v-7h-4v7H3Z','M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10','M3 3h3l3 13h10l3-9H7M10 20h1m7 0h1','M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z','M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5']
paths.push('M4 21v-3a8 6 0 0 1 16 0v3M12 3a4 4 0 1 0 .1 0','M2 5h12v12H2ZM14 9h5l3 5v3h-8M6 17a2 2 0 1 0 .1 0M18 17a2 2 0 1 0 .1 0')
paths.push('M5 4h14v18H5ZM9 2h6v5H9ZM9 12h6M9 17h4')
const icon=i=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'
tabs.forEach((t,i)=>t.innerHTML=icon(i)+'<span>'+t.textContent+'</span>')
const channels=['Todos','WhatsApp','Instagram']
const contacts=[
 [['Lucía Pérez',1,'¿Queda la camiseta negra en M?'],['Mario Ruiz',2,'¿Hacéis envíos a Valencia?'],['Ana Vidal',1,'¿Puedo pasar a recoger el pedido hoy?'],['Sofía Gil',2,'Gracias por la ayuda.']],
 [['Carlos Díaz',2,'¿Tenéis zapatillas blancas del 39?'],['Mar Ortega',1,'¿A qué hora cerráis?']]
]
contacts.push(clients.map((n,i)=>[n,1+i%2,['¿Tenéis la camiseta negra en M?','¿Hacéis envíos a Bilbao?','¿Puedo cambiar la talla?','¿Cuándo sale mi pedido?','¿Tenéis botas en el 39?','¿Abrís los sábados?','¿Hay más colores?','¿Puedo reservar una prenda?'][i%8]]))
let selected=-1,filter=0
const chatKey=()=>key()+'.chats'
function conversations(){
 const saved=JSON.parse(localStorage.getItem(chatKey())||'{}')
 return contacts[$('#shop').selectedIndex].map(([name,ch,msg],id)=>({name,ch,msg,id,read:id===3||id>6,replies:[],...saved[id]}))
}
function chatList(list){
 return list.map(c=>`<button class="contact ${selected===c.id&&page===4?'chosen':''}" data-chat="${c.id}"><span class="avatar ch${c.ch}">${c.name.split(' ').map(s=>s[0]).join('')}</span><span class="preview"><b>${c.name}</b> <em class="ch${c.ch}">${channels[c.ch]}</em><span>${escapeText(c.replies.length?'Tú: '+c.replies.at(-1):c.msg)}</span></span>${c.read?'':'<i aria-label="Sin leer"></i>'}</button>`).join('')
}
function inbox(){
 const list=conversations(), c=list[selected]
 view.innerHTML=`<p class="notice">Demo · Las respuestas se guardan en este navegador. No se envían a Meta.</p>
 <div class="inbox ${c?'opened':''}"><section class="people"><div class="filters">${channels.map((name,i)=>`<button class="${filter===i?'accent':'light'}" data-channel="${i}">${name}</button>`).join('')}</div>
 ${chatList(list.filter(x=>!filter||x.ch===filter))}</section>
 <section class="thread">${c?`<div class="tools"><button class="light" data-back>← Lista</button><b>${c.name}</b><em class="ch${c.ch}">${channels[c.ch]}</em></div>
 <div class="messages"><p>${c.msg}</p>${c.replies.map(r=>'<p class="mine">'+escapeText(r)+'</p>').join('')}</div>
 <form id="respond"><input required maxlength="600" aria-label="Respuesta de prueba" placeholder="Escribe una respuesta…"><button>Simular envío</button></form>`:'<h2>Selecciona una conversación</h2><p>Aquí verás los mensajes del cliente.</p>'}</section></div>`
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
function updateChat(id,msg){
 const chats=conversations()
 chats[id].read=true
 if(msg)chats[id].replies.push(msg)
 try{localStorage.setItem(chatKey(),JSON.stringify(chats))}catch{alert('No se pudo guardar la conversación.');return}
 selected=id;page=4;render()
}
let days=7, mode='price'
function dashboard(items,sales,rows){
 const now=new Date()
 const day=i=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i)
 const points=Array.from({length:days},(_,i)=>({date:day(i-days+1),price:0,profit:0,count:0}))
 const previous=points.map((_,i)=>({date:day(i-2*days+1),price:0,profit:0,count:0,units:0}))
 points.forEach(p=>p.units=0)
 const byDate=new Map([...previous,...points].map(p=>[p.date.toDateString(),p]))
 const top=new Map()
 for(const s of sales){
 const p=byDate.get(new Date(s.date).toDateString())
 if(!p)continue
 p.price+=s.price;p.profit+=s.price-s.cost;p.count++;p.units+=s.quantity||1
 if(p.date<points[0].date)continue
 top.set(s.name,(top.get(s.name)||0)+(s.quantity||1))
 }
 const total=k=>points.reduce((a,p)=>a+p[k],0)
 const metrics=[['Ingresos',money(total('price'))],['Margen bruto',money(total('profit'))],['Ventas',total('count')],['Venta media',money(total('count')?Math.round(total('price')/total('count')):0)]]
 const high=Math.max(1,...points.map(p=>p[mode])),low=Math.min(0,...points.map(p=>p[mode]))
 const scale=v=>100*v/(high-low)
 const short=d=>d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})
 const bars=points.map((p,i)=>{
 const v=p[mode],text=short(p.date)+' · '+money(v)
 return `<button class="bar" title="${text}" aria-label="${text}" data-point="${i}"><i style="bottom:${scale(Math.min(0,v)-low)}%;height:${scale(Math.abs(v))}%;background:${v<0?'#bd5035':i===days-1?'#91c943':'#188875'}"></i></button>`
 }).join('')
 const ranked=[...top].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const prior=k=>previous.reduce((a,p)=>a+p[k],0)
 const average=p=>p.count?p.price/p.count:0
 const stats=points.map(p=>[p.price,p.profit,p.count,average(p)])
 const before=[prior('price'),prior('profit'),prior('count'),average({price:prior('price'),count:prior('count')})]
 const after=[total('price'),total('profit'),total('count'),average({price:total('price'),count:total('count')})]
 function change(i){
 const a=after[i],b=before[i]
 if(!b||i===3&&!total('count'))return 'Sin comparativa'
 if(a===b)return 'Sin cambios'
 return (a>b?'↑ ':'↓ ')+(100*Math.abs(a-b)/Math.abs(b)).toLocaleString('es-ES',{maximumFractionDigits:1})+' %'
 }
 function spark(i){
 const values=stats.map(v=>v[i]),min=Math.min(0,...values),span=Math.max(...values)-min||1
 const coords=values.map((v,j)=>[j*200/(days-1),32-28*(v-min)/span].join(',')).join(' ')
 return `<svg class="spark" aria-hidden="true" viewBox="0 0 200 36" preserveAspectRatio="none"><polygon points="0,36 ${coords} 200,36" fill="currentColor" opacity=".13"/><polyline points="${coords}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`
 }
 const peak=Math.max(1,...points.map(p=>p.units))
 const volume=points.map(p=>{
 const text=short(p.date)+' · '+p.count+(p.count===1?' venta · ':' ventas · ')+p.units+(p.units===1?' unidad':' unidades')
 return `<button class="bar" title="${text}" aria-label="${text}"><i style="height:${100*p.units/peak}%;bottom:0;background:#c5bafa"></i><i style="height:${100*p.count/peak}%;bottom:0;background:#6451c8"></i></button>`
 }).join('')
 const best=points.reduce((best,p)=>p.price>best.price?p:best)
 const select=(options,current)=>options.map(([k,t])=>`<option value="${k}" ${k===current?'selected':''}>${t}</option>`).join('')
 view.innerHTML=`
 <div class="tools"><b>Resumen de ventas</b>
 <select id="days" aria-label="Periodo">${select([[7,'7 días'],[14,'14 días'],[30,'30 días']],days)}</select></div>

 <div class="grid summary">${metrics.map(([k,v],i)=>`<article>${k}<strong>${v}</strong><span>${change(i)}</span>${spark(i)}</article>`).join('')}</div>
 <p class="comparison">Comparación con los ${days} días anteriores · ${short(previous[0].date)} – ${short(previous.at(-1).date)}</p><div class="panels charts"><section><div class="tools"><h2>Evolución diaria</h2><select id="mode" aria-label="Indicador">${select([['price','Ingresos'],['profit','Margen']],mode)}</select></div>
 <output id="detail">${total('count')?'Mejor día por ingresos: '+short(best.date)+' · '+money(best.price):'Sin ventas en este periodo.'}</output>
 <div class="bars">${bars}</div><div class="tools"><small>${short(points[0].date)}</small><small>Hoy</small></div></section>
 <section><h2>Actividad comercial</h2><div class="legend"><b>● ${total('count')} ${total('count')===1?'venta':'ventas'}</b><b>● ${total('units')} ${total('units')===1?'unidad':'unidades'}</b></div>
 <output id="volumeDetail">Selecciona un día para ver el detalle</output>
 <div class="bars volume">${volume}</div><div class="tools"><small>${short(points[0].date)}</small><small>Hoy</small></div></section></div>
 <div class="panels lower"><section class="recent"><div class="tools"><h2>Mensajes</h2><button class="light" data-all>Ver todos →</button></div>${chatList(conversations().slice(0,3))}</section>
 <section><h2>Más vendidos</h2><small>UNIDADES POR VARIANTE</small>
 ${ranked.map(([name,n])=>`<div class="rank">${escapeText(name)} <b>${n}</b></div><div class="track"><i style="width:${100*n/ranked[0][1]}%"></i></div>`).join('')||'<p>Al registrar ventas verás aquí qué tallas y colores tienen más salida.</p>'}</section>
 </div><h2>Para reponer</h2>${rows.filter((_,i)=>items[i].stock<=2).join('')||'Todas las variantes tienen más de 2 unidades.'}`
 $('#days').onchange=e=>{days=Number(e.target.value);render()}
 $('#mode').onchange=e=>{mode=e.target.value;render()}

 $('.volume').onclick=e=>{const btn=e.target.closest('button');if(btn)$('#volumeDetail').textContent=btn.title}
 $('.bars').onclick=e=>{const btn=e.target.closest('button');if(btn)$('#detail').textContent=btn.title}
}
function render(){
 tabs.forEach((t,i)=>t.className=i===page?'active':'')
 $('#title').textContent=['Resumen','Inventario','Ventas','Asistente de prueba','Mensajes','Clientes','Proveedores','Pedidos'][page]
 const unread=conversations().filter(c=>!c.read).length
 tabs[4].innerHTML=icon(4)+'<span>Mensajes</span>'+(unread?'<b>'+unread+'</b>':'')
 if(page===4)inbox()
 const {items,sales}=data
 const rows=items.map(row)

 if(page===0)dashboard(items,sales,rows)
 if(page===1)view.innerHTML='<div class="tools"><button data-edit="-1">+ Añadir variante</button><button class="accent" data-export>↓ Descargar Excel</button></div><h2>'+items.length+' variantes</h2>'+rows.join('')
 if(page===2)historyPage()
 if(page===7)orderPage()
 if(page===5||page===6)directory()
 if(page===3){
 view.innerHTML='<form id="query"><label>Producto, color y talla<input required value="¿Queda camiseta negra en talla M?"></label><button>Consultar</button></form><p class="line" id="reply" role="status"></p><p>Simulación por palabras clave. Sin IA ni envío de mensajes.</p>'
 $('#query').onsubmit=e=>{e.preventDefault();$('#reply').textContent=answer(items,$('#query input').value)}
 $('#query').requestSubmit()
 }
}
function answer(items,q){
 const clean=s=>norm(s.replace(/[¿?¡!,]/g,' '))
 const text=clean(q).replace(/^(queda |quedan |hay |tienes )/,'').replace(' en talla ',' ').replace(' talla ',' ')
 const hits=items.filter(r=>clean([r.product,r.color,r.size].join(' '))===text)
 const r=hits[0]
 return 'Soy el asistente automatizado. '+(hits.length===1?label(r)+': '+(r.stock?r.stock+' ud.':'agotado')+' · '+money(r.price):'No puedo confirmarlo. Indica producto, color y talla o consulta al personal.')
}
view.onclick=e=>{
 const action=e.target.closest?.('button')?.dataset||{}
 if('export' in action){
   load()
   const shop=$('#shop').selectedOptions[0].textContent
   const date=new Date().toLocaleDateString('sv-SE')
   const a=document.createElement('a')
   a.href=URL.createObjectURL(inventoryBook(data.items,shop,date))
   a.download='Inventario-'+shop.replaceAll(' ','-')+'-'+date+'.xlsx'
   a.click()
   setTimeout(()=>URL.revokeObjectURL(a.href),30000)
   return
 }
 if('all' in action){filter=0;selected=-1;tabs[4].click();return}
 if('channel' in action){filter=Number(action.channel);selected=-1;render();return}
 if('back' in action){selected=-1;render();return}
 if('chat' in action){if(page!==4)filter=0;updateChat(Number(action.chat));window.scrollTo(0,0);return}
 if('order' in action){page=7;stage=0;query=orderNo(Number(action.order));render();window.scrollTo(0,0);return}
 if('customer' in action||'clients' in action){clientFilter=data.sales[action.customer]?.customer||'';page=5;render();window.scrollTo(0,0);return}
 if('assign' in action){
 const name=prompt('Nombre del cliente')?.trim()
 if(name&&name.length<=100){const next=structuredClone(data);next.sales[action.assign].customer=name;save(next)}
 return
 }
 if('stage' in action){stage=Number(action.stage);render();return}
 if('advance' in action){
 const next=structuredClone(data),order=next.sales[action.advance]
 const status=statuses[statuses.indexOf(order.status)+1]
 if(status&&confirm('¿Marcar como '+status.toLowerCase()+'?')){order.status=status;order.events={...order.events,[status]:Date.now()};save(next)}
 return
 }
 const {edit,sell}=e.target.dataset
 if(sell!==undefined){
 const r=data.items[sell]
 const form=$('#checkout'),qty=form.elements.quantity
 form.reset();qty.max=r.stock
 $('#productName').textContent=label(r)
 $('#buyers').innerHTML=customers().map(n=>'<option>'+escapeText(n)+'</option>').join('')
 qty.oninput=()=>$('#amount').textContent='Total: '+money(Number(qty.value)*r.price)
 qty.oninput()
 form.onsubmit=event=>{
 event.preventDefault()
 if(!form.elements.customer.value.trim())return alert('Indica el cliente del pedido.')
 const next=sale(data,sell,Number(qty.value),form.elements.customer.value)
 if(!next)return alert('Cantidad no disponible.')
 $('#order').close();save(next)
 }
 $('#order').showModal()
 }
 if(edit!==undefined){
 editor.elements.supplier.innerHTML='<option value="">Sin asignar</option>'+data.suppliers.map(v=>'<option>'+escapeText(v.name)+'</option>').join('')
 index=Number(edit);editor.reset();$('#error').textContent=''
 $('#heading').textContent=index<0?'Añadir variante':'Editar variante'
 if(index>=0)for(const [k,v] of Object.entries(data.items[index]))editor.elements[k].value=['price','cost'].includes(k)?v/100:v
 $('dialog').showModal()
 }
}
editor.onsubmit=e=>{
 e.preventDefault()
 const r=Object.fromEntries(new FormData(editor))
 for(const k of ['product','color','size']){r[k]=r[k].trim();if(!r[k])return $('#error').textContent='Completa los campos.'}
 if(data.items.some((x,i)=>i!==index&&norm(label(x))===norm(label(r))))return $('#error').textContent='Esta variante ya existe.'
 r.cost=Math.round(r.cost*100);r.price=Math.round(r.price*100);r.stock=Number(r.stock)
 const next=structuredClone(data)
 next.items[index<0?next.items.length:index]=r
 $('dialog').close();save(next)
}
tabs.forEach((t,i)=>t.onclick=()=>{page=i;stage=0;query=clientFilter="";render();window.scrollTo(0,0)})
$('#shop').onchange=()=>{stage=0;query=clientFilter="";selected=-1;filter=0;load()}
load()
if(location.protocol==='http:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>$('#status').textContent='Modo sin conexión no disponible.')
