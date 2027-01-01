/* Song requests from musicalsummaries.com, kept in our own store (Netlify Blobs, "requests"). No form service.
   POST  title, about, style, typed=1   one request. Nothing about the visitor is read or kept.
   GET   [?days=7]                      counts for the weekly report. Names that visitors typed themselves are only
                                        counted, unless the request carries "Authorization: Bearer <REQUESTS_KEY>". */
import { getStore } from "@netlify/blobs";
import { randomUUID } from "node:crypto";
import earlier from "../earlier.mjs";

const SITES = ["https://musicalsummaries.com", "https://www.musicalsummaries.com"];
const LIMITS = { title: 200, about: 200, style: 60 };
let store = () => getStore({ name: "requests", consistency: "strong" });
export const _setStore = (s) => { store = () => s; };

const clean = (v, n) => String(v ?? "").normalize("NFC").replace(/[\p{Cc}\p{Cf}\s]+/gu, " ").trim().slice(0, n);
const same = (s) => s.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f'\u2019]/g, "").replace(/[^\p{L}\p{N}]+/gu, " ").replace(/^ ?(the|an?) /, "").trim();

async function save(req) {
  if (+req.headers.get("content-length") > 4000) return [413, { error: "Too long" }];
  const body = await req.text();
  if (body.length > 4000) return [413, { error: "Too long" }];
  const f = new URLSearchParams(body), row = { at: new Date().toISOString() };
  for (const k in LIMITS) row[k] = clean(f.get(k), LIMITS[k]);
  if (!row.title) return [400, { error: "No title" }];
  if (f.get("typed") === "1") row.typed = true;
  await store().setJSON(`${row.at}-${randomUUID()}`, row);
  return [201, { saved: true }];
}

export function summarize(rows, { days = 7, all = false, now = Date.now() } = {}) {
  const since = new Date(now - days * 864e5).toISOString(), by = new Map(), typed = { total: 0, recent: 0 };
  for (const r of rows) {
    const fresh = r.at >= since ? 1 : 0;
    if (r.typed && !all) { typed.total++; typed.recent += fresh; continue; }
    const k = `${same(r.title)}|${same(r.about)}`, x = by.get(k) || { title: r.title, about: r.about, total: 0, recent: 0, last: "", styles: {} };
    x.total++; x.recent += fresh; if (r.at > x.last) x.last = r.at;
    if (r.style) x.styles[r.style] = (x.styles[r.style] || 0) + 1;
    by.set(k, x);
  }
  const requests = [...by.values()].sort((a, b) => b.total - a.total || b.recent - a.recent || b.last.localeCompare(a.last));
  return { days, total: rows.length, recent: rows.filter((r) => r.at >= since).length, ...(all ? {} : { typed_in: typed }), requests };
}

async function report(req) {
  const key = process.env.REQUESTS_KEY, all = !!key && req.headers.get("authorization") === `Bearer ${key}`;
  const days = Math.min(3650, Math.max(1, parseInt(new URL(req.url).searchParams.get("days"), 10) || 7));
  const s = store(), { blobs } = await s.list(), rows = [...earlier];
  for (let i = 0; i < blobs.length; i += 50) rows.push(...(await Promise.all(blobs.slice(i, i + 50).map((b) => s.get(b.key, { type: "json" })))).filter(Boolean));
  return [200, summarize(rows, { days, all })];
}

export default async (req) => {
  const from = req.headers.get("origin"), ours = SITES.includes(from);
  const headers = { "content-type": "application/json", "cache-control": "no-store", "x-robots-tag": "noindex", vary: "Origin", ...(ours && { "access-control-allow-origin": from }) };
  const say = ([status, body]) => new Response(JSON.stringify(body), { status, headers });
  try {
    if (req.method === "POST") return say(ours ? await save(req) : [403, { error: "Requests come from musicalsummaries.com" }]);
    if (req.method === "GET") return say(await report(req));
    return say([405, { error: "Method not allowed" }]);
  } catch (e) { console.error(e); return say([500, { error: "Not saved" }]); }
};

/* at most 20 calls a minute from one address */
export const config = { path: "/api/requests", rateLimit: { windowLimit: 20, windowSize: 60, aggregateBy: ["ip", "domain"] } };
