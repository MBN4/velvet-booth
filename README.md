# Velvet photo booth (Vercel version)

The booth (`/booth/`), the host dashboard (`/host`) and the private guest pages behind each QR code (`/p/...`).

## Put it online

1. In Vercel: **Add New > Project**, and import this repository. Leave the build settings alone. Before you deploy, add an environment variable `INVITE_CODE` with a long made-up value. Only people who know it can create a host account.
2. Open the project's **Storage** tab. Create a **Blob** store with **private** access, and a **Neon** Postgres database. Connect both to this project.
3. Also add an environment variable `CRON_SECRET` with another long made-up value. It protects the nightly clean-up.
4. **Deployments > ... > Redeploy**, so the new settings are used. Until everything is there, the site says what is missing.
5. Open your address, choose **Create an account** and use your invite code. Create an event, choose **Connect a booth**, and type the code in the booth's Setup.

The database tables are created on the first visit. Tables, files and accounts are not removed when you redeploy.

## Settings

| Name | What it does |
| --- | --- |
| `INVITE_CODE` | Needed to create a host account |
| `CRON_SECRET` | Protects the nightly deletion of expired files |
| `MAX_GB_PER_HOST` | Online space for each host. 0.9 unless you change it; raise it if your Vercel plan has more storage |

## On your own computer

`npm install`, then `npm run dev` (nothing is kept). With that running, `npm test` runs the server checks, and `node test/visit.cjs` does a full visit in a browser (needs Playwright). Run one `npm run dev` per folder at a time.
