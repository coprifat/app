/* COPRIFAT · Ajustes del dueño: montos, valores de ley y listas propias. Todo se guarda en la hoja «ajustes»,
   así que cambiarlo no pide tocar el código. Valores de ley revisados el 24/12/2026 (ver Normas). */

/* ---------- valores de ley con fecha ---------- */
/** Remuneración mínima: S/ 1,230 desde el 1/10/2026 (D.S. 015-2026-TR). La subida a S/ 1,300 aún no tiene fecha. */
const RMV_LEY=[['2026-10',1230],['0000-00',1130]];
const rmvLey=m=>RMV_LEY.find(x=>m>=x[0])[1];
const montos=()=>ajuste('montos');
const rmvDe=m=>{const a=montos();return num(a.rmv)&&m>=String(a.rmvDesde||'').slice(0,7)?num(a.rmv):rmvLey(m)};
const afpDe=n=>num(montos()['afp'+n])||AFP[n],primaAfp=()=>num(montos().prima)||PRIMA;
/** Jornales de construcción civil del año. Si todavía no hay tabla, se usa la última conocida. */
function ccDe(y){
  const b=CCIVIL[y]||CCIVIL[Math.max(...Object.keys(CCIVIL).map(Number).filter(a=>a<=y),2026)],a=montos(),j=(k,n)=>[num(a[k+y])||b[n][0],b[n][1]];
  return {Operario:j('jop','Operario'),Oficial:j('jof','Oficial'),'Peón':j('jpe','Peón'),mov:num(a['jmv'+y])||b.mov};
}

/* ---------- definición de cada monto ---------- */
const AJ_BASE={tope:1000,semana:3000,borrar:20,copias:30};
const topeAct=k=>num(montos()[k])||AJ_BASE[k];
const yHoy=()=>+hoy().slice(0,4);
/** src: dónde se guarda. ops: valores en soles, o ['UIT', fracción]. chk devuelve un aviso o nada. */
const PARS={
 proteger:()=>[
  {k:'tope',un:'S/',l:'Pago o compra que necesita tu autorización',rec:1000,min:1,por:'cubre los pagos que de verdad pesan sin frenarte la compra diaria',ops:[500,['UIT',.1],1000,['UIT',.2],['UIT',.25],['UIT',.5],['UIT',1]],
   chk:v=>v>uitDe(yHoy())?'Muy alto: alguien podría pagar hasta '+sol0(v)+' sin que te enteres.':v<200?'Muy bajo: te pedirá autorizar casi cada compra.':''},
  {k:'semana',un:'S/',l:'Total que una persona puede pagar en 7 días sin ti',rec:3000,min:1,por:'evita que partan un pago grande en varios chicos',ops:[2000,['UIT',.5],3000,['UIT',.75],['UIT',1],['UIT',2]],
   chk:(v,g)=>v<g('tope')?'Es menor que el tope por pago: el tope semanal mandará siempre.':v>g('tope')*6?'Alto frente al tope: permite partir un pago en más de 6 partes.':''},
  {k:'borrar',un:'registros',l:'Eliminaciones por persona en una hora',rec:20,min:1,max:200,ent:1,por:'alcanza para corregir errores y frena un borrado en masa',ops:[5,10,20,50],chk:v=>v>50?'Alto: en una hora podrían eliminar mucho antes del freno.':''},
  {k:'copias',un:'días',l:'Tiempo que se guardan las copias de seguridad',rec:30,min:7,max:365,ent:1,por:'te da un mes para notar un problema y volver atrás',ops:[15,30,60,90],chk:v=>v<15?'Corto: si notas tarde un daño, ya no habrá copia sana.':v>90?'Ocupa más espacio en tu Drive.':''}],
 precios:()=>[
  {k:'hora',src:'cfg',un:'S/',l:'Tu tarifa por hora',rec:30,min:0,por:'es la de tu método 3.1.6; súbela cuando estés colegiado',ops:[25,30,35,40,50],chk:v=>v<15?'Muy baja: no cubre tu tiempo de coordinación y revisiones.':''},
  {k:'cont',src:'cfg',un:'%',l:'Contingencia',rec:5,min:0,max:100,por:'cubre imprevistos pequeños; usa 10% si el terreno o el alcance no están claros',ops:[5,8,10,15],chk:v=>v<3?'Sin contingencia, cualquier imprevisto sale de tu ganancia.':v>20?'Muy alta: puede dejarte fuera de precio.':''},
  {k:'margen',src:'cfg',un:'%',l:'Margen sobre el precio',rec:20,min:0,max:90,por:'es tu meta de 20% o más',ops:[15,20,25,30],chk:v=>v<15?'Bajo: un solo imprevisto puede dejarte sin ganancia.':v>40?'Alto para el mercado: compáralo con otras cotizaciones de Puno y Juliaca.':''},
  {k:'m2',src:'cfg',un:'S/',l:'Paquete licencia, por m²',rec:55,min:0,por:'es una hipótesis: falta compararla con 3 a 5 cotizaciones de la zona',ops:[45,50,55,60,70],chk:v=>v<35?'Muy bajo: revisa que cubra a tus colaboradores.':''},
  {k:'min',src:'cfg',un:'S/',l:'Monto mínimo del paquete licencia',rec:4500,min:0,por:'una casa pequeña lleva casi el mismo trabajo que una mediana; también es hipótesis',ops:[3500,4000,4500,5000,['UIT',1]],chk:v=>v<2500?'Muy bajo: puede no cubrir a los cuatro especialistas.':''},
  {k:'igv',src:'cfg',un:'%',l:'IGV',rec:18,min:0,max:30,por:'es la tasa general',ops:[18],chk:v=>v!==18?'La tasa general es 18%. Cámbiala solo si salió una norma nueva.':''}],
 ley:()=>{const y=yHoy(),L=[],m=hoy().slice(0,7);
  for(const a of [y,y+1])L.push({k:'uit'+a,un:'S/',l:'UIT '+a,rec:UIT[a]||0,min:0,vacio:1,ley:1,por:UIT[a]?'D.S. 301-2025-EF':'todavía no estaba publicada; escríbela cuando salga',ops:UIT[a]?[UIT[a]]:[],act:()=>num(montos()['uit'+a])||num(trib()['uit'+a])||UIT[a]||0,
   chk:v=>!v?(a===y?'Falta el valor de este año: se está usando S/ '+uitDe(a)+'.':''):UIT[a]&&v!==UIT[a]?'El valor oficial es '+sol0(UIT[a])+'.':v<5000||v>7000?'Parece raro para una UIT: revísalo.':''});
  L.push({k:'rmv',un:'S/',l:'Sueldo mínimo',rec:rmvLey(m),min:0,ley:1,desde:1,por:'D.S. 015-2026-TR. Subirá a S/ 1,300 cuando un nuevo decreto fije la fecha, en el primer semestre de 2027',ops:[...new Set([rmvLey(m),1300])],act:()=>rmvDe(m),
   chk:v=>v<rmvLey(m)?'Es menor que el mínimo vigente, '+sol0(rmvLey(m))+'.':v>rmvLey(m)?'Úsalo solo desde la fecha que diga el decreto.':''});
  for(const a of CCIVIL[y+1]?[y,y+1]:[y])for(const [k,n] of [['jop','Operario'],['jof','Oficial'],['jpe','Peón'],['jmv','mov']]){const b=CCIVIL[a],r=b?(n==='mov'?b.mov:b[n][0]):0;
   L.push({k:k+a,g:'Construcción civil '+a,un:'S/',dec:1,l:(n==='mov'?'Movilidad por día':'Jornal de '+n.toLowerCase())+', '+a,rec:r,min:0,ley:1,por:b?'convenio CAPECO y FTCCP':'todavía no está en la app; escríbelo cuando se firme el convenio',ops:r?[r]:[],act:()=>{const T=ccDe(a);return n==='mov'?T.mov:T[n][0]},
    chk:v=>r&&v<r?'Es menor que el convenio, '+sol(r)+'.':!r?'Falta el convenio de '+a+': se usa el último conocido.':''})}
  for(const n of Object.keys(AFP))L.push({k:'afp'+n,g:'AFP y seguros',un:'%',dec:1,l:'Comisión AFP '+n,rec:AFP[n],min:0,max:5,ley:1,por:'comisión sobre el sueldo, a octubre de 2026',ops:[AFP[n]],act:()=>afpDe(n),chk:v=>v!==AFP[n]?'Distinta a la revisada: confírmala en la SBS.':''});
  L.push({k:'prima',g:'AFP y seguros',un:'%',dec:1,l:'Prima de seguro de las AFP',rec:PRIMA,min:0,max:5,ley:1,por:'igual para todas las AFP',ops:[PRIMA],act:primaAfp,chk:v=>v!==PRIMA?'Distinta a la revisada: confírmala en la SBS.':''},
   {k:'sctr',src:'planilla',g:'AFP y seguros',un:'%',dec:1,l:'SCTR que cobra tu aseguradora',rec:1.5,min:0,max:15,por:'es una referencia: pon el de tu póliza',ops:[1,1.5,2,3],act:()=>num(plaPar().sctr),chk:v=>!v?'La obra necesita SCTR: con 0% la planilla sale más barata de lo real.':''});
  return L}
};
const ajVal=x=>x.act?x.act():x.src==='cfg'?num(S.cfg[x.k]):topeAct(x.k);
/** Lo que se ve ahora: lo que estás escribiendo o, si no tocaste nada, lo guardado. */
let ajD={};
const ajAhora=x=>ajD[x.k]!==undefined?num(ajD[x.k]):ajVal(x);
const ajTodos=()=>Object.values(PARS).flatMap(f=>f());
const ajFmt=(x,v)=>x.un==='S/'?(x.dec?sol(v):sol0(v)):v+(x.un==='%'?'%':' '+x.un);
const ajUit=v=>+(v/uitDe(yHoy())).toFixed(2);
function ajAviso(x){const T=ajTodos(),g=k=>ajAhora(T.find(z=>z.k===k));return x.chk?.(ajAhora(x),g)||''}
function ajFila(x){
  const v=ajAhora(x),U_=uitDe(yHoy()),ops=[...new Set([...x.ops.map(o=>Array.isArray(o)?Math.round(U_*o[1]):o),...(x.rec?[x.rec]:[]),...(v||!x.vacio?[v]:[])])].sort((a,b)=>a-b),
    enUit=x.un==='S/'&&!x.ley&&x.src!=='cfg',otro=ajD['otro_'+x.k],
    et=o=>(enUit?`${ajUit(o)} UIT = ${ajFmt(x,o)}`:ajFmt(x,o))+(o===x.rec?(x.ley?' · oficial':' · recomendado'):o===ajVal(x)?' · el tuyo':'');
  return `<div class="ajf"><label for="aj_${x.k}">${esc(x.l)}</label><div class="row"><select id="aj_${x.k}" data-aj="${x.k}">${!v&&x.vacio?'<option value="">Sin publicar</option>':''}${ops.map(o=>`<option value="${o}"${o===v&&!otro?' selected':''}>${esc(et(o))}</option>`).join('')}<option value="otro"${otro?' selected':''}>Otro valor…</option></select>
  ${otro?`<input id="ajo_${x.k}" data-ajo="${x.k}" type="number" step="${x.ent?1:.01}" min="${x.min||0}" inputmode="decimal" value="${esc(ajD[x.k]??v)}" aria-label="${esc(x.l)}, otro valor">`:''}
  ${x.desde&&num(ajD[x.k]??montos().rmv)>0?`<label class="mut" for="ajDesde" style="margin:0">Rige desde</label><input id="ajDesde" data-ajo="rmvDesde" type="date" value="${esc(ajD.rmvDesde??montos().rmvDesde??'')}" style="width:auto">`:''}</div>
  <p class="note">${x.rec?`${x.ley?'Oficial':'Recomiendo'} <b>${esc(ajFmt(x,x.rec))}</b>: ${esc(x.por)}.`:esc(x.por[0].toUpperCase()+x.por.slice(1))+'.'}</p><div id="ajw_${x.k}">${ajAvisoHTML(x)}</div></div>`;
}
const ajAvisoHTML=x=>{const a=ajAviso(x);return a?`<div class="alert" style="margin:6px 0 0">${esc(a)}</div>`:''};
/** Compara el tope con los pagos reales de la empresa. */
function ajAnalisis(){
  const T=PARS.proteger(),t=ajAhora(T[0]),P=S.movimientos.filter(m=>m.tipo==='Egreso'&&!RESERVA_MOV.includes(m.categoria)&&m.fecha>=isoAdd(hoy(),-90)),n=P.filter(m=>num(m.monto)>=t).length;
  if(P.length<5)return 'Todavía hay pocos pagos registrados para comparar el tope con tu movimiento real. Empieza con lo recomendado y revísalo en unos meses.';
  const pc=Math.round(n/P.length*100);
  return `De tus ${P.length} pagos de los últimos 90 días, ${n} (${pc}%) llegan a ${sol0(t)}. `+(pc>50?'Si los hiciera tu equipo, tendrías que autorizar más de la mitad: podrías subir el tope.':pc<3?'Casi ninguno lo alcanza: podrías bajarlo para tener más control.':'Es una proporción manejable.');
}

/* ---------- listas ---------- */
/** nombre, dónde se usa, opciones de fábrica, sugeridas, fijas (la app las necesita) y dónde se guarda cada valor. */
const LISTAS={
 cargos:{n:'Cargos',b:['Gerente','Administración','Contador','Arquitecto','Ingeniero estructural','Especialista eléctrico','Especialista sanitario','Residente de obra','Maestro de obra','Almacenero','Operario albañil','Operario fierrero','Oficial','Peón'],s:['Prevencionista de riesgos','Topógrafo','Dibujante CAD','Modelador BIM','Metrador','Asistente de obra','Vigilante'],u:[['trabajadores','cargo']],nota:'El cargo es solo un nombre: nunca da permisos por sí solo.'},
 areas:{n:'Áreas',b:['Gerencia','Administración','Contabilidad','Arquitectura','Estructuras','Eléctricas','Sanitarias','Metrados','Obra','Seguridad'],s:['Comercial','Logística','Supervisión'],u:[['trabajadores','area']],nota:'Con pocas personas conviene tener pocas áreas.'},
 especialidades:{n:'Especialidades',b:['Arquitectura','Estructuras','Eléctricas','Sanitarias','Metrados','Topografía','Impresión','Otro'],s:['Mecánica de suelos','Modelado BIM','Gas','Seguridad y evacuación'],u:[['entregables','especialidad']],f:['Otro']},
 servicios:{n:'Servicios que ofreces',b:SERV,s:['Regularización de edificación','Supervisión de obra','Remodelación','Levantamiento topográfico'],u:[['proyectos','servicio'],['cotizaciones','servicio']],nota:'Es la lista interna. Los servicios de tu página pública se cambian en Mi empresa.'},
 lugares:{n:'Provincias y distritos',b:DIST,s:['Acora','Ácora','San Román','Melgar'].slice(0,1),u:[['clientes','distrito'],['proyectos','ubicacion']]},
 origen:{n:'Cómo te conocen los clientes',b:['Página web','Referido','WhatsApp','Facebook','Tarjeta de presentación','Visita a obra','Otro'],s:['TikTok','Instagram','Letrero de obra'],u:[['clientes','origen']],f:['Página web','Otro']},
 acciones:{n:'Próximas acciones con clientes',b:['Llamar','Enviar cotización','Visitar terreno','Hacer seguimiento','Firmar contrato'],s:['Pedir documentos','Cobrar adelanto'],u:[['clientes','proxAccion']]},
 medios:{n:'Medios de pago',b:MEDIOS,s:['Depósito en cuenta','Cheque'],u:[['movimientos','medio']],f:MEDIOS.slice(0,3),nota:'Los tres primeros no se quitan: impuestos y contabilidad los usan para calcular.'},
 causas:{n:'Causas de atraso en obra',b:['Faltó material','Faltó personal','Faltó plano o respuesta','Equipo malogrado','Clima','Trabajo anterior sin terminar','Mala programación','Otro'],s:['Falta de pago del cliente','Permiso municipal'],u:[['planes','causa']],f:['Otro']},
 charlas:{n:'Temas de seguridad',b:['Trabajo en altura','Orden y limpieza','Uso correcto de EPP','Excavaciones','Riesgo eléctrico','Manejo de cargas','Primeros auxilios'],s:['Sismo y evacuación','Heladas y frío','Herramientas de mano'],u:[['charlas','tema']]}
};
/** Las opciones de una lista, con las que agregó el dueño. Lleva su nombre para poder agregar desde el formulario. */
function lst(k){const t=ajuste('listas')[k],L=LISTAS[k],a=typeof t==='string'&&t.trim()?lines(t):L.b.slice();for(const f of L.f||[])if(!a.includes(f))a.push(f);a.lista=k;return a}
/* ---------- cargos importantes ---------- */
/** Qué acceso conviene a cada cargo. Los importantes llevan aviso; el resto entra con lo mínimo o no entra. */
const CARGO_TIPO=[
 [/asistente|auxiliar|practicante|ayudante|apoyo|recepcion|mensajer|chofer|vigilan|guardian|limpieza/,0,'Trabajador','Ve solo sus tareas y su asistencia. Si no va a usar la app, no le des acceso.'],
 [/contador|contab|tesorer|finanz/,1,'Contabilidad','Verá los libros y los resultados de la empresa, porque los necesita para declarar. Dáselo solo a tu contador.'],
 [/administra|caja|cajer|cobran|logistic|compras|recursos humanos|rrhh/,1,'Administración','Podrá ver precios, cobros, sueldos y pagos, y con eso estimar tu ganancia. Dáselo solo a alguien de mucha confianza.'],
 [/gerent|director|subgerent|socio|president|apoderad|dueno|jefe de (obra|proyecto|operacion)|coordinador general/,1,'Gerencia','Dirigirá obras y personal, aprobará pedidos y dará acceso al equipo de campo. No verá ganancias, cobros ni caja, y sus pagos grandes esperarán tu autorización.'],
 [/residente|maestro|capataz|prevencion|seguridad|almacen|supervisor|jefe/,0,'Obra','Registra asistencia, avance, materiales y pedidos. No ve precios ni sueldos.'],
 [/arquitect|ingenier|especialista|dibuj|model|topograf|metrador|proyectista|disen/,0,'Especialista','Ve sus entregables, los planos y las consultas. No ve dinero de la empresa.']];
function cargoInfo(c){const t=String(c||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  const f=CARGO_TIPO.find(x=>x[0].test(t));return f?{imp:!!f[1],rol:f[2],txt:f[3]}:{imp:false,rol:'Trabajador',txt:'Ve solo sus tareas y su asistencia. Un obrero normalmente no necesita acceso: su asistencia la registra el residente.'}}
const cargoAviso=c=>{const i=cargoInfo(c);return `«${c}» es un cargo importante. Agregarlo no da acceso. Si después le das acceso, te recomiendo el rol ${i.rol}: ${i.txt[0].toLowerCase()+i.txt.slice(1)}`};
const limpio=t=>String(t||'').replace(/[<>\n\r]/g,' ').replace(/\s+/g,' ').replace(/^[\s\[{]+/,'').trim().slice(0,60);
const llano=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]/g,'').replace(/(es|s)$/,'');
/** Distancia de edición de 1 letra o menos: atrapa errores de tecleo. */
function casi(a,b){a=llano(a);b=llano(b);if(a===b)return true;if(Math.min(a.length,b.length)<5||Math.abs(a.length-b.length)>1)return false;
  let i=0;while(i<a.length&&a[i]===b[i])i++;const r=(x,y)=>a.slice(i+x)===b.slice(i+y);return r(1,1)||r(1,0)||r(0,1)}
const parecida=(k,v)=>lst(k).find(x=>casi(x,v));
const usos=(k,v)=>suma(LISTAS[k].u,([c,f])=>S[c].filter(r=>r[f]===v&&r.estado!=='Cesado').length);
const guardaListas=o=>save('ajustes','listas',{...ajuste('listas'),...o});
async function agregaA(L){const o={};for(const [k,v] of L)o[k]=[...(o[k]?lines(o[k]):lst(k)),v].slice(0,120).join('\n');if(L.length)await guardaListas(o)}
function listaHTML(k){
  const L=LISTAS[k],a=lst(k),sg=L.s.filter(x=>!a.some(y=>llano(x)===llano(y)));
  const chip=v=>`<span class="tag">${esc(v)}${(L.f||[]).includes(v)?'':` <button class="chx" data-ajq="${esc(v)}" data-k="${k}" aria-label="Quitar ${esc(v)}">×</button>`}</span>`,imp=k==='cargos'?a.filter(v=>cargoInfo(v).imp):[];
  return `<details class="card ajl" data-lista="${k}"${M.ajLis===k?' open':''}><summary><b>${L.n}</b> <span class="mut">${a.length} opciones</span></summary>
  ${k==='cargos'?`<p class="mut" style="margin:12px 0 0"><b>Importantes.</b> Antes de darles acceso, mira la recomendación en Accesos.</p><div class="chips">${imp.map(chip).join('')}</div><p class="mut" style="margin:12px 0 0"><b>Obreros, técnicos y asistentes.</b> Agrega los que quieras: empiezan sin acceso.</p>`:''}<div class="chips">${a.filter(v=>!imp.includes(v)).map(chip).join('')}</div>
  <div class="row" style="margin-top:12px"><input id="ajn_${k}" data-ajn="${k}" maxlength="60" placeholder="${k==='cargos'?'Ej.: Ayudante de obra':'Escribe una opción nueva'}" aria-label="Nueva opción para ${L.n}" style="flex:1;min-width:160px" value="${esc(M.ajTxt?.[k]||'')}"><button class="p" data-ajm="${k}">${k==='cargos'&&M.ajImp?'Entiendo, agregar':'Agregar'}</button></div>${k==='cargos'&&M.ajImp?`<div class="alert" style="margin:10px 0 0">${esc(cargoAviso(M.ajImp))}</div>`:''}
  ${sg.length?`<p class="mut" style="margin:12px 0 6px">Te sugiero, si los necesitas:</p><div class="chips">${sg.map(v=>`<button class="s" data-ajs="${esc(v)}" data-k="${k}">+ ${esc(v)}</button>`).join('')}</div>`:''}
  ${L.nota?`<p class="note">${L.nota}</p>`:''}${ajuste('listas')[k]?`<button class="s" data-ajr="${k}" style="margin-top:8px">Volver a la lista original</button>`:''}</details>`;
}

/* ---------- pantalla ---------- */
Object.assign(M,{ajTab:'proteger',ajLis:'',ajTxt:{}});
V.ajustes=()=>{
  const T=M.ajTab,old=!LOCAL&&parseFloat(srvVer||0)<3.2,av=ajTodos().map(x=>[x,ajAviso(x)]).filter(x=>x[1]),n=Object.keys(ajD).filter(k=>!k.startsWith('otro_')).length;
  let c;
  if(T==='listas')c=`<p class="mut" style="margin:0 0 12px">Agrega o quita opciones. Lo que ya registraste no cambia. También puedes agregarlas mientras llenas un formulario, con «Agregar otra…».</p><div class="ajls">${Object.keys(LISTAS).map(listaHTML).join('')}</div>`;
  else{const P=PARS[T](),G=[...new Set(P.map(x=>x.g||''))];
    c=`${T==='ley'?'<p class="mut" style="margin:0 0 12px">No los cambies por gusto: solo cuando salga una norma nueva. Así tu app sigue al día sin tocar el código.</p>':''}${G.map(g=>{const H=P.filter(x=>(x.g||'')===g),cu=`<div class="aj">${H.map(ajFila).join('')}</div>`;return g?`<details class="card" style="margin-bottom:12px" data-ajg="${g}"${M.ajG===g?' open':''}><summary><b>${g}</b></summary>${cu}</details>`:`<section class="card" style="margin-bottom:12px">${cu}</section>`}).join('')}
    ${T==='proteger'?`<p class="alert" id="ajAna">${esc(ajAnalisis())}</p>`:''}
    <div class="row"><button class="p" id="ajOk"${n?'':' disabled'}>Guardar cambios</button><button id="ajNo"${n?'':' disabled'}>Descartar</button></div>`}
  return band('Ajustes','Cambia montos y listas cuando quieras, sin tocar el código. Solo tú ves esta página.')+`<main>${old?'<div class="alert b">Falta pegar el Code 3.2: los montos se guardarán, pero los topes todavía no frenan pagos.</div>':''}
  <div id="ajRev">${ajRevHTML(av)}</div>${tabs('ajTab',[['proteger','Protecciones'],['precios','Precios'],['ley','Valores de ley'],['listas','Listas']])}<div style="margin-top:14px">${c}</div></main>`;
};
const TAB_AJ={proteger:'Protecciones',precios:'Precios',ley:'Valores de ley'};
const ajRevHTML=av=>av.length?`<section class="card" style="margin-bottom:14px"><h3>Para revisar</h3>${av.map(([x,a])=>`<p style="margin:6px 0"><b>${esc(x.l)}</b> (${TAB_AJ[Object.keys(PARS).find(t=>PARS[t]().some(z=>z.k===x.k))]}): ${esc(a)}</p>`).join('')}</section>`:'<p class="mut" style="margin:0 0 12px">Revisé tus montos y no veo nada raro.</p>';
async function ajGuarda(){
  const T=ajTodos(),cfg={},doc={};
  for(const k in ajD){if(k.startsWith('otro_'))continue;
    if(k==='rmvDesde'){(doc.montos??={}).rmvDesde=ajD[k];continue}
    const x=T.find(z=>z.k===k),v=String(ajD[k]).trim();
    if(v===''&&!x.vacio||v!==''&&!isFinite(+v)||num(v)<(x.min||0)||x.max&&num(v)>x.max||x.ent&&num(v)%1)throw `Revisa «${x.l}»`+(x.max?`: entre ${x.min||0} y ${x.max}`:'');
    if(x.src==='cfg')cfg[k]=num(v);else(doc[x.src||'montos']??={})[k]=num(v)||'';
  }
  if(doc.montos?.rmv&&!(doc.montos.rmvDesde??montos().rmvDesde))throw 'Escribe desde qué fecha rige el sueldo mínimo';
  const L=Object.entries(doc).map(([id,d])=>({col:'ajustes',id,data:{...(id==='planilla'?plaPar():ajuste(id)),...d}}));
  if(L.length)await saveMany(L);
  if(Object.keys(cfg).length){const c={...S.cfg,...cfg};if(!LOCAL)await call({action:'cfg',data:c});S.cfg=c}
  SEG={...SEG,tope:topeAct('tope'),semana:topeAct('semana')};ajD={};
}
document.addEventListener('change',e=>{
  const s=e.target;if(s.dataset?.aj){const k=s.dataset.aj;if(s.value==='otro'){ajD['otro_'+k]=1;ajD[k]??=ajVal(ajTodos().find(x=>x.k===k))}else{delete ajD['otro_'+k];ajD[k]=s.value}render();$(s.value==='otro'?'ajo_'+k:s.id)?.focus()}
  if(s.id==='ajDesde'){ajD.rmvDesde=s.value;render()}
  if(s.dataset?.otra!==undefined){const i=$('fx_'+s.dataset.otra);i.hidden=s.value!=='__otra';if(!i.hidden)i.focus()}
});
document.addEventListener('input',e=>{const d=e.target.dataset||{};
  if(d.ajn){M.ajTxt[d.ajn]=e.target.value;if(M.ajImp){M.ajImp='';render()}return}
  if(!d.ajo||d.ajo==='rmvDesde')return;ajD[d.ajo]=e.target.value;
  const T=ajTodos();for(const x of T){const w=$('ajw_'+x.k);if(w)w.innerHTML=ajAvisoHTML(x)}
  $('ajRev').innerHTML=ajRevHTML(T.map(x=>[x,ajAviso(x)]).filter(x=>x[1]));if($('ajAna'))$('ajAna').textContent=ajAnalisis();for(const i of ['ajOk','ajNo'])$(i).disabled=false});
document.addEventListener('toggle',e=>{const d=e.target.dataset||{};if(d.lista)M.ajLis=e.target.open?d.lista:M.ajLis===d.lista?'':M.ajLis;if(d.ajg)M.ajG=e.target.open?d.ajg:M.ajG===d.ajg?'':M.ajG},true);
document.addEventListener('keydown',e=>{const k=e.target.dataset?.ajn;if(k&&e.key==='Enter'){e.preventDefault();document.querySelector(`[data-ajm="${k}"]`)?.click()}});
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='ajNo'){ajD={};render();return}
  if(b.id==='ajOk'){b.disabled=true;try{await ajGuarda();toast('Guardado. Ya está funcionando');render()}catch(x){toast(typeof x==='string'?x:errTxt(x));b.disabled=false}return}
  if(d.ajm||d.ajs){const k=d.ajm||d.k,v=limpio(d.ajs||M.ajTxt[k]);if(!v){toast('Escribe la opción');return}
    const p=parecida(k,v);if(p&&!(d.c&&llano(p)!==llano(v))){if(llano(p)===llano(v))toast('Ya existe: '+p);else{d.c=1;b.textContent='¿Es distinta de «'+p+'»? Toca otra vez'}return}
    if(k==='cargos'&&cargoInfo(v).imp&&M.ajImp!==v){M.ajLis=k;M.ajTxt[k]=v;M.ajImp=v;render();return}
    b.disabled=true;try{M.ajLis=k;M.ajTxt[k]='';M.ajImp='';await agregaA([[k,v]]);toast('Agregado: '+v);$('ajn_'+k)?.focus()}catch(_){b.disabled=false}return}
  if(d.ajq){const k=d.k,n=usos(k,d.ajq);if(lst(k).length<2){toast('Deja al menos una opción');return}
    if(n&&!d.c){d.c=1;b.textContent=`se usa en ${n}, ¿quitar?`;return}
    M.ajLis=k;try{await guardaListas({[k]:lst(k).filter(x=>x!==d.ajq).join('\n')});toast('Quitado de la lista')}catch(_){}return}
  if(d.ajr){if(!d.c){d.c=1;b.textContent='¿Seguro? Se quitan las que agregaste';return}M.ajLis=d.ajr;try{await guardaListas({[d.ajr]:''});toast('Lista original')}catch(_){}}
});
