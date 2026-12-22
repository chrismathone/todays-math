/**
 * 학생 화면 — 선생님이 짠 문제풀이 단계(원장님 2026-12-22)대로 칸을 그린다. 원천은 서버와 같은 순수 함수를 쓰는 메모리 원천이다.
 */
import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ListeningPracticeApp } from "@/components/learn/english-listening/practice/ListeningPracticeApp";
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import type {
  PracticeBlock,
  PracticeFlowSteps,
} from "@/contracts/listeningPracticeSteps.contract";
import {
  fakePlayer,
  flaky,
  ITEM,
  practiceHomework,
  practiceSet,
  practiceSource,
  testClock,
} from "../helpers/listeningPracticeScreen";
import { installDialogPolyfill } from "../helpers/textbookContentPicker";

installDialogPolyfill();
afterEach(() => localStorage.clear());

const steps = (
  blocks: PracticeBlock[],
  listen: PracticeFlowSteps["listen"] = "together",
): PracticeFlowSteps => ({ v: 1, listen, blocks });

/** 과제를 열어 첫 문항까지 */
async function open(
  own: PracticeFlowSteps,
  wrap: (s: PracticeSource) => PracticeSource = (s) => s,
) {
  const clock = testClock();
  const audio = fakePlayer(clock);
  const homework = practiceHomework();
  const source = wrap(
    practiceSource(clock, [practiceSet()], {
      ...homework,
      itemIds: [ITEM(1)],
      policy: { ...homework.policy, steps: own },
    }),
  );
  render(
    <ListeningPracticeApp
      source={source}
      player={audio.player}
      clock={clock.clock}
      revised
      homeworkOnly
    />,
  );
  fireEvent.click(await screen.findByRole("button", { name: "시작" }));
  await waitFor(() => expect(audio.plays.length).toBeGreaterThan(0));
  const finish = () =>
    act(async () => {
      audio.last().finish();
    });
  /** 지금 문장부터 끝까지 듣는다 */
  const hearAll = async (count = 3) => {
    for (let i = 0; i < count; i++) {
      await finish();
      if (i < count - 1)
        fireEvent.click(screen.getByRole("button", { name: "다음" }));
    }
  };
  const pick = async (n: number) =>
    act(async () => {
      fireEvent.click(screen.getAllByRole("radio")[n - 1]!);
    });
  /** 지금 문장을 다 친다 */
  const type = async (text: string) =>
    act(async () => {
      fireEvent.change(screen.getByLabelText("받아쓰기 입력"), {
        target: { value: text },
      });
    });
  return { clock, audio, finish, hearAll, pick, type };
}
const press = (name: string) =>
  act(async () => {
    fireEvent.click(screen.getByRole("button", { name }));
  });

describe("학생 화면 — 문제풀이 단계", () => {
  it("과제 카드에 차례가 짧게 적힌다", async () => {
    const clock = testClock();
    const homework = practiceHomework();
    render(
      <ListeningPracticeApp
        source={practiceSource(clock, [practiceSet()], {
          ...homework,
          policy: {
            ...homework.policy,
            steps: steps([
              { id: "a", kind: "notice", who: "wrong" },
              { id: "b", kind: "explain", who: "all" },
            ]),
          },
        })}
        player={fakePlayer(clock).player}
        clock={clock.clock}
        revised
        homeworkOnly
      />,
    );
    expect(
      await screen.findByText("듣기 · 문제 → 틀림 안내 → 정답 · 해설"),
    ).toBeInTheDocument();
  });

  it("안내 → 대본 없이 → 영문과 해석 → 다시 풀기 → 받아쓰기(한 번 · 넘기기) → 해설 → 끝", async () => {
    const t = await open(
      steps([
        { id: "a", kind: "notice", who: "wrong" },
        {
          id: "b",
          kind: "relisten",
          who: "wrong",
          text: "none",
          advance: "manual",
        },
        {
          id: "c",
          kind: "relisten",
          who: "wrong",
          text: "enKo",
          advance: "manual",
        },
        { id: "d", kind: "retry", who: "wrong", until: "once" },
        {
          id: "e",
          kind: "dictation",
          who: "wrong",
          form: "advanced",
          until: "once",
          ko: false,
        },
        { id: "f", kind: "explain", who: "wrong" },
      ]),
    );
    // 듣는 동안 문제가 보이고, 고르면 바로 낸다
    expect(screen.queryByRole("button", { name: "확인" })).toBeNull();
    await t.pick(1);
    expect(
      await screen.findByRole("heading", { name: "틀렸습니다" }),
    ).toBeInTheDocument();
    await press("다시 듣기 시작");
    // 대본 없이 — 영문도 해석 스위치도 없다 · 첫 문장이 곧장 난다
    expect(screen.getByText("1번 문장")).toBeInTheDocument();
    expect(screen.queryByText(/What will you do/)).toBeNull();
    expect(screen.queryByLabelText("해석 보기")).toBeNull();
    expect(t.audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    await t.hearAll();
    // 이어진 둘째 다시 듣기 — 처음 문장부터 다시, 해석은 켜진 채
    await press("다시 듣기 시작");
    expect(screen.getByText("What will you do this weekend?")).toBeVisible();
    expect(screen.getByText("주말에 뭐 해?")).toBeVisible();
    expect(t.audio.last()).toMatchObject({ startMs: 0, endMs: 2000 });
    await t.hearAll();
    await press("다시 풀기");
    await t.pick(3);
    // 받아쓰기 한 번 — [넘기기]가 있다
    expect(await screen.findByText("받아쓰기 · 심화형")).toBeInTheDocument();
    for (let i = 0; i < 3; i++)
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /넘기기/ }));
      });
    expect(await screen.findByText("정답 · 해설")).toBeInTheDocument();
    expect(screen.getByText("자전거 고치기")).toBeInTheDocument();
    expect(screen.getByText("처음 고른 답")).toBeInTheDocument();
    expect(screen.getByText("잘 되길 바라.")).toBeInTheDocument();
    await press("다음 문항");
    expect(await screen.findByText("받아쓰기 끝")).toBeInTheDocument();
  });

  it("다시 듣기에서 «저절로» — 문장이 끝나면 다음 문장이 난다 · 다 들어야 넘어간다", async () => {
    const t = await open(
      steps([
        {
          id: "b",
          kind: "relisten",
          who: "wrong",
          text: "en",
          advance: "auto",
        },
      ]),
    );
    await t.pick(1);
    const next = () => screen.getByRole("button", { name: "다음 문항" });
    await waitFor(() => expect(next()).toBeDisabled());
    for (let i = 0; i < 3; i++) {
      await t.finish();
      await act(async () => t.clock.tick(800));
    }
    expect(next()).toBeEnabled();
    await press("다음 문항");
    // 받아쓰기가 없는 과제 — 점수 화면 없이 과제 끝
    expect(await screen.findByLabelText("회차 끝")).toBeInTheDocument();
    expect(await screen.findByText("받아쓰기 없음")).toBeInTheDocument();
  });

  it("받아쓰기 칸 둘이 이어져도 — 둘째 칸은 처음부터(«다시» 화면이 아니다) · 끝은 다시 듣기 없음", async () => {
    const block = (id: string, form: "basic" | "advanced"): PracticeBlock => ({
      id,
      kind: "dictation",
      who: "all",
      form,
      until: "once",
      ko: true,
    });
    const t = await open(steps([block("a", "advanced"), block("b", "basic")]));
    await t.pick(2);
    expect(await screen.findByText("받아쓰기 · 심화형")).toBeInTheDocument();
    expect(screen.getByText("주말에 뭐 해?")).toBeInTheDocument();
    const skipAll = async () => {
      while (screen.queryByRole("button", { name: /넘기기/ }))
        await act(async () => {
          fireEvent.click(screen.getByRole("button", { name: /넘기기/ }));
          await Promise.resolve();
        });
    };
    for (let i = 0; i < 3; i++)
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /넘기기/ }));
      });
    expect(await screen.findByText("받아쓰기 · 기본형")).toBeInTheDocument();
    expect(screen.queryByText("받아쓰기 · 다시")).toBeNull();
    await skipAll();
    expect(await screen.findByText("받아쓰기 끝")).toBeInTheDocument();
    await press("다음 문항");
    expect(await screen.findByText(/다시 듣기 없음/)).toBeInTheDocument();
  });

  it("듣고 나서 보기 — 듣는 동안 문제가 없고, 다 들으면 나온다", async () => {
    const t = await open(steps([], "after"));
    expect(screen.queryAllByRole("radio")).toHaveLength(0);
    await t.finish();
    await waitFor(() => expect(screen.getAllByRole("radio")).toHaveLength(3));
    expect(screen.queryByRole("button", { name: "확인" })).toBeNull();
    await t.pick(1);
    expect(await screen.findByLabelText("회차 끝")).toBeInTheDocument();
  });

  it("«다음 칸»의 응답을 잃어도 한 칸만 넘어간다", async () => {
    let shaky: ReturnType<typeof flaky> | null = null;
    const t = await open(
      steps([
        { id: "a", kind: "notice", who: "wrong" },
        { id: "b", kind: "explain", who: "wrong" },
        {
          id: "c",
          kind: "dictation",
          who: "wrong",
          form: "basic",
          until: "correct",
          ko: true,
        },
      ]),
      (s) => (shaky = flaky(s)).source,
    );
    await t.pick(1);
    await screen.findByRole("heading", { name: "틀렸습니다" });
    shaky!.fail("next", 1, "lost");
    await press("정답 · 해설 보기");
    await act(async () => t.clock.tick(1000));
    expect(await screen.findByText("정답 · 해설")).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "받아쓰기 시작" }),
    ).toBeInTheDocument();
    // 맞힐 때까지 — 넘기기가 없다
    await press("받아쓰기 시작");
    expect(await screen.findByText("받아쓰기 · 기본형")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /넘기기/ })).toBeNull();
  });
});
