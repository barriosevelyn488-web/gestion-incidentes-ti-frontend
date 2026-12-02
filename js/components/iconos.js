
// [Allison · Diseño PULSO · Íconos de línea dibujados con SVG]
// Cada ícono es una lista de figuras; se crean con createElementNS, sin innerHTML.
export class Icono {
  static SVG = 'http://www.w3.org/2000/svg';

  static FIGURAS = {
    pulso: [['path', { d: 'M3 12h4l3-7 4 14 3-7h4' }]],
    radar: [['circle', { cx: 12, cy: 12, r: 9 }], ['circle', { cx: 12, cy: 12, r: 4.5 }], ['path', { d: 'M12 12l6.5-6.5' }]],
    tablero: [['rect', { x: 3, y: 4, width: 5, height: 16, rx: 1.5 }], ['rect', { x: 9.5, y: 4, width: 5, height: 11, rx: 1.5 }], ['rect', { x: 16, y: 4, width: 5, height: 7, rx: 1.5 }]],
    lista: [['path', { d: 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01' }]],
    tickets: [['path', { d: 'M4 7a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v2a2 2 0 0 0 0 4v2a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-2a2 2 0 0 0 0-4z' }], ['path', { d: 'M13 5v14', 'stroke-dasharray': '2 2' }]],
    analisis: [['path', { d: 'M4 20V11M10 20V5M16 20v-6M2 20h20' }]],
    libro: [['path', { d: 'M5 4.5A1.5 1.5 0 0 1 6.5 3H19v15H6.5A1.5 1.5 0 0 0 5 19.5z' }], ['path', { d: 'M5 19.5A1.5 1.5 0 0 0 6.5 21H19v-3M9 7h6' }]],
    chispa: [['path', { d: 'M11 3l1.9 5.1L18 10l-5.1 1.9L11 17l-1.9-5.1L4 10l5.1-1.9z' }], ['path', { d: 'M18 15l.8 2.2L21 18l-2.2.8L18 21l-.8-2.2L15 18l2.2-.8z' }]],
    robot: [['rect', { x: 4, y: 8, width: 16, height: 11, rx: 4 }], ['path', { d: 'M12 8V4M9.5 13h.01M14.5 13h.01M9.5 16h5M2 12v3M22 12v3' }], ['circle', { cx: 12, cy: 3.5, r: 1 }]],
    mas: [['path', { d: 'M12 5v14M5 12h14' }]],
    cerrar: [['path', { d: 'M6 6l12 12M18 6 6 18' }]],
    enviar: [['path', { d: 'M4 12 20 4l-6 16-3-7z' }]],
    salir: [['path', { d: 'M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10' }]],
    flecha: [['path', { d: 'M5 12h14M13 6l6 6-6 6' }]],
    ojo: [['path', { d: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z' }], ['circle', { cx: 12, cy: 12, r: 3 }]],
    // [Evelyn · Tickets] editar, borrar e historial; usuarios para el panel del admin
    editar: [['path', { d: 'M4 20h4L19 9l-4-4L4 16z' }], ['path', { d: 'M13.5 6.5l4 4' }]],
    basura: [['path', { d: 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v6M14 11v6' }]],
    usuarios: [['circle', { cx: 9, cy: 8, r: 3.5 }], ['path', { d: 'M2.5 20a6.5 6.5 0 0 1 13 0M16 4.5a3.5 3.5 0 0 1 0 7M18 14a6 6 0 0 1 3.5 6' }]],
    historial: [['path', { d: 'M3 12a9 9 0 1 0 3-6.7L3 8' }], ['path', { d: 'M3 3v5h5M12 7v5l3 2' }]],
  };

  // Crea el ícono como <svg> con createElementNS
  static crear(nombre, clase = 'ico') {
    const svg = document.createElementNS(Icono.SVG, 'svg');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('class', clase);
    svg.setAttribute('aria-hidden', 'true');
    for (const [etiqueta, atributos] of Icono.FIGURAS[nombre] ?? []) {
      const figura = document.createElementNS(Icono.SVG, etiqueta);
      for (const [clave, valor] of Object.entries(atributos)) figura.setAttribute(clave, valor);
      svg.appendChild(figura);
    }
    return svg;
  }
}
