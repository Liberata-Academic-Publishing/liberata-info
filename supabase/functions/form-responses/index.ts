// Gives the team's Google Sheet every response to the site's two forms.
//
// The sheet's own script (google-sheets/form-responses/Code.gs) calls this every
// few minutes and adds the rows it does not have yet. It asks for everything
// each time, so an outage on either side delays a response and never loses one.
//
// The answer is personal data, so only the sheet may have it. Its script made a
// random key for itself and sends it as x-sheet-key; this function knows only
// that key's SHA-256. A fingerprint cannot be turned back into the key, so
// nothing in this file is secret. To replace the key, see the README.
const SHEET_KEY_SHA256 = "ff6e5a0c08fe9f0c36d40593253a360eadd51f46827d414445738e5cece555b4";

const TABLES = ["contact_messages", "beta_signups"];
const PAGE_SIZE = 1000;

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

// Reads until a page comes back empty: the API caps a page at a size this code
// cannot see, and stopping at a short page could drop the rest without a word.
async function readAll(table: string): Promise<unknown[]> {
  const key = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
  const rows: unknown[] = [];
  for (;;) {
    const query = `select=*&order=created_at,id&limit=${PAGE_SIZE}&offset=${rows.length}`;
    const res = await fetch(`${Deno.env.get("SUPABASE_URL")}/rest/v1/${table}?${query}`, {
      headers: { apikey: key, Authorization: `Bearer ${key}` },
    });
    if (!res.ok) throw new Error(`${table} answered ${res.status}`);
    const page: unknown[] = await res.json();
    if (page.length === 0) return rows;
    rows.push(...page);
  }
}

Deno.serve(async (req: Request) => {
  if (req.method !== "GET") {
    return new Response("Method not allowed", { status: 405 });
  }

  const key = req.headers.get("x-sheet-key");
  if (!key || (await sha256(key)) !== SHEET_KEY_SHA256) {
    return new Response("Unauthorized", { status: 401 });
  }

  try {
    const tables = await Promise.all(TABLES.map(readAll));
    return Response.json(
      Object.fromEntries(TABLES.map((table, i) => [table, tables[i]])),
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Could not read the form tables:", error);
    return new Response("Could not read the responses", { status: 502 });
  }
});
