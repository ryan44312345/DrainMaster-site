import React, { useRef, useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const problemsData = [
  {
    id: 0,
    title: 'Falta de Drenagem',
    subtitle: 'PROJETO 01',
    date: 'JAN 2, 2025',
    description: 'A ausência de um sistema eficiente de drenagem pluvial faz com que as águas das chuvas acumulem rapidamente nas vias, agravando os alagamentos nas regiões mais baixas de Caraguatatuba.',
    image: '/problems/img1.png',
    color: '#57BEE6', // Cyan
    textColor: '#1A1A1A',
    tags: ['INFRAESTRUTURA', '0 -> 1']
  },
  {
    id: 1,
    title: 'Solo Impermeável',
    subtitle: 'PROJETO 02',
    date: 'MAR 14, 2025',
    description: 'O crescimento urbano desordenado reduziu as áreas verdes, impermeabilizando o solo com asfalto e concreto, impedindo a absorção natural da água.',
    image: '/problems/img2.png',
    color: '#1A1A1A', // Dark
    textColor: '#FFFFFF',
    tags: ['URBANISMO', '1 -> 2']
  },
  {
    id: 2,
    title: 'Assoreamento',
    subtitle: 'PROJETO 03',
    date: 'JUN 28, 2025',
    description: 'Os rios e canais que cortam a cidade sofrem com o assoreamento e o acúmulo de lixo irregular, reduzindo sua capacidade de escoamento e causando transbordamentos.',
    image: '/problems/img3.png',
    color: '#EAD4A7', // Areia
    textColor: '#1A1A1A',
    tags: ['MEIO AMBIENTE', '2 -> 3']
  }
];

const getBodyRadius = (index) => {
  if (index === 0) return '0 24px 24px 24px';
  if (index === 1) return '24px 24px 24px 24px';
  if (index === 2) return '24px 0 24px 24px';
  return '24px';
};

const getTabStyle = (index, prob) => {
  const baseStyle = {
    backgroundColor: prob.color,
    color: prob.textColor,
    borderRadius: '24px 24px 0 0'
  };
  
  if (index === 0) {
    return { ...baseStyle, width: '33.5%', left: 0 };
  }
  if (index === 1) {
    return { ...baseStyle, width: '33.5%', left: '33.25%' };
  }
  return { ...baseStyle, width: '33.5%', right: 0 };
};

// Textura de ruído gerada uma única vez num canvas pequeno e repetida como imagem.
// Substitui o filtro SVG feTurbulence + mix-blend, que o navegador recalculava a cada
// quadro em que o card se movia ou escurecia (o maior custo em computadores fracos).
let noiseUrl = '';
const getNoiseUrl = () => {
  if (noiseUrl || typeof document === 'undefined') return noiseUrl;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const context = canvas.getContext('2d');
  if (!context) return '';
  const image = context.createImageData(size, size);
  for (let i = 0; i < image.data.length; i += 4) {
    const value = Math.random() * 255;
    image.data[i] = image.data[i + 1] = image.data[i + 2] = value;
    image.data[i + 3] = 255;
  }
  context.putImageData(image, 0, 0);
  noiseUrl = canvas.toDataURL('image/png');
  return noiseUrl;
};

const Noise = () => (
  <div
    aria-hidden="true"
    className="absolute inset-0 w-full h-full pointer-events-none z-0"
    style={{ borderRadius: 'inherit', opacity: 0.05, backgroundImage: `url(${getNoiseUrl()})`, backgroundSize: '128px 128px' }}
  />
);

// Camada de escurecimento com camada própria na GPU: mudar a opacidade dela não
// obriga o navegador a redesenhar o card inteiro (foto, sombras e textura).
const overlayStyle = { opacity: 0, borderRadius: 'inherit', willChange: 'opacity' };

// Altura do topo onde cada card gruda no celular: abaixo do menu fixo, com 12px de
// degrau entre um card e outro para as abas de pasta continuarem aparecendo.
const stickTop = (index) => 76 + index * 12;

const Problems = () => {
  const containerRef = useRef(null);
  const cardsRef = useRef([]);
  const dotsRef = useRef([]);
  const sentinelsRef = useRef([]);
  // Timeline do desktop, usada para achar em que ponto da rolagem cada card está inteiro.
  const desktopTlRef = useRef(null);

  // Clique na aba da pasta: rola a página até o ponto em que aquele card está à frente.
  const goToCard = (index) => {
    let target;
    const tl = desktopTlRef.current;
    if (window.matchMedia('(min-width: 768px)').matches && tl?.scrollTrigger) {
      // Desktop: o card N termina de subir no tempo N da timeline (cada subida dura 1).
      const st = tl.scrollTrigger;
      target = st.start + (st.end - st.start) * (index / tl.duration()) + 2;
    } else {
      // Celular: o card gruda no topo quando o fim do espaço antes dele passa da altura do sticky.
      const sentinel = sentinelsRef.current[index];
      if (!sentinel) return;
      target = sentinel.getBoundingClientRect().bottom + window.scrollY - stickTop(index) + 2;
    }
    if (window.homeLenis) window.homeLenis.scrollTo(target, { duration: 1.2 });
    else window.scrollTo({ top: target, behavior: 'smooth' });
  };

  useLayoutEffect(() => {
    const mm = gsap.matchMedia();
    const cards = cardsRef.current.filter(Boolean);
    // Decodifica as fotos antes da rolagem, para o card não travar ao aparecer pela primeira vez.
    cards.forEach(card => card.querySelectorAll('img').forEach(img => img.decode?.().catch(() => {})));

    // Celular: os cards são empilhados só com CSS (position: sticky), sem prender a seção
    // nem recalcular posições a cada quadro. O JavaScript só escurece e encolhe de leve o
    // card de baixo quando o próximo chega ao topo (uma animação curta, não ligada ao scroll).
    mm.add('(max-width: 767px)', () => {
      // Recalcula o sombreamento olhando todos os gatilhos de uma vez: num salto grande
      // (clique na aba) eles disparam fora de ordem e um sobrescreveria o outro.
      const triggers = [];
      const applyDepth = () => {
        // Pela posição atual da página (o isActive dos outros gatilhos pode ainda não ter mudado).
        const top = triggers.filter(t => window.scrollY >= t.start).length;
        cards.forEach((card, i) => {
          const depth = Math.max(0, top - i);
          gsap.to(card, { scale: 1 - depth * 0.04, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
          gsap.to(card.querySelectorAll('.card-overlay'), { opacity: depth * 0.3, duration: 0.4, ease: 'power2.out', overwrite: 'auto' });
        });
      };
      sentinelsRef.current.filter(Boolean).forEach((sentinel, index) => {
        if (index === 0) return;
        triggers.push(ScrollTrigger.create({
          trigger: sentinel,
          start: () => `bottom top+=${stickTop(index) + 1}`,
          end: 'max',
          invalidateOnRefresh: true,
          onToggle: applyDepth,
        }));
      });
    });

    mm.add('(min-width: 768px)', () => {
      const dots = dotsRef.current.filter(Boolean);
      
      const updateDots = (activeIdx) => {
        dots.forEach((dot, i) => {
          if (i === activeIdx) {
            gsap.to(dot, { opacity: 1, scale: 1.3, duration: 0.3, ease: "power2.out" });
          } else {
            gsap.to(dot, { opacity: 0.3, scale: 1, duration: 0.3, ease: "power2.out" });
          }
        });
      };

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: containerRef.current,
          start: "top top",
          end: "+=350%",
          scrub: true,
          pin: true,
          invalidateOnRefresh: true,
        }
      });

      tl.add(() => updateDots(0), 0);

      cards.forEach((card, index) => {
        if (index > 0) {
          // Posição inicial como função dentro da timeline: com invalidateOnRefresh,
          // é recalculada quando a janela muda de altura (ex.: girar o celular).
          tl.fromTo(card, { y: () => window.innerHeight }, {
            y: 0,
            force3D: true,
            ease: "none",
            duration: 1,
            onStart: () => updateDots(index),
            onReverseComplete: () => updateDots(index - 1)
          });

          for (let i = 0; i < index; i++) {
             tl.to(cards[i], {
                y: -((index - i) * 40),
                force3D: true,
                ease: "none",
                duration: 1
             }, "<");
             
             tl.to(cards[i].querySelectorAll('.card-overlay'), {
                opacity: (index - i) * 0.3,
                ease: "none",
                duration: 1
             }, "<");
          }
        }
      });

      tl.to({}, { duration: 1.5 });
      desktopTlRef.current = tl;
      return () => { desktopTlRef.current = null; };
    });

    // Força o ScrollTrigger recalcular após imagens/fontes carregarem
    const onLoad = () => ScrollTrigger.refresh();
    window.addEventListener('load', onLoad);

    // Fallback: recalcula após um pequeno delay caso 'load' já tenha disparado
    const refreshTimer = setTimeout(() => ScrollTrigger.refresh(), 500);

    return () => {
      window.removeEventListener('load', onLoad);
      clearTimeout(refreshTimer);
      mm.revert();
    };
  }, []);

  return (
    <section id="problemas" ref={containerRef} className="relative bg-[#F7FAFC] pt-8 pb-10 md:pt-0 md:pb-5 md:h-screen md:overflow-hidden">
      
      {/* Side Progress Indicator */}
      <div className="hidden md:flex absolute left-8 top-1/2 -translate-y-1/2 flex-col gap-4 z-50" aria-hidden="true">
        {[0, 1, 2].map((i) => (
          <div 
            key={`dot-${i}`}
            ref={el => dotsRef.current[i] = el}
            className="w-3 h-3 rounded-full bg-[#1A1A1A]"
            style={{ opacity: i === 0 ? 1 : 0.3, transform: i === 0 ? 'scale(1.3)' : 'scale(1)' }}
          />
        ))}
      </div>

      <div className="relative md:absolute md:top-0 w-full md:pt-8 px-6 mb-6 md:mb-0 z-0 flex flex-col items-center">
        <h2 className="text-3xl md:text-5xl font-bold text-[#1A1A1A] mb-2 text-center tracking-tight">Problemas da Infraestrutura</h2>
      </div>

      <div className="relative w-full px-3 md:px-0 md:max-w-[90vw] md:h-[80vh] md:mx-auto md:mt-[15vh]">
        {/* Cards gerados a partir de problemsData */}
        {problemsData.map((prob, index) => (
          <React.Fragment key={prob.id}>
          {/* Celular: espaço de rolagem antes de cada card (fora do sticky, senão o card
              anterior se solta cedo). O fim dele marca quando o card chega ao topo. */}
          <div ref={el => sentinelsRef.current[index] = el} className={`md:hidden ${index ? 'h-[30svh]' : 'h-0'}`} aria-hidden="true" />
          <div 
            ref={el => cardsRef.current[index] = el}
            className="sticky top-[var(--stick)] h-[calc(100svh-var(--stick)-16px)] max-h-[620px] origin-top md:absolute md:top-0 md:left-0 md:h-full md:max-h-none w-full md:will-change-transform flex flex-col pointer-events-none"
            style={{ 
              zIndex: index + 1,
              '--stick': `${stickTop(index)}px`
            }}
          >
            {/* A caixa do card não recebe toques (só a aba e o corpo): no empilhamento ela
                fica por cima das abas dos cards anteriores e bloquearia o clique nelas. */}
            {/* Tab Label */}
            <div className="h-[60px] w-full relative z-10 pointer-events-none">
              <button
                type="button"
                onClick={() => goToCard(index)}
                aria-label={`Ir para ${prob.subtitle}: ${prob.title}`}
                className="absolute bottom-0 h-full flex items-center justify-center shadow-[0_-15px_30px_rgba(0,0,0,0.15)] pointer-events-auto cursor-pointer transition-[filter] hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#57BEE6]"
                style={getTabStyle(index, prob)}
              >
                 <Noise />
                 <div className="card-overlay absolute inset-0 bg-black pointer-events-none z-0" style={overlayStyle}></div>
                 <span className="font-bold text-xs md:text-sm tracking-widest flex items-center gap-2 uppercase relative z-10">
                    <span className="block w-3 h-3 bg-current" style={{ clipPath: 'polygon(0 100%, 100% 100%, 100% 0, 66% 0, 66% 33%, 33% 33%, 33% 66%, 0 66%)' }}></span>
                    {prob.subtitle}
                 </span>
              </button>
            </div>

            {/* Card Body */}
            <div 
              className="flex-1 min-h-0 overflow-hidden w-full relative pointer-events-auto px-5 py-6 md:px-12 md:py-12 flex flex-col-reverse md:flex-row gap-5 md:gap-8 items-stretch shadow-[0_-10px_40px_rgba(0,0,0,0.2)]"
              style={{
                backgroundColor: prob.color,
                color: prob.textColor,
                borderRadius: getBodyRadius(index)
              }}
            >
              <Noise />
              <div className="card-overlay absolute inset-0 bg-black pointer-events-none z-0" style={overlayStyle}></div>
              
              {/* Giant Ghost Number */}
              <div 
                className="absolute bottom-4 left-8 md:bottom-10 md:left-12 text-[12rem] md:text-[20rem] font-bold leading-none pointer-events-none tracking-tighter"
                style={{ opacity: 0.05, color: prob.textColor, zIndex: 1 }}
              >
                0{index + 1}
              </div>

              {/* Left Column */}
              <div className="flex-1 flex flex-col justify-between relative z-20">
                <div>
                   <div className="flex items-center gap-2 mb-3 md:mb-6 text-sm font-bold uppercase tracking-wider">
                      <div className="w-2.5 h-2.5 rounded-full bg-current"></div>
                      {prob.date}
                   </div>
                   <h3 className="text-3xl md:text-7xl font-semibold mb-3 md:mb-6 tracking-tight leading-none" style={{ color: prob.textColor }}>{prob.title}</h3>
                   <p className="max-w-md text-[15px] md:text-xl font-medium opacity-90 leading-relaxed md:mb-8">{prob.description}</p>
                </div>

                {/* Footer Status Bar */}
                <div className="mt-8 hidden md:flex items-center gap-4">
                  <div 
                    className="text-xs font-bold px-4 py-2 uppercase rounded-full"
                    style={{ backgroundColor: prob.textColor, color: prob.color }}
                  >
                    {prob.tags[0]}
                  </div>
                  
                  {/* Progress Bar Line */}
                  <div className="flex-1 max-w-[200px] h-1 bg-current opacity-20 rounded-full relative">
                     <div className="absolute left-0 top-0 h-full bg-current opacity-100 rounded-full" style={{ width: '50%' }}></div>
                  </div>
                  
                  <span className="text-xs font-bold uppercase tracking-widest opacity-80 flex items-center gap-2">
                     <div className="w-1.5 h-1.5 rounded-full bg-current"></div>
                     {prob.tags[1]}
                  </span>
                </div>
              </div>

              {/* Right Column (Image) */}
              <div 
                className="w-full md:flex-[1.2] h-[clamp(120px,24vh,250px)] shrink-0 md:h-full relative rounded-[20px] overflow-hidden border"
                style={{ borderColor: prob.textColor, borderWidth: '1px', zIndex: 20 }}
              >
                 <img 
                   src={prob.image} 
                   decoding="async" 
                   alt={prob.title} 
                   className="w-full h-full object-cover grayscale-[20%] contrast-125 relative z-0" 
                 />
                 <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-black/10 to-transparent pointer-events-none z-10"></div>
              </div>

            </div>
          </div>
          </React.Fragment>
        ))}
        {/* Espaço final: o último card também chega ao topo e fica parado um pouco */}
        <div className="md:hidden h-[30svh]" aria-hidden="true" />

      </div>
    </section>
  );
};

export default Problems;
