
// [Allison · T20 · Validación de formularios en el navegador]
// Mismas reglas que el backend (CONTRATOS_API.md)
export class Validaciones {
  static incidente(datos) {
    const errores = {};
    const titulo = (datos.titulo || '').trim();
    const descripcion = (datos.descripcion || '').trim();

    if (titulo.length < 5 || titulo.length > 180) errores.titulo = 'El título debe tener entre 5 y 180 caracteres.';
    if (!descripcion) errores.descripcion = 'La descripción es obligatoria.';
    else if (descripcion.length > 5000) errores.descripcion = 'Máximo 5000 caracteres.';
    if (!datos.categoria_id) errores.categoria_id = 'Elige una categoría.';
    if (!datos.prioridad) errores.prioridad = 'Elige una prioridad.';
    if (!datos.usuario_id) errores.usuario_id = 'Elige un responsable.';

    return errores;
  }

  static articulo(datos) {
    const errores = {};
    const titulo = (datos.titulo || '').trim();

    if (titulo.length < 5 || titulo.length > 200) errores.titulo = 'El título debe tener entre 5 y 200 caracteres.';
    for (const campo of ['problema', 'sintomas', 'causa', 'solucion']) {
      if (!(datos[campo] || '').trim()) errores[campo] = 'Este campo es obligatorio.';
    }

    return errores;
  }

  // Pone cada mensaje debajo de su campo
  static mostrarErrores(form, errores) {
    for (const span of form.querySelectorAll('.campo__error')) span.textContent = '';
    for (const control of form.querySelectorAll('[aria-invalid]')) control.removeAttribute('aria-invalid');
    for (const [campo, mensaje] of Object.entries(errores)) {
      const span = form.querySelector(`[data-error="${campo}"]`);
      if (!span) continue;
      span.textContent = mensaje;
      // El mensaje se anuncia y el campo queda enlazado a él para los lectores de pantalla.
      span.setAttribute('role', 'alert');
      if (!span.id) span.id = `error-${campo}`;
      const control = form.elements.namedItem(campo);
      if (control?.setAttribute) {
        control.setAttribute('aria-invalid', 'true');
        control.setAttribute('aria-describedby', span.id);
      }
    }
  }

  // El backend manda details: [{ field, message }] -> { titulo: '...' }
  static erroresDelBackend(details = []) {
    return Object.fromEntries(details.map((d) => [d.field, d.message]));
  }
}
