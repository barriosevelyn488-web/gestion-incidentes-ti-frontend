// [Allison · T33 · Barra de filtros del dashboard]
import { Ui } from '../ui.js';

// Barra de filtros del dashboard
export class FiltrosAnalitica {
  static PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];

  // Llena los selects y avisa con alCambiar(filtros) cada vez que se aplican o limpian
  static preparar(form, categorias, alCambiar) {
    Ui.llenarSelect(form.elements.categoria_id, categorias.map((c) => ({ valor: c.id, texto: c.nombre })));
    Ui.llenarSelect(form.elements.prioridad, FiltrosAnalitica.PRIORIDADES.map((p) => ({ valor: p, texto: p })));

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const filtros = Object.fromEntries(new FormData(form));
      if (filtros.fecha_inicio && filtros.fecha_fin && filtros.fecha_inicio > filtros.fecha_fin) {
        Ui.toast('La fecha "Desde" no puede ser mayor que "Hasta".', 'error');
        return;
      }
      alCambiar(filtros);
    });

    form.addEventListener('reset', () => setTimeout(() => alCambiar({})));
  }
}
