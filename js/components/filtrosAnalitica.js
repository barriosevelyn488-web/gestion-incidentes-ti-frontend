// [Allison · T33 · Barra de filtros del dashboard]
import { llenarSelect, toast } from '../ui.js';

const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];

// Llena los selects y avisa con alCambiar(filtros) cada vez que se aplican o limpian
export function prepararFiltros(form, categorias, alCambiar) {
  llenarSelect(form.elements.categoria_id, categorias.map((c) => ({ valor: c.id, texto: c.nombre })));
  llenarSelect(form.elements.prioridad, PRIORIDADES.map((p) => ({ valor: p, texto: p })));

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const filtros = Object.fromEntries(new FormData(form));
    if (filtros.fecha_inicio && filtros.fecha_fin && filtros.fecha_inicio > filtros.fecha_fin) {
      toast('La fecha "Desde" no puede ser mayor que "Hasta".', 'error');
      return;
    }
    alCambiar(filtros);
  });

  form.addEventListener('reset', () => setTimeout(() => alCambiar({})));
}
