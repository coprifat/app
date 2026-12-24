/* COPRIFAT · Impuestos y normas. Reglas revisadas el 23/12/2026; cada una con su fuente en la pestaña Normas. */
const REG={RMT:'Régimen MYPE Tributario (RMT)',RER:'Régimen Especial (RER)',RG:'Régimen General',NRUS:'Nuevo RUS (solo persona natural)'};
const UIT={2026:5500};                       // D.S. 301-2025-EF
const trib=()=>({regimen:'RMT',ruc:'',saldoIgv:0,coef:0,bc:'No',...ajuste('tributario')});
const uitDe=y=>num(montos()['uit'+y])||num(trib()['uit'+y])||UIT[y]||UIT[2026];
const uitConf=y=>!!(num(montos()['uit'+y])||num(trib()['uit'+y])||UIT[y]);
const retiene4ta=()=>['RMT','RG'].includes(trib().regimen);

/* Vencimiento mensual: 11.º a 17.º día hábil del mes siguiente según el último dígito del RUC (R.S. 281-2022/SUNAT) */
function feriados(y){
  const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451),t=h+l-7*m+114;
  const pas=y+'-'+String(Math.floor(t/31)).padStart(2,'0')+'-'+String(t%31+1).padStart(2,'0');
  return new Set([...['01-01','05-01','06-07','06-29','07-23','07-28','07-29','08-06','08-30','10-08','11-01','12-08','12-09','12-25'].map(x=>y+'-'+x),isoAdd(pas,-3),isoAdd(pas,-2)]);
}
function venceSunat(per,dig,bc){
  const sig=mesAdd(per,1),fer=feriados(+sig.slice(0,4)),n=bc?17:[11,12,13,13,14,14,15,15,16,16][dig];
  let f=sig+'-01',k=0;for(;;f=isoAdd(f,1)){const w=new Date(f+'T00:00Z').getUTCDay();if(w&&w<6&&!fer.has(f)&&++k===n)return f}
}

/** Un registro por mes, desde el primer comprobante hasta el mes actual, arrastrando el saldo a favor de IGV. */
function taxMeses(){
  const T=trib(),h=hoy().slice(0,7),ps=S.comprobantes.map(c=>String(c.fecha).slice(0,7)).filter(p=>/^\d{4}-\d\d$/.test(p)&&p<=h).sort();
  let p=ps[0]||h,saldo=num(T.saldoIgv),acum=0,y='';const R=[],dig=T.ruc?+T.ruc.slice(-1):null;
  for(;p<=h;p=mesAdd(p,1)){
    if(p.slice(0,4)!==y){y=p.slice(0,4);acum=0}
    const C=S.comprobantes.filter(c=>String(c.fecha).startsWith(p)),ve=C.filter(c=>c.libro==='Venta'),co=C.filter(c=>c.libro==='Compra');
    const base=suma(ve,c=>signo(c)*num(c.base)),bruto=suma(ve,c=>signo(c)*num(c.total)),compras=suma(co,c=>signo(c)*num(c.total));acum=r2(acum+base);
    let deb=suma(ve,c=>signo(c)*num(c.igv)),cre=suma(co.filter(daCredito),c=>signo(c)*num(c.igv)),antes=saldo,igv=0,renta=0,tasa=0,cuota=0;
    if(T.regimen==='NRUS'){deb=cre=antes=0;const x=Math.max(bruto,compras);cuota=x>8000?0:x>5000?50:20}
    else{const n=r2(deb-cre-saldo);igv=Math.max(0,n);saldo=Math.max(0,-n);
      tasa=T.regimen==='RER'?1.5:T.regimen==='RMT'&&acum<=300*uitDe(y)?1:Math.max(1.5,num(T.coef));renta=Math.max(0,r2(base*tasa/100))}
    // la retención se declara en el mes en que se paga el recibo
    const ret=suma(S.comprobantes.filter(c=>num(c.ret)&&S.movimientos.some(x=>x.compId===c.id&&String(x.fecha).startsWith(p))),c=>c.ret);
    const pag=cat=>suma(S.movimientos.filter(x=>x.categoria===cat&&x.periodo===p),x=>x.monto);
    R.push({p,base,bruto,compras,acum,deb,cre,antes,igv,saldo:T.regimen==='NRUS'?0:saldo,tasa,renta,cuota,ret,pIgv:pag('Impuestos: IGV'),pRenta:pag('Impuestos: renta'),pRet:pag('Impuestos: retención de 4ta'),vence:dig===null?'':venceSunat(p,dig,T.bc==='Sí')});
  }
  return R;
}
const taxDebe=m=>r2(Math.max(0,m.igv-m.pIgv)+Math.max(0,m.renta+m.cuota-m.pRenta)+Math.max(0,m.ret-m.pRet));
function taxAnual(y){
  const T=trib(),L=S.comprobantes.filter(c=>String(c.fecha).startsWith(y)),ing=suma(L.filter(c=>c.libro==='Venta'),c=>signo(c)*num(c.base));
  const gas=r2(suma(L.filter(deducible),c=>signo(c)*costoDe(c))+suma(S.movimientos.filter(x=>x.categoria==='Sueldos'&&!x.planillaId&&String(x.fecha).startsWith(y)),x=>x.monto)+suma(S.planillas.filter(p=>String(p.hasta).startsWith(y)),p=>plaTot(p).costo));
  const no=suma(L.filter(c=>c.libro==='Compra'&&!deducible(c)&&String(c.cuenta)!=='33'),c=>signo(c)*num(c.total)),u=Math.max(0,r2(ing-gas)),t=15*uitDe(y);
  const imp=T.regimen==='RMT'?r2(Math.min(u,t)*.1+Math.max(0,u-t)*.295):T.regimen==='RG'?r2(u*.295):0,pc=suma(taxMeses().filter(m=>m.p.startsWith(y)),m=>m.renta);
  return {ing,gas,no,u,imp,pc,falta:r2(imp-pc)};
}
const taxResumen=()=>{const T=trib(),m=taxMeses().slice(-2);return {regimen:REG[T.regimen],tiene_ruc:!!T.ruc,meses:m.map(x=>({mes:mesNom(x.p),igv:x.igv,renta:r2(x.renta+x.cuota),retencion_4ta:x.ret,vence:x.vence}))}};
const detSaldo=()=>r2(suma(S.movimientos.filter(x=>x.medio===MEDIOS[2]),x=>x.tipo==='Ingreso'?num(x.monto):-num(x.monto)));

SCH.ajustes={t:'datos tributarios',f:()=>{return [['ruc','RUC (déjalo vacío si aún no lo tienes)','text'],['regimen','Régimen','select',0,Object.entries(REG)],['saldoIgv','Saldo a favor de IGV antes de usar la app (S/)','number'],['coef','Coeficiente de renta en % (si tu contador lo calculó)','number'],['bc','¿Eres Buen Contribuyente?','select',0,['No','Sí']]]},
 pre:d=>{d.ruc=String(d.ruc||'').replace(/\D/g,'');if(d.ruc&&!rucOk(d.ruc))throw ['ruc','Ese RUC no es válido: revisa los 11 dígitos'];if(d.ruc.startsWith('20')&&d.regimen==='NRUS')throw ['regimen','El Nuevo RUS es solo para personas naturales']}};

M.taxPer='';
V.impuestos=()=>{
  const T=trib(),R=taxMeses(),m=R.find(x=>x.p===M.taxPer)||R.slice(0,-1).reverse().find(x=>taxDebe(x)>0)||R[R.length-1],y=m.p.slice(0,4),A=taxAnual(y),nr=T.regimen==='NRUS',U=uitDe(y),dSal=detSaldo();
  const L=R.filter(x=>x.p.startsWith(y)).reverse(),cerrado=m.p<hoy().slice(0,7);
  const fila=(l,mo,pg,cat)=>`<div><span>${l}${pg?` <span class="mut">pagado ${sol(pg)}</span>`:''}</span><span class="row"><b>${sol(mo)}</b>${mo-pg>0.009&&cerrado?`<button class="s" data-taxpay="${cat}" data-monto="${r2(mo-pg)}" data-per="${m.p}">Registrar pago</button>`:''}</span></div>`;
  return band('Impuestos','Cuánto separar cada mes para SUNAT y cuándo vence. Se calcula con lo que registras en Contabilidad.',
  `<div class="kpis">${kpi('A pagar por '+mesNom(m.p),sol0(taxDebe(m)),'g')}${kpi('Vence',m.vence?fdate(m.vence):'Falta tu RUC')}${kpi('Ventas del año sin IGV',sol0(A.ing))}${kpi('Fondo de detracciones',sol0(dSal))}</div>`)+
  `<main>${srvNota()}${T.ruc?'':`<div class="alert"><b>Aún no registras tu RUC.</b> Hasta que la empresa lo tenga, estos montos son una simulación en el ${esc(REG[T.regimen])}. Cuando lo tengas, ponlo en «Datos tributarios» y verás tus fechas exactas.</div>`}
  ${uitConf(y)?'':`<div class="alert">La UIT ${y} no está registrada: se usa S/ ${U}. El dueño la escribe en Empresa › Ajustes.</div>`}
  <div class="g2"><section class="card"><div class="row"><h3 style="margin:0">Mes</h3><select data-msel="taxPer" aria-label="Mes" style="width:auto">${opt(R.slice().reverse().map(x=>[x.p,mesNom(x.p)]),m.p)}</select><span class="sp"></span><button class="s" id="taxCfg">Datos tributarios</button></div>
  <div class="calc" style="margin-top:12px">${nr?fila('Cuota mensual del Nuevo RUS',m.cuota,m.pRenta,'Impuestos: renta')+(Math.max(m.bruto,m.compras)>8000?'<div style="color:var(--bad)">Pasaste S/ 8,000 en el mes: ya no corresponde el Nuevo RUS. Habla con tu contador.</div>':''):
  `<div><span>IGV de tus ventas</span><b>${sol(m.deb)}</b></div><div><span>IGV de tus compras con factura</span><b>− ${sol(m.cre)}</b></div>${m.antes?`<div><span>Saldo a favor anterior</span><b>− ${sol(m.antes)}</b></div>`:''}${fila('<b>IGV a pagar</b>',m.igv,m.pIgv,'Impuestos: IGV')}${m.saldo?`<div><span>Saldo a favor para el próximo mes</span><b>${sol(m.saldo)}</b></div>`:''}${fila(`<b>Renta mensual</b> (${m.tasa}% de ${sol0(m.base)})`,m.renta,m.pRenta,'Impuestos: renta')}`}
  ${m.ret||m.pRet?fila('<b>Retenciones de honorarios</b> (8%)',m.ret,m.pRet,'Impuestos: retención de 4ta'):''}<div class="t"><span>Falta pagar</span><span>${sol(taxDebe(m))}</span></div></div>
  <p class="note">${cerrado?'':'El mes todavía no termina: el monto puede cambiar. '}${m.vence?'Vence el '+fdate(m.vence)+' según la regla de SUNAT; confirma la fecha en el cronograma oficial.':''} La declaración se presenta aunque no hayas tenido ventas.</p></section>
  <section class="card"><h3>Renta anual ${y} estimada</h3>${['RER','NRUS'].includes(T.regimen)?`<p>En el ${esc(REG[T.regimen])} no hay declaración anual de renta: pagas solo cada mes.</p>`:`<div class="calc"><div><span>Ventas sin IGV</span><b>${sol(A.ing)}</b></div><div><span>Gastos con sustento</span><b>− ${sol(A.gas)}</b></div><div><span>Ganancia</span><b>${sol(A.u)}</b></div><div><span>${T.regimen==='RMT'?`10% hasta ${sol0(15*U)}, 29.5% por el exceso`:'29.5% de la ganancia'}</span><b>${sol(A.imp)}</b></div><div><span>Pagos mensuales a cuenta</span><b>− ${sol(A.pc)}</b></div><div class="t"><span>${A.falta<0?'A tu favor':'Por regularizar'}</span><span>${sol(Math.abs(A.falta))}</span></div></div>${A.no>0?`<div class="alert" style="margin-top:12px">Tienes ${sol(A.no)} en gastos que SUNAT normalmente no acepta: boletas o pagos en efectivo de S/ 2,000 o más. Pide factura y paga por banco.</div>`:''}<p class="note">No incluye depreciación, pérdidas de años anteriores ni ajustes del contador.</p>`}</section></div>
  <section class="card sec"><h3>Meses de ${y}</h3><table class="stack"><thead><tr><th>Mes</th><th class="r">Ventas sin IGV</th><th class="r">${nr?'Cuota':'IGV'}</th><th class="r">Renta</th><th class="r">Retenciones</th><th>Vence</th><th>Estado</th></tr></thead><tbody>${L.map(x=>`<tr><td><b>${mesNom(x.p)}</b></td><td class="r">${sol(x.base)}</td><td class="r">${sol(nr?x.cuota:x.igv)}</td><td class="r">${sol(x.renta)}</td><td class="r">${sol(x.ret)}</td><td>${x.vence?fdate(x.vence):'—'}</td><td>${x.p>=hoy().slice(0,7)?'<span class="tag">En curso</span>':taxDebe(x)<.01?'<span class="tag ok">Al día</span>':T.ruc&&days(x.vence)<0?'<span class="tag b">Vencido</span>':'<span class="tag w">Por pagar</span>'}</td></tr>`).join('')}</tbody></table>
  <p class="note">Es una estimación para que separes el dinero a tiempo. La declaración oficial la haces tú o tu contador en SUNAT. <a href="#normas">Ver las reglas y sus fuentes</a>.</p></section></main>`;
};
ALERTAS.push(()=>trib().ruc?taxMeses().filter(m=>m.p<hoy().slice(0,7)&&m.vence&&days(m.vence)<=7&&taxDebe(m)>0).map(m=>{const d=days(m.vence);return [d<0?'b':'',`SUNAT ${mesNom(m.p)}: ${sol(taxDebe(m))}, ${d<0?'venció el':'vence el'} ${fdate(m.vence)}`]}):[]);
EVENTOS.push(()=>{const T=trib();if(!T.ruc)return [];const h=hoy().slice(0,7),deu=taxMeses().filter(m=>m.p<h&&taxDebe(m)>0).map(m=>m.p);return [...new Set([...deu,...Array.from({length:12},(_,i)=>mesAdd(h,i-1))])].filter(p=>p>=h||deu.includes(p)).map(p=>({f:venceSunat(p,+T.ruc.slice(-1),T.bc==='Sí'),t:'SUNAT: declarar '+mesNom(p),c:'b',go:'impuestos'}))});

const G='https://orientacion.sunat.gob.pe/',NORMAS=[
 ['Impuestos',[
  ['IGV: 18% en total','Se paga cada mes: IGV de tus ventas menos IGV de tus compras con factura. Desde 2026 cambia el reparto interno entre IGV y municipalidades, pero el total sigue en 18%.',G+'node/1114'],
  ['Régimen MYPE Tributario','Para ingresos de hasta 1,700 UIT al año. Renta mensual de 1% hasta 300 UIT; después, 1.5% o tu coeficiente, el mayor. Renta anual: 10% hasta 15 UIT de ganancia y 29.5% por el exceso.',G+'node/1114'],
  ['Otros regímenes','RER: 1.5% mensual, hasta S/ 525,000 al año, sin declaración anual. Nuevo RUS: cuota de S/ 20 o S/ 50, solo personas naturales y sin facturas. General: 29.5% anual.','https://emprender.sunat.gob.pe/ruc/regimenes-tributarios-mype/regimenes-tributarios'],
  ['UIT 2026: S/ 5,500','El valor de 2027 todavía no estaba publicado al revisar esta página. Cuando salga, escríbelo en Empresa › Ajustes.','https://peruigvcalculadora.com/uit-2027-peru/'],
  ['Fechas de vencimiento','Entre el 11.º y el 17.º día hábil del mes siguiente, según el último dígito del RUC (R.S. 281-2022/SUNAT). La app las calcula; confírmalas con el cronograma oficial.','https://microapps.pe/cronograma-sunat/']]],
 ['Comprobantes y pagos',[
  ['Detracciones','En facturas de más de S/ 700: 12% en arquitectura e ingeniería (planos) y 4% en contratos de construcción. El cliente lo deposita en tu cuenta del Banco de la Nación y ese dinero sirve para pagar impuestos.',G+'3142-03-en-la-prestacion-de-servicios-empresas'],
  ['Cuándo nace el IGV en una obra','Con lo primero que ocurra: emitir el comprobante, recibir un pago total o parcial, o la valorización periódica.','https://www.sunat.gob.pe/legislacion/oficios/2014/informe-oficios/i048-2014-5D0000.pdf'],
  ['Pagos desde S/ 2,000 o US$ 500','Deben hacerse por banco. En efectivo pierdes el gasto y el crédito fiscal.','https://emprender.sunat.gob.pe/comprobantes-libros/comprobantes-pago/bancarizacion'],
  ['Recibos por honorarios','Si superan S/ 1,500, la empresa que es agente de retención retiene 8% y lo paga a SUNAT, salvo que la persona tenga suspensión.','https://personas.sunat.gob.pe/trabajador-independiente/declaracion-pago']]],
 ['Contabilidad',[
  ['Libros en el RMT','Hasta 300 UIT de ingresos: registro de ventas, registro de compras y libro diario simplificado. Entre 300 y 500 UIT: libro diario y libro mayor.','https://emprender.sunat.gob.pe/comprobantes-libros/registros-libros-electronicos/libros-registros-contables-obligatorios'],
  ['SIRE','Los registros de ventas y compras se llevan en el sistema electrónico de SUNAT. Si la obligación nace ahora, empieza el primer día del tercer mes siguiente.','https://cpe.sunat.gob.pe/node/131'],
  ['Plan contable','La app usa el PCGE modificado 2019. El nuevo PCGE 2026 será obligatorio desde el 1 de enero de 2028.','https://yo-facturo.com/blog/plan-contable-general-empresarial-pcge-peru/']]],
 ['Personal y planilla',[
  ['Sueldo mínimo y pensiones','La remuneración mínima es S/ 1,230 desde el 1 de octubre de 2026 (D.S. 015-2026-TR). Subirá a S/ 1,300 cuando otro decreto fije la fecha, en el primer semestre de 2027. ONP: 13%. AFP: 10% más comisión y prima de seguro (1.37%). La empresa paga 9% a EsSalud.','https://calculadoras.tsdfact.com/'],
  ['Construcción civil 2026','Jornal por día: operario S/ 89.30, oficial S/ 69.75, peón S/ 62.80. Se suma dominical, BUC (32% o 30%) y movilidad de S/ 8.60. Desde el 1 de enero de 2027: S/ 93.30, S/ 72.85 y S/ 65.60, con movilidad de S/ 9.50.','https://www.capeco.org/descargas/CC2026/CAPECO_FTCCP_Remuneraciones%202026_%20FV.pdf'],
  ['Obras pequeñas','El régimen de construcción civil no se aplica a obras cuyo costo no pase de 50 UIT cada una (D. Leg. 727, art. 12). Ahí el jornal se acuerda bajo el régimen común.',''],
  ['Micro y pequeña empresa','Con registro REMYPE. Micro (hasta 150 UIT): 15 días de vacaciones y SIS. Pequeña (hasta 1,700 UIT): además, dos gratificaciones de medio sueldo y CTS de 15 días por año.','']]],
 ['Seguridad en obra',[
  ['Supervisor o comité','Con menos de 20 trabajadores se nombra un supervisor de seguridad; con 20 o más, un comité. Mínimo cuatro capacitaciones al año.',''],
  ['Seguro SCTR','El empleador debe contratar el seguro complementario de trabajo de riesgo para las actividades de riesgo. Confirma con tu aseguradora la cobertura de tu obra.','https://elperuano.pe/174907'],
  ['Plan de seguridad','Cada obra necesita su plan de seguridad y salud según la norma G.050 del RNE.','']]],
 ['Licencias de construcción',[
  ['Modalidad A','Vivienda unifamiliar de hasta 120 m², si es la única construcción del lote. Lleva planos y memorias firmados por los profesionales. La licencia dura 36 meses.','https://www.gob.pe/63946-obtener-licencia-de-edificacion-de-modalidad-a-en-la-municipalidad-para-construccion-de-una-vivienda-unifamiliar?child=44365'],
  ['Requisitos y tasas locales','Cada municipalidad tiene su TUPA. Confirma requisitos y costos en Puno, Juliaca o donde esté el terreno antes de cotizar.','']]]];
V.normas=()=>band('Normas que usa la app','Reglas peruanas revisadas el 23/12/2026, con su fuente. Las leyes cambian: confirma con tu contador antes de decidir.')+
  `<main><div class="g2">${NORMAS.map(([t,L])=>`<section class="card"><h3>${t}</h3>${L.map(([a,b,u])=>`<p><b>${a}</b><br>${b}${u?` <a href="${u}" target="_blank" rel="noopener">Fuente</a>`:''}</p>`).join('')}</section>`).join('')}</div></main>`;
document.addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;const d=b.dataset;
  if(b.id==='taxCfg'){const has=byId('ajustes','tributario');if(has)openForm('ajustes','tributario');else openForm('ajustes',null,{...trib(),id:'tributario'});return}
  if(d.taxpay)openForm('movimientos',null,{fecha:hoy(),tipo:'Egreso',categoria:d.taxpay,concepto:d.taxpay.replace('Impuestos: ','Pago de ')+' de '+mesNom(d.per),monto:num(d.monto),comprobante:'Otro',medio:MEDIOS[0],periodo:d.per});
});
