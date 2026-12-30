# Rhoku web

Academy desk for enquiries, admissions and fees, expenses, internal placements, consultancy, reports, staff access, and an audit trail. The app talks to the Rhoku API and stores records in PostgreSQL.

From the `web` directory:

```bash
npm install
npm run dev
```

The API is expected at `http://127.0.0.1:3001`. Next.js rewrites `/backend/:path*` to that server.

Local demo logins still use password `demo1234`. Tech Masters staff accounts are listed on the academy sign-in screen. The platform demo account is `platform@rhoku.app`.

The app is a progressive web app. Serwist compiles the service worker and serves it at `/serwist/sw.js` in development and production.

## Colour theme

Set `COLOR_THEME` in `web/.env.local`, then restart the dev server. If it is unset or unrecognised, the app uses `navy`.

| Value | Look |
| --- | --- |
| `navy` | White page, navy sidebar, gold mark |
| `blush` | White page, plum sidebar, magenta actions |
| `azure` | White page, blue sidebar and actions |
| `pitch` | White page, green sidebar and actions |
| `lime` | White page, navy sidebar, lime mark |
| `sky` | White page, royal blue sidebar and actions |
| `sage` | White page, burgundy sidebar and actions |
| `duo` | White page, blue sidebar, green mark |
