# Tech Masters Academy

Clickable prototype of the academy desk from the Tech Masters proposal: enquiries, admissions and fees, expenses, internal placements, consultancy, reports, staff access and an audit trail.

Records live in the browser tab and reset on refresh. Sign in with any demo account using the password `demo1234`.

From the `front-end` directory:

```bash
npm install
npm run dev
```

The app is a progressive web app. `next-pwa` generates the production service worker on `npm run build`. A small worker in `public/sw.js` keeps the install prompt available while developing.

## Colour theme

Set `COLOR_THEME` in `front-end/.env.local`, then restart the dev server. If it is unset or unrecognised, the app uses `navy`.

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
