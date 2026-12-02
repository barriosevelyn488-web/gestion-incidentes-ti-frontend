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

// Pantalla del radar: chips de categoría, radar, ficha y lista de visibles
class PaginaRadar {
  static el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  // Los más urgentes primero; si empatan, el más nuevo
  static porUrgencia(a, b) {
    return Radar.ANILLO[a.prioridad] - Radar.ANILLO[b.prioridad] || b.id - a.id;
  }

  static dato(etiqueta, valor, color) {
    const el = PaginaRadar.el;
    const caja = el('div', 'dato');
    const b = el('b', '', valor);
    if (color) b.style.color = color;
    caja.append(el('small', '', etiqueta), b);
    return caja;
  }

  constructor() {
    this.mensaje = document.getElementById('mensaje-radar');
    this.contenido = document.getElementById('contenido-radar');
    this.svg = document.getElementById('radar');
    this.ficha = document.getElementById('ficha');
    this.lista = document.getElementById('lista-visibles');
    this.chips = document.getElementById('chips-categorias');
    this.categorias = [];
    this.incidentes = [];
    this.categoriaActiva = '';
    this.seleccionado = null;
    this.modal = null;
    this.chat = null;
  }

  visibles() {
    return this.incidentes
      .filter((i) => !this.categoriaActiva || i.categoria?.nombre === this.categoriaActiva)
      .sort(PaginaRadar.porUrgencia);
  }

  pintarChips() {
    this.chips.replaceChildren();
    for (const nombre of ['', ...this.categorias.map((c) => c.nombre)]) {
      const chip = PaginaRadar.el('button', 'chip-filtro', nombre ? nombre.replace(' informáticos', '') : 'Todas');
      chip.type = 'button';
      chip.setAttribute('aria-pressed', String(nombre === this.categoriaActiva));
      chip.addEventListener('click', () => {
        this.categoriaActiva = nombre;
        const lista = this.visibles();
        if (!lista.some((i) => i.id === this.seleccionado?.id)) this.seleccionado = lista[0] ?? null;
        this.pintarTodo();
      });
      this.chips.appendChild(chip);
    }
  }

  pintarFicha() {
    const el = PaginaRadar.el;
    const dato = PaginaRadar.dato;
    this.ficha.replaceChildren();
    if (!this.seleccionado) {
      this.ficha.appendChild(el('p', 'subtitulo', 'No hay incidentes en esta categoría.'));
      return;
    }
    const i = this.seleccionado;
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
    preguntar.addEventListener('click', () => this.chat.abrir(i));

    const detalle = el('a', 'enlace-suave', 'Ver detalle e historial →');
    detalle.href = `incidente.html?id=${i.id}`;

    this.ficha.append(
      el('span', 'ficha__codigo', `INC-${i.id} · ${i.categoria?.nombre ?? 'Sin categoría'}`),
      el('h2', 'ficha__titulo', i.titulo),
      el('p', 'ficha__descripcion', i.descripcion || 'Sin descripción.'),
      datos, preguntar, detalle,
    );
  }

  pintarLista(visibles) {
    const el = PaginaRadar.el;
    this.lista.replaceChildren();
    document.getElementById('total-visibles').textContent = visibles.length;
    for (const i of visibles) {
      const li = el('li');
      const boton = el('button', `visible${i.id === this.seleccionado?.id ? ' visible--elegido' : ''}`);
      boton.type = 'button';
      const punto = el('i');
      punto.style.background = Radar.COLOR_PRIORIDAD[i.prioridad];
      const titulo = el('span', 'visible__titulo', i.titulo);
      boton.append(punto, titulo, el('small', '', Estados.visible(i)));
      boton.addEventListener('click', () => this.elegir(i));
      li.appendChild(boton);
      this.lista.appendChild(li);
    }
  }

  elegir(incidente) {
    this.seleccionado = incidente;
    this.chat.elegir(incidente);
    this.pintarTodo();
  }

  pintarTodo() {
    const visibles = this.visibles();
    [...this.chips.children].forEach((chip, n) => chip.setAttribute('aria-pressed', String((n === 0 ? '' : this.categorias[n - 1].nombre) === this.categoriaActiva)));
    Radar.dibujar(this.svg, {
      categorias: this.categorias,
      incidentes: visibles,
      seleccionado: this.seleccionado?.id,
      categoriaActiva: this.categoriaActiva,
      alElegir: (incidente) => this.elegir(incidente),
    });
    this.pintarFicha();
    this.pintarLista(visibles);
  }

  async cargar() {
    Ui.loader(this.mensaje, 'Cargando el radar…');
    try {
      // [Evelyn · Tickets] GET /incidentes/radar: tickets activos (USUARIO: los suyos; ADMIN: todos)
      const [cats, radar] = await Promise.all([
        api.get('/categorias', null, 'categorias'),
        api.get('/incidentes/radar'),
      ]);
      this.categorias = cats.data;
      this.incidentes = radar.data.items;
      this.mensaje.replaceChildren();
      if (this.incidentes.length === 0) {
        Ui.estadoVacio(this.mensaje, 'No hay incidentes activos. ¡Todo en calma!');
        this.contenido.hidden = true;
        return;
      }
      this.contenido.hidden = false;
      const pedido = Number(new URLSearchParams(location.search).get('id')) || null;
      const buscado = this.seleccionado?.id ?? pedido;
      this.seleccionado = this.incidentes.find((i) => i.id === buscado) ?? [...this.incidentes].sort(PaginaRadar.porUrgencia)[0];
      this.chat.elegir(this.seleccionado);
      this.pintarChips();
      this.pintarTodo();
    } catch (error) {
      Ui.toast(error.message, 'error');
      Ui.estadoVacio(this.mensaje, 'No se pudo cargar el radar.');
    }
  }

  abrirRegistro(usuario) {
    if (!this.modal) {
      this.modal = new ModalRegistro({
        categorias: this.categorias,
        usuario,
        alRegistrar: async (creado) => {
          this.seleccionado = creado;
          await this.cargar();
          this.chat.abrir(creado);
        },
      });
    }
    this.modal.abrir();
  }

  async iniciar() {
    this.chat = ChatAsistente.montar();
    const usuario = await Navbar.montar('radar');
    if (!usuario) return;
    await this.cargar();
    document.getElementById('btn-nuevo').addEventListener('click', () => this.abrirRegistro(usuario));
  }
}

new PaginaRadar().iniciar();
