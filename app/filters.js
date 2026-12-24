'use strict';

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
