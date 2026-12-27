/* COPRIFAT · Personal, asistencia y planilla. Tasas revisadas el 23/12/2026 (ver Normas). */
const TW=['Sueldo mensual','Construcción civil','Jornal, régimen común','Por entregable (honorarios)'];
/** Jornal básico, BUC % y movilidad diaria del convenio CAPECO-FTCCP. */
const CCIVIL={2026:{Operario:[89.30,32],Oficial:[69.75,30],'Peón':[62.80,30],mov:8.60},2027:{Operario:[93.30,32],Oficial:[72.85,30],'Peón':[65.60,30],mov:9.50}};
const AFP={Habitat:1.47,Integra:1.55,Prima:1.60,Profuturo:1.69},PRIMA=1.37;
const plaPar=()=>({reg:'Pequeña empresa',sctr:1.5,...ajuste('planilla')});
const activos=()=>S.trabajadores.filter(w=>w.estado!=='Cesado');
const deObra=w=>w.tipo===TW[1]||w.tipo===TW[2];
SCH.trabajadores={t:'persona',fem:1,note:'Registra aquí a todo el equipo. El cargo no da acceso a la app: eso se elige en Accesos.',f:()=>[['nombre','Nombre completo','text',1],['dni','DNI','text'],['telefono','Celular','tel'],['cargo','Cargo','list',1,lst('cargos')],
  ['area','Área','select',0,lst('areas')],['tipo','Cómo se le paga','select',0,TW],['categoria','Categoría (solo obra)','select',0,['Operario','Oficial','Peón']],
  ['sueldo','Sueldo mensual o jornal diario (S/)','number'],['pension','Pensión','select',0,['ONP','Habitat','Integra','Prima','Profuturo']],['asigFam','¿Recibe asignación familiar?','select',0,['No','Sí']],['proyectoId','Obra asignada','select',0,pryOpts()],
  ['ingreso','Fecha de ingreso','date'],['sctr','SCTR vigente hasta','date'],['examen','Examen médico vigente hasta','date'],['estado','Estado','select',0,['Activo','Cesado']],['notas','Notas','area']],
 pre:(d,prev,id)=>{if(d.dni&&!/^\d{8,12}$/.test(d.dni))throw ['dni','Revisa el DNI'];const ig=d.dni&&d.dni!==prev?.dni&&S.trabajadores.find(w=>w.id!==id&&w.dni===d.dni);if(ig)throw ['dni','Ese DNI ya está registrado: '+ig.nombre+(ig.estado==='Cesado'?' (cesado)':'')+'. Si es la misma persona, no la crees otra vez: edítala en la lista.'];if(d.tipo===TW[0]&&num(d.sueldo)&&num(d.sueldo)<rmvDe(hoy().slice(0,7)))throw ['sueldo','El sueldo mensual no puede ser menor que el mínimo, '+sol0(rmvDe(hoy().slice(0,7)))+'. Si todavía no lo decides, déjalo vacío.'];if(d.tipo===TW[2]&&!num(d.sueldo))throw ['sueldo','Escribe el jornal diario acordado']},
 aviso:(d,prev,id)=>{const ig=d.nombre!==prev?.nombre&&S.trabajadores.find(w=>w.id!==id&&llano(w.nombre)===llano(d.nombre));return ig?'Ya hay una persona llamada '+ig.nombre+'. Si es la misma, toca Cancelar y edítala en la lista.':''}};
/* ---------- personas repetidas ---------- */
const mismaP=(a,b)=>a.dni&&b.dni?a.dni===b.dni:llano(a.nombre)===llano(b.nombre);
/** Registros que ya usan a la persona por su id; borrarla los dejaría sin dueño. */
const usaP=w=>S.asistencias.some(a=>a.detalle?.[w.id])||S.planillas.some(p=>(p.detalle||[]).some(x=>x.id===w.id))||S.entregables.some(e=>e.trabajadorId===w.id);
const repetidas=()=>S.trabajadores.flatMap((w,i)=>{const o=S.trabajadores.slice(0,i).find(x=>mismaP(x,w));return o?[[o,w]]:[]});
const repeCard=()=>!(esJefe()&&puedeBorrar('trabajadores'))?'':repetidas().map(([o,w])=>`<div class="alert" style="margin-bottom:14px"><b>${esc(w.nombre)}</b> está registrada dos veces. <button class="s" data-repe="${esc(o.id)}" data-repb="${esc(w.id)}" style="margin-left:8px">Quitar la repetida</button></div>`).join('');
ALERTAS.push(()=>esJefe()&&puedeBorrar('trabajadores')?repetidas().map(([,w])=>['',`${esc(w.nombre)} está dos veces en Personal`]):[]);
document.addEventListener('click',async e=>{const b=e.target.closest('[data-repe]');if(!b||b.disabled)return;
  if(!b.dataset.c){b.dataset.c=1;b.textContent='¿Seguro? Toca otra vez';return}
  if(real){toast(errTxt({error:'prueba'}));return}
  b.disabled=true;const [o,w]=[b.dataset.repe,b.dataset.repb].map(x=>byId('trabajadores',x));if(!o||!w)return render();
  let A=[];if(!LOCAL)try{A=(await call({action:'accesos'})).filas}catch(_){toast('No pude revisar si tiene clave: no quité nada. Revisa tu internet');return render()}
  // sobra la que nadie usa; si ninguna se usa, la más nueva
  const libre=x=>!usaP(x)&&!A.some(a=>a.trabajadorId===x.id),q=libre(w)?w:libre(o)?o:null;
  if(!q){toast('Las dos ya tienen registros o clave: edita la que no uses y ponla como Cesado');return render()}
  await del('trabajadores',q.id);if(!byId('trabajadores',q.id))toast('Listo: quedó una sola')});
PRE.trabajadores=()=>({tipo:TW[1],area:'Obra',pension:'ONP',estado:'Activo',ingreso:hoy()});
ALERTAS.push(()=>activos().filter(w=>w.tipo!==TW[3]).flatMap(w=>[['sctr','SCTR'],['examen','Examen médico']].filter(([k])=>w[k]&&days(w[k])<=15).map(([k,n])=>[days(w[k])<0?'b':'',`${n} de ${esc(w.nombre)} ${days(w[k])<0?'venció':'vence'} el ${fdate(w[k])}`])));

ALERTAS.push(()=>esDueno()?activos().filter(w=>w.tipo===TW[0]&&!num(w.sueldo)).map(w=>['',`Falta el sueldo de ${esc(w.nombre)}: no saldrá en la planilla`]):[]);

/* ---------- asistencia ---------- */
Object.assign(M,{asF:hoy(),asD:{},plTipo:'obra',plDesde:'',plMes:hoy().slice(0,7),plP:''});
const asId=(p,f)=>'as-'+p+'-'+f,asReg=(p,f)=>byId('asistencias',asId(p,f));
const cuadrilla=pid=>activos().filter(w=>(deObra(w)||!w.tipo)&&(!w.proyectoId||w.proyectoId===pid));
function asDraft(pid){const k=pid+M.asF;if(M.asD.k!==k)M.asD={k,d:JSON.parse(JSON.stringify(asReg(pid,M.asF)?.detalle||{}))};return M.asD.d}
const asistTab=p=>{const D=asDraft(p.id),W=cuadrilla(p.id),reg=asReg(p.id,M.asF);
  return `<section class="card"><div class="row" style="margin-bottom:10px"><h3 style="margin:0">Asistencia</h3><input type="date" id="asF" value="${esc(M.asF)}" max="${hoy()}" style="width:auto" aria-label="Fecha"><span class="sp"></span>${reg?'<span class="tag ok">Guardada</span>':'<span class="tag w">Sin guardar</span>'}<button class="s" id="asTodos">Todos presentes</button></div>
  ${W.length?W.map(w=>{const x=D[w.id]||{};return `<div class="chk" style="flex-wrap:wrap"><span class="sp" style="min-width:150px"><b>${esc(w.nombre)}</b><div class="mut">${esc(w.cargo||'')}</div></span><span class="row" style="gap:4px">${[[8,'Día'],[4,'Medio'],[0,'Falta']].map(([h,l])=>`<button class="s ${x.h===h||String(x.h)===String(h)?'p':''}" data-ash="${h}" data-id="${esc(w.id)}">${l}</button>`).join('')}<label style="margin:0;display:flex;gap:6px;align-items:center">Extra <input class="qty" style="width:70px" type="number" min="0" max="6" step="0.5" id="ase_${esc(w.id)}" data-ase="${esc(w.id)}" value="${esc(x.e||'')}"></label></span></div>`}).join(''):vacio('No hay personal de obra. Regístralo en Personas › Personal.')}
  ${W.length?'<div class="row" style="margin-top:14px"><button class="p" id="asOk">Guardar asistencia</button><span class="mut">La planilla de la semana se calcula con estos datos.</span></div>':''}</section>`};

/* ---------- cálculo ---------- */
const pensionPct=w=>w.pension&&AFP[w.pension]?10+afpDe(w.pension)+primaAfp():13;
function cerrar(w,r){ // descuentos, aportes y costo
  const par=plaPar(),micro=par.reg==='Microempresa'&&w.tipo!==TW[1];
  r.pen=r2(r.base*pensionPct(w)/100);r.conaf=w.tipo===TW[1]?r2((r.basico+r.dom)*.02):0;r.desc=r2(r.pen+r.conaf);r.neto=r2(r.base+r.mov-r.desc);
  r.salud=micro?r2(15*(r.fr??1)):r2(r.base*.09);r.sctr=deObra(w)?r2(r.base*num(par.sctr)/100):0;r.costo=r2(r.base+r.mov+r.salud+r.sctr+r.prov);
  return {id:w.id,nombre:w.nombre,dni:w.dni||'',cargo:w.cargo||'',pension:w.pension||'ONP',...r};
}
/** Beneficios que se acumulan (vacaciones, gratificaciones y CTS), como fracción de lo ganado. */
const provPct=()=>({'Microempresa':1/24,'Pequeña empresa':1/24+1/12+1/24,'Régimen general':1/12+1/6*1.09+1/12*7/6})[plaPar().reg]||1/6;
const provTxt=()=>({'Microempresa':'vacaciones de 15 días','Pequeña empresa':'vacaciones de 15 días, dos gratificaciones de medio sueldo y CTS de 15 días','Régimen general':'vacaciones de 30 días, dos gratificaciones y CTS'})[plaPar().reg];
function calcObra(w,pid,de,a){
  let h=0,e1=0,e2=0;for(const x of S.asistencias){if(x.proyectoId!==pid||x.fecha<de||x.fecha>a)continue;const v=x.detalle?.[w.id];if(!v)continue;h+=num(v.h);e1+=Math.min(2,num(v.e));e2+=Math.max(0,num(v.e)-2)}
  if(!h)return null;const dias=r2(h/8),cc=w.tipo===TW[1],y=+a.slice(0,4),T=ccDe(y),[jb,bp]=cc?T[w.categoria]||T['Peón']:[num(w.sueldo),0],J=Math.max(jb,num(w.sueldo));
  const basico=r2(J*dias),dom=r2(J*dias/6),buc=r2(basico*bp/100),mov=cc?r2(T.mov*Math.ceil(dias)):0,hh=J/8,he=r2(hh*(cc?e1*1.6+e2*2:e1*1.25+e2*1.35)),base=r2(basico+dom+buc+he);
  // construcción civil: vacaciones 10%, indemnización 15% y 40 jornales de gratificación por periodo (7 y 5 meses)
  const prov=cc?r2(basico*.25+dias/6*7*J*40/(+a.slice(5,7)<=7?210:150)):r2((basico+dom)*provPct());
  return cerrar(w,{dias,ext:e1+e2,jornal:J,basico,dom,buc,mov,he,base,prov,fr:dias/26});
}
function calcMes(w,m){
  const ini=m+'-01',n=new Date(+m.slice(0,4),+m.slice(5),0).getDate(),fin=m+'-'+n;if(w.ingreso&&w.ingreso>fin)return null;
  const dias=w.ingreso>ini?Math.min(30,Math.max(1,n-(+w.ingreso.slice(8))+1)):30,basico=r2(num(w.sueldo)*dias/30),af=w.asigFam==='Sí'?r2(rmvDe(m)*.1):0,base=r2(basico+af);
  return cerrar(w,{dias,ext:0,jornal:0,basico,dom:0,buc:0,mov:0,he:0,af,base,prov:r2(base*provPct()),fr:dias/30});
}
const lunes=f=>{const [y,m,d]=f.split('-').map(Number);return isoAdd(f,-((new Date(y,m-1,d).getDay()+6)%7))};
const plaTot=p=>{const L=p.detalle||[],s=k=>suma(L,x=>x[k]);return {base:s('base'),mov:s('mov'),desc:s('desc'),neto:s('neto'),aportes:r2(s('salud')+s('sctr')),prov:s('prov'),costo:s('costo')}};
/** Lo que se paga a entidades: pensiones retenidas, salud, SCTR y CONAFOVICER. */
const plaAporte=p=>{const L=p.detalle||[],afp=suma(L.filter(x=>x.pension&&x.pension!=='ONP'),x=>x.pen);return {afp,pub:r2(plaTot(p).desc+plaTot(p).aportes-afp)}};
function plaBorrador(){
  if(M.plTipo==='obra'){const pid=M.plP||S.proyectos.find(p=>p.estado==='En obra')?.id||S.proyectos[0]?.id||'';const de=M.plDesde||lunes(hoy()),a=isoAdd(de,6);return {tipo:'Obra semanal',proyectoId:pid,desde:de,hasta:a,detalle:activos().filter(deObra).map(w=>calcObra(w,pid,de,a)).filter(Boolean)}}
  const n=new Date(+M.plMes.slice(0,4),+M.plMes.slice(5),0).getDate();return {tipo:'Oficina mensual',proyectoId:'',desde:M.plMes+'-01',hasta:M.plMes+'-'+n,detalle:activos().filter(w=>w.tipo===TW[0]&&num(w.sueldo)).map(w=>calcMes(w,M.plMes)).filter(Boolean)};
}
const tablaPla=L=>`<table class="stack"><thead><tr><th>Persona</th><th class="r">Días</th><th class="r">Ganado</th><th class="r">Movilidad</th><th class="r">Descuentos</th><th class="r">A pagar</th><th class="r">Aportes</th><th class="r">Costo real</th></tr></thead><tbody>${L.map(x=>`<tr><td><b>${esc(x.nombre)}</b><div class="mut">${esc(x.cargo)}${num(x.ext)?' · '+x.ext+' h extra':''}</div></td><td class="r">${x.dias}</td><td class="r">${sol(x.base)}</td><td class="r">${sol(x.mov)}</td><td class="r">${sol(x.desc)}</td><td class="r"><b>${sol(x.neto)}</b></td><td class="r">${sol(num(x.salud)+num(x.sctr))}</td><td class="r">${sol(x.costo)}</td></tr>`).join('')}</tbody></table>`;

V.personal=()=>{
  const L=S.trabajadores.slice().sort((a,b)=>(a.estado==='Cesado')-(b.estado==='Cesado')||String(a.area).localeCompare(b.area)),A=activos(),ar=[...new Set(A.map(w=>w.area||'Sin área'))],of=A.filter(w=>w.tipo===TW[0]).length,ob=A.filter(deObra).length;
  return band('Personal','Todo el equipo por área: oficina, especialistas y obra.',`<div class="kpis">${kpi('Personas activas',A.length,'g')}${kpi('Oficina',of)}${kpi('Especialistas por entregable',A.filter(w=>w.tipo===TW[3]).length)}${kpi('Obra',ob)}</div>`)+
  `<main>${srvNota()}${esDueno()?relResumen():''}<div class="row" style="margin-bottom:14px"><span class="sp"></span><button class="p" data-new="trabajadores">Nueva persona</button></div>
  ${repeCard()}${A.length?`<section class="card"><h3>Organigrama</h3><div class="org">${ar.map(a=>`<div><b>${esc(a)}</b>${A.filter(w=>(w.area||'Sin área')===a).map(w=>`${esc(w.nombre)} <span class="mut">${esc(w.cargo||'')}</span>`).join('<br>')}</div>`).join('')}</div></section>`:''}
  <section class="card sec"><h3>Lista del personal</h3>${L.length?`<table class="stack"><thead><tr><th>Persona</th><th>Área</th><th>Cómo se le paga</th><th>Obra</th><th>SCTR</th><th></th></tr></thead><tbody>${L.map(w=>`<tr><td><b>${esc(w.nombre)}</b><div class="mut">${esc(w.cargo||'')}</div></td><td>${esc(w.area)}</td><td>${esc(w.tipo)}${w.tipo===TW[1]?' · '+esc(w.categoria):num(w.sueldo)?' · '+sol0(w.sueldo):''}</td><td>${w.proyectoId?esc(pryLabel(w.proyectoId)):''}</td><td>${deObra(w)?w.sctr?fdate(w.sctr):'<span class="tag b">Falta</span>':''}</td><td class="r">${w.estado==='Cesado'?'<span class="tag b">Cesado</span> ':esDueno()&&w.nombre!=='Frank'?`<button class="s" data-relevo="${esc(w.id)}">Entregar puesto</button> `:''}<button class="s" data-edit="trabajadores" data-id="${esc(w.id)}">Editar</button></td></tr>`).join('')}</tbody></table>`:vacio('Registra a la primera persona de tu equipo.')}
  <p class="note">El régimen de construcción civil no se aplica a obras de hasta 50 UIT cada una (D. Leg. 727, art. 12). En esas obras usa «Jornal, régimen común» y confírmalo con tu contador.</p></section></main>`;
};
V.planilla=()=>{
  const mesOk=U.rol!=='Gerencia';if(!mesOk)M.plTipo='obra';
  const B=plaBorrador(),T=plaTot(B),ya=S.planillas.some(p=>p.tipo===B.tipo&&(p.proyectoId||'')===B.proyectoId&&p.desde<=B.hasta&&p.hasta>=B.desde),L=S.planillas.slice().sort((a,b)=>String(b.hasta).localeCompare(a.hasta)),obra=M.plTipo==='obra',conProv=suma(L,p=>plaTot(p).prov);
  return band('Planilla y pagos','Se calcula sola con la asistencia y los datos de cada persona.',`<div class="kpis">${kpi('Por pagar',sol0(suma(L.filter(p=>p.estado!=='Pagada'),p=>plaTot(p).neto)),'g')}${kpi('Beneficios acumulados',sol0(conProv))}${kpi('Planillas guardadas',L.length)}</div>`)+
  `<main>${srvNota()}${mesOk?tabs('plTipo',[['obra','Obra, por semana'],['mes','Oficina, por mes']]):''}<section class="card"><div class="row" style="margin-bottom:12px">${obra?`<select data-msel="plP" aria-label="Obra" style="width:auto;max-width:100%">${opt(S.proyectos.map(p=>[p.id,p.codigo+' '+(p.nombre||'')]),B.proyectoId)}</select><button class="s" data-plsem="-7" aria-label="Semana anterior">‹</button><b>${fdate(B.desde)} al ${fdate(B.hasta)}</b><button class="s" data-plsem="7" aria-label="Semana siguiente">›</button>`:`<input type="month" id="plMes" value="${esc(M.plMes)}" style="width:auto" aria-label="Mes">`}<span class="sp"></span><button class="s" id="plaCfg">Parámetros</button></div>
  ${B.detalle.length?tablaPla(B.detalle)+`<div class="calc" style="max-width:460px;margin:14px 0"><div><span>Pago a las personas</span><b>${sol(T.neto)}</b></div><div><span>Descuentos y aportes que pagas aparte</span><b>${sol(T.desc+T.aportes)}</b></div><div><span>Separar para beneficios</span><b>${sol(T.prov)}</b></div><div class="t"><span>Costo real para la empresa</span><span>${sol(T.costo)}</span></div></div>${ya?'<span class="tag ok">Ya hay una planilla guardada de este periodo</span>':'<button class="p" id="plaOk">Guardar planilla</button>'}`:vacio(obra?'No hay asistencia registrada esta semana en esta obra.':'No hay personas con sueldo mensual.')}
  <p class="note">${obra?`Construcción civil usa el convenio ${CCIVIL[+B.hasta.slice(0,4)]||num(montos()['jop'+B.hasta.slice(0,4)])?B.hasta.slice(0,4):Math.max(...Object.keys(CCIVIL))}: jornal, dominical, BUC, movilidad, ONP o AFP y CONAFOVICER.`:`Beneficios del régimen «${esc(plaPar().reg)}»: ${provTxt()}.`} Es un cálculo de control. La planilla oficial se declara en SUNAT (PLAME); la renta de 5.ª y las liquidaciones las revisa tu contador.</p></section>
  <section class="card sec"><h3>Planillas guardadas</h3>${L.length?`<table class="stack"><thead><tr><th>Periodo</th><th>Tipo</th><th class="r">Personas</th><th class="r">A pagar</th><th class="r">Costo real</th><th>Estado</th><th></th></tr></thead><tbody>${L.map(p=>{const t=plaTot(p);return `<tr><td>${fdate(p.desde)} al ${fdate(p.hasta)}</td><td>${esc(p.tipo)}${p.proyectoId?`<div class="mut">${esc(pryLabel(p.proyectoId))}</div>`:''}</td><td class="r">${(p.detalle||[]).length}</td><td class="r"><b>${sol(t.neto)}</b></td><td class="r">${sol(t.costo)}</td><td>${tagE(p.estado)}</td><td class="r"><button class="s" data-plapdf="${esc(p.id)}">Boletas</button> ${p.estado==='Pagada'?p.aportado?'<span class="tag ok">Aportes pagados</span>':`<button class="s" data-plaaporte="${esc(p.id)}">Pagar aportes</button>`:`<button class="s g" data-plapagar="${esc(p.id)}">Pagar</button> <button class="s x" data-pladel="${esc(p.id)}" aria-label="Eliminar planilla">×</button>`}</td></tr>`}).join('')}</tbody></table>`:vacio('Aún no guardas planillas.')}</section></main>`;
};
function boletas(p){
  const pr=pry(p.proyectoId);printDoc('Boletas '+p.desde,(p.detalle||[]).map((x,i)=>`<div style="${i?'break-before:page':''}"><h1>Boleta de pago</h1>${filas([['Periodo',fdate(p.desde)+' al '+fdate(p.hasta)],['Persona',x.nombre],['DNI',x.dni],['Cargo',x.cargo],['Obra',pr?pr.codigo+' '+pr.nombre:''],['Días trabajados',String(x.dias)]])}
  <table><tr><th>Ingresos</th><th class="r">S/</th></tr>${[['Básico',x.basico],['Dominical',x.dom],['BUC',x.buc],['Horas extra',x.he],['Asignación familiar',x.af],['Movilidad',x.mov]].filter(a=>num(a[1])).map(a=>`<tr><td>${a[0]}</td><td class="r">${sol(a[1])}</td></tr>`).join('')}</table>
  <table><tr><th>Descuentos</th><th class="r">S/</th></tr>${[[x.pension==='ONP'?'ONP':'AFP '+x.pension,x.pen],['CONAFOVICER',x.conaf]].filter(a=>num(a[1])).map(a=>`<tr><td>${esc(a[0])}</td><td class="r">${sol(a[1])}</td></tr>`).join('')}<tr class="tot"><td>Neto a pagar</td><td class="r">${sol(x.neto)}</td></tr></table>
  <p style="font-size:12px;color:#5a6479">Aportes del empleador: salud ${sol(x.salud)}${num(x.sctr)?', SCTR '+sol(x.sctr):''}. Documento de control interno.</p><div class="firmas"><div>${esc(DAT.nombre)}</div><div>${esc(x.nombre)}</div></div></div>`).join(''));
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(d.ash!==undefined){const D=asDraft(M.obraP);(D[d.id]??={}).h=+d.ash;if(!+d.ash)D[d.id].e=0;render();return}
  if(b.id==='asTodos'){const D=asDraft(M.obraP);for(const w of cuadrilla(M.obraP))D[w.id]={h:8,e:num(D[w.id]?.e)};render();return}
  if(b.id==='asOk'){const D=asDraft(M.obraP),det={};for(const k in D)if(D[k].h!==undefined)det[k]={h:num(D[k].h),e:num(D[k].e)};if(!Object.keys(det).length){toast('Marca al menos a una persona');return}b.disabled=true;const id=asId(M.obraP,M.asF),pre=byId('asistencias',id)||{};
    try{await save('asistencias',id,{...pre,proyectoId:M.obraP,fecha:M.asF,detalle:det});toast('Asistencia guardada')}catch(_){b.disabled=false}return}
  if(d.plsem){M.plDesde=isoAdd(M.plDesde||lunes(hoy()),+d.plsem);render();return}
  if(b.id==='plaCfg'){byId('ajustes','planilla')?openForm('ajustes','planilla'):openForm('ajustes',null,{...plaPar(),id:'planilla'});return}
  if(b.id==='plaOk'){b.disabled=true;try{await save('planillas',null,{...plaBorrador(),estado:'Por pagar',creado:new Date().toISOString()});toast('Planilla guardada. Ahora puedes pagarla')}catch(_){b.disabled=false}return}
  if(d.plapdf){boletas(byId('planillas',d.plapdf));return}
  if(d.pladel){if(d.c)del('planillas',d.pladel);else{b.dataset.c=1;b.textContent='¿Eliminar?'}return}
  if(d.plaaporte){const p=byId('planillas',d.plaaporte),a=plaAporte(p);b.disabled=true;try{await saveMany([{col:'movimientos',data:{fecha:hoy(),tipo:'Egreso',proyectoId:p.proyectoId||'',categoria:'Aportes de planilla',concepto:'Pensiones, salud y seguros, planilla '+fdate(p.desde)+' al '+fdate(p.hasta),monto:r2(a.pub+a.afp),comprobante:'Otro',medio:MEDIOS[0],planillaId:p.id,auto:true}},{col:'planillas',id:p.id,data:{...p,aportado:hoy()}}]);toast('Aportes registrados en Caja')}catch(_){b.disabled=false}return}
  if(d.plapagar){const p=byId('planillas',d.plapagar),t=plaTot(p);b.disabled=true;try{await saveMany([{col:'movimientos',data:{fecha:hoy(),tipo:'Egreso',proyectoId:p.proyectoId||'',categoria:'Sueldos',concepto:'Planilla '+fdate(p.desde)+' al '+fdate(p.hasta),monto:t.neto,comprobante:'Otro',medio:MEDIOS[0],planillaId:p.id,auto:true}},{col:'planillas',id:p.id,data:{...p,estado:'Pagada',pagada:hoy()}}]);toast('Pagada: el egreso ya está en Caja')}catch(_){b.disabled=false}}
});
document.addEventListener('change',e=>{const t=e.target;if(t.id==='asF'){M.asF=t.value||hoy();render()}if(t.id==='plMes'){M.plMes=t.value||hoy().slice(0,7);render()}});
document.addEventListener('input',e=>{const k=e.target.dataset.ase;if(k){const D=asDraft(M.obraP);(D[k]??={h:8}).e=num(e.target.value)}});
const ajTrib=SCH.ajustes;
SCH.ajustes={t:o=>o.id==='planilla'?'parámetros de planilla':ajTrib.t,f:o=>o.id==='planilla'?[['reg','Régimen laboral de la empresa','select',0,['Microempresa','Pequeña empresa','Régimen general']],['sctr','SCTR, % que cobra tu aseguradora','number']]:ajTrib.f(o),pre:(d,p,id)=>{if('ruc' in d)ajTrib.pre(d,p,id)},note:''};
