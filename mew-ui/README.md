# GamerMatch Angular App

This is the Angular 20 application for GamerMatch.

## Features

- WSU-domain authentication flow
- swipe-style discover deck
- mutual-match inbox
- direct messaging between matched players
- editable gamer profiles

## Development

Recommended:

- Node.js 22 LTS
- npm 10+

Install dependencies:

```bash
npm install
```

Run the app with the API proxy:

```bash
ng serve --proxy-config proxy.conf.json
```

Open:

- `http://127.0.0.1:4200`

## Checks

```bash
./node_modules/.bin/tsc -p tsconfig.app.json --noEmit
./node_modules/.bin/ngc -p tsconfig.app.json
```

## Notes

- The UI proxies `/GamerMatch` requests to the Spring Boot backend on port `8080`.
- The database and backend must already be running for the full product flow.
