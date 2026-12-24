// Runs the function under Node with stand-ins for Deno and the database API.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { transformWithOxc } from "vite";
import { beforeEach, expect, it, vi } from "vitest";

const KEY = "a-key-only-the-sheet-has";
let handler, tables, pageCap;

beforeEach(async () => {
  tables = { contact_messages: [{ id: "c1" }], beta_signups: [{ id: "b1" }] };
  pageCap = 1000;
  vi.stubGlobal("Deno", { env: { get: (name) => ({ SUPABASE_URL: "https://db.example", SUPABASE_SERVICE_ROLE_KEY: "service" })[name] }, serve: (fn) => { handler = fn; } });
  vi.stubGlobal("fetch", vi.fn(async (url) => {
    const { pathname, searchParams } = new URL(url);
    const rows = tables[pathname.split("/").pop()];
    if (!rows) return new Response("", { status: 500 });
    const from = Number(searchParams.get("offset"));
    return Response.json(rows.slice(from, from + Math.min(pageCap, Number(searchParams.get("limit")))));
  }));
  const source = readFileSync(`${import.meta.dirname}/index.ts`, "utf8")
    .replace(/SHEET_KEY_SHA256 = ".*"/, `SHEET_KEY_SHA256 = "${createHash("sha256").update(KEY).digest("hex")}"`);
  const { code } = await transformWithOxc(source, "index.ts");
  new Function(code)();
});

const ask = (headers = { "x-sheet-key": KEY }, method = "GET") => handler(new Request("https://fn.example", { method, headers }));

it("gives the sheet every response from both forms", async () => {
  const res = await ask();
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("no-store");
  expect(await res.json()).toEqual(tables);
});

it("refuses anyone without the key, before it reads a row", async () => {
  expect((await ask({})).status).toBe(401);
  expect((await ask({ "x-sheet-key": "" })).status).toBe(401);
  expect((await ask({ "x-sheet-key": "guess" })).status).toBe(401);
  expect((await ask(undefined, "POST")).status).toBe(405);
  expect(fetch).not.toHaveBeenCalled();
});

it("keeps reading when the database gives smaller pages than it asked for", async () => {
  tables.contact_messages = Array.from({ length: 2500 }, (_, i) => ({ id: i }));
  pageCap = 400;
  expect((await (await ask()).json()).contact_messages).toHaveLength(2500);
});

it("answers with an error, not a partial list, when a table cannot be read", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  delete tables.beta_signups;
  const res = await ask();
  expect(res.status).toBe(502);
  expect(await res.text()).not.toContain("beta_signups");
});
