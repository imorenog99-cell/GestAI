'use strict';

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
  if(cloud)return
  const reason=prompt('Motivo del ajuste de stock (máximo 140 caracteres)')
  next=countStock(data,index,r.stock,reason)
  if(!next)return $('#error').textContent='Indica un motivo de 1 a 140 caracteres.'
  if(!confirm('¿Ajustar el stock a '+r.stock+' unidades?'))return
 }
 if(index>=0){
  const original=label(next.items[index])
  for(const s of next.sales)if(!s.lines&&s.name===original)s.lines=orderLines(next,s)
 }
 next.items[index<0?next.items.length:index]=r
 $('dialog').close();save(next)
}

function bindInventory(){
 $('#results').addEventListener?.('toggle',e=>{
 const id=e.target.dataset.group
 if(!id||prefs(1).q||!e.target.isConnected)return
 if(e.target.open)expandedGroups.add(id)
 else expandedGroups.delete(id)
 },true)
 if(cloud)return
 $('#countStock').onsubmit=e=>{
 e.preventDefault()
 const f=e.target.elements,i=Number(f.variant.value),value=Number(f.counted.value)
 const next=countStock(data,i,value,f.reason.value)
 if(!next)return alert('Indica un motivo y una cantidad válida.')
 if(confirm('¿Ajustar de '+data.items[i].stock+' a '+value+' unidades disponibles?'))save(next)
 }
 }

function editVariant(id){
 editor.elements.supplier.innerHTML='<option value="">Sin asignar</option>'+data.suppliers.map(v=>'<option>'+escapeText(v.name)+'</option>').join('')
 index=id;editor.reset();$('#error').textContent=''
 $('#heading').textContent=index<0?'Añadir variante':'Editar variante'
 if(index>=0)for(const [k,v] of Object.entries(data.items[index]))if(editor.elements[k])editor.elements[k].value=['price','cost'].includes(k)?v/100:v
 if(editor.elements.stock)editor.elements.stock.readOnly=!!cloud&&index>=0
 $('dialog').showModal()
 }
