// Valores fuera de lo normal, detectados ANTES de guardar una importación (22/12/2026).
//
// El problema que resuelve: un salto nulo, un pie que pisa fuera de la plataforma o una celda mal pegada entran hoy en silencio y se quedan como
// «Latest» de ese jugador, que es el valor que mandan el COMPOSITE, los percentiles y los informes. Hoy un dato raro solo se descubre si alguien
// mira el gráfico semanas después; para entonces ya ha contaminado medias, referencias y conclusiones.
//
// La regla: comparar cada valor que entra con la propia historia de ESE jugador en ESA variable, y medir la distancia en unidades de lo que el test
// se mueve solo. No en porcentaje —un 10 % es mucho en el impulso a 100 ms y poco en el RFD de frenado— sino en múltiplos del mínimo cambio
// detectable, que es justo lo que distingue «ha cambiado» de «esto no puede ser».
//
// Qué NO hace: decidir. Un valor raro es casi siempre un valor raro de verdad —una marca personal, una sesión buena— y tirar datos automáticamente
// sería peor que el problema. Esto solo lo pone delante antes de guardar.

export const UMBRAL_ATIPICO = 3;   // veces el mínimo cambio detectable; por debajo de 3 hay demasiadas falsas alarmas para que alguien las mire

const mediana = (xs) => {
  const v = [...xs].sort((a, b) => a - b);
  if (!v.length) return null;
  const m = Math.floor(v.length / 2);
  return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
};

// La escala con la que se mide «lo lejos que está»: primero el mínimo cambio detectable del test (sale de las parejas de sesiones próximas de toda
// la plantilla); si esa variable no lo tiene, la propia dispersión del jugador, que necesita al menos tres medidas suyas para significar algo.
export function escalaDe(previos, mdc) {
  if (Number.isFinite(mdc) && mdc > 0) return { escala: mdc, origen: 'test' };
  if (previos.length < 3) return { escala: null, origen: null };
  const m = previos.reduce((a, b) => a + b, 0) / previos.length;
  const sd = Math.sqrt(previos.reduce((a, b) => a + (b - m) ** 2, 0) / (previos.length - 1));
  if (!Number.isFinite(sd) || sd <= 0) return { escala: null, origen: null };
  return { escala: sd * 1.96 * Math.SQRT2, origen: 'jugador' };
}

// `valores`: { variableId: { lado: número } } tal y como entra del fichero.
// `historial`: sesiones ya guardadas de ese jugador, ese test y ese protocolo, con la misma forma en `values`.
// `mdcDe(variableId, lado)`: el mínimo cambio detectable de esa columna, o null si no se conoce.
export function valoresAtipicos({ valores = {}, historial = [], mdcDe = () => null, umbral = UMBRAL_ATIPICO, nombreDe = null }) {
  const hallazgos = [];
  for (const [vid, porLado] of Object.entries(valores ?? {})) {
    for (const [lado, valor] of Object.entries(porLado ?? {})) {
      if (!Number.isFinite(valor)) continue;
      const previos = historial.map((s) => s?.values?.[vid]?.[lado]).filter((x) => Number.isFinite(x));
      if (!previos.length) continue;                       // sin historia no hay nada contra lo que comparar: no se inventa una alarma
      const base = mediana(previos);
      const { escala, origen } = escalaDe(previos, mdcDe(vid, lado));
      if (!escala) continue;                               // no se sabe cuánto se mueve esto: callar es más honesto que avisar al azar
      const veces = Math.abs(valor - base) / escala;
      if (veces < umbral) continue;
      hallazgos.push({ variableId: vid, lado, valor, base, veces, origen, n: previos.length,
        nombre: nombreDe ? nombreDe(vid) : vid, sube: valor > base });
    }
  }
  return hallazgos.sort((a, b) => b.veces - a.veces);
}
