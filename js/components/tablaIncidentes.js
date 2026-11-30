// [Allison · T20 · Filas de la tabla de incidentes]
import { badge } from './badges.js';
import { fechaHora } from '../utils/formato.js';

// Crea una celda con texto o con un elemento (badge, enlace)
function celda(contenido) {
  const td = document.createElement('td');
  if (contenido instanceof Node) td.appendChild(contenido);
  else td.textContent = contenido ?? '—';
  return td;
}

export function pintarTablaIncidentes(tbody, incidentes) {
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
    tbody.appendChild(tr);
  }
}
