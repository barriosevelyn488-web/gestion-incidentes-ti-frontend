// [Evelyn · Auth · Sesión del usuario: /auth/me, rol y cierre de sesión]
import { api } from '../api.js';

// Quién está usando la app y a qué páginas puede entrar
export class Sesion {
  // Usuario por defecto cuando el backend tiene AUTH_ENABLED=false (modo abierto)
  static USUARIO_MODO_ABIERTO = { id: null, nombre: 'Soporte TI', area: 'Soporte TI', rol: 'ADMIN' };

  static PAGINA_LOGIN = new URL('../../pages/login.html', import.meta.url).href;
  // [Allison · Diseño PULSO] El ADMIN empieza en el radar y el USUARIO en sus tickets
  static PAGINA_ADMIN = new URL('../../pages/radar.html', import.meta.url).href;
  static PAGINA_USUARIO = new URL('../../pages/mis-tickets.html', import.meta.url).href;

  constructor(cliente) {
    this.api = cliente;
    this.sesionEnCurso = null;
  }

  static esAdmin(usuario) {
    return usuario?.rol === 'ADMIN';
  }

  static paginaInicio(usuario) {
    return Sesion.esAdmin(usuario) ? Sesion.PAGINA_ADMIN : Sesion.PAGINA_USUARIO;
  }

  async pedir() {
    try {
      const { data } = await this.api.get('/auth/me');
      return { authEnabled: data.authEnabled, usuario: data.usuario };
    } catch (error) {
      if (error.code === 'UNAUTHENTICATED') return { authEnabled: true, usuario: null };
      // Un backend sin la ruta /auth/me se trata como modo abierto
      if (error.code === 'NOT_FOUND') return { authEnabled: false, usuario: Sesion.USUARIO_MODO_ABIERTO };
      throw error;
    }
  }

  // Se pide una sola vez por página y se reutiliza
  obtener() {
    if (!this.sesionEnCurso) this.sesionEnCurso = this.pedir();
    return this.sesionEnCurso;
  }

  irAlLogin() {
    if (location.href.startsWith(Sesion.PAGINA_LOGIN)) return;
    location.href = Sesion.PAGINA_LOGIN;
  }

  async cerrar() {
    try {
      await this.api.post('/auth/logout');
    } finally {
      this.sesionEnCurso = null;
      location.href = Sesion.PAGINA_LOGIN;
    }
  }

  // Protege una página: sin sesión va al login; si la página es solo de ADMIN y el rol es USUARIO, va a su inicio
  async proteger({ soloAdmin = false } = {}) {
    const sesion = await this.obtener();
    if (sesion.authEnabled && !sesion.usuario) {
      this.irAlLogin();
      return null;
    }
    if (soloAdmin && !Sesion.esAdmin(sesion.usuario)) {
      location.replace(Sesion.paginaInicio(sesion.usuario));
      return null;
    }
    return sesion.usuario;
  }
}

// Una sola sesión por página
export const gestorSesion = new Sesion(api);
