// [Majo · Portal de usuario · Lógica de asistente.html]
// Solo habla con el backend Express por api.js: nunca con n8n, Qdrant ni los modelos.
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader, estadoVacio, llenarSelect } from '../ui.js';
import { crearRespuesta } from '../components/panelAsistente.js';
import { pintarHistorial } from '../components/historialConsultas.js';
import { crearCalificacion } from '../components/estrellas.js';
import { validarIncidente, mostrarErrores, erroresDelBackend } from '../utils/validaciones.js';

const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];

const selectIncidente = document.getElementById('incidente');
const btnNuevo = document.getElementById('btn-nuevo');
const formNuevo = document.getElementById('form-nuevo');
const panelNuevo = document.getElementById('panel-nuevo');
const formConsulta = document.getElementById('form-consulta');
const btnConsultar = document.getElementById('btn-consultar');
const avisoConsulta = document.getElementById('aviso-consulta');
const avisoSesion = document.getElementById('aviso-sesion');
const resultado = document.getElementById('resultado-asistente');
const seccionHistorial = document.getElementById('seccion-historial');
const historial = document.getElementById('historial-asistente');

// Usuario con sesión; null cuando la autenticación del backend está apagada.
let sesion = null;

navbar('asistente');
llenarSelect(
  document.getElementById('n-prioridad'),
  PRIORIDADES.map((p) => ({ valor: p, texto: p })),
);

const opcion = (incidente) => ({ valor: incidente.id, texto: `#${incidente.id} · ${incidente.titulo}` });

async function cargarSesion() {
  try {
    const { data } = await api.get('/auth/me');
    sesion = data.authEnabled ? data.usuario : null;
  } catch (error) {
    if (error.code === 'UNAUTHENTICATED') throw error;
    sesion = null; // un backend sin inicio de sesión no tiene /auth/me
  }
}

async function cargarDatos() {
  try {
    await cargarSesion();
    const [incidentes, categorias] = await Promise.all([
      api.get('/incidentes', { limit: 100 }, 'incidentes'),
      api.get('/categorias', null, 'categorias'),
    ]);
    llenarSelect(selectIncidente, incidentes.data.map(opcion));
    llenarSelect(
      document.getElementById('n-categoria'),
      categorias.data.map((c) => ({ valor: c.id, texto: c.nombre })),
    );
    await cargarUsuarios();
  } catch (error) {
    mostrarFalloDeCarga(error);
  }
}

// Con sesión, el incidente queda a nombre de quien entró y no se pregunta.
async function cargarUsuarios() {
  const select = document.getElementById('n-usuario');
  if (sesion) {
    llenarSelect(select, [{ valor: sesion.id, texto: sesion.nombre }]);
    select.value = sesion.id;
    document.getElementById('campo-usuario').hidden = true;
    return;
  }
  const { data } = await api.get('/usuarios', null, 'usuarios');
  llenarSelect(select, data.map((u) => ({ valor: u.id, texto: `${u.nombre} · ${u.area}` })));
}

function mostrarFalloDeCarga(error) {
  const sinSesion = error.code === 'UNAUTHENTICATED';
  avisoSesion.textContent = sinSesion
    ? 'Inicia sesión para usar el asistente.'
    : `No se pudieron cargar los datos: ${error.message}`;
  avisoSesion.hidden = false;
  btnConsultar.disabled = true;
}

function alternarNuevo(abrir = panelNuevo.hidden) {
  panelNuevo.hidden = !abrir;
  btnNuevo.setAttribute('aria-expanded', String(abrir));
  btnNuevo.textContent = abrir ? 'Usar un incidente ya registrado' : 'Describir un problema nuevo';
  selectIncidente.disabled = abrir;
  avisoConsulta.textContent = '';
  resultado.replaceChildren();
  if (abrir) seccionHistorial.hidden = true;
  else if (selectIncidente.value) cargarHistorial(selectIncidente.value);
}

// Registra el problema nuevo y deja ese incidente seleccionado, para no duplicarlo al reintentar.
async function registrarNuevo() {
  const datos = Object.fromEntries(new FormData(formNuevo));
  const errores = validarIncidente(datos);
  mostrarErrores(formNuevo, errores);
  if (Object.keys(errores).length > 0) return null;

  try {
    const { data } = await api.post(
      '/incidentes',
      {
        titulo: datos.titulo.trim(),
        descripcion: datos.descripcion.trim(),
        categoria_id: Number(datos.categoria_id),
        prioridad: datos.prioridad,
        usuario_id: Number(datos.usuario_id),
      },
      'incidente-creado',
    );
    llenarSelect(selectIncidente, [opcion(data)]);
    selectIncidente.value = data.id;
    formNuevo.reset();
    if (sesion) document.getElementById('n-usuario').value = sesion.id;
    alternarNuevo(false);
    toast(`Incidente #${data.id} registrado.`, 'exito');
    return String(data.id);
  } catch (error) {
    mostrarErrores(formNuevo, erroresDelBackend(error.details));
    toast(error.message, 'error');
    return null;
  }
}

async function consultar() {
  avisoConsulta.textContent = '';
  btnConsultar.disabled = true;
  try {
    const id = panelNuevo.hidden ? selectIncidente.value : await registrarNuevo();
    if (!id) {
      if (panelNuevo.hidden) avisoConsulta.textContent = 'Elige un incidente o describe un problema nuevo.';
      return;
    }
    await pedirAsistencia(id);
  } finally {
    btnConsultar.disabled = false;
  }
}

async function pedirAsistencia(id) {
  const pregunta = formConsulta.elements.pregunta.value.trim();
  loader(resultado, 'Buscando en la base de conocimiento…');
  try {
    const { data } = await api.post(
      `/incidentes/${id}/asistencia`,
      pregunta ? { pregunta } : {},
      'asistencia-respondida',
    );
    // Si entretanto se eligió otro incidente, no se mezclan las respuestas.
    if (selectIncidente.value !== id) return;
    resultado.replaceChildren(crearRespuesta(data, consultar));
    await cargarHistorial(id);
  } catch (error) {
    resultado.replaceChildren();
    avisoConsulta.textContent = error.message;
    toast(error.message, 'error');
  }
}

async function cargarHistorial(id) {
  seccionHistorial.hidden = false;
  loader(historial, 'Cargando historial…');
  try {
    const { data } = await api.get(`/incidentes/${id}/consultas`, null, 'historial');
    if (selectIncidente.value !== id) return;
    if (data.length === 0) {
      estadoVacio(historial, 'Este incidente todavía no tiene consultas al asistente.');
      return;
    }
    pintarHistorial(historial, data, (consulta) => crearCalificacion(consulta, calificar));
  } catch (error) {
    toast(error.message, 'error');
    estadoVacio(historial, 'No se pudo cargar el historial.');
  }
}

async function calificar(respuestaId, puntuacion, comentario) {
  try {
    const cuerpo = comentario ? { puntuacion, comentario } : { puntuacion };
    await api.post(`/respuestas/${respuestaId}/calificacion`, cuerpo, 'calificacion');
    toast('¡Gracias! Tu calificación se guardó.', 'exito');
    cargarHistorial(selectIncidente.value);
    return true;
  } catch (error) {
    // 409: ya estaba calificada; se recarga para mostrar la guardada.
    toast(error.message, 'error');
    if (error.code === 'CONFLICT') cargarHistorial(selectIncidente.value);
    return false;
  }
}

btnNuevo.addEventListener('click', () => alternarNuevo());
formNuevo.addEventListener('submit', (e) => e.preventDefault());
selectIncidente.addEventListener('change', () => {
  avisoConsulta.textContent = '';
  resultado.replaceChildren();
  if (selectIncidente.value) cargarHistorial(selectIncidente.value);
  else seccionHistorial.hidden = true;
});
formConsulta.addEventListener('submit', (e) => {
  e.preventDefault();
  consultar();
});

cargarDatos();
