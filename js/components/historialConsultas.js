// [Allison · T32 · Lista de consultas anteriores]
import { badge } from './badges.js';
import { fechaHora } from '../utils/formato.js';
import { crearRespuesta } from './panelAsistente.js';

// crearCalificacion: función opcional que devuelve las estrellas de una consulta
export function pintarHistorial(contenedor, consultas, crearCalificacion) {
  contenedor.replaceChildren();
  for (const c of consultas) {
    const item = document.createElement('article');
    item.className = 'consulta';

    const cabecera = document.createElement('div');
    cabecera.className = 'consulta__cabecera';
    const fecha = document.createElement('span');
    fecha.textContent = `Consulta #${c.consulta_id} · ${fechaHora(c.fecha_consulta)}`;
    cabecera.append(fecha, badge(c.estado));

    const pregunta = document.createElement('p');
    pregunta.className = 'consulta__pregunta';
    pregunta.textContent = c.pregunta ? `Pregunta: ${c.pregunta}` : 'Sin pregunta adicional';

    item.append(cabecera, pregunta, crearRespuesta(c));
    if (c.respuesta && crearCalificacion) item.appendChild(crearCalificacion(c));
    contenedor.appendChild(item);
  }
}
