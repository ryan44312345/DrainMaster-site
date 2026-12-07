import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { ArrowDown, ArrowLeft, Check, Copy, ImagePlus, Lock, LogOut, RefreshCw, SendHorizontal, Trash2, Users, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { communityApi, IMAGE_TYPES, uploadCommunityImage } from '../lib/community-api';
import { CommunityLogin, CommunityTabs } from '../components/community/CommunityParts';
import './community.css';

const base = (import.meta.env?.VITE_API_URL || '/api').replace(/\/$/, '');
const POLL_MS = 3000;

async function chatApi(path, { token, method = 'GET', body, signal } = {}) {
  let response;
  try {
    response = await fetch(`${base}/chat/${path}`, { method, cache: 'no-store', credentials: 'omit', signal: signal ? AbortSignal.any([signal, AbortSignal.timeout(15000)]) : AbortSignal.timeout(15000), headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) }, ...(body ? { body: JSON.stringify(body) } : {}) });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('Sem conexão com o bate-papo. Tentando de novo…');
  }
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    const messages = { 401: 'Sua sessão expirou. Entre novamente.', 404: 'Este grupo não está disponível para você.', 429: 'Muitas mensagens em pouco tempo. Aguarde um pouco.' };
    const error = new Error(messages[response.status] || (typeof result?.message === 'string' ? result.message : 'Não foi possível enviar. Tente novamente.'));
    error.status = response.status;
    throw error;
  }
  return result;
}

const time = value => new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' }).format(new Date(value));
function dayLabel(value) {
  const date = new Date(value);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const day = new Date(date); day.setHours(0, 0, 0, 0);
  const diff = Math.round((today - day) / 86400000);
  if (diff === 0) return 'Hoje';
  if (diff === 1) return 'Ontem';
  return new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'long', ...(date.getFullYear() !== today.getFullYear() ? { year: 'numeric' } : {}) }).format(date);
}
const nameColors = ['#226d89', '#a34a24', '#4c6b2f', '#6d3f8c', '#8a5a00', '#1f5f5b'];
const colorFor = id => nameColors[[...(id || '')].reduce((sum, char) => sum + char.charCodeAt(0), 0) % nameColors.length];
const merge = (old, incoming) => {
  const map = new Map(old.map(item => [item.seq, item]));
  incoming.forEach(item => map.set(item.seq, item));
  return [...map.values()].sort((a, b) => a.seq - b.seq);
};

function Bubble({ message, mine, showName, canDelete, onDelete }) {
  const [confirm, setConfirm] = useState(false);
  return <div className={`chat-row${mine ? ' is-mine' : ''}${showName ? ' starts-run' : ''}`}>
    <div className={`chat-bubble${message.deleted ? ' is-deleted' : ''}`}>
      {showName && !mine && <span className="chat-name" style={{ color: colorFor(message.authorId) }}>{message.author?.name || 'Conta removida'}</span>}
      {message.imageUrl && <a href={message.imageUrl} target="_blank" rel="noreferrer" className="chat-image"><img src={message.imageUrl} alt={`Imagem enviada por ${message.author?.name || 'participante'}`} loading="lazy" /></a>}
      {message.deleted ? <p>Mensagem apagada</p> : message.body && <p>{message.body}</p>}
      <span className="chat-meta"><time dateTime={message.createdAt}>{time(message.createdAt)}</time>{mine && !message.deleted && <Check size={13} aria-label="Enviada" />}</span>
    </div>
    {canDelete && !message.deleted && (confirm
      ? <span className="chat-delete-confirm"><button onClick={() => { setConfirm(false); onDelete(message); }}>Apagar</button><button onClick={() => setConfirm(false)} aria-label="Cancelar"><X size={14} /></button></span>
      : <button className="chat-delete" onClick={() => setConfirm(true)} aria-label="Apagar mensagem"><Trash2 size={14} /></button>)}
  </div>;
}

export function ChatRoom({ groupId, title, emptyText }) {
  const { user, token, ready } = useAuth();
  const [messages, setMessages] = useState([]);
  const [hasOlder, setHasOlder] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [sendError, setSendError] = useState('');
  const [text, setText] = useState('');
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const [sending, setSending] = useState(false);
  const [unseen, setUnseen] = useState(0);
  const listRef = useRef(null);
  const lastSeq = useRef(0);
  const nearBottom = useRef(true);
  const keepOffset = useRef(null);
  const input = useRef(null);
  const query = groupId ? `group=${groupId}&` : '';

  const scrollToBottom = useCallback((smooth = false) => {
    const list = listRef.current;
    if (list) list.scrollTo({ top: list.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    setUnseen(0);
  }, []);

  useEffect(() => { lastSeq.current = messages.at(-1)?.seq || lastSeq.current; }, [messages]);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);

  // Carga inicial: últimas mensagens.
  useEffect(() => {
    if (!ready) return;
    const controller = new AbortController();
    setLoading(true); setError(''); setMessages([]); lastSeq.current = 0;
    chatApi(`messages?${query}`, { token, signal: controller.signal })
      .then(result => { setMessages(result.items); setHasOlder(result.hasOlder); nearBottom.current = true; })
      .catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, token, ready]);

  // Busca novidades a cada 3 s enquanto a aba está visível.
  useEffect(() => {
    if (loading || !ready) return;
    let stopped = false;
    let timer;
    async function poll() {
      if (stopped) return;
      if (document.visibilityState === 'visible') {
        try {
          const result = await chatApi(`messages?${query}after=${lastSeq.current}`, { token });
          if (!stopped && result.items.length) {
            setMessages(old => merge(old, result.items));
            if (!nearBottom.current) setUnseen(count => count + result.items.filter(item => item.authorId !== user?.id).length);
          }
          if (!stopped) setError('');
        } catch (failure) { if (!stopped && failure.status === 404) setError(failure.message); }
      }
      timer = setTimeout(poll, POLL_MS);
    }
    timer = setTimeout(poll, POLL_MS);
    const wake = () => { if (document.visibilityState === 'visible') { clearTimeout(timer); poll(); } };
    document.addEventListener('visibilitychange', wake);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener('visibilitychange', wake); };
  }, [loading, query, token, ready, user?.id]);

  // Mantém o fim da conversa à vista, ou a posição ao carregar mensagens antigas.
  useLayoutEffect(() => {
    const list = listRef.current;
    if (!list) return;
    if (keepOffset.current !== null) { list.scrollTop = list.scrollHeight - keepOffset.current; keepOffset.current = null; return; }
    if (nearBottom.current) list.scrollTop = list.scrollHeight;
  }, [messages]);

  async function loadOlder() {
    const first = messages[0]?.seq;
    if (!first) return;
    try {
      const result = await chatApi(`messages?${query}before=${first}`, { token });
      keepOffset.current = listRef.current.scrollHeight - listRef.current.scrollTop;
      setMessages(old => merge(result.items, old));
      setHasOlder(result.hasOlder);
    } catch (failure) { setError(failure.message); }
  }

  function pick(event) {
    const chosen = event.target.files?.[0];
    event.target.value = '';
    if (!chosen) return;
    if (!IMAGE_TYPES.includes(chosen.type)) { setSendError('Use uma imagem PNG, JPEG, WebP ou GIF.'); return; }
    if (chosen.size > 3 * 1024 * 1024) { setSendError('A imagem deve ter até 3 MB.'); return; }
    setSendError(''); setFile(chosen); setPreview(URL.createObjectURL(chosen));
    input.current?.focus();
  }

  async function send(event) {
    event?.preventDefault();
    const body = text.trim();
    if (sending || (!body && !file)) return;
    setSending(true); setSendError('');
    try {
      const imageId = file ? (await uploadCommunityImage(file, token)).id : undefined;
      const message = await chatApi('messages', { token, method: 'POST', body: { body, ...(groupId ? { groupId } : {}), ...(imageId ? { imageId } : {}) } });
      nearBottom.current = true;
      setMessages(old => merge(old, [message]));
      setText(''); setFile(null); setPreview('');
      if (input.current) input.current.style.height = 'auto';
      requestAnimationFrame(() => input.current?.focus());
    } catch (failure) { setSendError(failure.message); }
    finally { setSending(false); }
  }

  async function remove(message) {
    try { const result = await chatApi(`messages/${message.seq}`, { token, method: 'DELETE' }); setMessages(old => merge(old, [result])); }
    catch (failure) { setSendError(failure.message); }
  }

  return <section className="chat" aria-label={title}>
    <div className="chat-log" ref={listRef} role="log" aria-live="polite" aria-busy={loading} onScroll={event => { const list = event.currentTarget; nearBottom.current = list.scrollHeight - list.scrollTop - list.clientHeight < 80; if (nearBottom.current) setUnseen(0); }}>
      {hasOlder && <button className="chat-older" onClick={loadOlder}>Carregar mensagens anteriores</button>}
      {loading ? <p className="chat-system">Carregando conversa…</p>
        : error && !messages.length ? <div className="chat-system" role="alert"><p>{error}</p></div>
          : !messages.length ? <p className="chat-system">{emptyText}</p>
            : messages.map((message, index) => {
              const previous = messages[index - 1];
              const newDay = !previous || dayLabel(previous.createdAt) !== dayLabel(message.createdAt);
              const showName = newDay || previous.authorId !== message.authorId || new Date(message.createdAt) - new Date(previous.createdAt) > 300000;
              const mine = message.authorId === user?.id;
              return <Fragment key={message.seq}>
                {newDay && <p className="chat-day"><span>{dayLabel(message.createdAt)}</span></p>}
                <Bubble message={message} mine={mine} showName={showName} canDelete={Boolean(user) && (mine || user.role === 'ADMIN')} onDelete={remove} />
              </Fragment>;
            })}
    </div>
    {unseen > 0 && <button className="chat-unseen" onClick={() => scrollToBottom(true)}><ArrowDown size={15} />{unseen} {unseen === 1 ? 'nova mensagem' : 'novas mensagens'}</button>}
    {error && messages.length > 0 && <p className="chat-offline" role="status"><RefreshCw size={13} />{error}</p>}
    {!user ? <div className="chat-login"><p>{groupId ? 'Entre para participar do grupo.' : 'Qualquer pessoa pode ler. Para mandar mensagens, entre na sua conta.'}</p><CommunityLogin className="community-primary">Entrar para conversar</CommunityLogin></div>
      : <form className="chat-composer" onSubmit={send}>
        {sendError && <p className="chat-send-error" role="alert">{sendError}</p>}
        {preview && <div className="chat-attachment"><img src={preview} alt="Imagem que será enviada" /><button type="button" onClick={() => { setFile(null); setPreview(''); }} aria-label="Remover imagem"><X size={14} /></button></div>}
        <div className="chat-composer-row">
          <label className="chat-attach" title="Enviar imagem"><ImagePlus size={20} /><span className="community-sr-only">Enviar imagem</span><input type="file" accept={IMAGE_TYPES.join(',')} onChange={pick} disabled={sending} /></label>
          <label className="community-sr-only" htmlFor={`chat-input-${groupId || 'papo'}`}>Mensagem</label>
          <textarea id={`chat-input-${groupId || 'papo'}`} ref={input} rows={1} maxLength={2000} value={text} placeholder="Mensagem" disabled={sending}
            onChange={event => { setText(event.target.value); event.target.style.height = 'auto'; event.target.style.height = `${Math.min(event.target.scrollHeight, 140)}px`; event.target.style.overflowY = event.target.scrollHeight > 140 ? 'auto' : 'hidden'; }}
            onKeyDown={event => { if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); send(); } }} />
          <button className="chat-send" disabled={sending || (!text.trim() && !file)} aria-label="Enviar mensagem"><SendHorizontal size={19} /></button>
        </div>
      </form>}
  </section>;
}

export default function PapoLivre() {
  const navigate = useNavigate();
  useEffect(() => { document.title = 'Papo livre | Comunidade DrainMaster'; }, []);
  return <main className="community-page">
    <header className="community-intro">
      <div><p className="community-kicker">COMUNIDADE · BATE-PAPO ABERTO</p><h1><span>Papo livre,</span><span>sobre <em>qualquer coisa.</em></span></h1></div>
      <div className="community-intro-side"><p>Conversa aberta em tempo real com quem joga o DrainMaster. Jogo, escola, música, o tempo lá fora.</p><Link className="community-text-action" to="/comunidade/grupos"><Users size={16} />Conversar só com amigos</Link></div>
    </header>
    <div className="community-folder">
      <CommunityTabs current="papo" onTopic={topic => navigate(`/comunidade${topic ? `?topic=${topic}` : ''}`)} />
      <div className="community-folder-body chat-body">
        <ChatRoom title="Papo livre" emptyText="Ninguém falou nada ainda. Diga oi!" />
      </div>
    </div>
  </main>;
}

const inviteLink = code => `${window.location.origin}/comunidade/convite/${code}`;

export function GroupChat() {
  const { groupId } = useParams();
  const { user, token, ready } = useAuth();
  const navigate = useNavigate();
  const [group, setGroup] = useState(null);
  const [error, setError] = useState('');
  const [info, setInfo] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);
  useEffect(() => { document.title = group ? `${group.name} | Comunidade DrainMaster` : 'Grupo | Comunidade DrainMaster'; }, [group]);
  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    setGroup(null); setError('');
    communityApi(`groups/${groupId}`, { token, signal: controller.signal }).then(setGroup).catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); });
    return () => controller.abort();
  }, [groupId, token]);
  if (!ready) return <main className="community-page"><p className="community-state" role="status">Carregando…</p></main>;
  if (!user) return <main className="community-page"><div className="community-login-note"><p>Grupos são privados. Entre na sua conta para ver a conversa.</p><CommunityLogin className="community-text-action" /></div></main>;
  const owner = group?.ownerId === user.id;
  async function copy() {
    try { await navigator.clipboard.writeText(inviteLink(group.inviteCode)); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    catch { setError('Não foi possível copiar. Selecione o link e copie manualmente.'); }
  }
  async function leave() {
    try { await communityApi(`groups/${group.id}/membership`, { token, method: 'DELETE' }); navigate('/comunidade/grupos', { replace: true }); }
    catch (failure) { setError(failure.message); }
  }
  return <main className="community-page">
    <Link className="community-back" to="/comunidade/grupos"><ArrowLeft size={18} />Meus grupos</Link>
    <div className="community-folder">
      <CommunityTabs current="grupos" onTopic={topic => navigate(`/comunidade${topic ? `?topic=${topic}` : ''}`)} />
      <div className="community-folder-body chat-body">
        {error && !group ? <div className="community-error" role="alert"><p>{error}</p><Link to="/comunidade/grupos">Ver meus grupos</Link></div> : !group ? <p className="community-state" role="status">Carregando grupo…</p> : <>
          <header className="chat-header">
            <button className="chat-header-main" onClick={() => setInfo(value => !value)} aria-expanded={info} aria-controls="chat-group-info">
              <span className="chat-group-avatar" aria-hidden="true">{group.name.slice(0, 1).toLocaleUpperCase('pt-BR')}</span>
              <span><strong>{group.name}</strong><small><Lock size={11} /> {group.members.map(member => member.id === user.id ? 'Você' : member.name.split(' ')[0]).join(', ')}</small></span>
            </button>
            <button className="community-text-action" onClick={() => setInfo(value => !value)} aria-expanded={info} aria-controls="chat-group-info"><Users size={16} />{info ? 'Fechar' : 'Convidar'}</button>
          </header>
          {info && <div className="chat-group-info" id="chat-group-info">
            {group.description && <p>{group.description}</p>}
            <p className="community-hint">Só quem tem este link entra no grupo. Envie para seus amigos.</p>
            <div className="community-invite"><input readOnly aria-label="Link de convite" value={inviteLink(group.inviteCode)} onFocus={event => event.target.select()} /><button type="button" onClick={copy} aria-label="Copiar link de convite">{copied ? <Check size={16} /> : <Copy size={16} />}</button></div>
            <div className="community-group-actions">
              {owner && <button className="community-text-action" onClick={async () => { try { setGroup(await communityApi(`groups/${group.id}/invite`, { token, method: 'POST' })); } catch (failure) { setError(failure.message); } }}><RefreshCw size={15} />Trocar link</button>}
              {!confirmLeave ? <button className="community-text-action" onClick={() => setConfirmLeave(true)}><LogOut size={15} />{owner ? 'Apagar grupo' : 'Sair do grupo'}</button>
                : <span className="community-delete-confirm" role="group" aria-label="Confirmar"><span>{owner ? 'Apagar o grupo e toda a conversa?' : 'Sair deste grupo?'}</span><button autoFocus onClick={leave}>Confirmar</button><button onClick={() => setConfirmLeave(false)}>Cancelar</button></span>}
            </div>
            {error && <p className="community-error" role="alert">{error}</p>}
          </div>}
          <ChatRoom groupId={group.id} title={`Conversa do grupo ${group.name}`} emptyText="Grupo criado. Mande a primeira mensagem!" />
        </>}
      </div>
    </div>
  </main>;
}
