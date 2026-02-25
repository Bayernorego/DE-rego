/**
 * DE-REGO — MENU PAGE JS
 * Filtering, sorting, search, pagination
 */

let allItems = [];
let filtered = [];
let currentPage = 1;
const PER_PAGE = 12;
let activeFilters = { cat: 'all', maxPrice: 50000, veg: false, spicy: false, gluten: false, search: '' };

document.addEventListener('DOMContentLoaded', () => {
  initURLParams();
  loadMenu();
  initFilters();
});

function initURLParams() {
  const params = new URLSearchParams(window.location.search);
  const cat = params.get('cat');
  if (cat) activeFilters.cat = cat;
}

async function loadMenu() {
  const grid = document.getElementById('menuGrid');
  grid.innerHTML = '<p style="text-align:center;padding:3rem;color:var(--gray-4)">Loading menu...</p>';

  try {
    const data = await API.getMenu({ limit: 200 });
    allItems = data.results || data;
  } catch {
    allItems = SAMPLE_MENU;
  }

  if (activeFilters.cat !== 'all') {
    document.querySelector(`[data-cat="${activeFilters.cat}"]`)?.classList.add('active');
    document.querySelector('[data-cat="all"]')?.classList.remove('active');
  }

  applyFilters();
}

function initFilters() {
  // Category filters
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeFilters.cat = btn.dataset.cat;
      currentPage = 1;
      applyFilters();
    });
  });

  // Search
  const searchInput = document.getElementById('searchInput');
  let searchTimer;
  searchInput?.addEventListener('input', (e) => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      activeFilters.search = e.target.value.toLowerCase().trim();
      currentPage = 1;
      applyFilters();
    }, 300);
  });

  // Price range
  const priceRange = document.getElementById('priceRange');
  const priceValue = document.getElementById('priceValue');
  priceRange?.addEventListener('input', (e) => {
    activeFilters.maxPrice = parseInt(e.target.value);
    priceValue.textContent = fmt.currency(activeFilters.maxPrice);
    applyFilters();
  });

  // Dietary checkboxes
  document.getElementById('vegFilter')?.addEventListener('change', e => { activeFilters.veg = e.target.checked; currentPage = 1; applyFilters(); });
  document.getElementById('spicyFilter')?.addEventListener('change', e => { activeFilters.spicy = e.target.checked; currentPage = 1; applyFilters(); });
  document.getElementById('glutenFilter')?.addEventListener('change', e => { activeFilters.gluten = e.target.checked; currentPage = 1; applyFilters(); });

  // Sort
  document.getElementById('sortSelect')?.addEventListener('change', e => {
    sortItems(e.target.value);
    renderPage();
  });
}

function applyFilters() {
  filtered = allItems.filter(item => {
    if (activeFilters.cat !== 'all' && item.category !== activeFilters.cat) return false;
    if (item.price > activeFilters.maxPrice) return false;
    if (activeFilters.veg && !item.vegetarian) return false;
    if (activeFilters.spicy && !item.spicy) return false;
    if (activeFilters.gluten && !item.glutenFree) return false;
    if (activeFilters.search && !item.name.toLowerCase().includes(activeFilters.search) && !item.desc?.toLowerCase().includes(activeFilters.search)) return false;
    return true;
  });

  document.getElementById('resultCount').textContent = filtered.length;
  renderPage();
}

function sortItems(mode) {
  switch (mode) {
    case 'price-asc': filtered.sort((a, b) => a.price - b.price); break;
    case 'price-desc': filtered.sort((a, b) => b.price - a.price); break;
    case 'name-asc': filtered.sort((a, b) => a.name.localeCompare(b.name)); break;
    case 'rating': filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0)); break;
    default: break;
  }
}

function renderPage() {
  const grid = document.getElementById('menuGrid');
  const start = (currentPage - 1) * PER_PAGE;
  const pageItems = filtered.slice(start, start + PER_PAGE);

  if (pageItems.length === 0) {
    grid.innerHTML = `
      <div style="grid-column:1/-1;text-align:center;padding:4rem;color:var(--gray-4)">
        <div style="font-size:3rem;margin-bottom:1rem">🔍</div>
        <h3>No dishes found</h3>
        <p>Try adjusting your filters or search term.</p>
      </div>`;
    document.getElementById('pagination').innerHTML = '';
    return;
  }

  grid.innerHTML = pageItems.map(renderDishCard).join('');
  renderPagination();
}

function renderPagination() {
  const total = Math.ceil(filtered.length / PER_PAGE);
  const pag = document.getElementById('pagination');
  if (total <= 1) { pag.innerHTML = ''; return; }

  let html = '';
  const prev = currentPage > 1;
  const next = currentPage < total;

  if (prev) html += `<button class="page-btn" onclick="goPage(${currentPage - 1})">←</button>`;
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - currentPage) <= 1) {
      html += `<button class="page-btn ${i === currentPage ? 'active' : ''}" onclick="goPage(${i})">${i}</button>`;
    } else if (Math.abs(i - currentPage) === 2) {
      html += '<span style="padding:0 0.5rem;color:var(--gray-3)">...</span>';
    }
  }
  if (next) html += `<button class="page-btn" onclick="goPage(${currentPage + 1})">→</button>`;

  pag.innerHTML = html;
}

window.goPage = function(page) {
  currentPage = page;
  renderPage();
  window.scrollTo({ top: document.querySelector('.menu-section')?.offsetTop - 80, behavior: 'smooth' });
};
