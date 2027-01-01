// Las LISTAS de la deuda de idioma: qué no es interfaz, qué ficheros están ya traducidos y cuánto español visible le queda a cada uno.
//
// Están aquí y no dentro de la prueba porque las usan DOS cosas: el guardia que cuenta la deuda (`prueba-idioma.test.mjs`) y el arnés que
// comprueba que ese guardia no está ciego (`prueba-mutacion-idioma.mjs`), que tiene que mutar exactamente los ficheros dados por traducidos.
// El 24/12/2026 tres fallos distintos salieron de tener la misma regla escrita dos veces —la del idioma, la de qué se publica y esta—, así que
// cuando algo lo necesitan dos sitios, vive en uno solo.

import { readdirSync } from 'node:fs';

// Lo que no es interfaz: librerías de terceros y entradas de compilación que no pintan nada.
const FUERA = new Set(['libs.js', 'libs-fuente.js', 'fflate-sync.js', 'ocr-core.js', 'ocr-tesseract.js', 'ocr-worker.js',
  'vision_wasm_internal.js', 'vision_wasm_nosimd_internal.js']);
const esPrueba = (f) => f.startsWith('prueba') || f.startsWith('generar') || f.includes('.test.');
const FICHEROS = readdirSync('.').filter((f) => f.endsWith('.js') && !esPrueba(f) && !FUERA.has(f)).sort();

const TRADUCIDOS_HISTORICO = [
  // Fase 1 (11/12/2026): los bloques de análisis.
  'iso-perimetros.js', 'pages-isoperim.js', 'comparacion-saltos.js', 'pages-cohen.js',
  'pages-asimetrias.js', 'pages-deficits.js', 'cohen.js', 'asim-ui.js', 'dominancia.js',
  // Fase 2 (11/12/2026): Normative Benchmarking, COMPOSITE, percentiles, radar, DSI/EUR, evolución y perfil carga-velocidad.
  'pages-normativo.js', 'pages-normativo-unificado.js', 'pages-composite.js', 'composite.js', 'pages-cualidad.js',
  'vista-percentiles.js', 'percentiles.js', 'pages-radar.js', 'radar.js', 'pages-dsieur.js', 'dsieur.js', 'grupo.js',
  'pages-evolucion.js', 'evolucion.js', 'pages-fv.js', 'fuerzavelocidad.js',
  // 12/12/2026: «Specific Intervention Proposal» nace ya en inglés, así que entra en el guardia desde el primer día.
  'intervencion.js', 'pages-intervencion.js',
  // 17/12/2026: «Profile by position» nace en inglés —vive dentro de la ficha del jugador, que ya lo está— y entra en el guardia desde el primer día.
  'perfil-posicion.js', 'vista-perfil-posicion.js', 'pages-perfil-posicion.js',
  // 23/12/2026: el contexto de las asimetrías y la carta del jugador. Entran el mismo día en que se escriben, y no por gusto: el cuadro
  // métrica a métrica se entregó con un «sin referencia de plantilla» en medio de una pantalla en inglés, y ninguna prueba lo vio porque
  // estos ficheros no estaban en la lista. Lo que no está aquí no está protegido.
  'asimetria-contexto.js', 'asimetria-metricas.js', 'asimetrias.js', 'excentrica.js', 'carta.js', 'carta-vista.js',
  // 24/12/2026: las cinco pantallas que salían mezcladas, más los cuerpos de las ayudas plegadas de todas las demás. «Lo que no está aquí no
  // está protegido» se demostró hoy mismo: al entrar los cuerpos en el alcance, diez ficheros que esta lista YA protegía volvieron al
  // presupuesto y la prueba lo cantó. Los que terminaron hoy y no estaban se añaden, para que mañana pase lo mismo si alguien los toca.
  'pages-ajustes.js', 'pages-asociaciones.js', 'pages-fatiga.js', 'pages-fiabilidad.js', 'vista-plantilla-variable.js',
  // 24/12/2026, decisión de Dani tras medir a quién afecta cada texto que queda: se traducen los ficheros que EXPORTAN IMÁGENES —los
  // únicos cuyo texto acaba delante de otra persona— y el resto se deja como deuda declarada. Eran 37 textos de los 1.369.
  'pages-relaciones.js', 'copiar.js', 'metaforas-ui.js',
];

// REBASE DEL 24/12/2026: los techos se recalcularon ENTEROS ese día, y conviene dejar escrito por qué, porque subir un techo está prohibido.
// Ninguna subida fue una regresión. Fueron cuatro cambios en lo que el guardia alcanza a ver, todos explicados en su sitio más arriba:
//   1. el detector dejó de estar ciego al texto que comparte nodo con una plantilla anidada;
//   2. los CUERPOS de las ayudas plegadas entraron en el alcance, por decisión de Dani (dentro de un plegable hay mandos, no solo ayuda);
//   3. el extractor dejó de perderse el texto que va detrás de una etiqueta auto-cerrada, que es el de todas las casillas;
//   4. y el `\\s` que debía ser `\s` dejó de leer como texto visible el `x > y` del código.
// Los dos primeros SUBEN la deuda y los dos últimos la bajan; el neto del día fue 1.335 → 1.369 con cinco pantallas enteras traducidas en medio.
// Ampliar lo que se mira es la ÚNICA razón admisible para subir un número aquí, y cuando ocurra tiene que quedar dicho así.
// PRESUPUESTO DE DEUDA. Cada número es cuánto español visible le queda HOY a ese fichero. Se baja al traducir y se borra la línea al llegar
// a cero. No se sube nunca: subirlo sería tapar una regresión. Un fichero que no aparece aquí tiene que estar limpio.
const PENDIENTES = {
  // 24/12/2026. Estas cuentas se recalcularon enteras por TRES cambios de alcance y de vista del mismo día, todos documentados arriba:
  //   · los CUERPOS de las ayudas plegadas entran (decisión de Dani: dentro de un plegable hay mandos, no solo ayuda);
  //   · el extractor ya ve el texto que va detrás de una etiqueta auto-cerrada (las casillas);
  //   · y ya no lee como texto el `x > y` del código ni se pierde lo que va tras `</details>`, por el `\\s` que debía ser `\s`.
  // El neto es 1.335 → 1.566: subió el alcance y bajaron los falsos positivos. Que un techo suba HOY tiene esa explicación y ninguna otra;
  // a partir de aquí un techo solo puede bajar, y si sube la prueba falla y pide que se explique.
  'pages-importar.js': 193,
  'pages-jugadores.js': 97,
  'importacion.js': 69,
  'pages.js': 69,
  'angulos-pruebas-geometria.js': 65,
  'pages-catalogo.js': 63,
  'pages-imagen.js': 60,
  'catalogo.js': 54,
  'fatiga.js': 48,
  'pages-hip.js': 45,
  'pages-antropometria.js': 31,
  'pages-ratioiso.js': 31,
  'vald.js': 30,
  'catalogo-inicial.js': 22,
  'pages-cargas-dos.js': 23,
  'jugadores.js': 22,
  'metaforas.js': 20,
  'pages-ely.js': 20,
  'pages-angulos.js': 19,
  'pages-cargas.js': 19,
  // 27/12/2026: de 17 a 19, y es el único techo de este fichero que SUBE a propósito. Las dos cadenas nuevas son «Perímetros» y «Carga máxima (kg)»
  // dentro de `RENOMBRES_CATALOGO`, es decir, los nombres VIEJOS que la migración busca para traducirlos. No son texto que vea nadie: son el registro
  // de que ese castellano se está quitando, y tienen que seguir ahí mientras exista una base sin migrar o una copia antigua que restaurar. El
  // guardián no sabe distinguir una tabla de renombrados de un rótulo, y prefiero un techo con esta explicación a una excepción silenciosa.
  'catalogo-definicion.js': 19,
  'backup.js': 16,
  'antropometria.js': 15,
  'componentes.js': 15,
  'copias-auto-ui.js': 14,
  'relaciones.js': 14,
  'isohold.js': 10,
  'antropometria-excel.js': 11,
  'usos.js': 11,
  // 26/12/2026: de 10 a 9. Se tradujo UNA entrada del menú, «Fiabilidad de los tests» → «Test reliability», porque las insignias de asimetría
  // pasan a decir «no reliability data for this test» y apuntaban a una pantalla que se llamaba de tres maneras. El resto del menú sigue siendo
  // deuda declarada a propósito: traducirlo entero crea dos nombres por pantalla hasta que se traduzcan también los títulos.
  'app.js': 9,
  'cargas-excel.js': 10,
  'hip-excel.js': 10,
  'sinteticos.js': 10,
  'angulos-engine.js': 9,
  'pages-isorack.js': 9,
  'posiciones.js': 9,
  'alta-manual.js': 8,
  // 31/12/2026 — `comprobar.js` es la página de diagnóstico, en castellano a propósito: la usa Dani cuando el dashboard no carga, y ahí lo que
  // hace falta es que la entienda él, no que respete el inglés de la interfaz. Su deuda no estaba declarada porque el script vivía dentro de
  // `comprobar.html` y esta guardia solo mira ficheros .js; salió a la luz al sacarlo a su fichero para poder ponerle CSP a la página.
  'comprobar.js': 35,
  'angulos-mapa.js': 8,
  'imagen-antropometria.js': 8,
  'angulos-pruebas-runner.js': 7,
  'contrastes.js': 7,
  'io.js': 6,
  'angulos-app.js': 5,
  'angulos-exportar.js': 5,
  'copias-auto.js': 5,
  'estadistica.js': 5,
  'excel.js': 5,
  'hip.js': 5,
  'imagen-ocr.js': 5,
  'ruido.js': 5,
  'tobillo.js': 5,
  'asociaciones.js': 4,
  'atletas.js': 4,
  'main.js': 4,
  'nme-asimetrias.js': 4,
  'ruido-ui.js': 2,   // 28/12/2026: «en el margen» era una etiqueta VISIBLE en castellano dentro de la deuda; pagada, ahora usa el rótulo acordado
  'angulos-detector.js': 3,
  'angulos-test-aket.js': 3,
  'angulos-test-pendientes.js': 3,
  'pages-alta-manual.js': 3,
  'util.js': 3,
  'angulos-test-jurdan.js': 2,
  'comparativa.js': 2,
  'ely.js': 2,
  'premier.js': 2,
  'db.js': 1,
  'isorack.js': 1,
  'natera.js': 1,
  'navegacion.js': 1,
  'sesiones-edicion.js': 1,
};

export { FUERA, esPrueba, FICHEROS, TRADUCIDOS_HISTORICO, PENDIENTES };
