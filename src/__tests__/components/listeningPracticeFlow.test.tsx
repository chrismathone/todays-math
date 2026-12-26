/**
 * 듣기평가 연습 학생 화면(D-166 · Hi-fi H1 — 원장님 2026-12-11) — 회차 목록 → 고르기 창 → 한 문항 흐름.
 * 원천은 서버 없이 도는 메모리 원천(서버와 같은 순수 함수)이고, 재생기는 가짜다(구간을 끝내면 기기 시계가 그만큼 간다).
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
import { PracticeSourceError } from "@/components/learn/english-listening/practice/source";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import type { PracticeRoundRecord } from "@/components/learn/english-listening/practice/types";
import {
  ASSET,
  ITEM,
  fakePlayer,
  flaky,
  practiceHomework,
  practiceSet,
  practiceSource,
  SET_HIGH,
  SET_ID,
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

async function openRound(form: "기본형" | "심화형" = "기본형") {
  const clock = testClock();
  const audio = fakePlayer(clock);
  const source = practiceSource(clock, [
    practiceSet(),
    practiceSet(SET_HIGH, "high"),
  ]);
  const view = render(
    <ListeningPracticeApp source={source} player={audio.player} />,
  );
  const row = await screen.findByRole("listitem", { name: "2026 봄" });
  fireEvent.click(within(row).getByRole("button", { name: "열기" }));
  const dialog = await screen.findByRole("dialog", { name: "2026 봄 · 중2" });
  fireEvent.click(within(dialog).getByRole("radio", { name: /실제 기출/ }));
  fireEvent.click(within(dialog).getByRole("button", { name: form }));
  fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
  await screen.findByText("대화를 한 번 들려줍니다.");
  return { clock, audio, source, view };
}

async function finishListening(audio: ReturnType<typeof fakePlayer>) {
  // 이 문항의 재생이 선 뒤에(앞 문항의 끝난 재생을 또 끝내지 않는다)
  await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
  await act(async () => audio.last().finish());
  await screen.findByText("문제");
}

describe("회차 목록", () => {
  it("자기 학년이 기본 · 회차마다 한 줄 · 판 넷의 한 번에 맞힌 수 · 아래 메뉴는 켜진 채", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const { container } = render(
      <ListeningPracticeApp
        source={practiceSource(clock, [
          practiceSet(),
          practiceSet(SET_HIGH, "high"),
        ])}
        player={audio.player}
      />,
    );
    expect(
      await screen.findByRole("heading", { level: 1, name: "듣기평가 연습" }),
    ).toBeTruthy();
    const grade = screen.getByText("학년").parentElement!;
    expect(within(grade).getByText("중2")).toBeTruthy();
    expect(within(grade).getByRole("button", { name: "바꾸기" })).toBeTruthy();
    const row = screen.getByRole("listitem", { name: "2026 봄" });
    // 판 넷 — 기록이 없으면 «–»
    expect(row.textContent).toContain("기출–");
    expect(row.textContent).toContain("상–");
    expect(within(row).getByRole("button", { name: "열기" })).toBeTruthy();
    expect(
      container.querySelector('[data-student-practice="true"]'),
    ).toBeNull();
  });

  it("학년 «바꾸기»는 공용 고르기 창 — 고른 학년의 회차만 보인다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    render(
      <ListeningPracticeApp
        source={practiceSource(clock)}
        player={audio.player}
      />,
    );
    fireEvent.click(await screen.findByRole("button", { name: "바꾸기" }));
    const dialog = await screen.findByRole("dialog", { name: "학년" });
    fireEvent.click(within(dialog).getByRole("radio", { name: /^고1/ }));
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() =>
      expect(screen.queryByRole("listitem", { name: "2026 봄" })).toBeNull(),
    );
    expect(screen.getByText("이 학년의 회차가 아직 없습니다.")).toBeTruthy();
  });

  it("고르기 창 — 판 넷(없는 판은 못 고름) · 받아쓰기 형 · [닫기] [시작]", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    render(
      <ListeningPracticeApp
        source={practiceSource(clock, [
          practiceSet(),
          practiceSet(SET_HIGH, "high"),
        ])}
        player={audio.player}
      />,
    );
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    fireEvent.click(within(row).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog", { name: "2026 봄 · 중2" });
    const radios = within(dialog).getAllByRole("radio");
    expect(radios.map((r) => r.closest("label")!.textContent)).toEqual([
      expect.stringContaining("실제 기출"),
      expect.stringContaining("변형 하"),
      expect.stringContaining("변형 중"),
      expect.stringContaining("변형 상"),
    ]);
    expect(radios.map((r) => (r as HTMLInputElement).disabled)).toEqual([
      false,
      true,
      true,
      false,
    ]);
    expect(
      within(dialog)
        .getByRole("button", { name: "기본형" })
        .getAttribute("aria-pressed"),
    ).toBe("true");
    expect(within(dialog).getByText(/이 회차 동안 그대로 갑니다/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "닫기" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});

describe("한 문항 — 듣기 · 문제", () => {
  it("듣기는 글자 없이 남은 시간만 · 문항 구간을 튼다 · 푸는 동안 아래 메뉴를 숨긴다", async () => {
    const { audio, view } = await openRound();
    expect(screen.getByText("듣기")).toBeTruthy();
    expect(screen.queryByText(/남자가 주말에 할 일/)).toBeNull();
    expect(screen.getByText("0:06")).toBeTruthy();
    expect(audio.last()).toMatchObject({
      url: `/media/${SET_ID}/audio/${ASSET}`,
      startMs: 0,
      endMs: 6000,
    });
    expect(
      view.container.querySelector('[data-student-practice="true"]'),
    ).not.toBeNull();
    expect(screen.getByText("1")).toBeTruthy();
    expect(screen.getByRole("button", { name: "나가기" })).toBeTruthy();
  });

  it("음성이 끝나면 문제 — [확인]은 고르기 전에 꺼져 있다 · 맞으면 결과 없이 받아쓰기로", async () => {
    const { audio } = await openRound();
    await finishListening(audio);
    expect(
      screen.getByText("1. 대화를 듣고, 남자가 주말에 할 일을 고르시오."),
    ).toBeTruthy();
    const confirm = screen.getByRole("button", { name: "확인" });
    expect((confirm as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(confirm);
    expect(await screen.findByText(/받아쓰기 · 기본형/)).toBeTruthy();
    expect(screen.queryByText("틀렸습니다")).toBeNull();
  });

  it("번호뿐인 보기(표 문항)는 번호를 한 번만 그린다 · 발문 그림은 판의 판 번호를 싣는다(setVersion · 세트 저장소 2차)", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const base = practiceSource(clock);
    // 판 응답에 판 번호가 실린다 — 화면은 그 번호로 그림 주소를 짓는다
    type Run = Awaited<ReturnType<typeof base.getRun>>;
    const v4 = (run: Run): Run => ({ ...run, setVersion: 4 });
    const source = {
      ...base,
      startRun: async (i: Parameters<typeof base.startRun>[0]) =>
        v4(await base.startRun(i)),
      getRun: async (id: string) => v4(await base.getRun(id)),
      runEvent: async (...a: Parameters<typeof base.runEvent>) =>
        v4(await base.runEvent(...a)),
    };
    render(<ListeningPracticeApp source={source} player={audio.player} />);
    // 1번을 먼저 끝내 두고 2번으로 간다 — 혼자 연습은 회차 차례대로
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    fireEvent.click(within(row).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    await screen.findByText(/받아쓰기 · 기본형/);
    for (let i = 0; i < 3; i++)
      fireEvent.click(await screen.findByRole("button", { name: /넘기기/ }));
    fireEvent.click(await screen.findByRole("button", { name: "다음 문항" }));
    await finishListening(audio);
    const choice = screen.getByRole("radio", { name: "③" }).closest("label")!;
    expect(choice.textContent).toBe("③");
    const stem = screen.getByRole("img", { name: "2번 표" });
    expect(stem.getAttribute("src")).toBe(
      `/media/${SET_ID}/image/dev/test/q2-stem.png?v=4`,
    );
  });
});

describe("숙제", () => {
  it("오늘 숙제는 목록 맨 위 한 칸 — 회차 · 판 · 교사가 정한 받아쓰기 · [시작]은 숙제 판으로 연다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = practiceSource(clock, [practiceSet()], practiceHomework());
    const starts: unknown[] = [];
    const watched = {
      ...source,
      startRun: (input: Parameters<typeof source.startRun>[0]) => {
        starts.push(input);
        return source.startRun(input);
      },
    };
    render(<ListeningPracticeApp source={watched} player={audio.player} />);
    const card = await screen.findByRole("group", { name: "과제" });
    expect(within(card).getByText("과제 · 오늘")).toBeTruthy();
    expect(within(card).getByText("2026 봄 · 실제 기출")).toBeTruthy();
    expect(
      within(card).getByText("받아쓰기 심화형 · 틀린 문항만 · 70 미만 다시"),
    ).toBeTruthy();
    // 숙제 칸은 «혼자 연습» 줄보다 위
    const self = screen.getByText("혼자 연습");
    expect(
      card.compareDocumentPosition(self) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    fireEvent.click(within(card).getByRole("button", { name: "시작" }));
    await screen.findByText("대화를 한 번 들려줍니다.");
    expect(starts[0]).toMatchObject({
      setId: SET_ID,
      homeworkId: practiceHomework().homeworkId,
      homeworkDate: "2026-12-11",
    });
    expect(screen.getByText("과제", { selector: "span" })).toBeTruthy();
  });

  it("숙제를 다 했으면 칸에 «끝냈습니다» · 단추 없음", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const hw = practiceHomework();
    const source = practiceSource(clock, [practiceSet()], {
      ...hw,
      itemIds: [hw.itemIds[0]!],
    });
    render(<ListeningPracticeApp source={source} player={audio.player} />);
    const card = await screen.findByRole("group", { name: "과제" });
    fireEvent.click(within(card).getByRole("button", { name: "시작" }));
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    // 맞혔고 «틀린 문항만» 받아쓰기라 받아쓰기 없이 끝 → 회차 끝 → 목록
    fireEvent.click(
      await screen.findByRole("button", { name: "회차 목록으로" }),
    );
    const done = await screen.findByRole("group", { name: "과제" });
    expect(within(done).getByText(/끝냈습니다/)).toBeTruthy();
    expect(within(done).queryByRole("button")).toBeNull();
  });
});

describe("회차 끝", () => {
  it("마지막 문항 뒤 — 밝은 판 · 한 번에 맞힌 문항 / 문항 수 · 받아쓰기 평균 · 미달 · 다시 들은 횟수 · 유형별 · 아래 메뉴는 보인다", async () => {
    const { audio, view } = await openRound();
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    for (let i = 0; i < 3; i++)
      fireEvent.click(await screen.findByRole("button", { name: /넘기기/ }));
    fireEvent.click(await screen.findByRole("button", { name: "다음 문항" }));
    // 2번은 틀린 뒤 다시 들어 맞힌다
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: "①" }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 듣기 시작" }),
    );
    for (;;) {
      await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
      await act(async () => audio.last().finish());
      const next = screen.getByRole("button", {
        name: "다음",
      }) as HTMLButtonElement;
      if (next.disabled) break;
      fireEvent.click(next);
    }
    const back = screen.getByRole("button", {
      name: "문제로 돌아가기",
    }) as HTMLButtonElement;
    await waitFor(() => expect(back.disabled).toBe(false));
    fireEvent.click(back);
    fireEvent.click(await screen.findByRole("radio", { name: "③" }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    while (!screen.queryByRole("main", { name: "회차 끝" }))
      fireEvent.click(
        await screen.findByRole("button", { name: /넘기기|다음 문항/ }),
      );
    const result = await screen.findByRole("main", { name: "회차 끝" });
    expect(within(result).getByText("2026 봄 · 중2 · 실제 기출")).toBeTruthy();
    expect(within(result).getByText("한 번에 맞힌 문항")).toBeTruthy();
    expect(result.querySelector("p:nth-child(2)")?.textContent).toBe("1/ 2");
    expect(within(result).getByText("받아쓰기 평균")).toBeTruthy();
    expect(within(result).getByText(/^미달 \d문항$/)).toBeTruthy();
    expect(within(result).getByText("다시 들은 횟수")).toBeTruthy();
    expect(within(result).getByText(/^1문항 · \d+분$/)).toBeTruthy();
    expect(within(result).getByRole("list", { name: "유형별" })).toBeTruthy();
    expect(
      view.container.querySelector('[data-student-practice="true"]'),
    ).toBeNull();
    fireEvent.click(
      within(result).getByRole("button", { name: "회차 목록으로" }),
    );
    await screen.findByRole("listitem", { name: "2026 봄" });
  });
});

/** 회차 기록을 서버가 준 값으로 바꿔 끼운 원천 — 화면이 판 응답을 모아 다시 세지 않는지 본다(F8) */
function withRecord(
  source: PracticeSource,
  record: (setId: string) => PracticeRoundRecord | null,
): PracticeSource {
  return { ...source, roundRecord: async (setId) => record(setId) };
}
const serverItem = (
  n: number,
  edit: Partial<PracticeRoundRecord["items"][number]> = {},
) => ({
  itemId: ITEM(n),
  number: n,
  type: "purpose",
  done: true,
  firstTryCorrect: false,
  dictationFirstScore: null,
  dictationFirstPassed: null,
  sentencePlays: 0,
  elapsedMs: 120_000,
  ...edit,
});

/** 1 · 2번을 맞혀 받아쓰기는 넘기고 회차 끝까지 */
async function solveBoth(audio: ReturnType<typeof fakePlayer>) {
  for (const answer of [/자전거 고치기/, /^③$/]) {
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: answer }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    // 받아쓰기를 넘기고 다음 문항 — 다음 문항의 듣기나 회차 끝이 뜰 때까지
    for (;;) {
      const next = await waitFor(() => {
        if (
          screen.queryByRole("main", { name: "회차 끝" }) ||
          screen.queryByText("대화를 한 번 들려줍니다.")
        )
          return null;
        const button = screen.queryByRole("button", {
          name: /넘기기|다음 문항/,
        });
        if (!button) throw new Error("기다림");
        return button;
      });
      if (!next) break;
      fireEvent.click(next);
    }
  }
  return screen.findByRole("main", { name: "회차 끝" });
}

describe("회차 끝은 서버 기록의 숫자(검토 F8 · 연습 서버 §10.8 학생 3)", () => {
  it("혼자 연습 — 이번 판에서 다 맞혔어도 «한 번에»는 서버 줄의 수 · 아랫줄은 문항 칸", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = withRecord(practiceSource(clock), (setId) => ({
      setId,
      total: 2,
      done: 2,
      firstTryCorrect: 0,
      dictationAverage: 42,
      sentencePlays: 9,
      byType: { purpose: { total: 2, done: 2, firstTryCorrect: 0 } },
      items: [
        serverItem(1, {
          sentencePlays: 9,
          dictationFirstScore: 42,
          dictationFirstPassed: false,
        }),
        serverItem(2),
      ],
    }));
    render(<ListeningPracticeApp source={source} player={audio.player} />);
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    fireEvent.click(within(row).getByRole("button", { name: "열기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
    const result = await solveBoth(audio);
    await waitFor(() =>
      expect(result.querySelector("p:nth-child(2)")?.textContent).toBe("0/ 2"),
    );
    expect(within(result).getByText("42")).toBeTruthy();
    expect(within(result).getByText("미달 1문항")).toBeTruthy();
    expect(within(result).getByText("9")).toBeTruthy();
    expect(within(result).getByText("1문항 · 4분")).toBeTruthy();
  });

  it("숙제 — 그 숙제 문항의 서버 칸만 모아 센다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = withRecord(
      practiceSource(clock, [practiceSet()], practiceHomework()),
      (setId) => ({
        setId,
        total: 5,
        done: 5,
        firstTryCorrect: 4,
        dictationAverage: null,
        sentencePlays: 0,
        byType: { purpose: { total: 5, done: 5, firstTryCorrect: 4 } },
        // 숙제 문항(1 · 2)은 서버의 첫 답이 둘 다 틀림 — 다른 문항의 맞힘은 세지 않는다
        items: [
          serverItem(1),
          serverItem(2, { elapsedMs: 60_000 }),
          serverItem(3, { firstTryCorrect: true }),
        ],
      }),
    );
    render(<ListeningPracticeApp source={source} player={audio.player} />);
    const card = await screen.findByRole("group", { name: "과제" });
    fireEvent.click(within(card).getByRole("button", { name: "시작" }));
    const result = await solveBoth(audio);
    await waitFor(() =>
      expect(result.querySelector("p:nth-child(2)")?.textContent).toBe("0/ 2"),
    );
    expect(within(result).getByText("0문항 · 3분")).toBeTruthy();
  });
});

describe("이어 하기(검토 F7 · 연습 서버 §10.8 학생 1 · 9차 §0 64)", () => {
  const withResume = (
    source: PracticeSource,
    n: number | null,
    opened: number | null = n,
  ) => ({
    ...source,
    sets: async () =>
      (await source.sets()).map((set) => ({
        ...set,
        progress: {
          firstTry: 0,
          done: 1,
          dictationAverage: null,
          resumeNumber: n,
        },
      })),
    setItems: async (setId: string) => {
      const plan = await source.setItems(setId);
      return plan && { ...plan, resumeNumber: opened };
    },
  });
  const openWith = async (source: PracticeSource) => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const view = render(
      <ListeningPracticeApp source={source} player={audio.player} />,
    );
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    return { row, view };
  };
  const startFrom = async (row: HTMLElement) => {
    fireEvent.click(within(row).getByRole("button", { name: "이어 하기" }));
    const dialog = await screen.findByRole("dialog");
    fireEvent.click(
      within(dialog).getByRole("button", { name: /^이어 하기|^시작/ }),
    );
    await screen.findByText("대화를 한 번 들려줍니다.");
  };

  it("이어 할 번호가 2 이상이면 «이어 하기» · «N−1번까지» · 시작은 그 번호", async () => {
    const { row } = await openWith(withResume(practiceSource(testClock()), 2));
    expect(within(row).getByText("1번까지")).toBeTruthy();
    await startFrom(row);
    expect(screen.getByText("2", { selector: "b" })).toBeTruthy();
  });

  it("서버가 null(이어 할 것 없음 — 안 한 회차 · 한 회독 끝)을 주면 «열기»", async () => {
    const { row } = await openWith(
      withResume(practiceSource(testClock()), null),
    );
    expect(within(row).getByRole("button", { name: "열기" })).toBeTruthy();
    expect(within(row).queryByText(/번까지|번부터/)).toBeNull();
  });

  it("null 이 아니면 첫 번호(1)여도 «이어 하기» — 글은 «0번까지»가 아니라 «1번부터»(9차 §0 64)", async () => {
    const { row } = await openWith(withResume(practiceSource(testClock()), 1));
    expect(within(row).getByText("1번부터")).toBeTruthy();
    expect(within(row).queryByText(/번까지/)).toBeNull();
    await startFrom(row);
    expect(screen.getByText("1", { selector: "b" })).toBeTruthy();
  });

  it("회차를 열 때 받은 null 이 목록의 옛 번호를 이긴다 — 다른 기기에서 한 회독을 끝냈으면 처음부터(2차 S2-1)", async () => {
    const { row } = await openWith(
      withResume(practiceSource(testClock()), 2, null),
    );
    expect(within(row).getByText("1번까지")).toBeTruthy();
    await startFrom(row);
    expect(screen.getByText("1", { selector: "b" })).toBeTruthy();
  });
});

describe("시연의 «문항 바로 열기»", () => {
  it("주소의 번호는 처음 열 때만 — 1번을 끝내면 2번 · 옮길 때마다 지금 자리를 알린다 · 다시 그려도 지금 문항에서", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const source = practiceSource(clock);
    const moves: ({ setId: string; number: number } | null)[] = [];
    const view = render(
      <ListeningPracticeApp
        source={source}
        player={audio.player}
        startAt={{ setId: SET_ID, number: 1 }}
        onPosition={(at) => moves.push(at)}
      />,
    );
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /자전거 고치기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    for (let i = 0; i < 3; i++)
      fireEvent.click(await screen.findByRole("button", { name: /넘기기/ }));
    fireEvent.click(await screen.findByRole("button", { name: "다음 문항" }));
    await finishListening(audio);
    expect(screen.getByRole("radio", { name: "③" })).toBeTruthy();
    expect(moves).toEqual([
      { setId: SET_ID, number: 1 },
      { setId: SET_ID, number: 2 },
    ]);
    // 개발 서버가 화면을 다시 그리면(빠른 새로 고침) 시연은 알린 자리로 다시 연다 — 1번으로 돌아가지 않는다
    view.unmount();
    render(
      <ListeningPracticeApp
        source={source}
        player={audio.player}
        startAt={moves.at(-1)!}
        onPosition={(at) => moves.push(at)}
      />,
    );
    // 2번은 이미 들었다 — 연 판을 이어 받아 문제에서 연다
    expect(
      await screen.findByRole("region", { name: "2번 문항" }),
    ).toBeTruthy();
    expect(await screen.findByRole("radio", { name: "③" })).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "나가기" }));
    await screen.findByRole("listitem", { name: "2026 봄" });
    expect(moves.at(-1)).toBeNull();
  });
});

describe("틀렸을 때 — 문장 다시 듣기", () => {
  it("틀렸습니다 → 문장 하나씩 · 다 들어야 «문제로 돌아가기» · 첫 번째는 해석 없음", async () => {
    const { audio } = await openRound();
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    expect(
      await screen.findByRole("heading", { name: "틀렸습니다" }),
    ).toBeTruthy();
    // 정답은 알려 주지 않는다
    expect(screen.queryByText(/자전거 고치기/)).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "다시 듣기 시작" }));
    expect(await screen.findByText("다시 듣기 · 1 / 3")).toBeTruthy();
    expect(screen.getByText("What will you do this weekend?")).toBeTruthy();
    expect(screen.queryByText("주말에 뭐 해?")).toBeNull();
    expect(screen.queryByRole("checkbox", { name: "해석 보기" })).toBeNull();
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    const back = screen.getByRole("button", { name: "문제로 돌아가기" });
    expect((back as HTMLButtonElement).disabled).toBe(true);
    expect(
      screen.getByText(/해석은 두 번째로 틀리면 켤 수 있습니다/),
    ).toBeTruthy();
    for (let i = 0; i < 3; i++) {
      await act(async () => audio.last().finish());
      if (i < 2) {
        fireEvent.click(screen.getByRole("button", { name: "다음" }));
        await screen.findByText(`다시 듣기 · ${i + 2} / 3`);
        await waitFor(() =>
          expect(
            screen
              .getByTestId("relisten-dots")
              .querySelectorAll('[data-state="heard"]').length,
          ).toBe(i + 1),
        );
      }
    }
    await screen.findByText("다 들었습니다.");
    await waitFor(() =>
      expect((back as HTMLButtonElement).disabled).toBe(false),
    );
    fireEvent.click(back);
    expect(await screen.findByText("문제")).toBeTruthy();
  });

  it("두 번째로 틀리면 해석 스위치 — 켜면 우리말이 보인다 · Space 는 다시 재생", async () => {
    const { audio } = await openRound();
    await finishListening(audio);
    const wrongOnce = async () => {
      fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
      fireEvent.click(screen.getByRole("button", { name: "확인" }));
      fireEvent.click(
        await screen.findByRole("button", { name: "다시 듣기 시작" }),
      );
      for (let i = 0; i < 3; i++) {
        await act(async () => audio.last().finish());
        if (i < 2) {
          fireEvent.click(screen.getByRole("button", { name: "다음" }));
          await screen.findByText(`다시 듣기 · ${i + 2} / 3`);
        }
      }
      await screen.findByText("다 들었습니다.");
    };
    await wrongOnce();
    fireEvent.click(screen.getByRole("button", { name: "문제로 돌아가기" }));
    await screen.findByText("문제");
    fireEvent.click(screen.getByRole("radio", { name: /캠핑 가기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 듣기 시작" }),
    );
    const toggle = await screen.findByRole("checkbox", { name: "해석 보기" });
    fireEvent.click(toggle);
    expect(await screen.findByText("주말에 뭐 해?")).toBeTruthy();
    const plays = audio.plays.length;
    fireEvent.keyDown(window, { key: " ", code: "Space" });
    await waitFor(() => expect(audio.plays.length).toBe(plays + 1));
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
  });
});

describe("다시 듣기 넘어가기 — 판에 적힌 값(시험 · 숙제를 만들 때 고른 것)", () => {
  /** 판 응답에 `relistenAdvance` 를 싣는 원천(연습 서버가 판에 적어 보내는 꼴) */
  function withAdvance(
    source: ReturnType<typeof practiceSource>,
    value: "manual" | "auto",
  ): ReturnType<typeof practiceSource> {
    const tag = <T extends object>(view: T) => ({
      ...view,
      relistenAdvance: value,
    });
    return {
      ...source,
      startRun: async (input) => tag(await source.startRun(input)),
      getRun: async (id) => tag(await source.getRun(id)),
      runEvent: async (...args) => tag(await source.runEvent(...args)),
    };
  }

  async function wrongAt(
    value: "manual" | "auto",
    rejection?: PracticeSourceError | "network",
  ) {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const other = withAdvance(practiceSource(clock), value);
    const net = flaky(other);
    if (rejection) net.fail("heard", 4, rejection);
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
    fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 듣기 시작" }),
    );
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    return { clock, audio, net, other };
  }

  async function failedFirstSentence(mode: "manual" | "auto") {
    const view = await wrongAt(mode, "network");
    await act(async () => view.audio.last().finish());
    for (const ms of [1000, 2000, 4000]) await later(view.clock, ms);
    const alert = await screen.findByRole("alert");
    expect(view.net.count("heard")).toBe(4);
    expect(await view.net.heard()).toEqual([]);
    expect(view.audio.plays).toHaveLength(2);
    const retry = within(alert).getByRole("button", { name: "다시 보내기" });
    return { ...view, retry };
  }

  it.each(["network", "conflict", "early"] as const)(
    "다른 창에서 또 틀려 2라운드가 되면 대기하던 첫 라운드의 들음을 보내지 않는다 (%s)",
    async (failure) => {
      const { clock, audio, net, retry, other } =
        await failedFirstSentence("auto");
      net.fail(
        "heard",
        1,
        failure === "early"
          ? new PracticeSourceError(409, "TOO_EARLY", "이름")
          : failure,
      );
      fireEvent.click(retry);
      await waitFor(() => expect(net.count("heard")).toBe(5));

      const id = net.sent.find((e) => e.type === "heard")!.id;
      let run = await other.getRun(id);
      for (const sentence of [0, 1, 2]) {
        clock.advance(2000);
        run = await other.runEvent(id, run.revision, {
          type: "heard",
          sentence,
        });
      }
      run = await other.runEvent(id, run.revision, { type: "retry" });
      run = await other.runEvent(id, run.revision, {
        type: "answer",
        choice: 3,
      });
      expect(run.practice).toMatchObject({ round: 2, heard: [] });

      // 둘째 문장의 충돌로 이 창도 다음 라운드임을 안다.
      fireEvent.click(screen.getByRole("button", { name: "다음" }));
      await act(async () => audio.last().finish());
      expect(net.count("heard")).toBe(6);
      await later(clock, 1000);
      expect(await net.heard()).toEqual([]);
      expect(net.count("heard")).toBe(6);
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );

  it("auto — 망 복구 뒤 [다시 보내기]로 들음이 저장되면 다음 문장부터 한 번만 이어 간다", async () => {
    const { audio, clock, net, retry } = await failedFirstSentence("auto");
    await act(async () => {
      fireEvent.click(retry);
    });
    expect(await net.heard()).toEqual([0]);
    expect(screen.queryByRole("alert")).toBeNull();
    await later(clock, 800);
    expect(audio.plays).toHaveLength(3);
    expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 4000 });
    await act(async () => audio.last().finish());
    await later(clock, 800);
    expect(audio.last()).toMatchObject({ startMs: 4000, endMs: 6000 });
    await act(async () => audio.last().finish());
    await later(clock, 32_000);
    expect(await net.heard()).toEqual([0, 1, 2]);
    expect(net.count("heard")).toBe(7);
    expect(audio.plays).toHaveLength(4);
  });

  it("다른 문장을 튼 뒤 이전 들음을 다시 보내면 기록만 복구한다", async () => {
    const { audio, clock, net, retry } = await failedFirstSentence("auto");
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    const second = audio.last();
    await act(async () => {
      fireEvent.click(retry);
    });
    await later(clock, 2000);
    expect(await net.heard()).toEqual([0]);
    expect(audio.plays).toHaveLength(3);
    expect(audio.last()).toBe(second);
    expect(second.settled).toBe(false);
  });

  it("manual — [다시 보내기]가 성공해도 스스로 넘기지 않는다", async () => {
    const { audio, clock, net, retry } = await failedFirstSentence("manual");
    await act(async () => {
      fireEvent.click(retry);
    });
    await later(clock, 2000);
    expect(await net.heard()).toEqual([0]);
    expect(audio.plays).toHaveLength(2);
  });

  it("auto — 한 문장이 끝나면 0.8초 쉬고 다음 문장 · 끝까지 · 마지막 뒤에는 멈춘다", async () => {
    const { clock, audio } = await wrongAt("auto");
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    await act(async () => audio.last().finish());
    await later(clock, 700);
    expect(audio.plays).toHaveLength(2);
    await later(clock, 200);
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 4000 }),
    );
    expect(screen.getByText(/다시 듣기 · 2 \/ 3/)).toBeTruthy();
    await act(async () => audio.last().finish());
    await later(clock, 800);
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 4000, endMs: 6000 }),
    );
    await act(async () => audio.last().finish());
    await later(clock, 2000);
    expect(audio.plays).toHaveLength(4);
    const back = screen.getByRole("button", {
      name: "문제로 돌아가기",
    }) as HTMLButtonElement;
    await waitFor(() => expect(back.disabled).toBe(false));
  });

  it("들음이 409로 거절되면 알림을 남기고 자동 재생과 전송을 멈춘다", async () => {
    const { clock, audio, net } = await wrongAt(
      "auto",
      new PracticeSourceError(409, "LATE_CLOSED", "기한이 지났습니다."),
    );
    await act(async () => audio.last().finish());
    expect(await screen.findByRole("alert")).toBeTruthy();
    await later(clock, 32_000);
    expect(net.count("heard")).toBe(1);
    expect(audio.plays).toHaveLength(2);
    expect(heardDots()).toBe(0);
  });

  it("auto — 마지막 문장 뒤 앞에 못 들은 문장이 남았으면 0.8초 쉬고 처음 못 들은 문장으로 · 다 들으면 멈춘다(원장님 2026-12-11 · 검토 S10)", async () => {
    const { clock, audio } = await wrongAt("auto");
    // 1번이 도는 중에 [다음] — 1번은 못 들은 채 2번으로
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 4000 }),
    );
    await act(async () => audio.last().finish());
    await later(clock, 800);
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 4000, endMs: 6000 }),
    );
    await act(async () => audio.last().finish());
    await later(clock, 700);
    expect(audio.last()).toMatchObject({ startMs: 4000, endMs: 6000 });
    await later(clock, 100);
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 }),
    );
    expect(screen.getByText(/다시 듣기 · 1 \/ 3/)).toBeTruthy();
    const plays = audio.plays.length;
    await act(async () => audio.last().finish());
    await later(clock, 3000);
    expect(audio.plays).toHaveLength(plays);
    const back = screen.getByRole("button", {
      name: "문제로 돌아가기",
    }) as HTMLButtonElement;
    await waitFor(() => expect(back.disabled).toBe(false));
  });

  it("auto — 사이에 [이전]을 누르면 기다리던 넘김은 걷고 그 문장부터 다시 이어 간다", async () => {
    const { clock, audio } = await wrongAt("auto");
    await act(async () => audio.last().finish());
    await later(clock, 800);
    await waitFor(() => expect(audio.plays).toHaveLength(3));
    await act(async () => audio.last().finish());
    fireEvent.click(screen.getByRole("button", { name: "이전" }));
    await later(clock, 800);
    // [이전]이 1번 문장을 틀었고, 기다리던 3번 넘김은 없다
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    expect(audio.plays).toHaveLength(4);
  });

  it("manual(값이 없을 때도) — 한 문장이 끝나면 멈춘다", async () => {
    const { clock, audio } = await wrongAt("manual");
    await act(async () => audio.last().finish());
    await later(clock, 3000);
    expect(audio.plays).toHaveLength(2);
    expect(screen.getByText(/다시 듣기 · 1 \/ 3/)).toBeTruthy();
  });
});

describe("말하는 사람 표시(원장님 2026-12-11)", () => {
  it("한글 글자만 — W «여자» · M «남자» · 단추처럼 보이는 바탕 없음", async () => {
    const { audio } = await openRound();
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 듣기 시작" }),
    );
    expect(await screen.findByText("여자")).toBeTruthy();
    expect(screen.queryByText("W")).toBeNull();
  });

  it("문장의 화자가 하나뿐인 문항(안내 방송 등)은 어디에도 표시하지 않는다", async () => {
    const clock = testClock();
    const audio = fakePlayer(clock);
    const set = practiceSet();
    for (const sentence of set.items[0]!.sentences) sentence.speaker = "N";
    const source = practiceSource(clock, [set]);
    render(<ListeningPracticeApp source={source} player={audio.player} />);
    const row = await screen.findByRole("listitem", { name: "2026 봄" });
    fireEvent.click(within(row).getByRole("button", { name: "열기" }));
    fireEvent.click(
      within(await screen.findByRole("dialog")).getByRole("button", {
        name: "시작",
      }),
    );
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 듣기 시작" }),
    );
    await screen.findByText(/다시 듣기 · 1 \/ 3/);
    expect(screen.queryByText("설명")).toBeNull();
    expect(screen.queryByText("N")).toBeNull();
  });
});

describe("다시 듣기 — 끝까지 들어야 «들음» · 안 들은 문장 안내(원장님 2026-12-11)", () => {
  it("재생 중 [다음] → 앞 문장은 빈 점 · 안내 줄 · 마지막 [다음]은 처음 안 들은 문장으로 · 다 들으면 «문제로 돌아가기»", async () => {
    const { audio } = await openRound();
    await finishListening(audio);
    fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
    fireEvent.click(screen.getByRole("button", { name: "확인" }));
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 듣기 시작" }),
    );
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    // 1번 문장이 도는 중에 [다음]
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 4000 }),
    );
    await act(async () => audio.last().finish());
    const dots = () =>
      [...document.querySelectorAll('[data-testid="relisten-dots"] i')].map(
        (i) => i.getAttribute("data-state"),
      );
    await waitFor(() => expect(dots()).toEqual(["todo", "current", "todo"]));
    await waitFor(() =>
      expect(
        screen.getByText("1번 문장을 끝까지 듣지 않았습니다."),
      ).toBeTruthy(),
    );
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 4000, endMs: 6000 }),
    );
    await act(async () => audio.last().finish());
    // 마지막 문장 — [다음]은 꺼지지 않고 처음 안 들은 1번으로 가서 튼다
    const next = screen.getByRole("button", {
      name: "다음",
    }) as HTMLButtonElement;
    await waitFor(() => expect(next.disabled).toBe(false));
    const back = screen.getByRole("button", {
      name: "문제로 돌아가기",
    }) as HTMLButtonElement;
    expect(back.disabled).toBe(true);
    fireEvent.click(next);
    await waitFor(() =>
      expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 }),
    );
    expect(screen.getByText(/다시 듣기 · 1 \/ 3/)).toBeTruthy();
    await act(async () => audio.last().finish());
    await waitFor(() => expect(back.disabled).toBe(false));
    expect(screen.getByText("다 들었습니다.")).toBeTruthy();
    expect(
      (screen.getByRole("button", { name: "다음" }) as HTMLButtonElement)
        .disabled,
    ).toBe(false);
  });
});

/** 망이 흔들리는 원천으로 회차를 연다 — 화면 시계를 같이 넣는다(다시 보내기의 1 · 2 · 4초) */
async function openFlaky(edit?: (source: PracticeSource) => void) {
  const clock = testClock();
  const audio = fakePlayer(clock);
  const base = practiceSource(clock, [practiceSet()]);
  edit?.(base);
  const net = flaky(base);
  const view = render(
    <ListeningPracticeApp
      source={net.source}
      player={audio.player}
      clock={clock.clock}
    />,
  );
  const row = await screen.findByRole("listitem", { name: "2026 봄" });
  fireEvent.click(within(row).getByRole("button", { name: "열기" }));
  const dialog = await screen.findByRole("dialog", { name: "2026 봄 · 중2" });
  fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
  await screen.findByText("대화를 한 번 들려줍니다.");
  return { clock, audio, net, view };
}

/** 1번을 틀려 다시 듣기 첫 문장이 도는 데까지 */
async function toRelisten(audio: ReturnType<typeof fakePlayer>) {
  await finishListening(audio);
  fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
  fireEvent.click(screen.getByRole("button", { name: "확인" }));
  fireEvent.click(
    await screen.findByRole("button", { name: "다시 듣기 시작" }),
  );
  await waitFor(() =>
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 2000 }),
  );
}

const heardDots = () =>
  document.querySelectorAll(
    '[data-testid="relisten-dots"] [data-state="heard"]',
  ).length;

describe("보내기가 실패하면 다시 보낸다(검토 F1 · F2 — 원장님 «heard 전송 실패는 다시 보낸다»를 전송 전부로)", () => {
  it("«들음»이 망 오류면 1초 뒤 같은 판 번호로 다시 — 알림 없이 점이 찬다", async () => {
    const { audio, net, clock } = await openFlaky();
    net.fail("heard", 1, "network");
    await toRelisten(audio);
    await act(async () => audio.last().finish());
    await waitFor(() => expect(net.count("heard")).toBe(1));
    expect(await net.heard()).toEqual([]);
    await later(clock, 1000);
    await waitFor(async () => expect(await net.heard()).toEqual([0]));
    // 다음 문장으로 가면 1번 점은 찬 점
    fireEvent.click(screen.getByRole("button", { name: "다음" }));
    expect(heardDots()).toBe(1);
    const sends = net.sent.filter((x) => x.type === "heard");
    expect(sends).toHaveLength(2);
    expect(sends[1]!.revision).toBe(sends[0]!.revision);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("들어갔는데 응답만 잃었으면 — 같은 번호로 다시 보내 엇갈림(CONFLICT)이 오면 다시 읽어 들어간 것을 보고 멈춘다", async () => {
    const { audio, net, clock } = await openFlaky();
    net.fail("heard", 1, "lost");
    await toRelisten(audio);
    await act(async () => audio.last().finish());
    await waitFor(() => expect(net.count("heard")).toBe(1));
    await later(clock, 1000);
    await waitFor(async () => expect(await net.heard()).toEqual([0]));
    await later(clock, 10_000);
    expect(net.count("heard")).toBe(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("다른 화면과 엇갈리면(CONFLICT) 다시 읽고 1초 뒤 다시", async () => {
    const { audio, net, clock } = await openFlaky();
    net.fail("heard", 1, "conflict");
    await toRelisten(audio);
    await act(async () => audio.last().finish());
    await waitFor(() => expect(net.count("heard")).toBe(1));
    await later(clock, 1000);
    await waitFor(async () => expect(await net.heard()).toEqual([0]));
    expect(net.count("heard")).toBe(2);
  });

  it("끝내 안 되면(1 · 2 · 4초 뒤 세 번) 알림 + [다시 보내기] — 누르면 소리 없이 그 문장의 «들음»만", async () => {
    const { audio, net, clock } = await openFlaky();
    net.fail("heard", 4, "server");
    await toRelisten(audio);
    await act(async () => audio.last().finish());
    for (const ms of [1000, 2000, 4000]) {
      const before = net.count("heard");
      await later(clock, ms);
      await waitFor(() => expect(net.count("heard")).toBe(before + 1));
    }
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("들은 문장을 저장하지 못했습니다.");
    const plays = audio.plays.length;
    fireEvent.click(within(alert).getByRole("button", { name: "다시 보내기" }));
    await waitFor(async () => expect(await net.heard()).toEqual([0]));
    expect(net.count("heard")).toBe(5);
    expect(audio.plays.length).toBe(plays);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("«듣기 끝»이 끝내 안 되면 알림 + [다시 보내기] — 소리를 다시 틀지 않고 «듣기 끝»만 보낸다", async () => {
    const { audio, net, clock } = await openFlaky();
    net.fail("listened", 4, "network");
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await act(async () => audio.last().finish());
    for (const ms of [1000, 2000, 4000]) {
      const before = net.count("listened");
      await later(clock, ms);
      await waitFor(() => expect(net.count("listened")).toBe(before + 1));
    }
    const alert = await screen.findByRole("alert");
    const plays = audio.plays.length;
    fireEvent.click(within(alert).getByRole("button", { name: "다시 보내기" }));
    expect(await screen.findByText("문제")).toBeTruthy();
    expect(audio.plays.length).toBe(plays);
    expect(net.count("listened")).toBe(5);
  });
});

describe("음원을 못 틀면(검토 B2)", () => {
  it("듣기 — 음원 오류면 한 줄 + [다시 듣기](같은 구간 다시)", async () => {
    const { audio } = await openFlaky();
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await act(async () => audio.last().fail("error"));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("음원을 받지 못했습니다.");
    fireEvent.click(screen.getByRole("button", { name: "다시 듣기" }));
    await waitFor(() => expect(audio.plays).toHaveLength(2));
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 6000 });
    await act(async () => audio.last().finish());
    expect(await screen.findByText("문제")).toBeTruthy();
  });

  it("듣기 — 서버가 음원을 거절했으면(404) 그 까닭 · [다시 듣기] 없이 [나가기]만", async () => {
    const { audio } = await openFlaky((source) => {
      source.mediaProblem = async () =>
        new PracticeSourceError(404, "NOT_FOUND", "없음");
    });
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await act(async () => audio.last().fail("error"));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("음원을 찾을 수 없습니다.");
    expect(screen.queryByRole("button", { name: "다시 듣기" })).toBeNull();
    expect(screen.getByRole("button", { name: "나가기" })).toBeTruthy();
  });

  it("누름 밖 재생이 막히면 «듣기 시작» — 누르면 깨우고 같은 구간을 다시", async () => {
    const { audio } = await openFlaky();
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await act(async () => audio.last().fail("blocked"));
    const before = audio.unlocks();
    fireEvent.click(await screen.findByRole("button", { name: "듣기 시작" }));
    expect(audio.unlocks()).toBe(before + 1);
    expect(audio.plays).toHaveLength(2);
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 6000 });
  });

  it("다시 듣기 문장을 못 틀면 한 줄 — [다시 재생]으로 다시", async () => {
    const { audio, net } = await openFlaky();
    await toRelisten(audio);
    await act(async () => audio.last().fail("stalled"));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toContain("음원을 받지 못했습니다.");
    fireEvent.click(screen.getByRole("button", { name: /다시\s*재생/ }));
    await act(async () => audio.last().finish());
    await waitFor(async () => expect(await net.heard()).toEqual([0]));
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("밖에서 멈추면(2차 F2-1 — 이어폰 빼기 · 잠금 화면)", () => {
  it("듣기 — «소리가 멈췄습니다.» + [이어 듣기] · 누르면 멈춘 문장 처음부터 끝까지", async () => {
    const { audio, clock } = await openFlaky();
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    // 둘째 문장(2 ~ 4초) 가운데서 멈췄다 — 3초를 들었다
    act(() => {
      clock.advance(3000);
      audio.last().progress(3000);
    });
    await act(async () => audio.last().fail("paused"));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toBe("소리가 멈췄습니다.");
    expect(screen.queryByRole("button", { name: "다시 듣기" })).toBeNull();
    const before = audio.unlocks();
    fireEvent.click(screen.getByRole("button", { name: "이어 듣기" }));
    expect(audio.unlocks()).toBe(before + 1);
    await waitFor(() => expect(audio.plays).toHaveLength(2));
    expect(audio.last()).toMatchObject({ startMs: 2000, endMs: 6000 });
    expect(screen.queryByRole("alert")).toBeNull();
    // 원의 남은 시간은 이어 든 자리부터 — 2초부터 1초를 더 들었으면 3초 남음(3차 3S2 S2)
    const timer = () => screen.getByRole("timer", { name: "남은 시간" });
    expect(timer().textContent).toContain("0:04");
    act(() => audio.last().progress(1000));
    expect(timer().textContent).toContain("0:03");
    await act(async () => audio.last().finish());
    expect(await screen.findByText("문제")).toBeTruthy();
  });

  it("듣기 — 첫 문장 앞에서 멈췄으면 처음부터 · 이어 듣다 또 멈추면 그 문장부터", async () => {
    const { audio } = await openFlaky();
    await waitFor(() => expect(audio.plays.at(-1)?.settled).toBe(false));
    await act(async () => audio.last().fail("paused"));
    fireEvent.click(await screen.findByRole("button", { name: "이어 듣기" }));
    await waitFor(() => expect(audio.plays).toHaveLength(2));
    expect(audio.last()).toMatchObject({ startMs: 0, endMs: 6000 });
    // 이어 들은 구간 안에서 4.5초(셋째 문장)
    act(() => audio.last().progress(4500));
    await act(async () => audio.last().fail("paused"));
    fireEvent.click(await screen.findByRole("button", { name: "이어 듣기" }));
    await waitFor(() => expect(audio.plays).toHaveLength(3));
    expect(audio.last()).toMatchObject({ startMs: 4000, endMs: 6000 });
  });

  it("다시 듣기 문장이 멈추면 한 줄 — [다시 재생]으로 다시", async () => {
    const { audio } = await openFlaky();
    await toRelisten(audio);
    await act(async () => audio.last().fail("paused"));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "소리가 멈췄습니다. 다시 재생해 주세요.",
    );
  });
});

describe("다시 열기(검토 S1)", () => {
  it("새로고침 뒤 열린 판을 다시 열면 그 단계에서 — 이미 들은 문항(문제 단계)은 다시 틀지 않는다", async () => {
    const clock = testClock();
    const source = practiceSource(clock);
    const open = async (audio: ReturnType<typeof fakePlayer>) => {
      const view = render(
        <ListeningPracticeApp source={source} player={audio.player} />,
      );
      const row = await screen.findByRole("listitem", { name: "2026 봄" });
      fireEvent.click(within(row).getByRole("button", { name: "열기" }));
      const dialog = await screen.findByRole("dialog");
      fireEvent.click(within(dialog).getByRole("button", { name: "시작" }));
      return view;
    };
    const first = fakePlayer(clock);
    const view = await open(first);
    await finishListening(first);
    view.unmount();
    const second = fakePlayer(clock);
    await open(second);
    expect(await screen.findByText("문제")).toBeTruthy();
    expect(screen.getByRole("radio", { name: /자전거 고치기/ })).toBeTruthy();
    expect(second.plays).toHaveLength(0);
  });
});

describe("접근성(검토 S7)", () => {
  it("보기 묶음의 이름은 발문 · 단계가 바뀌어 누른 단추가 사라지면 초점은 새 단계의 머리로", async () => {
    const { audio } = await openFlaky();
    await finishListening(audio);
    expect(
      screen.getByRole("group", { name: /^1\. 대화를 듣고/ }),
    ).toBeTruthy();
    fireEvent.click(screen.getByRole("radio", { name: /과제하기/ }));
    const confirm = screen.getByRole("button", { name: "확인" });
    confirm.focus();
    fireEvent.click(confirm);
    const wrong = await screen.findByRole("heading", { name: "틀렸습니다" });
    await waitFor(() => expect(document.activeElement).toBe(wrong));
    const start = screen.getByRole("button", { name: "다시 듣기 시작" });
    start.focus();
    fireEvent.click(start);
    const step = await screen.findByText("다시 듣기 · 1 / 3");
    await waitFor(() => expect(document.activeElement).toBe(step));
  });
});
