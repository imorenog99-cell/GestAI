'use strict';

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
