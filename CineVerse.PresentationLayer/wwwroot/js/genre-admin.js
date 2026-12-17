'use strict';

/* =========================================================
   01. SEED DATA – mirrors the Genre entity (+ computed movieCount)
   Movie counts are fictional demonstration data.
   ========================================================= */
const SEED_GENRES = [
    { genreId: 1, genreTitle: 'Action', genreIcon: 'bi bi-lightning-charge', genreStatus: true, movieCount: 128 },
    { genreId: 2, genreTitle: 'Adventure', genreIcon: 'bi bi-compass', genreStatus: true, movieCount: 96 },
    { genreId: 3, genreTitle: 'Animation', genreIcon: 'bi bi-stars', genreStatus: true, movieCount: 64 },
    { genreId: 4, genreTitle: 'Comedy', genreIcon: 'bi bi-emoji-laughing', genreStatus: true, movieCount: 112 },
    { genreId: 5, genreTitle: 'Crime', genreIcon: 'bi bi-fingerprint', genreStatus: true, movieCount: 78 },
    { genreId: 6, genreTitle: 'Documentary', genreIcon: 'bi bi-camera-video', genreStatus: true, movieCount: 42 },
    { genreId: 7, genreTitle: 'Drama', genreIcon: 'bi bi-mask', genreStatus: true, movieCount: 124 }, // bi-masks-theater does not exist in Bootstrap Icons 1.11 → bi-mask
    { genreId: 8, genreTitle: 'Fantasy', genreIcon: 'bi bi-magic', genreStatus: true, movieCount: 56 },
    { genreId: 9, genreTitle: 'Horror', genreIcon: 'bi bi-moon-stars', genreStatus: true, movieCount: 83 },
    { genreId: 10, genreTitle: 'Mystery', genreIcon: 'bi bi-search', genreStatus: true, movieCount: 49 },
    { genreId: 11, genreTitle: 'Romance', genreIcon: 'bi bi-heart', genreStatus: true, movieCount: 67 },
    { genreId: 12, genreTitle: 'Science Fiction', genreIcon: 'bi bi-rocket-takeoff', genreStatus: true, movieCount: 94 },
    { genreId: 13, genreTitle: 'Thriller', genreIcon: 'bi bi-eye', genreStatus: true, movieCount: 105 },
    { genreId: 14, genreTitle: 'History', genreIcon: 'bi bi-hourglass-split', genreStatus: true, movieCount: 36 },
    { genreId: 15, genreTitle: 'Music', genreIcon: 'bi bi-music-note-beamed', genreStatus: true, movieCount: 28 },
    { genreId: 16, genreTitle: 'Western', genreIcon: 'bi bi-sun', genreStatus: false, movieCount: 19 },
    { genreId: 17, genreTitle: 'War', genreIcon: 'bi bi-shield', genreStatus: false, movieCount: 24 },
    { genreId: 18, genreTitle: 'Family', genreIcon: 'bi bi-people', genreStatus: false, movieCount: 45 }
];

/** Icons offered in the picker (all verified against Bootstrap Icons 1.11.3). */
const GENRE_ICON_OPTIONS = [
    ['lightning-charge', 'action energy'], ['compass', 'adventure explore'], ['stars', 'animation magic'], ['emoji-laughing', 'comedy funny'],
    ['fingerprint', 'crime detective'], ['camera-video', 'documentary'], ['mask', 'drama theater'], ['magic', 'fantasy wizard'],
    ['moon-stars', 'horror night'], ['search', 'mystery'], ['heart', 'romance love'], ['rocket-takeoff', 'science fiction space'],
    ['eye', 'thriller suspense'], ['hourglass-split', 'history time'], ['music-note-beamed', 'music musical'], ['sun', 'western desert'],
    ['shield', 'war military'], ['people', 'family'], ['film', 'movie cinema'], ['camera-reels', 'cinema classic'], ['tv', 'series television'],
    ['controller', 'gaming video game'], ['incognito', 'spy noir'], ['balloon-heart', 'kids celebration'], ['bug', 'monster creature'],
    ['globe-americas', 'world international'], ['tree', 'nature'], ['trophy', 'sports award'], ['flower1', 'romance spring'],
    ['airplane', 'travel action'], ['car-front', 'racing road'], ['gem', 'heist luxury'], ['fire', 'disaster intense'], ['snow2', 'winter holiday'],
    ['water', 'ocean sea'], ['robot', 'sci-fi ai'], ['palette', 'art'], ['book', 'literary biography'], ['feather', 'period classic'],
    ['crosshair', 'shooter action'], ['bicycle', 'sports'], ['cup-hot', 'cozy slice of life'], ['binoculars', 'investigation'], ['question-diamond', 'puzzle mystery']
].map(([name, keywords]) => ({ className: `bi bi-${name}`, name, keywords }));

/* =========================================================
   02. CONFIGURATION & STATE
   ========================================================= */
const STORAGE_KEYS = {
    genres: 'cineverse_admin_genres',
    sidebar: 'cineverse_admin_sidebar',
    pageSize: 'cineverse_admin_genres_page_size'
};
const PAGE_SIZES = [5, 10, 15, 25];
const TITLE_MAX_LENGTH = 80;

const genreState = {
    genres: [],
    search: '',
    status: 'all',
    sortKey: 'genreId',
    sortDir: 'asc',
    page: 1,
    pageSize: 10,
    selected: new Set(),
    flashId: null
};

/* =========================================================
   03. UTILITIES
   ========================================================= */
const $ = (sel, ctx = document) => ctx.querySelector(sel);
const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));
const escapeHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const normalizeTitle = (s) => String(s || '').trim().replace(/\s+/g, ' ');
const plural = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`;
const readStorage = (key) => { try { return localStorage.getItem(key); } catch (e) { return null; } };
const writeStorage = (key, value) => { try { localStorage.setItem(key, value); return true; } catch (e) { return false; } };

/** "bi-heart", "heart" or "bi bi-heart" → "bi bi-heart" */
function normalizeIconClass(value) {
    const raw = String(value || '').trim().toLowerCase().replace(/\s+/g, ' ');
    if (!raw) return '';
    const name = raw.replace(/^bi\s+/, '').replace(/^bi-/, '');
    return /^[a-z0-9-]+$/.test(name) ? `bi bi-${name}` : raw;
}

/** Checks the icon exists by reading the ::before glyph the icon font CSS assigns. */
function iconExists(className) {
    if (!/^bi bi-[a-z0-9-]+$/.test(className)) return false;
    if (!iconExists.fontReady) return true; // icon CSS unavailable (offline) – don't block saving
    const probe = document.createElement('i');
    probe.className = className;
    probe.style.position = 'absolute'; probe.style.visibility = 'hidden';
    document.body.appendChild(probe);
    const content = getComputedStyle(probe, '::before').content;
    probe.remove();
    return Boolean(content) && content !== 'none' && content !== 'normal' && content !== '""';
}
iconExists.fontReady = false;
function detectIconFont() {
    const probe = document.createElement('i');
    probe.className = 'bi bi-heart';
    probe.style.position = 'absolute'; probe.style.visibility = 'hidden';
    document.body.appendChild(probe);
    const c = getComputedStyle(probe, '::before').content;
    probe.remove();
    iconExists.fontReady = Boolean(c) && c !== 'none' && c !== 'normal' && c !== '""';
}

/* =========================================================
   04. TOASTS (AdminToastPartial)
   ========================================================= */
const TOAST_VARIANTS = {
    success: { icon: 'bi-check-circle-fill', title: 'Success' },
    error: { icon: 'bi-x-circle-fill', title: 'Error' },
    warning: { icon: 'bi-exclamation-triangle-fill', title: 'Warning' },
    info: { icon: 'bi-info-circle-fill', title: 'Information' }
};

function showToast(message, type = 'success', title) {
    const variant = TOAST_VARIANTS[type] || TOAST_VARIANTS.info;
    const el = $('#toastTemplate').content.firstElementChild.cloneNode(true);
    const delay = type === 'error' || type === 'warning' ? 5200 : 3800;
    el.classList.add(`ad-toast--${type}`);
    if (type === 'error') { el.setAttribute('role', 'alert'); el.setAttribute('aria-live', 'assertive'); }
    $('.ad-toast__icon i', el).className = `bi ${variant.icon}`;
    $('.ad-toast__body strong', el).textContent = title || variant.title;
    $('.ad-toast__body span', el).textContent = message;
    $('.ad-toast__progress', el).style.animationDuration = `${delay}ms`;
    const region = $('#toastRegion');
    region.appendChild(el);
    while (region.children.length > 4) region.firstElementChild.remove();
    el.addEventListener('hidden.bs.toast', () => el.remove());
    bootstrap.Toast.getOrCreateInstance(el, { delay }).show();
}

/* =========================================================
   05. DATA ACCESS (replace with controller actions later)
   ========================================================= */
function isValidGenreRecord(g) {
    return g && Number.isInteger(g.genreId) && g.genreId > 0 && typeof g.genreTitle === 'string' && g.genreTitle.trim()
        && typeof g.genreIcon === 'string' && typeof g.genreStatus === 'boolean' && Number.isInteger(g.movieCount) && g.movieCount >= 0;
}

/** Loads genres from localStorage; seeds sample data only when nothing is stored. */
function loadGenres() {
    const raw = readStorage(STORAGE_KEYS.genres);
    if (raw === null) {
        genreState.genres = SEED_GENRES.map((g) => ({ ...g }));
        saveGenres();
        return { seeded: true };
    }
    try {
        const parsed = JSON.parse(raw);
        if (!Array.isArray(parsed)) throw new Error('Not an array');
        const valid = parsed.filter(isValidGenreRecord);
        const unique = [...new Map(valid.map((g) => [g.genreId, g])).values()];
        genreState.genres = unique.map((g) => ({ ...g, genreTitle: normalizeTitle(g.genreTitle), genreIcon: normalizeIconClass(g.genreIcon) }));
        if (unique.length !== parsed.length) { saveGenres(); return { repaired: parsed.length - unique.length }; }
        return {};
    } catch (err) {
        genreState.genres = SEED_GENRES.map((g) => ({ ...g }));
        saveGenres();
        return { corrupted: true };
    }
}

function saveGenres() {
    const ok = writeStorage(STORAGE_KEYS.genres, JSON.stringify(genreState.genres));
    if (!ok) showToast('Changes could not be saved to browser storage. They will be lost on reload.', 'warning', 'Storage unavailable');
    return ok;
}

const getGenreById = (id) => genreState.genres.find((g) => g.genreId === Number(id)) || null;
const getNextGenreId = () => genreState.genres.reduce((max, g) => Math.max(max, g.genreId), 0) + 1;
const isDuplicateTitle = (title, exceptId = null) =>
    genreState.genres.some((g) => g.genreId !== exceptId && g.genreTitle.toLocaleLowerCase('en') === normalizeTitle(title).toLocaleLowerCase('en'));

/* CRUD operations – each maps to a future MVC action */
function createGenre({ GenreTitle, GenreIcon, GenreStatus }) {           // POST /Admin/Genre/CreateGenre
    const genre = { genreId: getNextGenreId(), genreTitle: normalizeTitle(GenreTitle), genreIcon: normalizeIconClass(GenreIcon), genreStatus: Boolean(GenreStatus), movieCount: 0 };
    genreState.genres.push(genre);
    saveGenres();
    return genre;
}

function updateGenre({ GenreId, GenreTitle, GenreIcon, GenreStatus }) {  // POST /Admin/Genre/UpdateGenre
    const genre = getGenreById(GenreId);
    if (!genre) return null;
    Object.assign(genre, { genreTitle: normalizeTitle(GenreTitle), genreIcon: normalizeIconClass(GenreIcon), genreStatus: Boolean(GenreStatus) });
    saveGenres();
    return genre;
}

/** Business rule: genres with associated movies cannot be deleted. */
function deleteGenre(id) {                                               // POST /Admin/Genre/DeleteGenre
    const genre = getGenreById(id);
    if (!genre) return { ok: false, reason: 'not-found' };
    if (genre.movieCount > 0) return { ok: false, reason: 'has-movies', genre };
    genreState.genres = genreState.genres.filter((g) => g.genreId !== genre.genreId);
    genreState.selected.delete(genre.genreId);
    saveGenres();
    return { ok: true, genre };
}

function changeGenreStatus(id, status) {                                 // POST /Admin/Genre/ActivateGenre | DeactivateGenre
    const genre = getGenreById(id);
    if (!genre || genre.genreStatus === status) return null;
    genre.genreStatus = status;
    saveGenres();
    return genre;
}

/* =========================================================
   06. FILTERING, SORTING & STATISTICS
   ========================================================= */
function applyGenreFilters(genres = genreState.genres) {
    const q = genreState.search.trim().toLowerCase().replace(/^#/, '');
    return genres.filter((g) => {
        if (genreState.status === 'active' && !g.genreStatus) return false;
        if (genreState.status === 'inactive' && g.genreStatus) return false;
        if (!q) return true;
        return g.genreTitle.toLowerCase().includes(q) || String(g.genreId) === q || g.genreIcon.toLowerCase().includes(q);
    });
}

function sortGenres(genres) {
    const { sortKey, sortDir } = genreState;
    const dir = sortDir === 'asc' ? 1 : -1;
    return genres.slice().sort((a, b) => {
        let r;
        if (sortKey === 'genreTitle') r = a.genreTitle.localeCompare(b.genreTitle, 'en', { sensitivity: 'base' });
        else if (sortKey === 'genreStatus') r = Number(b.genreStatus) - Number(a.genreStatus);
        else r = a[sortKey] - b[sortKey];
        return r * dir || a.genreId - b.genreId;
    });
}

function getVisibleGenres() {
    return sortGenres(applyGenreFilters());
}

function updateGenreStatistics() {
    const total = genreState.genres.length;
    const active = genreState.genres.filter((g) => g.genreStatus).length;
    const inactive = total - active;
    const popular = genreState.genres.filter((g) => g.genreStatus).sort((a, b) => b.movieCount - a.movieCount || a.genreId - b.genreId)[0];
    const values = {
        total: String(total),
        active: String(active),
        activeShare: total ? `${Math.round((active / total) * 100)}% of all` : '',
        inactive: String(inactive),
        popular: popular ? popular.genreTitle : '–',
        popularCount: popular ? plural(popular.movieCount, 'movie').replace('movie', 'Movie') : 'No active genres'
    };
    Object.entries(values).forEach(([key, value]) => {
        const el = $(`[data-stat="${key}"]`);
        if (el.textContent !== value) {
            el.textContent = value;
            const card = el.closest('.stat-card');
            card.classList.remove('is-updated'); void card.offsetWidth; card.classList.add('is-updated');
        }
    });
    const maxCount = Math.max(1, ...genreState.genres.map((g) => g.movieCount));
    $('[data-stat-meter="total"]').style.width = total ? '100%' : '0';
    $('[data-stat-meter="active"]').style.width = total ? `${(active / total) * 100}%` : '0';
    $('[data-stat-meter="inactive"]').style.width = total ? `${(inactive / total) * 100}%` : '0';
    $('[data-stat-meter="popular"]').style.width = popular ? `${(popular.movieCount / maxCount) * 100}%` : '0';
    $('[data-stat="popular"]').closest('.stat-card__value').title = popular ? `${popular.genreTitle} · ${popular.movieCount} movies` : '';
}

/* =========================================================
   07. TABLE RENDERING
   ========================================================= */
function hideTooltips() {
    $$('.tooltip').forEach((t) => t.remove());
}

function createGenreRow(genre, maxCount) {
    const row = $('#genreRowTemplate').content.firstElementChild.cloneNode(true);
    const set = (field, fn) => fn($(`[data-field="${field}"]`, row));
    row.dataset.genreId = genre.genreId;
    row.classList.toggle('is-inactive', !genre.genreStatus);
    row.classList.toggle('is-selected', genreState.selected.has(genre.genreId));
    if (genreState.flashId === genre.genreId) row.classList.add('is-flash');

    const check = $('[data-row-select]', row);
    check.checked = genreState.selected.has(genre.genreId);
    check.setAttribute('aria-label', `Select ${genre.genreTitle}`);

    set('genreId', (el) => (el.textContent = `#${genre.genreId}`));
    set('icon', (el) => (el.className = genre.genreIcon));
    set('genreTitle', (el) => (el.textContent = genre.genreTitle));
    set('visibility', (el) => (el.textContent = genre.genreStatus ? 'Visible on website' : 'Hidden from website'));
    set('genreIcon', (el) => (el.textContent = genre.genreIcon));
    set('movieCount', (el) => (el.textContent = genre.movieCount));
    set('countBar', (el) => (el.style.width = `${(genre.movieCount / maxCount) * 100}%`));
    set('status', (el) => {
        el.textContent = genre.genreStatus ? 'Active' : 'Inactive';
        el.classList.add(genre.genreStatus ? 'status-badge--active' : 'status-badge--inactive');
    });

    const toggle = $('[data-row-action="toggle"]', row);
    const toggleLabel = genre.genreStatus ? `Deactivate ${genre.genreTitle}` : `Activate ${genre.genreTitle}`;
    toggle.dataset.bsTitle = genre.genreStatus ? 'Deactivate' : 'Activate';
    toggle.setAttribute('aria-label', toggleLabel);
    toggle.classList.toggle('is-inactive-action', !genre.genreStatus);
    $('i', toggle).className = `bi ${genre.genreStatus ? 'bi-pause-circle' : 'bi-play-circle'}`;
    $('[data-row-action="edit"]', row).setAttribute('aria-label', `Edit ${genre.genreTitle}`);
    const del = $('[data-row-action="delete"]', row);
    del.setAttribute('aria-label', `Delete ${genre.genreTitle}`);
    del.dataset.bsTitle = genre.movieCount > 0 ? `Delete (blocked: ${genre.movieCount} movies)` : 'Delete permanently';
    return row;
}

function renderGenreTable() {
    hideTooltips();
    const visible = getVisibleGenres();
    const total = visible.length;
    const pages = Math.max(1, Math.ceil(total / genreState.pageSize));
    genreState.page = Math.min(Math.max(1, genreState.page), pages);
    const start = (genreState.page - 1) * genreState.pageSize;
    const pageItems = visible.slice(start, start + genreState.pageSize);
    const maxCount = Math.max(1, ...genreState.genres.map((g) => g.movieCount));

    $('#genreTableBody').replaceChildren(...pageItems.map((g) => createGenreRow(g, maxCount)));
    genreState.flashId = null;

    // Empty states
    const empty = total === 0;
    const noData = genreState.genres.length === 0;
    $('#genreTable').hidden = empty;
    $('#emptyState').hidden = !empty;
    if (empty) {
        $('#emptyStateIcon').className = `bi ${noData ? 'bi-collection' : 'bi-search'}`;
        $('#emptyStateTitle').textContent = noData ? 'No Genres Yet' : 'No Genres Found';
        $('#emptyStateText').textContent = noData
            ? 'Your catalog has no genres. Create the first one to start organizing movies and TV series.'
            : 'No genres match your current search or filters. Try a different keyword or clear the filters.';
        $('#emptyClearBtn').hidden = noData;
        $('#emptyAddBtn').hidden = !noData;
    }

    $('#tableInfo').innerHTML = total
        ? `Showing <strong>${start + 1}</strong> to <strong>${start + pageItems.length}</strong> of <strong>${total}</strong> ${total === 1 ? 'genre' : 'genres'}${total !== genreState.genres.length ? ` <span class="text-secondary">(filtered from ${genreState.genres.length})</span>` : ''}`
        : `Showing 0 to 0 of 0 genres${genreState.genres.length ? ` <span class="text-secondary">(filtered from ${genreState.genres.length})</span>` : ''}`;

    renderPagination(total);
    renderSortIndicators();
    updateSelectionUi(pageItems);
    updateGenreStatistics();
}

function renderSortIndicators() {
    $$('.th-sort').forEach((btn) => {
        const th = btn.closest('th');
        const active = btn.dataset.sort === genreState.sortKey;
        th.setAttribute('aria-sort', active ? (genreState.sortDir === 'asc' ? 'ascending' : 'descending') : 'none');
        $('i', btn).className = `bi ${active ? (genreState.sortDir === 'asc' ? 'bi-sort-up' : 'bi-sort-down') : 'bi-chevron-expand'}`;
    });
}

function renderPagination(total) {
    const pages = Math.max(1, Math.ceil(total / genreState.pageSize));
    const current = genreState.page;
    const btn = (page, content, { disabled = false, currentPage = false, label = `Page ${page}` } = {}) =>
        `<li><button class="page-btn" type="button" data-page="${page}" ${disabled ? 'disabled' : ''} ${currentPage ? 'aria-current="page"' : ''} aria-label="${label}">${content}</button></li>`;
    const windowPages = (() => {
        if (pages <= 7) return Array.from({ length: pages }, (_, i) => i + 1);
        const set = new Set([1, pages, current - 1, current, current + 1]);
        if (current <= 3) [2, 3, 4].forEach((p) => set.add(p));
        if (current >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((p) => set.add(p));
        const list = [...set].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
        return list.flatMap((p, i) => (i && p - list[i - 1] > 1 ? ['…', p] : [p]));
    })();
    $('#paginationList').innerHTML = total === 0 ? '' : [
        btn(current - 1, '<i class="bi bi-chevron-left"></i><span class="label">Previous</span>', { disabled: current === 1, label: 'Previous page' }),
        ...windowPages.map((p) => (p === '…' ? '<li class="page-ellipsis" aria-hidden="true">…</li>' : btn(p, p, { currentPage: p === current }))),
        btn(current + 1, '<span class="label">Next</span><i class="bi bi-chevron-right"></i>', { disabled: current === pages, label: 'Next page' })
    ].join('');
}

/* Selection & bulk */
function updateSelectionUi(pageItems = null) {
    // prune ids that no longer exist
    genreState.selected.forEach((id) => { if (!getGenreById(id)) genreState.selected.delete(id); });
    const count = genreState.selected.size;
    $('#selectedCount').textContent = count;
    $('#selectionChip').hidden = count === 0;
    $('#bulkActionsBtn').disabled = count === 0;
    $('#bulkHeader').textContent = `${plural(count, 'genre')} selected`;

    const ids = (pageItems || $$('#genreTableBody tr').map((tr) => getGenreById(tr.dataset.genreId))).filter(Boolean).map((g) => g.genreId);
    const selectedOnPage = ids.filter((id) => genreState.selected.has(id)).length;
    const all = $('#selectAll');
    all.checked = ids.length > 0 && selectedOnPage === ids.length;
    all.indeterminate = selectedOnPage > 0 && selectedOnPage < ids.length;
    all.disabled = ids.length === 0;
}

/* =========================================================
   08. FORMS – validation, icon picker, live preview
   ========================================================= */
function readGenreForm(form) {
    return {
        GenreId: form.elements.GenreId ? Number(form.elements.GenreId.value) : null,
        GenreTitle: form.elements.GenreTitle.value,
        GenreIcon: form.elements.GenreIcon.value,
        GenreStatus: form.elements.GenreStatus.checked
    };
}

function setFieldError(form, field, message) {
    const input = form.elements[field];
    const error = $(`[data-error-for="${field}"]`, form);
    input.classList.toggle('is-invalid', Boolean(message));
    input.setAttribute('aria-invalid', String(Boolean(message)));
    error.classList.toggle('is-visible', Boolean(message));
    $('span', error).textContent = message || '';
}

/** Shared FluentValidation-style rules for Create and Update. Returns true when valid. */
function validateGenreForm(form, { focus = true } = {}) {
    const data = readGenreForm(form);
    const title = normalizeTitle(data.GenreTitle);
    const icon = normalizeIconClass(data.GenreIcon);
    const errors = {};

    if (!title) errors.GenreTitle = 'Genre title is required.';
    else if (title.length < 2) errors.GenreTitle = 'Genre title must be at least 2 characters.';
    else if (title.length > TITLE_MAX_LENGTH) errors.GenreTitle = `Genre title cannot exceed ${TITLE_MAX_LENGTH} characters.`;
    else if (isDuplicateTitle(title, data.GenreId)) errors.GenreTitle = 'A genre with this name already exists.';

    if (!icon) errors.GenreIcon = 'Genre icon is required.';
    else if (!/^bi bi-[a-z0-9-]+$/.test(icon)) errors.GenreIcon = 'Use a Bootstrap Icons class, e.g. "bi bi-rocket-takeoff".';
    else if (!iconExists(icon)) errors.GenreIcon = `"${icon}" was not found in Bootstrap Icons.`;

    setFieldError(form, 'GenreTitle', errors.GenreTitle);
    setFieldError(form, 'GenreIcon', errors.GenreIcon);
    form.elements.GenreTitle.classList.toggle('is-valid', !errors.GenreTitle && Boolean(title));
    form.elements.GenreIcon.classList.toggle('is-valid', !errors.GenreIcon && Boolean(icon));

    const firstInvalid = ['GenreTitle', 'GenreIcon'].find((f) => errors[f]);
    if (firstInvalid && focus) form.elements[firstInvalid].focus();
    return { valid: !firstInvalid, errors, data: { ...data, GenreTitle: title, GenreIcon: icon } };
}

function renderIconPicker(form, filter = '') {
    const grid = $('[data-icon-grid]', form);
    const current = normalizeIconClass(form.elements.GenreIcon.value);
    const q = filter.trim().toLowerCase();
    const options = GENRE_ICON_OPTIONS.filter((o) => !q || o.name.includes(q) || o.keywords.includes(q));
    $('[data-icon-count]', form).textContent = GENRE_ICON_OPTIONS.length;
    if (!options.length) {
        grid.innerHTML = `<p class="icon-picker__empty">No icons match “${escapeHtml(filter)}”. You can still type any Bootstrap Icons class above.</p>`;
        return;
    }
    grid.replaceChildren(...options.map((o) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = `icon-option${o.className === current ? ' is-selected' : ''}`;
        b.dataset.icon = o.className;
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', String(o.className === current));
        b.setAttribute('aria-label', o.name.replace(/-/g, ' '));
        b.title = o.className;
        b.innerHTML = `<i class="${o.className}" aria-hidden="true"></i>`;
        return b;
    }));
}

function syncIconPickerSelection(form) {
    const current = normalizeIconClass(form.elements.GenreIcon.value);
    $$('.icon-option', form).forEach((b) => {
        const on = b.dataset.icon === current;
        b.classList.toggle('is-selected', on);
        b.setAttribute('aria-checked', String(on));
    });
    $('[data-icon-selected-name]', form).textContent = current && iconExists(current) ? current : 'No icon selected';
}

function updateGenrePreview(form) {
    const data = readGenreForm(form);
    const title = normalizeTitle(data.GenreTitle) || 'Genre title';
    const icon = normalizeIconClass(data.GenreIcon);
    const iconClass = icon && iconExists(icon) ? icon : 'bi bi-question-lg';
    const existing = data.GenreId ? getGenreById(data.GenreId) : null;
    const count = existing ? existing.movieCount : 0;
    $$('[data-preview-icon], [data-icon-preview]', form).forEach((el) => (el.className = iconClass));
    $$('[data-preview-title]', form).forEach((el) => (el.textContent = title));
    $('[data-preview-pill]', form).classList.toggle('is-inactive', !data.GenreStatus);
    $('[data-preview-meta]', form).textContent = `${plural(count, 'movie')} · ${data.GenreStatus ? 'Active' : 'Inactive'}`;
    $('[data-status-label]', form).textContent = data.GenreStatus ? 'Active' : 'Inactive';
    $('[data-char-count]', form).textContent = `${data.GenreTitle.length} / ${TITLE_MAX_LENGTH}`;
    syncIconPickerSelection(form);
}

function resetGenreForm(form, genre = null) {
    form.reset();
    form.elements.GenreTitle.value = genre ? genre.genreTitle : '';
    form.elements.GenreIcon.value = genre ? genre.genreIcon : '';
    form.elements.GenreStatus.checked = genre ? genre.genreStatus : true;
    if (form.elements.GenreId) form.elements.GenreId.value = genre ? genre.genreId : '';
    ['GenreTitle', 'GenreIcon'].forEach((f) => { setFieldError(form, f, ''); form.elements[f].classList.remove('is-valid'); });
    $('[data-icon-search]', form).value = '';
    renderIconPicker(form);
    updateGenrePreview(form);
}

function initGenreForm(form, onSubmit) {
    const touched = new Set();
    form.addEventListener('input', (e) => {
        if (e.target.matches('[data-icon-search]')) { renderIconPicker(form, e.target.value); return; }
        updateGenrePreview(form);
        if (['GenreTitle', 'GenreIcon'].includes(e.target.name)) touched.add(e.target.name);
        if (touched.size) {
            const { errors } = validateGenreForm(form, { focus: false });
            // only show errors for fields the user has interacted with
            ['GenreTitle', 'GenreIcon'].forEach((f) => { if (!touched.has(f)) setFieldError(form, f, ''); else if (!errors[f]) setFieldError(form, f, ''); });
        }
    });
    form.addEventListener('change', (e) => { if (e.target.name === 'GenreStatus') updateGenrePreview(form); });
    form.elements.GenreIcon.addEventListener('blur', () => {
        const normalized = normalizeIconClass(form.elements.GenreIcon.value);
        if (normalized && normalized !== form.elements.GenreIcon.value) { form.elements.GenreIcon.value = normalized; updateGenrePreview(form); }
    });
    $('[data-icon-grid]', form).addEventListener('click', (e) => {
        const option = e.target.closest('.icon-option');
        if (!option) return;
        form.elements.GenreIcon.value = option.dataset.icon;
        touched.add('GenreIcon');
        setFieldError(form, 'GenreIcon', '');
        form.elements.GenreIcon.classList.add('is-valid');
        updateGenrePreview(form);
    });
    $('[data-icon-grid]', form).addEventListener('keydown', (e) => {
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)) return;
        const options = $$('.icon-option', form);
        const i = options.indexOf(document.activeElement);
        if (i < 0) return;
        e.preventDefault();
        const cols = Math.max(1, Math.round($('[data-icon-grid]', form).clientWidth / (options[0].offsetWidth + 6)));
        const delta = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -cols, ArrowDown: cols }[e.key];
        options[Math.min(options.length - 1, Math.max(0, i + delta))].focus();
    });
    form.addEventListener('submit', (e) => {
        e.preventDefault();
        touched.add('GenreTitle'); touched.add('GenreIcon');
        const result = validateGenreForm(form);
        if (!result.valid) {
            if (result.errors.GenreTitle === 'A genre with this name already exists.') showToast('A genre with this name already exists.', 'error', 'Duplicate genre');
            return;
        }
        onSubmit(result.data);
    });
    form.closest('.modal').addEventListener('hidden.bs.modal', () => touched.clear());
}

/* =========================================================
   09. MODAL FLOWS
   ========================================================= */
let createModal, updateModal, deleteModal, bulkStatusModal;
const deleteContext = { ids: [] };

function openEditModal(id) {
    const genre = getGenreById(id);
    if (!genre) return;
    const form = $('#updateGenreForm');
    resetGenreForm(form, genre);
    $('#updateGenreName').textContent = genre.genreTitle;
    $('#updateGenreIdLabel').textContent = `#${genre.genreId}`;
    updateModal.show();
}

/** Opens the delete confirmation for one or more genres, applying the association rule. */
function openDeleteModal(ids) {
    const genres = ids.map(getGenreById).filter(Boolean);
    if (!genres.length) return;
    deleteContext.ids = genres.map((g) => g.genreId);
    const deletable = genres.filter((g) => g.movieCount === 0);
    const blocked = genres.filter((g) => g.movieCount > 0);
    const single = genres.length === 1;
    $('#deleteGenreIdInput').value = single ? genres[0].genreId : '';

    $('#deleteEntity').hidden = !single;
    $('#deleteBulkList').hidden = single;
    if (single) {
        const g = genres[0];
        $('#deleteEntityIcon').className = g.genreIcon;
        $('#deleteEntityTitle').textContent = g.genreTitle;
        $('#deleteEntityId').textContent = `#${g.genreId} · ${g.genreStatus ? 'Active' : 'Inactive'}`;
        $('#deleteEntityCount').textContent = g.movieCount;
    } else {
        $('#deleteBulkList').innerHTML = genres.map((g) => `<li><i class="${escapeHtml(g.genreIcon)}"></i><span>${escapeHtml(g.genreTitle)}</span>
      <span class="${g.movieCount ? 'blocked' : 'ok'}">${g.movieCount ? `${plural(g.movieCount, 'movie')} · blocked` : 'Can be deleted'}</span></li>`).join('');
    }

    const allBlocked = deletable.length === 0;
    $('#deleteIcon').className = `confirm-icon ${allBlocked ? 'confirm-icon--warning' : 'confirm-icon--danger'}`;
    $('#deleteIcon i').className = `bi ${allBlocked ? 'bi-link-45deg' : 'bi-exclamation-triangle-fill'}`;
    $('#deleteGenreTitle').textContent = single
        ? (allBlocked ? `“${genres[0].genreTitle}” can't be deleted` : `Delete “${genres[0].genreTitle}”?`)
        : (allBlocked ? 'Selected genres can\'t be deleted' : `Delete ${plural(deletable.length, 'genre')}?`);
    $('#deleteMessage').textContent = single
        ? (allBlocked ? 'Deleting this genre would break existing movie associations.' : 'This action permanently removes the genre from the catalog.')
        : `${plural(genres.length, 'genre')} selected · ${deletable.length} can be deleted, ${blocked.length} ${blocked.length === 1 ? 'is' : 'are'} linked to movies.`;

    $('#deleteBlockedAlert').hidden = blocked.length === 0;
    $('#deleteBlockedText').textContent = single || allBlocked
        ? `${single ? 'This genre is' : 'These genres are'} associated with existing movies. Remove these associations before deleting the genre.`
        : `${plural(blocked.length, 'genre')} associated with existing movies will be skipped. Remove these associations before deleting them.`;
    $('#deleteAllowedAlert').hidden = !single || allBlocked;

    const confirmBtn = $('#deleteConfirmBtn');
    confirmBtn.hidden = allBlocked;
    $('span', confirmBtn).textContent = single ? 'Delete Permanently' : `Delete ${plural(deletable.length, 'Genre')}`;
    const activeBlocked = blocked.filter((g) => g.genreStatus);
    const deactivate = $('#deleteDeactivateBtn');
    deactivate.hidden = activeBlocked.length === 0;
    $('span', deactivate).textContent = single || activeBlocked.length === 1 ? 'Deactivate Genre' : `Deactivate ${activeBlocked.length} Genres`;
    deleteModal.show();
}

function confirmDelete() {
    const results = deleteContext.ids.map(deleteGenre);
    const deleted = results.filter((r) => r.ok);
    const blocked = results.filter((r) => r.reason === 'has-movies');
    deleteModal.hide();
    renderGenreTable();
    if (deleted.length === 1 && !blocked.length) showToast(`${deleted[0].genre.genreTitle} genre was deleted permanently.`, 'success', 'Genre deleted');
    else if (deleted.length) showToast(`${plural(deleted.length, 'genre')} deleted.${blocked.length ? ` ${blocked.length} skipped because ${blocked.length === 1 ? 'it contains' : 'they contain'} associated movies.` : ''}`, blocked.length ? 'warning' : 'success', 'Bulk delete complete');
    if (!deleted.length && blocked.length) showToast('This genre cannot be deleted because it contains associated movies.', 'error', 'Delete blocked');
}

function deactivateFromDelete() {
    const changed = deleteContext.ids.map(getGenreById).filter((g) => g && g.movieCount > 0 && g.genreStatus)
        .map((g) => changeGenreStatus(g.genreId, false)).filter(Boolean);
    deleteModal.hide();
    renderGenreTable();
    if (changed.length === 1) showToast(`${changed[0].genreTitle} genre has been deactivated.`, 'warning', 'Genre status changed');
    else if (changed.length) showToast(`${plural(changed.length, 'genre')} deactivated. They are now hidden from the website.`, 'warning', 'Genre status changed');
}

function toggleGenreStatus(id) {
    const genre = getGenreById(id);
    if (!genre) return;
    const updated = changeGenreStatus(genre.genreId, !genre.genreStatus);
    genreState.flashId = genre.genreId;
    renderGenreTable();
    if (updated) showToast(updated.genreStatus ? `${updated.genreTitle} genre is now active.` : `${updated.genreTitle} genre has been deactivated.`, updated.genreStatus ? 'success' : 'warning', 'Genre status changed');
}

function runBulkStatus(status) {
    const ids = [...genreState.selected];
    const changed = ids.map((id) => changeGenreStatus(id, status)).filter(Boolean);
    renderGenreTable();
    if (!changed.length) showToast(`All selected genres are already ${status ? 'active' : 'inactive'}.`, 'info', 'No changes');
    else showToast(`${plural(changed.length, 'genre')} ${status ? 'activated' : 'deactivated'}.`, status ? 'success' : 'warning', 'Genre status changed');
}

/* =========================================================
   10. CSV EXPORT
   ========================================================= */
function toCsvValue(value) {
    const s = String(value ?? '');
    const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; // guard against spreadsheet formula injection
    return /[",\r\n]/.test(safe) || safe !== s ? `"${safe.replace(/"/g, '""')}"` : safe;
}

function exportGenresToCsv() {
    const rows = getVisibleGenres();
    if (!rows.length) { showToast('There are no genres to export with the current filters.', 'warning', 'Nothing to export'); return; }
    const header = ['GenreId', 'GenreTitle', 'GenreIcon', 'GenreStatus', 'MovieCount'];
    const lines = [header.join(','), ...rows.map((g) => [g.genreId, g.genreTitle, g.genreIcon, g.genreStatus ? 'true' : 'false', g.movieCount].map(toCsvValue).join(','))];
    const blob = new Blob(['\uFEFF' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'cineverse-genres.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`${plural(rows.length, 'genre')} exported to cineverse-genres.csv.`, 'success', 'Genres exported successfully');
}

/* =========================================================
   11. ADMIN SHELL – sidebar, search, navbar
   ========================================================= */
const isDesktop = () => window.matchMedia('(min-width: 992px)').matches;
let sidebarTooltips = [];

function setSidebarCollapsed(collapsed, persist = true) {
    document.body.classList.toggle('sidebar-collapsed', collapsed);
    const btn = $('#sidebarCollapseBtn');
    btn.setAttribute('aria-expanded', String(!collapsed));
    btn.setAttribute('aria-label', collapsed ? 'Expand sidebar' : 'Collapse sidebar');
    if (persist) writeStorage(STORAGE_KEYS.sidebar, collapsed ? 'collapsed' : 'expanded');
    // Tooltips only in icon-only mode
    sidebarTooltips.forEach((t) => t.dispose());
    sidebarTooltips = [];
    if (collapsed && isDesktop()) {
        sidebarTooltips = $$('#adminSidebar [data-nav-item]').map((el) => new bootstrap.Tooltip(el, { title: el.dataset.navItem, placement: 'right', trigger: 'hover focus' }));
    }
}

function initSidebar() {
    setSidebarCollapsed(readStorage(STORAGE_KEYS.sidebar) === 'collapsed', false);
    $('#sidebarCollapseBtn').addEventListener('click', () => setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed')));
    $('#sidebarToggle').addEventListener('click', () => {
        if (isDesktop()) setSidebarCollapsed(!document.body.classList.contains('sidebar-collapsed'));
        else bootstrap.Offcanvas.getOrCreateInstance('#adminSidebar').toggle();
    });
    window.matchMedia('(min-width: 992px)').addEventListener('change', () => setSidebarCollapsed(document.body.classList.contains('sidebar-collapsed'), false));
    // keep the active item visible
    $('.side-link.is-active')?.scrollIntoView({ block: 'nearest' });
}

function getSearchableNavItems() {
    return $$('#adminSidebar a.side-link, #adminSidebar button.side-link').map((el) => ({
        label: el.dataset.navItem,
        href: el.getAttribute('href'),
        icon: $('i', el).className,
        group: el.closest('.nav-group').querySelector('.nav-group__label').textContent.trim(),
        element: el
    }));
}

function initGlobalSearch() {
    const input = $('#adminSearchInput');
    const results = $('#adminSearchResults');
    const items = getSearchableNavItems();
    let highlighted = 0;
    let current = [];

    const close = () => { results.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); };
    const highlight = (i) => {
        highlighted = i;
        $$('.search-option', results).forEach((o, idx) => o.classList.toggle('is-highlighted', idx === i));
        const active = $$('.search-option', results)[i];
        if (active) { input.setAttribute('aria-activedescendant', active.id); active.scrollIntoView({ block: 'nearest' }); }
    };
    const go = (item) => {
        close();
        if (!item) return;
        if (!item.href) { item.element.click(); return; }
        if (item.element.target === '_blank') window.open(item.href, '_blank', 'noopener'); else window.location.href = item.href;
    };
    const render = () => {
        const q = input.value.trim().toLowerCase();
        if (!q) { close(); return; }
        current = items.filter((i) => i.label.toLowerCase().includes(q) || i.group.toLowerCase().includes(q));
        results.innerHTML = current.length ? current.map((i, idx) => {
            const label = escapeHtml(i.label).replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i'), '<mark>$1</mark>');
            return `<a class="search-option" id="search-opt-${idx}" role="option" href="${i.href || '#'}" data-index="${idx}"><i class="${i.icon}"></i><span>${label}</span><small>${escapeHtml(i.group)}</small></a>`;
        }).join('') : `<div class="search-empty">No admin pages match “${escapeHtml(input.value)}”</div>`;
        results.hidden = false;
        input.setAttribute('aria-expanded', 'true');
        if (current.length) highlight(0);
    };

    input.addEventListener('input', render);
    input.addEventListener('focus', () => { if (input.value.trim()) render(); });
    input.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' && current.length) { e.preventDefault(); highlight((highlighted + 1) % current.length); }
        else if (e.key === 'ArrowUp' && current.length) { e.preventDefault(); highlight((highlighted - 1 + current.length) % current.length); }
        else if (e.key === 'Enter') { e.preventDefault(); go(current[highlighted]); }
        else if (e.key === 'Escape') { input.value = ''; close(); input.blur(); $('#adminNavbar').classList.remove('is-search-open'); }
    });
    results.addEventListener('click', (e) => {
        const opt = e.target.closest('.search-option');
        if (!opt) return;
        e.preventDefault();
        go(current[Number(opt.dataset.index)]);
    });
    document.addEventListener('click', (e) => { if (!$('#adminSearch').contains(e.target) && !e.target.closest('#mobileSearchToggle')) close(); });
    document.addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            $('#adminNavbar').classList.add('is-search-open');
            input.focus();
            input.select();
        }
    });
    $('#mobileSearchToggle').addEventListener('click', () => {
        const open = $('#adminNavbar').classList.toggle('is-search-open');
        if (open) input.focus(); else close();
    });
}

function initNavbar() {
    // Fullscreen
    const fsBtn = $('#fullscreenToggle');
    const fsElement = () => document.fullscreenElement || document.webkitFullscreenElement;
    fsBtn.addEventListener('click', () => {
        const root = document.documentElement;
        if (fsElement()) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
        else {
            const req = root.requestFullscreen || root.webkitRequestFullscreen;
            if (req) { const p = req.call(root); if (p && p.catch) p.catch(() => showToast('Fullscreen mode is not available in this browser.', 'warning')); }
            else showToast('Fullscreen mode is not supported in this browser.', 'warning');
        }
    });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) => document.addEventListener(ev, () => {
        const on = Boolean(fsElement());
        $('i', fsBtn).className = `bi ${on ? 'bi-fullscreen-exit' : 'bi-arrows-fullscreen'}`;
        fsBtn.setAttribute('aria-label', on ? 'Exit fullscreen' : 'Enter fullscreen');
        const tip = bootstrap.Tooltip.getInstance(fsBtn);
        if (tip) tip.setContent({ '.tooltip-inner': on ? 'Exit fullscreen' : 'Fullscreen' });
    }));

    // Notifications
    $('#markAllRead').addEventListener('click', () => {
        $$('.notif-item.is-unread').forEach((n) => n.classList.remove('is-unread'));
        $('#notifDot').hidden = true;
        $('#notifToggle').setAttribute('aria-label', 'Notifications');
        showToast('All notifications marked as read.', 'info', 'Notifications');
    });

    // Sign out (demo – would POST to /Account/Logout)
    $$('[data-action="sign-out"]').forEach((b) => b.addEventListener('click', () => showToast('In the MVC version this signs you out and returns you to the login page.', 'info', 'Sign out (demo)')));

    // Shared tooltips for icon-only controls (works for re-rendered rows too)
    new bootstrap.Tooltip(document.body, { selector: '[data-bs-tooltip="tooltip"]', trigger: 'hover focus', container: 'body' });
}

/* =========================================================
   12. PAGE EVENTS
   ========================================================= */
function initGenreTableEvents() {
    const search = $('#genreSearch');
    let searchTimer;
    search.addEventListener('input', () => {
        $('#genreSearchClear').hidden = !search.value;
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => { genreState.search = search.value; genreState.page = 1; renderGenreTable(); }, 160);
    });
    $('#genreSearchClear').addEventListener('click', () => { search.value = ''; genreState.search = ''; genreState.page = 1; $('#genreSearchClear').hidden = true; renderGenreTable(); search.focus(); });
    $('#genreFilterForm').addEventListener('submit', (e) => e.preventDefault());
    $('#statusFilter').addEventListener('change', (e) => { genreState.status = e.target.value; genreState.page = 1; renderGenreTable(); });
    $('#pageSizeSelect').addEventListener('change', (e) => {
        genreState.pageSize = Number(e.target.value);
        genreState.page = 1;
        writeStorage(STORAGE_KEYS.pageSize, String(genreState.pageSize));
        renderGenreTable();
    });
    $('#refreshBtn').addEventListener('click', (e) => {
        const btn = e.currentTarget;
        btn.classList.remove('is-spinning'); void btn.offsetWidth; btn.classList.add('is-spinning');
        const result = loadGenres();
        renderGenreTable();
        showToast(result.corrupted ? 'Stored data was unreadable, so the sample dataset was restored.' : `${plural(genreState.genres.length, 'genre')} reloaded from storage.`, result.corrupted ? 'warning' : 'info', 'Table refreshed');
    });

    // Sorting
    $$('.th-sort').forEach((btn) => btn.addEventListener('click', () => {
        const key = btn.dataset.sort;
        if (genreState.sortKey === key) genreState.sortDir = genreState.sortDir === 'asc' ? 'desc' : 'asc';
        else { genreState.sortKey = key; genreState.sortDir = key === 'movieCount' ? 'desc' : 'asc'; }
        renderGenreTable();
    }));

    // Pagination
    $('#paginationList').addEventListener('click', (e) => {
        const btn = e.target.closest('[data-page]');
        if (!btn || btn.disabled) return;
        genreState.page = Number(btn.dataset.page);
        renderGenreTable();
        $('#genreTableWrap').scrollTop = 0;
        if ($('#genreTableCard').getBoundingClientRect().top < 0) $('#genreTableCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });

    // Row actions & selection
    $('#genreTableBody').addEventListener('click', (e) => {
        const action = e.target.closest('[data-row-action]');
        if (!action) return;
        const id = Number(action.closest('tr').dataset.genreId);
        hideTooltips();
        if (action.dataset.rowAction === 'edit') openEditModal(id);
        if (action.dataset.rowAction === 'toggle') toggleGenreStatus(id);
        if (action.dataset.rowAction === 'delete') openDeleteModal([id]);
    });
    $('#genreTableBody').addEventListener('change', (e) => {
        if (!e.target.matches('[data-row-select]')) return;
        const tr = e.target.closest('tr');
        const id = Number(tr.dataset.genreId);
        if (e.target.checked) genreState.selected.add(id); else genreState.selected.delete(id);
        tr.classList.toggle('is-selected', e.target.checked);
        updateSelectionUi();
    });
    $('#selectAll').addEventListener('change', (e) => {
        $$('#genreTableBody tr').forEach((tr) => {
            const id = Number(tr.dataset.genreId);
            if (e.target.checked) genreState.selected.add(id); else genreState.selected.delete(id);
            tr.classList.toggle('is-selected', e.target.checked);
            $('[data-row-select]', tr).checked = e.target.checked;
        });
        updateSelectionUi();
    });
    $('#clearSelectionBtn').addEventListener('click', () => { genreState.selected.clear(); hideTooltips(); renderGenreTable(); });

    // Bulk actions
    $$('[data-bulk]').forEach((btn) => btn.addEventListener('click', () => {
        if (!genreState.selected.size) return;
        const action = btn.dataset.bulk;
        if (action === 'activate') runBulkStatus(true);
        if (action === 'deactivate') {
            const count = [...genreState.selected].map(getGenreById).filter((g) => g && g.genreStatus).length;
            $('#bulkStatusTitle').textContent = `Deactivate ${plural(genreState.selected.size, 'selected genre')}?`;
            $('#bulkStatusText').textContent = count
                ? `${plural(count, 'genre')} will be hidden from the CineVerse website. Movies keep their genre associations, and you can reactivate at any time.`
                : 'All selected genres are already inactive.';
            $('#bulkStatusConfirm').disabled = count === 0;
            bulkStatusModal.show();
        }
        if (action === 'delete') openDeleteModal([...genreState.selected]);
    }));
    $('#bulkStatusConfirm').addEventListener('click', () => { bulkStatusModal.hide(); runBulkStatus(false); });

    // Empty state
    $('#emptyClearBtn').addEventListener('click', () => {
        genreState.search = ''; genreState.status = 'all'; genreState.page = 1;
        search.value = ''; $('#statusFilter').value = 'all'; $('#genreSearchClear').hidden = true;
        renderGenreTable();
    });

    $('#exportCsvBtn').addEventListener('click', exportGenresToCsv);
}

function initModals() {
    createModal = new bootstrap.Modal('#createGenreModal');
    updateModal = new bootstrap.Modal('#updateGenreModal');
    deleteModal = new bootstrap.Modal('#deleteGenreModal');
    bulkStatusModal = new bootstrap.Modal('#bulkStatusModal');

    const createForm = $('#createGenreForm');
    const updateForm = $('#updateGenreForm');
    $('#createGenreModal').addEventListener('show.bs.modal', () => resetGenreForm(createForm));
    $('#createGenreModal').addEventListener('shown.bs.modal', () => createForm.elements.GenreTitle.focus());
    $('#updateGenreModal').addEventListener('shown.bs.modal', () => updateForm.elements.GenreTitle.focus());

    initGenreForm(createForm, (data) => {
        const genre = createGenre(data);
        createModal.hide();
        // jump to the page containing the new genre
        genreState.search = ''; $('#genreSearch').value = ''; $('#genreSearchClear').hidden = true;
        if (genreState.status !== 'all' && (genreState.status === 'active') !== genre.genreStatus) { genreState.status = 'all'; $('#statusFilter').value = 'all'; }
        const index = getVisibleGenres().findIndex((g) => g.genreId === genre.genreId);
        genreState.page = Math.floor(index / genreState.pageSize) + 1;
        genreState.flashId = genre.genreId;
        renderGenreTable();
        showToast(`${genre.genreTitle} was added to the catalog.`, 'success', 'Genre created successfully');
    });

    initGenreForm(updateForm, (data) => {
        const before = getGenreById(data.GenreId);
        const statusChanged = before && before.genreStatus !== data.GenreStatus;
        const genre = updateGenre(data);
        updateModal.hide();
        if (!genre) { showToast('This genre no longer exists. It may have been deleted.', 'error'); renderGenreTable(); return; }
        genreState.flashId = genre.genreId;
        renderGenreTable();
        showToast(`${genre.genreTitle} was saved${statusChanged ? ` and is now ${genre.genreStatus ? 'active' : 'inactive'}` : ''}.`, 'success', 'Genre updated successfully');
    });

    $('#deleteGenreForm').addEventListener('submit', (e) => { e.preventDefault(); confirmDelete(); });
    $('#deleteDeactivateBtn').addEventListener('click', deactivateFromDelete);
}

/* =========================================================
   13. INIT
   ========================================================= */
function initializeAdminPanel() {
    detectIconFont();
    initSidebar();
    initNavbar();
    initGlobalSearch();

    const storedSize = Number(readStorage(STORAGE_KEYS.pageSize));
    genreState.pageSize = PAGE_SIZES.includes(storedSize) ? storedSize : 10;
    $('#pageSizeSelect').value = String(genreState.pageSize);

    const result = loadGenres();
    initModals();
    initGenreTableEvents();
    renderGenreTable();
    if (result.corrupted) showToast('Saved genre data was corrupted, so the sample dataset was restored.', 'warning', 'Data restored');
    if (result.repaired) showToast(`${plural(result.repaired, 'invalid record')} were removed from saved data.`, 'warning', 'Data repaired');
}

document.addEventListener('DOMContentLoaded', initializeAdminPanel);
// Icon font may finish loading after DOMContentLoaded – re-check so icon validation is accurate.
window.addEventListener('load', detectIconFont);