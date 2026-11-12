import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronLeft, ChevronRight, CircleDot, Menu, Minus, Plus, Search, ShoppingBag, Trash2, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { CART_KEY, formatPrice, readCart, shopProducts } from '../lib/shop-catalog';
import './shop.css';

const featured = [shopProducts[0], shopProducts[1], shopProducts[2]];
const categories = ['Todos os produtos', 'Vestuário', 'Acessórios', 'Papelaria'];
const normalize = text => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function ShopDialog({ children, label, onClose, className = '' }) {
  const ref = useRef(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const dialog = ref.current;
    const previous = document.activeElement;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    return () => {
      dialog.close();
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, []);
  return <dialog ref={ref} className={`shop-dialog ${className}`} aria-label={label} onCancel={event => { event.preventDefault(); closeRef.current(); }} onClick={event => { if (event.target === event.currentTarget) closeRef.current(); }}>
    <div className="shop-dialog-surface">{children}</div>
  </dialog>;
}

function ProductDetails({ product, onClose, onAdd }) {
  const [option, setOption] = useState(product.options[0]);
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);
  return <ShopDialog label={product.name} onClose={onClose} className="shop-product-dialog">
    <button autoFocus className="shop-icon-button shop-dialog-close" aria-label="Fechar produto" onClick={onClose}><X size={21} /></button>
    <img className="shop-detail-image" src={product.image} alt={product.alt} />
    <div className="shop-product-info">
      <span className="shop-muted">{product.category}</span>
      <h2>{product.name}</h2>
      <p className="shop-detail-price">{formatPrice(product.price)}</p>
      <p>{product.description}</p>
      <fieldset className="shop-options"><legend>{product.optionLabel}</legend><div>{product.options.map(value => <button key={value} aria-pressed={option === value} onClick={() => { setOption(value); setAdded(false); }}>{value}</button>)}</div></fieldset>
      <div className="shop-quantity-row"><span>Quantidade</span><Quantity value={quantity} onChange={value => { setQuantity(value); setAdded(false); }} label={product.name} /></div>
      <button className="shop-primary-button" disabled={added} onClick={() => { onAdd(product, option, quantity); setAdded(true); }}>{added ? <><Check size={18} /> Adicionado ao carrinho</> : <>Adicionar ao carrinho <ShoppingBag size={18} /></>}</button>
      {added && <button className="shop-text-button" onClick={onClose}>Continuar explorando <ArrowRight size={16} /></button>}
      <p className="shop-demo-note">Produto, fotografia e preço ilustrativos. Este catálogo é uma demonstração.</p>
    </div>
  </ShopDialog>;
}

function Quantity({ value, onChange, label }) {
  return <div className="shop-quantity"><button aria-label={`Diminuir quantidade de ${label}`} disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={15} /></button><span aria-live="polite">{value}</span><button aria-label={`Aumentar quantidade de ${label}`} disabled={value >= 20} onClick={() => onChange(value + 1)}><Plus size={15} /></button></div>;
}

function Cart({ cart, onClose, onUpdate, onRemove }) {
  const [stage, setStage] = useState('cart');
  const total = cart.reduce((sum, item) => sum + shopProducts.find(product => product.id === item.id).price * item.quantity, 0);
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  return <ShopDialog label="Seu carrinho" onClose={onClose} className="shop-cart-dialog">
    <div className="shop-cart-header"><h2>{stage === 'review' ? 'Resumo da simulação' : 'Seu carrinho'} <span>({count})</span></h2><button autoFocus className="shop-icon-button" aria-label="Fechar carrinho" onClick={onClose}><X size={22} /></button></div>
    {!cart.length ? <div className="shop-empty-cart"><ShoppingBag size={40} strokeWidth={1.2} /><h3>Seu carrinho está vazio</h3><p>Explore a seleção e encontre seus favoritos.</p><button className="shop-primary-button" onClick={onClose}>Explorar produtos <ArrowRight size={18} /></button></div> : <>
      {stage === 'review' && <div className="shop-checkout-note" role="status"><Check size={22} /><div><h3>Simulação concluída</h3><p>Nenhum pedido foi enviado e nenhum pagamento foi realizado. A compra estará disponível quando a loja for lançada.</p></div></div>}
      <div className="shop-cart-items">{cart.map(item => {
        const product = shopProducts.find(product => product.id === item.id);
        return <article className="shop-cart-item" key={`${item.id}:${item.option}`}><img src={product.image} alt={product.alt} /><div className="shop-cart-item-info"><h3>{product.name}</h3><p>{item.option === 'Único' ? 'Modelo único' : `Tamanho ${item.option}`}</p><strong>{formatPrice(product.price * item.quantity)}</strong><div className="shop-cart-item-actions">{stage === 'cart' ? <><Quantity value={item.quantity} label={`${product.name}, ${item.option}`} onChange={quantity => onUpdate(item, quantity)} /><button className="shop-icon-button" aria-label={`Remover ${product.name}, ${item.option}`} onClick={() => onRemove(item)}><Trash2 size={17} /></button></> : <span>Quantidade: {item.quantity}</span>}</div></div></article>;
      })}</div>
      <div className="shop-cart-summary"><div><span>Subtotal</span><strong>{formatPrice(total)}</strong></div><div className="shop-muted"><span>Entrega e pagamento</span><span>Indisponíveis na demonstração</span></div><p>Catálogo demonstrativo. Os valores são ilustrativos.</p>{stage === 'cart' ? <button className="shop-primary-button" onClick={() => setStage('review')}>Simular compra <ArrowRight size={18} /></button> : <button className="shop-primary-button" onClick={onClose}>Continuar na loja <ArrowRight size={18} /></button>}{stage === 'review' && <button className="shop-text-button" onClick={() => setStage('cart')}><ArrowLeft size={16} /> Voltar ao carrinho</button>}</div>
    </>}
  </ShopDialog>;
}

export default function Shop() {
  const { user } = useAuth();
  const [slide, setSlide] = useState(0);
  const [category, setCategory] = useState(categories[0]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('featured');
  const [searchOpen, setSearchOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cart, setCart] = useState(readCart);
  const [announcement, setAnnouncement] = useState('');
  const smoothScroll = useRef(null);
  const current = featured[slide];
  const itemCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const products = useMemo(() => {
    const result = shopProducts.filter(product => (category === categories[0] || product.category === category) && normalize(`${product.name} ${product.category}`).includes(normalize(search.trim())));
    if (sort === 'price-asc') result.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') result.sort((a, b) => b.price - a.price);
    if (sort === 'name') result.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
    return result;
  }, [category, search, sort]);
  useEffect(() => { const oldTitle = document.title; document.title = 'Loja | DrainMaster'; return () => { document.title = oldTitle; }; }, []);
  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const root = document.documentElement;
    root.setAttribute('data-shop-scroll', '');
    function configureScroll() {
      smoothScroll.current?.destroy();
      smoothScroll.current = null;
      if (preference.matches) return;
      const lenis = new Lenis({
        autoRaf: true,
        duration: 1.1,
        smoothWheel: true,
        anchors: true,
        prevent: node => Boolean(node.closest('.shop-dialog, .shop-mobile-menu')),
      });
      smoothScroll.current = lenis;
      if (document.querySelector('.shop-dialog[open]')) lenis.stop();
    }
    configureScroll();
    preference.addEventListener('change', configureScroll);
    return () => {
      preference.removeEventListener('change', configureScroll);
      smoothScroll.current?.destroy();
      smoothScroll.current = null;
      root.removeAttribute('data-shop-scroll');
    };
  }, []);
  useEffect(() => {
    if (selectedProduct || cartOpen) smoothScroll.current?.stop();
    else smoothScroll.current?.start();
  }, [selectedProduct, cartOpen]);
  useEffect(() => { try { localStorage.setItem(CART_KEY, JSON.stringify(cart)); } catch { /* The cart remains usable without browser storage. */ } }, [cart]);
  useEffect(() => {
    if (!menuOpen) return;
    const close = event => { if (event.key === 'Escape') setMenuOpen(false); };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [menuOpen]);

  function resetFilters() { setCategory(categories[0]); setSearch(''); setSort('featured'); }
  function chooseCategory(value) {
    setCategory(value); setSearch(''); setMenuOpen(false);
    if (smoothScroll.current) smoothScroll.current.scrollTo('#catalogo');
    else document.getElementById('catalogo')?.scrollIntoView({ behavior: 'instant', block: 'start' });
  }
  function addToCart(product, option, quantity) {
    setCart(previous => {
      const exists = previous.find(item => item.id === product.id && item.option === option);
      return exists ? previous.map(item => item === exists ? { ...item, quantity: Math.min(20, item.quantity + quantity) } : item) : [...previous, { id: product.id, option, quantity }];
    });
    setAnnouncement(`${product.name} adicionado ao carrinho.`);
  }

  return <div className="shop-page">
    <a href="#catalogo" className="shop-skip-link">Pular para os produtos</a>
    <div className="shop-layout">
      <aside className="shop-featured" aria-label="Produtos em destaque">
        <div className="shop-hero">
          <img key={current.id} className={`shop-hero-image shop-hero-image--${current.id}`} src={current.image} alt={current.alt} fetchPriority="high" />
          <header className="shop-nav"><Link to="/" className="shop-wordmark" aria-label="DrainMaster, página inicial"><CircleDot size={18} strokeWidth={3} /><span>DrainMaster</span></Link><nav aria-label="Navegação da loja" className="shop-desktop-nav"><a href="#catalogo" onClick={resetFilters}>Loja</a><Link to="/">O projeto</Link><Link to="/jogo">Jogar</Link></nav><button className="shop-nav-cart" onClick={() => setCartOpen(true)} aria-label={`Abrir carrinho, ${itemCount} itens`}><ShoppingBag size={16} /><span>{itemCount}</span></button></header>
          <button className="shop-mobile-menu-button" aria-expanded={menuOpen} aria-controls="shop-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X size={18} /> : <Menu size={18} />}<span>{menuOpen ? 'Fechar' : 'Menu'}</span></button>
          {menuOpen && <nav id="shop-mobile-menu" className="shop-mobile-menu" aria-label="Menu da loja">{categories.map(value => <button key={value} onClick={() => chooseCategory(value)}>{value}<ArrowUpRight size={18} /></button>)}<Link to="/">O projeto <ArrowUpRight size={18} /></Link><Link to="/jogo">Jogar <ArrowUpRight size={18} /></Link><Link to={user ? '/perfil' : '/login'}>{user ? 'Minha conta' : 'Entrar'} <ArrowUpRight size={18} /></Link><button onClick={() => { setCartOpen(true); setMenuOpen(false); }}>Carrinho ({itemCount}) <ShoppingBag size={18} /></button></nav>}
          <div className="shop-slide-arrows"><button aria-label="Produto em destaque anterior" onClick={() => setSlide((slide + featured.length - 1) % featured.length)}><ChevronLeft /></button><button aria-label="Próximo produto em destaque" onClick={() => setSlide((slide + 1) % featured.length)}><ChevronRight /></button></div>
          <button className="shop-featured-link" onClick={() => setSelectedProduct(current)}>Ver produto <ArrowUpRight size={15} /></button>
          <div className="shop-slide-dots" aria-label="Selecionar destaque">{featured.map((product, index) => <button key={product.id} className={slide === index ? 'is-active' : ''} aria-label={`Mostrar ${product.name}`} aria-pressed={slide === index} onClick={() => setSlide(index)}><span /></button>)}</div>
          <span className="shop-featured-label">Em destaque</span>
        </div>
      </aside>

      <main className="shop-content">
        <section className="shop-intro-grid" aria-label="Sobre a loja">
          <div className="shop-intro"><div className="shop-intro-heading"><img src="/hero-bg.jpg" alt="" /><div><h1>Loja DrainMaster</h1><p>Caraguatatuba, SP</p></div></div><div className="shop-intro-copy"><p>Um pouco do nosso universo para fazer parte do seu dia a dia. Explore os produtos da loja DrainMaster.</p><span>Catálogo demonstrativo</span></div></div>
          <nav className="shop-category-nav" aria-label="Categorias de produtos">{categories.map(value => <button key={value} className={category === value ? 'is-selected' : ''} aria-pressed={category === value} onClick={() => chooseCategory(value)}>{value}<ArrowUpRight size={17} /></button>)}<button className="shop-cart-shortcut" onClick={() => setCartOpen(true)}>Seu carrinho <span>{itemCount > 0 && <span className="shop-cart-count">{itemCount}</span>}<ShoppingBag size={17} /></span></button></nav>
        </section>

        <section id="catalogo" className="shop-catalog" aria-labelledby="shop-catalog-heading">
          <div className="shop-catalog-bar"><h2 id="shop-catalog-heading">{category === categories[0] ? 'Nossa seleção' : category} <ArrowDown size={15} /></h2><div><button className="shop-icon-button" aria-label="Buscar e ordenar produtos" aria-expanded={searchOpen} aria-controls="shop-search" onClick={() => setSearchOpen(!searchOpen)}><Search size={17} /></button><button className="shop-view-all" onClick={resetFilters}>Ver todos</button></div></div>
          {searchOpen && <div className="shop-search-panel" id="shop-search"><label className="shop-search-input"><Search size={17} /><span className="shop-sr-only">Buscar produtos</span><input autoFocus type="search" placeholder="O que você procura?" value={search} onChange={event => setSearch(event.target.value)} /></label><label className="shop-sort"><span>Ordenar por</span><select value={sort} onChange={event => setSort(event.target.value)}><option value="featured">Destaques</option><option value="price-asc">Menor preço</option><option value="price-desc">Maior preço</option><option value="name">Nome: A–Z</option></select></label></div>}
          <p className="shop-sr-only" role="status">{products.length} produtos encontrados</p>
          {products.length ? <div className="shop-product-grid">{products.map((product, index) => <article key={product.id} className="shop-product-card"><button className="shop-product-open" onClick={() => setSelectedProduct(product)} aria-label={`Ver ${product.name}, ${formatPrice(product.price)}`}><img src={product.image} alt={product.alt} loading={index < 2 ? 'eager' : 'lazy'} width="600" height="800" /><h3>{product.name}</h3><span className="shop-product-bottom"><span>{formatPrice(product.price)}</span><span className="shop-product-plus"><Plus size={18} /></span></span></button></article>)}</div> : <div className="shop-empty"><Search size={28} /><h3>Nenhum produto encontrado</h3><p>Tente outro nome ou explore todas as categorias.</p><button className="shop-text-button" onClick={resetFilters}>Limpar filtros <ArrowRight size={16} /></button></div>}
          <button className="shop-all-products" onClick={() => { resetFilters(); chooseCategory(categories[0]); }}>Todos os produtos <ArrowUpRight size={15} /></button>
        </section>

        <div className="shop-portal-links"><Link to="/">Conheça o projeto <ArrowUpRight size={17} /></Link><Link to="/jogo">Jogue DrainMaster <ArrowUpRight size={17} /></Link></div>
        <Link className="shop-account-link" to={user ? '/perfil' : '/login'}>{user ? 'Minha conta' : 'Entre na sua conta'} <ArrowUpRight size={17} /></Link>
        <footer className="shop-footer"><div className="shop-footer-brand"><CircleDot size={36} strokeWidth={1.5} /><div><span>DrainMaster</span><p>Prevenção, memória e futuro.</p></div></div><div className="shop-footer-links"><div><h2>Explore</h2><Link to="/">O projeto</Link><a href="#catalogo" onClick={resetFilters}>A loja</a><Link to="/jogo">O jogo</Link></div><div><h2>Comunidade</h2><Link to={user ? '/perfil' : '/cadastro'}>{user ? 'Minha conta' : 'Criar conta'}</Link></div><div><h2>Sua seleção</h2><button onClick={() => setCartOpen(true)}>Carrinho ({itemCount})</button><button onClick={() => chooseCategory('Vestuário')}>Vestuário</button><button onClick={() => chooseCategory('Acessórios')}>Acessórios</button></div></div><div className="shop-footer-bottom"><span>© {new Date().getFullYear()} DrainMaster</span><span>Loja em demonstração</span></div><p className="shop-footer-note">Produtos, fotos e valores ilustrativos. Compras e pagamentos ainda não estão disponíveis.</p></footer>
      </main>
    </div>
    <div className="shop-sr-only" role="status">{announcement}</div>
    {selectedProduct && <ProductDetails key={selectedProduct.id} product={selectedProduct} onClose={() => setSelectedProduct(null)} onAdd={addToCart} />}
    {cartOpen && <Cart cart={cart} onClose={() => setCartOpen(false)} onUpdate={(target, quantity) => setCart(previous => previous.map(item => item.id === target.id && item.option === target.option ? { ...item, quantity } : item))} onRemove={target => setCart(previous => previous.filter(item => item.id !== target.id || item.option !== target.option))} />}
  </div>;
}
