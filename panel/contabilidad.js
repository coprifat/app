/* COPRIFAT · Contabilidad: registro de ventas y compras, libro diario, balance y Excel para el contador.
 * Cuentas según el PCGE modificado 2019 (Resolución CNC 002-2019-EF/30). */
const CTA={101:'Caja',104:'Cuentas corrientes en instituciones financieras',107:'Fondos sujetos a restricción (detracciones)',1212:'Facturas y boletas emitidas en cartera',122:'Anticipos de clientes',14:'Cuentas por cobrar a socios',33:'Propiedad, planta y equipo',40111:'IGV, cuenta propia',40171:'Renta de tercera categoría',40172:'Renta de cuarta categoría',403:'Instituciones públicas (ONP, EsSalud, CONAFOVICER, SCTR)',417:'Administradoras de fondos de pensiones',411:'Remuneraciones por pagar',415:'Beneficios sociales por pagar',421:'Facturas y boletas por pagar',422:'Anticipos a proveedores',424:'Honorarios por pagar',45:'Obligaciones financieras',50:'Capital',602:'Compras: materias primas (materiales de obra)',603:'Compras: materiales auxiliares y suministros',62:'Gastos de personal',631:'Transporte y gastos de viaje',632:'Asesoría y consultoría',634:'Mantenimiento y reparaciones',635:'Alquileres',636:'Servicios básicos',637:'Publicidad',638:'Servicios de contratistas',639:'Otros servicios de terceros',64:'Gastos por tributos',651:'Seguros',654:'Licencias',656:'Suministros',659:'Otros gastos de gestión',7032:'Servicios, venta local',709:'Devoluciones sobre ventas',759:'Otros ingresos de gestión'};
const CTA_COMPRA=[['632','Planos, asesoría y honorarios (632)'],['602','Materiales de construcción (602)'],['638','Mano de obra y contratistas (638)'],['635','Alquiler de equipos o local (635)'],['631','Transporte y viajes (631)'],['603','Útiles y suministros (603)'],['636','Luz, agua, internet, teléfono (636)'],['637','Publicidad (637)'],['634','Mantenimiento y reparación (634)'],['639','Otros servicios (639)'],['651','Seguros (651)'],['654','Licencias de software (654)'],['64','Tasas y derechos municipales (64)'],['33','Equipo o maquinaria, activo fijo (33)'],['659','Otros gastos (659)']];
const DETR=[['0','No aplica'],['12','Planos, diseño o ingeniería: 12%'],['4','Contrato de construcción: 4%'],['10','Alquiler de bienes: 10%']];
const compDe=x=>x.compId&&byId('comprobantes',x.compId)||null;
const signo=c=>c.tipo==='Nota de crédito'?-1:1;
const compPag=c=>suma(S.movimientos.filter(x=>x.compId===c.id),x=>x.monto);
const compNeto=c=>r2(num(c.total)-num(c.ret));
const compSaldo=c=>signo(c)<0?0:Math.max(0,r2(compNeto(c)-compPag(c)));
const compNum=c=>[c.serie,c.numero].filter(Boolean).join('-');
/** Pagado en efectivo por S/ 2,000 o más: SUNAT no acepta el gasto ni el crédito fiscal (Ley 28194, D. Leg. 1529). */
const sinBanca=c=>num(c.total)>=2000&&S.movimientos.some(x=>x.compId===c.id&&x.medio==='Efectivo');
const daCredito=c=>c.libro==='Compra'&&['Factura','Nota de crédito'].includes(c.tipo)&&num(c.igv)>0&&!sinBanca(c);
const deducible=c=>c.libro==='Compra'&&c.tipo!=='Boleta'&&c.tipo!=='Otro'&&!sinBanca(c)&&String(c.cuenta)!=='33';
const costoDe=c=>daCredito(c)?num(c.base):num(c.total);
const movLibres=(libro,actual)=>S.movimientos.filter(x=>x.tipo===(libro==='Venta'?'Ingreso':'Egreso')&&(!compDe(x)||x.compId===actual)&&(libro==='Venta'?['Cobro a cliente','Otro ingreso']:['Costo directo','Costo indirecto','Costo fijo','Costo variable']).includes(x.categoria)).sort((a,b)=>String(b.fecha).localeCompare(a.fecha));

SCH.comprobantes={t:o=>o.libro==='Venta'?'comprobante de venta':'comprobante de compra o gasto',note:'Aquí llevas el control. El comprobante oficial se emite en SUNAT (SOL o tu sistema de facturación).',
 f:o=>{const V_=o.libro==='Venta',saldo=o.id?compSaldo(o):1;return [
  ['fecha','Fecha de emisión','date',1],['tipo','Tipo','select',0,V_?['Factura','Boleta','Nota de crédito']:['Factura','Boleta','Recibo por honorarios','Nota de crédito','Otro']],
  ['serie','Serie','text'],['numero','Número','text'],['ruc',V_?'RUC o DNI del cliente':'RUC del proveedor','text'],['razon',V_?'Cliente':'Proveedor o colaborador','list',1,[...new Set(V_?S.clientes.map(c=>c.nombre):[...S.proveedores.map(p=>p.nombre),...S.comprobantes.filter(c=>c.libro==='Compra').map(c=>c.razon)])]],
  ['concepto','Concepto','text',1],['proyectoId','Proyecto','select',0,pryOpts()],['total','Importe total (S/)','number',1],
  ['afecto','IGV','select',0,['Incluye IGV','Sin IGV (exonerado o inafecto)']],
  ...(V_?[]:[['cuenta','Qué compraste','select',0,CTA_COMPRA],['suspension','¿Tiene suspensión de 4ta? (solo honorarios)','select',0,['No','Sí']]]),
  ['detPct','Detracción (solo facturas de más de S/ 700)','select',0,DETR],
  ...(saldo?[['movId',V_?'Cobro':'Pago','select',0,[['',V_?'Todavía no lo cobro':'Todavía no lo pago'],['nuevo',V_?'Cobrado hoy: regístralo en Caja':'Pagado hoy: regístralo en Caja'],...movLibres(o.libro,o.id).map(x=>[x.id,'Ya está en Caja: '+fdate(x.fecha)+' '+sol0(x.monto)+' '+String(x.concepto||'').slice(0,40)])]],['medioPago','Medio de pago (si se paga hoy)','select',0,lst('medios')]]:[])]},
 pre:(d,prev,id)=>{
  if(!num(d.total))throw ['total','Escribe el importe total'];
  d.ruc=String(d.ruc||'').replace(/\D/g,'');d.serie=String(d.serie||'').toUpperCase();
  if(d.tipo==='Factura'&&!rucOk(d.ruc))throw ['ruc','La factura necesita un RUC válido de 11 dígitos'];
  if(d.ruc.length===11&&!rucOk(d.ruc))throw ['ruc','Ese RUC no es válido: revisa los dígitos'];
  if(d.numero&&S.comprobantes.some(c=>c.id!==id&&c.libro===d.libro&&c.tipo===d.tipo&&c.serie===d.serie&&String(c.numero)===String(d.numero)&&(d.libro==='Venta'||c.ruc===d.ruc)))throw ['numero','Ese comprobante ya está registrado'];
  const rh=d.tipo==='Recibo por honorarios',g=d.afecto==='Incluye IGV'&&!rh&&d.tipo!=='Otro';
  d.base=g?r2(num(d.total)/(1+num(S.cfg.igv)/100)):r2(d.total);d.igv=r2(num(d.total)-d.base);
  d.ret=rh&&num(d.total)>1500&&d.suspension!=='Sí'&&retiene4ta()?r2(num(d.total)*.08):0;
  d.det=d.tipo==='Factura'&&num(d.total)>700?Math.round(num(d.total)*num(d.detPct)/100):0;
  if(d.libro==='Venta')d.cuenta='7032';if(rh)d.cuenta='632';
 },
 post:async(nid,d)=>{
  const mv=d.movId;if(!mv)return;
  await patch('comprobantes',nid,{movId:''});
  if(mv!=='nuevo'){const x=byId('movimientos',mv);if(x&&x.compId!==nid)await patch('movimientos',mv,{compId:nid,comprobante:d.tipo==='Nota de crédito'?'Otro':d.tipo});}
  else{const neto=compSaldo({...d,id:nid}),V_=d.libro==='Venta',base={fecha:hoy(),tipo:V_?'Ingreso':'Egreso',proyectoId:d.proyectoId||'',categoria:V_?'Cobro a cliente':d.proyectoId?'Costo directo':'Costo indirecto',comprobante:d.tipo,compId:nid,cuotaId:d.cuotaId||'',auto:true,creado:new Date().toISOString()};
    const det=Math.min(num(d.det),neto);
    if(neto-det>0)await save('movimientos',null,{...base,concepto:(V_?'Cobro ':'Pago ')+(compNum(d)||d.tipo)+': '+d.concepto,monto:r2(neto-det),medio:d.medioPago});
    if(det>0)await save('movimientos',null,{...base,concepto:'Detracción '+(compNum(d)||d.tipo),monto:det,medio:V_?MEDIOS[2]:d.medioPago==='Efectivo'?MEDIOS[0]:d.medioPago});
  }
 }};
PRE.comprobantes=d=>({libro:d.libro||'Venta',fecha:hoy(),tipo:'Factura',afecto:'Incluye IGV',detPct:d.libro==='Venta'?'12':'0',cuenta:'632'});
/** Dígito verificador del RUC (módulo 11). */
function rucOk(r){if(!/^(10|15|16|17|20)\d{9}$/.test(r))return false;const w=[5,4,3,2,7,6,5,4,3,2];const s=w.reduce((a,x,i)=>a+x*r[i],0);return (11-s%11)%10===+r[10]}

/* ---------- libro diario ---------- */
const ctaCaja=x=>x.medio===MEDIOS[2]?'107':!x.medio||x.medio==='Efectivo'?'101':'104';
/** Asientos de un periodo ('2026-12' o '2026'). Cada línea: [cuenta, debe, haber]. */
function diario(per){
  const A=[];
  for(const c of S.comprobantes){if(!String(c.fecha).startsWith(per))continue;
    const t=num(c.total),n=signo(c)<0;let l;
    if(c.libro==='Venta')l=[['1212',t,0],['40111',0,num(c.igv)],[n?'709':'7032',0,num(c.base)]];
    else if(c.tipo==='Recibo por honorarios')l=[['632',t,0],['40172',0,num(c.ret)],['424',0,compNeto(c)]];
    else l=[[String(c.cuenta||'659'),costoDe(c),0],['40111',daCredito(c)?num(c.igv):0,0],['421',0,t]];
    if(n)l=l.map(([a,d,h])=>[a,h,d]);
    A.push({f:c.fecha,g:`${c.tipo} ${compNum(c)} ${c.razon||''}: ${c.concepto||''}`.replace(/\s+/g,' '),l});}
  const EG={Sueldos:'62','Aportes de planilla':'403','Beneficios sociales':'415','Impuestos: IGV':'40111','Impuestos: renta':'40171','Impuestos: retención de 4ta':'40172','Pago de préstamo':'45','Retiro del dueño':'14'};
  for(const p of S.planillas){if(!String(p.hasta).startsWith(per))continue;const t=plaTot(p),a=plaAporte(p);A.push({f:p.hasta,g:'Planilla del '+fdate(p.desde)+' al '+fdate(p.hasta),l:[['62',t.costo,0],['411',0,t.neto],['403',0,a.pub],['417',0,a.afp],['415',0,t.prov]]})}
  for(const x of S.movimientos){if(!String(x.fecha).startsWith(per))continue;const pl=x.planillaId&&byId('planillas',x.planillaId);
    if(pl&&x.categoria==='Aportes de planilla'){const a=plaAporte(pl);A.push({f:x.fecha,g:x.concepto,l:[['403',a.pub,0],['417',a.afp,0],[ctaCaja(x),0,r2(a.pub+a.afp)]]});continue}
    if(pl){A.push({f:x.fecha,g:x.concepto,l:[['411',num(x.monto),0],[ctaCaja(x),0,num(x.monto)]]});continue}
    const m=num(x.monto),c=compDe(x),k=ctaCaja(x);
    if(x.tipo==='Ingreso')A.push({f:x.fecha,g:x.concepto,l:[[k,m,0],[c?'1212':x.categoria==='Aporte del dueño'?'50':x.categoria==='Préstamo recibido'?'45':x.categoria==='Otro ingreso'?'759':'122',0,m]]});
    else A.push({f:x.fecha,g:x.concepto,l:[[c?(c.tipo==='Recibo por honorarios'?'424':'421'):EG[x.categoria]||(!x.comprobante||x.comprobante==='Sin comprobante'?'659':'422'),m,0],[k,0,m]]});}
  return A.map(a=>({...a,l:a.l.filter(x=>x[1]||x[2])})).filter(a=>a.l.length).sort((a,b)=>String(a.f).localeCompare(b.f)).map((a,i)=>({...a,n:i+1}));
}
function mayor(per){const o={};for(const a of diario(per))for(const [c,d,h] of a.l){(o[c]??={d:0,h:0});o[c].d=r2(o[c].d+d);o[c].h=r2(o[c].h+h)}return Object.entries(o).sort((a,b)=>a[0].localeCompare(b[0])).map(([c,v])=>({c,...v,s:r2(v.d-v.h)}))}
function resultados(per){const Y=mayor(per),t=f=>-suma(Y.filter(x=>f(x.c)),x=>x.s);const ob=suma(S.planillas.filter(p=>p.proyectoId&&String(p.hasta).startsWith(per)),p=>plaTot(p).costo),ing=t(c=>c.startsWith('7')),dir=-t(c=>['602','632','638'].includes(c))+ob,otros=-t(c=>c[0]==='6'&&!['602','632','638'].includes(c))-ob;return {ing:r2(ing),dir:r2(dir),otros:r2(otros),res:r2(ing-dir-otros)}}
const porRegistrar=()=>S.movimientos.filter(x=>!compDe(x)&&(x.categoria==='Cobro a cliente'||x.tipo==='Egreso'&&/^Costo/.test(x.categoria||'')&&x.comprobante&&x.comprobante!=='Sin comprobante'));

/* ---------- vista ---------- */
Object.assign(M,{conTab:'ventas',conPer:hoy().slice(0,7)});
const perOpts=()=>{const y=new Set([hoy().slice(0,4)]),m=new Set(Array.from({length:12},(_,i)=>mesAdd(hoy().slice(0,7),-i)));for(const x of [...S.comprobantes,...S.movimientos])if(/^\d{4}-\d\d/.test(x.fecha||'')){y.add(x.fecha.slice(0,4));m.add(x.fecha.slice(0,7))}return [...[...y].sort().reverse().map(a=>[a,'Todo '+a]),...[...m].sort().reverse().map(a=>[a,mesNom(a)])]};
V.contabilidad=()=>{
  const libros=U.rol!=='Administración';if(!libros&&!['ventas','compras'].includes(M.conTab))M.conTab='ventas';
  const per=M.conPer,R=resultados(per),pend=porRegistrar(),tb=M.conTab,D=S.comprobantes.filter(c=>String(c.fecha).startsWith(per)).sort((a,b)=>String(b.fecha).localeCompare(a.fecha));
  let cuerpo='';
  if(tb==='ventas'||tb==='compras'){const V_=tb==='ventas',L=D.filter(c=>c.libro===(V_?'Venta':'Compra'));
    cuerpo=`<div class="row" style="margin-bottom:10px"><h3 style="margin:0">${V_?'Registro de ventas':'Registro de compras y gastos'}</h3><span class="sp"></span><button class="p" data-new="comprobantes" data-libro="${V_?'Venta':'Compra'}">${V_?'Registrar venta':'Registrar compra'}</button></div>`+
    (L.length?`<table class="stack"><thead><tr><th>Fecha</th><th>Comprobante</th><th>${V_?'Cliente':'Proveedor'}</th><th class="r">Base</th><th class="r">IGV</th><th class="r">Total</th><th>Estado</th><th></th></tr></thead><tbody>${L.map(c=>{const s=signo(c),sa=compSaldo(c);return `<tr><td>${fdate(c.fecha)}</td><td><b>${esc(c.tipo)}</b> ${esc(compNum(c))}<div class="mut">${esc(c.concepto||'')}</div></td><td>${esc(c.razon||'')}<div class="mut">${esc(c.ruc||'')}</div></td><td class="r">${sol(s*num(c.base))}</td><td class="r">${sol(s*num(c.igv))}</td><td class="r"><b>${sol(s*num(c.total))}</b>${num(c.det)?`<div class="mut">detracción ${sol0(c.det)}</div>`:''}${num(c.ret)?`<div class="mut">retención ${sol(c.ret)}</div>`:''}</td><td>${s<0?'':sa?`<span class="tag w">${V_?'Por cobrar':'Por pagar'} ${sol0(sa)}</span>`:`<span class="tag ok">${V_?'Cobrado':'Pagado'}</span>`}${!V_&&num(c.igv)&&!daCredito(c)?'<div class="mut">sin crédito fiscal</div>':''}</td><td class="r"><button class="s" data-edit="comprobantes" data-id="${esc(c.id)}">Editar</button></td></tr>`}).join('')}</tbody><tfoot><tr><td colspan="3"><b>Total</b></td><td class="r"><b>${sol(suma(L,c=>signo(c)*num(c.base)))}</b></td><td class="r"><b>${sol(suma(L,c=>signo(c)*num(c.igv)))}</b></td><td class="r"><b>${sol(suma(L,c=>signo(c)*num(c.total)))}</b></td><td colspan="2"></td></tr></tfoot></table>`:vacio('Sin comprobantes en este periodo.'));
  }else if(tb==='diario'){const A=diario(per);
    cuerpo='<h3>Libro diario</h3>'+(A.length?`<div class="scroll"><table><thead><tr><th>N.º</th><th>Fecha</th><th>Cuenta</th><th class="r">Debe</th><th class="r">Haber</th></tr></thead><tbody>${A.map(a=>a.l.map(([c,d,h],i)=>`<tr><td>${i?'':a.n}</td><td>${i?'':fdate(a.f)}</td><td>${h?'&emsp;':''}${c} ${esc(CTA[c]||'')}${i===a.l.length-1?`<div class="mut">${esc(a.g||'')}</div>`:''}</td><td class="r">${d?sol(d):''}</td><td class="r">${h?sol(h):''}</td></tr>`).join('')).join('')}</tbody><tfoot><tr><td colspan="3"><b>Total</b></td><td class="r"><b>${sol(suma(A,a=>suma(a.l,x=>x[1])))}</b></td><td class="r"><b>${sol(suma(A,a=>suma(a.l,x=>x[2])))}</b></td></tr></tfoot></table></div>`:vacio('Sin asientos en este periodo.'));
  }else if(tb==='balance'){const Y=mayor(per);
    cuerpo='<h3>Balance de comprobación</h3>'+(Y.length?`<div class="scroll"><table><thead><tr><th>Cuenta</th><th class="r">Debe</th><th class="r">Haber</th><th class="r">Saldo deudor</th><th class="r">Saldo acreedor</th></tr></thead><tbody>${Y.map(x=>`<tr><td>${x.c} ${esc(CTA[x.c]||'')}</td><td class="r">${sol(x.d)}</td><td class="r">${sol(x.h)}</td><td class="r">${x.s>0?sol(x.s):''}</td><td class="r">${x.s<0?sol(-x.s):''}</td></tr>`).join('')}</tbody></table></div><p class="note">Solo suma los movimientos del periodo elegido, sin saldos anteriores.</p>`:vacio('Sin movimientos en este periodo.'));
  }else cuerpo=`<h3>Estado de resultados</h3><div class="calc" style="max-width:560px"><div><span>Ventas sin IGV y otros ingresos</span><b>${sol(R.ing)}</b></div><div><span>Costos de proyectos: materiales, honorarios, contratistas y planilla de obra</span><b>− ${sol(R.dir)}</b></div><div><span>Utilidad bruta</span><b>${sol(R.ing-R.dir)}</b></div><div><span>Gastos de la empresa</span><b>− ${sol(R.otros)}</b></div><div class="t"><span>Resultado antes de impuestos</span><span>${sol(R.res)}</span></div></div><p class="note">Se calcula con lo facturado en el periodo, aunque todavía no se cobre. Tu contador agrega depreciación y ajustes de cierre.</p>`;
  return band('Contabilidad','Ventas, compras y libro diario con el plan contable peruano, listos para tu contador.',`<div class="kpis">${kpi('Ventas sin IGV',sol0(R.ing))}${libros?kpi('Costos y gastos',sol0(R.dir+R.otros))+kpi('Resultado',sol0(R.res),'g'):''}${kpi('Pagos por sustentar',pend.length)}</div>`)+
  `<main>${srvNota()}<div class="row" style="margin-bottom:12px"><label for="conPer" style="margin:0">Periodo</label><select id="conPer" data-msel="conPer" style="width:auto">${opt(perOpts(),per)}</select><span class="sp"></span>${libros?'<button class="g" id="conXls">Descargar Excel para el contador</button>':''}</div>
  ${tabs('conTab',[['ventas','Ventas'],['compras','Compras'],...(libros?[['diario','Libro diario'],['balance','Balance'],['resultados','Resultados']]:[])])}<section class="card">${cuerpo}</section>
  ${pend.length?`<section class="card sec"><h3>Dinero en Caja sin comprobante registrado</h3><p class="mut" style="margin-top:0">Registra el comprobante y elige «Ya está en Caja» para enlazarlos.</p>${pend.slice(0,12).map(x=>`<div class="chk"><span class="sp">${fdate(x.fecha)} · ${esc(x.concepto)} · <b>${sol(x.monto)}</b></span><button class="s" data-compmov="${esc(x.id)}">Registrar comprobante</button></div>`).join('')}${pend.length>12?`<p class="mut">Y ${pend.length-12} más.</p>`:''}</section>`:''}
  <p class="note">Es un control para ti y tu contador. No reemplaza los registros electrónicos de SUNAT (SIRE) ni su revisión.</p></main>`;
};

/* ---------- Excel (.xlsx) sin librerías ---------- */
function xlsx(hojas){
  const X=v=>String(v??'').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const col=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s};
  const hoja=R=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${R[0].map((_,i)=>`<col min="${i+1}" max="${i+1}" width="${Math.min(45,Math.max(11,...R.map(r=>String(r[i]??'').length+2)))}" customWidth="1"/>`).join('')}</cols><sheetData>${R.map((r,i)=>`<row r="${i+1}">${r.map((v,j)=>typeof v==='number'?`<c r="${col(j)}${i+1}" s="2"><v>${v}</v></c>`:`<c r="${col(j)}${i+1}" t="inlineStr" s="${i?0:1}"><is><t xml:space="preserve">${X(v)}</t></is></c>`).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const ns='http://schemas.openxmlformats.org',H='<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
  const F=[['[Content_Types].xml',`${H}<Types xmlns="${ns}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${hojas.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`],
  ['_rels/.rels',`${H}<Relationships xmlns="${ns}/package/2006/relationships"><Relationship Id="rId1" Type="${ns}/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
  ['xl/workbook.xml',`${H}<workbook xmlns="${ns}/spreadsheetml/2006/main" xmlns:r="${ns}/officeDocument/2006/relationships"><sheets>${hojas.map(([n],i)=>`<sheet name="${X(n)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`],
  ['xl/_rels/workbook.xml.rels',`${H}<Relationships xmlns="${ns}/package/2006/relationships">${hojas.map((_,i)=>`<Relationship Id="rId${i+1}" Type="${ns}/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${hojas.length+1}" Type="${ns}/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
  ['xl/styles.xml',`${H}<styleSheet xmlns="${ns}/spreadsheetml/2006/main"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF13213F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf/><xf fontId="1" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="4" applyNumberFormat="1"/></cellXfs></styleSheet>`],
  ...hojas.map(([,R],i)=>[`xl/worksheets/sheet${i+1}.xml`,hoja(R)])];
  // zip sin compresión
  const T=Array.from({length:256},(_,n)=>{for(let k=0;k<8;k++)n=n&1?0xEDB88320^n>>>1:n>>>1;return n>>>0}),crc=b=>{let c=~0;for(const x of b)c=T[(c^x)&255]^c>>>8;return ~c>>>0};
  const en=new TextEncoder(),P=[],C=[];let off=0;
  const cab=(sig,campos)=>{const b=new Uint8Array(4+campos.reduce((a,x)=>a+x[0],0)),v=new DataView(b.buffer);v.setUint32(0,sig,true);let p=4;for(const [n,x] of campos){n===2?v.setUint16(p,x,true):v.setUint32(p,x,true);p+=n}return b};
  for(const [n,t] of F){const nb=en.encode(n),d=en.encode(t),k=[[2,20],[2,2048],[2,0],[2,0],[2,0x5c21],[4,crc(d)],[4,d.length],[4,d.length],[2,nb.length],[2,0]];
    const l=cab(0x04034b50,k);P.push(l,nb,d);C.push(cab(0x02014b50,[[2,20],...k,[2,0],[2,0],[2,0],[4,0],[4,off]]),nb);off+=l.length+nb.length+d.length}
  const cs=C.reduce((a,b)=>a+b.length,0);
  return new Blob([...P,...C,cab(0x06054b50,[[2,0],[2,0],[2,F.length],[2,F.length],[4,cs],[4,off],[2,0]])],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
const TDOC={Factura:'01',Boleta:'03','Nota de crédito':'07','Recibo por honorarios':'02',Otro:'00'};
function libroExcel(per){
  const reg=l=>S.comprobantes.filter(c=>c.libro===l&&String(c.fecha).startsWith(per)).sort((a,b)=>String(a.fecha).localeCompare(b.fecha));
  const f=(L,V_)=>[['Fecha','Tipo','Serie','Número','RUC o DNI','Nombre o razón social','Concepto','Base imponible','No gravado','IGV','Total','Detracción',...(V_?[]:['Retención 4ta','Cuenta','Da crédito fiscal'])],...L.map(c=>{const s=signo(c),g=num(c.igv)>0;return [fdate(c.fecha),TDOC[c.tipo]||'00',c.serie||'',String(c.numero||''),c.ruc||'',c.razon||'',c.concepto||'',g?s*num(c.base):0,g?0:s*num(c.base),s*num(c.igv),s*num(c.total),num(c.det),...(V_?[]:[num(c.ret),String(c.cuenta||''),daCredito(c)?'Sí':'No'])]})];
  return [['Ventas',f(reg('Venta'),true)],['Compras',f(reg('Compra'))],['Libro diario',[['Asiento','Fecha','Cuenta','Nombre de la cuenta','Glosa','Debe','Haber'],...diario(per).flatMap(a=>a.l.map(([c,d,h])=>[String(a.n),fdate(a.f),c,CTA[c]||'',a.g||'',d,h]))]],
  ['Balance',[['Cuenta','Nombre','Debe','Haber','Saldo deudor','Saldo acreedor'],...mayor(per).map(x=>[x.c,CTA[x.c]||'',x.d,x.h,Math.max(0,x.s),Math.max(0,-x.s)])]],
  ['Impuestos',[['Periodo','Ventas sin IGV','IGV ventas','IGV compras','Saldo a favor anterior','IGV a pagar','Renta mensual','Retención 4ta','Vence'],...taxMeses().filter(m=>m.p.startsWith(per)).map(m=>[mesNom(m.p),m.base,m.deb,m.cre,m.antes,m.igv,m.renta,m.ret,m.vence?fdate(m.vence):''])]],
  ['Caja',[['Fecha','Tipo','Proyecto','Categoría','Concepto','Medio','Comprobante','Monto'],...S.movimientos.filter(x=>String(x.fecha).startsWith(per)).sort((a,b)=>String(a.fecha).localeCompare(b.fecha)).map(x=>[fdate(x.fecha),x.tipo,pryLabel(x.proyectoId),x.categoria||'',x.concepto||'',x.medio||'',x.comprobante||'',num(x.monto)])]]];
}
function bajar(blob,fn){const u=URL.createObjectURL(blob),l=document.createElement('a');l.href=u;l.download=fn;document.body.appendChild(l);l.click();l.remove();setTimeout(()=>URL.revokeObjectURL(u),2000);toast('Descargado: '+fn)}
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;
  if(b.id==='conXls'){bajar(xlsx(libroExcel(M.conPer)),'COPRIFAT_contabilidad_'+M.conPer+'.xlsx');return}
  if(b.dataset.compmov){const x=byId('movimientos',b.dataset.compmov),V_=x.tipo==='Ingreso',c=V_?byId('clientes',pry(x.proyectoId)?.clienteId)||{}:{};
    openForm('comprobantes',null,{...PRE.comprobantes({libro:V_?'Venta':'Compra'}),fecha:x.fecha,tipo:!V_&&['Boleta','Factura','Recibo por honorarios','Otro'].includes(x.comprobante)?x.comprobante:V_&&!/^\d{11}$/.test(c.documento||'')?'Boleta':'Factura',concepto:x.concepto,proyectoId:x.proyectoId||'',total:num(x.monto),razon:c.nombre||'',ruc:c.documento||'',cuotaId:x.cuotaId||'',movId:x.id})}
});
document.addEventListener('change',e=>{const k=e.target.dataset.msel;if(k){M[k]=e.target.value;render()}});
