// [Allison · Diseño PULSO · Chat flotante del asistente RAG]
// Usa los mismos endpoints que el detalle: POST /incidentes/:id/asistencia y POST /respuestas/:id/calificacion.
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Formato } from '../utils/formato.js';
import { Icono } from './iconos.js';

// Avatar flotante y panel del chat con el asistente
export class ChatAsistente {
  static ETIQUETA_ESTADO = {
    esperando: 'Esperando',
    buscando: 'Buscando…',
    Respondida: 'Respondida',
    'Sin resultados': 'Sin resultados',
    Error: 'Error',
  };

  static SUGERENCIAS = [
    'Mi Wi-Fi conecta pero no navega',
    'La impresora no imprime',
    'Olvidé mi contraseña',
    'Mi correo no envía mensajes',
  ];

  // El avatar se monta una sola vez por página, aunque lo pidan varias.
  static #instancia = null;

  static montar() {
    if (!ChatAsistente.#instancia) ChatAsistente.#instancia = new ChatAsistente();
    return ChatAsistente.#instancia;
  }

  static el(etiqueta, clase, texto) {
    const nodo = document.createElement(etiqueta);
    if (clase) nodo.className = clase;
    if (texto !== undefined) nodo.textContent = texto;
    return nodo;
  }

  constructor() {
    this.incidente = null;
    this.consultando = false;
    this.crearElementos();
    this.escucharEventos();
    this.saludo();
  }

  crearElementos() {
    const el = ChatAsistente.el;
    // Botón flotante con el globo de ayuda
    this.flotante = el('div', 'bot');
    this.globo = el('span', 'bot__globo', '¿En qué puedo ayudarte?');
    this.boton = el('button', 'bot__boton');
    this.boton.type = 'button';
    this.boton.setAttribute('aria-label', 'Abrir el asistente de Incidentes TI');
    this.boton.appendChild(Icono.crear('robot'));
    this.flotante.append(this.globo, this.boton);

    // Panel del chat
    this.panel = el('aside', 'chat');
    this.panel.setAttribute('role', 'dialog');
    this.panel.setAttribute('aria-label', 'Asistente de Incidentes TI');
    this.panel.hidden = true;

    const cabecera = el('header', 'chat__cabecera');
    const avatar = el('span', 'chat__avatar');
    avatar.appendChild(Icono.crear('robot'));
    const titulos = el('div', 'chat__titulos');
    titulos.append(el('strong', '', 'Asistente de Incidentes TI'), el('small', '', 'Respondo con la base de conocimiento de la empresa'));
    this.estado = el('span', 'chat__estado');
    this.cerrar = el('button', 'boton-icono');
    this.cerrar.type = 'button';
    this.cerrar.setAttribute('aria-label', 'Cerrar el asistente');
    this.cerrar.appendChild(Icono.crear('cerrar'));
    cabecera.append(avatar, titulos, this.estado, this.cerrar);

    this.mensajes = el('div', 'chat__mensajes');
    this.mensajes.setAttribute('aria-live', 'polite');

    this.formulario = el('form', 'chat__escribir');
    this.entrada = el('input');
    this.entrada.name = 'pregunta';
    this.entrada.maxLength = 1000;
    this.entrada.placeholder = 'Escribe tu pregunta…';
    this.entrada.setAttribute('aria-label', 'Escribe tu pregunta para el asistente');
    this.enviar = el('button', 'chat__enviar');
    this.enviar.type = 'submit';
    this.enviar.setAttribute('aria-label', 'Consultar al asistente');
    this.enviar.appendChild(Icono.crear('enviar'));
    this.formulario.append(this.entrada, this.enviar);

    this.panel.append(cabecera, this.mensajes, this.formulario);
    document.body.append(this.panel, this.flotante);
  }

  escucharEventos() {
    // El avatar abre siempre la conversación general, con el saludo; las tarjetas usan abrir().
    this.boton.addEventListener('click', () => {
      if (this.panel.hidden && this.incidente) {
        this.incidente = null;
        this.saludo();
      }
      return this.panel.hidden ? this.abrirPanel() : this.cerrarPanel();
    });
    this.cerrar.addEventListener('click', () => this.cerrarPanel());
    this.panel.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') this.cerrarPanel();
    });
    this.formulario.addEventListener('submit', (e) => {
      e.preventDefault();
      const pregunta = this.entrada.value.trim();
      this.entrada.value = '';
      if (!this.incidente) {
        this.preguntar(pregunta);
        return;
      }
      if (pregunta) this.burbuja(pregunta, 'yo');
      this.consultar(pregunta);
    });
  }

  ponerEstado(clave) {
    this.estado.textContent = ChatAsistente.ETIQUETA_ESTADO[clave] ?? clave;
    this.estado.className = `chat__estado chat__estado--${String(clave).toLowerCase().replace(/\s+/g, '-').replace('…', '')}`;
  }

  burbuja(texto, quien) {
    const b = ChatAsistente.el('div', `burbuja burbuja--${quien}`);
    if (typeof texto === 'string') b.textContent = texto;
    else b.append(...texto);
    this.mensajes.appendChild(b);
    this.mensajes.scrollTop = this.mensajes.scrollHeight;
    return b;
  }

  abrirPanel() {
    this.panel.hidden = false;
    this.globo.hidden = true;
    this.flotante.classList.add('bot--abierto');
    this.entrada.focus();
  }

  cerrarPanel() {
    this.panel.hidden = true;
    this.flotante.classList.remove('bot--abierto');
    this.boton.focus();
  }

  saludo() {
    const el = ChatAsistente.el;
    this.mensajes.replaceChildren();
    if (!this.incidente) {
      this.ponerEstado('esperando');
      this.entrada.placeholder = 'Escribe tu pregunta…';
      this.burbuja('¡Hola! Qué gusto saludarte. Soy el asistente de Incidentes TI. ¿En qué puedo ayudarte hoy? Cuéntame qué está pasando con tu equipo, tu red, tu correo o tus aplicaciones y buscaré la mejor guía en la base de conocimiento de la empresa.', 'ia');
      const sugerencias = el('div', 'chat__sugerencias');
      for (const texto of ChatAsistente.SUGERENCIAS) {
        const chip = el('button', 'chip-filtro', texto);
        chip.type = 'button';
        chip.addEventListener('click', () => this.preguntar(texto));
        sugerencias.appendChild(chip);
      }
      this.mensajes.appendChild(sugerencias);
      return;
    }
    this.entrada.placeholder = 'Pregunta algo más sobre este incidente…';
    const intro = [
      document.createTextNode('¡Hola! Estoy viendo el '),
      el('strong', '', `INC-${this.incidente.id}`),
      document.createTextNode(` de ${this.incidente.categoria?.nombre ?? 'sin categoría'}. Busco en la base de conocimiento con esta descripción:`),
    ];
    this.burbuja(intro, 'ia');
    if (this.incidente.descripcion?.trim()) this.burbuja(this.incidente.descripcion, 'yo');
  }

  // Estrellas "¿Te sirvió?" que guardan la calificación de la respuesta
  crearEstrellas(respuestaId) {
    const el = ChatAsistente.el;
    const caja = el('div', 'chat__calificar');
    caja.appendChild(el('span', '', '¿Te sirvió?'));
    const fila = el('div', 'chat__estrellas');
    fila.setAttribute('role', 'group');
    fila.setAttribute('aria-label', 'Califica la respuesta de 1 a 5');

    const marcar = (n) => {
      [...fila.children].forEach((estrella, i) => estrella.classList.toggle('chat__estrella--on', i < n));
    };

    const guardar = async (n) => {
      [...fila.children].forEach((estrella) => { estrella.disabled = true; });
      try {
        await api.post(`/respuestas/${respuestaId}/calificacion`, { puntuacion: n }, 'calificacion');
        caja.replaceChildren(el('span', 'chat__gracias', `¡Gracias! Calificaste con ${'★'.repeat(n)} (${n}/5)`));
      } catch (error) {
        Ui.toast(error.message, 'error');
        [...fila.children].forEach((estrella) => { estrella.disabled = false; });
      }
    };

    for (let n = 1; n <= 5; n++) {
      const estrella = el('button', 'chat__estrella', '★');
      estrella.type = 'button';
      estrella.setAttribute('aria-label', `${n} de 5`);
      estrella.addEventListener('mouseenter', () => marcar(n));
      estrella.addEventListener('click', () => guardar(n));
      fila.appendChild(estrella);
    }
    fila.addEventListener('mouseleave', () => marcar(0));
    caja.appendChild(fila);
    return caja;
  }

  pintarRespuesta(consulta) {
    const el = ChatAsistente.el;
    this.ponerEstado(consulta.estado);
    if (consulta.estado === 'Respondida' && !consulta.fuentes?.length) {
      this.burbuja(consulta.respuesta.solucion_sugerida, 'ia');
      return;
    }
    const tarjeta = el('div', `respuesta-ia respuesta-ia--${consulta.estado.toLowerCase().replace(' ', '-')}`);

    if (consulta.estado === 'Respondida') {
      tarjeta.append(el('small', 'respuesta-ia__etiqueta', 'Solución sugerida'), el('p', 'respuesta-ia__solucion', consulta.respuesta.solucion_sugerida));
      if (consulta.respuesta.pasos?.length) {
        tarjeta.appendChild(el('small', 'respuesta-ia__etiqueta', 'Pasos recomendados'));
        const lista = el('ol');
        for (const paso of consulta.respuesta.pasos) lista.appendChild(el('li', '', paso));
        tarjeta.appendChild(lista);
      }
      if (consulta.fuentes?.length) {
        tarjeta.appendChild(el('small', 'respuesta-ia__etiqueta', 'Fuentes citadas'));
        const chips = el('div', 'respuesta-ia__chips');
        for (const f of consulta.fuentes) chips.appendChild(el('span', 'chip-fuente', `#${f.articulo_id} · ${Formato.similitud(f.similitud)}`));
        tarjeta.appendChild(chips);
      }
      this.mensajes.appendChild(tarjeta);

      if (consulta.fuentes?.length) {
        const recuperados = el('div', 'recuperados');
        recuperados.appendChild(el('small', 'respuesta-ia__etiqueta', 'Artículos recuperados de Qdrant'));
        for (const f of consulta.fuentes) {
          const art = el('div', 'recuperado');
          const arriba = el('div', 'recuperado__arriba');
          arriba.append(el('span', 'recuperado__id', `Artículo #${f.articulo_id}`), el('span', 'recuperado__uso', 'Usado como fuente'));
          const medidor = el('div', 'medidor');
          const relleno = el('i');
          relleno.style.width = `${Math.round(f.similitud * 100)}%`;
          medidor.appendChild(relleno);
          const abajo = el('div', 'recuperado__abajo');
          abajo.append(medidor, el('span', '', Formato.similitud(f.similitud)));
          art.append(arriba, el('strong', '', f.titulo), abajo);
          recuperados.appendChild(art);
        }
        this.mensajes.appendChild(recuperados);
      }
      if (consulta.respuesta?.id) this.mensajes.appendChild(this.crearEstrellas(consulta.respuesta.id));
    } else if (consulta.estado === 'Sin resultados') {
      tarjeta.append(
        el('strong', 'respuesta-ia__titulo', 'Estoy aquí para ayudarte'),
        el('p', '', consulta.mensaje || 'Gracias por tu mensaje. No encontré artículos verificados suficientemente parecidos y prefiero no inventar una solución. Te invito a registrar un ticket para que soporte te atienda con gusto.'),
      );
      this.mensajes.appendChild(tarjeta);
    } else {
      tarjeta.append(
        el('strong', 'respuesta-ia__titulo', 'Servicio no disponible'),
        el('p', '', consulta.mensaje || 'Lo siento, el asistente no respondió. Intenta de nuevo en un momento.'),
      );
      const reintentar = el('button', 'btn btn--secundario', 'Reintentar');
      reintentar.type = 'button';
      reintentar.addEventListener('click', () => (this.incidente ? this.consultar(consulta.pregunta ?? '') : this.preguntar(consulta.pregunta ?? '')));
      tarjeta.appendChild(reintentar);
      this.mensajes.appendChild(tarjeta);
    }
    this.mensajes.scrollTop = this.mensajes.scrollHeight;
  }

  async consultar(pregunta = '') {
    if (!this.incidente || this.consultando) return;
    // Prueba 7: sin descripción no se llama al backend
    if (!this.incidente.descripcion?.trim()) {
      this.burbuja('Este incidente no tiene descripción, así que no puedo buscar una solución. Agrega una descripción primero.', 'aviso');
      return;
    }
    this.consultando = true;
    this.enviar.disabled = true;
    this.ponerEstado('buscando');
    const pensando = this.burbuja('Buscando en la base de conocimiento…', 'pensando');
    try {
      const { data } = await api.post(`/incidentes/${this.incidente.id}/asistencia`, pregunta ? { pregunta } : {}, 'asistencia-respondida');
      pensando.remove();
      this.pintarRespuesta(data);
    } catch (error) {
      pensando.remove();
      this.pintarRespuesta({ estado: 'Error', mensaje: error.message, pregunta });
    } finally {
      this.consultando = false;
      this.enviar.disabled = false;
    }
  }

  // Pregunta libre, sin incidente: responde solo con la base de conocimiento de la empresa.
  async preguntar(texto) {
    const pregunta = texto.trim();
    if (!pregunta || this.consultando) return;
    this.burbuja(pregunta, 'yo');
    this.consultando = true;
    this.enviar.disabled = true;
    this.ponerEstado('buscando');
    const pensando = this.burbuja('Buscando en la base de conocimiento…', 'pensando');
    try {
      const { data } = await api.post('/asistente/pregunta', { pregunta }, 'asistente-pregunta');
      pensando.remove();
      this.pintarRespuesta(data);
    } catch {
      pensando.remove();
      this.pintarRespuesta({ estado: 'Error', pregunta });
    } finally {
      this.consultando = false;
      this.enviar.disabled = false;
      this.entrada.focus();
    }
  }

  // Abre el chat con un incidente; con consultarYa pide la respuesta enseguida
  abrir(nuevo, { consultarYa = true } = {}) {
    this.incidente = nuevo;
    this.saludo();
    this.abrirPanel();
    if (consultarYa) this.consultar();
  }

  // Cambia el incidente de una conversación ya abierta; con el panel cerrado no hace nada,
  // porque el avatar siempre abre la conversación general.
  elegir(nuevo) {
    if (!this.panel.hidden && this.incidente) {
      this.incidente = nuevo;
      this.saludo();
    }
  }
}
