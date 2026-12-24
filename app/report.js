'use strict';

let reportDays=7
const periods=[[1,'Hoy'],[7,'Últimos 7 días'],[30,'Últimos 30 días']]
function addUnits(totals,sale,byProduct=false){
 for(const line of sale.lines||[sale]){
  if(line.quantity===0)continue
  const name=byProduct?line.name.split(' · ')[0]:line.name
  totals.set(name,(totals.get(name)||0)+(line.quantity??1))
 }
}
function reportRows(db,n,now=new Date()){
 const start=new Date(now)
 start.setHours(0,0,0,0)
 start.setDate(start.getDate()-n+1)
 const within=t=>t>=start&&t<=now
 const products=new Map()
 let income=0,cost=0,expenses=0
 for(const s of activeSales(db)){
  if(!within(s.date))continue
  income+=s.price
  cost+=s.cost
  addUnits(products,s,true)
 }
 for(const p of db.purchases||[])if(within(p.received))expenses+=p.cost
 const stock=db.items.reduce((sum,r)=>sum+r.stock*r.cost,0)
 return [['Informe · '+periods.find(([d])=>n===d)[1]],['Indicador','Importe (€)'],
  ['Ingresos',income/100],['Compras recibidas',expenses/100],['Margen bruto',(income-cost)/100],
  ['Stock disponible actual a coste',stock/100],['Producto','Unidades'],
  ...[...products].sort((a,b)=>b[1]-a[1]).slice(0,5)]
}
function downloadBook(book,name){
 const a=document.createElement('a')
 a.href=URL.createObjectURL(book)
 a.download=name+'.xlsx'
 a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),30000)
}
function reportView(){
 const rows=reportRows(data,reportDays)
 view.innerHTML=`<div class="tools"><label>Periodo<select id="period">${options(periods,reportDays)}</select></label>
 <button id="reportExcel">Descargar Excel</button></div>
 <div class="grid summary">${rows.slice(2,6).map(([label,v])=>'<article>'+label+'<strong>'+money(Math.round(v*100))+'</strong></article>').join('')}</div>
 <section><h2>Top 5 de productos vendidos</h2><table style="width:100%;text-align:left;overflow-wrap:anywhere;table-layout:fixed"><thead><tr><th>Producto</th><th>Unidades</th></tr></thead>
 <tbody>${rows.slice(7).map(([p,q])=>'<tr><td>'+escapeText(p)+'</td><td>'+q+'</td></tr>').join('')||'<tr><td colspan="2">Sin ventas en este periodo.</td></tr>'}</tbody></table></section>`
 $('#period').value=reportDays
 $('#period').onchange=e=>{reportDays=Number(e.target.value);reportView()}
 $('#reportExcel').onclick=()=>downloadBook(sheetBook(rows,'Informe'),'Informe-'+reportDays+'d')
}
