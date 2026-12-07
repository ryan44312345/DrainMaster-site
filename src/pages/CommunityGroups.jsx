import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowLeft, ArrowUpRight, Plus, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { communityApi } from '../lib/community-api';
import { CommunityLogin, CommunityTabs } from '../components/community/CommunityParts';
import './community.css';

export default function CommunityGroups() {
  const { user, token, ready } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState(null);
  const [error, setError] = useState('');
  const [creating, setCreating] = useState(false);
  const [pending, setPending] = useState(false);
  useEffect(() => { document.title = 'Grupos | Comunidade DrainMaster'; }, []);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    communityApi('groups', { token, signal: controller.signal }).then(setGroups).catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
    return () => controller.abort();
  }, [token]);
  async function create(event) {
    event.preventDefault();
    if (pending) return;
    setPending(true); setError('');
    try { const group = await communityApi('groups', { token, method: 'POST', body: Object.fromEntries(new FormData(event.currentTarget)) }); navigate(`/comunidade/grupos/${group.id}`); }
    catch (failure) { setError(failure.message); setPending(false); }
  }
  async function join(event) {
    event.preventDefault();
    const raw = String(new FormData(event.currentTarget).get('code')).trim();
    const code = raw.split('/').filter(Boolean).pop() || '';
    setError('');
    try { const group = await communityApi('groups/join', { token, method: 'POST', body: { code } }); navigate(`/comunidade/grupos/${group.id}`); }
    catch (failure) { setError(failure.status === 400 ? 'Confira o link de convite.' : failure.message); }
  }
  return <main className="community-page">
    <Link className="community-back" to="/comunidade"><ArrowLeft size={18} />Comunidade aberta</Link>
    <header className="community-intro">
      <div><p className="community-kicker">COMUNIDADE · GRUPOS PRIVADOS</p><h1><span>Conversa entre</span><span>a sua <em>turma.</em></span></h1></div>
      <div className="community-intro-side"><p>Crie um grupo para jogar e conversar com amigos. Só entra quem recebe o link de convite.</p>{user && <button className="community-primary" onClick={() => setCreating(true)}><Plus size={18} />Criar grupo</button>}</div>
    </header>
    {!ready ? <p className="community-state" role="status">Carregando…</p> : !user ? <div className="community-login-note"><p>Entre na sua conta para criar ou participar de grupos.</p><CommunityLogin className="community-text-action" /></div> : <div className="community-folder"><CommunityTabs current="grupos" onTopic={topic => navigate(`/comunidade${topic ? `?topic=${topic}` : ''}`)} /><div className="community-folder-body community-groups">
      {error && <p className="community-error" role="alert">{error}</p>}
      {creating && <form className="community-composer" onSubmit={create} aria-busy={pending}>
        <div className="community-composer-title"><h2>Novo grupo</h2></div>
        <label>Nome do grupo<input autoFocus name="name" required minLength={3} maxLength={60} placeholder="Ex.: Turma do 2º B" disabled={pending} /></label>
        <label>Sobre o grupo (opcional)<textarea name="description" maxLength={280} rows={3} placeholder="Do que vocês vão conversar?" disabled={pending} /></label>
        <div className="community-form-actions"><button type="button" className="community-text-action" onClick={() => setCreating(false)} disabled={pending}>Cancelar</button><button className="community-primary" disabled={pending}>{pending ? 'Criando…' : 'Criar grupo'} <Plus size={16} /></button></div>
      </form>}
      <form className="community-search community-join" onSubmit={join}><label className="community-sr-only" htmlFor="community-join">Link ou código de convite</label><Users size={18} /><input id="community-join" name="code" required placeholder="Cole aqui um link de convite" /><button type="submit">Entrar</button></form>
      {!groups ? <p className="community-state" role="status">Carregando grupos…</p> : !groups.length ? <div className="community-empty"><Users size={30} /><h3>Você ainda não está em nenhum grupo.</h3><p>Crie um e mande o link para seus amigos, ou cole acima o convite que recebeu.</p></div>
        : <ol className="community-post-list">{groups.map(group => <li className="community-post-row" key={group.id}>
          <span className="community-gauge" aria-hidden="true"><strong>{String(group.memberCount).padStart(2, '0')}</strong><small>{group.memberCount === 1 ? 'pessoa' : 'pessoas'}</small></span>
          <div className="community-post-summary"><p className="community-topic">{group.ownerId === user.id ? 'Criado por você' : 'Participante'} · {group.messageCount} {group.messageCount === 1 ? 'mensagem' : 'mensagens'}</p><h3><Link to={`/comunidade/grupos/${group.id}`}>{group.name}</Link></h3>{group.description && <p className="community-excerpt">{group.description}</p>}<div className="community-row-actions"><Link className="community-comment-link" to={`/comunidade/grupos/${group.id}`}>Abrir conversa <ArrowUpRight size={15} /></Link></div></div>
        </li>)}</ol>}
    </div></div>}
  </main>;
}

export function CommunityInvite() {
  const { code } = useParams();
  const { user, token, ready } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    communityApi('groups/join', { token, method: 'POST', body: { code }, signal: controller.signal }).then(group => navigate(`/comunidade/grupos/${group.id}`, { replace: true })).catch(failure => { if (failure.name !== 'AbortError') setError(failure.status === 400 ? 'Este link de convite não é válido.' : failure.message); });
    return () => controller.abort();
  }, [code, token, navigate]);
  return <main className="community-page">
    <header className="community-intro"><div><p className="community-kicker">CONVITE PARA GRUPO</p><h1>Você foi convidado.</h1></div></header>
    {!ready ? <p className="community-state" role="status">Carregando…</p> : !user ? <div className="community-login-note"><p>Entre na sua conta para participar do grupo.</p><CommunityLogin className="community-text-action" /></div>
      : error ? <div className="community-error" role="alert"><p>{error}</p><Link to="/comunidade/grupos">Ver meus grupos</Link></div> : <p className="community-state" role="status">Entrando no grupo…</p>}
  </main>;
}
