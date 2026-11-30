// [Allison · T21 · Lógica de conocimiento.html]
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader, estadoVacio, llenarSelect } from '../ui.js';
import { badge, badgeVerificado } from '../components/badges.js';
import { fechaHora } from '../utils/formato.js';
import { validarArticulo, mostrarErrores, erroresDelBackend } from '../utils/validaciones.js';

navbar('conocimiento');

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
    llenarSelect(document.getElementById('a-categoria'), data.map((c) => ({ valor: c.id, texto: c.nombre })));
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

// Se llama después del reset del formulario
function limpiarFormulario() {
  formArticulo.elements.id.value = '';
  tituloForm.textContent = 'Nuevo artículo técnico';
  mostrarErrores(formArticulo, {});
}

// El backend avisa si n8n pudo actualizar Qdrant
function avisarIndexacion(indexacion) {
  if (indexacion === 'pendiente') {
    toast('Artículo guardado, pero la indexación quedó pendiente (n8n no respondió).', 'info');
  } else {
    toast('Artículo guardado correctamente', 'exito');
  }
}

formArticulo.addEventListener('reset', () => setTimeout(limpiarFormulario));

formArticulo.addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(formArticulo));
  const errores = validarArticulo(datos);
  mostrarErrores(formArticulo, errores);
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
    if (error.details) mostrarErrores(formArticulo, erroresDelBackend(error.details));
    toast(error.message, 'error');
  } finally {
    boton.disabled = false;
  }
});

cargarArticulos();
cargarCategorias();
