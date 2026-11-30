// [Allison · T10 · Fechas es-GT, porcentajes, horas]
// Fecha y hora como se usan en Guatemala: 28/11/2026 08:15
export function fechaHora(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString('es-GT', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit', hour12: false,
  });
}

export function fecha(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('es-GT', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
