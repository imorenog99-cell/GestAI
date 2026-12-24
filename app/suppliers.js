'use strict';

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
