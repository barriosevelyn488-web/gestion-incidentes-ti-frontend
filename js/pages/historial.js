// [Evelyn · Tickets · Historial de asistencias: GET /consultas (USUARIO: las suyas; ADMIN: todas)]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Navbar } from '../components/navbar.js';
import { Formato } from '../utils/formato.js';

const lista = document.getElementById('historial');
const mensaje = document.getElementById('mensaje-historial');
const CLASE_CONSULTA = { Respondida: 'resuelto', 'Sin resultados': 'abierto', Error: 'demorado', Pendiente: 'sin-enviar' };

function el(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function estrellas(puntuacion) {
  const caja = el('span', 'historial__estrellas');
  caja.setAttribute('aria-label', puntuacion ? `Calificada con ${puntuacion} de 5` : 'Sin calificar');
  for (let i = 1; i <= 5; i += 1) caja.appendChild(el('span', i <= (puntuacion ?? 0) ? 'llena' : '', '★'));
  return caja;
}

function crearItem(consulta) {
  const li = el('li', 'historial__item');
  const enlace = el('a', 'historial__titulo');
  enlace.href = `incidente.html?id=${consulta.incidente.id}`;
  enlace.append(el('span', 'tarjeta-ticket__codigo', `INC-${consulta.incidente.id}`), document.createTextNode(` ${consulta.incidente.titulo}`));
  li.append(
    el('time', 'historial__fecha', Formato.fechaHora(consulta.fecha_consulta)),
    enlace,
    el('span', `estado-pill estado-pill--${CLASE_CONSULTA[consulta.estado] ?? 'cerrado'}`, consulta.estado),
    estrellas(consulta.puntuacion)
  );
  return li;
}

async function iniciar() {
  const usuario = await Navbar.montar('historial');
  if (!usuario) return;
  Ui.loader(mensaje, 'Cargando el historial…');
  try {
    const { data } = await api.get('/consultas', { limit: 100 });
    mensaje.replaceChildren();
    lista.replaceChildren(...data.map(crearItem));
    if (data.length === 0) Ui.estadoVacio(mensaje, 'Todavía no has consultado al asistente.');
  } catch (error) {
    Ui.toast(error.message, 'error');
    Ui.estadoVacio(mensaje, 'No se pudo cargar el historial.');
  }
}

iniciar();
