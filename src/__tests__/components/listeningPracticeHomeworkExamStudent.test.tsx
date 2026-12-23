/**
 * «실전처럼» 낸 과제 — 학생 화면(원장님 2026-12-22 «각종 단계를 출제할 과제마다 커스텀해서 …»).
 *
 *  - 과제 카드 → 안내(회차 이름 자리에 과제 이름) → 도는 중 → 결과. 화면은 혼자 하는 실전처럼과 같은 것이다.
 *  - 끝을 봐야 과제가 끝난다. 하던 판은 «이어 하기», 끝난 판은 «결과 보기».
 *  - 결과는 점수와 합격선(표시만) · «틀린 문항 연습하기»는 그 과제의 단계대로 돌고 다 하면 단추가 사라진다.
 *  - 이 기기의 «하던 실전» 표지는 쓰지 않는다 — 과제 목록이 서버의 판을 안다.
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

import { ListeningAssignments } from "@/components/learn/english-listening/ListeningAssignments";
import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import type {
  PracticeRunStart,
  PracticeToday,
} from "@/components/learn/english-listening/practice/types";
import type { LocalPracticeHomework } from "@/lib/english/listening/practiceLocalSource";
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
  vi.unstubAllGlobals();
});

const DATE = "2026-12-11";
const examHomework = (): LocalPracticeHomework => ({
  ...practiceHomework(DATE),
  mode: "exam",
});

function open(t = testClock(), source?: PracticeSource) {
  const audio = fakePlayer(t);
  const inner = source ?? practiceSource(t, [practiceSet()], examHomework());
  const starts: PracticeRunStart[] = [];
  const view = render(
    <ListeningPracticeApp
      source={{
        ...inner,
        startRun: (input) => {
          starts.push(input);
          return inner.startRun(input);
        },
      }}
      player={audio.player}
      clock={t.clock}
      revised
      homeworkOnly
    />,
  );
  return { t, audio, view, source: inner, starts };
}
const card = () => screen.findByRole("group", { name: "과제" });
const next = () =>
  screen.getByRole("button", { name: /^다음 문항/ }) as HTMLButtonElement;
const STEM_1 = "1. 대화를 듣고, 남자가 주말에 할 일을 고르시오.";
const STEM_2 = "2. 표를 보면서 대화를 듣고, 고른 수업을 고르시오.";

async function answer(name: RegExp | string) {
  fireEvent.click(screen.getByRole("radio", { name }));
  await waitFor(() => expect(next().disabled).toBe(false));
  fireEvent.click(next());
}
/** 1번은 틀리고 2번은 맞혀 끝까지 */
async function finish() {
  fireEvent.click(within(await card()).getByRole("button", { name: "시작" }));
  fireEvent.click(await screen.findByRole("button", { name: "시작" }));
  await screen.findByText(STEM_1);
  await answer(/과제하기/);
  await screen.findByText(STEM_2);
  await answer("③");
  await screen.findByText("맞힌 문항");
}

describe("«실전처럼» 낸 과제 — 학생", () => {
  it("카드 → 안내 — 회차 이름 자리에 과제 이름 · 그날 문항 수", async () => {
    open();
    const box = await card();
    expect(box).toHaveTextContent(
      "실전처럼 · 2문항을 이어 듣고 끝에 채점합니다",
    );
    fireEvent.click(within(box).getByRole("button", { name: "시작" }));
    expect(
      await screen.findByRole("heading", { level: 1, name: "실전처럼" }),
    ).toBeInTheDocument();
    expect(
      screen.getByText("오늘 과제 · 2026 봄 · 실제 기출"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("list", { name: "실전처럼 규칙" }),
    ).toHaveTextContent("2문항을 한 번에 풉니다.");
  });

  it("끝 — 점수와 합격선 · 걸린 시간은 없다 · 이 기기에 표지를 남기지 않는다", async () => {
    const { view } = open();
    await finish();
    const main = screen.getByRole("main", { name: "실전처럼 끝" });
    expect(main).toHaveTextContent("오늘 과제 · 2026 봄 · 실제 기출");
    expect(main).toHaveTextContent("50점");
    expect(main).toHaveTextContent("합격선 70 미달");
    expect(main).not.toHaveTextContent("걸린 시간");
    expect(view.container.querySelector('[data-tone="navy"]')).toBeNull();
    expect(JSON.stringify({ ...localStorage })).not.toContain("examId");
  });

  it("틀린 문항 연습 — 그 과제의 판으로 열고, 과제의 완료와 점수는 그대로다", async () => {
    const { starts, source } = open();
    await finish();
    fireEvent.click(
      screen.getByRole("button", { name: "틀린 1문항 연습하기" }),
    );
    await waitFor(() => expect(starts).toHaveLength(1));
    expect(starts[0]).toMatchObject({
      setId: SET_ID,
      itemId: ITEM(1),
      homeworkId: HOMEWORK_ID,
      homeworkDate: DATE,
      fromExamId: expect.any(String),
    });
    // 받아쓰기형은 과제가 정한다 — 화면이 고르지 않는다
    expect(starts[0]).not.toHaveProperty("dictationForm");
    // 연습은 과제의 완료와 점수를 바꾸지 않는다
    const today = await source.today();
    expect(today.homeworks[0]).toMatchObject({
      mode: "exam",
      exam: { finished: true, score: 50, passed: false },
      items: [{ status: "done" }, { status: "done" }],
    });
  });

  it("끝난 과제 — «오늘 과제를 마쳤습니다.»와 «결과 보기»로 같은 결과를 다시 연다", async () => {
    open();
    await finish();
    fireEvent.click(screen.getByRole("button", { name: /목록으로/ }));
    expect(
      await screen.findByText("오늘 과제를 마쳤습니다."),
    ).toBeInTheDocument();
    const box = await card();
    expect(box).toHaveTextContent("실전처럼 · 50점 · 합격선 70 미달");
    fireEvent.click(within(box).getByRole("button", { name: "결과 보기" }));
    expect(
      await screen.findByRole("main", { name: "실전처럼 끝" }),
    ).toHaveTextContent("합격선 70 미달");
  });

  it("틀린 문항을 모두 연습했으면 단추 대신 그렇다고 적는다", async () => {
    const t = testClock();
    const inner = practiceSource(t, [practiceSet()], examHomework());
    open(t, {
      ...inner,
      getExam: async (id) => {
        const view = await inner.getExam(id);
        return {
          ...view,
          wrong:
            view.wrong?.map((w) => ({ ...w, practiced: true as const })) ??
            null,
        };
      },
    });
    await finish();
    fireEvent.click(screen.getByRole("button", { name: /목록으로/ }));
    // 목록이 새로 읽힌 뒤에 — 그 전에는 카드가 아직 «시작»이다
    await screen.findByText("오늘 과제를 마쳤습니다.");
    fireEvent.click(
      within(await card()).getByRole("button", { name: "결과 보기" }),
    );
    expect(
      await screen.findByText("틀린 문항을 모두 연습했습니다."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /연습하기/ })).toBeNull();
  });

  it("하던 판은 «이어 하기» — 안내 없이 그 자리로 · 나가 있는 사이 끝났으면 결과로", async () => {
    const t = testClock();
    const source = practiceSource(t, [practiceSet()], examHomework());
    await source.startHomeworkExam({
      homeworkId: HOMEWORK_ID,
      homeworkDate: DATE,
    });
    const first = open(t, source);
    fireEvent.click(
      within(await card()).getByRole("button", { name: "이어 하기" }),
    );
    await screen.findByText(STEM_1);
    first.view.unmount();

    // 창을 닫고 나가 있는 사이 두 문항의 시각이 다 지났다 — 서버 시각으로 끝난다
    act(() => t.advance(10 * 60_000));
    open(t, source);
    fireEvent.click(
      within(await card()).getByRole("button", { name: "결과 보기" }),
    );
    expect(
      await screen.findByRole("main", { name: "실전처럼 끝" }),
    ).toHaveTextContent("0점");
  });
});

describe("«실전처럼» 낸 과제 — 영어듣기 첫 화면", () => {
  const todayWith = (
    exam: NonNullable<PracticeToday["homeworks"][number]["exam"]> | null,
    status: "todo" | "doing" | "done",
  ): PracticeToday => ({
    date: DATE,
    homeworks: [
      {
        homeworkId: HOMEWORK_ID,
        mode: "exam",
        policy: practiceHomework().policy,
        exam,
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
          status,
        })),
        late: [],
      },
    ],
  });
  const show = (practice: PracticeToday) => {
    vi.stubGlobal("fetch", async (input: string) =>
      Response.json(
        String(input).includes("/practice/today") ? practice : { data: [] },
      ),
    );
    render(<ListeningAssignments practice />);
  };

  it("남은 과제는 방식을 적고, 끝난 과제는 점수와 «결과 보기»로 남는다", async () => {
    show(todayWith(null, "todo"));
    const row = within(
      await screen.findByRole("list", { name: "배정된 듣기" }),
    ).getByRole("listitem");
    expect(row).toHaveTextContent(
      "실전처럼 · 2문항을 이어 듣고 끝에 채점합니다",
    );
    expect(within(row).getByRole("link", { name: "시작" })).toBeInTheDocument();
  });

  it("끝난 과제", async () => {
    show(
      todayWith(
        {
          examId: "e",
          date: DATE,
          finished: true,
          score: 80,
          correct: 4,
          total: 5,
          passed: true,
        },
        "done",
      ),
    );
    const row = within(
      await screen.findByRole("list", { name: "배정된 듣기" }),
    ).getByRole("listitem");
    expect(row).toHaveTextContent("실전처럼 · 80점 · 합격선 70 이상");
    expect(
      within(row).getByRole("link", { name: "결과 보기" }).getAttribute("href"),
    ).toBe(
      `/learn/english-listening/practice?homework=${HOMEWORK_ID}&date=${DATE}`,
    );
  });
});
