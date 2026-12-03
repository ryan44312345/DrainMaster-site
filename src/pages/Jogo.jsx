import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  Maximize,
  Minimize,
  ArrowUpRight,
} from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { portalApi } from '../lib/portal-api';
import Header from '../components/Header';
import Footer from '../components/Footer';
import GameStory from '../components/GameStory';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import './game.css';

const etapas = [
  {
    titulo: 'Compre um barco',
    texto: 'Adquira seu primeiro barco para começar a limpeza.',
  },
  {
    titulo: 'Venda o lixo coletado',
    texto: 'Venda o lixo retirado do oceano para conseguir recursos.',
  },
  {
    titulo: 'Compre mais barcos',
    texto: 'Amplie sua frota para acelerar a limpeza.',
  },
  {
    titulo: 'Limpe toda a água',
    texto: 'Retire toda a poluição da cidade e complete o desafio.',
  },
];

const Jogo = () => {
  const { user, token } = useAuth();
  const frame = useRef(null);
  const gameContainer = useRef(null);

  const [saveStatus, setSaveStatus] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [gameStarted, setGameStarted] = useState(false);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const html = document.documentElement;
    let lenis;
    const configure = () => {
      lenis?.destroy();
      html.removeAttribute('data-game-scroll');
      if (preference.matches) { lenis = null; return; }
      html.setAttribute('data-game-scroll', '');
      lenis = new Lenis({
        autoRaf: true,
        duration: .9,
        smoothWheel: true,
        anchors: { offset: -80 },
        prevent: node => Boolean(node.closest('.game-canvas, #main-mobile-menu')),
      });
      lenis.on('scroll', ScrollTrigger.update);
    };
    const fullscreen = () => {
      if (document.fullscreenElement) lenis?.stop();
      else lenis?.start();
    };
    configure();
    preference.addEventListener('change', configure);
    document.addEventListener('fullscreenchange', fullscreen);
    return () => {
      preference.removeEventListener('change', configure);
      document.removeEventListener('fullscreenchange', fullscreen);
      lenis?.destroy();
      html.removeAttribute('data-game-scroll');
    };
  }, []);

  useEffect(() => {
    if (!('IntersectionObserver' in window)) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setGameStarted(true);
        observer.disconnect();
      }
    }, { threshold: .1 });
    observer.observe(gameContainer.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let active = true;
    const origin = window.location.origin;

    async function receive(event) {
      if (
        event.origin !== origin ||
        event.source !== frame.current?.contentWindow ||
        !token
      ) {
        return;
      }

      try {
        if (event.data?.type === 'drainmaster:ready') {
          const progress = await portalApi('game/progress', { token });

          if (active) {
            frame.current?.contentWindow?.postMessage(
              {
                type: 'drainmaster:restore',
                state: progress.state,
              },
              origin
            );
          }
        }

        if (
          event.data?.type === 'drainmaster:save' &&
          event.data.state &&
          typeof event.data.state === 'object' &&
          !Array.isArray(event.data.state)
        ) {
          await portalApi('game/progress', {
            token,
            method: 'PUT',
            body: { state: event.data.state },
          });

          if (active) {
            setSaveStatus('Progresso salvo na sua conta.');
          }
        }
      } catch (error) {
        if (active) {
          setSaveStatus(error.message);
        }
      }
    }

    window.addEventListener('message', receive);

    return () => {
      active = false;
      window.removeEventListener('message', receive);
    };
  }, [token]);

  useEffect(() => {
    const handleFullscreen = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener('fullscreenchange', handleFullscreen);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreen);

      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

  async function toggleFullscreen() {
    if (!gameContainer.current) return;

    if (!document.fullscreenElement) {
      await gameContainer.current.requestFullscreen().catch(() => {});
    } else {
      await document.exitFullscreen().catch(() => {});
    }
  }

  return <div className="game-page">
    <Header story />
    <main>
      <GameStory />
      <section id="partida" className="game-session" aria-labelledby="game-session-heading" tabIndex={-1}>
        <div className="game-session-heading">
          <div><h2 id="game-session-heading">Comece pelo cais.</h2><p>Compre um barco, recolha os resíduos e use a venda da coleta para ampliar sua frota.</p></div>
          <a href="#guia-coleta" onClick={() => { document.getElementById('guia-coleta').open = true; }}>Consultar o guia <ArrowDown size={17} /></a>
        </div>
        <div ref={gameContainer} className="game-canvas">
          {gameStarted ? <iframe ref={frame} key={user?.id || 'guest'} src="/drainmaster-game/Jogo.html"
            title="DrainMaster — jogo de drenagem"
            allow="autoplay; gamepad; fullscreen 'none'" /> : <button className="game-load" onClick={() => setGameStarted(true)}>Carregar partida <ArrowDown size={20} /></button>}
          <button type="button" onClick={toggleFullscreen}
            aria-label={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'}
            title={isFullscreen ? 'Sair da tela cheia' : 'Entrar em tela cheia'} className="game-fullscreen">
            {isFullscreen ? <Minimize size={20} /> : <Maximize size={20} />}
          </button>
        </div>
        <div className="game-session-status">
          <p role="status">{saveStatus || (user ? `${user.name}, sua conta está conectada.` : 'Você está jogando como visitante.')}</p>
          {!user && <Link to="/login">Entrar na conta <ArrowUpRight size={17} /></Link>}
        </div>
        <p className="game-save-note">O salvamento na conta depende da integração do jogo com o site. Esta versão do jogo ainda não confirma a sincronização.</p>
        <details id="guia-coleta" className="game-guide">
          <summary>Como funciona a coleta</summary>
          <div className="game-guide-content">
            <h3>Do primeiro barco à próxima viagem</h3>
            <ol>{etapas.map(etapa => <li key={etapa.titulo}><strong>{etapa.titulo}</strong><p>{etapa.texto}</p></li>)}</ol>
          </div>
        </details>
        <div className="game-home-links"><a href="/#problemas">Entenda os alagamentos <ArrowUpRight size={20} /></a><a href="/#solucoes">Conheça as soluções <ArrowUpRight size={20} /></a></div>
      </section>
    </main>
    <Footer />
  </div>;
};

export default Jogo;
