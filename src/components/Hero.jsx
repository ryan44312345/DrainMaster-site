import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const Hero = () => {
  const bgRef = useRef(null);
  const textContainerRef = useRef(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // 1. Initial Entry Animation (text coming from bottom to top)
      gsap.from(".hero-elem", {
        y: 80,
        opacity: 0,
        duration: 1.5,
        stagger: 0.2,
        ease: "power4.out",
        delay: 0.2
      });

      // 2. Initial Zoom Out Animation on the background
      gsap.fromTo(bgRef.current, 
        { scale: 1.15 },
        {
          scale: 1,
          duration: 4,
          ease: 'power3.out'
        }
      );

      // 3. Parallax effect on scroll
      gsap.to(bgRef.current, {
        yPercent: 50,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        }
      });

      // 4. Fade out text on scroll
      gsap.to(textContainerRef.current, {
        y: -150,
        opacity: 0,
        ease: 'none',
        scrollTrigger: {
          trigger: '#hero',
          start: 'top top',
          end: 'bottom top',
          scrub: true,
        }
      });
    });

    return () => ctx.revert();
  }, []);

  return (
    <section id="hero" className="relative h-svh min-h-[520px] flex flex-col justify-end px-4 md:px-12 pb-6 md:pb-12 overflow-hidden">
      {/* Background Image (First Panorama) */}
      <div 
        ref={bgRef}
        // Foto local em WebP (domínio público, Giorgione62/Wikimedia Commons): recorte vertical
        // de 89 KB no celular e foto inteira de 146 KB a partir de 768px, no lugar dos 824 KB originais.
        className="absolute -top-[25%] left-0 w-full h-[150%] -z-20 bg-cover bg-[position:50%_72%] md:bg-center origin-center bg-[url('/hero/hero-mobile.webp')] md:bg-[url('/hero/hero-desktop.webp')]"
      ></div>

      {/* Gray Gradient going from bottom to top */}
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-gray-950/90 via-gray-900/40 to-transparent pointer-events-none"></div>
      
      {/* Container for Texts */}
      {/* container-type permite medir a largura real do bloco (cqw) e ajustar o título a ela */}
      <div ref={textContainerRef} className="w-full relative z-10 flex flex-col items-center [container-type:inline-size]">
        
        {/* Top small texts (Left and Right aligned) */}
        <div className="flex justify-between items-end gap-4 w-full mb-3 md:mb-2 px-1 md:px-8">
          <p className="hero-elem text-white font-semibold text-[13px] leading-snug md:text-lg max-w-[60%] md:max-w-sm" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
            Infraestrutura resiliente contra alagamentos
          </p>
          <p className="hero-elem text-white font-bold text-[13px] leading-snug md:text-lg text-right shrink-0" style={{ textShadow: '0 2px 10px rgba(0,0,0,0.5)' }}>
            Prevenção, Memória
          </p>
        </div>

        {/* Massive Serif Title */}
        <h1 
          // No celular o título quebra em DRAIN / MASTER e cresce para preencher a tela;
          // a partir de 768px volta a uma linha (~7,16em de largura em Playfair, daí 100cqw / 7.3).
          className="hero-elem w-full text-center font-serif text-white uppercase leading-[0.9] md:leading-none text-[calc(100cqw/4.1)] md:text-[min(calc(100cqw/7.3),20rem)]" 
          style={{ 
            whiteSpace: 'nowrap', 
            textShadow: '0 10px 30px rgba(0,0,0,0.4), 0 2px 10px rgba(0,0,0,0.3)',
            letterSpacing: '-0.02em'
          }}
        >
          DRAIN<br className="md:hidden" />MASTER
        </h1>
      </div>
    </section>
  );
};

export default Hero;