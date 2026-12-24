'use strict';

const formatOrder=n=>'#'+String(n).padStart(4,'0')
function numberOrders(db){
 let last=db.lastOrder||0
 for(const s of db.sales)last=Math.max(last,Number(s.orderNumber?.slice(1))||s.number||0)
 for(const s of [...db.sales].reverse()){
 if(!s.orderNumber)s.orderNumber=formatOrder(s.number||++last)
 }
 db.lastOrder=last
}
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
