// [Allison · T10 · Menú superior con la página activa] [Evelyn · Auth · menú por rol y cierre de sesión]
import { obtenerSesion, protegerPagina, cerrarSesion, esAdmin } from '../utils/sesion.js';

// soloAdmin: el rol USUARIO no ve el enlace ni puede entrar a la página
const enlaces = [
  { id: 'dashboard', texto: 'Dashboard', ruta: '../../index.html', soloAdmin: true },
  { id: 'incidentes', texto: 'Incidentes', textoUsuario: 'Mis incidentes', ruta: '../../pages/incidentes.html' },
  { id: 'conocimiento', texto: 'Base de conocimiento', ruta: '../../pages/conocimiento.html', soloAdmin: true },
  { id: 'asistente', texto: 'Asistente IA', ruta: '../../pages/asistente.html' },
];

function crearEnlace(enlace, activa, usuario) {
  const li = document.createElement('li');
  const a = document.createElement('a');
  a.href = new URL(enlace.ruta, import.meta.url).href;
  a.textContent = enlace.texto;
  if (enlace.textoUsuario && !esAdmin(usuario)) a.textContent = enlace.textoUsuario;
  if (enlace.id === activa) {
    a.classList.add('activo');
    a.setAttribute('aria-current', 'page');
  }
  li.appendChild(a);
  return li;
}

function crearZonaUsuario(usuario, authEnabled) {
  const zona = document.createElement('div');
  zona.className = 'navbar__usuario';

  const nombre = document.createElement('span');
  nombre.textContent = `${usuario.nombre} · ${usuario.rol}`;
  zona.appendChild(nombre);

  // En modo abierto (AUTH_ENABLED=false) no hay sesión que cerrar
  if (authEnabled) {
    const boton = document.createElement('button');
    boton.type = 'button';
    boton.className = 'btn btn--secundario navbar__salir';
    boton.textContent = 'Cerrar sesión';
    boton.addEventListener('click', cerrarSesion);
    zona.appendChild(boton);
  }
  return zona;
}

// activa: el id de la página donde estoy, para resaltarla
export async function navbar(activa) {
  const header = document.getElementById('navbar');
  const nav = document.createElement('nav');
  nav.className = 'navbar';
  nav.setAttribute('aria-label', 'Menú principal');

  const marca = document.createElement('span');
  marca.className = 'navbar__marca';
  marca.textContent = 'Incidentes TI';
  nav.appendChild(marca);
  header.replaceChildren(nav);

  const paginaActual = enlaces.find((enlace) => enlace.id === activa);
  const usuario = await protegerPagina({ soloAdmin: Boolean(paginaActual?.soloAdmin) });
  if (!usuario) return;

  const { authEnabled } = await obtenerSesion();
  const lista = document.createElement('ul');
  lista.className = 'navbar__menu';
  for (const enlace of enlaces) {
    if (enlace.soloAdmin && !esAdmin(usuario)) continue;
    lista.appendChild(crearEnlace(enlace, activa, usuario));
  }

  nav.append(lista, crearZonaUsuario(usuario, authEnabled));
}
