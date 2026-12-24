'use strict';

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
