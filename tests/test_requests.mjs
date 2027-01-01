/* Checks the song request service against a store in memory. Run: npm install && npm test */
import assert from "node:assert/strict";
import handler, { _setStore, summarize } from "../netlify/functions/requests.mjs";
import earlier from "../netlify/earlier.mjs";

const m = new Map();
_setStore({ setJSON: async (k, v) => void m.set(k, v), list: async () => ({ blobs: [...m.keys()].map((key) => ({ key })) }), get: async (k) => m.get(k) });
const U = "https://service.test/api/requests", OURS = { origin: "https://musicalsummaries.com" };
const post = (d, headers = OURS) => handler(new Request(U, { method: "POST", headers, body: new URLSearchParams(d) }));
const get = (q = "", headers = {}) => handler(new Request(U + q, { headers })).then((r) => r.json());

let r = await post({ title: " Dune\n ", about: "Movie, 2021", style: "Jazz", email: "x@example.com" });
assert.equal(r.status, 201); assert.equal(r.headers.get("access-control-allow-origin"), OURS.origin);
assert.deepEqual(Object.keys([...m.values()][0]), ["at", "title", "about", "style"], "only these four are kept");
assert.equal([...m.values()][0].title, "Dune");
assert.equal((await post({ title: "  " })).status, 400);
assert.equal((await post({ title: "x".repeat(5000) })).status, 413);
assert.equal((await post({ title: "Dune" }, { origin: "https://elsewhere.test" })).status, 403);
assert.equal((await post({ title: "Dune" }, {})).status, 403);
assert.equal((await handler(new Request(U, { method: "DELETE" }))).status, 405);
assert.equal(m.size, 1, "refused requests are not kept");

await post({ title: "The dune", about: "Movie, 2021" }); await post({ title: "Dune", about: "Frank Herbert" });
await post({ title: "my private words", typed: 1 }); await post({ title: "Ω".repeat(300) });
assert.equal([...m.values()].at(-1).title.length, 200);
let s = await get();
assert.equal(s.total, 5 + earlier.length);
assert.deepEqual([s.requests[0].title, s.requests[0].total, s.requests[0].styles], ["Dune", 2, { Jazz: 1 }], "one title and kind is one line");
assert.equal(s.typed_in.total, 1); assert.ok(!JSON.stringify(s).includes("private"), "typed names stay out of the public count");
process.env.REQUESTS_KEY = "test-only";
assert.ok(!JSON.stringify(await get("", { authorization: "Bearer wrong" })).includes("private"));
assert.ok(JSON.stringify(await get("", { authorization: "Bearer test-only" })).includes("private"));
s = summarize(earlier, { now: Date.parse("2027-03-01") }); assert.deepEqual([s.total, s.recent], [3, 0]);

_setStore({ setJSON: async () => { throw new Error("store is down (expected in this test)"); } });
assert.equal((await post({ title: "Dune" })).status, 500, "a failed save must not look like a success");
console.log("OK");
