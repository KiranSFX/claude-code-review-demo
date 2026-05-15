# Notes App

A small Express + SQLite notes app with login. Users register, sign in, save notes, share notes via public links, comment on shared notes, search their notes, and invite guests.

## Run

```bash
npm install
npm start
```

Open http://localhost:3000 in your browser.

## Features

- Register / login
- Create, view, delete notes
- Share a note via public URL (`/share/<token>`)
- Public comments on shared notes
- Search across your notes with a filter expression
- Admin endpoint for user listing
- Guest invites
- File attachment download

## Stack

- Node.js + Express
- SQLite via better-sqlite3
- bcrypt for password hashing
- express-session for session cookies
- Double-submit CSRF tokens for state-changing requests
- Vanilla HTML/JS frontend (no build step)
