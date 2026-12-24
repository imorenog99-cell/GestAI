'use strict';

let days=7, mode='price'
function resetDemo(){
 if(cloud||!confirm('¿Restablecer Moda Centro? Se perderán solo los cambios y mensajes locales de esa demo.'))return
 $('#shop').selectedIndex=2
 clearInventoryView();localStorage.removeItem(key());localStorage.removeItem(chatKey())
 page=0;load()
}

function detailSales(sales,dates,name){
 return sales.filter(s=>s.quantity!==0&&dates.has(new Date(s.date).toDateString())&&
  (!name||(s.lines||[s]).some(line=>line.quantity!==0&&line.name===name)))
}
function chartAxis(values,euros=false){
 const min=Math.min(0,...values),max=Math.max(0,...values)
 const target=Math.max(1,(max-min)/4)
 const base=10**Math.floor(Math.log10(target))
 const step=base*[1,2,2.5,5,10].find(n=>n*base>=target&&Number.isInteger(n*base))
 const low=Math.floor(min/step)*step
 const high=Math.ceil(max/step)*step||(!low?4*step:0)
 const scale=value=>100*value/(high-low)
 const ticks=[]
 for(let v=low;v<=high;v+=step){
  const label=euros?chartMoney(v):v.toLocaleString('es-ES')
  ticks.push(`<span style="bottom:${scale(v-low)}%">${label}</span>`)
 }
 return {low,scale,labels:'<div class="axisY" aria-hidden="true">'+ticks.join('')+'</div>',interval:scale(step)}
}
const chartMoney=cents=>(cents/100).toLocaleString('es-ES',{minimumFractionDigits:cents%100?2:0,maximumFractionDigits:2})+' €'
function plotted(axis,bars,kind=''){
 return `<div class="plot">${axis.labels}<div class="bars ${kind}" style="--step:${axis.interval}%">${bars}</div></div>`
}
function barLabels(date,value,position){
 const day=date.toLocaleDateString('es-ES',{day:'2-digit',month:'2-digit'})
 return `<span class="barValue" style="bottom:${position}%">${value}</span><span class="barDate">${day}</span>`
}
function dashboard(items,sales){
 const now=new Date()
 const day=i=>new Date(now.getFullYear(),now.getMonth(),now.getDate()+i)
 const series=offset=>Array.from({length:days},(_,i)=>({date:day(i-offset+1),price:0,profit:0,count:0,units:0}))
 const points=series(days),previous=series(2*days)
 const byDate=new Map([...previous,...points].map(p=>[p.date.toDateString(),p]))
 const top=new Map()
 for(const s of sales){
 const p=byDate.get(new Date(s.date).toDateString())
 if(!p)continue
 p.price+=s.price;p.profit+=s.price-s.cost;if(s.quantity!==0)p.count++;p.units+=s.quantity??1
 if(p.date<points[0].date)continue
 addUnits(top,s)
 }
 const summary=series=>{
 const sum=key=>series.reduce((n,p)=>n+p[key],0)
 const count=sum('count'),price=sum('price')
 return [price,sum('profit'),count,count?price/count:0]
 }
 const before=summary(previous),after=summary(points),units=points.reduce((n,p)=>n+p.units,0)
 const metrics=['Ingresos','Margen bruto','Ventas','Venta media'].map((name,i)=>[name,i===2?after[i]:money(Math.round(after[i]))])
 const amountAxis=chartAxis(points.map(p=>p[mode]),true)
 const {scale,low}=amountAxis
 const short=d=>d.toLocaleDateString('es-ES',{day:'numeric',month:'short'})
 const bars=points.map((p,i)=>{
 const v=p[mode],text=short(p.date)+' · '+money(v)
 return `<button class="bar" title="${text}" aria-label="${text}" data-point="${i}">${barLabels(p.date,chartMoney(v),scale(Math.max(0,v)-low))}<i style="bottom:${scale(Math.min(0,v)-low)}%;height:${scale(Math.abs(v))}%;background:${v<0?'#bd5035':i===days-1?'#91c943':'#188875'}"></i></button>`
 }).join('')
 const ranked=[...top].sort((a,b)=>b[1]-a[1]).slice(0,4)
 const stats=points.map(p=>[p.price,p.profit,p.count,p.count?p.price/p.count:0])
 function change(i){
 const a=after[i],b=before[i]
 if(!b||i===3&&!after[2])return 'Sin comparativa'
 if(a===b)return 'Sin cambios'
 return (a>b?'↑ ':'↓ ')+(100*Math.abs(a-b)/Math.abs(b)).toLocaleString('es-ES',{maximumFractionDigits:1})+' %'
 }
 function spark(i){
 const values=stats.map(v=>v[i]),min=Math.min(0,...values),span=Math.max(...values)-min||1
 const coords=values.map((v,j)=>[j*200/(days-1),32-28*(v-min)/span].join(',')).join(' ')
 return `<svg class="spark" aria-hidden="true" viewBox="0 0 200 36" preserveAspectRatio="none"><polygon points="0,36 ${coords} 200,36" fill="currentColor" opacity=".13"/><polyline points="${coords}" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg>`
 }
 const activity=chartAxis(points.flatMap(p=>[p.units,p.count]))
 const volume=points.map((p,i)=>{
 const text=short(p.date)+' · '+p.count+(p.count===1?' venta · ':' ventas · ')+p.units+(p.units===1?' unidad':' unidades')
 return `<button class="bar" data-day="${i}" title="${text}" aria-label="${text}">${barLabels(p.date,p.count+' / '+p.units,activity.scale(Math.max(p.units,p.count)))}<i style="height:${activity.scale(p.units)}%;bottom:0;background:#c5bafa"></i><i style="height:${activity.scale(p.count)}%;bottom:0;background:#6451c8"></i></button>`
 }).join('')
 const best=points.reduce((best,p)=>p.price>best.price?p:best)
 view.innerHTML=`
 <div class="tools"><b>${cloud?'Resumen de ventas':'Datos de ejemplo · No son ventas reales'}</b>${cloud?'':'<button class="light" data-reset>Restablecer datos demo</button>'}
 <select id="days" aria-label="Periodo">${options([[7,'7 días'],[14,'14 días'],[30,'30 días']],days)}</select></div>

 <div class="grid summary">${metrics.map(([k,v],i)=>`<article>${k}<strong>${v}</strong><span>${change(i)}</span>${spark(i)}</article>`).join('')}</div>
 <p class="comparison">Comparación con los ${days} días anteriores · ${short(previous[0].date)} – ${short(previous.at(-1).date)}</p><div class="panels charts"><section><div class="tools"><h2>Evolución diaria</h2><select id="mode" aria-label="Indicador">${options([['price','Ingresos'],['profit','Margen']],mode)}</select></div>
 <output id="detail">${after[2]?'Mejor día por ingresos: '+short(best.date)+' · '+money(best.price):'Sin ventas en este periodo.'}</output>
 ${plotted(amountAxis,bars)}</section>
 <section><h2>Actividad comercial</h2><div class="legend"><b>● ${after[2]} ${after[2]===1?'venta':'ventas'}</b><b>● ${units} ${units===1?'unidad':'unidades'}</b></div>
 <output id="volumeDetail">Ventas / unidades por día</output>
 ${plotted(activity,volume,'volume')}</section></div>
 <section hidden id="breakdown"></section><div class="panels lower"><section class="recent"><div class="tools"><h2>Mensajes</h2><button class="light" data-all>Ver todos →</button></div>${chatList(conversations().slice(0,3))}</section>
 <section><h2>Más vendidos</h2><small>UNIDADES POR VARIANTE</small>
 ${ranked.map(([name,n])=>`<button class="light productRank" data-rank="${escapeText(name)}"><span class="rank">${escapeText(name)} <b>${n}</b></span><span class="track"><i style="width:${100*n/ranked[0][1]}%"></i></span></button>`).join('')||'<p>Al registrar ventas verás aquí qué tallas y colores tienen más salida.</p>'}</section>
 </div><h2>Para reponer</h2>${items.map((r,i)=>needsStock(r)?row(r,i):"").join('')||'Todas las variantes superan su mínimo.'}`
 $('#days').onchange=e=>{days=Number(e.target.value);render()}
 $('#mode').onchange=e=>{mode=e.target.value;render()}

 function showDetail(index,name=''){
  const dates=index==null?points:[points[index]]
  const dateSet=new Set(dates.map(p=>p.date.toDateString()))
  const all=detailSales(sales,dateSet)
  const rows=name?detailSales(all,dateSet,name):all
  const panel=$('#breakdown')
  panel.hidden=false
  const heading=index==null?name+' · '+days+' días':short(points[index].date)
  const variants=[...new Set(all.flatMap(s=>(s.lines||[s]).filter(l=>l.quantity!==0).map(l=>l.name)))]
  panel.innerHTML='<h2>'+escapeText(heading)+'</h2>'+
   (index==null?'':'<label>Producto<select id="detailProduct"><option value="">Todos</option>'+variants.map(v=>'<option>'+escapeText(v)+'</option>').join('')+'</select></label>')+
   '<div id="results"></div>'
  if(index!=null){
   const select=$('#detailProduct')
   select.onchange=()=>showDetail(index,select.value)
   select.value=name
  }
  if(rows.length)historyPage(rows)
  else $('#results').textContent='No hay ventas ese día'
  panel.scrollIntoView({block:'start'})
 }
 view.querySelectorAll?.('[data-rank]').forEach(b=>b.onclick=()=>showDetail(null,b.dataset.rank))
 for(const [chart,output] of [['.bars','#detail'],['.volume','#volumeDetail']]){
 const graph=$(chart)
 graph.scrollLeft=graph.scrollWidth
 graph.onclick=e=>{const btn=e.target.closest('button');if(btn){$(output).textContent=btn.title;showDetail(Number(btn.dataset.point??btn.dataset.day))}}
 if(!window.matchMedia?.('(max-width:560px)').matches)continue
 const picker=document.createElement('select')
 picker.className='chartDay';picker.setAttribute('aria-label','Detalle diario')
 picker.add(new Option('Selecciona un día',''))
 for(const bar of graph.querySelectorAll('button')){
 picker.add(new Option(bar.title,bar.title))
 }
 picker.onchange=()=>{if(picker.value)showDetail(picker.selectedIndex-1)}
 graph.closest('.plot').before(picker)
 }
}
