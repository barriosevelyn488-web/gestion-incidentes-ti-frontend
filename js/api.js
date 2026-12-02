// [Allison · T10 · ÚNICO fetch: arma URL, usa mocks, lanza errores del backend]

import { API_BASE_URL, USE_MOCKS } from './config.js';

// Quita los filtros vacíos y arma el ?clave=valor
function armarQuery(query) {
  if (!query) return '';
  const limpios = Object.entries(query).filter(([, v]) => v !== '' && v !== null && v !== undefined);
  return limpios.length ? '?' + new URLSearchParams(limpios) : '';
}

async function request(method, ruta, { body, query, mock } = {}) {
  // Con mocks leo el JSON de la carpeta mocks y no llamo al backend
  if (USE_MOCKS && mock) {
    const url = new URL(`../mocks/${mock}.json`, import.meta.url);
    const json = await (await fetch(url)).json();
    if (!json.ok) throw json.error;
    return json;
  }

  let res;
  try {
    res = await fetch(`${API_BASE_URL}${ruta}${armarQuery(query)}`, {
      method,
      headers: { 'Content-Type': 'application/json' },
      body: body ? JSON.stringify(body) : undefined,
      // Envía la cookie httpOnly de la sesión (JWT)
      credentials: 'include',
    });
  } catch {
    // Entra aquí si no hay internet o el backend está apagado
    throw { code: 'NETWORK_ERROR', message: 'No se pudo conectar con el servidor. Intente más tarde.' };
  }

  let json;
  try {
    json = await res.json();
  } catch {
    throw { code: 'INVALID_RESPONSE', message: `Respuesta inválida del servidor (HTTP ${res.status}).` };
  }
  // Sesión vencida o inexistente: se manda al login (salvo /auth/*, que lo maneja quien llama)
  const esRutaAuth = ruta.startsWith('/auth/');
  const estoyEnLogin = location.pathname.endsWith('login.html');
  if (res.status === 401 && !esRutaAuth && !estoyEnLogin) {
    location.href = new URL('../pages/login.html', import.meta.url).href;
  }
  if (!json.ok) throw json.error;
  return json;
}

export const api = {
  get:   (ruta, query, mock) => request('GET',   ruta, { query, mock }),
  post:  (ruta, body,  mock) => request('POST',  ruta, { body,  mock }),
  put:   (ruta, body,  mock) => request('PUT',   ruta, { body,  mock }),
  patch: (ruta, body,  mock) => request('PATCH', ruta, { body,  mock }),
  delete: (ruta, mock) => request('DELETE', ruta, { mock }),
};
