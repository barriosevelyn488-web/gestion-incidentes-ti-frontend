// [Allison · T10 · ÚNICO fetch: arma URL, usa mocks, lanza errores del backend]
import { Config } from './config.js';

// Cliente de la API: es la única clase que usa fetch
export class ApiCliente {
  constructor(baseUrl, usarMocks) {
    this.baseUrl = baseUrl;
    this.usarMocks = usarMocks;
  }

  // Quita los filtros vacíos y arma el ?clave=valor
  armarQuery(query) {
    if (!query) return '';
    const limpios = Object.entries(query).filter(([, v]) => v !== '' && v !== null && v !== undefined);
    return limpios.length ? '?' + new URLSearchParams(limpios) : '';
  }

  async request(method, ruta, { body, query, mock } = {}) {
    // Con mocks leo el JSON de la carpeta mocks y no llamo al backend
    if (this.usarMocks && mock) {
      const url = new URL(`../mocks/${mock}.json`, import.meta.url);
      const json = await (await fetch(url)).json();
      if (!json.ok) throw json.error;
      return json;
    }

    let res;
    try {
      res = await fetch(`${this.baseUrl}${ruta}${this.armarQuery(query)}`, {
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

  get(ruta, query, mock) { return this.request('GET', ruta, { query, mock }); }
  post(ruta, body, mock) { return this.request('POST', ruta, { body, mock }); }
  put(ruta, body, mock) { return this.request('PUT', ruta, { body, mock }); }
  patch(ruta, body, mock) { return this.request('PATCH', ruta, { body, mock }); }
  delete(ruta, mock) { return this.request('DELETE', ruta, { mock }); }
}

// Una sola instancia para toda la app
export const api = new ApiCliente(Config.API_BASE_URL, Config.USE_MOCKS);
