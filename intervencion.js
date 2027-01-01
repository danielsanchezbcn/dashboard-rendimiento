// intervencion.js — «Specific Intervention Proposal» (petición del usuario, 12/12/2026).
// Recrea el cuadro que ya usa en sus informes: una fila por cualidad, cada una con su color, y a la derecha el texto de la propuesta. El texto lo
// escribe él a mano; que se genere solo a partir de los datos es un proyecto futuro suyo, no esto.
//
// POR QUÉ LAS FILAS SE LEEN DEL CATÁLOGO Y NO ESTÁN ESCRITAS AQUÍ. Su imagen trae cinco filas (Movement Profile, Maximal Isometric, Heavy Dynamic,
// Fast Dynamic y Reactive) y su catálogo trae otras cinco (las cuatro de fuerza más Explosive Strength, que la imagen no tiene). Se le ofrecieron las
// tres salidas y eligió seis filas: «Movement Profile» fijo arriba —no es una manifestación, es mecánica de movimiento— y debajo las manifestaciones
// del bloque de fuerza TAL COMO ESTÉN EN SU CATÁLOGO. Así, si algún día renombra o reordena una, el cuadro va detrás; escribirlas aquí habría sido
// otra vez el mismo error del proyecto: un concepto escrito dos veces acaba siendo dos conceptos distintos.
import { audit } from './db.js';
import { nf } from './util.js';
import { esManifestacionBase, MANIFESTACIONES_SALTO } from './catalogo.js';
// Desde sus casas y no desde `asimetria-contexto.js`: ese camino cierra un ciclo (jugadores.js → intervencion.js → asimetria-contexto.js →
// percentiles.js → posiciones.js → … → jugadores.js) y el proyecto no tiene ni un ciclo, lo cual conviene seguir pudiendo decir.
import { rotuloFiabilidad, SUJETO_FIABILIDAD } from './ruido.js';
import { rotuloBanda } from './cohen.js';

export const CLAVE_MOVIMIENTO = 'movement';
export const TITULO_MOVIMIENTO = 'Movement Profile';
export const TITULO_BLOQUE = 'Specific Intervention Proposal';
export const ETIQUETA_BASE = '**Base quality — priority when setting objectives.**';
// 27/12/2026, decisión del usuario: «las asimetrías reales en salto son siempre una prioridad de base, igual que iso y heavy strength». No se marca
// la manifestación entera como base —un percentil bajo de altura de salto no es una cualidad de base—, solo SUS ASIMETRÍAS, que es lo que él dijo.
// Eligió además el criterio más sensible: entra cualquier MOD HIGH o HIGH, sin exigir que supere el margen de repetición. La fila sigue diciendo en
// cada línea si es «reliable asymmetry» o no, así que la información no se pierde: se decide verla toda y filtrar con el ojo.
export const ETIQUETA_BASE_SALTO = '**Jump asymmetry — base priority, like Max ISO and Heavy Strength.**';
// Un patrón no es un hallazgo más: es la razón por la que varios hallazgos juntos pesan más que por separado. Va como cabecera de cada fila que
// participa en él, igual que la etiqueta de base, para que al leer esa fila se sepa por qué importa sin tener que reconstruirlo de memoria.
export const etiquetaPatron = (p) => `**Systematic — ${p.titulo}.** ${p.texto}`;
// Los veredictos del cruce bilateral/unilateral entran en la fila de la manifestación del CMJ, que es donde el lector ya está mirando el salto.
// Son el hallazgo más específico del dashboard —dos pruebas distintas poniéndose de acuerdo sobre qué pierna—, así que van ANTES que las líneas
// sueltas de esa fila, no detrás.
export const etiquetaVeredicto = (h) => `**${h.def?.titulo ?? h.clave}** · ${h.variable?.name ?? ''}: ${h.lectura}`;

// Colores MEDIDOS sobre sus propias imágenes (píxel dominante de cada etiqueta), no elegidos a ojo:
//   Movement Profile #ffffff · Maximal Isometric #f06366 · Heavy Dynamic #7fbf98 · Fast Dynamic #bda4c9 · Reactive #93c9e6.
// «Explosive Strength» no está en el cuadro del informe, pero sí en el diagrama de Venn del que sale todo el esquema, donde es NARANJA (#e6b173).
// No se retoca: las cuatro del informe caen en una banda de luminosidad de 0,62 a 0,74 (HSL) y ese naranja ya está dentro, en 0,68. Aclararlo con la
// misma transformación que sufren las otras lo dejaría en un crema lavado (#f5ddc1) por partir ya más claro que ellas.
// Ojo: este naranja NO es el de las asimetrías (#FC912F, reservado al lado derecho). Es más suave y vive solo dentro de este cuadro.
const COLORES = {
  movement: '#ffffff',
  'max isometric strength': '#f06366',
  'maximal isometric strength': '#f06366',
  'heavy dynamic strength': '#7fbf98',
  'fast dynamic strength': '#bda4c9',
  'reactive strength': '#93c9e6',
  'explosive strength': '#e6b173',
};
// Una manifestación que él cree más adelante no tiene color asignado: va en gris en vez de reventar o de repetir el de otra fila.
export const COLOR_SIN_ASIGNAR = '#9aa0a6';

export function colorDe(nombre) {
  return COLORES[String(nombre ?? '').trim().toLowerCase()] ?? COLOR_SIN_ASIGNAR;
}

// La etiqueta va en dos tonos, como en su informe: las primeras palabras en el color de la fila y la ÚLTIMA en gris («MAXIMAL ISOMETRIC» + «STRENGTH»,
// «MOVEMENT» + «PROFILE»). La regla es la misma para cualquier nombre, así que una manifestación nueva se parte igual sin tocar nada.
export function partesEtiqueta(nombre) {
  const palabras = String(nombre ?? '').trim().split(/\s+/).filter(Boolean);
  if (palabras.length <= 1) return { principal: palabras.join(' ').toUpperCase(), cola: '' };
  return { principal: palabras.slice(0, -1).join(' ').toUpperCase(), cola: palabras[palabras.length - 1].toUpperCase() };
}

// Las filas del cuadro: la fija de movimiento y las manifestaciones del bloque de fuerza, en el orden del catálogo.
// La clave de cada manifestación es su ID (`m12`), no su nombre: si la renombra, el texto que escribió sigue en su sitio.
export function filasIntervencion(catalog) {
  const mans = (catalog?.manifestations ?? [])
    .filter((m) => m.blockKey === 'fuerza' && !m.archived)
    .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
  // `base` (26/12/2026): criterio del usuario, Max ISO y Heavy Dynamic son cualidades de base y sus déficits prioritarios al fijar objetivos. Sale de
  // `esManifestacionBase`, que vive en el catálogo con los otros dos flags y es editable por manifestación. Movement Profile no es una manifestación
  // de fuerza, así que no entra en esa clasificación.
  return [
    { clave: CLAVE_MOVIMIENTO, nombre: TITULO_MOVIMIENTO, color: COLORES.movement, base: false },
    ...mans.map((m) => ({ clave: `m${m.id}`, nombre: m.name, color: colorDe(m.name), base: esManifestacionBase(m) })),
  ];
}

// ---------- Botón «automate» (15/12/2026, pedido del usuario) ----------
// Rellena las filas VACÍAS con los déficits ya analizados, dejando intacto lo que el usuario haya escrito (decisión suya: nunca pierde texto propio;
// para rehacer una fila, la vacía y vuelve a pulsar). El texto queda fijo y editable, no vivo: un informe ya revisado no debe moverse solo.
//
// Los déficits NO se recalculan aquí: llegan de `calcularDeficits`, el mismo cálculo que pinta la pestaña Déficits, para que no existan dos
// definiciones de «déficit» en la aplicación. Cada hallazgo va a la fila de la MANIFESTACIÓN DE SU TEST, que es como agrupa Déficits (`mName(t)`),
// y no por la manifestación de la variable: una sola regla de agrupación en todo el dashboard.
const nombreLimpio = (x) => String(x ?? '').replace(/\s+/g, ' ').trim();
const conLado = (texto, side) => (side === 'L' || side === 'R' ? `${texto} (${side})` : texto);
const cifra = (n, unidad) => `${nf(n, 1)}${unidad ? ` ${unidad}` : ''}`;

// 15/12/2026, pedido del usuario: los hallazgos de NME y de perímetros (datos antropométricos) no van a la fila de su manifestación —de hecho sus
// manifestaciones no son filas de este cuadro, así que antes se perdían en silencio— sino a Movement Profile. Lo decide el BLOQUE del test, no su
// nombre, para que siga funcionando si mañana se añade otro test de NME.
const BLOQUES_A_MOVIMIENTO = ['nme', 'perimetros'];
const claveDeTest = (test) => {
  if (!test) return null;
  if (BLOQUES_A_MOVIMIENTO.includes(test.blockKey)) return CLAVE_MOVIMIENTO;
  return test.manifestationId ? `m${test.manifestationId}` : null;
};

// 26/12/2026 — CADA HALLAZGO DICE SI UNA REPETICIÓN LO BORRARÍA. Antes una línea decía «11,2 % (HIGH)» tanto si el número estaba establecido como si
// una repetición del test lo dejaba en cero, y en el informe las dos se leían igual. Con eso se podía proponer una intervención sobre un hallazgo que
// no existe. El estado llega calculado desde `calcularDeficits` (mismo sitio, misma definición) y se escribe con las MISMAS palabras que el cuadro de
// asimetrías, que salen de `rotuloFiabilidad`: un concepto, unas palabras, en las dos pantallas.
// Los hallazgos de cadera, tobillo y NME NO llevan esta coletilla, y no es un olvido: van por criterio clínico (grados, centímetros, un signo
// positivo), no por comparación con un margen de repetición, así que no hay margen que mencionar. Escribirles «no reliability data» daría a entender
// que falta un dato que a esos hallazgos ni les corresponde.
// El sujeto se pasa por parámetro: una fila de valor NO es una asimetría, es la distancia al P50 La Liga, y llamarla «asymmetry» para reutilizar
// una etiqueta sería decir mal las cosas por comodidad.
const coletillaFiab = (fiab, sujeto) => { const t = rotuloFiabilidad(fiab, sujeto); return t ? ` · ${t}` : ''; };

// El orden dentro de cada fila (mejora 3). Tres claves, ninguna inventada:
//   1. CONFIRMACIÓN. Primero lo que supera el margen de repetición; después lo que no se sabe (ese test no tiene datos de fiabilidad), que es más
//      accionable que lo que probablemente sea ruido; al final lo que una repetición borraría.
//   2. TIPO. Valores antes que asimetrías, que es EXACTAMENTE el orden en que `deficitsDeTest` ya los emite y en el que los lee en la pestaña
//      Déficits. No es una jerarquía nueva: es no cambiar la que ya hay.
//   3. GRAVEDAD DENTRO DE SU TIPO. En los valores, el percentil más bajo primero —es la distancia a La Liga, ya calculada—. En las asimetrías, la
//      banda de Cohen y, a igualdad, las desviaciones típicas desde la media. Las dos escalas son suyas y ya existen; lo que NO se hace es
//      compararlas ENTRE SÍ, porque un percentil 12 y una asimetría HIGH no viven en la misma escala y cualquier regla que las mezclara me la
//      estaría inventando yo.
const RANGO_FIAB = { fuera: 0, 'sin-datos': 1, dentro: 2 };
const RANGO_BANDA = { alta: 0, 'mod-alta': 1 };
const clavesDeOrden = (f) => [
  RANGO_FIAB[f.fiabilidad] ?? 1,
  f.tipo === 'asimetria' ? 1 : 0,
  f.tipo === 'asimetria' ? (RANGO_BANDA[f.ev?.banda] ?? 2) : (Number.isFinite(f.ev?.percentilePerf) ? f.ev.percentilePerf : 999),
  f.tipo === 'asimetria' ? -(Number.isFinite(f.ev?.sd) ? f.ev.sd : 0) : 0,
];
const comparaHallazgos = (a, b) => { const x = clavesDeOrden(a), y = clavesDeOrden(b); for (let i = 0; i < x.length; i++) if (x[i] !== y[i]) return x[i] - y[i]; return 0; };

export function lineasDeficit({ filas = [], hipDef = null, tobDef = null, asimNme = [], hipTest = null, tobTest = null } = {}) {
  const out = [];
  const add = (test, texto, tipo = null) => { const clave = claveDeTest(test); if (clave) out.push({ clave, texto, tipo, testId: test?.id ?? null }); };
  for (const f of [...filas].sort(comparaHallazgos)) {
    const v = nombreLimpio(f.variable?.name);
    if (f.tipo === 'asimetria') {
      // 26/12/2026 — FALLO PREEXISTENTE. Aquí ponía `String(f.ev.banda).toUpperCase()`, y `ev.banda` es la CLAVE interna, no el título: el informe en
      // inglés imprimía «(ALTA)» y «(MOD-ALTA)», en español. El rótulo sale ahora de `rotuloBanda`, que es la misma fuente que la insignia y el
      // cuadro de métricas, así que además viene con su grupo: «(HIGH in La Liga)».
      const g = f.ev?.banda ? rotuloBanda(f.ev.banda) : null;
      add(f.test, `${nombreLimpio(f.test?.name)} · ${v} asymmetry: ${cifra(f.value, f.unit || '%')}${g ? ` (${g})` : ''}${coletillaFiab(f.fiabilidad, SUJETO_FIABILIDAD.asimetria)}`, 'asimetria');
    } else {
      // 15/12/2026 (pedido del usuario): el valor con su unidad en lugar del percentil, y el valor del P50 como objetivo. El percentil dice dónde
      // está respecto a la liga, pero para escribir una intervención hace falta saber cuánto le falta, y eso es la distancia entre los dos números.
      const objetivo = Number.isFinite(f.p50) ? ` · target (P50): ${cifra(f.p50, f.unit)}` : '';
      add(f.test, `${nombreLimpio(f.test?.name)} · ${conLado(v, f.side)}: ${cifra(f.value, f.unit)}${objetivo}${coletillaFiab(f.fiabilidad, SUJETO_FIABILIDAD.valor)}`);
    }
  }
  for (const [def, test] of [[hipDef, hipTest], [tobDef, tobTest]]) {
    for (const f of def?.filas ?? []) add(test, `${nombreLimpio(test?.name)} · ${conLado(nombreLimpio(f.variable?.name), f.side)}: ${nombreLimpio(f.etiqueta) || 'finding'}`);
  }
  for (const b of asimNme ?? []) {
    for (const f of b.filas ?? []) add(b.test, `${nombreLimpio(b.test?.name)} · ${nombreLimpio(f.variable?.name)}: between-leg difference ${textoDif(f)}`);
  }
  return out;
}
const textoDif = (f) => (Number.isFinite(f?.diferencia) ? cifra(f.diferencia, f.unidad ?? '') : 'above its threshold');

// Texto propuesto para cada fila, a partir de esas líneas. Solo devuelve filas con algo que decir: una fila sin déficits no se rellena con «nada que
// destacar», porque en el informe eso ocupa sitio y no dice nada.
export function textosAutomaticos(deficits, catalog, patrones = [], saltos = null) {
  const porClave = new Map();
  const conAsimetria = new Set();   // filas que llevan al menos una asimetría
  const testsDeClave = new Map();   // qué tests aportan a cada fila, para repartir los patrones
  for (const l of lineasDeficit(deficits)) {
    if (!porClave.has(l.clave)) porClave.set(l.clave, []);
    const lista = porClave.get(l.clave);
    if (!lista.includes(l.texto)) lista.push(l.texto); // el mismo hallazgo por dos caminos se escribe una vez
    if (l.tipo === 'asimetria') conAsimetria.add(l.clave);
    if (l.testId != null) { if (!testsDeClave.has(l.clave)) testsDeClave.set(l.clave, new Set()); testsDeClave.get(l.clave).add(l.testId); }
  }
  // Un patrón encabeza las filas de los tests que lo forman, y solo esas: ponerlo en todas sería ruido, y ponerlo en ninguna lo dejaría invisible.
  // La fila donde van los veredictos: la de la manifestación del CMJ, resuelta con la MISMA función que reparte los demás hallazgos.
  const claveSalto = saltos?.testCmj ? claveDeTest(saltos.testCmj) : null;
  const patronesDeClave = (clave) => {
    const ids = testsDeClave.get(clave); if (!ids) return [];
    return (patrones ?? []).filter((p) => (p.hallazgos ?? []).some((h) => ids.has(h.test?.id))).map(etiquetaPatron);
  };
  const out = {};
  for (const fila of filasIntervencion(catalog)) {
    const lineas = porClave.get(fila.clave);
    // La marca de cualidad de base va UNA vez, al principio de la fila, y no pegada a cada línea: es una propiedad de la cualidad, no del hallazgo,
    // y repetirla en cada renglón sería decir lo mismo cuatro veces. Decisión del usuario (26/12/2026): que lo diga, para que al leer el informe se
    // vea por qué esa fila va delante sin tener que saberse el criterio de memoria. En negrita con asteriscos, como el resto de sus informes.
    if (!lineas?.length) continue;
    const cabeceras = [];
    if (fila.base) cabeceras.push(ETIQUETA_BASE);
    // La marca de salto NO sustituye a la de base: una fila podría llevar las dos si alguna vez se marcara como base una manifestación de salto.
    if (MANIFESTACIONES_SALTO.includes(fila.nombre) && conAsimetria.has(fila.clave)) cabeceras.push(ETIQUETA_BASE_SALTO);
    cabeceras.push(...patronesDeClave(fila.clave));
    if (claveSalto && fila.clave === claveSalto) cabeceras.push(...(saltos?.hallazgos ?? []).map(etiquetaVeredicto));
    out[fila.clave] = [...cabeceras, ...lineas].join('\n');
  }
  return out;
}

// Mezcla la propuesta con lo que ya hay: SOLO rellena lo que esté vacío. Devuelve el texto nuevo y cuántas filas se han tocado, para poder decírselo.
export function aplicaAutomatico(textosActuales = {}, propuesta = {}) {
  const textos = { ...textosActuales }; const tocadas = [];
  for (const [clave, texto] of Object.entries(propuesta)) {
    if (nombreLimpio(textos[clave])) continue; // tiene texto suyo: no se toca
    textos[clave] = texto; tocadas.push(clave);
  }
  return { textos, tocadas };
}

// Negritas con **asteriscos**, por elección suya: sus informes resaltan palabras dentro de la frase y un editor enriquecido es mucho aparato para esto.
// Devuelve una línea por salto de línea, y cada línea troceada en partes con su marca de negrita. Nunca devuelve HTML: lo monta la pantalla, así que un
// texto suyo no puede inyectar marcado.
// Si los asteriscos no están emparejados, la línea se devuelve TAL CUAL, con sus asteriscos a la vista: es la forma de que se dé cuenta de que le falta
// uno, en vez de comerse medio párrafo en negrita.
export function trocearNegritas(texto) {
  return String(texto ?? '').split('\n').map((linea) => {
    const partes = linea.split('**');
    if (partes.length % 2 === 0) return [{ t: linea, fuerte: false }];
    const trozos = partes.map((t, i) => ({ t, fuerte: i % 2 === 1 })).filter((p) => p.t !== '');
    // Una línea en blanco devuelve un trozo vacío, no una lista vacía: así quien la pinta siempre tiene algo que recorrer y un renglón en blanco
    // entre dos párrafos sigue siendo un renglón en blanco.
    return trozos.length ? trozos : [{ t: '', fuerte: false }];
  });
}

// Una fila por jugador: `playerId` es la clave primaria. Se guarda solo lo que tiene texto, así que un jugador sin propuesta no ocupa fila.
// 01/01/2027 — LA COLUMNA «Intervention» SE GUARDA APARTE, no dentro de `textos`. Dani ya tiene propuestas escritas en su base, y convertir
// `textos[clave]` de texto a objeto habría obligado a migrar todos esos registros: una migración que, si falla en un navegador, se lleva por
// delante texto suyo que no está en ningún otro sitio. Son además dos campos distintos, no uno que ha crecido. Un registro viejo simplemente no
// trae `intervenciones` y se lee como vacío, sin tocar nada.
export async function leerIntervencion(db, playerId) {
  const r = await db.intervencion.get(playerId);
  return { textos: r?.textos ?? {}, intervenciones: r?.intervenciones ?? {}, updatedAt: r?.updatedAt ?? null };
}

export async function guardarIntervencion(db, playerId, textos, intervenciones = {}) {
  if (!playerId) throw new Error('No player.');
  const normaliza = (obj) => {
    const out = {};
    for (const [k, v] of Object.entries(obj ?? {})) {
      const t = String(v ?? '').replace(/\r\n/g, '\n').trim();
      if (t) out[k] = t;
    }
    return out;
  };
  const limpio = normaliza(textos);
  const limpioInt = normaliza(intervenciones);
  const updatedAt = new Date().toISOString();
  const filas = Object.keys(limpio).length;
  const filasInt = Object.keys(limpioInt).length;
  // 01/01/2027 — el registro se borra solo cuando NO queda nada escrito en NINGUNA de las dos columnas. Antes bastaba con que la propuesta
  // estuviera vacía, y con la columna nueva eso habría borrado una intervención escrita a solas: el caso más probable, porque Dani va a empezar
  // rellenando solo la columna nueva a mano.
  if (filas === 0 && filasInt === 0) await db.intervencion.delete(playerId);
  else await db.intervencion.put({ playerId, textos: limpio, intervenciones: limpioInt, updatedAt });
  // La auditoría guarda recuentos, nunca el texto: es una valoración clínica del jugador y no tiene por qué quedar duplicada en el registro.
  await audit(db, 'intervencion-guardada', { jugadorId: playerId, filas, filasIntervencion: filasInt });
  return { textos: limpio, intervenciones: limpioInt, updatedAt: filas || filasInt ? updatedAt : null };
}

// Al unificar dos fichas: si la que se conserva no tiene nada escrito en una fila y la que se elimina sí, se queda con lo que había. Es el mismo
// criterio que ya se aplica al nombre completo, al peso de referencia y a las notas. Nunca se pisa un texto existente.
export async function fusionarIntervencion(db, keepId, dropId) {
  const [mio, suyo] = [await db.intervencion.get(keepId), await db.intervencion.get(dropId)];
  if (suyo) {
    const textos = { ...(suyo.textos ?? {}), ...(mio?.textos ?? {}) };
    if (Object.keys(textos).length) await db.intervencion.put({ playerId: keepId, textos, updatedAt: new Date().toISOString() });
    await db.intervencion.delete(dropId);
  }
}
