const assert=require('node:assert/strict')
const fs=require('node:fs'),vm=require('node:vm')
const storage=new Map()
function openApp(){
 const elements={}
 const context=vm.createContext({
 structuredClone,location:{protocol:'file:'},confirm:()=>true,
 document:{querySelector:s=>elements[s]??={selectedIndex:0,close(){}},querySelectorAll:()=>[{}, {}, {}, {}, {}]},
 localStorage:{getItem:k=>storage.get(k)??null,setItem:(k,v)=>storage.set(k,v)}
 })
 vm.runInContext(fs.readFileSync('app/main.js','utf8'),context)
 return code=>vm.runInContext(code,context)
}
let run=openApp()
run("$('#sample').onclick()")
assert.equal(run('data.sales.length'),0)
assert.equal(storage.size,0)
for(const n of [7,14,30]){
 run("$('#days').onchange({target:{value:"+n+"}})")
 assert.equal(run("view.innerHTML.split('data-point=').length-1"),n)
}
run("$('#mode').onchange({target:{value:'profit'}})")
assert.match(run('view.innerHTML'),/Ventas ficticias/)
run("$('#sample').onclick()")
assert.match(run('view.innerHTML'),/Sin ventas/)
run("view.onclick({target:{dataset:{sell:'0'}}})")
run=openApp()
assert.equal(run('data.items[0].stock'),0)
assert.equal(run('sale(data,0)'),null)
assert.match(run("answer(data.items,'¿Queda camiseta negra en talla M?')"),/agotado/)
run('data.items[0].price=4000;save(data)')
assert.equal(run('data.sales[0].price-data.sales[0].cost'),1400)
run("$('#shop').selectedIndex=1;load()")
assert.equal(run('data.items[0].stock'),6)
assert.equal(run('data.sales.length'),0)
assert.match(run("answer(data.items,'descuento')"),/No puedo/)
console.log('OK: venta, recarga simulada, stock, margen historico, tiendas y consulta desconocida')
run("updateChat(0,'Hola <cliente>')")
assert.equal(run('conversations()[0].read'),true)
assert.match(run('view.innerHTML'),/Hola &lt;cliente&gt;/)
run=openApp()
assert.equal(run('conversations()[0].replies.length'),0)
run("$('#shop').selectedIndex=1;load()")
assert.equal(run('conversations()[0].replies.length'),1)
run('page=4;filter=1;render()')
assert.doesNotMatch(run('view.innerHTML'),/Carlos Díaz/)
console.log('OK: mensajes, lectura, tiendas y filtros')
