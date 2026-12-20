import { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import { fetchMenu, formatPrice } from './services/menuData.js';

function ProductCard({ item }) {
  return <article className="product-card">
    <div className="product-corners" aria-hidden="true"><span /><span /><span /><span /></div>
    <div className="product-top"><h3>{item.name}</h3><span className="product-price">{formatPrice(item.price)}</span></div>
    <div className="product-divider" aria-hidden="true"><span />✦<span /></div>
    {item.description && <p>{item.description}</p>}
  </article>;
}

function FilterRail({ options, selected, onSelect, label, variant = 'category' }) {
  const railRef = useRef(null);
  const [scrollState, setScrollState] = useState({ left: false, right: false });

  useEffect(() => {
    const node = railRef.current;
    if (!node) return undefined;
    const updateScroll = () => {
      const left = node.scrollLeft > 2;
      const right = node.scrollLeft + node.clientWidth < node.scrollWidth - 2;
      setScrollState((current) => current.left === left && current.right === right ? current : { left, right });
    };
    updateScroll();
    node.addEventListener('scroll', updateScroll, { passive: true });
    const observer = new ResizeObserver(updateScroll);
    observer.observe(node);
    return () => {
      node.removeEventListener('scroll', updateScroll);
      observer.disconnect();
    };
  }, [options]);

  const scroll = (direction) => railRef.current?.scrollBy({ left: direction * 210, behavior: 'smooth' });

  return <div className={'filter-track ' + variant + (scrollState.left ? ' has-left' : '') + (scrollState.right ? ' has-right' : '')}>
    {scrollState.left && <button className="filter-arrow filter-arrow-left" onClick={() => scroll(-1)} aria-label={'Ver ' + label + ' anteriores'}><ChevronLeft size={17} /></button>}
    <nav className="category-filters" ref={railRef} aria-label={label}>
      {options.map((option) => <button key={option} className={selected === option ? 'filter-chip active' : 'filter-chip'} onClick={() => onSelect(option)} aria-pressed={selected === option}>{option}</button>)}
    </nav>
    {scrollState.right && <button className="filter-arrow filter-arrow-right" onClick={() => scroll(1)} aria-label={'Ver mais ' + label}><ChevronRight size={17} /></button>}
  </div>;
}

export default function App() {
  const [items, setItems] = useState([]);
  const [activeCategory, setActiveCategory] = useState('Tudo');
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    fetchMenu().then(setItems).catch((cause) => setError(cause.message || 'Não foi possível carregar o menu.')).finally(() => setLoading(false));
  }, []);

  const promotions = useMemo(() => items.filter((item) => item.isPromotion), [items]);
  const categories = useMemo(() => [...new Set(
    items.filter((item) => !item.isPromotion).map((item) => item.category).filter(Boolean),
  )], [items]);

  const categoryOptions = useMemo(() => ['Tudo', ...categories], [categories]);
  const normalizedQuery = query.trim().toLocaleLowerCase('pt-PT');
  const visibleSections = categories
    .filter((category) => activeCategory === 'Tudo' || category === activeCategory)
    .map((category) => ({
      category,
      products: items.filter((item) => !item.isPromotion && item.category === category),
    }))
    .filter((section) => section.products.length > 0)
    .map((section) => {
      const subcategoryNames = [...new Set(section.products.map((item) => item.subcategory).filter(Boolean))];
      return {
        ...section,
        directProducts: section.products.filter((item) => !item.subcategory),
        subcategories: subcategoryNames.map((name) => ({
          name,
          products: section.products.filter((item) => item.subcategory === name),
        })),
      };
    });
  const searchSections = categories.map((category) => ({
    category,
    products: items.filter((item) => !item.isPromotion && item.category === category
      && `${item.name} ${item.description} ${item.category} ${item.subcategory}`.toLocaleLowerCase('pt-PT').includes(normalizedQuery)),
  })).filter((section) => section.products.length > 0);
  const hasSearchResults = searchSections.length > 0;
  const featured = promotions[0];

  return <main className="site-shell">
    <header className="site-header">
      <a className="brand" href="#inicio" aria-label="Gardens, início">
        <img className="garden-logo" src="/gardens-logo-transparent.png" alt="Gardens" />
      </a>
      <span className="header-label">MENU</span>
    </header>

    <section className="menu-area" id="inicio">
      <section className="promotion-card" aria-label="Promoção da semana">
        <div className="promotion-frame">
          <div className="promotion-label"><span>✦</span> PROMOÇÃO DA SEMANA <span>✦</span></div>
        {featured ? <div className="promotion-content">
          <div className="promotion-details">
            <h1>{featured.name}</h1>
            {featured.description && <p>{featured.description}</p>}
          </div>
          <div className="promotion-price">
            <small>OFERTA</small>
            <strong>{formatPrice(featured.promotionalPrice || featured.price)}</strong>
          </div>
        </div> : <p className="no-promotion">Sem promoção ativa.</p>}
          <div className="promotion-divider" aria-hidden="true"><span />✦<span /></div>
        </div>
      </section>

      <div className="menu-intro">
        <div><p className="eyebrow">GARDENS CAFÉ</p><h2>Menu</h2></div>
        <label className="search-box">
          <Search size={17} aria-hidden="true" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Pesquisar produtos" aria-label="Pesquisar produtos" />
          {query && <button className="clear-search" onClick={() => setQuery('')} aria-label="Limpar pesquisa"><X size={15} /></button>}
        </label>
      </div>

      {!loading && !error && <>
        <FilterRail options={categoryOptions} selected={activeCategory} label="Categorias"
          onSelect={setActiveCategory} />
      </>}

      {loading && <div className="empty-state">A carregar o menu…</div>}
      {error && <div className="empty-state error"><strong>O menu não carregou.</strong><span>{error}</span><small>Confirma a publicação da Sheet e as colunas “categoria”, “nome” e “preco”.</small></div>}
      {!loading && !error && normalizedQuery && !hasSearchResults && <div className="empty-state">Não encontrámos produtos com essa pesquisa.</div>}
      {!loading && !error && !normalizedQuery && visibleSections.length === 0 && <div className="empty-state">Ainda não há produtos nesta categoria.</div>}
      {!loading && !error && !normalizedQuery && <div className="product-sections">
        {visibleSections.map(({ category, products, directProducts, subcategories }) => <section className="product-section" key={category}>
          <div className="section-heading"><h2>{category}</h2></div>
          {directProducts.length > 0 && <div className="product-grid">{directProducts.map((item) => <ProductCard key={item.id} item={item} />)}</div>}
          {subcategories.map(({ name, products: subcategoryProducts }) => <section className="subcategory-section" key={name}>
            <div className="subcategory-heading"><h3>{name}</h3></div>
            <div className="product-grid">{subcategoryProducts.map((item) => <ProductCard key={item.id} item={item} />)}</div>
          </section>)}
        </section>)}
      </div>}
      {!loading && !error && normalizedQuery && <div className="search-results">
        {searchSections.map(({ category, products }) => <section className="product-section" key={category}>
          <div className="section-heading"><h2>{category}</h2></div>
          <div className="product-grid">{products.map((item) => <ProductCard key={item.id} item={item} />)}</div>
        </section>)}
      </div>}
    </section>

    <footer className="site-footer"><img className="footer-logo" src="/gardens-logo-transparent.png" alt="Gardens" /></footer>
  </main>;
}
