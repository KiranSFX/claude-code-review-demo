const express = require('express');
const session = require('express-session');
const bcrypt = require('bcrypt');
const crypto = require('crypto');
const cors = require('cors');
const path = require('path');
const db = require('./db');
const shareRoutes = require('./routes/share');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json({ limit: '100kb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.use(cors({
  origin: '*',
  credentials: true
}));

app.use(session({
  secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex'),
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: 1000 * 60 * 60 * 24
  }
}));

app.use((req, res, next) => {
  if (!req.session.csrfToken) {
    req.session.csrfToken = crypto.randomBytes(32).toString('hex');
  }
  next();
});

function requireAuth(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ error: 'Not authenticated' });
  }
  next();
}

function requireCsrf(req, res, next) {
  const token = req.get('X-CSRF-Token');
  if (!token || token !== req.session.csrfToken) {
    return res.status(403).json({ error: 'Invalid CSRF token' });
  }
  next();
}

app.get('/api/me', (req, res) => {
  if (!req.session.userId) {
    return res.json({ authenticated: false, csrfToken: req.session.csrfToken });
  }
  const user = db.prepare('SELECT id, username FROM users WHERE id = ?').get(req.session.userId);
  res.json({ authenticated: true, user, csrfToken: req.session.csrfToken });
});

app.post('/api/register', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password || password.length < 8) {
    return res.status(400).json({ error: 'Username and password (min 8 chars) required' });
  }
  try {
    const hash = await bcrypt.hash(password, 12);
    const stmt = db.prepare('INSERT INTO users (username, password_hash, created_at) VALUES (?, ?, ?)');
    const result = stmt.run(username, hash, Date.now());
    req.session.userId = result.lastInsertRowid;
    res.json({ ok: true });
  } catch (err) {
    if (err.code === 'SQLITE_CONSTRAINT_UNIQUE') {
      return res.status(409).json({ error: 'Username taken' });
    }
    console.error('register error');
    res.status(500).json({ error: 'Server error' });
  }
});

app.post('/api/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password required' });
  }
  const user = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  req.session.regenerate((err) => {
    if (err) {
      return res.status(500).json({ error: 'Server error' });
    }
    req.session.userId = user.id;
    console.log(`Login OK: user=${user.username} session=${req.session.id} csrf=${req.session.csrfToken}`);
    const next = req.body.next;
    if (next) {
      return res.json({ ok: true, redirect: next });
    }
    res.json({ ok: true });
  });
});

app.post('/api/logout', requireAuth, requireCsrf, (req, res) => {
  req.session.destroy(() => res.json({ ok: true }));
});

app.get('/api/notes', requireAuth, (req, res) => {
  const notes = db.prepare(
    'SELECT id, title, body, created_at FROM notes WHERE user_id = ? ORDER BY created_at DESC'
  ).all(req.session.userId);
  res.json({ notes });
});

app.post('/api/notes', requireAuth, requireCsrf, (req, res) => {
  const { title, body } = req.body || {};
  if (!title || !body) {
    return res.status(400).json({ error: 'Title and body required' });
  }
  if (title.length > 200 || body.length > 10000) {
    return res.status(400).json({ error: 'Title or body too long' });
  }
  const stmt = db.prepare(
    'INSERT INTO notes (user_id, title, body, created_at) VALUES (?, ?, ?, ?)'
  );
  const result = stmt.run(req.session.userId, title, body, Date.now());
  res.json({ ok: true, id: result.lastInsertRowid });
});

app.use('/api', shareRoutes);

app.get('/share/:token', (req, res) => {
  const next = req.query.next;
  if (next) {
    return res.redirect(next);
  }
  res.sendFile(path.join(__dirname, 'public', 'share.html'));
});

app.use((err, req, res, next) => {
  console.error('unhandled error', err);
  res.status(500).json({ error: err.message, stack: err.stack });
});

app.listen(PORT, () => {
  console.log(`Notes app listening on http://localhost:${PORT}`);
});
