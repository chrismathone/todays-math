// @vitest-environment node
import { randomUUID } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const fixture = vi.hoisted(() => ({
  id: "00000000-0000-4000-8000-000000000001",
  tenantId: "00000000-0000-4000-8000-000000000002",
  branchId: "00000000-0000-4000-8000-000000000003",
  epoch: "00000000-0000-4000-8000-000000000004",
  sourceId: "00000000-0000-4000-8000-000000000005",
  userId: "00000000-0000-4000-8000-000000000006",
  origin: "https://math.example.test",
  sourceOrigin: "https://eywa.example.test",
}));
const mocks = vi.hoisted(() => ({
  auth: vi.fn(),
  signIn: vi.fn(),
  handoffCreate: vi.fn(),
  handoffFind: vi.fn(),
  handoffConsume: vi.fn(),
  mapping: vi.fn(),
  lockBinding: vi.fn(),
  assertion: vi.fn(),
}));

vi.mock("server-only", () => ({}));
vi.mock("@/lib/auth", () => ({ auth: mocks.auth, signIn: mocks.signIn }));
vi.mock("@/lib/errorLog/withErrorLog", () => ({
  withErrorLog: (_path: string, handler: unknown) => handler,
}));
vi.mock("@/lib/db", () => {
  const client = {
    eywaSsoHandoff: {
      create: mocks.handoffCreate,
      findFirst: mocks.handoffFind,
      findUnique: mocks.handoffFind,
      updateMany: mocks.handoffConsume,
    },
    eywaManagedAccount: {
      findFirst: mocks.mapping,
      findUnique: mocks.mapping,
      findUniqueOrThrow: mocks.mapping,
    },
    user: {
      findUniqueOrThrow: vi.fn(async () => ({
        id: fixture.userId,
        name: "선생님",
        email: "teacher@example.test",
        role: "director",
        authSource: "eywa",
        approvalStatus: "approved",
        branchId: fixture.branchId,
        branchRole: "teacher",
        isAdmin: false,
        isSuperAdmin: false,
      })),
    },
    eywaSsoUse: { create: vi.fn() },
    accountAuditLog: { create: vi.fn() },
  };
  return {
    db: {
      ...client,
      $transaction: (fn: (tx: typeof client) => unknown) => fn(client),
    },
  };
});
vi.mock("@/lib/eywa/managedTransport", () => ({
  bindingConfig: () => config,
  checkedBinding: mocks.lockBinding,
  fetchControl: async () => ({ control: {}, started: Date.now() }),
  sourceRequest: mocks.assertion,
}));
vi.mock("@/lib/eywa/managedAccounts", () => ({
  lockBinding: mocks.lockBinding,
  applyManagedControl: vi.fn(),
  enqueueManagedReconcile: vi.fn(),
  reconcileManagedAccounts: vi.fn(),
  managedLoginAllowed: vi.fn(async () => true),
}));
vi.mock("@/lib/eywa/managedProvisioning", () => ({
  provisionAutomaticBinding: vi.fn(),
}));

import { GET as callback } from "@/app/api/sso/eywa/v2/callback/route";
import { POST as complete } from "@/app/api/sso/eywa/v2/complete/route";
import { GET as start } from "@/app/api/sso/eywa/v2/start/route";
import {
  authorizeManagedSso,
  EYWA_V2_COOKIE,
  EYWA_V2_TICKET,
  getPendingSsoSwitch,
} from "@/lib/eywa/managedSso";
import { signAssertion, type BindingConfig } from "@/lib/eywa/sync-contract";

const config: BindingConfig = {
  bindingId: fixture.id,
  tenantId: fixture.tenantId,
  targetBranchId: fixture.branchId,
  sourceBaseUrl: fixture.sourceOrigin,
  targetBaseUrl: fixture.origin,
  keyId: "fixture",
  controlSecret: "c".repeat(32),
  webhookSecret: "w".repeat(32),
  ssoSecret: "s".repeat(32),
};

type Handoff = {
  id: string;
  bindingId: string;
  stateHash: string;
  verifierHash: string;
  expiresAt: Date;
  consumedAt: Date | null;
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.stubEnv("AUTH_URL", fixture.origin);
  mocks.auth.mockResolvedValue(null);
  mocks.signIn.mockImplementation(async (_provider, { ticket }) => {
    const user = await authorizeManagedSso(ticket);
    if (!user) throw new Error("Invalid ticket");
    return user;
  });
  mocks.lockBinding.mockResolvedValue({
    id: fixture.id,
    mode: "active",
    enabled: true,
    healthy: true,
    tenantId: fixture.tenantId,
    targetBranchId: fixture.branchId,
    sourceEpoch: fixture.epoch,
    securityRevision: BigInt(1),
    tenantRevocationGeneration: BigInt(0),
    leaseExpiresAt: new Date(Date.now() + 60_000),
  });
  mocks.mapping.mockResolvedValue({
    userId: fixture.userId,
    currentUserId: fixture.userId,
    status: "confirmed",
    bindingId: fixture.id,
    sourceEpoch: fixture.epoch,
    blockReasons: [],
    tenantRevocationGeneration: BigInt(0),
    accountRevocationGeneration: BigInt(0),
    leaseExpiresAt: new Date(Date.now() + 60_000),
  });
  mocks.assertion.mockImplementation(async () => {
    const iat = Math.floor(Date.now() / 1000);
    return {
      assertion: signAssertion(
        {
          iss: "aywa",
          aud: "todays-math",
          bindingId: fixture.id,
          tenantId: fixture.tenantId,
          sourceEpoch: fixture.epoch,
          sub: fixture.sourceId,
          email: "eywa@example.test",
          name: "선생님",
          securityRevision: "1",
          tenantRevocationGeneration: "0",
          accountRevocationGeneration: "0",
          iat,
          exp: iat + 60,
          jti: randomUUID(),
        },
        config,
      ),
    };
  });

  const handoffs = new Map<string, Handoff>();
  mocks.handoffCreate.mockImplementation(async ({ data }) => {
    const row = { ...data, consumedAt: null };
    handoffs.set(row.id, row);
    return row;
  });
  mocks.handoffFind.mockImplementation(async ({ where }) => {
    const row = handoffs.get(where.id);
    return where.consumedAt === null && row?.consumedAt ? null : row;
  });
  mocks.handoffConsume.mockImplementation(async ({ where, data }) => {
    const row = handoffs.get(where.id);
    if (
      !row ||
      row.consumedAt ||
      row.expiresAt <= where.expiresAt.gt ||
      (where.stateHash && where.stateHash !== row.stateHash) ||
      (where.verifierHash && where.verifierHash !== row.verifierHash) ||
      (where.bindingId && where.bindingId !== row.bindingId)
    )
      return { count: 0 };
    Object.assign(row, data);
    return { count: 1 };
  });
});

afterEach(() => vi.unstubAllEnvs());

const startPath = "/api/sso/eywa/v2/start";
const callbackPath = "/api/sso/eywa/v2/callback";
const completePath = "/api/sso/eywa/v2/complete";
const location = (response: Response) => response.headers.get("location");

async function begin(entry?: string) {
  const url = new URL(startPath, fixture.origin);
  url.searchParams.set("bindingId", fixture.id);
  if (entry) url.searchParams.set("entry", entry);
  const response = await start(new NextRequest(url));
  const source = new URL(location(response)!);
  expect(source.origin).toBe(fixture.sourceOrigin);
  expect(source.searchParams.has("entry")).toBe(false);
  const callbackUrl = new URL(callbackPath, fixture.origin);
  callbackUrl.searchParams.set("bindingId", fixture.id);
  callbackUrl.searchParams.set("code", "fixture-code-for-auto-login");
  callbackUrl.searchParams.set("state", source.searchParams.get("state")!);
  const cookie = response.cookies.get(EYWA_V2_COOKIE)!.value;
  return { callbackUrl, cookie };
}

function finishCallback(url: URL, cookie: string) {
  return callback(
    new NextRequest(url, {
      headers: { cookie: `${EYWA_V2_COOKIE}=${cookie}` },
    }),
  );
}

function finishSwitch(
  ticket: string,
  confirm: "yes" | "no",
  origin = fixture.origin,
) {
  return complete(
    new NextRequest(new URL(completePath, fixture.origin), {
      method: "POST",
      headers: { origin, cookie: `${EYWA_V2_TICKET}=${ticket}` },
      body: new URLSearchParams({ confirm, entry: "studio" }),
    }),
  );
}

describe("managed SSO entry", () => {
  it.each([
    ["studio", "/studio#studio"],
    ["concept-blank-records", "/concept-blank/records"],
    ["exam-analysis", "/#examAnalysis"],
    [undefined, "/?entry=login"],
    ["https://outside.example/studio", "/?entry=login"],
  ])(
    "uses the validated start entry %s after sign-in",
    async (entry, destination) => {
      const { callbackUrl, cookie } = await begin(entry);
      callbackUrl.searchParams.set("entry", "studio");
      const res = await finishCallback(callbackUrl, cookie);
      expect(location(res)).toBe(`${fixture.origin}${destination}`);
      expect(res.cookies.get(EYWA_V2_COOKIE)?.maxAge).toBe(0);
      expect(mocks.signIn).toHaveBeenCalledTimes(1);
      expect(await mocks.signIn.mock.results[0].value).toMatchObject({
        id: fixture.userId,
      });
    },
  );

  it.each([
    [{ user: { id: "other-account" } }, "studio", "/studio#studio"],
    [
      { user: { id: "other-account" } },
      "concept-blank-records",
      "/concept-blank/records",
    ],
    [{ student: { accountId: "student-account" } }, "studio", "/studio#studio"],
    [{ user: { id: "other-account" } }, undefined, "/?entry=login"],
  ])(
    "preserves switch confirmation for %j with entry %s",
    async (session, entry, destination) => {
      mocks.auth.mockResolvedValue(session);
      const { callbackUrl, cookie } = await begin(entry);
      const res = await finishCallback(callbackUrl, cookie);
      expect(location(res)).toBe(`${fixture.origin}/account/eywa-switch`);
      expect(mocks.signIn).not.toHaveBeenCalled();
      const ticket = res.cookies.get(EYWA_V2_TICKET)!.value;
      expect(await getPendingSsoSwitch(ticket)).toMatchObject({
        sourceName: "선생님",
      });
      expect(
        (await finishSwitch(ticket, "yes", "https://outside.example")).status,
      ).toBe(403);
      const switched = await finishSwitch(ticket, "yes");
      expect(location(switched)).toBe(`${fixture.origin}${destination}`);
      expect(switched.headers.get("set-cookie")).toContain("Max-Age=0");
      expect(location(await finishSwitch(ticket, "yes"))).toBe(
        `${fixture.origin}/login?eywa=retry`,
      );
    },
  );

  it("keeps cancellation and candidate confirmation on their existing paths", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "other-account" } });
    const { callbackUrl, cookie } = await begin("studio");
    const res = await finishCallback(callbackUrl, cookie);
    const ticket = res.cookies.get(EYWA_V2_TICKET)!.value;
    expect(location(await finishSwitch(ticket, "no"))).toBe(
      `${fixture.origin}/login?eywa=retry`,
    );
    mocks.mapping.mockResolvedValue({
      id: "candidate-id",
      status: "candidate",
    });
    const next = await begin("studio");
    const candidate = await finishCallback(next.callbackUrl, next.cookie);
    expect(location(candidate)).toBe(
      `${fixture.origin}/account/eywa-managed?candidate=candidate-id`,
    );
    expect(candidate.cookies.get(EYWA_V2_TICKET)).toBeUndefined();
    expect(mocks.signIn).not.toHaveBeenCalled();
  });

  it("requires the original handshake and switch ticket to carry the entry", async () => {
    mocks.auth.mockResolvedValue({ user: { id: "other-account" } });
    const { callbackUrl, cookie } = await begin();
    const handshake = JSON.parse(Buffer.from(cookie, "base64url").toString());
    handshake.handle += ".studio";
    const changedCookie = Buffer.from(JSON.stringify(handshake)).toString(
      "base64url",
    );
    expect(location(await finishCallback(callbackUrl, changedCookie))).toBe(
      `${fixture.origin}/login?eywa=retry`,
    );
    const res = await finishCallback(callbackUrl, cookie);
    const ticket = res.cookies.get(EYWA_V2_TICKET)!.value;
    expect(location(await finishSwitch(`${ticket}.studio`, "yes"))).toBe(
      `${fixture.origin}/login?eywa=retry`,
    );
    expect(location(await finishSwitch(ticket, "yes"))).toBe(
      `${fixture.origin}/?entry=login`,
    );
  });
});
