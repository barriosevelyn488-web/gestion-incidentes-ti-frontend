// [Allison · Diseño PULSO · Tablero kanban: una columna por estado; mover = PATCH /incidentes/:id/estado]
import { api } from '../api.js';
import { toast, estadoVacio } from '../ui.js';
import { navbar } from '../components/navbar.js';
import { fecha } from '../utils/formato.js';
import { COLOR_PRIORIDAD } from '../components/radar.js';
import { montarModalRegistro } from '../components/modalRegistro.js';
import { montarChat } from '../components/chatAsistente.js';

const ESTADOS = [
  { nombre: 'Abierto', color: '#f59e0b' },
  { nombre: 'En proceso', color: '#a855f7' },
  { nombre: 'Resuelto', color: '#14b8a6' },
  { nombre: 'Cerrado', color: '#94a3b8' },
];
// A dónde se suele mover cada estado (los botones de la tarjeta)
const MOVER_A = {
  Abierto: ['En proceso', 'Resuelto'],
  'En proceso': ['Abierto', 'Resuelto'],
  Resuelto: ['En proceso', 'Cerrado'],
  Cerrado: ['Abierto'],
};
const POR_COLUMNA = 15;

const columnas = document.getElementById('columnas');
const contadores = document.getElementById('contadores');
const mensaje = document.getElementById('mensaje-tablero');
const listaCambios = document.getElementById('cambios');
const chat = montarChat();
let arrastrado = null;

function el(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function claseEstado(estado) {
  return `estado-pill estado-pill--${estado.toLowerCase().replace(' ', '-')}`;
}

function pintarContadores(totales) {
  contadores.replaceChildren();
  const total = Object.values(totales).reduce((a, b) => a + b, 0);
  for (const { nombre, color } of ESTADOS) {
    const caja = el('div', 'contador-estado');
    const etiqueta = el('span');
    const punto = el('i');
    punto.style.background = color;
    etiqueta.append(punto, document.createTextNode(nombre));
    caja.append(etiqueta, el('b', '', totales[nombre]));
    contadores.appendChild(caja);
  }
  const resueltos = totales.Resuelto + totales.Cerrado;
  const caja = el('div', 'contador-estado');
  caja.append(el('span', '', '% resueltos'), el('b', '', total ? `${Math.round((resueltos / total) * 100)}%` : '—'));
  contadores.appendChild(caja);
}

function crearTarjeta(incidente) {
  const tarjeta = el('article', 'tarjeta-ticket');
  tarjeta.draggable = true;
  tarjeta.style.setProperty('--prioridad', COLOR_PRIORIDAD[incidente.prioridad]);

  const arriba = el('div', 'tarjeta-ticket__arriba');
  const prioridad = el('span', 'tarjeta-ticket__prioridad');
  const punto = el('i');
  punto.style.background = COLOR_PRIORIDAD[incidente.prioridad];
  prioridad.append(punto, document.createTextNode(incidente.prioridad));
  arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${incidente.id}`), prioridad);

  const titulo = el('a', '', incidente.titulo);
  titulo.href = `incidente.html?id=${incidente.id}`;
  const datos = el('small', '', `${incidente.usuario?.nombre ?? '—'} · ${incidente.categoria?.nombre ?? '—'} · ${fecha(incidente.fecha_creacion)}`);

  const mover = el('div', 'tarjeta-ticket__mover');
  for (const destino of MOVER_A[incidente.estado] ?? []) {
    const boton = el('button', 'mover', `→ ${destino}`);
    boton.type = 'button';
    boton.addEventListener('click', () => cambiarEstado(incidente, destino));
    mover.appendChild(boton);
  }
  const preguntar = el('button', 'mover', 'Asistente');
  preguntar.type = 'button';
  preguntar.addEventListener('click', () => chat.abrir(incidente));
  mover.appendChild(preguntar);

  tarjeta.append(arriba, titulo, datos, mover);
  tarjeta.addEventListener('dragstart', (e) => {
    arrastrado = incidente;
    tarjeta.classList.add('tarjeta-ticket--arrastrando');
    e.dataTransfer.effectAllowed = 'move';
  });
  tarjeta.addEventListener('dragend', () => tarjeta.classList.remove('tarjeta-ticket--arrastrando'));
  return tarjeta;
}

function crearColumna({ nombre, color }, respuesta) {
  const columna = el('section', 'columna');
  columna.setAttribute('aria-label', `Columna ${nombre}`);
  const cabecera = el('div', 'columna__cabecera');
  const punto = el('i');
  punto.style.background = color;
  cabecera.append(punto, document.createTextNode(nombre), el('span', 'contador-mini', respuesta.meta.total));
  columna.appendChild(cabecera);

  for (const incidente of respuesta.data) columna.appendChild(crearTarjeta(incidente));

  const pie = el('div', 'columna__pie');
  if (respuesta.meta.total > respuesta.data.length) {
    const vermas = el('a', '', `Ver los ${respuesta.meta.total} en la tabla →`);
    vermas.href = `incidentes.html?estado=${encodeURIComponent(nombre)}`;
    pie.appendChild(vermas);
  } else {
    pie.textContent = 'Arrastra una tarjeta aquí';
  }
  columna.appendChild(pie);

  columna.addEventListener('dragover', (e) => {
    if (!arrastrado || arrastrado.estado === nombre) return;
    e.preventDefault();
    columna.classList.add('columna--encima');
  });
  columna.addEventListener('dragleave', () => columna.classList.remove('columna--encima'));
  columna.addEventListener('drop', (e) => {
    e.preventDefault();
    columna.classList.remove('columna--encima');
    if (arrastrado && arrastrado.estado !== nombre) cambiarEstado(arrastrado, nombre);
    arrastrado = null;
  });
  return columna;
}

function registrarCambio(incidente, nuevoEstado) {
  const hora = new Date().toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit', hour12: false });
  if (listaCambios.dataset.vacia !== 'no') {
    listaCambios.replaceChildren();
    listaCambios.dataset.vacia = 'no';
  }
  const li = el('li');
  li.append(el('time', '', hora), document.createTextNode(`INC-${incidente.id} → ${nuevoEstado} · ${incidente.usuario?.nombre ?? ''}`));
  listaCambios.prepend(li);

  // Cómo lo verá el usuario la próxima vez que abra "Mis tickets"
  document.getElementById('texto-usuario').textContent = `${incidente.usuario?.nombre ?? 'El usuario'} verá su ticket INC-${incidente.id} en "${nuevoEstado}" cuando abra Mis tickets.`;
  const vista = el('div', 'vista-usuario');
  const arriba = el('div', 'ticket__arriba');
  arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${incidente.id}`), el('span', claseEstado(nuevoEstado), nuevoEstado));
  vista.append(arriba, el('strong', '', incidente.titulo), el('small', '', 'Vista de "Mis tickets" del usuario'));
  document.getElementById('vista-usuario').replaceChildren(vista);
}

async function cambiarEstado(incidente, nuevoEstado) {
  try {
    await api.patch(`/incidentes/${incidente.id}/estado`, { estado: nuevoEstado }, 'incidente-estado');
    toast(`INC-${incidente.id} pasó a ${nuevoEstado}`, 'exito');
    registrarCambio(incidente, nuevoEstado);
    cargar();
  } catch (error) {
    toast(error.message, 'error');
  }
}

async function cargar() {
  try {
    const respuestas = await Promise.all(ESTADOS.map(({ nombre }) => api.get('/incidentes', { estado: nombre, limit: POR_COLUMNA }, 'incidentes-lista')));
    mensaje.replaceChildren();
    const totales = {};
    ESTADOS.forEach(({ nombre }, i) => { totales[nombre] = respuestas[i].meta.total; });
    pintarContadores(totales);
    columnas.replaceChildren(...ESTADOS.map((estado, i) => crearColumna(estado, respuestas[i])));
  } catch (error) {
    toast(error.message, 'error');
    estadoVacio(mensaje, 'No se pudo cargar el tablero.');
  }
}

async function iniciar() {
  const usuario = await navbar('tablero');
  if (!usuario) return;
  await cargar();
  let modal = null;
  document.getElementById('btn-nuevo').addEventListener('click', async () => {
    if (!modal) {
      const { data } = await api.get('/categorias', null, 'categorias');
      modal = montarModalRegistro({ categorias: data, usuario, alRegistrar: (creado) => { cargar(); chat.abrir(creado); } });
    }
    modal.abrir();
  });
}

iniciar();
