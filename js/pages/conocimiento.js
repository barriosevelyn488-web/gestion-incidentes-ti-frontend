// [Allison · T21 · Lógica de conocimiento.html]
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader, estadoVacio, llenarSelect } from '../ui.js';
import { badge, badgeVerificado } from '../components/badges.js';
import { fechaHora } from '../utils/formato.js';

navbar('conocimiento');

const tbody = document.getElementById('tabla-articulos');
const mensaje = document.getElementById('mensaje-tabla');
const total = document.getElementById('total-articulos');
let filtros = {};
const formFiltros = document.getElementById('form-filtros');

function celda(contenido) {
  const td = document.createElement('td');
  if (contenido instanceof Node) td.appendChild(contenido);
  else td.textContent = contenido ?? '—';
  return td;
}

function pintarArticulos(articulos) {
  tbody.replaceChildren();
  for (const art of articulos) {
    const tr = document.createElement('tr');
    tr.append(
      celda(`#${art.id}`),
      celda(art.titulo),
      celda(art.categoria?.nombre),
      celda(badge(art.estado)),
      celda(badgeVerificado(art.verificado)),
      celda(art.indexado_en ? fechaHora(art.indexado_en) : 'Pendiente'),
      celda(''),
    );
    tbody.appendChild(tr);
  }
}

async function cargarArticulos() {
  loader(mensaje, 'Cargando artículos…');
  tbody.replaceChildren();
  try {
    const { data } = await api.get('/articulos', filtros, 'articulos');
    mensaje.replaceChildren();
    total.textContent = `${data.length} artículos encontrados`;
    if (data.length === 0) {
      estadoVacio(mensaje, 'No hay artículos con esos filtros.');
      return;
    }
    pintarArticulos(data);
  } catch (error) {
    mensaje.replaceChildren();
    toast(error.message, 'error');
    estadoVacio(mensaje, 'No se pudieron cargar los artículos.');
  }
}

async function cargarCategorias() {
  try {
    const { data } = await api.get('/categorias', null, 'categorias');
    llenarSelect(document.getElementById('f-categoria'), data.map((c) => ({ valor: c.id, texto: c.nombre })));
  } catch (error) {
    toast(error.message, 'error');
  }
}

formFiltros.addEventListener('submit', (e) => {
  e.preventDefault();
  filtros = Object.fromEntries(new FormData(formFiltros));
  cargarArticulos();
});

formFiltros.addEventListener('reset', () => {
  filtros = {};
  setTimeout(cargarArticulos);
});

cargarArticulos();
cargarCategorias();
