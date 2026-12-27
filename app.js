import { parseHash } from './rutas.js';
import { RedDeSeguridad } from './componentes.js';
import { VistaTest } from './vista-plantilla-variable.js';
import { Relaciones } from './pages-asociaciones.js';
import { Fiabilidad } from './pages-fiabilidad.js';
import { ConfiguracionIsoRack } from './pages-isorack.js';
import { DsiEurTodos } from './pages-dsieur.js';
import { RatioIsoTodos } from './pages-ratioiso.js';
import { CualidadTodos } from './pages-cualidad.js';
import { html, useState, useEffect, useCallback } from './libs.js';
import { AppContext } from './context.js';
import { getLocal, setLocal, getSetting, APP_VERSION } from './db.js';
import { setModoGraficos } from './colores.js';
import { backupState } from './util.js';
import { Inicio, Proximamente, Copias, Configuracion } from './pages.js';
import { Jugadores, PerfilJugador } from './pages-jugadores.js';
import { Catalogo, TestDetalle, BloqueCatalogo } from './pages-catalogo.js';
import { Importar } from './pages-importar.js';
import { Angulos, EnlaceAngulos } from './pages-angulos.js';

export const NAV = [
  { id: 'inicio', label: 'Inicio' },
  { id: 'jugadores', label: 'Players' },
  // 27/12/2026: estos dos rótulos del menú se traducen porque la valla «el menú y el catálogo llaman igual a cada bloque» lo exige: el nombre del
  // bloque acaba de pasar a inglés en el catálogo, y dos nombres para el mismo bloque es el fallo que este proyecto lleva semanas quitando.
  { id: 'fuerza', label: 'Strength manifestations' },
  { id: 'relaciones', label: 'Team-Wide Analysis' },
  { id: 'isorack', label: 'Configuración ISO-rack' },
  { id: 'perimetros', label: 'Anthropometric data' },
  { id: 'nme', label: 'NME' },
  { id: 'catalogo', label: 'Catálogo de tests' },
  // 26/12/2026 — esta entrada SÍ se traduce aunque el resto del menú siga siendo deuda declarada. No es por empezar la traducción por aquí:
  // es que la pantalla tenía TRES nombres —menú «Fiabilidad de los tests», pestaña «Fiabilidad», título «Test reliability»— y desde hoy las
  // insignias de asimetría dicen «no reliability data for this test», que apunta a esta pantalla. Un puntero a un nombre que no está escrito
  // en ningún sitio es peor que no tener puntero. Mismo fallo y misma cura que los tres nombres de Settings el 24/12.
  { id: 'fiabilidad', label: 'Test reliability' },
  { id: 'importar', label: 'Importar' },
  { id: 'copias', label: 'Copias de seguridad' },
  { id: 'configuracion', label: 'Configuración' },
];

// Menú lateral (10/11/2026): cinco entradas. Las secciones agrupadas se alcanzan con pestañas dentro de la propia página; las rutas por hash no cambian.
export const NAV_GRUPOS = [
  { id: 'inicio', label: 'Inicio', miembros: ['inicio', 'copias', 'configuracion'], pestanas: [['inicio', 'Copias de seguridad'], ['configuracion', 'Configuración']] },
  { id: 'jugadores', label: 'Players', miembros: ['jugadores'] },
  { id: 'relaciones', label: 'Team-Wide Analysis', miembros: ['relaciones'] },
  { id: 'isorack', label: 'Configuración ISO-rack', miembros: ['isorack'] },
  { id: 'fuerza', label: 'Catálogo de tests', miembros: ['fuerza', 'nme', 'perimetros', 'catalogo', 'fiabilidad'], pestanas: [['fuerza', 'Strength manifestations'], ['nme', 'NME'], ['perimetros', 'Anthropometric data'], ['catalogo', 'Catálogo y edición'], ['fiabilidad', 'Reliability']] },
  { id: 'importar', label: 'Importar', miembros: ['importar'] },
];
const Pestanas = ({ items, actual }) => html`<div class="tabs tabs-nav" role="navigation" aria-label="Secciones">${items.map(([id, label]) => html`<a key=${id} href=${'#' + id} class=${'tab' + (id === actual ? ' on' : '')} aria-current=${id === actual ? 'page' : null}>${label}</a>`)}</div>`;

// Rutas por hash: «#copias», «#jugadores», «#jugador-12» (perfil del jugador con id 12) y «#catalogo-test-5» (detalle del test 5).
const routeFromHash = () => {
  const { path: h, query } = parseHash();
  if (h === 'nme-angulos') return { id: 'nme', view: 'angulos', param: null, query };
  const m = /^jugador-(\d+)$/.exec(h);
  if (m) return { id: 'jugadores', param: Number(m[1]), query };
  const t = /^catalogo-test-(\d+)$/.exec(h);
  if (t) return { id: 'catalogo', param: Number(t[1]), query };
  const v = /^test-(\d+)$/.exec(h); // vista comparativa de un test (fase 5b)
  if (v) return { id: 'fuerza', view: 'test', param: Number(v[1]), query };
  if (h === 'dsi-eur') return { id: 'jugadores', view: 'dsieur', param: null, query }; // DSI y EUR de toda la plantilla (16/11/2026)
  if (h === 'ratio-knee-ankle') return { id: 'jugadores', view: 'ratioiso', param: null, query }; // ratio knee ÷ ankle iso-push de toda la plantilla (29/11/2026)
  if (h === 'composite-cualidad') return { id: 'jugadores', view: 'cualidad', param: null, query }; // una cualidad del Composite en toda la plantilla (30/11/2026)
  return { id: NAV.some((n) => n.id === h) ? h : 'inicio', param: null, query };
};

function Page({ route }) {
  const grupo = NAV_GRUPOS.find((g) => g.pestanas && g.miembros.includes(route.id));
  const lista = grupo && !route.param && !route.view; // las pantallas de detalle (un jugador, un test, el digitalizador) no llevan pestañas
  return html`${lista ? html`<${Pestanas} items=${grupo.pestanas} actual=${route.id === 'copias' ? 'inicio' : route.id} />` : null}<${Contenido} route=${route} />`;
}

function Contenido({ route }) {
  switch (route.id) {
    case 'inicio':
      return html`<${Copias} />`; // Inicio = Copias de seguridad con el resumen dentro
    case 'jugadores':
      if (route.view === 'dsieur') return html`<${DsiEurTodos} query=${route.query} />`;
      if (route.view === 'ratioiso') return html`<${RatioIsoTodos} query=${route.query} />`;
      if (route.view === 'cualidad') return html`<${CualidadTodos} query=${route.query} />`;
      return route.param ? html`<${PerfilJugador} id=${route.param} query=${route.query} />` : html`<${Jugadores} />`;
    case 'fuerza':
      if (route.view === 'test') return html`<${VistaTest} id=${route.param} query=${route.query} />`;
      return html`<${BloqueCatalogo} blockKey="fuerza" titulo="Strength manifestations" vacio="Aún no hay tests configurados." />`;
    case 'fiabilidad':
      return html`<${Fiabilidad} query=${route.query} setQ=${null} />`;
    case 'relaciones':
      return html`<${Relaciones} query=${route.query} />`;
    case 'isorack':
      return html`<${ConfiguracionIsoRack} />`;
    case 'perimetros':
      return html`<${BloqueCatalogo} blockKey="perimetros" titulo="Anthropometric data" vacio="No hay medidas de perímetro definidas." />`;
    case 'nme':
      if (route.view === 'angulos') return html`<${Angulos} />`;
      return html`<${EnlaceAngulos} /><${BloqueCatalogo} blockKey="nme" titulo="NME" vacio="Bloque sin definir." />`;
    case 'catalogo':
      return route.param ? html`<${TestDetalle} id=${route.param} />` : html`<${Catalogo} />`;
    case 'importar':
      return html`<${Importar} />`;
    case 'copias':
      return html`<${Copias} />`;
    case 'configuracion':
      return html`<${Configuracion} />`;
    default:
      return null;
  }
}

export function App({ db }) {
  const [route, setRoute] = useState(routeFromHash());
  const [version, setVersion] = useState(0);
  const [reminder, setReminder] = useState(null);
  const bump = useCallback(() => setVersion((v) => v + 1), []);

  useEffect(() => {
    const onHash = () => {
      setRoute(routeFromHash());
      window.scrollTo(0, 0);
    };
    const onQuery = () => setRoute(routeFromHash()); // cambio de filtros: sin saltar al principio
    window.addEventListener('hashchange', onHash);
    window.addEventListener('hashquery', onQuery);
    return () => {
      window.removeEventListener('hashchange', onHash);
      window.removeEventListener('hashquery', onQuery);
    };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const [last, days] = await Promise.all([getLocal(db, 'lastBackup'), getSetting(db, 'backupReminderDays')]);
      if (alive) setReminder(backupState(last, days));
    })();
    return () => {
      alive = false;
    };
  }, [db, version, route.id]);

  const current = NAV.find((n) => n.id === route.id);
  useEffect(() => {
    document.title = `${current.label} · Dashboard de rendimiento`;
  }, [route.id, route.param]);

  // ---- Modo de color de los gráficos (22/12/2026, pedido del usuario). Negro para trabajar y para pegar en una diapositiva negra;
  // blanco para imprimir y para copiar imágenes sobre fondo claro. Solo cambia los gráficos: la interfaz se queda como está.
  // Se guarda en `local` y no en `settings` porque es una preferencia de ESTE navegador, no un dato del usuario, y así no genera una
  // entrada de auditoría cada vez que se pulsa. `setModoGraficos` se lo dice a colores.js, que es de donde beben los gráficos de
  // lienzo; la clase en el <html> se lo dice a los que se pintan con CSS; y `bump()` obliga a redibujar lo que ya estaba en pantalla.
  const [modo, setModo] = useState('negro');
  const aplicaModo = useCallback((m) => {
    setModoGraficos(m);
    document.documentElement.classList.toggle('graficos-claros', m === 'blanco');
    setModo(m);
  }, []);
  useEffect(() => {
    let alive = true;
    (async () => { const m = await getLocal(db, 'modoGraficos'); if (alive && m) aplicaModo(m); })();
    return () => { alive = false; };
  }, [db, aplicaModo]);
  const cambiaModo = (m) => { if (m === modo) return; aplicaModo(m); setLocal(db, 'modoGraficos', m); bump(); };

  return html`
    <${AppContext.Provider} value=${{ db, version, bump }}>
      <a class="skip" href="#contenido">Saltar al contenido</a>
      <div class="shell">
        <header class="top">
          <h1>Dashboard de rendimiento</h1>
          <div class="sw-graf" role="group" aria-label="Fondo de los gráficos">
            <button type="button" class="secondary" aria-pressed=${modo === 'negro'} onClick=${() => cambiaModo('negro')} title="Gráficos sobre fondo negro (pantalla y diapositivas oscuras)">Negro</button>
            <button type="button" class="secondary" aria-pressed=${modo === 'blanco'} onClick=${() => cambiaModo('blanco')} title="Gráficos sobre fondo blanco (imprimir y copiar imágenes claras)">Blanco</button>
          </div>
          <span class="ver">v${APP_VERSION}</span>
        </header>
        <nav aria-label="Principal" class="nav">
          <ul>
            ${NAV_GRUPOS.map(
              (n) => html`<li key=${n.id}>
                <a href=${'#' + n.id} aria-current=${n.miembros.includes(route.id) ? 'page' : null} class=${n.miembros.includes(route.id) ? 'active' : ''}>${n.label}</a>
              </li>`,
            )}
          </ul>
        </nav>
        <main id="contenido" tabindex="-1">
          ${reminder && reminder.level === 'warn' && route.id !== 'copias'
            ? html`<div class="banner warn" role="status">${reminder.text} <a href="#copias">Ir a copias de seguridad</a></div>`
            : null}
          ${/* 3/12/2026: si una pantalla falla al dibujarse, el menú y el resto de la aplicación se quedan en pie y se explica qué ha pasado, en
               vez de dejar la página en blanco. La `key` hace que al cambiar de ruta se reinicie: un fallo en una pantalla no bloquea las demás. */ ''}
          <${RedDeSeguridad} key=${route.id + (route.param ?? '')}><${Page} route=${route} /><//>
        </main>
      </div>
    <//>
  `;
}
