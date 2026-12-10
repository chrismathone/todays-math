import { describe, expect, it } from "vitest";
import { webcrypto } from "node:crypto";
import { DEV_RANDOM_UUID_POLYFILL } from "@/lib/devRandomUuidPolyfill";

function run(crypto: unknown) {
  const globalThisStub = { crypto };
  new Function("globalThis", DEV_RANDOM_UUID_POLYFILL)(globalThisStub);
  return globalThisStub.crypto as { randomUUID?: () => string };
}

describe("개발 서버 HTTP 출처의 crypto.randomUUID 채우기", () => {
  it("randomUUID 가 없으면 getRandomValues 로 v4 UUID 를 만든다", () => {
    const crypto = run({
      getRandomValues: (a: Uint8Array) => webcrypto.getRandomValues(a),
    });
    expect(typeof crypto.randomUUID).toBe("function");
    const ids = new Set(
      Array.from({ length: 200 }, () => crypto.randomUUID!()),
    );
    expect(ids.size).toBe(200);
    for (const id of ids)
      expect(id).toMatch(
        /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/,
      );
  });

  it("이미 있으면 건드리지 않는다", () => {
    const own = () => "own";
    const crypto = run({ randomUUID: own, getRandomValues: () => undefined });
    expect(crypto.randomUUID).toBe(own);
  });

  it("crypto 가 없거나 getRandomValues 가 없으면 아무것도 안 한다", () => {
    expect(() => run(undefined)).not.toThrow();
    expect(run({}).randomUUID).toBeUndefined();
  });
});
