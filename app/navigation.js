'use strict';

const paths=['M3 10 12 3l9 7v11h-7v-7h-4v7H3Z','M3 7l9-5 9 5v10l-9 5-9-5ZM3 7l9 5 9-5M12 12v10','M3 3h3l3 13h10l3-9H7M10 20h1m7 0h1','M12 3l2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5Z','M4 4h16v13H9l-5 4ZM8 9h8m-8 4h5']
paths.push('M4 21v-3a8 6 0 0 1 16 0v3M12 3a4 4 0 1 0 .1 0','M2 5h12v12H2ZM14 9h5l3 5v3h-8M6 17a2 2 0 1 0 .1 0M18 17a2 2 0 1 0 .1 0')
paths.push('M5 4h14v18H5ZM9 2h6v5H9ZM9 12h6M9 17h4')
const icon=i=>'<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+paths[i]+'"/></svg>'
const primary=[0,1,2,7,4]
const parentPage={8:0,3:4,5:2,6:1}
function filteredLink(p,q,exact){
 delete filters[p]
 Object.assign(prefs(p),{q,exact})
 goTo(p)
}
function goTo(p){
 page=p;selected=-1;render();window.scrollTo(0,0)
}
tabs.forEach((t,i)=>t.innerHTML=icon(primary[i])+'<span>'+t.textContent+'</span>')
