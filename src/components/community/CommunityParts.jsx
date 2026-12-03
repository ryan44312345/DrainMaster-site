import { useState } from 'react';
import { Link, useLocation } from 'react-router';
import { ArrowDown, ArrowUp, ArrowUpRight, MessageSquare, Send, X } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { communityTopics } from '../../lib/community-api';

export const topicName = id => communityTopics.find(topic => topic.id === id)?.label || id;
export const communityDate = value => new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }).format(new Date(value));

export function CommunityLogin({ children = 'Entrar para participar', className = '' }) {
  const location = useLocation();
  return <Link className={className} to="/login" state={{ from: location.pathname + location.search }}>{children} <ArrowUpRight size={16} /></Link>;
}

export function CommunityAside({ topic, onTopic }) {
  return <aside className="community-aside">
    <nav aria-label="Assuntos da comunidade" className="community-topic-nav">
      <h2>Onde conversar</h2>
      <button className={!topic ? 'is-current' : ''} aria-pressed={!topic} onClick={() => onTopic('')}><span>Todas as discussões</span><ArrowUpRight size={16} /></button>
      {communityTopics.map(item => <button key={item.id} className={topic === item.id ? 'is-current' : ''} aria-pressed={topic === item.id} onClick={() => onTopic(item.id)}><span>{item.label}<small>{item.description}</small></span><ArrowUpRight size={16} /></button>)}
    </nav>
    <details className="community-guidelines"><summary>Antes de publicar</summary><p>Conte o contexto da sua dúvida. No jogo, diga em qual etapa está; sobre a cidade, explique o problema que quer discutir.</p><p>Respeite quem participa e preserve dados pessoais. Você pode discordar de uma ideia sem atacar a pessoa.</p><p>Os votos ajudam a ordenar as conversas. Não confirmam a veracidade de um relato.</p></details>
  </aside>;
}

export function Author({ item }) {
  return <span className="community-author">{item.author?.avatarUrl ? <img src={item.author.avatarUrl} alt="" width="24" height="24" loading="lazy" referrerPolicy="no-referrer" onError={event => { event.currentTarget.hidden = true; }} /> : <span className="community-initial" aria-hidden="true">{item.author?.name?.slice(0, 1).toLocaleUpperCase('pt-BR') || '—'}</span>}<span>{item.author?.name || 'Autor removido'}</span><span aria-hidden="true">·</span><time dateTime={item.createdAt}>{communityDate(item.createdAt)}</time></span>;
}

export function Votes({ item, label, onVote }) {
  const { user } = useAuth();
  const [pending, setPending] = useState(false);
  const vote = async value => {
    if (pending) return;
    setPending(true);
    try { await onVote(item.myVote === value ? 0 : value); } finally { setPending(false); }
  };
  return <div className="community-votes" aria-label={`Votos: ${label}`}>
    <button title={user ? 'Votar a favor' : 'Entre na conta para votar'} aria-label={`Votar a favor: ${label}`} aria-pressed={item.myVote === 1} disabled={!user || pending || item.deleted} onClick={() => vote(1)}><ArrowUp size={19} /></button>
    <span aria-label={`Saldo de votos: ${item.score}`}>{item.score}</span>
    <button title={user ? 'Votar contra' : 'Entre na conta para votar'} aria-label={`Votar contra: ${label}`} aria-pressed={item.myVote === -1} disabled={!user || pending || item.deleted} onClick={() => vote(-1)}><ArrowDown size={19} /></button>
  </div>;
}

export function PostForm({ initial, onSubmit, onCancel }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const values = Object.fromEntries(new FormData(event.currentTarget));
    setPending(true); setError('');
    try { await onSubmit(values); } catch (failure) { setError(failure.message); } finally { setPending(false); }
  }
  return <form className="community-composer" onSubmit={submit} aria-busy={pending}>
    <div className="community-composer-title"><h2>{initial ? 'Editar discussão' : 'Abrir uma discussão'}</h2><button type="button" className="community-icon" onClick={onCancel} aria-label="Fechar formulário"><X size={20} /></button></div>
    {error && <p className="community-error" role="alert">{error}</p>}
    <label>Assunto<select name="topic" defaultValue={initial?.topic || communityTopics[0].id} disabled={pending}>{communityTopics.map(topic => <option key={topic.id} value={topic.id}>{topic.label}</option>)}</select></label>
    <label>Título<input autoFocus name="title" required minLength={6} maxLength={160} defaultValue={initial?.title} placeholder="Qual dúvida ou ideia você quer compartilhar?" disabled={pending} /></label>
    <label>Conte o contexto<textarea name="body" required minLength={10} maxLength={4000} rows={6} defaultValue={initial?.body} placeholder="Explique o que aconteceu e o que você já tentou." disabled={pending} /></label>
    <p className="community-hint">Até 160 caracteres no título e 4.000 no texto. Não publique senhas ou dados pessoais.</p>
    <div className="community-form-actions"><button type="button" className="community-text-action" onClick={onCancel} disabled={pending}>Cancelar</button><button className="community-primary" disabled={pending}>{pending ? 'Salvando…' : initial ? 'Salvar alterações' : 'Publicar discussão'} <Send size={16} /></button></div>
  </form>;
}

export function CommentForm({ onSubmit, onCancel, replyTo }) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    const form = event.currentTarget;
    const body = String(new FormData(form).get('body')).trim();
    if (!body) { setError('Escreva seu comentário antes de enviar.'); return; }
    setPending(true); setError('');
    try { await onSubmit(body); form.reset(); } catch (failure) { setError(failure.message); } finally { setPending(false); }
  }
  return <form className="community-comment-form" onSubmit={submit} aria-busy={pending}>
    <label>{replyTo ? `Responder a ${replyTo}` : 'Seu comentário'}<textarea autoFocus={Boolean(replyTo)} name="body" required maxLength={2000} rows={3} placeholder="Acrescente sua experiência ou faça uma pergunta." disabled={pending} /></label>
    {error && <p role="alert" className="community-error">{error}</p>}
    <div className="community-form-actions">{onCancel && <button type="button" className="community-text-action" onClick={onCancel} disabled={pending}>Cancelar</button>}<button className="community-primary" disabled={pending}>{pending ? 'Enviando…' : replyTo ? 'Enviar resposta' : 'Comentar'} <MessageSquare size={16} /></button></div>
  </form>;
}
