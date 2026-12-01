// [Allison · T20 · Filas de la tabla de incidentes]
import { badge } from './badges.js';
import { fechaHora } from '../utils/formato.js';

const ESTADOS = ['Abierto', 'En proceso', 'Resuelto', 'Cerrado'];

function selectorEstado(inc, alCambiar) {
  const select = document.createElement('select');
  select.setAttribute('aria-label', `Cambiar estado del incidente #${inc.id}`);
  for (const estado of ESTADOS) {
    const option = document.createElement('option');
    option.value = estado;
    option.textContent = estado;
    option.selected = estado === inc.estado;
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
      celda(badge(inc.estado)),
      celda(fechaHora(inc.fecha_creacion)),
      celda(inc.usuario?.nombre),
    );
    // Sin función para cambiar estado (rol USUARIO) no se muestra la columna
    if (alCambiarEstado) tr.appendChild(celda(selectorEstado(inc, alCambiarEstado)));
    tbody.appendChild(tr);
  }
}
