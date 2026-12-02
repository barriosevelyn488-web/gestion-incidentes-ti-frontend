
// [Evelyn · Tickets · Estados del ticket tal como los ve cada vista (diseño PULSO)]
// Backend: Abierto, En revisión, Demorado, Resuelto (+ En proceso y Cerrado de la semilla histórica).
export class Estados {
  /** Columnas del tablero del admin, en orden. */
  static COLUMNAS_TABLERO = [
    { nombre: 'En revisión', color: '#38bdf8' },
    { nombre: 'Demorado', color: '#f97316' },
    { nombre: 'Resuelto', color: '#84cc16' },
  ];

  /** Estados que ve el usuario en "Mis tickets". */
  static ESTADOS_USUARIO = [
    { nombre: 'Sin enviar', color: '#94a3b8' },
    ...Estados.COLUMNAS_TABLERO,
  ];

  // La semilla histórica trae "En proceso" y "Cerrado"; en las vistas del diseño se leen como estos.
  static EQUIVALENTE = { 'En proceso': 'En revisión', Cerrado: 'Resuelto' };

  /** Un ticket Abierto que no se ha enviado a soporte se muestra como "Sin enviar". */
  static visible(ticket) {
    if (ticket.estado === 'Abierto' && !ticket.enviado_soporte) return 'Sin enviar';
    return Estados.EQUIVALENTE[ticket.estado] ?? ticket.estado;
  }

  /** Clase CSS de la píldora: "En revisión" → estado-pill--en-revision. */
  static clase(nombre) {
    const slug = nombre
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .toLowerCase()
      .replace(/\s+/g, '-');
    return `estado-pill estado-pill--${slug}`;
  }
}
