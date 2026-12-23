// carta.js (23/12/2026) — LA CARTA DEL JUGADOR: puntuación global y nivel.
//
// Decisiones del usuario, el día que se encargó:
//   · El número grande es la MEDIA SIMPLE de las seis cualidades del COMPOSITE que tengan datos.
//   · Tres niveles, oro / plata / bronce, con los dos cortes editables en Ajustes y 35 y 65 de partida.
//   · La foto la aporta él en el momento y NO se guarda en ningún sitio.
//   · La carta siempre lleva nombre y foto: no hay versión anónima.
//
// POR QUÉ LOS CORTES NO SON LOS DE EA, aunque el usuario los pidiera «como FIFA». EA publica bronce ≤64, plata 65–74, oro ≥75, y esos
// cortes viven en una escala ABSOLUTA donde el profesional medio ronda 65. La puntuación de aquí es la media de seis PERCENTILES de la
// propia base, cuya mediana es 50 por construcción. Aplicarle los cortes de EA, medido sobre los 84 jugadores del usuario: 20 % oro,
// **4,8 % plata** y 75 % bronce. La plata se vacía porque su banda mide 10 puntos y esta escala tiene 23 de desviación típica, y tres de
// cada cuatro jugadores reciben bronce por el simple hecho de que la mitad de cualquier plantilla está por debajo de su propia mediana.
// Con eso delante el usuario eligió dejarlos configurables, arrancando en los p35 y p65 que ya colorean todas sus tablas.
//
// LO QUE ESTE NÚMERO NO ES. Cinco de las seis cualidades beben mucho del CMJ, así que promediarlas trata como independientes seis medidas
// que no lo son: el resultado parece más preciso de lo que es y esconde justo el perfil que la carta quiere enseñar. La carta lo dice en
// su propio pie, no en un comentario que solo leo yo.
export const AJUSTE_CORTES = 'cortesCarta';
export const CORTES_DEFAULT = { plata: 35, oro: 65 };
export const NIVELES_CARTA = ['bronce', 'plata', 'oro'];

// Normaliza lo que haya guardado en Ajustes. Un corte de oro por debajo del de plata dejaría la plata sin banda, así que se ordenan.
export function cortesDe(guardado) {
  const n = (x, d) => (Number.isFinite(Number(x)) && Number(x) >= 0 && Number(x) <= 100 ? Number(x) : d);
  const plata = n(guardado?.plata, CORTES_DEFAULT.plata);
  const oro = n(guardado?.oro, CORTES_DEFAULT.oro);
  return oro >= plata ? { plata, oro } : { plata: oro, oro: plata };
}

// La media de las cualidades CON DATOS. Una cualidad sin datos no vale cero: un dato que falta no es un mal resultado, que es la regla que
// el usuario fijó el 12/11 para toda la carta. Por eso se devuelve también cuántas entraron, y la carta lo escribe cuando no son las seis.
export function globalDe(cualidades) {
  const vals = (cualidades ?? []).map((q) => q?.score).filter((x) => Number.isFinite(x));
  if (!vals.length) return { valor: null, usadas: 0, total: (cualidades ?? []).length };
  const media = vals.reduce((a, b) => a + b, 0) / vals.length;
  return { valor: Math.round(media), usadas: vals.length, total: (cualidades ?? []).length };
}

export function nivelCarta(valor, cortes = CORTES_DEFAULT) {
  if (!Number.isFinite(valor)) return null;
  const c = cortesDe(cortes);
  return valor >= c.oro ? 'oro' : valor >= c.plata ? 'plata' : 'bronce';
}

export const claseNivelCarta = (n) => (n ? `carta-${n}` : 'carta-sin');

// Nombre de cada cualidad en la carta. 23/12/2026: antes había además una abreviatura de tres letras encima («ISO» sobre «Isometric»),
// que era la misma palabra dos veces. Al quitarla cada cualidad pasa a una sola línea y el número y el nombre pueden crecer los dos.
// Nombre corto para la carta. Cortar el nombre largo por caracteres dejaba cosas como «Propulsive / Dynamic Str», que en una pieza que sale
// del club queda peor que no poner nada. Aquí se escribe entero y corto, y el nombre largo sigue en la tabla del COMPOSITE.
export const CORTO = {
  isometric: 'Isometric', propulsive: 'Propulsive', decel: 'Eccentric', reactivity: 'Energy storage', explosive: 'Explosive', shortgct: 'Reactive',
};
export const cortoDe = (id, nombre) => CORTO[id] ?? (nombre ?? '').split(/\s*[/·]\s*/)[0].trim();
