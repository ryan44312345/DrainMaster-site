import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { authApi } from '../lib/auth-api';
import '../components/auth/auth.css';

export default function Account({ recovery = false }) {
  const { user, token, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const [resetToken] = useState(() => {
    if (!recovery) return '';
    const value = new URLSearchParams(window.location.hash.slice(1)).get('token') || '';
    window.history.replaceState(null, '', window.location.pathname);
    return value;
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  async function submit(event, action) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(true); setError(''); setMessage('');
    try {
      if (action === 'recovery') {
        const result = resetToken ? await authApi.reset(resetToken, data.password) : await authApi.forgot(data.email);
        setMessage(result.message);
      } else if (action === 'profile') {
        await authApi.profile(token, { name: data.name, ...(data.avatarUrl ? { avatarUrl: data.avatarUrl } : { avatarUrl: null }) });
        await refresh(); setMessage('Perfil atualizado.');
      } else if (action === 'password') {
        await authApi.changePassword(token, data);
        await logout().catch(() => {}); navigate('/login');
      } else {
        await authApi.remove(token, data.password);
        await logout().catch(() => {}); navigate('/');
      }
    } catch (failure) { setError(failure.message); }
    finally { setBusy(false); }
  }
  const field = (name, label, type = 'text', props = {}) => <div className="auth-field"><label htmlFor={name}>{label}</label><input id={name} name={name} type={type} required disabled={busy} {...props} /></div>;
  return <main className="auth-page"><section className="account-panel">
    <Link to="/">DrainMaster · Início</Link>
    <h1>{recovery ? 'Recuperar senha' : 'Minha conta'}</h1>
    {error && <p role="alert" className="auth-feedback auth-feedback--error">{error}</p>}
    {message && <p role="status" className="auth-feedback auth-feedback--success">{message}</p>}
    {recovery ? <form onSubmit={e => submit(e, 'recovery')}>
      <p>{resetToken ? 'Escolha uma nova senha de 12 a 128 caracteres.' : 'Enviaremos um link temporário para seu e-mail.'}</p>
      {resetToken ? field('password', 'Nova senha', 'password', { minLength: 12, maxLength: 128, autoComplete: 'new-password' }) : field('email', 'E-mail', 'email', { autoComplete: 'email' })}
      <button className="auth-submit" disabled={busy}>{busy ? 'Aguarde…' : resetToken ? 'Redefinir senha' : 'Enviar link'}</button>
      <Link to="/login">Voltar ao login</Link>
    </form> : !user ? <p><Link to="/login">Entre na sua conta</Link> para gerenciar seu perfil.</p> : <>
      <p>{user.email}</p>
      {user.role === 'ADMIN' && <Link to="/admin">Administrar portal</Link>}
      <form onSubmit={e => submit(e, 'profile')}>
        {field('name', 'Nome de exibição', 'text', { defaultValue: user.name, minLength: 2, maxLength: 100 })}
        {field('avatarUrl', 'Endereço HTTPS da foto', 'url', { required: false, defaultValue: user.avatarUrl || '', maxLength: 2048, pattern: 'https://.*' })}
        <button className="auth-submit" disabled={busy}>Salvar perfil</button>
      </form>
      <h2>Alterar senha</h2>
      <form onSubmit={e => submit(e, 'password')}>
        {field('currentPassword', 'Senha atual', 'password', { autoComplete: 'current-password' })}
        {field('password', 'Nova senha', 'password', { minLength: 12, maxLength: 128, autoComplete: 'new-password' })}
        <button className="auth-submit" disabled={busy}>Alterar senha e encerrar sessões</button>
      </form>
      <button className="auth-text-button" disabled={busy} onClick={async () => { try { await logout(); navigate('/'); } catch { setError('Não foi possível invalidar a sessão no servidor.'); } }}>Sair da conta</button>
      <h2>Excluir conta</h2>
      <p>A exclusão é permanente e remove seus dados. Confirme com sua senha.</p>
      {!deleting ? <button className="auth-text-button" onClick={() => setDeleting(true)}>Quero excluir minha conta</button> : <form onSubmit={e => submit(e, 'delete')}>
        {field('deletePassword', 'Confirme sua senha', 'password', { name: 'password', autoComplete: 'current-password' })}
        <button className="auth-submit" disabled={busy}>Excluir conta permanentemente</button>
        <button type="button" className="auth-text-button" onClick={() => setDeleting(false)}>Cancelar</button>
      </form>}
      <Link to="/jogo">Voltar ao jogo</Link>
    </>}
  </section></main>;
}
