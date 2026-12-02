// [Allison · T33 · Lógica de index.html]
import { Navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { FiltrosAnalitica } from '../components/filtrosAnalitica.js';
import { Formato } from '../utils/formato.js';
import { Graficos } from '../components/graficos.js';

Navbar.montar('dashboard');

const mensaje = document.getElementById('mensaje-dashboard');
const formFiltros = document.getElementById('form-filtros');
let filtros = {};
let datos = {};
let granularidad = 'semana';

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
  contar('kpi-tasa', resumen.tasa_resolucion_pct, Formato.porcentaje);
  texto('kpi-tasa-detalle', `${resumen.resueltos} de ${resumen.total} incidentes`);
  contar('kpi-horas', resumen.promedio_horas, Formato.horas);
  texto('kpi-categoria', resumen.categoria_top?.nombre ?? '—');
  texto('kpi-categoria-detalle', resumen.categoria_top
    ? `${resumen.categoria_top.total} incidentes · ${Formato.porcentaje(resumen.categoria_top.porcentaje)}`
    : '');
}

// "2026-11-02" -> "02/11" (sin new Date para que no cambie de día por la zona horaria)
function diaMes(fechaTexto) {
  const [, mes, dia] = fechaTexto.split('-');
  return `${dia}/${mes}`;
}

// 1 incidente, 2 incidentes
function cantidad(n) {
  return `${n} ${n === 1 ? 'incidente' : 'incidentes'}`;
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

// "2026-10" -> ["2026-10-01", "2026-10-31"]. El día 0 del mes siguiente es el último de este mes.
function rangoDelMes(periodo) {
  const [anio, mes] = periodo.split('-').map(Number);
  const ultimo = new Date(anio, mes, 0).getDate();
  return [`${periodo}-01`, `${periodo}-${String(ultimo).padStart(2, '0')}`];
}

function esMesElegido(periodo) {
  const [inicio, fin] = rangoDelMes(periodo);
  return filtros.fecha_inicio === inicio && filtros.fecha_fin === fin;
}

// Si hay algo elegido, lo demás se ve clarito (40 = transparencia en hexadecimal)
function atenuar(color, apagado) {
  return apagado ? `${color}40` : color;
}

// Tocar una barra filtra por ella; tocar la misma otra vez quita el filtro
const clicCategoria = {
  onHover: Graficos.manita,
  onClick: (e, elementos) => {
    if (!elementos.length) return;
    const id = String(datos.categoria[elementos[0].index].categoria_id);
    filtrarPor({ categoria_id: filtros.categoria_id === id ? '' : id });
  },
};

const clicPrioridad = {
  onHover: Graficos.manita,
  onClick: (e, elementos) => {
    if (!elementos.length) return;
    const prioridad = datos.prioridad[elementos[0].index].prioridad;
    filtrarPor({ prioridad: filtros.prioridad === prioridad ? '' : prioridad });
  },
};

const clicPeriodo = {
  onHover: Graficos.manita,
  onClick: (e, elementos) => {
    if (!elementos.length) return;
    const periodo = datos.periodo[elementos[0].index].periodo;
    const [inicio, fin] = rangoDelMes(periodo);
    filtrarPor(esMesElegido(periodo) ? { fecha_inicio: '', fecha_fin: '' } : { fecha_inicio: inicio, fecha_fin: fin });
  },
};

// La tendencia se puede ver por semana o por día (el backend acepta granularidad=semana|dia)
function pintarTendencia() {
  const porDia = granularidad === 'dia';
  Graficos.dibujar('g-tendencia', 'line',
    datos.tendencia.map((t) => (porDia ? diaMes(t.inicio) : `Sem. ${diaMes(t.inicio)}`)),
    [{ label: 'Incidentes', data: datos.tendencia.map((t) => t.total), borderColor: Graficos.COLORES[0],
      backgroundColor: 'rgba(236, 72, 153, 0.12)', fill: true, tension: porDia ? 0 : 0.35,
      pointBackgroundColor: '#fff', pointBorderColor: Graficos.COLORES[0], pointBorderWidth: 2, pointRadius: porDia ? 2 : 4 }],
    { ...conTooltip((c) => ` ${cantidad(c.parsed.y)}`, { extra: textoVariacion }),
      interaction: { mode: 'index', intersect: false }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } });
}

async function cargarTendencia() {
  try {
    const { data } = await api.get('/analitica/tendencia', { ...filtros, granularidad }, 'analitica-tendencia');
    datos.tendencia = data;
    pintarTendencia();
  } catch (error) {
    Ui.toast(error.message, 'error');
  }
}

for (const boton of document.querySelectorAll('[data-granularidad]')) {
  boton.addEventListener('click', () => {
    granularidad = boton.dataset.granularidad;
    for (const otro of document.querySelectorAll('[data-granularidad]')) {
      otro.setAttribute('aria-pressed', otro === boton);
    }
    texto('titulo-tendencia', granularidad === 'dia' ? 'Tendencia diaria de incidentes' : 'Tendencia semanal de incidentes');
    cargarTendencia();
  });
}

function pintarGraficos(d) {
  datos = d;
  const hayMes = d.periodo.some((p) => esMesElegido(p.periodo));
  pintarTendencia();

  Graficos.dibujar('g-categoria', 'bar',
    d.categoria.map((c) => c.categoria),
    [{ label: 'Incidentes', data: d.categoria.map((c) => c.frecuencia),
      backgroundColor: d.categoria.map((c, i) => atenuar(Graficos.COLORES[i % Graficos.COLORES.length],
        filtros.categoria_id && String(c.categoria_id) !== filtros.categoria_id)) }],
    { indexAxis: 'y', ...clicCategoria,
      ...conTooltip((c) => ` ${cantidad(c.parsed.x)} · ${Formato.porcentaje(datos.categoria[c.dataIndex].porcentaje)} del total`) });

  Graficos.dibujar('g-prioridad', 'doughnut',
    d.prioridad.map((p) => `${p.prioridad} (${Formato.porcentaje(p.porcentaje)})`),
    [{ data: d.prioridad.map((p) => p.frecuencia), backgroundColor: d.prioridad.map((p) => atenuar(Graficos.COLOR_PRIORIDAD[p.prioridad],
      filtros.prioridad && p.prioridad !== filtros.prioridad)) }],
    { cutout: '65%', ...clicPrioridad, ...conTooltip((c) => ` ${cantidad(c.parsed)}`, { leyenda: true }) });

  Graficos.dibujar('g-tiempo', 'bar',
    d.tiempo.map((t) => t.categoria),
    [{ label: 'Horas promedio', data: d.tiempo.map((t) => t.promedio_horas), backgroundColor: Graficos.COLORES.slice(1) }],
    conTooltip((c) => ` ${Formato.horas(c.parsed.y)} en promedio`));

  Graficos.dibujar('g-tasa', 'doughnut',
    ['Resueltos', 'Pendientes'],
    [{ data: [d.tasa.resueltos, d.tasa.pendientes], backgroundColor: [Graficos.COLORES[3], Graficos.COLORES[5]] }],
    { cutout: '65%', ...conTooltip((c) => {
      const total = datos.tasa.resueltos + datos.tasa.pendientes;
      return ` ${cantidad(c.parsed)} · ${Formato.porcentaje(total ? (c.parsed / total) * 100 : 0)}`;
    }, { leyenda: true }) });

  Graficos.dibujar('g-periodo', 'bar',
    d.periodo.map((p) => p.periodo),
    [{ label: 'Incidentes', data: d.periodo.map((p) => p.incidentes),
      backgroundColor: d.periodo.map((p) => atenuar(Graficos.COLORES[1], hayMes && !esMesElegido(p.periodo))) }],
    { ...clicPeriodo, ...conTooltip((c) => ` ${cantidad(c.parsed.y)} · ${Formato.porcentaje(datos.periodo[c.dataIndex].porcentaje)} del total`) });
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
    for (const valor of [p.categoria, p.problema, p.ocurrencias, Formato.porcentaje(p.porcentaje_en_categoria)]) {
      const td = document.createElement('td');
      td.textContent = valor;
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
}

// Copia de los filtros sin algunos campos
function sinCampos(...campos) {
  const copia = { ...filtros };
  for (const campo of campos) delete copia[campo];
  return copia;
}

// Los KPI llevan a donde se ve el detalle
const botonCategoria = document.getElementById('kpi-categoria-filtrar');

function categoriaTop() {
  return datos.categoria?.find((c) => c.categoria === datos.resumen?.categoria_top?.nombre);
}

function actualizarEnlacesKpi() {
  const consulta = new URLSearchParams(Object.entries(filtros).filter(([, valor]) => valor)).toString();
  document.getElementById('kpi-total-enlace').href = `pages/incidentes.html${consulta ? `?${consulta}` : ''}`;
  const top = categoriaTop();
  botonCategoria.hidden = !top || filtros.categoria_id === String(top.categoria_id);
}

botonCategoria.addEventListener('click', () => {
  const top = categoriaTop();
  if (top) filtrarPor({ categoria_id: String(top.categoria_id) });
});

async function cargarDashboard() {
  pintarChips();
  Ui.loader(mensaje, 'Calculando indicadores…');
  try {
    const [resumen, tendencia, categoria, prioridad, tiempo, tasa, periodo, recurrente] = await Promise.all([
      api.get('/analitica/resumen', filtros, 'analitica-resumen'),
      api.get('/analitica/tendencia', { ...filtros, granularidad }, 'analitica-tendencia'),
      api.get('/analitica/por-categoria', sinCampos('categoria_id'), 'analitica-por-categoria'),
      api.get('/analitica/por-prioridad', sinCampos('prioridad'), 'analitica-por-prioridad'),
      api.get('/analitica/tiempo-resolucion', filtros, 'analitica-tiempo-resolucion'),
      api.get('/analitica/tasa-resolucion', filtros, 'analitica-tasa-resolucion'),
      api.get('/analitica/por-periodo', sinCampos('fecha_inicio', 'fecha_fin'), 'analitica-por-periodo'),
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
    datos.resumen = resumen.data;
    actualizarEnlacesKpi();
  } catch (error) {
    mensaje.replaceChildren();
    Ui.toast(error.message, 'error');
  }
}

async function iniciar() {
  try {
    const { data } = await api.get('/categorias', null, 'categorias');
    FiltrosAnalitica.preparar(formFiltros, data, (nuevos) => {
      filtros = nuevos;
      cargarDashboard();
    });
  } catch (error) {
    Ui.toast(error.message, 'error');
  }
  cargarDashboard();
}

iniciar();
