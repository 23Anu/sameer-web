# Sameer Owner Admin

A school transport demo with fictional schools, staff, buses and expenses. The owner dashboard shows school allocations, fleet costs and a preview of accounting entries. It does not connect to live GPS, payroll or Tally.

## Vercel import

Import `main` with **Other** as the framework and the repository root (`./`) as the project directory. Leave build and install commands unset. The output directory is `public` as specified by `vercel.json`. Keep `api/` and `lib/` outside that directory. Set the two server variables below before deploying. Open `/` to reach `/owner-admin` and use the demo ID shown on the login screen.

Use a plan eligible for your intended audience. Vercel Hobby is restricted to personal, noncommercial use. Protect preview deployments and restrict access where applicable.

## Netlify

Use a Netlify Functions environment with the routing in `netlify.toml`. The entry point is `/owner-admin`. Opening a static HTML file alone will not run sign-in.

## Server settings

Configure `OWNER_DEMO_PASSWORD` (at least 16 characters) and `OWNER_SESSION_SECRET` (32 random bytes encoded as 64 hexadecimal characters) in the server environment. Keep both values out of source control. The dashboard stays locked if either setting is missing or invalid.

Use separate random values for each deployment. Sessions use host-bound, signed HTTPS cookies for 15 minutes. Logout clears the browser cookie. A copied session remains valid until expiry or key rotation. Login throttling is per function instance and can reset on cold starts. Use platform-level rate limits for shared access. The source and fictional examples are public. Never put private data here.

## Source layout

- `api/owner.mjs` adapts Vercel requests to the shared handler. Netlify uses `netlify/functions/`.

- `lib/` contains the login and dashboard templates, fictional sample data and server-side session checks.
- `lib/payload.mjs` bundles the templates and sample data for the functions. Keep the three string exports in sync when editing the source files.
- `public/` contains static assets. Only use fictional information in this demo. Browser-local edits do not sync to an operational system.
