// Who may open a private invitation: pnpm test:undangan-private
// Uses a fake secret and a fake Prisma, so it never touches the real database.
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

process.env.SECRET_KEY_JWT = "test-access";

const levels: Record<string, string> = { owner: "user", member: "user", stranger: "user", admin: "admin", suspended: "admin" };
const guests: Record<string, string> = { guestA: "A", guestB: "B" };
(globalThis as Record<string, unknown>).prisma = {
  user: {
    findUnique: async ({ where }: { where: { id: string } }) =>
      ({ level: levels[where.id], status: where.id === "suspended" ? "SUSPENDED" : "ACTIVE", password: "x" }),
  },
  tamu: {
    findFirst: async ({ where }: { where: { id: string; undanganId: string } }) =>
      guests[where.id] === where.undanganId ? { id: where.id } : null,
  },
  undanganCollaborator: {
    findFirst: async ({ where }: { where: { userId: string } }) => (where.userId === "member" ? { id: "c" } : null),
  },
};

const signedIn = (id: string, secret = "test-access") =>
  new Headers({ cookie: `token=${jwt.sign({ id, level: levels[id] }, secret, { issuer: "CTRL Spark" })}` });

async function main() {
  const { canViewUndangan } = await import("../src/lib/undangan-private");
  const A = { id: "A", userId: "owner", permalink: "romeo-juliet", isPrivate: true, theme: { componentName: "Theme1" } };
  const nobody = new Headers();
  const cases: [string, Promise<boolean>, boolean][] = [
    ["own guest", canViewUndangan(A, "guestA", nobody), true],
    ["guest of another invitation", canViewUndangan(A, "guestB", nobody), false],
    ["made-up guest id", canViewUndangan(A, "ngasal", nobody), false],
    ["demo link", canViewUndangan(A, "demo", nobody), false],
    ["no guest id", canViewUndangan(A, undefined, nobody), false],
    ["owner preview", canViewUndangan(A, "demo", signedIn("owner")), true],
    ["collaborator preview", canViewUndangan(A, "demo", signedIn("member")), true],
    ["admin preview", canViewUndangan(A, "demo", signedIn("admin")), true],
    ["other user", canViewUndangan(A, "demo", signedIn("stranger")), false],
    ["suspended admin", canViewUndangan(A, "demo", signedIn("suspended")), false],
    ["forged session", canViewUndangan(A, "demo", signedIn("owner", "wrong")), false],
    ["private mode off", canViewUndangan({ ...A, isPrivate: false }, "demo", nobody), true],
    ["old cache entry without the column", canViewUndangan({ ...A, isPrivate: undefined }, "demo", nobody), false],
    ["theme demo", canViewUndangan({ ...A, permalink: "theme1" }, "demo", nobody), true],
  ];
  for (const [who, result, expected] of cases) assert.equal(await result, expected, who);
  console.log(`undangan private ok (${cases.length} visitors)`);
}

main().catch((e) => { console.error(e); process.exit(1); });
