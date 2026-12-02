// [Allison · T21 · Lógica de conocimiento.html]
import { Navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Badge } from '../components/badges.js';
import { Formato } from '../utils/formato.js';
import { Validaciones } from '../utils/validaciones.js';

// Base de conocimiento: tabla de artículos, formulario y reindexado
class PaginaConocimiento {
  static celda(contenido) {
    const td = document.createElement('td');
    if (contenido instanceof Node) td.appendChild(contenido);
    else td.textContent = contenido ?? '—';
    return td;
  }

  // El backend avisa si n8n pudo actualizar Qdrant
  static avisarIndexacion(indexacion) {
    if (indexacion === 'pendiente') {
      Ui.toast('Artículo guardado, pero la indexación quedó pendiente (n8n no respondió).', 'info');
    } else {
      Ui.toast('Artículo guardado correctamente', 'exito');
    }
  }

  constructor() {
    this.tbody = document.getElementById('tabla-articulos');
    this.mensaje = document.getElementById('mensaje-tabla');
    this.total = document.getElementById('total-articulos');
    this.formFiltros = document.getElementById('form-filtros');
    this.formArticulo = document.getElementById('form-articulo');
    this.panelArticulo = document.getElementById('panel-articulo');
    this.tituloForm = document.getElementById('titulo-form-articulo');
    this.btnReindexar = document.getElementById('btn-reindexar');
    this.filtros = {};
  }

  acciones(art) {
    const div = document.createElement('div');
    div.className = 'acciones-fila';

    const editar = document.createElement('button');
    editar.type = 'button';
    editar.className = 'btn btn--secundario';
    editar.textContent = 'Editar';
    editar.addEventListener('click', () => this.editarArticulo(art));

    const activo = art.estado === 'Activo';
    const cambiar = document.createElement('button');
    cambiar.type = 'button';
    cambiar.className = activo ? 'btn btn--peligro' : 'btn';
    cambiar.textContent = activo ? 'Desactivar' : 'Activar';
    cambiar.addEventListener('click', () => this.cambiarEstadoArticulo(art, activo ? 'Inactivo' : 'Activo', cambiar));

    div.append(editar, cambiar);
    return div;
  }

  // Llena el formulario con los datos del artículo
  editarArticulo(art) {
    const campos = this.formArticulo.elements;
    campos.id.value = art.id;
    campos.titulo.value = art.titulo;
    campos.problema.value = art.problema;
    campos.sintomas.value = art.sintomas;
    campos.causa.value = art.causa;
    campos.solucion.value = art.solucion;
    campos.categoria_id.value = art.categoria?.id ?? '';
    campos.estado.value = art.estado;
    campos.verificado.checked = art.verificado;

    this.tituloForm.textContent = `Editar artículo #${art.id}`;
    Validaciones.mostrarErrores(this.formArticulo, {});
    this.panelArticulo.open = true;
    this.panelArticulo.scrollIntoView({ behavior: 'smooth' });
    campos.titulo.focus();
  }

  async cambiarEstadoArticulo(art, nuevoEstado, boton) {
    const pregunta = nuevoEstado === 'Inactivo'
      ? `¿Desactivar "${art.titulo}"? El asistente ya no lo usará como fuente.`
      : `¿Activar "${art.titulo}"?`;
    if (!Ui.confirmar(pregunta)) return;

    boton.disabled = true;
    try {
      const respuesta = await api.patch(`/articulos/${art.id}/estado`, { estado: nuevoEstado }, 'articulo-guardado');
      PaginaConocimiento.avisarIndexacion(respuesta.meta?.indexacion);
      this.cargarArticulos();
    } catch (error) {
      Ui.toast(error.message, 'error');
      boton.disabled = false;
    }
  }

  pintarArticulos(articulos) {
    const celda = PaginaConocimiento.celda;
    this.tbody.replaceChildren();
    for (const art of articulos) {
      const tr = document.createElement('tr');
      tr.append(
        celda(`#${art.id}`),
        celda(art.titulo),
        celda(art.categoria?.nombre),
        celda(Badge.crear(art.estado)),
        celda(Badge.verificado(art.verificado)),
        celda(art.indexado_en ? Formato.fechaHora(art.indexado_en) : 'Pendiente'),
        celda(this.acciones(art)),
      );
      this.tbody.appendChild(tr);
    }
  }

  async cargarArticulos() {
    Ui.loader(this.mensaje, 'Cargando artículos…');
    this.tbody.replaceChildren();
    try {
      const { data } = await api.get('/articulos', this.filtros, 'articulos');
      this.mensaje.replaceChildren();
      this.total.textContent = `${data.length} artículos encontrados`;
      if (data.length === 0) {
        Ui.estadoVacio(this.mensaje, 'No hay artículos con esos filtros.');
        return;
      }
      this.pintarArticulos(data);
    } catch (error) {
      this.mensaje.replaceChildren();
      Ui.toast(error.message, 'error');
      Ui.estadoVacio(this.mensaje, 'No se pudieron cargar los artículos.');
    }
  }

  async cargarCategorias() {
    try {
      const { data } = await api.get('/categorias', null, 'categorias');
      Ui.llenarSelect(document.getElementById('f-categoria'), data.map((c) => ({ valor: c.id, texto: c.nombre })));
      Ui.llenarSelect(document.getElementById('a-categoria'), data.map((c) => ({ valor: c.id, texto: c.nombre })));
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
  }

  // Se llama después del reset del formulario
  limpiarFormulario() {
    this.formArticulo.elements.id.value = '';
    this.tituloForm.textContent = 'Nuevo artículo técnico';
    Validaciones.mostrarErrores(this.formArticulo, {});
  }

  async guardarArticulo() {
    const datos = Object.fromEntries(new FormData(this.formArticulo));
    const errores = Validaciones.articulo(datos);
    Validaciones.mostrarErrores(this.formArticulo, errores);
    if (Object.keys(errores).length > 0) return;

    const cuerpo = {
      titulo: datos.titulo.trim(),
      problema: datos.problema.trim(),
      sintomas: datos.sintomas.trim(),
      causa: datos.causa.trim(),
      solucion: datos.solucion.trim(),
      categoria_id: datos.categoria_id ? Number(datos.categoria_id) : null,
      estado: datos.estado,
      verificado: this.formArticulo.elements.verificado.checked,
    };

    const boton = this.formArticulo.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
      const respuesta = datos.id
        ? await api.put(`/articulos/${datos.id}`, cuerpo, 'articulo-guardado')
        : await api.post('/articulos', cuerpo, 'articulo-guardado');
      PaginaConocimiento.avisarIndexacion(respuesta.meta?.indexacion);
      this.formArticulo.reset();
      this.panelArticulo.open = false;
      this.cargarArticulos();
    } catch (error) {
      if (error.details) Validaciones.mostrarErrores(this.formArticulo, Validaciones.erroresDelBackend(error.details));
      Ui.toast(error.message, 'error');
    } finally {
      boton.disabled = false;
    }
  }

  async reindexar() {
    if (!Ui.confirmar('¿Reindexar todos los artículos activos y verificados en la base vectorial?')) return;
    this.btnReindexar.disabled = true;
    this.btnReindexar.textContent = 'Reindexando…';
    try {
      const { data } = await api.post('/articulos/reindexar', null, 'reindexar');
      const conError = data.errores?.length ? ` · ${data.errores.length} con error` : '';
      Ui.toast(`Reindexación lista: ${data.indexados} indexados y ${data.eliminados} eliminados${conError}.`, 'exito');
      this.cargarArticulos();
    } catch (error) {
      Ui.toast(error.message, 'error');
    } finally {
      this.btnReindexar.disabled = false;
      this.btnReindexar.textContent = 'Reindexar base en IA';
    }
  }

  escucharEventos() {
    this.formFiltros.addEventListener('submit', (e) => {
      e.preventDefault();
      this.filtros = Object.fromEntries(new FormData(this.formFiltros));
      this.cargarArticulos();
    });
    this.formFiltros.addEventListener('reset', () => {
      this.filtros = {};
      setTimeout(() => this.cargarArticulos());
    });
    this.formArticulo.addEventListener('reset', () => setTimeout(() => this.limpiarFormulario()));
    this.formArticulo.addEventListener('submit', (e) => {
      e.preventDefault();
      this.guardarArticulo();
    });
    this.btnReindexar.addEventListener('click', () => this.reindexar());
  }

  // Primero se revisa la sesión: si es USUARIO, el navbar lo regresa a su inicio y no se piden los artículos
  async iniciar() {
    this.escucharEventos();
    if (!(await Navbar.montar('conocimiento'))) return;
    this.cargarArticulos();
    this.cargarCategorias();
  }
}

new PaginaConocimiento().iniciar();
