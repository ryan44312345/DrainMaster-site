// Illustrative catalog. Replace these entries with the real assortment before selling.
export const shopProducts = [
  { id: 'camiseta', name: 'Camiseta essencial', category: 'Vestuário', price: 7990, image: '/shop/camiseta.jpg', alt: 'Camiseta branca de manga curta em modelo', description: 'Uma camiseta branca de corte clássico para compor o dia a dia.', options: ['P', 'M', 'G', 'GG'], optionLabel: 'Tamanho' },
  { id: 'garrafa', name: 'Garrafa do dia a dia', category: 'Acessórios', price: 5990, image: '/shop/garrafa.jpg', alt: 'Garrafa verde com tampa de rosca em fundo claro', description: 'Garrafa com tampa de rosca para acompanhar a sua rotina.', options: ['Único'], optionLabel: 'Modelo' },
  { id: 'bolsa', name: 'Mochila urbana', category: 'Acessórios', price: 14990, image: '/shop/bolsa.jpg', alt: 'Mochila azul-marinho com bolso frontal', description: 'Mochila azul-marinho com bolso frontal e alça de mão.', options: ['Único'], optionLabel: 'Tamanho' },
  { id: 'caneca', name: 'Caneca de pausa', category: 'Acessórios', price: 3990, image: '/shop/caneca.jpg', alt: 'Caneca branca sobre superfície clara', description: 'Uma caneca branca de linhas simples para as pequenas pausas.', options: ['Único'], optionLabel: 'Modelo' },
  { id: 'caderno', name: 'Caderno de ideias', category: 'Papelaria', price: 2990, image: '/shop/caderno.jpg', alt: 'Caderno espiral aberto com páginas pautadas', description: 'Caderno espiral pautado para anotações, planos e novas ideias.', options: ['Único'], optionLabel: 'Modelo' },
  { id: 'bone', name: 'Boné essencial', category: 'Vestuário', price: 4990, image: '/shop/bone.jpg', alt: 'Boné branco com tela na parte traseira', description: 'Boné branco com aba curva e detalhes em tela.', options: ['Único'], optionLabel: 'Tamanho' },
];

export const formatPrice = value => new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(value / 100);
export const CART_KEY = 'drainmaster-shop-cart-v1';

export function readCart() {
  try {
    const saved = JSON.parse(localStorage.getItem(CART_KEY) || '[]');
    if (!Array.isArray(saved)) return [];
    const seen = new Set();
    return saved.filter(item => {
      const product = shopProducts.find(product => product.id === item?.id);
      const key = `${item?.id}:${item?.option}`;
      if (!product || !product.options.includes(item.option) || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 20 || seen.has(key)) return false;
      seen.add(key);
      return true;
    }).map(({ id, option, quantity }) => ({ id, option, quantity }));
  } catch { return []; }
}
