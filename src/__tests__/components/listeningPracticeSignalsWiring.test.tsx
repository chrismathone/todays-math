/**
 * 듣기평가 연습 — 학생 신호를 학생 화면에 꽂은 자리(D-166 · 보고서 signals.md §5). 화면을 조작하면 기록기가 받는 사건이 맞는지 본다.
 * 보내는 손은 가짜다(꾸러미를 계약으로 읽어 본다). 원천에 보내는 길(`signals`)이 없으면 아무것도 보내지 않는다.
 */
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import type { SignalTransport } from "@/components/learn/english-listening/practice/signalRecorder";
import {
  practiceSignalPacketSchema,
  type PracticeSignalEvent,
  type PracticeSignalStep,
} from "@/contracts/listeningPracticeSignals.contract";
import {
  buildDictation,
  itemNames,
} from "@/lib/english/listening/practice/dictation";
import {
  fakePlayer,
  flaky,
  practiceSet,
  practiceSource,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => {
  localStorage.clear();
  vi.restoreAllMocks();
});

type Seen = PracticeSignalEvent & { step: PracticeSignalStep; round: number };

function fakeTransport() {
  const bodies: string[] = [];
  const transport: SignalTransport = {
    post: async (_url, body) => {
      bodies.push(body);
      return { result: "ok", status: 200 };
    },
    beacon: (_url, body) => {
      bodies.push(body);
      return true;
    },
  };
  /** 보낸 꾸러미 전부(계약으로 읽는다 — 하나라도 어긋나면 운다)의 사건을 걸음 · 번호와 함께 */
  const events = (): Seen[] =>
    bodies.flatMap((body) => {
      const packet = practiceSignalPacketSchema.parse(JSON.parse(body));
      return packet.events.map((e) => ({
        ...e,
        step: packet.step,
        round: packet.round,
      }));
    });
  return { transport, events };
}

const settle = () => act(() => new Promise((r) => setTimeout(r, 0)));
/** 걸음 · 번호 · 사건 꼴 · 값만(시각 `t` · 지연은 뺀다) */
const shape = (e: Seen) => {
  const { t, ...rest } = e as Seen & { t: number; delay?: number };
  void t;
  delete (rest as { delay?: number }).delay;
  return rest;
};
const ofType = (events: Seen[], ...types: string[]) =>
  events.filter((e) => types.includes(e.type)).map(shape);

const ITEM1 = practiceSet().items[0]!;
const answers = ITEM1.sentences.map(
  (s) => buildDictation(s.en, "basic", itemNames(ITEM1.sentences)).answers,
);

async function openRound(withSignals = true) {
  const clock = testClock();
  const audio = fakePlayer(clock);
  const net = fakeTransport();
  const base = practiceSource(clock);
  const source: PracticeSource = withSignals
    ? { ...base, signals: net.transport }
    : base;
  const view = render(
    <ListeningPracticeApp
      source={source}
      player={audio.player}
      clock={clock.clock}
    />,
  );
  const row = await screen.findByRole("listitem", { name: "2026 봄" });
  fireEvent.click(within(row).getByRole("button", { name: "열기" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: "기본형" }));
  fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
  await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
  return { clock, audio, net, view };
}

const input = () => screen.getByLabelText("받아쓰기 입력");
const type = (text: string) => {
  for (const ch of text) fireEvent.change(input(), { target: { value: ch } });
};

describe("학생 신호 — 문항 판", () => {
  it("듣기 · 문제 — 저절로 튼 소리(play auto · end)는 듣기 걸음, 고름 · 확인은 문제 1 걸음 · 화면 열기는 훅이", async () => {
    const { audio, net, view } = await openRound();
    await act(async () => audio.last().finish());
    fireEvent.click(await screen.findByRole("radio", { name: /캠핑 가기/ }));
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    await screen.findByText("받아쓰기 · 기본형");
    view.unmount();
    await settle();
    const events = net.events();
    expect(ofType(events, "open")).toEqual([
      { type: "open", step: "page", round: 0, nav: "other", resume: false },
    ]);
    expect(ofType(events, "play", "end").slice(0, 2)).toEqual([
      { type: "play", step: "listen", round: 1, auto: true },
      { type: "end", step: "listen", round: 1 },
    ]);
    // 지연은 요청 → 첫 재생(가짜 재생기는 0)
    expect(events.find((e) => e.type === "play")).toMatchObject({ delay: 0 });
    expect(ofType(events, "choose", "confirm")).toEqual([
      { type: "choose", step: "question", round: 1, choice: 3 },
      { type: "choose", step: "question", round: 1, choice: 2 },
      { type: "confirm", step: "question", round: 1, choice: 2 },
    ]);
  });

  it("틀린 뒤 다시 듣기 — 다시 듣기 1 걸음의 문장 · 문장 재생(s) · 끊음 · 문제로 돌아가기 · 둘째 답은 문제 2 걸음", async () => {
    const { audio, net, view } = await openRound();
    await act(async () => audio.last().finish());
    fireEvent.click(await screen.findByRole("radio", { name: /과제하기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 듣기 시작" }),
    );
    await screen.findByText("다시 듣기 · 1 / 3");
    await settle();
    // 첫 문장 도중에 «다음» — 끊고 둘째 문장
    act(() => audio.last().progress(700));
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    await screen.findByText("다시 듣기 · 2 / 3");
    await settle();
    await act(async () => audio.last().finish());
    fireEvent.click(screen.getByRole("button", { name: "이전" }));
    await screen.findByText("다시 듣기 · 1 / 3");
    await settle();
    await act(async () => audio.last().finish());
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    await screen.findByText("다시 듣기 · 3 / 3");
    await settle();
    await act(async () => audio.last().finish());
    const back = screen.getByRole("button", { name: "문제로 돌아가기" });
    await waitFor(() =>
      expect((back as HTMLButtonElement).disabled).toBe(false),
    );
    fireEvent.click(back);
    fireEvent.click(
      await screen.findByRole("radio", { name: /자전거 고치기/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    await screen.findByText("받아쓰기 · 기본형");
    view.unmount();
    await settle();
    const events = net.events();
    const practice = events.filter((e) => e.step === "practice");
    expect(practice.every((e) => e.round === 1)).toBe(true);
    expect(
      ofType(practice, "sentence").map((e) => (e as { s: number }).s),
    ).toEqual([0, 1, 0, 1, 2]);
    expect(ofType(practice, "play", "end", "stop").slice(0, 4)).toEqual([
      { type: "play", step: "practice", round: 1, s: 0 },
      { type: "stop", step: "practice", round: 1, s: 0, at: 700 },
      { type: "play", step: "practice", round: 1, s: 1 },
      { type: "end", step: "practice", round: 1, s: 1 },
    ]);
    expect(ofType(practice, "back")).toEqual([
      { type: "back", step: "practice", round: 1 },
    ]);
    expect(ofType(events, "choose", "confirm")).toEqual([
      { type: "choose", step: "question", round: 1, choice: 1 },
      { type: "confirm", step: "question", round: 1, choice: 1 },
      { type: "choose", step: "question", round: 2, choice: 2 },
      { type: "confirm", step: "question", round: 2, choice: 2 },
    ]);
  });

  it("받아쓰기 — 문장 칸 · 키(맞음 · 틀림 + want) · 지움 · Enter · 넘김의 칸과 자리(Enter 두 번 · 단추) · 채움", async () => {
    const { audio, net, view } = await openRound();
    await act(async () => audio.last().finish());
    fireEvent.click(
      await screen.findByRole("radio", { name: /자전거 고치기/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    await screen.findByText("받아쓰기 · 기본형");
    const first = answers[0]![0]!;
    type(first[0]!);
    type("#");
    fireEvent.keyDown(input(), { key: "Backspace" });
    type(first[1]!);
    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.keyDown(input(), { key: "Enter" });
    await waitFor(() =>
      expect(
        within(screen.getByTestId("dictation-current")).getByText(
          "남자 · 2 / 3",
        ),
      ).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole("button", { name: /^넘기기/ }));
    await waitFor(() =>
      expect(
        within(screen.getByTestId("dictation-current")).getByText(
          "여자 · 3 / 3",
        ),
      ).toBeTruthy(),
    );
    type(answers[2]!.join(""));
    await screen.findByText("받아쓰기 끝");
    view.unmount();
    await settle();
    const events = net.events().filter((e) => e.step === "dictation");
    expect(events.every((e) => e.round === 1)).toBe(true);
    expect(ofType(events, "dictStart")).toEqual([
      { type: "dictStart", step: "dictation", round: 1, s: 0, form: "basic" },
      { type: "dictStart", step: "dictation", round: 1, s: 1, form: "basic" },
      { type: "dictStart", step: "dictation", round: 1, s: 2, form: "basic" },
    ]);
    const s0 = events.filter((e) => "s" in e && e.s === 0);
    expect(
      ofType(s0, "key", "erase", "enter", "skip", "done").map(
        ({ step, round, ...rest }) => {
          void step;
          void round;
          return rest;
        },
      ),
    ).toEqual([
      { type: "key", s: 0, slot: 0, pos: 0, ch: first[0], ok: true },
      {
        type: "key",
        s: 0,
        slot: 0,
        pos: 1,
        ch: "#",
        ok: false,
        want: first[1],
      },
      { type: "erase", s: 0, slot: 0, pos: 1 },
      { type: "key", s: 0, slot: 0, pos: 1, ch: first[1], ok: true },
      { type: "enter", s: 0 },
      { type: "skip", s: 0, via: "enter", slot: 0, pos: 2 },
    ]);
    expect(ofType(events, "skip").at(-1)).toEqual({
      type: "skip",
      step: "dictation",
      round: 1,
      s: 1,
      via: "button",
      slot: 0,
      pos: 0,
    });
    const s2 = events.filter((e) => "s" in e && e.s === 2);
    expect(ofType(s2, "key").every((e) => (e as { ok: boolean }).ok)).toBe(
      true,
    );
    expect(ofType(s2, "key")).toHaveLength(answers[2]!.join("").length);
    expect(ofType(s2, "done")).toEqual([
      { type: "done", step: "dictation", round: 1, s: 2 },
    ]);
    // 문장이 지금이 되면 저절로 튼다(문장 번호)
    expect(ofType(events, "play")[0]).toEqual({
      type: "play",
      step: "dictation",
      round: 1,
      s: 0,
      auto: true,
    });
  });

  it("나가기 — 떠남(exit)을 beacon 으로 · 키는 보내지 않고 모아 둔다(걸음이 바뀌기 전에는 꾸러미 없음)", async () => {
    const { audio, net } = await openRound();
    await settle();
    const before = net.events().length;
    await act(async () => audio.last().finish());
    fireEvent.click(
      await screen.findByRole("radio", { name: /자전거 고치기/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    await screen.findByText("받아쓰기 · 기본형");
    await settle();
    const atDictation = net.events().length;
    type(answers[0]![0]!.slice(0, 1));
    type("#");
    await settle();
    expect(net.events().length).toBe(atDictation);
    expect(atDictation).toBeGreaterThan(before);
    fireEvent.click(screen.getByRole("button", { name: "나가기" }));
    await settle();
    const events = net.events();
    expect(ofType(events, "key")).toHaveLength(2);
    expect(ofType(events, "leave")).toEqual([
      { type: "leave", step: "dictation", round: 1, via: "exit" },
    ]);
  });

  it("수정안 — 듣는 동안 고른 답은 고르는 때부터 문제 1 걸음 · 망 실패는 netFail{event}", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const net = fakeTransport();
    const shaky = flaky({ ...practiceSource(clock), signals: net.transport });
    shaky.fail("answer", 1, "network");
    const view = render(
      <ListeningPracticeApp
        source={shaky.source}
        player={audio.player}
        clock={clock.clock}
        revised
      />,
    );
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    fireEvent.click(within(row).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await settle();
    // 틀린 답(수정안은 틀리면 곧장 받아쓰기) — 첫 전송은 망 실패, 1초 뒤 다시
    fireEvent.click(await screen.findByRole("radio", { name: /과제하기/ }));
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
      clock.tick(1000);
    });
    await screen.findByText("받아쓰기 · 기본형");
    view.unmount();
    await settle();
    const events = net.events();
    expect(ofType(events, "play")[0]).toEqual({
      type: "play",
      step: "listen",
      round: 1,
      auto: true,
    });
    expect(ofType(events, "choose", "confirm")).toEqual([
      { type: "choose", step: "question", round: 1, choice: 1 },
      { type: "confirm", step: "question", round: 1, choice: 1 },
    ]);
    expect(ofType(events, "netFail")).toEqual([
      { type: "netFail", step: "question", round: 1, what: "event", status: 0 },
    ]);
  });

  it("보내는 길이 없는 원천(시연 · 교사 «학생 화면» · /dev)은 아무것도 보내지 않는다", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const beacon = vi.fn(() => true);
    Object.defineProperty(navigator, "sendBeacon", {
      configurable: true,
      value: beacon,
    });
    const { audio, net, view } = await openRound(false);
    await act(async () => audio.last().finish());
    fireEvent.click(
      await screen.findByRole("radio", { name: /자전거 고치기/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    await screen.findByText("받아쓰기 · 기본형");
    type(answers[0]![0]!.slice(0, 1));
    fireEvent.click(screen.getByRole("button", { name: "나가기" }));
    view.unmount();
    await settle();
    expect(net.events()).toEqual([]);
    expect(
      fetchSpy.mock.calls.filter(([url]) => String(url).includes("/signals")),
    ).toEqual([]);
    expect(beacon).not.toHaveBeenCalled();
  });
});

describe("학생 신호 — 실전처럼", () => {
  async function startExam() {
    const t = testClock();
    const audio = fakePlayer(t);
    const net = fakeTransport();
    const view = render(
      <ListeningPracticeApp
        source={{ ...practiceSource(t), signals: net.transport }}
        player={audio.player}
        clock={t.clock}
      />,
    );
    const card = (
      await screen.findByRole("heading", { name: "실전처럼" })
    ).closest("div")!.parentElement!;
    fireEvent.click(within(card).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog", { name: "실전처럼" });
    fireEvent.click(within(dialog).getByRole("radio", { name: /2026 봄/ }));
    fireEvent.click(within(dialog).getByRole("radio", { name: /실제 기출/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "다음" }));
    fireEvent.click(await screen.findByRole("button", { name: "시작" }));
    await screen.findByText("1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.");
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await settle();
    return { t, audio, net, view };
  }
  const nextButton = () =>
    screen.getByRole("button", { name: /^다음 문항/ }) as HTMLButtonElement;

  it("걸음마다 보임 · 저절로 튼 소리 · 고름 · 손 넘김(student) · 저절로 넘김(auto) · 끝(timeUp)", async () => {
    const { t, audio, net } = await startExam();
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    await act(async () => audio.last().finish());
    await waitFor(() => expect(nextButton().disabled).toBe(false));
    fireEvent.click(nextButton());
    await screen.findByText(
      "2. 표를 보면서 대화를 듣고, 고른 수업을 고르시오.",
    );
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await settle();
    // 2번은 안 고르고 음성 끝 10초 뒤 저절로
    await act(async () => audio.last().finish());
    await act(async () => t.tick(10_500));
    expect(await screen.findByText("맞힌 문항")).toBeTruthy();
    await settle();
    const events = net.events();
    expect(ofType(events, "shown")).toEqual([
      { type: "shown", step: "exam", round: 0 },
      { type: "shown", step: "exam", round: 1 },
    ]);
    expect(ofType(events, "play", "end")).toEqual([
      { type: "play", step: "exam", round: 0, auto: true },
      { type: "end", step: "exam", round: 0 },
      { type: "play", step: "exam", round: 1, auto: true },
      { type: "end", step: "exam", round: 1 },
    ]);
    expect(ofType(events, "choose")).toEqual([
      { type: "choose", step: "exam", round: 0, choice: 2 },
    ]);
    expect(ofType(events, "next")).toEqual([
      { type: "next", step: "exam", round: 0, by: "student" },
      { type: "next", step: "exam", round: 1, by: "auto" },
    ]);
    expect(ofType(events, "finish")).toEqual([
      { type: "finish", step: "exam", round: 1, timeUp: false },
    ]);
  });
});
