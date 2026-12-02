// [Allison · Diseño PULSO · Ventana "Registrar incidente" con vista previa en el radar]
// [Evelyn · Tickets · Modo editar: mismo formulario, guarda con PUT /incidentes/:id]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Validaciones } from '../utils/validaciones.js';
import { Sesion, gestorSesion } from '../utils/sesion.js';
import { Radar } from './radar.js';
import { Icono } from './iconos.js';

// Lo que pasa por dentro cuando se registra y se consulta al asistente
const FLUJO = [
  ['Backend Express', 'Valida y guarda el ticket · Abierto'],
  ['n8n · Gemini', 'Genera el embedding de la descripción'],
  ['Qdrant', 'Busca artículos activos y verificados sobre el umbral'],
  ['n8n · RAG', 'Arma la orientación solo con esas fuentes'],
  ['Backend Express', 'Guarda consulta, respuesta y fuentes · Respondida'],
];

function el(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function campo(etiquetaTexto, control, nombre) {
  const caja = el('div', 'campo');
  const etiqueta = el('label', '', etiquetaTexto);
  etiqueta.htmlFor = control.id;
  const error = el('span', 'campo__error');
  error.dataset.error = nombre;
  caja.append(etiqueta, control, error);
  return caja;
}

// categorias: [{id, nombre}]; usuario: el de la sesión; alRegistrar(incidente) al crear; alEditar(incidente) al editar
export function montarModalRegistro({ categorias, usuario, alRegistrar, alEditar }) {
  let editando = null;
  const dialogo = el('dialog', 'modal');
  dialogo.setAttribute('aria-labelledby', 'modal-titulo');

  const cerrar = el('button', 'boton-icono modal__cerrar');
  cerrar.type = 'button';
  cerrar.setAttribute('aria-label', 'Cerrar');
  cerrar.appendChild(Icono.crear('cerrar'));

  // Columna izquierda: el formulario
  const form = el('form', 'modal__form');
  form.noValidate = true;
  const titulo = el('h2', '', 'Registrar incidente');
  titulo.id = 'modal-titulo';
  const ayuda = el('p', 'modal__ayuda', 'El ticket entra al radar según su prioridad y el asistente prepara una orientación automática.');

  const inTitulo = el('input');
  Object.assign(inTitulo, { id: 'r-titulo', name: 'titulo', maxLength: 180, placeholder: 'Ej. No hay internet en recepción' });
  const inDescripcion = el('textarea');
  Object.assign(inDescripcion, { id: 'r-descripcion', name: 'descripcion', maxLength: 5000, rows: 4, placeholder: '¿Qué pasa, desde cuándo y a quién afecta?' });
  const inCategoria = el('select');
  Object.assign(inCategoria, { id: 'r-categoria', name: 'categoria_id' });
  Ui.llenarSelect(inCategoria, categorias.map((c) => ({ valor: c.id, texto: c.nombre })));
  inCategoria.value = categorias[0]?.id ?? '';

  // Prioridad como botones de radio con forma de píldora
  const grupo = el('fieldset', 'segmentos');
  grupo.appendChild(el('legend', '', 'Prioridad'));
  for (const prioridad of Radar.PRIORIDADES) {
    const etiqueta = el('label', 'segmento');
    const radio = el('input');
    Object.assign(radio, { type: 'radio', name: 'prioridad', value: prioridad, checked: prioridad === 'Media', defaultChecked: prioridad === 'Media' });
    const punto = el('i');
    punto.style.background = Radar.COLOR_PRIORIDAD[prioridad];
    etiqueta.append(radio, punto, document.createTextNode(prioridad));
    grupo.appendChild(etiqueta);
  }
  const errorPrioridad = el('span', 'campo__error');
  errorPrioridad.dataset.error = 'prioridad';

  // El ADMIN elige el responsable; el USUARIO registra a su nombre
  const inUsuario = el('select');
  Object.assign(inUsuario, { id: 'r-usuario', name: 'usuario_id' });
  const cajaUsuario = campo('Responsable', inUsuario, 'usuario_id');
  if (usuario?.id && !Sesion.esAdmin(usuario)) {
    Ui.llenarSelect(inUsuario, [{ valor: usuario.id, texto: usuario.nombre }]);
    inUsuario.value = usuario.id;
    cajaUsuario.hidden = true;
  }

  const enviar = el('button', 'btn btn--grande btn--ancho');
  enviar.type = 'submit';
  const textoEnviar = document.createTextNode('Registrar y analizar con IA');
  enviar.append(Icono.crear('flecha'), textoEnviar);

  form.append(titulo, ayuda, campo('Título', inTitulo, 'titulo'), campo('Descripción', inDescripcion, 'descripcion'),
    campo('Categoría', inCategoria, 'categoria_id'), grupo, errorPrioridad, cajaUsuario, enviar);

  // Columna derecha: vista previa y flujo
  const lado = el('div', 'modal__lado');
  const previa = el('div', 'previa');
  const mini = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  mini.setAttribute('class', 'previa__radar');
  mini.setAttribute('aria-hidden', 'true');
  const previaTexto = el('div');
  const previaCategoria = el('strong', 'previa__categoria');
  const previaAnillo = el('span', 'previa__anillo');
  previaTexto.append(el('small', '', 'Así caerá en el radar'), previaCategoria, previaAnillo);
  previa.append(mini, previaTexto);

  const flujo = el('div', 'flujo');
  flujo.appendChild(el('h3', '', 'Flujo inteligente · n8n'));
  const pasos = el('ol');
  for (const [quien, que] of FLUJO) {
    const li = el('li');
    li.append(el('small', '', quien), el('span', '', que));
    pasos.appendChild(li);
  }
  flujo.appendChild(pasos);
  lado.append(previa, flujo);

  const cuerpo = el('div', 'modal__cuerpo');
  cuerpo.append(form, lado);
  dialogo.append(cerrar, cuerpo);
  document.body.appendChild(dialogo);

  function actualizarPrevia() {
    const categoria = categorias.find((c) => String(c.id) === inCategoria.value);
    const prioridad = form.elements.prioridad.value;
    Radar.dibujarMini(mini, categorias, categoria?.nombre, prioridad);
    previaCategoria.textContent = categoria?.nombre ?? 'Elige una categoría';
    previaAnillo.textContent = prioridad ? `Anillo ${prioridad}` : '';
    previaAnillo.style.color = prioridad === 'Baja' ? '#6366f1' : Radar.COLOR_PRIORIDAD[prioridad] ?? '';
  }

  form.addEventListener('change', actualizarPrevia);
  cerrar.addEventListener('click', () => dialogo.close());
  dialogo.addEventListener('click', (e) => {
    if (e.target === dialogo) dialogo.close();
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const datos = Object.fromEntries(new FormData(form));
    const errores = Validaciones.incidente(datos);
    if (editando) delete errores.usuario_id; // al editar no cambia el responsable
    Validaciones.mostrarErrores(form, errores);
    if (Object.keys(errores).length > 0) {
      form.querySelector(`[name="${Object.keys(errores)[0]}"]`)?.focus();
      return;
    }
    enviar.disabled = true;
    if (editando) {
      try {
        const { data } = await api.put(`/incidentes/${editando.id}`, {
          titulo: datos.titulo.trim(),
          descripcion: datos.descripcion.trim(),
          categoria_id: Number(datos.categoria_id),
          prioridad: datos.prioridad,
        });
        Ui.toast(`INC-${data.id} actualizado`, 'exito');
        dialogo.close();
        alEditar?.(data);
      } catch (error) {
        Validaciones.mostrarErrores(form, Validaciones.erroresDelBackend(error.details));
        Ui.toast(error.message, 'error');
      } finally {
        enviar.disabled = false;
      }
      return;
    }
    try {
      const { data } = await api.post('/incidentes', {
        titulo: datos.titulo.trim(),
        descripcion: datos.descripcion.trim(),
        categoria_id: Number(datos.categoria_id),
        prioridad: datos.prioridad,
        usuario_id: Number(datos.usuario_id),
      }, 'incidente-creado');
      Ui.toast(`Incidente #${data.id} registrado`, 'exito');
      form.reset();
      dialogo.close();
      alRegistrar?.(data);
    } catch (error) {
      Validaciones.mostrarErrores(form, Validaciones.erroresDelBackend(error.details));
      Ui.toast(error.message, 'error');
    } finally {
      enviar.disabled = false;
    }
  });

  function ponerModo(edicion) {
    editando = edicion;
    titulo.textContent = edicion ? `Editar INC-${edicion.id}` : 'Registrar incidente';
    textoEnviar.textContent = edicion ? 'Guardar cambios' : 'Registrar y analizar con IA';
    cajaUsuario.hidden = Boolean(edicion) || (usuario?.id && !Sesion.esAdmin(usuario));
  }

  return {
    // Abre el formulario con los datos del ticket para editarlo
    editar(incidente) {
      ponerModo(incidente);
      inTitulo.value = incidente.titulo ?? '';
      inDescripcion.value = incidente.descripcion ?? '';
      inCategoria.value = incidente.categoria?.id ?? '';
      const radio = [...form.elements.prioridad].find((r) => r.value === incidente.prioridad);
      if (radio) radio.checked = true;
      Validaciones.mostrarErrores(form, {});
      dialogo.showModal();
      actualizarPrevia();
      inTitulo.focus();
    },
    async abrir() {
      if (editando) {
        ponerModo(null);
        form.reset();
      }
      // El ADMIN (o el modo abierto) elige entre todos los usuarios
      if (!cajaUsuario.hidden && inUsuario.options.length <= 1) {
        try {
          const { data } = await api.get('/usuarios', null, 'usuarios');
          Ui.llenarSelect(inUsuario, data.map((u) => ({ valor: u.id, texto: `${u.nombre} · ${u.area}` })));
          if (usuario?.id) inUsuario.value = usuario.id;
        } catch (error) {
          Ui.toast(error.message, 'error');
        }
      }
      Validaciones.mostrarErrores(form, {});
      dialogo.showModal();
      actualizarPrevia();
      inTitulo.focus();
    },
  };
}
