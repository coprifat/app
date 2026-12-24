/* COPRIFAT · Accesos por persona, «Mi trabajo» y vista de prueba por rol */
/*PERMISOS: este bloque es igual en Code.gs y en panel/acceso.js */
const ROLES = ['Dueño', 'Gerencia', 'Administración', 'Contabilidad', 'Especialista', 'Obra', 'Trabajador'];
/** lee / escribe: apartados de cada rol. El Dueño puede todo. */
const PERMISOS = {
  'Gerencia': {
    lee: ['clientes','proyectos','movimientos','entregables','pendientes','archivos','tareas','comprobantes','partidas','materiales','kardex','proveedores','ordenes','partes','trabajadores','asistencias','planillas','planes','pedidos','adicionales','inspecciones','charlas','observaciones','ajustes','valorizaciones'],
    escribe: ['clientes','proyectos','movimientos','entregables','pendientes','archivos','tareas','comprobantes','partidas','materiales','kardex','proveedores','ordenes','partes','trabajadores','asistencias','planillas','planes','pedidos','adicionales','inspecciones','charlas','observaciones']},
  'Administración': {
    lee: ['clientes','cotizaciones','proyectos','movimientos','entregables','pendientes','archivos','cuotas','tareas','comprobantes','ajustes','partidas','valorizaciones','materiales','kardex','proveedores','ordenes','partes','trabajadores','asistencias','planillas','planes','pedidos','adicionales','inspecciones','charlas','observaciones'],
    escribe: ['clientes','cotizaciones','proyectos','movimientos','entregables','pendientes','archivos','cuotas','tareas','comprobantes','materiales','kardex','proveedores','ordenes','trabajadores','asistencias','planillas','pedidos','adicionales','observaciones']},
  'Contabilidad': {
    lee: ['clientes','proyectos','movimientos','entregables','archivos','cuotas','tareas','comprobantes','ajustes','valorizaciones','proveedores','ordenes','trabajadores','asistencias','planillas'],
    escribe: ['movimientos','comprobantes','ajustes','planillas','proveedores','archivos','tareas']},
  'Especialista': {
    lee: ['proyectos','entregables','archivos','tareas','observaciones','partidas','ajustes'],
    escribe: ['entregables','archivos','tareas','observaciones']},
  'Obra': {
    lee: ['proyectos','partidas','archivos','tareas','materiales','kardex','partes','trabajadores','asistencias','planes','pedidos','inspecciones','charlas','observaciones','ajustes'],
    escribe: ['tareas','kardex','partes','asistencias','planes','pedidos','inspecciones','charlas','observaciones']},
  'Trabajador': {lee: ['proyectos','tareas','asistencias'], escribe: ['tareas']}
};
const DINERO_PRY = ['presupuesto','ggPct','utilPct','adelPct','garPct','clienteId'];
/** Movimientos y archivos que muestran la ganancia o el dinero del dueño. */
const RESERVA_MOV = ['Aporte del dueño','Préstamo recibido','Pago de préstamo','Retiro del dueño'];
const RESERVA_ARCH = ['Contratos','Cotizaciones','Comprobantes'];
const MOV_OBRA = ['Costo directo','Costo indirecto','Costo fijo','Costo variable'], MOV_PLA = ['Sueldos','Aportes de planilla','Beneficios sociales'];
/** Datos que el rol nunca recibe. */
const OCULTO = {
  'Gerencia': {proyectos: DINERO_PRY.filter(k => k !== 'clienteId'), clientes: ['montoEst'], valorizaciones: ['montos','total','cuotaId']},
  'Especialista': {proyectos: DINERO_PRY, partidas: ['pu']},
  'Obra': {proyectos: DINERO_PRY, partidas: ['pu'], materiales: ['precio'], trabajadores: ['dni','telefono','sueldo','jornal','pension','asigFam','cuenta','notas']},
  'Trabajador': {proyectos: DINERO_PRY.concat(['notas'])}
};
/** Si el rol solo puede cambiar algunos datos de un registro que ya existe. */
const SOLO = {'Especialista': {entregables: ['estado','url','notas'], tareas: ['estado','notas']}, 'Trabajador': {tareas: ['estado']}};
function ve_(u, col, r) {
  if (u.rol === 'Dueño') return true;
  if (col === 'archivos' && ['Administración','Contabilidad'].indexOf(u.rol) < 0 && RESERVA_ARCH.indexOf(r.categoria) >= 0) return false;
  if (col === 'movimientos' && u.rol === 'Administración' && RESERVA_MOV.indexOf(r.categoria) >= 0) return false;
  if (u.rol === 'Gerencia') {
    if (col === 'movimientos') return r.tipo === 'Egreso' && (MOV_OBRA.indexOf(r.categoria) >= 0 || (MOV_PLA.indexOf(r.categoria) >= 0 && !!r.proyectoId));
    if (col === 'comprobantes') return r.libro === 'Compra';
    if (col === 'planillas') return !!r.proyectoId;
    if (col === 'ajustes') return ['planilla','montos','listas'].indexOf(r.id) >= 0;
  }
  if ((u.rol === 'Especialista' || u.rol === 'Obra') && col === 'ajustes') return r.id === 'listas';
  if (u.rol === 'Especialista' && col === 'entregables') return (!!u.trabajadorId && r.trabajadorId === u.trabajadorId) || r.colaborador === u.nombre;
  if ((u.rol === 'Especialista' || u.rol === 'Trabajador') && col === 'tareas') return r.responsable === u.nombre;
  if (u.rol === 'Trabajador' && col === 'asistencias') return !!(r.detalle && r.detalle[u.trabajadorId]);
  return true;
}
/** Campos que este rol no recibe de este registro. */
function oculta_(u, col, r) {
  const l = ((OCULTO[u.rol] || {})[col] || []).slice();
  if (u.rol === 'Gerencia') {
    if (col === 'trabajadores' && r.tipo === 'Sueldo mensual') l.push('sueldo');
    if ((col === 'clientes' || col === 'proyectos') && /S\/|estimado/i.test(String(r.notas || ''))) l.push('notas');
  }
  return l;
}
function filtra_(u, col, filas) {
  if (u.rol === 'Dueño') return filas;
  const p = PERMISOS[u.rol];
  if (!p || p.lee.indexOf(col) < 0) return [];
  return filas.filter(r => ve_(u, col, r)).map(r => {
    const o = Object.assign({}, r);
    oculta_(u, col, r).forEach(k => { delete o[k]; });
    if (u.rol === 'Trabajador' && col === 'asistencias') { const d = {}; d[u.trabajadorId] = r.detalle[u.trabajadorId]; o.detalle = d; }
    return o;
  });
}
/** Devuelve lo que realmente se guarda, o lanza un error si el rol no puede. */
function permitido_(u, col, viejo, data) {
  if (u.rol === 'Dueño') return data;
  const p = PERMISOS[u.rol];
  if (!p || p.escribe.indexOf(col) < 0) throw 'permiso';
  if (viejo && !ve_(u, col, viejo)) throw 'permiso';
  const solo = (SOLO[u.rol] || {})[col];
  let d = Object.assign({}, viejo || {}, data);
  if (solo) { if (!viejo) throw 'permiso'; d = Object.assign({}, viejo); solo.forEach(k => { if (data[k] !== undefined) d[k] = data[k]; }); }
  oculta_(u, col, viejo || {}).forEach(k => { if (viejo && viejo[k] !== undefined) d[k] = viejo[k]; else delete d[k]; });
  if (u.rol === 'Gerencia' && col === 'trabajadores' && viejo && viejo.tipo === 'Sueldo mensual') d.tipo = viejo.tipo;   // cambiar el tipo destaparía el sueldo
  if (!ve_(u, col, d)) throw 'permiso';
  const antes = viejo ? viejo.estado : '', cambia = d.estado !== antes;
  if (['pedidos','adicionales','entregables'].indexOf(col) >= 0) {
    if (cambia && (d.estado === 'Aprobado' || d.estado === 'Rechazado') && (u.rol !== 'Gerencia' || col === 'adicionales')) throw 'aprobacion';
    if (cambia && (d.estado === 'Pagado' || d.estado === 'En compra') && (antes !== 'Aprobado' || ['Gerencia','Administración','Contabilidad'].indexOf(u.rol) < 0)) throw 'aprobacion';
    if (['Aprobado','Pagado','En compra'].indexOf(antes) >= 0) d = Object.assign({}, viejo, {estado: d.estado, ordenId: d.ordenId || viejo.ordenId || ''});
  }
  if (!viejo) return d;
  if (col === 'proyectos' && String(d.presupuesto) !== String(viejo.presupuesto)) throw 'aprobacion';
  return d;
}
/*FIN PERMISOS*/

/** Pestañas de cada rol. El Dueño ve todas; solo él ve Reportes y Seguridad. */
const VISTAS={
 'Gerencia':['mitrabajo','clientes','proyectos','tecnico','calendario','equipo','archivos','obra','campo','personal','planilla','accesos','finanzas','normas','conexion'],
 'Administración':['inicio','mitrabajo','aprende','clientes','cotizar','cobros','proyectos','tecnico','calendario','equipo','archivos','obra','campo','personal','planilla','finanzas','contabilidad','normas','conexion'],
 'Contabilidad':['mitrabajo','cobros','finanzas','contabilidad','impuestos','planilla','archivos','calendario','normas','conexion'],
 'Especialista':['mitrabajo','tecnico','calendario','archivos','normas','conexion'],
 'Obra':['mitrabajo','campo','tecnico','calendario','archivos','conexion'],
 'Trabajador':['mitrabajo','conexion']};
const esDueno=()=>U.rol==='Dueño';
const esJefe=()=>esDueno()||U.rol==='Gerencia';
const yo=()=>esDueno()?'Frank':U.nombre;
const veVista=v=>esDueno()||(VISTAS[U.rol]||[]).includes(v);
const lee=c=>esDueno()||PERMISOS[U.rol].lee.includes(c);
const escribe=c=>esDueno()||PERMISOS[U.rol].escribe.includes(c);
const NO_BORRA={'Gerencia':['movimientos','comprobantes','planillas'],'Administración':['movimientos','pedidos','adicionales','entregables','proyectos','planillas'],'Contabilidad':['ajustes','movimientos','pedidos','adicionales','entregables','proyectos','planillas']};
const puedeBorrar=c=>esDueno()||!!NO_BORRA[U.rol]&&escribe(c)&&!NO_BORRA[U.rol].includes(c);
const movNuevo=()=>U.rol==='Gerencia'?{fecha:hoy(),tipo:'Egreso',categoria:'Costo directo'}:{fecha:hoy(),tipo:'Ingreso',categoria:'Cobro a cliente'};
const puedeCrear=c=>escribe(c)&&!(SOLO[U.rol]||{})[c];
/** Quita los botones de lo que este rol no puede hacer (el servidor también lo impide). */
function ajustaBotones(){
  if(!escribe('ajustes'))$('plaCfg')?.remove();if(!puedeCrear('entregables'))document.querySelectorAll('#view [data-newent]').forEach(b=>b.remove());
  if(!veVista('cotizar'))document.querySelectorAll('#view [data-cot]').forEach(b=>b.remove());if(!puedeBorrar('planillas'))document.querySelectorAll('#view [data-pladel]').forEach(b=>b.remove());for(const b of document.querySelectorAll('#view [data-new]'))if(!puedeCrear(b.dataset.new))b.remove();
  for(const b of document.querySelectorAll('#view [data-edit]'))if(!escribe(b.dataset.edit)||(SOLO[U.rol]||{})[b.dataset.edit]){if(b.classList.contains('ev'))b.disabled=true;else b.remove()}
  for(const b of document.querySelectorAll('#view [data-go]'))if(!veVista(b.dataset.go)){if(b.classList.contains('ev'))b.disabled=true;else b.remove()}}

/** Franja que avisa si se está en práctica o mirando como otro rol. */
function avisoModo(){
  const f=(t,b)=>`<div style="background:var(--gold);color:#13213f"><div class="row" style="max-width:1240px;margin:auto;padding:8px 16px"><span style="flex:1 1 240px">${t}</span>${b}</div></div>`;
  if(real)return f(`Estás viendo la app como <b>${esc(U.nombre)}</b> (${esc(U.rol)}). Aquí no se guarda nada.`,'<button class="s" id="salirVer">Volver a mi vista</button>');
  if(PRAC)return f('<b>Modo práctica.</b> Todo es inventado y queda solo en este dispositivo.',(view==='aprende'?'':'<button class="s" data-go="aprende">Ver el recorrido</button>')+'<button class="s" data-practica="no">Volver a mi empresa</button>');
  return '';
}

/* ver como otro rol: solo lectura, con los mismos filtros del servidor */
let real=null;
function verComo(rol,tid){
  if(real){Object.assign(S,real.S);U=real.U;real=null}
  if(rol){const w=byId('trabajadores',tid);real={S:Object.fromEntries(COLS.map(c=>[c,S[c]])),U};
    U={id:'prueba',rol,nombre:w?w.nombre:rol,trabajadorId:w?w.id:''};for(const c of COLS)S[c]=filtra_(U,c,real.S[c])}
  view=veVista(view)?view:'mitrabajo';if(location.hash.slice(1)!==view)location.hash=view;render();scrollTo(0,0);
}

/* ---------- mi trabajo ---------- */
const misNombres=()=>esDueno()?['Frank','Gerencia',(pairs(DAT.equipo)[0]||[''])[0]]:[U.nombre];
const mio=n=>misNombres().includes(n);
const MEJOR=[];   // [fn] que devuelve [{t,s,btn}] por aprobar
V.mitrabajo=()=>{
  const T=S.tareas.filter(t=>mio(t.responsable)&&t.estado!=='Hecha').sort((a,b)=>String(a.vence||'9').localeCompare(b.vence||'9')),
    E=S.entregables.filter(e=>(mio(e.colaborador)||U.trabajadorId&&e.trabajadorId===U.trabajadorId)&&!['Aprobado','Pagado'].includes(e.estado)),
    O=S.observaciones.filter(o=>mio(o.asignado)&&o.estado==='Abierta'),A=MEJOR.flatMap(f=>f());
  const m=hoy().slice(0,7),D=U.trabajadorId?S.asistencias.filter(a=>a.fecha.startsWith(m)&&a.detalle?.[U.trabajadorId]):[],hs=suma(D,a=>a.detalle[U.trabajadorId].h),ex=suma(D,a=>a.detalle[U.trabajadorId].e);
  const fl=(a,s,b='')=>`<div class="chk"><span class="sp">${a}<div class="mut">${s}</div></span>${b}</div>`;
  const AL=U.rol==='Gerencia'?alerts():[],PE=esDueno()?[]:AUT;
  return band('Mi trabajo',esJefe()?'Lo que espera tu decisión y lo que tienes a tu cargo.':`${esc(U.nombre)}, esto es lo que tienes a tu cargo.`,`<div class="kpis">${A.length||esJefe()?kpi('Por aprobar',A.length,'g'):''}${kpi('Tareas',T.length)}${E.length||U.rol==='Especialista'?kpi('Entregables',E.length):''}${kpi('Consultas por responder',O.length)}</div>`)+
  `<main><div class="g2">${A.length||esJefe()?`<section class="card"><h3>Por aprobar o resolver</h3>${A.map(x=>fl(x.t,x.s,x.b)).join('')||vacio('Nada pendiente de tu aprobación.')}</section>`:''}
  <section class="card"><h3>Mis tareas</h3>${T.map(t=>`<div class="chk"><input type="checkbox" data-tarea="${esc(t.id)}" aria-label="Hecha: ${esc(t.titulo)}"><span class="sp">${esc(t.titulo)}<div class="mut" style="${days(t.vence)<0?'color:var(--bad)':''}">${[fdate(t.vence),t.proyectoId?pryLabel(t.proyectoId):'',t.notas].filter(Boolean).map(esc).join(' · ')}</div></span></div>`).join('')||vacio('Sin tareas pendientes.')}</section>
  ${AL.length?`<section class="card"><h3>Alertas</h3>${AL.map(([c,x])=>`<div class="alert ${c}">${x}</div>`).join('')}</section>`:''}
  ${PE.length?`<section class="card"><h3>Lo que pediste autorizar</h3>${PE.slice(0,8).map(x=>fl(esc(x.resumen),new Date(x.fecha).toLocaleString('es-PE'),tagE(x.estado))).join('')}</section>`:''}
  ${E.length?`<section class="card"><h3>Mis entregables</h3>${E.map(e=>fl(`<b>${esc(e.descripcion)}</b> ${tagE(e.estado)}`,`${esc(pryLabel(e.proyectoId))}${e.plazo?' · plazo '+fdate(e.plazo):''}${e.url?` · <a href="${esc(/^https?:/.test(e.url)?e.url:'#')}" target="_blank" rel="noopener">archivo</a>`:''}`,e.estado!=='En revisión'?`<button class="s g" data-entregar="${esc(e.id)}">Entregar</button>`:'')).join('')}</section>`:''}
  ${O.length?`<section class="card"><h3>Consultas y observaciones</h3>${O.map(o=>fl(`<b>${esc(o.titulo)}</b>`,`${esc(pryLabel(o.proyectoId))} · ${esc(o.detalle||'')}`,`<button class="s g" data-edit="observaciones" data-id="${esc(o.id)}">Responder</button>`)).join('')}</section>`:''}
  ${U.trabajadorId&&lee('asistencias')?`<section class="card"><h3>Mi asistencia de ${mesNom(m)}</h3><p>${D.length} días · ${hs} horas${ex?' · '+ex+' horas extra':''}</p>${D.sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(a=>`<div class="mut">${fdate(a.fecha)}: ${num(a.detalle[U.trabajadorId].h)} h${num(a.detalle[U.trabajadorId].e)?' + '+num(a.detalle[U.trabajadorId].e)+' extra':''}</div>`).join('')}</section>`:''}</div></main>`;
};

/* ---------- accesos ---------- */
const ROL_TXT={'Dueño':'Tú. Ves y decides todo.','Gerencia':'Dirige la obra y al equipo: costos, gastos, avance, pedidos y planilla de obra. No ve ganancias, precios al cliente, cobros ni la caja. Lo que pase del tope espera tu autorización.','Administración':'Clientes, cotizaciones, cobros, compras, personal y planilla. No aprueba ni ve reportes de ganancia, aunque podría estimarla porque cobra y paga. Dáselo solo a alguien de confianza.','Contabilidad':'Comprobantes, libros, impuestos y planilla. Ve los resultados de la empresa, porque los necesita para declarar. Dáselo solo a tu contador.','Especialista':'Solo sus entregables, tareas, planos y consultas. No ve montos de proyectos ni de clientes.','Obra':'Asistencia, parte diario, pedidos, materiales, calidad y seguridad. No ve precios ni sueldos.','Trabajador':'Solo sus tareas y su asistencia.'};
let acc=null,his=null,nuevaClave=null;
const accForm={nombre:'',rol:'Obra',trabajadorId:''};
async function accLoad(){acc=[];try{acc=(await call({action:'accesos'})).filas}catch(e){acc=[];if(e?.error!=='practica')toast('No se pudo leer los accesos')}render()}
/** De menos a más: sirve para avisar cuando un rol ve más de lo que pide el cargo. */
const NIVEL={'Trabajador':0,'Obra':1,'Especialista':1,'Gerencia':2,'Contabilidad':3,'Administración':3};
function accConsejo(){
  const w=byId('trabajadores',accForm.trabajadorId);if(!w)return '';
  const i=cargoInfo(w.cargo),r=accForm.rol,mas=NIVEL[r]>NIVEL[i.rol],pide=NIVEL[r]>=2;
  return `<div class="${mas||accForm.ok?'alert b':'alert'}">${r===i.rol?`Es lo que recomiendo para «${esc(w.cargo||'sin cargo')}».`:`Para «${esc(w.cargo||'sin cargo')}» recomiendo el rol <b>${i.rol}</b>. ${esc(i.txt)}`}${mas?` Con <b>${r}</b> vería o haría más de lo que necesita.`:''}${pide&&r===i.rol?' '+esc(i.txt):''}${!i.imp&&i.rol==='Trabajador'&&r===i.rol?' '+esc(i.txt):''}</div>`;
}
V.accesos=()=>{
  const old=srvVer&&parseFloat(srvVer)<3.2;if(!LOCAL&&!old&&acc===null&&!real)setTimeout(accLoad);
  const L=LOCAL?S.trabajadores.filter(w=>w.rolPrueba).map(w=>({nombre:w.nombre,rol:w.rolPrueba,activo:'Sí'})):acc||[];
  return band('Accesos','Cada persona entra con su propia clave y ve solo lo que necesita.')+`<main>${old?`<section class="card" style="margin-bottom:16px;border-color:var(--bad)"><h3>Falta pegar el Code 3.2</h3><p>Los accesos por persona necesitan el servidor 3.2. Ahora tienes el ${esc(srvVer)}. Mientras tanto no compartas tu clave: es la de Gerencia y lo ve todo.</p></section>`:''}
  ${nuevaClave?`<section class="card" style="margin-bottom:16px;border-color:var(--gold)"><h3>Clave de ${esc(nuevaClave.n)}</h3><p style="font-size:24px;font-weight:700;letter-spacing:1px">${esc(nuevaClave.c)}</p><p class="mut">Cópiala ahora: no se vuelve a mostrar. Entrégasela solo a esa persona, junto con el enlace del panel.</p><div class="row"><button class="p" id="accCopy">Copiar clave y enlace</button><button id="accOk">Ya la guardé</button></div></section>`:''}
  <div class="g2"><section class="card"><h3>Dar acceso a una persona</h3><div class="f"><div class="w"><label for="acT">Persona</label><select id="acT" data-acc="trabajadorId">${opt([['','Elige del personal'],...S.trabajadores.filter(w=>w.estado!=='Cesado').map(w=>[w.id,w.nombre+' · '+(w.cargo||'')])],accForm.trabajadorId)}</select></div>
  <div class="w"><label for="acR">Rol</label><select id="acR" data-acc="rol">${opt(esDueno()?ROLES.slice(LOCAL||parseFloat(srvVer)>=3.2?1:2):ROLES.slice(4),accForm.rol)}</select></div></div><p class="mut">${ROL_TXT[accForm.rol]}</p>${accConsejo()}<button class="p" id="accNew"${LOCAL||old||!accForm.trabajadorId?' disabled':''}>${accForm.ok?'Entiendo, crear clave':'Crear clave'}</button>${!LOCAL&&!old&&parseFloat(srvVer)<3.2?'<p class="note">Para agregar otro gerente pega el Code 3.2.</p>':''}${LOCAL?'<p class="note">En la práctica no se crean claves reales. Usa «Ver como» para conocer cada rol.</p>':''}</section>
  ${!esDueno()?'':`<section class="card"><h3>Ver como otro rol</h3><p class="mut" style="margin-top:0">Mira la app como la ve otra persona. Es solo para mirar: no se guarda nada.</p>${ROLES.slice(1).map(r=>{const ws=S.trabajadores.filter(w=>w.rolPrueba===r||L.some(a=>a.trabajadorId===w.id&&a.rol===r));return `<div class="chk"><span class="sp"><b>${r}</b><div class="mut">${ROL_TXT[r]}</div></span><button class="s" data-vercomo="${r}" data-tid="${esc(ws[0]?.id||'')}">Ver</button></div>`}).join('')}</section>`}</div>
  <section class="card sec"><h3>Personas con acceso</h3>${L.length?L.map(a=>`<div class="chk"><span class="sp"><b>${esc(a.nombre)}</b> <span class="tag">${esc(a.rol)}</span> ${a.activo==='Sí'?'':'<span class="tag b">Sin acceso</span>'}</span>${LOCAL||!esDueno()&&!ROLES.slice(4).includes(a.rol)?'':`<button class="s ${a.activo==='Sí'?'x':''}" data-accest="${esc(a.id)}" data-val="${a.activo==='Sí'?'No':'Sí'}">${a.activo==='Sí'?'Quitar acceso':'Devolver acceso'}</button>`}</div>`).join(''):vacio('Solo tú tienes acceso, con tu clave principal.')}</section>
  ${LOCAL||old||!esDueno()?'':`<section class="card sec"><div class="row"><h3 style="margin:0">Historial de cambios</h3><span class="sp"></span><button class="s" id="hisLoad">${his?'Actualizar':'Ver historial'}</button></div>${his?`<table class="stack"><thead><tr><th>Fecha</th><th>Quién</th><th>Qué hizo</th><th>Dónde</th><th>Antes</th><th>Después</th></tr></thead><tbody>${his.map(h=>`<tr><td>${esc(new Date(h[0]).toLocaleString('es-PE'))}</td><td>${esc(h[1])}</td><td>${esc(h[3])}</td><td>${esc(h[4])}</td><td class="mut" style="overflow-wrap:anywhere">${esc(String(h[6]||'').slice(0,300))}</td><td style="overflow-wrap:anywhere">${esc(String(h[7]||'').slice(0,300))}</td></tr>`).join('')}</tbody></table>`:''}</section>`}</main>`;
};
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.vercomo){verComo(d.vercomo,d.tid);return}
  if(b.id==='salirVer'){verComo(null);location.hash='accesos';return}
  if(d.entregar){const x=byId('entregables',d.entregar),u=prompt2(b,'Pega el enlace del archivo (opcional)');if(u===null)return;b.disabled=true;await patch('entregables',d.entregar,{estado:'En revisión',...(u?{url:u}:{})}).then(()=>toast('Entregado: «'+x.descripcion+'» pasó a revisión')).catch(()=>{});return}
  if(b.id==='accNew'){const w=byId('trabajadores',accForm.trabajadorId);if((NIVEL[accForm.rol]>=2||NIVEL[accForm.rol]>NIVEL[cargoInfo(w.cargo).rol])&&!accForm.ok){accForm.ok=1;render();return}accForm.ok=0;b.disabled=true;try{const j=await call({action:'accesocrear',nombre:w.nombre,rol:accForm.rol,trabajadorId:w.id});nuevaClave={n:w.nombre,c:j.clave};accForm.trabajadorId='';await accLoad();scrollTo(0,0)}catch(e){if(e?.error){toast(errTxt(e));b.disabled=false}else{await accLoad();toast('Se cortó el internet. Antes de repetir, mira en la lista si su acceso ya aparece')}}return}
  if(b.id==='accCopy'){copy('Panel COPRIFAT: '+location.origin+location.pathname+'\nTu clave: '+nuevaClave.c);return}
  if(b.id==='accOk'){nuevaClave=null;render();return}
  if(d.accest){b.disabled=true;try{await call({action:'accesoestado',id:d.accest,activo:d.val});await accLoad()}catch(e){toast(errTxt(e))}return}
  if(b.id==='hisLoad'){b.disabled=true;try{his=(await call({action:'historial'})).filas}catch(_){toast('No se pudo leer el historial')}render()}
  if(d.aut){b.disabled=true;try{await call({action:'autorizar',id:d.aut,si:!!d.si});AUT=AUT.filter(x=>x.id!==d.aut);toast(d.si?'Autorizado y guardado':'Rechazado');render();load(true)}catch(e){toast(errTxt(e));b.disabled=false}}
});
/** Primer toque: muestra una casilla junto al botón; segundo toque: devuelve lo escrito. */
function prompt2(b,ph){const i=b.previousElementSibling;if(i?.matches('input[data-p2]'))return i.value.trim();const n=document.createElement('input');n.dataset.p2=1;n.placeholder=ph;n.setAttribute('aria-label',ph);n.style.cssText='flex:1 1 160px;min-height:36px';b.before(n);b.textContent='Confirmar entrega';n.focus();return null}
document.addEventListener('change',e=>{const k=e.target.dataset.acc;if(k){accForm[k]=e.target.value;accForm.ok=0;if(k==='trabajadorId'){const w=byId('trabajadores',e.target.value),r=w&&cargoInfo(w.cargo).rol;if(r)accForm.rol=esDueno()||ROLES.slice(4).includes(r)?r:'Trabajador'}render()}});

/* ---------- vistas sin ganancias, para quien no es el dueño ---------- */
function inicioEquipo(){
  const P=S.proyectos.filter(p=>!['Entregado','Pausado'].includes(p.estado)),al=alerts();
  return band('Inicio',`Hoy ${fdate(hoy())}. Lo que está en marcha y lo que falta.`)+`<main><div class="g2"><section class="card"><h3>Proyectos en marcha</h3>${P.map(p=>`<div style="margin:12px 0"><div class="row"><b>${esc(p.codigo)}</b> ${esc(p.nombre)}<span class="sp"></span><span class="mut">${avance(p)}%</span></div><div class="bar"><i style="width:${avance(p)}%"></i></div></div>`).join('')||vacio('Sin proyectos activos.')}</section>
  <section class="card"><h3>Alertas</h3>${al.map(([c,x])=>`<div class="alert ${c}">${x}</div>`).join('')||vacio('Todo al día.')}</section></div></main>`;
}
function cajaEquipo(){
  const L=S.movimientos.slice().sort((a,b)=>String(b.fecha).localeCompare(a.fecha));
  return band('Caja','Pagos y cobros registrados. El saldo y los resultados los ve solo el dueño.')+`<main>${srvNota()}<p class="note">Los pagos desde ${sol0(SEG.tope)}, o cuando pases ${sol0(SEG.semana)} en 7 días, esperan la autorización del dueño. Corregir un movimiento ya guardado también.</p><section class="card"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Movimientos</h3><span class="sp"></span><button class="p" data-new="movimientos">Nuevo movimiento</button></div>${L.length?`<table class="stack"><thead><tr><th>Fecha</th><th>Concepto</th><th>Proyecto</th><th>Categoría</th><th class="r">Monto</th><th></th></tr></thead><tbody>${L.map(x=>`<tr><td>${fdate(x.fecha)}</td><td>${esc(x.concepto)}</td><td>${esc(pryLabel(x.proyectoId))}</td><td>${esc(x.categoria)}</td><td class="r"><b>${x.tipo==='Ingreso'?'+':'−'} ${sol(x.monto)}</b></td><td class="r"><button class="s" data-edit="movimientos" data-id="${esc(x.id)}">Editar</button></td></tr>`).join('')}</tbody></table>`:vacio('Sin movimientos.')}</section></main>`;
}

/* ---------- seguridad (solo el dueño) ---------- */
let pap=null,claveN='';
const nuevaClaveSegura=()=>{const A='ABCDEFGHJKMNPQRSTUVWXYZ23456789',r=crypto.getRandomValues(new Uint32Array(14)),c=[...r].map(x=>A[x%A.length]).join('');return /\d/.test(c)&&/[A-Z]/.test(c)?c:nuevaClaveSegura()};
V.seguridad=()=>{
  const old=!LOCAL&&parseFloat(srvVer||0)<3.2,no=LOCAL||old?' disabled':'';
  return band('Seguridad','Tus protecciones como dueño. Nadie más ve esta página.')+`<main>${old?`<section class="card" style="margin-bottom:16px;border-color:var(--bad)"><h3>Falta pegar el Code 3.2</h3><p>Estas protecciones funcionan en tu servidor. Ahora tienes el ${esc(srvVer||'anterior')}: todavía no están activas.</p></section>`:''}${LOCAL?'<div class="alert">En la práctica solo puedes mirar esta página.</div>':''}
  <div class="g2"><section class="card"><h3>Topes y avisos</h3><p>Lo que pase de <b>${sol0(SEG.tope)}</b> por pago, o de <b>${sol0(SEG.semana)}</b> por persona en 7 días, espera tu autorización en Mi trabajo.</p><button data-go="ajustes">Cambiar los topes</button><div style="margin-top:14px"><label for="sgC">Correo para avisos</label><input id="sgC" type="email" value="${esc(SEG.correo||'')}" placeholder="Un correo que solo tú abras"><p class="note">Vacío: llegan al correo dueño de la hoja.</p></div><div class="row" style="margin-top:12px"><button class="p" id="sgOk"${no}>Guardar correo</button></div></section>
  <section class="card"><h3>Tu clave principal</h3><p class="mut" style="margin-top:0">${SEG.claveProtegida?'Está cifrada: no se ve en la hoja.':'Hoy se puede leer en la hoja Config. Al cambiarla queda cifrada y deja de verse.'}</p><label for="sgK">Clave nueva</label><input id="sgK" autocomplete="off" value="${esc(claveN)}" placeholder="12 caracteres o más, con letras y números"><div class="row" style="margin-top:12px"><button id="sgGen">Crear una segura</button><button class="p" id="sgKok"${no}>Cambiar mi clave</button></div><p class="note">Anótala antes en un lugar seguro. Tus otros dispositivos te la pedirán. Si la olvidas, se crea otra desde Apps Script con la función «restablecerClave».</p></section>
  <section class="card"><h3>Copia de seguridad</h3><p>${SEG.copia?'Última copia: <b>'+fdate(SEG.copia)+'</b>.':'Todavía no hay copias.'} Se hace una al día, la primera vez que alguien abre la app, y se guardan ${esc(SEG.copias||30)} días en tu Drive.</p>${SEG.copiaError?`<div class="alert b">La última copia falló: ${esc(SEG.copiaError)}</div>`:''}<button id="sgCop"${no}>Hacer una copia ahora</button></section>
  <section class="card"><h3>Lo que debes cuidar tú</h3><ul style="margin:0;padding-inline-start:20px"><li>La cuenta de Google dueña de la hoja debe ser solo tuya. Quien entra a ella puede saltarse todo lo demás.</li><li>Cambia la contraseña de esa cuenta, activa la verificación en dos pasos y cierra las sesiones que no reconozcas.</li><li>No compartas la hoja de cálculo. El equipo entra solo por la app.</li><li>Si el equipo usa hoy ese correo, crea otro para ellos.</li></ul></section></div>
  <section class="card sec"><div class="row"><h3 style="margin:0">Papelera</h3><span class="sp"></span><button class="s" id="papLoad"${no}>${pap?'Actualizar':'Ver papelera'}</button></div>${pap?pap.map(x=>`<div class="chk"><span class="sp"><b>${esc(x.nombre||x.apartado)}</b><div class="mut">${esc(x.apartado)} · lo eliminó ${esc(x.quien)} · ${esc(new Date(x.fecha).toLocaleString('es-PE'))}</div></span><button class="s g" data-pap="restaurar" data-id="${esc(x.id)}">Restaurar</button><button class="s x" data-pap="vaciar" data-id="${esc(x.id)}">Borrar para siempre</button></div>`).join('')||vacio('La papelera está vacía.'):'<p class="mut">Todo lo que alguien elimina llega aquí. Solo tú puedes restaurarlo o borrarlo para siempre.</p>'}</section>
  <p class="mut">El historial con el valor anterior y el nuevo está en <a href="#accesos">Personas › Accesos</a>.</p></main>`;
};
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='sgGen'){claveN=nuevaClaveSegura();render();return}
  const hz=async(f)=>{b.disabled=true;try{await f()}catch(x){toast(x?.error==='datos'?'Revisa los datos':errTxt(x));b.disabled=false}};
  if(b.id==='sgOk')return hz(async()=>{SEG=(await call({action:'seguridad',data:{correo:$('sgC').value.trim()}})).seguridad;render();toast('Guardado')});
  if(b.id==='sgCop')return hz(async()=>{SEG=(await call({action:'copiar'})).seguridad;render();toast(SEG.copiaError?'No se pudo hacer la copia':'Copia lista en tu Drive')});
  if(b.id==='sgKok'){const n=$('sgK').value.trim().toUpperCase();claveN=n;if(n.length<12||!/[A-ZÑ]/.test(n)||!/\d/.test(n)){toast(errTxt({error:'corta'}));return}if(!d.c){b.dataset.c=1;b.textContent='¿Ya la anotaste? Toca otra vez';return}
    return hz(async()=>{await call({action:'cambiarclave',nueva:n});API.clave=n;ls.set('cop_clave',n);claveN='';SEG.claveProtegida=true;render();toast('Clave cambiada. Este dispositivo ya usa la nueva')})}
  if(b.id==='papLoad')return hz(async()=>{pap=(await call({action:'papelera'})).filas;render()});
  if(d.pap){if(d.pap==='vaciar'&&!d.c){b.dataset.c=1;b.textContent='¿Seguro? No se recupera';return}return hz(async()=>{await call({action:d.pap,id:d.id});pap=pap.filter(x=>x.id!==d.id);toast(d.pap==='restaurar'?'Restaurado':'Borrado para siempre');render();load(true)})}
});
document.addEventListener('input',e=>{if(e.target.id==='sgK')claveN=e.target.value});
