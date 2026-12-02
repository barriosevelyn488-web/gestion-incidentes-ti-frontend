// [Evelyn · Tickets · Seguimiento del ticket: acciones por rol, historial (eventos) y comentarios]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Formato } from '../utils/formato.js';
import { Validaciones } from '../utils/validaciones.js';
import { Estados } from '../utils/estados.js';

// Acciones por rol, historial de eventos y comentarios del ticket
export class SeguimientoTicket {
  static MAX_COMENTARIO = 1000;
  static NOMBRE_ESTADO = { Abierto: 'Sin enviar', 'En proceso': 'En revisión', Cerrado: 'Resuelto' };

  static el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  /** Valida el comentario antes de enviarlo (mismas reglas que el backend: 1 a 1000 caracteres). */
  static validarComentario(texto) {
    const limpio = (texto ?? '').trim();
    if (!limpio) return { comentario: 'Escribe el comentario.' };
    if (limpio.length > SeguimientoTicket.MAX_COMENTARIO) return { comentario: `Máximo ${SeguimientoTicket.MAX_COMENTARIO} caracteres.` };
    return {};
  }

  /**
   * @param {object} opciones
   * @param {object} opciones.incidente  ticket cargado de GET /incidentes/:id
   * @param {{ authEnabled: boolean, usuario: object }} opciones.sesion
   * @param {HTMLElement} opciones.acciones  contenedor de botones
   * @param {HTMLElement} opciones.seccion   sección de seguimiento
   * @param {HTMLOListElement} opciones.lista lista de eventos
   * @param {HTMLFormElement} opciones.form  formulario de comentario
   * @param {(incidente: object) => void} opciones.alEditar  abre la ventana de edición
   * @param {() => void} opciones.alCambiar   recarga el ticket después de un cambio
   */
  constructor({ incidente, sesion, acciones, seccion, lista, form, alEditar, alCambiar }) {
    this.incidente = incidente;
    this.sesion = sesion;
    this.acciones = acciones;
    this.seccion = seccion;
    this.lista = lista;
    this.form = form;
    this.alEditar = alEditar;
    this.alCambiar = alCambiar;
    this.contador = form.querySelector('.campo__ayuda');
    this.escucharFormulario();
  }

  get esAdmin() {
    return !this.sesion.authEnabled || this.sesion.usuario?.rol === 'ADMIN';
  }

  get esDueno() {
    return Number(this.incidente.usuario?.id) === Number(this.sesion.usuario?.id);
  }

  actualizar(incidente) {
    this.incidente = incidente;
    this.pintarAcciones();
    return this.cargarEventos();
  }

  boton(texto, clase, alHacerClic) {
    const boton = SeguimientoTicket.el('button', `btn btn--chico ${clase}`.trim(), texto);
    boton.type = 'button';
    boton.addEventListener('click', alHacerClic);
    return boton;
  }

  pintarAcciones() {
    const botones = [];
    const visible = Estados.visible(this.incidente);
    if (this.esAdmin) {
      // Mismas columnas y reglas que el tablero kanban
      for (const { nombre } of Estados.COLUMNAS_TABLERO) {
        if (nombre !== this.incidente.estado) botones.push(this.boton(`→ ${nombre}`, 'btn--secundario', () => this.mover(nombre)));
      }
    } else if (this.esDueno && visible === 'Sin enviar') {
      botones.push(this.boton('Enviar a soporte', '', () => this.mover('En revisión')));
    }
    if (this.esAdmin || this.esDueno) {
      botones.push(this.boton('Editar', 'btn--secundario', () => this.alEditar(this.incidente)));
      botones.push(this.boton('Borrar', 'btn--peligro', () => this.borrar()));
    }
    this.acciones.replaceChildren(...botones);
  }

  async mover(estado) {
    try {
      await api.patch(`/incidentes/${this.incidente.id}/estado`, { estado });
      Ui.toast(`INC-${this.incidente.id} pasó a ${estado}`, 'exito');
      this.alCambiar();
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
  }

  async borrar() {
    if (!(await Ui.confirmar(`¿Borrar INC-${this.incidente.id}? También se borran sus consultas al asistente y su historial.`))) return;
    try {
      await api.delete(`/incidentes/${this.incidente.id}`);
      Ui.toast(`INC-${this.incidente.id} borrado`, 'exito');
      location.href = this.esAdmin ? 'tablero.html' : 'mis-tickets.html';
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
  }

  describir(evento) {
    const nombre = (estado) => SeguimientoTicket.NOMBRE_ESTADO[estado] ?? estado;
    switch (evento.tipo) {
      case 'CREADO':
        return 'Registró el ticket.';
      case 'EDITADO':
        return evento.comentario ?? 'Editó el ticket.';
      case 'ESTADO':
        return `Cambió el estado: ${nombre(evento.estado_anterior)} → ${nombre(evento.estado_nuevo)}${evento.comentario ? ` · ${evento.comentario}` : ''}`;
      default:
        return evento.comentario ?? '';
    }
  }

  crearEvento(evento) {
    const li = SeguimientoTicket.el('li', `evento evento--${evento.tipo.toLowerCase()}`);
    const quien = evento.usuario
      ? `${evento.usuario.nombre} · ${evento.usuario.rol === 'ADMIN' ? 'Soporte' : 'Usuario'}`
      : 'Sistema';
    li.append(
      SeguimientoTicket.el('small', 'evento__quien', `${Formato.fechaHora(evento.fecha)} · ${quien}`),
      SeguimientoTicket.el('p', 'evento__texto', this.describir(evento))
    );
    return li;
  }

  async cargarEventos() {
    this.seccion.hidden = false;
    this.lista.replaceChildren(SeguimientoTicket.el('li', 'evento', 'Cargando seguimiento…'));
    try {
      const { data } = await api.get(`/incidentes/${this.incidente.id}/eventos`);
      if (data.length === 0) {
        this.lista.replaceChildren(SeguimientoTicket.el('li', 'evento', 'Todavía no hay movimientos en este ticket.'));
        return;
      }
      this.lista.replaceChildren(...data.map((evento) => this.crearEvento(evento)));
    } catch (error) {
      this.lista.replaceChildren();
      Ui.toast(error.message, 'error');
    }
  }

  escucharFormulario() {
    const area = this.form.elements.comentario;
    area.addEventListener('input', () => {
      this.contador.textContent = `${area.value.length} / ${SeguimientoTicket.MAX_COMENTARIO}`;
    });
    this.form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const errores = SeguimientoTicket.validarComentario(area.value);
      Validaciones.mostrarErrores(this.form, errores);
      if (Object.keys(errores).length > 0) {
        area.focus();
        return;
      }
      const boton = this.form.querySelector('button[type="submit"]');
      boton.disabled = true;
      try {
        await api.post(`/incidentes/${this.incidente.id}/comentarios`, { comentario: area.value.trim() });
        this.form.reset();
        this.contador.textContent = `0 / ${SeguimientoTicket.MAX_COMENTARIO}`;
        Ui.toast('Comentario agregado', 'exito');
        await this.cargarEventos();
      } catch (error) {
        Ui.toast(error.message, 'error');
      } finally {
        boton.disabled = false;
      }
    });
  }
}
