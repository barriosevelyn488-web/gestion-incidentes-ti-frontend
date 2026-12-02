
// [Allison · T32 · Calificación 1-5 con comentario]
// alGuardar(respuestaId, puntuacion, comentario) debe devolver true si se guardó
// Calificación de 1 a 5 estrellas de una respuesta
export class Estrellas {
  static crearCalificacion(consulta, alGuardar) {
    const caja = document.createElement('div');
    caja.className = 'calificacion';

    // Si ya tiene calificación, solo se muestra
    if (consulta.calificacion) {
      const { puntuacion, comentario } = consulta.calificacion;
      const p = document.createElement('p');
      p.textContent = `Calificación: ${'★'.repeat(puntuacion)}${'☆'.repeat(5 - puntuacion)} (${puntuacion}/5)`;
      caja.appendChild(p);
      if (comentario) {
        const c = document.createElement('p');
        c.className = 'calificacion__comentario';
        c.textContent = `"${comentario}"`;
        caja.appendChild(c);
      }
      return caja;
    }

    const form = document.createElement('form');
    form.className = 'calificacion__form';

    const grupo = document.createElement('fieldset');
    grupo.className = 'estrellas';
    const leyenda = document.createElement('legend');
    leyenda.textContent = '¿Qué tan útil fue esta respuesta?';
    const fila = document.createElement('div');
    fila.className = 'estrellas__grupo';

    // De 5 a 1 porque el CSS las pinta al revés
    for (let n = 5; n >= 1; n--) {
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = 'puntuacion';
      input.value = n;
      input.id = `estrella-${consulta.respuesta.id}-${n}`;
      const label = document.createElement('label');
      label.htmlFor = input.id;
      label.textContent = '★';
      label.title = `${n} de 5`;
      label.setAttribute('aria-label', `${n} de 5`);
      fila.append(input, label);
    }
    grupo.append(leyenda, fila);

    const comentario = document.createElement('textarea');
    comentario.name = 'comentario';
    comentario.maxLength = 500;
    comentario.placeholder = 'Comentario (opcional)';
    comentario.setAttribute('aria-label', 'Comentario de la calificación');

    const error = document.createElement('span');
    error.className = 'campo__error';

    const boton = document.createElement('button');
    boton.type = 'submit';
    boton.className = 'btn';
    boton.textContent = 'Calificar';

    fila.addEventListener('change', () => { error.textContent = ''; });
    form.append(grupo, comentario, error, boton);
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const puntuacion = Number(form.elements.puntuacion.value);
      if (!puntuacion) {
        error.textContent = 'Elige de 1 a 5 estrellas.';
        return;
      }
      error.textContent = '';
      boton.disabled = true;
      const guardado = await alGuardar(consulta.respuesta.id, puntuacion, comentario.value.trim());
      if (!guardado) boton.disabled = false;
    });

    caja.appendChild(form);
    return caja;
  }
}
