// [Allison · T20 · Filas de la tabla de incidentes]
import { badge } from './badges.js';
import { fechaHora } from '../utils/formato.js';
import { COLUMNAS_TABLERO, estadoVisible } from '../utils/estados.js';

// [Evelyn · Tickets] Mismas columnas y reglas que el tablero kanban (backend: utils/transiciones.js)
const DESTINOS = COLUMNAS_TABLERO.map((c) => c.nombre);

function selectorEstado(inc, alCambiar) {
  const select = document.createElement('select');
  select.setAttribute('aria-label', `Cambiar estado del incidente #${inc.id}`);
  const actual = document.createElement('option');
  actual.value = '';
  actual.textContent = `${estadoVisible(inc)} (actual)`;
  actual.selected = true;
  actual.disabled = true;
  select.appendChild(actual);
  for (const estado of DESTINOS.filter((d) => d !== inc.estado)) {
    const option = document.createElement('option');
    option.value = estado;
    option.textContent = `→ ${estado}`;
    select.appendChild(option);
  }
  select.addEventListener('change', () => alCambiar(inc.id, select.value, select));
  return select;
}

// Crea una celda con texto o con un elemento (badge, enlace)
function celda(contenido) {
  const td = document.createElement('td');
  if (contenido instanceof Node) td.appendChild(contenido);
  else td.textContent = contenido ?? '—';
  return td;
}

export function pintarTablaIncidentes(tbody, incidentes, alCambiarEstado) {
  tbody.replaceChildren();
  for (const inc of incidentes) {
    const enlace = document.createElement('a');
    enlace.href = `incidente.html?id=${inc.id}`;
    enlace.textContent = inc.titulo;

    const tr = document.createElement('tr');
    tr.append(
      celda(`#${inc.id}`),
      celda(enlace),
      celda(inc.categoria?.nombre),
      celda(badge(inc.prioridad)),
      celda(badge(estadoVisible(inc))),
      celda(fechaHora(inc.fecha_creacion)),
      celda(inc.usuario?.nombre),
    );
    // Sin función para cambiar estado (rol USUARIO) no se muestra la columna
    if (alCambiarEstado) tr.appendChild(celda(selectorEstado(inc, alCambiarEstado)));
    tbody.appendChild(tr);
  }
}
