# GamerMatch UI

Angular frontend for the GamerMatch MVP.

The UI now supports:

- WSU-domain sign in and account creation
- Tinder-style player discovery deck
- mutual-match flow
- in-app messaging for matched users
- editable gamer profiles with console and game selection

## Repos And Services

- UI code lives in [`mew-ui/`](./mew-ui)
- backend API lives in [`IRM1/gamerMatch.api`](https://github.com/IRM1/gamerMatch.api)
- database setup lives in [`IRM1/gamerMatch.main`](https://github.com/IRM1/gamerMatch.main/tree/main/DatabaseDesign)

The frontend expects:

- MariaDB on `localhost:3308`
- Spring Boot API on `http://localhost:8080/GamerMatch`

## Local Run

Recommended environment:

- Node.js 22 LTS
- npm 10+
- Angular CLI 20

Start the stack in this order:

1. Start the database from the `gamerMatch.main/DatabaseDesign` repo.
2. Start the API from the `gamerMatch.api/demo` repo.
3. Start the Angular app from [`mew-ui`](./mew-ui).

From [`mew-ui`](./mew-ui):

```bash
npm install
ng serve --proxy-config proxy.conf.json
```

Then open:

- `http://127.0.0.1:4200`

## Current Product Surface

- Auth: WSU-domain email login and signup
- Discover: swipe-style matching deck with pass/like actions
- Matches: mutual matches unlock the inbox
- Messages: direct in-app chat between matched users
- Profile: deck-style profile preview and editable gamer card

## Validation

Useful frontend checks:

```bash
./node_modules/.bin/tsc -p tsconfig.app.json --noEmit
./node_modules/.bin/ngc -p tsconfig.app.json
```
