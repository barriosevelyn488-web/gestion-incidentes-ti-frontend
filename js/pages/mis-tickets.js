// [Allison · Diseño PULSO · Mis tickets: tarjetas con los incidentes del usuario]
// Con el rol USUARIO, GET /incidentes ya devuelve solo los suyos.
import { api } from '../api.js';
import { toast, loader, estadoVacio } from '../ui.js';
import { navbar } from '../components/navbar.js';
import { fechaHora } from '../utils/formato.js';
import { COLOR_PRIORIDAD } from '../components/radar.js';
import { montarChat } from '../components/chatAsistente.js';
import { montarModalRegistro } from '../components/modalRegistro.js';
import { icono } from '../components/iconos.js';

const ESTADOS = [
  { nombre: 'Abierto', color: '#f59e0b' },
  { nombre: 'En proceso', color: '#a855f7' },
  { nombre: 'Resuelto', color: '#14b8a6' },
  { nombre: 'Cerrado', color: '#94a3b8' },
];

const contenedor = document.getElementById('tickets');
const mensaje = document.getElementById('mensaje-tickets');
const chips = document.getElementById('chips-estado');
const chat = montarChat();
let tickets = [];
let filtro = '';

function el(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function pintarContadores() {
  const caja = document.getElementById('contadores');
  caja.replaceChildren();
  for (const { nombre, color } of ESTADOS) {
    const contador = el('div', 'contador-estado');
    const etiqueta = el('span');
    const punto = el('i');
    punto.style.background = color;
    etiqueta.append(punto, document.createTextNode(nombre));
    contador.append(etiqueta, el('b', '', tickets.filter((t) => t.estado === nombre).length));
    caja.appendChild(contador);
  }
}

function pintarChips() {
  chips.replaceChildren();
  for (const nombre of ['', ...ESTADOS.map((e) => e.nombre)]) {
    const chip = el('button', 'chip-filtro', nombre || 'Todos');
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(nombre === filtro));
    chip.addEventListener('click', () => {
      filtro = nombre;
      pintarChips();
      pintarTickets();
    });
    chips.appendChild(chip);
  }
}

function crearTicket(t) {
  const tarjeta = el('article', 'ticket');
  const arriba = el('div', 'ticket__arriba');
  arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${t.id}`), el('span', `estado-pill estado-pill--${t.estado.toLowerCase().replace(' ', '-')}`, t.estado));

  const meta = el('div', 'ticket__meta');
  const punto = el('i');
  punto.style.background = COLOR_PRIORIDAD[t.prioridad];
  meta.append(punto, el('strong', '', t.prioridad), document.createTextNode(` · ${t.categoria?.nombre ?? '—'} · ${fechaHora(t.fecha_creacion)}`));

  const acciones = el('div', 'ticket__acciones');
  const preguntar = el('button', 'btn btn--chico');
  preguntar.type = 'button';
  preguntar.append(icono('chispa'), document.createTextNode('Preguntar al asistente'));
  preguntar.addEventListener('click', () => chat.abrir(t));
  const ver = el('a', 'boton-icono');
  ver.href = `incidente.html?id=${t.id}`;
  ver.setAttribute('aria-label', `Ver el detalle de INC-${t.id}`);
  ver.title = 'Ver detalle e historial';
  ver.appendChild(icono('ojo'));
  acciones.append(preguntar, ver);

  tarjeta.append(arriba, el('h3', '', t.titulo), el('p', '', t.descripcion), meta, acciones);
  return tarjeta;
}

function pintarTickets() {
  const lista = tickets.filter((t) => !filtro || t.estado === filtro);
  contenedor.replaceChildren(...lista.map(crearTicket));
  if (lista.length === 0) estadoVacio(mensaje, filtro ? `No tienes tickets en "${filtro}".` : 'Todavía no has reportado incidentes. Usa "+ Nuevo incidente".');
  else mensaje.replaceChildren();
}

async function cargar() {
  loader(mensaje, 'Cargando tus tickets…');
  try {
    const { data } = await api.get('/incidentes', { limit: 100 }, 'incidentes-lista');
    tickets = data;
    pintarContadores();
    pintarChips();
    pintarTickets();
  } catch (error) {
    toast(error.message, 'error');
    estadoVacio(mensaje, 'No se pudieron cargar tus tickets.');
  }
}

async function iniciar() {
  const usuario = await navbar('mis-tickets');
  if (!usuario) return;
  document.getElementById('quien').textContent = `${usuario.nombre} · ${usuario.area ?? ''} — soporte actualiza el estado desde su tablero.`;
  await cargar();
  let modal = null;
  document.getElementById('btn-nuevo').addEventListener('click', async () => {
    if (!modal) {
      const { data } = await api.get('/categorias', null, 'categorias');
      modal = montarModalRegistro({ categorias: data, usuario, alRegistrar: async (creado) => { await cargar(); chat.abrir(creado); } });
    }
    modal.abrir();
  });
}

iniciar();
