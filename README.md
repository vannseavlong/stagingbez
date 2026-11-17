# bEasy Landing Page V2

The Next.js site serves the Khmer, English, and Chinese landing pages and the
public payment link pages.

Use Node.js 24.12 or newer within the Node 24 release line and Yarn Classic.
The Firebase SDK requires this minimum, and Firebase Hosting uses Node 24 for
the generated backend. With nvm:

```sh
nvm install
nvm use
yarn install --frozen-lockfile
yarn dev
```

Open <http://localhost:3000>. Use `.env.example` as the reference for local
configuration. Run these checks before deploying:

```sh
yarn lint
yarn test:payment-link
yarn build
```

The production build downloads the site's Google Fonts and runs TypeScript
checks. Deployments use Firebase Hosting and the scripts in `package.json`.

Keep TypeScript on the 6.x release line while the payment tests and lint tooling
use the JavaScript compiler API. Keep ESLint on 9.x while the plugins shipped by
`eslint-config-next` require that release line.
