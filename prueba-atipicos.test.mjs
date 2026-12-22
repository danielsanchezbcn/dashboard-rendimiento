// Valores fuera de lo normal al importar (22/12/2026).
// Lo que se protege: que un dato imposible no entre en silencio, y —tan importante como eso— que no se llene la pantalla de alarmas cuando no hay
// con qué comparar. Avisar de todo es lo mismo que no avisar de nada.
import { valoresAtipicos, escalaDe, UMBRAL_ATIPICO } from './atipicos.js';

let failed = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${e}`); if (!c) failed++; };

const ses = (v) => ({ values: { 7: { S: v } } });
const hist = [ses(30), ses(31), ses(29), ses(30.5)];
const mdc = () => 2;   // el test se mueve ±2 por sí solo

{
  check('un valor dentro de lo normal no dice nada', valoresAtipicos({ valores: { 7: { S: 32 } }, historial: hist, mdcDe: mdc }).length === 0);
  const h = valoresAtipicos({ valores: { 7: { S: 48 } }, historial: hist, mdcDe: mdc });
  check('un valor imposible se señala', h.length === 1, JSON.stringify(h));
  check('…y se dice cuántas veces la variación del test es', Math.abs(h[0].veces - 8.875) < 0.001, String(h[0].veces));  // |48 − 30,25| / 2
  check('…con el valor de referencia del propio jugador', h[0].base === 30.25, String(h[0].base));
  check('…y hacia dónde va', h[0].sube === true);
  check('también se señala hacia abajo', valoresAtipicos({ valores: { 7: { S: 5 } }, historial: hist, mdcDe: mdc })[0].sube === false);
  check('justo en el umbral ya se señala', valoresAtipicos({ valores: { 7: { S: 30.25 + 2 * UMBRAL_ATIPICO } }, historial: hist, mdcDe: mdc }).length === 1);
  check('un pelo por debajo, no', valoresAtipicos({ valores: { 7: { S: 30.25 + 2 * UMBRAL_ATIPICO * 0.99 } }, historial: hist, mdcDe: mdc }).length === 0);
}

{
  // Sin con qué comparar, callar. Es la diferencia entre una herramienta que se mira y una que se ignora.
  check('la primera medición de un jugador nunca es atípica', valoresAtipicos({ valores: { 7: { S: 999 } }, historial: [], mdcDe: mdc }).length === 0);
  check('sin escala conocida y con menos de tres medidas suyas, tampoco',
    valoresAtipicos({ valores: { 7: { S: 999 } }, historial: [ses(30), ses(31)], mdcDe: () => null }).length === 0);
  check('sin escala del test pero con historia suya, se usa su propia dispersión',
    valoresAtipicos({ valores: { 7: { S: 999 } }, historial: hist, mdcDe: () => null })[0]?.origen === 'jugador');
  check('y se dice que la escala salió del test cuando viene de ahí',
    valoresAtipicos({ valores: { 7: { S: 48 } }, historial: hist, mdcDe: mdc })[0].origen === 'test');
  check('un jugador que siempre marca lo mismo no genera alarmas imposibles',
    valoresAtipicos({ valores: { 7: { S: 31 } }, historial: [ses(30), ses(30), ses(30)], mdcDe: () => null }).length === 0);
}

{
  const e1 = escalaDe([30, 31, 29], 2);
  check('el mínimo detectable del test manda sobre la dispersión del jugador', e1.escala === 2 && e1.origen === 'test');
  check('con dos medidas y sin test, no hay escala', escalaDe([30, 31], null).escala === null);
}

{
  // Dos piernas y varias variables a la vez, ordenadas por gravedad para que lo peor se lea primero.
  const h = valoresAtipicos({
    valores: { 7: { L: 48, R: 31 }, 9: { L: 100 } },
    historial: [{ values: { 7: { L: 30, R: 30 }, 9: { L: 50 } } }, { values: { 7: { L: 31, R: 31 }, 9: { L: 51 } } }],
    mdcDe: () => 2,
    nombreDe: (v) => (v === '7' ? 'jump height' : 'peak power'),
  });
  check('se revisan todas las variables y los dos lados', h.length === 2, JSON.stringify(h.map((x) => [x.nombre, x.lado])));
  check('lo más grave va primero', h[0].veces > h[1].veces);
  check('cada hallazgo trae el nombre legible de la variable', h.every((x) => typeof x.nombre === 'string' && x.nombre.length > 2), JSON.stringify(h.map((x) => x.nombre)));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
