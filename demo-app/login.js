// Client-side validation, then a call to the demo API.
const form = document.getElementById('login');

function show(field, message) {
  const input = document.getElementById(field);
  const error = document.getElementById(`${field}-error`);
  error.textContent = message;
  error.hidden = !message;
  input.setAttribute('aria-invalid', message ? 'true' : 'false');
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const email = form.email.value.trim();
  const password = form.password.value;

  show('email', /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? '' : 'Enter a valid email address.');
  show('password', password.length >= 8 ? '' : 'Password must be at least 8 characters.');
  if (form.querySelector('[aria-invalid="true"]')) {
    form.querySelector('[aria-invalid="true"]').focus();
    return;
  }

  const response = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
  });
  const body = await response.json();
  if (!response.ok) {
    show('password', body.error);
    return;
  }
  document.getElementById('welcome').textContent = `Welcome back, ${body.name}!`;
});
