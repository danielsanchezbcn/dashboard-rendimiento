import { daysBetween } from './fechas.js';

// ruido.js — cuánto baila cada test por sí solo, medido con los datos del propio usuario (5/12/2026).
//
// EL PROBLEMA. Si repites un CMJ a un jugador el lunes y el miércoles sin que haya pasado nada, el número no sale igual. Hasta hoy el dashboard
// presentaba todos los valores con la misma seguridad: «11 % de asimetría» se leía como un hecho. Medido sobre los datos reales del usuario, la
// asimetría de `ecc decel rfd` baila 9,5 puntos ella sola, así que ese 11 % podría ser perfectamente 0. Entre dos tercios y tres cuartos de las
// asimetrías de la plantilla no se distinguen de cero. Eso no invalida comparar ENTRE jugadores —ahí las diferencias son mucho mayores que el
// baile— pero sí invalida leer la cifra de un jugador suelto como si fuera exacta.
//
// EL MÉTODO. El de Hopkins, que es el estándar en ciencias del deporte:
//   · ERROR TÍPICO (te): se toman parejas de sesiones del mismo jugador y el mismo test separadas por pocos días, se mira cuánto cambió el valor
//     y se calcula la desviación típica de esos cambios dividida por √2. Ese √2 no es un adorno: la diferencia entre dos medidas arrastra el
//     error de las dos, así que para quedarse con el error de UNA hay que dividir.
//   · CV %: el mismo error en porcentaje, calculado sobre logaritmos, que es lo correcto cuando el error crece con el tamaño del valor. Solo se
//     calcula si todos los valores son positivos; en una asimetría con signo no tiene sentido y se devuelve null.
//   · SWC (cambio que merece la pena): 0,2 × la desviación típica ENTRE jugadores. Es el convenio de Cohen para «efecto pequeño». Comparado con
//     el error típico dice si el test sirve para lo que se le pide: si baila más de lo que te importaría detectar, no sirve para eso.
//   · MDC95 (cambio mínimo detectable): te × 1,96 × √2 ≈ 2,77 × te. Cuánto tiene que moverse un jugador entre dos tests para poder decir que se
//     ha movido de verdad.
//   · Para UNA medida suelta, el margen es 1,96 × te. Un valor cuyo tamaño no supera ese margen no se distingue de cero.
//
// LA VENTANA. Por defecto 7 días. Cuanto más larga, más parejas —y la estimación es más estable— pero más cambio biológico real se cuela dentro
// y el error sale inflado. Medido en los datos del usuario: a 7 días, 68 parejas de CMJ; a 14, 120, con errores entre un 15 y un 35 % mayores.
// Se queda en 7 porque inflar el error hace que se descarten como ruido asimetrías que son reales, y para decidir sobre un jugador ese es el
// error que más caro sale.

// La diferencia en días se toma de `fechas.js`, que es la casa canónica y fuerza la hora UTC en los dos extremos. Este módulo llegó a tener su
// PROPIA copia —la cuarta del proyecto— hasta que la auditoría del 5/12/2026 la encontró. Daba el mismo resultado, pero una cuarta copia de un
// concepto que ya tiene dueño es exactamente el camino por el que las otras tres se desviaron entre sí.
export const VENTANA_DIAS = 7;
// Por debajo de esto no se calcula nada. Con pocas parejas el error típico es a su vez ruido, y un suelo de ruido mal medido es peor que ninguno.
export const MIN_PAREJAS = 10;
// Desde cuántos jugadores tiene sentido calcular la dispersión entre ellos para el SWC.
export const MIN_ENTRE = 8;
export const K_IC95 = 1.96;
// 23/12/2026: el nivel de confianza del margen de medición pasa a ser elegible (Ajustes). 1,96 = 95 %, 1,645 = 90 %. El 95 % es el que
// usa Exell et al. (2012) al contrastar la asimetría contra la variabilidad intra-pierna, y el que se da por supuesto cuando la literatura
// escribe «MDC» sin más. El 90 % existe porque parte de las ciencias del deporte lo prefiere cuando dejar pasar un efecto real cuesta más
// que una falsa alarma. No hay un consenso único: por eso se elige, y por eso el valor por defecto es el más conservador.
export const K_IC90 = 1.645;
export const K_SWC = 0.2;

// ---------- Las palabras del margen de repetición (26/12/2026) ----------
//
// Viven aquí, con el concepto que nombran, y no en `asimetria-contexto.js`: desde allí cerraban un ciclo de importación con `intervencion.js` y,
// sobre todo, las usan ya tres pantallas (asimetrías, déficits y la propuesta de intervención). Un texto que usan tres pantallas y vive en la casa
// de una de ellas acaba copiado en las otras dos, que es como este proyecto se llenó de cuatro copias de la misma idea.
//
// Por qué estas palabras y no «measurement margin». El usuario, literal: «‘Measurement margin’ no me dice nada», y antes «la palabra margen no me
// parece claro lo que quiere decir». Tenía razón: nombraba el ESTADÍSTICO y no la pregunta, y en inglés «error» se lee como «equivocación», que no
// es lo que pasa. Lo que pasa es que si repites el test, el número se mueve.
//
// Por qué la franja NO se llama «reliability range», que sería la palabra única y más limpia: «inside the reliability range» se lee como «dentro de
// lo fiable», que es lo CONTRARIO de lo que significa. La palabra se invierte sola. Así que la franja se nombra por lo que ocurre («repeat») y
// «reliability» se reserva para el caso sin datos, donde además nombra la pantalla que lo arregla y no puede invertirse.
// 27/12/2026 — UNA SOLA FORMA DE DECIRLO EN TODO EL DASHBOARD. Antes convivían tres: las marcas decían «real change / ≈ within noise», este eje decía
// «beyond what a repeat could change / a repeat could erase it», y la pantalla de fiabilidad lo contaba con «moves on its own». Tres vocabularios
// para una idea, y el usuario preguntó qué significaba «within noise», que era el peor de los tres por usar jerga («ruido») sin definirla.
//
// LA PAREJA ES «reliable X» / «no reliable X», por decisión del usuario, y la elección tiene fundamento:
//   · «reliable change» es término establecido: el Reliable Change Index de Jacobson y Truax (1991) es exactamente esto, un cambio que supera el
//     error de medida. Sube el registro sin inventar nada.
//   · se descartó «unreliable change», que fue la primera idea, porque AFIRMA que hay un cambio y luego lo desacredita. Lo que sabemos cuando algo
//     queda por debajo del umbral no es que el cambio sea malo: es que no sabemos si ha habido cambio. «No reliable X» dice eso y no más.
//   · se descartó también nombrar el umbral en la etiqueta («below MDC₉₅»), que parecía más preciso y habría sido un error: el umbral del CAMBIO
//     (mdc95 = te·k·√2, dos mediciones) es un 41 % mayor que el de una medición sola (margen = te·k, el que usan las asimetrías). Una etiqueta
//     común habría anunciado en asimetrías un umbral que no es el suyo. Nombrar la CONCLUSIÓN y no el umbral permite la misma estructura en los dos
//     sitios sin mentir en ninguno; el umbral de cada caso sigue en el `title` y en el cálculo, que es donde tiene sentido.
//
// El SUJETO cambia según la pantalla y por eso esto es una función y no un texto fijo: en asimetrías es «asymmetry», en un déficit de valor es
// «difference» —no es ninguna asimetría, es la distancia al P50 La Liga— y en la evolución es «change». Escribir «asymmetry» en una fila que no lo
// es sería volver a decir mal las cosas por comodidad.
export const SUJETO_FIABILIDAD = { asimetria: 'asymmetry', valor: 'difference', cambio: 'change' };

export const rotuloFiabilidad = (fiabilidad, sujeto = SUJETO_FIABILIDAD.asimetria) => (
  fiabilidad === 'fuera' ? `reliable ${sujeto}`
    : fiabilidad === 'dentro' ? `no reliable ${sujeto}`
      : fiabilidad === 'sin-datos' ? 'no reliability data for this test'
        : '');

// La forma de asimetrías, que es la que usan el cuadro y la escala. Sale de la función de arriba: un solo sitio donde cambiar las palabras.
export const ROTULO_FIABILIDAD = {
  fuera: rotuloFiabilidad('fuera'),
  dentro: rotuloFiabilidad('dentro'),
  'sin-datos': rotuloFiabilidad('sin-datos'),
};

// La misma frase recortada para la fila del cuadro de métricas, donde la letra es de 9 px y solo hay 164 px: «no reliability data for this test» se
// saldría. Es un RECORTE de la de arriba, nunca otra redacción —quitarle «for this test» no cambia lo que dice, porque la fila ya es un test—, y por
// eso se escribe aquí al lado. El estado «fuera» no escribe nada: lo dice el borde continuo de la píldora, sin gastar una línea en cada fila.
export const ROTULO_FIABILIDAD_CORTO = {
  fuera: '',
  dentro: ROTULO_FIABILIDAD.dentro,
  'sin-datos': 'no reliability data',
};

const media = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;
export function desviacion(xs) {
  if (!xs || xs.length < 2) return null;
  const m = media(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

// ---------- Las parejas ----------

// Parejas de sesiones consecutivas del mismo jugador y el mismo test separadas como mucho por `ventana` días.
// Solo cuentan las sesiones válidas: una excluida no dice nada sobre cuánto baila el aparato.
export function parejasCercanas(sessions, { ventana = VENTANA_DIAS, testId = null } = {}) {
  const porPT = new Map();
  for (const s of sessions ?? []) {
    if (s.status && s.status !== 'valid') continue;
    if (testId !== null && s.testId !== testId) continue;
    // 20/12/2026: el protocolo entra en la clave. Dos formas de hacer el mismo test dan valores distintos por motivos que no son el error de
    // medición, así que emparejarlas infla el error típico y sube el listón para llamar «mejora» a un cambio. Con un solo protocolo (o ninguno)
    // esto no cambia nada; con dos, las parejas dejan de mezclarse y cada protocolo tiene su margen.
    const k = `${s.playerId}|${s.testId}|${s.protocolId ?? ''}`;
    if (!porPT.has(k)) porPT.set(k, []);
    porPT.get(k).push(s);
  }
  const out = [];
  for (const arr of porPT.values()) {
    arr.sort((a, b) => String(a.date).localeCompare(String(b.date)));
    for (let i = 1; i < arr.length; i++) {
      const d = daysBetween(String(arr[i - 1].date).slice(0, 10), String(arr[i].date).slice(0, 10));
      if (d < 0 || d > ventana) continue;
      out.push({ antes: arr[i - 1], despues: arr[i], dias: d });
    }
  }
  return out;
}

// ---------- Las cuentas ----------

// Error típico a partir de las parejas de valores [antes, después].
export function errorTipico(pares) {
  const ps = (pares ?? []).filter(([a, b]) => Number.isFinite(a) && Number.isFinite(b));
  if (ps.length < 2) return { n: ps.length, te: null, cv: null, media: null };
  const difs = ps.map(([a, b]) => b - a);
  const te = desviacion(difs) / Math.SQRT2;
  const m = media(ps.map(([a, b]) => (a + b) / 2));
  // El CV solo tiene sentido en una escala donde el cero es el cero. En una asimetría con signo, no.
  let cv = null;
  if (ps.every(([a, b]) => a > 0 && b > 0)) {
    const dl = ps.map(([a, b]) => Math.log(b) - Math.log(a));
    cv = (Math.exp(desviacion(dl) / Math.SQRT2) - 1) * 100;
  }
  return { n: ps.length, te, cv, media: m };
}

export const mdc95 = (te) => (Number.isFinite(te) ? te * K_IC95 * Math.SQRT2 : null);
export const margen = (te) => (Number.isFinite(te) ? te * K_IC95 : null);
export const swcDe = (valores) => {
  const xs = (valores ?? []).filter(Number.isFinite);
  if (xs.length < MIN_ENTRE) return null;
  const s = desviacion(xs);
  return Number.isFinite(s) ? K_SWC * s : null;
};

// ¿Este valor es demasiado pequeño para distinguirlo de cero? Se usa con asimetrías, donde el cero es «las dos piernas iguales».
export function dentroDelRuido(valor, te) {
  const m = margen(te);
  if (!Number.isFinite(valor) || !Number.isFinite(m)) return null; // null = no se sabe, que NO es lo mismo que «no»
  return Math.abs(valor) <= m;
}

// ¿Este cambio entre dos tests es mayor que lo que el aparato se mueve solo? LA ÚNICA regla del dashboard para contestarlo: la usan Asimetrías, el
// cuadro unificado, Normative Benchmarking, el COMPOSITE y la escala del test. Devuelve null cuando no se sabe (sin error típico de esa variable),
// que NO es lo mismo que «no es real».
// 20/12/2026, decisión del usuario: alcanzar el mínimo detectable ya cuenta («>=»). El MDC95 es el cambio más pequeño que se puede dar por bueno, así
// que llegar a él basta. Antes hacía falta superarlo, y la escala del test —escrita aparte— usaba el criterio contrario: en ese valor exacto las dos
// pantallas se contradecían.
export function cambioReal(antes, despues, te) {
  const d = mdc95(te);
  if (!Number.isFinite(antes) || !Number.isFinite(despues) || !Number.isFinite(d)) return null;
  return Math.abs(despues - antes) >= d;
}

// Lo que se puede decir de un test con este error típico: si baila más de lo que importaría detectar, no sirve para seguir a un jugador.
export const CALIDADES = [
  { clave: 'buena', hasta: 1, titulo: 'Sirve para seguir a un jugador', nota: 'baila menos de lo que te importaría detectar' },
  { clave: 'justa', hasta: 2, titulo: 'Justa', nota: 'baila casi tanto como lo que te importaría detectar' },
  { clave: 'mala', hasta: Infinity, titulo: 'Solo sirve para comparar entre jugadores', nota: 'baila más de lo que te importaría detectar' },
];
export function calidad(te, swc) {
  if (!Number.isFinite(te) || !Number.isFinite(swc) || swc <= 0) return null;
  const r = te / swc;
  return { ratio: r, ...CALIDADES.find((c) => r <= c.hasta) };
}

// ---------- El cuadro completo, columna a columna ----------

// Devuelve un Map con clave `testId.variableId.lado` y, en cada una, todo lo que se sabe de su ruido.
// `ultimoPorJugador` sirve para la dispersión entre jugadores (el SWC): una observación por jugador, la más reciente.
// `admiteColumna(variableId, antes, despues)` es el mismo filtro de `ruidoDerivado` pero por columna: permite que UNAS variables se construyan con
// menos parejas que otras. Lo usan las excéntricas (24/12/2026), cuyo suelo de ruido estaba inflado por la técnica del salto: ver confusores.js.
// Sin él, nada cambia.
export function ruidoPorColumna(sessions, { ventana = VENTANA_DIAS, minParejas = MIN_PAREJAS, admiteColumna = null } = {}) {
  const parejas = parejasCercanas(sessions, { ventana });
  const acc = new Map();
  const filtrados = new Set();
  for (const { antes, despues } of parejas) {
    const A = antes.values ?? {}, B = despues.values ?? {};
    for (const vid of Object.keys(A)) {
      if (!B[vid]) continue;
      if (admiteColumna) {
        // Tres respuestas: null = esta columna no tiene filtro (y entonces no se marca como filtrada), true = la pareja entra, false = fuera.
        const r = admiteColumna(Number(vid), antes, despues);
        if (r !== null && r !== undefined) {
          filtrados.add(`${despues.testId}.${vid}`);
          if (!r) continue;
        }
      }
      for (const lado of Object.keys(A[vid])) {
        const a = A[vid][lado], b = B[vid][lado];
        if (!Number.isFinite(a) || !Number.isFinite(b)) continue;
        const k = `${despues.testId}.${vid}.${lado}`;
        if (!acc.has(k)) acc.set(k, []);
        acc.get(k).push([a, b]);
      }
    }
  }
  // Una observación por jugador para el SWC: la más reciente de cada uno.
  const ult = new Map();
  for (const s of sessions ?? []) {
    if (s.status && s.status !== 'valid') continue;
    for (const vid of Object.keys(s.values ?? {})) {
      for (const lado of Object.keys(s.values[vid])) {
        const x = s.values[vid][lado];
        if (!Number.isFinite(x)) continue;
        const k = `${s.testId}.${vid}.${lado}`;
        if (!ult.has(k)) ult.set(k, new Map());
        const m = ult.get(k), prev = m.get(s.playerId);
        if (!prev || String(s.date) > prev.fecha) m.set(s.playerId, { fecha: String(s.date), valor: x });
      }
    }
  }
  const out = new Map();
  for (const [k, pares] of acc) {
    if (pares.length < minParejas) continue;
    const e = errorTipico(pares);
    if (!Number.isFinite(e.te)) continue;
    const entre = ult.has(k) ? [...ult.get(k).values()].map((o) => o.valor) : [];
    const swc = swcDe(entre);
    const [testId, variableId, lado] = k.split('.');
    out.set(k, {
      clave: k, testId: Number(testId), variableId: Number(variableId), lado,
      n: e.n, te: e.te, cv: e.cv, media: e.media,
      margen: margen(e.te), mdc95: mdc95(e.te), swc, nEntre: entre.length,
      calidad: calidad(e.te, swc), ventana, filtrado: filtrados.has(`${testId}.${variableId}`),
    });
  }
  return out;
}

// La clave con la que se busca en ese Map, con el mismo formato que usan teamwide y asociaciones.
export const claveRuido = (testId, variableId, lado = 'S') => `${testId}.${variableId}.${lado}`;

// ---------- Valores que no están guardados, sino calculados ----------
//
// La mayoría de las asimetrías NO son una columna del fichero: se calculan a partir de izquierda y derecha. Para esas, el error típico hay que
// medirlo SOBRE LA ASIMETRÍA, no deducirlo del de cada pierna. No es lo mismo y la diferencia no es pequeña: los errores de las dos piernas están
// correlacionados —un día malo lo es para las dos— así que la asimetría puede bailar bastante menos (o bastante más) de lo que sugeriría sumar
// los dos errores. Lo único honesto es calcular la asimetría en cada sesión de la pareja y mirar cuánto se movió.
//
// `valorDe(sesion)` lo pone quien llama: así este módulo no necesita saber cómo se define una asimetría, que es cosa del catálogo, y no aparece
// una segunda definición de «asimetría» —el fallo que ya costó caro dos veces este mes.
// 24/12/2026 — `admitePareja` es un filtro opcional sobre las parejas. Nace para las variables excéntricas, cuyo suelo de ruido estaba inflado por
// la técnica: en el CMJ del usuario, la EDRFD exigía 97,9 N/s/kg para llamar real a un cambio (la mediana de su plantilla es 124), y al construirlo
// solo con parejas en las que el jugador bajó igual de hondo el umbral bajó a 55,3. Casi la mitad de ese «ruido» no era la medida, era el salto.
// Quien no pase un filtro deja el suelo de ruido exactamente como estaba: el parámetro es opcional y por defecto no filtra nada.
export function ruidoDerivado(sessions, { valorDe, ventana = VENTANA_DIAS, testId = null, minParejas = MIN_PAREJAS, admitePareja = null } = {}) {
  const pares = [];
  for (const { antes, despues } of parejasCercanas(sessions, { ventana, testId })) {
    if (admitePareja && !admitePareja(antes, despues)) continue;
    const a = valorDe(antes), b = valorDe(despues);
    if (Number.isFinite(a) && Number.isFinite(b)) pares.push([a, b]);
  }
  if (pares.length < minParejas) return null;
  const e = errorTipico(pares);
  if (!Number.isFinite(e.te)) return null;
  // Para el SWC: el valor más reciente de cada jugador.
  const ult = new Map();
  for (const s of sessions ?? []) {
    if (s.status && s.status !== 'valid') continue;
    if (testId !== null && s.testId !== testId) continue;
    const x = valorDe(s);
    if (!Number.isFinite(x)) continue;
    const prev = ult.get(s.playerId);
    if (!prev || String(s.date) > prev.fecha) ult.set(s.playerId, { fecha: String(s.date), valor: x });
  }
  const entre = [...ult.values()].map((o) => o.valor);
  const swc = swcDe(entre);
  return { n: e.n, te: e.te, cv: e.cv, media: e.media, margen: margen(e.te), mdc95: mdc95(e.te), swc, nEntre: entre.length, calidad: calidad(e.te, swc), ventana, filtrado: !!admitePareja };
}
