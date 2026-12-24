import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ArcadeApp } from "@/components/math-arcade/ArcadeApp";
import { EntryGame } from "@/components/math-arcade/EntryGame";
import { drillEntry, type DrillItem } from "@/lib/math-arcade/drill";
import { exampleItems } from "@/lib/math-arcade/examples";
import { readWeakKinds } from "@/lib/math-arcade/weak";
import { JOURNEY_THEMES } from "@/lib/math-explorers/journeyThemes";

const KEY = "중1::2. 정수와 유리수";
// 숫자는 수식으로 조판돼 글자로 찾을 수 없다 — 이름에 한글만 쓴다
const NAMES = ["", "가", "나"];
const item = (n: number, over: Partial<DrillItem> = {}): DrillItem => ({
  id: `t${n}:0`,
  kind: `t${n}`,
  label: `유형 ${NAMES[n]}`,
  lines: [{ text: `물음 ${NAMES[n]}` }],
  answer: { values: [["3", "4"]] },
  unit: "",
  correct: "$\\frac{3}{4}$",
  why: `푸는 길 ${NAMES[n]}`,
  ...over,
});
const theme = JOURNEY_THEMES.classic;
const app = (drillPool: DrillItem[], chapterKey = KEY) =>
  render(
    <ArcadeApp
      pool={{
        chapterKey,
        grade: chapterKey.split("::")[0]!,
        chapterTitle: "정수와 유리수",
        truth: [],
        cloze: [],
      }}
      drillPool={drillPool}
      boardCards={[]}
      theme={theme}
      guide={null}
      today="done"
      seed={1}
    />,
  );
const write = (value: string) => {
  fireEvent.change(screen.getByRole("textbox"), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: /확인/ }));
};

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  localStorage.clear();
});

describe("답 쓰기 게임의 화면", () => {
  it("약분 안 한 답은 다시 쓰게 하고, 고치면 그 말이 사라지고, 맞으면 저절로 넘어간다", () => {
    vi.useFakeTimers();
    render(
      <EntryGame
        game="drill"
        items={[drillEntry(item(1)), drillEntry(item(2))]}
        theme={theme}
        crumb="중1"
        onExit={() => {}}
        onDone={() => {}}
      />,
    );
    write("6/8");
    expect(screen.getByText("값은 맞아요. 기약분수로 써요.")).toBeTruthy();
    fireEvent.change(screen.getByRole("textbox"), { target: { value: "3/" } });
    expect(screen.queryByText("값은 맞아요. 기약분수로 써요.")).toBeNull();
    write("0.75");
    expect(screen.getByText("맞았어요")).toBeTruthy();
    act(() => void vi.advanceTimersByTime(5000));
    expect(screen.getByText("물음 나")).toBeTruthy();
    expect(screen.getByRole<HTMLInputElement>("textbox").value).toBe("");
  });

  it("틀리면 푸는 길을 보이고, 끝에 다시 볼 유형을 적고, 다음 판을 위해 남긴다", () => {
    app([item(1)]);
    fireEvent.click(screen.getByRole("button", { name: "유형 계산 시작" }));
    fireEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
    write("5");
    expect(screen.getByText("푸는 길 가")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "결과 보기" }));
    expect(screen.getByText("다음 판에 먼저 나와요")).toBeTruthy();
    expect(readWeakKinds(localStorage, KEY)).toEqual({ t1: 2 });
    fireEvent.click(screen.getByRole("button", { name: "틀린 것만 다시" }));
  });

  it("보기 문항은 정답과 내 답을 갈라 보인다", () => {
    render(
      <EntryGame
        game="drill"
        items={[
          drillEntry(
            item(1, {
              answer: undefined,
              choices: ["2x", "3x", "4x", "5x"],
              answerIndex: 1,
              correct: "$3x$",
            }),
          ),
        ]}
        theme={theme}
        crumb="중1"
        onExit={() => {}}
        onDone={() => {}}
      />,
    );
    const choices = () =>
      screen
        .getAllByRole("button")
        .filter((each) => each.hasAttribute("data-answer-control"));
    fireEvent.click(choices()[0]!);
    expect(choices().map((each) => each.dataset.state)).toEqual([
      "no",
      "ok",
      "rest",
      "rest",
    ]);
  });

  it("예·반례 쓰기는 조건에 맞는 어떤 답이든 받는다", () => {
    const items = exampleItems("중1::1. 소인수분해", "소인수분해");
    render(
      <EntryGame
        game="example"
        items={[items[3]!]}
        theme={theme}
        crumb="중1"
        onExit={() => {}}
        onDone={() => {}}
      />,
    );
    write("35");
    expect(screen.getByText("맞았어요")).toBeTruthy();
  });

  it("재료가 없는 단원에서는 두 게임을 닫고, 학년 식으로 노는 게임은 그렇게 적는다", () => {
    app([], "초5::1-2 약수와 배수");
    expect(screen.queryByRole("button", { name: "유형 계산 시작" })).toBeNull();
    expect(screen.getAllByText("중학 단원에서 열려요")).toHaveLength(2);
    cleanup();
    app([item(1)]);
    const calc = screen.getByRole("region", { name: "연산" });
    expect(within(calc).getAllByText("중1 전체의 식")).toHaveLength(2);
  });
});
