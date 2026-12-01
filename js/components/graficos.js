// [Allison · T33 · Crear/actualizar gráficos Chart.js]
export const COLORES = ['#ec4899', '#a855f7', '#f59e0b', '#14b8a6', '#6366f1', '#f472b6', '#c084fc'];
export const COLOR_PRIORIDAD = { Baja: '#c4b5fd', Media: '#a855f7', Alta: '#f59e0b', Crítica: '#e11d48' };

// Estilo general de todos los gráficos
Chart.defaults.font.family = "'Nunito', system-ui, sans-serif";
Chart.defaults.color = '#7a6680';
Chart.defaults.borderColor = '#f5e6ef';
Chart.defaults.plugins.legend.position = 'bottom';
Chart.defaults.plugins.legend.labels.usePointStyle = true;
Chart.defaults.plugins.tooltip.backgroundColor = '#3b2a3f';
Chart.defaults.plugins.tooltip.padding = 10;
Chart.defaults.plugins.tooltip.cornerRadius = 10;
Chart.defaults.elements.bar.borderRadius = 8;
Chart.defaults.elements.arc.borderColor = '#fff';
Chart.defaults.elements.arc.borderWidth = 3;

// Animación al aparecer: las barras y partes de la dona salen una por una
Chart.defaults.animation.duration = 900;
Chart.defaults.animation.easing = 'easeOutQuart';
// En la línea no hay retraso: con muchos días tardaría varios segundos
Chart.defaults.animation.delay = (ctx) => (ctx.type === 'data' && ctx.mode === 'default' && ctx.chart.config.type !== 'line'
  ? ctx.dataIndex * 90
  : 0);
Chart.defaults.datasets.doughnut.hoverOffset = 14;
Chart.defaults.elements.point.hoverRadius = 7;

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

// Manita al pasar sobre una barra o parte de la dona que se puede tocar
export function manita(evento, elementos) {
  evento.native.target.style.cursor = elementos.length ? 'pointer' : 'default';
}
