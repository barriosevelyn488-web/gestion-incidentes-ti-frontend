// [Allison · T10 · Fechas es-GT, porcentajes, horas]
// El backend manda "2026-11-20 17:17:00"; Safari (iPhone) no entiende el espacio, por eso va una T
function aFecha(iso) {
  return new Date(String(iso).replace(' ', 'T'));
}

// Fecha y hora como se usan en Guatemala: 28/11/2026 08:15
export function fechaHora(iso) {
  if (!iso) return '—';
  return aFecha(iso).toLocaleString('es-GT', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

export function fecha(iso) {
  if (!iso) return '—';
  return aFecha(iso).toLocaleDateString('es-GT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}

// 42.67 -> "42.67 %"
export function porcentaje(valor) {
  if (valor === null || valor === undefined) return '—';
  return `${Number(valor).toFixed(2)} %`;
}

// 18.5 -> "18.50 h"
export function horas(valor) {
  if (valor === null || valor === undefined) return '—';
  return `${Number(valor).toFixed(2)} h`;
}

// La similitud llega de 0 a 1: 0.8123 -> "81.2 %"
export function similitud(valor) {
  return `${(Number(valor) * 100).toFixed(1)} %`;
}
