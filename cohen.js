// cohen.js — método de Daniel Cohen para el CMJ: bandas de asimetría sobre la media y la desviación típica de la PLANTILLA, mapa de fases del ciclo
// salto-aterrizaje y orientación del perfil de salto. Lógica pura: ni base de datos ni interfaz.
//
// De dónde sale (1/12/2026). Fuentes: los informes del propio Cohen que el usuario subió al proyecto —«COHEN IN-SEASON PROFILE REPORT 2023»,
// «COHEN CB AUGUST 23», «COHEN CENTRAL DEFENDER AUGUST 23», «COHEN END SEASON 23 24», «DL CMJ KINETIC ASYMMETRIES», los resúmenes de Yan Couto y
// Savio— y el esquema de fases de Cohen y Kennedy, «Essentials of Sports Science» (NSCA, 2021), que es el que él mismo cita en sus diapositivas.
//
// Qué AÑADE y qué NO toca. Esto es un añadido: no sustituye ni modifica el percentil de asimetría que ya calcula el dashboard, ni los umbrales de
// Déficits, ni ninguna otra regla existente. Decisión del usuario (1/12/2026), literal: «Solo la banda de Cohen». Así que aquí no hay percentiles:
// solo la clasificación por media y desviación típica de la plantilla.
//
// LA DIFERENCIA IMPORTANTE con el percentil del dashboard, y por qué. El percentil se calcula SIN el jugador evaluado (regla D28a: su propio valor no
// debe mover la referencia que lo juzga). La banda de Cohen se calcula CON él dentro, porque:
//   · es lo que hace Cohen: su media y su SD son las del equipo entero, él incluido;
//   · y sobre todo, porque si cada jugador tuviera su propia banda, el gráfico de plantilla de Team-Wide no podría dibujar UNA línea de 0,5 SD: habría
//     una por jugador, y el mismo 9 % saldría «MOD HIGH» en una pantalla y «NORMAL» en otra. Esa clase de incoherencia entre pantallas es exactamente
//     el fallo que ya costó caro en el bloque Déficits.
// Consecuencia honesta de la elección: en una plantilla pequeña, un jugador muy asimétrico sube la media y la SD, y eso relaja la banda que lo juzga.
// Por eso hay N mínimo, y por eso la pantalla lo dice en lugar de callarlo.
//
// Lo que este método NO puede dar con los datos de hoy, y que por tanto no se promete en ninguna parte:
//   · Cohen elige el intento con el FT:CT más alto de la sesión. Los ficheros importados traen UN valor agregado por sesión, no intento a intento.
//   · Cohen dibuja el total y las dos piernas por separado. En el CMJ el usuario solo tiene el valor bilateral y cinco asimetrías ya calculadas.
//   · Nada que necesite la curva fuerza-tiempo.

// ---------- Bandas ----------

// Las tres bandas, en el orden en que empeoran. Los límites no se solapan y el borde exacto cae SIEMPRE en la banda mejor (misma regla que el usuario
// fijó el 30/11/2026 para el ratio knee÷ankle: «el P35 exacto cuenta como por encima»). Cohen las escribe así: 0 a +0,5 SD, +0,5 a +1 SD, > 1 SD.
export const BANDAS_COHEN = [
  { clave: 'normal', titulo: 'NORMAL', banda: 'verde', rango: '0 a media + 0,5 SD' },
  { clave: 'mod-alta', titulo: 'MOD HIGH', banda: 'amarillo', rango: 'media + 0,5 SD a media + 1 SD' },
  { clave: 'alta', titulo: 'HIGH', banda: 'rojo', rango: 'por encima de media + 1 SD' },
];
export const defBanda = (clave) => BANDAS_COHEN.find((b) => b.clave === clave) ?? null;

// Margen para que un valor que cae EXACTAMENTE en el límite no cambie de banda por el error de coma flotante (0,1 + 0,2 ≠ 0,3). Mismo recurso que en
// las bandas del ratio: se compara con holgura en lugar de confiar en la igualdad de dos decimales.
const EPS = 1e-9;

// Media y desviación típica de una muestra, con n − 1 (criterio habitual en los informes de equipo y el que usa la función STDEV de Excel, que es con
// la que el usuario contrasta). Importa decirlo: con n − 1 la SD es algo mayor, la banda queda algo más alta y se marca a menos gente.
export function mediaSd(valores) {
  const xs = (valores ?? []).filter((x) => Number.isFinite(x));
  const n = xs.length;
  if (!n) return { n: 0, media: null, sd: null };
  const media = xs.reduce((a, b) => a + b, 0) / n;
  if (n < 2) return { n, media, sd: null };
  const sd = Math.sqrt(xs.reduce((a, x) => a + (x - media) ** 2, 0) / (n - 1));
  return { n, media, sd };
}

// Las dos líneas que separan las bandas de UNA variable, a partir de las asimetrías de la plantilla (en MAGNITUD: Cohen clasifica cuánta asimetría
// hay, no hacia qué pierna). `minN` es la misma «muestra mínima» configurable que usan los percentiles: no se inventa un segundo umbral que el
// usuario no conozca ni pueda cambiar.
export function bandasDe({ valores, minN = 10 }) {
  const { n, media, sd } = mediaSd((valores ?? []).map((x) => (Number.isFinite(x) ? Math.abs(x) : x)));
  const base = { n, minN, media, sd, limite05: null, limite1: null, suficiente: false, razon: null };
  if (n < minN) return { ...base, razon: `Muestra insuficiente para trazar las bandas (N = ${n}, mínimo ${minN}).` };
  if (!Number.isFinite(sd)) return { ...base, razon: 'Hace falta más de un jugador para calcular la desviación típica.' };
  if (sd === 0) return { ...base, razon: 'Todas las asimetrías de la plantilla son idénticas: la desviación típica es 0 y no hay bandas que trazar.' };
  return { ...base, limite05: media + 0.5 * sd, limite1: media + sd, suficiente: true };
}

// Banda de una magnitud concreta. Devuelve null si no hay bandas (muestra insuficiente) o si no hay valor: una banda inventada es peor que un hueco.
export function bandaDe(magnitud, bandas) {
  if (!bandas?.suficiente || !Number.isFinite(magnitud)) return null;
  const m = Math.abs(magnitud);
  if (m <= bandas.limite05 + EPS) return 'normal';
  if (m <= bandas.limite1 + EPS) return 'mod-alta';
  return 'alta';
}

// ---------- Fases del ciclo salto-aterrizaje ----------

// Las fases, en el orden en que ocurren. Los nombres y el reparto son los del esquema de Cohen y Kennedy (NSCA, 2021): descarga y cedimiento →
// frenado → concéntrica → vuelo → aterrizaje. Aquí solo figuran las fases en las que el usuario TIENE una asimetría medida; las demás no se dibujan
// vacías para que el mapa no prometa datos que no existen.
// 3/12/2026: corregidas con la guía de fuerza-plataformas de VALD que aportó el usuario («FASES_SALTO.pptx»), que es la fuente buena para cómo está
// troceado el salto en los ficheros que importa. Lo que cambia respecto de la primera versión:
//   · La FASE EXCÉNTRICA no es «el frenado»: contiene tres tramos seguidos —descarga (unweighting), frenado (braking) y deceleración—.
//   · Las dos asimetrías ECC DECEL pertenecen al tramo de DECELERACIÓN, el último de la excéntrica, no al frenado. Ese tramo va desde que los newtons
//     vuelven a igualar al peso corporal hasta el pico máximo que marca el inicio de la concéntrica.
//   · Ese pico es el PICO DE FUERZA DE DESPEGUE, y debe coincidir con velocidad = 0. Si llega después, el jugador necesita fuerza concéntrica para
//     generar altura. No es el pico de potencia, que llega mucho más tarde.
//   · La FASE CONCÉNTRICA está partida en P1 y P2, y el impulso concéntrico de 100 ms cae en P1.
// Dos definiciones más de esa guía, que conviene no perder: el TIEMPO DE CONTRACCIÓN va del inicio del movimiento al despegue (excéntrica +
// concéntrica), y el IMPULSO = frenado + deceleración + concéntrica (P1 + P2).
export const FASES_SALTO = [
  { clave: 'deceleracion', titulo: 'Excéntrica · deceleración', orden: 1, descripcion: 'El último tramo de la fase excéntrica: desde que la fuerza vuelve a igualar al peso corporal hasta el pico que marca el inicio de la concéntrica. Aquí se decide cuánta fuerza se acumula para frenar y a qué velocidad se produce.' },
  { clave: 'concentrico-temprano', titulo: 'Concéntrica · primeros 100 ms (P1)', orden: 2, descripcion: 'El arranque del empuje, ya con velocidad positiva. Es la ventana que más se parece a la de un gesto deportivo real: producción de fuerza limitada por el tiempo.' },
  { clave: 'concentrico', titulo: 'Concéntrica completa (P1 + P2)', orden: 3, descripcion: 'Todo el empuje hasta el despegue. Es la fase que determina la altura del salto.' },
  { clave: 'aterrizaje', titulo: 'Aterrizaje', orden: 4, descripcion: 'La recepción. Una asimetría aquí es una diferencia en la carga que absorbe cada pierna, no en la que produce.' },
];
export const defFase = (clave) => FASES_SALTO.find((f) => f.clave === clave) ?? null;

// Las cinco asimetrías del CMJ que el usuario ya importa de VALD, cada una en su fase. Se reconocen por el NOMBRE de la variable, no por su id: los
// ids cambian de una base a otra y el nombre es el que escribe el fichero de VALD. Si alguna no está en su catálogo, simplemente no aparece.
export const ASIMETRIAS_CMJ = [
  { clave: 'ecc-decel-rfd', re: /^ecc\s*decel\s*rfd\s*asym$/i, fase: 'deceleracion', orden: 1, titulo: 'Ritmo de producción de fuerza en la deceleración', lee: 'A qué velocidad sube la fuerza de cada pierna al final de la bajada. VALD la asocia a la rigidez (stiffness).' },
  { clave: 'ecc-decel-impulso', re: /^ecc\s*decel(eration)?\s*impulse\s*asym$/i, fase: 'deceleracion', orden: 2, titulo: 'Impulso de deceleración', lee: 'Cuánta fuerza total acumula cada pierna en ese mismo tramo.' },
  { clave: 'con-impulso-100', re: /^con\s*impulse\s*100\s*ms\s*asym$/i, fase: 'concentrico-temprano', orden: 3, titulo: 'Impulso concéntrico en 100 ms', lee: 'Cuánto aporta cada pierna en los primeros 100 ms de empuje (P1).' },
  { clave: 'con-impulso', re: /^con\s*impulse\s*asym$/i, fase: 'concentrico', orden: 4, titulo: 'Impulso concéntrico total', lee: 'Cuánto aporta cada pierna al empuje completo (P1 + P2), que es el que da la altura.' },
  { clave: 'fuerza-aterrizaje', re: /^peak\s*landing\s*force\s*asym$/i, fase: 'aterrizaje', orden: 5, titulo: 'Fuerza pico de aterrizaje', lee: 'Cuánta carga de la recepción absorbe cada pierna.' },
];
// El orden de `ASIMETRIAS_CMJ` ya es el del ciclo, pero se ordena de forma explícita para que añadir una variable a la lista no cambie el mapa por accidente.
export const defAsimetriaCmj = (variable) => ASIMETRIAS_CMJ.find((d) => d.re.test(String(variable?.name ?? '').trim())) ?? null;
export const esAsimetriaCmjDeCohen = (variable) => defAsimetriaCmj(variable) !== null;
export const ordenarPorFase = (filas) => [...filas].sort((a, b) => (a.def?.orden ?? 99) - (b.def?.orden ?? 99));

// ---------- Perfil de asimetrías de un jugador ----------

// `entradas` = una por variable: { variable, pct (con signo: derecha +, izquierda −), fecha, valores (las asimetrías de la plantilla en esa variable) }.
// Devuelve las filas ya clasificadas y ordenadas por fase, cada una con su banda y su lado.
export function perfilAsimetriasCmj({ entradas = [], minN = 10 } = {}) {
  const filas = entradas
    .map((e) => {
      const def = defAsimetriaCmj(e.variable);
      if (!def) return null;
      const bandas = bandasDe({ valores: e.valores ?? [], minN });
      const magnitud = Number.isFinite(e.pct) ? Math.abs(e.pct) : null;
      const banda = bandaDe(magnitud, bandas);
      return { def, fase: defFase(def.fase), variable: e.variable, fecha: e.fecha ?? null, pct: Number.isFinite(e.pct) ? e.pct : null, magnitud, bandas, banda,
        lado: !Number.isFinite(e.pct) || Math.abs(e.pct) < 0.05 ? '' : e.pct > 0 ? 'R' : 'L' };
    })
    .filter(Boolean);
  const ordenadas = ordenarPorFase(filas);
  return { filas: ordenadas, ...discrepancias(ordenadas) };
}

// El marcado de Cohen. En sus informes marca al jugador que tiene «una o más asimetrías HIGH, o discrepancias entre fases». Lo segundo lo escribe en
// prosa, así que aquí se concreta en dos reglas comprobables, y se dice cuál se ha cumplido en lugar de dar un veredicto sin explicación:
//   · `alta`  — hay al menos una asimetría por encima de media + 1 SD.
//   · `lado`  — dos fases con asimetría apreciable (MOD HIGH o más) apuntan a piernas DISTINTAS. Dos asimetrías diminutas de signo opuesto son ruido,
//               así que las NORMAL no cuentan para esta regla.
//   · `fase`  — hay a la vez una HIGH y una NORMAL: la asimetría está confinada en una fase en lugar de ser general, que es justo lo que él manda mirar.
// Marca (`marcado`) cualquiera de las dos primeras. `fase` no marca por sí sola, porque solo puede darse si ya hay una HIGH.
export function discrepancias(filas) {
  const con = (filas ?? []).filter((f) => f.banda !== null);
  const altas = con.filter((f) => f.banda === 'alta');
  const normales = con.filter((f) => f.banda === 'normal');
  const apreciables = con.filter((f) => f.banda !== 'normal' && f.lado);
  const lados = [...new Set(apreciables.map((f) => f.lado))];
  const motivos = [];
  if (altas.length) motivos.push({ clave: 'alta', texto: `${altas.length === 1 ? 'Una asimetría' : `${altas.length} asimetrías`} por encima de media + 1 SD de la plantilla: ${altas.map((f) => f.def.titulo.toLowerCase()).join(', ')}.` });
  if (lados.length > 1) motivos.push({ clave: 'lado', texto: `Las fases no apuntan a la misma pierna: ${apreciables.map((f) => `${f.def.titulo.toLowerCase()} hacia la ${f.lado === 'L' ? 'izquierda' : 'derecha'}`).join('; ')}.` });
  // Se nombran las MEDIDAS y no las fases: el frenado tiene dos medidas, así que si una sale alta y la otra normal, nombrar la fase haría que
  // «frenado excéntrico» apareciera en las dos listas de la misma frase y pareciera una contradicción.
  if (altas.length && normales.length) motivos.push({ clave: 'fase', texto: `La asimetría no es general: está alta en ${altas.map((f) => f.def.titulo.toLowerCase()).join(', ')} y normal en ${normales.map((f) => f.def.titulo.toLowerCase()).join(', ')}.` });
  return { marcado: altas.length > 0 || lados.length > 1, motivos, altas: altas.length, normales: normales.length, clasificadas: con.length, medidas: (filas ?? []).filter((f) => f.magnitud !== null).length };
}

// La recomendación que Cohen escribe en todos sus informes cuando marca a un jugador. Es la única conclusión suya que se automatiza tal cual, porque
// es una regla, no una interpretación: si hay asimetría en el salto bilateral, el bilateral no distingue la causa y hay que ir al unilateral.
export const RECOMENDACION_COHEN = 'Con una asimetría marcada en el salto bilateral conviene mirar el salto unilateral y la fuerza por pierna, que es lo que distingue las dos causas posibles: un DÉFICIT DE CAPACIDAD (la pierna no produce esa fuerza, y entonces el test unilateral también sale asimétrico) de una ESTRATEGIA COMPENSATORIA (la pierna sí puede, pero no se usa en el salto a dos piernas, y entonces el unilateral sale simétrico). El salto bilateral no permite separarlas.';
export const NOTA_BANDA_COHEN = 'Las bandas son las de Daniel Cohen: se calculan con la media y la desviación típica de tu propia plantilla en esa misma variable, no con una referencia externa. A diferencia del percentil, el jugador evaluado SÍ entra en esa media, igual que en los informes de Cohen y para que la línea sea la misma en todas las pantallas; en una plantilla pequeña eso significa que un jugador muy asimétrico relaja un poco la banda que lo juzga.';

// ---------- Orientación del perfil de salto ----------

// Qué automatiza esto. En el resumen de Yan Couto, Cohen concluye que el jugador es rígido y reactivo (stiffness y FT:CT en la media o por encima)
// pero no produce fuerza (altura y potencias pico por debajo), y que por tanto toca fuerza excéntrica antes que más trabajo reactivo. Esa lectura es
// una comparación entre dos grupos de percentiles, así que se puede calcular. Lo que NO se automatiza es la prescripción: la pantalla dice qué
// cualidad va por detrás y con qué números, no qué ejercicios hacer.
//
// Sustitución que manda el usuario (1/12/2026), literal: «Donde Cohen utiliza FT:CT en mi caso utilizaremos RSI». En el CMJ, RSI MOD.
export const METRICAS_REACTIVO = [
  { clave: 'rsi', re: /^rsi\s*mod$/i, titulo: 'RSI MOD', nota: 'Sustituye al FT:CT de Cohen, por decisión del usuario.' },
  { clave: 'stiffness', re: /^com\s*stiffness$/i, titulo: 'COM STIFFNESS', nota: 'Rigidez del centro de masas: cuánto se deforma el sistema al frenar.' },
];
export const METRICAS_PRODUCCION = [
  { clave: 'altura', re: /^jh\s*\(imp-mom\)$/i, titulo: 'JH (imp-mom)', nota: 'Altura de salto por impulso-momento.' },
  { clave: 'pot-con', re: /^con\s*peak\s*power\s*\/\s*bm$/i, titulo: 'CON PEAK POWER/BM', nota: 'Potencia pico concéntrica relativa al peso.' },
  { clave: 'pot-ecc', re: /^ecc\s*peak\s*power\s*\/\s*bm$/i, titulo: 'ECC PEAK POWER/BM', nota: 'Potencia pico excéntrica relativa al peso.' },
];

// Umbral de «en la media o por encima»: la mediana de la plantilla. El percentil 50 EXACTO cuenta como por encima, igual que el usuario decidió para
// la orientación del ratio knee÷ankle el 30/11/2026.
export const UMBRAL_MEDIA = 50;
// Separación mínima entre los dos grupos para hablar de un perfil. ESTE NÚMERO NO ES DE COHEN: es un criterio mío, para que un 52 frente a un 48 no se
// presente como un perfil cuando es ruido. Se deja aquí, con nombre, para que el usuario pueda cambiarlo.
export const SEPARACION_MINIMA = 15;

const promedio = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);

// `reactivo` y `produccion` = [{ clave, titulo, percentil, direccionDefinida, valor, unidad }]. Solo entran en la cuenta las métricas cuyo percentil
// está ORIENTADO A RENDIMIENTO, es decir, las que tienen dirección «mejor/peor» en el catálogo. Si una variable no la tiene, su percentil solo dice en
// qué lugar de la plantilla cae, no si eso es bueno: se enseña aparte y no decide nada. Inventarle la dirección sería suponer datos.
export function orientacionSalto({ reactivo = [], produccion = [], separacion = SEPARACION_MINIMA } = {}) {
  const usable = (xs) => xs.filter((m) => m.direccionDefinida && Number.isFinite(m.percentil));
  const r = usable(reactivo), p = usable(produccion);
  const descartadas = [...reactivo, ...produccion].filter((m) => !m.direccionDefinida && Number.isFinite(m.percentil));
  const base = { reactivo: r, produccion: p, descartadas, mediaReactivo: promedio(r.map((m) => m.percentil)), mediaProduccion: promedio(p.map((m) => m.percentil)), separacion };
  if (!r.length || !p.length) {
    return { ...base, clave: 'sin-datos', titulo: 'Sin datos suficientes', resumen: 'No se puede orientar el perfil',
      texto: `Hacen falta percentiles de las dos cualidades con la dirección «mejor/peor» definida en el catálogo. Ahora hay ${r.length} de reactividad y ${p.length} de producción de fuerza.` };
  }
  const dif = base.mediaReactivo - base.mediaProduccion;
  const alta = (x) => x >= UMBRAL_MEDIA;
  const n = (x) => Math.round(x);
  const cifras = `Reactividad ${n(base.mediaReactivo)} (${r.map((m) => `${m.titulo} ${n(m.percentil)}`).join(', ')}); producción de fuerza ${n(base.mediaProduccion)} (${p.map((m) => `${m.titulo} ${n(m.percentil)}`).join(', ')}).`;
  if (alta(base.mediaReactivo) && alta(base.mediaProduccion)) {
    return { ...base, dif, clave: 'ambas-altas', titulo: 'Las dos cualidades en la media o por encima', resumen: 'Sin prioridad marcada',
      texto: `Ninguna de las dos cualidades queda por debajo de la mediana de la plantilla, así que el perfil no señala una prioridad por sí solo. ${cifras}` };
  }
  if (!alta(base.mediaReactivo) && !alta(base.mediaProduccion)) {
    return { ...base, dif, clave: 'ambas-bajas', titulo: 'Las dos cualidades por debajo de la mediana', resumen: 'Las dos por debajo',
      texto: `Las dos cualidades quedan por debajo de la mediana de la plantilla. La diferencia entre ellas solo dice cuál va relativamente menos atrasada, no cuál priorizar: esta lectura no orienta. ${cifras}` };
  }
  if (Math.abs(dif) < separacion) {
    return { ...base, dif, clave: 'equilibrado', titulo: 'Perfil equilibrado', resumen: 'Equilibrado',
      texto: `Las dos cualidades quedan a menos de ${separacion} puntos de percentil, que es la separación mínima fijada para hablar de un perfil. ${cifras}` };
  }
  if (dif > 0) {
    return { ...base, dif, clave: 'reactivo-con-deficit-de-fuerza', titulo: 'Reactivo, con la producción de fuerza por detrás', resumen: 'Falta producción de fuerza',
      texto: `El jugador es reactivo y rígido —en la media de la plantilla o por encima— mientras la producción de fuerza queda por debajo: expresa bien lo poco que produce. Es el perfil que Cohen describe en el resumen de Yan Couto, donde concluye que toca fuerza (excéntrica y máxima) antes que más trabajo reactivo. ${cifras}` };
  }
  return { ...base, dif, clave: 'fuerza-con-deficit-reactivo', titulo: 'Produce fuerza, con la reactividad por detrás', resumen: 'Falta reactividad',
    texto: `El jugador produce fuerza —en la media de la plantilla o por encima— pero la expresa mal en el ciclo rápido: rigidez y RSI por debajo. Es el perfil inverso al de Yan Couto. ${cifras}` };
}

// Corroboración con el Drop Jump, que es el otro dato que Cohen mira en ese mismo resumen: un tiempo de contacto LARGO con una altura de salto buena
// apunta a lo mismo que el perfil reactivo con déficit de fuerza (salta alto, pero tarda en hacerlo). Es una comprobación aparte, no parte de la
// decisión, y solo se pronuncia si las dos variables tienen dirección en el catálogo.
export function corroboracionDropJump({ contacto = null, altura = null } = {}) {
  if (!contacto?.direccionDefinida || !altura?.direccionDefinida || !Number.isFinite(contacto.percentil) || !Number.isFinite(altura.percentil)) {
    return { clave: 'sin-datos', corrobora: null, texto: 'No hay percentiles de tiempo de contacto y altura del Drop Jump con dirección definida en el catálogo, así que no se comprueba.' };
  }
  const lento = contacto.percentil < UMBRAL_MEDIA, salta = altura.percentil >= UMBRAL_MEDIA;
  const cifras = `Tiempo de contacto: percentil ${Math.round(contacto.percentil)}. Altura: percentil ${Math.round(altura.percentil)}.`;
  if (lento && salta) return { clave: 'lento-y-alto', corrobora: true, texto: `El Drop Jump apunta en el mismo sentido: salta bien pero con un contacto largo, que es la observación de Cohen en el resumen de Yan Couto. ${cifras} Un percentil bajo de contacto es un contacto largo.` };
  if (!lento && salta) return { clave: 'rapido-y-alto', corrobora: false, texto: `El Drop Jump no apunta en ese sentido: el contacto es corto y la altura buena. ${cifras}` };
  return { clave: 'otro', corrobora: false, texto: `El Drop Jump no reproduce el patrón de contacto largo con buena altura. ${cifras}` };
}
