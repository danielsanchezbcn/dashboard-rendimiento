// fechas.js — fechas de calendario (AAAA-MM-DD) sin zona horaria. Lógica pura.

export const isIsoDay = (s) => {
  if (typeof s !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(s + 'T00:00:00Z');
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
};

export const addDays = (iso, n) => {
  const d = new Date(iso + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
};

export const daysBetween = (a, b) => Math.round((Date.parse(b + 'T00:00:00Z') - Date.parse(a + 'T00:00:00Z')) / 86400000);

export const todayIso = (now = new Date()) => {
  const p = (n) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
};

export const fmtDay = (iso) => (iso ? iso.split('-').reverse().join('/') : '—');

// Una MARCA DE TIEMPO (milisegundos) escrita como las fechas del dashboard: dd/mm/aaaa con ceros delante. 23/12/2026: el historial de versiones
// del catálogo era el único sitio que formateaba una fecha por su cuenta (`toLocaleDateString('es-ES')`), y esa no rellena con ceros: «3/1/2026»
// junto a los «03/01/2026» del resto.
export const fmtStamp = (ms) => {
  if (!Number.isFinite(Number(ms))) return '—';
  const d = new Date(Number(ms));
  return fmtDay(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`);
};
