// [Allison · Diseño PULSO · Chat flotante del asistente RAG]
// Usa los mismos endpoints que el detalle: POST /incidentes/:id/asistencia y POST /respuestas/:id/calificacion.
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Formato } from '../utils/formato.js';
import { Icono } from './iconos.js';

function el(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

const ETIQUETA_ESTADO = {
  esperando: 'Esperando',
  buscando: 'Buscando…',
  Respondida: 'Respondida',
  'Sin resultados': 'Sin resultados',
  Error: 'Error',
};

// El avatar se monta una sola vez por página, aunque lo pidan varias.
let instancia = null;

const SUGERENCIAS = [
  'Mi Wi-Fi conecta pero no navega',
  'La impresora no imprime',
  'Olvidé mi contraseña',
  'Mi correo no envía mensajes',
];

export function montarChat() {
  if (instancia) return instancia;
  let incidente = null;
  let consultando = false;

  // Botón flotante con el globo de ayuda
  const flotante = el('div', 'bot');
  const globo = el('span', 'bot__globo', '¿En qué puedo ayudarte?');
  const boton = el('button', 'bot__boton');
  boton.type = 'button';
  boton.setAttribute('aria-label', 'Abrir el asistente de Incidentes TI');
  boton.appendChild(Icono.crear('robot'));
  flotante.append(globo, boton);

  // Panel del chat
  const panel = el('aside', 'chat');
  panel.setAttribute('role', 'dialog');
  panel.setAttribute('aria-label', 'Asistente de Incidentes TI');
  panel.hidden = true;

  const cabecera = el('header', 'chat__cabecera');
  const avatar = el('span', 'chat__avatar');
  avatar.appendChild(Icono.crear('robot'));
  const titulos = el('div', 'chat__titulos');
  titulos.append(el('strong', '', 'Asistente de Incidentes TI'), el('small', '', 'Respondo con la base de conocimiento de la empresa'));
  const estado = el('span', 'chat__estado');
  const cerrar = el('button', 'boton-icono');
  cerrar.type = 'button';
  cerrar.setAttribute('aria-label', 'Cerrar el asistente');
  cerrar.appendChild(Icono.crear('cerrar'));
  cabecera.append(avatar, titulos, estado, cerrar);

  const mensajes = el('div', 'chat__mensajes');
  mensajes.setAttribute('aria-live', 'polite');

  const formulario = el('form', 'chat__escribir');
  const entrada = el('input');
  entrada.name = 'pregunta';
  entrada.maxLength = 1000;
  entrada.placeholder = 'Escribe tu pregunta…';
  entrada.setAttribute('aria-label', 'Escribe tu pregunta para el asistente');
  const enviar = el('button', 'chat__enviar');
  enviar.type = 'submit';
  enviar.setAttribute('aria-label', 'Consultar al asistente');
  enviar.appendChild(Icono.crear('enviar'));
  formulario.append(entrada, enviar);

  panel.append(cabecera, mensajes, formulario);
  document.body.append(panel, flotante);

  function ponerEstado(clave) {
    estado.textContent = ETIQUETA_ESTADO[clave] ?? clave;
    estado.className = `chat__estado chat__estado--${String(clave).toLowerCase().replace(/\s+/g, '-').replace('…', '')}`;
  }

  function burbuja(texto, quien) {
    const b = el('div', `burbuja burbuja--${quien}`);
    if (typeof texto === 'string') b.textContent = texto;
    else b.append(...texto);
    mensajes.appendChild(b);
    mensajes.scrollTop = mensajes.scrollHeight;
    return b;
  }

  function abrirPanel() {
    panel.hidden = false;
    globo.hidden = true;
    flotante.classList.add('bot--abierto');
    entrada.focus();
  }

  function cerrarPanel() {
    panel.hidden = true;
    flotante.classList.remove('bot--abierto');
    boton.focus();
  }

  function saludo() {
    mensajes.replaceChildren();
    if (!incidente) {
      ponerEstado('esperando');
      entrada.placeholder = 'Escribe tu pregunta…';
      burbuja('¡Hola! Qué gusto saludarte. Soy el asistente de Incidentes TI. ¿En qué puedo ayudarte hoy? Cuéntame qué está pasando con tu equipo, tu red, tu correo o tus aplicaciones y buscaré la mejor guía en la base de conocimiento de la empresa.', 'ia');
      const sugerencias = el('div', 'chat__sugerencias');
      for (const texto of SUGERENCIAS) {
        const chip = el('button', 'chip-filtro', texto);
        chip.type = 'button';
        chip.addEventListener('click', () => preguntar(texto));
        sugerencias.appendChild(chip);
      }
      mensajes.appendChild(sugerencias);
      return;
    }
    entrada.placeholder = 'Pregunta algo más sobre este incidente…';
    const intro = [
      document.createTextNode('¡Hola! Estoy viendo el '),
      el('strong', '', `INC-${incidente.id}`),
      document.createTextNode(` de ${incidente.categoria?.nombre ?? 'sin categoría'}. Busco en la base de conocimiento con esta descripción:`),
    ];
    burbuja(intro, 'ia');
    if (incidente.descripcion?.trim()) burbuja(incidente.descripcion, 'yo');
  }

  // Estrellas "¿Te sirvió?" que guardan la calificación de la respuesta
  function crearEstrellas(respuestaId) {
    const caja = el('div', 'chat__calificar');
    caja.appendChild(el('span', '', '¿Te sirvió?'));
    const fila = el('div', 'chat__estrellas');
    fila.setAttribute('role', 'group');
    fila.setAttribute('aria-label', 'Califica la respuesta de 1 a 5');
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

    function marcar(n) {
      [...fila.children].forEach((estrella, i) => estrella.classList.toggle('chat__estrella--on', i < n));
    }

    async function guardar(n) {
      [...fila.children].forEach((estrella) => { estrella.disabled = true; });
      try {
        await api.post(`/respuestas/${respuestaId}/calificacion`, { puntuacion: n }, 'calificacion');
        caja.replaceChildren(el('span', 'chat__gracias', `¡Gracias! Calificaste con ${'★'.repeat(n)} (${n}/5)`));
      } catch (error) {
        Ui.toast(error.message, 'error');
        [...fila.children].forEach((estrella) => { estrella.disabled = false; });
      }
    }
    return caja;
  }

  function pintarRespuesta(consulta) {
    ponerEstado(consulta.estado);
    if (consulta.estado === 'Respondida' && !consulta.fuentes?.length) {
      burbuja(consulta.respuesta.solucion_sugerida, 'ia');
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
      mensajes.appendChild(tarjeta);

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
        mensajes.appendChild(recuperados);
      }
      if (consulta.respuesta?.id) mensajes.appendChild(crearEstrellas(consulta.respuesta.id));
    } else if (consulta.estado === 'Sin resultados') {
      tarjeta.append(
        el('strong', 'respuesta-ia__titulo', 'Estoy aquí para ayudarte'),
        el('p', '', consulta.mensaje || 'Gracias por tu mensaje. No encontré artículos verificados suficientemente parecidos y prefiero no inventar una solución. Te invito a registrar un ticket para que soporte te atienda con gusto.'),
      );
      mensajes.appendChild(tarjeta);
    } else {
      tarjeta.append(
        el('strong', 'respuesta-ia__titulo', 'Servicio no disponible'),
        el('p', '', consulta.mensaje || 'Lo siento, el asistente no respondió. Intenta de nuevo en un momento.'),
      );
      const reintentar = el('button', 'btn btn--secundario', 'Reintentar');
      reintentar.type = 'button';
      reintentar.addEventListener('click', () => (incidente ? consultar(consulta.pregunta ?? '') : preguntar(consulta.pregunta ?? '')));
      tarjeta.appendChild(reintentar);
      mensajes.appendChild(tarjeta);
    }
    mensajes.scrollTop = mensajes.scrollHeight;
  }

  async function consultar(pregunta = '') {
    if (!incidente || consultando) return;
    // Prueba 7: sin descripción no se llama al backend
    if (!incidente.descripcion?.trim()) {
      burbuja('Este incidente no tiene descripción, así que no puedo buscar una solución. Agrega una descripción primero.', 'aviso');
      return;
    }
    consultando = true;
    enviar.disabled = true;
    ponerEstado('buscando');
    const pensando = burbuja('Buscando en la base de conocimiento…', 'pensando');
    try {
      const { data } = await api.post(`/incidentes/${incidente.id}/asistencia`, pregunta ? { pregunta } : {}, 'asistencia-respondida');
      pensando.remove();
      pintarRespuesta(data);
    } catch (error) {
      pensando.remove();
      pintarRespuesta({ estado: 'Error', mensaje: error.message, pregunta });
    } finally {
      consultando = false;
      enviar.disabled = false;
    }
  }

  // Pregunta libre, sin incidente: responde solo con la base de conocimiento de la empresa.
  async function preguntar(texto) {
    const pregunta = texto.trim();
    if (!pregunta || consultando) return;
    burbuja(pregunta, 'yo');
    consultando = true;
    enviar.disabled = true;
    ponerEstado('buscando');
    const pensando = burbuja('Buscando en la base de conocimiento…', 'pensando');
    try {
      const { data } = await api.post('/asistente/pregunta', { pregunta }, 'asistente-pregunta');
      pensando.remove();
      pintarRespuesta(data);
    } catch (error) {
      pensando.remove();
      pintarRespuesta({ estado: 'Error', pregunta });
    } finally {
      consultando = false;
      enviar.disabled = false;
      entrada.focus();
    }
  }

  // El avatar abre siempre la conversación general, con el saludo; las tarjetas usan abrir().
  boton.addEventListener('click', () => {
    if (panel.hidden && incidente) {
      incidente = null;
      saludo();
    }
    return panel.hidden ? abrirPanel() : cerrarPanel();
  });
  cerrar.addEventListener('click', cerrarPanel);
  panel.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') cerrarPanel();
  });
  formulario.addEventListener('submit', (e) => {
    e.preventDefault();
    const pregunta = entrada.value.trim();
    entrada.value = '';
    if (!incidente) {
      preguntar(pregunta);
      return;
    }
    if (pregunta) burbuja(pregunta, 'yo');
    consultar(pregunta);
  });

  saludo();

  instancia = {
    // Abre el chat con un incidente; con consultarYa pide la respuesta enseguida
    abrir(nuevo, { consultarYa = true } = {}) {
      incidente = nuevo;
      saludo();
      abrirPanel();
      if (consultarYa) consultar();
    },
    // Cambia el incidente de una conversación ya abierta; con el panel cerrado no hace nada,
    // porque el avatar siempre abre la conversación general.
    elegir(nuevo) {
      if (!panel.hidden && incidente) {
        incidente = nuevo;
        saludo();
      }
    },
  };
  return instancia;
}
