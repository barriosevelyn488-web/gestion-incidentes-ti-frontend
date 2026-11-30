// [Allison · T32 · Pinta Respondida / Sin resultados / Error]
import { similitud } from '../utils/formato.js';

function elemento(etiqueta, texto) {
  const el = document.createElement(etiqueta);
  if (texto !== undefined) el.textContent = texto;
  return el;
}

function pintarRespondida(caja, consulta) {
  caja.append(elemento('h3', 'Solución sugerida'), elemento('p', consulta.respuesta.solucion_sugerida));

  if (consulta.respuesta.pasos?.length) {
    const lista = elemento('ol');
    for (const paso of consulta.respuesta.pasos) lista.appendChild(elemento('li', paso));
    caja.append(elemento('h3', 'Pasos recomendados'), lista);
  }

  const fuentes = elemento('ul');
  fuentes.className = 'fuentes';
  for (const f of consulta.fuentes) {
    const li = elemento('li');
    li.className = 'fuente';
    const pct = elemento('span', similitud(f.similitud));
    pct.className = 'fuente__similitud';
    li.append(elemento('span', `Artículo #${f.articulo_id} · ${f.titulo}`), pct);
    fuentes.appendChild(li);
  }
  caja.append(elemento('h3', 'Fuentes consultadas'), fuentes);
}

// Crea la caja de una respuesta según su estado
export function crearRespuesta(consulta, alReintentar) {
  const caja = elemento('div');
  const clase = consulta.estado.toLowerCase().replace(' ', '-');
  caja.className = `resultado resultado--${clase}`;

  if (consulta.estado === 'Respondida') {
    pintarRespondida(caja, consulta);
  } else if (consulta.estado === 'Sin resultados') {
    caja.append(elemento('h3', 'Sin información suficiente'),
      elemento('p', consulta.mensaje || 'No se encontraron artículos verificados con relevancia suficiente.'));
  } else {
    caja.append(elemento('h3', 'Servicio no disponible'),
      elemento('p', consulta.mensaje || 'El servicio de asistencia no respondió en esta consulta.'));
    if (alReintentar) {
      const boton = elemento('button', 'Reintentar');
      boton.type = 'button';
      boton.className = 'btn';
      boton.addEventListener('click', alReintentar);
      caja.appendChild(boton);
    }
  }
  return caja;
}
