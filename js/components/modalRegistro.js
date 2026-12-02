// [Allison · Diseño PULSO · Ventana "Registrar incidente" con vista previa en el radar]
// [Evelyn · Tickets · Modo editar: mismo formulario, guarda con PUT /incidentes/:id]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Validaciones } from '../utils/validaciones.js';
import { Sesion } from '../utils/sesion.js';
import { Radar } from './radar.js';
import { Icono } from './iconos.js';

// Ventana para registrar o editar un incidente
export class ModalRegistro {
  // Lo que pasa por dentro cuando se registra y se consulta al asistente
  static FLUJO = [
    ['Backend Express', 'Valida y guarda el ticket · Abierto'],
    ['n8n · Gemini', 'Genera el embedding de la descripción'],
    ['Qdrant', 'Busca artículos activos y verificados sobre el umbral'],
    ['n8n · RAG', 'Arma la orientación solo con esas fuentes'],
    ['Backend Express', 'Guarda consulta, respuesta y fuentes · Respondida'],
  ];

  static el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  static campo(etiquetaTexto, control, nombre) {
    const caja = ModalRegistro.el('div', 'campo');
    const etiqueta = ModalRegistro.el('label', '', etiquetaTexto);
    etiqueta.htmlFor = control.id;
    const error = ModalRegistro.el('span', 'campo__error');
    error.dataset.error = nombre;
    caja.append(etiqueta, control, error);
    return caja;
  }

  // categorias: [{id, nombre}]; usuario: el de la sesión; alRegistrar(incidente) al crear; alEditar(incidente) al editar
  constructor({ categorias, usuario, alRegistrar, alEditar }) {
    this.categorias = categorias;
    this.usuario = usuario;
    this.alRegistrar = alRegistrar;
    this.alEditar = alEditar;
    this.editando = null;
    this.crearElementos();
    this.escucharEventos();
  }

  crearElementos() {
    const el = ModalRegistro.el;
    const campo = ModalRegistro.campo;
    this.dialogo = el('dialog', 'modal');
    this.dialogo.setAttribute('aria-labelledby', 'modal-titulo');

    this.cerrar = el('button', 'boton-icono modal__cerrar');
    this.cerrar.type = 'button';
    this.cerrar.setAttribute('aria-label', 'Cerrar');
    this.cerrar.appendChild(Icono.crear('cerrar'));

    // Columna izquierda: el formulario
    this.form = el('form', 'modal__form');
    this.form.noValidate = true;
    this.titulo = el('h2', '', 'Registrar incidente');
    this.titulo.id = 'modal-titulo';
    const ayuda = el('p', 'modal__ayuda', 'El ticket entra al radar según su prioridad y el asistente prepara una orientación automática.');

    this.inTitulo = el('input');
    Object.assign(this.inTitulo, { id: 'r-titulo', name: 'titulo', maxLength: 180, placeholder: 'Ej. No hay internet en recepción' });
    this.inDescripcion = el('textarea');
    Object.assign(this.inDescripcion, { id: 'r-descripcion', name: 'descripcion', maxLength: 5000, rows: 4, placeholder: '¿Qué pasa, desde cuándo y a quién afecta?' });
    this.inCategoria = el('select');
    Object.assign(this.inCategoria, { id: 'r-categoria', name: 'categoria_id' });
    Ui.llenarSelect(this.inCategoria, this.categorias.map((c) => ({ valor: c.id, texto: c.nombre })));
    this.inCategoria.value = this.categorias[0]?.id ?? '';

    // Prioridad como botones de radio con forma de píldora
    const grupo = el('fieldset', 'segmentos');
    grupo.appendChild(el('legend', '', 'Prioridad'));
    for (const prioridad of Radar.PRIORIDADES) {
      const etiqueta = el('label', 'segmento');
      const radio = el('input');
      Object.assign(radio, { type: 'radio', name: 'prioridad', value: prioridad, checked: prioridad === 'Media', defaultChecked: prioridad === 'Media' });
      const punto = el('i');
      punto.style.background = Radar.COLOR_PRIORIDAD[prioridad];
      etiqueta.append(radio, punto, document.createTextNode(prioridad));
      grupo.appendChild(etiqueta);
    }
    const errorPrioridad = el('span', 'campo__error');
    errorPrioridad.dataset.error = 'prioridad';

    // El ADMIN elige el responsable; el USUARIO registra a su nombre
    this.inUsuario = el('select');
    Object.assign(this.inUsuario, { id: 'r-usuario', name: 'usuario_id' });
    this.cajaUsuario = campo('Responsable', this.inUsuario, 'usuario_id');
    if (this.esUsuarioNormal()) {
      Ui.llenarSelect(this.inUsuario, [{ valor: this.usuario.id, texto: this.usuario.nombre }]);
      this.inUsuario.value = this.usuario.id;
      this.cajaUsuario.hidden = true;
    }

    this.enviar = el('button', 'btn btn--grande btn--ancho');
    this.enviar.type = 'submit';
    this.textoEnviar = document.createTextNode('Registrar y analizar con IA');
    this.enviar.append(Icono.crear('flecha'), this.textoEnviar);

    this.form.append(this.titulo, ayuda, campo('Título', this.inTitulo, 'titulo'), campo('Descripción', this.inDescripcion, 'descripcion'),
      campo('Categoría', this.inCategoria, 'categoria_id'), grupo, errorPrioridad, this.cajaUsuario, this.enviar);

    // Columna derecha: vista previa y flujo
    const lado = el('div', 'modal__lado');
    const previa = el('div', 'previa');
    this.mini = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    this.mini.setAttribute('class', 'previa__radar');
    this.mini.setAttribute('aria-hidden', 'true');
    const previaTexto = el('div');
    this.previaCategoria = el('strong', 'previa__categoria');
    this.previaAnillo = el('span', 'previa__anillo');
    previaTexto.append(el('small', '', 'Así caerá en el radar'), this.previaCategoria, this.previaAnillo);
    previa.append(this.mini, previaTexto);

    const flujo = el('div', 'flujo');
    flujo.appendChild(el('h3', '', 'Flujo inteligente · n8n'));
    const pasos = el('ol');
    for (const [quien, que] of ModalRegistro.FLUJO) {
      const li = el('li');
      li.append(el('small', '', quien), el('span', '', que));
      pasos.appendChild(li);
    }
    flujo.appendChild(pasos);
    lado.append(previa, flujo);

    const cuerpo = el('div', 'modal__cuerpo');
    cuerpo.append(this.form, lado);
    this.dialogo.append(this.cerrar, cuerpo);
    document.body.appendChild(this.dialogo);
  }

  escucharEventos() {
    this.form.addEventListener('change', () => this.actualizarPrevia());
    this.cerrar.addEventListener('click', () => this.dialogo.close());
    this.dialogo.addEventListener('click', (e) => {
      if (e.target === this.dialogo) this.dialogo.close();
    });
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.guardar();
    });
  }

  esUsuarioNormal() {
    return Boolean(this.usuario?.id && !Sesion.esAdmin(this.usuario));
  }

  actualizarPrevia() {
    const categoria = this.categorias.find((c) => String(c.id) === this.inCategoria.value);
    const prioridad = this.form.elements.prioridad.value;
    Radar.dibujarMini(this.mini, this.categorias, categoria?.nombre, prioridad);
    this.previaCategoria.textContent = categoria?.nombre ?? 'Elige una categoría';
    this.previaAnillo.textContent = prioridad ? `Anillo ${prioridad}` : '';
    this.previaAnillo.style.color = prioridad === 'Baja' ? '#6366f1' : Radar.COLOR_PRIORIDAD[prioridad] ?? '';
  }

  async guardar() {
    const datos = Object.fromEntries(new FormData(this.form));
    const errores = Validaciones.incidente(datos);
    if (this.editando) delete errores.usuario_id; // al editar no cambia el responsable
    Validaciones.mostrarErrores(this.form, errores);
    if (Object.keys(errores).length > 0) {
      this.form.querySelector(`[name="${Object.keys(errores)[0]}"]`)?.focus();
      return;
    }
    this.enviar.disabled = true;
    try {
      if (this.editando) await this.guardarEdicion(datos);
      else await this.guardarNuevo(datos);
    } catch (error) {
      Validaciones.mostrarErrores(this.form, Validaciones.erroresDelBackend(error.details));
      Ui.toast(error.message, 'error');
    } finally {
      this.enviar.disabled = false;
    }
  }

  async guardarEdicion(datos) {
    const { data } = await api.put(`/incidentes/${this.editando.id}`, {
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion.trim(),
      categoria_id: Number(datos.categoria_id),
      prioridad: datos.prioridad,
    });
    Ui.toast(`INC-${data.id} actualizado`, 'exito');
    this.dialogo.close();
    this.alEditar?.(data);
  }

  async guardarNuevo(datos) {
    const { data } = await api.post('/incidentes', {
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion.trim(),
      categoria_id: Number(datos.categoria_id),
      prioridad: datos.prioridad,
      usuario_id: Number(datos.usuario_id),
    }, 'incidente-creado');
    Ui.toast(`Incidente #${data.id} registrado`, 'exito');
    this.form.reset();
    this.dialogo.close();
    this.alRegistrar?.(data);
  }

  ponerModo(edicion) {
    this.editando = edicion;
    this.titulo.textContent = edicion ? `Editar INC-${edicion.id}` : 'Registrar incidente';
    this.textoEnviar.textContent = edicion ? 'Guardar cambios' : 'Registrar y analizar con IA';
    this.cajaUsuario.hidden = Boolean(edicion) || this.esUsuarioNormal();
  }

  mostrar() {
    Validaciones.mostrarErrores(this.form, {});
    this.dialogo.showModal();
    this.actualizarPrevia();
    this.inTitulo.focus();
  }

  // Abre el formulario con los datos del ticket para editarlo
  editar(incidente) {
    this.ponerModo(incidente);
    this.inTitulo.value = incidente.titulo ?? '';
    this.inDescripcion.value = incidente.descripcion ?? '';
    this.inCategoria.value = incidente.categoria?.id ?? '';
    const radio = [...this.form.elements.prioridad].find((r) => r.value === incidente.prioridad);
    if (radio) radio.checked = true;
    this.mostrar();
  }

  async abrir() {
    if (this.editando) {
      this.ponerModo(null);
      this.form.reset();
    }
    // El ADMIN (o el modo abierto) elige entre todos los usuarios
    if (!this.cajaUsuario.hidden && this.inUsuario.options.length <= 1) {
      try {
        const { data } = await api.get('/usuarios', null, 'usuarios');
        Ui.llenarSelect(this.inUsuario, data.map((u) => ({ valor: u.id, texto: `${u.nombre} · ${u.area}` })));
        if (this.usuario?.id) this.inUsuario.value = this.usuario.id;
      } catch (error) {
        Ui.toast(error.message, 'error');
      }
    }
    this.mostrar();
  }
}
