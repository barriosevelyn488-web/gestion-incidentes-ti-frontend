// [Allison · T32 · Lista de consultas anteriores]
import { Badge } from './badges.js';
import { Formato } from '../utils/formato.js';
import { PanelAsistente } from './panelAsistente.js';

// Lista de consultas anteriores al asistente
export class HistorialConsultas {
  // crearCalificacion: función opcional que devuelve las estrellas de una consulta
  static pintar(contenedor, consultas, crearCalificacion) {
    contenedor.replaceChildren();
    for (const c of consultas) {
      const item = document.createElement('article');
      item.className = 'consulta';

      const cabecera = document.createElement('div');
      cabecera.className = 'consulta__cabecera';
      const fecha = document.createElement('span');
      fecha.textContent = `Consulta #${c.consulta_id} · ${Formato.fechaHora(c.fecha_consulta)}`;
      cabecera.append(fecha, Badge.crear(c.estado));

      const pregunta = document.createElement('p');
      pregunta.className = 'consulta__pregunta';
      pregunta.textContent = c.pregunta ? `Pregunta: ${c.pregunta}` : 'Sin pregunta adicional';

      item.append(cabecera, pregunta, PanelAsistente.crearRespuesta(c));
      if (c.respuesta && crearCalificacion) item.appendChild(crearCalificacion(c));
      contenedor.appendChild(item);
    }
  }
}
