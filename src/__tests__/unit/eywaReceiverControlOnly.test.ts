// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  token: null as string | null,
  inbox: [] as { eventId: string; payload: unknown; status: string }[],
  audits: [] as { action: string; details: Record<string, unknown> }[],
  snapshot: false,
}));
const bindingId = "60000000-0000-4000-8000-000000000001";
const tenantId = "60000000-0000-4000-8000-000000000002";
const binding = () => ({
  id: bindingId,
  mode: "active",
  retiredAt: null,
  leaseToken: state.token,
  contentGeneration: BigInt(0),
  leaseUntil: state.token ? new Date(Date.now() + 60_000) : null,
});
vi.mock("server-only", () => ({}));
vi.mock("@/lib/learn/bulkStudentAccounts", () => ({
  autoIssueBindingStudentAccounts: vi.fn(async () => ({ issued: 0 })),
}));
vi.mock("@/lib/eywa/managedAccounts", () => ({
  applyManagedControl: vi.fn(async () => null),
  lockBinding: vi.fn(async () => binding()),
  reconcileManagedAccounts: vi.fn(async () => undefined),
}));
vi.mock("@/lib/eywa/managedRelations", () => ({
  applyEywaRelations: vi.fn(async () => ({
    applied: true,
    conflicts: [],
    deferredStudents: 58,
    unresolvedProgress: 370,
  })),
}));
vi.mock("@/lib/eywa/managedTransport", () => ({
  bindingConfig: vi.fn(() => ({ bindingId })),
  checkedBinding: vi.fn(async () => ({ id: bindingId, tenantId })),
  fetchControl: vi.fn(async () => ({
    control: { enabled: true, healthy: true, mode: "active" },
    started: new Date(),
  })),
  fetchSnapshot: vi.fn(async () => {
    if (!state.snapshot) throw new Error("snapshot fetched");
    return {
      manifest: {
        snapshotId: "80000000-0000-4000-8000-000000000001",
        contentGeneration: "5",
        control: { mode: "active", enabled: true, healthy: true },
      },
      pages: [],
      started: new Date(),
    };
  }),
}));
vi.mock("@/lib/eywa/sync-contract", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  validateCompleteSnapshot: vi.fn(() => ({})),
}));
vi.mock("@/lib/eywa/managedPolicy", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  controlOrderError: vi.fn(() => null),
}));
const tx = {
  eywaBinding: {
    update: vi.fn(async ({ data }) => {
      if ("leaseToken" in data) state.token = data.leaseToken;
    }),
  },
  eywaInbox: {
    update: vi.fn(async ({ where, data }) => {
      const row = state.inbox.find((r) => r.eventId === where.eventId)!;
      row.status = data.status;
    }),
    updateMany: vi.fn(async ({ where, data }) => {
      const row = state.inbox.find((r) => r.eventId === where.eventId);
      if (row) row.status = data.status;
      return { count: row ? 1 : 0 };
    }),
  },
  eywaManagedAccount: { count: vi.fn(async () => 0) },
  accountAuditLog: {
    findFirst: vi.fn(async () => state.audits.at(-1) ?? null),
    create: vi.fn(async ({ data }) => {
      state.audits.push(data);
    }),
  },
};
vi.mock("@/lib/db", () => ({
  db: {
    $transaction: async (run: (t: typeof tx) => unknown) => run(tx),
    eywaInbox: {
      findMany: async () => state.inbox.filter((r) => r.status === "received"),
      findUnique: vi.fn(
        async ({ where }) =>
          state.inbox.find((r) => r.eventId === where.eventId) ?? null,
      ),
      findUniqueOrThrow: async ({ where }: { where: { eventId: string } }) => ({
        ...state.inbox.find((r) => r.eventId === where.eventId)!,
        bindingId,
        bodyHash: "",
      }),
      create: vi.fn(async ({ data }) => {
        state.inbox.push({ ...data, status: "received" });
      }),
    },
    eywaBinding: {
      updateMany: async () => {
        state.token = null;
      },
    },
  },
}));
import { processBinding } from "@/lib/eywa/managedReceiver";
import { fetchSnapshot } from "@/lib/eywa/managedTransport";
import { reconcileManagedAccounts } from "@/lib/eywa/managedAccounts";
import { autoIssueBindingStudentAccounts } from "@/lib/learn/bulkStudentAccounts";

const event = (n: number, kind: "reconcile" | "content" | "security") => ({
  eventId: `70000000-0000-4000-8000-00000000000${n}`,
  status: "received",
  payload: {
    schemaVersion: 2,
    eventId: `70000000-0000-4000-8000-00000000000${n}`,
    bindingId,
    tenantId,
    sourceEpoch: "70000000-0000-4000-8000-000000000009",
    securityRevision: "1",
    tenantRevocationGeneration: "1",
    occurredAt: "2026-12-03T08:00:00.000Z",
    kind,
    entityType: kind === "reconcile" ? "control_digest" : "content_dirty",
    entityId: null,
  },
});
beforeEach(() => {
  vi.clearAllMocks();
  state.token = null;
  state.audits = [];
  state.snapshot = false;
});

it("answers a batch of only 30-minute reconcile checks without fetching the full snapshot", async () => {
  state.inbox = [event(1, "reconcile"), event(2, "reconcile")];
  const result = await processBinding(bindingId);
  expect(fetchSnapshot).not.toHaveBeenCalled();
  expect(reconcileManagedAccounts).toHaveBeenCalledTimes(1);
  expect(autoIssueBindingStudentAccounts).not.toHaveBeenCalled();
  expect(result.results.map((r) => r.status)).toEqual(["applied", "applied"]);
});

it.each(["content", "security"] as const)(
  "still fetches the snapshot when the batch carries a %s change",
  async (kind) => {
    state.inbox = [event(1, "reconcile"), event(2, kind)];
    await processBinding(bindingId);
    expect(fetchSnapshot).toHaveBeenCalledTimes(1);
  },
);

it("records the same relation review only once across syncs", async () => {
  state.snapshot = true;
  state.inbox = [event(1, "content")];
  await processBinding(bindingId);
  state.inbox = [event(2, "content")];
  await processBinding(bindingId);
  expect(state.audits).toHaveLength(1);
  expect(state.audits[0]).toMatchObject({
    action: "eywa.relation_conflicts",
    details: { deferredStudents: 58, unresolvedProgress: 370 },
  });
});

it("does not try to insert an event it already holds when eywa re-sends it", async () => {
  state.inbox = [{ ...event(1, "content"), status: "conflict" }];
  const { db } = await import("@/lib/db");
  const raw = JSON.stringify(state.inbox[0].payload);
  const { receiveEvent } = await import("@/lib/eywa/managedReceiver");
  const result = await receiveEvent(raw, bindingId).catch((e) => e);
  expect(
    (db as unknown as { eywaInbox: { create: ReturnType<typeof vi.fn> } })
      .eywaInbox.create,
  ).not.toHaveBeenCalled();
  expect(result).toBeDefined();
});
