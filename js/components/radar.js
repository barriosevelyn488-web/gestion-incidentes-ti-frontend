// [Allison · Diseño PULSO · Radar de incidentes en SVG]
// Cada rebanada es una categoría y cada anillo una prioridad: más cerca del centro = más urgente.
const SVG = 'http://www.w3.org/2000/svg';
const CENTRO = 300;
const RADIO = 270;

export const PRIORIDADES = ['Crítica', 'Alta', 'Media', 'Baja'];
export const ANILLO = { Crítica: 0.25, Alta: 0.46, Media: 0.67, Baja: 0.87 };
export const COLOR_PRIORIDAD = { Crítica: '#e11d48', Alta: '#f59e0b', Media: '#a855f7', Baja: '#a5b4fc' };

function figura(etiqueta, atributos = {}) {
  const el = document.createElementNS(SVG, etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) el.setAttribute(clave, valor);
  return el;
}

// Ángulo donde empieza la rebanada de cada categoría (la primera arriba)
function inicioRebanada(indice, total) {
  return (indice / total) * 2 * Math.PI - Math.PI / 2;
}

function nombreCorto(nombre) {
  return nombre.replace(' informáticos', '');
}

// Siempre cae en el mismo lugar: el id decide dónde dentro de la rebanada y del anillo
export function posicion(categorias, incidente) {
  const indice = Math.max(0, categorias.findIndex((c) => c.nombre === incidente.categoria?.nombre));
  const ancho = (2 * Math.PI) / categorias.length;
  const angulo = inicioRebanada(indice, categorias.length) + ancho * (0.15 + ((incidente.id * 37) % 70) / 100);
  const radio = (ANILLO[incidente.prioridad] ?? 0.87) + (((incidente.id * 13) % 9) - 4) / 70;
  return { x: CENTRO + RADIO * radio * Math.cos(angulo), y: CENTRO + RADIO * radio * Math.sin(angulo) };
}

function dibujarFondo(svg, categorias, categoriaActiva) {
  const degradado = figura('linearGradient', { id: 'barrido-color', x1: '0', x2: '1' });
  degradado.append(
    figura('stop', { offset: '0', 'stop-color': '#ec4899', 'stop-opacity': '0.25' }),
    figura('stop', { offset: '1', 'stop-color': '#ec4899', 'stop-opacity': '0' }),
  );
  const defs = figura('defs');
  defs.appendChild(degradado);
  svg.appendChild(defs);

  for (const prioridad of PRIORIDADES) {
    svg.appendChild(figura('circle', { cx: CENTRO, cy: CENTRO, r: RADIO * (ANILLO[prioridad] + 0.105), class: 'radar__anillo' }));
  }
  svg.appendChild(figura('circle', { cx: CENTRO, cy: CENTRO, r: RADIO * 0.33, class: 'radar__centro' }));

  categorias.forEach((categoria, i) => {
    const angulo = inicioRebanada(i, categorias.length);
    svg.appendChild(figura('line', {
      x1: CENTRO, y1: CENTRO, x2: CENTRO + RADIO * Math.cos(angulo), y2: CENTRO + RADIO * Math.sin(angulo), class: 'radar__linea',
    }));
    const medio = angulo + Math.PI / categorias.length;
    const texto = figura('text', {
      x: CENTRO + (RADIO + 6) * Math.cos(medio),
      y: CENTRO + (RADIO + 6) * Math.sin(medio),
      'text-anchor': Math.cos(medio) > 0.3 ? 'start' : Math.cos(medio) < -0.3 ? 'end' : 'middle',
      'dominant-baseline': 'middle',
      class: `radar__etiqueta${categoria.nombre === categoriaActiva ? ' radar__etiqueta--activa' : ''}`,
    });
    texto.textContent = nombreCorto(categoria.nombre);
    svg.appendChild(texto);
  });

  // La línea que gira como un radar de verdad
  const barrido = figura('g', { class: 'radar__barrido' });
  const fin = { x: CENTRO + RADIO * Math.cos(-Math.PI / 2 + 0.75), y: CENTRO + RADIO * Math.sin(-Math.PI / 2 + 0.75) };
  barrido.append(
    figura('path', { d: `M${CENTRO} ${CENTRO} L${CENTRO} ${CENTRO - RADIO} A${RADIO} ${RADIO} 0 0 1 ${fin.x} ${fin.y} Z`, fill: 'url(#barrido-color)' }),
    figura('line', { x1: CENTRO, y1: CENTRO, x2: CENTRO, y2: CENTRO - RADIO, class: 'radar__aguja' }),
  );
  svg.appendChild(barrido);
}

// incidentes: los que se ven; seleccionado: id elegido; alElegir(incidente) al tocar un punto
export function dibujarRadar(svg, { categorias, incidentes, seleccionado, categoriaActiva, alElegir }) {
  svg.replaceChildren();
  svg.setAttribute('viewBox', '-70 -30 740 660');
  dibujarFondo(svg, categorias, categoriaActiva);

  for (const incidente of incidentes) {
    const { x, y } = posicion(categorias, incidente);
    const elegido = incidente.id === seleccionado;
    const punto = figura('circle', {
      cx: x, cy: y, r: elegido ? 15 : 10, fill: COLOR_PRIORIDAD[incidente.prioridad],
      class: `radar__punto${elegido ? ' radar__punto--elegido' : ''}`, tabindex: '0', role: 'button',
      'aria-label': `INC-${incidente.id}: ${incidente.titulo}, prioridad ${incidente.prioridad}`,
    });
    const ayuda = figura('title');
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
export function dibujarMiniRadar(svg, categorias, categoriaNombre, prioridad) {
  svg.replaceChildren();
  svg.setAttribute('viewBox', '0 0 600 600');
  for (const p of PRIORIDADES) {
    svg.appendChild(figura('circle', { cx: CENTRO, cy: CENTRO, r: RADIO * (ANILLO[p] + 0.105), class: 'radar__anillo' }));
  }
  categorias.forEach((_, i) => {
    const angulo = inicioRebanada(i, categorias.length);
    svg.appendChild(figura('line', { x1: CENTRO, y1: CENTRO, x2: CENTRO + RADIO * Math.cos(angulo), y2: CENTRO + RADIO * Math.sin(angulo), class: 'radar__linea' }));
  });
  if (!categoriaNombre || !prioridad) return;
  const { x, y } = posicion(categorias, { id: 7, categoria: { nombre: categoriaNombre }, prioridad });
  svg.appendChild(figura('circle', { cx: x, cy: y, r: 34, fill: COLOR_PRIORIDAD[prioridad], opacity: '0.25', class: 'radar__eco' }));
  svg.appendChild(figura('circle', { cx: x, cy: y, r: 20, fill: COLOR_PRIORIDAD[prioridad], stroke: '#fff', 'stroke-width': '6' }));
}
