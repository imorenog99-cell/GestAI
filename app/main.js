'use strict';
const $=s=>document.querySelector(s), view=$('#view'), editor=$('#editor')
const tabs=[...document.querySelectorAll('nav button')]
const money=n=>(n/100).toLocaleString('es-ES',{style:'currency',currency:'EUR'})
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const label=r=>[r.product,r.color,r.size].join(' · ')
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
const key=()=> 'gestion.demo.v1.'+$('#shop').selectedIndex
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
 data=raw===null?sample($('#shop').selectedIndex):JSON.parse(raw)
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
function sale(db,i){
 const r=db.items[i]
 if(!r||r.stock<1)return null
 const next=structuredClone(db)
 next.items[i].stock--
 next.sales.unshift({name:label(r),price:r.price,cost:r.cost,date:Date.now()})
 return next
}
function row(r,i){
 return '<div class="line"><div><b>'+escapeText(label(r))+'</b><br>'+money(r.price)+' · <span class="'+(r.stock<=2?'low':'')+'">'+r.stock+' ud.</span></div>'+
 (page===1?'<button class="light" data-edit="'+i+'">Editar</button>':'')+
 '<button data-sell="'+i+'" '+(r.stock?'':'disabled')+'>'+(r.stock?'Vender 1':'Agotado')+'</button></div>'
}
const paths=['M3 10 12 3l9 7v11h-7v-7h-4v7H3Z','M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10','M3 3h3l3 13h10l3-9H7M10 20h1m7 0h1','M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z','M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5']
const icon=i=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'
tabs.forEach((t,i)=>t.innerHTML=icon(i)+'<span>'+t.textContent+'</span>')
const channels=['Todos','WhatsApp','Instagram']
const contacts=[
 [['Lucía Pérez',1,'¿Queda la camiseta negra en M?'],['Mario Ruiz',2,'¿Hacéis envíos a Valencia?'],['Ana Vidal',1,'¿Puedo pasar a recoger el pedido hoy?'],['Sofía Gil',2,'Gracias por la ayuda.']],
 [['Carlos Díaz',2,'¿Tenéis zapatillas blancas del 39?'],['Mar Ortega',1,'¿A qué hora cerráis?']]
]
let selected=-1,filter=0
const chatKey=()=>key()+'.chats'
function conversations(){
 const saved=JSON.parse(localStorage.getItem(chatKey())||'{}')
 return contacts[$('#shop').selectedIndex].map(([name,ch,msg],id)=>({name,ch,msg,id,read:id===3,replies:[],...saved[id]}))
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
let days=7, example=false, mode='price'
function dashboard(items,sales,rows){
 const now=new Date()
 const day=i=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i)
 const points=Array.from({length:days},(_,i)=>({date:day(i-days+1),price:0,profit:0,count:0}))
 const byDate=new Map(points.map(p=>[p.date.toDateString(),p]))
 const top=new Map()
 const source=example?Array.from({length:30},(_,i)=>Array.from({length:[3,5,2,6,4,8,7,3,6][i%9]},(_,j)=>{
 const r=items[(i+j*j)%items.length]
 return {name:label(r),price:r.price,cost:r.cost,date:day(-i)}
 })).flat():sales
 for(const s of source){
 const p=byDate.get(new Date(s.date).toDateString())
 if(!p)continue
 p.price+=s.price;p.profit+=s.price-s.cost;p.count++
 top.set(s.name,(top.get(s.name)||0)+1)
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
 const counts=[items.filter(r=>r.stock>2).length,items.filter(r=>r.stock>0&&r.stock<=2).length,items.filter(r=>!r.stock).length]
 const a=counts[0]*100/items.length,b=100-counts[2]*100/items.length
 const colors=['#188875','#f0b53b','#d56347']
 const select=(options,current)=>options.map(([k,t])=>`<option value="${k}" ${k===current?'selected':''}>${t}</option>`).join('')
 view.innerHTML=`
 <div class="tools"><button id="sample" class="light">${example?'Volver a mis ventas':'Ver ejemplo con ventas'}</button>
 <select id="days" aria-label="Periodo">${select([[7,'7 días'],[14,'14 días'],[30,'30 días']],days)}</select></div>
 ${example?'<p class="notice">Ventas ficticias de ejemplo · No afectan al inventario ni al historial.</p>':''}
 <div class="grid">${metrics.map(([k,v])=>`<article>${k}<strong>${v}</strong></article>`).join('')}</div>
 <div class="panels"><section><div class="tools"><h2>Evolución diaria</h2><select id="mode" aria-label="Indicador">${select([['price','Ingresos'],['profit','Margen']],mode)}</select></div>
 <output id="detail">${total('count')?'Selecciona una barra para ver el importe':'Sin ventas en este periodo. Prueba el ejemplo.'}</output>
 <div class="bars">${bars}</div><div class="tools"><small>${short(points[0].date)}</small><small>Hoy</small></div></section>
 <section class="recent"><div class="tools"><h2>Mensajes</h2><button class="light" data-all>Ver todos →</button></div>${chatList(conversations().slice(0,3))}</section></div>
 <div class="panels lower"><section><h2>Más vendidos</h2><small>UNIDADES POR VARIANTE</small>
 ${ranked.map(([name,n])=>`<div class="rank">${escapeText(name)} <b>${n}</b></div><div class="track"><i style="width:${100*n/ranked[0][1]}%"></i></div>`).join('')||'<p>Al registrar ventas verás aquí qué tallas y colores tienen más salida.</p>'}</section>
 <section><div class="tools"><h2>Inventario actual</h2><button onclick="tabs[1].click()">Ver inventario</button></div>
 <div class="stock"><div class="ring" style="background:conic-gradient(#188875 0 ${a}%,#f0b53b ${a}% ${b}%,#d56347 ${b}% 100%)"><b>${items.reduce((s,r)=>s+r.stock,0)} ud.</b></div>
 <div>${counts.map((n,i)=>`<div><span style="color:${colors[i]}">●</span> ${['Con stock','Solo 1 o 2','Agotadas'][i]} · <b>${n}</b></div>`).join('')}<small>VARIANTES</small></div>
 <div>Valor a coste<strong>${money(items.reduce((s,r)=>s+r.stock*r.cost,0))}</strong></div></div></section>
 </div><h2>Para reponer</h2>${rows.filter((_,i)=>items[i].stock<=2).join('')||'Todas las variantes tienen más de 2 unidades.'}`
 $('#days').onchange=e=>{days=Number(e.target.value);render()}
 $('#mode').onchange=e=>{mode=e.target.value;render()}
 $('#sample').onclick=()=>{example=!example;render()}
 $('.bars').onclick=e=>{const btn=e.target.closest('button');if(btn)$('#detail').textContent=btn.title}
}
function render(){
 tabs.forEach((t,i)=>t.className=i===page?'active':'')
 $('#title').textContent=['Resumen','Inventario','Ventas','Asistente de prueba','Mensajes'][page]
 const unread=conversations().filter(c=>!c.read).length
 tabs[4].innerHTML=icon(4)+'<span>Mensajes</span>'+(unread?'<b>'+unread+'</b>':'')
 if(page===4)inbox()
 const {items,sales}=data
 const rows=items.map(row)
 if(page!==0)example=false
 if(page===0)dashboard(items,sales,rows)
 if(page===1)view.innerHTML='<div class="tools"><button data-edit="-1">+ Añadir variante</button><button class="accent" data-export>↓ Descargar Excel</button></div><h2>'+items.length+' variantes</h2>'+rows.join('')
 if(page===2)view.innerHTML='<button onclick="tabs[1].click()">Registrar desde inventario</button><h2>Historial</h2>'+(sales.map(s=>'<div class="line"><div>'+escapeText(s.name)+'<br><small>'+new Date(s.date).toLocaleString('es-ES')+'</small></div>'+money(s.price)+'</div>').join('')||'Aún no hay ventas.')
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
 const {edit,sell}=e.target.dataset
 if(sell!==undefined){
 const r=data.items[sell]
 if(r.stock && confirm('¿Confirmar venta de '+label(r)+' por '+money(r.price)+'?'))save(sale(data,sell))
 }
 if(edit!==undefined){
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
tabs.forEach((t,i)=>t.onclick=()=>{page=i;render();window.scrollTo(0,0)})
$('#shop').onchange=()=>{example=false;selected=-1;filter=0;load()}
load()
if(location.protocol==='http:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>$('#status').textContent='Modo sin conexión no disponible.')
