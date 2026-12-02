import React, { useEffect, useRef, useState } from 'react';
import {
  MousePointerClick,
  SlidersHorizontal,
  Trophy,
  Maximize,
  Minimize,
  ArrowUpRight,
} from 'lucide-react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { portalApi } from '../lib/portal-api';
import Header from '../components/Header';
import Footer from '../components/Footer';

const etapas = [
  {
    icon: MousePointerClick,
    titulo: 'Compre um barco',
    texto: 'Adquira seu primeiro barco para começar a limpeza.',
  },
  {
    icon: ArrowUpRight,
    titulo: 'Venda o lixo coletado',
    texto: 'Venda o lixo retirado do oceano para conseguir recursos.',
  },
  {
    icon: SlidersHorizontal,
    titulo: 'Compre mais barcos',
    texto: 'Amplie sua frota para acelerar a limpeza.',
  },
  {
    icon: Trophy,
    titulo: 'Limpe toda a água',
    texto: 'Retire toda a poluição da cidade e complete o desafio.',
  },
];

const assuntos = [
  {
    numero: '01',
    titulo: 'Entenda os problemas',
    texto: 'Descubra as causas dos alagamentos e seus impactos.',
    imagem: '/problems/img1.png',
    alt: 'Rua alagada durante uma chuva forte',
    link: '/#problemas',
  },
  {
    numero: '02',
    titulo: 'Conheça as soluções',
    texto: 'Veja como a infraestrutura pode ajudar a cidade.',
    imagem: '/problems/img2.png',
    alt: 'Água da chuva escorrendo pelo asfalto',
    link: '/#solucoes',
  },
  {
    numero: '03',
    titulo: 'Faça a diferença',
    texto: 'Conheça atitudes que contribuem para uma cidade melhor.',
    imagem: '/problems/img3.png',
    alt: 'Margem de rio em processo de erosão',
    link: '/cadastro',
  },
];

const Jogo = () => {
  const { user, token } = useAuth();
  const frame = useRef(null);
  const gameContainer = useRef(null);

  const [saveStatus, setSaveStatus] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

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

  return (
    <div className="min-h-screen bg-[#F7F9FB] text-[#101C32]">
      <Header variant="game" />

      <main>
        {/* Apresentação */}

        <section className="bg-[#101C32] px-5 pb-14 pt-28 text-white md:px-10 md:pb-16 md:pt-36 lg:px-[5%]">
          <div className="mx-auto max-w-[1280px]">
            <p className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-[#E9B949]">
              Jogo educativo
            </p>

            <h1 className="max-w-3xl text-4xl font-bold tracking-tight md:text-5xl lg:text-6xl">
              Desafios da Drenagem
            </h1>

            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/70 md:text-lg">
              Ajude a manter Caraguatatuba segura. Faça escolhas,
              enfrente os desafios da cidade e descubra como evitar
              enchentes.
            </p>
          </div>
        </section>

        {/* Jogo, missão, guia e progresso */}

        <section className="px-5 pb-10 pt-10 md:px-10 md:pt-14 lg:px-[5%]">
          <div className="mx-auto max-w-[1280px]">
            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_330px]">
              {/* Coluna esquerda: jogo e missão */}

              <div className="min-w-0">
                <div
                  ref={gameContainer}
                  className="relative aspect-video overflow-hidden rounded-2xl border border-[#DCE5EB] bg-[#E9EFF3] shadow-[0_12px_35px_-18px_rgba(16,28,50,0.25)]"
                >
                  <iframe
                    ref={frame}
                    key={user?.id || 'guest'}
                    src="/drainmaster-game/Jogo.html"
                    title="DrainMaster — jogo de drenagem"
                    className="h-full w-full border-0"
                    allow="autoplay; fullscreen; gamepad"
                    allowFullScreen
                  />

                  <button
                    type="button"
                    onClick={toggleFullscreen}
                    aria-label={
                      isFullscreen
                        ? 'Sair da tela cheia'
                        : 'Entrar em tela cheia'
                    }
                    title={
                      isFullscreen
                        ? 'Sair da tela cheia'
                        : 'Entrar em tela cheia'
                    }
                    className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-[#101C32] text-white transition-colors hover:bg-[#24566A]"
                  >
                    {isFullscreen ? (
                      <Minimize size={18} />
                    ) : (
                      <Maximize size={18} />
                    )}
                  </button>
                </div>

                <div className="mt-4 flex items-center justify-between gap-3 text-sm text-[#52677C]">
                  <span>DrainMaster</span>
                  <span>Prevenção e estratégia</span>
                </div>

                {/* Missão abaixo do jogo */}

                <div className="mt-6 rounded-2xl bg-[#E9EFF3] p-6 md:p-8">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#24566A]">
                    Sua missão
                  </p>

                  <h2 className="mt-3 text-2xl font-bold tracking-tight text-[#101C32]">
                    Um oceano limpo começa com suas escolhas.
                  </h2>

                  <p className="mt-3 text-sm leading-relaxed text-[#52677C]">
                    Compre barcos, venda o lixo coletado e use os
                    recursos para ampliar sua frota. Seu objetivo é
                    retirar toda a poluição da água e limpar o oceano.
                  </p>

                  <div className="mt-5 flex items-center gap-3 border-t border-[#D1DCE4] pt-5">
                    <Trophy size={20} className="shrink-0 text-[#24566A]" />

                    <p className="text-sm font-semibold text-[#101C32]">
                      Objetivo final: limpar toda a água da cidade.
                    </p>
                  </div>
                </div>
              </div>

              {/* Coluna direita: guia e progresso */}

              <aside className="space-y-5">
                {/* Guia do jogador */}

                <div className="overflow-hidden rounded-2xl bg-[#101C32] text-white">
                  <div className="border-b border-white/10 p-6 md:p-7">
                    <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E9B949]">
                      Guia do jogador
                    </p>

                    <h2 className="mt-3 text-2xl font-bold tracking-tight">
                      Como jogar
                    </h2>

                    <p className="mt-2 text-sm leading-relaxed text-white/60">
                      Quatro etapas para limpar a água da cidade.
                    </p>
                  </div>

                  <div className="p-6 md:p-7">
                    <div className="relative space-y-7">
                      <div className="absolute bottom-5 left-[19px] top-5 w-px bg-white/15" />

                      {etapas.map((etapa, index) => {
                        const Icon = etapa.icon;

                        return (
                          <div
                            key={etapa.titulo}
                            className="relative flex gap-4"
                          >
                            <div className="z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-[#1A2B45] text-[#E9B949]">
                              <Icon size={17} />
                            </div>

                            <div className="pt-1">
                              <span className="text-[11px] font-semibold uppercase tracking-widest text-[#E9B949]">
                                Etapa 0{index + 1}
                              </span>

                              <h3 className="mt-1 text-base font-semibold">
                                {etapa.titulo}
                              </h3>

                              <p className="mt-1 text-sm leading-relaxed text-white/60">
                                {etapa.texto}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Progresso */}

                <div className="rounded-2xl border border-[#DCE5EB] bg-white p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-widest text-[#52677C]">
                        Sua jornada
                      </p>

                      <h2 className="mt-2 text-xl font-bold tracking-tight text-[#101C32]">
                        Seu progresso
                      </h2>
                    </div>

                    <div className="flex h-11 w-11 items-center justify-center rounded-full bg-[#E9EFF3] text-[#24566A]">
                      <Trophy size={20} />
                    </div>
                  </div>

                  <p
                    className="mt-4 text-sm leading-relaxed text-[#52677C]"
                    role="status"
                  >
                    {saveStatus ||
                      (user
                        ? 'Sua conta está conectada.'
                        : 'Entre na sua conta para salvar seu progresso.')}
                  </p>

                  {!user && (
                    <Link
                      to="/login"
                      className="mt-5 flex w-full items-center justify-between rounded-xl bg-[#101C32] px-5 py-4 text-sm font-semibold text-white transition-colors hover:bg-[#24566A]"
                    >
                      Entrar na conta
                      <ArrowUpRight size={18} />
                    </Link>
                  )}
                </div>
              </aside>
            </div>
          </div>
        </section>

        {/* Exploração */}

        <section className="bg-[#F0F3F5] px-5 py-16 md:px-10 md:py-24 lg:px-[5%]">
          <div className="mx-auto max-w-[1280px]">
            <div className="mb-10 flex flex-col gap-5 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-[#24566A]">
                  Conhecimento em ação
                </p>

                <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#101C32] md:text-5xl">
                  A cidade precisa de você.
                </h2>
              </div>

              <p className="max-w-sm text-sm leading-relaxed text-[#52677C]">
                Entenda os desafios da drenagem urbana e descubra
                o que podemos fazer para evitar novas tragédias.
              </p>
            </div>

            <div className="grid gap-4 md:grid-cols-12">
              {assuntos.map((assunto, index) => (
                <Link
                  key={assunto.numero}
                  to={assunto.link}
                  className={`group relative isolate flex min-h-[300px] overflow-hidden rounded-2xl bg-[#101C32] ${
                    index === 0
                      ? 'md:col-span-7 md:row-span-2 md:min-h-[500px]'
                      : 'md:col-span-5'
                  }`}
                >
                  <img
                    src={assunto.imagem}
                    alt={assunto.alt}
                    loading="lazy"
                    className="absolute inset-0 -z-20 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#101C32] via-[#101C32]/35 to-transparent" />

                  <div className="flex w-full flex-col justify-between p-6 md:p-8">
                    <div className="flex items-start justify-between">
                      <span className="text-5xl font-bold tracking-tighter text-white/60 md:text-6xl">
                        {assunto.numero}
                      </span>

                      <span className="flex h-11 w-11 items-center justify-center rounded-full border border-white/30 text-white transition-all group-hover:border-[#E9B949] group-hover:bg-[#E9B949] group-hover:text-[#101C32]">
                        <ArrowUpRight size={20} />
                      </span>
                    </div>

                    <div>
                      <span className="mb-3 inline-block text-xs font-semibold uppercase tracking-widest text-[#E9B949]">
                        Foco {assunto.numero}
                      </span>

                      <h3 className="max-w-md text-2xl font-bold tracking-tight text-white md:text-3xl">
                        {assunto.titulo}
                      </h3>

                      <p className="mt-3 max-w-md text-sm leading-relaxed text-white/75">
                        {assunto.texto}
                      </p>

                      <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-white">
                        Explorar
                        <span className="transition-transform group-hover:translate-x-1">
                          →
                        </span>
                      </span>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default Jogo;