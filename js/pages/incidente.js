// [Allison · T32 · Lógica de incidente.html]
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader, estadoVacio } from '../ui.js';
import { badge } from '../components/badges.js';
import { fechaHora } from '../utils/formato.js';

// El detalle es parte de Incidentes, por eso se resalta ese menú
navbar('incidentes');

// incidente.html?id=151 -> "151"
const id = new URLSearchParams(location.search).get('id');
const mensaje = document.getElementById('mensaje-detalle');
const seccionDetalle = document.getElementById('detalle');
let incidente = null;

function texto(idElemento, valor) {
  document.getElementById(idElemento).textContent = valor ?? '—';
}

function pintarDetalle(inc) {
  document.getElementById('titulo-incidente').textContent = inc.titulo;
  document.title = `#${inc.id} ${inc.titulo} · Incidentes TI`;
  texto('d-id', `#${inc.id}`);
  texto('d-categoria', inc.categoria?.nombre);
  document.getElementById('d-prioridad').replaceChildren(badge(inc.prioridad));
  document.getElementById('d-estado').replaceChildren(badge(inc.estado));
  texto('d-usuario', inc.usuario ? `${inc.usuario.nombre} · ${inc.usuario.area}` : null);
  texto('d-creado', fechaHora(inc.fecha_creacion));
  texto('d-resuelto', fechaHora(inc.fecha_resolucion));
  texto('d-descripcion', inc.descripcion);
  seccionDetalle.hidden = false;
}

async function cargarIncidente() {
  if (!id) {
    estadoVacio(mensaje, 'No se indicó qué incidente mostrar. Vuelve a la lista de incidentes.');
    return;
  }
  loader(mensaje, 'Cargando incidente…');
  try {
    const { data } = await api.get(`/incidentes/${id}`, null, 'incidente-detalle');
    mensaje.replaceChildren();
    incidente = data;
    pintarDetalle(data);
  } catch (error) {
    mensaje.replaceChildren();
    toast(error.message, 'error');
    estadoVacio(mensaje, 'No se pudo cargar el incidente.');
  }
}

cargarIncidente();
