/**
 * 듣기평가 연습 — 실제 학생 화면은 배정된 숙제만(원장님 2026-12-22 «배정된 숙제가 없으면 아무것도 할 수 없도록»).
 *
 *  - `homeworkOnly` — 학년 바꾸기 · «혼자 연습» 회차 목록 · «실전처럼»이 없다. 숙제 묶음(오늘 몫 · 받는 기한 안의 늦은 몫)만.
 *  - 숙제가 없으면 빈 상태 한 줄 · 누를 것이 없다. 다 했으면 «오늘 숙제를 마쳤습니다.»
 *  - 영어듣기 첫 화면의 숙제 줄에서 오면(`openHomework`) 그 몫을 바로 연다.
 *  - 창에 돌아오면 숙제를 다시 읽는다.
 *  - 교사의 «학생 화면» · 시연(`homeworkOnly` 없음)은 지금처럼 회차 · 실전까지 열린다.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import type { PracticeToday } from "@/components/learn/english-listening/practice/types";
import {
  fakePlayer,
  HOMEWORK_ID,
  ITEM,
  practiceHomework,
  practiceSet,
  practiceSource,
  SET_ID,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => {
  localStorage.clear();
});

const doneToday: PracticeToday = {
  date: "2026-12-11",
  homeworks: [
    {
      homeworkId: HOMEWORK_ID,
      policy: {
        dictationScope: "wrongOnly",
        dictationForm: "basic",
        passMark: 70,
        retryBelowPass: true,
      },
      items: [1, 2].map((n) => ({
        setId: SET_ID,
        itemId: ITEM(n),
        grade: "middle2",
        year: 2026,
        round: 1,
        kind: "original",
        number: n,
        type: "number",
        runId: null,
        status: "done",
      })),
      late: [],
    },
  ],
};

describe("배정된 숙제만", () => {
  it("숙제가 없으면 빈 상태 한 줄 · 학년 · 혼자 연습 · 실전처럼이 없고 누를 것이 없다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    render(
      <ListeningPracticeApp
        source={practiceSource(clock)}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
      />,
    );
    expect(
      await screen.findByText(
        "배정된 과제가 없습니다. 선생님이 과제를 내면 여기에 표시됩니다.",
      ),
    ).toBeTruthy();
    const main = screen.getByRole("main");
    expect(within(main).queryAllByRole("button")).toEqual([]);
    expect(screen.queryByText("혼자 연습")).toBeNull();
    expect(screen.queryByText("실전처럼")).toBeNull();
    expect(screen.queryByText("학년")).toBeNull();
  });

  it("숙제가 있으면 숙제 묶음만 — [시작]은 숙제 판으로", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = practiceSource(clock, [practiceSet()], practiceHomework());
    const starts: unknown[] = [];
    render(
      <ListeningPracticeApp
        source={{
          ...source,
          startRun: (input) => {
            starts.push(input);
            return source.startRun(input);
          },
        }}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
      />,
    );
    const card = await screen.findByRole("group", { name: "과제" });
    expect(within(card).getByText("과제 · 오늘")).toBeTruthy();
    expect(screen.queryByText("혼자 연습")).toBeNull();
    expect(screen.queryByText("실전처럼")).toBeNull();
    expect(screen.queryByRole("button", { name: "바꾸기" })).toBeNull();
    fireEvent.click(within(card).getByRole("button", { name: "시작" }));
    await screen.findByRole("radio", { name: /자전거 고치기/ });
    expect(starts[0]).toMatchObject({
      setId: SET_ID,
      itemId: ITEM(1),
      homeworkId: HOMEWORK_ID,
      homeworkDate: "2026-12-11",
    });
  });

  it("오늘 숙제를 다 했으면 «오늘 숙제를 마쳤습니다.» · 누를 것이 없다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = practiceSource(clock);
    render(
      <ListeningPracticeApp
        source={{ ...source, today: async () => doneToday }}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
      />,
    );
    expect(await screen.findByText("오늘 과제를 마쳤습니다.")).toBeTruthy();
    expect(within(screen.getByRole("main")).queryAllByRole("button")).toEqual(
      [],
    );
  });

  it("과제를 끝내면 «과제 목록으로» — 회차 목록이 없는 화면이라 «회차 목록으로»라고 하지 않는다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const hw = practiceHomework();
    render(
      <ListeningPracticeApp
        source={practiceSource(clock, [practiceSet()], {
          ...hw,
          itemIds: [hw.itemIds[0]!],
        })}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "시작" }));
    await vi.waitFor(() => expect(audio.plays.length).toBeGreaterThan(0));
    await act(async () => audio.last().finish());
    fireEvent.click(
      await screen.findByRole("radio", { name: /자전거 고치기/ }),
    );
    const back = await screen.findByRole("button", { name: "과제 목록으로" });
    expect(screen.queryByText("회차 목록으로")).toBeNull();
    fireEvent.click(back);
    expect(
      await screen.findByText("오늘 과제를 마쳤습니다."),
    ).toBeInTheDocument();
  });

  it("영어듣기 첫 화면의 숙제 줄에서 오면 그 몫을 바로 연다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    render(
      <ListeningPracticeApp
        source={practiceSource(clock, [practiceSet()], practiceHomework())}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
        openHomework={{ homeworkId: HOMEWORK_ID, date: "2026-12-11" }}
      />,
    );
    expect(
      await screen.findByRole("radio", { name: /자전거 고치기/ }),
    ).toBeTruthy();
    expect(screen.getByText("과제", { selector: "span" })).toBeTruthy();
  });

  it("첫 화면에서 연 몫은 나가기 · 없는 몫이면 첫 화면으로 돌아간다(옛 과제 목록을 보이지 않는다)", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const onHome = vi.fn();
    const { unmount } = render(
      <ListeningPracticeApp
        source={practiceSource(clock, [practiceSet()], practiceHomework())}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
        openHomework={{ homeworkId: HOMEWORK_ID, date: "2026-12-11" }}
        onHome={onHome}
      />,
    );
    await screen.findByRole("radio", { name: /자전거 고치기/ });
    fireEvent.click(screen.getByRole("button", { name: "나가기" }));
    expect(onHome).toHaveBeenCalledTimes(1);
    unmount();

    // 이미 지난 몫 · 없는 몫을 짚은 주소 — 과제 목록 대신 첫 화면으로
    const missing = vi.fn();
    render(
      <ListeningPracticeApp
        source={practiceSource(clock, [practiceSet()], practiceHomework())}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
        openHomework={{ homeworkId: HOMEWORK_ID, date: "2026-11-01" }}
        onHome={missing}
      />,
    );
    await act(async () => {
      await Promise.resolve();
    });
    await vi.waitFor(() => expect(missing).toHaveBeenCalledTimes(1));
  });

  it("창에 돌아오면 숙제를 다시 읽는다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = practiceSource(clock);
    const today = vi.fn(source.today);
    render(
      <ListeningPracticeApp
        source={{ ...source, today }}
        player={audio.player}
        clock={clock.clock}
        revised
        homeworkOnly
      />,
    );
    await screen.findByText(
      "배정된 과제가 없습니다. 선생님이 과제를 내면 여기에 표시됩니다.",
    );
    expect(today).toHaveBeenCalledTimes(1);
    await act(async () => {
      window.dispatchEvent(new Event("focus"));
    });
    expect(today).toHaveBeenCalledTimes(2);
  });

  it("교사의 «학생 화면» · 시연(homeworkOnly 없음)은 회차 · 실전까지 열린다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    render(
      <ListeningPracticeApp
        source={practiceSource(clock)}
        player={audio.player}
        clock={clock.clock}
        revised
      />,
    );
    expect(await screen.findByText("혼자 연습")).toBeTruthy();
    expect(screen.getByText("실전처럼")).toBeTruthy();
    expect(screen.getByRole("button", { name: "바꾸기" })).toBeTruthy();
  });
});
