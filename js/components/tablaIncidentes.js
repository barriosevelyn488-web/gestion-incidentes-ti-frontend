// [Allison · T20 · Filas de la tabla de incidentes]
import { Badge } from './badges.js';
import { Formato } from '../utils/formato.js';
import { Estados } from '../utils/estados.js';

// Filas de la tabla de incidentes
export class TablaIncidentes {
  // [Evelyn · Tickets] Mismas columnas y reglas que el tablero kanban (backend: utils/transiciones.js)
  static DESTINOS = Estados.COLUMNAS_TABLERO.map((c) => c.nombre);

  static selectorEstado(inc, alCambiar) {
    const select = document.createElement('select');
    select.setAttribute('aria-label', `Cambiar estado del incidente #${inc.id}`);
    const actual = document.createElement('option');
    actual.value = '';
    actual.textContent = `${Estados.visible(inc)} (actual)`;
    actual.selected = true;
    actual.disabled = true;
    select.appendChild(actual);
    for (const estado of TablaIncidentes.DESTINOS.filter((d) => d !== inc.estado)) {
      const option = document.createElement('option');
      option.value = estado;
      option.textContent = `→ ${estado}`;
      select.appendChild(option);
    }
    select.addEventListener('change', () => alCambiar(inc.id, select.value, select));
    return select;
  }

  // Crea una TablaIncidentes.celda con texto o con un elemento (badge, enlace)
  static celda(contenido) {
    const td = document.createElement('td');
    if (contenido instanceof Node) td.appendChild(contenido);
    else td.textContent = contenido ?? '—';
    return td;
  }

  static pintar(tbody, incidentes, alCambiarEstado) {
    tbody.replaceChildren();
    for (const inc of incidentes) {
      const enlace = document.createElement('a');
      enlace.href = `incidente.html?id=${inc.id}`;
      enlace.textContent = inc.titulo;

      const tr = document.createElement('tr');
      tr.append(
        TablaIncidentes.celda(`#${inc.id}`),
        TablaIncidentes.celda(enlace),
        TablaIncidentes.celda(inc.categoria?.nombre),
        TablaIncidentes.celda(Badge.crear(inc.prioridad)),
        TablaIncidentes.celda(Badge.crear(Estados.visible(inc))),
        TablaIncidentes.celda(Formato.fechaHora(inc.fecha_creacion)),
        TablaIncidentes.celda(inc.usuario?.nombre),
      );
      // Sin función para cambiar estado (rol USUARIO) no se muestra la columna
      if (alCambiarEstado) tr.appendChild(TablaIncidentes.celda(TablaIncidentes.selectorEstado(inc, alCambiarEstado)));
      tbody.appendChild(tr);
    }
  }
}
