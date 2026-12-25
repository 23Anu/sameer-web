# Sameer Owner Admin

A school transport demo with fictional schools, staff, buses and expenses. The owner dashboard shows school allocations, fleet costs and a preview of accounting entries. It does not connect to live GPS, payroll or Tally.

## Running the demo

Use a Netlify Functions environment with the routing in `netlify.toml`. The entry point is `/owner-admin`. Opening a static HTML file alone will not run sign-in.

Configure `OWNER_DEMO_PASSWORD` (at least 16 characters) and `OWNER_SESSION_SECRET` (32 random bytes encoded as 64 hexadecimal characters) in the server environment. Keep both values out of source control. The dashboard stays locked if either setting is missing or invalid.

## Source layout

- `lib/` contains the login and dashboard templates, fictional sample data and server-side session checks.
- `lib/payload.mjs` bundles the templates and sample data for the functions. Keep the three string exports in sync when editing the source files.
- `public/` contains static assets. Only use fictional information in this demo. Browser-local edits do not sync to an operational system.
