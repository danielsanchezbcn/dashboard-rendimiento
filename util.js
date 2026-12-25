export const fmtNum = (n) => Number(n).toLocaleString('es-ES');
// 5/12/2026 — La casa canónica del formato de números. Había 21 copias de esta función repartidas por el proyecto, con DIEZ definiciones distintas:
// unas comprobaban que el número fuera finito y otras no (esas podían escribir «NaN» en pantalla), y el número de decimales por defecto iba de 0 a 2
// según el fichero.
// 23/12/2026 — YA NO QUEDA NINGUNA. Las copias se sustituyeron una a una por envoltorios de esta función que conservan el nombre y los decimales de
// cada pantalla, así que lo que se ve no cambió y la implementación es una. `prueba-idioma.test.mjs` falla si alguien escribe otra.
// 5/12/2026 (auditoría) — EL PARSEO DE UN NÚMERO ESCRITO POR UNA PERSONA O LEÍDO DE UN FICHERO, en un solo sitio. Había tres copias —alta
// manual, antropometría y ángulos desde imagen— con tres comportamientos distintos, y una de ellas devolvía **0 para una celda vacía**: un dato
// inventado donde no hay dato. De las cuatro copias que encontró la auditoría solo tres eran esto; la cuarta, en catalogo.js, no parsea nada
// —comprueba que un valor YA numérico sea finito— y por eso no se fusiona, se le cambió el nombre.
//
// El contrato, que es lo que había que fijar:
//   · vacío (null, undefined o cadena en blanco) → null, que significa «no hay valor» y NO es lo mismo que cero;
//   · ya es un número → se devuelve si es finito;
//   · texto con coma decimal («72,5») → 72.5;
//   · cualquier otra cosa → NaN, para que quien llama decida si avisa o descarta. Falla ruidosamente a propósito.
//
// OJO con una ambigüedad que NO se resuelve aquí, y es deliberado: «1.234» se interpreta como 1,234 y no como mil doscientos treinta y cuatro.
// Cambiarlo sin más alteraría en silencio lo que hoy hacen tres pantallas. Para los ficheros importados, `parseNumberCell` (importacion.js) sí
// detecta el separador de miles y avisa, que es donde de verdad importa.
export const aNumero = (raw) => {
  if (raw === null || raw === undefined) return null;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : NaN;
  const t = String(raw).trim();
  if (t === '') return null;
  const n = Number(t.replace(',', '.'));
  return Number.isFinite(n) ? n : NaN;
};

// Decimales FIJOS: «1,10» y no «1,1». Lo necesitan los ratios y el perfil carga-velocidad, donde un «1,1» al lado de un «1,14» parece otro
// número. Vive aquí, y no copiado en cada pantalla, por el mismo motivo que `nf` (23/12/2026).
export const nfFijo = (n, d = 2) => (n === null || n === undefined || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('es-ES', { minimumFractionDigits: d, maximumFractionDigits: d }));

export const nf = (n, d = 1) => (n === null || n === undefined || !Number.isFinite(Number(n)) ? '—' : Number(n).toLocaleString('es-ES', { maximumFractionDigits: d }));

// LOS DECIMALES POR DEFECTO DE CADA PANTALLA, con nombre (24/12/2026).
//
// El 23/12 se unificó la IMPLEMENTACIÓN de `nf` —había diecisiete copias— pero el trabajo se quedó a medias: cada pantalla siguió
// declarando su propio `const nf = (n, d = X) => nfBase(n, d)`, y llegó a haber VEINTISÉIS, con tres valores por defecto distintos (0, 1 y
// 2). O sea que seguía pasando exactamente lo que aquel arreglo quería evitar: leer `nf(x)` en una pantalla no decía cuántos decimales
// salían por pantalla, había que ir a buscar su declaración. Un motor único con los valores por defecto repartidos no es una unificación.
//
// Ahora el valor por defecto tiene nombre y vive aquí. Una pantalla declara CUÁL usa (`import { nf2 as nf }`) en vez de volver a derivarlo,
// y el segundo argumento se sigue pudiendo pasar donde hace falta otro número de decimales en una llamada suelta.
export const nf0 = (n, d = 0) => nf(n, d);
export const nf2 = (n, d = 2) => nf(n, d);
export const nfFijo2 = (n, d = 2) => nfFijo(n, d);
export const fmtMB = (b) => (b / 1048576).toFixed(1).replace('.', ',') + ' MB';
export const fmtDate = (iso) => (iso ? new Date(iso).toLocaleString('es-ES') : '—');
export const daysSince = (iso) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400000);

// Estado de la última copia frente al plazo definido por el usuario (si lo ha definido).
export function backupState(lastBackup, reminderDays) {
  if (!lastBackup) return { level: 'warn', text: 'Todavía no has creado ninguna copia de seguridad en este navegador.' };
  const days = daysSince(lastBackup.at);
  if (Number.isFinite(reminderDays) && days > reminderDays) {
    return { level: 'warn', text: `La última copia tiene ${days} días (el límite que definiste es ${reminderDays}).` };
  }
  return { level: 'ok', text: `Última copia: ${fmtDate(lastBackup.at)}.` };
}
