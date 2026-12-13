// metaforas.js — «Visual metaphors»: una imagen que ayude a explicarle al jugador cómo es, al lado de la cualidad que la motiva (4/12/2026).
// Lógica pura: ni base de datos ni interfaz. Este fichero es la ÚNICA fuente de la lista de imágenes: lo leen la pantalla del COMPOSITE para
// dibujarlas y `generar-manifiesto.mjs` para que `comprobar.html` compruebe que están subidas. Si se añade una imagen, se añade aquí y ya está.
//
// DE DÓNDE SALE. El usuario trajo un PowerPoint con una diapositiva por cualidad: el título, las imágenes candidatas y, debajo de cada una, la
// condición exacta para que esa imagen aparezca. Las condiciones de abajo son las suyas, copiadas literalmente, no una interpretación.
//
// POR QUÉ LAS CONDICIONES SON DE PERCENTIL Y NO DE VALOR. Porque así están escritas en su PowerPoint («MENOR DE 35», «MAYOR DE 75») y porque es como
// decide todo el COMPOSITE. Los umbrales 35 y 65 coinciden con los p35/p65 que ya son editables en Configuración; el 75 y el 49,9 son suyos y
// específicos de estas láminas, así que se declaran aquí y no se confunden con aquellos.
//
// DOS DECISIONES DEL USUARIO (4/12/2026), preguntadas antes de construir:
//   · EUR: en su lámina el muelle estaba en «EUR MENOR DE 35» y el gato hidráulico en «EUR MAYOR DE 65». Confirmó que era un error y que la imagen
//     describe AL JUGADOR, como en el resto de láminas: un EUR alto es quien aprovecha el ciclo estiramiento-acortamiento, o sea el MUELLE, y un EUR
//     bajo quien empuja sin devolución elástica, o sea el GATO. Aquí va ya invertido respecto del PowerPoint. Si alguna vez se quiere volver a la
//     lectura «qué hay que entrenar» (EUR 0–40 = «SSC training orientation»), es cambiar estas dos condiciones y nada más.
//   · DSI: se calcula POR PIERNA, así que puede haber una imagen por pierna. Se muestran LAS DOS, etiquetadas L y R, y una sola cuando coinciden.
//
// LO QUE ESTO NO ES. No puntúa, no entra en ninguna media y no cambia ningún número. Es material para explicar, y nada más.

import { CUALIDADES } from './composite.js';
// Los nombres de las cualidades se LEEN de `composite.js`, no se escriben aquí. El 13/12/2026 el usuario renombró tres y este fichero los tenía
// copiados en el título y dentro del texto de cada condición: dos sitios diciendo lo mismo, y el de aquí se habría quedado con el nombre viejo.
const nom = (id) => CUALIDADES.find((c) => c.id === id)?.nombre ?? id;
const NOM = (id) => nom(id).toUpperCase();

export const UMBRAL_ALTO = 75;      // «MÁS DE 75 PUNTOS» / «MAYOR DE 75»
export const UMBRAL_BAJO = 35;      // «MENOR DE 35»
export const UMBRAL_EUR_ALTO = 65;  // «MAYOR DE 65» (el p65 de su lámina del EUR)
export const UMBRAL_PROFUNDIDAD = 49.9; // «DEPTH Y CONTACT TIME MENOR DE 49,9» · por encima: «MAYOR DE 50»
export const SEPARACION_PERFIL = 15;    // «15 PUNTOS MÁS QUE»

const alto = (p) => Number.isFinite(p) && p > UMBRAL_ALTO;
const bajo = (p) => Number.isFinite(p) && p < UMBRAL_BAJO;

// El perfil carga-velocidad NO llega como 'force' | 'velocity' | 'balanced', sino con la ETIQUETA COMPLETA que usa el resto del dashboard:
// «Slight FORCE profile», «Moderate VELOCITY profile», «BALANCED profile»… Compararlo con 'force' no casaba nunca, y por eso el tractor no salía
// aunque la ficha dijera «Slight FORCE profile» (lo vio el usuario el 4/12/2026). Se agrupan las cinco etiquetas en tres familias; «INVALID data»
// no es ninguna. Una prueba comprueba esta función CONTRA `FV_CLASSES`, así que si allí se añade o renombra un perfil, falla aquí.
export const familiaFv = (etiqueta) => {
  const t = String(etiqueta ?? '');
  if (!t || /INVALID/i.test(t)) return null;
  if (/FORCE\s+profile/i.test(t)) return 'force';
  if (/VELOCITY\s+profile/i.test(t)) return 'velocity';
  if (/BALANCED\s+profile/i.test(t)) return 'balanced';
  return null;
};

// Las imágenes, agrupadas por el bloque del COMPOSITE al que se enganchan. `donde` es el id de la cualidad junto a cuyo nombre se dibuja la
// miniatura; `tipo` distingue las que dependen de una interpretativa (DSI, EUR, perfil carga-velocidad) de las que miran la puntuación.
export const GRUPOS = [
  {
    clave: 'dsi', donde: 'isometric', titulo: 'DSI', porPierna: true,
    imagenes: [
      { clave: 'dsi-arco-compuesto', archivo: 'metafora-dsi-arco-compuesto.png', alt: 'Arco compuesto moderno', titulo: 'Arco compuesto',
        condicion: 'Knee Iso-Push MAYOR DE 75 Y SL CMJ CONCENTRIC PEAK FORCE / BM MAYOR DE 75',
        prueba: ({ knee, sl }) => alto(knee) && alto(sl) },
      { clave: 'dsi-tirachinas', archivo: 'metafora-dsi-tirachinas.png', alt: 'Tirachinas de horquilla con gomas', titulo: 'Tirachinas',
        condicion: 'Knee Iso-Push MENOR DE 35 Y SL CMJ CONCENTRIC PEAK FORCE / BM MAYOR DE 75',
        prueba: ({ knee, sl }) => bajo(knee) && alto(sl) },
      { clave: 'dsi-catapulta', archivo: 'metafora-dsi-catapulta.png', alt: 'Catapulta medieval de madera', titulo: 'Catapulta',
        condicion: 'Knee Iso-Push MAYOR DE 75 Y SL CMJ CONCENTRIC PEAK FORCE / BM MENOR DE 35',
        prueba: ({ knee, sl }) => alto(knee) && bajo(sl) },
      { clave: 'dsi-arco-juguete', archivo: 'metafora-dsi-arco-juguete.png', alt: 'Arco de juguete de colores', titulo: 'Arco de juguete',
        condicion: 'Knee Iso-Push MENOR DE 35 Y SL CMJ CONCENTRIC PEAK FORCE / BM MENOR DE 35',
        prueba: ({ knee, sl }) => bajo(knee) && bajo(sl) },
    ],
  },
  {
    clave: 'fv', donde: 'propulsive', titulo: 'Back Squat load–velocity profile',
    imagenes: [
      { clave: 'fv-tractor', archivo: 'metafora-fv-tractor.png', alt: 'Tractor agrícola', titulo: 'Tractor',
        condicion: '«FORCE PROFILE» = déficit de fuerza ante cargas ligeras', prueba: ({ fv }) => familiaFv(fv) === 'force' },
      { clave: 'fv-deportivo', archivo: 'metafora-fv-deportivo.png', alt: 'Coche deportivo', titulo: 'Deportivo',
        condicion: 'BALANCED PROFILE', prueba: ({ fv }) => familiaFv(fv) === 'balanced' },
      { clave: 'fv-moto', archivo: 'metafora-fv-moto.png', alt: 'Moto de competición', titulo: 'Moto de competición',
        condicion: '«VELOCITY PROFILE» = déficit de fuerza ante cargas elevadas', prueba: ({ fv }) => familiaFv(fv) === 'velocity' },
    ],
  },
  {
    // La única comparación entre DOS cualidades. La miniatura se dibuja junto a la que gana, que es de la que habla la imagen.
    clave: 'perfil', titulo: `${nom('decel')} vs ${nom('propulsive')}`,
    imagenes: [
      { clave: 'decel-cabra', archivo: 'metafora-decel-cabra.png', alt: 'Cabra montesa frenando en bajada', titulo: 'Cabra montesa', donde: 'decel',
        condicion: `${NOM('decel')} ${SEPARACION_PERFIL} PUNTOS MÁS QUE ${NOM('propulsive')}`,
        prueba: ({ decel, propulsive }) => Number.isFinite(decel) && Number.isFinite(propulsive) && decel - propulsive >= SEPARACION_PERFIL },
      { clave: 'prop-galgo', archivo: 'metafora-prop-galgo.png', alt: 'Galgo acelerando en carrera', titulo: 'Galgo', donde: 'propulsive',
        condicion: `${NOM('propulsive')} ${SEPARACION_PERFIL} PUNTOS MÁS QUE ${NOM('decel')}`,
        prueba: ({ decel, propulsive }) => Number.isFinite(decel) && Number.isFinite(propulsive) && propulsive - decel >= SEPARACION_PERFIL },
    ],
  },
  {
    clave: 'shortgct', donde: 'shortgct', titulo: nom('shortgct'),
    imagenes: [
      { clave: 'gct-canguros', archivo: 'metafora-gct-canguros.jpg', alt: 'Canguros saltando', titulo: 'Canguros',
        condicion: `${nom('shortgct')} MÁS DE 75 PUNTOS`, prueba: ({ score }) => alto(score) },
      { clave: 'gct-rinoceronte', archivo: 'metafora-gct-rinoceronte.png', alt: 'Rinoceronte', titulo: 'Rinoceronte',
        condicion: `${nom('shortgct')} MENOR DE 35 PUNTOS`, prueba: ({ score }) => bajo(score) },
    ],
  },
  {
    clave: 'explosive', donde: 'explosive', titulo: nom('explosive'),
    imagenes: [
      { clave: 'explosive-serpiente', archivo: 'metafora-explosive-serpiente.jpg', alt: 'Serpiente de cascabel atacando', titulo: 'Serpiente de cascabel',
        condicion: `${NOM('explosive')} MÁS DE 75 PUNTOS`, prueba: ({ score }) => alto(score) },
    ],
  },
  {
    // Las dos piden la MISMA puntuación alta: lo que las separa es cómo llega el jugador a ella. Con poca profundidad y contacto corto, el muelle
    // es el duro y comprimido; con mucha profundidad y contacto largo, el que se estira. Los percentiles de DEPTH y CONTRACTION TIME están
    // orientados a rendimiento y en esas dos variables «más bajo es mejor», así que un percentil bajo significa MÁS profundidad y MÁS tiempo.
    clave: 'reactivity', donde: 'reactivity', titulo: 'Energy Storage / Reactivity',
    imagenes: [
      { clave: 'react-muelle-extendido', archivo: 'metafora-react-muelle-extendido.png', alt: 'Muelle largo de espiras separadas', titulo: 'Muelle largo',
        condicion: `ENERGY STORAGE / REACTIVITY MAYOR DE ${UMBRAL_ALTO} CON DEPTH Y CONTACT TIME MENOR DE ${String(UMBRAL_PROFUNDIDAD).replace('.', ',')}`,
        prueba: ({ score, depth, ct }) => alto(score) && Number.isFinite(depth) && Number.isFinite(ct) && depth < UMBRAL_PROFUNDIDAD && ct < UMBRAL_PROFUNDIDAD },
      { clave: 'react-muelle-comprimido', archivo: 'metafora-react-muelle-comprimido.png', alt: 'Muelle corto de espiras juntas', titulo: 'Muelle corto',
        condicion: `ENERGY STORAGE / REACTIVITY MAYOR DE ${UMBRAL_ALTO} CON DEPTH Y CONTACT TIME MAYOR DE 50`,
        prueba: ({ score, depth, ct }) => alto(score) && Number.isFinite(depth) && Number.isFinite(ct) && depth >= UMBRAL_PROFUNDIDAD && ct >= UMBRAL_PROFUNDIDAD },
    ],
  },
  {
    // INVERTIDO respecto del PowerPoint, por decisión del usuario: ver la cabecera de este fichero.
    clave: 'eur', donde: 'reactivity', titulo: 'EUR',
    imagenes: [
      { clave: 'eur-muelle', archivo: 'metafora-eur-muelle.png', alt: 'Muelle metálico', titulo: 'Muelle',
        condicion: `EUR MAYOR DE ${UMBRAL_EUR_ALTO}`, prueba: ({ eur }) => Number.isFinite(eur) && eur > UMBRAL_EUR_ALTO },
      { clave: 'eur-gato', archivo: 'metafora-eur-gato.png', alt: 'Gato hidráulico de taller', titulo: 'Gato hidráulico',
        condicion: `EUR MENOR DE ${UMBRAL_BAJO}`, prueba: ({ eur }) => bajo(eur) },
    ],
  },
];

// Todas las imágenes en una lista plana, con el grupo al que pertenecen. La usa el generador del manifiesto.
export const IMAGENES = GRUPOS.flatMap((g) => g.imagenes.map((im) => ({ ...im, grupo: g.clave, grupoTitulo: g.titulo, donde: im.donde ?? g.donde })));
export const ARCHIVOS = IMAGENES.map((im) => im.archivo);
export const imagenDe = (clave) => IMAGENES.find((im) => im.clave === clave) ?? null;

// Qué metáforas le tocan a un jugador. `datos` trae los percentiles y puntuaciones ya calculados por el COMPOSITE: aquí no se calcula ninguno, para
// que no haya una segunda definición de nada.
//   datos = { scores: { [idCualidad]: número|null }, dsi: { L: {knee, sl}, R: {knee, sl} }, eur, fv, depth, ct }
// Devuelve una lista por cualidad, lista para dibujar.
export function metaforasDe(datos = {}) {
  const { scores = {}, dsi = {}, eur = null, fv = null, depth = null, ct = null } = datos;
  const salida = [];
  for (const g of GRUPOS) {
    if (g.porPierna) {
      // Una imagen por pierna; si las dos caen en la misma, se dibuja una sola con las dos etiquetas.
      const porClave = new Map();
      for (const sd of ['L', 'R']) {
        const c = dsi?.[sd];
        if (!c) continue;
        const im = g.imagenes.find((x) => x.prueba({ knee: c.knee, sl: c.sl }));
        if (!im) continue;
        if (!porClave.has(im.clave)) porClave.set(im.clave, { ...im, grupo: g.clave, grupoTitulo: g.titulo, donde: g.donde, lados: [] });
        porClave.get(im.clave).lados.push(sd);
      }
      salida.push(...porClave.values());
      continue;
    }
    const ctx = { score: scores[g.donde] ?? null, decel: scores.decel ?? null, propulsive: scores.propulsive ?? null, eur, fv, depth, ct };
    const im = g.imagenes.find((x) => x.prueba(ctx));
    if (im) salida.push({ ...im, grupo: g.clave, grupoTitulo: g.titulo, donde: im.donde ?? g.donde, lados: [] });
  }
  return salida;
}

// Las metáforas agrupadas por la cualidad junto a la que se dibujan, que es como las consume la tabla.
export function porCualidad(datos) {
  const out = {};
  for (const m of metaforasDe(datos)) (out[m.donde] ??= []).push(m);
  return out;
}

// Las metáforas indexadas por GRUPO (dsi, eur, fv, …). La tabla las dibuja junto al nombre de la cualidad, y el desglose las repite junto a la fila
// concreta que las motiva: la del DSI al lado del DSI, la del EUR al lado del EUR y la del perfil al lado del Back Squat (4/12/2026, pedido del
// usuario). Para el DSI, que va por pierna, `enPierna` devuelve la que toca a cada lado.
export function porGrupo(datos) {
  const out = {};
  for (const m of metaforasDe(datos)) (out[m.grupo] ??= []).push(m);
  return out;
}
export const enPierna = (ms, sd) => (ms ?? []).find((m) => (m.lados ?? []).includes(sd)) ?? null;

export const NOTA_METAFORAS = 'Las imágenes son material para explicarle al jugador cómo es, no una medida: no puntúan, no entran en ninguna media y no cambian ningún número. Aparecen solo cuando se cumple su condición, que se lee al pasar el ratón y en el desglose.';
