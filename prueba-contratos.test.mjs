// Pruebas de CONTRATO (3/12/2026). No comprueban qué calcula el dashboard —de eso van las otras 2.100—, sino que no se rompa por debajo:
//   1) que ningún módulo del núcleo PIERDA exportaciones que otros usan;
//   2) que nadie cambie el catálogo de tests y variables sin subir la versión de siembra;
//   3) que una pantalla que falle no deje la aplicación en blanco.
//
// Las tres salen de la auditoría del 3/12/2026, y las tres tapan un agujero que ya había costado algo:
//   · Se creó un módulo llamado `estadistica.js` SOBRE uno que ya existía, y se perdieron sus siete funciones de correlación. Se recuperó de un
//     zip anterior, pero nada avisó: la comprobación de sintaxis pasaba y la aplicación arrancaba. (1) lo habría cazado al instante.
//   · Si alguien añade una variable al catálogo y olvida subir CATALOG_SEED_VERSION, las bases NUEVAS la tienen y las que YA EXISTEN no la reciben
//     nunca. No falla nada: simplemente al usuario le falta una variable para siempre. (2) lo impide.
//   · Un fallo al dibujar cualquier pantalla dejaba la página VACÍA, sin menú ni mensaje. Para alguien cuya única copia de los datos vive en el
//     navegador, eso se lee como «he perdido los datos». (3) comprueba que eso ya no pasa.
import fs from 'node:fs';

let failed = 0;
const check = (name, cond, extra = '') => { console.log(`${cond ? 'OK  ' : 'FAIL'} ${name} ${extra}`); if (!cond) failed++; };

// ---------- 1) El núcleo no pierde exportaciones
// Registro de lo que cada módulo del núcleo exportaba cuando se escribió esta prueba. AÑADIR exportaciones es libre; QUITARLAS falla aquí. Si una
// desaparece a propósito, se quita de esta lista en el mismo cambio, y entonces es una decisión consciente y no un accidente.
const REGISTRO = {
  "metaforas-ui.js": [
    "LADO_MAX_VISOR",
    "LADO_MINI",
    "Metaforas",
    "MiniMetafora",
    "VisorMetafora",
    "blobDeImagen",
    "encajar",
    "etiquetaLados",
    "porQue"
  ],
  "metaforas.js": [
    "ARCHIVOS",
    "GRUPOS",
    "IMAGENES",
    "NOTA_METAFORAS",
    "SEPARACION_PERFIL",
    "UMBRAL_ALTO",
    "UMBRAL_BAJO",
    "UMBRAL_EUR_ALTO",
    "UMBRAL_PROFUNDIDAD",
    "enPierna",
    "familiaFv",
    "imagenDe",
    "metaforasDe",
    "porCualidad",
    "porGrupo"
  ],
  "comparacion-saltos.js": [
    "DIAS_AVISO",
    "FUENTES_COMPARACION",
    "NOTA_COMPARACION",
    "PAREJAS_SL",
    "UMBRAL_NIVEL_SD",
    "VEREDICTOS",
    "asymmetryPct",
    "avisoDistancia",
    "bandaSl",
    "compararSaltos",
    "defVeredicto",
    "emparejarConCmj",
    "nivelPiernaBaja",
    "parejaSlDe",
    "resumenComparacion",
    "variableSlDe",
    "veredictoMedida"
  ],
  "db.js": [
    "APP_VERSION",
    "BaseBloqueadaError",
    "DB_NAME",
    "NON_BACKUP_TABLES",
    "audit",
    "clearSetting",
    "createDb",
    "getLocal",
    "getSetting",
    "initDb",
    "requestPersistence",
    "setLocal",
    "setSetting",
    "storageEstimate"
  ],
  "catalogo.js": [
    "BLOCK_KEYS",
    "DIRECTIONS",
    "GRAVITY",
    "KINDS",
    "OPERATIONS",
    "PERFILES_POR_DEFECTO",
    "SIDES",
    "SW_FACTOR_DEFAULT",
    "asimetriaLR",
    "asymSideLetter",
    "asymText",
    "asymmetryPct",
    "bodyWeightN",
    "candidatasCriterioPB",
    "createManifestation",
    "createProtocol",
    "createTest",
    "createVariable",
    "createZone",
    "deleteTest",
    "deleteVariable",
    "esDiferenciaAbsoluta",
    "esGrados",
    "isAsymVariable",
    "listCatalog",
    "pbCriterionOf",
    "relativeBW",
    "relativeSW",
    "renameManifestation",
    "renameZone",
    "setManifestationArchived",
    "setProtocolArchived",
    "setTestArchived",
    "setVariableArchived",
    "setZoneArchived",
    "sinAsimetriaPorDefecto",
    "systemWeightN",
    "testExcluidoDeAsimetrias",
    "testUsage",
    "unidadAsimetria",
    "updateProtocol",
    "updateTest",
    "updateVariable",
    "usaPanelColumnas",
    "validateFormula",
    "variableAuxiliarPorDefecto",
    "variableExcluidaDeAsimetrias",
    "variableExcluidaDeDeficits",
    "variableManifestationId",
    "variableUsage"
  ],
  "catalogo-definicion.js": [
    "ANKLE_TESTS",
    "BLOCKS",
    "CATALOG_TABLES",
    "ELY_TEST",
    "ELY_VARIABLE",
    "GROIN_TESTS",
    "GRUPOS_FUERZA",
    "GRUPOS_NME",
    "HDS",
    "HIP_VARIABLES",
    "ISO_EXPLOSIVE",
    "ISO_HOLD_TESTS",
    "ISO_PUSH",
    "JURDAN_TEST",
    "JURDAN_VARIABLES",
    "KNEE_ISO_TESTS",
    "LEG_PRESS_BILATERAL",
    "LEG_PRESS_UNILATERAL",
    "LOAD_NOTE",
    "LOWER_IS_BETTER",
    "MANIFESTACIONES_UNIDAS",
    "MANIFESTATIONS",
    "MAXISO",
    "NOMBRE_INDICE_ATERRIZAJE",
    "OLD_RFD_NOTE",
    "ORDEN_GRUPOS_FUERZA",
    "ORDEN_GRUPOS_NME",
    "ORDEN_REVISADO",
    "PERIMETERS",
    "PERIMETERS_TEST",
    "RM_BILATERALES",
    "RM_TESTS",
    "SIN_DIRECCION",
    "SQUAT_JUMP_NUEVAS",
    "TESTS",
    "TESTS_POSTERIORES",
    "TOE_TOUCH_TEST",
    "VARIABLES_BY_TEST",
    "VARIABLES_RETIRADAS",
    "ZONES",
    "grupoFuerza",
    "grupoNme",
    "ordenFuerza",
    "ordenNme",
    "v",
  ,
    "ISO_PAIRS", "LOAD_VARIABLE_NAMES", "RENOMBRES_CATALOGO", "nombresDe", "esNombre", "MAX_LOAD_NAME", "RM_EST_NAME"],
  "catalogo-inicial.js": [
    "CATALOG_SEED_VERSION",
    "ensurePerfiles",
    "seedInitialCatalog",
  ],
  "percentiles.js": [
    "BANDS",
    "MIN_N_DEFAULT",
    "asimetriaCalculada",
    "asimetriaCohen",
    "bandFor",
    "buildReference",
    "ejeLongitudinal",
    "entradasAsimetria",
    "entradasAsimetriaCalculada",
    "evaluate",
    "median",
    "midRankPercentile",
    "perfQuantile",
    "playerValue",
    "quantile",
    "rangoGlobal",
    "referenciaPlantilla"
  ],
  "estadistica.js": [
    "fisherCI",
    "pearson",
    "pearsonResult",
    "ranks",
    "rmcorr",
    "spearman",
    "spearmanResult"
  ],
  "contrastes.js": [
    "DIAS_POR_ANIO",
    "NOTA_FDR",
    "NOTA_SIN_CONTROL",
    "betaI",
    "contrasteApareado",
    "contrasteContraCero",
    "cuantil",
    "fdrBH",
    "finitos",
    "lnGamma",
    "media",
    "mediana",
    "normCdf",
    "pBilateralT",
    "pendiente",
    "sd",
    "tCdf",
    "tInv",
    "wilcoxon"
  ],
  "cohen.js": [
    "ASIMETRIAS_CMJ",
    "BANDAS_COHEN",
    "FASES_SALTO",
    "NOTA_BANDA_COHEN",
    "QUINTILES",
    "RECOMENDACION_COHEN",
    "SEPARACION_MINIMA",
    "SEPARACION_QUINTILES",
    "TEXTO_DISCORDANCIA",
    "UMBRAL_MEDIA",
    "bandaDe",
    "bandasDe",
    "cambioEnSd",
    "corroboracionDropJump",
    "defAsimetriaCmj",
    "defBanda",
    "defFase",
    "discordanciaQuintiles",
    "discrepancias",
    "esAsimetriaCmjDeCohen",
    "mediaSd",
    "ordenarPorFase",
    "orientacionCualidades",
    "perfilAsimetriasCmj",
    "quintilDe",
    "resumenSinMarca",
    "textoSd"
  ],
  "fatiga.js": [
    "BANDAS_AVISO",
    "BANDAS_FATIGA",
    "BASE_FIABLE",
    "BLOQUES_FATIGA",
    "FALSAS_ALERTAS",
    "FUENTE_FATIGA",
    "MIN_BASE",
    "MODOS_BASE",
    "MODO_BASE",
    "NOTA_FATIGA",
    "SERIES_FATIGA",
    "TEST_FATIGA",
    "TEXTO_FALSAS_ALERTAS",
    "TEXTO_SENAL_RUIDO",
    "VAR_CI100_PIERNA",
    "VAR_PLF_ASIM",
    "bandaFatiga",
    "defBandaFatiga",
    "defBloqueFatiga",
    "lineaBase",
    "orientar",
    "senalRuido",
    "serieFatiga",
    "sintesisSesion",
    "zLeaveOneOut"
  ],
  "grupo.js": [
    "MIN_DIAS_PENDIENTE",
    "MIN_FECHAS_PENDIENTE",
    "MIN_JUGADORES",
    "NOTA_FDR",
    "NOTA_SIN_CONTROL",
    "evolucionGrupo",
    "lecturaFila",
    "pendientesIndividuales",
    "primeroUltimo",
    "seguimiento"
  ],
  "evolucion.js": [
    "ROTULO_COMP",
    "TIP_COMP",
    "asymmetrySeries",
    "asymmetryValueSeries",
    "buildSeries",
    "correctSession",
    "currentResult",
    "deleteSessionPermanently",
    "deleteTestSessions",
    "fmtPuntos",
    "fmtVar",
    "personalAverage",
    "personalBest",
    "personalBestFor",
    "repsOf",
    "rotuloComp",
    "setSessionExcluded",
    "testSessionsSummary",
    "valorBase",
    "valorPrevio",
    "variacionBase",
    "variacionPct"
  ],
  "backup.js": [
    "BACKUP_MIGRATIONS",
    "ENVELOPE_ID",
    "FORMAT_ID",
    "FORMAT_VERSION",
    "PBKDF2_ITERATIONS",
    "b64ToBytes",
    "backupFileName",
    "backupTableNames",
    "buildBackup",
    "bytesToB64",
    "canonicalStringify",
    "checksumTables",
    "countTables",
    "decodeBackupObject",
    "encodeBackup",
    "migrateTables",
    "parseBackupText",
    "readSnapshot",
    "restoreBackup",
    "sha256Hex",
    "validateBackup"
  ],
  "vald.js": [
    "MERGE_MAX_MIN",
    "VALD_CODES",
    "VALD_PROFILES",
    "VALD_SOURCE",
    "commitValdImport",
    "looksLikeVald",
    "parseAsym",
    "parseValdGrid",
    "planValdImport"
  ],
  "importacion.js": [
    "IMPORT_SOURCE",
    "RANGO_ALTURA",
    "RANGO_PESO",
    "RANGO_PIERNA",
    "ROLES",
    "SIDE_LABELS",
    "applyMapping",
    "applyMissingDeletion",
    "buildRows",
    "colLetter",
    "commitImport",
    "dataStartRow",
    "deleteMapping",
    "detectHeaderRow",
    "detectSubHeader",
    "diferencias",
    "distinctNames",
    "effectiveHeaders",
    "esAmpliacion",
    "findBatchByHash",
    "findMissingSessions",
    "genericHeaders",
    "listBatches",
    "listMappings",
    "looksLikeData",
    "parseDateCell",
    "parseNumber",
    "parseReps",
    "parseTimeCell",
    "planImport",
    "proposeLinks",
    "reportCsv",
    "sameValues",
    "saveMapping",
    "suggestMapping",
    "validateMapping",
    "valuesKey"
  ],
  "teamwide.js": [
    "asimetriasPlantilla",
    "barrasGemelas",
    "colKey",
    "columnasAsimetria",
    "columnasDeTest",
    "matrizCorrelaciones",
    "rankingVariable",
    "seriesPorColumna",
    "tablaPlantilla"
  ],
  "relativos.js": [
    "REL_OPS",
    "defaultVar",
    "esCargaRelativa",
    "expandRelative",
    "hasData",
    "isRelative",
    "isViewable",
    "orderVars",
    "prefiereRsi",
    "relFactor"
  ],
  "composite.js": [
    "CUALIDADES",
    "CUALIDAD_PROPULSIVA",
    "CUALIDAD_REACTIVA",
    "DESC_CPP",
    "DESC_DJ_CT",
    "DESC_DJ_JH",
    "DESC_IMP100",
    "IMPULSOS_REL",
    "T",
    "UMBRALES_DEFAULT",
    "V",
    "alturaDropJump",
    "calcular",
    "claveDesc",
    "cumple",
    "expandirImpulsos",
    "orientacionDe",
    "pesosDe",
    "puntuarCualidad",
    "referenciaPosicional",
    "tendencia"
  ],
  "relaciones.js": [
    "ANKLE_TESTS",
    "DJ_TESTS",
    "DSI_TESTS",
    "EUR_TESTS",
    "G",
    "HIP_TESTS",
    "KNEE_ISO_CUT",
    "ORIENTATION_CUTS",
    "ORIENT_ISO_MAX",
    "TESTS_RELACIONES",
    "componentQuadrants",
    "dsiSide",
    "eur",
    "legNearest",
    "locate",
    "massNearest",
    "orz",
    "playersWithoutMass",
    "quadrantSide",
    "ratioPB",
    "ratioReferences",
    "relationsFor",
    "relativeBWPoints",
    "strengthOrientation",
    "toKg",
    "toM",
    "withReferenceWeights"
  ],
  "jugadores.js": [
    "SOURCES",
    "addAlias",
    "aliasOf",
    "backfillFullNames",
    "baseName",
    "compareNames",
    "createPlayer",
    "deleteEmptyPlayer",
    "deletePlayerWithData",
    "duplicateNameWarning",
    "findCandidates",
    "mergePlayers",
    "nameMatchesPlayer",
    "nameTokens",
    "normalizeName",
    "playerDataCounts",
    "playerLabel",
    "removeAlias",
    "setPlayerSeason",
    "setPlayerDorsal",
    "temporadaDe",
    "esTemporada",
    "TEMPORADAS",
    "ordenDorsal",
    "similarity",
    "syntheticFields",
    "updatePlayer"
  ],
  "nombres.js": [
    "dn",
    "mismoTest",
    "normTestName",
    "up"
  ],
  "fechas.js": [
    "addDays",
    "daysBetween",
    "fmtDay",
    "isIsoDay",
    "todayIso"
  ],
  "excel.js": [
    "MAX_FILE_BYTES",
    "parseCsv",
    "readFileGrid",
    "sha256OfBuffer"
  ],
  "dominancia.js": [
    "NOTA_DOMINANCIA",
    "dominanciaInvertida",
    "ladoDominante",
    "pctDominancia",
    "signoDominancia"
  ],
  "hip.js": [
    "ESCALA_IMPINGEMENT",
    "ESCALA_ROM",
    "ESCALA_TOBILLO",
    "FILAS_REJILLA",
    "GRADOS_IMPINGEMENT",
    "GRADOS_ROM",
    "GRUPOS_REJILLA",
    "HIP_TEST",
    "LADOS_REJILLA",
    "ORIGEN",
    "ORIGEN_CORTO",
    "UMBRAL_ROM",
    "bandaDeGrado",
    "deficitsHip",
    "esEscalaDeGrados",
    "esHallazgo",
    "esVariableHip",
    "escalaDe",
    "etiquetaGradoConOrigen",
    "etiquetaValor",
    "gradosDeEscala",
    "origenCorto",
    "origenDeficit",
    "posturaDe",
    "ultimaValoracion",
    "validarValorEscala",
    "valoracionPrevia",
    "valoracionesDe"
  ],
  "isohold.js": [
    "ISO_OPS",
    "LOAD_BW_OPS",
    "RM_EST_FACTOR_DEFAULT",
    "RM_EST_TESTS",
    "RM_MISMA_CARGA",
    "addManualLoad",
    "esPorcentajeBW",
    "esTestDeCarga",
    "isIsoDerived",
    "isoHoldValues",
    "mvicKg",
    "normIsoName",
    "pairContext",
    "pairFactor",
    "pairNameOf",
    "rmEstimate"
  ],
  "fuerzavelocidad.js": [
    "EJERCICIOS_REF",
    "EJERCICIO_REF_DEFAULT",
    "FDM_VELOCITY_DEFAULT",
    "FV_ALIASES",
    "FV_CLASSES",
    "FV_INVALID",
    "FV_METRICS",
    "FV_MIN_POINTS",
    "FV_REFERENCE_DEFAULT",
    "G",
    "MVT_DEFAULT",
    "PCT_CARGA_PESADA_MIN",
    "addFvProfile",
    "asignarFvProfile",
    "avisosFv",
    "classText",
    "cleanPoints",
    "compareWithLaLiga",
    "deleteFvProfile",
    "ejercicioRef",
    "fitLoadVelocity",
    "fvTestId",
    "parseFvGrid",
    "pctDeVelocidad",
    "referenceFrom",
    "rm1PorEcuacion",
    "toNum",
    "updateFvProfile"
  ],
  "posiciones.js": [
    "ROLES",
    "addSecondaryPosition",
    "clearMainPosition",
    "collapsePositions",
    "createPosition",
    "deleteHistoryRecord",
    "deletePosition",
    "listPositions",
    "movePosition",
    "playerHistory",
    "positionOnDate",
    "positionUsage",
    "renamePosition",
    "setMainPosition",
    "setPositionActive"
  ],
  "antropometria.js": [
    "METRICS",
    "addAnthropometry",
    "clearReferenceWeight",
    "deleteAnthropometry",
    "nearestAnthropometry",
    "playerAnthropometry",
    "setReferenceWeight",
    "updateAnthropometry",
    "validateAnthropometry"
  ]
};

const exportacionesDe = (f) => {
  const s = fs.readFileSync(new URL(`./${f}`, import.meta.url), 'utf8');
  const n = new Set([...s.matchAll(/export\s+(?:async\s+)?(?:function\*?|const|let|class)\s+([A-Za-z_$][\w$]*)/g)].map((m) => m[1]));
  for (const m of s.matchAll(/export\s*\{([^}]*)\}/g)) for (const x of m[1].split(',')) { const t = x.trim(); if (t && !t.includes(' as ')) n.add(t); }
  return n;
};
const perdidas = [];
for (const [f, esperadas] of Object.entries(REGISTRO)) {
  if (!fs.existsSync(new URL(`./${f}`, import.meta.url))) { perdidas.push(`${f}: el módulo ha DESAPARECIDO`); continue; }
  const hay = exportacionesDe(f);
  const faltan = esperadas.filter((n) => !hay.has(n));
  if (faltan.length) perdidas.push(`${f}: ya no exporta ${faltan.join(', ')}`);
}
check(`los ${Object.keys(REGISTRO).length} módulos del núcleo conservan sus ${Object.values(REGISTRO).reduce((a, b) => a + b.length, 0)} exportaciones`, perdidas.length === 0, perdidas.join(' ; '));

// ---------- 2) El catálogo no cambia sin subir la versión de siembra
const VERSION_DE_ESA_HUELLA = 24;   // la versión con la que se tomó la huella de abajo
const seed = fs.readFileSync(new URL('./catalogo-inicial.js', import.meta.url), 'utf8');
const version = Number(seed.match(/CATALOG_SEED_VERSION = (\d+)/)?.[1] ?? 0);
check('CATALOG_SEED_VERSION está declarada y es un número', Number.isInteger(version) && version > 0, String(version));
check(`la versión de siembra es al menos ${VERSION_DE_ESA_HUELLA} (nunca baja)`, version >= 24, `declarada ${version}`);
// La huella resume los nombres, unidades y tipos de valor de todos los tests y variables sembrados.
const cuerpo = seed.replace(/\/\/.*$/gm, '');
const piezas = [...cuerpo.matchAll(/v\('([^']+)',\s*'([^']*)'(?:,\s*'(\w+)')?\)|asym\('([^']+)'\)|\['([^']+)',\s*'([^']*)'\]/g)].map((m) => m.slice(1).join('|')).join(';');
const { createHash } = await import('node:crypto');
const huella = createHash('sha256').update(piezas).digest('hex').slice(0, 16);
const HUELLA_ESPERADA = 'aec7f6c6aee0cf5c';
check('si el catálogo cambia, hay que subir CATALOG_SEED_VERSION y actualizar esta huella',
  huella === HUELLA_ESPERADA || version > VERSION_DE_ESA_HUELLA,
  huella === HUELLA_ESPERADA ? '' : `el catálogo ha cambiado (huella ${huella}, antes ${HUELLA_ESPERADA}) y CATALOG_SEED_VERSION sigue en ${version}: súbela a ${VERSION_DE_ESA_HUELLA + 1} y pon la huella nueva en esta prueba, o las bases que ya existen no recibirán el cambio`);

// ---------- 3) Una pantalla que falla no deja la aplicación en blanco
const { JSDOM } = await import('jsdom');
const dom = new JSDOM('<!doctype html><html><body><div id="raiz"></div></body></html>', { url: 'https://ejemplo.test/' });
globalThis.window = dom.window; globalThis.document = dom.window.document;
const { html: h, render } = await import('./libs.js');
const { RedDeSeguridad } = await import('./componentes.js');
const Rompe = () => { throw new Error('fallo de prueba en el dibujo'); };
const Bien = () => h`<p class="ok-contenido">contenido normal</p>`;

render(h`<${RedDeSeguridad}><${Bien} /><//>`, dom.window.document.getElementById('raiz'));
check('sin fallo, la red de seguridad no estorba: se ve el contenido', /contenido normal/.test(dom.window.document.body.textContent) && !/no se ha podido dibujar/i.test(dom.window.document.body.textContent));

const raiz2 = dom.window.document.createElement('div'); dom.window.document.body.appendChild(raiz2);
render(h`<${RedDeSeguridad}><${Rompe} /><//>`, raiz2);
// Preact atrapa el fallo y encola el redibujado de la red de seguridad; ese redibujado NO es inmediato, así que hay que dejar pasar un ciclo.
await new Promise((ok) => setTimeout(ok, 30));
const texto = raiz2.textContent;
check('con fallo, NO se queda en blanco: hay contenido en pantalla', raiz2.querySelectorAll('*').length > 3, `${raiz2.querySelectorAll('*').length} nodos`);
check('lo primero que se lee es que los datos no se han tocado', /datos no se han tocado/i.test(texto), texto.slice(0, 120));
check('dice que el fallo es de dibujo, no de los datos guardados', /no se ha podido dibujar/i.test(texto));
check('ofrece reintentar y llegar a las copias de seguridad', /Volver a intentarlo/i.test(texto) && /copias de seguridad/i.test(texto));
check('guarda el detalle técnico para poder reportarlo', /fallo de prueba en el dibujo/.test(texto) && !!raiz2.querySelector('details'));
check('el detalle va PLEGADO, para no asustar con una traza', !raiz2.querySelector('details')?.hasAttribute('open'));
check('la red de seguridad lleva role=alert, para que un lector de pantalla lo anuncie', raiz2.querySelector('[role=alert]') !== null);

console.log(failed ? `\n${failed} prueba(s) fallan` : '\nTodo correcto');
process.exit(failed ? 1 : 0);

