// [Allison · T20 · Lógica de incidentes.html]
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader, estadoVacio } from '../ui.js';
import { pintarTablaIncidentes } from '../components/tablaIncidentes.js';

navbar('incidentes');

const tbody = document.getElementById('tabla-incidentes');
const mensaje = document.getElementById('mensaje-tabla');
const total = document.getElementById('total-incidentes');

async function cargarIncidentes() {
  loader(mensaje, 'Cargando incidentes…');
  tbody.replaceChildren();
  try {
    const { data, meta } = await api.get('/incidentes', {}, 'incidentes');
    mensaje.replaceChildren();
    total.textContent = `${meta.total} incidentes encontrados`;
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

cargarIncidentes();
