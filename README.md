# Notes App

A small Express + SQLite notes app with login. Each user can register, sign in, and save their own notes.

## Run

```bash
npm install
npm start
```

Open http://localhost:3000 in your browser.

## Stack

- Node.js + Express
- SQLite via better-sqlite3
- bcrypt for password hashing
- express-session for session cookies (httpOnly, sameSite=lax)
- Double-submit CSRF tokens for state-changing requests
- Vanilla HTML/JS frontend (no build step)
