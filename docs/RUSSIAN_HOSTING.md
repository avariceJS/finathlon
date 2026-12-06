# Finathlon on Layero

The Russian site uses one Node.js 24 process. It serves the Vite build from `dist/` and handles `POST /api/admin-create-user` with the same authorization checks as the original Vercel function. The application still uses the existing Supabase Auth, Postgres and Storage services. Moving the web application does not move participant data.

## Release from main

The GitHub CI workflow verifies the pull request and tests the merged revision again. Only a successful push to `main` can run the Layero deployment job. It uploads the source directly to the configured project. Leave automatic builds of unreviewed branches disconnected from this production project.

Set the repository variable `LAYERO_PROJECT_ID` and the GitHub environment secret `LAYERO_TOKEN` in `layero-production`. Limit that environment to the `main` branch. The token needs read and deploy permissions. Do not put Supabase server credentials into Git or the browser bundle.

The Layero build needs `VITE_SUPABASE_URL` and the public `VITE_SUPABASE_KEY`. The user-creation handler also needs `SUPABASE_SERVICE_ROLE_KEY` at runtime. Supabase Auth must allow the new site's registration and password recovery redirects. Preserve the existing Vercel URLs during the transition.

## Verification

Build with the public Supabase configuration, then run `npm start`. On the deployed address, open a direct link to `/documents`, reload it and download a published document. Open the registration and login screens. Use an authorized test account for signed-in checks. An unauthenticated POST to `/api/admin-create-user` must return JSON and HTTP 401. A GET for a missing asset must return 404.

Check the HTML and its linked JavaScript on the public address from Russian networks, including the network where the problem was reported. Observe returned page content and the response from Supabase as well as the HTTP status. Keep the existing Vercel address available for rollback.
