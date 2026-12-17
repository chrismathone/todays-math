import { z } from "zod";
import type { Credentials } from "../review-account/credentials";
import { TimingError } from "./prod-timing-options";

const issueSchema = z.object({
  error: z.object({
    code: z.string().regex(/^[A-Z_]+$/),
    details: z
      .object({
        issues: z.array(
          z.object({ code: z.string().regex(/^[a-zA-Z0-9_-]{1,100}$/) }),
        ),
      })
      .optional(),
  }),
});

export type Measurement = {
  startedAt: string;
  gapMs: number | null;
  elapsedMs: number;
  status: number | null;
  error?: "aborted" | "timeout" | "network";
  code?: string;
  issues?: string[];
};

type Reply = { measurement: Measurement; json: unknown };

export function timingHttp(origin: string, transport = fetch) {
  const cookies = new Map<string, string>();
  let lastRequestEnd: number | null = null;
  async function call(
    path: string,
    init: RequestInit = {},
    timeoutMs = 310_000,
  ): Promise<Reply> {
    const target = new URL(path, origin);
    if (target.origin !== origin || target.username || target.password)
      throw new TimingError("다른 주소로 인증 요청을 보낼 수 없습니다.");
    const headers = new Headers(init.headers);
    if (init.method && init.method !== "GET") headers.set("origin", origin);
    if (cookies.size)
      headers.set(
        "cookie",
        [...cookies].map(([key, value]) => `${key}=${value}`).join("; "),
      );
    const deadline = AbortSignal.timeout(timeoutMs);
    const signal = init.signal
      ? AbortSignal.any([init.signal, deadline])
      : deadline;
    const started = performance.now();
    const measurement: Measurement = {
      startedAt: new Date().toISOString(),
      gapMs:
        lastRequestEnd === null ? null : Math.round(started - lastRequestEnd),
      elapsedMs: 0,
      status: null,
    };
    try {
      const response = await transport(target, {
        ...init,
        headers,
        redirect: "manual",
        signal,
      });
      measurement.status = response.status;
      for (const cookie of response.headers.getSetCookie()) {
        const pair = cookie.split(";", 1)[0];
        const equal = pair.indexOf("=");
        if (equal < 1) continue;
        const name = pair.slice(0, equal);
        const value = pair.slice(equal + 1);
        if (value) cookies.set(name, value);
        else cookies.delete(name);
      }
      const json: unknown = await response
        .json()
        .catch(() => signal.throwIfAborted());
      if (!response.ok) {
        const issue = issueSchema.safeParse(json);
        if (issue.success) {
          measurement.code = issue.data.error.code;
          measurement.issues = issue.data.error.details?.issues.map(
            ({ code }) => code,
          );
        }
      }
      return { measurement, json };
    } catch {
      measurement.error = init.signal?.aborted
        ? "aborted"
        : deadline.aborted
          ? "timeout"
          : "network";
      return { measurement, json: null };
    } finally {
      lastRequestEnd = performance.now();
      measurement.elapsedMs = Math.round(lastRequestEnd - started);
    }
  }

  async function hasTeacher(id: string) {
    const session = await call("/api/auth/session", {}, 20_000);
    const parsed = z
      .object({ user: z.object({ id: z.uuid() }) })
      .safeParse(session.json);
    return parsed.success && parsed.data.user.id === id;
  }

  async function authenticate(teacher: Credentials["teacher"]) {
    const csrf = await call("/api/auth/csrf", {}, 20_000);
    const token = z
      .object({ csrfToken: z.string().min(1) })
      .safeParse(csrf.json);
    if (token.success) {
      await call(
        "/api/auth/callback/credentials",
        {
          method: "POST",
          headers: {
            "content-type": "application/x-www-form-urlencoded",
            "x-auth-return-redirect": "1",
          },
          body: new URLSearchParams({
            email: teacher.login,
            password: teacher.password,
            csrfToken: token.data.csrfToken,
            callbackUrl: origin,
          }),
        },
        35_000,
      );
      if (await hasTeacher(teacher.id)) return "http" as const;
    }

    cookies.clear();
    const { launchExportBrowser } = await import("@/lib/export/pdfServer");
    const browser = await launchExportBrowser();
    try {
      const page = await browser.newPage();
      await page.setRequestInterception(true);
      page.on("request", (request) => {
        const url = new URL(request.url());
        void (
          url.origin === origin || url.protocol === "data:"
            ? request.continue()
            : request.abort()
        ).catch(() => {});
      });
      await page.goto(origin + "/login", {
        waitUntil: "domcontentloaded",
        timeout: 30_000,
      });
      await page.waitForSelector('form input[type="password"]', {
        timeout: 20_000,
      });
      await page.type(
        'form input:not([type="password"]):not([type="hidden"])',
        teacher.login,
      );
      await page.type('form input[type="password"]', teacher.password);
      const signedIn = page.waitForResponse(
        (response) =>
          response.url() === origin + "/api/auth/callback/credentials",
        { timeout: 25_000 },
      );
      await Promise.all([signedIn, page.click('form button[type="submit"]')]);
      for (const cookie of await browser.cookies()) {
        if (cookie.domain.replace(/^\./, "") === new URL(origin).hostname)
          cookies.set(cookie.name, cookie.value);
      }
    } finally {
      await browser.close().catch(() => undefined);
    }
    if (await hasTeacher(teacher.id)) return "chromium" as const;
    throw new TimingError("검수 교사 로그인 또는 세션 확인에 실패했습니다.");
  }
  return { call, authenticate };
}
