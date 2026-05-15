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
  renderNotes(data.notes || []);
}

function renderNotes(notes) {
  const list = document.getElementById('notes-list');
  list.innerHTML = '';
  for (const note of notes) {
    const li = document.createElement('li');
    li.innerHTML = `
      <h3>${note.title}</h3>
      <p>${note.body}</p>
      <time>${new Date(note.created_at).toLocaleString()}</time>
      <div class="actions">
        <button class="share-btn" data-id="${note.id}">Share</button>
        <button class="delete-btn" data-id="${note.id}">Delete</button>
      </div>
      <p class="share-link" id="share-link-${note.id}"></p>
    `;
    list.appendChild(li);

    li.querySelector('.share-btn').addEventListener('click', async () => {
      if (note.id) {
        const result = await api('/api/share', {
          method: 'POST',
          body: JSON.stringify({ noteId: note.id })
        });
        const linkEl = document.getElementById(`share-link-${note.id}`);
        linkEl.innerHTML = `Shared at: <a href="${result.url}">${result.url}</a>`;
      }
    });

    li.querySelector('.delete-btn').addEventListener('click', async () => {
      await api(`/api/notes/${note.id}`, { method: 'DELETE' });
      loadNotes();
    });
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
    if (result.redirect) {
      window.location = result.redirect;
    } else {
      refreshState();
    }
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

document.getElementById('search-form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const filter = document.getElementById('search-filter').value;
  const result = await api(`/api/search?filter=${encodeURIComponent(filter)}`);
  renderNotes(result.notes || []);
});

refreshState();
