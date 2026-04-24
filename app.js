// ============================
// ELIXIR — App Principal
// API: TheCocktailDB (gratuita)
// ============================

const API = 'https://www.thecocktaildb.com/api/json/v1/1';

// Estado
let currentFilter = 'name';
let favorites = JSON.parse(localStorage.getItem('elixir-favs') || '{}');

// Categorías con iconos
const CATEGORIES = [
  { name: 'Ordinary Drink', icon: '🥃', label: 'Clásicos' },
  { name: 'Cocktail', icon: '🍸', label: 'Cocteles' },
  { name: 'Shot', icon: '🥂', label: 'Shots' },
  { name: 'Coffee / Tea', icon: '☕', label: 'Café & Té' },
  { name: 'Beer', icon: '🍺', label: 'Cerveza' },
  { name: 'Punch / Party Drink', icon: '🍹', label: 'Ponches' },
  { name: 'Shake', icon: '🥤', label: 'Shakes' },
  { name: 'Other/Unknown', icon: '🍶', label: 'Otros' },
];

// ===== UTILIDADES =====

function loader() {
  return `<div class="loader"><span></span><span></span><span></span></div>`;
}

function showToast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  setTimeout(() => t.classList.add('hidden'), 2500);
}

async function fetchJSON(url) {
  const res = await fetch(url);
  return res.json();
}

// ===== NAVEGACIÓN =====

function initNav() {
  document.querySelectorAll('.nav-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const view = btn.dataset.view;
      switchView(view);
    });
  });
}

function switchView(name) {
  document.querySelectorAll('.nav-btn').forEach(b =>
    b.classList.toggle('active', b.dataset.view === name)
  );
  document.querySelectorAll('.view').forEach(v =>
    v.classList.toggle('active', v.id === `view-${name}`)
  );

  if (name === 'favorites') renderFavorites();
  if (name === 'random') loadRandom();
}

// ===== HOME =====

async function initHome() {
  renderCategories();
  await loadFeatured();
}

function renderCategories() {
  const grid = document.getElementById('categories-grid');
  grid.innerHTML = CATEGORIES.map(c => `
    <div class="category-card" onclick="searchByCategory('${encodeURIComponent(c.name)}', '${c.label}')">
      <span class="category-icon">${c.icon}</span>
      <span class="category-name">${c.label}</span>
    </div>
  `).join('');
}

async function loadFeatured() {
  const grid = document.getElementById('featured-grid');
  grid.innerHTML = loader();

  // Carga varios cocteles populares en paralelo
  const letters = ['m', 'g', 'w', 's', 'b', 'r'];
  try {
    const results = await Promise.all(
      letters.map(l => fetchJSON(`${API}/search.php?f=${l}`))
    );
    let all = [];
    results.forEach(r => {
      if (r.drinks) all = all.concat(r.drinks);
    });
    // Mezcla y toma 12
    all = all.sort(() => 0.5 - Math.random()).slice(0, 12);
    grid.innerHTML = all.map((c, i) => cocktailCard(c, i)).join('');
  } catch {
    grid.innerHTML = '<p style="color:var(--text-dim);padding:2rem">Error cargando cocteles.</p>';
  }
}

async function loadRandomFeatured() {
  switchView('home');
  const grid = document.getElementById('featured-grid');
  grid.innerHTML = loader();
  const letters = ['a', 'c', 'd', 'e', 'f', 'h'];
  const results = await Promise.all(
    letters.map(l => fetchJSON(`${API}/search.php?f=${l}`))
  );
  let all = [];
  results.forEach(r => { if (r.drinks) all = all.concat(r.drinks); });
  all = all.sort(() => 0.5 - Math.random()).slice(0, 12);
  grid.innerHTML = all.map((c, i) => cocktailCard(c, i)).join('');
}

// ===== SEARCH =====

async function searchByCategory(category, label) {
  switchView('search');
  document.getElementById('search-input').value = label;
  const grid = document.getElementById('search-results');
  const empty = document.getElementById('search-empty');
  grid.innerHTML = loader();
  empty.classList.add('hidden');

  try {
    const data = await fetchJSON(`${API}/filter.php?c=${category}`);
    if (!data.drinks) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }
    // La API de filtro no devuelve todos los datos, los mostramos igual
    grid.innerHTML = data.drinks.slice(0, 24).map((c, i) => cocktailCardSimple(c, i)).join('');
  } catch {
    grid.innerHTML = '<p style="color:var(--text-dim);padding:2rem">Error al buscar.</p>';
  }
}

function initSearch() {
  const input = document.getElementById('search-input');
  const btn = document.getElementById('search-btn');

  btn.addEventListener('click', doSearch);
  input.addEventListener('keydown', e => { if (e.key === 'Enter') doSearch(); });

  document.querySelectorAll('.filter-chip').forEach(chip => {
    chip.addEventListener('click', () => {
      document.querySelectorAll('.filter-chip').forEach(c => c.classList.remove('active'));
      chip.classList.add('active');
      currentFilter = chip.dataset.filter;
    });
  });
}

async function doSearch() {
  const q = document.getElementById('search-input').value.trim();
  if (!q) return;

  const grid = document.getElementById('search-results');
  const empty = document.getElementById('search-empty');
  grid.innerHTML = loader();
  empty.classList.add('hidden');

  try {
    let url;
    if (currentFilter === 'ingredient') {
      url = `${API}/filter.php?i=${encodeURIComponent(q)}`;
    } else {
      url = `${API}/search.php?s=${encodeURIComponent(q)}`;
    }

    const data = await fetchJSON(url);

    if (!data.drinks || data.drinks.length === 0) {
      grid.innerHTML = '';
      empty.classList.remove('hidden');
      return;
    }

    grid.innerHTML = data.drinks.slice(0, 24).map((c, i) => cocktailCard(c, i)).join('');
  } catch {
    grid.innerHTML = '<p style="color:var(--text-dim);padding:2rem">Error al buscar.</p>';
  }
}

// ===== RANDOM =====

async function loadRandom() {
  const container = document.getElementById('random-result');
  container.innerHTML = loader();

  try {
    const data = await fetchJSON(`${API}/random.php`);
    if (data.drinks && data.drinks[0]) {
      container.innerHTML = `<div class="detail">${detailHTML(data.drinks[0])}</div>`;
    }
  } catch {
    container.innerHTML = '<p style="color:var(--text-dim);padding:2rem">Error al cargar.</p>';
  }
}

// ===== DETAIL MODAL =====

async function openDetail(id) {
  const modal = document.getElementById('modal');
  const inner = document.getElementById('modal-inner');
  inner.innerHTML = loader();
  modal.classList.remove('hidden');
  document.body.style.overflow = 'hidden';

  try {
    const data = await fetchJSON(`${API}/lookup.php?i=${id}`);
    if (data.drinks && data.drinks[0]) {
      inner.innerHTML = `<div class="detail">${detailHTML(data.drinks[0])}</div>`;
    }
  } catch {
    inner.innerHTML = '<p style="color:var(--text-dim);padding:2rem">Error al cargar detalle.</p>';
  }
}

function closeModal() {
  document.getElementById('modal').classList.add('hidden');
  document.body.style.overflow = '';
}

// ===== FAVORITOS =====

function toggleFavorite(id, name, thumb) {
  if (favorites[id]) {
    delete favorites[id];
    showToast(`"${name}" eliminado de favoritos`);
  } else {
    favorites[id] = { id, name, thumb };
    showToast(`"${name}" añadido a favoritos ♡`);
  }
  localStorage.setItem('elixir-favs', JSON.stringify(favorites));
  updateFavButtons(id);
}

function updateFavButtons(id) {
  const isFav = !!favorites[id];
  document.querySelectorAll(`[data-fav-id="${id}"]`).forEach(btn => {
    btn.classList.toggle('active', isFav);
    btn.textContent = isFav ? '♥' : '♡';
  });
}

function renderFavorites() {
  const grid = document.getElementById('favorites-grid');
  const empty = document.getElementById('favorites-empty');
  const favs = Object.values(favorites);

  if (favs.length === 0) {
    grid.innerHTML = '';
    empty.classList.remove('hidden');
    return;
  }

  empty.classList.add('hidden');
  grid.innerHTML = favs.map((f, i) => `
    <div class="cocktail-card" style="animation-delay:${i * 0.05}s" onclick="openDetail('${f.id}')">
      <div class="card-img-wrap">
        <img src="${f.thumb}/preview" alt="${f.name}" loading="lazy" />
        <div class="card-overlay"></div>
        <button class="card-fav-btn active" data-fav-id="${f.id}"
          onclick="event.stopPropagation(); toggleFavorite('${f.id}','${f.name.replace(/'/g,"\\'")}','${f.thumb}')">♥</button>
      </div>
      <div class="card-body">
        <p class="card-title">${f.name}</p>
      </div>
    </div>
  `).join('');
}

// ===== HTML BUILDERS =====

function cocktailCard(c, i) {
  const isFav = !!favorites[c.idDrink];
  return `
    <div class="cocktail-card" style="animation-delay:${i * 0.05}s" onclick="openDetail('${c.idDrink}')">
      <div class="card-img-wrap">
        <img src="${c.strDrinkThumb}/preview" alt="${c.strDrink}" loading="lazy" />
        <div class="card-overlay"></div>
        <button class="card-fav-btn ${isFav ? 'active' : ''}" data-fav-id="${c.idDrink}"
          onclick="event.stopPropagation(); toggleFavorite('${c.idDrink}','${c.strDrink.replace(/'/g,"\\'")}','${c.strDrinkThumb}')">
          ${isFav ? '♥' : '♡'}
        </button>
      </div>
      <div class="card-body">
        <p class="card-category">${c.strAlcoholic || ''}</p>
        <p class="card-title">${c.strDrink}</p>
        <p class="card-glass">${c.strGlass || ''}</p>
      </div>
    </div>
  `;
}

function cocktailCardSimple(c, i) {
  const isFav = !!favorites[c.idDrink];
  return `
    <div class="cocktail-card" style="animation-delay:${i * 0.05}s" onclick="openDetail('${c.idDrink}')">
      <div class="card-img-wrap">
        <img src="${c.strDrinkThumb}/preview" alt="${c.strDrink}" loading="lazy" />
        <div class="card-overlay"></div>
        <button class="card-fav-btn ${isFav ? 'active' : ''}" data-fav-id="${c.idDrink}"
          onclick="event.stopPropagation(); toggleFavorite('${c.idDrink}','${c.strDrink.replace(/'/g,"\\'")}','${c.strDrinkThumb}')">
          ${isFav ? '♥' : '♡'}
        </button>
      </div>
      <div class="card-body">
        <p class="card-title">${c.strDrink}</p>
      </div>
    </div>
  `;
}

function detailHTML(c) {
  const ingredients = [];
  for (let i = 1; i <= 15; i++) {
    const name = c[`strIngredient${i}`];
    const measure = c[`strMeasure${i}`];
    if (name && name.trim()) {
      ingredients.push({ name: name.trim(), measure: measure ? measure.trim() : '' });
    }
  }

  const isFav = !!favorites[c.idDrink];

  return `
    <div class="detail-img">
      <img src="${c.strDrinkThumb}" alt="${c.strDrink}" />
    </div>
    <div class="detail-body">
      <div class="detail-meta">
        ${c.strCategory ? `<span class="detail-tag">${c.strCategory}</span>` : ''}
        ${c.strAlcoholic ? `<span class="detail-tag">${c.strAlcoholic}</span>` : ''}
      </div>
      <h2 class="detail-title">${c.strDrink}</h2>
      ${c.strGlass ? `<p class="detail-glass">Copa: ${c.strGlass}</p>` : ''}

      <p class="detail-section-title">Ingredientes</p>
      <ul class="ingredient-list">
        ${ingredients.map(ing => `
          <li>
            <span class="ingredient-name">${ing.name}</span>
            ${ing.measure ? `<span class="ingredient-measure">${ing.measure}</span>` : ''}
          </li>
        `).join('')}
      </ul>

      ${c.strInstructions ? `
        <p class="detail-section-title">Preparación</p>
        <p class="detail-instructions">${c.strInstructions}</p>
      ` : ''}

      <button class="detail-fav-btn ${isFav ? 'active' : ''}" data-fav-id="${c.idDrink}"
        onclick="toggleFavorite('${c.idDrink}','${c.strDrink.replace(/'/g,"\\'")}','${c.strDrinkThumb}')">
        ${isFav ? '♥' : '♡'} ${isFav ? 'En favoritos' : 'Añadir a favoritos'}
      </button>
    </div>
  `;
}

// ===== INIT =====

document.addEventListener('DOMContentLoaded', () => {
  initNav();
  initSearch();
  initHome();

  // Cerrar modal con Escape
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeModal();
  });
});
