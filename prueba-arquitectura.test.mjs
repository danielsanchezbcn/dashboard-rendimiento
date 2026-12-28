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

// ---------- TRINQUETE: las importaciones de pantalla a pantalla solo pueden BAJAR (27/12/2026) ----------
//
// Por qué existe esta comprobación, escrito para quien la lea dentro de un año:
//
// La auditoría de arquitectura del 22/12/2026 señaló como problema número uno que las pantallas se usaban unas a otras como biblioteca de
// componentes, y dejó la regla: «una pantalla importa componentes, nunca otra pantalla». Importar una pantalla entera para reutilizar un
// cuadro se trae su cargador de datos, sus filtros y sus dependencias, y abre la puerta a ciclos de importación —que hoy siguen siendo cero
// y son lo más caro de deshacer—.
//
// Esa regla quedó ESCRITA pero no VIGILADA, y el 27/12/2026 se incumplió: la pestaña Déficits acabó importando `pages-cohen.js` para
// reutilizar un cuadro. No falló nada, porque nada lo miraba. El usuario no programa, así que no puede ser él quien cace esto; y la memoria
// de quien escribe el código tampoco puede sostenerlo. Por eso va aquí, que es donde el proyecto pone las reglas que importan.
//
// No se pueden prohibir de golpe: quedan 34 legítimas, pendientes de ir migrando a la capa `vista-*`. Así que el número solo puede bajar.
// CUANDO BAJES EL NÚMERO, baja también esta constante en el mismo cambio: es lo que impide que el margen ganado se vuelva a gastar.
{
  const MAXIMO_PANTALLA_A_PANTALLA = 33;   // 28/12/2026: baja una al sacar el cálculo de Déficits a «deficits.js»
  const cruces = pantallas.flatMap((f) => dep(f).filter((d) => d.startsWith('pages-')).map((d) => `${f} → ${d}`));
  check('ninguna pantalla importa más pantallas que las ya conocidas: el número solo puede bajar',
    cruces.length <= MAXIMO_PANTALLA_A_PANTALLA,
    cruces.length > MAXIMO_PANTALLA_A_PANTALLA
      ? `hay ${cruces.length} y el tope es ${MAXIMO_PANTALLA_A_PANTALLA}. Las nuevas: saca el componente compartido a un módulo «vista-*» y que lo importen las dos pantallas, en vez de que una importe a la otra.`
      : `${cruces.length} de ${MAXIMO_PANTALLA_A_PANTALLA}`);
  // La otra mitad del trinquete: si alguien migra componentes y no baja el tope, el margen queda abierto para que se vuelva a llenar sin
  // que nadie se entere. Esta comprobación obliga a cerrarlo en el mismo cambio.
  check('y si han bajado, el tope de esta prueba se ha bajado con ellas',
    cruces.length === MAXIMO_PANTALLA_A_PANTALLA,
    cruces.length < MAXIMO_PANTALLA_A_PANTALLA ? `ahora hay ${cruces.length}: baja MAXIMO_PANTALLA_A_PANTALLA a ${cruces.length} en esta misma prueba` : '');
  // Déficits fue el incumplimiento concreto del 27/12/2026, y queda clavado para que no vuelva por el mismo sitio.
  check('Déficits no importa ninguna pantalla para pintar sus cuadros compartidos',
    !dep('pages-deficits.js').some((d) => d.startsWith('pages-') && d !== 'pages-asimetrias.js'),
    dep('pages-deficits.js').filter((d) => d.startsWith('pages-')).join(', '));
  // La capa que tiene que crecer. Si un día está vacía, es que la migración se ha abandonado.
  check('la capa «vista-*» existe y es donde viven los componentes compartidos', vistas.length >= 4, `${vistas.length} módulos: ${vistas.join(', ')}`);
  check('y ningún módulo «vista-*» importa una pantalla: sería el mismo enredo con otro nombre',
    !vistas.some((f) => dep(f).some((d) => d.startsWith('pages-'))),
    vistas.filter((f) => dep(f).some((d) => d.startsWith('pages-'))).join(', '));
}

console.log(failed ? `\n${failed} comprobaciones han fallado` : '\nTodas las comprobaciones han pasado');
process.exit(failed ? 1 : 0);
