// [Allison · T33 · Lógica de index.html]
import { Navbar } from '../components/navbar.js';
import { api } from '../api.js';
import { Ui } from '../ui.js';
import { FiltrosAnalitica } from '../components/filtrosAnalitica.js';
import { Formato } from '../utils/formato.js';
import { Graficos } from '../components/graficos.js';

// Dashboard analítico: KPIs, gráficos interactivos y filtros
class PaginaDashboard {
  static NOMBRE_FILTRO = { fecha_inicio: 'Desde', fecha_fin: 'Hasta', categoria_id: 'Categoría', prioridad: 'Prioridad' };

  static texto(id, valor) {
    document.getElementById(id).textContent = valor;
  }

  // "2026-11-02" -> "02/11" (sin new Date para que no cambie de día por la zona horaria)
  static diaMes(fechaTexto) {
    const [, mes, dia] = fechaTexto.split('-');
    return `${dia}/${mes}`;
  }

  // 1 incidente, 2 incidentes
  static cantidad(n) {
    return `${n} ${n === 1 ? 'incidente' : 'incidentes'}`;
  }

  // Opciones con el texto de la cajita que sale al pasar el mouse
  static conTooltip(etiqueta, { leyenda = false, extra } = {}) {
    return { plugins: { legend: { display: leyenda }, tooltip: { callbacks: { label: etiqueta, afterLabel: extra } } } };
  }

  // "2026-10" -> ["2026-10-01", "2026-10-31"]. El día 0 del mes siguiente es el último de este mes.
  static rangoDelMes(periodo) {
    const [anio, mes] = periodo.split('-').map(Number);
    const ultimo = new Date(anio, mes, 0).getDate();
    return [`${periodo}-01`, `${periodo}-${String(ultimo).padStart(2, '0')}`];
  }

  // Si hay algo elegido, lo demás se ve clarito (40 = transparencia en hexadecimal)
  static atenuar(color, apagado) {
    return apagado ? `${color}40` : color;
  }

  // Sube el número desde 0 hasta el valor final en menos de un segundo
  static contar(id, final, formatear) {
    const el = document.getElementById(id);
    if (final == null || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el.textContent = formatear(final);
      return;
    }
    const inicio = performance.now();
    const paso = (ahora) => {
      const avance = Math.min((ahora - inicio) / 900, 1);
      const suave = 1 - (1 - avance) ** 3;
      el.textContent = formatear(final * suave);
      if (avance < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  constructor() {
    this.mensaje = document.getElementById('mensaje-dashboard');
    this.formFiltros = document.getElementById('form-filtros');
    this.botonCategoria = document.getElementById('kpi-categoria-filtrar');
    this.filtros = {};
    // Los gráficos leen de this.datos (no de "d") porque al actualizarlos sus opciones no cambian
    this.datos = {};
    this.granularidad = 'semana';

    // Tocar una barra filtra por ella; tocar la misma otra vez quita el filtro
    this.clicCategoria = {
      onHover: Graficos.manita,
      onClick: (e, elementos) => {
        if (!elementos.length) return;
        const id = String(this.datos.categoria[elementos[0].index].categoria_id);
        this.filtrarPor({ categoria_id: this.filtros.categoria_id === id ? '' : id });
      },
    };
    this.clicPrioridad = {
      onHover: Graficos.manita,
      onClick: (e, elementos) => {
        if (!elementos.length) return;
        const prioridad = this.datos.prioridad[elementos[0].index].prioridad;
        this.filtrarPor({ prioridad: this.filtros.prioridad === prioridad ? '' : prioridad });
      },
    };
    this.clicPeriodo = {
      onHover: Graficos.manita,
      onClick: (e, elementos) => {
        if (!elementos.length) return;
        const periodo = this.datos.periodo[elementos[0].index].periodo;
        const [inicio, fin] = PaginaDashboard.rangoDelMes(periodo);
        this.filtrarPor(this.esMesElegido(periodo) ? { fecha_inicio: '', fecha_fin: '' } : { fecha_inicio: inicio, fecha_fin: fin });
      },
    };
  }

  pintarKpis(resumen) {
    const { contar, texto } = PaginaDashboard;
    contar('kpi-total', resumen.total, (n) => Math.round(n));
    texto('kpi-total-detalle', `${resumen.resueltos} resueltos`);
    contar('kpi-tasa', resumen.tasa_resolucion_pct, Formato.porcentaje);
    texto('kpi-tasa-detalle', `${resumen.resueltos} de ${resumen.total} incidentes`);
    contar('kpi-horas', resumen.promedio_horas, Formato.horas);
    texto('kpi-categoria', resumen.categoria_top?.nombre ?? '—');
    texto('kpi-categoria-detalle', resumen.categoria_top
      ? `${resumen.categoria_top.total} incidentes · ${Formato.porcentaje(resumen.categoria_top.porcentaje)}`
      : '');
  }

  textoVariacion(c) {
    const v = this.datos.tendencia[c.dataIndex].variacion;
    if (v == null) return '';
    if (v > 0) return `▲ ${v} más que el periodo anterior`;
    if (v < 0) return `▼ ${-v} menos que el periodo anterior`;
    return 'Igual que el periodo anterior';
  }

  // Cambia uno o varios campos del formulario de filtros y lo envía: filtrarPor({ prioridad: 'Alta' })
  filtrarPor(cambios) {
    for (const [campo, valor] of Object.entries(cambios)) this.formFiltros.elements[campo].value = valor;
    this.formFiltros.requestSubmit();
  }

  // Un chip por cada filtro activo; al tocarlo se quita solo ese filtro
  pintarChips() {
    const caja = document.getElementById('chips-filtros');
    caja.replaceChildren();
    for (const [campo, valor] of Object.entries(this.filtros)) {
      if (!valor) continue;
      const campoForm = this.formFiltros.elements[campo];
      const valorVisible = campoForm.tagName === 'SELECT'
        ? campoForm.selectedOptions[0].textContent
        : valor.split('-').reverse().join('/');
      const nombre = PaginaDashboard.NOMBRE_FILTRO[campo];
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'chip';
      chip.textContent = `${nombre}: ${valorVisible} ✕`;
      chip.setAttribute('aria-label', `Quitar filtro ${nombre}: ${valorVisible}`);
      chip.addEventListener('click', () => this.filtrarPor({ [campo]: '' }));
      caja.appendChild(chip);
    }
  }

  esMesElegido(periodo) {
    const [inicio, fin] = PaginaDashboard.rangoDelMes(periodo);
    return this.filtros.fecha_inicio === inicio && this.filtros.fecha_fin === fin;
  }

  // La tendencia se puede ver por semana o por día (el backend acepta granularidad=semana|dia)
  pintarTendencia() {
    const { diaMes, cantidad, conTooltip } = PaginaDashboard;
    const porDia = this.granularidad === 'dia';
    Graficos.dibujar('g-tendencia', 'line',
      this.datos.tendencia.map((t) => (porDia ? diaMes(t.inicio) : `Sem. ${diaMes(t.inicio)}`)),
      [{ label: 'Incidentes', data: this.datos.tendencia.map((t) => t.total), borderColor: Graficos.COLORES[0],
        backgroundColor: 'rgba(236, 72, 153, 0.12)', fill: true, tension: porDia ? 0 : 0.35,
        pointBackgroundColor: '#fff', pointBorderColor: Graficos.COLORES[0], pointBorderWidth: 2, pointRadius: porDia ? 2 : 4 }],
      { ...conTooltip((c) => ` ${cantidad(c.parsed.y)}`, { extra: (c) => this.textoVariacion(c) }),
        interaction: { mode: 'index', intersect: false }, scales: { y: { beginAtZero: true, ticks: { precision: 0 } } } });
  }

  async cargarTendencia() {
    try {
      const { data } = await api.get('/analitica/tendencia', { ...this.filtros, granularidad: this.granularidad }, 'analitica-tendencia');
      this.datos.tendencia = data;
      this.pintarTendencia();
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
  }

  pintarGraficos(d) {
    const { cantidad, conTooltip, atenuar } = PaginaDashboard;
    const colores = Graficos.COLORES;
    this.datos = d;
    const hayMes = d.periodo.some((p) => this.esMesElegido(p.periodo));
    this.pintarTendencia();

    Graficos.dibujar('g-categoria', 'bar',
      d.categoria.map((c) => c.categoria),
      [{ label: 'Incidentes', data: d.categoria.map((c) => c.frecuencia),
        backgroundColor: d.categoria.map((c, i) => atenuar(colores[i % colores.length],
          this.filtros.categoria_id && String(c.categoria_id) !== this.filtros.categoria_id)) }],
      { indexAxis: 'y', ...this.clicCategoria,
        ...conTooltip((c) => ` ${cantidad(c.parsed.x)} · ${Formato.porcentaje(this.datos.categoria[c.dataIndex].porcentaje)} del total`) });

    Graficos.dibujar('g-prioridad', 'doughnut',
      d.prioridad.map((p) => `${p.prioridad} (${Formato.porcentaje(p.porcentaje)})`),
      [{ data: d.prioridad.map((p) => p.frecuencia), backgroundColor: d.prioridad.map((p) => atenuar(Graficos.COLOR_PRIORIDAD[p.prioridad],
        this.filtros.prioridad && p.prioridad !== this.filtros.prioridad)) }],
      { cutout: '65%', ...this.clicPrioridad, ...conTooltip((c) => ` ${cantidad(c.parsed)}`, { leyenda: true }) });

    Graficos.dibujar('g-tiempo', 'bar',
      d.tiempo.map((t) => t.categoria),
      [{ label: 'Horas promedio', data: d.tiempo.map((t) => t.promedio_horas), backgroundColor: colores.slice(1) }],
      conTooltip((c) => ` ${Formato.horas(c.parsed.y)} en promedio`));

    Graficos.dibujar('g-tasa', 'doughnut',
      ['Resueltos', 'Pendientes'],
      [{ data: [d.tasa.resueltos, d.tasa.pendientes], backgroundColor: [colores[3], colores[5]] }],
      { cutout: '65%', ...conTooltip((c) => {
        const total = this.datos.tasa.resueltos + this.datos.tasa.pendientes;
        return ` ${cantidad(c.parsed)} · ${Formato.porcentaje(total ? (c.parsed / total) * 100 : 0)}`;
      }, { leyenda: true }) });

    Graficos.dibujar('g-periodo', 'bar',
      d.periodo.map((p) => p.periodo),
      [{ label: 'Incidentes', data: d.periodo.map((p) => p.incidentes),
        backgroundColor: d.periodo.map((p) => atenuar(colores[1], hayMes && !this.esMesElegido(p.periodo))) }],
      { ...this.clicPeriodo, ...conTooltip((c) => ` ${cantidad(c.parsed.y)} · ${Formato.porcentaje(this.datos.periodo[c.dataIndex].porcentaje)} del total`) });
  }

  pintarProblemas(problemas) {
    const tbody = document.getElementById('tabla-problemas');
    tbody.replaceChildren();
    if (!problemas.length) {
      const tr = document.createElement('tr');
      const td = document.createElement('td');
      td.colSpan = 4;
      td.textContent = 'No hay datos con esos filtros.';
      tr.appendChild(td);
      tbody.appendChild(tr);
      return;
    }
    for (const p of problemas) {
      const tr = document.createElement('tr');
      for (const valor of [p.categoria, p.problema, p.ocurrencias, Formato.porcentaje(p.porcentaje_en_categoria)]) {
        const td = document.createElement('td');
        td.textContent = valor;
        tr.appendChild(td);
      }
      tbody.appendChild(tr);
    }
  }

  // Copia de los filtros sin algunos campos (un gráfico no se filtra a sí mismo)
  sinCampos(...campos) {
    const copia = { ...this.filtros };
    for (const campo of campos) delete copia[campo];
    return copia;
  }

  categoriaTop() {
    return this.datos.categoria?.find((c) => c.categoria === this.datos.resumen?.categoria_top?.nombre);
  }

  // Los KPI llevan a donde se ve el detalle
  actualizarEnlacesKpi() {
    const consulta = new URLSearchParams(Object.entries(this.filtros).filter(([, valor]) => valor)).toString();
    document.getElementById('kpi-total-enlace').href = `pages/incidentes.html${consulta ? `?${consulta}` : ''}`;
    const top = this.categoriaTop();
    this.botonCategoria.hidden = !top || this.filtros.categoria_id === String(top.categoria_id);
  }

  async cargarDashboard() {
    const filtros = this.filtros;
    this.pintarChips();
    Ui.loader(this.mensaje, 'Calculando indicadores…');
    try {
      const [resumen, tendencia, categoria, prioridad, tiempo, tasa, periodo, recurrente] = await Promise.all([
        api.get('/analitica/resumen', filtros, 'analitica-resumen'),
        api.get('/analitica/tendencia', { ...filtros, granularidad: this.granularidad }, 'analitica-tendencia'),
        api.get('/analitica/por-categoria', this.sinCampos('categoria_id'), 'analitica-por-categoria'),
        api.get('/analitica/por-prioridad', this.sinCampos('prioridad'), 'analitica-por-prioridad'),
        api.get('/analitica/tiempo-resolucion', filtros, 'analitica-tiempo-resolucion'),
        api.get('/analitica/tasa-resolucion', filtros, 'analitica-tasa-resolucion'),
        api.get('/analitica/por-periodo', this.sinCampos('fecha_inicio', 'fecha_fin'), 'analitica-por-periodo'),
        api.get('/analitica/categoria-recurrente', filtros, 'analitica-categoria-recurrente'),
      ]);
      this.mensaje.replaceChildren();
      this.pintarKpis(resumen.data);
      this.pintarGraficos({
        tendencia: tendencia.data,
        categoria: categoria.data,
        prioridad: prioridad.data,
        tiempo: tiempo.data,
        tasa: tasa.data,
        periodo: periodo.data,
      });
      this.pintarProblemas(recurrente.data.problemas);
      this.datos.resumen = resumen.data;
      this.actualizarEnlacesKpi();
    } catch (error) {
      this.mensaje.replaceChildren();
      Ui.toast(error.message, 'error');
    }
  }

  escucharEventos() {
    for (const boton of document.querySelectorAll('[data-granularidad]')) {
      boton.addEventListener('click', () => {
        this.granularidad = boton.dataset.granularidad;
        for (const otro of document.querySelectorAll('[data-granularidad]')) {
          otro.setAttribute('aria-pressed', otro === boton);
        }
        PaginaDashboard.texto('titulo-tendencia', this.granularidad === 'dia' ? 'Tendencia diaria de incidentes' : 'Tendencia semanal de incidentes');
        this.cargarTendencia();
      });
    }
    this.botonCategoria.addEventListener('click', () => {
      const top = this.categoriaTop();
      if (top) this.filtrarPor({ categoria_id: String(top.categoria_id) });
    });
  }

  async iniciar() {
    Navbar.montar('dashboard');
    this.escucharEventos();
    try {
      const { data } = await api.get('/categorias', null, 'categorias');
      FiltrosAnalitica.preparar(this.formFiltros, data, (nuevos) => {
        this.filtros = nuevos;
        this.cargarDashboard();
      });
    } catch (error) {
      Ui.toast(error.message, 'error');
    }
    this.cargarDashboard();
  }
}

new PaginaDashboard().iniciar();
