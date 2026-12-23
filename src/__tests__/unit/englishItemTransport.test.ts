// @vitest-environment node
/** 저장 뒤 분류를 어디로 보내나 — 스위치를 켜지 않은 개발 서버는 아무 데도 보내지 않는다. */
import { afterEach, expect, it, vi } from "vitest";

const calls = vi.hoisted(() => ({ api: vi.fn(), cli: vi.fn() }));
vi.mock("server-only", () => ({}));
vi.mock("@/lib/english/generate", async (original) => ({
  ...(await original<typeof import("@/lib/english/generate")>()),
  englishGenerationTransport: () => calls.api,
}));
vi.mock("@/lib/english/subscriptionTransport", () => ({
  createEnglishSubscriptionTransport: async () => ({ call: calls.cli }),
}));
import { englishItemClassifyTransport } from "@/lib/english/items/transport";

afterEach(() => vi.unstubAllEnvs());

it.each([
  ["production", "", "api"],
  // 운영은 개발 스위치를 읽지 않는다
  ["production", "cli", "api"],
  ["development", "api", "api"],
  ["development", "cli", "cli"],
  ["development", "", null],
] as const)("%s · «%s» → %s", async (mode, dev, expected) => {
  vi.stubEnv("NODE_ENV", mode);
  vi.stubEnv("ENGLISH_DEV_AI", dev);
  expect(await englishItemClassifyTransport()).toBe(
    expected ? calls[expected] : null,
  );
});
