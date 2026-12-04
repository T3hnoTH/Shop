/**
 * Парсить JWT токен, згенерований через ASP.NET JwtSecurityTokenHandler,
 * та повертає дані користувача і об'єкт сесії.
 * @param {string} storageKey - Ключ у localStorage (за замовчуванням 'token')
 * @returns {object|null}
 */
export default function getUserDataFromToken(storageKey = 'token') {
  let token = localStorage.getItem(storageKey);
  if (!token) return null;

  token = token.replace(/^"|"$/g, '').trim();

  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = decodeURIComponent(
      window
        .atob(base64)
        .split('')
        .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
        .join('')
    );

    const payload = JSON.parse(jsonPayload);

    const CLAIM_KEYS = {
      id: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/nameidentifier',
      name: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name',
      email: 'http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress',
      role: 'http://schemas.microsoft.com/ws/2008/06/identity/claims/role'
    };

    const rawRoles = payload[CLAIM_KEYS.role] ?? payload.role;
    const roles = Array.isArray(rawRoles) ? rawRoles : rawRoles ? [rawRoles] : [];
    const isExpired = payload.exp ? Date.now() >= payload.exp * 1000 : false;

    if (isExpired) {
      localStorage.removeItem(storageKey);
      sessionStorage.removeItem('userSession');
      return null;
    }

    const userData = {
      id: payload[CLAIM_KEYS.id] || payload.nameid || payload.sub || null,
      login: payload[CLAIM_KEYS.name] || payload.unique_name || payload.name || null,
      email: payload[CLAIM_KEYS.email] || payload.email || null,
      roles,
      isExpired: false,
      token
    };

    // Створюємо/оновлюємо активну сесію користувача
    const session = {
      isAuthenticated: true,
      user: userData,
      createdAt: new Date().toISOString()
    };
    sessionStorage.setItem('userSession', JSON.stringify(session));

    return userData;
  } catch (error) {
    console.error('Не вдалося розпарсити JWT токен:', error);
    return null;
  }
}

export function clearUserSession(storageKey = 'token') {
  localStorage.removeItem(storageKey);
  sessionStorage.removeItem('userSession');
}