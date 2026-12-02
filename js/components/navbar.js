// [Allison · T10 · Menú superior con la página activa] [Evelyn · Auth · menú por rol y cierre de sesión]
// [Allison · Diseño PULSO · encabezado con logo, pestañas en píldora e iniciales del usuario]
import { Sesion, gestorSesion } from '../utils/sesion.js';
import { Icono } from './iconos.js';
import { ChatAsistente } from './chatAsistente.js';

// Menú superior: marca, enlaces según el rol y zona del usuario
export class Navbar {
  // soloAdmin: el rol USUARIO no ve el enlace ni puede entrar a la página
  // soloUsuario: solo lo ve el rol USUARIO (el ADMIN tiene el tablero y la tabla)
  // ocultoUsuario: el USUARIO puede entrar (por ejemplo al detalle), pero no sale en su menú
  static enlaces = [
    { id: 'radar', texto: 'Radar', icono: 'radar', ruta: '../../pages/radar.html' },
    { id: 'tablero', texto: 'Tablero', icono: 'tablero', ruta: '../../pages/tablero.html', soloAdmin: true },
    { id: 'mis-tickets', texto: 'Mis tickets', icono: 'tickets', ruta: '../../pages/mis-tickets.html', soloUsuario: true },
    { id: 'incidentes', texto: 'Incidentes', icono: 'lista', ruta: '../../pages/incidentes.html', ocultoUsuario: true },
    { id: 'usuarios', texto: 'Usuarios', icono: 'usuarios', ruta: '../../pages/usuarios.html', soloAdmin: true },
    // [Evelyn · Tickets] Análisis en solo lectura también para el usuario (totales globales)
    { id: 'dashboard', texto: 'Análisis', icono: 'analisis', ruta: '../../index.html' },
    { id: 'historial', texto: 'Historial', icono: 'historial', ruta: '../../pages/historial.html' },
    { id: 'conocimiento', texto: 'Conocimiento', icono: 'libro', ruta: '../../pages/conocimiento.html', soloAdmin: true },
  ];

  static crearEnlace(enlace, activa) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = new URL(enlace.ruta, import.meta.url).href;
    const texto = document.createElement('span');
    texto.textContent = enlace.texto;
    a.append(Icono.crear(enlace.icono), texto);
    if (enlace.id === activa) {
      a.classList.add('activo');
      a.setAttribute('aria-current', 'page');
    }
    li.appendChild(a);
    return li;
  }

  static crearMarca() {
    const marca = document.createElement('a');
    marca.className = 'marca';
    marca.href = new URL('../../pages/radar.html', import.meta.url).href;
    const logo = document.createElement('span');
    logo.className = 'marca__logo';
    logo.appendChild(Icono.crear('pulso'));
    const textos = document.createElement('span');
    const nombre = document.createElement('strong');
    nombre.textContent = 'Incidentes TI';
    const lema = document.createElement('small');
    lema.textContent = 'Centro inteligente de incidentes tecnológicos';
    textos.append(nombre, lema);
    marca.append(logo, textos);
    return marca;
  }

  static iniciales(nombre) {
    return nombre.split(' ').filter(Boolean).slice(0, 2).map((parte) => parte[0]).join('').toUpperCase();
  }

  static crearZonaUsuario(usuario, authEnabled) {
    const zona = document.createElement('div');
    zona.className = 'navbar__usuario';

    const avatar = document.createElement('span');
    avatar.className = 'avatar';
    avatar.textContent = Navbar.iniciales(usuario.nombre);
    const datos = document.createElement('span');
    datos.className = 'navbar__persona';
    const nombre = document.createElement('strong');
    nombre.textContent = usuario.nombre;
    const rol = document.createElement('small');
    rol.textContent = Sesion.esAdmin(usuario) ? 'Soporte · ADMIN' : `${usuario.area ?? 'Usuario'} · USUARIO`;
    datos.append(nombre, rol);
    zona.append(avatar, datos);

    // En modo abierto (AUTH_ENABLED=false) no hay sesión que cerrar
    if (authEnabled) {
      const boton = document.createElement('button');
      boton.type = 'button';
      boton.className = 'boton-icono navbar__salir';
      boton.setAttribute('aria-label', 'Cerrar sesión');
      boton.title = 'Cerrar sesión';
      boton.appendChild(Icono.crear('salir'));
      boton.addEventListener('click', () => gestorSesion.cerrar());
      zona.appendChild(boton);
    }
    return zona;
  }

  // Enlace para que el teclado salte el menú; el contenido principal recibe el ancla.
  static prepararSalto() {
    const principal = document.querySelector('main');
    if (principal && !principal.id) principal.id = 'contenido';
    principal?.setAttribute('tabindex', '-1');
    const enlace = document.createElement('a');
    enlace.className = 'saltar';
    enlace.href = `#${principal?.id ?? 'contenido'}`;
    enlace.textContent = 'Saltar al contenido';
    return enlace;
  }

  // activa: el id de la página donde estoy, para resaltarla. Devuelve el usuario con sesión.
  static async montar(activa) {
    const header = document.getElementById('navbar');
    const nav = document.createElement('nav');
    nav.className = 'navbar';
    nav.setAttribute('aria-label', 'Menú principal');
    nav.appendChild(Navbar.crearMarca());
    header.replaceChildren(Navbar.prepararSalto(), nav);

    const paginaActual = Navbar.enlaces.find((enlace) => enlace.id === activa);
    let usuario;
    let authEnabled;
    try {
      usuario = await gestorSesion.proteger({ soloAdmin: Boolean(paginaActual?.soloAdmin) });
      if (!usuario) return null;
      ({ authEnabled } = await gestorSesion.obtener());
    } catch {
      // Con la API caída o limitada no se sabe quién es: se avisa y la página no sigue cargando datos.
      const aviso = document.createElement('p');
      aviso.className = 'aviso-sesion';
      aviso.setAttribute('role', 'alert');
      aviso.textContent = 'No se pudo verificar tu sesión. Recarga la página en unos segundos.';
      header.appendChild(aviso);
      return null;
    }
    const lista = document.createElement('ul');
    lista.className = 'navbar__menu';
    for (const enlace of Navbar.enlaces) {
      if (enlace.soloAdmin && !Sesion.esAdmin(usuario)) continue;
      if (enlace.soloUsuario && Sesion.esAdmin(usuario)) continue;
      if (enlace.ocultoUsuario && !Sesion.esAdmin(usuario)) continue;
      lista.appendChild(Navbar.crearEnlace(enlace, activa));
    }

    nav.append(lista, Navbar.crearZonaUsuario(usuario, authEnabled));
    // El asistente vive en el avatar de la esquina, en todas las pantallas con sesión.
    ChatAsistente.montar();
    // En pantallas angostas el menú se desplaza: la página actual debe quedar a la vista.
    lista.querySelector('[aria-current="page"]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
    return usuario;
  }
}
