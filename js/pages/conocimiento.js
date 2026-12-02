// [Allison · T21 · Lógica de conocimiento.html]
import { Navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Badge } from '../components/badges.js';
import { Formato } from '../utils/formato.js';
import { Validaciones } from '../utils/validaciones.js';

const sesionLista = Navbar.montar('conocimiento');

const tbody = document.getElementById('tabla-articulos');
const mensaje = document.getElementById('mensaje-tabla');
const total = document.getElementById('total-articulos');
let filtros = {};
const formFiltros = document.getElementById('form-filtros');
const formArticulo = document.getElementById('form-articulo');
const panelArticulo = document.getElementById('panel-articulo');
const tituloForm = document.getElementById('titulo-form-articulo');

function celda(contenido) {
  const td = document.createElement('td');
  if (contenido instanceof Node) td.appendChild(contenido);
  else td.textContent = contenido ?? '—';
  return td;
}

function acciones(art) {
  const div = document.createElement('div');
  div.className = 'acciones-fila';

  const editar = document.createElement('button');
  editar.type = 'button';
  editar.className = 'btn btn--secundario';
  editar.textContent = 'Editar';
  editar.addEventListener('click', () => editarArticulo(art));

  const activo = art.estado === 'Activo';
  const cambiar = document.createElement('button');
  cambiar.type = 'button';
  cambiar.className = activo ? 'btn btn--peligro' : 'btn';
  cambiar.textContent = activo ? 'Desactivar' : 'Activar';
  cambiar.addEventListener('click', () => cambiarEstadoArticulo(art, activo ? 'Inactivo' : 'Activo', cambiar));

  div.append(editar, cambiar);
  return div;
}

// Llena el formulario con los datos del artículo
function editarArticulo(art) {
  const campos = formArticulo.elements;
  campos.id.value = art.id;
  campos.titulo.value = art.titulo;
  campos.problema.value = art.problema;
  campos.sintomas.value = art.sintomas;
  campos.causa.value = art.causa;
  campos.solucion.value = art.solucion;
  campos.categoria_id.value = art.categoria?.id ?? '';
  campos.estado.value = art.estado;
  campos.verificado.checked = art.verificado;

  tituloForm.textContent = `Editar artículo #${art.id}`;
  Validaciones.mostrarErrores(formArticulo, {});
  panelArticulo.open = true;
  panelArticulo.scrollIntoView({ behavior: 'smooth' });
  campos.titulo.focus();
}

async function cambiarEstadoArticulo(art, nuevoEstado, boton) {
  const pregunta = nuevoEstado === 'Inactivo'
    ? `¿Desactivar "${art.titulo}"? El asistente ya no lo usará como fuente.`
    : `¿Activar "${art.titulo}"?`;
  if (!Ui.confirmar(pregunta)) return;

  boton.disabled = true;
  try {
    const respuesta = await api.patch(`/articulos/${art.id}/estado`, { estado: nuevoEstado }, 'articulo-guardado');
    avisarIndexacion(respuesta.meta?.indexacion);
    cargarArticulos();
  } catch (error) {
    Ui.toast(error.message, 'error');
    boton.disabled = false;
  }
}

function pintarArticulos(articulos) {
  tbody.replaceChildren();
  for (const art of articulos) {
    const tr = document.createElement('tr');
    tr.append(
      celda(`#${art.id}`),
      celda(art.titulo),
      celda(art.categoria?.nombre),
      celda(Badge.crear(art.estado)),
      celda(Badge.verificado(art.verificado)),
      celda(art.indexado_en ? Formato.fechaHora(art.indexado_en) : 'Pendiente'),
      celda(acciones(art)),
    );
    tbody.appendChild(tr);
  }
}

async function cargarArticulos() {
  Ui.loader(mensaje, 'Cargando artículos…');
  tbody.replaceChildren();
  try {
    const { data } = await api.get('/articulos', filtros, 'articulos');
    mensaje.replaceChildren();
    total.textContent = `${data.length} artículos encontrados`;
    if (data.length === 0) {
      Ui.estadoVacio(mensaje, 'No hay artículos con esos filtros.');
      return;
    }
    pintarArticulos(data);
  } catch (error) {
    mensaje.replaceChildren();
    Ui.toast(error.message, 'error');
    Ui.estadoVacio(mensaje, 'No se pudieron cargar los artículos.');
  }
}

async function cargarCategorias() {
  try {
    const { data } = await api.get('/categorias', null, 'categorias');
    Ui.llenarSelect(document.getElementById('f-categoria'), data.map((c) => ({ valor: c.id, texto: c.nombre })));
    Ui.llenarSelect(document.getElementById('a-categoria'), data.map((c) => ({ valor: c.id, texto: c.nombre })));
  } catch (error) {
    Ui.toast(error.message, 'error');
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

// Se llama después del reset del formulario
function limpiarFormulario() {
  formArticulo.elements.id.value = '';
  tituloForm.textContent = 'Nuevo artículo técnico';
  Validaciones.mostrarErrores(formArticulo, {});
}

// El backend avisa si n8n pudo actualizar Qdrant
function avisarIndexacion(indexacion) {
  if (indexacion === 'pendiente') {
    Ui.toast('Artículo guardado, pero la indexación quedó pendiente (n8n no respondió).', 'info');
  } else {
    Ui.toast('Artículo guardado correctamente', 'exito');
  }
}

formArticulo.addEventListener('reset', () => setTimeout(limpiarFormulario));

formArticulo.addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(formArticulo));
  const errores = Validaciones.articulo(datos);
  Validaciones.mostrarErrores(formArticulo, errores);
  if (Object.keys(errores).length > 0) return;

  const cuerpo = {
    titulo: datos.titulo.trim(),
    problema: datos.problema.trim(),
    sintomas: datos.sintomas.trim(),
    causa: datos.causa.trim(),
    solucion: datos.solucion.trim(),
    categoria_id: datos.categoria_id ? Number(datos.categoria_id) : null,
    estado: datos.estado,
    verificado: formArticulo.elements.verificado.checked,
  };

  const boton = formArticulo.querySelector('button[type="submit"]');
  boton.disabled = true;
  try {
    const respuesta = datos.id
      ? await api.put(`/articulos/${datos.id}`, cuerpo, 'articulo-guardado')
      : await api.post('/articulos', cuerpo, 'articulo-guardado');
    avisarIndexacion(respuesta.meta?.indexacion);
    formArticulo.reset();
    panelArticulo.open = false;
    cargarArticulos();
  } catch (error) {
    if (error.details) Validaciones.mostrarErrores(formArticulo, Validaciones.erroresDelBackend(error.details));
    Ui.toast(error.message, 'error');
  } finally {
    boton.disabled = false;
  }
});

const btnReindexar = document.getElementById('btn-reindexar');

btnReindexar.addEventListener('click', async () => {
  if (!Ui.confirmar('¿Reindexar todos los artículos activos y verificados en la base vectorial?')) return;
  btnReindexar.disabled = true;
  btnReindexar.textContent = 'Reindexando…';
  try {
    const { data } = await api.post('/articulos/reindexar', null, 'reindexar');
    const conError = data.errores?.length ? ` · ${data.errores.length} con error` : '';
    Ui.toast(`Reindexación lista: ${data.indexados} indexados y ${data.eliminados} eliminados${conError}.`, 'exito');
    cargarArticulos();
  } catch (error) {
    Ui.toast(error.message, 'error');
  } finally {
    btnReindexar.disabled = false;
    btnReindexar.textContent = 'Reindexar base en IA';
  }
});

// Primero se revisa la sesión: si es USUARIO, el navbar lo regresa a su inicio y no se piden los artículos
async function iniciar() {
  if (!(await sesionLista)) return;
  cargarArticulos();
  cargarCategorias();
}

iniciar();
