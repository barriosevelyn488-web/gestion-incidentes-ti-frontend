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
import { gestorSesion } from '../utils/sesion.js';
import { Estados } from '../utils/estados.js';

// Detalle de un incidente: datos, asistente, historial y seguimiento
class PaginaIncidente {
  static texto(idElemento, valor) {
    document.getElementById(idElemento).textContent = valor ?? '—';
  }

  constructor() {
    const parametros = new URLSearchParams(location.search);
    // incidente.html?id=151 -> "151"
    this.id = parametros.get('id');
    // Solo para probar los estados con mocks: incidente.html?id=151&mock=sin-resultados
    this.mockAsistencia = `asistencia-${parametros.get('mock') || 'respondida'}`;
    this.incidente = null;
    this.seguimiento = null;
    this.modalEdicion = null;
    this.chat = null;

    this.mensaje = document.getElementById('mensaje-detalle');
    this.seccionDetalle = document.getElementById('detalle');
    this.seccionAsistente = document.getElementById('asistente');
    this.formAsistente = document.getElementById('form-asistente');
    this.btnAsistente = document.getElementById('btn-asistente');
    this.avisoDescripcion = document.getElementById('aviso-descripcion');
    this.resultado = document.getElementById('resultado-asistente');
    this.seccionHistorial = document.getElementById('seccion-historial');
    this.historial = document.getElementById('historial');
  }

  pintarDetalle(inc) {
    const texto = PaginaIncidente.texto;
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
    this.seccionDetalle.hidden = false;
    this.prepararAsistente(inc);
  }

  async cargarIncidente() {
    if (!this.id) {
      Ui.estadoVacio(this.mensaje, 'No se indicó qué incidente mostrar. Vuelve a la lista de incidentes.');
      return;
    }
    Ui.loader(this.mensaje, 'Cargando incidente…');
    try {
      const { data } = await api.get(`/incidentes/${this.id}`, null, 'incidente-detalle');
      this.mensaje.replaceChildren();
      this.incidente = data;
      this.chat.elegir(data);
      this.pintarDetalle(data);
      this.cargarHistorial();
      await this.prepararSeguimiento(data);
    } catch (error) {
      this.mensaje.replaceChildren();
      Ui.toast(error.message, 'error');
      Ui.estadoVacio(this.mensaje, 'No se pudo cargar el incidente.');
    }
  }

  // [Evelyn · Tickets] Acciones por rol, historial y comentarios del ticket
  async prepararSeguimiento(inc) {
    if (!this.seguimiento) {
      const sesion = await gestorSesion.obtener();
      this.seguimiento = new SeguimientoTicket({
        incidente: inc,
        sesion,
        acciones: document.getElementById('acciones-ticket'),
        seccion: document.getElementById('seccion-seguimiento'),
        lista: document.getElementById('eventos'),
        form: document.getElementById('form-comentario'),
        alEditar: (ticket) => this.abrirEdicion(ticket),
        alCambiar: () => this.cargarIncidente(),
      });
    }
    await this.seguimiento.actualizar(inc);
  }

  async abrirEdicion(inc) {
    if (!this.modalEdicion) {
      const [{ data: categorias }, sesion] = await Promise.all([api.get('/categorias', null, 'categorias'), gestorSesion.obtener()]);
      this.modalEdicion = new ModalRegistro({ categorias, usuario: sesion.usuario, alEditar: () => this.cargarIncidente() });
    }
    this.modalEdicion.editar(inc);
  }

  // Prueba 7: sin descripción no se puede consultar
  prepararAsistente(inc) {
    const sinDescripcion = !inc.descripcion?.trim();
    this.btnAsistente.disabled = sinDescripcion;
    this.avisoDescripcion.hidden = !sinDescripcion;
    this.seccionAsistente.hidden = false;
  }

  async consultarAsistente() {
    if (!this.incidente?.descripcion?.trim()) return;

    const pregunta = this.formAsistente.elements.pregunta.value.trim();
    this.btnAsistente.disabled = true;
    Ui.loader(this.resultado, 'Buscando en la base de conocimiento…');
    try {
      const { data } = await api.post(`/incidentes/${this.id}/asistencia`, pregunta ? { pregunta } : {}, this.mockAsistencia);
      this.resultado.replaceChildren(PanelAsistente.crearRespuesta(data, () => this.consultarAsistente()));
      this.cargarHistorial();
    } catch (error) {
      this.resultado.replaceChildren();
      Ui.toast(error.message, 'error');
    } finally {
      this.btnAsistente.disabled = false;
    }
  }

  async cargarHistorial() {
    this.seccionHistorial.hidden = false;
    Ui.loader(this.historial, 'Cargando historial…');
    try {
      const { data } = await api.get(`/incidentes/${this.id}/consultas`, null, 'historial');
      if (data.length === 0) {
        Ui.estadoVacio(this.historial, 'Este incidente todavía no tiene consultas al asistente.');
        return;
      }
      HistorialConsultas.pintar(this.historial, data, (consulta) =>
        Estrellas.crearCalificacion(consulta, (respuestaId, puntuacion, comentario) => this.calificar(respuestaId, puntuacion, comentario)));
    } catch (error) {
      this.historial.replaceChildren();
      Ui.toast(error.message, 'error');
      Ui.estadoVacio(this.historial, 'No se pudo cargar el historial.');
    }
  }

  async calificar(respuestaId, puntuacion, comentario) {
    try {
      const cuerpo = comentario ? { puntuacion, comentario } : { puntuacion };
      await api.post(`/respuestas/${respuestaId}/calificacion`, cuerpo, 'calificacion');
      Ui.toast('¡Gracias! Tu calificación se guardó.', 'exito');
      this.cargarHistorial();
      return true;
    } catch (error) {
      // 409: ya estaba calificada; recargamos para mostrar la guardada
      Ui.toast(error.message, 'error');
      if (error.code === 'CONFLICT') this.cargarHistorial();
      return false;
    }
  }

  // El USUARIO vuelve a Mis tickets; el ADMIN a la tabla de incidentes.
  // Va aparte para que también cambie si el ticket no carga (por ejemplo, un 403).
  async ajustarVolver() {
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

  iniciar() {
    // El detalle es parte de Incidentes, por eso se resalta ese menú
    Navbar.montar('incidentes');
    // [Diseño PULSO] El robot flotante también conoce este incidente
    this.chat = ChatAsistente.montar();
    this.formAsistente.addEventListener('submit', (e) => {
      e.preventDefault();
      this.consultarAsistente();
    });
    this.ajustarVolver();
    this.cargarIncidente();
  }
}

new PaginaIncidente().iniciar();
