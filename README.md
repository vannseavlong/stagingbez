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
yarn audit:critical
yarn lint
yarn test
yarn build
yarn smoke
```

CI (`.github/workflows/ci.yml`) runs the same checks on every pull request to
`main`. After a deploy, check the live pages with `yarn smoke https://beasy.info`.

The production build downloads the site's Google Fonts and runs TypeScript
checks. Deployments use Firebase Hosting and the scripts in `package.json`.
Use a Firebase CLI installation available under the selected Node version.
Every deploy script, and `firebase deploy` itself, stops on a Node version
outside this range.

The project pins stable Next.js 16 on Vercel's active LTS line. Firebase's
[framework-aware Hosting integration](https://firebase.google.com/docs/hosting/frameworks/nextjs)
is still in early preview and the CLI advertises compatibility through Next.js
16.0. Its warning indicates that this project is outside the adapter's
advertised range.

Keep TypeScript on the 6.x release line while the payment tests and lint tooling
use the JavaScript compiler API. Keep ESLint on 9.x while the plugins shipped by
`eslint-config-next` require that release line.
