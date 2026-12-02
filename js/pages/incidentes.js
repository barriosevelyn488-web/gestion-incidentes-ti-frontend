// [Allison · T20 · Lógica de incidentes.html]
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader, estadoVacio, llenarSelect } from '../ui.js';
import { pintarTablaIncidentes } from '../components/tablaIncidentes.js';
import { validarIncidente, mostrarErrores, erroresDelBackend } from '../utils/validaciones.js';
import { obtenerSesion, esAdmin } from '../utils/sesion.js';

navbar('incidentes');

const tbody = document.getElementById('tabla-incidentes');
const mensaje = document.getElementById('mensaje-tabla');
const total = document.getElementById('total-incidentes');
const formFiltros = document.getElementById('form-filtros');
const formIncidente = document.getElementById('form-incidente');
// Si llega desde el dashboard, los filtros vienen en la dirección: incidentes.html?categoria_id=3
let filtros = Object.fromEntries(new URLSearchParams(location.search));
let pagina = 1;
const btnAnterior = document.getElementById('btn-anterior');
const btnSiguiente = document.getElementById('btn-siguiente');
const infoPagina = document.getElementById('info-pagina');

const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];
// [Evelyn · Tickets] Valor real del backend y cómo se ve en pantalla
const ESTADOS = [
  { valor: 'Abierto', texto: 'Sin enviar (Abierto)' },
  { valor: 'En revisión', texto: 'En revisión' },
  { valor: 'Demorado', texto: 'Demorado' },
  { valor: 'Resuelto', texto: 'Resuelto' },
  { valor: 'En proceso', texto: 'En proceso (histórico)' },
  { valor: 'Cerrado', texto: 'Cerrado (histórico)' },
];

async function cargarCatalogos() {
  const prioridades = PRIORIDADES.map((p) => ({ valor: p, texto: p }));
  llenarSelect(document.getElementById('f-prioridad'), prioridades);
  llenarSelect(document.getElementById('r-prioridad'), prioridades);
  llenarSelect(document.getElementById('f-estado'), ESTADOS);

  try {
    const [categorias, usuarios] = await Promise.all([
      api.get('/categorias', null, 'categorias'),
      api.get('/usuarios', null, 'usuarios'),
    ]);
    const opcionesCategoria = categorias.data.map((c) => ({ valor: c.id, texto: c.nombre }));
    llenarSelect(document.getElementById('f-categoria'), opcionesCategoria);
    llenarSelect(document.getElementById('r-categoria'), opcionesCategoria);
    llenarSelect(
      document.getElementById('r-usuario'),
      usuarios.data.map((u) => ({ valor: u.id, texto: `${u.nombre} · ${u.area}` })),
    );
    await ajustarFormularioSegunRol();
  } catch (error) {
    toast(error.message, 'error');
  }
  marcarFiltrosEnFormulario();
}

// Muestra en el formulario los filtros que llegaron en la dirección
function marcarFiltrosEnFormulario() {
  for (const [campo, valor] of Object.entries(filtros)) {
    if (formFiltros.elements[campo]) formFiltros.elements[campo].value = valor;
  }
}

// [Evelyn · Auth] El rol USUARIO registra a su nombre y no cambia estados
let puedeCambiarEstado = true;

async function aplicarPermisos() {
  const { usuario } = await obtenerSesion();
  puedeCambiarEstado = esAdmin(usuario);
  document.getElementById('th-cambiar-estado').hidden = !puedeCambiarEstado;
  return usuario;
}

async function ajustarFormularioSegunRol() {
  const { authEnabled, usuario } = await obtenerSesion();
  if (!authEnabled || esAdmin(usuario)) return;
  const select = document.getElementById('r-usuario');
  select.replaceChildren();
  llenarSelect(select, [{ valor: usuario.id, texto: usuario.nombre }]);
  select.value = usuario.id;
  document.getElementById('campo-r-usuario').hidden = true;
}

async function cambiarEstado(id, estado, select) {
  select.disabled = true;
  try {
    await api.patch(`/incidentes/${id}/estado`, { estado }, 'incidente-detalle');
    toast(`El incidente #${id} ahora está "${estado}"`, 'exito');
    cargarIncidentes();
  } catch (error) {
    toast(error.message, 'error');
    select.disabled = false;
  }
}

async function cargarIncidentes() {
  loader(mensaje, 'Cargando incidentes…');
  tbody.replaceChildren();
  try {
    const { data, meta } = await api.get('/incidentes', { ...filtros, page: pagina, limit: 20 }, 'incidentes');
    mensaje.replaceChildren();
    total.textContent = `${meta.total} incidentes encontrados`;
    infoPagina.textContent = `Página ${meta.page} de ${meta.totalPages || 1}`;
    btnAnterior.disabled = meta.page <= 1;
    btnSiguiente.disabled = meta.page >= meta.totalPages;
    if (data.length === 0) {
      estadoVacio(mensaje, 'No hay incidentes con esos filtros.');
      return;
    }
    let alCambiarEstado = null;
    if (puedeCambiarEstado) alCambiarEstado = cambiarEstado;
    pintarTablaIncidentes(tbody, data, alCambiarEstado);
  } catch (error) {
    mensaje.replaceChildren();
    toast(error.message, 'error');
    estadoVacio(mensaje, 'No se pudieron cargar los incidentes.');
  }
}

formFiltros.addEventListener('submit', (e) => {
  pagina = 1;
  e.preventDefault();
  filtros = Object.fromEntries(new FormData(formFiltros));
  cargarIncidentes();
});

formFiltros.addEventListener('reset', () => {
  pagina = 1;
  filtros = {};
  setTimeout(cargarIncidentes); // espera a que el formulario se limpie
});

btnAnterior.addEventListener('click', () => {
  pagina--;
  cargarIncidentes();
});

btnSiguiente.addEventListener('click', () => {
  pagina++;
  cargarIncidentes();
});

formIncidente.addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(formIncidente));
  const errores = validarIncidente(datos);
  mostrarErrores(formIncidente, errores);
  if (Object.keys(errores).length > 0) return;

  const boton = formIncidente.querySelector('button[type="submit"]');
  boton.disabled = true;
  try {
    await api.post('/incidentes', {
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion.trim(),
      categoria_id: Number(datos.categoria_id),
      prioridad: datos.prioridad,
      usuario_id: Number(datos.usuario_id),
    }, 'incidente-creado');
    toast('Incidente registrado correctamente', 'exito');
    formIncidente.reset();
    pagina = 1;
    cargarIncidentes();
  } catch (error) {
    if (error.details) mostrarErrores(formIncidente, erroresDelBackend(error.details));
    toast(error.message, 'error');
  } finally {
    boton.disabled = false;
  }
});

aplicarPermisos()
  .catch(() => null)
  .finally(() => {
    cargarIncidentes();
    cargarCatalogos();
  });
