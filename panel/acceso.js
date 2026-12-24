/* COPRIFAT · Accesos por persona, «Mi trabajo» y vista de prueba por rol */
/*PERMISOS: este bloque es igual en Code.gs y en panel/acceso.js */
const ROLES = ['Gerencia', 'Administración', 'Contabilidad', 'Especialista', 'Obra', 'Trabajador'];
/** lee / escribe: apartados de cada rol. Gerencia puede todo. */
const PERMISOS = {
  'Administración': {
    lee: ['clientes','cotizaciones','proyectos','movimientos','entregables','pendientes','archivos','cuotas','tareas','comprobantes','ajustes','partidas','valorizaciones','materiales','kardex','proveedores','ordenes','partes','trabajadores','asistencias','planillas','planes','pedidos','adicionales','inspecciones','charlas','observaciones'],
    escribe: ['clientes','cotizaciones','proyectos','movimientos','entregables','pendientes','archivos','cuotas','tareas','comprobantes','materiales','kardex','proveedores','ordenes','trabajadores','asistencias','planillas','pedidos','adicionales','observaciones']},
  'Contabilidad': {
    lee: ['clientes','proyectos','movimientos','entregables','archivos','cuotas','tareas','comprobantes','ajustes','valorizaciones','proveedores','ordenes','trabajadores','asistencias','planillas'],
    escribe: ['movimientos','comprobantes','ajustes','planillas','proveedores','archivos','tareas']},
  'Especialista': {
    lee: ['proyectos','entregables','archivos','tareas','observaciones','partidas'],
    escribe: ['entregables','archivos','tareas','observaciones']},
  'Obra': {
    lee: ['proyectos','partidas','archivos','tareas','materiales','kardex','partes','trabajadores','asistencias','planes','pedidos','inspecciones','charlas','observaciones'],
    escribe: ['tareas','kardex','partes','asistencias','planes','pedidos','inspecciones','charlas','observaciones']},
  'Trabajador': {lee: ['proyectos','tareas','asistencias'], escribe: ['tareas']}
};
const DINERO_PRY = ['presupuesto','ggPct','utilPct','adelPct','garPct','clienteId'];
/** Datos que el rol nunca recibe. */
const OCULTO = {
  'Especialista': {proyectos: DINERO_PRY, partidas: ['pu']},
  'Obra': {proyectos: DINERO_PRY, partidas: ['pu'], materiales: ['precio'], trabajadores: ['dni','telefono','sueldo','jornal','pension','asigFam','cuenta','notas']},
  'Trabajador': {proyectos: DINERO_PRY.concat(['notas'])}
};
/** Si el rol solo puede cambiar algunos datos de un registro que ya existe. */
const SOLO = {'Especialista': {entregables: ['estado','url','notas'], tareas: ['estado','notas']}, 'Trabajador': {tareas: ['estado']}};
function ve_(u, col, r) {
  if (u.rol === 'Especialista' && col === 'entregables') return (!!u.trabajadorId && r.trabajadorId === u.trabajadorId) || r.colaborador === u.nombre;
  if ((u.rol === 'Especialista' || u.rol === 'Trabajador') && col === 'tareas') return r.responsable === u.nombre;
  if (u.rol === 'Trabajador' && col === 'asistencias') return !!(r.detalle && r.detalle[u.trabajadorId]);
  return true;
}
function filtra_(u, col, filas) {
  if (u.rol === 'Gerencia') return filas;
  const p = PERMISOS[u.rol];
  if (!p || p.lee.indexOf(col) < 0) return [];
  const oc = (OCULTO[u.rol] || {})[col] || [];
  return filas.filter(r => ve_(u, col, r)).map(r => {
    const o = Object.assign({}, r);
    oc.forEach(k => { delete o[k]; });
    if (u.rol === 'Trabajador' && col === 'asistencias') { const d = {}; d[u.trabajadorId] = r.detalle[u.trabajadorId]; o.detalle = d; }
    return o;
  });
}
/** Devuelve lo que realmente se guarda, o lanza un error si el rol no puede. */
function permitido_(u, col, viejo, data) {
  if (u.rol === 'Gerencia') return data;
  const p = PERMISOS[u.rol];
  if (!p || p.escribe.indexOf(col) < 0) throw 'permiso';
  if (viejo && !ve_(u, col, viejo)) throw 'permiso';
  const solo = (SOLO[u.rol] || {})[col];
  let d = Object.assign({}, viejo || {}, data);
  if (solo) { if (!viejo) throw 'permiso'; d = Object.assign({}, viejo); solo.forEach(k => { if (data[k] !== undefined) d[k] = data[k]; }); }
  ((OCULTO[u.rol] || {})[col] || []).forEach(k => { if (viejo && viejo[k] !== undefined) d[k] = viejo[k]; else delete d[k]; });
  const antes = viejo ? viejo.estado : '', cambia = d.estado !== antes;
  if (['pedidos','adicionales','entregables'].indexOf(col) >= 0) {
    if (cambia && (d.estado === 'Aprobado' || d.estado === 'Rechazado')) throw 'aprobacion';
    if (cambia && (d.estado === 'Pagado' || d.estado === 'En compra') && (antes !== 'Aprobado' || (u.rol !== 'Administración' && u.rol !== 'Contabilidad'))) throw 'aprobacion';
    if (['Aprobado','Pagado','En compra'].indexOf(antes) >= 0) d = Object.assign({}, viejo, {estado: d.estado, ordenId: d.ordenId || viejo.ordenId || ''});
  }
  if (!viejo) return d;
  if (col === 'proyectos' && String(d.presupuesto) !== String(viejo.presupuesto)) throw 'aprobacion';
  return d;
}
/*FIN PERMISOS*/

/** Pestañas de cada rol. Gerencia ve todas. */
const VISTAS={
 'Administración':['inicio','mitrabajo','aprende','clientes','cotizar','cobros','proyectos','tecnico','calendario','equipo','archivos','obra','campo','personal','planilla','finanzas','contabilidad','impuestos','reportes','expediente','normas','conexion'],
 'Contabilidad':['mitrabajo','cobros','finanzas','contabilidad','impuestos','planilla','reportes','archivos','calendario','normas','conexion'],
 'Especialista':['mitrabajo','tecnico','calendario','archivos','normas','conexion'],
 'Obra':['mitrabajo','campo','tecnico','calendario','archivos','conexion'],
 'Trabajador':['mitrabajo','conexion']};
/** El dueño, con la clave de la hoja Config. Puede haber otros gerentes con su propia clave. */
const esPrincipal=()=>!real&&(LOCAL||['config','gerencia'].includes(U.id));
const yo=()=>esPrincipal()?'Frank':U.nombre;
const veVista=v=>U.rol==='Gerencia'?v!=='empresa'||esPrincipal():(VISTAS[U.rol]||[]).includes(v);
const lee=c=>U.rol==='Gerencia'||PERMISOS[U.rol].lee.includes(c);
const escribe=c=>U.rol==='Gerencia'||PERMISOS[U.rol].escribe.includes(c);
const esJefe=()=>U.rol==='Gerencia';
const puedeBorrar=c=>esJefe()||['Administración','Contabilidad'].includes(U.rol)&&escribe(c)&&!['pedidos','adicionales','entregables','proyectos','planillas'].includes(c);
const puedeCrear=c=>escribe(c)&&!(SOLO[U.rol]||{})[c];
/** Quita los botones de lo que este rol no puede hacer (el servidor también lo impide). */
function ajustaBotones(){for(const b of document.querySelectorAll('#view [data-new]'))if(!puedeCrear(b.dataset.new))b.remove();
  for(const b of document.querySelectorAll('#view [data-edit]'))if(!escribe(b.dataset.edit)||(SOLO[U.rol]||{})[b.dataset.edit]){if(b.classList.contains('ev'))b.disabled=true;else b.remove()}
  for(const b of document.querySelectorAll('#view [data-go]'))if(!veVista(b.dataset.go)){if(b.classList.contains('ev'))b.disabled=true;else b.remove()}}

/** Franja que avisa si se está en práctica o mirando como otro rol. */
function avisoModo(){
  const f=(t,b)=>`<div style="background:var(--gold);color:#13213f"><div class="row" style="max-width:1240px;margin:auto;padding:8px 16px"><span style="flex:1 1 240px">${t}</span>${b}</div></div>`;
  if(real)return f(`Estás viendo la app como <b>${esc(U.nombre)}</b> (${esc(U.rol)}). Aquí no se guarda nada.`,'<button class="s" id="salirVer">Volver a Gerencia</button>');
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
const misNombres=()=>esPrincipal()?['Frank','Gerencia',(pairs(DAT.equipo)[0]||[''])[0]]:[U.nombre];
const mio=n=>misNombres().includes(n);
const MEJOR=[];   // [fn] que devuelve [{t,s,btn}] por aprobar
V.mitrabajo=()=>{
  const T=S.tareas.filter(t=>mio(t.responsable)&&t.estado!=='Hecha').sort((a,b)=>String(a.vence||'9').localeCompare(b.vence||'9')),
    E=S.entregables.filter(e=>(mio(e.colaborador)||U.trabajadorId&&e.trabajadorId===U.trabajadorId)&&!['Aprobado','Pagado'].includes(e.estado)),
    O=S.observaciones.filter(o=>mio(o.asignado)&&o.estado==='Abierta'),A=MEJOR.flatMap(f=>f());
  const m=hoy().slice(0,7),D=U.trabajadorId?S.asistencias.filter(a=>a.fecha.startsWith(m)&&a.detalle?.[U.trabajadorId]):[],hs=suma(D,a=>a.detalle[U.trabajadorId].h),ex=suma(D,a=>a.detalle[U.trabajadorId].e);
  const fl=(a,s,b='')=>`<div class="chk"><span class="sp">${a}<div class="mut">${s}</div></span>${b}</div>`;
  return band('Mi trabajo',esJefe()?'Lo que espera tu decisión y lo que tienes a tu cargo.':`${esc(U.nombre)}, esto es lo que tienes a tu cargo.`,`<div class="kpis">${A.length||esJefe()?kpi('Por aprobar',A.length,'g'):''}${kpi('Tareas',T.length)}${E.length||U.rol==='Especialista'?kpi('Entregables',E.length):''}${kpi('Consultas por responder',O.length)}</div>`)+
  `<main><div class="g2">${A.length||esJefe()?`<section class="card"><h3>Por aprobar o resolver</h3>${A.map(x=>fl(x.t,x.s,x.b)).join('')||vacio('Nada pendiente de tu aprobación.')}</section>`:''}
  <section class="card"><h3>Mis tareas</h3>${T.map(t=>`<div class="chk"><input type="checkbox" data-tarea="${esc(t.id)}" aria-label="Hecha: ${esc(t.titulo)}"><span class="sp">${esc(t.titulo)}<div class="mut" style="${days(t.vence)<0?'color:var(--bad)':''}">${[fdate(t.vence),t.proyectoId?pryLabel(t.proyectoId):'',t.notas].filter(Boolean).map(esc).join(' · ')}</div></span></div>`).join('')||vacio('Sin tareas pendientes.')}</section>
  ${E.length?`<section class="card"><h3>Mis entregables</h3>${E.map(e=>fl(`<b>${esc(e.descripcion)}</b> ${tagE(e.estado)}`,`${esc(pryLabel(e.proyectoId))}${e.plazo?' · plazo '+fdate(e.plazo):''}${e.url?` · <a href="${esc(/^https?:/.test(e.url)?e.url:'#')}" target="_blank" rel="noopener">archivo</a>`:''}`,e.estado!=='En revisión'?`<button class="s g" data-entregar="${esc(e.id)}">Entregar</button>`:'')).join('')}</section>`:''}
  ${O.length?`<section class="card"><h3>Consultas y observaciones</h3>${O.map(o=>fl(`<b>${esc(o.titulo)}</b>`,`${esc(pryLabel(o.proyectoId))} · ${esc(o.detalle||'')}`,`<button class="s g" data-edit="observaciones" data-id="${esc(o.id)}">Responder</button>`)).join('')}</section>`:''}
  ${U.trabajadorId&&lee('asistencias')?`<section class="card"><h3>Mi asistencia de ${mesNom(m)}</h3><p>${D.length} días · ${hs} horas${ex?' · '+ex+' horas extra':''}</p>${D.sort((a,b)=>b.fecha.localeCompare(a.fecha)).map(a=>`<div class="mut">${fdate(a.fecha)}: ${num(a.detalle[U.trabajadorId].h)} h${num(a.detalle[U.trabajadorId].e)?' + '+num(a.detalle[U.trabajadorId].e)+' extra':''}</div>`).join('')}</section>`:''}</div></main>`;
};

/* ---------- accesos ---------- */
const ROL_TXT={'Gerencia':'Ve y registra todo, aprueba y maneja los accesos del equipo. No puede crear ni quitar gerentes, ni cambiar los datos de la empresa o la carpeta de Drive.','Administración':'Clientes, cotizaciones, cobros, compras, personal y planilla. No aprueba ni cambia montos contratados.','Contabilidad':'Comprobantes, caja, impuestos y planilla.','Especialista':'Solo sus entregables, tareas, planos y consultas. No ve montos de proyectos ni de clientes.','Obra':'Asistencia, parte diario, pedidos, materiales, calidad y seguridad. No ve precios ni sueldos.','Trabajador':'Solo sus tareas y su asistencia.'};
let acc=null,his=null,nuevaClave=null;
const accForm={nombre:'',rol:'Obra',trabajadorId:''};
async function accLoad(){acc=[];try{acc=(await call({action:'accesos'})).filas}catch(e){acc=[];if(e?.error!=='practica')toast('No se pudo leer los accesos')}render()}
V.accesos=()=>{
  const old=srvVer&&parseFloat(srvVer)<3;if(!LOCAL&&!old&&acc===null&&!real)setTimeout(accLoad);
  const L=LOCAL?S.trabajadores.filter(w=>w.rolPrueba).map(w=>({nombre:w.nombre,rol:w.rolPrueba,activo:'Sí'})):acc||[];
  return band('Accesos','Cada persona entra con su propia clave y ve solo lo que necesita.')+`<main>${old?`<section class="card" style="margin-bottom:16px;border-color:var(--bad)"><h3>Falta pegar el Code 3.1</h3><p>Los accesos por persona necesitan el servidor 3.1. Ahora tienes el ${esc(srvVer)}. Mientras tanto no compartas tu clave: es la de Gerencia y lo ve todo.</p></section>`:''}
  ${nuevaClave?`<section class="card" style="margin-bottom:16px;border-color:var(--gold)"><h3>Clave de ${esc(nuevaClave.n)}</h3><p style="font-size:24px;font-weight:700;letter-spacing:1px">${esc(nuevaClave.c)}</p><p class="mut">Cópiala ahora: no se vuelve a mostrar. Entrégasela solo a esa persona, junto con el enlace del panel.</p><div class="row"><button class="p" id="accCopy">Copiar clave y enlace</button><button id="accOk">Ya la guardé</button></div></section>`:''}
  <div class="g2"><section class="card"><h3>Dar acceso a una persona</h3><div class="f"><div class="w"><label for="acT">Persona</label><select id="acT" data-acc="trabajadorId">${opt([['','Elige del personal'],...S.trabajadores.filter(w=>w.estado!=='Cesado').map(w=>[w.id,w.nombre+' · '+(w.cargo||'')])],accForm.trabajadorId)}</select></div>
  <div class="w"><label for="acR">Rol</label><select id="acR" data-acc="rol">${opt(ROLES.slice(LOCAL||esPrincipal()&&parseFloat(srvVer)>=3.1?0:1),accForm.rol)}</select></div></div><p class="mut">${ROL_TXT[accForm.rol]}</p><button class="p" id="accNew"${LOCAL||old||!accForm.trabajadorId?' disabled':''}>Crear clave</button>${!LOCAL&&!old&&parseFloat(srvVer)<3.1?'<p class="note">Para agregar otro gerente pega el Code 3.1.</p>':''}${LOCAL?'<p class="note">En la práctica no se crean claves reales. Usa «Ver como» para conocer cada rol.</p>':''}</section>
  <section class="card"><h3>Ver como otro rol</h3><p class="mut" style="margin-top:0">Mira la app como la ve otra persona. Es solo para mirar: no se guarda nada.</p>${ROLES.slice(1).map(r=>{const ws=S.trabajadores.filter(w=>w.rolPrueba===r||L.some(a=>a.trabajadorId===w.id&&a.rol===r));return `<div class="chk"><span class="sp"><b>${r}</b><div class="mut">${ROL_TXT[r]}</div></span><button class="s" data-vercomo="${r}" data-tid="${esc(ws[0]?.id||'')}">Ver</button></div>`}).join('')}</section></div>
  <section class="card sec"><h3>Personas con acceso</h3>${L.length?L.map(a=>`<div class="chk"><span class="sp"><b>${esc(a.nombre)}</b> <span class="tag">${esc(a.rol)}</span> ${a.activo==='Sí'?'':'<span class="tag b">Sin acceso</span>'}</span>${LOCAL||a.rol==='Gerencia'&&!esPrincipal()?'':`<button class="s ${a.activo==='Sí'?'x':''}" data-accest="${esc(a.id)}" data-val="${a.activo==='Sí'?'No':'Sí'}">${a.activo==='Sí'?'Quitar acceso':'Devolver acceso'}</button>`}</div>`).join(''):vacio('Solo tú tienes acceso, con tu clave principal.')}</section>
  ${LOCAL||old?'':`<section class="card sec"><div class="row"><h3 style="margin:0">Historial de cambios</h3><span class="sp"></span><button class="s" id="hisLoad">${his?'Actualizar':'Ver historial'}</button></div>${his?`<table class="stack"><thead><tr><th>Fecha</th><th>Quién</th><th>Qué hizo</th><th>Dónde</th></tr></thead><tbody>${his.map(h=>`<tr><td>${esc(new Date(h[0]).toLocaleString('es-PE'))}</td><td>${esc(h[1])}</td><td>${esc(h[3])}</td><td>${esc(h[4])}</td></tr>`).join('')}</tbody></table>`:''}</section>`}</main>`;
};
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.vercomo){verComo(d.vercomo,d.tid);return}
  if(b.id==='salirVer'){verComo(null);location.hash='accesos';return}
  if(d.entregar){const x=byId('entregables',d.entregar),u=prompt2(b,'Pega el enlace del archivo (opcional)');if(u===null)return;b.disabled=true;await patch('entregables',d.entregar,{estado:'En revisión',...(u?{url:u}:{})}).then(()=>toast('Entregado: «'+x.descripcion+'» pasó a revisión')).catch(()=>{});return}
  if(b.id==='accNew'){const w=byId('trabajadores',accForm.trabajadorId);b.disabled=true;try{const j=await call({action:'accesocrear',nombre:w.nombre,rol:accForm.rol,trabajadorId:w.id});nuevaClave={n:w.nombre,c:j.clave};accForm.trabajadorId='';await accLoad();scrollTo(0,0)}catch(e){toast(errTxt(e));b.disabled=false}return}
  if(b.id==='accCopy'){copy('Panel COPRIFAT: '+location.origin+location.pathname+'\nTu clave: '+nuevaClave.c);return}
  if(b.id==='accOk'){nuevaClave=null;render();return}
  if(d.accest){b.disabled=true;try{await call({action:'accesoestado',id:d.accest,activo:d.val});await accLoad()}catch(e){toast(errTxt(e))}return}
  if(b.id==='hisLoad'){b.disabled=true;try{his=(await call({action:'historial'})).filas}catch(_){toast('No se pudo leer el historial')}render()}
});
/** Primer toque: muestra una casilla junto al botón; segundo toque: devuelve lo escrito. */
function prompt2(b,ph){const i=b.previousElementSibling;if(i?.matches('input[data-p2]'))return i.value.trim();const n=document.createElement('input');n.dataset.p2=1;n.placeholder=ph;n.setAttribute('aria-label',ph);n.style.cssText='flex:1 1 160px;min-height:36px';b.before(n);b.textContent='Confirmar entrega';n.focus();return null}
document.addEventListener('change',e=>{const k=e.target.dataset.acc;if(k){accForm[k]=e.target.value;render()}});
