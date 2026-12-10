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
  buildDictation,
  itemNames,
} from "@/lib/english/listening/practice/dictation";
import {
  fakePlayer,
  practiceSet,
  practiceSource,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => localStorage.clear());

const ITEM1 = practiceSet().items[0]!;
const answers = (form: "basic" | "advanced") =>
  ITEM1.sentences.map(
    (s) => buildDictation(s.en, form, itemNames(ITEM1.sentences)).answers,
  );

async function toDictation(form: "기본형" | "심화형" = "기본형") {
  const clock = testClock();
  const audio = fakePlayer(clock);
  render(
    <ListeningPracticeApp
      source={practiceSource(clock)}
      player={audio.player}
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
  return { audio, clock };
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
