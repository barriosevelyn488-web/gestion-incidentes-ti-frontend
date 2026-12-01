// [Majo · Portal de usuario · Lógica de asistente.html]
// Solo habla con el backend Express por api.js: nunca con n8n, Qdrant ni los modelos.
import { navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { toast, loader, estadoVacio, llenarSelect } from '../ui.js';
import { crearRespuesta } from '../components/panelAsistente.js';
import { pintarHistorial } from '../components/historialConsultas.js';
import { crearCalificacion } from '../components/estrellas.js';
import { FormularioIncidente } from '../components/formularioIncidente.js';

// Coordina la pantalla: elegir el incidente, consultar al asistente y mostrar su historial.
class PaginaAsistente {
  constructor(documento, cliente, formularioNuevo) {
    this.api = cliente;
    this.formularioNuevo = formularioNuevo;

    const porId = (id) => documento.getElementById(id);
    this.selectIncidente = porId('incidente');
    this.btnNuevo = porId('btn-nuevo');
    this.panelNuevo = porId('panel-nuevo');
    this.formConsulta = porId('form-consulta');
    this.btnConsultar = porId('btn-consultar');
    this.avisoConsulta = porId('aviso-consulta');
    this.avisoSesion = porId('aviso-sesion');
    this.resultado = porId('resultado-asistente');
    this.seccionHistorial = porId('seccion-historial');
    this.historial = porId('historial-asistente');
  }

  iniciar() {
    navbar('asistente');
    this.escucharEventos();
    return this.cargarDatos();
  }

  escucharEventos() {
    this.btnNuevo.addEventListener('click', () => this.alternarNuevo());
    this.formularioNuevo.form.addEventListener('submit', (e) => e.preventDefault());
    this.selectIncidente.addEventListener('change', () => this.alElegirIncidente());
    this.formConsulta.addEventListener('submit', (e) => {
      e.preventDefault();
      this.consultar();
    });
  }

  // null cuando la autenticación del backend está apagada.
  async obtenerSesion() {
    try {
      const { data } = await this.api.get('/auth/me');
      return data.authEnabled ? data.usuario : null;
    } catch (error) {
      if (error.code === 'UNAUTHENTICATED') throw error;
      return null; // un backend sin inicio de sesión no tiene /auth/me
    }
  }

  async cargarDatos() {
    try {
      const sesion = await this.obtenerSesion();
      const incidentes = await this.listarIncidentes();
      llenarSelect(this.selectIncidente, incidentes.map((i) => this.opcion(i)));
      await this.formularioNuevo.cargarOpciones(sesion);
    } catch (error) {
      this.mostrarFalloDeCarga(error);
    }
  }

  // El backend entrega como máximo 100 por página: se piden todas.
  async listarIncidentes() {
    const incidentes = [];
    let pagina = 1;
    let totalPaginas = 1;
    do {
      const { data, meta } = await this.api.get('/incidentes', { page: pagina, limit: 100 }, 'incidentes');
      incidentes.push(...data);
      totalPaginas = meta?.totalPages ?? 1;
      pagina += 1;
    } while (pagina <= totalPaginas);
    return incidentes;
  }

  opcion(incidente) {
    return { valor: incidente.id, texto: `#${incidente.id} · ${incidente.titulo}` };
  }

  mostrarFalloDeCarga(error) {
    const sinSesion = error.code === 'UNAUTHENTICATED';
    this.avisoSesion.textContent = sinSesion
      ? 'Inicia sesión para usar el asistente.'
      : `No se pudieron cargar los datos: ${error.message}`;
    this.avisoSesion.hidden = false;
    this.btnConsultar.disabled = true;
  }

  alternarNuevo(abrir = this.panelNuevo.hidden) {
    this.panelNuevo.hidden = !abrir;
    this.btnNuevo.setAttribute('aria-expanded', String(abrir));
    this.btnNuevo.textContent = abrir ? 'Usar un incidente ya registrado' : 'Describir un problema nuevo';
    this.selectIncidente.disabled = abrir;
    this.avisoConsulta.textContent = '';
    this.resultado.replaceChildren();
    if (abrir) this.seccionHistorial.hidden = true;
    else if (this.selectIncidente.value) this.cargarHistorial(this.selectIncidente.value);
  }

  alElegirIncidente() {
    this.avisoConsulta.textContent = '';
    this.resultado.replaceChildren();
    if (this.selectIncidente.value) this.cargarHistorial(this.selectIncidente.value);
    else this.seccionHistorial.hidden = true;
  }

  // Registra el problema nuevo y deja ese incidente seleccionado, para no duplicarlo al reintentar.
  async registrarNuevo() {
    const incidente = await this.formularioNuevo.registrar();
    if (!incidente) return null;
    llenarSelect(this.selectIncidente, [this.opcion(incidente)]);
    this.selectIncidente.value = incidente.id;
    this.alternarNuevo(false);
    return String(incidente.id);
  }

  async consultar() {
    this.avisoConsulta.textContent = '';
    this.btnConsultar.disabled = true;
    try {
      const id = this.panelNuevo.hidden ? this.selectIncidente.value : await this.registrarNuevo();
      if (!id) {
        if (this.panelNuevo.hidden) {
          this.avisoConsulta.textContent = 'Elige un incidente o describe un problema nuevo.';
        }
        return;
      }
      await this.pedirAsistencia(id);
    } finally {
      this.btnConsultar.disabled = false;
    }
  }

  async pedirAsistencia(id) {
    const pregunta = this.formConsulta.elements.pregunta.value.trim();
    loader(this.resultado, 'Buscando en la base de conocimiento…');
    try {
      const { data } = await this.api.post(
        `/incidentes/${id}/asistencia`,
        pregunta ? { pregunta } : {},
        'asistencia-respondida',
      );
      // Si entretanto se eligió otro incidente, no se mezclan las respuestas.
      if (this.selectIncidente.value !== id) return;
      this.resultado.replaceChildren(crearRespuesta(data, () => this.consultar()));
      await this.cargarHistorial(id);
    } catch (error) {
      if (this.selectIncidente.value !== id) return;
      this.resultado.replaceChildren();
      this.avisoConsulta.textContent = error.message;
      toast(error.message, 'error');
    }
  }

  async cargarHistorial(id) {
    this.seccionHistorial.hidden = false;
    loader(this.historial, 'Cargando historial…');
    try {
      const { data } = await this.api.get(`/incidentes/${id}/consultas`, null, 'historial');
      if (this.selectIncidente.value !== id) return;
      if (data.length === 0) {
        estadoVacio(this.historial, 'Este incidente todavía no tiene consultas al asistente.');
        return;
      }
      pintarHistorial(this.historial, data, (consulta) =>
        crearCalificacion(consulta, (...datos) => this.calificar(...datos)));
    } catch (error) {
      toast(error.message, 'error');
      estadoVacio(this.historial, 'No se pudo cargar el historial.');
    }
  }

  async calificar(respuestaId, puntuacion, comentario) {
    try {
      const cuerpo = comentario ? { puntuacion, comentario } : { puntuacion };
      await this.api.post(`/respuestas/${respuestaId}/calificacion`, cuerpo, 'calificacion');
      toast('¡Gracias! Tu calificación se guardó.', 'exito');
      // El formulario desaparece al redibujar: el foco se deja en el historial.
      await this.cargarHistorial(this.selectIncidente.value);
      this.historial.focus();
      return true;
    } catch (error) {
      // 409: ya estaba calificada; se recarga para mostrar la guardada.
      toast(error.message, 'error');
      if (error.code === 'CONFLICT') this.cargarHistorial(this.selectIncidente.value);
      return false;
    }
  }
}

const formularioNuevo = new FormularioIncidente(document.getElementById('form-nuevo'), api);
new PaginaAsistente(document, api, formularioNuevo).iniciar();
