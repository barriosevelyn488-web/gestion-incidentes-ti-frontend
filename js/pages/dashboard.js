// [Allison · T33 · Lógica de index.html]
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader } from '../ui.js';
import { prepararFiltros } from '../components/filtrosAnalitica.js';
import { porcentaje, horas } from '../utils/formato.js';

navbar('dashboard');

const mensaje = document.getElementById('mensaje-dashboard');
let filtros = {};

function texto(id, valor) {
  document.getElementById(id).textContent = valor;
}

function pintarKpis(resumen) {
  texto('kpi-total', resumen.total);
  texto('kpi-total-detalle', `${resumen.resueltos} resueltos`);
  texto('kpi-tasa', porcentaje(resumen.tasa_resolucion_pct));
  texto('kpi-tasa-detalle', `${resumen.resueltos} de ${resumen.total} incidentes`);
  texto('kpi-horas', horas(resumen.promedio_horas));
  texto('kpi-categoria', resumen.categoria_top?.nombre ?? '—');
  texto('kpi-categoria-detalle', resumen.categoria_top
    ? `${resumen.categoria_top.total} incidentes · ${porcentaje(resumen.categoria_top.porcentaje)}`
    : '');
}

async function cargarDashboard() {
  loader(mensaje, 'Calculando indicadores…');
  try {
    const resumen = await api.get('/analitica/resumen', filtros, 'analitica-resumen');
    mensaje.replaceChildren();
    pintarKpis(resumen.data);
  } catch (error) {
    mensaje.replaceChildren();
    toast(error.message, 'error');
  }
}

async function iniciar() {
  try {
    const { data } = await api.get('/categorias', null, 'categorias');
    prepararFiltros(document.getElementById('form-filtros'), data, (nuevos) => {
      filtros = nuevos;
      cargarDashboard();
    });
  } catch (error) {
    toast(error.message, 'error');
  }
  cargarDashboard();
}

iniciar();
