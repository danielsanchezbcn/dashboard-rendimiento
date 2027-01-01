// historico-tests.js — «cuándo se hizo por última vez cada test» de UN jugador (29/12/2026).
//
// Por qué existe este fichero y no vive dentro de la pantalla: el cálculo de los periodos tiene reglas de calendario (una ventana de doce meses
// que rueda, un año que queda partido cuando la ventana empieza en mitad de año) que hay que poder probar sin pintar nada. La pantalla
// `pages-historico.js` solo coloca lo que sale de aquí.
//
// QUÉ RESPONDE Y QUÉ NO. Responde «la última vez que a ESTE jugador se le hizo cada test». NO responde «qué se hizo cada mes»: un test hecho en
// junio y repetido en noviembre sale en noviembre y solo en noviembre, así que un mes vacío NO significa que ese mes no se testara nada. Esa
// diferencia es la que más fácil se malinterpreta de esta pantalla, y por eso se dice también en el desplegable de ayuda.
//
// Decisiones de Dani (29/12/2026):
//  · Por jugador, no por plantilla. Medido sobre su base real: a nivel de plantilla todo lo que se usa se ha usado desde julio de 2026, así que
//    los años 2023, 2024 y 2025 saldrían vacíos y el esquema no diría nada. Por jugador sí: hay últimas fechas de 2024, 2023 y anteriores.
//  · Los tests que nunca se le han hecho van arriba del todo, con el recuento a la vista y los nombres en un desplegable.
//  · Los protocolos que todavía no se le han hecho a NADIE (los perfiles Fuerza–Velocidad, RFESS 45° 8RM, Single-Leg Knee Flexion 8RM) cuentan
//    como pendientes igual que el resto: no se separan ni se esconden.
//
// AGRUPACIÓN DEL GRUPO «NUNCA»: por manifestación, no por bloque. La pregunta se planteó con «bloque» y la medición lo desaconsejó: de los 42
// tests activos, 36 están en el bloque «fuerza», así que el desglose de un jugador medio decía «fuerza: 28» y no informaba de nada. Por
// manifestación el mismo jugador dice «12 Max Isometric Strength · 12 Heavy Dynamic Strength · 3 Reactive Strength», que sí es accionable:
// de las doce pruebas de fuerza dinámica pesada no se le ha hecho ninguna.

import { isIsoDay } from './fechas.js';

// Los meses que se ven uno a uno. Doce, contando el mes en curso: es lo que pidió Dani («los últimos 12 meses mes a mes»).
export const MESES_DETALLE = 12;

const MES_CORTO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

// Los periodos de la línea de tiempo, del MÁS ANTIGUO al más reciente, que es el orden que pidió Dani: así lo viejo —que es lo que hay que
// mirar— queda arriba, y según se baja la lista las fechas son más frescas.
//
// `hoy` en ISO (yyyy-mm-dd) y `anoMin` el año del registro más antiguo del jugador. Si el jugador no tiene ninguna sesión, `anoMin` es nulo y
// solo salen los doce meses.
export function periodosDe(hoy, anoMin = null) {
  const ano = Number(String(hoy).slice(0, 4));
  const mes = Number(String(hoy).slice(5, 7));
  if (!Number.isFinite(ano) || !Number.isFinite(mes) || mes < 1 || mes > 12) return [];

  const meses = [];
  for (let i = MESES_DETALLE - 1; i >= 0; i--) {
    const d = new Date(Date.UTC(ano, mes - 1 - i, 1));
    const y = d.getUTCFullYear(); const m = d.getUTCMonth() + 1;
    meses.push({ clave: `${y}-${String(m).padStart(2, '0')}`, tipo: 'mes', ano: y, mes: m, etiqueta: `${MES_CORTO[m - 1]} ${y}` });
  }
  const primero = meses[0];

  // Un año por cada año anterior a la ventana. El año en que ARRANCA la ventana queda partido: en marzo de 2027 la ventana empieza en abril de
  // 2026, así que la fila «2026» solo puede contener enero, febrero y marzo, y lo dice en su rótulo para que no se confunda con los meses de
  // 2026 que salen aparte. Si la ventana empieza en enero, ese año no tiene fila propia: la cubren los doce meses.
  const anos = [];
  if (Number.isFinite(anoMin)) {
    for (let y = Math.min(anoMin, primero.ano); y <= primero.ano; y++) {
      const hastaMes = y < primero.ano ? 12 : primero.mes - 1;
      if (hastaMes < 1) continue;
      anos.push({
        clave: String(y), tipo: 'ano', ano: y, hastaMes,
        etiqueta: hastaMes === 12 ? String(y) : `${y} (${MES_CORTO[0]}–${MES_CORTO[hastaMes - 1]})`,
      });
    }
  }
  return [...anos, ...meses];
}

// CUÁNDO FUE LA ÚLTIMA VEZ Y CUÁNTAS VECES, AGRUPANDO POR LO QUE SE QUIERA. Es el mismo hecho mirado de dos formas y por eso lo calcula una
// sola función (31/12/2026):
//   · «Testing timeline» agrupa por test  → de un jugador, cuándo hizo cada test.
//   · Team-Wide agrupa por jugador        → de un test, cuándo lo hizo cada jugador.
// Escribir la segunda aparte habría sido la tercera copia de un recorrido de tres líneas, y la que un día se quedaría sin el filtro de sesiones
// excluidas mientras la otra sí lo tiene.
//
// Se ignoran las sesiones excluidas y las que no traigan fecha ISO, con el mismo criterio que el resto del dashboard.
export function resumenSesiones(sessions = [], clave = (s) => s.testId) {
  const out = new Map();
  for (const s of sessions) {
    if (s.status && s.status !== 'valid') continue;
    if (!isIsoDay(s.date)) continue;
    const k = clave(s);
    if (k === undefined || k === null) continue;
    const r = out.get(k);
    if (!r) { out.set(k, { veces: 1, primera: s.date, ultima: s.date }); continue; }
    r.veces += 1;
    if (s.date > r.ultima) r.ultima = s.date;
    if (s.date < r.primera) r.primera = s.date;
  }
  return out;
}

// La última fecha válida de cada test, con las sesiones de un solo jugador. Clave: testId.
export function ultimaFechaPorTest(sessions = []) {
  return new Map([...resumenSesiones(sessions, (s) => s.testId)].map(([k, r]) => [k, r.ultima]));
}

// El reparto completo. Devuelve:
//   periodos: [{ ...periodo, tests: [{ test, fecha }] }]  del más antiguo al más reciente, periodos vacíos incluidos
//   nunca:    [{ clave, nombre, tests: [test] }]          agrupado por manifestación, en el orden del catálogo
//   hechos, total, nuncaTotal
export function historicoDe({ catalog, sessions = [], hoy }) {
  const tests = (catalog?.tests ?? []).filter((t) => !t.archived);
  const ultima = ultimaFechaPorTest(sessions);

  const fechas = [...ultima.values()].sort();
  const anoMin = fechas.length ? Number(fechas[0].slice(0, 4)) : null;
  const periodos = periodosDe(hoy, anoMin).map((p) => ({ ...p, tests: [] }));
  const porClave = new Map(periodos.map((p) => [p.clave, p]));

  const hechos = [];
  for (const t of tests) {
    const fecha = ultima.get(t.id);
    if (!fecha) continue;
    hechos.push({ test: t, fecha });
    // Primero el mes (si cae en la ventana), luego el año. El `?? periodos[0]` es una red: una fecha anterior al primer periodo no debería
    // existir, porque el primer periodo se calcula a partir de la fecha más antigua del propio jugador, pero si llegara no se pierde.
    const destino = porClave.get(fecha.slice(0, 7)) ?? porClave.get(fecha.slice(0, 4)) ?? periodos[0];
    if (destino) destino.tests.push({ test: t, fecha });
  }
  for (const p of periodos) p.tests.sort((a, b) => b.fecha.localeCompare(a.fecha) || (a.test.order ?? 0) - (b.test.order ?? 0));

  // El grupo «nunca», por manifestación y en el orden del catálogo. Los tests sin manifestación van al final, juntos.
  const nombreMan = new Map((catalog?.manifestations ?? []).map((m) => [m.id, m.name]));
  const orden = new Map((catalog?.manifestations ?? []).map((m, i) => [m.id, i]));
  const grupos = new Map();
  for (const t of tests) {
    if (ultima.has(t.id)) continue;
    const clave = t.manifestationId ?? '-';
    if (!grupos.has(clave)) {
      grupos.set(clave, { clave: String(clave), nombre: nombreMan.get(t.manifestationId) ?? 'No manifestation', orden: orden.get(t.manifestationId) ?? 1e6, tests: [] });
    }
    grupos.get(clave).tests.push(t);
  }
  const nunca = [...grupos.values()].sort((a, b) => a.orden - b.orden);

  return { periodos, nunca, hechos, total: tests.length, nuncaTotal: tests.length - hechos.length };
}
