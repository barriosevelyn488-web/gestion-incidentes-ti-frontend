// [Evelyn · Tickets · Estados del ticket tal como los ve cada vista (diseño PULSO)]
// Backend: Abierto, En revisión, Demorado, Resuelto (+ En proceso y Cerrado de la semilla histórica).

/** Columnas del tablero del admin, en orden. */
export const COLUMNAS_TABLERO = [
  { nombre: 'En revisión', color: '#38bdf8' },
  { nombre: 'Demorado', color: '#f97316' },
  { nombre: 'Resuelto', color: '#84cc16' },
];

/** Estados que ve el usuario en "Mis tickets". */
export const ESTADOS_USUARIO = [
  { nombre: 'Sin enviar', color: '#94a3b8' },
  ...COLUMNAS_TABLERO,
];

// La semilla histórica trae "En proceso" y "Cerrado"; en las vistas del diseño se leen como estos.
const EQUIVALENTE = { 'En proceso': 'En revisión', Cerrado: 'Resuelto' };

/** Un ticket Abierto que no se ha enviado a soporte se muestra como "Sin enviar". */
export function estadoVisible(ticket) {
  if (ticket.estado === 'Abierto' && !ticket.enviado_soporte) return 'Sin enviar';
  return EQUIVALENTE[ticket.estado] ?? ticket.estado;
}

/** Clase CSS de la píldora: "En revisión" → estado-pill--en-revision. */
export function claseEstado(nombre) {
  const slug = nombre
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, '-');
  return `estado-pill estado-pill--${slug}`;
}
