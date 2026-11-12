const BASE = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '');
export async function portalApi(path, { token, method = 'GET', body } = {}) {
  let response;
  try {
    response = await fetch(`${BASE}/${path}`, { method, headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}), signal: AbortSignal.timeout(15000), cache: 'no-store' });
  } catch { throw new Error('Não foi possível conectar ao servidor. Tente novamente.'); }
  const result = await response.json().catch(() => null);
  if (!response.ok) throw new Error(response.status === 401 ? 'Sua sessão expirou. Entre novamente.' : response.status === 403 ? 'Acesso restrito à administração.' : 'Não foi possível concluir. Confira os dados e tente novamente.');
  return result;
}
