// [Allison · T10 · toast(), loader(), estadoVacio(), confirmar()]
// Avisos y estados visuales que comparten todas las páginas
export class Ui {
  // Mensaje que sale abajo a la derecha y se quita solo
  static toast(mensaje, tipo = 'info') {
    let zona = document.getElementById('toasts');
    if (!zona) {
      zona = document.createElement('div');
      zona.id = 'toasts';
      zona.setAttribute('aria-live', 'polite');
      document.body.appendChild(zona);
    }
    const caja = document.createElement('div');
    caja.className = `toast toast--${tipo}`;
    caja.textContent = mensaje; // textContent para que no se ejecute HTML
    zona.appendChild(caja);
    setTimeout(() => caja.remove(), 4000);
  }

  // Muestra "Cargando…" mientras llega la respuesta
  static loader(contenedor, texto = 'Cargando…') {
    contenedor.replaceChildren();
    const div = document.createElement('div');
    div.className = 'loader';
    const giro = document.createElement('span');
    giro.className = 'loader__giro';
    const p = document.createElement('p');
    p.textContent = texto;
    div.append(giro, p);
    contenedor.appendChild(div);
  }

  static estadoVacio(contenedor, texto = 'No hay datos para mostrar.') {
    contenedor.replaceChildren();
    const p = document.createElement('p');
    p.className = 'estado-vacio';
    p.textContent = texto;
    contenedor.appendChild(p);
  }

  static confirmar(mensaje) {
    return window.confirm(mensaje);
  }

  // opciones: [{ valor, texto }]
  static llenarSelect(select, opciones) {
    for (const { valor, texto } of opciones) {
      const option = document.createElement('option');
      option.value = valor;
      option.textContent = texto;
      select.appendChild(option);
    }
  }
}
