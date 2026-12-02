// [Evelyn · Tickets · Panel del admin: usuarios con /admin/usuarios (listar, crear, rol, activo, borrar)]
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { Navbar } from '../components/navbar.js';
import { Validaciones } from '../utils/validaciones.js';
import { Icono } from '../components/iconos.js';

const filas = document.getElementById('filas-usuarios');
const mensaje = document.getElementById('mensaje-usuarios');
const resumen = document.getElementById('resumen-usuarios');
const form = document.getElementById('form-usuario');
const tituloForm = document.getElementById('titulo-form');
const btnGuardar = document.getElementById('btn-guardar-usuario');
const btnCancelar = document.getElementById('btn-cancelar-edicion');
let sesion = null;
let editando = null;

function el(etiqueta, clase, texto) {
  const nodo = document.createElement(etiqueta);
  if (clase) nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function botonIcono(nombreIcono, etiqueta, alHacerClic, deshabilitado = false) {
  const boton = el('button', 'boton-icono');
  boton.type = 'button';
  boton.title = etiqueta;
  boton.setAttribute('aria-label', etiqueta);
  boton.disabled = deshabilitado;
  boton.appendChild(Icono.crear(nombreIcono));
  boton.addEventListener('click', alHacerClic);
  return boton;
}

async function actualizar(usuario, cambios, textoExito) {
  try {
    await api.patch(`/admin/usuarios/${usuario.id}`, cambios);
    Ui.toast(textoExito, 'exito');
  } catch (error) {
    Ui.toast(error.message, 'error');
  }
  await cargar();
}

async function borrar(usuario) {
  if (!(await Ui.confirmar(`¿Eliminar a ${usuario.nombre}? Solo se puede si no tiene tickets.`))) return;
  try {
    await api.delete(`/admin/usuarios/${usuario.id}`);
    Ui.toast(`${usuario.nombre} eliminado`, 'exito');
  } catch (error) {
    Ui.toast(error.message, 'error');
  }
  await cargar();
}

function crearFila(usuario) {
  const esYo = Number(usuario.id) === Number(sesion?.id);
  const tr = el('tr');
  if (!usuario.activo) tr.style.opacity = '0.6';

  const quien = el('td');
  quien.append(el('strong', '', usuario.nombre), el('br'), el('small', '', usuario.correo));

  const rol = el('select');
  rol.setAttribute('aria-label', `Rol de ${usuario.nombre}`);
  for (const [valor, texto] of [['USUARIO', 'Usuario'], ['ADMIN', 'Admin']]) {
    const opcion = el('option', '', texto);
    opcion.value = valor;
    rol.appendChild(opcion);
  }
  rol.value = usuario.rol;
  rol.disabled = esYo;
  rol.addEventListener('change', () => actualizar(usuario, { rol: rol.value }, `Rol de ${usuario.nombre}: ${rol.selectedOptions[0].textContent}`));
  const celdaRol = el('td');
  celdaRol.appendChild(rol);

  const activo = el('input');
  activo.type = 'checkbox';
  activo.checked = usuario.activo;
  activo.disabled = esYo;
  activo.setAttribute('aria-label', `Cuenta de ${usuario.nombre} activa`);
  activo.addEventListener('change', () =>
    actualizar(usuario, { activo: activo.checked }, `${usuario.nombre} ${activo.checked ? 'activado' : 'desactivado'}`)
  );
  const celdaActivo = el('td');
  const etiqueta = el('label', 'campo--check');
  etiqueta.append(activo, document.createTextNode(usuario.activo ? ' Activo' : ' Inactivo'));
  celdaActivo.appendChild(etiqueta);

  const acciones = el('td');
  acciones.append(
    botonIcono('editar', `Editar a ${usuario.nombre}`, () => empezarEdicion(usuario)),
    botonIcono('basura', `Eliminar a ${usuario.nombre}`, () => borrar(usuario), esYo || usuario.total_incidentes > 0)
  );

  tr.append(quien, el('td', '', usuario.area), celdaRol, celdaActivo, el('td', '', usuario.total_incidentes), acciones);
  return tr;
}

async function cargar() {
  Ui.loader(mensaje, 'Cargando usuarios…');
  try {
    const { data } = await api.get('/admin/usuarios');
    mensaje.replaceChildren();
    filas.replaceChildren(...data.map(crearFila));
    resumen.textContent = `${data.filter((u) => u.activo).length} activos de ${data.length}`;
    if (data.length === 0) Ui.estadoVacio(mensaje, 'No hay usuarios.');
  } catch (error) {
    Ui.toast(error.message, 'error');
    Ui.estadoVacio(mensaje, 'No se pudieron cargar los usuarios.');
  }
}

function empezarEdicion(usuario) {
  editando = usuario;
  tituloForm.textContent = `Editar a ${usuario.nombre}`;
  btnGuardar.textContent = 'Guardar cambios';
  btnCancelar.hidden = false;
  form.elements.nombre.value = usuario.nombre;
  form.elements.correo.value = usuario.correo;
  form.elements.correo.disabled = true; // el correo identifica la cuenta y no se cambia
  form.elements.area.value = usuario.area;
  form.elements.rol.value = usuario.rol;
  form.elements.password.value = '';
  form.elements.password.placeholder = 'Déjala vacía para no cambiarla';
  Validaciones.mostrarErrores(form, {});
  form.scrollIntoView({ behavior: 'smooth' });
}

function terminarEdicion() {
  editando = null;
  form.reset();
  form.elements.correo.disabled = false;
  form.elements.password.placeholder = '';
  tituloForm.textContent = 'Agregar usuario';
  btnGuardar.textContent = 'Agregar usuario';
  btnCancelar.hidden = true;
  Validaciones.mostrarErrores(form, {});
}

function validar(datos) {
  const errores = {};
  if ((datos.nombre || '').trim().length < 3) errores.nombre = 'El nombre debe tener al menos 3 caracteres.';
  if (!editando && !/^\S+@\S+\.\S+$/.test(datos.correo || '')) errores.correo = 'Ingresa un correo válido.';
  if ((datos.area || '').trim().length < 2) errores.area = 'El área es obligatoria.';
  const clave = datos.password || '';
  if ((!editando || clave) && (clave.length < 6 || clave.length > 72)) errores.password = 'La contraseña debe tener entre 6 y 72 caracteres.';
  return errores;
}

form.addEventListener('submit', async (e) => {
  e.preventDefault();
  const datos = Object.fromEntries(new FormData(form));
  const errores = validar(datos);
  Validaciones.mostrarErrores(form, errores);
  if (Object.keys(errores).length > 0) return;

  btnGuardar.disabled = true;
  try {
    if (editando) {
      const cambios = { nombre: datos.nombre.trim(), area: datos.area.trim() };
      if (Number(editando.id) !== Number(sesion?.id)) cambios.rol = datos.rol;
      if (datos.password) cambios.password = datos.password;
      await api.patch(`/admin/usuarios/${editando.id}`, cambios);
      Ui.toast('Usuario actualizado', 'exito');
    } else {
      await api.post('/admin/usuarios', {
        nombre: datos.nombre.trim(),
        correo: datos.correo.trim(),
        area: datos.area.trim(),
        password: datos.password,
        rol: datos.rol,
      });
      Ui.toast('Usuario agregado', 'exito');
    }
    terminarEdicion();
    await cargar();
  } catch (error) {
    Validaciones.mostrarErrores(form, Validaciones.erroresDelBackend(error.details));
    Ui.toast(error.message, 'error');
  } finally {
    btnGuardar.disabled = false;
  }
});

btnCancelar.addEventListener('click', terminarEdicion);

async function iniciar() {
  sesion = await Navbar.montar('usuarios');
  if (!sesion) return;
  await cargar();
}

iniciar();
