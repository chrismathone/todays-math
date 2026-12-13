import { afterEach, expect, it, vi } from "vitest";
import { createWatchReporter } from "@/components/learn/watchEvidenceReporter";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it("이어 보기의 첫 재생 전 버퍼링은 빼고 재생 중 버퍼링은 보낸다", async () => {
  vi.useFakeTimers();
  const sent: unknown[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init: RequestInit) => {
      if (path.endsWith("/sessions"))
        return Response.json({ data: { id: "세션" } });
      const body = JSON.parse(String(init.body));
      sent.push(body);
      return Response.json({ data: { sequence: body.sequence } });
    }),
  );
  const reporter = createWatchReporter({
    source: "list",
    lectureId: "강의",
    providerVideoId: "영상",
  });
  reporter.start();
  reporter.report("buffering", 0, 1);
  reporter.report("buffering", 39, 1);
  reporter.report("playing", 39, 1);
  reporter.report("buffering", 42, 1);
  await vi.advanceTimersByTimeAsync(0);
  expect(sent).toMatchObject([
    { kind: "playing", positionMs: 39_000, sequence: 1 },
    { kind: "buffering", positionMs: 42_000, sequence: 2 },
  ]);
});

it("실패한 순번을 다시 보내고 숨김과 종료도 순서대로 확인받는다", async () => {
  vi.useFakeTimers();
  const sent: { kind: string; sequence: number; keepalive: boolean }[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init: RequestInit) => {
      if (path.endsWith("/sessions"))
        return Response.json({ data: { id: "세션" } });
      const body = JSON.parse(String(init.body));
      sent.push({
        kind: body.kind,
        sequence: body.sequence,
        keepalive: init.keepalive === true,
      });
      if (sent.length === 1) throw new Error("통신 실패");
      return Response.json({ data: { sequence: body.sequence } });
    }),
  );
  const reporter = createWatchReporter({
    source: "list",
    lectureId: "강의",
    providerVideoId: "영상",
  });
  reporter.report("playing", 0, 1);
  await vi.advanceTimersByTimeAsync(0);
  reporter.report("hidden", 5, 1, true);
  reporter.report("ended", 10, 1);
  reporter.close();
  await vi.advanceTimersByTimeAsync(0);
  expect(sent).toEqual([
    { kind: "playing", sequence: 1, keepalive: false },
    { kind: "playing", sequence: 1, keepalive: true },
    { kind: "hidden", sequence: 2, keepalive: true },
    { kind: "ended", sequence: 3, keepalive: true },
  ]);
});
