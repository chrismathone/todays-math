// @vitest-environment node
import { randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import { auditUnits } from "../../../scripts/qa/textbook-page-fill/auditCases";
import { timingHttp } from "../../../scripts/qa/textbook-page-fill/prod-timing-http";
import {
  parseTimingArgs,
  productionOrigin,
  selectTimingUnits,
  timingSample,
} from "../../../scripts/qa/textbook-page-fill/prod-timing-options";

it("uses both samples by default and parses loopback verification options", () => {
  expect(parseTimingArgs([])).toMatchObject({
    origin: productionOrigin,
    samples: ["g3-lecture", "g4-book"],
    runs: 1,
  });
  expect(
    parseTimingArgs([
      "--origin",
      "http://127.0.0.1:3251/",
      "--sample",
      "g4-book",
      "--runs",
      "2",
      "--cold-gap-min",
      "1.5",
      "--abort-test",
      "--abort-after-seconds",
      "2",
      "--credentials-file",
      "/tmp/local.json",
    ]),
  ).toMatchObject({
    origin: "http://127.0.0.1:3251",
    samples: ["g4-book"],
    runs: 2,
    gapMs: 90_000,
    abortTest: true,
    abortMs: 2_000,
  });
});

it.each([
  ["--origin", "https://today.aywa.co.kr.another.test"],
  ["--origin", "https://user:secret@today.aywa.co.kr"],
  ["--origin", "http://today.aywa.co.kr"],
  ["--credentials-file", "/tmp/injected.json"],
  ["--runs", "0"],
  ["--runs", "4"],
  ["--origin", "http://127.0.0.1:3000"],
  ["--sample", "anything"],
  ["--cold-gap-min", "-1"],
  ["--abort-after-seconds", "180"],
])("rejects unsafe or invalid arguments (%s)", (...args) => {
  expect(() => parseTimingArgs(args)).toThrow();
});

it.each([
  ["g3-lecture", 8],
  ["g4-book", 28],
] as const)(
  "keeps %s's three curriculum sections and count, while reporting fallbacks",
  (name, quota) => {
    const spec = timingSample(name);
    const units = auditUnits(spec.grade, 3).map((unit) => ({
      ...unit,
      id: randomUUID(),
      label: unit.section,
      problemCount: 50,
      conceptCount: 6,
    }));
    const exact = selectTimingUnits(spec, { units });
    expect(exact.request.problemCountPerUnit).toBe(quota);
    expect(exact.units.map(({ id }) => id)).toEqual(units.map(({ id }) => id));
    expect(exact.differences).toEqual([]);
    if (name === "g3-lecture") expect(exact.request.cast).toBeDefined();
    const fallback = selectTimingUnits(spec, { units: units.slice(0, 2) });
    expect(fallback.units).toHaveLength(2);
    expect(fallback.differences).toEqual(
      expect.arrayContaining(["소단원 3개 요청, 2개 선택"]),
    );
  },
);

it("keeps credentials, CSRF and cookies out of measurements and rejects off-origin requests", async () => {
  const origin = "http://127.0.0.1:3451";
  const teacher = {
    id: randomUUID(),
    login: "qa@example.test",
    password: "fixture-password",
  };
  const csrfToken = "fixture-csrf-token";
  const sessionToken = "fixture-session-token";
  const mock = vi.fn(async (target: URL, init: RequestInit) => {
    const headers = new Headers(init.headers);
    expect(init.redirect).toBe("manual");
    if (target.pathname.endsWith("/csrf"))
      return Response.json(
        { csrfToken },
        { headers: { "set-cookie": `csrf=${csrfToken}; HttpOnly` } },
      );
    if (target.pathname.endsWith("/credentials")) {
      expect(String(init.body)).toContain(teacher.password);
      expect(headers.get("cookie")).toContain(csrfToken);
      return new Response(null, {
        status: 302,
        headers: {
          "set-cookie": `session=${sessionToken}; HttpOnly`,
          location: "https://external.invalid",
        },
      });
    }
    expect(headers.get("cookie")).toContain(sessionToken);
    if (target.pathname.endsWith("/session"))
      return Response.json({ user: { id: teacher.id } });
    return Response.json(
      { ok: true },
      { headers: { "set-cookie": `session=${sessionToken}; HttpOnly` } },
    );
  });
  const client = timingHttp(origin, mock as unknown as typeof fetch);
  expect(await client.authenticate(teacher)).toBe("http");
  const reply = await client.call("/api/textbook/quick-create");
  for (const secret of [
    teacher.login,
    teacher.password,
    csrfToken,
    sessionToken,
  ])
    expect(JSON.stringify(reply.measurement).includes(secret)).toBe(false);
  expect(reply).not.toHaveProperty("headers");
  expect(
    new Headers(mock.mock.calls.at(-1)?.[1].headers).has("x-textbook-timing"),
  ).toBe(false);
  await expect(client.call("https://external.invalid/test")).rejects.toThrow();
  expect(mock).toHaveBeenCalledTimes(4);
});
