// [Allison · T20 · Badge de estado, prioridad y verificado]
// "En proceso" -> "en-proceso", "Crítica" -> "critica"
function aClase(texto) {
  return texto
    .toLowerCase()
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/\s+/g, '-');
}

export function badge(texto) {
  const span = document.createElement('span');
  span.className = `badge badge--${aClase(texto)}`;
  span.textContent = texto;
  return span;
}

export function badgeVerificado(verificado) {
  const span = document.createElement('span');
  span.className = verificado ? 'badge badge--verificado' : 'badge';
  span.textContent = verificado ? 'Verificado' : 'Sin verificar';
  return span;
}
