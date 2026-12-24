'use strict';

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

function sample(second){
 return {suppliers:[],sales:[],items:[
 {product:'Camiseta',color:'Negra',size:'M',cost:1100,price:second?3000:2500,stock:second?6:1},
 {product:'Camiseta',color:'Negra',size:'L',cost:1100,price:2500,stock:4},
 {product:'Zapatillas',color:'Blancas',size:'39',cost:3900,price:6900,stock:2}
 ]}
}
