// Every handler under /api/admin must turn away anyone who is not an active admin.
// Uses fake secrets and a fake Prisma, so it never touches the real database.
import assert from "node:assert/strict";
import { globSync } from "node:fs";
import path from "node:path";
import jwt from "jsonwebtoken";
import { NextRequest } from "next/server";

process.env.SECRET_KEY_JWT = "test-access";

const users: Record<string, { id: string; level: string; status: string; email: string; fullname: string; password: string }> = {};
for (const [id, level, status] of [
  ["user", "user", "ACTIVE"],
  ["admin", "admin", "ACTIVE"],
  ["demoted", "user", "ACTIVE"],
  ["suspended", "admin", "SUSPENDED"],
  ["boss", "superadmin", "ACTIVE"],
]) users[id] = { id, level, status, email: `${id}@example.com`, fullname: id, password: `hash-${id}` };

const writes: string[] = [];
const user = {
  findUnique: async ({ where }: { where: { id: string } }) => users[where.id] ?? null,
  update: async ({ where }: { where: { id: string } }) => (writes.push(where.id), users[where.id]),
};
// Anything else a handler reaches means it got past the guard
const reached = new Proxy({}, { get: (_, key) => { throw new Error(`guard passed: prisma.${String(key)}`); } });
(globalThis as Record<string, unknown>).prisma = new Proxy({ user }, {
  get: (target, key) => (key === "user" ? target.user : reached),
});

const sign = (id: string, level: string, secret = "test-access", stamp?: string) =>
  jwt.sign({ id, level, ...(stamp && { stamp }) }, secret, { issuer: "CTRL Spark", expiresIn: "1h" });
const call = (handler: CallableFunction, method: string, token?: string, id = "x", body: unknown = {}) =>
  handler(
    new NextRequest("http://localhost/api/admin", {
      method,
      headers: token ? { authorization: `Bearer ${token}` } : {},
      ...(method === "GET" ? {} : { body: JSON.stringify(body) }),
    }),
    { params: Promise.resolve({ id }) },
  ) as Promise<Response>;

async function main() {
  const denied: [string, string | undefined, number][] = [
    ["no token", undefined, 401],
    ["forged signature", sign("admin", "admin", "wrong"), 401],
    ["unsigned token", jwt.sign({ id: "admin", level: "admin" }, "", { algorithm: "none", issuer: "CTRL Spark" }), 401],
    ["regular user", sign("user", "user"), 403],
    ["demoted admin", sign("demoted", "admin"), 401],
    ["suspended admin", sign("suspended", "admin"), 401],
    ["deleted admin", sign("gone", "admin"), 401],
    ["password changed since login", sign("admin", "admin", "test-access", "old-stamp"), 401],
  ];
  let handlers = 0;
  for (const file of globSync("src/app/api/admin/**/route.ts")) {
    const route = await import(path.resolve(file));
    for (const method of ["GET", "POST", "PUT", "PATCH", "DELETE"]) {
      if (!route[method]) continue;
      handlers++;
      for (const [who, token, status] of denied)
        assert.equal((await call(route[method], method, token)).status, status, `${method} ${file}: ${who}`);
    }
  }
  assert.ok(handlers >= 20, `only ${handlers} handlers found`);

  // A plain admin must not be able to take over a superadmin through any field
  const { PUT } = await import(path.resolve("src/app/api/admin/users/[id]/route.ts"));
  for (const body of [{ password: "Newpass1!" }, { email: "x@example.com" }, { status: "SUSPENDED" }, { level: "user" }])
    assert.equal((await call(PUT, "PUT", sign("admin", "admin"), "boss", body)).status, 403, JSON.stringify(body));
  assert.equal((await call(PUT, "PUT", sign("admin", "admin"), "user", { level: "superadmin" })).status, 403);
  assert.deepEqual(writes, []);
  assert.equal((await call(PUT, "PUT", sign("admin", "admin"), "user", { fullname: "Ani" })).status, 200);
  assert.deepEqual(writes, ["user"]);

  // Session cookie: accepted, refused for writes coming from another site, and cleared on every 401
  const { requireAuth, passwordStamp } = await import(path.resolve("src/lib/jwt.ts"));
  const visitApi = (method: string, token: string, site = "same-origin") =>
    requireAuth(new NextRequest("http://localhost/api/x", { method, headers: { cookie: `token=${token}`, "sec-fetch-site": site } }));
  const good = sign("user", "user", "test-access", passwordStamp("hash-user"));
  assert.equal((await visitApi("POST", good)).id, "user");
  assert.equal((await visitApi("POST", good, "cross-site")).status, 403);
  const refused: Response = await visitApi("GET", sign("user", "user", "wrong"));
  assert.equal(refused.status, 401);
  assert.match(refused.headers.get("set-cookie") ?? "", /^token=;.*(Max-Age=0|1970)/i);

  // Pages: the proxy checks the signature, not only the contents
  const { proxy } = await import(path.resolve("src/proxy.ts"));
  const visit = (url: string, token?: string) => {
    const res: Response = proxy(new NextRequest(`http://localhost${url}`, { headers: token ? { cookie: `token=${token}` } : {} }));
    return res.headers.get("location") ?? "open";
  };
  for (const url of ["/admin", "/admin/users"]) {
    assert.match(visit(url), /\/auth\/login/);
    assert.match(visit(url, sign("admin", "admin", "wrong")), /\/auth\/login/);
    assert.equal(visit(url, sign("user", "user")), "http://localhost/");
    assert.equal(visit(url, sign("admin", "admin")), "open");
  }

  // A reset link must open for signed-in visitors too
  assert.equal(visit("/auth/reset-password?token=x", good), "open");
  assert.match(visit("/auth/login", good), /undangan-list/);

  const { nl2br } = await import(path.resolve("src/helper/text.ts"));
  assert.equal(nl2br("<img src=x onerror=alert(1)>\nhi"), "&lt;img src=x onerror=alert(1)&gt;<br>hi");
  console.log(`admin access ok (${handlers} handlers x ${denied.length} callers)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
