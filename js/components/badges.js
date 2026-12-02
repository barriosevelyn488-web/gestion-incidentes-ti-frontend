
// [Allison · T20 · Badge de estado, prioridad y verificado]
export class Badge {
  // "En proceso" -> "en-proceso", "Crítica" -> "critica"
  static aClase(texto) {
    return texto
      .toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '')
      .replace(/\s+/g, '-');
  }

  static crear(texto) {
    const span = document.createElement('span');
    span.className = `badge badge--${Badge.aClase(texto)}`;
    span.textContent = texto;
    return span;
  }

  static verificado(verificado) {
    const span = document.createElement('span');
    span.className = verificado ? 'badge badge--verificado' : 'badge';
    span.textContent = verificado ? 'Verificado' : 'Sin verificar';
    return span;
  }
}
