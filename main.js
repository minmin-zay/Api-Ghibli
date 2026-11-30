const API = 'https://ghibliapi.vercel.app';
const grid = document.querySelector('#filmGrid');
const statusBox = document.querySelector('#status');
const searchInput = document.querySelector('#searchInput');
const sortSelect = document.querySelector('#sortSelect');
const loadMoreButton = document.querySelector('#loadMore');
const modal = document.querySelector('#filmModal');
const modalBody = document.querySelector('#modalBody');
const closeModalButton = document.querySelector('#closeModal');

// Portadas oficiales del sitio de Studio Ghibli, por película.
const posters = {
  'spirited away': 'https://www.ghibli.jp/images/chihiro.jpg',
  'my neighbor totoro': 'https://www.ghibli.jp/images/totoro.jpg',
  'my neighbour totoro': 'https://www.ghibli.jp/images/totoro.jpg',
  'princess mononoke': 'https://www.ghibli.jp/images/mononoke.jpg',
  "howl's moving castle": 'https://www.ghibli.jp/images/howl.jpg',
  'ponyo': 'https://www.ghibli.jp/images/ponyo.jpg',
  "kiki's delivery service": 'https://www.ghibli.jp/images/majo.jpg',
  'castle in the sky': 'https://www.ghibli.jp/images/laputa.jpg',
  'nausicaä of the valley of the wind': 'https://www.ghibli.jp/images/nausicaa.jpg',
  'nausicaa of the valley of the wind': 'https://www.ghibli.jp/images/nausicaa.jpg',
  'the wind rises': 'https://www.ghibli.jp/images/kazetachinu.jpg',
  'the tale of the princess kaguya': 'https://www.ghibli.jp/images/kaguyahime.jpg',
  'when marnie was there': 'https://www.ghibli.jp/images/marnie.jpg',
  'arrietty': 'https://www.ghibli.jp/images/karigurashi.jpg',
  'from up on poppy hill': 'https://www.ghibli.jp/images/kokurikozaka.jpg',
  'the boy and the heron': 'https://www.ghibli.jp/images/kimitachi.jpg',
  'grave of the fireflies': 'https://www.ghibli.jp/images/hotaru.jpg',
  'whisper of the heart': 'https://www.ghibli.jp/images/mimi.jpg',
  'porco rosso': 'https://www.ghibli.jp/images/porco.jpg',
  'the cat returns': 'https://www.ghibli.jp/images/neko.jpg',
  'pom poko': 'https://www.ghibli.jp/images/tanuki.jpg',
  'only yesterday': 'https://www.ghibli.jp/images/omoide.jpg',
  'ocean waves': 'https://www.ghibli.jp/images/umi.jpg',
  'my neighbors the yamadas': 'https://www.ghibli.jp/images/yamada.jpg',
  'tales from earthsea': 'https://www.ghibli.jp/images/ged.jpg'
};
// Galerías oficiales: una escena aleatoria para las tarjetas del catálogo.
const scenePrefixes = {
  'spirited away': 'chihiro', 'my neighbor totoro': 'totoro', 'my neighbour totoro': 'totoro',
  'princess mononoke': 'mononoke', "howl's moving castle": 'howl', 'ponyo': 'ponyo',
  "kiki's delivery service": 'majo', 'castle in the sky': 'laputa',
  'nausicaä of the valley of the wind': 'nausicaa', 'nausicaa of the valley of the wind': 'nausicaa',
  'the wind rises': 'kazetachinu', 'the tale of the princess kaguya': 'kaguyahime',
  'when marnie was there': 'marnie', 'arrietty': 'karigurashi',
  'from up on poppy hill': 'kokurikozaka', 'the boy and the heron': 'kimitachi',
  'grave of the fireflies': 'hotaru', 'whisper of the heart': 'mimi', 'porco rosso': 'porco',
  'the cat returns': 'neko', 'pom poko': 'tanuki', 'only yesterday': 'omoide',
  'ocean waves': 'umi', 'my neighbors the yamadas': 'yamada', 'tales from earthsea': 'ged'
};
function posterForFilm(film) {
  const title = String(film.title || '').toLowerCase().trim();
  return posters[title] || 'images/nodisponible-poster.png';
}
function sceneForFilm(film) {
  const title = String(film.title || '').toLowerCase().trim();
  const prefix = scenePrefixes[title];
  if (!prefix) return posterForFilm(film);
  const sceneNumber = Math.floor(Math.random() * 50) + 1;
  return `https://www.ghibli.jp/gallery/${prefix}${String(sceneNumber).padStart(3, '0')}.jpg`;
}
let films = [];
let filtered = [];
let visibleCount = 8;
let isLoading = false;

function setStatus(message, type = '') {
  statusBox.textContent = message;
  statusBox.className = `status ${type}`;
}
function safeText(value, fallback = 'No disponible') { return value && String(value).trim() ? value : fallback; }
function escapeHTML(value = '') {
  return String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}
function filmCard(film, index) {
  const poster = sceneForFilm(film);
  const fallbackPoster = posterForFilm(film);
  return `<article class="film-card" data-film-id="${escapeHTML(film.id)}" tabindex="0" role="button" aria-label="Ver detalles de ${escapeHTML(film.title)}">
    <div class="poster"><img class="poster-cover" src="${escapeHTML(poster)}" alt="Escena de ${escapeHTML(film.title)}" loading="lazy" onerror="if(this.dataset.fallback){this.onerror=null;this.src='images/nodisponible-scene.png'}else{this.dataset.fallback='1';this.src='${escapeHTML(fallbackPoster)}'}"><span class="poster-number">GHIBLI / ${String(index + 1).padStart(2, '0')}</span></div>
    <div class="card-content"><p class="film-title">${escapeHTML(film.title)}</p><div class="film-meta"><span>${escapeHTML(film.release_date || '—')}</span><span>${escapeHTML(film.running_time || '—')} min</span></div><p class="film-director">Dir. ${escapeHTML(film.director || 'Sin información')}</p></div></article>`;
}
function render() {
  const slice = filtered.slice(0, visibleCount);
  grid.innerHTML = slice.map((film, index) => filmCard(film, films.indexOf(film))).join('');
  loadMoreButton.hidden = visibleCount >= filtered.length;
  if (!filtered.length) {
    grid.innerHTML = '<div class="empty-state">No encontramos películas con ese término. Prueba otra búsqueda.</div>';
  }
  if (films.length) setStatus(`${filtered.length} película${filtered.length === 1 ? '' : 's'} en la colección`);
}
function applyFilters() {
  const query = searchInput.value.trim().toLowerCase();
  filtered = films.filter(film => [film.title, film.original_title, film.original_title_romanised, film.director, film.producer].some(value => String(value || '').toLowerCase().includes(query)));
  switch (sortSelect.value) {
    case 'title': filtered.sort((a, b) => a.title.localeCompare(b.title)); break;
    case 'year': filtered.sort((a, b) => Number(b.release_date) - Number(a.release_date)); break;
    case 'score': filtered.sort((a, b) => Number(b.rt_score) - Number(a.rt_score)); break;
  }
  visibleCount = 8;
  render();
}
async function loadFilms() {
  if (isLoading) return;
  isLoading = true;
  setStatus('Conectando con la filmoteca…');
  loadMoreButton.disabled = true;
  try {
    const response = await fetch(`${API}/films?limit=250`);
    if (!response.ok) throw new Error(`La API respondió ${response.status}`);
    const data = await response.json();
    if (!Array.isArray(data)) throw new Error('La respuesta de la API no tiene el formato esperado.');
    films = data;
    applyFilters();
  } catch (error) {
    console.error('Error al cargar películas:', error);
    setStatus('No pudimos conectar con la API. Comprueba tu conexión e inténtalo de nuevo.', 'error');
    grid.innerHTML = `<div class="empty-state"><p>La colección no pudo cargarse.</p><button id="retryButton" class="button load-more">Reintentar</button><p class="is-size-7 mt-3">${escapeHTML(error.message)}</p></div>`;
    document.querySelector('#retryButton')?.addEventListener('click', loadFilms);
  } finally {
    isLoading = false;
    loadMoreButton.disabled = false;
  }
}
async function showFilmDetails(id) {
  const film = films.find(item => item.id === id);
  if (!film) return;
  const index = films.indexOf(film);
  modalBody.innerHTML = `<div class="modal-detail"><div class="modal-poster"><img src="${escapeHTML(posterForFilm(film))}" alt="Póster de ${escapeHTML(film.title)}" loading="lazy" onerror="this.onerror=null;this.src='images/nodisponible-poster.png'"></div><div class="modal-info"><p class="eyebrow">DETALLES DE LA PELÍCULA</p><h3>${escapeHTML(film.title)}</h3><p class="modal-original">${escapeHTML(film.original_title || '')}${film.original_title_romanised ? ` · ${escapeHTML(film.original_title_romanised)}` : ''}</p><p class="modal-description">${escapeHTML(film.description || 'No hay sinopsis disponible para esta película.')}</p><div class="detail-list"><div><span>Director</span><strong>${escapeHTML(safeText(film.director))}</strong></div><div><span>Productor</span><strong>${escapeHTML(safeText(film.producer))}</strong></div><div><span>Estreno</span><strong>${escapeHTML(safeText(film.release_date))}</strong></div><div><span>Duración</span><strong>${escapeHTML(film.running_time ? `${film.running_time} min` : 'No disponible')}</strong></div><div><span>Puntuación</span><strong>${escapeHTML(film.rt_score ? `${film.rt_score}/100` : 'No disponible')}</strong></div></div></div></div>`;
  modal.classList.add('is-active');
  modal.setAttribute('aria-hidden', 'false');
  document.body.classList.add('is-clipped');
  closeModalButton.focus();
}
function closeModal() { modal.classList.remove('is-active'); modal.setAttribute('aria-hidden', 'true'); document.body.classList.remove('is-clipped'); }
searchInput.addEventListener('input', applyFilters);
sortSelect.addEventListener('change', applyFilters);
loadMoreButton.addEventListener('click', () => { visibleCount += 8; render(); });
grid.addEventListener('click', event => { const card = event.target.closest('[data-film-id]'); if (card) showFilmDetails(card.dataset.filmId); });
grid.addEventListener('keydown', event => { if (event.key === 'Enter' || event.key === ' ') { const card = event.target.closest('[data-film-id]'); if (card) { event.preventDefault(); showFilmDetails(card.dataset.filmId); } } });
closeModalButton.addEventListener('click', closeModal);
modal.querySelector('.modal-background').addEventListener('click', closeModal);
document.addEventListener('keydown', event => { if (event.key === 'Escape' && modal.classList.contains('is-active')) closeModal(); });
loadFilms();
