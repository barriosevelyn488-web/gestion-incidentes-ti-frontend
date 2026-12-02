// [Allison · T32 · Pinta Respondida / Sin resultados / Error]
import { Formato } from '../utils/formato.js';

// Caja de respuesta del asistente según su estado
export class PanelAsistente {
  static elemento(etiqueta, texto) {
    const el = document.createElement(etiqueta);
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  static pintarRespondida(caja, consulta) {
    caja.append(PanelAsistente.elemento('h3', 'Solución sugerida'), PanelAsistente.elemento('p', consulta.respuesta.solucion_sugerida));

    if (consulta.respuesta.pasos?.length) {
      const lista = PanelAsistente.elemento('ol');
      for (const paso of consulta.respuesta.pasos) lista.appendChild(PanelAsistente.elemento('li', paso));
      caja.append(PanelAsistente.elemento('h3', 'Pasos recomendados'), lista);
    }

    const fuentes = PanelAsistente.elemento('ul');
    fuentes.className = 'fuentes';
    for (const f of consulta.fuentes) {
      const li = PanelAsistente.elemento('li');
      li.className = 'fuente';
      const pct = PanelAsistente.elemento('span', Formato.similitud(f.similitud));
      pct.className = 'fuente__similitud';
      li.append(PanelAsistente.elemento('span', `Artículo #${f.articulo_id} · ${f.titulo}`), pct);
      fuentes.appendChild(li);
    }
    caja.append(PanelAsistente.elemento('h3', 'Fuentes consultadas'), fuentes);
  }

  // Crea la caja de una respuesta según su estado
  static crearRespuesta(consulta, alReintentar) {
    const caja = PanelAsistente.elemento('div');
    const clase = consulta.estado.toLowerCase().replace(' ', '-');
    caja.className = `resultado resultado--${clase}`;

    if (consulta.estado === 'Respondida') {
      PanelAsistente.pintarRespondida(caja, consulta);
    } else if (consulta.estado === 'Sin resultados') {
      caja.append(PanelAsistente.elemento('h3', 'Sin información suficiente'),
        PanelAsistente.elemento('p', consulta.mensaje || 'No se encontraron artículos verificados con relevancia suficiente.'));
    } else {
      caja.append(PanelAsistente.elemento('h3', 'Servicio no disponible'),
        PanelAsistente.elemento('p', consulta.mensaje || 'El servicio de asistencia no respondió en esta consulta.'));
      if (alReintentar) {
        const boton = PanelAsistente.elemento('button', 'Reintentar');
        boton.type = 'button';
        boton.className = 'btn';
        boton.addEventListener('click', alReintentar);
        caja.appendChild(boton);
      }
    }
    return caja;
  }
}
