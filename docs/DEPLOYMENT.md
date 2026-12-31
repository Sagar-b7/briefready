# Deploy BriefReady

Use the same GitHub repository and production branch `main` for both services. Finish the five merges before connecting the hosts. The browser calls Render directly over HTTPS. The only Vercel environment variable needed is the public Render origin.

## 1. Create and seed the database

This example uses a separate TiDB Cloud Starter database. Standard MySQL 8 with a trusted TLS certificate also works. Use a new database for this project. Avoid reusing another application's schema or credentials.

1. Open [TiDB Cloud](https://tidbcloud.com/), create or select your instance, then open **Connect** and select its public connection. Copy the host, port, full username including any prefix, and password. Allow your setup machine and Render service outbound IPs if your database has network restrictions.
2. From the complete repository root in Windows PowerShell, run the commands below. Skip the copy if a private .env already exists. Use a fresh clone if uncertain.

```powershell
npm.cmd ci --prefix server
Copy-Item .env.example .env
notepad.exe .env
```

3. In the local .env, set these values. Replace everything in angle brackets. Quote values containing spaces or # in the .env file. Use a dedicated developer email that has never registered as a customer.

```dotenv
DB_HOST=<host only, no protocol or port>
DB_PORT=4000
DB_USER=<full username>
DB_PASSWORD="<database password>"
DB_NAME=briefready
DB_SSL=true
DB_CREATE=true
DEV_NAME="BriefReady Owner"
DEV_EMAIL=<developer login email>
DEV_PASSWORD="<unique long developer password>"
```

Use the actual port shown under Connect. If your user cannot create databases, create the database once in the provider console and set DB_CREATE=false. Save and close the file. Keep NODE_ENV unset locally. Generate a private deployment secret separately in your own terminal.

```powershell
git check-ignore .env
npm.cmd run db:init
npm.cmd run db:seed
git status --short
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Expect .env to be ignored, successful table creation, and a developer creation or existing developer message. The final command prints a secret for JWT_SECRET. Keep it private. The database holds the password hash. Changing DEV_PASSWORD later does not reset an existing account. The seed adds two demo portfolio entries to an empty portfolio. The initializer creates missing tables and does not upgrade older schemas.

## 2. Deploy the API on Render

In [Render](https://dashboard.render.com/), create a **Web Service** from the GitHub repository. Choose the Node runtime, branch main and a unique service name. Select the Free instance if appropriate. For manual setup use these fields.

| Field | Value |
| --- | --- |
| Root Directory | `server` |
| Build Command | `npm ci --omit=dev` |
| Start Command | `npm start` |
| Health Check Path | `/api/health` |
| Node version | Set NODE_VERSION to `24` |
| NODE_ENV | `production` |
| DB_HOST, DB_PORT, DB_USER, DB_PASSWORD, DB_NAME, DB_SSL | Same connection as step 1. Enter raw values without dotenv quotes. Use true for TiDB TLS. |
| JWT_SECRET | Private random value generated in step 1 |
| CLIENT_ORIGIN | Temporarily `https://placeholder.invalid` until step 4, or your exact known production Vercel origin |

Render supplies PORT. Leave DEV_EMAIL and DEV_PASSWORD off the host. Leave LLM_PROVIDER and LLM_API_KEY unset for the local extractor. Optional provider keys belong only on Render. If using the included render.yaml through **Blueprint** instead, create just one service, check the database name and port, and fill the prompted fields. The Blueprint generates JWT_SECRET.

Open the service's actual HTTPS URL followed by `/api/health`. Require **both** `ok: true` and `database.connected: true` before testing accounts. The public API can report ok with an unavailable database. Save the HTTPS origin without a trailing slash or /api.

## 3. Deploy the web app on Vercel

Use [Vercel New Project](https://vercel.com/new) and import the same repository. Choose the production branch main. Link the correct GitHub account to the Vercel owner. Hobby has restrictions on private repository collaboration and deployment authors. Have the project owner perform the final reviewed merge and import. If a team restriction remains, use a supported collaboration setup. Preserve all author identities and keep private code private.

| Field | Value |
| --- | --- |
| Framework preset | Vite |
| Root Directory | `client` |
| Node.js | 24.x |
| Install command | `npm ci` |
| Build command | `npm run build` |
| Output directory | `dist` |
| VITE_API_ORIGIN | Actual Render HTTPS origin from step 2, for Production. Add a separate preview value if building previews. |

Deploy and copy the stable Vercel production origin. Every VITE_ value is public in the built bundle. The app adds /api itself. If the URL changes, update VITE_API_ORIGIN and rebuild. The included client/vercel.json handles deep links.

## 4. Connect and verify

On Render replace CLIENT_ORIGIN with the exact Vercel production origin, including https:// and no path. Save and redeploy. For an additional trusted domain use a comma-separated list of exact origins. A preview has its own origin. Keep previews off production data unless intentionally allowed.

Open /try on the Vercel site and use the clothing example. In the browser Network panel, verify POST to the Render host at /api/analyse returns 200. Refresh /try. Register a new customer, create a project, and open /developer-login in a second browser session with the seeded credentials. Check the same project is visible. Follow the [acceptance checklist](ACCEPTANCE.md) through export and reapproval.

| Symptom | Check |
| --- | --- |
| First request is slow | A free Render service can sleep after 15 idle minutes. Open /api/health and allow it to wake up. |
| Public demo works but accounts give 503 | Verify the database user, TLS, network access and initialized users table. Recheck /api/health. |
| Browser CORS error | Compare the browser origin with Render CLIENT_ORIGIN, including https and the exact hostname. |
| API returns HTML or a 404 | VITE_API_ORIGIN should contain only the Render origin. Redeploy the Vercel build after correcting it. |
| Refresh fails on a dashboard | Check the Vercel root is client and vercel.json is present. |
| Developer login fails | Verify the seed ran against the same DB_NAME and use /developer-login. Customer registration creates a different role. |
| Git push rejected | Check collaborator access and sign in to your own GitHub account. Fetch changes and review conflicts before retrying. Never force push main. |

## Reference documentation

- [Render web services](https://render.com/docs/web-services) and [free service behavior](https://render.com/docs/free)
- [Vercel Vite deep links](https://vercel.com/docs/frameworks/frontend/vite), [collaboration](https://vercel.com/docs/deployments/troubleshoot-project-collaboration) and [Vite environment values](https://vite.dev/guide/env-and-mode)
- [TiDB Cloud public endpoints](https://docs.pingcap.com/tidbcloud/connect-via-standard-connection-serverless/) and [TLS](https://docs.pingcap.com/tidbcloud/secure-connections-to-serverless-clusters/)
