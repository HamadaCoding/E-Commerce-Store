import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, NavLink, Navigate, Route, Routes, useParams } from 'react-router-dom';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'http://localhost/moda%20store/backend/public/api',
  timeout: 10000,
  withCredentials: true
});

function useDebounced(value, delay) {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return debounced;
}

const DEFAULT_SHOP_FILTERS = {
  min_price: 0,
  max_price: 1200,
  category_id: '',
  subcategory: '',
  sort: 'newest'
};

const ShopContext = createContext(null);
const useShop = () => useContext(ShopContext);

function ShopProvider({ children }) {
  const [cart, setCart] = useState(() => JSON.parse(localStorage.getItem('moda_cart') || '[]'));
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('moda_user') || 'null'));
  const [cartLoaded, setCartLoaded] = useState(false);

  useEffect(() => localStorage.setItem('moda_cart', JSON.stringify(cart)), [cart]);
  useEffect(() => {
    if (user) localStorage.setItem('moda_user', JSON.stringify(user));
    else localStorage.removeItem('moda_user');
  }, [user]);

  useEffect(() => {
    let active = true;
    api.get('/auth/me')
      .then((res) => {
        if (active && res?.data?.user) {
          setUser(res.data.user);
        }
      })
      .catch(() => {});

    api.get('/cart')
      .then((res) => {
        if (active && Array.isArray(res?.data?.data) && res.data.data.length > 0) {
          setCart(res.data.data);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setCartLoaded(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!cartLoaded) return;
    api.post('/cart', { items: cart }).catch(() => {});
  }, [cart, cartLoaded]);

  const totals = useMemo(() => {
    const subtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
    const shipping = subtotal > 350 ? 0 : subtotal > 0 ? 25 : 0;
    return { subtotal, shipping, total: subtotal + shipping };
  }, [cart]);

  function addToCart(product, qty = 1) {
    setCart((prev) => {
      const found = prev.find((item) => item.product_id === product.id);
      if (found) {
        return prev.map((item) =>
          item.product_id === product.id
            ? {
                ...item,
                quantity: Math.min(item.quantity + qty, product.stock_quantity),
                name_ar: product.name_ar || item.name_ar || ''
              }
            : item
        );
      }
      return [
        ...prev,
        {
          product_id: product.id,
          name: product.name,
          name_ar: product.name_ar || '',
          image_url: product.image_url,
          price: Number(product.price),
          quantity: qty,
          stock_quantity: product.stock_quantity
        }
      ];
    });
  }

  function updateQty(productId, quantity) {
    setCart((prev) => prev.map((item) => item.product_id === productId ? { ...item, quantity: Math.max(1, Math.min(Number(quantity), item.stock_quantity)) } : item));
  }

  function removeItem(productId) {
    setCart((prev) => prev.filter((item) => item.product_id !== productId));
  }

  return <ShopContext.Provider value={{ cart, user, setUser, totals, addToCart, updateQty, removeItem, clearCart: () => setCart([]) }}>{children}</ShopContext.Provider>;
}

function Header() {
  const { cart, user } = useShop();
  const count = cart.reduce((sum, i) => sum + i.quantity, 0);
  return (
    <header className="site-header">
      <div className="container nav-wrap">
        <Link to="/" className="logo-link"><img src="/logo.jpeg" alt="Moda Store" className="logo" loading="lazy" /></Link>
        <nav className="main-nav">
          <NavLink to="/">Home</NavLink>
          <NavLink to="/products">Shop</NavLink>
          <NavLink to="/categories">Categories</NavLink>
          <NavLink to="/cart">Cart ({count})</NavLink>
          <NavLink to="/auth">{user ? 'Account' : 'Login'}</NavLink>
        </nav>
      </div>
    </header>
  );
}

function HomePage() {
  return (
    <section className="container hero-section">
      <div>
        <p className="eyebrow">New Season Collection</p>
        <h1>Elevated fashion for men, women, and kids.</h1>
        <p className="lead">Modern, responsive, and optimized shopping experience inspired by top commercial fashion brands.</p>
        <div className="hero-actions"><Link to="/products" className="btn-primary">Shop Now</Link><Link to="/categories" className="btn-secondary">Explore Categories</Link></div>
      </div>
      <img src="https://images.unsplash.com/photo-1445205170230-053b83016050?q=80&w=900&auto=format&fit=crop" alt="Fashion collection" loading="lazy" />
    </section>
  );
}

function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  useEffect(() => { api.get('/categories').then((r) => setCategories(r.data.data)).catch(() => setCategories([])); }, []);
  return <section className="container page-section"><h2>Categories</h2><div className="categories-grid">{categories.map((c) => <article className="category-card" key={c.id}><h3>{c.name}</h3><ul>{c.subcategories.split(',').map((s) => <li key={s.trim()}>{s.trim()}</li>)}</ul></article>)}</div></section>;
}

function ProductsPage() {
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [searchInput, setSearchInput] = useState('');
  const debouncedSearch = useDebounced(searchInput, 400);
  const debouncedSuggest = useDebounced(searchInput, 220);
  const [suggestions, setSuggestions] = useState([]);
  const [suggestOpen, setSuggestOpen] = useState(false);

  const [filterApplied, setFilterApplied] = useState(() => ({ ...DEFAULT_SHOP_FILTERS }));
  const [filterDraft, setFilterDraft] = useState(() => ({ ...DEFAULT_SHOP_FILTERS }));
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/categories').then((res) => setCategories(res.data.data)).catch(() => setCategories([]));
  }, []);

  useEffect(() => {
    let active = true;
    const suggestions = debouncedSuggest.trim();
    if (suggestions.length < 1) {
      setSuggestions([]);
      return undefined;
    }
    api
      .get('/products/suggest', { params: { suggestions } })
      .then((res) => active && setSuggestions(res.data.data || []))
      .catch(() => active && setSuggestions([]));
    return () => {
      active = false;
    };
  }, [debouncedSuggest]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = {
      search: debouncedSearch.trim(),
      min_price: Number(filterApplied.min_price),
      max_price: Number(filterApplied.max_price),
      category_id: filterApplied.category_id || undefined,
      subcategory: filterApplied.subcategory || undefined,
      sort: filterApplied.sort
    };
    api
      .get('/products', { params })
      .then((res) => active && setProducts(res.data.data || []))
      .catch(() => active && setProducts([]))
      .finally(() => active && setLoading(false));
    return () => {
      active = false;
    };
  }, [debouncedSearch, filterApplied]);

  const selectedCategory = categories.find((category) => String(category.id) === String(filterDraft.category_id));
  const subcategories = selectedCategory ? selectedCategory.subcategories.split(',').map((x) => x.trim()) : [];

  function openFilters() {
    setFilterDraft({ ...filterApplied });
    setFiltersOpen(true);
  }

  function saveFilters() {
    setFilterApplied({ ...filterDraft });
    setFiltersOpen(false);
  }

  function cancelFilters() {
    setFilterDraft({ ...filterApplied });
    setFiltersOpen(false);
  }

  function applySuggestion(item) {
    const text = [item.name, item.name_ar].filter(Boolean).join(' — ');
    setSearchInput(text);
    setSuggestOpen(false);
    setSuggestions([]);
  }

  return (
    <>
      <div className="shop-search-strip">
        <div className="container search-strip-inner">
          <label className="search-field-label">
            <span className="sr-only">Search products</span>
            <input
              type="search"
              className="shop-search-input"
              placeholder="Search products..."
              value={searchInput}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setSuggestOpen(true);
              }}
              onFocus={() => setSuggestOpen(true)}
              onBlur={() => {
                setTimeout(() => setSuggestOpen(false), 200);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  setSuggestOpen(false);
                }
              }}
              autoComplete="off"
            />
          </label>
          {suggestOpen && suggestions.length > 0 ? (
            <ul className="search-suggestions" role="listbox">
              {suggestions.map((s) => (
                <li key={s.id} role="option">
                  <button type="button" className="suggestion-btn" onMouseDown={() => applySuggestion(s)}>
                    <span className="suggestion-en">{s.name}</span>
                    {s.name_ar ? <span className="suggestion-ar" dir="rtl" lang="ar">{s.name_ar}</span> : null}
                    <span className="suggestion-price">${Number(s.price).toFixed(2)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
      </div>

      <section className="container page-section shop-page">
        <div className="shop-heading">
          <h2>Shop</h2>
          <button type="button" className="filter-fab" onClick={openFilters} aria-expanded={filtersOpen} aria-label="Open filters">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M4 21v-7" />
              <path d="M4 10V3" />
              <path d="M12 21v-9" />
              <path d="M12 8V3" />
              <path d="M20 21v-5" />
              <path d="M20 12V3" />
              <path d="M2 14h4" />
              <path d="M10 8h4" />
              <path d="M18 16h4" />
            </svg>
            <span>Filters</span>
          </button>
        </div>

        {filtersOpen ? (
          <div className="filter-drawer-backdrop" role="presentation" onClick={cancelFilters} />
        ) : null}
        {filtersOpen ? (
          <aside className="filter-drawer" aria-label="Product filters">
            <div className="filter-drawer-header">
              <h3>Filters</h3>
            </div>
            <div className="filter-drawer-body">
              <label>
                Category
                <select
                  value={filterDraft.category_id}
                  onChange={(e) => setFilterDraft({ ...filterDraft, category_id: e.target.value, subcategory: '' })}
                >
                  <option value="">All categories</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Subcategory
                <select
                  value={filterDraft.subcategory}
                  onChange={(e) => setFilterDraft({ ...filterDraft, subcategory: e.target.value })}
                  disabled={!filterDraft.category_id}
                >
                  <option value="">All subcategories</option>
                  {subcategories.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Sort
                <select value={filterDraft.sort} onChange={(e) => setFilterDraft({ ...filterDraft, sort: e.target.value })}>
                  <option value="newest">Newest</option>
                  <option value="best_selling">Best selling</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                </select>
              </label>
              <div className="price-range">
                <label>
                  Min ${filterDraft.min_price}
                  <input
                    type="range"
                    min="0"
                    max="1000"
                    step="10"
                    value={filterDraft.min_price}
                    onChange={(e) => setFilterDraft({ ...filterDraft, min_price: e.target.value })}
                  />
                </label>
                <label>
                  Max ${filterDraft.max_price}
                  <input
                    type="range"
                    min="50"
                    max="2000"
                    step="10"
                    value={filterDraft.max_price}
                    onChange={(e) => setFilterDraft({ ...filterDraft, max_price: e.target.value })}
                  />
                </label>
              </div>
            </div>
            <div className="filter-drawer-actions">
              <button type="button" className="btn-secondary" onClick={cancelFilters}>
                Cancel
              </button>
              <button type="button" className="btn-primary" onClick={saveFilters}>
                Save
              </button>
            </div>
          </aside>
        ) : null}

        {loading ? <p className="shop-loading">Loading products...</p> : null}
        <div className="products-grid">
          {products.map((product) => (
            <article className="product-card" key={product.id}>
              <Link to={`/product/${product.id}`}>
                <img src={product.image_url} alt={product.name} loading="lazy" />
              </Link>
              <div className="product-card-body">
                <h3 className="product-titles">
                  <Link to={`/product/${product.id}`}>
                    <span className="product-title-en">{product.name}</span>
                    {product.name_ar ? (
                      <span className="product-title-ar" dir="rtl" lang="ar">
                        {product.name_ar}
                      </span>
                    ) : null}
                  </Link>
                </h3>
                <p className="product-category">
                  {product.category_name} / {product.subcategory}
                </p>
                <p className="product-price">${Number(product.price).toFixed(2)}</p>
                <AddButton product={product} />
              </div>
            </article>
          ))}
        </div>
        {!loading && products.length === 0 ? <p className="shop-empty">No products match your search or filters.</p> : null}
      </section>
    </>
  );
}

function AddButton({ product }) {
  const { addToCart } = useShop();
  return <button type="button" onClick={() => addToCart(product, 1)} disabled={product.stock_quantity <= 0}>{product.stock_quantity > 0 ? 'Add to Cart' : 'Out of Stock'}</button>;
}

function ProductDetailsPage() {
  const { id } = useParams();
  const { addToCart } = useShop();
  const [product, setProduct] = useState(null);
  const [qty, setQty] = useState(1);
  useEffect(() => { api.get(`/products/${id}`).then((res) => setProduct(res.data.data)).catch(() => setProduct(null)); }, [id]);
  if (!product) return <section className="container page-section"><p>Product not found.</p></section>;
  return (
    <section className="container product-details">
      <img src={product.image_url} alt={product.name} loading="lazy" />
      <div>
        <h2 className="product-titles product-titles-lg">
          <span className="product-title-en">{product.name}</span>
          {product.name_ar ? (
            <span className="product-title-ar" dir="rtl" lang="ar">
              {product.name_ar}
            </span>
          ) : null}
        </h2>
        <p>{product.description}</p>
        {product.description_ar ? (
          <p className="text-ar" dir="rtl" lang="ar">
            {product.description_ar}
          </p>
        ) : null}
        <p>
          <strong>Category:</strong> {product.category_name} / {product.subcategory}
        </p>
        <p>
          <strong>Price:</strong> ${Number(product.price).toFixed(2)}
        </p>
        <p>
          <strong>Stock:</strong> {product.stock_quantity}
        </p>
        <div className="qty-row">
          <input type="number" min="1" max={product.stock_quantity} value={qty} onChange={(e) => setQty(Number(e.target.value))} />
          <button type="button" onClick={() => addToCart(product, qty)}>
            Add to Cart
          </button>
        </div>
      </div>
    </section>
  );
}

function CartPage() {
  const { cart, updateQty, removeItem, totals } = useShop();
  return (
    <section className="container page-section">
      <h2>Cart</h2>
      {!cart.length ? <p>Your cart is empty. <Link to="/products">Continue shopping</Link>.</p> : null}
      {cart.map((item) => (
        <article key={item.product_id} className="cart-item">
          <img src={item.image_url} alt={item.name} loading="lazy" />
          <div>
            <h3 className="product-titles">
              <span className="product-title-en">{item.name}</span>
              {item.name_ar ? (
                <span className="product-title-ar" dir="rtl" lang="ar">
                  {item.name_ar}
                </span>
              ) : null}
            </h3>
            <p>${item.price.toFixed(2)}</p>
          </div>
          <input
            type="number"
            min="1"
            max={item.stock_quantity}
            value={item.quantity}
            onChange={(e) => updateQty(item.product_id, e.target.value)}
          />
          <button type="button" onClick={() => removeItem(item.product_id)}>
            Remove
          </button>
        </article>
      ))}
      {cart.length ? <div className="cart-summary"><p>Subtotal: ${totals.subtotal.toFixed(2)}</p><p>Shipping: ${totals.shipping.toFixed(2)}</p><p><strong>Total: ${totals.total.toFixed(2)}</strong></p><Link to="/checkout" className="btn-primary">Proceed to Checkout</Link></div> : null}
    </section>
  );
}

function CheckoutPage() {
  const { cart, totals, clearCart } = useShop();
  const [form, setForm] = useState({ name: '', address: '', phone: '' });
  const [done, setDone] = useState(false);
  function submit(e) { e.preventDefault(); if (!cart.length) return; setDone(true); clearCart(); }
  if (done) return <section className="container page-section"><h2>Order confirmed</h2><p>Thank you for shopping with Moda Store.</p></section>;
  return (
    <section className="container page-section">
      <h2>Checkout</h2>
      <form className="checkout-form" onSubmit={submit}>
        <input required placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        <textarea required placeholder="Address" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} />
        <input required placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
        <p>Total: <strong>${totals.total.toFixed(2)}</strong></p>
        <button type="submit" disabled={!cart.length}>
          Place Order
        </button>
      </form>
    </section>
  );
}

function AuthPage() {
  const { user, setUser } = useShop();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [message, setMessage] = useState('');
  async function submit(e) {
    e.preventDefault();
    try {
      if (mode === 'register') {
        const { data } = await api.post('/auth/register', form);
        setMessage(data.message);
        setMode('login');
      } else {
        const { data } = await api.post('/auth/login', { email: form.email, password: form.password });
        setUser(data.user);
        setMessage('Logged in successfully.');
      }
    } catch (error) {
      setMessage(error?.response?.data?.message || 'Authentication failed');
    }
  }

  if (!user) {
    return (
      <section className="container page-section">
        <h2>{mode === 'login' ? 'Login' : 'Register'}</h2>
        <form className="auth-form" onSubmit={submit}>
          {mode === 'register' ? <input required placeholder="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /> : null}
          <input type="email" required placeholder="Email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
          <input type="password" required placeholder="Password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <button type="submit">{mode === 'login' ? 'Login' : 'Create account'}</button>
        </form>
        <button type="button" className="text-btn" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
          {mode === 'login' ? 'Need an account? Register' : 'Already have an account? Login'}
        </button>
        <p>{message}</p>
      </section>
    );
  } else {
    return (
      <section className="container page-section">
        <h2>Welcome, {user.name}!</h2>
        <button type="button" onClick={() => { api.post('/auth/logout').finally(() => setUser(null)); }}>
          Logout
        </button>
      </section>
    );
  }
}

export default function App() {
  return (
    <ShopProvider>
      <div className="app-shell">
        <Header />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/products" element={<ProductsPage />} />
            <Route path="/categories" element={<CategoriesPage />} />
            <Route path="/product/:id" element={<ProductDetailsPage />} />
            <Route path="/cart" element={<CartPage />} />
            <Route path="/checkout" element={<CheckoutPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <footer className="site-footer"><div className="container">© {new Date().getFullYear()} Moda Store. Commercial-ready clothing store.</div></footer>
      </div>
    </ShopProvider>
  );
}
