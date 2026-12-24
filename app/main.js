'use strict';
const $=s=>document.querySelector(s), view=$('#view'), editor=$('#editor')
const tabs=[...document.querySelectorAll('nav button')]
const money=n=>(n/100).toLocaleString('es-ES',{style:'currency',currency:'EUR'})
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const label=r=>[r.product,r.color,r.size].join(' · ')
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
const key=()=> 'gestion.demo.v1.'+$('#shop').selectedIndex
const statuses=['Pendiente','Enviado','Entregado','Anulado']
const clients=['Lucía','Marcos','Ana','Sergio','Nerea','Iván','Rocío','Elena','Julia','Luis','Bruno','Celia','Raúl','Lola','Mario','Inés','Alba','Hugo','Carla','Leo','Eva','Clara','Mateo','Irene'].map((n,i)=>n+' '+['Pérez','Romero','Fuentes','Mora','Ríos','Soto','Rey'][i%7])
function seed(){
 const suppliers=['Trama Norte','Calzado Alba','Denim Sur','Lino Mar','Punto Verde','Senda Urbana'].map((name,i)=>({name,email:'pedidos'+(i+1)+'@example.com'}))
 const items=[]
 ;['Camiseta','Zapatillas','Vaquero','Camisa','Jersey','Sudadera','Polo','Botines','Falda','Vestido','Cárdigan','Chaqueta'].forEach((product,i)=>{
 const price=[2500,6900,4990,3400,3900,4500,2800,8900,3700,6200,5400,7900][i]
 for(const color of (i%2?['Blanco','Arena']:['Negra','Azul'])){
 for(const size of (i%6===1?['38','39','40','41']:['S','M','L','XL'])){
 items.push({sku:"MC-"+String(items.length+1).padStart(4,"0"),product,color,size,price,cost:Math.round(price*.44),stock:(items.length*17+9)%43,supplier:suppliers[i%6].name})
 }} })
 const sales=Array.from({length:240},(_,i)=>{
 const r=items[(i*37+Math.floor(i/7))%items.length],quantity=1+(i%5===0?2:i%3===0?1:0)
 const date=new Date();date.setDate(date.getDate()-Math.floor(i/8));if(i>=8)date.setHours(18-i%8,i%60)
 return {name:label(r),quantity,customer:clients[i%clients.length],customerId:demoId(i%clients.length),cost:r.cost*quantity,price:r.price*quantity,date:+date,status:statuses[i<6?0:i<18?1:2]}
 })
 return {items,sales,suppliers}
}
const demoId=i=>'MC-'+String(i+1).padStart(3,'0')
function customers(db=data){
 return [...new Map(db.sales.filter(s=>s.customerId).map(s=>[s.customerId,{id:s.customerId,name:s.customer}])).values()]
}
function migrateLocalClients(db){
 const legacy=new Map()
 for(const s of db.sales){
 if(!s.customer||s.customerId)continue
 const key=norm(s.customer),i=clients.findIndex(n=>norm(n)===key)
 if(!legacy.has(key))legacy.set(key,i>=0&&$('#shop').selectedIndex===2?demoId(i):'ant-'+crypto.randomUUID())
 s.customerId=legacy.get(key)
 }
 return legacy.size>0
}
function clientLabel(c){return c.name+' · '+c.id.slice(-8)}
function purchase(db,i,q){
 const r=db.items[i]
 if(!r?.supplier||!Number.isInteger(q)||q<1||q>999999)return null
 const next=structuredClone(db)
 ;(next.purchases??=[]).unshift({i,q,name:label(r),supplier:r.supplier,cost:r.cost*q,date:Date.now()})
 return next
}
function receive(db,id){
 const next=structuredClone(db),p=next.purchases?.[id]
 if(!p||p.received||next.items[p.i].stock+p.q>999999)return null
 next.items[p.i].stock+=p.q
 p.received=Date.now()
 return next
}
function purchasePanel(){
 const options=data.items.map((r,i)=>r.supplier?'<option value="'+i+'">'+escapeText(r.supplier+' · '+label(r))+'</option>':'').join('')
 return '<section><h2>Compras a proveedores</h2>'+(options?'<form id="purchase" class="line"><select aria-label="Variante" name="variant">'+options+'</select><label>Unidades<input type="number" name="qty" value="1" min="1" max="999999" required></label><button>Registrar pedido</button></form>':'Asigna un proveedor a una variante desde Inventario.')+
 (data.purchases||[]).map((p,i)=>'<div class="line"><div>'+escapeText(p.supplier+' · '+p.name)+' × '+p.q+' · '+money(p.cost)+'</div>'+(p.received?'Recibido '+new Date(p.received).toLocaleDateString('es-ES'):'<button data-receive="'+i+'">Recibir</button>')+'</div>').join('')+'</section>'
}
let filters={}
const sortNames={az:'Nombre A → Z',za:'Nombre Z → A',cheap:'Precio de menor a mayor',expensive:'Precio de mayor a menor',few:'Stock de menor a mayor',many:'Stock de mayor a menor',recent:'Fecha más reciente',old:'Fecha más antigua',high:'Importe de mayor a menor',low:'Importe de menor a mayor',buyer:'Cliente A → Z',buyerDesc:'Cliente Z → A',number:'Número de pedido',spent:'Total gastado de mayor a menor',least:'Total gastado de menor a mayor',orders:'Más compras',variants:'Más variantes',units:'Menos unidades'}
const salesSort=['recent','old','high','low','buyer','buyerDesc']
const configs={
 1:['variantes','Producto, color, talla, proveedor, SKU',['az','za','cheap','expensive','few','many'],['Todos','Con stock','Poco stock','Agotados']],
 2:['ventas','Cliente, producto o nº de pedido',salesSort,['Todos','Hoy','Últimos 7 días','Últimos 30 días']],
 5:['clientes','Nombre del cliente',['az','za','spent','least','orders'],[]],
 6:['proveedores','Nombre del proveedor',['az','za','variants','units'],['Todos','Con productos por reponer','Sin productos por reponer']],
 7:['pedidos','Número, cliente o producto',[...salesSort,'number'],['Todos',...statuses]]
}
function prefs(p){return filters[p]??={q:'',sort:configs[p][2][0],pick:0,supplier:'',from:'',to:''}}
function matches(value,q,variant){
 const text=fold(value)
 return fold(q).split(' ').every(w=>{
 if(variant&&/^(xxs|xs|s|m|l|xl|xxl|\d+)$/.test(w))return fold(variant.size)===w||fold(variant.sku)===w
 return text.includes(w)
 })
}
const matchesItem=(r,q)=>matches([r.product,r.color,r.size,r.supplier,r.sku].join(' '),q,r)
const needsStock=r=>r.stock<=(r.minimum??2)
const activeSales=db=>db.sales.filter(s=>s.status!=='Anulado')
function filtered(p,db=data,f=prefs(p)){
 let rows
 if(p===1)rows=db.items.map((r,i)=>({...r,i,name:label(r)})).filter(r=>
 matchesItem(r,f.q)&&
 (!f.supplier||r.supplier===f.supplier)&&[true,r.stock>0,r.stock>0&&needsStock(r),r.stock===0][f.pick])
 if(p===5){
 const clients=new Map()
 for(const s of activeSales(db))if(s.customer&&matches(s.customer+" "+s.customerId,f.q)&&(!f.exact||s.customerId===f.exact)){
 if(!clients.has(s.customerId))clients.set(s.customerId,{id:s.customerId,name:s.customer,price:0,orders:[]})
 const c=clients.get(s.customerId);c.price+=s.price;c.orders.push(s)
 }
 rows=[...clients.values()]
 }
 if(p===6)rows=db.suppliers.filter(v=>matches(v.name,f.q)).map(v=>{
 const list=db.items.filter(r=>r.supplier===v.name)
 return {...v,list,units:list.reduce((n,r)=>n+r.stock,0),low:list.some(needsStock)}
 }).filter(v=>!f.pick||v.low===(f.pick===1))
 if(p===2||p===7){
 const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-[0,0,6,29][f.pick])
 const until=f.to?new Date(f.to+'T00:00:00'):null
 if(until)until.setDate(until.getDate()+1)
 const from=f.from?+new Date(f.from+'T00:00:00'):0
 rows=db.sales.map((r,i)=>({...r,i})).filter(s=>{
 if(!matches([s.orderNumber,s.customer,s.customerId,s.name].join(' '),f.q))return false
 if(s.date<from||until&&s.date>=until)return false
 if(p===2&&s.status==='Anulado')return false
 if(p===7)return !f.pick||(s.status||'Entregado')===statuses[f.pick-1]
 return (!f.pick||s.date>=+start&&s.date<=Date.now())
 })
 }
 return rows.sort(compareBy(f.sort))
}
const collator=new Intl.Collator('es',{numeric:true,sensitivity:'base'})
const sortFields={
 az:'name',za:'name',buyer:'customer',buyerDesc:'customer',number:'orderNumber',
 high:'price',low:'price',expensive:'price',cheap:'price',spent:'price',least:'price',
 many:'stock',few:'stock',recent:'date',old:'date',units:'units',orders:'orders',variants:'list'
}
function compareBy(key){
 const direction=['za','buyerDesc','high','expensive','spent','many','recent','orders','variants'].includes(key)?-1:1
 const value=row=>{const field=row[sortFields[key]];return Array.isArray(field)?field.length:field}
 return (a,b)=>direction*collator.compare(value(a)??'',value(b)??'')
}
function filterUI(){
 const [,placeholder,sorts,choices]=configs[page],f=prefs(page)
 const options=(pairs,key)=>pairs.map(([v,t])=>'<option value="'+v+'" '+(v===key?'selected':'')+'>'+escapeText(t)+'</option>').join('')
 const extra=page===1?'<label>Proveedor<select id="supplierFilter">'+options([['','Todos'],...data.suppliers.map((v,i)=>[String(i),v.name])],String(data.suppliers.findIndex(v=>v.name===f.supplier)))+'</select></label>':(page===2||page===7)?'<label>Desde<input id="from" type="date"></label><label>Hasta<input id="to" type="date"></label>':''
 return `<section class="searchBox"><input id="lookup" type="search" aria-label="${placeholder}" placeholder="${placeholder}">
 <div class="tools"><label>Ordenar por<select id="sort">${options(sorts.map(k=>[k,sortNames[k]]),f.sort)}</select></label>${extra}</div>
 <div class="stages">${choices.map((t,i)=>'<button data-pick="'+i+'" aria-pressed="'+(i===f.pick)+'" class="'+(i===f.pick?'accent':'light')+'">'+t+'</button>').join('')}</div>
 <div class="tools"><b id="found" role="status"></b><button class="light" data-clear>Limpiar filtros</button></div></section>`
}
function bindFilters(){
 const f=prefs(page)
 const update=()=>{
 const list=filtered(page)
 $('#found').textContent=list.length+' '+(list.length===1?({1:'variante',2:'venta',5:'cliente',6:'proveedor',7:'pedido'})[page]:configs[page][0])
 if(!list.length){$('#results').innerHTML='<p class="line">No hay resultados con estos filtros <button data-clear>Limpiar filtros</button></p>';return}
 if(page===1){
 const rows=list.map(r=>row(r,r.i))
 $('#results').innerHTML='<div id="variants">'+(['az','za'].includes(f.sort)?inventoryTree(list,rows,f.q):rows.join(''))+'</div>'
 }else if(page===7)orderList(list)
 else if(page===2)historyPage(list)
 else directoryList(list)
 }
 const bind=(id,k)=>{const input=$('#'+id);input.value=f[k];input.oninput=()=>{f[k]=input.value;delete f.exact;update()}}
 bind('lookup','q')
 $('#sort').onchange=e=>{f.sort=e.target.value;update()}
 if(page===1)$('#supplierFilter').onchange=e=>{f.supplier=data.suppliers[e.target.value]?.name||'';update()}
 if(page===2||page===7){bind('from','from');bind('to','to')}
 update()
}
const orderLink=(s,title)=>'<button class="light" data-order="'+s.orderNumber+'">'+title+'</button>'
const cardList=(list,card)=>{$('#results').innerHTML=list.map(card).join('')}
function directoryList(list){
 const chatIds=page===5&&new Map(conversations().map(c=>[c.customerId,c.id]))
 if(page===5)cardList(list,({id:customerId,name:n,orders,price})=>{
 const id=chatIds.get(customerId)??-1
 return `<section><div class="tools"><b>${escapeText(clientLabel({name:n,id:customerId}))}</b>${id<0?'':'<button data-chat="'+id+'">Abrir chat</button>'}</div>${orders.length} compras · ${money(price)}<details ${prefs(5).exact?'open':''}><summary>Pedidos</summary>${orders.map(s=>'<p>'+orderLink(s,s.orderNumber+' · '+escapeText(s.status||'Entregado'))+' '+receipt(s)+' · '+money(s.price)+'</p>').join('')}</details></section>`
 })
 if(page===6)cardList(list,({name,email,list,units})=>{
 return `<section><h2>${escapeText(name)}</h2>${escapeText(email)}<p>${list.length} variantes · ${units} unidades · ${list.filter(needsStock).length} por reponer</p><details><summary>Ver productos</summary>${list.map(r=>'<p>'+escapeText(label(r))+' · '+r.stock+' ud.</p>').join('')}</details></section>`
 })

}
function directory(){
 view.innerHTML+=purchasePanel()+'<form class="line" id="vendor"><label>Proveedor<input name="vendorName" required maxlength="60"></label><label>Correo<input type="email" name="email" maxlength="120"></label><button>Añadir proveedor</button></form>'
 if($('#purchase'))$('#purchase').onsubmit=e=>{
 e.preventDefault()
 const f=e.target.elements
 save(purchase(data,Number(f.variant.value),Number(f.qty.value)))
 }
 $('#vendor').onsubmit=e=>{
 e.preventDefault()
 const form=new FormData(e.target),name=form.get('vendorName').trim()
 if(!name||data.suppliers.some(v=>norm(v.name)===norm(name)))return alert('Indica un nombre único.')
 save({...data,suppliers:[...data.suppliers,{name,email:form.get('email')}]})
 }
}
const formatOrder=n=>'#'+String(n).padStart(4,'0')
function numberOrders(db){
 let last=db.lastOrder||0
 for(const s of db.sales)last=Math.max(last,Number(s.orderNumber?.slice(1))||s.number||0)
 for(const s of [...db.sales].reverse()){
 if(!s.orderNumber)s.orderNumber=formatOrder(s.number||++last)
 }
 db.lastOrder=last
}
const orderNo=i=>data.sales[i].orderNumber
function historyPage(list){
 cardList(list,s=>`<div class="line"><div><b>${escapeText(s.customer||'Sin cliente')}</b><br>${receipt(s)}<br><small>${new Date(s.date).toLocaleDateString('es-ES')}</small></div>${money(s.price)} ${orderLink(s,'Pedido '+s.orderNumber)}</div>`)
}
function orderLines(db,s){
 if(s.lines)return s.lines
 const i=db.items.findIndex(r=>label(r)===s.name),quantity=s.quantity||1
 return [{i,name:s.name,quantity,price:s.price/quantity,cost:s.cost/quantity}]
}
function returnUnit(db,index,j,to=-1){
 const next=structuredClone(db),s=next.sales[index]
 if(!s||s.status!=='Entregado')return null
 s.lines=orderLines(next,s)
 const l=s.lines[j],r=next.items[l?.i]
 if(!r||!l.quantity)return null
 if(to!==-1){
 const target=next.items[to]
 if(!target?.stock||target.product!==r.product||target.color!==r.color||target.size===r.size||target.price!==l.price)return null
 target.stock--;s.cost+=target.cost-l.cost
 s.lines.push({i:to,name:label(target),quantity:1,price:l.price,cost:target.cost})
 }else{
 const gross=s.lines.reduce((t,line)=>t+line.price*line.quantity,0)
 const refund=s.quantity===1?s.price:gross?Math.round(s.price*l.price/gross):0
 s.refunded=(s.refunded||0)+refund
 s.price-=refund;s.cost-=l.cost;s.quantity--
 }
 r.stock++;l.quantity--
 ;(s.returns??=[]).push({date:Date.now(),from:l.name,to:to===-1?'Devolución':label(next.items[to])})
 s.name=s.lines.filter(x=>x.quantity).map(x=>x.name).join(' / ')||s.name
 return next
}
function afterSales(s,index){
 if(s.status!=='Entregado')return ''
 const rows=orderLines(data,s).map((l,j)=>{
 const r=data.items[l.i]
 if(!r||!l.quantity)return ''
 const controls=data.items.map((t,k)=>t.stock&&t.product===r.product&&t.color===r.color&&t.size!==r.size&&t.price===l.price?
 '<button class="light" data-return="'+index+','+j+','+k+'">Cambiar a '+escapeText(t.size)+'</button>':'').join('')
 return '<p>'+escapeText(l.name)+'</p><button class="light" data-return="'+index+','+j+',-1">Devolver 1 ud.</button> '+controls
 }).join('')
 return '<details><summary>Devoluciones y cambios</summary>'+rows+(s.returns||[]).map(r=>'<p>'+new Date(r.date).toLocaleDateString('es-ES')+' · '+escapeText(r.from)+' → '+escapeText(r.to)+'</p>').join('')+'</details>'
}
function cancelOrder(db,index){
 const next=structuredClone(db),sale=next.sales[index]
 if(sale?.status!=='Pendiente')return null
 for(const {i,quantity} of orderLines(next,sale)){
  const item=next.items[i]
  if(!item||!Number.isInteger(quantity)||quantity<1||item.stock+quantity>999999)return null
  item.stock+=quantity
 }
 sale.status='Anulado'
 sale.events={...sale.events,Anulado:Date.now()}
 return next
}
function deletionBlock(db,i){
 if(!db.items[i])return 'No se encontró la variante.'
 if(db.sales.some(s=>orderLines(db,s).some(line=>line.i===i)))return 'Esta variante tiene ventas registradas y no se puede borrar.'
 if(db.holds?.some(h=>h.i===i)||db.purchases?.some(p=>p.i===i&&!p.received))return 'Resuelve primero las reservas o compras pendientes.'
}
function removeVariant(db,i){
 if(deletionBlock(db,i))return null
 const next=structuredClone(db)
 next.items.splice(i,1)
 for(const ref of [...next.holds||[],...next.purchases||[],...next.sales.flatMap(s=>s.lines||[])]){
  if(ref.i===i)ref.i=-1
  else if(ref.i>i)ref.i--
 }
 return next
}
function orderList(results){
 cardList(results,s=>{
 const i=s.i,state=statuses.includes(s.status)?s.status:'Entregado',pos=statuses.indexOf(state)
 const timeline=(pos===3?[statuses[0],state]:statuses.slice(0,3)).map((st,j)=>{
 const stamp=j===0?s.date:s.events?.[st]
 return `<li class="${j<=pos?'done':''}">${j<=pos?'✓ ':''}${st} <small>${stamp?new Date(stamp).toLocaleString('es-ES'):j<=pos?'Fecha sin registrar':''}</small></li>`
 }).join('')
 return `<section class="ticket"><div class="tools"><b>Pedido ${s.orderNumber}</b><span class="badge state${pos}">${state}</span></div>
 ${s.customer?'<button class="buyer" data-customer="'+escapeText(s.customerId)+'">'+escapeText(s.customer)+' →</button>':'<button class="light" data-assign="'+i+'">Asignar cliente</button>'}
 <div class="tools"><span>${receipt(s)}</span><b>${money(s.price)}</b></div>
 <div class="tools"><details><summary>Seguimiento · ${new Date(s.date).toLocaleDateString('es-ES')}</summary><ul>${timeline}</ul></details>
 ${!cloud&&pos===0?'<button class="light" data-cancel="'+i+'">Anular pedido</button>':''}
 ${pos<2&&s.customer?'<button data-advance="'+i+'">Marcar '+statuses[pos+1].toLowerCase()+'</button>':''}</div>${afterSales(s,i)}</section>`
 })
}
function sample(second){
 return {suppliers:[],sales:[],items:[
 {product:'Camiseta',color:'Negra',size:'M',cost:1100,price:second?3000:2500,stock:second?6:1},
 {product:'Camiseta',color:'Negra',size:'L',cost:1100,price:2500,stock:4},
 {product:'Zapatillas',color:'Blancas',size:'39',cost:3900,price:6900,stock:2}
 ]}
}
let page=0,data,raw,index
let cloud=null,writing=false
async function api(path,body,token=cloud?.token){
 const res=await fetch('/api/'+path,{method:'POST',headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(body)})
 if(!res.ok)throw Error('Operación no disponible')
 return res.json()
}
$('#loginBtn').onclick=()=>{
 if(cloud){location.reload();return}
 if(location.protocol==='file:')return alert('Abre Iniciar.cmd para usar el servidor.')
 $('#auth').showModal()
}
$('#signin').onsubmit=async e=>{
 e.preventDefault()
 const form=e.target
 try{
 const result=await api('login',Object.fromEntries(new FormData(form)))
 form.reset();$('#auth').close()
 clearInventoryView();cloud=result;data=result.state;page=0
 $('#shop').hidden=true
 $('#loginBtn').textContent='Salir'
 $('#context').textContent=result.name+' · Piloto'
 refreshMessages()
 render()
 }catch{alert('Comprueba la configuración de Supabase, tu cuenta y la tienda asignada.')}
}
async function cloudSave(next){
 if(writing){alert('Hay un guardado en curso. Espera a que termine.');return}
 writing=true
 document.body.inert=true
 try{
 const result=await api('save',{expected:cloud.revision,payload:next})
 cloud.revision=result.revision;data=next;render()
 }catch{alert('No se pudo confirmar el guardado. Vuelve a entrar y comprueba el historial antes de repetir.')}
 finally{writing=false;document.body.inert=false}
}
function load(){
 if(cloud)return
 try{
 raw=localStorage.getItem(key())
 data=raw===null?($('#shop').selectedIndex===2?seed():sample($('#shop').selectedIndex)):JSON.parse(raw)
 data.suppliers??=[]
 let addedSku=false
 if($('#shop').selectedIndex===2&&data.items.some(r=>r.sku===undefined)){
  const codes=new Map(seed().items.map(r=>[label(r),r.sku]))
  for(const r of data.items)if(r.sku===undefined){
   r.sku=codes.get(label(r))||''
   addedSku=true
  }
 }
 const migrate=migrateLocalClients(data)||data.sales.some(s=>!s.orderNumber)
 numberOrders(data)
 if(addedSku||migrate||raw===null&&$('#shop').selectedIndex===2){raw=JSON.stringify(data);localStorage.setItem(key(),raw)}
 render()
 }catch{view.textContent='No se pueden leer los datos. Abre la app desde el inicio local y permite el almacenamiento.'}
}
function save(next){
 if(!next)return
 if(cloud)return cloudSave(next)
 try{
 if(localStorage.getItem(key())!==raw){load();alert('Los datos han cambiado. Revisa la tienda y vuelve a intentarlo.');return}
 const value=JSON.stringify(next)
 localStorage.setItem(key(),value)
 raw=value;data=next;render()
 }catch{alert('No se pudo guardar. Comprueba el espacio y los permisos del navegador.')}
}
function sale(db,i,quantity=1,customer=''){
 return checkout(db,[{i:Number(i),quantity}],customer,0,'Tarjeta')
}
function checkout(db,basket,customer,discount,payment,customerId){
 if(!['Tarjeta','Bizum','Efectivo','Transferencia','Sin especificar'].includes(payment)||!basket.length||!Number.isSafeInteger(discount)||discount<0)return null
 const next=structuredClone(db), lines=[]
 let price=0,cost=0,quantity=0
 for(const {i,quantity:q} of basket){
 const r=next.items[i]
 if(!r||!Number.isInteger(q)||q<1||q>r.stock)return null
 r.stock-=q;quantity+=q;price+=q*r.price;cost+=q*r.cost
 lines.push({i,name:label(r),quantity:q,price:r.price,cost:r.cost})
 }
 if(discount>price)return null
 numberOrders(next)
 next.sales.unshift({orderNumber:formatOrder(++next.lastOrder),number:next.lastOrder,lines,name:lines.map(l=>l.name).join(' / '),quantity,customer:customer.trim(),customerId:customer.trim()?(customerId||crypto.randomUUID()):null,status:statuses[0],price:price-discount,cost,discount,payment,date:Date.now()})
 return next
}
function receipt(s){
 return (s.refunded?'Devuelto: '+money(s.refunded)+'<br>':'')+(s.lines||[s]).map(l=>escapeText(l.name)+' × '+(l.quantity||1)).join('<br>')+
 (s.payment&&s.payment!=='Sin especificar'?'<br><small>'+escapeText(s.payment)+(s.discount?' · Descuento '+money(s.discount):'')+'</small>':'')
}
function showCart(first){
 const form=$('#checkout'),more=$('#more'),cart=$('#cart'),basket=[{i:Number(first),quantity:1}]
 form.reset()
 const buyers=$('#buyers'),people=customers()
 buyers.innerHTML='<option value="">Nuevo cliente</option>'+people.map(c=>'<option value="'+escapeText(c.id)+'">'+escapeText(clientLabel(c))+'</option>').join('')
 buyers.onchange=()=>{
 const field=form.elements.customer
 field.value=people.find(c=>c.id===buyers.value)?.name||''
 field.readOnly=!!buyers.value
 }
 buyers.onchange()
 const discount=()=>Math.round(100*Number(form.elements.discount.value))
 function total(){
 const sum=basket.reduce((v,l)=>v+data.items[l.i].price*l.quantity,0)
 $('#amount').textContent='Subtotal '+money(sum)+' · Total '+money(sum-discount())
 form.elements.discount.max=sum/100
 }
 function paint(){
 cart.innerHTML=basket.map(({i,quantity},j)=>`<div class="line"><div>${escapeText(label(data.items[i]))}<br>${money(data.items[i].price)}</div><input aria-label="Unidades" style="width:76px" required type="number" min="1" max="${data.items[i].stock}" value="${quantity}" data-q="${j}"><button type="button" class="light" data-remove="${j}" aria-label="Quitar">×</button></div>`).join('')
 more.innerHTML='<option value="">+ Añadir producto</option>'+data.items.map((r,i)=>r.stock&&!basket.some(b=>b.i===i)?'<option value="'+i+'">'+escapeText(label(r))+'</option>':'').join('')
 total()
 }
 more.onchange=()=>{if(more.value!==''){basket.push({i:Number(more.value),quantity:1});paint()}}
 cart.oninput=e=>{basket[e.target.dataset.q].quantity=Number(e.target.value);total()}
 cart.onclick=e=>{if('remove' in e.target.dataset){basket.splice(Number(e.target.dataset.remove),1);paint()}}
 form.elements.discount.oninput=total
 form.onsubmit=e=>{
 e.preventDefault()
 const customer=form.elements.customer.value.trim()
 if(!customer)return alert('Indica el cliente.')
 const next=checkout(data,basket,customer,discount(),'Sin especificar',buyers.value)
 if(!next)return alert('Revisa productos, cantidades y descuento.')
 $('#order').close();save(next)
 }
 paint();$('#order').showModal()
}
function countStock(db,i,value,reason){
 if(!db.items[i]||!Number.isInteger(value)||value<0||value>999999||!reason?.trim()||reason.trim().length>140)return null
 const next=structuredClone(db),item=next.items[i]
 ;(next.adjustments??=[]).unshift({date:Date.now(),name:label(item),before:item.stock,value,reason:reason.trim()})
 item.stock=value
 return next
}
function countPanel(){
 return '<details><summary>Recuento de unidades disponibles y ajustes</summary><form id="countStock" class="line"><select name="variant" required aria-label="Variante">'+data.items.map((r,i)=>'<option value="'+i+'">'+escapeText(label(r))+' · '+r.stock+' disponibles</option>').join('')+'</select><label>Recuento sin reservas<input required name="counted" min="0" max="999999" type="number"></label><label>Motivo<input required name="reason" maxlength="140"></label><button>Ajustar</button></form>'+
 (data.adjustments||[]).map(a=>'<p>'+new Date(a.date).toLocaleString('es-ES')+' · '+escapeText(a.name)+' · '+a.before+' → '+a.value+' · '+escapeText(a.reason)+'</p>').join('')+'</details>'
}
function hold(db,i,customer){
 if(!db.items[i]||!customer?.trim())return null
 const next=structuredClone(db),r=next.items[i],waiting=r.stock===0
 if(!waiting)r.stock--
 ;(next.holds??=[]).push({i,customer:customer.trim(),waiting,date:Date.now()})
 return next
}
function finishHold(db,id,op){
 const next=structuredClone(db),h=next.holds?.[id]
 if(!h)return null
 const r=next.items[h.i]
 if(op==='reserve'){
 if(!h.waiting||!r.stock)return null
 h.waiting=false;r.stock--;return next
 }
 next.holds.splice(id,1)
 if(!h.waiting)r.stock++
 return op==='sell'&&!h.waiting?checkout(next,[{i:h.i,quantity:1}],h.customer,0,'Sin especificar'):next
}
function holdPanel(){
 const holds=data.holds||[]
 return `<details><summary>Reservas y lista de espera · ${holds.length}</summary>${holds.map((h,j)=>{
 const r=data.items[h.i]
 return `<div class="line"><div>${escapeText(h.customer)} · ${escapeText(label(r))}<br>${h.waiting?'En espera':'1 ud. reservada'}</div>
 ${h.waiting?(r.stock?'<button data-reserve="'+j+'">Reservar</button>':''):'<button data-collect="'+j+'">Registrar venta</button>'}
 <button class="light" data-release="${j}">Cancelar</button></div>`
 }).join('')}</details>`
}
function photoTag(r){
 return /^data:image\/jpeg;base64,[a-zA-Z0-9+/=]+$/.test(r.photo)?'<img class="productPhoto" alt="Foto del producto" src="'+r.photo+'">':''
}
const photoLimit=48*1024
async function resizePhoto(file){
 if(!file||file.size>5000000||!['image/png','image/jpeg','image/webp'].includes(file.type))throw Error('photo')
 const img=await createImageBitmap(file),canvas=document.createElement('canvas')
 try{
 for(const side of [420,336,252,168]){
 const ratio=Math.min(1,side/Math.max(img.width,img.height))
 canvas.width=Math.max(1,Math.round(img.width*ratio))
 canvas.height=Math.max(1,Math.round(img.height*ratio))
 const ctx=canvas.getContext('2d')
 ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
 ctx.drawImage(img,0,0,canvas.width,canvas.height)
 const photo=canvas.toDataURL('image/jpeg',.72)
 if(photo.length<=photoLimit&&photo.startsWith('data:image/jpeg;base64,'))return photo
 }
 throw Error('photo')
 }finally{img.close()}
}
async function shareItem(r){
 const text=label(r)+' · '+money(r.price)+(r.stock?' · Disponible':' · Agotado')
 const payload={text}
 if(photoTag(r)){
 const bytes=Uint8Array.from(atob(r.photo.split(',')[1]),ch=>ch.charCodeAt(0))
 payload.files=[new File([bytes],'producto.jpg',{type:'image/jpeg'})]
 }
 try{
 if(navigator.share&&(!payload.files||navigator.canShare?.(payload)))return await navigator.share(payload)
 if(payload.files){const a=document.createElement('a');a.download='producto.jpg';a.href=r.photo;a.click()}
 prompt('Copia la ficha para WhatsApp o Instagram. Si hay foto, adjunta el archivo descargado.',text)
 }catch(err){if(err.name!=='AbortError')prompt('Copia la ficha',text)}
}
const expandedGroups=new Set()
function clearInventoryView(){filters={};expandedGroups.clear();selected=-1;filter=0}
function groupInventory(items,search=''){
 const products=new Map()
 items.forEach((r,i)=>{
 if(search&&!matchesItem(r,search))return
 const p=norm(r.product),c=norm(r.color)
 if(!products.has(p))products.set(p,{name:r.product,stock:0,colors:new Map()})
 const product=products.get(p)
 if(!product.colors.has(c))product.colors.set(c,{name:r.color,stock:0,indices:[]})
 const color=product.colors.get(c)
 color.indices.push(i)
 color.stock+=r.stock;product.stock+=r.stock
 })
 return products
}
function inventoryTree(items,rows,search){
 const products=groupInventory(items)
 const start=(id,name,info,stock)=>{
 const group=encodeURIComponent(JSON.stringify(id))
 return `<details data-group="${group}" ${norm(search)||expandedGroups.has(group)?'open':''}><summary><b>${escapeText(name)}</b><span>${info}</span><strong>${stock} ud.</strong></summary>`
 }
 const sizes=['XXS','XS','S','M','L','XL','XXL','XXXL']
 const compare=(i,j)=>{
 const a=items[i].size.toUpperCase(),b=items[j].size.toUpperCase()
 return sizes.includes(a)&&sizes.includes(b)?sizes.indexOf(a)-sizes.indexOf(b):collator.compare(a,b)
 }
 let html=''
 for(const [p,product] of products){
 const n=product.colors.size
 html+=start([p],product.name,n===1?'1 color':n+' colores',product.stock)
 for(const [c,color] of product.colors){
 const count=color.indices.length
 html+=start([p,c],color.name,count===1?'1 talla':count+' tallas',color.stock)
 html+=color.indices.sort(compare).map(i=>rows[i]).join('')+'</details>'
 }
 html+='</details>'
 }
 return html||'<p>Sin coincidencias</p>'
}
function row(r,i){
 return '<div class="line">'+photoTag(r)+'<div><b>'+escapeText(page===1?'Talla '+r.size:label(r))+'</b><br>'+money(r.price)+' · <span class="'+(!r.stock?'out':needsStock(r)?'low':'available')+'">'+r.stock+' ud.</span></div>'+
 (page===1&&!cloud?'<button class="light" data-delete="'+i+'">Borrar variante</button>':'')+
 (page===1?'<button class="light" data-hold="'+i+'">'+(r.stock?'Reservar':'Lista de espera')+'</button><button class="light" data-share="'+i+'">Compartir</button><button class="light" data-edit="'+i+'">Editar</button>':'')+
 '<button data-sell="'+i+'" '+(r.stock?'':'disabled')+'>'+(r.stock?'Registrar venta':'Agotado')+'</button></div>'
}
const paths=['M3 10 12 3l9 7v11h-7v-7h-4v7H3Z','M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10','M3 3h3l3 13h10l3-9H7M10 20h1m7 0h1','M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z','M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5']
paths.push('M4 21v-3a8 6 0 0 1 16 0v3M12 3a4 4 0 1 0 .1 0','M2 5h12v12H2ZM14 9h5l3 5v3h-8M6 17a2 2 0 1 0 .1 0M18 17a2 2 0 1 0 .1 0')
paths.push('M5 4h14v18H5ZM9 2h6v5H9ZM9 12h6M9 17h4')
const icon=i=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'
const primary=[0,1,2,7,4]
const parentPage={8:0,3:4,5:2,6:1}
function filteredLink(p,q,exact){
 delete filters[p]
 Object.assign(prefs(p),{q,exact})
 goTo(p)
}
function goTo(p){
 page=p;selected=-1;render();window.scrollTo(0,0)
}
tabs.forEach((t,i)=>t.innerHTML=icon(primary[i])+'<span>'+t.textContent+'</span>')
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
let days=7, mode='price'
function resetDemo(){
 if(cloud||!confirm('¿Restablecer Moda Centro? Se perderán solo los cambios y mensajes locales de esa demo.'))return
 $('#shop').selectedIndex=2
 clearInventoryView();localStorage.removeItem(key());localStorage.removeItem(chatKey())
 page=0;load()
}
let reportDays=7
const periods=[[1,'Hoy'],[7,'Últimos 7 días'],[30,'Últimos 30 días']]
function reportRows(db,n,now=new Date()){
 const start=new Date(now)
 start.setHours(0,0,0,0)
 start.setDate(start.getDate()-n+1)
 const within=t=>t>=start&&t<=now
 const products=new Map()
 let income=0,cost=0,expenses=0
 for(const s of db.sales){
  if(!within(s.date)||s.status==='Anulado')continue
  income+=s.price
  cost+=s.cost
  for(const line of s.lines||[s]){
   if(!line.quantity)continue
   const product=line.name.split(' · ')[0]
   products.set(product,(products.get(product)||0)+line.quantity)
  }
 }
 for(const p of db.purchases||[])if(within(p.received))expenses+=p.cost
 const stock=db.items.reduce((sum,r)=>sum+r.stock*r.cost,0)
 return [['Informe · '+periods.find(([d])=>n===d)[1]],['Indicador','Importe (€)'],
  ['Ingresos',income/100],['Compras recibidas',expenses/100],['Margen bruto',(income-cost)/100],
  ['Stock disponible actual a coste',stock/100],['Producto','Unidades'],
  ...[...products].sort((a,b)=>b[1]-a[1]).slice(0,5)]
}
function downloadBook(book,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(book)
 a.download=name+'.xlsx'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function reportView(){
 const rows=reportRows(data,reportDays)
 view.innerHTML=`<div class="tools"><label>Periodo<select id="period">${periods.map(([n,t])=>'<option value="'+n+'">'+t+'</option>').join('')}</select></label>
 <button id="reportExcel">Descargar Excel</button></div>
 <div class="grid summary">${rows.slice(2,6).map(([label,v])=>'<article>'+label+'<strong>'+money(Math.round(v*100))+'</strong></article>').join('')}</div>
 <section><h2>Top 5 de productos vendidos</h2><table style="width:100%;text-align:left;overflow-wrap:anywhere;table-layout:fixed"><thead><tr><th>Producto</th><th>Unidades</th></tr></thead>
 <tbody>${rows.slice(7).map(([p,q])=>'<tr><td>'+escapeText(p)+'</td><td>'+q+'</td></tr>').join('')||'<tr><td colspan="2">Sin ventas en este periodo.</td></tr>'}</tbody></table></section>`
 $('#period').value=reportDays
 $('#period').onchange=e=>{reportDays=Number(e.target.value);reportView()}
 $('#reportExcel').onclick=()=>downloadBook(sheetBook(rows,'Informe'),'Informe-'+reportDays+'d')
}
function detailSales(sales,dates,name){
 return sales.filter(s=>s.quantity!==0&&dates.has(new Date(s.date).toDateString())&&
  (!name||(s.lines||[s]).some(line=>line.quantity!==0&&line.name===name)))
}
function dashboard(items,sales){
 const now=new Date()
 const day=i=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i)
 const series=offset=>Array.from({length:days},(_,i)=>({date:day(i-offset+1),price:0,profit:0,count:0,units:0}))
 const points=series(days),previous=series(2*days)
 const byDate=new Map([...previous,...points].map(p=>[p.date.toDateString(),p]))
 const top=new Map()
 for(const s of sales){
 const p=byDate.get(new Date(s.date).toDateString())
 if(!p)continue
 p.price+=s.price;p.profit+=s.price-s.cost;if(s.quantity!==0)p.count++;p.units+=s.quantity??1
 if(p.date<points[0].date)continue
 for(const l of s.lines||[s])if(l.quantity!==0)top.set(l.name,(top.get(l.name)||0)+(l.quantity||1))
 }
 const summary=series=>{
 const sum=key=>series.reduce((n,p)=>n+p[key],0)
 const count=sum('count'),price=sum('price')
 return [price,sum('profit'),count,count?price/count:0]
 }
 const before=summary(previous),after=summary(points),units=points.reduce((n,p)=>n+p.units,0)
 const metrics=['Ingresos','Margen bruto','Ventas','Venta media'].map((name,i)=>[name,i===2?after[i]:money(Math.round(after[i]))])
 const high=Math.max(1,...points.map(p=>p[mode])),low=Math.min(0,...points.map(p=>p[mode]))
 const scale=v=>100*v/(high-low)
 const short=d=>d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})
 const bars=points.map((p,i)=>{
 const v=p[mode],text=short(p.date)+' · '+money(v)
 return `<button class="bar" title="${text}" aria-label="${text}" data-point="${i}"><i style="bottom:${scale(Math.min(0,v)-low)}%;height:${scale(Math.abs(v))}%;background:${v<0?'#bd5035':i===days-1?'#91c943':'#188875'}"></i></button>`
 }).join('')
 const ranked=[...top].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const stats=points.map(p=>[p.price,p.profit,p.count,p.count?p.price/p.count:0])
 function change(i){
 const a=after[i],b=before[i]
 if(!b||i===3&&!after[2])return 'Sin comparativa'
 if(a===b)return 'Sin cambios'
 return (a>b?'↑ ':'↓ ')+(100*Math.abs(a-b)/Math.abs(b)).toLocaleString('es-ES',{maximumFractionDigits:1})+' %'
 }
 function spark(i){
 const values=stats.map(v=>v[i]),min=Math.min(0,...values),span=Math.max(...values)-min||1
 const coords=values.map((v,j)=>[j*200/(days-1),32-28*(v-min)/span].join(',')).join(' ')
 return `<svg class="spark" aria-hidden="true" viewBox="0 0 200 36" preserveAspectRatio="none"><polygon points="0,36 ${coords} 200,36" fill="currentColor" opacity=".13"/><polyline points="${coords}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`
 }
 const peak=Math.max(1,...points.map(p=>p.units))
 const volume=points.map((p,i)=>{
 const text=short(p.date)+' · '+p.count+(p.count===1?' venta · ':' ventas · ')+p.units+(p.units===1?' unidad':' unidades')
 return `<button class="bar" data-day="${i}" title="${text}" aria-label="${text}"><i style="height:${100*p.units/peak}%;bottom:0;background:#c5bafa"></i><i style="height:${100*p.count/peak}%;bottom:0;background:#6451c8"></i></button>`
 }).join('')
 const best=points.reduce((best,p)=>p.price>best.price?p:best)
 const select=(options,current)=>options.map(([k,t])=>`<option value="${k}" ${k===current?'selected':''}>${t}</option>`).join('')
 view.innerHTML=`
 <div class="tools"><b>${cloud?'Resumen de ventas':'Datos de ejemplo · No son ventas reales'}</b>${cloud?'':'<button class="light" data-reset>Restablecer datos demo</button>'}
 <select id="days" aria-label="Periodo">${select([[7,'7 días'],[14,'14 días'],[30,'30 días']],days)}</select></div>

 <div class="grid summary">${metrics.map(([k,v],i)=>`<article>${k}<strong>${v}</strong><span>${change(i)}</span>${spark(i)}</article>`).join('')}</div>
 <p class="comparison">Comparación con los ${days} días anteriores · ${short(previous[0].date)} – ${short(previous.at(-1).date)}</p><div class="panels charts"><section><div class="tools"><h2>Evolución diaria</h2><select id="mode" aria-label="Indicador">${select([['price','Ingresos'],['profit','Margen']],mode)}</select></div>
 <output id="detail">${after[2]?'Mejor día por ingresos: '+short(best.date)+' · '+money(best.price):'Sin ventas en este periodo.'}</output>
 <div class="bars">${bars}</div><div class="tools"><small>${short(points[0].date)}</small><small>Hoy</small></div></section>
 <section><h2>Actividad comercial</h2><div class="legend"><b>● ${after[2]} ${after[2]===1?'venta':'ventas'}</b><b>● ${units} ${units===1?'unidad':'unidades'}</b></div>
 <output id="volumeDetail">Selecciona un día para ver el detalle</output>
 <div class="bars volume">${volume}</div><div class="tools"><small>${short(points[0].date)}</small><small>Hoy</small></div></section></div>
 <section hidden id="breakdown"></section><div class="panels lower"><section class="recent"><div class="tools"><h2>Mensajes</h2><button class="light" data-all>Ver todos →</button></div>${chatList(conversations().slice(0,3))}</section>
 <section><h2>Más vendidos</h2><small>UNIDADES POR VARIANTE</small>
 ${ranked.map(([name,n])=>`<button class="light productRank" data-rank="${escapeText(name)}"><span class="rank">${escapeText(name)} <b>${n}</b></span><span class="track"><i style="width:${100*n/ranked[0][1]}%"></i></span></button>`).join('')||'<p>Al registrar ventas verás aquí qué tallas y colores tienen más salida.</p>'}</section>
 </div><h2>Para reponer</h2>${items.map((r,i)=>needsStock(r)?row(r,i):"").join('')||'Todas las variantes superan su mínimo.'}`
 $('#days').onchange=e=>{days=Number(e.target.value);render()}
 $('#mode').onchange=e=>{mode=e.target.value;render()}

 function showDetail(index,name=''){
  const dates=index==null?points:[points[index]]
  const all=detailSales(sales,new Set(dates.map(p=>p.date.toDateString())))
  const rows=name?detailSales(all,new Set(dates.map(p=>p.date.toDateString())),name):all
  const panel=$('#breakdown')
  panel.hidden=false
  const heading=index==null?name+' · '+days+' días':short(points[index].date)
  const variants=[...new Set(all.flatMap(s=>(s.lines||[s]).filter(l=>l.quantity!==0).map(l=>l.name)))]
  panel.innerHTML='<h2>'+escapeText(heading)+'</h2>'+
   (index==null?'':'<label>Producto<select id="detailProduct"><option value="">Todos</option>'+variants.map(v=>'<option>'+escapeText(v)+'</option>').join('')+'</select></label>')+
   '<div id="results"></div>'
  if(index!=null){
   const select=$('#detailProduct')
   select.onchange=()=>showDetail(index,select.value)
   select.value=name
  }
  if(rows.length)historyPage(rows)
  else $('#results').textContent='No hay ventas ese día'
  panel.scrollIntoView({block:'start'})
 }
 view.querySelectorAll?.('[data-rank]').forEach(b=>b.onclick=()=>showDetail(null,b.dataset.rank))
 for(const [chart,output] of [['.bars','#detail'],['.volume','#volumeDetail']]){
 const graph=$(chart)
 graph.onclick=e=>{const btn=e.target.closest('button');if(btn){$(output).textContent=btn.title;showDetail(Number(btn.dataset.point??btn.dataset.day))}}
 if(!window.matchMedia?.('(max-width:560px)').matches)continue
 const picker=document.createElement('select')
 picker.className='chartDay';picker.setAttribute('aria-label','Detalle diario')
 picker.add(new Option('Selecciona un día',''))
 for(const bar of graph.querySelectorAll('button')){
 picker.add(new Option(bar.title,bar.title))
 }
 picker.onchange=()=>{if(picker.value)showDetail(picker.selectedIndex-1)}
 graph.before(picker)
 }
}
function render(){
 if(!data)return
 tabs.forEach((t,i)=>t.className=primary[i]===(parentPage[page]??page)?'active':'')
 const sub={0:[8,'Informe'],8:[0,'← Inicio'],1:[6,'Proveedores'],2:[5,'Clientes'],4:[3,'Asistente'],6:[1,'← Inventario'],5:[2,'← Registrar ventas'],3:[4,'← Mensajes']}[page]
 $('#subnav').innerHTML=sub?'<button class="light" onclick="goTo('+sub[0]+')">'+sub[1]+'</button>':''
 $('#title').textContent=['Resumen','Inventario','Registrar ventas','Asistente de prueba','Mensajes','Clientes','Proveedores','Pedidos','Informe'][page]
 const unread=conversations().filter(c=>!c.read).length
 tabs[4].innerHTML=icon(4)+'<span>Mensajes</span>'+(unread?'<b>'+unread+'</b>':'')
 if(page===4)inbox()
 const {items,sales}=data
 if(page===8)reportView()
 if(page===0)dashboard(items,activeSales(data))
 if(configs[page]){
 const actions=page===1?'<div class="tools"><button data-edit="-1">+ Añadir variante</button><button class="accent" data-export>↓ Descargar Excel</button></div>'+countPanel()+holdPanel():
 page===2?'<button onclick="tabs[1].click()">Registrar venta</button><h2>Historial de ventas</h2>':''
 view.innerHTML=filterUI()+(page===5&&!cloud?'<small>Los historiales antiguos con el mismo nombre no se pueden separar automáticamente.</small>':'')+actions+'<div id="results"></div>'
 }
 if(page===1){
 $('#results').addEventListener?.('toggle',e=>{
 const id=e.target.dataset.group
 if(!id||prefs(1).q||!e.target.isConnected)return
 if(e.target.open)expandedGroups.add(id)
 else expandedGroups.delete(id)
 },true)
 $('#countStock').onsubmit=e=>{
 e.preventDefault()
 const f=e.target.elements,i=Number(f.variant.value),value=Number(f.counted.value)
 const next=countStock(data,i,value,f.reason.value)
 if(!next)return alert('Indica un motivo y una cantidad válida.')
 if(next&&confirm('¿Ajustar de '+data.items[i].stock+' a '+value+' unidades disponibles?'))save(next)
 }
 }
 if(page===6)directory()
 if(configs[page])bindFilters()
 if(page===3){
 view.innerHTML='<form id="query"><label>Pregunta por productos o pedidos<input required value="¿Queda camiseta negra en talla M?"></label><button>Consultar</button></form><p class="line" id="reply" role="status"></p><small>Demo local: responde solo con los datos de la demo. Sin IA ni envío de mensajes.</small>'
 const reply=()=>$('#reply').textContent=answer(items,$('#query input').value)
 $('#query').onsubmit=e=>{e.preventDefault();reply()}
 reply()
 }
}
const fold=s=>norm(String(s??'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
function answer(items,q){
 const intro='Soy el asistente automatizado. '
 const unknown=intro+'No puedo confirmarlo. Indica producto, color y talla o consulta al personal.'
 const text=fold(q).replace(/[¿?¡!,.:;]/g,' ').replace(/\s+/g,' ').trim()
 if(/\b(persona|humano|humana|agente|empleado|alguien)\b/.test(text))return intro+'Puedes consultar al personal. La demo no conecta con personas reales.'
 if(/%|descuento|oferta|plazo|entrega|envio|devolucion|rebaja/.test(text))return unknown
 if(/\bpedido\b/.test(text)){
 const id=text.match(/#?\d+/)?.[0]
 const name=text.split(/pedido (?:de |del )/)[1]
 const matches=data.sales.filter(s=>id?Number(s.orderNumber?.slice(1))===Number(id.replace('#','')):name&&(' '+fold(s.customer)+' ').includes(' '+name+' '))
 if(matches.length>1)return intro+'Hay varios pedidos. Indica el número para consultar uno.'
 const r=matches[0]
 return r&&statuses.includes(r.status)?intro+'Pedido '+r.orderNumber+' · '+r.status+'.':intro+'No puedo confirmarlo. Comprueba el número de pedido.'
 }
 const sizes=/\btallas\b/.test(text)
 const tokenize=v=>fold(v).split(/\s+/).filter(Boolean).map(w=>({azules:'azul',blancas:'blanco',blanca:'blanco',negros:'negra',negro:'negra'})[w]||(w.length>3?w.replace(/s$/,''):w))
 const key=words=>words.sort().join(' ')
 const wanted=key(tokenize(text.replace(/\b(queda|quedan|teneis|hay|tienes|tiene|tienen|en|talla|tallas|del|de|la|las|los|el|cuanto|cuesta|cuestan|precio|que|por|favor|hola|una|un|me|puedes|decir|cual|es|disponibles|disponible)\b/g,' ')))
 const hits=items.filter(r=>key(tokenize([r.product,r.color,sizes?'':r.size].join(' ')))===wanted)
 if(sizes&&hits.length){
 const available=hits.filter(r=>r.stock>0).map(r=>r.size+' ('+r.stock+' ud.)')
 return intro+(available.length?'Tallas disponibles: '+available.join(', '):'Todas las tallas están agotadas.')
 }
 if(hits.length!==1)return unknown
 const r=hits[0]
 return intro+label(r)+' · '+(r.stock?r.stock+' ud.':'agotado')+' · '+money(r.price)
}
view.onclick=e=>{
 const action=e.target.closest?.('button')?.dataset||{}
 if(!cloud&&'delete' in action){
  const i=Number(action.delete),reason=deletionBlock(data,i)
  if(reason)return alert(reason)
  if(confirm('¿Borrar '+label(data.items[i])+'?'))save(removeVariant(data,i))
  return
 }
 if(!cloud&&'cancel' in action){
  const i=Number(action.cancel)
  if(!confirm('¿Anular '+data.sales[i].orderNumber+' y devolver sus unidades al stock?'))return
  const next=cancelOrder(data,i)
  if(next)save(next)
  else alert('No se puede anular. Revisa el estado, las variantes y el límite de stock.')
  return
 }
 if('reset' in action)return resetDemo()
 if('receive' in action){
 const next=receive(data,Number(action.receive))
 if(next&&confirm('¿Confirmar recepción completa y sumar unidades al inventario?'))save(next)
 else if(!next)alert('Comprueba las cantidades y si ya se recibió el pedido.')
 return
 }
 if('return' in action){
 const [i,j,k]=action.return.split(',').map(Number)
 const next=returnUnit(data,i,j,k)
 if(next&&confirm(k===-1?'Registrar devolución de '+money(data.sales[i].price-next.sales[i].price)+' y reponer 1 unidad. El reembolso se hace aparte.':'¿Confirmar cambio de talla?'))save(next)
 return
 }
 if('hold' in action)return save(hold(data,Number(action.hold),prompt('Nombre del cliente para una unidad')))
 if('release' in action)return save(finishHold(data,Number(action.release),'cancel'))
 if('reserve' in action)return save(finishHold(data,Number(action.reserve),'reserve'))
 if('collect' in action){
 const id=Number(action.collect),r=data.items[data.holds[id].i]
 if(confirm('¿Registrar la venta ya realizada por '+money(r.price)+'?'))save(finishHold(data,id,'sell'))
 return
 }
 if('share' in action)return shareItem(data.items[action.share])
 if('export' in action){
   load()
   const shop=cloud?.name||$('#shop').selectedOptions[0].textContent
   const date=new Date().toLocaleDateString('sv-SE')
   return downloadBook(inventoryBook(data.items,shop,date),'Inventario-'+shop.replaceAll(' ','-')+'-'+date)
 }
 if('refresh' in action){refreshMessages();return}
 if('human' in action){updateChat(selected,null,true);return}
 if('all' in action||'channel' in action||'back' in action){
 filter='all' in action?0:Number(action.channel??filter)
 return goTo(4)
 }
 if('chat' in action){if(page!==4)filter=0;updateChat(Number(action.chat));window.scrollTo(0,0);return}
 if('order' in action)return filteredLink(7,action.order)
 if('customer' in action)return filteredLink(5,customers().find(c=>c.id===action.customer)?.name||'',action.customer)
 if('assign' in action){
 const name=prompt('Nombre del cliente')?.trim()
 if(name&&name.length<=100){const next=structuredClone(data);next.sales[action.assign].customer=name;next.sales[action.assign].customerId=crypto.randomUUID();save(next)}
 return
 }
 if('pick' in action){prefs(page).pick=Number(action.pick);render();return}
 if('clear' in action){delete filters[page];render();return}
 if('advance' in action){
 const next=structuredClone(data),order=next.sales[action.advance]
 if(!['Pendiente','Enviado'].includes(order.status))return
 const status=statuses[statuses.indexOf(order.status)+1]
 if(status&&confirm('¿Marcar como '+status.toLowerCase()+'?')){order.status=status;order.events={...order.events,[status]:Date.now()};save(next)}
 return
 }
 const {edit,sell}=action
 if(sell!==undefined)showCart(sell)
 if(edit!==undefined){
 editor.elements.supplier.innerHTML='<option value="">Sin asignar</option>'+data.suppliers.map(v=>'<option>'+escapeText(v.name)+'</option>').join('')
 index=Number(edit);editor.reset();$('#error').textContent=''
 $('#heading').textContent=index<0?'Añadir variante':'Editar variante'
 if(index>=0)for(const [k,v] of Object.entries(data.items[index]))if(editor.elements[k])editor.elements[k].value=['price','cost'].includes(k)?v/100:v
 $('dialog').showModal()
 }
}
editor.onsubmit=async e=>{
 e.preventDefault()
 const r=Object.fromEntries(new FormData(editor))
 for(const k of ['product','color','size']){r[k]=r[k].trim();if(!r[k])return $('#error').textContent='Completa los campos.'}
 if(data.items.some((x,i)=>i!==index&&norm(label(x))===norm(label(r))))return $('#error').textContent='Esta variante ya existe.'
 r.sku=r.sku.trim()
 r.cost=Math.round(r.cost*100);r.price=Math.round(r.price*100);r.stock=Number(r.stock);r.minimum=Number(r.minimum)
 const photo=$('#photoFile').files[0]
 if(index>=0&&data.items[index].photo)r.photo=data.items[index].photo
 if(photo&&cloud)return $('#error').textContent='Las fotos están disponibles en la demo local.'
 if(photo){
 try{r.photo=await resizePhoto(photo)}catch{return $('#error').textContent='Usa una foto JPEG, PNG o WebP de hasta 5 MB.'}
 }
 if(!$('#editor').closest('dialog').open)return
 let next=structuredClone(data)
 if(index>=0&&r.stock!==data.items[index].stock){
  const reason=prompt('Motivo del ajuste de stock (máximo 140 caracteres)')
  next=countStock(data,index,r.stock,reason)
  if(!next)return $('#error').textContent='Indica un motivo de 1 a 140 caracteres.'
  if(!confirm('¿Ajustar el stock a '+r.stock+' unidades?'))return
 }
 for(const s of next.sales)if(!s.lines&&s.name===label(next.items[index]||r)&&index>=0)s.lines=orderLines(next,s)
 next.items[index<0?next.items.length:index]=r
 $('dialog').close();save(next)
}
tabs.forEach((t,i)=>t.onclick=()=>goTo(primary[i]))
$('#shop').onchange=()=>{clearInventoryView();load()}
load()
if(location.protocol==='http:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>$('#status').textContent='Modo sin conexión no disponible.')
