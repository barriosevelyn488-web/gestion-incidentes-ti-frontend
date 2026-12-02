// [Evelyn · Auth · Lógica de login.html]
import { api } from '../api.js';
import { toast } from '../ui.js';
import { mostrarErrores, erroresDelBackend } from '../utils/validaciones.js';
import { obtenerSesion, paginaInicioSegunRol } from '../utils/sesion.js';
import { MOSTRAR_CUENTAS_DEMO } from '../config.js';

const PASSWORD_DEMO = 'Soporte2026!';
const form = document.getElementById('form-login');
const campoCorreo = document.getElementById('l-correo');
const campoPassword = document.getElementById('l-password');

function validarLogin(datos) {
  const errores = {};
  const correo = datos.correo.trim();
  if (!correo) errores.correo = 'Escribe tu correo.';
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) errores.correo = 'Escribe un correo válido (ej. nombre@empresa.test).';
  if (!datos.password) errores.password = 'Escribe tu contraseña.';
  else if (datos.password.length > 72) errores.password = 'La contraseña tiene como máximo 72 caracteres.';
  return errores;
}

// Si ya hay sesión (o el backend está en modo abierto) no tiene sentido mostrar el login
async function redirigirSiYaEntro() {
  try {
    const sesion = await obtenerSesion();
    if (sesion.usuario) location.replace(paginaInicioSegunRol(sesion.usuario));
  } catch {
    // Backend caído: se queda en el login y el error sale al intentar entrar
  }
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(form));
  const errores = validarLogin(datos);
  mostrarErrores(form, errores);
  if (Object.keys(errores).length > 0) return;

  const boton = form.querySelector('button[type="submit"]');
  boton.disabled = true;
  try {
    const { data } = await api.post('/auth/login', {
      correo: datos.correo.trim(),
      password: datos.password,
    });
    toast(`Bienvenida/o, ${data.usuario.nombre}`, 'exito');
    location.replace(paginaInicioSegunRol(data.usuario));
  } catch (error) {
    if (error.details) mostrarErrores(form, erroresDelBackend(error.details));
    toast(error.message, 'error');
    boton.disabled = false;
  }
});

document.querySelector('.login__demo').hidden = !MOSTRAR_CUENTAS_DEMO;

// Botones "Usar" de las cuentas demo: rellenan el formulario
for (const boton of document.querySelectorAll('[data-correo]')) {
  boton.addEventListener('click', () => {
    campoCorreo.value = boton.dataset.correo;
    campoPassword.value = PASSWORD_DEMO;
    campoPassword.focus();
  });
}

redirigirSiYaEntro();
