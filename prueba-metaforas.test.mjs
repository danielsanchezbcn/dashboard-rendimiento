// Pruebas de metaforas.js — «Visual metaphors» del COMPOSITE (4/12/2026). Lógica pura, sin navegador.
// Lo que se vigila aquí es que cada imagen aparezca EXACTAMENTE cuando lo dice la condición de su diapositiva y no en ningún otro caso: los umbrales
// son suyos y estrictos («MÁS DE 75», no «75 o más»), y una imagen que salga de más le cuenta al jugador algo que no es.
import { existsSync, statSync } from 'node:fs';
import * as M from './metaforas.js';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };
const claves = (r) => r.map((x) => x.clave).sort().join(',');

// ---------- El catálogo
{
  check('hay siete grupos, uno por diapositiva del PowerPoint', M.GRUPOS.length === 7, M.GRUPOS.map((g) => g.clave).join(','));
  check('hay dieciséis imágenes, las mismas que el PowerPoint', M.IMAGENES.length === 16, String(M.IMAGENES.length));
  check('ninguna clave de imagen se repite', new Set(M.IMAGENES.map((i) => i.clave)).size === 16);
  check('ningún archivo se repite', new Set(M.ARCHIVOS).size === 16);
  check('cada imagen dice junto a qué cualidad se dibuja', M.IMAGENES.every((i) => typeof i.donde === 'string' && i.donde.length > 2), JSON.stringify(M.IMAGENES.filter((i) => !i.donde).map((i) => i.clave)));
  check('cada imagen lleva su condición escrita, para poder enseñarla', M.IMAGENES.every((i) => typeof i.condicion === 'string' && i.condicion.length > 10));
  check('cada imagen lleva texto alternativo y un título corto', M.IMAGENES.every((i) => i.alt?.length > 3 && i.titulo?.length > 2));
  check('todas las cualidades de destino son ids reales del COMPOSITE',
    M.IMAGENES.every((i) => ['isometric', 'propulsive', 'decel', 'reactivity', 'explosive', 'shortgct'].includes(i.donde)),
    JSON.stringify([...new Set(M.IMAGENES.map((i) => i.donde))]));
  // Los archivos tienen que estar DE VERDAD, y con el tamaño del documento original: si alguien los recomprime, el usuario ya no puede pegarlos en
  // PowerPoint con la calidad que pidió.
  const faltan = M.ARCHIVOS.filter((a) => !existsSync('./' + a));
  check('los dieciséis archivos de imagen están en el proyecto', faltan.length === 0, faltan.join(' '));
  const minusculas = M.ARCHIVOS.filter((a) => statSync('./' + a).size < 100 * 1024);
  check('ninguna imagen está recomprimida por debajo de 100 KB (se entregan tal cual venían)', minusculas.length === 0, minusculas.join(' '));
  check('cada imagen tiene una extensión servible', M.ARCHIVOS.every((a) => /\.(png|jpg)$/.test(a)), M.ARCHIVOS.filter((a) => !/\.(png|jpg)$/.test(a)).join(' '));
  check('imagenDe encuentra por clave y no inventa', M.imagenDe('eur-muelle')?.archivo === 'metafora-eur-muelle.png' && M.imagenDe('no-existe') === null);
}

// ---------- DSI: cuatro cuadrantes, por pierna
{
  const d = (kL, sL, kR, sR) => M.metaforasDe({ dsi: { L: { knee: kL, sl: sL }, R: { knee: kR, sl: sR } } });
  check('DSI: las dos piernas fuertes y rápidas → arco compuesto, una sola imagen con las dos piernas',
    claves(d(90, 90, 90, 90)) === 'dsi-arco-compuesto' && d(90, 90, 90, 90)[0].lados.join('') === 'LR', JSON.stringify(d(90, 90, 90, 90).map((x) => [x.clave, x.lados])));
  check('DSI: poca fuerza isométrica pero buena transferencia → tirachinas', claves(d(20, 90, 20, 90)) === 'dsi-tirachinas');
  check('DSI: mucha fuerza isométrica y poca transferencia → catapulta', claves(d(90, 20, 90, 20)) === 'dsi-catapulta');
  check('DSI: poco de las dos cosas → arco de juguete', claves(d(20, 20, 20, 20)) === 'dsi-arco-juguete');
  // La decisión del usuario del 4/12/2026: si cada pierna cae en un cuadrante, se ven LAS DOS.
  const mix = d(90, 90, 20, 20);
  check('DSI: con cada pierna en un cuadrante se muestran LAS DOS imágenes, etiquetadas', mix.length === 2 && claves(mix) === 'dsi-arco-compuesto,dsi-arco-juguete', JSON.stringify(mix.map((x) => [x.clave, x.lados])));
  check('DSI: cada imagen dice a qué pierna corresponde', mix.find((x) => x.clave === 'dsi-arco-compuesto').lados.join('') === 'L' && mix.find((x) => x.clave === 'dsi-arco-juguete').lados.join('') === 'R', JSON.stringify(mix.map((x) => x.lados)));
  check('DSI: una pierna en un cuadrante y la otra en tierra de nadie → solo una imagen', d(90, 90, 50, 50).length === 1);
  check('DSI: las dos en tierra de nadie → ninguna imagen', d(50, 50, 50, 50).length === 0);
  check('DSI: los umbrales son ESTRICTOS, 75 exacto no es «mayor de 75» y 35 exacto no es «menor de 35»', d(75, 75, 35, 35).length === 0, JSON.stringify(d(75, 75, 35, 35).map((x) => x.clave)));
  check('DSI: sin uno de los dos percentiles no se clasifica esa pierna', d(null, 90, 90, null).length === 0);
  check('DSI: sin datos de DSI no sale nada', M.metaforasDe({}).filter((x) => x.grupo === 'dsi').length === 0);
  check('DSI: se dibuja junto a Isometric Strength', M.metaforasDe({ dsi: { L: { knee: 90, sl: 90 } } })[0].donde === 'isometric');
}

// ---------- Perfil carga-velocidad
{
  const f = (fv) => claves(M.metaforasDe({ fv }));
  check('carga-velocidad: perfil de fuerza → tractor', f('force') === 'fv-tractor');
  check('carga-velocidad: perfil de velocidad → moto', f('velocity') === 'fv-moto');
  check('carga-velocidad: equilibrado → deportivo', f('balanced') === 'fv-deportivo');
  check('carga-velocidad: sin perfil no sale nada', f(null) === '' && f('otra-cosa') === '');
  check('carga-velocidad: se dibuja junto a Propulsive / Dynamic Strength', M.metaforasDe({ fv: 'force' })[0].donde === 'propulsive');
}

// ---------- La comparación entre dos cualidades
{
  const p = (decel, propulsive) => M.metaforasDe({ scores: { decel, propulsive } }).filter((x) => x.grupo === 'perfil');
  check('perfil: deceleración 15 puntos por encima → cabra montesa', claves(p(70, 55)) === 'decel-cabra');
  check('perfil: propulsión 15 puntos por encima → galgo', claves(p(55, 70)) === 'prop-galgo');
  check('perfil: la cabra se dibuja junto a Eccentric Deceleration y el galgo junto a Propulsive', p(70, 55)[0].donde === 'decel' && p(55, 70)[0].donde === 'propulsive');
  check('perfil: 15 exactos YA cuentan («15 puntos más que»)', claves(p(70, 55)) === 'decel-cabra' && p(55, 70).length === 1);
  check('perfil: 14 puntos no llegan', p(69, 55).length === 0 && p(55, 69).length === 0);
  check('perfil: empate o diferencia pequeña, ninguna imagen', p(60, 60).length === 0 && p(62, 58).length === 0);
  check('perfil: si falta una de las dos puntuaciones no se compara', p(70, null).length === 0 && p(null, 70).length === 0);
  check('perfil: nunca salen las dos a la vez', [[90, 10], [10, 90], [50, 50], [80, 60], [60, 80]].every(([a, b]) => p(a, b).length <= 1));
}

// ---------- Short GCT y Explosive
{
  const g = (score) => claves(M.metaforasDe({ scores: { shortgct: score } }).filter((x) => x.grupo === 'shortgct'));
  check('Short GCT: más de 75 → canguros', g(80) === 'gct-canguros');
  check('Short GCT: menos de 35 → rinoceronte', g(20) === 'gct-rinoceronte');
  check('Short GCT: en medio, ninguna', g(50) === '' && g(75) === '' && g(35) === '');
  check('Short GCT: sin puntuación, ninguna', g(null) === '');
  const e = (score) => claves(M.metaforasDe({ scores: { explosive: score } }).filter((x) => x.grupo === 'explosive'));
  check('Explosive / Snappy: más de 75 → serpiente de cascabel', e(80) === 'explosive-serpiente');
  check('Explosive / Snappy: solo hay imagen para el extremo alto', e(20) === '' && e(50) === '' && e(75) === '');
}

// ---------- Energy Storage / Reactivity: las dos piden lo mismo y las separa el CÓMO
{
  const r = (score, depth, ct) => claves(M.metaforasDe({ scores: { reactivity: score }, depth, ct }).filter((x) => x.grupo === 'reactivity'));
  check('Reactivity: puntuación alta con poca profundidad y contacto corto → muelle largo', r(85, 30, 30) === 'react-muelle-extendido');
  check('Reactivity: puntuación alta con mucha profundidad y contacto largo → muelle corto', r(85, 70, 70) === 'react-muelle-comprimido');
  check('Reactivity: 49,9 y 50 caen cada uno de su lado', r(85, 49.8, 49.8) === 'react-muelle-extendido' && r(85, 50, 50) === 'react-muelle-comprimido');
  check('Reactivity: las DOS variables tienen que ir en el mismo sentido («DEPTH Y CONTACT TIME»)', r(85, 30, 70) === '' && r(85, 70, 30) === '');
  check('Reactivity: sin puntuación alta no sale ninguna, por mucho que cuadren profundidad y contacto', r(50, 30, 30) === '' && r(75, 30, 30) === '');
  check('Reactivity: si falta la profundidad o el contacto, ninguna', r(85, null, 30) === '' && r(85, 30, null) === '');
}

// ---------- EUR: invertido a propósito respecto del PowerPoint
{
  const e = (eur) => claves(M.metaforasDe({ eur }).filter((x) => x.grupo === 'eur'));
  check('EUR alto → MUELLE (invertido respecto del PowerPoint, por decisión del usuario)', e(80) === 'eur-muelle');
  check('EUR bajo → GATO HIDRÁULICO', e(20) === 'eur-gato');
  check('EUR: en medio, ninguna', e(50) === '' && e(65) === '' && e(35) === '');
  check('EUR: sin dato, ninguna', e(null) === '');
  check('EUR se dibuja junto a Energy Storage / Reactivity, que es donde vive su interpretativa', M.metaforasDe({ eur: 80 })[0].donde === 'reactivity');
  // La comprobación que impide volver al error sin darse cuenta: el muelle NUNCA puede ser la imagen del EUR bajo.
  check('el muelle no puede salir con un EUR bajo, ni el gato con un EUR alto', !e(20).includes('muelle') && !e(80).includes('gato'));
}

// ---------- Varias a la vez, y el agrupado por cualidad
{
  const datos = {
    scores: { shortgct: 90, explosive: 85, reactivity: 90, decel: 75, propulsive: 55 },
    dsi: { L: { knee: 90, sl: 90 }, R: { knee: 90, sl: 90 } },
    eur: 80, fv: 'force', depth: 30, ct: 30,
  };
  const todas = M.metaforasDe(datos);
  check('un jugador puede tener varias metáforas a la vez, una por grupo como mucho', todas.length === 7 && new Set(todas.map((x) => x.grupo)).size === 7, JSON.stringify(todas.map((x) => x.grupo)));
  const pc = M.porCualidad(datos);
  check('agrupadas por cualidad para la tabla', Object.keys(pc).sort().join(',') === 'decel,explosive,isometric,propulsive,reactivity,shortgct', Object.keys(pc).sort().join(','));
  check('Energy Storage / Reactivity recoge las suyas Y la del EUR', pc.reactivity.length === 2 && claves(pc.reactivity) === 'eur-muelle,react-muelle-extendido', claves(pc.reactivity));
  check('Propulsive recoge la del perfil carga-velocidad', pc.propulsive.map((x) => x.clave).includes('fv-tractor'));
  check('sin ningún dato no sale ninguna metáfora y no revienta', M.metaforasDe().length === 0 && Object.keys(M.porCualidad({})).length === 0);
  check('un jugador sin nada destacable no tiene metáforas', M.metaforasDe({ scores: { shortgct: 50, explosive: 50, reactivity: 50, decel: 50, propulsive: 50 }, eur: 50, fv: null, depth: 50, ct: 50 }).length === 0);
}

// ---------- Los avisos
{
  check('está escrito que las imágenes no puntúan ni cambian ningún número', /no puntúan/.test(M.NOTA_METAFORAS) && /no cambian ningún número/.test(M.NOTA_METAFORAS));
  check('los umbrales están exportados para poder enseñarlos', M.UMBRAL_ALTO === 75 && M.UMBRAL_BAJO === 35 && M.UMBRAL_EUR_ALTO === 65 && M.UMBRAL_PROFUNDIDAD === 49.9 && M.SEPARACION_PERFIL === 15);
}

console.log(failed ? `\n${failed} prueba(s) fallan` : '\nTodo correcto');
process.exit(failed ? 1 : 0);
