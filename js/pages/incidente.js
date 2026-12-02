// [Allison · T32 · Lógica de incidente.html]
import { Navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Badge } from '../components/badges.js';
import { Formato } from '../utils/formato.js';
import { PanelAsistente } from '../components/panelAsistente.js';
import { HistorialConsultas } from '../components/historialConsultas.js';
import { Estrellas } from '../components/estrellas.js';
import { ChatAsistente } from '../components/chatAsistente.js';
import { SeguimientoTicket } from '../components/seguimientoTicket.js';
import { ModalRegistro } from '../components/modalRegistro.js';
import { Sesion, gestorSesion } from '../utils/sesion.js';
import { Estados } from '../utils/estados.js';

// El detalle es parte de Incidentes, por eso se resalta ese menú
Navbar.montar('incidentes');

// [Diseño PULSO] El robot flotante también conoce este incidente
const chat = ChatAsistente.montar();

// incidente.html?id=151 -> "151"
const id = new URLSearchParams(location.search).get('id');
const mensaje = document.getElementById('mensaje-detalle');
const seccionDetalle = document.getElementById('detalle');
let incidente = null;
let seguimiento = null;
let modalEdicion = null;
const seccionAsistente = document.getElementById('asistente');
const formAsistente = document.getElementById('form-asistente');
const btnAsistente = document.getElementById('btn-asistente');
const avisoDescripcion = document.getElementById('aviso-descripcion');
const resultado = document.getElementById('resultado-asistente');
const seccionHistorial = document.getElementById('seccion-historial');
const historial = document.getElementById('historial');

// Solo para probar los estados con mocks: incidente.html?id=151&mock=sin-resultados
const mockAsistencia = `asistencia-${new URLSearchParams(location.search).get('mock') || 'respondida'}`;

function texto(idElemento, valor) {
  document.getElementById(idElemento).textContent = valor ?? '—';
}

function pintarDetalle(inc) {
  document.getElementById('titulo-incidente').textContent = inc.titulo;
  document.title = `#${inc.id} ${inc.titulo} · Incidentes TI`;
  texto('d-id', `#${inc.id}`);
  texto('d-categoria', inc.categoria?.nombre);
  document.getElementById('d-prioridad').replaceChildren(Badge.crear(inc.prioridad));
  document.getElementById('d-estado').replaceChildren(Badge.crear(Estados.visible(inc)));
  texto('d-usuario', inc.usuario ? `${inc.usuario.nombre} · ${inc.usuario.area}` : null);
  texto('d-creado', Formato.fechaHora(inc.fecha_creacion));
  texto('d-resuelto', Formato.fechaHora(inc.fecha_resolucion));
  texto('d-descripcion', inc.descripcion);
  seccionDetalle.hidden = false;
  prepararAsistente(inc);
}

async function cargarIncidente() {
  if (!id) {
    Ui.estadoVacio(mensaje, 'No se indicó qué incidente mostrar. Vuelve a la lista de incidentes.');
    return;
  }
  Ui.loader(mensaje, 'Cargando incidente…');
  try {
    const { data } = await api.get(`/incidentes/${id}`, null, 'incidente-detalle');
    mensaje.replaceChildren();
    incidente = data;
    chat.elegir(data);
    pintarDetalle(data);
    cargarHistorial();
    await prepararSeguimiento(data);
  } catch (error) {
    mensaje.replaceChildren();
    Ui.toast(error.message, 'error');
    Ui.estadoVacio(mensaje, 'No se pudo cargar el incidente.');
  }
}

// [Evelyn · Tickets] Acciones por rol, historial y comentarios del ticket
async function prepararSeguimiento(inc) {
  if (!seguimiento) {
    const sesion = await gestorSesion.obtener();
    seguimiento = new SeguimientoTicket({
      incidente: inc,
      sesion,
      acciones: document.getElementById('acciones-ticket'),
      seccion: document.getElementById('seccion-seguimiento'),
      lista: document.getElementById('eventos'),
      form: document.getElementById('form-comentario'),
      alEditar: abrirEdicion,
      alCambiar: cargarIncidente,
    });
  }
  await seguimiento.actualizar(inc);
}

async function abrirEdicion(inc) {
  if (!modalEdicion) {
    const [{ data: categorias }, sesion] = await Promise.all([api.get('/categorias', null, 'categorias'), gestorSesion.obtener()]);
    modalEdicion = new ModalRegistro({ categorias, usuario: sesion.usuario, alEditar: () => cargarIncidente() });
  }
  modalEdicion.editar(inc);
}

// Prueba 7: sin descripción no se puede consultar
function prepararAsistente(inc) {
  const sinDescripcion = !inc.descripcion?.trim();
  btnAsistente.disabled = sinDescripcion;
  avisoDescripcion.hidden = !sinDescripcion;
  seccionAsistente.hidden = false;
}

async function consultarAsistente() {
  if (!incidente?.descripcion?.trim()) return;

  const pregunta = formAsistente.elements.pregunta.value.trim();
  btnAsistente.disabled = true;
  Ui.loader(resultado, 'Buscando en la base de conocimiento…');
  try {
    const { data } = await api.post(`/incidentes/${id}/asistencia`, pregunta ? { pregunta } : {}, mockAsistencia);
    resultado.replaceChildren(PanelAsistente.crearRespuesta(data, consultarAsistente));
    cargarHistorial();
  } catch (error) {
    resultado.replaceChildren();
    Ui.toast(error.message, 'error');
  } finally {
    btnAsistente.disabled = false;
  }
}

formAsistente.addEventListener('submit', (e) => {
  e.preventDefault();
  consultarAsistente();
});

async function cargarHistorial() {
  seccionHistorial.hidden = false;
  Ui.loader(historial, 'Cargando historial…');
  try {
    const { data } = await api.get(`/incidentes/${id}/consultas`, null, 'historial');
    if (data.length === 0) {
      Ui.estadoVacio(historial, 'Este incidente todavía no tiene consultas al asistente.');
      return;
    }
    HistorialConsultas.pintar(historial, data, (consulta) => Estrellas.crearCalificacion(consulta, calificar));
  } catch (error) {
    historial.replaceChildren();
    Ui.toast(error.message, 'error');
    Ui.estadoVacio(historial, 'No se pudo cargar el historial.');
  }
}

async function calificar(respuestaId, puntuacion, comentario) {
  try {
    const cuerpo = comentario ? { puntuacion, comentario } : { puntuacion };
    await api.post(`/respuestas/${respuestaId}/calificacion`, cuerpo, 'calificacion');
    Ui.toast('¡Gracias! Tu calificación se guardó.', 'exito');
    cargarHistorial();
    return true;
  } catch (error) {
    // 409: ya estaba calificada; recargamos para mostrar la guardada
    Ui.toast(error.message, 'error');
    if (error.code === 'CONFLICT') cargarHistorial();
    return false;
  }
}

// El USUARIO vuelve a Mis tickets; el ADMIN a la tabla de incidentes.
// Va aparte para que también cambie si el ticket no carga (por ejemplo, un 403).
async function ajustarVolver() {
  try {
    const sesion = await gestorSesion.obtener();
    if (sesion.authEnabled && sesion.usuario?.rol !== 'ADMIN') {
      const volver = document.getElementById('btn-volver');
      volver.href = 'mis-tickets.html';
      volver.textContent = '← Volver a mis tickets';
    }
  } catch {
    // Sin sesión el navbar ya avisa; el botón se queda como está
  }
}

ajustarVolver();
cargarIncidente();
