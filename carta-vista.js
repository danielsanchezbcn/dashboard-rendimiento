// carta-vista.js (23/12/2026) — EL DIBUJO DE LA CARTA.
//
// Se dibuja en SVG y no en HTML por una razón práctica: «Copiar imagen» y «Descargar PNG» del resto del dashboard pasan por `svgToCanvas`
// en copiar.js, que serializa el SVG y lo carga como imagen. Un `<image href="data:...">` dentro sobrevive a esa serialización, así que la
// foto que aporta el usuario sale en el PNG sin ensuciar el canvas ni pedir permisos. En HTML habría que meter una librería nueva.
//
// DISEÑO PROPIO. El PPTX de origen traía una carta estilo FUT de un tercero con el escudo de un club real; el 12/11 quedó escrito que eso
// no se reproduce, y sigue en pie. Esto es una carta original: mismo formato de lectura —retrato, número grande, seis cualidades— con
// geometría, tipografía y acabados propios, sin escudo, sin marca y sin ningún elemento de EA.
//
// 23/12/2026, segunda vuelta. El usuario la define como **elemento de marketing**, y eso manda sobre el resto de criterios del dashboard:
//   · Fuera el «N = 84 players in the database». Él lo pidió y es su producto. La base y la fecha se quedan, en una línea discreta arriba:
//     sin ellas la carta no dice de cuándo es, y una carta sin fecha se lee como si fuera de hoy.
//   · El acabado deja de ser un degradado liso: capas de metal, trama fina en diagonal, barrido especular y viñeteado.
//   · El nombre es el ALIAS, que es corto, y por eso puede ir grande.
//   · El retrato se va a la derecha y sangra fuera del marco, que es lo que deja sitio al marcador global a la izquierda. Pensado para PNG
//     recortado con fondo transparente, que es lo que el usuario va a usar; con una foto rectangular normal se enmarca en vez de sangrar.
// La advertencia de que cinco de las seis cualidades vienen del CMJ NO desaparece: se queda fuera del SVG, debajo de la carta, donde la ve
// quien trabaja con ella y no viaja dentro del PNG. Así la pieza de marketing queda limpia sin que el dato pierda su contexto en pantalla.
import { html } from './libs.js';
import { PAL, modoGraficos } from './colores.js';
import { nf } from './util.js';
import { globalDe, nivelCarta, cortoDe, CORTES_DEFAULT } from './carta.js';

const W = 420, H = 700;
const M = 14, R = 26;                 // margen del marco y radio de las esquinas de arriba
const PUNTA = 50;                     // profundidad de la punta de abajo

// Los tres acabados: cuatro paradas en vez de dos, para que el metal tenga medio tono y no parezca un degradado plano.
const METALES = {
  oro: ['#FBEBBB', '#E3BE63', '#A8761F', '#5E4208'],
  plata: ['#F4F6F8', '#CBD2D8', '#8E959C', '#4E545A'],
  bronce: ['#F0CFAE', '#D09A66', '#96572C', '#4E2B12'],
  sin: ['#C7CBCF', '#9AA0A6', '#6B7076', '#33373B'],
};

export const ENCUADRE_DEFAULT = { dx: 0, dy: 0, zoom: 1 };

// ---------- Los tres modos de foto (27/12/2026) ----------
//
// El usuario: «no siempre encuentro la imagen PNG para añadir», y pide «la opción de que aparezca un círculo y yo insertar ahí una imagen del
// jugador, estilo foto carné». El problema de fondo no era que faltara un modo: era que la pantalla solo ofrecía UNO. `pages-composite.js` llamaba
// a la carta sin pasar `recorte`, de modo que siempre salía el modo que sangra, y ése exige un PNG con fondo transparente que no siempre hay. El
// modo enmarcado llevaba desde el 23/12 implementado aquí y muerto, sin mando que lo encendiera.
//
// Los tres comparten la MISMA caja de foto, la que ya existía: x 176–376, y 52–320. El círculo va inscrito en ella (centro 276,186, radio 100), así
// que no hay una geometría nueva que mantener en paralelo: una caja, tres máscaras. Si algún día se mueve el retrato, se mueve una vez.
//
// El tamaño de la foto se resuelve con `preserveAspectRatio="xMidYMid slice"`, que es el equivalente en SVG de «rellena y recorta lo que sobre»
// (`object-fit: cover` en CSS). No hace falta escalar nada a mano ni pedirle al usuario una foto de medidas concretas: cualquier foto carné llena el
// círculo y lo que sobra se recorta por fuera de la máscara. Funciona igual en el PNG exportado, porque `copiar.js` serializa este mismo SVG.
export const MODOS_FOTO = ['recorte', 'circulo', 'marco'];
export const MODO_FOTO_DEFAULT = 'recorte';
export const TITULO_MODO_FOTO = {
  recorte: 'Cut-out PNG',
  circulo: 'Circle',
  marco: 'Frame',
};
export const AYUDA_MODO_FOTO = {
  recorte: 'A cut-out player on a transparent background. It stands on the card and bleeds past the right edge.',
  circulo: 'Any ordinary photo, passport style. It fills a circle and whatever does not fit is cropped.',
  marco: 'Any ordinary photo, framed in a rounded rectangle. It fills the frame and whatever does not fit is cropped.',
};

export function CartaJugador({
  cualidades, nombre, posicion, fecha, foto = null, modoFoto = MODO_FOTO_DEFAULT, encuadre = ENCUADRE_DEFAULT,
  cortes = CORTES_DEFAULT, base = '', svgRef = null,
}) {
  const g = globalDe(cualidades);
  const nivel = nivelCarta(g.valor, cortes);
  const m = METALES[nivel ?? 'sin'];
  const claro = modoGraficos() === 'blanco';
  // El texto va sobre metal, no sobre el fondo del dashboard: su contraste no depende del modo claro/oscuro y por eso es fijo.
  const tinta = '#17100A', suave = 'rgba(23,16,10,.70)', tenue = 'rgba(23,16,10,.50)';
  const id = `c-${nivel ?? 'sin'}`;
  const d = marco();
  const cx = W / 2;
  const filas = (cualidades ?? []).slice(0, 6);
  // El encuadre de la foto lo mueve el usuario: un recorte viene con el jugador donde venga, y sin esto no hay forma de centrarlo en la carta.
  const e = { ...ENCUADRE_DEFAULT, ...(encuadre ?? {}) };
  // El alto base lleva el pie del recorte justo hasta la línea del nombre (y=486): si termina antes, se ve el corte en seco.
  const fw = 290 * e.zoom, fh = 460 * e.zoom;

  return html`<div class="chart-box carta-caja">
    <svg ref=${svgRef} class="carta-svg" viewBox=${`0 0 ${W} ${H}`} role="img"
      aria-label=${`${nombre}${g.valor === null ? '' : `, composite ${g.valor}, ${nivel}`}. ${filas.map((q) => `${q.nombre} ${Number.isFinite(q.score) ? Math.round(q.score) : 'no data'}`).join('. ')}`}>
      <defs>
        ${/* El metal: cuatro paradas en diagonal. Un degradado de dos tonos se lee como plástico; con un medio tono y una caída fuerte al
             final, se lee como metal. */ ''}
        <linearGradient id=${`${id}-metal`} x1="0.1" y1="0" x2="0.75" y2="1">
          <stop offset="0" stop-color=${m[0]} /><stop offset="0.34" stop-color=${m[1]} />
          <stop offset="0.72" stop-color=${m[2]} /><stop offset="1" stop-color=${m[3]} />
        </linearGradient>
        ${/* Trama fina en diagonal: no se ve de lejos, pero quita el aspecto de color plano de cerca y en el PNG al doble de resolución. */ ''}
        <pattern id=${`${id}-trama`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(32)">
          <rect width="7" height="7" fill="none" />
          <line x1="0" y1="0" x2="0" y2="7" stroke="#FFFFFF" stroke-width="1.1" stroke-opacity="0.10" />
          <line x1="3.5" y1="0" x2="3.5" y2="7" stroke="#000000" stroke-width="0.7" stroke-opacity="0.06" />
        </pattern>
        ${/* Barrido especular: la banda de luz que cruza una superficie pulida. */ ''}
        <linearGradient id=${`${id}-barrido`} x1="0" y1="0" x2="0.9" y2="1">
          <stop offset="0" stop-color="#FFFFFF" stop-opacity="0.00" /><stop offset="0.20" stop-color="#FFFFFF" stop-opacity="0.30" />
          <stop offset="0.34" stop-color="#FFFFFF" stop-opacity="0.05" /><stop offset="0.62" stop-color="#FFFFFF" stop-opacity="0.22" />
          <stop offset="0.78" stop-color="#FFFFFF" stop-opacity="0.00" /><stop offset="1" stop-color="#FFFFFF" stop-opacity="0.10" />
        </linearGradient>
        ${/* Viñeteado: oscurece las esquinas y hunde el centro, que es lo que da profundidad sin usar filtros (que no siempre sobreviven al
             exportar a PNG). */ ''}
        <radialGradient id=${`${id}-vinieta`} cx="0.45" cy="0.36" r="0.85">
          <stop offset="0.45" stop-color="#000000" stop-opacity="0" /><stop offset="1" stop-color="#000000" stop-opacity="0.34" />
        </radialGradient>
        <clipPath id=${`${id}-marco`}><path d=${d} /></clipPath>
        <clipPath id=${`${id}-foto`}><rect x="176" y="52" width="200" height="268" rx="18" /></clipPath>
        ${/* El círculo, inscrito en esa misma caja: centro en su eje horizontal (276) y radio 100, el semiancho de la caja. */ ''}
        <clipPath id=${`${id}-foto-circulo`}><circle cx="276" cy="186" r="100" /></clipPath>
      </defs>

      <rect width=${W} height=${H} fill=${claro ? '#FFFFFF' : PAL.fondo} />

      <g clip-path=${`url(#${id}-marco)`}>
        <path d=${d} fill=${`url(#${id}-metal)`} />
        <path d=${d} fill=${`url(#${id}-trama)`} />
        <path d=${d} fill=${`url(#${id}-barrido)`} />

        ${/* EL RETRATO, dentro del recorte del marco para que pueda sangrar por el borde derecho. Con un PNG recortado el jugador se planta
             sobre la carta; con una foto normal se enmarca, porque sangrar un rectángulo con fondo queda mal. */ ''}
        ${/* Sin foto no se dibuja NADA, en ninguno de los tres modos. Decisión del usuario al preguntárselo: «nada hasta que adjunte». Un círculo
             vacío enseñaría dónde va la foto, pero esta carta es una pieza de marketing que se exporta a PNG, y un hueco gris en el PNG es peor que
             no saber de antemano dónde caerá el retrato. */ ''}
        ${!foto ? null
      : modoFoto === 'recorte'
        ? html`<image href=${foto} x=${170 + e.dx - (fw - 290) / 2} y=${26 + e.dy - (fh - 460)} width=${fw} height=${fh} preserveAspectRatio="xMidYMax meet" />`
        : modoFoto === 'circulo'
          ? html`<g>
              <image href=${foto} x=${176 + e.dx} y=${86 + e.dy} width=${200 * e.zoom} height=${200 * e.zoom} clip-path=${`url(#${id}-foto-circulo)`} preserveAspectRatio="xMidYMid slice" />
              ${/* El aro toma el color del nivel de la carta: así el círculo queda «apropiado en cada caso según la carta», que es como lo pidió. Sale
                   de `METALES`, el mismo sitio del que salen las capas del marco, y no de un color escrito aquí al lado. */ ''}
              <circle cx="276" cy="186" r="100" fill="none" stroke=${m[1]} stroke-width="3" />
              <circle cx="276" cy="186" r="97" fill="none" stroke=${m[3]} stroke-width="1" opacity="0.55" />
            </g>`
          : html`<image href=${foto} x=${176 + e.dx} y=${52 + e.dy} width=${200 * e.zoom} height=${268 * e.zoom} clip-path=${`url(#${id}-foto)`} preserveAspectRatio="xMidYMid slice" />`}

        <path d=${d} fill=${`url(#${id}-vinieta)`} />
      </g>

      ${/* Doble filo: una línea oscura por fuera y una clara por dentro. Es lo que hace que el canto parezca biselado. */ ''}
      <path d=${d} fill="none" stroke=${m[3]} stroke-width="2.4" opacity=".9" />
      <path d=${marco(3.2)} fill="none" stroke="#FFFFFF" stroke-width="1" opacity=".30" />


      ${/* La procedencia del dato, discreta y arriba. El «N = x players» sale de la carta por decisión del usuario: es marketing. */ ''}
      ${/* 31/12/2026 — la base se lee, la fecha se consulta. Dani la quiere «pequeña y en segundo plano, como info extra»: va en su propio tspan,
             más pequeña y más apagada que la base, para que no compita con nada de la carta y siga estando cuando alguien quiera saber de cuándo
             es. Con Personal Average, y casi siempre con Latest y Personal Best, lo que lleva es un PERIODO, no un día. */ ''}
      <text class="carta-sello" x=${W - 34} y="40" text-anchor="end" fill=${tenue}>${base ? html`<tspan>${base}</tspan>` : null}${
        fecha ? html`<tspan class="carta-sello-fecha">${base ? '  ' : ''}${fecha}</tspan>` : null}</text>

      ${/* Columna izquierda: el marcador global, que es lo que manda en la lectura. */ ''}
      <text class="carta-etiq" x="78" y="112" text-anchor="middle" fill=${suave}>COMPOSITE</text>
      <text class="carta-global" x="78" y="178" text-anchor="middle" fill=${tinta}>${g.valor === null ? '—' : g.valor}</text>
      <line x1="40" x2="116" y1="198" y2="198" stroke=${suave} stroke-width="1.4" />
      ${ajustado('carta-pos', (posicion ?? '').toUpperCase() || '—', 78, 220, 98, suave)}

      ${/* El nombre: solo el alias, y por eso puede ir grande. */ ''}
      ${ajustado('carta-nombre', (nombre ?? '').toUpperCase(), cx, 466, W - 110, tinta)}
      <line x1="76" x2=${W - 76} y1="486" y2="486" stroke=${suave} stroke-width="1.4" />

      ${/* Las seis cualidades, una línea cada una. Sin la abreviatura de tres letras caben el número y el nombre en la misma fila, los dos
           más grandes, que es lo que pidió el usuario al ver que «ISO» y «Isometric» decían lo mismo. */ ''}
      ${filas.map((q, i) => {
    // 29/12/2026 — POR COLUMNAS, NO POR FILAS (pedido de Dani). `col = i % 2` repartía en zigzag izquierda-derecha-izquierda-derecha, así que la
    // columna izquierda salía Isometric · Eccentric · Explosive y la derecha Propulsive · Energy storage · Reactive. Ahora la izquierda lleva las
    // tres primeras cualidades y la derecha las tres últimas:
    //     izquierda: Isometric · Propulsive · Eccentric        derecha: Energy storage · Explosive · Reactive
    // El orden de `filas` NO se toca. Es el de `CUALIDADES`, que manda en el radar, en la tabla del COMPOSITE y en el cálculo, y resulta que ya
    // era el que Dani quiere leer en la carta: lo que estaba mal no era el orden, era el reparto en la rejilla.
    const porColumna = Math.ceil(filas.length / 2);
    const col = Math.floor(i / porColumna), fil = i % porColumna;
    const x = col === 0 ? 112 : 268, y = 534 + fil * 46;
    return html`<g key=${q.id}>
        <text class="carta-cual-val" x=${x - 12} y=${y} text-anchor="end" fill=${tinta}>${Number.isFinite(q.score) ? Math.round(q.score) : '—'}</text>
        <text class="carta-cual-nom" x=${x - 2} y=${y} fill=${suave}>${cortoDe(q.id, q.nombre)}</text>
      </g>`;
  })}
      ${g.usadas !== g.total
      ? html`<text class="carta-pie" x=${cx} y="664" text-anchor="middle" fill=${suave}>${`${g.usadas} of ${g.total} qualities measured`}</text>` : null}
    </svg>
    ${/* Fuera del SVG a propósito: esto acompaña al dato en pantalla y no viaja dentro del PNG de marketing. */ ''}
    <p class="muted carta-nota">Five of the six qualities draw heavily on the CMJ, so they are not six independent measurements: this is a
      vertical-jump profile, not a whole athlete. The big number averages them, which makes it look more precise than it is.</p>
  </div>`;
}

// Texto que nunca se sale del marco: con `textLength` y `lengthAdjust` el navegador lo encoge hasta caber en vez de desbordarse. Solo se
// aplica cuando hace falta, para que un texto corto no salga estirado.
function ajustado(clase, texto, x, y, maxAncho, color) {
  const t = String(texto ?? '');
  const anchoAprox = t.length * (clase === 'carta-nombre' ? 19 : clase === 'carta-pos' ? 9 : 4.6);
  return anchoAprox > maxAncho
    ? html`<text class=${clase} x=${x} y=${y} text-anchor="middle" fill=${color} textLength=${maxAncho} lengthAdjust="spacingAndGlyphs">${t}</text>`
    : html`<text class=${clase} x=${x} y=${y} text-anchor="middle" fill=${color}>${t}</text>`;
}

// El contorno: esquinas de arriba redondeadas y punta abajo. Es la silueta que hace reconocible el formato sin copiar el diseño de nadie.
// `d` encoge el contorno hacia dentro, para dibujar el filo interior del bisel.
function marco(dentro = 0) {
  const m = M + dentro, r = Math.max(4, R - dentro), w = W - m * 2, h = H - m * 2;
  return `M ${m + r} ${m} H ${m + w - r} A ${r} ${r} 0 0 1 ${m + w} ${m + r}
    V ${m + h - PUNTA} Q ${m + w} ${m + h - 18} ${m + w / 2} ${m + h}
    Q ${m} ${m + h - 18} ${m} ${m + h - PUNTA} V ${m + r} A ${r} ${r} 0 0 1 ${m + r} ${m} Z`;
}

export { nf };
