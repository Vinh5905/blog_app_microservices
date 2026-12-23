# BlogApp frontend

React 18 with Vite. Use Node 22.12+ (CI and the container builder use Node 22).

```sh
npm ci
npm start
```

The development server listens on port 3000 and proxies `/api` to the gateway on
`localhost:8080`. Container verification uses the repository's `compose.yaml`:
the public entry point remains `http://localhost:3000` and Nginx forwards `/api`
to the gateway. Never put backend credentials in browser environment variables.

```sh
npm test       # Vitest login success/failure tests; fails if no tests
npm run build # production files in build/
```

JSX files use `.jsx`. `index.html` is the Vite entry point; static assets are in
`public/`. The migration from CRA removes its old dependency tree. Frontend tests
and build are required by the release job; the separate frontend Sonar workflow
is still a baseline analysis, not a coverage gate.

## Dev delivery and cache checks

The [release manifest](https://github.com/Vinh5905/blog-gitops/blob/main/environments/dev/release-values.yaml) pins the client by digest. The client has no Prometheus pre-promotion analysis. Test the preview before manual promotion. Open a protected article, sign out and verify that navigation completes without showing the protected content. After promotion, repeat on the public hostname and check the bundle below.

[Dev](https://blogapp-dev.todicode.tech) uses the same origin for the UI and `/api/`. Keep API URLs relative. Cloudflare serves the public hostname. [Nginx](nginx.conf) listens on port 8080 inside the container.

| Request | Nginx behavior | Verification |
|---|---|---|
| `/index.html` and SPA fallback | `no-cache, must-revalidate` | Reload after promotion and check the referenced bundle name. |
| Existing `/assets/` file | `public, max-age=2592000, immutable` | Vite must fingerprint it. Compare the filename and response headers. |
| Missing asset | 404 with `no-store` | A missing bundle must not return the HTML shell. |
| `/health` | 200 with `ok` | Checks the web server only. Test API behavior separately. |

In DevTools, inspect a network response before comparing memory or disk cache. A Cloudflare purge does not clear browser cache. Direct GETs to login and signup can receive an edge challenge. See [edge acceptance](https://github.com/Vinh5905/blog-infra/blob/main/docs/cloudflare-security-dev.md).
