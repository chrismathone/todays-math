/**
 * Optional production-mode leg of check-reasoning-bank-race, in its disposable
 * database. Use only an isolated build tree without a .env or real accounts.
 */
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { readdirSync, realpathSync } from "node:fs";
import { createServer } from "node:net";
import { join } from "node:path";
import { chromium, type APIResponse } from "playwright";
import type {
  ExamStudyCatalog,
  ExamStudyGeneration,
} from "@/contracts/examStudy.contract";

async function availablePort() {
  const probe = createServer();
  probe.listen(0, "127.0.0.1");
  await once(probe, "listening");
  const address = probe.address();
  assert.ok(address && typeof address !== "string");
  await new Promise<void>((resolve) => probe.close(() => resolve()));
  return address.port;
}

async function payload<T>(res: APIResponse, step: string): Promise<T> {
  if (!res.ok()) throw Error(`${step} · HTTP ${res.status()}`);
  return (await res.json()).data as T;
}

export async function testBuiltPractice(
  build: string,
  dbUrl: string,
  email: string,
  password: string,
) {
  const root = realpathSync(build);
  assert.equal(
    readdirSync(root).some((name) =>
      /^\.env(?:\.(?:production|local)(?:\.local)?)?$/.test(name),
    ),
    false,
  );
  const target = new URL(dbUrl);
  assert.equal(target.hostname, "localhost");
  assert.equal(target.username, "qa_local");
  assert.match(
    target.searchParams.get("host") ?? "",
    /^\/(?:private\/)?tmp\/math-bank-[a-zA-Z0-9]+$/,
  );
  const port = await availablePort();
  const origin = `http://127.0.0.1:${port}`;
  const server = spawn(
    process.execPath,
    [
      join(root, "node_modules/next/dist/bin/next"),
      "start",
      "--hostname",
      "127.0.0.1",
      "--port",
      String(port),
    ],
    {
      cwd: root,
      stdio: ["ignore", "pipe", "pipe"],
      env: {
        NODE_ENV: "production",
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        LANG: "en_US.UTF-8",
        NEXT_TELEMETRY_DISABLED: "1",
        DATABASE_URL: dbUrl,
        DIRECT_URL: dbUrl,
        AUTH_SECRET: randomUUID() + randomUUID(),
        AUTH_URL: origin,
        NEXTAUTH_URL: origin,
        AUTH_TRUST_HOST: "true",
      },
    },
  );
  let browser;
  try {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(
        () => reject(Error("빌드 서버 시작 시간 초과")),
        30000,
      );
      server.once("exit", () => {
        clearTimeout(timer);
        reject(Error("빌드 서버 종료"));
      });
      server.stdout.on("data", (chunk) => {
        if (String(chunk).includes("Ready in")) {
          clearTimeout(timer);
          resolve();
        }
      });
      server.stderr.on("data", (chunk) => {
        const matches = String(chunk).match(
          /(?:[A-Za-z]+Error|AUTH_[A-Z]+|P\d{4}|Error: [^:\n]{1,50})/g,
        );
        if (matches) console.log("Next", matches.slice(0, 3));
      });
    });
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      viewport: { width: 1440, height: 980 },
      serviceWorkers: "block",
    });
    await context.route("**/*", (route) =>
      new URL(route.request().url()).origin === origin
        ? route.continue()
        : route.abort(),
    );
    const page = await context.newPage();
    page.on("pageerror", (e) => console.log("Browser", e.name));
    await page.goto(origin + "/login", { waitUntil: "networkidle" });
    await page.locator("input[name=email]").fill(email);
    await page.locator("input[name=password]").fill(password);
    await page.locator("button[type=submit]").first().click();
    await page.waitForURL(
      (u) => u.origin === origin && u.pathname !== "/login",
      { timeout: 15000 },
    );
    console.log("로그인 검증 완료");
    const request = context.request;
    const api = origin + "/api/exam/practice";
    const headers = { Origin: origin };
    const records = [];
    const labels = [
      "제곱근의 뜻과 성질",
      "무리수와 실수",
      "근호를 포함한 식의 계산",
    ];
    let expected = 0;
    let sample: ExamStudyGeneration | undefined;
    for (const course of [
      "초3",
      "초4",
      "초5",
      "초6",
      "중1",
      "중2",
      "중3",
    ] as const) {
      const catalog = await payload<ExamStudyCatalog>(
        await request.get(api, { params: { course } }),
        course + " 목록",
      );
      const rows = catalog.families.filter(
        (f) => f.practiceGroup === "reasoning",
      );
      assert.ok(rows.length >= 20);
      assert.ok(rows.every((f) => f.course === course && f.concepts?.length));
      if (course === "중3")
        expected = rows.filter((f) =>
          labels.includes(f.unitSections[0]),
        ).length;
      const ids = new Set<string>();
      for (let i = 0; i < rows.length; i += 30) {
        const familyIds = rows.slice(i, i + 30).map((f) => f.id);
        const data = {
          course,
          format: "서술형",
          count: familyIds.length,
          maxPerFamily: 1,
          seed: 234517,
          familyIds,
        };
        const generated = await payload<ExamStudyGeneration>(
          await request.post(api, { headers, data, timeout: 45000 }),
          course + " 생성",
        );
        assert.equal(generated.manifestVersion, catalog.manifestVersion);
        const delivered = generated.questions.map((q) => q.familyId);
        assert.deepEqual(
          familyIds.filter((id) => !delivered.includes(id)),
          [],
          course + " 검증 누락",
        );
        assert.equal(generated.questions.length, familyIds.length);
        for (const q of generated.questions) {
          assert.ok(
            q.rubric?.revision === 2 &&
              q.solution.length &&
              (!q.figureSpec || q.figureSvg?.includes("<svg")),
          );
          assert.equal(ids.has(q.familyId), false);
          ids.add(q.familyId);
        }
        const resolved = await payload<{ digest: string }>(
          await request.post(api + "/resolve", {
            headers,
            data: {
              recipe: generated.recipe,
              expectedDigest: generated.digest,
            },
            timeout: 45000,
          }),
          course + " 출력",
        );
        assert.equal(resolved.digest, generated.digest);
        if (course === "초4") sample = generated;
      }
      records.push([course, ids.size]);
      console.log("빌드 재생", course, ids.size);
    }
    assert.ok(sample);
    const adoption = origin + "/api/problems/reasoning/adopt";
    const selected = sample.questions.slice(0, 2);
    const data = {
      recipe: sample.recipe,
      itemIds: selected.map((q) => q.id),
      expectedDigest: sample.digest,
    };
    for (const created of [selected.length, 0]) {
      const result = await payload<{ created: number; existing: number }>(
        await request.post(adoption, { headers, data }),
        "검수 대기 보관",
      );
      assert.equal(result.created, created);
      assert.equal(result.existing, selected.length - created);
    }
    const params = new URLSearchParams({ grade: "중3" });
    for (const name of labels)
      params.append("lesson", "1. 실수와 그 계산::" + name);
    await page.goto(origin + "/exam/practice?" + params.toString());
    const batchIds = new Set<string>();
    const sizes = [];
    for (let n = 0; n < expected; n += 30) {
      const size = Math.min(30, expected - n);
      await page
        .getByRole("button", {
          name: n === 0 ? "30문항 골고루" : `새 유형 ${size}개만 선택`,
          exact: true,
        })
        .click();
      const done = page.waitForResponse(
        (r) => r.url() === api && r.request().method() === "POST",
      );
      await page
        .getByRole("button", { name: "연습 문제 만들기", exact: true })
        .click();
      const output = (await (await done).json()).data as ExamStudyGeneration;
      assert.equal(output.questions.length, size);
      for (const q of output.questions) {
        assert.equal(batchIds.has(q.familyId), false);
        assert.ok(labels.includes(q.unitSections[0]));
        batchIds.add(q.familyId);
      }
      sizes.push(size);
      await page
        .getByRole("heading", { name: `만든 연습 ${size}문항`, exact: true })
        .waitFor();
      for (const w of [390, 1440]) {
        await page.setViewportSize({ width: w, height: 942 });
        await page.evaluate(async () => {
          await document.fonts.ready;
        });
        assert.equal(await page.locator(".katex-error").count(), 0);
        assert.equal(
          await page.evaluate(
            () => document.documentElement.scrollWidth > innerWidth + 1,
          ),
          false,
        );
      }
    }
    assert.equal(batchIds.size, expected);
    console.log({
      records,
      adopted: selected.length,
      sizes,
      distinct: batchIds.size,
    });
  } finally {
    try {
      await browser?.close();
    } finally {
      if (server.exitCode === null && server.signalCode === null) {
        const exit = once(server, "exit");
        server.kill("SIGTERM");
        await exit;
      }
    }
  }
}
