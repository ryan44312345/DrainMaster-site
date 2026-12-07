import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi } from '../lib/auth-api';

const AuthContext = createContext(null);
const STORAGE_KEY = 'drainmaster.session';

// Guarda só o token e a validade; os dados do usuário vêm sempre do /auth/me.
function readStored() {
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
    if (typeof stored?.token === 'string' && Number.isFinite(stored.expiresAt) && stored.expiresAt > Date.now() + 5000) return stored;
  } catch { /* armazenamento indisponível ou corrompido */ }
  localStorage.removeItem(STORAGE_KEY);
  return null;
}

function store(session) {
  try {
    if (session) localStorage.setItem(STORAGE_KEY, JSON.stringify({ token: session.token, expiresAt: session.expiresAt }));
    else localStorage.removeItem(STORAGE_KEY);
  } catch { /* modo privado: a sessão continua só nesta aba */ }
}

function fromResult(result) {
  if (typeof result.access_token !== 'string' || !Number.isFinite(result.expires_in) || result.expires_in <= 0) {
    throw new Error('O servidor retornou uma sessão inválida. Tente novamente.');
  }
  return { token: result.access_token, expiresAt: Date.now() + result.expires_in * 1000 };
}

export function AuthProvider({ children }) {
  const [session, setSessionState] = useState(null);
  const [ready, setReady] = useState(false);
  const setSession = useCallback(next => {
    setSessionState(old => {
      const value = typeof next === 'function' ? next(old) : next;
      store(value);
      return value;
    });
  }, []);

  // Restaura a sessão ao abrir ou recarregar qualquer página.
  useEffect(() => {
    const stored = readStored();
    if (!stored) { setReady(true); return; }
    let cancelled = false;
    authApi.me(stored.token)
      .then(user => { if (!cancelled) setSession({ ...stored, user }); })
      .catch(() => { if (!cancelled) setSession(null); })
      .finally(() => { if (!cancelled) setReady(true); });
    return () => { cancelled = true; };
  }, [setSession]);

  // Renova o token um minuto antes de vencer; se não conseguir, encerra a sessão.
  useEffect(() => {
    if (!session) return;
    const wait = Math.max(0, session.expiresAt - Date.now() - 60000);
    const timer = setTimeout(async () => {
      try {
        const renewed = fromResult(await authApi.refresh(session.token));
        setSession(old => old && old.token === session.token ? { ...old, ...renewed } : old);
      } catch {
        setSession(old => old && old.token === session.token && old.expiresAt <= Date.now() + 1000 ? null : old);
      }
    }, wait);
    const expiry = setTimeout(() => setSession(old => old && old.expiresAt <= Date.now() ? null : old), Math.max(0, session.expiresAt - Date.now()));
    return () => { clearTimeout(timer); clearTimeout(expiry); };
  }, [session, setSession]);

  // Login ou logout em outra aba vale para esta também.
  useEffect(() => {
    function sync(event) {
      if (event.key !== STORAGE_KEY) return;
      const stored = readStored();
      if (!stored) { setSessionState(null); return; }
      authApi.me(stored.token).then(user => setSessionState({ ...stored, user })).catch(() => setSessionState(null));
    }
    window.addEventListener('storage', sync);
    return () => window.removeEventListener('storage', sync);
  }, []);

  async function login(credentials) {
    const next = fromResult(await authApi.login(credentials));
    const user = await authApi.me(next.token);
    setSession({ ...next, user });
  }

  return <AuthContext.Provider value={{ user: session?.user ?? null, token: session?.token, ready, login, refresh: async () => { const user = await authApi.me(session.token); setSession(old => old ? { ...old, user } : null); }, logout: async () => { try { if (session) await authApi.logout(session.token); } finally { setSession(null); } } }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error('useAuth deve estar dentro de AuthProvider.');
  return value;
}
