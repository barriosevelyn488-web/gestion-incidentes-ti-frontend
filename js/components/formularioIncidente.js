// [Majo · Portal de usuario · Alta de un problema nuevo desde el asistente]
// Solo valida y registra el incidente; qué hacer con él lo decide la página.
import { toast, llenarSelect } from '../ui.js';
import { validarIncidente, mostrarErrores, erroresDelBackend } from '../utils/validaciones.js';

const PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];

export class FormularioIncidente {
  // api se recibe: así se puede sustituir sin tocar la clase.
  constructor(form, api) {
    this.form = form;
    this.api = api;
    // Usuario con sesión; null cuando la autenticación del backend está apagada.
    this.sesion = null;
  }

  async cargarOpciones(sesion) {
    this.sesion = sesion;
    llenarSelect(
      this.campo('prioridad'),
      PRIORIDADES.map((p) => ({ valor: p, texto: p })),
    );
    const categorias = await this.api.get('/categorias', null, 'categorias');
    llenarSelect(
      this.campo('categoria_id'),
      categorias.data.map((c) => ({ valor: c.id, texto: c.nombre })),
    );
    await this.cargarUsuarios();
  }

  // Con sesión, el incidente queda a nombre de quien entró y no se pregunta.
  async cargarUsuarios() {
    const select = this.campo('usuario_id');
    if (this.sesion) {
      llenarSelect(select, [{ valor: this.sesion.id, texto: this.sesion.nombre }]);
      select.value = this.sesion.id;
      this.form.querySelector('#campo-usuario').hidden = true;
      return;
    }
    const { data } = await this.api.get('/usuarios', null, 'usuarios');
    llenarSelect(select, data.map((u) => ({ valor: u.id, texto: `${u.nombre} · ${u.area}` })));
  }

  // Devuelve el incidente creado, o null si no pasó la validación o falló el registro.
  async registrar() {
    const datos = Object.fromEntries(new FormData(this.form));
    const errores = validarIncidente(datos);
    this.señalar(errores);
    if (Object.keys(errores).length > 0) return null;

    try {
      const { data } = await this.api.post('/incidentes', this.cuerpo(datos), 'incidente-creado');
      this.limpiar();
      toast(`Incidente #${data.id} registrado.`, 'exito');
      return data;
    } catch (error) {
      this.señalar(erroresDelBackend(error.details));
      toast(error.message, 'error');
      return null;
    }
  }

  // Además del mensaje, marca los campos para los lectores de pantalla y lleva al primero.
  señalar(errores) {
    mostrarErrores(this.form, errores);
    for (const control of this.form.elements) {
      control.setAttribute('aria-invalid', String(control.name in errores));
    }
    [...this.form.elements].find((control) => control.name in errores)?.focus();
  }

  cuerpo(datos) {
    return {
      titulo: datos.titulo.trim(),
      descripcion: datos.descripcion.trim(),
      categoria_id: Number(datos.categoria_id),
      prioridad: datos.prioridad,
      usuario_id: Number(datos.usuario_id),
    };
  }

  limpiar() {
    this.form.reset();
    if (this.sesion) this.campo('usuario_id').value = this.sesion.id;
  }

  campo(nombre) {
    return this.form.elements.namedItem(nombre);
  }
}
