// excentrica.js (23/12/2026) — ¿ESA REPETICIÓN LLEGÓ A EXIGIR LA FASE EXCÉNTRICA?
//
// De dónde sale. Cohen, Burton, Wells, Taberner, Díaz y Graham-Smith, «Single vs double leg countermovement jump tests: not half an
// apple!» (Aspetar Sports Medicine Journal, monográfico de vuelta al juego tras LCA). El argumento, en una frase suya: «it cannot be
// emphasised enough that challenging eccentric deceleration ability is a prerequisite for quantifying it!». Y su analogía: medir los
// frenos de un coche a 8 km/h da un número, pero no sirve para decidir si aguantan a 110.
//
// El problema que resuelve. En el SL CMJ, muchos jugadores —sobre todo en rehabilitación— bajan despacio por falta de confianza o de
// costumbre con el test. Ese salto produce igualmente un EDRFD, una potencia excéntrica y un impulso de deceleración, con sus decimales
// y su color, pero no miden la capacidad de frenar: miden que no se frenó nada. El artículo lo dice de otra forma, y esto es lo que de
// verdad importa para este dashboard: «the variability of these eccentric variables, often misinterpreted as inherent poor reliability,
// is principally due to improper/inconsistent technique». Es decir, parte del suelo de ruido de esas variables no es ruido de la
// medida: son repeticiones que no clasificaban.
//
// QUÉ NO HACE. No borra, no excluye sesiones, no toca un solo dato. El salto sigue valiendo entero para altura y para la fase
// concéntrica —el artículo dice que la concéntrica se mantiene consistente aunque la excéntrica no clasifique— y el valor excéntrico
// sigue ahí y se puede ver. Lo único que cambia, y solo si el usuario enciende el umbral, es que esas lecturas dejan de entrar en las
// parejas con las que se calcula el suelo de ruido y se marcan en pantalla.
//
// EL UMBRAL ES UN AJUSTE Y NO UNA CONSTANTE. El artículo propone 0,6 m/s para el SL CMJ y 1,2 m/s para el bilateral, pero lo escribe
// como «we suggest as potential EPV targets»: es la propuesta de unos autores con datos no publicados, no un corte validado. Por eso
// nace apagado (0 = desactivado) y el usuario decide, después de ver en la pantalla de fiabilidad lo que cambiaría.
//
// POR QUÉ SOLO EL SL CMJ. Porque es el único donde hay con qué. ForceDecks deja exportar 20 variables por test y el CMJ bilateral ya
// las gasta: ECC PEAK VELOCITY dejó de enviarse (ver catalogo-inicial.js). Si algún día vuelve, aquí solo hay que añadir el test y su
// umbral a TESTS_CON_PUERTA; el resto del módulo no distingue entre uno y otro.
import { isAsymVariable } from './catalogo.js';

// UN SOLO CRITERIO: la velocidad de bajada, que es el que el artículo describe y justifica («we suggest as potential EPV targets of
// 0.6 m/s in the SL-CMJ»). Medido sobre las 144 sesiones de SL CMJ del usuario (23/12/2026), quitando las lecturas por debajo de ese
// corte la dispersión de la asimetría en la plantilla baja un 12 % en el RFD de deceleración, un 22 % en el impulso y un 18 % en la
// potencia excéntrica.
//
// NO HAY CRITERIO DE PROFUNDIDAD, y es una decisión del usuario (23/12/2026). Se probó: en sus datos un corte de profundidad separa
// bastante peor que la velocidad, y sumado a ella no aporta nada. Pero el motivo de fondo no es ese, es que el artículo NO propone
// ningún corte de profundidad —habla de la profundidad solo para advertir de que influye en el RFD al interpretarlo—, así que
// cualquier número habría sido inventado por el dashboard y presentado con la autoridad de la fuente. Si algún día aparece publicado,
// se añade aquí.
//
// CONSECUENCIA, que conviene no disimular: el CMJ bilateral tiene puerta desde el 24/12/2026, pero de UN SOLO VALOR. Su exportación trae la
// velocidad excéntrica del conjunto y no por pierna, así que ahí la puerta juzga la sesión entera y no una pierna sí y la otra no.
// El umbral nace APAGADO (0). La pantalla de Fiabilidad enseña lo que haría antes de encender nada.
export const TESTS_CON_PUERTA = {
  'SL CMJ': { velocidad: 'ECC PEAK VELOCITY', sugeridoVel: 0.6 },
  // 24/12/2026 — CORRECCIÓN. Lo de abajo decía que el CMJ bilateral se quedaba sin puerta porque ForceDecks ya no le exporta la velocidad
  // excéntrica. Es falso, y el error es mío: la exportación del usuario (CMJ-07_11_2026.csv) la trae en las 481 sesiones, como valor único —no por
  // pierna, que es lo que falta—. Con el objetivo de 1,2 m/s que propone el mismo artículo, 21 de esas 481 (4,4 %) no clasifican, y esas 21 tienen
  // aproximadamente el DOBLE de asimetría en las cuatro medidas: EDRFD 23 % frente a 13 %, impulso de deceleración 14 % frente a 7,3 %, fuerza de
  // aterrizaje 15 % frente a 10 %, impulso concéntrico 6,8 % frente a 3,7 %. El mismo patrón que el usuario ya aceptó para el unilateral.
  CMJ: { velocidad: 'ECC PEAK VELOCITY', sugeridoVel: 1.2 },
};

export const puertaDe = (test) => (test?.name ? TESTS_CON_PUERTA[test.name.trim()] ?? null : null);

// La clave del ajuste. Vive aquí para que no se escriba a mano en cada pantalla.
export const AJUSTE_VEL = 'umbralVelocidadExcentrica';

// Arma la puerta de un test: qué variables la miden, qué umbrales se aplican y qué variables juzga. Devuelve null si no hay nada que
// hacer —el test no tiene puerta, o los dos umbrales están apagados—, de modo que quien la recibe no necesita saber nada de esto.
export function puertaPara(test, variables, { velocidad = 0 } = {}) {
  const cfg = puertaDe(test);
  if (!cfg) return null;
  const uv = Number.isFinite(velocidad) && velocidad > 0 ? velocidad : 0;
  if (!uv) return null;
  const suyas = (variables ?? []).filter((v) => v.testId === test.id);
  const vVel = suyas.find((v) => v.name.trim().toUpperCase() === cfg.velocidad) ?? null;
  if (!vVel) return null;
  return { variablePuerta: vVel, umbral: uv, variables: suyas };
}

// Qué cuenta como variable de la fase excéntrica. Se gobierna por el nombre, que en este catálogo empieza por «ECC» para todas ellas.
// Fuera quedan, a propósito:
//   · la propia ECC PEAK VELOCITY, que es la puerta y no puede juzgarse a sí misma;
//   · las asimetrías, que se calculan a partir de las dos piernas y se tratan en su propio sitio;
//   · COM STIFFNESS y DEPTH, que el artículo cita como variables a vigilar al interpretar el EDRFD, pero que no son salidas de la fase
//     excéntrica: la profundidad es parte de la técnica, no un resultado de frenar. Meterlas sería estirar el criterio del artículo.
export function esVariableExcentrica(v) {
  if (!v?.name || isAsymVariable(v)) return false;
  const n = v.name.trim().toUpperCase();
  return n.startsWith('ECC') && n !== 'ECC PEAK VELOCITY';
}

// El valor de la puerta en una sesión y un lado. Devuelve null si esa sesión no trae la variable: sin medida no hay juicio, y una
// sesión sin EPV NUNCA se marca como no clasificada. Un dato que falta no es un dato malo.
export function epvDe(session, variablePuerta, lado = 'S') {
  if (!session?.values || !variablePuerta) return null;
  const celda = session.values[variablePuerta.id];
  if (!celda) return null;
  const x = lado === 'S' ? (celda.S ?? null) : (celda[lado] ?? null);
  return Number.isFinite(x) ? x : null;
}

// ¿Clasifica la fase excéntrica de esta repetición?
//   true  → sí, o no hay con qué juzgarla (umbral apagado, sin variable puerta, sin medida)
//   false → la hay y no llega
export function clasifica(session, variablePuerta, lado, umbral) {
  // En MAGNITUD: la velocidad excéntrica llega negativa de ForceDecks, porque es un descenso.
  if (!variablePuerta || !Number.isFinite(umbral) || umbral <= 0) return true;
  const x = epvDe(session, variablePuerta, lado);
  if (x === null) return true;             // sin medida no hay juicio
  return Math.abs(x) >= umbral;
}

// Las sesiones cuya fase excéntrica clasifica, para alimentar con ellas el suelo de ruido. Una sesión puede clasificar por una pierna y
// no por la otra, así que el filtro es por lado: lo que se devuelve es una copia con las lecturas excéntricas del lado que no clasifica
// quitadas de `values`. La sesión original NO se toca, y sus demás variables —altura, concéntrica— viajan intactas.
export function sesionesFiltradas(sessions, { variablePuerta, variables, umbral, lados = ['L', 'R'] }) {
  if (!variablePuerta || !Number.isFinite(umbral) || umbral <= 0) return sessions;
  const exc = (variables ?? []).filter(esVariableExcentrica);
  if (!exc.length) return sessions;
  return sessions.map((s) => {
    let copia = null;
    for (const lado of lados) {
      if (clasifica(s, variablePuerta, lado, umbral)) continue;
      for (const v of exc) {
        const celda = s.values?.[v.id];
        if (!celda || celda[lado] === undefined || celda[lado] === null) continue;
        if (!copia) copia = { ...s, values: { ...s.values } };
        copia.values[v.id] = { ...copia.values[v.id] };
        delete copia.values[v.id][lado];
      }
    }
    return copia ?? s;
  });
}

// Cuántas lecturas excéntricas se caerían y cuántas se quedarían, para poder decir en pantalla el precio antes de encender nada.
export function recuento(sessions, { variablePuerta, variables, umbral, lados = ['L', 'R'] }) {
  const exc = (variables ?? []).filter(esVariableExcentrica);
  let total = 0, fuera = 0, sinMedida = 0;
  for (const s of sessions) {
    for (const lado of lados) {
      const hay = exc.some((v) => Number.isFinite(s.values?.[v.id]?.[lado]));
      if (!hay) continue;
      total++;
      const epv = epvDe(s, variablePuerta, lado);
      if (epv === null) sinMedida++;
      else if (!clasifica(s, variablePuerta, lado, umbral)) fuera++;
    }
  }
  return { total, fuera, sinMedida, dentro: total - fuera };
}

// Los dos umbrales, tal como están guardados. Una sola función para que la clave no se escriba a mano en cada pantalla —que es como
// acaban existiendo dos ajustes con el mismo nombre y distinto valor—. Mientras el usuario no los toque, los dos valen 0: apagados.
export async function umbralesPuerta(db, getSetting) {
  const v = await getSetting(db, AJUSTE_VEL, 0);
  return { velocidad: Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : 0 };
}
