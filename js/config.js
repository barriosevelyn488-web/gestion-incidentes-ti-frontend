// [Allison · T10·T34·T55 · API_BASE_URL local/producción y USE_MOCKS]
// Elige la API según dónde se abre la página (Live Server / nginx local o Vercel).
const enLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
export const API_BASE_URL = enLocal
  ? 'http://localhost:3000/api'
  : 'https://gestion-incidentes-ti-backend.vercel.app/api';
// true: las pantallas leen /mocks/*.json (Día 1-2) · false: API real (Día 3, T34)
export const USE_MOCKS = true;
