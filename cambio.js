// Cambio respecto a la sesión anterior (20/12/2026, pedido del usuario a partir de un gráfico de dumbbell).
//
// La pregunta que contesta este módulo NO es «¿ha cambiado el número?», sino «¿ha cambiado lo suficiente como para creérselo?».
// La diferencia importa: repitiendo el mismo test con el mismo jugador sin que nada haya cambiado, el valor se mueve igual (en los datos de este
// proyecto, entre un 5 % en el impulso a 100 ms y un 16 % en el RFD de frenado). Pintar de verde una subida más pequeña que eso es dar por buena
// una adaptación que no ha pasado.
//
// Por eso el umbral es el MDC95 (mínimo cambio detectable entre DOS mediciones) y no el margen de un valor suelto: aquí se comparan dos sesiones,
// y el error de medición entra dos veces. `ruido.js` ya calcula los dos a partir de las parejas de sesiones próximas de toda la plantilla.
//
// Tres estados, cada uno con su lectura:
//   mejora / empeora  → el cambio supera el MDC95 y la variable tiene dirección: es un cambio que el test detecta.
//   ruido             → el cambio NO supera el MDC95: se enseña el movimiento, pero sin afirmar nada.
//   sin-direccion     → la variable no dice si más es mejor o peor (p. ej. la profundidad del CMJ): solo se puede decir que sube o baja.
// Y una marca aparte, `verificado`: falsa cuando esa variable no tiene estimación de ruido (hacen falta al menos 10 parejas de sesiones próximas,
// y tests como el Iso-Push o el SL CMJ todavía no llegan). Entonces el cambio se enseña, pero no se ha podido comprobar contra nada.

export const CLAVE_RUIDO = (testId, variableId, lado) => `${testId}.${variableId}.${lado}`;

// El MDC95 de una variable y un lado, del mapa que devuelve `ruidoPorColumna`. Null si esa columna no tiene suficientes parejas.
export function mdcDe(ruido, testId, variableId, lado) {
  const e = ruido?.get?.(CLAVE_RUIDO(testId, variableId, lado));
  return Number.isFinite(e?.mdc95) ? e.mdc95 : null;
}

export function clasificarCambio({ previo, actual, direction = null, mdc = null }) {
  if (!Number.isFinite(previo) || !Number.isFinite(actual)) return null;
  const delta = actual - previo;
  const pct = previo !== 0 ? (delta / Math.abs(previo)) * 100 : null;
  const verificado = Number.isFinite(mdc) && mdc > 0;
  const base = { delta, pct, mdc: verificado ? mdc : null, verificado };
  if (verificado && Math.abs(delta) < mdc) return { ...base, estado: 'ruido' };
  if (delta === 0) return { ...base, estado: 'ruido' };
  if (direction !== 'higher' && direction !== 'lower') return { ...base, estado: 'sin-direccion' };
  return { ...base, estado: (direction === 'higher') === (delta > 0) ? 'mejora' : 'empeora' };
}

// Cuenta para el pie del gráfico: cuántos jugadores mejoran, empeoran, se quedan dentro del margen y cuántos no tienen sesión anterior.
export function resumenCambios(clasificaciones, sinAnterior = 0) {
  const r = { mejora: 0, empeora: 0, ruido: 0, 'sin-direccion': 0, sinAnterior, sinMargen: 0 };
  for (const c of clasificaciones) { if (!c) continue; r[c.estado] += 1; if (!c.verificado) r.sinMargen += 1; }
  return r;
}
