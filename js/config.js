// [Allison · T10·T34·T55 · API_BASE_URL local/producción y USE_MOCKS]
const enLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
const BACKEND_PRODUCCION = 'https://gestion-incidentes-ti-backend.vercel.app/api';

// En Vercel: /api (vercel.json lo reenvía al backend y queda en el mismo dominio)
// Docker local (nginx en el puerto 8080): backend local en el 3000
// Live Server (puerto 5500): backend de producción
export const API_BASE_URL = !enLocal
  ? '/api'
  : location.port === '8080' ? 'http://localhost:3000/api' : BACKEND_PRODUCCION;

// false: datos reales del backend · true: lee los JSON de /mocks
export const USE_MOCKS = false;

// [Evelyn · Auth] Cuentas demo en el login: se dejan visibles para la evaluación en línea.
// En un despliegue real se pone en false y se ocultan (las cuentas siguen en la base hasta cambiarles la clave).
export const MOSTRAR_CUENTAS_DEMO = true;
