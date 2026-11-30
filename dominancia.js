// dominancia.js — qué pierna es la «dominante» en una asimetría (30/11/2026, corrección pedida por el usuario).
// Lógica pura: ni base de datos ni interfaz.
//
// El problema. Toda la interfaz pinta la asimetría con el signo de R − L: barra hacia el lado del número MÁS ALTO, con su color, y la letra de ese
// lado. En fuerza eso es correcto (más newtons es mejor), pero en las medidas de MOVILIDAD el número alto es el lado PEOR:
//   · hip (escala clínica 0–3): más puntos = más limitación.
//   · passive Ely's test (cm): más centímetros = más tensión del recto femoral, menos flexibilidad.
//   · jurdan psoas (grados, fémur vs horizontal): más grados = menos flexible (sentido que dio el usuario el 29/11/2026).
// En esos tres, la barra marcaba como dominante justo a la pierna con peor movilidad. Decisión del usuario (30/11/2026), literal: «el lado
// dominante es el que tiene mejor movilidad, no el que tiene un número más elevado».
//
// 30/11/2026 (segunda vuelta, decisión del usuario: «quiero todos alineados»): la regla se extiende a CUALQUIER variable cuya dirección en el
// catálogo sea «más bajo es mejor» —tiempo de contacto, contraction time, ECC decel phase duration…—. Tenían exactamente el mismo problema: en
// ellas el número más alto es el peor, así que la barra marcaba como dominante a la pierna peor. Ahora manda la dirección de la variable, que es
// donde ya está escrito qué es mejor, en vez de una lista de nombres.
//
// Lo que sigue SIN tocarse: las variables de asimetría de VALD (un solo valor con signo, donde el signo ya ES el lado, no una calidad) y las que no
// tienen dirección «mejor/peor» (los perímetros, por ejemplo): ahí no hay lado mejor que marcar.
import { sentidoFlexibilidad } from './ely.js';
import { ESCALA_ROM, ESCALA_IMPINGEMENT } from './hip.js';

// +1: el número más alto es el lado dominante (lo normal). −1: el número más alto es el lado PEOR, así que la dominancia se invierte.
// El orden importa: primero el sentido que el usuario dio test a test y solo después la escala clínica. Si se mira la escala antes, la dorsiflexión
// de tobillo —que lleva escala propia pero se mide en centímetros, y ahí MÁS centímetros es MÁS flexible— se invertiría al revés de lo que toca.
export function signoDominancia(variable) {
  const mas = sentidoFlexibilidad(variable);
  if (mas !== null) return mas ? 1 : -1;                                               // jurdan psoas, passive Ely's, dorsiflexión, hams, rectus…
  if ([ESCALA_ROM, ESCALA_IMPINGEMENT].includes(variable?.escala)) return -1;          // escala clínica de cadera: más puntos = más limitación
  if (variable?.direction === 'lower') return -1;                                      // tiempo de contacto y compañía: más alto es peor
  return 1;
}

// La asimetría tal como hay que PINTARLA: misma magnitud, signo del lado dominante. El número crudo (R − L) no se toca: lo siguen usando el
// percentil de asimetría (que trabaja en valor absoluto) y los textos que dicen en qué pierna hay más grados o más centímetros.
export const pctDominancia = (variable, pct) => (Number.isFinite(pct) ? pct * signoDominancia(variable) : pct);

// Letra del lado dominante, ya con la corrección aplicada; '' si no hay diferencia apreciable.
export const ladoDominante = (variable, pct) => {
  const d = pctDominancia(variable, pct);
  return !Number.isFinite(d) || Math.abs(d) < 0.05 ? '' : d > 0 ? 'R' : 'L';
};

// ¿Esta variable lleva la dominancia invertida? Lo usan las pantallas para explicarlo al lector en una nota, en vez de dejarle adivinar por qué
// el lado con menos puntos sale marcado como dominante.
export const dominanciaInvertida = (variable) => signoDominancia(variable) === -1;
export const NOTA_DOMINANCIA = 'En las medidas de movilidad (cadera, Passive Ely’s y jurdan psoas) el lado dominante es el de MEJOR movilidad, que es el del número más bajo: más puntos, más centímetros o más grados significan ahí más limitación.';
