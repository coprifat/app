/* COPRIFAT · Entregar puesto: cuando alguien se va, otra persona continúa su trabajo. Solo lo usa el dueño. */

/** Lo que está sin terminar a nombre de la persona. Lo terminado se queda a nombre de quien lo hizo. */
function relPend(w){
  const n=w.nombre,L=[],pon=(col,x,campo,t,s,si=true)=>L.push({col,id:x.id,campo,t,s,si});
  for(const x of S.tareas)if(x.responsable===n&&x.estado!=='Hecha')pon('tareas',x,'responsable','Tarea: '+x.titulo,x.vence?'para el '+fdate(x.vence):x.estado);
  for(const x of S.entregables)if((x.trabajadorId?x.trabajadorId===w.id:x.colaborador===n)&&!['Aprobado','Pagado'].includes(x.estado))
    pon('entregables',x,'colaborador','Entregable: '+(x.descripcion||''),x.estado==='En revisión'?'ya lo entregó: revísalo y págaselo a él o ella antes de pasarlo':pryLabel(x.proyectoId)+(x.plazo?' · plazo '+fdate(x.plazo):''),x.estado!=='En revisión');
  for(const x of S.observaciones)if(x.asignado===n&&x.estado==='Abierta')pon('observaciones',x,'asignado','Consulta: '+x.titulo,pryLabel(x.proyectoId));
  for(const x of S.planes)if(x.responsable===n&&x.estado==='Programado')pon('planes',x,'responsable','Plan semanal: '+x.actividad,pryLabel(x.proyectoId));
  for(const x of S.proyectos)if(x.responsable===n&&x.estado!=='Entregado')pon('proyectos',x,'responsable','Responsable de '+x.codigo+' '+(x.nombre||''),x.estado);
  return L;
}
const relEn=(p,w)=>(p.detalle||[]).some(d=>d.id===w.id);
/** Días o mes trabajados que todavía no están en ninguna planilla. */
function relSinPlanilla(w){
  if(w.tipo===TW[0]){if(!num(w.sueldo))return '';const m=hoy().slice(0,7);return S.planillas.some(p=>p.desde?.startsWith(m)&&relEn(p,w))?'':'El sueldo de '+mesNom(m)+' todavía no está en una planilla.'}
  if(!deObra(w))return '';
  const n=S.asistencias.filter(a=>num(a.detalle?.[w.id]?.h)&&!S.planillas.some(p=>p.proyectoId===a.proyectoId&&a.fecha>=p.desde&&a.fecha<=p.hasta&&relEn(p,w))).length;
  return n?`Tiene ${n} ${n===1?'día trabajado':'días trabajados'} sin planilla.`:'';
}
function relFalta(w){
  const F=[],E=S.entregables.filter(x=>x.trabajadorId?x.trabajadorId===w.id:x.colaborador===w.nombre);
  for(const x of E)if(!x.url)F.push(`Falta el archivo de «${x.descripcion||'entregable'}» (${x.estado}). Pide también el editable: DWG, RVT o Excel.`);
  const ap=E.filter(x=>x.estado==='Aprobado');if(ap.length)F.push(`Le debes ${sol(suma(ap,x=>x.precio))} por entregables aprobados.`);
  const pl=S.planillas.filter(p=>p.estado!=='Pagada'&&relEn(p,w));if(pl.length)F.push(`Está en ${pl.length===1?'una planilla':pl.length+' planillas'} sin pagar.`);
  const s=relSinPlanilla(w);if(s)F.push(s+' Calcúlala antes de marcar Cesado, porque después ya no aparece.');
  const au=AUT.filter(a=>a.quien===w.nombre);if(au.length)F.push(`Dejó ${au.length} ${au.length===1?'pedido':'pedidos'} esperando tu autorización en Mi trabajo.`);
  if(w.tipo!==TW[3])F.push('Su liquidación: vacaciones, gratificación y CTS que le correspondan. Confírmala con tu contador.');
  F.push('Lo que tenga solo en su computadora o WhatsApp, y herramientas, llaves o equipos de la empresa.');
  return F;
}
const relAcc=(w,L)=>L.filter(a=>a.activo==='Sí'&&(a.trabajadorId?a.trabajadorId===w.id:a.nombre===w.nombre));
async function abreRelevo(id){
  let A=[];
  if(!LOCAL){await load(true);if(parseFloat(srvVer)>=3)A=(await call({action:'accesos'})).filas}
  const w=byId('trabajadores',id);if(!w)return;
  const P=relPend(w),ac=relAcc(w,A),dup=S.trabajadores.filter(x=>x.nombre===w.nombre).length>1,sin=relSinPlanilla(w),
    R=[...activos().filter(x=>x.id!==id&&x.nombre!==w.nombre).map(x=>[x.id,x.nombre+' · '+(x.cargo||'')]),...(activos().some(x=>x.nombre==='Frank')||w.nombre==='Frank'?[]:[['yo','Frank, mientras busco reemplazo']])];
  $('dlgf').innerHTML=`<h2>Entregar puesto de ${esc(w.nombre)}</h2><p class="note">Nada se borra. Lo que ya terminó queda a su nombre.</p>
  ${dup?'<div class="alert b">Hay otra persona con el mismo nombre: revisa bien qué pendientes son de cada una.</div>':''}
  ${P.length?`<label for="rlQ" style="margin-top:14px">¿Quién continúa?</label><select id="rlQ"><option value="">Elige a la persona</option>${opt(R,'')}</select>
  <h3 style="margin:18px 0 6px">Pasa a la otra persona</h3>${P.map((x,i)=>`<label class="chk" style="font-weight:400"><input type="checkbox" data-rl="${i}"${x.si?' checked':''}><span class="sp">${esc(x.t)}<span class="mut" style="display:block">${esc(x.s||'')}</span></span></label>`).join('')}`:'<p>No tiene pendientes a su nombre.</p>'}
  <h3 style="margin:18px 0 6px">Antes de que se vaya</h3><ul style="margin:0;padding-inline-start:20px">${relFalta(w).map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
  <h3 style="margin:18px 0 6px">Su cuenta</h3><p style="margin:0">${LOCAL?'En la práctica no hay claves reales.':ac.length?'Se quitará su acceso a la app al confirmar.':'No tiene acceso activo a la app.'}</p>
  <label class="chk" style="font-weight:400"><input type="checkbox" id="rlC"${sin?'':' checked'}><span class="sp">Marcar como Cesado<span class="mut" style="display:block">${sin?'Lo dejé sin marcar porque falta su última planilla.':'Conserva sus datos y su historial.'}</span></span></label>
  <div class="row" style="margin-top:18px"><span class="sp"></span><button type="button" id="rlNo">Cancelar</button><button class="p" id="rlOk">Entregar puesto</button></div>`;
  dlgState={relevo:id};
  $('rlNo').onclick=()=>closeDlg();
  $('dlgf').onsubmit=async e=>{e.preventDefault();
    const b=$('rlOk'),X=P.filter((x,i)=>document.querySelector(`[data-rl="${i}"]`).checked),q=$('rlQ')?.value||'',r=q==='yo'?{id:'',nombre:'Frank'}:byId('trabajadores',q),ces=$('rlC').checked;
    if(X.length&&!r){toast('Elige quién continúa');$('rlQ').focus();return}
    if(!b.dataset.c){b.dataset.c=1;b.textContent='¿Seguro? Toca otra vez';return}
    b.disabled=true;b.textContent='Entregando…';let paso='quitar su acceso. No se cambió nada';
    try{
      // primero el acceso, para que nadie cambie algo mientras se entrega
      for(const a of ac)await call({action:'accesoestado',id:a.id,activo:'No'});
      paso='pasar los pendientes. Su acceso ya está quitado; inténtalo otra vez';
      if(!LOCAL){for(let i=0;i<50&&syncing;i++)await new Promise(f=>setTimeout(f,100));await load(true)}
      const L=[];
      for(const x of X){const o=byId(x.col,x.id);if(!o)continue;const d={...o,[x.campo]:r.nombre};
        if(x.col==='entregables')d.trabajadorId=r.id;
        if(['tareas','entregables'].includes(x.col))d.notas=[o.notas,`Lo empezó ${w.nombre}; continúa ${r.nombre} desde el ${fdate(hoy())}.`].filter(Boolean).join(' ');
        L.push({col:x.col,id:x.id,data:d})}
      const f=byId('trabajadores',id),dw={...f};if(ces)dw.estado='Cesado';if(LOCAL)dw.rolPrueba='';
      if(ces||LOCAL)L.push({col:'trabajadores',id,data:dw});
      if(L.length)await saveMany(L);
      acc=null;closeDlg();
      M.relevo={de:w.nombre,a:X.length?r.nombre:'',n:X.length,rid:X.length?r.id:'',ces,quito:ac.length,clave:!!(X.length&&r.id&&!LOCAL&&!relAcc(r,A).length)};location.hash='personal';render();scrollTo(0,0);
    }catch(x){toast('No se pudo '+paso);b.disabled=false;b.textContent='Intentar otra vez'}
  };
  if(!$('dlg').open)$('dlg').showModal();
}
/** Resumen que queda en Personal hasta que el dueño lo cierra. */
function relResumen(){const x=M.relevo;if(!x)return '';
  return `<section class="card" style="margin-bottom:16px;border-color:var(--gold)"><h3>Puesto entregado</h3><p>${x.n?`<b>${esc(x.a)}</b> continúa ${x.n===1?'1 pendiente':x.n+' pendientes'} de ${esc(x.de)}.`:`${esc(x.de)} no dejó pendientes por pasar.`} ${x.quito?'Su acceso quedó quitado.':''} ${x.ces?'Quedó como Cesado, con todo su historial.':'Sigue como Activo: márcalo Cesado cuando pagues su última planilla.'}</p>
  ${x.clave?`<p>${esc(x.a)} todavía no tiene clave propia. Si va a usar la app, créasela. No le des la clave anterior.</p>`:''}<div class="row">${x.clave?`<button class="p" data-relclave="${esc(x.rid)}">Crear su clave</button>`:''}<button id="relOk">Entendido</button></div></section>`}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.relevo){b.disabled=true;try{await abreRelevo(d.relevo)}catch(x){toast(errTxt(x))}b.disabled=false;return}
  if(b.id==='relOk'){M.relevo=null;render();return}
  if(d.relclave){const w=byId('trabajadores',d.relclave);M.relevo=null;accForm.trabajadorId=w.id;accForm.rol=cargoInfo(w.cargo).rol;accForm.ok=0;location.hash='accesos'}
});
