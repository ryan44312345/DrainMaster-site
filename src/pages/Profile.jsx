import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { useAuth } from '../context/AuthContext';
import Lenis from 'lenis';
import { authApi } from '../lib/auth-api';
import { communityApi, uploadCommunityImage, IMAGE_TYPES } from '../lib/community-api';
import './profile.css';

// A página desce como a água da chuva: o que se muda todo dia fica na superfície,
// o que é definitivo (excluir a conta) fica no fundo, no escuro.
const LAYERS = {
  surface: { depth: '0 m', name: 'Superfície' },
  groups: { depth: '−1,5 m', name: 'Ramal' },
  gallery: { depth: '−4 m', name: 'Galeria' },
  bottom: { depth: '−9 m', name: 'Fundo' },
};

const initials = (name = '') => name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('').toUpperCase() || '?';
const since = (date) => new Date(date).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });

// Tampa de bueiro: grelha de ferro com as iniciais (ou a foto) no centro.
function ManholeCover({ user }) {
  return (
    <div className="profile-cover" aria-hidden="true">
      <svg viewBox="0 0 200 200">
        <defs>
          <path id="profile-rim" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0" />
        </defs>
        <circle cx="100" cy="100" r="96" className="profile-cover-ring" />
        <text className="profile-cover-rim"><textPath href="#profile-rim" startOffset="0">DRAINMASTER · ÁGUAS PLUVIAIS · CARAGUATATUBA ·</textPath></text>
        <circle cx="100" cy="100" r="66" className="profile-cover-plate" />
      </svg>
      <div className="profile-cover-center">
        {user.avatarUrl ? <img src={user.avatarUrl} alt="" referrerPolicy="no-referrer" /> : <span>{initials(user.name)}</span>}
      </div>
    </div>
  );
}

// Peixes por profundidade, todos virados para a esquerda. A cor base vem do CSS
// (currentColor); sombras no dorso e barriga clara são camadas por cima, então
// funcionam com qualquer cor. A cauda fica num grupo separado (.profile-fish-tail)
// para o CSS balançá-la a partir da junta com o corpo.
const shade = 'rgba(8, 20, 38, .35)';
const belly = 'rgba(255, 255, 255, .45)';
const Eye = ({ x, y, r }) => (
  <>
    <circle cx={x} cy={y} r={r} fill="#f4f8fb" />
    <circle cx={x - r * .15} cy={y} r={r * .62} fill="#0b1426" />
    <circle cx={x - r * .4} cy={y - r * .35} r={r * .22} fill="#fff" />
  </>
);

const FISH = {
  // Sardinha: corpo fino, dorso azulado, barriga prateada e pintinhas na lateral
  sardine: (
    <svg viewBox="0 0 66 24">
      <g className="profile-fish-tail">
        <path d="M47 12 C51 9 56 5 62 3 C59 8 58 10 58 12 C58 14 59 16 62 21 C56 19 51 15 47 12 Z" />
      </g>
      <path d="M2 12.5 C10 5.5 30 4.5 49 10 L49 14 C30 19.5 10 19 2 12.5 Z" />
      <path d="M3 11.5 C12 5.5 30 5 49 10 L49 11.5 C32 9 14 9.5 3 11.5 Z" fill={shade} />
      <path d="M4 13.5 C14 18 32 18.5 49 14 L49 13 C32 15 14 15 4 13.5 Z" fill={belly} />
      {[18, 23, 28, 33].map(x => <circle key={x} cx={x} cy="10.6" r=".9" fill={shade} />)}
      <path d="M13 8.5 C11.5 11 11.5 14 13 16.5" fill="none" stroke={shade} strokeWidth="1" strokeLinecap="round" />
      <path d="M30 6.6 L35 3.5 L38 7 Z" fill={shade} />
      <Eye x={8} y={11.4} r={2} />
    </svg>
  ),
  // Peixe de recife: alto, com nadadeira de espinhos, faixas claras e boquinha
  reef: (
    <svg viewBox="0 0 66 40">
      <g className="profile-fish-tail">
        <path d="M45 20 C50 15 56 8 63 6 C60 13 59 17 59 20 C59 23 60 27 63 34 C56 32 50 25 45 20 Z" />
      </g>
      <path d="M17 9 C21 3 27 1 33 2 L36 5 L39 3 L41 7 L44 6 L44 11 Z" />
      <path d="M22 30 C25 36 31 38 36 36 L33 31 Z" />
      <path d="M4 20 C10 7 30 4 47 14 L47 26 C30 36 10 33 4 20 Z" />
      <path d="M5 19 C11 8 30 5 47 14 L47 16 C32 10 16 11 5 19 Z" fill={shade} />
      <path d="M16 8.5 C20 14 20 26 16 31.5 L21 32.7 C25 26 25 14 21 7.6 Z" fill="rgba(255,255,255,.5)" />
      <path d="M30 6.5 C33 13 33 27 30 33.5 L34 33 C37 27 37 13 34 7.6 Z" fill="rgba(255,255,255,.35)" />
      <path d="M6 22 C14 30 30 32 46 25 L46 23.5 C32 28 16 27 6 22 Z" fill={belly} />
      <path d="M24 21 C27 23 30 23 32 21.5" fill="none" stroke={shade} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M4.2 20.5 L7.5 21.4" stroke="#0b1426" strokeWidth="1" strokeLinecap="round" />
      <Eye x={12} y={17} r={2.6} />
    </svg>
  ),
  // Peixe-lanterna: escuro, olho enorme e uma fileira de pontos que brilham
  lantern: (
    <svg viewBox="0 0 66 30">
      <g className="profile-fish-tail">
        <path d="M45 15 C50 11 55 6 62 4 C59 10 58 13 58 15 C58 17 59 20 62 26 C55 24 50 19 45 15 Z" />
      </g>
      <path d="M3 15 C7 5 26 3 47 11 L47 19 C26 27 7 25 3 15 Z" />
      <path d="M4 14 C9 6 27 4 47 11 L47 13 C30 9 14 9 4 14 Z" fill="rgba(0,0,0,.35)" />
      <path d="M33 7.6 L37 4.5 L39 9 Z" fill="rgba(0,0,0,.35)" />
      <path d="M17 8 C15.5 12 15.5 18 17 22" fill="none" stroke="rgba(160,200,230,.35)" strokeWidth="1" strokeLinecap="round" />
      <circle cx="11" cy="13.5" r="5" fill="#cfe9f5" />
      <circle cx="10.3" cy="13.5" r="3.4" fill="#05080f" />
      <circle cx="9" cy="12" r="1" fill="#fff" />
      <g className="profile-fish-glow">
        {[[20, 20.5], [25, 21], [30, 20.8], [35, 20.2], [40, 19.2], [44, 18]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.3" />)}
        <circle cx="6" cy="18" r="1.1" />
      </g>
    </svg>
  ),
  // Peixe-diabo: corpo bojudo e áspero, mandíbula para fora com dentes, isca de luz
  angler: (
    <svg viewBox="0 0 88 56">
      <g className="profile-fish-tail">
        <path d="M66 32 C70 28 76 22 84 20 C81 27 80 30 80 33 C80 36 81 40 84 46 C76 44 70 37 66 32 Z" />
      </g>
      <path d="M12 30 C12 16 27 9 44 11 C59 13 68 22 68 32 C68 44 56 50 40 50 C26 50 14 46 12 30 Z" />
      <path d="M14 28 C16 17 29 11 44 12 C58 14 66 22 67 30 C56 22 34 18 14 28 Z" fill="rgba(0,0,0,.3)" />
      {[[36, 22, 1.4], [46, 20, 1.1], [54, 26, 1.3], [42, 30, 1], [58, 36, 1.2], [48, 41, 1], [30, 40, 1.1]].map(([x, y, r]) => <circle key={x} cx={x} cy={y} r={r} fill="rgba(160,190,220,.18)" />)}
      <path d="M44 38 C48 44 54 45 57 42 C53 41 49 39 46 36 Z" fill="rgba(0,0,0,.35)" />
      {/* boca: mandíbula de baixo projetada */}
      <path d="M12 30 C18 29 26 31 33 35 C30 41 22 44 8 41 C8 37 9 33 12 30 Z" fill="#04070d" />
      <path d="M13 31 L15 35 L17 31.3 L19.5 36 L21.5 32 L24 36.5 L26 33.2 L28.5 37" fill="none" stroke="#eef3f7" strokeWidth="1.2" strokeLinejoin="round" strokeLinecap="round" />
      <path d="M10 40 L12 36.5 L14 40.5 L16.5 37 L18.5 41 L21 37.5 L23 41.2" fill="none" stroke="#eef3f7" strokeWidth="1.1" strokeLinejoin="round" strokeLinecap="round" />
      <Eye x={26} y={23} r={2.6} />
      <path d="M33 12.5 C30 2 17 -1 10 6" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
      <circle className="profile-fish-lure" cx="10" cy="7.5" r="3.4" />
    </svg>
  ),
};

// Onde o mar aparece e quem nada nele. Em cada um, quanto mais embaixo, mais fundo.
const SEAS = {
  // Ramal: claro em cima (sardinhas), recife no meio, lanternas no escuro de baixo
  groups: [['sardine', 'a'], ['sardine', 'b'], ['sardine', 'c'], ['reef', 'a'], ['reef', 'b'], ['reef', 'd'], ['lantern', 'a'], ['lantern', 'b']],
  // Galeria (-4 m): meia-água, menos luz; peixes maiores e os primeiros que brilham
  gallery: [['reef', 'c'], ['lantern', 'e'], ['lantern', 'f']],
  // Fundo: lanternas no alto, peixe-diabo lá embaixo
  bottom: [['lantern', 'c'], ['lantern', 'd'], ['angler', 'a']],
};

// Onda que se repete sem emenda: duas voltas iguais lado a lado (2880 de largura);
// o CSS desliza metade da largura e recomeça, então parece um movimento contínuo.
function Wave({ className }) {
  return (
    <svg className={`profile-wave ${className}`} viewBox="0 0 2880 60" preserveAspectRatio="none">
      <path d="M0 0 V26 C180 44 360 8 540 26 C720 44 900 8 1080 26 C1200 38 1320 14 1440 26 C1620 44 1800 8 1980 26 C2160 44 2340 8 2520 26 C2640 38 2760 14 2880 26 V0 Z" />
    </svg>
  );
}

function SeaDecor({ tone }) {
  const deep = tone === 'bottom';
  return (
    <div className={`profile-sea profile-sea--${tone}`} aria-hidden="true">
      <Wave className="profile-wave--back" />
      <Wave className="profile-wave--top" />
      <div className="profile-sea-grain" />
      {SEAS[tone].map(([kind, slot]) => (
        <div key={kind + slot} className={`profile-fish profile-fish--${kind} profile-fish--${slot}`}>{FISH[kind]}</div>
      ))}
      {[0, 1, 2, 3, 4, 5].map(i => <span key={i} className={`profile-${deep ? 'snow' : 'bubble'} profile-drift--${i}`} />)}
    </div>
  );
}

// Praia da camada Superfície: faixa de areia molhada perto do mar, pedrinhas, conchas,
// uma estrela-do-mar e pegadas indo para a água, tudo nas laterais, longe do formulário.
const PEBBLES = [[6, 18, 12, '#b99e72'], [9.5, 25, 7, '#a68a5e'], [90, 12, 9, '#c4ab80'], [95, 28, 13, '#a98f63'], [4, 64, 9, '#b49a6e'], [96, 60, 7, '#9f855a'], [87, 74, 10, '#bba27a'], [13, 78, 6, '#a68a5e']];
const FOOTPRINTS = [[80, 4, -16], [84, 17, 12], [81, 31, -14], [85.5, 45, 10], [82.5, 59, -12], [87, 73, 8]];

function SandDecor() {
  return (
    <div className="profile-sand" aria-hidden="true">
      <div className="profile-sand-wet" />
      {PEBBLES.map(([x, y, r, color], i) => (
        <span key={i} className="profile-pebble" style={{ left: `${x}%`, top: `${y}%`, width: r * 2, height: r * 1.6, background: color }} />
      ))}
      {FOOTPRINTS.map(([x, y, turn], i) => (
        <svg key={i} className="profile-footprint" viewBox="0 0 20 34" style={{ left: `${x}%`, top: `${y}%`, transform: `rotate(${turn + 170}deg)` }}>
          <path d="M10 12 C15 12 16 18 15 24 C14 30 12 33 9.5 33 C6.5 33 5 30 5 25 C5 18 6 12 10 12 Z" />
          <ellipse cx="13.5" cy="6.5" rx="2.6" ry="3.1" /><ellipse cx="9" cy="5" rx="1.9" ry="2.3" />
          <ellipse cx="5.6" cy="6.4" rx="1.5" ry="1.9" /><ellipse cx="3.2" cy="8.8" rx="1.2" ry="1.5" />
        </svg>
      ))}
      {/* concha (vieira) */}
      <svg className="profile-shell profile-shell--a" viewBox="0 0 40 36">
        <path d="M20 34 L6 30 C1 22 2 10 10 4 C15 0.5 25 0.5 30 4 C38 10 39 22 34 30 Z" fill="#f4e6cf" />
        <path d="M20 34 L9 9 M20 34 L15 5 M20 34 L20 3.5 M20 34 L25 5 M20 34 L31 9 M20 34 L35 17 M20 34 L5 17" stroke="#d6b98f" strokeWidth="1.4" strokeLinecap="round" />
        <path d="M14 34 L26 34 L24 36 L16 36 Z" fill="#e7d2b2" />
      </svg>
      {/* concha espiral */}
      <svg className="profile-shell profile-shell--b" viewBox="0 0 40 30">
        <path d="M4 22 C2 12 12 4 22 6 C32 8 38 16 34 22 C31 27 22 28 18 24 C15 21 17 16 21 16 C24 16 25 19 23 20" fill="#efd8c0" stroke="#c99d78" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M4 22 C10 27 24 29 34 22" fill="none" stroke="#c99d78" strokeWidth="1.4" />
      </svg>
      {/* estrela-do-mar */}
      <svg className="profile-starfish" viewBox="0 0 50 50">
        <path d="M25 3 C27 12 29 17 34 19 C40 20 46 20 48 21 C42 25 37 28 36 32 C36 37 39 44 40 48 C34 44 29 40 25 40 C21 40 16 44 10 48 C11 44 14 37 14 32 C13 28 8 25 2 21 C4 20 10 20 16 19 C21 17 23 12 25 3 Z" fill="#f2a07b" />
        {[[25, 12], [25, 18], [37, 22], [31, 24], [33, 38], [29, 31], [17, 38], [21, 31], [13, 22], [19, 24], [25, 26]].map(([x, y]) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.3" fill="#ffd7bf" />)}
      </svg>
    </div>
  );
}

function Layer({ id, tone, title, children }) {
  const layer = LAYERS[id];
  return (
    <section className={`profile-layer profile-layer--${tone}`} aria-labelledby={`layer-${id}`}>
      {SEAS[tone] && <SeaDecor tone={tone} />}
      {tone === 'surface' && <SandDecor />}
      <div className="profile-layer-inner">
        <p className="profile-depth"><span>{layer.depth}</span>{layer.name}</p>
        <div className="profile-layer-body">
          <h2 id={`layer-${id}`}>{title}</h2>
          {children}
        </div>
      </div>
    </section>
  );
}

export default function Profile() {
  const { user, token, ready, refresh, logout } = useAuth();
  const navigate = useNavigate();
  const [groups, setGroups] = useState(null);
  const [notice, setNotice] = useState({ where: '', text: '', error: false });
  const [busy, setBusy] = useState('');
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const lenis = new Lenis({ autoRaf: true, duration: .9, smoothWheel: true });
    return () => lenis.destroy();
  }, []);

  useEffect(() => {
    if (!token) return;
    const controller = new AbortController();
    communityApi('groups', { token, signal: controller.signal }).then(setGroups).catch(failure => { if (failure.name !== 'AbortError') setGroups([]); });
    return () => controller.abort();
  }, [token]);

  async function submit(event, action) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setBusy(action); setNotice({ where: '', text: '', error: false });
    try {
      if (action === 'profile') {
        // Arquivo escolhido tem prioridade sobre o endereço digitado.
        // Ordem: remover > arquivo novo > endereço digitado > arquivo já enviado antes.
        const pick = async (key) => {
          if (data[`${key}Remove`]) return null;
          const file = data[`${key}File`];
          if (file instanceof File && file.size) return `/api/community/images/${(await uploadCommunityImage(file, token)).id}`;
          if (data[`${key}Url`]) return data[`${key}Url`];
          return user[`${key}Url`]?.startsWith('/api/') ? user[`${key}Url`] : null;
        };
        const avatarUrl = await pick('avatar');
        const bannerUrl = await pick('banner');
        await authApi.profile(token, { name: data.name, avatarUrl, bannerUrl });
        form.querySelectorAll('input[type=file]').forEach(input => { input.value = ''; });
        await refresh();
        setNotice({ where: action, text: 'Perfil atualizado.', error: false });
      } else if (action === 'password') {
        await authApi.changePassword(token, data);
        await logout().catch(() => {}); navigate('/login');
      } else if (action === 'delete') {
        await authApi.remove(token, data.password);
        await logout().catch(() => {}); navigate('/');
      }
    } catch (failure) { setNotice({ where: action, text: failure.message, error: true }); }
    finally { setBusy(''); }
  }

  async function signOut() {
    try { await logout(); navigate('/'); }
    catch { setNotice({ where: 'password', text: 'Não foi possível encerrar a sessão no servidor.', error: true }); }
  }

  const feedback = (where) => notice.where === where && notice.text
    ? <p role={notice.error ? 'alert' : 'status'} className={`profile-feedback${notice.error ? ' is-error' : ''}`}>{notice.text}</p>
    : null;

  if (!ready) return <main className="profile-page"><p className="profile-state" role="status">Carregando…</p></main>;
  if (!user) return (
    <main className="profile-page">
      <div className="profile-guest">
        <h1>Seu perfil fica aqui embaixo.</h1>
        <p>Entre na sua conta para ver seus grupos e mudar seus dados.</p>
        <Link className="profile-button" to="/login">Entrar</Link>
      </div>
    </main>
  );

  return (
    <main className="profile-page">
      <div className={`profile-banner${user.bannerUrl ? ' has-banner' : ''}`} style={user.bannerUrl ? { '--banner': `url("${encodeURI(user.bannerUrl)}")` } : undefined}>
      <header className="profile-head">
        <ManholeCover user={user} />
        <div className="profile-id">
          <p className="profile-kicker">Perfil{user.role === 'ADMIN' && <> · <Link to="/admin">administração</Link></>}</p>
          <h1>{user.name}</h1>
          <p className="profile-meta">{user.email}<span aria-hidden="true"> · </span><br className="profile-meta-break" />no DrainMaster desde {since(user.createdAt)}</p>
        </div>
      </header>
      </div>

      <Layer id="surface" tone="surface" title="Como você aparece">
        <p className="profile-lead">É o nome e a foto que os outros veem na comunidade e no bate-papo.</p>
        <form className="profile-form" onSubmit={e => submit(e, 'profile')}>
          <label>Nome de exibição<input name="name" defaultValue={user.name} required minLength={2} maxLength={100} disabled={!!busy} /></label>
          <label>Endereço da foto (HTTPS)<input name="avatarUrl" type="url" defaultValue={user.avatarUrl?.startsWith('https://') ? user.avatarUrl : ''} maxLength={2048} pattern="https://.*" placeholder="https://…" disabled={!!busy} /></label>
          <label>Ou envie uma foto do seu computador<input name="avatarFile" type="file" accept={IMAGE_TYPES.join(",")} disabled={!!busy} /></label>
          {user.avatarUrl && <label className="profile-check"><input name="avatarRemove" type="checkbox" disabled={!!busy} />Remover a foto atual</label>}
          <label>Endereço do banner (HTTPS)<input name="bannerUrl" type="url" defaultValue={user.bannerUrl?.startsWith('https://') ? user.bannerUrl : ''} maxLength={2048} pattern="https://.*" placeholder="https://…" disabled={!!busy} /></label>
          <label>Ou envie um banner do seu computador<input name="bannerFile" type="file" accept={IMAGE_TYPES.join(",")} disabled={!!busy} /></label>
          {user.bannerUrl && <label className="profile-check"><input name="bannerRemove" type="checkbox" disabled={!!busy} />Remover o banner atual</label>}
          <p className="profile-hint">PNG, JPEG, WebP ou GIF de até 3 MB. Banner ideal: 1920 × 600.</p>
          <div className="profile-actions"><button className="profile-button" disabled={!!busy}>{busy === 'profile' ? 'Salvando…' : 'Salvar'}</button>{feedback('profile')}</div>
        </form>
      </Layer>

      <Layer id="groups" tone="groups" title="Seus grupos">
        {!groups ? <p className="profile-lead" role="status">Carregando grupos…</p>
          : !groups.length ? <p className="profile-lead">Você ainda não entrou em nenhum grupo. Crie um e mande o link para os amigos, ou cole o convite que recebeu.</p>
          : <>
              <p className="profile-lead">Conversas fechadas com quem você chamou. Toque num grupo para abrir o chat.</p>
              <ul className="profile-groups">
                {groups.map(group => (
                  <li key={group.id}>
                    <Link to={`/comunidade/grupos/${group.id}`}>
                      <span className="profile-group-mark" aria-hidden="true">{initials(group.name).slice(0, 1)}</span>
                      <span className="profile-group-text">
                        <strong>{group.name}</strong>
                        {group.description && <em>{group.description}</em>}
                        <small>{group.memberCount} {group.memberCount === 1 ? 'pessoa' : 'pessoas'} · {group.messageCount} {group.messageCount === 1 ? 'mensagem' : 'mensagens'}{group.ownerId === user.id ? ' · você criou' : ''}</small>
                      </span>
                      <span className="profile-group-go" aria-hidden="true">→</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>}
        <div className="profile-group-links">
          <Link className="profile-button" to="/comunidade/grupos">Criar um grupo</Link>
          <Link className="profile-link-button" to="/comunidade/grupos">Entrar com um convite</Link>
        </div>
      </Layer>

      <Layer id="gallery" tone="gallery" title="Senha e sessão">
        <p className="profile-lead">Trocar a senha desconecta você de todos os aparelhos.</p>
        <form className="profile-form" onSubmit={e => submit(e, 'password')}>
          <label>Senha atual<input name="currentPassword" type="password" autoComplete="current-password" required disabled={!!busy} /></label>
          <label>Nova senha (12 a 128 caracteres)<input name="password" type="password" autoComplete="new-password" required minLength={12} maxLength={128} disabled={!!busy} /></label>
          <div className="profile-actions">
            <button className="profile-button" disabled={!!busy}>{busy === 'password' ? 'Trocando…' : 'Trocar senha'}</button>
            <button type="button" className="profile-link-button" onClick={signOut} disabled={!!busy}>Sair só deste aparelho</button>
            {feedback('password')}
          </div>
        </form>
      </Layer>

      <Layer id="bottom" tone="bottom" title="Excluir conta">
        <p className="profile-lead">Apaga sua conta, seu progresso no jogo, o que você escreveu e os grupos que você criou. Não tem volta.</p>
        {!deleting
          ? <button type="button" className="profile-link-button" onClick={() => setDeleting(true)}>Quero excluir minha conta</button>
          : <form className="profile-form" onSubmit={e => submit(e, 'delete')}>
              <label>Confirme com sua senha<input name="password" type="password" autoComplete="current-password" required disabled={!!busy} /></label>
              <div className="profile-actions">
                <button className="profile-button profile-button--danger" disabled={!!busy}>{busy === 'delete' ? 'Excluindo…' : 'Excluir para sempre'}</button>
                <button type="button" className="profile-link-button" onClick={() => setDeleting(false)}>Cancelar</button>
                {feedback('delete')}
              </div>
            </form>}
      </Layer>
    </main>
  );
}
