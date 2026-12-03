// @vitest-environment node
import { beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({
  token: null as string | null,
  inbox: [] as { eventId: string; payload: unknown; status: string }[],
}));
const bindingId = "60000000-0000-4000-8000-000000000001";
const tenantId = "60000000-0000-4000-8000-000000000002";
const binding = () => ({
  id: bindingId,
  mode: "active",
  retiredAt: null,
  leaseToken: state.token,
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
  applyEywaRelations: vi.fn(),
}));
vi.mock("@/lib/eywa/managedTransport", () => ({
  bindingConfig: vi.fn(() => ({ bindingId })),
  checkedBinding: vi.fn(async () => ({ id: bindingId, tenantId })),
  fetchControl: vi.fn(async () => ({
    control: { enabled: true, healthy: true, mode: "active" },
    started: new Date(),
  })),
  fetchSnapshot: vi.fn(async () => {
    throw new Error("snapshot fetched");
  }),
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
};
vi.mock("@/lib/db", () => ({
  db: {
    $transaction: async (run: (t: typeof tx) => unknown) => run(tx),
    eywaInbox: {
      findMany: async () => state.inbox.filter((r) => r.status === "received"),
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
