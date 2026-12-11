/**
 * 듣기평가 연습 — 학생 신호 훅(D-166 · listen-signals)의 브라우저 갈래. 검토 R10(화면이 가려지면 beacon 으로 먼저 보낸다 — 훅
 * 단 시험이 없었다) · S4(뒤로 가기 캐시에서 살아난 화면이 멈춘 기록기로 남는다).
 */
import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { practiceSignalPacketSchema } from "@/contracts/listeningPracticeSignals.contract";
import type { SignalTransport } from "@/components/learn/english-listening/practice/signalRecorder";
import { usePracticeSignals } from "@/components/learn/english-listening/practice/usePracticeSignals";

function fakeTransport() {
  const posts: string[] = [];
  const beacons: string[] = [];
  const transport: SignalTransport = {
    post: async (_url, body) => {
      posts.push(body);
      return { result: "ok", status: 200 };
    },
    beacon: (_url, body) => {
      beacons.push(body);
      return true;
    },
  };
  return { transport, posts, beacons };
}
const parsed = (body: string) =>
  practiceSignalPacketSchema.parse(JSON.parse(body));
let visibility: DocumentVisibilityState = "visible";
Object.defineProperty(document, "visibilityState", {
  configurable: true,
  get: () => visibility,
});
const pageEvent = (type: "pagehide" | "pageshow", persisted: boolean) => {
  const event = new Event(type);
  Object.defineProperty(event, "persisted", { value: persisted });
  return event;
};
const settle = () => act(() => new Promise((r) => setTimeout(r, 0)));
afterEach(() => {
  visibility = "visible";
});

const TARGET = {
  kind: "run" as const,
  id: "00000000-0000-4000-8000-000000000101",
  resume: false,
};

describe("신호 훅 — 브라우저 갈래", () => {
  it("R10 — 화면이 가려지면 모은 것을 beacon 으로 먼저 보내고(떠남 없이) 계속 적는다", async () => {
    const { transport, beacons, posts } = fakeTransport();
    const { result } = renderHook(() => usePracticeSignals(TARGET, transport));
    result.current.begin("question", 1);
    await settle(); // 화면 열기 꾸러미는 보통으로 나가 답을 받았다
    expect(parsed(posts[0]!).events.map((e) => e.type)).toEqual([
      "open",
      "device",
    ]);
    result.current.record({ type: "choose", choice: 2 });
    visibility = "hidden";
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    expect(beacons).toHaveLength(1);
    expect(parsed(beacons[0]!).events.map((e) => e.type)).toEqual([
      "choose",
      "hidden",
    ]);
    visibility = "visible";
    act(() => {
      document.dispatchEvent(new Event("visibilitychange"));
    });
    result.current.record({ type: "confirm", choice: 2 });
    result.current.flush();
    await settle();
    const last = parsed(posts.at(-1)!);
    expect(last.events.map((e) => e.type)).toEqual(["visible", "confirm"]);
  });

  it("S4 — 뒤로 가기 캐시에서 살아나면 새 화면으로 다시 적는다(열기 back_forward · 이어 하기)", async () => {
    const { transport, beacons, posts } = fakeTransport();
    const { result } = renderHook(() => usePracticeSignals(TARGET, transport));
    act(() => {
      window.dispatchEvent(pageEvent("pagehide", true));
    });
    const left = parsed(beacons.at(-1)!);
    expect(left.events.at(-1)).toMatchObject({
      type: "leave",
      via: "pagehide",
    });
    act(() => {
      window.dispatchEvent(pageEvent("pageshow", true));
    });
    result.current.begin("question", 1);
    result.current.record({ type: "choose", choice: 3 });
    result.current.flush();
    await settle();
    const sessions = posts.map((b) => parsed(b));
    const reopened = sessions.filter((p) => p.session !== left.session);
    expect(reopened.length).toBeGreaterThan(0);
    expect(reopened.flatMap((p) => p.events.map((e) => e.type))).toEqual([
      "open",
      "device",
      "choose",
    ]);
    expect(reopened[0]!.events[0]).toMatchObject({
      type: "open",
      nav: "back_forward",
      resume: true,
    });
    // 떠날 때 보낸 앞 화면의 꾸러미에는 첫 열기 · 기기 · 떠남이 다 있다
    expect(left.events.map((e) => e.type)).toEqual(["open", "device", "leave"]);
  });
});
