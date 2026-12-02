// [Allison · Diseño PULSO · Mis tickets: tarjetas con los incidentes del usuario]
// Con el rol USUARIO, GET /incidentes ya devuelve solo los suyos.
// [Evelyn · Tickets · Enviar a soporte, editar y borrar; estados Sin enviar / En revisión / Demorado / Resuelto]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Navbar } from '../components/navbar.js';
import { Formato } from '../utils/formato.js';
import { Radar } from '../components/radar.js';
import { ChatAsistente } from '../components/chatAsistente.js';
import { ModalRegistro } from '../components/modalRegistro.js';
import { Icono } from '../components/iconos.js';
import { Estados } from '../utils/estados.js';

// Tarjetas con los tickets del usuario y sus acciones
class PaginaMisTickets {
  static ESTADOS = Estados.ESTADOS_USUARIO;

  static el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  static botonIcono(nombreIcono, etiqueta, alHacerClic) {
    const boton = PaginaMisTickets.el('button', 'boton-icono');
    boton.type = 'button';
    boton.title = etiqueta;
    boton.setAttribute('aria-label', etiqueta);
    boton.appendChild(Icono.crear(nombreIcono));
    boton.addEventListener('click', alHacerClic);
    return boton;
  }

  constructor() {
    this.contenedor = document.getElementById('tickets');
    this.mensaje = document.getElementById('mensaje-tickets');
    this.chips = document.getElementById('chips-estado');
    this.modal = null;
    this.chat = null;
    this.tickets = [];
    this.filtro = '';
  }

  pintarContadores() {
    const el = PaginaMisTickets.el;
    const caja = document.getElementById('contadores');
    caja.replaceChildren();
    for (const { nombre, color } of PaginaMisTickets.ESTADOS) {
      const contador = el('div', 'contador-estado');
      const etiqueta = el('span');
      const punto = el('i');
      punto.style.background = color;
      etiqueta.append(punto, document.createTextNode(nombre));
      contador.append(etiqueta, el('b', '', this.tickets.filter((t) => Estados.visible(t) === nombre).length));
      caja.appendChild(contador);
    }
  }

  pintarChips() {
    this.chips.replaceChildren();
    for (const nombre of ['', ...PaginaMisTickets.ESTADOS.map((e) => e.nombre)]) {
      const chip = PaginaMisTickets.el('button', 'chip-filtro', nombre || 'Todos');
      chip.type = 'button';
      chip.setAttribute('aria-pressed', String(nombre === this.filtro));
      chip.addEventListener('click', () => {
        this.filtro = nombre;
        this.pintarChips();
        this.pintarTickets();
      });
      this.chips.appendChild(chip);
    }
  }

  async enviarASoporte(t) {
    try {
      await api.patch(`/incidentes/${t.id}/estado`, { estado: 'En revisión' });
      Ui.toast(`INC-${t.id} enviado a soporte`, 'exito');
      await this.cargar();
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
  }

  async borrar(t) {
    if (!(await Ui.confirmar(`¿Borrar INC-${t.id} "${t.titulo}"? También se borran sus consultas al asistente.`))) return;
    try {
      await api.delete(`/incidentes/${t.id}`);
      Ui.toast(`INC-${t.id} borrado`, 'exito');
      await this.cargar();
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
  }

  crearTicket(t) {
    const el = PaginaMisTickets.el;
    const botonIcono = PaginaMisTickets.botonIcono;
    const estado = Estados.visible(t);
    const tarjeta = el('article', 'ticket');
    const arriba = el('div', 'ticket__arriba');
    arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${t.id}`), el('span', Estados.clase(estado), estado));

    const meta = el('div', 'ticket__meta');
    const punto = el('i');
    punto.style.background = Radar.COLOR_PRIORIDAD[t.prioridad];
    meta.append(punto, el('strong', '', t.prioridad), document.createTextNode(` · ${t.categoria?.nombre ?? '—'} · ${Formato.fechaHora(t.fecha_creacion)}`));

    const acciones = el('div', 'ticket__acciones');
    if (estado === 'Sin enviar') {
      const enviar = el('button', 'btn btn--chico');
      enviar.type = 'button';
      enviar.append(Icono.crear('enviar'), document.createTextNode('Enviar a soporte'));
      enviar.addEventListener('click', () => this.enviarASoporte(t));
      acciones.appendChild(enviar);
    } else {
      acciones.appendChild(el('span', 'ticket__enviado', 'Enviado a soporte'));
    }
    const radar = el('a', 'boton-icono');
    radar.href = `radar.html?id=${t.id}`;
    radar.title = 'Ver en el radar';
    radar.setAttribute('aria-label', `Ver INC-${t.id} en el radar`);
    radar.appendChild(Icono.crear('radar'));
    acciones.append(
      botonIcono('chispa', `Preguntar al asistente por INC-${t.id}`, () => this.chat.abrir(t)),
      radar,
      botonIcono('editar', `Editar INC-${t.id}`, () => this.modal?.editar(t)),
      botonIcono('basura', `Borrar INC-${t.id}`, () => this.borrar(t))
    );

    tarjeta.append(arriba, el('h3', '', t.titulo), el('p', '', t.descripcion), meta, acciones);
    return tarjeta;
  }

  pintarTickets() {
    const lista = this.tickets.filter((t) => !this.filtro || Estados.visible(t) === this.filtro);
    this.contenedor.replaceChildren(...lista.map((t) => this.crearTicket(t)));
    if (lista.length === 0) Ui.estadoVacio(this.mensaje, this.filtro ? `No tienes tickets en "${this.filtro}".` : 'Todavía no has reportado incidentes. Usa "+ Nuevo incidente".');
    else this.mensaje.replaceChildren();
  }

  async cargar() {
    Ui.loader(this.mensaje, 'Cargando tus tickets…');
    try {
      const { data } = await api.get('/incidentes', { limit: 100 }, 'incidentes-lista');
      this.tickets = data;
      this.pintarContadores();
      this.pintarChips();
      this.pintarTickets();
    } catch (error) {
      Ui.toast(error.message, 'error');
      Ui.estadoVacio(this.mensaje, 'No se pudieron cargar tus tickets.');
    }
  }

  async iniciar() {
    this.chat = ChatAsistente.montar();
    const usuario = await Navbar.montar('mis-tickets');
    if (!usuario) return;
    document.getElementById('quien').textContent = `${usuario.nombre} · ${usuario.area ?? ''} — soporte actualiza el estado desde su tablero.`;
    const { data: categorias } = await api.get('/categorias', null, 'categorias');
    this.modal = new ModalRegistro({
      categorias,
      usuario,
      alRegistrar: async (creado) => { await this.cargar(); this.chat.abrir(creado); },
      alEditar: () => this.cargar(),
    });
    await this.cargar();
    document.getElementById('btn-nuevo').addEventListener('click', () => this.modal.abrir());
  }
}

new PaginaMisTickets().iniciar();
