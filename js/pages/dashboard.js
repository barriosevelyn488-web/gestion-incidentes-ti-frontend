// [Allison · T33 · Lógica de index.html]
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader } from '../ui.js';
import { prepararFiltros } from '../components/filtrosAnalitica.js';
import { porcentaje, horas } from '../utils/formato.js';
import { dibujarGrafico, manita, COLORES, COLOR_PRIORIDAD } from '../components/graficos.js';

navbar('dashboard');

const mensaje = document.getElementById('mensaje-dashboard');
const formFiltros = document.getElementById('form-filtros');
let filtros = {};
let datos = {};

function texto(id, valor) {
  document.getElementById(id).textContent = valor;
}

// Sube el número desde 0 hasta el valor final en menos de un segundo
function contar(id, final, formatear) {
  const el = document.getElementById(id);
  if (final == null || matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = formatear(final);
    return;
  }
  const inicio = performance.now();
  function paso(ahora) {
    const avance = Math.min((ahora - inicio) / 900, 1);
    const suave = 1 - (1 - avance) ** 3;
    el.textContent = formatear(final * suave);
    if (avance < 1) requestAnimationFrame(paso);
  }
  requestAnimationFrame(paso);
}

function pintarKpis(resumen) {
  contar('kpi-total', resumen.total, (n) => Math.round(n));
  texto('kpi-total-detalle', `${resumen.resueltos} resueltos`);
  contar('kpi-tasa', resumen.tasa_resolucion_pct, porcentaje);
  texto('kpi-tasa-detalle', `${resumen.resueltos} de ${resumen.total} incidentes`);
  contar('kpi-horas', resumen.promedio_horas, horas);
  texto('kpi-categoria', resumen.categoria_top?.nombre ?? '—');
  texto('kpi-categoria-detalle', resumen.categoria_top
    ? `${resumen.categoria_top.total} incidentes · ${porcentaje(resumen.categoria_top.porcentaje)}`
    : '');
}

// "2026-11-02" -> "02/11" (sin new Date para que no cambie de día por la zona horaria)
function diaMes(fechaTexto) {
  const [, mes, dia] = fechaTexto.split('-');
  return `${dia}/${mes}`;
}

// Opciones con el texto de la cajita que sale al pasar el mouse.
// Se lee de "datos" (no de "d") porque al actualizar el gráfico las opciones no cambian.
function conTooltip(etiqueta, { leyenda = false, extra } = {}) {
  return { plugins: { legend: { display: leyenda }, tooltip: { callbacks: { label: etiqueta, afterLabel: extra } } } };
}

function textoVariacion(c) {
  const v = datos.tendencia[c.dataIndex].variacion;
  if (v == null) return '';
  if (v > 0) return `▲ ${v} más que el periodo anterior`;
  if (v < 0) return `▼ ${-v} menos que el periodo anterior`;
  return 'Igual que el periodo anterior';
}

// Cambia uno o varios campos del formulario de filtros y lo envía: filtrarPor({ prioridad: 'Alta' })
function filtrarPor(cambios) {
  for (const [campo, valor] of Object.entries(cambios)) formFiltros.elements[campo].value = valor;
  formFiltros.requestSubmit();
}

const NOMBRE_FILTRO = { fecha_inicio: 'Desde', fecha_fin: 'Hasta', categoria_id: 'Categoría', prioridad: 'Prioridad' };

// Un chip por cada filtro activo; al tocarlo se quita solo ese filtro
function pintarChips() {
  const caja = document.getElementById('chips-filtros');
  caja.replaceChildren();
  for (const [campo, valor] of Object.entries(filtros)) {
    if (!valor) continue;
    const campoForm = formFiltros.elements[campo];
    const valorVisible = campoForm.tagName === 'SELECT'
      ? campoForm.selectedOptions[0].textContent
      : valor.split('-').reverse().join('/');
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'chip';
    chip.textContent = `${NOMBRE_FILTRO[campo]}: ${valorVisible} ✕`;
    chip.setAttribute('aria-label', `Quitar filtro ${NOMBRE_FILTRO[campo]}: ${valorVisible}`);
    chip.addEventListener('click', () => filtrarPor({ [campo]: '' }));
    caja.appendChild(chip);
  }
}

const clicCategoria = {
  onHover: manita,
  onClick: (e, elementos) => {
    if (elementos.length) filtrarPor({ categoria_id: datos.categoria[elementos[0].index].categoria_id });
  },
};

const clicPrioridad = {
  onHover: manita,
  onClick: (e, elementos) => {
    if (elementos.length) filtrarPor({ prioridad: datos.prioridad[elementos[0].index].prioridad });
  },
};

function pintarGraficos(d) {
  datos = d;
  dibujarGrafico('g-tendencia', 'line',
    d.tendencia.map((t) => `Sem. ${diaMes(t.inicio)}`),
    [{ label: 'Incidentes', data: d.tendencia.map((t) => t.total), borderColor: COLORES[0],
      backgroundColor: 'rgba(236, 72, 153, 0.12)', fill: true, tension: 0.35,
      pointBackgroundColor: '#fff', pointBorderColor: COLORES[0], pointBorderWidth: 2, pointRadius: 4 }],
    { ...conTooltip((c) => ` ${c.parsed.y} incidentes`, { extra: textoVariacion }),
      interaction: { mode: 'index', intersect: false }, scales: { y: { beginAtZero: true } } });

  dibujarGrafico('g-categoria', 'bar',
    d.categoria.map((c) => c.categoria),
    [{ label: 'Incidentes', data: d.categoria.map((c) => c.frecuencia), backgroundColor: COLORES }],
    { indexAxis: 'y', ...clicCategoria,
      ...conTooltip((c) => ` ${c.parsed.x} incidentes · ${porcentaje(datos.categoria[c.dataIndex].porcentaje)} del total`) });

  dibujarGrafico('g-prioridad', 'doughnut',
    d.prioridad.map((p) => `${p.prioridad} (${porcentaje(p.porcentaje)})`),
    [{ data: d.prioridad.map((p) => p.frecuencia), backgroundColor: d.prioridad.map((p) => COLOR_PRIORIDAD[p.prioridad]) }],
    { cutout: '65%', ...clicPrioridad, ...conTooltip((c) => ` ${c.parsed} incidentes`, { leyenda: true }) });

  dibujarGrafico('g-tiempo', 'bar',
    d.tiempo.map((t) => t.categoria),
    [{ label: 'Horas promedio', data: d.tiempo.map((t) => t.promedio_horas), backgroundColor: COLORES.slice(1) }],
    conTooltip((c) => ` ${horas(c.parsed.y)} en promedio`));

  dibujarGrafico('g-tasa', 'doughnut',
    ['Resueltos', 'Pendientes'],
    [{ data: [d.tasa.resueltos, d.tasa.pendientes], backgroundColor: [COLORES[3], COLORES[5]] }],
    { cutout: '65%', ...conTooltip((c) => {
      const total = datos.tasa.resueltos + datos.tasa.pendientes;
      return ` ${c.parsed} incidentes · ${porcentaje(total ? (c.parsed / total) * 100 : 0)}`;
    }, { leyenda: true }) });

  dibujarGrafico('g-periodo', 'bar',
    d.periodo.map((p) => p.periodo),
    [{ label: 'Incidentes', data: d.periodo.map((p) => p.incidentes), backgroundColor: COLORES[1] }],
    conTooltip((c) => ` ${c.parsed.y} incidentes · ${porcentaje(datos.periodo[c.dataIndex].porcentaje)} del total`));
}

function pintarProblemas(problemas) {
  const tbody = document.getElementById('tabla-problemas');
  tbody.replaceChildren();
  if (!problemas.length) {
    const tr = document.createElement('tr');
    const td = document.createElement('td');
    td.colSpan = 4;
    td.textContent = 'No hay datos con esos filtros.';
    tr.appendChild(td);
    tbody.appendChild(tr);
    return;
  }
  for (const p of problemas) {
    const tr = document.createElement('tr');
    for (const valor of [p.categoria, p.problema, p.ocurrencias, porcentaje(p.porcentaje_en_categoria)]) {
      const td = document.createElement('td');
      td.textContent = valor;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

async function cargarDashboard() {
  pintarChips();
  loader(mensaje, 'Calculando indicadores…');
  try {
    const [resumen, tendencia, categoria, prioridad, tiempo, tasa, periodo, recurrente] = await Promise.all([
      api.get('/analitica/resumen', filtros, 'analitica-resumen'),
      api.get('/analitica/tendencia', { ...filtros, granularidad: 'semana' }, 'analitica-tendencia'),
      api.get('/analitica/por-categoria', filtros, 'analitica-por-categoria'),
      api.get('/analitica/por-prioridad', filtros, 'analitica-por-prioridad'),
      api.get('/analitica/tiempo-resolucion', filtros, 'analitica-tiempo-resolucion'),
      api.get('/analitica/tasa-resolucion', filtros, 'analitica-tasa-resolucion'),
      api.get('/analitica/por-periodo', filtros, 'analitica-por-periodo'),
      api.get('/analitica/categoria-recurrente', filtros, 'analitica-categoria-recurrente'),
    ]);
    mensaje.replaceChildren();
    pintarKpis(resumen.data);
    pintarGraficos({
      tendencia: tendencia.data,
      categoria: categoria.data,
      prioridad: prioridad.data,
      tiempo: tiempo.data,
      tasa: tasa.data,
      periodo: periodo.data,
    });
    pintarProblemas(recurrente.data.problemas);
  } catch (error) {
    mensaje.replaceChildren();
    toast(error.message, 'error');
  }
}

async function iniciar() {
  try {
    const { data } = await api.get('/categorias', null, 'categorias');
    prepararFiltros(formFiltros, data, (nuevos) => {
      filtros = nuevos;
      cargarDashboard();
    });
  } catch (error) {
    toast(error.message, 'error');
  }
  cargarDashboard();
}

iniciar();
