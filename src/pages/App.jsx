import React, { useEffect } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Header from '../components/Header';
import Hero from '../components/Hero';
import Tragedy from '../components/Tragedy';
import Problems from '../components/Problems';
import Solutions from '../components/Solutions';
import Footer from '../components/Footer';
import '../index.css';

gsap.registerPlugin(ScrollTrigger);

const App = () => {
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smooth: true,
    });

    lenis.on('scroll', ScrollTrigger.update);
    // Disponível para seções que rolam a página até um ponto (ex.: abas de Problemas).
    window.homeLenis = lenis;

    gsap.ticker.add((time) => {
      lenis.raf(time * 1000);
    });

    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(lenis.raf);
      lenis.destroy();
      if (window.homeLenis === lenis) delete window.homeLenis;
    };
  }, []);

  return (
    <>
      <Header />
      <Hero />
      <Tragedy />
      <Problems />
      <Solutions />
      <Footer />
    </>
  );
};

export default App;
