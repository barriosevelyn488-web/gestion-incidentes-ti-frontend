
// [Allison · Diseño PULSO · Radar de incidentes en SVG]
// Cada rebanada es una categoría y cada anillo una prioridad: más cerca del centro = más urgente.
// Dibuja el radar grande y el mini radar del registro
export class Radar {
  static SVG = 'http://www.w3.org/2000/svg';
  static CENTRO = 300;
  static RADIO = 270;

  static PRIORIDADES = ['Crítica', 'Alta', 'Media', 'Baja'];
  static ANILLO = { Crítica: 0.25, Alta: 0.46, Media: 0.67, Baja: 0.87 };
  static COLOR_PRIORIDAD = { Crítica: '#e11d48', Alta: '#f59e0b', Media: '#a855f7', Baja: '#a5b4fc' };

  static figura(etiqueta, atributos = {}) {
    const el = document.createElementNS(Radar.SVG, etiqueta);
    for (const [clave, valor] of Object.entries(atributos)) el.setAttribute(clave, valor);
    return el;
  }

  // Ángulo donde empieza la rebanada de cada categoría (la primera arriba)
  static inicioRebanada(indice, total) {
    return (indice / total) * 2 * Math.PI - Math.PI / 2;
  }

  static nombreCorto(nombre) {
    return nombre.replace(' informáticos', '');
  }

  // Siempre cae en el mismo lugar: el id decide dónde dentro de la rebanada y del anillo
  static posicion(categorias, incidente) {
    const indice = Math.max(0, categorias.findIndex((c) => c.nombre === incidente.categoria?.nombre));
    const ancho = (2 * Math.PI) / categorias.length;
    const angulo = Radar.inicioRebanada(indice, categorias.length) + ancho * (0.15 + ((incidente.id * 37) % 70) / 100);
    const radio = (Radar.ANILLO[incidente.prioridad] ?? 0.87) + (((incidente.id * 13) % 9) - 4) / 70;
    return { x: Radar.CENTRO + Radar.RADIO * radio * Math.cos(angulo), y: Radar.CENTRO + Radar.RADIO * radio * Math.sin(angulo) };
  }

  static dibujarFondo(svg, categorias, categoriaActiva) {
    const degradado = Radar.figura('linearGradient', { id: 'barrido-color', x1: '0', x2: '1' });
    degradado.append(
      Radar.figura('stop', { offset: '0', 'stop-color': '#ec4899', 'stop-opacity': '0.25' }),
      Radar.figura('stop', { offset: '1', 'stop-color': '#ec4899', 'stop-opacity': '0' }),
    );
    const defs = Radar.figura('defs');
    defs.appendChild(degradado);
    svg.appendChild(defs);

    for (const prioridad of Radar.PRIORIDADES) {
      svg.appendChild(Radar.figura('circle', { cx: Radar.CENTRO, cy: Radar.CENTRO, r: Radar.RADIO * (Radar.ANILLO[prioridad] + 0.105), class: 'radar__anillo' }));
    }
    svg.appendChild(Radar.figura('circle', { cx: Radar.CENTRO, cy: Radar.CENTRO, r: Radar.RADIO * 0.33, class: 'radar__centro' }));

    categorias.forEach((categoria, i) => {
      const angulo = Radar.inicioRebanada(i, categorias.length);
      svg.appendChild(Radar.figura('line', {
        x1: Radar.CENTRO, y1: Radar.CENTRO, x2: Radar.CENTRO + Radar.RADIO * Math.cos(angulo), y2: Radar.CENTRO + Radar.RADIO * Math.sin(angulo), class: 'radar__linea',
      }));
      const medio = angulo + Math.PI / categorias.length;
      const texto = Radar.figura('text', {
        x: Radar.CENTRO + (Radar.RADIO + 6) * Math.cos(medio),
        y: Radar.CENTRO + (Radar.RADIO + 6) * Math.sin(medio),
        'text-anchor': Math.cos(medio) > 0.3 ? 'start' : Math.cos(medio) < -0.3 ? 'end' : 'middle',
        'dominant-baseline': 'middle',
        class: `radar__etiqueta${categoria.nombre === categoriaActiva ? ' radar__etiqueta--activa' : ''}`,
      });
      texto.textContent = Radar.nombreCorto(categoria.nombre);
      svg.appendChild(texto);
    });

    // La línea que gira como un radar de verdad
    const barrido = Radar.figura('g', { class: 'radar__barrido' });
    const fin = { x: Radar.CENTRO + Radar.RADIO * Math.cos(-Math.PI / 2 + 0.75), y: Radar.CENTRO + Radar.RADIO * Math.sin(-Math.PI / 2 + 0.75) };
    barrido.append(
      Radar.figura('path', { d: `M${Radar.CENTRO} ${Radar.CENTRO} L${Radar.CENTRO} ${Radar.CENTRO - Radar.RADIO} A${Radar.RADIO} ${Radar.RADIO} 0 0 1 ${fin.x} ${fin.y} Z`, fill: 'url(#barrido-color)' }),
      Radar.figura('line', { x1: Radar.CENTRO, y1: Radar.CENTRO, x2: Radar.CENTRO, y2: Radar.CENTRO - Radar.RADIO, class: 'radar__aguja' }),
    );
    svg.appendChild(barrido);
  }

  // incidentes: los que se ven; seleccionado: id elegido; alElegir(incidente) al tocar un punto
  static dibujar(svg, { categorias, incidentes, seleccionado, categoriaActiva, alElegir }) {
    svg.replaceChildren();
    svg.setAttribute('viewBox', '-70 -30 740 660');
    Radar.dibujarFondo(svg, categorias, categoriaActiva);

    for (const incidente of incidentes) {
      const { x, y } = Radar.posicion(categorias, incidente);
      const elegido = incidente.id === seleccionado;
      const punto = Radar.figura('circle', {
        cx: x, cy: y, r: elegido ? 15 : 10, fill: Radar.COLOR_PRIORIDAD[incidente.prioridad],
        class: `radar__punto${elegido ? ' radar__punto--elegido' : ''}`, tabindex: '0', role: 'button',
        'aria-label': `INC-${incidente.id}: ${incidente.titulo}, prioridad ${incidente.prioridad}`,
      });
      const ayuda = Radar.figura('title');
      ayuda.textContent = `INC-${incidente.id} · ${incidente.titulo}`;
      punto.appendChild(ayuda);
      punto.addEventListener('click', () => alElegir(incidente));
      punto.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          alElegir(incidente);
        }
      });
      svg.appendChild(punto);
    }
  }

  // Radar pequeño del registro: muestra dónde caería el incidente nuevo
  static dibujarMini(svg, categorias, categoriaNombre, prioridad) {
    svg.replaceChildren();
    svg.setAttribute('viewBox', '0 0 600 600');
    for (const p of Radar.PRIORIDADES) {
      svg.appendChild(Radar.figura('circle', { cx: Radar.CENTRO, cy: Radar.CENTRO, r: Radar.RADIO * (Radar.ANILLO[p] + 0.105), class: 'radar__anillo' }));
    }
    categorias.forEach((_, i) => {
      const angulo = Radar.inicioRebanada(i, categorias.length);
      svg.appendChild(Radar.figura('line', { x1: Radar.CENTRO, y1: Radar.CENTRO, x2: Radar.CENTRO + Radar.RADIO * Math.cos(angulo), y2: Radar.CENTRO + Radar.RADIO * Math.sin(angulo), class: 'radar__linea' }));
    });
    if (!categoriaNombre || !prioridad) return;
    const { x, y } = Radar.posicion(categorias, { id: 7, categoria: { nombre: categoriaNombre }, prioridad });
    svg.appendChild(Radar.figura('circle', { cx: x, cy: y, r: 34, fill: Radar.COLOR_PRIORIDAD[prioridad], opacity: '0.25', class: 'radar__eco' }));
    svg.appendChild(Radar.figura('circle', { cx: x, cy: y, r: 20, fill: Radar.COLOR_PRIORIDAD[prioridad], stroke: '#fff', 'stroke-width': '6' }));
  }
}
