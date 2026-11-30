// [Allison · T20 · Lógica de incidentes.html]
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader, estadoVacio } from '../ui.js';
import { pintarTablaIncidentes } from '../components/tablaIncidentes.js';

navbar('incidentes');

const tbody = document.getElementById('tabla-incidentes');
const mensaje = document.getElementById('mensaje-tabla');
const total = document.getElementById('total-incidentes');
const formFiltros = document.getElementById('form-filtros');
let filtros = {};
let pagina = 1;
const btnAnterior = document.getElementById('btn-anterior');
const btnSiguiente = document.getElementById('btn-siguiente');
const infoPagina = document.getElementById('info-pagina');

const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];
const ESTADOS = ['Abierto', 'En proceso', 'Resuelto', 'Cerrado'];

function llenarSelect(select, opciones) {
  for (const { valor, texto } of opciones) {
    const option = document.createElement('option');
    option.value = valor;
    option.textContent = texto;
    select.appendChild(option);
  }
}

async function cargarCatalogos() {
  llenarSelect(document.getElementById('f-prioridad'), PRIORIDADES.map((p) => ({ valor: p, texto: p })));
  llenarSelect(document.getElementById('f-estado'), ESTADOS.map((e) => ({ valor: e, texto: e })));
  try {
    const { data } = await api.get('/categorias', null, 'categorias');
    llenarSelect(document.getElementById('f-categoria'), data.map((c) => ({ valor: c.id, texto: c.nombre })));
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function cargarIncidentes() {
  loader(mensaje, 'Cargando incidentes…');
  tbody.replaceChildren();
  try {
    const { data, meta } = await api.get('/incidentes', { ...filtros, page: pagina, limit: 20 }, 'incidentes');
    mensaje.replaceChildren();
    total.textContent = `${meta.total} incidentes encontrados`;
    infoPagina.textContent = `Página ${meta.page} de ${meta.totalPages || 1}`;
    btnAnterior.disabled = meta.page <= 1;
    btnSiguiente.disabled = meta.page >= meta.totalPages;
    if (data.length === 0) {
      estadoVacio(mensaje, 'No hay incidentes con esos filtros.');
      return;
    }
    pintarTablaIncidentes(tbody, data);
  } catch (error) {
    mensaje.replaceChildren();
    toast(error.message, 'error');
    estadoVacio(mensaje, 'No se pudieron cargar los incidentes.');
  }
}

formFiltros.addEventListener('submit', (e) => {
  pagina = 1;
  e.preventDefault();
  filtros = Object.fromEntries(new FormData(formFiltros));
  cargarIncidentes();
});

formFiltros.addEventListener('reset', () => {
  pagina = 1;
  filtros = {};
  setTimeout(cargarIncidentes); // espera a que el formulario se limpie
});

btnAnterior.addEventListener('click', () => {
  pagina--;
  cargarIncidentes();
});

btnSiguiente.addEventListener('click', () => {
  pagina++;
  cargarIncidentes();
});

cargarIncidentes();
cargarCatalogos();
