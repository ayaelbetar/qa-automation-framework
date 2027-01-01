// Story Shelf: a tiny demo app for the test framework. Plain JS, no build step.
const LIST_KEY = 'story-shelf:reading-list';

let books = [];

function readList() {
  try {
    return JSON.parse(localStorage.getItem(LIST_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeList(ids) {
  localStorage.setItem(LIST_KEY, JSON.stringify(ids));
}

// Titles go into HTML below, so they are escaped even though the demo data is trusted.
function escapeHtml(text) {
  return text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

function cover(book) {
  // An inline SVG cover, so the app needs no image hosting.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 30 40"><rect width="30" height="40" fill="${book.color}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}

function renderBooks() {
  const query = document.getElementById('search').value.trim().toLowerCase();
  const age = document.getElementById('age').value;
  const list = readList();
  const shown = books.filter(b => b.title.toLowerCase().includes(query) && (!age || b.age === age));

  const ul = document.getElementById('books');
  ul.innerHTML = '';
  ul.removeAttribute('aria-busy');
  for (const book of shown) {
    const li = document.createElement('li');
    li.className = 'card';
    li.dataset.testid = 'book-card';
    const added = list.includes(book.id);
    li.innerHTML = `
      <img class="cover" src="${cover(book)}" alt="" width="200" height="267">
      <h3>${escapeHtml(book.title)}</h3>
      <p>Ages ${book.age.replace('-', '–')}</p>
      <button type="button" aria-pressed="${added}" data-id="${book.id}">
        ${added ? 'Added' : 'Add'}<span class="visually-hidden"> ${escapeHtml(book.title)} to reading list</span>
      </button>`;
    ul.appendChild(li);
  }
  const count = shown.length;
  document.getElementById('result-count').textContent = count === 1 ? '1 book' : `${count} books`;
}

function renderList() {
  const ids = readList();
  const ul = document.getElementById('reading-list');
  ul.innerHTML = '';
  for (const id of ids) {
    const book = books.find(b => b.id === id);
    if (!book) continue;
    const li = document.createElement('li');
    li.textContent = book.title;
    ul.appendChild(li);
  }
  document.getElementById('list-count').textContent = String(ids.length);
  document.getElementById('list-empty').hidden = ids.length > 0;
}

function toggle(id) {
  const ids = readList();
  writeList(ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]);
  renderBooks();
  renderList();
}

// Without this, a failed request would leave the placeholder cards on screen forever.
function showLoadError() {
  const ul = document.getElementById('books');
  ul.innerHTML = '';
  ul.removeAttribute('aria-busy');
  document.getElementById('result-count').textContent = 'Books could not be loaded. Please try again later.';
}

async function start() {
  try {
    const response = await fetch('/api/books');
    if (!response.ok) throw new Error(`Books API answered ${response.status}`);
    books = await response.json();
  } catch {
    showLoadError();
    return;
  }
  document.getElementById('filters').addEventListener('input', renderBooks);
  document.getElementById('filters').addEventListener('submit', e => e.preventDefault());
  document.getElementById('books').addEventListener('click', e => {
    const button = e.target.closest('button[data-id]');
    if (button) toggle(button.dataset.id);
  });
  renderBooks();
  renderList();
}

start();
