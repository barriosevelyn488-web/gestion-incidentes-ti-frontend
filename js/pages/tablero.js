// [Allison · Diseño PULSO · Tablero kanban: una columna por estado; mover = PATCH /incidentes/:id/estado]
// [Evelyn · Tickets · Datos de GET /incidentes/tablero: solo tickets enviados a soporte, 3 columnas y KPIs]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Navbar } from '../components/navbar.js';
import { Formato } from '../utils/formato.js';
import { Radar } from '../components/radar.js';
import { ModalRegistro } from '../components/modalRegistro.js';
import { ChatAsistente } from '../components/chatAsistente.js';
import { Estados } from '../utils/estados.js';

// Tablero kanban de soporte: columnas, tarjetas y registro de cambios
class PaginaTablero {
  static ESTADOS = Estados.COLUMNAS_TABLERO;
  // Botones de cada tarjeta: las otras dos columnas (mismas reglas que el backend)
  static MOVER_A = Object.fromEntries(
    PaginaTablero.ESTADOS.map(({ nombre }) => [nombre, PaginaTablero.ESTADOS.map((e) => e.nombre).filter((otro) => otro !== nombre)])
  );

  static el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  constructor() {
    this.columnas = document.getElementById('columnas');
    this.contadores = document.getElementById('contadores');
    this.mensaje = document.getElementById('mensaje-tablero');
    this.listaCambios = document.getElementById('cambios');
    this.chat = null;
    this.modal = null;
    this.arrastrado = null;
  }

  pintarContadores(resumen) {
    const el = PaginaTablero.el;
    const estados = PaginaTablero.ESTADOS;
    this.contadores.replaceChildren();
    const cajas = [
      ['Tickets enviados a soporte', resumen.enviados_soporte, null],
      ['En revisión', resumen.en_revision, estados[0].color],
      ['Demorado', resumen.demorados, estados[1].color],
      ['Resuelto', resumen.resueltos, estados[2].color],
      ['% resueltos', `${resumen.porcentaje_resueltos}%`, null],
    ];
    for (const [texto, valor, color] of cajas) {
      const caja = el('div', 'contador-estado');
      const etiqueta = el('span');
      if (color) {
        const punto = el('i');
        punto.style.background = color;
        etiqueta.appendChild(punto);
      }
      etiqueta.appendChild(document.createTextNode(texto));
      caja.append(etiqueta, el('b', '', valor));
      this.contadores.appendChild(caja);
    }
  }

  crearTarjeta(incidente) {
    const el = PaginaTablero.el;
    const tarjeta = el('article', 'tarjeta-ticket');
    tarjeta.draggable = true;
    tarjeta.style.setProperty('--prioridad', Radar.COLOR_PRIORIDAD[incidente.prioridad]);

    const arriba = el('div', 'tarjeta-ticket__arriba');
    const prioridad = el('span', 'tarjeta-ticket__prioridad');
    const punto = el('i');
    punto.style.background = Radar.COLOR_PRIORIDAD[incidente.prioridad];
    prioridad.append(punto, document.createTextNode(incidente.prioridad));
    arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${incidente.id}`), prioridad);

    const titulo = el('a', '', incidente.titulo);
    titulo.href = `incidente.html?id=${incidente.id}`;
    const datos = el('small', '', `${incidente.usuario?.nombre ?? '—'} · ${incidente.categoria?.nombre ?? '—'} · ${Formato.fecha(incidente.fecha_creacion)}`);

    const mover = el('div', 'tarjeta-ticket__mover');
    for (const destino of PaginaTablero.MOVER_A[incidente.estado] ?? []) {
      const boton = el('button', 'mover', `→ ${destino}`);
      boton.type = 'button';
      boton.addEventListener('click', () => this.cambiarEstado(incidente, destino));
      mover.appendChild(boton);
    }
    const preguntar = el('button', 'mover', 'Asistente');
    preguntar.type = 'button';
    preguntar.addEventListener('click', () => this.chat.abrir(incidente));
    mover.appendChild(preguntar);

    tarjeta.append(arriba, titulo, datos, mover);
    tarjeta.addEventListener('dragstart', (e) => {
      this.arrastrado = incidente;
      tarjeta.classList.add('tarjeta-ticket--arrastrando');
      e.dataTransfer.effectAllowed = 'move';
    });
    tarjeta.addEventListener('dragend', () => tarjeta.classList.remove('tarjeta-ticket--arrastrando'));
    return tarjeta;
  }

  crearColumna({ nombre, color }, columnaDatos) {
    const el = PaginaTablero.el;
    const columna = el('section', 'columna');
    columna.setAttribute('aria-label', `Columna ${nombre}`);
    const cabecera = el('div', 'columna__cabecera');
    const punto = el('i');
    punto.style.background = color;
    cabecera.append(punto, document.createTextNode(nombre), el('span', 'contador-mini', columnaDatos.total));
    columna.appendChild(cabecera);

    for (const incidente of columnaDatos.items) columna.appendChild(this.crearTarjeta(incidente));

    columna.appendChild(el('div', 'columna__pie', 'Arrastra una tarjeta aquí'));

    columna.addEventListener('dragover', (e) => {
      if (!this.arrastrado || this.arrastrado.estado === nombre) return;
      e.preventDefault();
      columna.classList.add('columna--encima');
    });
    columna.addEventListener('dragleave', () => columna.classList.remove('columna--encima'));
    columna.addEventListener('drop', (e) => {
      e.preventDefault();
      columna.classList.remove('columna--encima');
      if (this.arrastrado && this.arrastrado.estado !== nombre) this.cambiarEstado(this.arrastrado, nombre);
      this.arrastrado = null;
    });
    return columna;
  }

  registrarCambio(incidente, nuevoEstado) {
    const el = PaginaTablero.el;
    const hora = new Date().toLocaleTimeString('es-GT', { hour: '2-digit', minute: '2-digit', hour12: false });
    if (this.listaCambios.dataset.vacia !== 'no') {
      this.listaCambios.replaceChildren();
      this.listaCambios.dataset.vacia = 'no';
    }
    const li = el('li');
    li.append(el('time', '', hora), document.createTextNode(`INC-${incidente.id} → ${nuevoEstado} · ${incidente.usuario?.nombre ?? ''}`));
    this.listaCambios.prepend(li);

    // Cómo lo verá el usuario la próxima vez que abra "Mis tickets"
    document.getElementById('texto-usuario').textContent = `${incidente.usuario?.nombre ?? 'El usuario'} verá su ticket INC-${incidente.id} en "${nuevoEstado}" cuando abra Mis tickets.`;
    const vista = el('div', 'vista-usuario');
    const arriba = el('div', 'ticket__arriba');
    arriba.append(el('span', 'tarjeta-ticket__codigo', `INC-${incidente.id}`), el('span', Estados.clase(nuevoEstado), nuevoEstado));
    vista.append(arriba, el('strong', '', incidente.titulo), el('small', '', 'Vista de "Mis tickets" del usuario'));
    document.getElementById('vista-usuario').replaceChildren(vista);
  }

  async cambiarEstado(incidente, nuevoEstado) {
    try {
      await api.patch(`/incidentes/${incidente.id}/estado`, { estado: nuevoEstado }, 'incidente-estado');
      Ui.toast(`INC-${incidente.id} pasó a ${nuevoEstado}`, 'exito');
      this.registrarCambio(incidente, nuevoEstado);
      this.cargar();
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
  }

  async cargar() {
    try {
      const { data } = await api.get('/incidentes/tablero');
      this.mensaje.replaceChildren();
      this.pintarContadores(data.resumen);
      const porEstado = Object.fromEntries(data.columnas.map((c) => [c.estado, c]));
      this.columnas.replaceChildren(...PaginaTablero.ESTADOS.map((estado) => this.crearColumna(estado, porEstado[estado.nombre] ?? { total: 0, items: [] })));
      if (data.resumen.enviados_soporte === 0) {
        Ui.estadoVacio(this.mensaje, 'Todavía no hay tickets enviados a soporte.');
      }
    } catch (error) {
      Ui.toast(error.message, 'error');
      Ui.estadoVacio(this.mensaje, 'No se pudo cargar el tablero.');
    }
  }

  async abrirRegistro(usuario) {
    if (!this.modal) {
      const { data } = await api.get('/categorias', null, 'categorias');
      this.modal = new ModalRegistro({ categorias: data, usuario, alRegistrar: (creado) => { this.cargar(); this.chat.abrir(creado); } });
    }
    this.modal.abrir();
  }

  async iniciar() {
    this.chat = ChatAsistente.montar();
    const usuario = await Navbar.montar('tablero');
    if (!usuario) return;
    await this.cargar();
    document.getElementById('btn-nuevo').addEventListener('click', () => this.abrirRegistro(usuario));
  }
}

new PaginaTablero().iniciar();
