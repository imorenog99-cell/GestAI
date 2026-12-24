'use strict';

function render(){
 if(!data)return
 const shop=$('#shop').selectedOptions?.[0]?.textContent||''
 $('#storeName').textContent=cloud?.name||shop.replace(/ · Demo$/,'')
 tabs.forEach((t,i)=>t.className=primary[i]===(parentPage[page]??page)?'active':'')
 const sub={0:[8,'Informe'],8:[0,'← Inicio'],1:[6,'Proveedores'],2:[5,'Clientes'],4:[3,'Asistente'],6:[1,'← Inventario'],5:[2,'← Registrar ventas'],3:[4,'← Mensajes']}[page]
 $('#subnav').innerHTML=sub?'<button class="light" onclick="goTo('+sub[0]+')">'+sub[1]+'</button>':''
 $('#title').textContent=['Resumen','Inventario','Registrar ventas','Asistente de prueba','Mensajes','Clientes','Proveedores','Pedidos','Informe'][page]
 const unread=conversations().filter(c=>!c.read).length
 tabs[4].innerHTML=icon(4)+'<span>Mensajes</span>'+(unread?'<b>'+unread+'</b>':'')
 if(page===4)inbox()
 if(page===8)reportView()
 if(page===0)dashboard(data.items,activeSales(data))
 if(configs[page]){
 const exportButton='<button class="accent" data-export>↓ Descargar Excel</button>'
 const actions=page===1?'<div class="tools"><button data-edit="-1">+ Añadir variante</button>'+exportButton+'</div>'+(cloud?'':countPanel())+holdPanel():
 page===2?'<div class="tools"><button onclick="tabs[1].click()">Registrar venta</button>'+exportButton+'</div><h2>Historial de ventas</h2>':
 page===7?'<div class="tools">'+exportButton+'</div>':''
 view.innerHTML=filterUI()+(page===5&&!cloud?'<small>Los historiales antiguos con el mismo nombre no se pueden separar automáticamente.</small>':'')+actions+'<div id="results"></div>'
 }
 if(page===1)bindInventory()
 if(page===6)directory()
 if(configs[page])bindFilters()
 if(page===3)assistantView(data.items)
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
   const title=page===2?'Ventas':page===7?'Pedidos':'Inventario'
   const book=page===1?inventoryBook(data.items,shop,date):salesBook(data,title,shop,date)
   return downloadBook(book,title+'-'+shop.replaceAll(' ','-')+'-'+date)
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
 if(edit!==undefined)editVariant(Number(edit))
}

tabs.forEach((t,i)=>t.onclick=()=>goTo(primary[i]))
$('#shop').onchange=()=>{clearInventoryView();load()}
load()
if(location.protocol==='http:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>$('#status').textContent='Modo sin conexión no disponible.')
