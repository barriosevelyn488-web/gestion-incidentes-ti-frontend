// [Allison · Diseño PULSO · Mis tickets: tarjetas con los incidentes del usuario]
// Con el rol USUARIO, GET /incidentes ya devuelve solo los suyos.
// [Evelyn · Tickets · Enviar a soporte, editar y borrar; estados Sin enviar / En revisión / Demorado / Resuelto]
import { api } from '../api.js';
import { toast, loader, estadoVacio, confirmar } from '../ui.js';
import { navbar } from '../components/navbar.js';
import { fechaHora } from '../utils/formato.js';
import { COLOR_PRIORIDAD } from '../components/radar.js';
import { montarChat } from '../components/chatAsistente.js';
import { montarModalRegistro } from '../components/modalRegistro.js';
import { icono } from '../components/iconos.js';
import { ESTADOS_USUARIO, estadoVisible, claseEstado } from '../utils/estados.js';

const ESTADOS = ESTADOS_USUARIO;
let modal = null;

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
    contador.append(etiqueta, el('b', '', tickets.filter((t) => estadoVisible(t) === nombre).length));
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

function botonIcono(nombreIcono, etiqueta, alHacerClic) {
  const boton = el('button', 'boton-icono');
  boton.type = 'button';
  boton.title = etiqueta;
  boton.setAttribute('aria-label', etiqueta);
  boton.appendChild(icono(nombreIcono));
  boton.addEventListener('click', alHacerClic);
  return boton;
}

async function enviarASoporte(t) {
  try {
    await api.patch(`/incidentes/${t.id}/estado`, { estado: 'En revisión' });
    toast(`INC-${t.id} enviado a soporte`, 'exito');
    await cargar();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function borrar(t) {
  if (!(await confirmar(`¿Borrar INC-${t.id} "${t.titulo}"? También se borran sus consultas al asistente.`))) return;
  try {
    await api.delete(`/incidentes/${t.id}`);
    toast(`INC-${t.id} borrado`, 'exito');
    await cargar();
  } catch (error) {
    toast(error.message, 'error');
  }
}

function crearTicket(t) {
  const estado = estadoVisible(t);
  const tarjeta = el('article', 'ticket');
  const arriba = el('div', 'ticket__arriba');
  arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${t.id}`), el('span', claseEstado(estado), estado));

  const meta = el('div', 'ticket__meta');
  const punto = el('i');
  punto.style.background = COLOR_PRIORIDAD[t.prioridad];
  meta.append(punto, el('strong', '', t.prioridad), document.createTextNode(` · ${t.categoria?.nombre ?? '—'} · ${fechaHora(t.fecha_creacion)}`));

  const acciones = el('div', 'ticket__acciones');
  if (estado === 'Sin enviar') {
    const enviar = el('button', 'btn btn--chico');
    enviar.type = 'button';
    enviar.append(icono('enviar'), document.createTextNode('Enviar a soporte'));
    enviar.addEventListener('click', () => enviarASoporte(t));
    acciones.appendChild(enviar);
  } else {
    acciones.appendChild(el('span', 'ticket__enviado', 'Enviado a soporte'));
  }
  const radar = el('a', 'boton-icono');
  radar.href = `radar.html?id=${t.id}`;
  radar.title = 'Ver en el radar';
  radar.setAttribute('aria-label', `Ver INC-${t.id} en el radar`);
  radar.appendChild(icono('radar'));
  acciones.append(
    botonIcono('chispa', `Preguntar al asistente por INC-${t.id}`, () => chat.abrir(t)),
    radar,
    botonIcono('editar', `Editar INC-${t.id}`, () => modal?.editar(t)),
    botonIcono('basura', `Borrar INC-${t.id}`, () => borrar(t))
  );

  tarjeta.append(arriba, el('h3', '', t.titulo), el('p', '', t.descripcion), meta, acciones);
  return tarjeta;
}

function pintarTickets() {
  const lista = tickets.filter((t) => !filtro || estadoVisible(t) === filtro);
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
  const { data: categorias } = await api.get('/categorias', null, 'categorias');
  modal = montarModalRegistro({
    categorias,
    usuario,
    alRegistrar: async (creado) => { await cargar(); chat.abrir(creado); },
    alEditar: () => cargar(),
  });
  await cargar();
  document.getElementById('btn-nuevo').addEventListener('click', () => modal.abrir());
}

iniciar();
