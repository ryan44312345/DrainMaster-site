import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { portalApi } from '../lib/portal-api';
import '../components/auth/auth.css';
export default function Admin() {
  const { user, token } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let active = true;
    if (user?.role !== 'ADMIN') return;
    Promise.all([portalApi('admin/report', { token }), portalApi('admin/users', { token })]).then(result => { if (active) setData(result); }).catch(e => { if (active) setError(e.message); });
    return () => { active = false; };
  }, [user, token]);
  async function moderate(row) {
    setBusy(true); setError('');
    try { await portalApi(`admin/users/${row.id}`, { token, method: 'PUT', body: { disabled: !row.disabled } }); setData([data[0], await portalApi('admin/users', { token })]); } catch (e) { setError(e.message); } finally { setBusy(false); }
  }
  return <main className="auth-page"><section className="account-panel"><Link to="/perfil">Minha conta</Link><h1>Administração</h1>{user?.role !== 'ADMIN' ? <p>Acesso restrito a administradores.</p> : <>
    {error && <p role="alert">{error}</p>}
    {!data ? <p role="status">Carregando…</p> : <><h2>Atividade cadastrada</h2><dl>{[['users', 'Contas'], ['saves', 'Jogadores com progresso salvo']].map(([key,label]) => <div key={key}><dt>{label}</dt><dd>{data[0][key]}</dd></div>)}</dl><h2>Moderar jogadores</h2>{data[1].filter(row => row.id !== user.id).map(row => <div key={row.id} className="directory-entry"><p>{row.name} · {row.email}</p><button disabled={busy} onClick={() => moderate(row)}>{row.disabled ? 'Reativar conta' : 'Desativar conta'}</button></div>)}</>}
  </>}</section></main>;
}
