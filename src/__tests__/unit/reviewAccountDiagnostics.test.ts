// @vitest-environment node
import { expect, it } from "vitest";
import { SetupError } from "../../../scripts/qa/review-account/credentials";
import {
  atSetupStep,
  readDatabaseTarget,
  setupFailureMessage,
} from "../../../scripts/qa/review-account/diagnostics";

const dsn =
  "postgresql://fake-user:sandbox-pass@db.example.test:5432/review%20db";
const target = { hostname: "db.example.test", database: "review db" };

it("returns only host and database, with the default or a sufficient explicit pool", () => {
  for (const query of [
    "",
    "?connection_limit=2",
    "?connection_limit=03&schema=staging",
    "?schema=staging",
  ])
    expect(readDatabaseTarget(dsn + query, true)).toEqual(target);
  expect(readDatabaseTarget(dsn + "?connection_limit=1", false)).toEqual(
    target,
  );
});

it.each(["0", "1", "-1", "", "1.5", "bad"])(
  "rejects an insufficient or invalid connection limit (%j) before apply",
  (limit) => {
    expect(() =>
      readDatabaseTarget(dsn + "?connection_limit=" + limit, true),
    ).toThrow("connection_limit가 2 이상");
  },
);

it("uses only the failed stage and safe error fields for unexpected errors", async () => {
  const raw = Object.assign(new Error(dsn), {
    name: "PrismaClientKnownRequestError",
    code: "P2028",
  });
  await expect(
    atSetupStep("로그인", () => Promise.reject(raw)),
  ).rejects.toThrow(/^로그인 · PrismaClientKnownRequestError · P2028$/u);
  expect(setupFailureMessage(new SetupError("안전한 안내"))).toBe(
    "안전한 안내",
  );
  const unsafe = Object.assign(new Error(dsn), { name: dsn, code: dsn });
  expect(setupFailureMessage(unsafe)).toBe("준비 · Error");
});
