// @vitest-environment node
/**
 * 듣기평가 연습 — 학생 신호 기록기(D-166 · listen-signals). 키 하나마다 네트워크를 쓰지 않는가 · 걸음 끝에 한 번 · 크기가 차면
 * 먼저 · 한 번 다시 보내기(같은 꾸러미 id) · 4xx 는 다시 안 보냄 · 떠날 때 beacon · 최악 크기도 상한 아래인가.
 * 보내는 본문은 모두 계약(`practiceSignalPacketSchema`)을 지나야 한다.
 */
import { describe, expect, it } from "vitest";
import {
  PRACTICE_SIGNAL_PACKET_MAX_BYTES,
  PRACTICE_SIGNAL_PACKET_SOFT_BYTES,
  practiceSignalBytes,
  practiceSignalPacketSchema,
  deviceKindOf,
} from "@/contracts/listeningPracticeSignals.contract";
import {
  PracticeSignalRecorder,
  type SendResult,
} from "@/components/learn/english-listening/practice/signalRecorder";
import {
  browserSignalTransport,
  signalUrl,
} from "@/components/learn/english-listening/practice/usePracticeSignals";

type Outcome = { result: SendResult; status: number };
function harness(results: SendResult[] = [], hold?: () => Promise<Outcome>) {
  let clock = 1_000;
  let wall = Date.UTC(2026, 11, 11, 1);
  let ids = 0;
  const posts: string[] = [];
  const beacons: string[] = [];
  const later: (() => void)[] = [];
  const recorder = new PracticeSignalRecorder({
    url: "/x",
    now: () => clock,
    wall: () => wall,
    newId: () => `00000000-0000-4000-8000-${String(++ids).padStart(12, "0")}`,
    transport: {
      post: async (_url, body) => {
        posts.push(body);
        if (hold) return hold();
        const result = results.shift() ?? "ok";
        return {
          result,
          status: result === "ok" ? 200 : result === "drop" ? 404 : 503,
        };
      },
      beacon: (_url, body) => {
        beacons.push(body);
        return true;
      },
    },
    schedule: (run) => later.push(run),
  });
  return {
    recorder,
    posts,
    beacons,
    later,
    tick(ms: number) {
      clock += ms;
      wall += ms;
    },
    parsed: (body: string) =>
      practiceSignalPacketSchema.parse(JSON.parse(body)),
  };
}
const settle = () => new Promise((r) => setTimeout(r, 0));

describe("기록기 — 보내는 때", () => {
  it("🔴 키 200번에 네트워크 0 · 걸음이 바뀔 때 한 꾸러미", async () => {
    const h = harness();
    h.recorder.begin("dictation", 1);
    h.recorder.record({ type: "dictStart", s: 0, form: "advanced" });
    for (let i = 0; i < 200; i++) {
      h.tick(120);
      h.recorder.record({
        type: "key",
        s: 0,
        slot: 0,
        pos: i,
        ch: "a",
        ok: true,
      });
    }
    expect(h.posts).toHaveLength(0);
    h.recorder.begin("dictation", 2);
    await settle();
    expect(h.posts).toHaveLength(1);
    const packet = h.parsed(h.posts[0]!);
    expect(packet).toMatchObject({ step: "dictation", round: 1, seq: 0 });
    expect(packet.events).toHaveLength(201);
    expect(packet.session).toBe(h.recorder.session);
    // 같은 걸음을 다시 알리면 보내지 않는다
    h.recorder.begin("dictation", 2);
    await settle();
    expect(h.posts).toHaveLength(1);
  });

  it("크기가 차면 걸음 끝을 안 기다리고 보낸다 — 꾸러미마다 상한 아래", async () => {
    const h = harness();
    h.recorder.begin("dictation", 1);
    for (let i = 0; i < 3_000; i++) {
      h.tick(5);
      h.recorder.record({
        type: "key",
        s: 3,
        slot: 12,
        pos: i % 900,
        ch: "w",
        ok: false,
        want: "v",
      });
    }
    await settle();
    expect(h.posts.length).toBeGreaterThanOrEqual(3);
    for (const body of h.posts) {
      expect(practiceSignalBytes(body)).toBeLessThanOrEqual(
        PRACTICE_SIGNAL_PACKET_SOFT_BYTES,
      );
      expect(practiceSignalBytes(body)).toBeLessThanOrEqual(
        PRACTICE_SIGNAL_PACKET_MAX_BYTES,
      );
      h.parsed(body);
    }
    expect(h.posts.map((b) => h.parsed(b).seq)).toEqual(
      h.posts.map((_, i) => i),
    );
  });

  it("가장 오래된 사건이 30초를 넘기면 다음 사건에서 보낸다(타이머 없음)", async () => {
    const h = harness();
    h.recorder.begin("practice", 1);
    h.recorder.record({ type: "sentence", s: 0 });
    h.tick(29_000);
    h.recorder.record({ type: "play", s: 0 });
    expect(h.posts).toHaveLength(0);
    h.tick(1_500);
    h.recorder.record({ type: "end", s: 0 });
    await settle();
    expect(h.posts).toHaveLength(1);
  });

  it("시각은 화면을 연 때부터 · 늘 앞으로만", async () => {
    const h = harness();
    h.tick(250);
    h.recorder.record({ type: "shown" });
    h.recorder.begin("exam", 0);
    await settle();
    expect(h.parsed(h.posts[0]!).events[0]!.t).toBe(250);
  });
});

describe("기록기 — 실패와 떠남", () => {
  it("409로 닫힌 판은 새 신호와 복귀·이탈 때도 더 보내지 않고 유실을 센다", async () => {
    const h = harness([], async () => ({ result: "drop", status: 409 }));
    h.recorder.record({ type: "shown" });
    h.recorder.flush();
    await settle();
    h.tick(32_000);
    h.recorder.record({ type: "focus" });
    h.recorder.flush();
    h.recorder.reopen();
    h.recorder.leave("pagehide");
    expect(h.posts).toHaveLength(1);
    expect(h.beacons).toHaveLength(0);
    expect(h.recorder.dropped).toBe(1);
  });

  it("거절(4xx)이 세 번 잇달면 그 화면은 더 보내지 않는다 — 켜 둔 화면이 400 을 천 번 넘게 받았다(2026-12-26)", async () => {
    const h = harness(["drop", "drop", "drop"]);
    for (let i = 0; i < 6; i++) {
      h.recorder.record({ type: "shown" });
      h.recorder.flush();
      await settle();
    }
    expect(h.posts).toHaveLength(3);
    h.recorder.reopen();
    h.recorder.record({ type: "shown" });
    h.recorder.leave("pagehide");
    expect(h.beacons).toHaveLength(0);
    expect(h.recorder.dropped).toBe(3);
  });

  it("거절 사이에 받아 준 것이 있으면 계속 보낸다", async () => {
    const h = harness(["drop", "drop", "ok", "drop", "drop", "ok"]);
    for (let i = 0; i < 7; i++) {
      h.recorder.record({ type: "shown" });
      h.recorder.flush();
      await settle();
    }
    expect(h.posts).toHaveLength(7);
  });

  it("503 두 번 뒤의 망 실패 신호만으로는 재전송을 이어가지 않는다", async () => {
    const h = harness(["retry", "retry", "retry", "retry"]);
    h.recorder.record({ type: "shown" });
    h.recorder.flush();
    await settle();
    h.later.shift()!();
    await settle();
    h.tick(32_000);
    h.recorder.flush();
    await settle();
    h.later.shift()!();
    await settle();
    h.tick(32_000);
    h.recorder.flush();
    expect(h.posts).toHaveLength(4);
    expect(h.parsed(h.posts[2]!).events.map((e) => e.type)).toEqual([
      "netFail",
    ]);
    expect(h.recorder.dropped).toBe(2);
  });

  it("실패하면 같은 꾸러미 id 로 한 번 더 · 또 실패하면 버리고 다음 꾸러미에 netFail", async () => {
    const h = harness(["retry", "retry"]);
    h.recorder.record({ type: "shown" });
    h.recorder.flush();
    await settle();
    expect(h.later).toHaveLength(1);
    h.later.shift()!();
    await settle();
    expect(h.posts).toHaveLength(2);
    expect(h.parsed(h.posts[0]!).packetId).toBe(h.parsed(h.posts[1]!).packetId);
    expect(h.later).toHaveLength(0);
    expect(h.recorder.dropped).toBe(1);
    h.recorder.flush();
    await settle();
    expect(h.parsed(h.posts[2]!).events).toEqual([
      expect.objectContaining({ type: "netFail", what: "signal", status: 503 }),
    ]);
  });

  it("4xx(남의 판 · 끝난 판)는 다시 보내지 않는다", async () => {
    const h = harness(["drop"]);
    h.recorder.record({ type: "shown" });
    h.recorder.flush();
    await settle();
    expect(h.later).toHaveLength(0);
    expect(h.recorder.pendingIds).toEqual([]);
  });

  it("떠날 때 — leave 를 적고 남은 사건(먼저) · 답을 못 받은 꾸러미(같은 id)를 beacon 으로 · 그 뒤로는 적지 않는다", async () => {
    let release: (v: Outcome) => void = () => {};
    const pending = new Promise<Outcome>((r) => (release = r));
    const h = harness([], () => pending);
    h.recorder.record({ type: "shown" });
    h.recorder.begin("exam", 0); // 첫 꾸러미 — 답을 못 받은 채
    h.recorder.record({ type: "play" });
    h.recorder.leave("pagehide");
    expect(h.beacons).toHaveLength(2);
    // 브라우저의 합계 64 KiB 몫이 모자라도 leave 가 든 꾸러미가 먼저 나간다
    const [rest, first] = h.beacons.map(h.parsed);
    expect(rest!.events.map((e) => e.type)).toEqual(["play", "leave"]);
    expect(first!.events.map((e) => e.type)).toEqual(["shown"]);
    expect(first!.packetId).toBe(h.parsed(h.posts[0]!).packetId);
    release({ result: "ok", status: 200 });
    await settle();
    h.recorder.record({ type: "end" });
    h.recorder.flush();
    expect(h.beacons).toHaveLength(2);
    expect(h.recorder.pendingIds).toEqual([]);
  });

  it("화면이 가려지면(via 없음) 보내기만 하고 계속 적는다", () => {
    const h = harness();
    h.recorder.record({ type: "hidden" });
    h.recorder.leave();
    expect(h.beacons).toHaveLength(1);
    h.recorder.record({ type: "visible" });
    h.recorder.leave();
    expect(h.beacons).toHaveLength(2);
  });
});

describe("최악 크기 — 심화형 긴 문장 · 키 많이 친 학생", () => {
  it("한 글자마다 틀림 · 지움 · 맞음(사건 셋) × 글자 400 — 꾸러미 상한 아래로 나뉜다", async () => {
    const h = harness();
    h.recorder.begin("dictation", 1);
    h.recorder.record({ type: "dictStart", s: 17, form: "advanced" });
    for (let pos = 0; pos < 400; pos++) {
      const slot = Math.floor(pos / 8);
      h.tick(1_900);
      h.recorder.record({
        type: "key",
        s: 17,
        slot,
        pos: pos % 8,
        ch: "ㅂ",
        ok: false,
        want: "q",
      });
      h.tick(300);
      h.recorder.record({ type: "erase", s: 17, slot, pos: pos % 8 });
      h.tick(300);
      h.recorder.record({
        type: "key",
        s: 17,
        slot,
        pos: pos % 8,
        ch: "q",
        ok: true,
      });
    }
    h.recorder.record({ type: "done", s: 17 });
    h.recorder.begin("dictation", 2);
    await settle();
    const sizes = h.posts.map(practiceSignalBytes);
    expect(Math.max(...sizes)).toBeLessThanOrEqual(
      PRACTICE_SIGNAL_PACKET_MAX_BYTES,
    );
    expect(h.posts.flatMap((b) => h.parsed(b).events)).toHaveLength(1_202);
  });
});

describe("주소 · 기기", () => {
  it("판 · 실전의 받는 주소", () => {
    expect(signalUrl({ kind: "run", id: "r1" })).toBe(
      "/api/english/learn/listening/practice/runs/r1/signals",
    );
    expect(signalUrl({ kind: "exam", id: "e1" })).toBe(
      "/api/english/learn/listening/practice/exams/e1/signals",
    );
  });
  it("기기 분류 — 손가락 화면 짧은 변 600 미만은 폰", () => {
    expect(deviceKindOf(390, 844, true)).toBe("phone");
    expect(deviceKindOf(820, 1180, true)).toBe("tablet");
    expect(deviceKindOf(1280, 800, false)).toBe("pc");
  });
});

describe("검토 반영 — S4 뒤로 가기 캐시 · R9 보통 보내기의 갈래", () => {
  it("S4 — 떠난 뒤 다시 살아나면(bfcache) 새 화면으로 다시 적는다 · 차례는 0부터 · 앞 화면 꾸러미와 섞이지 않는다", async () => {
    const h = harness();
    h.recorder.record({ type: "blur" });
    h.recorder.leave("pagehide");
    const before = h.recorder.session;
    h.recorder.record({ type: "focus" }); // 멈춘 동안은 적지 않는다
    h.tick(60_000);
    h.recorder.reopen();
    expect(h.recorder.session).not.toBe(before);
    h.recorder.record({ type: "open", nav: "back_forward", resume: true });
    h.recorder.flush();
    await settle();
    const sent = h.parsed(h.posts.at(-1)!);
    expect(sent).toMatchObject({ session: h.recorder.session, seq: 0 });
    // 새 화면의 시각 원점은 다시 연 때
    expect(sent.events).toEqual([
      { type: "open", t: 0, nav: "back_forward", resume: true },
    ]);
    expect(
      h.beacons.flatMap((b) => h.parsed(b).events.map((e) => e.type)),
    ).toEqual(["blur", "leave"]);
  });

  it("R9 — 브라우저 보내기: 받으면 ok · 4xx 는 버림 · 5xx · 429 · 망 끊김은 다시", async () => {
    const real = globalThis.fetch;
    const answer = (status: number) => async () =>
      new Response("{}", { status });
    try {
      const cases: [() => Promise<Response>, SendResult, number][] = [
        [answer(200), "ok", 200],
        [answer(404), "drop", 404],
        [answer(409), "drop", 409],
        [answer(413), "drop", 413],
        [answer(429), "retry", 429],
        [answer(503), "retry", 503],
        [
          async () => {
            throw new TypeError("network");
          },
          "retry",
          0,
        ],
      ];
      for (const [reply, result, status] of cases) {
        globalThis.fetch = reply as typeof fetch;
        expect(await browserSignalTransport.post("/x", "{}")).toEqual({
          result,
          status,
        });
      }
    } finally {
      globalThis.fetch = real;
    }
  });
});
