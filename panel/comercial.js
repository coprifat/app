/* COPRIFAT · Comercial: embudo, cuentas por cobrar, cotización en PDF, calendario y tareas */
const r2=n=>Math.round((num(n)+Number.EPSILON)*100)/100;
const suma=(L,f)=>r2(L.reduce((a,x)=>a+num(f(x)),0));
const isoAdd=(s,n)=>{if(!/^\d{4}-\d\d-\d\d/.test(s||''))return '';const [y,m,d]=s.slice(0,10).split('-').map(Number),t=new Date(Date.UTC(y,m-1,d+n));return t.toISOString().slice(0,10)};
const MESES=['enero','febrero','marzo','abril','mayo','junio','julio','agosto','setiembre','octubre','noviembre','diciembre'];
const mesNom=p=>{const [y,m]=p.split('-');return MESES[m-1]+' '+y};
const mesAdd=(p,n)=>{if(!/^\d{4}-\d\d/.test(p||''))return '';const [y,m]=p.split('-').map(Number),t=y*12+m-1+n;return Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0')};
const M={cliVista:'embudo',calMes:hoy().slice(0,7)};   // estado de pantalla
const vacio=t=>`<div class="empty">${t}</div>`;
const kpi=(l,n,g='')=>`<div class="kpi"><div class="l">${l}</div><div class="n ${g}">${n}</div></div>`;
const tabs=(key,L)=>`<div class="tabs">${L.map(([k,l])=>`<button class="s ${M[key]===k?'p':''}" data-mset="${key}" data-val="${k}">${l}</button>`).join('')}</div>`;
const srvNota=()=>srvOld()?`<section class="card" style="margin-bottom:16px;border-color:var(--bad)"><h3>Falta un paso para guardar aquí</h3><p>Tu hoja de Google usa el servidor ${esc(srvVer)}. Para guardar en este apartado pega el <b>Code 3.2</b> en Apps Script y publica una <b>nueva versión</b>. Tus datos actuales no se tocan.</p></section>`:'';

/* ---------- impresión / PDF ---------- */
function printDoc(titulo,cuerpo){
  const w=window.open('','_blank');
  if(!w){toast(DEMO?'En esta vista de prueba no se abre el PDF; en la app sí':'Tu navegador bloqueó la ventana. Permite ventanas emergentes para esta página');return}
  w.document.write(`<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(titulo)}</title><style>
  @page{size:A4;margin:16mm 15mm}*{box-sizing:border-box}body{font:13px/1.5 Arial,Helvetica,sans-serif;color:#121a2e;max-width:800px;margin:0 auto;padding:16px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  .cab{display:flex;justify-content:space-between;gap:20px;align-items:center;border-bottom:3px solid #13213f;padding-bottom:12px}.cab img{height:64px;max-width:60%;object-fit:contain}.cab div{text-align:right;font-size:12px;color:#5a6479}
  h1{font-size:20px;margin:18px 0 6px;color:#13213f}h2{font-size:14px;margin:18px 0 6px;color:#13213f}table{width:100%;border-collapse:collapse;margin:6px 0}th{background:#13213f;color:#fff;text-align:left;padding:6px 8px;font-size:12px}td{padding:6px 8px;border-bottom:1px solid #dde2ec;vertical-align:top}.r{text-align:right;white-space:nowrap}
  tr{break-inside:avoid}.tot td{font-weight:bold;font-size:15px;border-top:2px solid #13213f;border-bottom:0}.dat td:first-child{width:150px;color:#5a6479}ul{margin:4px 0;padding-left:18px}.pie{margin-top:26px;border-top:1px solid #dde2ec;padding-top:8px;font-size:11px;color:#5a6479;text-align:center}.firmas{display:flex;gap:60px;margin-top:70px}.firmas div{flex:1;border-top:1px solid #121a2e;text-align:center;padding-top:6px}
  .imp{position:sticky;top:0;background:#fff;padding:8px 0;text-align:right}.imp button{font:inherit;font-weight:bold;padding:10px 18px;border:0;border-radius:8px;background:#f2b705;cursor:pointer}@media print{.imp{display:none}body{padding:0}}</style></head><body>
  <div class="imp"><button onclick="print()">Guardar como PDF o imprimir</button></div>
  <div class="cab"><img src="${esc(DAT.logo||LOGO0)}" alt="${esc(DAT.nombre)}"><div><b>${esc(DAT.razon)}</b><br>${ajuste('tributario').ruc?'RUC '+esc(ajuste('tributario').ruc)+'<br>':''}${esc(DAT.ubicacion)}<br>${esc(cel9(DAT.wa))} · ${esc(DAT.correo)}</div></div>
  ${cuerpo}<div class="pie">${esc(DAT.nombre)} · ${esc(DAT.eslogan)}</div></body></html>`);
  w.document.close();
}
const filas=L=>`<table class="dat">${L.filter(x=>x[1]).map(([a,b])=>`<tr><td>${a}</td><td><b>${esc(b)}</b></td></tr>`).join('')}</table>`;
const ajuste=id=>byId('ajustes',id)||{};

/* ---------- cotización: condiciones y PDF ---------- */
const ALC={
 'Paquete licencia (arq + est + IE + IS)':'Planos de arquitectura: ubicación, distribución, cortes y elevaciones\nPlanos de estructuras: cimentación, columnas, vigas y losas\nPlanos de instalaciones eléctricas y cuadro de cargas\nPlanos de instalaciones sanitarias: agua y desagüe\nMemorias descriptivas por especialidad\nCompatibilización entre especialidades',
 'Diseño arquitectónico':'Plano de ubicación\nPlanos de distribución por piso\nCortes y elevaciones\nMemoria descriptiva',
 'Ingeniería estructural':'Predimensionamiento y análisis\nPlanos de cimentación, columnas, vigas y losas\nMemoria descriptiva de estructuras',
 'Instalaciones eléctricas':'Planos de alumbrado y tomacorrientes\nDiagrama unifilar y cuadro de cargas\nMemoria descriptiva',
 'Instalaciones sanitarias':'Planos de agua fría y caliente\nPlanos de desagüe y ventilación\nMemoria descriptiva',
 'Metrados y presupuesto':'Planilla de metrados por partida\nPresupuesto por partidas',
};
const COND={alcance:q=>ALC[q.servicio]||q.servicio||'',excluye:()=>'Derechos municipales y tasas\nEstudio de suelos\nImpresiones adicionales y copias',plazo:()=>'',forma:()=>'50% al iniciar\n30% al presentar el diseño\n20% a la entrega final',validez:()=>15};
const cond=(q,k)=>q[k]!==undefined&&q[k]!==''?q[k]:COND[k](q);
SCH.cotizaciones={t:o=>'cotización '+(o.codigo||''),fem:1,note:'Estas condiciones salen en el PDF. Los montos no se cambian aquí: para otro precio, guarda una cotización nueva.',f:o=>{for(const k in COND)o[k]=cond(o,k);return [
  ['alcance','Qué incluye (una línea por punto)','area'],['excluye','Qué no incluye (una línea por punto)','area'],['forma','Forma de pago (una línea por cuota)','area'],
  ['plazo','Plazo de entrega','text'],['validez','Validez de la oferta (días)','number'],['clienteId','Cliente','select',0,cliOpts()],['proyecto','Nombre del proyecto','text']]}};
function cotPDF(q){
  const c=byId('clientes',q.clienteId)||{},li=t=>`<ul>${lines(t).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`;
  printDoc(q.codigo+' '+(c.nombre||''),`<h1>Cotización ${esc(q.codigo)}</h1>${filas([['Fecha',fdate(q.fecha)],['Válida hasta',fdate(isoAdd(q.fecha,num(cond(q,'validez'))||15))],['Cliente',c.nombre],['DNI o RUC',c.documento],['Proyecto',q.proyecto],['Ubicación',q.ubicacion],['Área techada',num(q.area)?q.area+' m²':''],['Plazo de entrega',cond(q,'plazo')]])}
  <h2>Servicio</h2><table><tr><th>Descripción</th><th class="r">Importe</th></tr><tr><td><b>${esc(q.servicio)}</b>${li(cond(q,'alcance'))}</td><td class="r">${sol(q.sub)}</td></tr>
  <tr><td class="r">Subtotal</td><td class="r">${sol(q.sub)}</td></tr><tr><td class="r">IGV</td><td class="r">${sol(q.igv)}</td></tr><tr class="tot"><td class="r">Total</td><td class="r">${sol(q.total)}</td></tr></table>
  <h2>Forma de pago</h2>${li(cond(q,'forma'))}<h2>No incluye</h2>${li(cond(q,'excluye'))}
  <p style="font-size:12px;color:#5a6479">Los planos que requieren firma son suscritos por profesionales colegiados y habilitados.</p><div class="firmas"><div>${esc(DAT.nombre)}</div><div>Aceptación del cliente</div></div>`);
}

/* ---------- clientes: embudo ---------- */
const PROB={Prospecto:10,Contactado:20,Visita:35,Cotizado:50,'Negociación':75};
const montoCli=c=>{if(num(c.montoEst))return num(c.montoEst);const q=S.cotizaciones.filter(x=>x.clienteId===c.id&&x.estado!=='Rechazada').sort((a,b)=>String(b.codigo).localeCompare(a.codigo))[0];return q?num(q.total):0};
const waLink=(tel,txt)=>{const n=String(tel||'').replace(/\D/g,'').slice(-9);return n.length===9?'https://wa.me/51'+n+'?text='+encodeURIComponent(txt):''};
V.clientesLista=V.clientes;
V.clientes=()=>{
  const sw=tabs('cliVista',[['embudo','Embudo'],['lista','Lista']]);
  if(M.cliVista==='lista')return V.clientesLista().replace('<main>','<main>'+sw);
  const ab=S.clientes.filter(c=>PROB[c.estado||'Prospecto']);
  return band('Embudo de ventas','Cada cliente avanza de etapa hasta cerrar. Así ves a quién llamar hoy y cuánto podrías ganar.',
  `<div class="kpis">${kpi('Oportunidades abiertas',ab.length)}${lee('cotizaciones')?kpi('Monto en juego',sol0(suma(ab,montoCli)))+kpi('Esperado según etapa',sol0(suma(ab,c=>montoCli(c)*PROB[c.estado||'Prospecto']/100)),'g'):''}</div>`)+
  `<main>${sw}<div class="row" style="margin-bottom:12px"><span class="mut sp">El monto esperado usa una probabilidad de referencia por etapa: ${Object.entries(PROB).map(([k,v])=>k+' '+v+'%').join(', ')}.</span><button class="p" data-new="clientes">Nuevo cliente</button></div>
  <div class="kan" tabindex="0" role="region" aria-label="Embudo de ventas">${ETAPAS.map((e,i)=>{const L=S.clientes.filter(c=>(c.estado||'Prospecto')===e);return `<div><h4>${e} <span class="mut">${L.length}${L.length&&suma(L,montoCli)?' · '+sol0(suma(L,montoCli)):''}</span></h4>${L.map(c=>{const d=days(c.proxFecha);return `<div class="kc"><b>${esc(c.nombre)}</b><div class="mut">${esc(c.distrito||'')}${montoCli(c)?' · '+sol0(montoCli(c)):''}</div>${c.proxAccion&&PROB[e]?`<div style="${d!==null&&d<0?'color:var(--bad)':''}">${esc(c.proxAccion)}${c.proxFecha?' · '+fdate(c.proxFecha):''}</div>`:''}
  <div class="row" style="gap:4px;margin-top:6px"><button class="s" data-etapa="${i-1}" data-id="${esc(c.id)}"${i?'':' disabled'} aria-label="Etapa anterior">‹</button><button class="s" data-etapa="${i+1}" data-id="${esc(c.id)}"${i<ETAPAS.length-1?'':' disabled'} aria-label="Etapa siguiente">›</button><button class="s" data-edit="clientes" data-id="${esc(c.id)}">Editar</button><button class="s" data-cot="${esc(c.id)}">Cotizar</button></div></div>`}).join('')||'<div class="mut">Vacío</div>'}</div>`}).join('')}</div></main>`;
};
ALERTAS.push(()=>S.clientes.filter(c=>PROB[c.estado||'Prospecto']&&c.proxAccion&&days(c.proxFecha)!==null&&days(c.proxFecha)<=0).map(c=>[days(c.proxFecha)<0?'b':'',`${esc(c.proxAccion)}: ${esc(c.nombre)} (${fdate(c.proxFecha)})`]));
EVENTOS.push(()=>S.clientes.filter(c=>PROB[c.estado||'Prospecto']&&c.proxFecha).map(c=>({f:c.proxFecha,t:(c.proxAccion||'Seguimiento')+': '+c.nombre,go:'clientes'})));

/* ---------- cuentas por cobrar ---------- */
const cuotaPag=q=>suma(S.movimientos.filter(x=>x.cuotaId===q.id&&x.tipo==='Ingreso'),x=>x.monto);
const cuotaSaldo=q=>Math.max(0,r2(num(q.monto)-cuotaPag(q)));
const cuotaEst=q=>cuotaSaldo(q)<.01?'Pagada':days(q.vence)!==null&&days(q.vence)<0?'Vencida':cuotaPag(q)?'Parcial':'Por vencer';
const cuotaOpts=()=>[['','Ninguna'],...S.cuotas.map(q=>[q.id,pryLabel(q.proyectoId)+' · '+q.concepto+' ('+sol0(q.monto)+')'])];
SCH.cuotas={t:'cuota por cobrar',fem:1,f:()=>[['proyectoId','Proyecto','select',0,pryOpts()],['concepto','Concepto','text',1],['monto','Monto con IGV (S/)','number',1],['vence','Vence','date',1],['notas','Notas','area']],
  pre:d=>{if(!num(d.monto))throw ['monto','Escribe el monto de la cuota']}};
PRE.cuotas=d=>({concepto:'Cuota',vence:hoy(),proyectoId:d.pry||''});
const cuotaCli=q=>byId('clientes',pry(q.proyectoId)?.clienteId)||{};
const plan={proyectoId:'',pct:'50, 30, 20',inicio:hoy(),cada:30};
V.cobros=()=>{
  const L=S.cuotas.slice().sort((a,b)=>(cuotaEst(a)==='Pagada')-(cuotaEst(b)==='Pagada')||String(a.vence).localeCompare(b.vence)),ab=L.filter(q=>cuotaSaldo(q)>0);
  const ven=ab.filter(q=>cuotaEst(q)==='Vencida'),prox=ab.filter(q=>{const d=days(q.vence);return d!==null&&d>=0&&d<=30});
  const sin=S.proyectos.filter(p=>num(p.presupuesto)>0).map(p=>({p,f:r2(num(p.presupuesto)-suma(S.cuotas.filter(q=>q.proyectoId===p.id),q=>q.monto))})).filter(x=>x.f>1);
  const pr=pry(plan.proyectoId),falta=pr?sin.find(x=>x.p.id===pr.id)?.f||0:0,pcts=plan.pct.split(/[,;\s]+/).map(num).filter(Boolean),tot=suma(pcts.map(x=>({x})),x=>x.x);
  return band('Cuentas por cobrar','Adelantos, cuotas y saldos de cada proyecto, con su fecha de vencimiento.',`<div class="kpis">${kpi('Vencido',sol0(suma(ven,cuotaSaldo)))}${kpi('Vence en 30 días',sol0(suma(prox,cuotaSaldo)))}${kpi('Total por cobrar en cuotas',sol0(suma(ab,cuotaSaldo)),'g')}</div>`)+
  `<main>${srvNota()}<section class="card"><div class="row"><h3 style="margin:0">Cuotas</h3><span class="sp"></span><button class="p" data-new="cuotas">Nueva cuota</button></div>
  ${L.length?`<table class="stack"><thead><tr><th>Proyecto</th><th>Concepto</th><th>Vence</th><th class="r">Monto</th><th class="r">Saldo</th><th>Estado</th><th></th></tr></thead><tbody>${L.map(q=>{const e=cuotaEst(q),c=cuotaCli(q),s=cuotaSaldo(q),wa=s?waLink(c.telefono,`Hola ${c.nombre||''}, te saluda ${DAT.nombre}. Te recordamos el pago de «${q.concepto}» por ${sol(s)}, ${e==='Vencida'?'que venció':'que vence'} el ${fdate(q.vence)}. Gracias por tu confianza.`):'';
  return `<tr><td><b>${esc(pryLabel(q.proyectoId))}</b><div class="mut">${esc(c.nombre||'')}</div></td><td>${esc(q.concepto)}</td><td>${fdate(q.vence)}</td><td class="r">${sol(q.monto)}</td><td class="r"><b>${sol(s)}</b></td><td>${tagE(e)}</td><td class="r">${s?`<button class="s g" data-cobrar="${esc(q.id)}">Cobrar</button> `:''}${wa?`<a class="btn" style="min-height:36px;padding:4px 12px;font-size:14px;text-decoration:none;display:inline-block" href="${esc(wa)}" target="_blank" rel="noopener">Recordar</a> `:''}<button class="s" data-compcuota="${esc(q.id)}">Comprobante</button> <button class="s" data-edit="cuotas" data-id="${esc(q.id)}">Editar</button></td></tr>`}).join('')}</tbody></table>`:vacio('Aún no hay cuotas. Crea el plan de pagos de un proyecto aquí abajo.')}</section>
  <section class="card sec"><h3>Crear plan de pagos</h3><div class="f"><div><label for="plP">Proyecto</label><select id="plP" data-plan="proyectoId">${opt([['','Elige un proyecto'],...sin.map(x=>[x.p.id,x.p.codigo+' '+(x.p.nombre||'')+' · falta '+sol0(x.f)])],plan.proyectoId)}</select></div>
  <div><label for="plT">Porcentajes de cada cuota</label><input id="plT" data-plan="pct" value="${esc(plan.pct)}"></div><div><label for="plI">Primera cuota</label><input id="plI" type="date" data-plan="inicio" value="${esc(plan.inicio)}"></div><div><label for="plC">Días entre cuotas</label><input id="plC" type="number" min="0" data-plan="cada" value="${esc(plan.cada)}"></div></div>
  <div class="row" style="margin-top:12px"><button class="p" id="planOk"${falta&&Math.abs(tot-100)<.01?'':' disabled'}>Crear ${pcts.length} cuotas</button><span class="mut">${!sin.length?'Todos los proyectos con monto contratado ya tienen sus cuotas.':!falta?'Reparte lo que falta programar del monto contratado.':Math.abs(tot-100)<.01?pcts.map(x=>sol0(falta*x/100)).join(' + '):'Los porcentajes suman '+tot+'% y deben sumar 100%.'}</span></div></section></main>`;
};
ALERTAS.push(()=>S.cuotas.filter(q=>cuotaSaldo(q)>0&&days(q.vence)!==null&&days(q.vence)<=5).map(q=>{const d=days(q.vence);return [d<0?'b':'',`Por cobrar ${sol(cuotaSaldo(q))}: ${esc(pryLabel(q.proyectoId))}, ${esc(q.concepto)} (${d<0?'venció hace '+-d+' día(s)':d?'vence en '+d+' día(s)':'vence hoy'})`]}));
EVENTOS.push(()=>S.cuotas.filter(q=>cuotaSaldo(q)>0).map(q=>({f:q.vence,t:'Cobrar '+sol0(cuotaSaldo(q))+' · '+q.concepto,c:'w',go:'cobros'})));

/* ---------- tareas y calendario ---------- */
const equipoL=()=>[...new Set([...S.trabajadores.filter(w=>w.estado!=='Cesado').map(w=>w.nombre),...(PRAC?[]:pairs(DAT.equipo).map(x=>x[0])),'Frank'])];
SCH.tareas={t:'tarea',fem:1,f:()=>[['titulo','Tarea','text',1],['proyectoId','Proyecto','select',0,pryOpts()],['responsable','Responsable','list',0,equipoL()],['vence','Fecha','date'],['prioridad','Prioridad','select',0,['Normal','Alta','Baja']],['estado','Estado','select',0,['Por hacer','En curso','Hecha']],['notas','Notas','area']]};
PRE.tareas=d=>({estado:'Por hacer',prioridad:'Normal',responsable:'Frank',vence:d.fecha||hoy()});
EVENTOS.push(()=>S.tareas.filter(t=>t.estado!=='Hecha'&&t.vence).map(t=>({f:t.vence,t:t.titulo+(t.responsable?' ('+t.responsable+')':''),ed:['tareas',t.id]})),
  ()=>S.entregables.filter(e=>e.plazo&&!['Aprobado','Pagado'].includes(e.estado)).map(e=>({f:e.plazo,t:'Entregable: '+e.descripcion,ed:['entregables',e.id]})),
  ()=>S.proyectos.filter(p=>p.entrega&&p.estado!=='Entregado').map(p=>({f:p.entrega,t:'Entrega de '+p.codigo,c:'b',ed:['proyectos',p.id]})));
ALERTAS.push(()=>S.tareas.filter(t=>t.estado!=='Hecha'&&days(t.vence)!==null&&days(t.vence)<=1).map(t=>{const d=days(t.vence);return [d<0?'b':'',`Tarea ${d<0?'atrasada':d?'para mañana':'para hoy'}: ${esc(t.titulo)}${t.responsable?' ('+esc(t.responsable)+')':''}`]}));
V.calendario=()=>{
  const ev=EVENTOS.flatMap(f=>f()).filter(e=>e.f).sort((a,b)=>a.f.localeCompare(b.f)),[y,m]=M.calMes.split('-').map(Number);
  const ini=(new Date(y,m-1,1).getDay()+6)%7,n=new Date(y,m,0).getDate(),cel=Math.ceil((ini+n)/7)*7,h=hoy();
  const btn=(e,t=e.t)=>`<button class="ev ${days(e.f)<0?'b':e.c||''}" style="min-height:0;width:100%;border:0;font:inherit;text-align:start;color:inherit" title="${esc(e.t)}" ${e.ed?`data-edit="${e.ed[0]}" data-id="${esc(e.ed[1])}"`:`data-go="${e.go}"`}>${esc(t)}</button>`;
  const lista=ev.filter(e=>days(e.f)<=30),T=S.tareas.slice().sort((a,b)=>(a.estado==='Hecha')-(b.estado==='Hecha')||String(a.vence||'9').localeCompare(b.vence||'9'));
  return band('Calendario y tareas','Entregas, cobros, visitas, impuestos y tareas de cada persona en un solo lugar.')+
  `<main>${srvNota()}<section class="card"><div class="row" style="margin-bottom:10px"><button class="s" data-calm="-1" aria-label="Mes anterior">‹</button><h3 style="margin:0;text-transform:capitalize">${mesNom(M.calMes)}</h3><button class="s" data-calm="1" aria-label="Mes siguiente">›</button><span class="sp"></span><button class="p" data-new="tareas">Nueva tarea</button></div>
  <div class="cal">${['Lun','Mar','Mié','Jue','Vie','Sáb','Dom'].map(d=>`<div class="hd">${d}</div>`).join('')}${Array.from({length:cel},(_,i)=>{const d=i-ini+1;if(d<1||d>n)return '<div class="off"></div>';const f=M.calMes+'-'+String(d).padStart(2,'0'),E=ev.filter(e=>e.f===f);return `<div class="${f===h?'hoy':''}">${d}${E.slice(0,3).map(e=>btn(e)).join('')}${E.length>3?`<div class="mut">+${E.length-3} más</div>`:''}</div>`}).join('')}</div></section>
  <div class="g2 sec"><section class="card"><h3>Atrasado y próximos 30 días</h3>${lista.length?lista.map(e=>`<div class="row" style="margin:6px 0;flex-wrap:nowrap"><span style="flex:0 0 84px;font-size:14px;${days(e.f)<0?'color:var(--bad)':''}">${fdate(e.f)}</span><span class="sp">${btn(e)}</span></div>`).join(''):vacio('Nada programado.')}</section>
  <section class="card"><h3>Tareas</h3>${T.length?T.map(t=>`<div class="chk"><input type="checkbox" data-tarea="${esc(t.id)}" ${t.estado==='Hecha'?'checked':''} aria-label="Hecha: ${esc(t.titulo)}"><span class="sp ${t.estado==='Hecha'?'d':''}">${esc(t.titulo)} ${t.prioridad==='Alta'?'<span class="tag b">Alta</span>':''}<div class="mut">${[t.responsable,t.vence?fdate(t.vence):'',t.proyectoId?pryLabel(t.proyectoId):'',t.estado==='En curso'?'en curso':''].filter(Boolean).map(esc).join(' · ')}</div></span><button class="s" data-edit="tareas" data-id="${esc(t.id)}">Editar</button></div>`).join(''):vacio('Sin tareas. Crea la primera y asígnala a alguien del equipo.')}</section></div></main>`;
};

/* ---------- eventos ---------- */
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.mset){M[d.mset]=d.val;render();return}
  if(d.calm){M.calMes=mesAdd(M.calMes,+d.calm);render();return}
  if(d.etapa){const st=ETAPAS[+d.etapa];if(st)await patch('clientes',d.id,{estado:st}).catch(()=>{});return}
  if(d.qpdf){cotPDF(byId('cotizaciones',d.qpdf));return}
  if(d.cobrar){const q=byId('cuotas',d.cobrar);openForm('movimientos',null,{fecha:hoy(),tipo:'Ingreso',categoria:'Cobro a cliente',proyectoId:q.proyectoId,concepto:'Cobro: '+q.concepto,monto:cuotaSaldo(q),cuotaId:q.id});return}
  if(d.compcuota){const q=byId('cuotas',d.compcuota),c=cuotaCli(q),mv=S.movimientos.find(x=>x.cuotaId===q.id&&!compDe(x));openForm('comprobantes',null,{...PRE.comprobantes({libro:'Venta'}),proyectoId:q.proyectoId,razon:c.nombre||'',ruc:c.documento||'',tipo:/^\d{11}$/.test(c.documento||'')?'Factura':'Boleta',concepto:q.concepto,total:num(q.monto),movId:mv?mv.id:'',cuotaId:q.id});return}
  if(b.id==='planOk'){const p=pry(plan.proyectoId),falta=r2(num(p.presupuesto)-suma(S.cuotas.filter(q=>q.proyectoId===p.id),q=>q.monto)),P=plan.pct.split(/[,;\s]+/).map(num).filter(Boolean);let ac=0;
    b.disabled=true;const it=P.map((x,i)=>{const mo=i===P.length-1?r2(falta-ac):r2(falta*x/100);ac=r2(ac+mo);return {col:'cuotas',data:{proyectoId:p.id,concepto:'Cuota '+(i+1)+' de '+P.length+' ('+x+'%)',monto:mo,vence:isoAdd(plan.inicio||hoy(),i*num(plan.cada)),notas:''}}});
    try{await saveMany(it);plan.proyectoId='';render();toast('Plan de pagos creado')}catch(_){b.disabled=false}return}
});
document.addEventListener('change',async e=>{const t=e.target,d=t.dataset;
  if(d.plan){plan[d.plan]=t.value;render();return}
  if(d.tarea)await patch('tareas',d.tarea,{estado:t.checked?'Hecha':'Por hacer'}).catch(()=>{});
});
