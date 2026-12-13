import { afterEach, beforeEach, expect, it, vi } from "vitest";
import {
  CLIENT_REPORT_FLUSH_MS,
  installClientErrorLog,
  reportClientError,
} from "@/lib/errorLog/clientReporter";
import { POST } from "@/app/api/logs/client/route";
import { errorLogRow } from "@/lib/errorLog/record";
import { scrubText } from "@/lib/errorLog/sanitize";

const { write } = vi.hoisted(() => ({
  write: vi.fn(
    async (batch: {
      data: { message: string | null; detail: string | null }[];
    }) => ({ count: batch.data.length }),
  ),
}));
vi.mock("@/lib/db", () => ({ db: { errorLog: { createMany: write } } }));
vi.mock("@/lib/auth", () => ({ auth: async () => null }));

const id = crypto.randomUUID();
const scan = `/concept-blank/scan?a=${id}&page=2&part=student#private-mark`;
const encoded = encodeURIComponent(scan);
const routes = [
  ["촬영", scan],
  [
    "로그인",
    "/login?callbackUrl=" + encodeURIComponent("https://math.example" + scan),
  ],
  ["첫 비밀번호", "/learn/password?returnTo=" + encoded],
  ["학생 로그인", "/learn/login?returnTo=" + encoded],
] as const;
const original = window.fetch;
let clear: () => void;
const bodies: string[] = [];
beforeEach(() => {
  vi.useFakeTimers();
  write.mockClear();
  bodies.length = 0;
  window.fetch = vi.fn(async (_url: RequestInfo | URL, init?: RequestInit) => {
    bodies.push(String(init?.body));
    return new Response(null, { status: 204 });
  });
  clear = installClientErrorLog();
});
afterEach(() => {
  clear();
  window.fetch = original;
  window.history.replaceState(null, "", "/");
  vi.useRealTimers();
});

function safe(value: unknown) {
  const text = JSON.stringify(value);
  expect(text.includes(id)).toBe(false);
  expect(
    /private-mark|callbackUrl=|returnTo=|\?a=|part=student|%3F|%253F/i.test(
      text,
    ),
  ).toBe(false);
}
it.each(routes)(
  "%s의 인라인 오류 파일명·스택·메시지를 전송 전에 정리한다",
  async (_, url) => {
    window.history.replaceState(null, "", url);
    const full = location.href;
    const error = new Error("문서 오류 " + full);
    error.stack =
      "Error: " +
      url +
      "\n at render (" +
      full +
      ":17:29)\n at run (/app.js:3:11)";
    window.dispatchEvent(
      new ErrorEvent("error", {
        filename: full,
        lineno: 17,
        colno: 29,
        error,
        message: error.message,
      }),
    );
    reportClientError({
      kind: "client-request-failed",
      message: "복귀 " + encodeURIComponent(url),
      detail: encodeURIComponent(encoded),
      request: { method: "GET", path: url, status: 409 },
    });
    await vi.advanceTimersByTimeAsync(CLIENT_REPORT_FLUSH_MS + 5);
    expect(bodies).toHaveLength(1);
    safe(bodies[0]);
    const events = JSON.parse(bodies[0]).events;
    expect(events[0].detail).toContain(url.split("?")[0] + ":17:29");
    expect(events[0].detail).toContain("/app.js:3:11");
    expect(events[0].message).toContain("문서 오류");
    await storeBody(bodies[0]);
  },
);
async function storeBody(body: string) {
  const response = await POST(
    new Request("https://math.example/api/logs/client", {
      method: "POST",
      body,
    }),
  );
  expect(response.status).toBe(204);
  expect(write).toHaveBeenCalledTimes(1);
  safe(write.mock.calls);
}
it.each(routes)(
  "%s의 구판 원문도 실제 저장 직전 한 건과 묶음 모두 보호한다",
  async (_, url) => {
    const full = "https://math.example" + url;
    const message = "예외 " + url + " 또는 " + encodeURIComponent(full);
    const detail = "at run (" + full + ":7:3)\n@ " + url + ":9:8";
    await storeBody(
      JSON.stringify({
        events: [
          {
            kind: "client-exception",
            message,
            detail,
            page: url,
            request: { path: full, status: 400 },
          },
        ],
      }),
    );
    const { row } = errorLogRow({
      source: "server",
      kind: "api-error",
      message,
      route: url,
      detail,
      context: {
        request: { path: full, callbackUrl: encoded },
        stack: encodeURIComponent(encoded),
      },
    });
    safe(row);
    expect(row.detail).toContain(url.split("?")[0] + ":7:3");
  },
);
it("질의 없는 주소·코드 줄·문장 부호와 다음 스택 줄은 남긴다", () => {
  const s = "왜 실패했나요? #3\n at main (/chunks/app.js:11:2)";
  expect(scrubText(s)).toBe(s);
  const line = '코드 /app.js#private-mark:7:2, "' + encoded + '"\n' + s;
  safe(scrubText(line));
  expect(scrubText(line)).toContain(s);
});
it("문장과 주소가 붙고 앞에 물음표가 있어도 뒤의 촬영 주소를 거른다", () => {
  safe(scrubText("왜?" + scan + " 주소?" + encodeURIComponent(encoded)));
});
it("복귀 화면을 떠날 때도 질의와 참조 주소를 보내지 않는다", () => {
  const beacon = vi.fn(() => true);
  vi.stubGlobal("navigator", { sendBeacon: beacon });
  const send = vi.fn(async () => new Response(null, { status: 204 }));
  clear();
  window.fetch = send;
  clear = installClientErrorLog();
  try {
    window.history.replaceState(null, "", routes[2][1]);
    reportClientError({
      kind: "client-exception",
      message: "오류 " + location.href,
      detail: scan,
    });
    window.dispatchEvent(new Event("pagehide"));
    expect(beacon).not.toHaveBeenCalled();
    expect(send).toHaveBeenCalledWith(
      "/api/logs/client",
      expect.objectContaining({
        referrerPolicy: "no-referrer",
        keepalive: true,
      }),
    );
    safe(send.mock.calls);
  } finally {
    vi.unstubAllGlobals();
  }
});

const stackWithLine = [
  "오류: 읽기",
  "    at fn (/_next/static/chunks/app.js?build=2:171)",
  "    at async open (" + scan + ":172)",
  "    at run (https://math.example" + scan + ":173:9)",
  "@https://math.example" + scan + ":174",
  "enter@/assets/app.js?build=2:175",
  "    at read (/assets/next.js:176:7)",
  "@ /assets/inline.js?rev=2:177",
].join("\n");
const ordinaryNumbers = [
  "조회 /assets/app.js?build=2:981",
  "주소 (https://math.example" + scan + ":982)",
  "/assets/app.js?id=983",
  "메일 안내 뒤에 @https://math.example/app.js?build=2:984",
  "일반 문장 at 테스트 (/assets/path.js?rev=1:985)",
  "https://who@math.example/app.js?id=4:986",
  "https://math.example/a.js?text=hello@world:987",
  "at https://math.example/a.js?text=file(4:988)",
  "at 화면 /assets/app.js?text=(복귀:989)",
].join("\n");
function assertStack(row: { message?: string | null; detail?: string | null }) {
  safe(row);
  expect(row.detail).toContain("at fn (/_next/static/chunks/app.js:171)");
  expect(row.detail).toContain("at async open (/concept-blank/scan:172)");
  expect(row.detail).toContain("/concept-blank/scan:173:9)");
  expect(row.detail).toContain("@https://math.example/concept-blank/scan:174");
  expect(row.detail).toContain("enter@/assets/app.js:175");
  expect(row.detail).toContain("at read (/assets/next.js:176:7)");
  expect(row.detail).toContain("@ /assets/inline.js:177");
  expect(row.message).toContain("조회 /assets/app.js");
  expect(row.message).not.toMatch(/98[1-9]/);
}
it("스택의 단독 줄 번호만 전송하고 일반 주소의 질의 끝 숫자는 남기지 않는다", async () => {
  reportClientError({
    kind: "client-exception",
    message: ordinaryNumbers,
    detail: stackWithLine,
  });
  await vi.advanceTimersByTimeAsync(CLIENT_REPORT_FLUSH_MS + 5);
  assertStack(JSON.parse(bodies[0]).events[0]);
  await storeBody(bodies[0]);
});
it("구판 전송 본문과 서버 직접 저장도 스택에만 질의 뒤 단독 줄 번호를 남긴다", async () => {
  const event = {
    kind: "client-exception",
    page: "/login",
    message: ordinaryNumbers,
    detail: stackWithLine,
  };
  await storeBody(JSON.stringify({ events: [event] }));
  assertStack(write.mock.calls[0][0].data[0]);
  assertStack(
    errorLogRow({
      source: "server",
      kind: "api-error",
      message: ordinaryNumbers,
      detail: stackWithLine,
    }).row,
  );
});
