/**
 * DE-REGO RESTAURANT — CORE APP JS
 * Shared utilities, API client, cart management
 */

// ============================================================ CONFIG
const CONFIG = {
  API_BASE: 'https://api.derego.com/api/v1', // Replace with your actual backend URL
  PAYSTACK_PUBLIC_KEY: 'pk_live_YOUR_PAYSTACK_PUBLIC_KEY', // Replace with your key
  VERSION: '1.0.0',
};

// ============================================================ API CLIENT
const API = {
  async request(endpoint, options = {}) {
    const token = localStorage.getItem('derego_token');
    const headers = { 'Content-Type': 'application/json', ...options.headers };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    try {
      const res = await fetch(`${CONFIG.API_BASE}${endpoint}`, { ...options, headers });
      const data = await res.json();
      if (!res.ok) throw new Error(data.detail || data.message || 'Request failed');
      return data;
    } catch (err) {
      console.error(`[API] ${endpoint} failed:`, err.message);
      throw err;
    }
  },

  get(endpoint, params = {}) {
    const qs = new URLSearchParams(params).toString();
    return this.request(qs ? `${endpoint}?${qs}` : endpoint);
  },

  post(endpoint, body) {
    return this.request(endpoint, { method: 'POST', body: JSON.stringify(body) });
  },

  patch(endpoint, body) {
    return this.request(endpoint, { method: 'PATCH', body: JSON.stringify(body) });
  },

  del(endpoint) {
    return this.request(endpoint, { method: 'DELETE' });
  },

  // Auth
  async login(email, password) {
    const data = await this.post('/auth/login/', { email, password });
    localStorage.setItem('derego_token', data.access);
    localStorage.setItem('derego_refresh', data.refresh);
    localStorage.setItem('derego_user', JSON.stringify(data.user));
    return data;
  },

  async register(userData) {
    const data = await this.post('/auth/register/', userData);
    return data;
  },

  async refreshToken() {
    const refresh = localStorage.getItem('derego_refresh');
    if (!refresh) throw new Error('No refresh token');
    const data = await this.post('/auth/refresh/', { refresh });
    localStorage.setItem('derego_token', data.access);
    return data.access;
  },

  logout() {
    localStorage.removeItem('derego_token');
    localStorage.removeItem('derego_refresh');
    localStorage.removeItem('derego_user');
  },

  isLoggedIn() {
    return !!localStorage.getItem('derego_token');
  },

  getUser() {
    try { return JSON.parse(localStorage.getItem('derego_user')); } catch { return null; }
  },

  // Menu
  getMenu(params = {}) { return this.get('/menu/items/', params); },
  getMenuItem(id) { return this.get(`/menu/items/${id}/`); },
  getCategories() { return this.get('/menu/categories/'); },

  // Orders
  createOrder(orderData) { return this.post('/orders/', orderData); },
  getOrder(id) { return this.get(`/orders/${id}/`); },
  getMyOrders() { return this.get('/orders/my/'); },

  // Payments
  initiatePayment(data) { return this.post('/payments/initiate/', data); },
  verifyPayment(ref) { return this.post('/payments/verify/', { reference: ref }); },

  // Admin
  getDashboardStats() { return this.get('/admin/dashboard/'); },
  getAllOrders(params = {}) { return this.get('/admin/orders/', params); },
  updateOrderStatus(id, status) { return this.patch(`/admin/orders/${id}/`, { status }); },
  getAllCustomers() { return this.get('/admin/customers/'); },
  createMenuItem(data) { return this.post('/menu/items/', data); },
  updateMenuItem(id, data) { return this.patch(`/menu/items/${id}/`, data); },
  deleteMenuItem(id) { return this.del(`/menu/items/${id}/`); },
};

// ============================================================ CART MANAGEMENT
const Cart = {
  _key: 'derego_cart',

  getAll() {
    try { return JSON.parse(localStorage.getItem(this._key)) || []; }
    catch { return []; }
  },

  save(items) {
    localStorage.setItem(this._key, JSON.stringify(items));
    this.updateCount();
    window.dispatchEvent(new CustomEvent('cartUpdated', { detail: items }));
  },

  add(item) {
    const items = this.getAll();
    const idx = items.findIndex(i => i.id === item.id);
    if (idx > -1) {
      items[idx].qty += (item.qty || 1);
    } else {
      items.push({ ...item, qty: item.qty || 1 });
    }
    this.save(items);
    return items;
  },

  remove(id) {
    const items = this.getAll().filter(i => i.id !== id);
    this.save(items);
    return items;
  },

  updateQty(id, qty) {
    const items = this.getAll();
    const idx = items.findIndex(i => i.id === id);
    if (idx > -1) {
      if (qty <= 0) return this.remove(id);
      items[idx].qty = qty;
      this.save(items);
    }
    return this.getAll();
  },

  clear() {
    this.save([]);
  },

  getCount() {
    return this.getAll().reduce((sum, i) => sum + i.qty, 0);
  },

  getSubtotal() {
    return this.getAll().reduce((sum, i) => sum + (i.price * i.qty), 0);
  },

  updateCount() {
    const count = this.getCount();
    document.querySelectorAll('.cart-count').forEach(el => {
      el.textContent = count;
      el.style.display = count > 0 ? 'flex' : 'none';
    });
  },
};

// ============================================================ TOAST NOTIFICATIONS
const Toast = {
  show(msg, type = 'info', duration = 3500) {
    const toast = document.getElementById('toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = `toast ${type} show`;
    clearTimeout(this._timer);
    this._timer = setTimeout(() => { toast.classList.remove('show'); }, duration);
  },

  success(msg) { this.show(msg, 'success'); },
  error(msg) { this.show(msg, 'error'); },
  info(msg) { this.show(msg, 'info'); },
};

// ============================================================ FORMATTERS
const fmt = {
  currency(amount, currency = 'NGN') {
    return new Intl.NumberFormat('en-NG', {
      style: 'currency', currency, minimumFractionDigits: 0
    }).format(amount);
  },

  date(dateStr) {
    return new Date(dateStr).toLocaleDateString('en-NG', {
      year: 'numeric', month: 'short', day: 'numeric'
    });
  },

  datetime(dateStr) {
    return new Date(dateStr).toLocaleString('en-NG', {
      month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit'
    });
  },

  relativeTime(dateStr) {
    const diff = Date.now() - new Date(dateStr);
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    return `${Math.floor(hrs / 24)}d ago`;
  },
};

// ============================================================ NAVBAR
function initNavbar() {
  const navbar = document.getElementById('navbar');
  const hamburger = document.getElementById('hamburger');
  const mobileNav = document.getElementById('mobileNav');
  const mobileClose = document.getElementById('mobileClose');
  const overlay = document.getElementById('overlay');

  // Scroll effect
  window.addEventListener('scroll', () => {
    if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 50);
  });

  // Mobile menu
  function openMobile() {
    mobileNav?.classList.add('open');
    overlay?.classList.add('active');
    document.body.style.overflow = 'hidden';
  }
  function closeMobile() {
    mobileNav?.classList.remove('open');
    overlay?.classList.remove('active');
    document.body.style.overflow = '';
  }

  hamburger?.addEventListener('click', openMobile);
  mobileClose?.addEventListener('click', closeMobile);
  overlay?.addEventListener('click', closeMobile);

  // Update cart count
  Cart.updateCount();
}

// ============================================================ SAMPLE MENU DATA (Fallback when API unavailable)
const SAMPLE_MENU = [
  { id: 1, name: 'Jollof Rice Special', category: 'mains', price: 4500, emoji: '🍚', desc: 'Our signature smoky jollof rice with tender chicken and crispy fried plantain.', rating: 4.9, reviews: 234, badges: ['popular'], vegetarian: false, spicy: true, glutenFree: true },
  { id: 2, name: 'Grilled Tilapia', category: 'seafood', price: 7500, emoji: '🐟', desc: 'Whole tilapia grilled to perfection with aromatic herbs, served with chips and salad.', rating: 4.8, reviews: 187, badges: [], vegetarian: false, spicy: false, glutenFree: true },
  { id: 3, name: 'Peppered Snail', category: 'starters', price: 5500, emoji: '🐌', desc: 'Tender garden snails in a rich, spicy peppered sauce. A true delicacy!', rating: 4.7, reviews: 142, badges: ['spicy'], vegetarian: false, spicy: true, glutenFree: true },
  { id: 4, name: 'Suya Platter', category: 'grills', price: 6000, emoji: '🥩', desc: 'Authentic Northern-style suya with sliced onions, tomatoes, and special yaji spice.', rating: 4.9, reviews: 312, badges: ['popular', 'spicy'], vegetarian: false, spicy: true, glutenFree: true },
  { id: 5, name: 'Egusi Soup', category: 'mains', price: 5000, emoji: '🍲', desc: 'Rich melon seed soup with assorted meats, stockfish, and leafy greens. Served with pounded yam.', rating: 4.8, reviews: 198, badges: [], vegetarian: false, spicy: false, glutenFree: true },
  { id: 6, name: 'Prawn Skewers', category: 'seafood', price: 8000, emoji: '🍤', desc: 'Jumbo prawns marinated in garlic butter and grilled on skewers. Served with lemon aioli.', rating: 4.7, reviews: 156, badges: [], vegetarian: false, spicy: false, glutenFree: true },
  { id: 7, name: 'Garden Salad Bowl', category: 'starters', price: 3500, emoji: '🥗', desc: 'Fresh seasonal greens, cherry tomatoes, cucumber, avocado and house vinaigrette.', rating: 4.5, reviews: 89, badges: ['veg'], vegetarian: true, spicy: false, glutenFree: true },
  { id: 8, name: 'Puff Puff', category: 'desserts', price: 2000, emoji: '🍩', desc: 'Light and fluffy deep-fried dough balls dusted in powdered sugar. Crowd favourite!', rating: 4.9, reviews: 421, badges: ['popular', 'veg'], vegetarian: true, spicy: false, glutenFree: false },
  { id: 9, name: 'Chapman Cocktail', category: 'drinks', price: 2500, emoji: '🥂', desc: 'Nigeria\'s favourite non-alcoholic cocktail made with Fanta, Sprite, Angostura bitters and cucumber.', rating: 4.8, reviews: 267, badges: ['veg'], vegetarian: true, spicy: false, glutenFree: true },
  { id: 10, name: 'Catfish Pepper Soup', category: 'mains', price: 6500, emoji: '🍜', desc: 'Spicy catfish pepper soup with fresh utazi leaves and aromatic spices. Soul-warming!', rating: 4.9, reviews: 178, badges: ['popular', 'spicy'], vegetarian: false, spicy: true, glutenFree: true },
  { id: 11, name: 'Asun (Smoked Goat)', category: 'grills', price: 7000, emoji: '🥩', desc: 'Smoky barbecued goat meat with peppered sauce. A Nigerian party classic.', rating: 4.8, reviews: 203, badges: ['spicy'], vegetarian: false, spicy: true, glutenFree: true },
  { id: 12, name: 'Lemon Pudding', category: 'desserts', price: 3000, emoji: '🍮', desc: 'Silky smooth lemon curd pudding with fresh berry compote. Light and refreshing.', rating: 4.6, reviews: 94, badges: ['veg'], vegetarian: true, spicy: false, glutenFree: false },
];

// ============================================================ DISH CARD RENDERER
function renderDishCard(item) {
  const badges = [];
  if (item.vegetarian) badges.push('<span class="badge badge--veg">Veg</span>');
  if (item.spicy) badges.push('<span class="badge badge--spicy">🌶 Spicy</span>');
  if (item.glutenFree) badges.push('<span class="badge badge--gluten">GF</span>');
  if (item.badges?.includes('popular')) badges.push('<span class="badge badge--popular">Popular</span>');

  return `
    <div class="dish-card" data-id="${item.id}">
      <div class="dish-card__image">
        ${badges.length ? `<div class="dish-card__badges">${badges.join('')}</div>` : ''}
        <span>${item.emoji || '🍽️'}</span>
      </div>
      <div class="dish-card__body">
        <span class="dish-card__cat">${item.category}</span>
        <h3 class="dish-card__name">${item.name}</h3>
        <p class="dish-card__desc">${item.desc || item.description || ''}</p>
        <div class="dish-card__footer">
          <div>
            <div class="dish-card__price">${fmt.currency(item.price)}</div>
            <div class="dish-card__rating"><span>★</span> ${item.rating} (${item.reviews})</div>
          </div>
          <button class="add-to-cart" onclick="addToCart(${item.id})">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14m-7-7h14"/></svg>
            Add
          </button>
        </div>
      </div>
    </div>
  `;
}

// ============================================================ GLOBAL ADD TO CART
window.addToCart = function(itemId) {
  const item = SAMPLE_MENU.find(i => i.id === itemId);
  if (!item) return;
  Cart.add({ id: item.id, name: item.name, price: item.price, emoji: item.emoji, category: item.category });
  Toast.success(`${item.emoji} ${item.name} added to cart!`);
};

// ============================================================ INIT
document.addEventListener('DOMContentLoaded', () => {
  initNavbar();
  Cart.updateCount();
});

// Export for module usage
if (typeof module !== 'undefined') module.exports = { API, Cart, Toast, fmt, SAMPLE_MENU, renderDishCard, CONFIG };
