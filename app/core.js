'use strict';

const $=s=>document.querySelector(s), view=$('#view'), editor=$('#editor')
const tabs=[...document.querySelectorAll('nav button')]
const money=n=>(n/100).toLocaleString('es-ES',{style:'currency',currency:'EUR'})
const escapeText=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const label=r=>[r.product,r.color,r.size].join(' · ')
const norm=s=>s.trim().toLowerCase().replace(/\s+/g,' ')
const key=()=> 'gestion.demo.v1.'+$('#shop').selectedIndex
const statuses=['Pendiente','Enviado','Entregado','Anulado']

const fold=s=>norm(String(s??'')).normalize('NFD').replace(/[\u0300-\u036f]/g,'')
const options=(pairs,key)=>pairs.map(([v,t])=>'<option value="'+v+'" '+(v===key?'selected':'')+'>'+escapeText(t)+'</option>').join('')
