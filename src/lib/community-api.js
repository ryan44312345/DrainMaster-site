const base = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '');

export const communityTopics = [
  { id: 'game', label: 'Dúvidas do jogo', description: 'Fases, barcos e coleta' },
  { id: 'strategy', label: 'Estratégias', description: 'Jeitos de ampliar a frota' },
  { id: 'city', label: 'Cidade e drenagem', description: 'Caraguatatuba fora do jogo' },
  { id: 'ideas', label: 'Ideias para o projeto', description: 'Sugestões para o DrainMaster' },
];

export async function communityApi(path, { token, method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${base}/community/${path}`, {
      method, cache: 'no-store', credentials: 'omit',
      signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000),
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}),
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Não foi possível conectar à comunidade. Tente novamente.');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const messages = { 400: 'Confira os campos e tente novamente.', 401: 'Sua sessão expirou. Entre novamente para participar.', 403: 'Você não tem permissão para esta ação.', 404: 'Esta discussão ou comentário não está mais disponível.', 429: 'Muitas ações em pouco tempo. Aguarde um minuto e tente novamente.' };
    const error = new Error(messages[response.status] || 'A comunidade está indisponível. Tente novamente em instantes.');
    error.status = response.status;
    throw error;
  }
  if (!result) throw new Error('A comunidade retornou uma resposta inesperada.');
  return result;
}

export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

export async function uploadCommunityImage(file, token) {
  if (!IMAGE_TYPES.includes(file.type)) throw new Error('Use uma imagem PNG, JPEG, WebP ou GIF.');
  if (file.size > 3 * 1024 * 1024) throw new Error('A imagem deve ter até 3 MB.');
  let response;
  try {
    response = await fetch(`${base}/community/images`, { method: 'POST', cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(30000), headers: { Authorization: `Bearer ${token}`, 'Content-Type': file.type }, body: file });
  } catch { throw new Error('Não foi possível enviar a imagem. Tente novamente.'); }
  const result = await response.json().catch(() => null);
  if (!response.ok || !result?.id) throw new Error(result?.message && typeof result.message === 'string' ? result.message : 'Não foi possível enviar a imagem.');
  return result;
}
