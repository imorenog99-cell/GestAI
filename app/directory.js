'use strict';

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
