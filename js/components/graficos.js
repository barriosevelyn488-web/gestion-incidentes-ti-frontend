// [Allison · T33 · Crear/actualizar gráficos Chart.js]
export const COLORES = ['#1d4ed8', '#15803d', '#b45309', '#b91c1c', '#7c3aed', '#0e7490', '#4b5563'];
export const COLOR_PRIORIDAD = { Baja: '#4b5563', Media: '#1d4ed8', Alta: '#b45309', Crítica: '#b91c1c' };

const graficos = {};

// La primera vez crea el gráfico; después solo cambia los datos y llama a update()
export function dibujarGrafico(idCanvas, tipo, etiquetas, datasets, opciones = {}) {
  const existente = graficos[idCanvas];
  if (existente) {
    existente.data.labels = etiquetas;
    existente.data.datasets = datasets;
    existente.update();
    return;
  }
  graficos[idCanvas] = new Chart(document.getElementById(idCanvas), {
    type: tipo,
    data: { labels: etiquetas, datasets },
    options: { responsive: true, maintainAspectRatio: false, ...opciones },
  });
}
