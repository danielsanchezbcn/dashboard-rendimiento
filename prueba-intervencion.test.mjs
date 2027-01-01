// «Specific Intervention Proposal» (12/12/2026). Lo que se vigila aquí:
//   · que las filas salgan del CATÁLOGO y no de una lista escrita a mano, con «Movement Profile» fijo delante;
//   · que la clave de cada fila sea el ID de la manifestación, para que renombrarla NO pierda el texto que el usuario escribió;
//   · que el troceado de negritas no se coma texto y que, con un asterisco suelto, devuelva la línea tal cual en vez de adivinar;
//   · que el color de cada cualidad sea el medido en sus imágenes, incluido el naranja de Explosive que viene del diagrama de Venn;
//   · que guardar no deje filas vacías y que la auditoría no guarde el texto.
import { filasIntervencion, trocearNegritas, partesEtiqueta, colorDe, guardarIntervencion, leerIntervencion, fusionarIntervencion,
  COLOR_SIN_ASIGNAR, CLAVE_MOVIMIENTO, TITULO_MOVIMIENTO, ETIQUETA_BASE, lineasDeficit, textosAutomaticos, aplicaAutomatico } from './intervencion.js';
import { esManifestacionBase } from './catalogo.js';

let failed = 0;
const check = (n, ok, d = '') => { console.log(`${ok ? 'OK  ' : 'FAIL'} ${n} ${ok ? '' : d}`); if (!ok) failed++; };

// ---- Filas a partir del catálogo -----------------------------------------------------------------------------------------------------------
const CAT = {
  manifestations: [
    { id: 4, name: 'Reactive Strength', blockKey: 'fuerza', order: 4 },
    { id: 1, name: 'Max Isometric Strength', blockKey: 'fuerza', order: 1 },
    { id: 5, name: 'Explosive Strength', blockKey: 'fuerza', order: 5 },
    { id: 2, name: 'Heavy Dynamic Strength', blockKey: 'fuerza', order: 2 },
    { id: 3, name: 'Fast Dynamic Strength', blockKey: 'fuerza', order: 3 },
    { id: 9, name: 'Jurdan Test', blockKey: 'nme', order: 1 },
    { id: 10, name: 'Retirada', blockKey: 'fuerza', order: 6, archived: true },
  ],
};
const filas = filasIntervencion(CAT);
check('seis filas: Movement Profile y las cinco manifestaciones de fuerza', filas.length === 6, String(filas.length));
check('Movement Profile va la primera y es fija', filas[0].clave === CLAVE_MOVIMIENTO && filas[0].nombre === TITULO_MOVIMIENTO);
check('las manifestaciones van en el orden del catálogo', filas.slice(1).map((f) => f.nombre).join('|')
  === 'Max Isometric Strength|Heavy Dynamic Strength|Fast Dynamic Strength|Reactive Strength|Explosive Strength', filas.map((f) => f.nombre).join('|'));
check('las manifestaciones de NME no entran', !filas.some((f) => f.nombre === 'Jurdan Test'));
check('una manifestación archivada no entra', !filas.some((f) => f.nombre === 'Retirada'));
// La clave es el ID: es lo que permite renombrar una manifestación sin perder el texto escrito.
check('la clave de cada fila es el ID de la manifestación', filas[1].clave === 'm1' && filas[5].clave === 'm5', filas[1].clave);
const renombrado = filasIntervencion({ manifestations: [{ id: 1, name: 'Maximal Isometric Strength', blockKey: 'fuerza', order: 1 }] });
check('renombrar la manifestación NO cambia su clave', renombrado[1].clave === 'm1', renombrado[1].clave);
check('sin catálogo, al menos sale la fila de movimiento', filasIntervencion(null).length === 1);

// ---- Colores: los medidos en sus imágenes --------------------------------------------------------------------------------------------------
check('Maximal Isometric es el salmón del informe', colorDe('Max Isometric Strength') === '#f06366', colorDe('Max Isometric Strength'));
check('el mismo color con el nombre largo del informe', colorDe('Maximal Isometric Strength') === '#f06366');
check('Heavy Dynamic es el verde', colorDe('Heavy Dynamic Strength') === '#7fbf98');
check('Fast Dynamic es el lavanda', colorDe('Fast Dynamic Strength') === '#bda4c9');
check('Reactive es el azul claro', colorDe('Reactive Strength') === '#93c9e6');
// Explosive no está en el cuadro del informe: su naranja viene del diagrama de Venn del usuario.
check('Explosive es el naranja del diagrama de Venn', colorDe('Explosive Strength') === '#e6b173', colorDe('Explosive Strength'));
check('el naranja de Explosive NO es el de las asimetrías', colorDe('Explosive Strength').toLowerCase() !== '#fc912f');
check('una manifestación nueva sale en gris, no repite color', colorDe('Lo que sea') === COLOR_SIN_ASIGNAR);
check('el color no depende de mayúsculas ni de espacios sobrantes', colorDe('  REACTIVE strength ') === '#93c9e6');

// ---- Etiqueta en dos tonos ------------------------------------------------------------------------------------------------------------------
check('la última palabra se separa: MAX ISOMETRIC + STRENGTH', partesEtiqueta('Max Isometric Strength').principal === 'MAX ISOMETRIC'
  && partesEtiqueta('Max Isometric Strength').cola === 'STRENGTH');
check('MOVEMENT + PROFILE', partesEtiqueta('Movement Profile').principal === 'MOVEMENT' && partesEtiqueta('Movement Profile').cola === 'PROFILE');
check('un nombre de una sola palabra no deja cola', partesEtiqueta('Potencia').cola === '');

// ---- Negritas con asteriscos -----------------------------------------------------------------------------------------------------------------
const uno = trocearNegritas('El perfil hace esencial el **MANTENIMIENTO** de rangos.')[0];
check('una negrita en medio: tres trozos', uno.length === 3, JSON.stringify(uno));
check('el trozo marcado es el que iba entre asteriscos', uno[1].fuerte === true && uno[1].t === 'MANTENIMIENTO', JSON.stringify(uno[1]));
check('los otros trozos no van en negrita', uno[0].fuerte === false && uno[2].fuerte === false);
check('no se pierde ni una letra', uno.map((p) => p.t).join('') === 'El perfil hace esencial el MANTENIMIENTO de rangos.');
const dos = trocearNegritas('**RANGOS EXTERNOS** y **RFD**')[0];
check('dos negritas en la misma línea', dos.filter((p) => p.fuerte).map((p) => p.t).join('|') === 'RANGOS EXTERNOS|RFD', JSON.stringify(dos));
// Un asterisco suelto: se enseña la línea tal cual, con sus asteriscos, para que se vea el fallo.
const impar = trocearNegritas('Falta cerrar **aquí')[0];
check('con los asteriscos sin emparejar, la línea sale tal cual', impar.length === 1 && impar[0].t === 'Falta cerrar **aquí' && !impar[0].fuerte,
  JSON.stringify(impar));
check('cada salto de línea es una línea', trocearNegritas('uno\ndos\ntres').length === 3);
check('el texto vacío no revienta', trocearNegritas('').length === 1 && trocearNegritas(null)[0][0].t === '');
check('el troceado devuelve texto, nunca marcado', trocearNegritas('<b>no</b> soy html')[0][0].t === '<b>no</b> soy html');

// ---- Guardado, borrado y fusión (con una base de mentira) ------------------------------------------------------------------------------------
function baseFalsa() {
  const filas = new Map();
  const audits = [];
  return {
    audits,
    intervencion: {
      get: async (id) => filas.get(id) ?? undefined,
      put: async (r) => { filas.set(r.playerId, r); },
      delete: async (id) => { filas.delete(id); },
    },
    auditLog: { add: async (r) => { audits.push(r); } },
    _filas: filas,
  };
}
const db = baseFalsa();
await guardarIntervencion(db, 7, { movement: '  Línea con espacios  ', m1: '', m2: 'Texto bueno' });
const leido = await leerIntervencion(db, 7);
check('se guarda recortado y sin las filas vacías', JSON.stringify(leido.textos) === JSON.stringify({ movement: 'Línea con espacios', m2: 'Texto bueno' }),
  JSON.stringify(leido.textos));
check('se guarda la fecha de modificación', typeof leido.updatedAt === 'string' && leido.updatedAt.length > 10);
// La auditoría registra que hubo cambio, pero no el texto: es una valoración del jugador.
const ultima = db.audits[db.audits.length - 1];
check('la auditoría no guarda el texto', !JSON.stringify(ultima).includes('Texto bueno'), JSON.stringify(ultima));
check('la auditoría sí dice cuántas filas', JSON.stringify(ultima).includes('"filas":2'), JSON.stringify(ultima));
await guardarIntervencion(db, 7, { movement: '   ', m2: '' });
check('si se borra todo el texto, no queda fila del jugador', db._filas.has(7) === false);
let errorSinJugador = null;
try { await guardarIntervencion(db, null, { movement: 'x' }); } catch (e) { errorSinJugador = e.message; }
check('sin jugador no se guarda nada', errorSinJugador !== null, String(errorSinJugador));

// Unificar fichas: lo que ya tiene la que se conserva manda; lo que le falta, lo hereda de la que se elimina.
const db2 = baseFalsa();
await guardarIntervencion(db2, 1, { movement: 'de la que se queda' });
await guardarIntervencion(db2, 2, { movement: 'de la que se va', m3: 'solo la tenía la que se va' });
await fusionarIntervencion(db2, 1, 2);
const fus = await leerIntervencion(db2, 1);
check('al unificar no se pisa el texto que ya había', fus.textos.movement === 'de la que se queda', fus.textos.movement);
check('al unificar se hereda la fila que faltaba', fus.textos.m3 === 'solo la tenía la que se va');
check('la ficha eliminada se queda sin fila', db2._filas.has(2) === false);
const db3 = baseFalsa();
await guardarIntervencion(db3, 2, { movement: 'texto' });
await fusionarIntervencion(db3, 1, 2);
check('si la que se conserva no tenía nada, se queda con todo', (await leerIntervencion(db3, 1)).textos.movement === 'texto');

// ---------- Botón «automate» (15/12/2026, pedido del usuario) ----------
// Lo que se protege: que cada hallazgo caiga en la fila que le toca —los de fuerza en su manifestación, los de NME y perímetros en Movement
// Profile—, que la línea diga el VALOR con su unidad y el objetivo del P50, y que el texto escrito a mano no se pise nunca.
{
  const man = (id, name, order) => ({ id, name, blockKey: 'fuerza', order, archived: false });
  const cat = { manifestations: [man(1, 'Max Isometric Strength', 1), man(2, 'Reactive Strength', 2)],
    tests: [{ id: 10, name: 'Hip iso-push', blockKey: 'fuerza', manifestationId: 1 }, { id: 11, name: 'Drop Jump', blockKey: 'fuerza', manifestationId: 2 }] };
  const tHip = cat.tests[0], tDj = cat.tests[1];
  const tNme = { id: 20, name: 'Jurdan Test', blockKey: 'nme', manifestationId: 7 };
  const tPer = { id: 21, name: 'Perimeters', blockKey: 'perimetros', manifestationId: 8 };
  const fv = (test, name, side, value, unit, p50) => ({ tipo: 'valor', test, variable: { name }, side, value, unit, p50, ev: { percentilePerf: 19 } });

  const l1 = lineasDeficit({ filas: [fv(tHip, 'Force at 100 ms', 'R', 200, 'N', 265)] });
  check('un déficit de fuerza va a la fila de su manifestación', l1.length === 1 && l1[0].clave === 'm1', JSON.stringify(l1));
  check('la línea da el valor con su unidad, no el percentil',
    l1[0].texto === 'Hip iso-push · Force at 100 ms (R): 200 N · target (P50): 265 N', l1[0].texto);
  check('sin P50 no se inventa objetivo',
    lineasDeficit({ filas: [fv(tHip, 'Peak Force', null, 374, 'N', null)] })[0].texto === 'Hip iso-push · Peak Force: 374 N', 
    lineasDeficit({ filas: [fv(tHip, 'Peak Force', null, 374, 'N', null)] })[0].texto);
  check('los decimales van con coma, como en el resto del dashboard',
    /1,7 SW/.test(lineasDeficit({ filas: [fv(tHip, 'Relative Peak Force (SW)', 'L', 1.7, 'SW', 2.1)] })[0].texto));

  const asim = lineasDeficit({ filas: [{ tipo: 'asimetria', test: tDj, variable: { name: 'RSI' }, value: 13.2, unit: '%', ev: { banda: 'alta' } }] });
  check('una asimetría dice que lo es, con su grado y su grupo', asim[0].texto === 'Drop Jump · RSI asymmetry: 13,2 % (HIGH in La Liga)', asim[0].texto);
  // 26/12/2026 — el fixture decía `banda: 'high'`, una clave que `BANDAS_COHEN` NO tiene, así que el `.toUpperCase()` de entonces la devolvía tal
  // cual y la prueba pasaba. Con los datos reales la clave es 'alta', y el informe en inglés imprimía «(ALTA)». Esta comprobación va contra la
  // clave de verdad, que es la que usa el dashboard.
  check('y nunca imprime la clave interna en español',
    !/\b(ALTA|MOD-ALTA|NORMAL in La Liga\b.*ALTA)\b/.test(asim[0].texto), asim[0].texto);

  // Lo que pidió el usuario: NME y perímetros a Movement Profile, no a su manifestación.
  const nme = lineasDeficit({ filas: [fv(tNme, 'Jurdan', 'L', 12, '°', 18)] });
  check('un hallazgo de NME va a Movement Profile', nme[0].clave === CLAVE_MOVIMIENTO, JSON.stringify(nme));
  const per = lineasDeficit({ filas: [fv(tPer, 'Maximum calf perimeter', 'L', 34.4, 'cm', 37.2)] });
  check('un dato antropométrico va a Movement Profile', per[0].clave === CLAVE_MOVIMIENTO, JSON.stringify(per));
  check('…y conserva su valor y su objetivo', /34,4 cm · target \(P50\): 37,2 cm/.test(per[0].texto), per[0].texto);

  const hip = lineasDeficit({ hipDef: { filas: [{ variable: { name: 'Flexion' }, side: 'L', etiqueta: 'Below normal' }] }, hipTest: { id: 22, name: 'Hip', blockKey: 'nme', manifestationId: 9 } });
  check('un hallazgo clínico de cadera también va a Movement Profile', hip[0].clave === CLAVE_MOVIMIENTO && /Flexion \(L\): Below normal/.test(hip[0].texto), JSON.stringify(hip));

  const nmeAsim = lineasDeficit({ asimNme: [{ test: tNme, filas: [{ variable: { name: 'Hip IR' }, diferencia: 7.5, unidad: '°' }] }] });
  check('una asimetría de NME entra como diferencia entre piernas, en Movement Profile',
    nmeAsim[0].clave === CLAVE_MOVIMIENTO && /between-leg difference 7,5 °/.test(nmeAsim[0].texto), JSON.stringify(nmeAsim));

  check('un hallazgo sin test no se cuela en ninguna fila', lineasDeficit({ filas: [fv(null, 'X', 'L', 3, 'N', 5)] }).length === 0);

  // De líneas a filas del cuadro.
  const prop = textosAutomaticos({ filas: [fv(tHip, 'Force at 100 ms', 'R', 200, 'N', 265), fv(tHip, 'Peak Force', 'L', 374, 'N', 420),
    fv(tDj, 'RSI', null, 0.4, '', 0.6), fv(tPer, 'Calf', 'L', 34, 'cm', 37)] }, cat);
  check('las filas se llenan por su clave, incluida Movement Profile',
    Object.keys(prop).sort().join(',') === 'm1,m2,movement', Object.keys(prop).join(','));
  check('con una línea por hallazgo, más la marca de cualidad de base', prop.m1.split('\n').length === 3, JSON.stringify(prop.m1));
  check('una manifestación sin déficits no aparece',
    !('m2' in textosAutomaticos({ filas: [fv(tHip, 'Peak Force', 'L', 374, 'N', 420)] }, cat)));
  check('el mismo hallazgo por dos caminos se escribe una vez',
    textosAutomaticos({ filas: [fv(tHip, 'Peak Force', 'L', 374, 'N', 420), fv(tHip, 'Peak Force', 'L', 374, 'N', 420)] }, cat).m1.split('\n').length === 2);

  // ---------- 26/12/2026: fiabilidad del hallazgo, orden y cualidades de base ----------
  //
  // Lo que se protege aquí son las tres cosas que el usuario pidió este día: que cada hallazgo diga si una repetición del test lo borraría, que las
  // líneas salgan ordenadas por eso y no por el orden en que se calcularon, y que Max ISO y Heavy Dynamic se marquen como cualidades de base.
  {
    const conFiab = (test, name, fiabilidad, pct = 19) => ({ ...fv(test, name, 'L', 100, 'N', 130), fiabilidad, ev: { percentilePerf: pct } });
    const l = lineasDeficit({ filas: [conFiab(tHip, 'A', 'fuera')] });
    check('un hallazgo confirmado lo dice', /reliable difference$/.test(l[0].texto), l[0].texto);
    check('uno que no se puede confirmar, también',
      /no reliable difference$/.test(lineasDeficit({ filas: [conFiab(tHip, 'A', 'dentro')] })[0].texto));
    // 27/12/2026: el SUJETO cambia con el tipo de fila. Una fila de valor es la distancia al P50 La Liga, NO una asimetría, y llamarla «asymmetry»
    // para reutilizar una etiqueta sería decir mal las cosas. Esta comprobación es la que impide que alguien vuelva a juntarlas.
    const lineaAsim = lineasDeficit({ filas: [{ tipo: 'asimetria', test: tHip, variable: { name: 'A' }, value: 13.2, unit: '%', fiabilidad: 'fuera', ev: { banda: 'alta' } }] })[0].texto;
    check('una fila de asimetría dice «asymmetry» y una de valor dice «difference», no la misma palabra',
      /reliable asymmetry$/.test(lineaAsim) && /reliable difference$/.test(l[0].texto), `${lineaAsim} || ${l[0].texto}`);
    check('y un test sin datos de fiabilidad lo dice en vez de callarlo',
      /no reliability data for this test$/.test(lineasDeficit({ filas: [conFiab(tHip, 'A', 'sin-datos')] })[0].texto));
    // Un hallazgo clínico (cadera, tobillo, NME) NO lleva coletilla: no se juzga contra un margen de repetición, así que decirle «no reliability
    // data» haría pensar que falta un dato que a ese hallazgo ni le corresponde.
    check('un hallazgo clínico no inventa un estado de fiabilidad',
      !/repeat|reliability/.test(hip[0].texto), hip[0].texto);

    // El orden: confirmado primero, luego lo desconocido, y al final lo que una repetición borraría. Dentro de los valores, el percentil más bajo.
    const orden = lineasDeficit({ filas: [conFiab(tHip, 'Borrable', 'dentro'), conFiab(tHip, 'Sin datos', 'sin-datos'), conFiab(tHip, 'Confirmado', 'fuera')] });
    check('las líneas salen ordenadas por confirmación, no por orden de cálculo',
      orden.map((x) => x.texto.match(/· (\w[\w ]*?) \(L\)/)[1]).join('|') === 'Confirmado|Sin datos|Borrable',
      orden.map((x) => x.texto).join(' || '));
    const porPercentil = lineasDeficit({ filas: [conFiab(tHip, 'Menos grave', 'fuera', 30), conFiab(tHip, 'Mas grave', 'fuera', 5)] });
    check('…y a igualdad de confirmación, el percentil más bajo primero',
      /Mas grave/.test(porPercentil[0].texto), porPercentil.map((x) => x.texto).join(' || '));

    // Las cualidades de base: Max ISO lo es por defecto, Reactive no.
    const base = textosAutomaticos({ filas: [conFiab(tHip, 'A', 'fuera'), conFiab(tDj, 'B', 'fuera')] }, cat);
    check('la fila de una cualidad de base lo dice, y una vez', base.m1.startsWith(ETIQUETA_BASE) && base.m1.split(ETIQUETA_BASE).length === 2, base.m1);
    check('y una cualidad que no es de base no lleva la marca', !base.m2.includes(ETIQUETA_BASE), base.m2);
    check('el criterio es editable por manifestación, no está escrito en el código',
      esManifestacionBase({ name: 'Reactive Strength', esBase: true }) === true
      && esManifestacionBase({ name: 'Max Isometric Strength', esBase: false }) === false);
    check('y por defecto son Max ISO y Heavy Dynamic, y solo esas',
      ['Max Isometric Strength', 'Heavy Dynamic Strength'].every((n) => esManifestacionBase({ name: n }))
      && !['Fast Dynamic Strength', 'Reactive Strength', 'Explosive Strength'].some((n) => esManifestacionBase({ name: n })));
  }

  // Y la regla que el usuario pidió desde el principio: solo se rellena lo vacío.
  const mio = { m1: 'Lo que yo escribí', movement: '  ' };
  const { textos, tocadas } = aplicaAutomatico(mio, { m1: 'propuesta', m2: 'propuesta 2', movement: 'propuesta 3' });
  check('una fila con texto propio NO se pisa', textos.m1 === 'Lo que yo escribí', textos.m1);
  check('una fila vacía se rellena', textos.m2 === 'propuesta 2');
  check('una fila con solo espacios cuenta como vacía', textos.movement === 'propuesta 3', textos.movement);
  check('se informa de qué filas se han tocado', tocadas.sort().join(',') === 'm2,movement', tocadas.join(','));
  check('sin propuesta no se toca nada', aplicaAutomatico(mio, {}).tocadas.length === 0);
}

// ---------- La columna «Intervention» (01/01/2027) ----------
//
// Lo que más importa aquí no es que el campo nuevo funcione: es que NO se lleve por delante lo que Dani ya tiene escrito. Por eso se guarda en
// su propia clave y no dentro de `textos`, y por eso se comprueba que un registro viejo —sin `intervenciones`— se sigue leyendo entero.
{
  const db3 = baseFalsa();

  // Un registro de los de antes, escrito a mano con la forma que tenía el dashboard hasta hoy.
  await db3.intervencion.put({ playerId: 5, textos: { movement: 'Propuesta de hace meses', m2: 'Otra' }, updatedAt: '2026-12-01T10:00:00.000Z' });
  const viejo = await leerIntervencion(db3, 5);
  check('un registro anterior a la columna nueva se lee entero', viejo.textos.movement === 'Propuesta de hace meses' && viejo.textos.m2 === 'Otra', JSON.stringify(viejo.textos));
  check('y su columna nueva sale vacía, no rota', JSON.stringify(viejo.intervenciones) === '{}', JSON.stringify(viejo.intervenciones));

  // Guardar las dos columnas.
  await guardarIntervencion(db3, 9, { movement: 'La propuesta' }, { movement: 'La intervención', m1: '  con espacios  ', m2: '' });
  const dos = await leerIntervencion(db3, 9);
  check('las dos columnas se guardan por separado', dos.textos.movement === 'La propuesta' && dos.intervenciones.movement === 'La intervención', JSON.stringify(dos));
  check('la columna nueva también recorta espacios', dos.intervenciones.m1 === 'con espacios', JSON.stringify(dos.intervenciones));
  check('y descarta las filas vacías', !('m2' in dos.intervenciones), JSON.stringify(dos.intervenciones));

  // EL CASO QUE MÁS PROBABLE ES: empezar rellenando solo la columna nueva a mano. Antes, con la propuesta vacía, el registro se BORRABA.
  await guardarIntervencion(db3, 11, {}, { movement: 'Solo intervención' });
  const soloInt = await leerIntervencion(db3, 11);
  check('escribir SOLO en la columna nueva no borra el registro', soloInt.intervenciones.movement === 'Solo intervención', JSON.stringify(soloInt));
  check('y ese guardado tiene fecha', typeof soloInt.updatedAt === 'string' && soloInt.updatedAt.length > 10, String(soloInt.updatedAt));

  // Y al revés: vaciarlo todo sí borra, como antes.
  await guardarIntervencion(db3, 11, {}, {});
  check('vaciar las dos columnas sí borra el registro', (await db3.intervencion.get(11)) === undefined);

  // Guardar sin pasar la columna nueva no la inventa ni rompe (por si alguna llamada antigua se queda sin cuarto argumento).
  await guardarIntervencion(db3, 13, { movement: 'Sola' });
  const sinCuarto = await leerIntervencion(db3, 13);
  check('una llamada sin el cuarto argumento sigue funcionando', sinCuarto.textos.movement === 'Sola' && JSON.stringify(sinCuarto.intervenciones) === '{}', JSON.stringify(sinCuarto));
}

console.log(failed ? `\n${failed} FALLO(S)` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
