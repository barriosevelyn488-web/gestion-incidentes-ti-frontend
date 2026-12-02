// [Evelyn · Auth · Lógica de login.html]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Validaciones } from '../utils/validaciones.js';
import { Sesion, gestorSesion } from '../utils/sesion.js';

// Pantalla de inicio de sesión
class PaginaLogin {
  constructor() {
    this.form = document.getElementById('form-login');
  }

  static validar(datos) {
    const errores = {};
    const correo = datos.correo.trim();
    if (!correo) errores.correo = 'Escribe tu correo.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) errores.correo = 'Escribe un correo válido (ej. nombre@empresa.test).';
    if (!datos.password) errores.password = 'Escribe tu contraseña.';
    else if (datos.password.length > 72) errores.password = 'La contraseña tiene como máximo 72 caracteres.';
    return errores;
  }

  // Si ya hay sesión (o el backend está en modo abierto) no tiene sentido mostrar el login
  async redirigirSiYaEntro() {
    try {
      const sesion = await gestorSesion.obtener();
      if (sesion.usuario) location.replace(Sesion.paginaInicio(sesion.usuario));
    } catch {
      // Backend caído: se queda en el login y el error sale al intentar entrar
    }
  }

  async entrar() {
    const datos = Object.fromEntries(new FormData(this.form));
    const errores = PaginaLogin.validar(datos);
    Validaciones.mostrarErrores(this.form, errores);
    if (Object.keys(errores).length > 0) return;

    const boton = this.form.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
      const { data } = await api.post('/auth/login', {
        correo: datos.correo.trim(),
        password: datos.password,
      });
      Ui.toast(`Bienvenida/o, ${data.usuario.nombre}`, 'exito');
      location.replace(Sesion.paginaInicio(data.usuario));
    } catch (error) {
      if (error.details) Validaciones.mostrarErrores(this.form, Validaciones.erroresDelBackend(error.details));
      Ui.toast(error.message, 'error');
      boton.disabled = false;
    }
  }

  iniciar() {
    this.form.addEventListener('submit', (e) => {
      e.preventDefault();
      this.entrar();
    });
    this.redirigirSiYaEntro();
  }
}

new PaginaLogin().iniciar();
