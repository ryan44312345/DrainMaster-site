import { useEffect, useRef, useState } from 'react';
import { ArrowDown } from 'lucide-react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './game-story.css';

gsap.registerPlugin(ScrollTrigger);
const STORY_FPS = 24;

const chapters = [
  { title: 'DrainMaster', text: 'A história começa na água. Role para acompanhar até chegar à partida.' },
  { title: 'A chuva muda o cenário.', text: 'No mundo do jogo, os resíduos começam a se acumular na água.' },
  { title: 'Cada coleta ajuda a ampliar a frota.', text: 'Recolha o lixo, venda o material e use os recursos para comprar mais barcos.' },
  { title: 'O desafio começa no cais.', text: 'Compre seu primeiro barco e comece a retirar a poluição da água.' },
];

export default function GameStory() {
  const root = useRef(null);
  const video = useRef(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduced(preference.matches);
    preference.addEventListener('change', update);
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (!ready || failed || reduced) return;
    const media = video.current;
    const cards = [...root.current.querySelectorAll('.game-story-chapter')];
    let raf = 0;
    let target = 0;
    let disposed = false;

    // Seek to the latest scroll position, with no playback clock or catch-up tween.
    const seek = () => {
      raf = 0;
      if (disposed || media.seeking || media.readyState < 2) return;
      if (Math.abs(media.currentTime - target) > 1 / (STORY_FPS * 2)) media.currentTime = target;
    };
    const queueSeek = () => { if (!raf && !disposed) raf = requestAnimationFrame(seek); };
    const paint = progress => {
      // Match the prepared scroll video's frame grid, skipping repeated seeks
      // that would decode exactly the same frame.
      const lastFrame = Math.max(0, Math.round(media.duration * STORY_FPS) - 1);
      target = Math.round(progress * lastFrame) / STORY_FPS;
      queueSeek();
      const position = progress * chapters.length;
      cards.forEach((card, index) => {
        const local = position - index;
        const opacity = local < 0 ? 0 : local > 1 ? 0 : Math.min(1, local / .16, (1 - local) / .16);
        const visible = index === 0 && progress < .04 ? 1 : index === chapters.length - 1 && progress > .94 ? 1 : opacity;
        card.style.opacity = String(visible);
        card.style.transform = `translateY(${(1 - visible) * 24}px)`;
        const hidden = visible < .5;
        if (card.inert !== hidden) card.inert = hidden;
        if (card.getAttribute('aria-hidden') !== String(hidden)) card.setAttribute('aria-hidden', String(hidden));
      });
      root.current.style.setProperty('--story-progress', String(progress));
    };
    media.pause();
    media.addEventListener('seeked', queueSeek);
    media.addEventListener('loadeddata', queueSeek);
    const context = gsap.context(() => {
      ScrollTrigger.create({
        trigger: root.current,
        start: 'top top',
        end: () => `+=${Math.max(1, root.current.offsetHeight - window.innerHeight)}`,
        onUpdate: self => paint(self.progress),
        onRefresh: self => paint(self.progress),
      });
    }, root);
    ScrollTrigger.refresh();
    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      media.removeEventListener('seeked', queueSeek);
      media.removeEventListener('loadeddata', queueSeek);
      context.revert();
      root.current?.style.removeProperty('--story-progress');
      cards.forEach(card => {
        card.style.removeProperty('opacity');
        card.style.removeProperty('transform');
        card.inert = false;
        card.removeAttribute('aria-hidden');
      });
    };
  }, [ready, failed, reduced]);

  const staticMode = reduced || failed;
  return <section ref={root} className={`game-story${staticMode ? ' game-story--static' : ''}`} aria-label="A história do DrainMaster">
    <div className="game-story-stage">
      <video ref={video} className="game-story-video" muted playsInline preload="auto"
        controls={reduced} poster="/story/poster.jpg" aria-label="História ilustrada: o rio recebe resíduos durante a chuva e volta a ficar limpo"
        onLoadedMetadata={() => setReady(true)} onError={() => setFailed(true)}>
        <source src="/story/game-history.mp4" type="video/mp4" />
      </video>
      <div className="game-story-shade" aria-hidden="true" />
      <div className="game-story-copy">
        {chapters.map((chapter, index) => <article key={chapter.title} className="game-story-chapter" inert={!staticMode && index > 0}>
          {index === 0 ? <h1>{chapter.title}</h1> : <h2>{chapter.title}</h2>}
          <p>{index === 0 && staticMode ? (failed ? 'Leia a história e siga direto para a partida.' : 'Assista à história ou siga direto para a partida.') : chapter.text}</p>
          {index === chapters.length - 1 && <a className="game-story-play" href="#partida">Ir para a partida <ArrowDown size={20} /></a>}
        </article>)}
      </div>
      {!staticMode && <div className="game-story-bottom"><span><ArrowDown size={16} /> A história acompanha sua rolagem</span><span>Cenário fictício do jogo</span></div>}
      {failed && <p className="game-story-error" role="status">Não foi possível carregar o vídeo. Você pode seguir direto para o jogo.</p>}
      <div className="game-story-progress" aria-hidden="true" />
    </div>
  </section>;
}
