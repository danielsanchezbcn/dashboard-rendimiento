// Reglas de estructura, comprobadas (22/12/2026, auditoría de arquitectura).
//
// El dashboard no se rompe de golpe: se rompe cuando el grafo de dependencias pierde la dirección y, un año después, tocar una pantalla rompe otra
// sin que nada lo insinuara. Estas comprobaciones no arreglan lo que ya hay: impiden que crezca.
//
// Las capas, de abajo arriba:
//   cálculo        — no sabe nada de pantallas (percentiles.js, ruido.js, comparativa.js…)
//   vista-*        — componentes que varias pantallas comparten. Pueden usar cálculo y otras vistas; NUNCA una pantalla.
//   pages-*        — bloques de pantalla y rutas.
//   app.js         — el único que monta las rutas.
import { readdirSync, readFileSync } from 'node:fs';

let failed = 0;
const check = (n, c, e = '') => { console.log(`${c ? 'OK  ' : 'FAIL'} ${n} ${e}`); if (!c) failed++; };

const files = readdirSync('.').filter((f) => f.endsWith('.js') && !f.startsWith('prueba-') && f !== 'generar-manifiesto.mjs');
const dep = (f) => [...new Set([...readFileSync(f, 'utf8').matchAll(/from '\.\/([\w.-]+\.js)'/g)].map((m) => m[1]))];
const app = readFileSync('app.js', 'utf8');
const pantallas = files.filter((f) => f.startsWith('pages-'));
const vistas = files.filter((f) => f.startsWith('vista-'));

{
  // 1. Ciclos. Es el fallo que más cuesta deshacer, y el que produce los errores de carga más difíciles de entender.
  const ciclos = new Set();
  const ver = (n, pila, vistos) => {
    if (pila.includes(n)) { ciclos.add([...pila.slice(pila.indexOf(n)), n].join(' → ')); return; }
    if (vistos.has(n)) return;
    vistos.add(n);
    for (const d of dep(n)) if (files.includes(d)) ver(d, [...pila, n], vistos);
  };
  for (const f of files) ver(f, [], new Set());
  check('no hay ningún ciclo de importación entre los módulos', ciclos.size === 0, [...ciclos].slice(0, 3).join(' | '));
}

{
  // 2. Las vistas son de abajo: pueden servir a dos pantallas a la vez sin ponerlas en contacto. Si una vista importa una pantalla, deja de poder
  //    reutilizarse y se lleva con ella todo lo que esa pantalla arrastra.
  const malas = vistas.flatMap((f) => dep(f).filter((d) => d.startsWith('pages-')).map((d) => `${f} → ${d}`));
  check('ninguna vista importa una pantalla', malas.length === 0, malas.join(', '));
}

{
  // 3. Trinquete. Hoy quedan 35 importaciones de pantalla a pantalla: son los bloques que componen la ficha del jugador y otras pantallas grandes, y
  //    se irán bajando a la capa de vistas poco a poco. Lo que esta comprobación impide es que ese número SUBA: cada nueva importación entre
  //    pantallas tiene que justificarse bajando antes el componente a `vista-`.
  const TOPE = 35;
  const entre = pantallas.flatMap((f) => dep(f).filter((d) => d.startsWith('pages-')).map((d) => `${f} → ${d}`));
  check(`las importaciones entre pantallas no suben de ${TOPE} (hoy ${entre.length})`, entre.length <= TOPE,
    entre.length > TOPE ? `nuevas: ${entre.length - TOPE}. Baja el componente compartido a un módulo vista-*.` : '');
  if (entre.length < TOPE) console.log(`     (bajaron a ${entre.length}: baja el tope en esta prueba para que no vuelvan a subir)`);
}

{
  // 4. Un módulo que se llama «pantalla» pero no tiene ruta miente sobre lo que es, y mientras mienta no hay regla que comprobar. Los que hay son
  //    bloques de pantallas grandes; los que acaben siendo componentes de verdad se renombran a `vista-`.
  const rutas = pantallas.filter((f) => app.includes(`'./${f}'`));
  check('app.js es el único que monta rutas, y monta al menos diez', rutas.length >= 10, String(rutas.length));
  const sueltas = pantallas.filter((f) => !rutas.includes(f) && !files.some((o) => o !== f && dep(o).includes(f)));
  check('no hay pantallas que no sean ruta y que no use nadie', sueltas.length === 0, sueltas.join(', '));
}

{
  // 5. La versión vive en un sitio. Tenerla en dos la desacopla en silencio, y entonces la pantalla y la prueba dicen cosas distintas.
  const enDb = (readFileSync('db.js', 'utf8').match(/APP_VERSION = '([^']+)'/) ?? [])[1];
  check('la versión está declarada en db.js', !!enDb, String(enDb));
  const copias = files.concat(readdirSync('.').filter((f) => f.startsWith('prueba-')))
    .filter((f) => f !== 'db.js' && new RegExp(`['"\`]v?${enDb.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`).test(readFileSync(f, 'utf8')));
  check('y no está copiada a mano en ningún otro sitio', copias.length === 0, copias.join(', '));
}

{
  // 6. Cada tarjeta lleva su red de seguridad: un cuadro roto no puede llevarse por delante los otros nueve de la pantalla.
  const comp = readFileSync('componentes.js', 'utf8');
  check('la tarjeta envuelve su contenido en la red de seguridad', /export const Card[\s\S]{0,220}RedDeSeguridad/.test(comp));
  check('la red distingue si lo que ha fallado es un cuadro o la pantalla entera', /ambito === 'tarjeta'/.test(comp));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
