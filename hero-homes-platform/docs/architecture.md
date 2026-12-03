# Application architecture

## Request flow

`src/server.js` loads and validates environment settings. `src/app.js` builds shared services, applies security headers, validates request origins for mutating API requests, and dispatches API or static-file requests. The API route table parses JSON only for routes that require it, then calls controllers. Controllers enforce roles and delegate domain behavior to services. Models validate and normalize data. The configured storage adapter is `utils/postgres-store.js` when `DATABASE_URL` is set; otherwise local development uses `utils/json-store.js`.

```text
Browser
  ├── GET /, /admin, frontend assets ───────────> src/frontend/public
  └── /api/* ─> routes ─> controllers ─> services ─> models
                                                    └── PostgresStore (DATABASE_URL)
                                                       JsonStore (local fallback)
```

## Folder ownership

- **config:** environment loading/validation and absolute filesystem paths.
- **models:** default content plus schema validation and lead/user creation rules.
- **controllers:** HTTP-level operations and role checks.
- **services:** authentication, content, lead, team, and upload operations.
- **middleware:** same process rate limiter and signed-session lookup/role checks.
- **routes:** method/path to controller mapping.
- **utils:** JSON/PostgreSQL persistence, safe text, response/body/static-file helpers.
- **migrations:** versioned PostgreSQL tables and indexes, applied by `npm run db:migrate`.
- **frontend/public:** public site and private admin UI static source files.

## API contract

| Method | Path | Access | Purpose |
|---|---|---|---|
| GET | `/api/health` | Public | Process health response |
| GET | `/api/content` | Public | Published landing-page content |
| POST | `/api/leads` | Public, throttled | Validate and save an enquiry |
| POST | `/api/login` | Public, throttled | Authenticate and issue signed session cookie |
| POST | `/api/logout` | Signed-in | Clear session cookie |
| GET | `/api/me` | Public | Return current user or null |
| PUT | `/api/admin/content` | Admin, Editor | Validate and publish content |
| POST | `/api/admin/upload` | Admin, Editor | Validate and save an image upload |
| GET | `/api/admin/leads` | Admin | List enquiries |
| PATCH | `/api/admin/leads/:id` | Admin | Update follow-up status |
| GET/POST | `/api/admin/users` | Admin | List users / create team account |
| DELETE | `/api/admin/users/:id` | Admin | Revoke team access |

Public content and image URLs are rendered as escaped text/attributes. Uploads accept PNG, JPEG, WebP, or AVIF, enforce a 5 MB bound, and check file signatures. Session cookies are HttpOnly and SameSite=Strict; production cookies also use Secure. Passwords use Node scrypt hashes. At least one Admin must remain.

## Role matrix

| Capability | Admin | Editor |
|---|---:|---:|
| Change copy, plots, amenities, FAQs | Yes | Yes |
| Upload and curate gallery images | Yes | Yes |
| View/update enquiry records | Yes | No |
| Invite/remove team members | Yes | No |

## Scale and storage boundary

`PostgresStore` persists content, leads, and team accounts through a bounded node-postgres connection pool. For this long-running Node server, use the database host's pooled connection option and keep `DATABASE_URL` server-side. The app caches public content in-process for 15 seconds and returns a shared-cache hint for `/api/content`; configure a CDN/reverse proxy to honor it. The local `JsonStore` remains a quick-start adapter and is not suitable for multiple instances. The in-memory rate limiter is per process; configure edge/WAF rate limiting in production. Image uploads still write to local disk and must move to object storage before running multiple instances. A database by itself does not establish the 1,000 request/second target; load-test the complete deployment and lead-write pattern.

For later growth, keep controllers/services/models independent of storage adapters. Move image writes to object storage/CDN and configure shared edge rate limiting. For bursty enquiry notifications or CRM sync, place work behind a queue; do not wait for third-party systems during the lead acknowledgement. Load-test the chosen deployment, database write rate, and upload path before making a capacity commitment.

## Vercel + Render deployment

The included Vercel build publishes `src/frontend/public` into `dist/`. Its external rewrites proxy `/api/*` and `/uploads/*` to the Render Web Service. Browser requests remain same-origin on the Vercel domain, so the HttpOnly `SameSite=Strict` cookie can be used without wildcard CORS. The Render API accepts exact browser origins configured through `CORS_ORIGINS`; this allowlist is also used by the mutation origin check. Set the Vercel production origin there. The Render service uses `/api/health` as its health check.

Render's filesystem is ephemeral by default. Gallery uploads currently write to the API instance's local `uploads/` directory, which is fine for an initial preview but is not durable on the free service and is not shared across instances. Move upload storage to object storage before relying on admin uploads in production.
