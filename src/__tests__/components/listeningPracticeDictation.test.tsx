/**
 * 듣기평가 연습 — 받아쓰기(D-166 · Hi-fi H1 final-4 · 5 · 6). 맞는 글자만 앞으로 간다 — 틀린 글자는 그 칸에 빨간 글자로
 * 남고(원장님 2026-12-11 · 0.4초 깜빡임은 못 알아채셨다) 맞는 글자를 치면 파랑으로 바뀌어 다음 칸으로 간다.
 * PC 의 Enter 는 두 번에 넘기고(첫 Enter 는 문장 칸 안 한 줄), 폰의 [넘기기] 는 한 번에 넘긴다. Space 는 다시 재생.
 * 빈칸의 답은 서버의 규칙(`buildDictation`)으로 구해 친다 — 화면이 답을 따로 고르지 않는다는 것도 같이 본다.
 */
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import {
  REPEAT_GAP_MS,
  REPEAT_IDLE_MS,
} from "@/components/learn/english-listening/practice/PracticeDictation";
import {
  buildDictation,
  itemNames,
} from "@/lib/english/listening/practice/dictation";
import {
  fakePlayer,
  flaky,
  practiceHomework,
  practiceSet,
  practiceSource,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();

/** 기다리던 일(실패한 전송의 catch)이 화면 시계에 타이머를 건 뒤에 시계를 민다 */
async function later(clock: ReturnType<typeof testClock>, ms: number) {
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
    clock.tick(ms);
  });
}
afterEach(() => localStorage.clear());

const ITEM1 = practiceSet().items[0]!;
const answers = (form: "basic" | "advanced") =>
  ITEM1.sentences.map(
    (s) => buildDictation(s.en, form, itemNames(ITEM1.sentences)).answers,
  );

async function toDictation(form: "기본형" | "심화형" = "기본형") {
  const clock = testClock();
  const audio = fakePlayer(clock);
  const net = flaky(practiceSource(clock));
  render(
    <ListeningPracticeApp
      source={net.source}
      player={audio.player}
      clock={clock.clock}
    />,
  );
  const row = await screen.findByRole("listitem", { name: "2026 봄" });
  fireEvent.click(within(row).getByRole("button", { name: "열기" }));
  const dialog = await screen.findByRole("dialog");
  fireEvent.click(within(dialog).getByRole("button", { name: form }));
  fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
  await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
  await act(async () => audio.last().finish());
  fireEvent.click(await screen.findByRole("radio", { name: /자전거 고치기/ }));
  fireEvent.click(screen.getByRole("button", { name: "확인" }));
  await screen.findByText(`받아쓰기 · ${form}`);
  return { audio, clock, net };
}

/** 수정안(원장님 2026-12-14) — 듣는 동안 고른 답이 틀리면 곧장 받아쓰기(기본형) */
async function toRevisedDictation() {
  const clock = testClock();
  const audio = fakePlayer(clock);
  const net = flaky(practiceSource(clock));
  render(
    <ListeningPracticeApp
      source={net.source}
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
  fireEvent.click(await screen.findByRole("radio", { name: /과제하기/ }));
  await screen.findByText("받아쓰기 · 기본형");
  return { audio, clock, net };
}

const input = () => screen.getByLabelText("받아쓰기 입력");
const type = (text: string) => {
  for (const ch of text) fireEvent.change(input(), { target: { value: ch } });
};
const current = () => screen.getByTestId("dictation-current");
const cells = (el: HTMLElement, state: string) =>
  el.querySelectorAll(`[data-cell="${state}"]`).length;

describe("받아쓰기", () => {
  it("지금 문장부터 튼다 · 대화 꼴(M 은 오른쪽) · 지금 말에 «여자 · 1 / 3»", async () => {
    const { audio } = await toDictation();
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    expect(within(current()).getByText("여자 · 1 / 3")).toBeTruthy();
    const bubbles = screen.getAllByTestId(/^dictation-/);
    expect(bubbles.map((b) => b.dataset.side)).toEqual(["a", "m", "a"]);
  });

  it("맞는 글자만 앞으로 — 틀린 글자는 그 칸에 빨갛게 남고 커서는 그 칸에 머문다 · 맞는 글자로 바뀐다 · Backspace 는 빨간 글자를 지운다", async () => {
    const { clock } = await toDictation();
    const [first] = answers("basic")[0]!;
    const wrongLetter = () =>
      current().querySelector("[data-wrong-letter]")?.textContent ?? null;
    type(first![0]!.toUpperCase());
    expect(cells(current(), "filled")).toBe(1);
    type("#");
    expect(cells(current(), "filled")).toBe(1);
    expect(cells(current(), "bad")).toBe(1);
    expect(wrongLetter()).toBe("#");
    // 빨간 글자는 시간이 지나도 남는다 — 커서는 그 칸(두 번째 글자)에 그대로
    await act(async () => {
      clock.advance(3000);
      await new Promise((r) => setTimeout(r, 500));
    });
    expect(cells(current(), "bad")).toBe(1);
    const blank = current().querySelector('[data-cell="bad"]')!;
    expect([...blank.parentElement!.children].indexOf(blank)).toBe(1);
    // 다른 틀린 글자는 그 자리를 갈아 쓴다
    type("%");
    expect(wrongLetter()).toBe("%");
    expect(cells(current(), "bad")).toBe(1);
    // Backspace 는 빨간 글자만 지운다(맞게 친 글자는 그대로)
    fireEvent.keyDown(input(), { key: "Backspace" });
    expect(cells(current(), "bad")).toBe(0);
    expect(cells(current(), "caret")).toBe(1);
    expect(cells(current(), "filled")).toBe(1);
    // 틀린 채로 맞는 글자를 치면 파랑으로 바뀌어 다음 칸으로
    type("#");
    expect(cells(current(), "bad")).toBe(1);
    type(first![1]!);
    expect(cells(current(), "bad")).toBe(0);
    expect(wrongLetter()).toBeNull();
    expect(cells(current(), "filled")).toBe(2);
  });

  it("글자 칸 격자 — 답 글자마다 칸 하나 · 문장 부호도 한 칸 · 쓰기 전 칸은 비어 있다 · 지금 칸은 화면에 하나뿐", async () => {
    await toDictation("심화형");
    const a = answers("advanced");
    const blanks = [
      ...current().querySelectorAll('[data-cell]:not([data-cell="fixed"])'),
    ];
    expect(blanks).toHaveLength(a[0]!.join("").length);
    // 쓰기 전 칸에는 답 글자를 싣지 않는다
    expect(blanks.every((x) => x.textContent === "")).toBe(true);
    expect(
      [...current().querySelectorAll('[data-cell="fixed"]')].map(
        (x) => x.textContent,
      ),
    ).toContain("?");
    // 지금 칸은 화면 전체에 하나 — 다음 문장 카드는 같은 격자의 빈 칸뿐
    const now = () =>
      document.querySelectorAll('[data-cell="caret"], [data-cell="bad"]')
        .length;
    expect(now()).toBe(1);
    type(a[0]![0]![0]!);
    expect(now()).toBe(1);
    type("#");
    expect(now()).toBe(1);
  });

  it("기본형 — 칠 자리만 글자 칸 · 미리 찍힌 낱말과 부호는 보통 글(원장님 2026-12-11)", async () => {
    await toDictation();
    const a = answers("basic");
    expect(current().querySelectorAll('[data-cell="fixed"]')).toHaveLength(0);
    expect(
      current().querySelectorAll('[data-cell]:not([data-cell="fixed"])'),
    ).toHaveLength(a[0]!.join("").length);
    // 미리 찍힌 낱말은 한 덩이 글 — 글자마다 갈라 놓지 않는다
    const plain = [...current().querySelectorAll("[aria-hidden] span")]
      .filter((x) => !x.hasAttribute("data-cell") && !x.querySelector("*"))
      .map((x) => x.textContent);
    expect(plain).toContain("What");
  });

  it("한 문장을 다 채우면 다음 문장 · 채운 말은 밑줄 친 파랑으로 남는다", async () => {
    const { audio } = await toDictation();
    const a = answers("basic");
    type(a[0]!.join(""));
    await waitFor(() =>
      expect(within(current()).getByText("남자 · 2 / 3")).toBeTruthy(),
    );
    expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 4000 });
    const done = screen.getByTestId("dictation-0");
    expect(done.querySelector('[data-typed="true"]')!.textContent).toBe(
      a[0]![0],
    );
  });

  it("PC Enter — 첫 Enter 는 한 줄 · 글자를 치면 사라짐 · 두 번째 Enter 에 넘긴다", async () => {
    await toDictation();
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(
      within(current()).getByText("한 번 더 누르면 넘깁니다"),
    ).toBeTruthy();
    type(answers("basic")[0]![0]![0]!);
    expect(
      within(current()).queryByText("한 번 더 누르면 넘깁니다"),
    ).toBeNull();
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(within(current()).getByText("여자 · 1 / 3")).toBeTruthy();
    fireEvent.keyDown(input(), { key: "Enter" });
    await waitFor(() =>
      expect(within(current()).getByText("남자 · 2 / 3")).toBeTruthy(),
    );
  });

  it("[넘기기] 단추는 한 번에 넘긴다 · Space 는 지금 문장을 다시 튼다", async () => {
    const { audio } = await toDictation();
    fireEvent.click(within(current()).getByRole("button", { name: /넘기기/ }));
    await waitFor(() =>
      expect(within(current()).getByText("남자 · 2 / 3")).toBeTruthy(),
    );
    const plays = audio.plays.length;
    fireEvent.keyDown(input(), { key: " " });
    expect(audio.plays.length).toBe(plays + 1);
    expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 4000 });
  });

  it("수정안 — [다시 재생] · [넘기기] 단추가 없고 Space · Enter 도 듣지 않는다 · 문장이 끝나면 1.5초 쉬고 같은 문장을 다시(원장님 2026-12-22)", async () => {
    const { audio, clock } = await toRevisedDictation();
    const first = () => audio.plays.filter((p) => p.startMs === 0).length;
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    expect(within(current()).queryByRole("button")).toBeNull();
    expect(document.querySelector("kbd")).toBeNull();
    // Space 로 다시 틀지 않고 Enter 로 넘기지 않는다
    const before = audio.plays.length;
    fireEvent.keyDown(input(), { key: " " });
    fireEvent.keyDown(input(), { key: "Enter" });
    fireEvent.keyDown(input(), { key: "Enter" });
    expect(audio.plays.length).toBe(before);
    expect(within(current()).getByText(/· 1 \/ 3$/)).toBeTruthy();
    expect(
      within(current()).queryByText("한 번 더 누르면 넘깁니다"),
    ).toBeNull();
    // 끝나면 1.5초 쉬고 다시 — 맞히지 않으면 몇 번이고
    const n = first();
    await act(async () => audio.last().finish());
    act(() => clock.tick(1499));
    expect(first()).toBe(n);
    act(() => clock.tick(1));
    expect(first()).toBe(n + 1);
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    await act(async () => audio.last().finish());
    act(() => clock.tick(1500));
    expect(first()).toBe(n + 2);
  });

  it("수정안 — 맞히면 곧장 다음 문장 · 쉬는 틈에 맞혀도 앞 문장을 다시 틀지 않는다", async () => {
    const { audio, clock } = await toRevisedDictation();
    const a = answers("basic");
    const first = () => audio.plays.filter((p) => p.startMs === 0).length;
    await act(async () => audio.last().finish());
    const n = first();
    type(a[0]!.join(""));
    await waitFor(() =>
      expect(within(current()).getByText(/· 2 \/ 3$/)).toBeTruthy(),
    );
    expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 4000 });
    act(() => clock.tick(5000));
    expect(first()).toBe(n);
    expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 4000 });
    // 다음 문장도 맞힐 때까지 되풀이
    await act(async () => audio.last().finish());
    act(() => clock.tick(1500));
    expect(audio.plays.filter((p) => p.startMs === 2000)).toHaveLength(2);
  });

  it("수정안 — 소리를 못 틀면 되풀이를 멈추고 그때만 [다시 재생] 하나 · 누르면 다시 틀고 단추는 걷힌다", async () => {
    const { audio, clock } = await toRevisedDictation();
    await act(async () => audio.last().fail("paused"));
    const again = await within(current()).findByRole("button", {
      name: "다시 재생",
    });
    const before = audio.plays.length;
    act(() => clock.tick(5000));
    expect(audio.plays.length).toBe(before);
    fireEvent.click(again);
    expect(audio.plays.length).toBe(before + 1);
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    expect(within(current()).queryByRole("button")).toBeNull();
    await act(async () => audio.last().finish());
    act(() => clock.tick(1500));
    expect(audio.plays.length).toBe(before + 2);
  });

  describe("수정안 — 자리를 비우면 되풀이를 멈춘다(2026-12-26 — 켜 둔 화면이 이틀 동안 같은 문장을 틀었다)", () => {
    type Opened = Awaited<ReturnType<typeof toRevisedDictation>>;
    /** 한 바퀴 — 문장이 끝나고(2초) 틈을 쉰다 */
    const cycle = async ({ audio, clock }: Opened) => {
      await act(async () => audio.last().finish());
      act(() => clock.tick(REPEAT_GAP_MS));
    };
    /** 되풀이가 멈출 때까지 돌리고 걸린 시간을 낸다 */
    const untilHalted = async (opened: Opened) => {
      const from = opened.clock.now().getTime();
      for (let i = 0; i < 200 && !opened.audio.last().settled; i++)
        await cycle(opened);
      return opened.clock.now().getTime() - from;
    };
    const again = () =>
      within(current()).queryByRole("button", { name: "다시 재생" });

    it("글자를 하나도 안 친 채 3분이면 멈추고 [다시 재생] 하나 · 누르면 다시 되풀이", async () => {
      const opened = await toRevisedDictation();
      const { audio, clock } = opened;
      const took = await untilHalted(opened);
      expect(took).toBeGreaterThanOrEqual(REPEAT_IDLE_MS);
      expect(took).toBeLessThan(REPEAT_IDLE_MS + 10_000);
      const before = audio.plays.length;
      act(() => clock.tick(3_600_000));
      expect(audio.plays.length).toBe(before);
      fireEvent.click(again()!);
      expect(audio.plays.length).toBe(before + 1);
      expect(again()).toBeNull();
      await cycle(opened);
      expect(audio.plays.length).toBe(before + 2);
    });

    it("치고 있으면 틀린 글자뿐이어도 멈추지 않는다", async () => {
      const opened = await toRevisedDictation();
      for (let i = 0; i < 200; i++) {
        if (i % 30 === 0) type("z");
        await cycle(opened);
      }
      expect(opened.audio.last().settled).toBe(false);
      expect(again()).toBeNull();
    });

    it("멈춘 뒤 아무 키나 누르면 단추 없이 이어진다 · 친 글자는 그대로 들어간다", async () => {
      const opened = await toRevisedDictation();
      const { audio } = opened;
      await untilHalted(opened);
      const before = audio.plays.length;
      fireEvent.keyDown(input(), { key: "Shift" });
      expect(audio.plays.length).toBe(before + 1);
      expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
      expect(again()).toBeNull();
      await untilHalted(opened);
      // 폰 자판은 keydown 없이 글자만 올 수 있다
      type("w");
      expect(audio.last().settled).toBe(false);
      expect(cells(current(), "filled")).toBe(1);
    });

    it("멈춘 뒤 맞혀서 넘어간 문장도 되풀이한다", async () => {
      const opened = await toRevisedDictation();
      const { audio } = opened;
      await untilHalted(opened);
      type(answers("basic")[0]!.join(""));
      await waitFor(() =>
        expect(within(current()).getByText(/· 2 \/ 3$/)).toBeTruthy(),
      );
      expect(again()).toBeNull();
      await cycle(opened);
      expect(audio.plays.filter((p) => p.startMs === 2000)).toHaveLength(2);
    });

    it("소리를 못 틀어 멈춘 것은 키로 다시 틀지 않는다 — 단추로만", async () => {
      const { audio } = await toRevisedDictation();
      await act(async () => audio.last().fail("paused"));
      const before = audio.plays.length;
      fireEvent.keyDown(input(), { key: "Shift" });
      type("z");
      expect(audio.plays.length).toBe(before);
      expect(again()).toBeTruthy();
    });
  });

  it("수정안 — 한글 자판으로 쳐도 한 타마다 같은 자리 영문 키로 들어간다 · 마지막 키도 조합 확정을 기다리지 않는다 · 확정 때 다시 세지 않는다(원장님 2026-12-22)", async () => {
    await toRevisedDictation();
    expect(answers("basic")[0]).toEqual(["weekend"]);
    // 두벌식으로 weekend — 앞 낱자가 음절로 묶여도(ㄷ → 다 → 닫 → 다두 → 다둥) 키 줄은 뒤로만 는다
    const typing = ["ㅈ", "ㅈㄷ", "ㅈㄷㄷ", "ㅈㄷ다", "ㅈㄷ닫", "ㅈㄷ다두"];
    fireEvent.compositionStart(input());
    for (const [i, value] of typing.entries()) {
      fireEvent.change(input(), { target: { value } });
      expect(cells(current(), "filled")).toBe(i + 1);
      expect(cells(current(), "bad")).toBe(0);
    }
    // 마지막 ㅇ(d) — 조합 중인데도 곧장 다음 문장으로
    fireEvent.change(input(), { target: { value: "ㅈㄷ다둥" } });
    await waitFor(() =>
      expect(within(current()).getByText(/· 2 \/ 3$/)).toBeTruthy(),
    );
    // 확정이 와도 앞 문장의 키를 다음 문장에 다시 넣지 않는다
    fireEvent.compositionEnd(input());
    expect(cells(current(), "filled")).toBe(0);
    expect(cells(current(), "bad")).toBe(0);
  });

  it("수정안 — 한글로 틀린 키는 빨간 영문 글자 · 조합 중 지우면 빨간 글자를 걷는다", async () => {
    await toRevisedDictation();
    fireEvent.compositionStart(input());
    fireEvent.change(input(), { target: { value: "ㅈ" } });
    fireEvent.change(input(), { target: { value: "자" } });
    expect(cells(current(), "filled")).toBe(1);
    expect(current().querySelector("[data-wrong-letter]")?.textContent).toBe(
      "k",
    );
    fireEvent.change(input(), { target: { value: "ㅈ" } });
    expect(cells(current(), "bad")).toBe(0);
    fireEvent.change(input(), { target: { value: "ㅈㄷ" } });
    expect(cells(current(), "filled")).toBe(2);
  });

  it("끝 — 점수 · 미달 · 몇 문장 가운데 몇 · 넘긴 문장 번호 · 문장별 보기 · 다음 문항", async () => {
    await toDictation();
    type(answers("basic")[0]!.join(""));
    await screen.findByText("남자 · 2 / 3");
    fireEvent.click(within(current()).getByRole("button", { name: /넘기기/ }));
    await screen.findByText("여자 · 3 / 3");
    fireEvent.click(within(current()).getByRole("button", { name: /넘기기/ }));
    expect(await screen.findByText("받아쓰기 끝")).toBeTruthy();
    expect(screen.getByText("33")).toBeTruthy();
    expect(screen.getByText("미달")).toBeTruthy();
    expect(
      screen.getByText("3문장 가운데 1문장 · 넘긴 문장 2 (2 · 3번)"),
    ).toBeTruthy();
    const toggle = screen.getByRole("button", { name: "문장별 보기" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    fireEvent.click(toggle);
    const list = screen.getByRole("list", { name: "문장별 결과" });
    expect(within(list).getAllByRole("listitem")).toHaveLength(3);
    expect(within(list).getByText("I will fix my bike.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "다음 문항" }));
    expect(await screen.findByText("대화를 한 번 들려줍니다.")).toBeTruthy();
  });

  it("심화형 — 문장 전체가 빈칸 · 문장 부호는 미리 찍혀 있다 · 대소문자는 가리지 않는다", async () => {
    await toDictation("심화형");
    const a = answers("advanced");
    expect(cells(current(), "empty") + cells(current(), "caret")).toBe(
      a[0]!.join("").length,
    );
    expect(current().textContent).toContain("?");
    type(a[0]!.join("").toLowerCase());
    await waitFor(() =>
      expect(within(current()).getByText("남자 · 2 / 3")).toBeTruthy(),
    );
  });
});

describe("받아쓰기 — 검토 반영(F3 · F6 · F9 · S8)", () => {
  it("한 번에 들어온 여러 글자(붙여넣기 · 자판 추천어 · 음성 입력)는 한 글자씩 친 것과 같다(F6)", async () => {
    await toDictation("심화형");
    const a = answers("advanced")[0]!;
    const firstWord = a[0]!;
    fireEvent.change(input(), { target: { value: firstWord } });
    expect(cells(current(), "filled")).toBe(firstWord.length);
    expect(cells(current(), "bad")).toBe(0);
    // 틀린 글자가 섞이면 그 자리에서 빨갛게 — 뒤의 맞는 글자는 한 글자씩 친 것처럼 그 칸을 갈아 쓴다
    const second = a[1]!;
    fireEvent.change(input(), { target: { value: `${second[0]}#` } });
    expect(cells(current(), "bad")).toBe(1);
    fireEvent.change(input(), { target: { value: second.slice(1) } });
    expect(cells(current(), "bad")).toBe(0);
    expect(cells(current(), "filled")).toBe(firstWord.length + second.length);
  });

  it("마지막 글자가 겹쳐 들어와도 받아쓰기는 한 번만 보낸다(F6)", async () => {
    const { net } = await toDictation();
    const a = answers("basic");
    for (const [i, sentence] of a.entries()) {
      const all = sentence.join("");
      // 마지막 문장은 끝 글자를 두 번 든 한 사건
      fireEvent.change(input(), {
        target: { value: i === a.length - 1 ? `${all}${all.at(-1)}` : all },
      });
    }
    await screen.findByText("받아쓰기 끝");
    expect(net.count("dictation")).toBe(1);
  });

  it("한글 자판이면 빨간 한글을 칸에 남기지 않고 알림 한 줄 — 영문 글자를 치면 사라진다(F9)", async () => {
    await toDictation();
    fireEvent.change(input(), { target: { value: "ㅈ" } });
    expect(cells(current(), "bad")).toBe(0);
    expect(current().querySelector("[data-wrong-letter]")).toBeNull();
    expect(within(current()).getByRole("status").textContent).toBe(
      "영문 자판으로 바꿔 주세요.",
    );
    const [first] = answers("basic")[0]!;
    fireEvent.change(input(), { target: { value: first![0]! } });
    expect(within(current()).queryByRole("status")).toBeNull();
    expect(cells(current(), "filled")).toBe(1);
  });

  it("조합 입력(예측 자판이 낱말째 다시 보냄)은 확정(compositionend) 전에는 판정하지 않는다 — 치지 않은 글자가 안 들어간다(2차 F2-2)", async () => {
    await toDictation("심화형");
    const a = answers("advanced")[0]!;
    const before = a.slice(0, -1).join("");
    const last = a.at(-1)!;
    expect(last.toLowerCase().startsWith("week")).toBe(true);
    fireEvent.change(input(), { target: { value: before } });
    const filled = cells(current(), "filled");
    expect(filled).toBe(before.length);
    // 자판이 «w» → «we» → «wee» → «week» 를 차례로 다시 보내고 «week» 로 확정한다
    fireEvent.compositionStart(input());
    for (const typed of ["w", "we", "wee", "week"]) {
      fireEvent.change(input(), { target: { value: typed } });
      expect(cells(current(), "filled")).toBe(filled);
      expect(cells(current(), "bad")).toBe(0);
    }
    fireEvent.compositionEnd(input(), { data: "week" });
    expect(cells(current(), "filled")).toBe(filled + 4);
    expect(cells(current(), "bad")).toBe(0);
    expect((input() as HTMLInputElement).value).toBe("");
  });

  it("한글 조합은 확정 전에도 안내 한 줄 — 칸에는 아무것도 안 들어가고 확정 뒤 칸이 빈다(2차 F2-2 · F9)", async () => {
    await toDictation();
    fireEvent.compositionStart(input());
    fireEvent.change(input(), { target: { value: "ㅈ" } });
    expect(within(current()).getByRole("status").textContent).toBe(
      "영문 자판으로 바꿔 주세요.",
    );
    fireEvent.change(input(), { target: { value: "저" } });
    fireEvent.compositionEnd(input(), { data: "저" });
    expect(cells(current(), "filled")).toBe(0);
    expect(cells(current(), "bad")).toBe(0);
    expect((input() as HTMLInputElement).value).toBe("");
    expect(within(current()).getByRole("status").textContent).toBe(
      "영문 자판으로 바꿔 주세요.",
    );
  });

  it("조합 중의 Enter · Space 는 자판의 것 — 넘기지도 다시 틀지도 않는다(2차 F2-2)", async () => {
    const { audio } = await toDictation();
    const plays = audio.plays.length;
    fireEvent.compositionStart(input());
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(input(), { key: " ", isComposing: true });
    expect(within(current()).getByText("여자 · 1 / 3")).toBeTruthy();
    expect(audio.plays).toHaveLength(plays);
  });

  it("조합 시작만 왔고 키에는 조합 표시가 없어도(Safari 의 확정 키 229) Enter · Space 는 자판의 것(3차 3S2 S3)", async () => {
    const { audio } = await toDictation();
    const plays = audio.plays.length;
    fireEvent.compositionStart(input());
    fireEvent.keyDown(input(), { key: "Enter", isComposing: false });
    fireEvent.keyDown(input(), { key: "Enter", isComposing: false });
    fireEvent.keyDown(input(), { key: " ", isComposing: false });
    expect(within(current()).getByText("여자 · 1 / 3")).toBeTruthy();
    expect(audio.plays).toHaveLength(plays);
  });

  it("조합 시작을 놓쳤어도(초점 전에 조합이 시작됨) 키에 조합 표시가 있으면 Enter · Space 는 자판의 것(3차 3S2 S3)", async () => {
    const { audio } = await toDictation();
    const plays = audio.plays.length;
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(input(), { key: "Enter", isComposing: true });
    fireEvent.keyDown(input(), { key: " ", isComposing: true });
    expect(within(current()).getByText("여자 · 1 / 3")).toBeTruthy();
    expect(audio.plays).toHaveLength(plays);
  });

  it("조합 시작을 놓쳤어도 입력에 조합 표시가 있으면 확정 전에는 판정하지 않는다(3차 3S2 S4)", async () => {
    await toDictation("심화형");
    const a = answers("advanced")[0]!;
    const before = a.slice(0, -1).join("");
    fireEvent.change(input(), { target: { value: before } });
    const filled = cells(current(), "filled");
    for (const typed of ["w", "we", "wee"]) {
      const box = input() as HTMLInputElement;
      // React 의 값 추적기를 지나게 원래 세터로 넣는다(fireEvent.change 와 같은 길) — 조합 표시는 InputEvent 에만 실린다
      Object.getOwnPropertyDescriptor(
        HTMLInputElement.prototype,
        "value",
      )!.set!.call(box, typed);
      fireEvent(
        box,
        new InputEvent("input", { bubbles: true, isComposing: true }),
      );
      expect(cells(current(), "filled")).toBe(filled);
      expect(cells(current(), "bad")).toBe(0);
    }
    expect((input() as HTMLInputElement).value).toBe("wee");
  });

  it("입력 칸은 하나 — 문장이 바뀌어도 같은 칸이 초점을 지킨다(폰 자판이 내려갔다 올라오지 않게 · S8)", async () => {
    await toDictation();
    const box = input();
    expect(document.activeElement).toBe(box);
    fireEvent.change(box, {
      target: { value: answers("basic")[0]!.join("") },
    });
    await waitFor(() =>
      expect(within(current()).getByText("남자 · 2 / 3")).toBeTruthy(),
    );
    expect(input()).toBe(box);
    expect(document.activeElement).toBe(box);
  });

  it("마지막 전송이 끝내 안 되면 친 것을 붙든 채 알림 + [다시 보내기] — 누르면 그 묶음을 다시 보낸다(F3)", async () => {
    const { net, clock } = await toDictation();
    net.fail("dictation", 4, "network");
    for (const sentence of answers("basic"))
      fireEvent.change(input(), { target: { value: sentence.join("") } });
    for (const ms of [1000, 2000, 4000]) {
      const before = net.count("dictation");
      await later(clock, ms);
      await waitFor(() => expect(net.count("dictation")).toBe(before + 1));
    }
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("받아쓰기를 보내지 못했습니다.");
    fireEvent.click(within(alert).getByRole("button", { name: "다시 보내기" }));
    expect(await screen.findByText("받아쓰기 끝")).toBeTruthy();
    expect((await screen.findAllByText(/^100$/)).length).toBeGreaterThan(0);
    expect(net.count("dictation")).toBe(5);
  });

  it("응답만 잃었으면 다시 보낸 뒤 엇갈림(CONFLICT)을 다시 읽어 끝 화면으로 — 두 번 채점되지 않는다(F3)", async () => {
    const { net, clock } = await toDictation();
    net.fail("dictation", 1, "lost");
    for (const sentence of answers("basic"))
      fireEvent.change(input(), { target: { value: sentence.join("") } });
    await waitFor(() => expect(net.count("dictation")).toBe(1));
    await later(clock, 1000);
    expect(await screen.findByText("받아쓰기 끝")).toBeTruthy();
    // 들어간 것을 봤으니 더 보내지 않는다 — 시간이 더 가도 셋째 전송 · 알림 없음
    await later(clock, 5000);
    expect(net.count("dictation")).toBe(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("합격선 아래에서 응답만 잃어도 — 판은 받아쓰기에 남고 시도 수만 는다 · 그것을 보고 다시 채점하지 않는다(2차 S2-5 N29)", async () => {
    // 숙제(70 미만 다시)만 합격선 아래에서 받아쓰기에 남는다 — 받아쓰기는 문항 전부로
    const clock = testClock();
    const audio = fakePlayer(clock);
    const hw = practiceHomework();
    const net = flaky(
      practiceSource(clock, [practiceSet()], {
        ...hw,
        policy: { ...hw.policy, dictationScope: "all" },
      }),
    );
    render(
      <ListeningPracticeApp
        source={net.source}
        player={audio.player}
        clock={clock.clock}
      />,
    );
    const card = await screen.findByRole("group", { name: "과제" });
    fireEvent.click(within(card).getByRole("button", { name: "시작" }));
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await act(async () => audio.last().finish());
    fireEvent.click(
      await screen.findByRole("radio", { name: /자전거 고치기/ }),
    );
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    await screen.findByText("받아쓰기 · 심화형");
    net.fail("dictation", 1, "lost");
    // 세 문장을 다 넘겨 0점 — 합격선(70) 아래
    for (let i = 0; i < ITEM1.sentences.length; i++)
      fireEvent.click(
        within(current()).getByRole("button", { name: /넘기기/ }),
      );
    await waitFor(() => expect(net.count("dictation")).toBe(1));
    await later(clock, 1000);
    expect(
      await screen.findByRole("button", { name: "다시 받아쓰기" }),
    ).toBeTruthy();
    await later(clock, 5000);
    expect(net.count("dictation")).toBe(2);
    const id = net.sent.find((x) => x.type === "dictation")!.id;
    expect((await net.stored(id))?.dictation?.attempts).toBe(1);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});
