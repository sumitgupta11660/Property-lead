# Hero Homes property platform

Responsive property landing site plus a small admin portal for editing project copy, plot details, amenities, FAQs, and gallery images. Website enquiries are saved with follow-up status and can be exported as CSV. Admins can invite Admins or Editors. Backend and frontend source is organized under `src/`.

## Run in VS Code (local JSON mode)

Requires Node.js 20 or newer. Open the **`hero-homes-platform` folder** in VS Code (File → Open Folder), then open Terminal → New Terminal. The first run needs no database.

```powershell
node --version
npm --version
Copy-Item .env.example .env
```

Edit `.env` and set `ADMIN_EMAIL` plus a unique `ADMIN_PASSWORD` with at least 12 characters. Then start the app:

```powershell
npm run dev
```

Open `http://localhost:3000` for the public site and `http://localhost:3000/admin` for the team portal. Press **Ctrl+C** in the terminal to stop it. The first start creates an admin only when no team users exist. With `DATABASE_URL` blank, local content/users/leads go to `data/` and uploads go to `uploads/`.

## Set up PostgreSQL from scratch with Supabase

This app talks to PostgreSQL from its Node backend. The browser never receives the database connection string. The steps below use Supabase because it provides managed PostgreSQL and a dashboard; another PostgreSQL host can use the same schema.

1. Create a Supabase project and save the database password securely. Choose a region near the majority of your visitors.
2. In the project dashboard, open **Connect** and copy the **Session pooler** connection string for this long-running Node server. Supabase describes direct and pooled connection options in its [PostgreSQL connection guide](https://supabase.com/docs/guides/database/connecting-to-postgres). If your database password contains reserved URL characters, percent-encode them in the URI.
3. In VS Code, edit `.env`:

   ```dotenv
   NODE_ENV=development
   ADMIN_EMAIL=your-admin-email@example.com
   ADMIN_PASSWORD=your-unique-password-at-least-12-characters
   SESSION_SECRET=paste-a-random-secret-at-least-32-characters-long
   DATABASE_URL=paste-the-session-pooler-uri-here
   DATABASE_CA_CERT_PATH=certs/prod-supabase.cer
   DB_POOL_MAX=5
   ```

   Do not commit `.env`, paste `DATABASE_URL` into browser code, or share it in screenshots/chats. `.gitignore` excludes it.

4. In the integrated terminal, install the PostgreSQL driver and create the tables:

   ```powershell
   npm install
   npm run db:migrate
   ```

   The migration creates `site_content`, `leads`, `team_users`, and a migration-history table. You can also review the SQL in `migrations/001_initial_schema.sql`. Supabase supports running SQL through its [SQL Editor](https://supabase.com/docs/guides/database/overview), but the included migration command tracks which scripts have been applied.

   For a `self-signed certificate in certificate chain` error, download the database root CA from **Supabase → Database → Settings → SSL Configuration**. Save it as `certs/prod-supabase.cer` inside this project. The `.gitignore` excludes `certs/`. The app uses that CA while keeping certificate verification enabled. Supabase explains certificate verification and root CA setup in its [SSL enforcement guide](https://supabase.com/docs/guides/platform/ssl-enforcement). Do not fix this by disabling certificate verification.

5. Start the app:

   ```powershell
   npm run dev
   ```

   On the first start with an empty `team_users` table, the backend creates the initial Admin from `ADMIN_EMAIL` and `ADMIN_PASSWORD`. Sign in at `/admin`. New enquiries, editable website content, and team accounts are stored in PostgreSQL.

### Existing local data

Switching `DATABASE_URL` from blank to a database starts using the PostgreSQL tables. **It does not automatically copy** any existing `data/content.json`, `data/leads.json`, or `data/users.json` records. Export or migrate local data before switching if you have already entered real content or enquiries. Keep backups before importing.

### Before deploying publicly

PostgreSQL now persists content, leads, and accounts, but gallery uploads still go to the local `uploads/` directory. A multi-instance deployment needs object storage (for example, Supabase Storage or an S3-compatible bucket) and a shared/CDN URL for images. The login/enquiry rate limiter is also process-local; put public traffic behind a WAF/edge rate limiter. Add database backups, monitoring, privacy/retention rules, and load testing for the actual traffic pattern. The stated 1,000 requests/second target is not guaranteed by selecting PostgreSQL alone.

## Source layout

```text
src/
  app.js                    HTTP server composition and request boundary
  server.js                 process entry point and graceful shutdown
  config/                   environment validation and paths
  controllers/              HTTP handlers for public, auth, and admin features
  middleware/               authorization and request throttling
  models/                   content, lead, and user validation/domain shapes
  routes/                   API route table and request dispatch
  services/                 content, enquiry, auth, user, and image behavior
  utils/                    JSON/PostgreSQL repositories and HTTP/input helpers
  frontend/public/          responsive public site and admin portal assets
migrations/                 versioned PostgreSQL schema changes
```

See [docs/architecture.md](docs/architecture.md) for API paths, role boundaries, and the deployment boundary.

## Included behavior

- Responsive public landing page with project overview, plot collections, amenities, location/connectivity, render gallery, FAQ, footer disclaimer, and sticky quick actions.
- Mobile navigation, touch-friendly image lightbox with keyboard controls, FAQ accordion, enquiry form validation, WhatsApp links with contextual prefilled messages, and reduced-motion support.
- Admin/editor sign-in. Admins manage users and enquiries; Admins and Editors update content and upload/remove gallery images.
- Lead inbox with follow-up status and CSV export.
- Basic request-size limits, per-process login/enquiry throttles, `HttpOnly`/`SameSite=Strict` session cookie, scrypt password hashes, and image type/size checks.

## Production deployment and the 1,000 requests/second target

PostgreSQL mode is now available, but **this project has not been load-tested and does not guarantee 1,000 requests/second**. JSON mode and local image uploads are for development. For a public multi-instance deployment:

- Deploy the Node API with a shared PostgreSQL database, a bounded connection pool, and `SESSION_SECRET` kept consistent across app instances. The API uses a signed cookie and checks user membership in PostgreSQL.
- Move uploaded images from local `uploads/` to object storage/CDN before starting multiple instances.
- Serve static assets through a CDN. Configure it to honor the `s-maxage` cache header for public content; test cache invalidation after an admin edit.
- Put the enquiry API behind a WAF/edge rate limiter. The included app limiter is process-local; it is not a shared distributed limiter.
- At high lead submission bursts, queue downstream email/CRM work and acknowledge a validated lead without waiting on third-party systems.
- Measure whether “1,000 users/sec” means concurrent visitors, page requests, or form submissions. Load-test the actual deployment, database pool, cache, image storage, and lead-write rate before making a capacity commitment.
- Add backups, monitoring, privacy/retention rules, consent/opt-out behavior, verified project/RERA copy, domain, TLS, and a security review.

The admin route is noindex; that is not a substitute for production security review. The initial app DB connection uses the credentials in `DATABASE_URL`, so keep that variable server-side and consider a dedicated least-privilege DB role for production.

## Deploy frontend to Vercel and backend to Render

Deployment files are included: `vercel.json`, `render.yaml`, and `npm run build:frontend`. The Vercel project proxies `/api/*` and `/uploads/*` to Render, so the browser continues using same-origin URLs and the existing `SameSite=Strict` admin cookie. Vercel documents external-origin [rewrites](https://vercel.com/docs/routing/rewrites); Render documents Node [web services](https://render.com/docs/web-services) and [health checks](https://render.com/docs/health-checks).

1. Push the `hero-homes-platform` folder to a GitHub repository you control. Confirm that the repository root contains this folder's `package.json`, `render.yaml`, and `vercel.json` (or set the service/project root directory to `hero-homes-platform` if the repo is a monorepo).
2. Create a Vercel project connected to that repository. Set **Root Directory** to `hero-homes-platform` if needed. The included config builds `dist/` and publishes it. Deploy once to obtain the Vercel production domain, such as `https://your-project.vercel.app`.
3. Create a Render Web Service from the same repository/root directory. `render.yaml` specifies `npm install`, `npm start`, and `/api/health`. If the Render service URL is not `https://hero-homes-api.onrender.com`, replace that host in both external rewrites in `vercel.json`, commit, and redeploy Vercel.
4. Set the Render environment values from `.env`: `DATABASE_URL`, `CORS_ORIGINS` (the exact Vercel origin with no trailing slash), `SESSION_SECRET`, `ADMIN_EMAIL`, and `ADMIN_PASSWORD`. Keep `NODE_ENV=production`. `render.yaml` includes placeholders for these values.
5. Upload the Supabase root CA as a Render **Secret File** named `prod-supabase.cer`. The Blueprint sets `DATABASE_CA_CERT_PATH=/etc/secrets/prod-supabase.cer`. Render mounts secret files under `/etc/secrets`; see [Render environment variables and secret files](https://render.com/docs/configure-environment-variables).
6. Before the Render service starts, the database schema must exist: run `npm run db:migrate` locally with the same `DATABASE_URL` and CA certificate. The initial Admin is seeded when Render starts and `team_users` is empty. Do not copy `.env` into GitHub or Vercel.
7. After changing Vercel's `vercel.json` or environment, redeploy Vercel. Check `/api/health`, then test the public page, admin sign-in, and one enquiry. For admin image uploads, note that `/uploads/*` is proxied to Render's local filesystem; Render's default filesystem is ephemeral. Use object storage for images before relying on uploads or deploying multiple instances. [Render disks and filesystem behavior](https://render.com/docs/disks).

The Vercel proxy keeps API requests same-origin in the browser and avoids third-party-cookie behavior between `vercel.app` and `onrender.com`. The backend still verifies the browser's exact Vercel origin using `CORS_ORIGINS`; it does not use wildcard CORS.
