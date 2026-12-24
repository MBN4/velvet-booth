import {fetchWith, nightly} from '../server/core.js';
import {database, files} from '../server/store.js';
import {setupPage} from '../server/pages.js';

const db = process.env.DATABASE_URL || process.env.POSTGRES_URL, env = {DB: db && database(db), FILES: files, INVITE_CODE: process.env.INVITE_CODE, MAX_GB_PER_HOST: process.env.MAX_GB_PER_HOST || '0.9'};
const missing = [!db && 'a Neon database', !process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID && 'a private Blob store', !process.env.INVITE_CODE && 'an INVITE_CODE'].filter(Boolean);
export default {async fetch(request) {
  if (missing.length) return new Response(setupPage(missing), {status: 503, headers: {'content-type': 'text/html;charset=utf-8', 'cache-control': 'no-store'}});
  if (new URL(request.url).pathname === '/api/cron') { if (process.env.CRON_SECRET && request.headers.get('authorization') !== 'Bearer ' + process.env.CRON_SECRET) return new Response('No', {status: 401}); await nightly(env); return new Response('Done'); }
  return fetchWith(request, env);
}};
