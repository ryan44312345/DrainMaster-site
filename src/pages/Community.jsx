import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router';
import { ArrowLeft, ArrowUpRight, Lock, MessageSquare, PenLine, RefreshCw, Search, Trash2, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { communityApi, communityTopics } from '../lib/community-api';
import { Author, CommentForm, CommunityGuidelines, CommunityLogin, CommunityTabs, PostForm, PostImage, ReplyGauge, topicName, Votes } from '../components/community/CommunityParts';
import './community.css';

function DeleteAction({ onDelete, label }) {
  const [confirming, setConfirming] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const trigger = useRef(null);
  if (!confirming) return <button ref={trigger} className="community-text-action" onClick={() => setConfirming(true)}><Trash2 size={15} />{label}</button>;
  return <span className="community-delete-confirm" role="group" aria-label="Confirmar exclusão"><span>Remover este conteúdo?</span><button autoFocus disabled={pending} onClick={async () => { setPending(true); setError(''); try { await onDelete(); setConfirming(false); } catch (failure) { setError(failure.message); } finally { setPending(false); } }}>Confirmar exclusão</button><button disabled={pending} onClick={() => { setConfirming(false); requestAnimationFrame(() => trigger.current?.focus()); }}>Cancelar</button>{error && <span role="alert">{error}</span>}</span>;
}

export default function Community() {
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const topic = communityTopics.some(item => item.id === params.get('topic')) ? params.get('topic') : '';
  const sort = ['recent', 'top', 'unanswered'].includes(params.get('sort')) ? params.get('sort') : 'recent';
  const q = (params.get('q') || '').slice(0, 120);
  const [search, setSearch] = useState(q);
  const [feed, setFeed] = useState({ items: [], total: 0, page: 1, hasMore: false });
  const [loading, setLoading] = useState(true);
  const [moreLoading, setMoreLoading] = useState(false);
  const [error, setError] = useState('');
  const [announcement, setAnnouncement] = useState('');
  const [composer, setComposer] = useState(false);
  const [reload, setReload] = useState(0);
  const queryKey = `${topic}|${sort}|${q}|${token || ''}`;
  const currentKey = useRef(queryKey);
  currentKey.current = queryKey;
  useEffect(() => { setSearch(q); }, [q]);
  useEffect(() => { document.title = 'Comunidade | DrainMaster'; }, []);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setMoreLoading(false);
    const query = new URLSearchParams({ sort, ...(topic ? { topic } : {}), ...(q ? { q } : {}) });
    communityApi(`posts?${query}`, { token, signal: controller.signal }).then(setFeed).catch(failure => { if (failure.name !== 'AbortError') setError(failure.message); }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [topic, sort, q, token, reload]);

  function filter(key, value) {
    setParams(previous => { const next = new URLSearchParams(previous); if (value) next.set(key, value); else next.delete(key); return next; });
  }
  async function more() {
    const key = queryKey;
    setMoreLoading(true); setError('');
    const query = new URLSearchParams({ sort, page: String(feed.page + 1), ...(topic ? { topic } : {}), ...(q ? { q } : {}) });
    try {
      const next = await communityApi(`posts?${query}`, { token });
      if (currentKey.current === key) setFeed(old => ({ ...next, items: [...old.items, ...next.items.filter(item => !old.items.some(previous => previous.id === item.id))] }));
    } catch (failure) { if (currentKey.current === key) setError(failure.message); }
    finally { if (currentKey.current === key) setMoreLoading(false); }
  }
  async function vote(post, value) {
    setError('');
    try {
      const result = await communityApi(`posts/${post.id}/vote`, { token, method: 'PUT', body: { value } });
      setFeed(old => ({ ...old, items: old.items.map(item => item.id === post.id ? { ...item, ...result } : item) }));
      setAnnouncement('Voto atualizado.');
    } catch (failure) { setError(failure.message); }
  }

  return <main className="community-page">
    <header className="community-intro">
      <div><p className="community-kicker">COMUNIDADE · CARAGUATATUBA</p><h1><span>Coleta no jogo,</span><span>drenagem na <em>cidade.</em></span></h1></div>
      <div className="community-intro-side"><p>Dúvidas sobre as fases, estratégias de frota e o que acontece com a água quando chove em Caraguatatuba.</p>{user ? <button className="community-primary" onClick={() => setComposer(true)}><PenLine size={18} />Nova discussão</button> : <CommunityLogin className="community-primary">Entrar para publicar</CommunityLogin>}{user && <Link className="community-text-action" to="/comunidade/grupos"><Users size={16} />Grupos de amigos</Link>}</div>
    </header>
    
    <div className="community-folder">
      <CommunityTabs topic={topic} onTopic={value => filter('topic', value)} />
      <section className="community-folder-body community-feed" aria-labelledby="community-feed-heading" aria-busy={loading}>
        {composer && user && <PostForm onCancel={() => setComposer(false)} onSubmit={async values => { const post = await communityApi('posts', { token, method: 'POST', body: values }); navigate(`/comunidade/${post.id}`); }} />}
        <div className="community-feed-heading">
          <h2 id="community-feed-heading">{topic ? topicName(topic) : 'Todas as discussões'}</h2>
          <form className="community-search" role="search" onSubmit={event => { event.preventDefault(); filter('q', search.trim()); }}><label className="community-sr-only" htmlFor="community-search">Buscar discussões</label><Search size={18} /><input id="community-search" type="search" maxLength={120} placeholder="Buscar uma dúvida ou conversa" value={search} onChange={event => setSearch(event.target.value)} /><button type="submit">Buscar</button></form>
        </div>
        <div className="community-feed-tools"><div className="community-sort" aria-label="Ordenar discussões">{[['recent', 'Recentes'], ['top', 'Mais votadas'], ['unanswered', 'Sem respostas']].map(([id, label]) => <button key={id} aria-pressed={sort === id} onClick={() => filter('sort', id)}>{label}</button>)}</div><div className="community-feed-count">{!loading && !error && <span>{feed.total} {feed.total === 1 ? 'discussão' : 'discussões'}</span>}<button className="community-icon" aria-label="Atualizar discussões" disabled={loading} onClick={() => setReload(value => value + 1)}><RefreshCw size={17} /></button></div></div>
        <p className="community-sr-only" role="status">{announcement}</p>
        {error && <div className="community-error" role="alert"><p>{error}</p><button onClick={() => setReload(value => value + 1)}>Tentar novamente</button></div>}
        {loading ? <p className="community-state" role="status">Carregando discussões…</p> : !error && !feed.items.length ? <div className="community-empty"><MessageSquare size={30} /><h3>{q || topic ? 'Nenhuma discussão encontrada' : 'A primeira conversa pode ser sua.'}</h3><p>{q || topic ? 'Tente outro termo ou explore todos os assuntos.' : 'Conte uma dúvida do jogo ou abra uma conversa sobre drenagem em Caraguatatuba.'}</p>{q || topic ? <button className="community-text-action" onClick={() => setParams({})}>Limpar filtros <ArrowUpRight size={17} /></button> : user ? <button className="community-primary" onClick={() => setComposer(true)}>Abrir discussão <PenLine size={17} /></button> : <CommunityLogin className="community-text-action" />}</div> : !loading && <ol className="community-post-list">{feed.items.map(post => <li className="community-post-row" key={post.id}>
          <ReplyGauge count={post.commentCount} />
          <div className="community-post-summary">
            <div className="community-meta"><Link className="community-topic" to={`/comunidade?topic=${post.topic}`}>{topicName(post.topic)}</Link><Author item={post} /></div>
            <h3><Link to={`/comunidade/${post.id}`}>{post.title}</Link></h3>
            <p className="community-excerpt">{post.body}</p>
            <PostImage src={post.imageUrl} className="community-row-image" />
            <div className="community-row-actions"><Votes item={post} label={post.title} onVote={value => vote(post, value)} /><Link className="community-comment-link" to={`/comunidade/${post.id}`}>Ler discussão <ArrowUpRight size={15} /></Link></div>
          </div>
        </li>)}</ol>}
        {!loading && feed.hasMore && <button className="community-load-more" disabled={moreLoading} onClick={more}>{moreLoading ? 'Carregando…' : 'Carregar mais discussões'}</button>}
        <CommunityGuidelines />
      </section>
    </div>
  </main>;
}

function CommentThread({ item, childrenByParent, user, onReply, onVote, onDelete, replyId, onCancelReply, depth = 0 }) {
  return <li className={`community-comment${item.deleted ? ' is-deleted' : ''}`}>
    <Author item={item} /><p className="community-comment-body">{item.body}</p>
    {!item.deleted && <div className="community-comment-actions"><Votes item={item} label={`comentário de ${item.author.name}`} onVote={value => onVote(item.id, value)} />{user && <button className="community-text-action" onClick={() => onReply(item.id)}><MessageSquare size={15} />Responder</button>}{user && (user.id === item.authorId || user.role === 'ADMIN') && <DeleteAction label="Remover comentário" onDelete={() => onDelete(item.id)} />}</div>}
    {replyId === item.id && <CommentForm replyTo={item.author?.name || 'comentário'} onCancel={onCancelReply} onSubmit={body => onReply(item.id, body)} />}
    {childrenByParent[item.id]?.length > 0 && <ol className={`community-replies${depth >= 2 ? ' is-flat' : ''}`}>{childrenByParent[item.id].map(child => <CommentThread key={child.id} item={child} childrenByParent={childrenByParent} user={user} onReply={onReply} onVote={onVote} onDelete={onDelete} replyId={replyId} onCancelReply={onCancelReply} depth={depth + 1} />)}</ol>}
  </li>;
}

export function CommunityDiscussion() {
  const { id } = useParams();
  const { user, token } = useAuth();
  const navigate = useNavigate();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState({ items: [], page: 1, hasMore: false });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(false);
  const [replyId, setReplyId] = useState(null);
  const [moreLoading, setMoreLoading] = useState(false);
  const [reload, setReload] = useState(0);
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }); }, [id]);
  useEffect(() => {
    const controller = new AbortController();
    setLoading(true); setError(''); setEditing(false); setReplyId(null);
    Promise.all([communityApi(`posts/${id}`, { token, signal: controller.signal }), communityApi(`posts/${id}/comments`, { token, signal: controller.signal })]).then(([discussion, result]) => { setPost(discussion); setComments(result); document.title = `${discussion.title} | Comunidade DrainMaster`; }).catch(failure => { if (failure.name !== 'AbortError') { setPost(null); setError(failure.message); } }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id, token, reload]);

  async function addComment(body, parentId) {
    const result = await communityApi(`posts/${id}/comments`, { token, method: 'POST', body: { body, ...(parentId ? { parentId } : {}) } });
    setComments(old => ({ ...old, items: [...old.items, result] }));
    setPost(old => ({ ...old, commentCount: old.commentCount + 1 }));
    setReplyId(null);
  }
  async function vote(kind, targetId, value) {
    setError('');
    try {
      const result = await communityApi(`${kind}/${targetId}/vote`, { token, method: 'PUT', body: { value } });
      if (kind === 'posts') setPost(old => ({ ...old, ...result }));
      else setComments(old => ({ ...old, items: old.items.map(item => item.id === targetId ? { ...item, ...result } : item) }));
    } catch (failure) { setError(failure.message); }
  }
  async function removeComment(commentId) {
    await communityApi(`comments/${commentId}`, { token, method: 'DELETE' });
    setComments(old => ({ ...old, items: old.items.map(item => item.id === commentId ? { ...item, deleted: true, body: 'Comentário removido.', author: null, authorId: null, score: 0, myVote: 0 } : item) }));
    setPost(old => ({ ...old, commentCount: Math.max(0, old.commentCount - 1) }));
  }
  async function more() {
    setMoreLoading(true); setError('');
    try { const result = await communityApi(`posts/${id}/comments?page=${comments.page + 1}`, { token }); setComments(old => ({ ...result, items: [...old.items, ...result.items.filter(item => !old.items.some(existing => existing.id === item.id))] })); }
    catch (failure) { setError(failure.message); }
    finally { setMoreLoading(false); }
  }
  const loadedIds = new Set(comments.items.map(item => item.id));
  const childrenByParent = {};
  comments.items.forEach(item => { const parent = item.parentId && loadedIds.has(item.parentId) ? item.parentId : 'root'; (childrenByParent[parent] ||= []).push(item); });

  return <main className="community-page community-discussion-page">
    <Link className="community-back" to={post?.groupId ? `/comunidade/grupos/${post.groupId}` : '/comunidade'}><ArrowLeft size={18} />{post?.groupId ? 'Voltar ao grupo' : 'Todas as discussões'}</Link>
    <div className="community-folder">
      <CommunityTabs topic={post?.topic ?? null} onTopic={topic => navigate(`${post?.groupId ? `/comunidade/grupos/${post.groupId}` : '/comunidade'}${topic ? `?topic=${topic}` : ''}`)} />
      <div className="community-folder-body community-discussion" aria-busy={loading}>
        {error && <div className="community-error" role="alert"><p>{error}</p>{!post && <button onClick={() => setReload(value => value + 1)}>Tentar novamente</button>}</div>}
        {loading ? <p className="community-state" role="status">Carregando discussão…</p> : post && <>
          {editing ? <PostForm initial={post} onCancel={() => setEditing(false)} onSubmit={async values => { const result = await communityApi(`posts/${id}`, { token, method: 'PATCH', body: values }); setPost(result); setEditing(false); }} /> : <article className="community-full-post"><Link className="community-topic" to={`/comunidade?topic=${post.topic}`}>{topicName(post.topic)}</Link>{post.groupId && <span className="community-private"><Lock size={14} />Conversa privada do grupo</span>}<h1>{post.title}</h1><Author item={post} /><p className="community-full-body">{post.body}</p><PostImage src={post.imageUrl} alt={`Imagem anexada a ${post.title}`} /><div className="community-post-actions"><Votes item={post} label={post.title} onVote={value => vote('posts', post.id, value)} /><ReplyGauge count={post.commentCount} />{user?.id === post.authorId && <button className="community-text-action" onClick={() => setEditing(true)}><PenLine size={15} />Editar</button>}{user && (user.id === post.authorId || user.role === 'ADMIN') && <DeleteAction label="Remover discussão" onDelete={async () => { await communityApi(`posts/${id}`, { token, method: 'DELETE' }); navigate(post.groupId ? `/comunidade/grupos/${post.groupId}` : '/comunidade', { replace: true }); }} />}</div></article>}
          <section className="community-comments" aria-labelledby="community-comments-heading"><h2 id="community-comments-heading">A conversa continua aqui</h2>{user ? <CommentForm onSubmit={body => addComment(body)} /> : <div className="community-login-note"><p>Você pode ler a conversa sem conta. Para comentar ou votar, entre no DrainMaster.</p><CommunityLogin className="community-text-action" /></div>}
            {!comments.items.length ? <p className="community-state">Ainda não há comentários. Acrescente sua experiência.</p> : <ol className="community-comment-list">{childrenByParent.root?.map(item => <CommentThread key={item.id} item={item} childrenByParent={childrenByParent} user={user} onReply={(commentId, body) => body === undefined ? setReplyId(commentId) : addComment(body, commentId)} onVote={(commentId, value) => vote('comments', commentId, value)} onDelete={removeComment} replyId={replyId} onCancelReply={() => setReplyId(null)} />)}</ol>}
            {comments.hasMore && <button className="community-load-more" disabled={moreLoading} onClick={more}>{moreLoading ? 'Carregando…' : 'Carregar mais comentários'}</button>}
          </section>
        </>}
      </div>
    </div>
  </main>;
}
