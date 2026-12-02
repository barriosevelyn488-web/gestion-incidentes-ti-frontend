// [Allison · Diseño PULSO · Tablero kanban: una columna por estado; mover = PATCH /incidentes/:id/estado]
// [Evelyn · Tickets · Datos de GET /incidentes/tablero: solo tickets enviados a soporte, 3 columnas y KPIs]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Navbar } from '../components/navbar.js';
import { Formato } from '../utils/formato.js';
import { Radar } from '../components/radar.js';
import { ModalRegistro } from '../components/modalRegistro.js';
import { ChatAsistente } from '../components/chatAsistente.js';
import { Estados } from '../utils/estados.js';

const ESTADOS = Estados.COLUMNAS_TABLERO;
// Botones de cada tarjeta: las otras dos columnas (mismas reglas que el backend)
const MOVER_A = Object.fromEntries(
  ESTADOS.map(({ nombre }) => [nombre, ESTADOS.map((e) => e.nombre).filter((otro) => otro !== nombre)])
);

const columnas = document.getElementById('columnas');
const contadores = document.getElementById('contadores');
const mensaje = document.getElementById('mensaje-tablero');
const listaCambios = document.getElementById('cambios');
const chat = ChatAsistente.montar();
let arrastrado = null;

function el(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function pintarContadores(resumen) {
  contadores.replaceChildren();
  const cajas = [
    ['Tickets enviados a soporte', resumen.enviados_soporte, null],
    ['En revisión', resumen.en_revision, ESTADOS[0].color],
    ['Demorado', resumen.demorados, ESTADOS[1].color],
    ['Resuelto', resumen.resueltos, ESTADOS[2].color],
    ['% resueltos', `${resumen.porcentaje_resueltos}%`, null],
  ];
  for (const [texto, valor, color] of cajas) {
    const caja = el('div', 'contador-estado');
    const etiqueta = el('span');
    if (color) {
      const punto = el('i');
      punto.style.background = color;
      etiqueta.appendChild(punto);
    }
    etiqueta.appendChild(document.createTextNode(texto));
    caja.append(etiqueta, el('b', '', valor));
    contadores.appendChild(caja);
  }
}

function crearTarjeta(incidente) {
  const tarjeta = el('article', 'tarjeta-ticket');
  tarjeta.draggable = true;
  tarjeta.style.setProperty('--prioridad', Radar.COLOR_PRIORIDAD[incidente.prioridad]);

  const arriba = el('div', 'tarjeta-ticket__arriba');
  const prioridad = el('span', 'tarjeta-ticket__prioridad');
  const punto = el('i');
  punto.style.background = Radar.COLOR_PRIORIDAD[incidente.prioridad];
  prioridad.append(punto, document.createTextNode(incidente.prioridad));
  arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${incidente.id}`), prioridad);

  const titulo = el('a', '', incidente.titulo);
  titulo.href = `incidente.html?id=${incidente.id}`;
  const datos = el('small', '', `${incidente.usuario?.nombre ?? '—'} · ${incidente.categoria?.nombre ?? '—'} · ${Formato.fecha(incidente.fecha_creacion)}`);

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

function crearColumna({ nombre, color }, columnaDatos) {
  const columna = el('section', 'columna');
  columna.setAttribute('aria-label', `Columna ${nombre}`);
  const cabecera = el('div', 'columna__cabecera');
  const punto = el('i');
  punto.style.background = color;
  cabecera.append(punto, document.createTextNode(nombre), el('span', 'contador-mini', columnaDatos.total));
  columna.appendChild(cabecera);

  for (const incidente of columnaDatos.items) columna.appendChild(crearTarjeta(incidente));

  columna.appendChild(el('div', 'columna__pie', 'Arrastra una tarjeta aquí'));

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
  arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${incidente.id}`), el('span', Estados.clase(nuevoEstado), nuevoEstado));
  vista.append(arriba, el('strong', '', incidente.titulo), el('small', '', 'Vista de "Mis tickets" del usuario'));
  document.getElementById('vista-usuario').replaceChildren(vista);
}

async function cambiarEstado(incidente, nuevoEstado) {
  try {
    await api.patch(`/incidentes/${incidente.id}/estado`, { estado: nuevoEstado }, 'incidente-estado');
    Ui.toast(`INC-${incidente.id} pasó a ${nuevoEstado}`, 'exito');
    registrarCambio(incidente, nuevoEstado);
    cargar();
  } catch (error) {
    Ui.toast(error.message, 'error');
  }
}

async function cargar() {
  try {
    const { data } = await api.get('/incidentes/tablero');
    mensaje.replaceChildren();
    pintarContadores(data.resumen);
    const porEstado = Object.fromEntries(data.columnas.map((c) => [c.estado, c]));
    columnas.replaceChildren(...ESTADOS.map((estado) => crearColumna(estado, porEstado[estado.nombre] ?? { total: 0, items: [] })));
    if (data.resumen.enviados_soporte === 0) {
      Ui.estadoVacio(mensaje, 'Todavía no hay tickets enviados a soporte.');
    }
  } catch (error) {
    Ui.toast(error.message, 'error');
    Ui.estadoVacio(mensaje, 'No se pudo cargar el tablero.');
  }
}

async function iniciar() {
  const usuario = await Navbar.montar('tablero');
  if (!usuario) return;
  await cargar();
  let modal = null;
  document.getElementById('btn-nuevo').addEventListener('click', async () => {
    if (!modal) {
      const { data } = await api.get('/categorias', null, 'categorias');
      modal = new ModalRegistro({ categorias: data, usuario, alRegistrar: (creado) => { cargar(); chat.abrir(creado); } });
    }
    modal.abrir();
  });
}

iniciar();
