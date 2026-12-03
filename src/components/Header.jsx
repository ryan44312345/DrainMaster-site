import React, { useState, useEffect } from 'react';
import { Link } from 'react-router';
import { useAuth } from '../context/AuthContext';
import { Menu, X } from 'lucide-react';

const Header = ({ solid = false, scrollEffect = false, story = false }) => {
  const { user } = useAuth();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [overFooter, setOverFooter] = useState(false);
  const [overStory, setOverStory] = useState(false);
  const solidBackground = solid && !(scrollEffect && scrolled);

  useEffect(() => {
    if (!menuOpen) return;
    const close = event => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
      setOverFooter(Boolean(scrollEffect && document.getElementById('contato')?.getBoundingClientRect().top <= 80));
      const stage = story && document.querySelector('.game-story-stage')?.getBoundingClientRect();
      setOverStory(Boolean(stage && stage.top < 80 && stage.bottom > 80));
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleScroll);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleScroll);
    };
  }, [scrollEffect, story]);

  return (
    <header className={`site-header fixed top-0 left-0 w-full px-6 md:px-10 xl:px-14 py-2 flex gap-3 justify-between items-center z-50 transition-all duration-400 ease-[cubic-bezier(0.4,0,0.2,1)] ${solidBackground ? 'bg-brand-primary text-brand-text border-b border-slate-200' : scrolled ? `bg-white/10 backdrop-blur-md py-4 border-b border-white/20 ${overFooter || overStory ? 'text-white' : 'text-slate-900'}` : 'text-white'}`}>
      <Link to="/" className="font-extrabold text-xl md:text-2xl tracking-wide shrink-0">
        DrainMaster
      </Link>
      <nav className="hidden xl:flex justify-center" aria-label="Navegação principal">
        <ul className="flex list-none gap-6 whitespace-nowrap items-center">
          <li><a href="/#hero" className="font-medium text-sm hover:opacity-70 transition-opacity">Início</a></li>
          <li><a href="/#historia" className="font-medium text-sm hover:opacity-70 transition-opacity">História</a></li>
          <li><a href="/#problemas" className="font-medium text-sm hover:opacity-70 transition-opacity">Problemas</a></li>
          <li><a href="/#solucoes" className="font-medium text-sm hover:opacity-70 transition-opacity">Soluções</a></li>
          <li><Link to="/loja" className="font-medium text-sm hover:opacity-70 transition-opacity">Loja</Link></li>
          <li><Link to="/jogo" className="font-medium text-sm hover:opacity-70 transition-opacity">Jogar</Link></li>
          <li><Link to="/comunidade" className="font-medium text-sm hover:opacity-70 transition-opacity">Comunidade</Link></li>
        </ul>
      </nav>
      <div className="flex justify-end gap-2 items-center shrink-0">
        <Link to={user ? "/perfil" : "/login"} className={`px-4 md:px-6 py-2 backdrop-blur-md border rounded-full font-semibold text-sm transition-colors ${(solidBackground || scrolled) && !overFooter && !overStory ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800' : 'bg-white/10 border-white/30 text-white hover:bg-white/30'}`}>
          {user ? 'Minha conta' : 'Login'}
        </Link>
        <button type="button" className="xl:hidden flex items-center justify-center w-9 h-9" aria-label={menuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={menuOpen} aria-controls="main-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={22} /> : <Menu size={22} />}</button>
      </div>
      {menuOpen && <nav id="main-mobile-menu" aria-label="Navegação móvel" className="xl:hidden absolute top-full left-4 right-4 p-5 rounded-xl bg-brand-primary text-brand-text shadow-lg"><ul className="grid grid-cols-2 gap-4 list-none">{[['/#hero', 'Início'], ['/#historia', 'História'], ['/#problemas', 'Problemas'], ['/#solucoes', 'Soluções'], ['/loja', 'Loja'], ['/jogo', 'Jogar'], ['/comunidade', 'Comunidade']].map(([to, label]) => <li key={to}>{to.includes('#') ? <a href={to} onClick={() => setMenuOpen(false)}>{label}</a> : <Link to={to} onClick={() => setMenuOpen(false)}>{label}</Link>}</li>)}</ul></nav>}
    </header>
  );
};

export default Header;
