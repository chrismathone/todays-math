/**
 * 학생 화면 — 선생님이 짠 문제풀이 단계(원장님 2026-12-22)대로 칸을 그린다. 원천은 서버와 같은 순수 함수를 쓰는 메모리 원천이다.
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
import type { PracticeSource } from "@/components/learn/english-listening/practice/source";
import type { PracticeRunView } from "@/components/learn/english-listening/practice/types";
import type { OwnListeningItem } from "@/contracts/listeningPracticeOwn.contract";
import {
  advanceItem,
  startItem,
  type ItemFlowEvent,
  type ItemFlowState,
} from "@/lib/english/listening/practice/flow";
import { projectRun } from "@/lib/english/listening/practice/view";
import {
  itemShape,
  wholeListenPolicy,
} from "@/lib/english/listening/practice/wholeListen";
import {
  PRACTICE_DEFAULT_STEPS,
  type PracticeBlock,
  type PracticeFlowSteps,
} from "@/contracts/listeningPracticeSteps.contract";
import {
  fakePlayer,
  flaky,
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
afterEach(() => localStorage.clear());

const steps = (
  blocks: PracticeBlock[],
  listen: PracticeFlowSteps["listen"] = "together",
): PracticeFlowSteps => ({ v: 1, listen, blocks });

/** 과제를 열어 첫 문항까지 */
async function open(
  own: PracticeFlowSteps,
  wrap: (s: PracticeSource, now: () => Date) => PracticeSource = (s) => s,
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
    clock.now,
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

/**
 * 1번에 문장마다의 시각이 없다 — 대본은 글로만. 메모리 원천은 연습 세트(문장이 꼭 있다)만 받아, 판만 서버와 같은 순수 함수로 돈다.
 */
const untimed =
  (own: PracticeFlowSteps) =>
  (base: PracticeSource, now: () => Date): PracticeSource => {
    const { sentences, ...rest } = practiceSet().items[0]!;
    const item = {
      ...rest,
      sentences: [],
      script: sentences.map(({ speaker, en, ko }) => ({ speaker, en, ko })),
    } as OwnListeningItem;
    let state: ItemFlowState | null = null;
    let revision = 1;
    const view = async () =>
      projectRun(
        {
          id: "run",
          revision,
          set_id: SET_ID,
          set_version: 1,
          item_id: item.itemId,
          homework_id: HOMEWORK_ID,
          homework_date: "2026-12-11",
          state: state!,
          dictation_result: null,
        },
        item,
        now().toISOString(),
      ) as PracticeRunView;
    return {
      ...base,
      startRun: () => {
        state ??= startItem(
          itemShape(item),
          wholeListenPolicy({ ...practiceHomework().policy, steps: own }),
          now().toISOString(),
        );
        return view();
      },
      getRun: view,
      runEvent: (_id, _revision, event) => {
        const next = advanceItem(
          state!,
          event as ItemFlowEvent,
          now().toISOString(),
        );
        if (!next.ok) throw new Error(next.code);
        state = next.state;
        revision++;
        return view();
      },
    };
  };

describe("학생 화면 — 문장마다 시각이 없는 문항", () => {
  it("받아쓰기 대신 음원을 통째로 다시 듣고 맞힐 때까지 푼다", async () => {
    const t = await open(
      PRACTICE_DEFAULT_STEPS,
      untimed(PRACTICE_DEFAULT_STEPS),
    );
    await t.finish();
    await t.pick(1);
    expect(screen.queryByLabelText("받아쓰기 입력")).toBeNull();
    // 소리는 문항 구간 전체 — 문장으로 자르지 않는다
    expect(t.audio.last()).toMatchObject({ startMs: 0, endMs: 6000 });
    expect(screen.queryByText(/\d+ \/ \d+$/)).toBeNull();
    expect(
      within(screen.getByRole("list", { name: "대본" })).getAllByRole(
        "listitem",
      ),
    ).toHaveLength(3);
    expect(
      screen.getByText("음원을 끝까지 들으면 문제를 다시 풉니다."),
    ).toBeInTheDocument();
    const next = screen.getByRole("button", { name: "다시 풀기" });
    expect(next).toBeDisabled();
    await t.finish();
    expect(next).toBeEnabled();
    fireEvent.click(next);
    expect(await screen.findAllByRole("radio")).toHaveLength(3);
  });

  it("틀림 안내 · 대본 없이 듣기에도 «문장»이라 하지 않는다", async () => {
    const own = steps([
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
    ]);
    const t = await open(own, untimed(own));
    await t.finish();
    await t.pick(1);
    expect(
      screen.getByText("음원을 처음부터 다시 듣습니다."),
    ).toBeInTheDocument();
    await press("다시 듣기 시작");
    expect(screen.queryByRole("list", { name: "대본" })).toBeNull();
    await t.finish();
    await press("다시 듣기 시작");
    const lines = screen.getByRole("list", { name: "대본" });
    expect(lines).toHaveTextContent("주말에 뭐 해?");
    fireEvent.click(screen.getByRole("checkbox", { name: "해석 보기" }));
    await waitFor(() => expect(lines).not.toHaveTextContent("주말에 뭐 해?"));
  });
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

  it("다른 창이 다음 다시 듣기 칸까지 진행했다면 이전 칸의 [다시 보내기]가 새 칸을 넘기지 않는다", async () => {
    let other!: PracticeSource;
    let net!: ReturnType<typeof flaky>;
    const t = await open(
      steps(
        ["a", "b"].map((id) => ({
          id,
          kind: "relisten",
          who: "wrong",
          text: "en",
          advance: "auto",
        })),
      ),
      (base) => {
        other = base;
        net = flaky(base);
        net.fail("heard", 4, "network");
        return net.source;
      },
    );
    await t.pick(1);
    await t.finish();
    for (const ms of [1000, 2000, 4000])
      await act(async () => t.clock.tick(ms));
    const retry = await screen.findByRole("button", { name: "다시 보내기" });
    const runId = net.sent.find((event) => event.type === "heard")!.id;
    let view = await other.getRun(runId);
    const first = view.steps!.turn;
    for (const sentence of [0, 1, 2]) {
      t.clock.advance(2000);
      view = await other.runEvent(runId, view.revision, {
        type: "heard",
        sentence,
      });
    }
    view = await other.runEvent(runId, view.revision, { type: "next" });
    expect(view.steps!.turn).toBe(first + 1);
    t.clock.advance(2000);
    await other.runEvent(runId, view.revision, { type: "heard", sentence: 0 });
    const plays = t.audio.plays.length;
    await act(async () => {
      fireEvent.click(retry);
    });
    await act(async () => t.clock.tick(32_000));
    expect(net.count("heard")).toBe(5);
    expect(t.audio.plays).toHaveLength(plays);
    expect(await net.heard()).toEqual([0]);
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

  it("함께 보기에서 듣기만 끝났다면 대기하던 같은 차례의 답을 보낸다", async () => {
    let net!: ReturnType<typeof flaky>;
    const t = await open(
      steps([{ id: "a", kind: "notice", who: "wrong" }]),
      (base) => {
        net = flaky(base);
        net.fail("answer", 1, "network");
        return net.source;
      },
    );
    await t.pick(1);
    await t.finish();
    const id = net.sent.find((x) => x.type === "answer")!.id;
    expect((await net.stored(id))?.phase).toBe("question");
    await act(async () => t.clock.tick(1000));
    expect(net.count("answer")).toBe(2);
    expect((await net.stored(id))?.answers).toEqual([1]);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("함께 보기에서 듣기 끝의 응답이 늦는 사이 고른 답도 저장된다", async () => {
    const held = Promise.withResolvers<void>();
    let net!: ReturnType<typeof flaky>;
    const t = await open(
      steps([{ id: "a", kind: "notice", who: "wrong" }]),
      (base) => {
        net = flaky(base);
        return {
          ...net.source,
          runEvent: async (...args) => {
            const view = await net.source.runEvent(...args);
            if (args[2].type === "listened") await held.promise;
            return view;
          },
        };
      },
    );
    await t.finish();
    await t.pick(1);
    const id = net.sent.find((x) => x.type === "answer")!.id;
    await act(async () => held.resolve());
    await act(async () => t.clock.tick(1000));
    expect((await net.stored(id)).answers).toEqual([1]);
    expect(net.count("answer")).toBe(2);
    expect(
      await screen.findByRole("heading", { name: "틀렸습니다" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("고르면 바로 내는 판 — 답이 끝내 안 가면 고른 표시를 걷어 같은 번호를 다시 누를 수 있다", async () => {
    let net!: ReturnType<typeof flaky>;
    const t = await open(
      steps([{ id: "a", kind: "notice", who: "wrong" }], "after"),
      (base) => {
        net = flaky(base);
        net.fail("answer", 4, "network");
        return net.source;
      },
    );
    await t.finish();
    await waitFor(() => expect(screen.getAllByRole("radio")).toHaveLength(3));
    await t.pick(1);
    for (const ms of [1000, 2000, 4000])
      await act(async () => t.clock.tick(ms));
    expect(net.count("answer")).toBe(4);
    expect(await screen.findByRole("alert")).toBeInTheDocument();
    for (const radio of screen.getAllByRole("radio"))
      expect(radio).not.toBeChecked();
    await t.pick(1);
    const id = net.sent.find((x) => x.type === "answer")!.id;
    expect((await net.stored(id)).answers).toEqual([1]);
  });

  it.each(["answer", "listened"] as const)(
    "다른 창이 다음 단계로 간 뒤 %s 재전송을 멈춘다",
    async (waiting) => {
      let other!: PracticeSource;
      let net!: ReturnType<typeof flaky>;
      const t = await open(
        steps([{ id: "a", kind: "notice", who: "wrong" }]),
        (base) => {
          other = base;
          net = flaky(base);
          net.fail(waiting, 1, "network");
          return net.source;
        },
      );
      if (waiting === "answer") await t.pick(1);
      else await t.finish();
      const first = net.sent.find((x) => x.type === waiting)!;
      await other.runEvent(first.id, first.revision, {
        type: "answer",
        choice: 1,
      });
      // 아직 남은 듣기 끝 또는 반대편 답 전송이 충돌해 최신 화면을 읽는다.
      if (waiting === "answer") await t.finish();
      else await t.pick(1);
      expect((await net.stored(first.id))?.phase).toBe("practice");
      await act(async () => t.clock.tick(1000));
      expect(net.count(waiting)).toBe(1);
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );

  it("첫 받아쓰기 제출 응답을 잃어도 같은 형의 다음 칸까지 제출하지 않는다", async () => {
    let net!: ReturnType<typeof flaky>;
    const t = await open(
      steps(
        ["a", "b"].map((id) => ({
          id,
          kind: "dictation",
          who: "all",
          form: "basic",
          until: "once",
          ko: true,
        })),
      ),
      (base) => {
        net = flaky(base);
        net.fail("dictation", 1, "lost");
        return net.source;
      },
    );
    await t.pick(2);
    await screen.findByText("받아쓰기 · 기본형");
    for (let i = 0; i < 3; i++) {
      await act(async () => {
        fireEvent.click(screen.getByRole("button", { name: /넘기기/ }));
      });
    }
    const first = net.sent.find((x) => x.type === "dictation")!;
    const second = await net.stored(first.id);
    expect(second.steps?.block?.id).toBe("b");
    await act(async () => t.clock.tick(1000));
    const sends = net.sent.filter((e) => e.type === "dictation");
    expect(sends.map((e) => e.revision)).toEqual([
      first.revision,
      first.revision,
    ]);
    expect((await net.stored(first.id)).revision).toBe(second.revision);
    expect(screen.queryByRole("alert")).toBeNull();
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
