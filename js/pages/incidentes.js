// [Allison · T20 · Lógica de incidentes.html]
import { Navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { TablaIncidentes } from '../components/tablaIncidentes.js';
import { Validaciones } from '../utils/validaciones.js';
import { Sesion, gestorSesion } from '../utils/sesion.js';

// Tabla de incidentes con filtros, paginación y registro rápido
class PaginaIncidentes {
  static PRIORIDADES = ['Baja', 'Media', 'Alta', 'Crítica'];
  // [Evelyn · Tickets] Valor real del backend y cómo se ve en pantalla
  static ESTADOS = [
    { valor: 'Abierto', texto: 'Sin enviar (Abierto)' },
    { valor: 'En revisión', texto: 'En revisión' },
    { valor: 'Demorado', texto: 'Demorado' },
    { valor: 'Resuelto', texto: 'Resuelto' },
    { valor: 'En proceso', texto: 'En proceso (histórico)' },
    { valor: 'Cerrado', texto: 'Cerrado (histórico)' },
  ];

  constructor() {
    this.tbody = document.getElementById('tabla-incidentes');
    this.mensaje = document.getElementById('mensaje-tabla');
    this.total = document.getElementById('total-incidentes');
    this.formFiltros = document.getElementById('form-filtros');
    this.formIncidente = document.getElementById('form-incidente');
    this.btnAnterior = document.getElementById('btn-anterior');
    this.btnSiguiente = document.getElementById('btn-siguiente');
    this.infoPagina = document.getElementById('info-pagina');
    // Si llega desde el dashboard, los filtros vienen en la dirección: incidentes.html?categoria_id=3
    this.filtros = Object.fromEntries(new URLSearchParams(location.search));
    this.pagina = 1;
    // [Evelyn · Auth] El rol USUARIO registra a su nombre y no cambia estados
    this.puedeCambiarEstado = true;
  }

  async cargarCatalogos() {
    const prioridades = PaginaIncidentes.PRIORIDADES.map((p) => ({ valor: p, texto: p }));
    Ui.llenarSelect(document.getElementById('f-prioridad'), prioridades);
    Ui.llenarSelect(document.getElementById('r-prioridad'), prioridades);
    Ui.llenarSelect(document.getElementById('f-estado'), PaginaIncidentes.ESTADOS);

    try {
      const categorias = await api.get('/categorias', null, 'categorias');
      const opcionesCategoria = categorias.data.map((c) => ({ valor: c.id, texto: c.nombre }));
      Ui.llenarSelect(document.getElementById('f-categoria'), opcionesCategoria);
      Ui.llenarSelect(document.getElementById('r-categoria'), opcionesCategoria);
      // La lista de usuarios solo la puede pedir soporte (ADMIN)
      if (this.puedeCambiarEstado) {
        const usuarios = await api.get('/usuarios', null, 'usuarios');
        Ui.llenarSelect(
          document.getElementById('r-usuario'),
          usuarios.data.map((u) => ({ valor: u.id, texto: `${u.nombre} · ${u.area}` })),
        );
      }
      await this.ajustarFormularioSegunRol();
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
    this.marcarFiltrosEnFormulario();
  }

  // Muestra en el formulario los filtros que llegaron en la dirección
  marcarFiltrosEnFormulario() {
    for (const [campo, valor] of Object.entries(this.filtros)) {
      if (this.formFiltros.elements[campo]) this.formFiltros.elements[campo].value = valor;
    }
  }

  async aplicarPermisos() {
    const { usuario } = await gestorSesion.obtener();
    this.puedeCambiarEstado = Sesion.esAdmin(usuario);
    document.getElementById('th-cambiar-estado').hidden = !this.puedeCambiarEstado;
    return usuario;
  }

  async ajustarFormularioSegunRol() {
    const { authEnabled, usuario } = await gestorSesion.obtener();
    if (!authEnabled || Sesion.esAdmin(usuario)) return;
    const select = document.getElementById('r-usuario');
    select.replaceChildren();
    Ui.llenarSelect(select, [{ valor: usuario.id, texto: usuario.nombre }]);
    select.value = usuario.id;
    document.getElementById('campo-r-usuario').hidden = true;
  }

  async cambiarEstado(id, estado, select) {
    select.disabled = true;
    try {
      await api.patch(`/incidentes/${id}/estado`, { estado }, 'incidente-detalle');
      Ui.toast(`El incidente #${id} ahora está "${estado}"`, 'exito');
      this.cargarIncidentes();
    } catch (error) {
      Ui.toast(error.message, 'error');
      select.disabled = false;
    }
  }

  async cargarIncidentes() {
    Ui.loader(this.mensaje, 'Cargando incidentes…');
    this.tbody.replaceChildren();
    try {
      const { data, meta } = await api.get('/incidentes', { ...this.filtros, page: this.pagina, limit: 20 }, 'incidentes');
      this.mensaje.replaceChildren();
      this.total.textContent = `${meta.total} incidentes encontrados`;
      this.infoPagina.textContent = `Página ${meta.page} de ${meta.totalPages || 1}`;
      this.btnAnterior.disabled = meta.page <= 1;
      this.btnSiguiente.disabled = meta.page >= meta.totalPages;
      if (data.length === 0) {
        Ui.estadoVacio(this.mensaje, 'No hay incidentes con esos filtros.');
        return;
      }
      const alCambiarEstado = this.puedeCambiarEstado ? (id, estado, select) => this.cambiarEstado(id, estado, select) : null;
      TablaIncidentes.pintar(this.tbody, data, alCambiarEstado);
    } catch (error) {
      this.mensaje.replaceChildren();
      Ui.toast(error.message, 'error');
      Ui.estadoVacio(this.mensaje, 'No se pudieron cargar los incidentes.');
    }
  }

  async registrar() {
    const datos = Object.fromEntries(new FormData(this.formIncidente));
    const errores = Validaciones.incidente(datos);
    Validaciones.mostrarErrores(this.formIncidente, errores);
    if (Object.keys(errores).length > 0) return;

    const boton = this.formIncidente.querySelector('button[type="submit"]');
    boton.disabled = true;
    try {
      await api.post('/incidentes', {
        titulo: datos.titulo.trim(),
        descripcion: datos.descripcion.trim(),
        categoria_id: Number(datos.categoria_id),
        prioridad: datos.prioridad,
        usuario_id: Number(datos.usuario_id),
      }, 'incidente-creado');
      Ui.toast('Incidente registrado correctamente', 'exito');
      this.formIncidente.reset();
      this.pagina = 1;
      this.cargarIncidentes();
    } catch (error) {
      if (error.details) Validaciones.mostrarErrores(this.formIncidente, Validaciones.erroresDelBackend(error.details));
      Ui.toast(error.message, 'error');
    } finally {
      boton.disabled = false;
    }
  }

  escucharEventos() {
    this.formFiltros.addEventListener('submit', (e) => {
      e.preventDefault();
      this.pagina = 1;
      this.filtros = Object.fromEntries(new FormData(this.formFiltros));
      this.cargarIncidentes();
    });

    this.formFiltros.addEventListener('reset', () => {
      this.pagina = 1;
      this.filtros = {};
      setTimeout(() => this.cargarIncidentes()); // espera a que el formulario se limpie
    });

    this.btnAnterior.addEventListener('click', () => {
      this.pagina--;
      this.cargarIncidentes();
    });

    this.btnSiguiente.addEventListener('click', () => {
      this.pagina++;
      this.cargarIncidentes();
    });

    this.formIncidente.addEventListener('submit', (e) => {
      e.preventDefault();
      this.registrar();
    });
  }

  iniciar() {
    Navbar.montar('incidentes');
    this.escucharEventos();
    this.aplicarPermisos()
      .catch(() => null)
      .finally(() => {
        this.cargarIncidentes();
        this.cargarCatalogos();
      });
  }
}

new PaginaIncidentes().iniciar();
