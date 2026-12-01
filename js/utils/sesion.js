// [Evelyn · Auth · Sesión del usuario: /auth/me, rol y cierre de sesión]
import { api } from '../api.js';

// Usuario por defecto cuando el backend tiene AUTH_ENABLED=false (modo abierto)
const USUARIO_MODO_ABIERTO = { id: null, nombre: 'Soporte TI', area: 'Soporte TI', rol: 'ADMIN' };

const PAGINA_LOGIN = new URL('../../pages/login.html', import.meta.url).href;
// [Allison · Diseño PULSO] El ADMIN empieza en el radar y el USUARIO en sus tickets
const PAGINA_ADMIN = new URL('../../pages/radar.html', import.meta.url).href;
const PAGINA_USUARIO = new URL('../../pages/mis-tickets.html', import.meta.url).href;

let sesionEnCurso = null;

async function pedirSesion() {
  try {
    const { data } = await api.get('/auth/me');
    return { authEnabled: data.authEnabled, usuario: data.usuario };
  } catch (error) {
    if (error.code === 'UNAUTHENTICATED') return { authEnabled: true, usuario: null };
    // Un backend sin la ruta /auth/me se trata como modo abierto
    if (error.code === 'NOT_FOUND') return { authEnabled: false, usuario: USUARIO_MODO_ABIERTO };
    throw error;
  }
}

// Se pide una sola vez por página y se reutiliza
export function obtenerSesion() {
  if (!sesionEnCurso) sesionEnCurso = pedirSesion();
  return sesionEnCurso;
}

export function esAdmin(usuario) {
  return usuario?.rol === 'ADMIN';
}

export function paginaInicioSegunRol(usuario) {
  if (esAdmin(usuario)) return PAGINA_ADMIN;
  return PAGINA_USUARIO;
}

export function irAlLogin() {
  if (location.href.startsWith(PAGINA_LOGIN)) return;
  location.href = PAGINA_LOGIN;
}

export async function cerrarSesion() {
  try {
    await api.post('/auth/logout');
  } finally {
    sesionEnCurso = null;
    location.href = PAGINA_LOGIN;
  }
}

// Protege una página: sin sesión va al login; si la página es solo de ADMIN y el rol es USUARIO, va a su inicio
export async function protegerPagina({ soloAdmin = false } = {}) {
  const sesion = await obtenerSesion();
  if (sesion.authEnabled && !sesion.usuario) {
    irAlLogin();
    return null;
  }
  if (soloAdmin && !esAdmin(sesion.usuario)) {
    location.replace(paginaInicioSegunRol(sesion.usuario));
    return null;
  }
  return sesion.usuario;
}
