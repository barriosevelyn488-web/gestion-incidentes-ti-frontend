// [Allison · Diseño PULSO · Radar de incidentes]
import { api } from '../api.js';
import { Estados } from '../utils/estados.js';
import { Ui } from '../ui.js';
import { Navbar } from '../components/navbar.js';
import { Formato } from '../utils/formato.js';
import { Radar } from '../components/radar.js';
import { ChatAsistente } from '../components/chatAsistente.js';
import { ModalRegistro } from '../components/modalRegistro.js';
import { Icono } from '../components/iconos.js';

const mensaje = document.getElementById('mensaje-radar');
const contenido = document.getElementById('contenido-radar');
const svg = document.getElementById('radar');
const ficha = document.getElementById('ficha');
const lista = document.getElementById('lista-visibles');
const chips = document.getElementById('chips-categorias');

let categorias = [];
let incidentes = [];
let categoriaActiva = '';
let seleccionado = null;
let modal = null;
const chat = ChatAsistente.montar();

function el(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

// Los más urgentes primero; si empatan, el más nuevo
function porUrgencia(a, b) {
  return Radar.ANILLO[a.prioridad] - Radar.ANILLO[b.prioridad] || b.id - a.id;
}

function visibles() {
  return incidentes.filter((i) => !categoriaActiva || i.categoria?.nombre === categoriaActiva).sort(porUrgencia);
}

function pintarChips() {
  chips.replaceChildren();
  for (const nombre of ['', ...categorias.map((c) => c.nombre)]) {
    const chip = el('button', 'chip-filtro', nombre ? nombre.replace(' informáticos', '') : 'Todas');
    chip.type = 'button';
    chip.setAttribute('aria-pressed', String(nombre === categoriaActiva));
    chip.addEventListener('click', () => {
      categoriaActiva = nombre;
      const lista = visibles();
      if (!lista.some((i) => i.id === seleccionado?.id)) seleccionado = lista[0] ?? null;
      pintarTodo();
    });
    chips.appendChild(chip);
  }
}

function dato(etiqueta, valor, color) {
  const caja = el('div', 'dato');
  const b = el('b', '', valor);
  if (color) b.style.color = color;
  caja.append(el('small', '', etiqueta), b);
  return caja;
}

function pintarFicha() {
  ficha.replaceChildren();
  if (!seleccionado) {
    ficha.appendChild(el('p', 'subtitulo', 'No hay incidentes en esta categoría.'));
    return;
  }
  const i = seleccionado;
  const datos = el('div', 'ficha__datos');
  datos.append(
    dato('Prioridad', i.prioridad, i.prioridad === 'Baja' ? '#6366f1' : Radar.COLOR_PRIORIDAD[i.prioridad]),
    dato('Estado', Estados.visible(i)),
    dato('Responsable', i.usuario?.nombre ?? '—'),
    dato('Creado', Formato.fechaHora(i.fecha_creacion)),
  );

  const preguntar = el('button', 'btn btn--grande btn--ancho');
  preguntar.type = 'button';
  preguntar.append(Icono.crear('chispa'), document.createTextNode('Preguntar al asistente RAG'));
  preguntar.addEventListener('click', () => chat.abrir(i));

  const detalle = el('a', 'enlace-suave', 'Ver detalle e historial →');
  detalle.href = `incidente.html?id=${i.id}`;

  ficha.append(
    el('span', 'ficha__codigo', `INC-${i.id} · ${i.categoria?.nombre ?? 'Sin categoría'}`),
    el('h2', 'ficha__titulo', i.titulo),
    el('p', 'ficha__descripcion', i.descripcion || 'Sin descripción.'),
    datos, preguntar, detalle,
  );
}

function pintarLista(lista_) {
  lista.replaceChildren();
  document.getElementById('total-visibles').textContent = lista_.length;
  for (const i of lista_) {
    const li = el('li');
    const boton = el('button', `visible${i.id === seleccionado?.id ? ' visible--elegido' : ''}`);
    boton.type = 'button';
    const punto = el('i');
    punto.style.background = Radar.COLOR_PRIORIDAD[i.prioridad];
    const titulo = el('span', 'visible__titulo', i.titulo);
    boton.append(punto, titulo, el('small', '', Estados.visible(i)));
    boton.addEventListener('click', () => elegir(i));
    li.appendChild(boton);
    lista.appendChild(li);
  }
}

function elegir(incidente) {
  seleccionado = incidente;
  chat.elegir(incidente);
  pintarTodo();
}

function pintarTodo() {
  const lista_ = visibles();
  [...chips.children].forEach((chip, n) => chip.setAttribute('aria-pressed', String((n === 0 ? '' : categorias[n - 1].nombre) === categoriaActiva)));
  Radar.dibujar(svg, { categorias, incidentes: lista_, seleccionado: seleccionado?.id, categoriaActiva, alElegir: elegir });
  pintarFicha();
  pintarLista(lista_);
}

async function cargar() {
  Ui.loader(mensaje, 'Cargando el radar…');
  try {
    // [Evelyn · Tickets] GET /incidentes/radar: tickets activos (USUARIO: los suyos; ADMIN: todos)
    const [cats, radar] = await Promise.all([
      api.get('/categorias', null, 'categorias'),
      api.get('/incidentes/radar'),
    ]);
    categorias = cats.data;
    incidentes = radar.data.items;
    mensaje.replaceChildren();
    if (incidentes.length === 0) {
      Ui.estadoVacio(mensaje, 'No hay incidentes activos. ¡Todo en calma!');
      contenido.hidden = true;
      return;
    }
    contenido.hidden = false;
    const pedido = Number(new URLSearchParams(location.search).get('id')) || null;
    const buscado = seleccionado?.id ?? pedido;
    seleccionado = incidentes.find((i) => i.id === buscado) ?? [...incidentes].sort(porUrgencia)[0];
    chat.elegir(seleccionado);
    pintarChips();
    pintarTodo();
  } catch (error) {
    Ui.toast(error.message, 'error');
    Ui.estadoVacio(mensaje, 'No se pudo cargar el radar.');
  }
}

async function iniciar() {
  const usuario = await Navbar.montar('radar');
  if (!usuario) return;
  await cargar();
  document.getElementById('btn-nuevo').addEventListener('click', () => {
    if (!modal) {
      modal = new ModalRegistro({
        categorias,
        usuario,
        alRegistrar: async (creado) => {
          seleccionado = creado;
          await cargar();
          chat.abrir(creado);
        },
      });
    }
    modal.abrir();
  });
}

iniciar();
