// [Allison · T10 · toast(), loader(), estadoVacio(), confirmar()]
// Mensaje que sale abajo a la derecha y se quita solo
export function toast(mensaje, tipo = 'info') {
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
