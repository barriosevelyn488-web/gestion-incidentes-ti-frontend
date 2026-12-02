// [Evelyn · Tickets · Panel del admin: usuarios con /admin/usuarios (listar, crear, rol, activo, borrar)]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Navbar } from '../components/navbar.js';
import { Validaciones } from '../utils/validaciones.js';
import { Icono } from '../components/iconos.js';

// Panel del admin para gestionar las cuentas
class PaginaUsuarios {
  static el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  static botonIcono(nombreIcono, etiqueta, alHacerClic, deshabilitado = false) {
    const boton = PaginaUsuarios.el('button', 'boton-icono');
    boton.type = 'button';
    boton.title = etiqueta;
    boton.setAttribute('aria-label', etiqueta);
    boton.disabled = deshabilitado;
    boton.appendChild(Icono.crear(nombreIcono));
    boton.addEventListener('click', alHacerClic);
    return boton;
  }

  constructor() {
    this.filas = document.getElementById('filas-usuarios');
    this.mensaje = document.getElementById('mensaje-usuarios');
    this.resumen = document.getElementById('resumen-usuarios');
    this.form = document.getElementById('form-usuario');
    this.tituloForm = document.getElementById('titulo-form');
    this.btnGuardar = document.getElementById('btn-guardar-usuario');
    this.btnCancelar = document.getElementById('btn-cancelar-edicion');
    this.sesion = null;
    this.editando = null;
  }

  async actualizar(usuario, cambios, textoExito) {
    try {
      await api.patch(`/admin/usuarios/${usuario.id}`, cambios);
      Ui.toast(textoExito, 'exito');
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
    await this.cargar();
  }

  async borrar(usuario) {
    if (!(await Ui.confirmar(`¿Eliminar a ${usuario.nombre}? Solo se puede si no tiene tickets.`))) return;
    try {
      await api.delete(`/admin/usuarios/${usuario.id}`);
      Ui.toast(`${usuario.nombre} eliminado`, 'exito');
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
    await this.cargar();
  }

  crearFila(usuario) {
    const el = PaginaUsuarios.el;
    const esYo = Number(usuario.id) === Number(this.sesion?.id);
    const tr = el('tr');
    if (!usuario.activo) tr.style.opacity = '0.6';

    const quien = el('td');
    quien.append(el('strong', '', usuario.nombre), el('br'), el('small', '', usuario.correo));

    const rol = el('select');
    rol.setAttribute('aria-label', `Rol de ${usuario.nombre}`);
    for (const [valor, texto] of [['USUARIO', 'Usuario'], ['ADMIN', 'Admin']]) {
      const opcion = el('option', '', texto);
      opcion.value = valor;
      rol.appendChild(opcion);
    }
    rol.value = usuario.rol;
    rol.disabled = esYo;
    rol.addEventListener('change', () => this.actualizar(usuario, { rol: rol.value }, `Rol de ${usuario.nombre}: ${rol.selectedOptions[0].textContent}`));
    const celdaRol = el('td');
    celdaRol.appendChild(rol);

    const activo = el('input');
    activo.type = 'checkbox';
    activo.checked = usuario.activo;
    activo.disabled = esYo;
    activo.setAttribute('aria-label', `Cuenta de ${usuario.nombre} activa`);
    activo.addEventListener('change', () =>
      this.actualizar(usuario, { activo: activo.checked }, `${usuario.nombre} ${activo.checked ? 'activado' : 'desactivado'}`)
    );
    const celdaActivo = el('td');
    const etiqueta = el('label', 'campo--check');
    etiqueta.append(activo, document.createTextNode(usuario.activo ? ' Activo' : ' Inactivo'));
    celdaActivo.appendChild(etiqueta);

    const acciones = el('td');
    acciones.append(
      PaginaUsuarios.botonIcono('editar', `Editar a ${usuario.nombre}`, () => this.empezarEdicion(usuario)),
      PaginaUsuarios.botonIcono('basura', `Eliminar a ${usuario.nombre}`, () => this.borrar(usuario), esYo || usuario.total_incidentes > 0)
    );

    tr.append(quien, el('td', '', usuario.area), celdaRol, celdaActivo, el('td', '', usuario.total_incidentes), acciones);
    return tr;
  }

  async cargar() {
    Ui.loader(this.mensaje, 'Cargando usuarios…');
    try {
      const { data } = await api.get('/admin/usuarios');
      this.mensaje.replaceChildren();
      this.filas.replaceChildren(...data.map((usuario) => this.crearFila(usuario)));
      this.resumen.textContent = `${data.filter((u) => u.activo).length} activos de ${data.length}`;
      if (data.length === 0) Ui.estadoVacio(this.mensaje, 'No hay usuarios.');
    } catch (error) {
      Ui.toast(error.message, 'error');
      Ui.estadoVacio(this.mensaje, 'No se pudieron cargar los usuarios.');
    }
  }

  empezarEdicion(usuario) {
    const form = this.form;
    this.editando = usuario;
    this.tituloForm.textContent = `Editar a ${usuario.nombre}`;
    this.btnGuardar.textContent = 'Guardar cambios';
    this.btnCancelar.hidden = false;
    form.elements.nombre.value = usuario.nombre;
    form.elements.correo.value = usuario.correo;
    form.elements.correo.disabled = true; // el correo identifica la cuenta y no se cambia
    form.elements.area.value = usuario.area;
    form.elements.rol.value = usuario.rol;
    form.elements.password.value = '';
    form.elements.password.placeholder = 'Déjala vacía para no cambiarla';
    Validaciones.mostrarErrores(form, {});
    form.scrollIntoView({ behavior: 'smooth' });
  }

  terminarEdicion() {
    this.editando = null;
    this.form.reset();
    this.form.elements.correo.disabled = false;
    this.form.elements.password.placeholder = '';
    this.tituloForm.textContent = 'Agregar usuario';
    this.btnGuardar.textContent = 'Agregar usuario';
    this.btnCancelar.hidden = true;
    Validaciones.mostrarErrores(this.form, {});
  }

  validar(datos) {
    const errores = {};
    if ((datos.nombre || '').trim().length < 3) errores.nombre = 'El nombre debe tener al menos 3 caracteres.';
    if (!this.editando && !/^\S+@\S+\.\S+$/.test(datos.correo || '')) errores.correo = 'Ingresa un correo válido.';
    if ((datos.area || '').trim().length < 2) errores.area = 'El área es obligatoria.';
    const clave = datos.password || '';
    if ((!this.editando || clave) && (clave.length < 6 || clave.length > 72)) errores.password = 'La contraseña debe tener entre 6 y 72 caracteres.';
    return errores;
  }

  async guardar() {
    const datos = Object.fromEntries(new FormData(this.form));
    const errores = this.validar(datos);
    Validaciones.mostrarErrores(this.form, errores);
    if (Object.keys(errores).length > 0) return;

    this.btnGuardar.disabled = true;
    try {
      if (this.editando) {
        const cambios = { nombre: datos.nombre.trim(), area: datos.area.trim() };
        if (Number(this.editando.id) !== Number(this.sesion?.id)) cambios.rol = datos.rol;
        if (datos.password) cambios.password = datos.password;
        await api.patch(`/admin/usuarios/${this.editando.id}`, cambios);
        Ui.toast('Usuario actualizado', 'exito');
      } else {
        await api.post('/admin/usuarios', {
          nombre: datos.nombre.trim(),
          correo: datos.correo.trim(),
          area: datos.area.trim(),
          password: datos.password,
          rol: datos.rol,
        });
        Ui.toast('Usuario agregado', 'exito');
      }
      this.terminarEdicion();
      await this.cargar();
    } catch (error) {
      Validaciones.mostrarErrores(this.form, Validaciones.erroresDelBackend(error.details));
      Ui.toast(error.message, 'error');
    } finally {
      this.btnGuardar.disabled = false;
    }
  }

  async iniciar() {
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.guardar();
    });
    this.btnCancelar.addEventListener('click', () => this.terminarEdicion());

    this.sesion = await Navbar.montar('usuarios');
    if (!this.sesion) return;
    await this.cargar();
  }
}

new PaginaUsuarios().iniciar();
