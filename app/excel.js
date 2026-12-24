'use strict'
// Uncompressed ZIP entries for an offline Office Open XML workbook.
function workbookZip(files){
 const encoder=new TextEncoder(),parts=[],directory=[]
 const header=(...fields)=>{
   const bytes=[]
   for(const [length,n] of fields)for(let i=0;i<length;i++)bytes.push((n>>>(8*i))&255)
   return Uint8Array.from(bytes)
 }
 let offset=0
 for(const [path,xml] of Object.entries(files)){
   const name=encoder.encode(path),body=encoder.encode(xml)
   let crc=-1
   for(const byte of body){
     crc^=byte
     for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0)
   }
   const common=[[2,20],[2,0],[2,0],[2,0],[2,33],[4,~crc],[4,body.length],[4,body.length],[2,name.length],[2,0]]
   const local=header([4,0x04034b50],...common)
   parts.push(local,name,body)
   directory.push(header([4,0x02014b50],[2,20],...common,[2,0],[2,0],[2,0],[4,0],[4,offset]),name)
   offset+=local.length+name.length+body.length
 }
 const n=directory.length/2
 const end=header([4,0x06054b50],[4,0],[2,n],[2,n],[4,directory.reduce((s,b)=>s+b.length,0)],[4,offset],[2,0])
 return new Blob([...parts,...directory,end],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})
}
function inventoryBook(items,shop,date){
 const rows=[['Inventario · '+shop+' · '+date],['Producto','Color','Talla','Unidades','Coste unitario (€)','Precio unitario (€)','Stock a coste (€)','Stock a PVP (€)']]
 let units=0,cost=0,price=0
 for(const r of items){
   units+=r.stock;cost+=r.stock*r.cost;price+=r.stock*r.price
   rows.push([r.product,r.color,r.size,r.stock,r.cost/100,r.price/100,r.stock*r.cost/100,r.stock*r.price/100])
 }
 const last=rows.length
 rows.push(['TOTAL','','',units,'','',cost/100,price/100])
 return sheetBook(rows,'Inventario',items.length)
}
function salesBook(db,title,shop,date){
 const sales=title==='Ventas'?activeSales(db):db.sales
 const rows=[[title+' · '+shop+' · '+date],[
  'Pedido','Fecha','Cliente','ID de cliente','Estado','Productos','Unidades',
  'Descuento (€)','Devuelto (€)','Importe (€)'
 ]]
 for(const sale of sales){
  const lines=orderLines(db,sale).filter(line=>line.quantity>0)
  rows.push([
   sale.orderNumber||'',new Date(sale.date).toLocaleString('es-ES'),
   sale.customer||'Sin cliente',sale.customerId||'',
   statuses.includes(sale.status)?sale.status:'Entregado',
   lines.map(line=>line.name+' × '+line.quantity).join(' / '),
   sale.quantity??lines.reduce((sum,line)=>sum+line.quantity,0),
   (sale.discount||0)/100,(sale.refunded||0)/100,sale.price/100
  ])
 }
 return sheetBook(rows,title)
}
function sheetBook(rows,title,count=0){
 const ns='http://schemas.openxmlformats.org/',sheet=ns+'spreadsheetml/2006/main',rel=ns+'officeDocument/2006/relationships'
 const links=entries=>'<Relationships xmlns="'+ns+'package/2006/relationships">'+entries.map(([kind,path],i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+kind+'" Target="'+path+'"/>').join('')+'</Relationships>'
 const xml=s=>s.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
 const report=title==='Informe',inventory=title==='Inventario',last=rows.length-1
 const lastColumn=inventory||report?'H':'J'
 const filterLast=inventory?last:rows.length
 const columns=inventory||report?
  '<col min="1" max="1" width="36" customWidth="1"/><col min="2" max="4" width="17" customWidth="1"/><col min="5" max="8" width="24" customWidth="1"/>':
  '<col min="1" max="5" width="22" customWidth="1"/><col min="6" max="6" width="52" customWidth="1"/><col min="7" max="10" width="18" customWidth="1"/>'
 const body=rows.map((values,i)=>'<row r="'+(i+1)+'">'+values.map((v,j)=>{
   const col='ABCDEFGHIJ'[j],ref=col+(i+1)
   if(typeof v==='string')return '<c r="'+ref+'" s="'+(i<2||report&&i===6||inventory&&i===last?1:0)+'" t="inlineStr"><is><t>'+xml(v)+'</t></is></c>'
   const formula=inventory?(i===last&&count?'SUM('+col+'3:'+col+last+')':j>=6&&i!==last?'D'+(i+1)+'*'+(j===6?'E':'F')+(i+1):''):''
   return '<c r="'+ref+'" s="'+((report?i<6:j>=(inventory?4:7))?2:0)+'">'+(formula?'<f>'+formula+'</f>':'')+'<v>'+v+'</v></c>'
 }).join('')+'</row>').join('')
 const types=['workbook','styles','worksheets/sheet1'].map((path,i)=>'<Override PartName="/xl/'+path+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+['sheet.main','styles','worksheet'][i]+'+xml"/>').join('')
 return workbookZip({
 '[Content_Types].xml':'<Types xmlns="'+ns+'package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+types+'</Types>',
 '_rels/.rels':links([['officeDocument','xl/workbook.xml']]),
 'xl/workbook.xml':'<workbook xmlns="'+sheet+'" xmlns:r="'+rel+'"><sheets><sheet name="'+title+'"  sheetId="1" r:id="rId1"/></sheets></workbook>',
 'xl/_rels/workbook.xml.rels':links([['worksheet','worksheets/sheet1.xml'],['styles','styles.xml']]),
 'xl/styles.xml':'<styleSheet xmlns="'+sheet+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FF146555"/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3">'+[0,1,2].map(n=>'<xf xfId="0" fontId="'+(n===1?1:0)+'" fillId="0" borderId="0" numFmtId="'+(n===2?4:0)+'" applyNumberFormat="1" applyFont="1"/>').join('')+'</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>',
 'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+sheet+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="2" topLeftCell="A3" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>'+columns+'</cols><sheetData>'+body+'</sheetData>'+(report?'':'<autoFilter ref="A2:'+lastColumn+filterLast+'"/>')+'<mergeCells count="1"><mergeCell ref="A1:'+lastColumn+'1"/></mergeCells></worksheet>'
 })
}
