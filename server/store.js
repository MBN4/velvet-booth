// The database (Neon Postgres) and file storage (a private Vercel Blob store), behind the few calls core.js needs.
import {neon} from '@neondatabase/serverless';
import {get, head, del, list, issueSignedToken} from '@vercel/blob';
import {handleUploadPresigned} from '@vercel/blob/client';
import schema from './schema.js';

export function database(url) {
  const sql = neon(url, {fullResults: true}); let ready = null;
  const dollars = q => { let n = 0; return q.replace(/\?(\d*)/g, (_, d) => '$' + (d || ++n)); };
  const tidy = r => { const nums = r.fields.filter(f => f.dataTypeID === 20 || f.dataTypeID === 1700).map(f => f.name); for (const row of r.rows) for (const k of nums) if (row[k] !== null) row[k] = Number(row[k]); return {results: r.rows, meta: {changes: r.rowCount ?? 0}}; };
  const make = () => sql.transaction(schema.map(s => sql.query(s))); // sets up an empty database; harmless when it is already there
  const open = () => ready ||= make().catch(() => new Promise(r => setTimeout(r, 400)).then(make)).catch(e => { ready = null; throw e; }); // two first visits at once can collide, so try twice
  const prepare = q => { const text = dollars(q); let args = []; const run = async () => { await open(); return tidy(await sql.query(text, args)); }; return {bind(...a) { args = a; return this; }, get raw() { return sql.query(text, args); }, run, all: run, async first() { return (await run()).results[0] || null; }}; };
  return {prepare, async batch(list) { await open(); return (await sql.transaction(list.map(s => s.raw))).map(tidy); }};
}

const at = key => (process.env.VERCEL_BLOB_API_URL ? process.env.VERCEL_BLOB_API_URL + '/' : '') + key; // the first part is only for tests
export const files = {
  async read(key, part) { // part: [first, last] byte
    const r = await get(at(key), {access: 'private', headers: part ? {range: `bytes=${part[0]}-${part[1]}`} : {}}); if (!r?.stream) return null; if (!part || r.headers.get('content-range')) return r.stream;
    let skip = part[0], left = part[1] - part[0] + 1; // storage sent the whole file, so cut out the part asked for
    return r.stream.pipeThrough(new TransformStream({transform(c, out) { if (skip >= c.length) { skip -= c.length; return; } const p = c.subarray(skip, skip + left); skip = 0; left -= p.length; if (p.length) out.enqueue(p); if (!left) out.terminate(); }}));
  },
  async info(key) { try { return await head(at(key)); } catch (e) { if (/not.?found|does not exist/i.test(e.message)) return null; throw e; } },
  remove: keys => keys.length ? del(keys.map(at)) : null,
  old: async cursor => list({limit: 500, cursor}),
  // lets one browser put one file of one type in one place, for ten minutes
  permit: (request, body, key, type, bytes) => handleUploadPresigned({request, body, webhookPublicKey: 'not used', getSignedToken: async pathname => { if (pathname !== key) throw new Error('wrong place'); return {token: await issueSignedToken({pathname, operations: ['put'], allowedContentTypes: [type], maximumSizeInBytes: bytes, validUntil: Date.now() + 6e5}), urlOptions: {allowOverwrite: true}}; }}),
};
