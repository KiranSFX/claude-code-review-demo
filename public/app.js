let csrfToken = null;

async function api(path, opts = {}) {
  opts.headers = opts.headers || {};
  opts.headers['Content-Type'] = 'application/json';
  if (csrfToken && opts.method && opts.method !== 'GET') {
    opts.headers['X-CSRF-Token'] = csrfToken;
  }
  const res = await fetch(path, opts);
  return res.json();
}

function setError(msg) {
  document.getElementById('auth-error').textContent = msg || '';
}

async function refreshState() {
  const me = await api('/api/me');
  csrfToken = me.csrfToken;
  const authSection = document.getElementById('auth-section');
  const notesSection = document.getElementById('notes-section');
  const userBar = document.getElementById('user-bar');
  userBar.textContent = '';

  if (me.authenticated) {
    authSection.hidden = true;
    notesSection.hidden = false;
    const greeting = document.createElement('span');
    greeting.textContent = `Signed in as ${me.user.username}`;
    userBar.appendChild(greeting);
    const logoutBtn = document.createElement('button');
    logoutBtn.textContent = 'Log out';
    logoutBtn.addEventListener('click', async () => {
      await api('/api/logout', { method: 'POST' });
      refreshState();
    });
    userBar.appendChild(logoutBtn);
    loadNotes();
  } else {
    authSection.hidden = false;
    notesSection.hidden = true;
  }
}

async function loadNotes() {
  const data = await api('/api/notes');
  const list = document.getElementById('notes-list');
  list.textContent = '';
  for (const note of data.notes || []) {
    const li = document.createElement('li');
    const h3 = document.createElement('h3');
    h3.textContent = note.title;
    const p = document.createElement('p');
    p.textContent = note.body;
    const time = document.createElement('time');
    time.textContent = new Date(note.created_at).toLocaleString();
    li.append(h3, p, time);
    list.appendChild(li);
  }
}

document.getElementById('login-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  setError('');
  const result = await api('/api/login', {
    method: 'POST',
    body: JSON.stringify({
      username: document.getElementById('login-username').value,
      password: document.getElementById('login-password').value
    })
  });
  if (result.error) {
    setError(result.error);
  } else {
    refreshState();
  }
});

document.getElementById('register-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  setError('');
  const result = await api('/api/register', {
    method: 'POST',
    body: JSON.stringify({
      username: document.getElementById('register-username').value,
      password: document.getElementById('register-password').value
    })
  });
  if (result.error) {
    setError(result.error);
  } else {
    refreshState();
  }
});

document.getElementById('note-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const result = await api('/api/notes', {
    method: 'POST',
    body: JSON.stringify({
      title: document.getElementById('note-title').value,
      body: document.getElementById('note-body').value
    })
  });
  if (!result.error) {
    document.getElementById('note-title').value = '';
    document.getElementById('note-body').value = '';
    loadNotes();
  }
});

refreshState();
