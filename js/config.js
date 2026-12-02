// [Allison · T10·T34·T55 · API_BASE_URL local/producción y USE_MOCKS]
// Configuración de la app: a qué API se conecta y si usa los mocks
export class Config {
  static BACKEND_PRODUCCION = 'https://gestion-incidentes-ti-backend.vercel.app/api';

  // false: datos reales del backend · true: lee los JSON de /mocks
  static USE_MOCKS = false;

  // En Vercel: /api (vercel.json lo reenvía al backend y queda en el mismo dominio)
  // Docker local (nginx en el puerto 8080): backend local en el 3000
  // Live Server (puerto 5500): backend de producción
  static get API_BASE_URL() {
    const enLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
    if (!enLocal) return '/api';
    return location.port === '8080' ? 'http://localhost:3000/api' : Config.BACKEND_PRODUCCION;
  }
}
