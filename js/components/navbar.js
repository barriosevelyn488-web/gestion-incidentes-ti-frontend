// [Allison · T10 · Menú superior con la página activa]
const enlaces = [
  { id: 'dashboard', texto: 'Dashboard', ruta: '../../index.html' },
  { id: 'incidentes', texto: 'Incidentes', ruta: '../../pages/incidentes.html' },
  { id: 'conocimiento', texto: 'Base de conocimiento', ruta: '../../pages/conocimiento.html' },
  { id: 'asistente', texto: 'Asistente IA', ruta: '../../pages/asistente.html' },
];

// activa: el id de la página donde estoy, para resaltarla
export function navbar(activa) {
  const header = document.getElementById('navbar');
  const nav = document.createElement('nav');
  nav.className = 'navbar';
  nav.setAttribute('aria-label', 'Menú principal');

  const marca = document.createElement('span');
  marca.className = 'navbar__marca';
  marca.textContent = 'Incidentes TI';

  const lista = document.createElement('ul');
  lista.className = 'navbar__menu';

  for (const enlace of enlaces) {
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = new URL(enlace.ruta, import.meta.url).href;
    a.textContent = enlace.texto;
    if (enlace.id === activa) {
      a.classList.add('activo');
      a.setAttribute('aria-current', 'page');
    }
    li.appendChild(a);
    lista.appendChild(li);
  }

  nav.append(marca, lista);
  header.replaceChildren(nav);
}
