/**
 * 지문 과제 — 학생 풀이 화면(`ReadingTaskApp`). 서버 없는 원천(`createLocalReadingSource` — 서비스와 같은 순수 함수)에 붙여
 * 시작 → 묶음 넘기기 → 제출 → 해설 → 다시 풀기의 길과, 화면이 지키는 것(앞 묶음은 다시 안 보임 · 정답은 연 뒤에만)을 본다.
 */
import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReadingTaskApp } from "@/components/learn/english-reading/ReadingTaskApp";
import {
  ReadingSourceError,
  type ReadingSource,
} from "@/components/learn/english-reading/source";
import {
  readingDevSource,
  readingDevTasks,
} from "@/app/dev/english-reading/fixture";
import {
  ENGLISH_READING_DEFAULT_RULES,
  englishReadingRulesSchema,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import { freezeReadingSnapshot } from "@/lib/english/reading/freeze";
import { createLocalReadingSource } from "@/lib/english/reading/localSource";

import { readingSourceSet, uuid } from "../helpers/englishReadingFixture";

const TASK = uuid(1);
/** 마감(12월 30일) 뒤 늦게 받는 날까지 지난 때 */
const LATE = new Date("2027-01-10T01:00:00.000Z");

function source(
  rules: Partial<EnglishReadingRules> = {},
  clock: () => Date = () => new Date("2026-12-23T01:00:00.000Z"),
) {
  const frozen = freezeReadingSnapshot([readingSourceSet(1)]);
  if (!frozen.ok) throw new Error("얼리기 실패");
  return createLocalReadingSource({
    tasks: [
      {
        id: TASK,
        title: "개구리 과제",
        startDate: "2026-12-23",
        dueDate: "2026-12-30",
        snapshot: frozen.snapshot,
        rules: { ...ENGLISH_READING_DEFAULT_RULES, ...rules },
      },
    ],
    now: clock,
  });
}

const open = (from: ReadingSource) =>
  render(<ReadingTaskApp taskId={TASK} source={from} listHref="/list" />);

const click = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole("button", { name }));

/** 첫 묶음(어법)에서 번호를 고르고 둘째 묶음으로 넘어간다 */
async function passFirstBundle(choice: string) {
  fireEvent.click(await screen.findByRole("button", { name: "시작" }));
  const first = await screen.findByRole("group", { name: /1번/ });
  fireEvent.click(
    within(first).getByRole("radio", { name: new RegExp(choice) }),
  );
  click("다음 묶음");
  // 넘기기 전에 한 번 더 묻는다 — 넘어간 묶음은 고칠 수 없다
  expect(screen.getByText(/고칠 수 없습니다/)).toBeInTheDocument();
  click("넘어가기");
  await screen.findByRole("group", { name: /2번/ });
}

afterEach(() => {
  vi.useRealTimers();
});

describe("지문 과제 — 학생 풀이 화면", () => {
  it("시작 전에는 규칙만 보이고, 시작하면 첫 묶음만 온다", async () => {
    open(source());
    expect(
      await screen.findByRole("heading", { name: "개구리 과제" }),
    ).toBeInTheDocument();
    expect(screen.getByText("12월 30일까지")).toBeInTheDocument();
    expect(screen.getByText("목표 70점")).toBeInTheDocument();
    expect(screen.getByText("3번까지 풀 수 있습니다")).toBeInTheDocument();
    expect(screen.queryByRole("radio")).toBeNull();
    click("시작");
    expect(await screen.findByRole("group", { name: /1번/ })).toBeVisible();
    expect(screen.getByText("묶음 1 / 2")).toBeInTheDocument();
    // 둘째 묶음의 문항과 원 지문은 아직 오지 않았다
    expect(screen.queryByRole("group", { name: /2번/ })).toBeNull();
    expect(screen.queryByRole("region", { name: "지문" })).toBeNull();
    // 어법의 밑줄 표기는 밑줄로 그린다 — 꺾쇠가 글자로 보이지 않는다
    expect(document.body.textContent).not.toContain("<u>");
    expect(document.querySelectorAll("u").length).toBeGreaterThan(0);
  });

  it("묶음을 넘기면 앞 묶음은 사라지고, 마지막 묶음에서 제출한다", async () => {
    const from = source();
    open(from);
    await passFirstBundle("④");
    expect(screen.getByText("묶음 2 / 2")).toBeInTheDocument();
    expect(screen.queryByRole("group", { name: /1번/ })).toBeNull();
    expect(screen.getByRole("region", { name: "지문" })).toHaveTextContent(
      "Scientists discovered a new kind of frog",
    );
    fireEvent.click(
      within(screen.getByRole("group", { name: /2번/ })).getByRole("radio", {
        name: /②/,
      }),
    );
    fireEvent.change(
      within(screen.getByRole("group", { name: /4번/ })).getByRole("textbox"),
      { target: { value: "They want to protect it." } },
    );
    // 안 쓴 문항(3번)이 있으면 제출 전에 알린다
    click("제출");
    expect(screen.getByText(/안 푼 문항 1개/)).toBeInTheDocument();
    click("그대로 제출");
    // 번호 둘은 맞고, 빈 답은 오답, 서술형은 확인 중 — 지금 점수는 50
    expect(await screen.findByText("50")).toBeInTheDocument();
    expect(screen.getByText(/선생님 확인 뒤/)).toBeInTheDocument();
    expect(screen.getAllByText("확인 중").length).toBeGreaterThan(0);
    expect((await from.view(TASK)).attempt!.status).toBe("submitted");
  });

  it("해설을 열어 본 뒤에 틀린 문항만 다시 푼다", async () => {
    open(source());
    await passFirstBundle("①");
    click("제출");
    click("그대로 제출");
    await screen.findByText("0");
    // 해설을 보기 전에는 다시 풀 수 없다
    expect(
      screen.getByText("해설을 본 뒤에 다시 풀 수 있습니다."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "다시 풀기" })).toBeNull();
    click("해설 보기");
    // 정답과 해설이 문항마다 선다
    const first = await screen.findByRole("group", { name: /1번/ });
    // 원문자는 크기를 맞추느라 따로 감싼다 — 글은 카드째 본다
    expect(first).toHaveTextContent(/정답 ④/);
    expect(first).toHaveTextContent(/내 답 ①/);
    expect(first).toHaveTextContent("해설");
    click("결과로");
    click("다시 풀기");
    // 둘째 차수 — 틀린 것 전부(넷)가 다시 나온다
    expect(await screen.findByRole("group", { name: /1번/ })).toBeVisible();
    expect(screen.getByText(/2차/)).toBeInTheDocument();
  });

  it.each(["manual", "afterDue"] as const)(
    "정답을 열지 않은 과제(%s)는 점수와 맞은 수만 보이고, 문항별 정오 자리에 한 줄을 둔다",
    async (release) => {
      open(
        source({ release, retryWrongOnly: false, reviewBeforeRetry: false }),
      );
      await passFirstBundle("④");
      click("제출");
      click("그대로 제출");
      await screen.findByText("25");
      expect(screen.getByText("맞은 문항 1 / 4")).toBeVisible();
      expect(
        screen.getByText("문항별 정오와 정답은 아직 볼 수 없습니다."),
      ).toBeVisible();
      // 빈 목록 · 빈 제목이 남지 않는다
      expect(screen.queryByRole("list")).toBeNull();
      expect(screen.queryByRole("heading", { level: 3 })).toBeNull();
      expect(screen.queryByRole("button", { name: "해설 보기" })).toBeNull();
      expect(document.body.textContent).not.toContain("해설-");
      expect(screen.getByRole("button", { name: "다시 풀기" })).toBeEnabled();
    },
  );

  it("정답을 연 과제에는 그 한 줄이 없고 문항별 결과가 선다", async () => {
    open(source());
    await passFirstBundle("④");
    click("제출");
    click("그대로 제출");
    expect(
      await screen.findByRole("list", { name: "문항별 결과" }),
    ).toBeVisible();
    expect(screen.queryByText(/아직 볼 수 없습니다/)).toBeNull();
  });

  it("시연 과제는 모두 응시 규칙을 지키고, 정답을 아직 열지 않은 제출을 볼 수 있다", async () => {
    const tasks = readingDevTasks("2026-12-23");
    for (const task of tasks)
      expect(englishReadingRulesSchema.safeParse(task.rules).success).toBe(
        true,
      );
    const manual = tasks.find((task) => task.rules.release === "manual")!;
    const from = createLocalReadingSource({
      tasks,
      now: () => new Date("2026-12-23T03:00:00.000Z"),
    });
    let view = await from.start(manual.id, { attempt: 1 });
    const at = () => ({
      attempt: view.attempt!.ordinal,
      revision: view.attempt!.revision,
      answers: {},
    });
    while (view.attempt!.step < view.attempt!.steps - 1)
      view = await from.save(manual.id, { ...at(), advance: true });
    await from.submit(manual.id, at());
    render(<ReadingTaskApp taskId={manual.id} source={from} listHref="/l" />);
    expect(
      await screen.findByText("문항별 정오와 정답은 아직 볼 수 없습니다."),
    ).toBeVisible();
  });

  it("저장이 실패하면 알리고, 화면의 답은 그대로 둔다", async () => {
    const real = source();
    const failing: ReadingSource = {
      ...real,
      save: vi.fn(async () => {
        throw new ReadingSourceError("연결이 끊겼습니다.", 0, "NETWORK");
      }),
    };
    open(failing);
    fireEvent.click(await screen.findByRole("button", { name: "시작" }));
    const first = await screen.findByRole("group", { name: /1번/ });
    fireEvent.click(within(first).getByRole("radio", { name: /④/ }));
    click("다음 묶음");
    click("넘어가기");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "연결이 끊겼습니다.",
    );
    expect(within(first).getByRole("radio", { name: /④/ })).toBeChecked();
    expect(screen.getByText("묶음 1 / 2")).toBeInTheDocument();
  });

  it("제한 시간이 끝나면 저장된 답으로 제출된다", async () => {
    let clock = new Date("2026-12-23T01:00:00.000Z");
    const from = source({ timeLimitMinutes: 10 }, () => clock);
    vi.useFakeTimers({ shouldAdvanceTime: true, now: clock });
    open(from);
    fireEvent.click(await screen.findByRole("button", { name: "시작" }));
    await screen.findByRole("group", { name: /1번/ });
    expect(screen.getByRole("timer")).toHaveTextContent("10:00");
    clock = new Date("2026-12-23T01:10:40.000Z");
    await vi.advanceTimersByTimeAsync(10 * 60_000 + 40_000);
    await waitFor(async () =>
      expect((await from.view(TASK)).attempt!.status).toBe("submitted"),
    );
    expect(await screen.findByText(/맞은 문항/)).toBeInTheDocument();
  });

  it("중간 묶음에서 시간이 끝났는데 자동 제출이 실패하면, 까닭과 함께 «제출»로 다시 낼 수 있다", async () => {
    let clock = new Date("2026-12-23T01:00:00.000Z");
    const real = source({ timeLimitMinutes: 10 }, () => clock);
    let broken = true;
    const from: ReadingSource = {
      ...real,
      submit: vi.fn(async (...args: Parameters<ReadingSource["submit"]>) => {
        if (broken)
          throw new ReadingSourceError("연결이 끊겼습니다.", 0, "NETWORK");
        return real.submit(...args);
      }),
    };
    vi.useFakeTimers({ shouldAdvanceTime: true, now: clock });
    open(from);
    fireEvent.click(await screen.findByRole("button", { name: "시작" }));
    await screen.findByRole("group", { name: /1번/ });
    expect(screen.getByRole("button", { name: "다음 묶음" })).toBeVisible();
    clock = new Date("2026-12-23T01:10:40.000Z");
    await vi.advanceTimersByTimeAsync(10 * 60_000 + 40_000);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "연결이 끊겼습니다.",
    );
    // 자동 제출은 한 번뿐이다 — 그 뒤는 단추로 낸다. 첫 묶음이어도 다음 묶음으로 가지 않는다
    expect(from.submit).toHaveBeenCalledTimes(1);
    expect(screen.getByText("묶음 1 / 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다음 묶음" })).toBeNull();
    broken = false;
    click("제출");
    click("그대로 제출");
    expect(await screen.findByText(/맞은 문항/)).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("화면이 열려 있는 동안 받는 기간이 지났다 — 넘기기가 거절되면 중간 묶음에서도 «제출»로 마친다", async () => {
    let clock = new Date("2026-12-23T01:00:00.000Z");
    const from = source({}, () => clock);
    await from.start(TASK, { attempt: 1 });
    open(from);
    await screen.findByRole("group", { name: /1번/ });
    clock = LATE;
    click("다음 묶음");
    click("넘어가기");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "받는 기간이 지났습니다.",
    );
    expect(screen.getByText("묶음 1 / 2")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다음 묶음" })).toBeNull();
    click("제출");
    expect(
      screen.getByText("저장된 답으로 제출합니다. 제출하면 고칠 수 없습니다."),
    ).toBeVisible();
    click("제출하기");
    expect(await screen.findByText(/맞은 문항/)).toBeInTheDocument();
  });

  it("화면이 열려 있는 동안 받는 기간이 지났다 — 저장하지 못한 답은 들어가지 않는다고 제출 전에 알린다", async () => {
    let clock = new Date("2026-12-23T01:00:00.000Z");
    const from = source({}, () => clock);
    await from.start(TASK, { attempt: 1 });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    open(from);
    const first = await screen.findByRole("group", { name: /1번/ });
    clock = LATE;
    // 정답(④)을 골랐지만 저장이 거절됐다
    fireEvent.click(within(first).getByRole("radio", { name: /④/ }));
    await vi.advanceTimersByTimeAsync(2_000);
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("받는 기간이 지났습니다.");
    expect(alert).toHaveTextContent(
      "저장되지 않은 답 1개는 들어가지 않습니다.",
    );
    // 고른 것은 화면에 남고(무엇이 빠지는지 보인다) 더 고칠 수 없다
    expect(within(first).getByRole("radio", { name: /④/ })).toBeChecked();
    for (const radio of within(first).getAllByRole("radio"))
      expect(radio).toBeDisabled();
    expect(screen.queryByRole("button", { name: "다음 묶음" })).toBeNull();
    click("제출");
    expect(
      screen.getByText(
        "저장되지 않은 답 1개는 들어가지 않습니다. 저장된 답으로 제출합니다. 제출하면 고칠 수 없습니다.",
      ),
    ).toBeVisible();
    click("제출하기");
    // 알린 대로 채점된다
    expect(await screen.findByText("맞은 문항 0 / 4")).toBeVisible();
  });

  it("저장되지 않은 답을 두고 «제출»을 누른 순간 이미 기간이 지났으면 — 바로 내지 않고 먼저 알린다", async () => {
    let clock = new Date("2026-12-23T01:00:00.000Z");
    const from = source({ answerOnly: true }, () => clock);
    await from.start(TASK, { attempt: 1 });
    const submit = vi.spyOn(from, "submit");
    open(from);
    const first = await screen.findByRole("group", { name: /1번/ });
    clock = LATE;
    fireEvent.click(within(first).getByRole("radio", { name: /④/ }));
    click("제출");
    click("그대로 제출");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "저장되지 않은 답 1개는 들어가지 않습니다.",
    );
    expect(submit).not.toHaveBeenCalled();
    click("제출");
    click("제출하기");
    expect(await screen.findByText("맞은 문항 0 / 4")).toBeVisible();
    expect(submit).toHaveBeenCalledTimes(1);
  });

  it("받는 기간이 지난 차수를 열면 처음부터 — 답 칸이 잠기고, 어느 묶음에서든 «제출»이고, 저장된 답으로 채점한다고 알린다", async () => {
    let clock = new Date("2026-12-23T01:00:00.000Z");
    const from = source({}, () => clock);
    await from.start(TASK, { attempt: 1 });
    await from.save(TASK, {
      attempt: 1,
      revision: 1,
      answers: { s1q1: "4" },
      advance: false,
    });
    clock = LATE;
    const save = vi.spyOn(from, "save");
    open(from);
    const first = await screen.findByRole("group", { name: /1번/ });
    expect(screen.getByRole("alert")).toHaveTextContent(
      "받는 기간이 지났습니다. 답은 더 고칠 수 없습니다. 제출하면 저장된 답으로 채점합니다.",
    );
    // 저장된 답이 보이고, 저장되지 않은 답은 없으니 그 말은 없다
    expect(within(first).getByRole("radio", { name: /④/ })).toBeChecked();
    expect(screen.queryByText(/저장되지 않은 답/)).toBeNull();
    for (const radio of within(first).getAllByRole("radio"))
      expect(radio).toBeDisabled();
    expect(screen.queryByRole("button", { name: "다음 묶음" })).toBeNull();
    click("제출");
    click("제출하기");
    expect(await screen.findByText("맞은 문항 1 / 4")).toBeVisible();
    expect(save).not.toHaveBeenCalled();
    // 받는 기간이 지났으니 «해설을 본 뒤에 다시 풀 수 있습니다»라고 하지 않는다
    expect(
      screen.getByText("받는 기간이 지나 더 풀 수 없습니다."),
    ).toBeVisible();
    expect(screen.queryByText(/다시 풀 수 있습니다/)).toBeNull();
  });

  it("받는 기간이 지난 과제를 열면 처음부터 «시작» 대신 까닭이 선다", async () => {
    open(source({}, () => LATE));
    expect(
      await screen.findByText("받는 기간이 지나 더 풀 수 없습니다."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "시작" })).toBeNull();
  });

  it("화면이 열려 있는 동안 받는 기간이 지난 과제의 «시작» — 거절되면 단추 대신 까닭이 선다", async () => {
    let now = new Date("2026-12-23T01:00:00.000Z");
    open(source({}, () => now));
    const begin = await screen.findByRole("button", { name: "시작" });
    now = LATE;
    fireEvent.click(begin);
    expect(
      await screen.findByText("받는 기간이 지나 더 풀 수 없습니다."),
    ).toBeVisible();
    expect(screen.queryByRole("button", { name: "시작" })).toBeNull();
  });

  it("시연에 «받는 기간이 지난, 풀다 만 과제»가 하나 있다 — 저장된 답이 들어 있고 제출만 된다", async () => {
    const from = readingDevSource("2026-12-23");
    const late = (await from.tasks()).filter(
      (task) => task.closed && task.status === "open",
    );
    expect(late).toHaveLength(1);
    const id = late[0]!.taskId;
    const view = await from.view(id);
    expect(view.attempt).toMatchObject({ status: "open", closed: true });
    render(<ReadingTaskApp taskId={id} source={from} listHref="/l" />);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "받는 기간이 지났습니다.",
    );
    // 고르는 문항과 쓰는 문항의 저장된 답이 잠긴 채 보인다
    const saved = screen
      .getAllByRole("textbox")
      .filter((box) => (box as HTMLTextAreaElement).value !== "");
    expect(saved).toHaveLength(1);
    expect(saved[0]).toBeDisabled();
    expect(
      screen
        .getAllByRole("radio")
        .filter((radio) => (radio as HTMLInputElement).checked),
    ).not.toHaveLength(0);
  });

  it("없는 과제는 까닭을 한 줄로 알린다", async () => {
    render(
      <ReadingTaskApp taskId={uuid(999)} source={source()} listHref="/list" />,
    );
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "과제를 찾을 수 없습니다.",
    );
    expect(screen.getByRole("link", { name: "과제 목록" })).toHaveAttribute(
      "href",
      "/list",
    );
  });
});

/** 원천(`real`)을 바로 부르는 것이 다른 창 · 다른 기기다 — 화면은 그것을 모른다 */
describe("그사이 과제가 바뀌었다", () => {
  const RELOADED = "그사이 과제 상태가 바뀌어 다시 불러왔습니다.";

  /** 저장을 붙잡아 두는 원천 — `release` 를 부르면 그때의 서버로 간다 */
  function held(real: ReadingSource) {
    let release = () => {};
    const gate = new Promise<void>((done) => {
      release = done;
    });
    const from = {
      ...real,
      save: vi.fn(async (...args: Parameters<ReadingSource["save"]>) => {
        await gate;
        return real.save(...args);
      }),
      submit: vi.fn(real.submit),
    };
    return { from, release: () => release() };
  }
  /** 1번에 답을 고르고, 그 자동 저장이 길에 있는 데까지 */
  async function pickAndHang(from: ReturnType<typeof held>["from"]) {
    open(from);
    const first = await screen.findByRole("group", { name: /1번/ });
    fireEvent.click(within(first).getByRole("radio", { name: /④/ }));
    await vi.advanceTimersByTimeAsync(1_600);
    expect(from.save).toHaveBeenCalledTimes(1);
  }
  const at = (attempt: number, revision: number) => ({
    attempt,
    revision,
    answers: {},
  });

  it("누른 «제출»을 다음 차수에 보내지 않는다 — 한 묶음짜리 과제", async () => {
    const real = source({ answerOnly: true, reviewBeforeRetry: false });
    await real.start(TASK, { attempt: 1 });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { from, release } = held(real);
    await pickAndHang(from);
    click("제출");
    click("그대로 제출");
    // 기다리는 동안 다른 기기에서 1차를 제출하고 2차를 열었다
    await real.submit(TASK, at(1, 1));
    await real.start(TASK, { attempt: 2 });
    release();
    expect(await screen.findByText("2차")).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      `${RELOADED} 방금 고친 답은 저장되지 않았고, 누른 것도 보내지 않았습니다.`,
    );
    expect(from.submit).not.toHaveBeenCalled();
    expect((await real.view(TASK)).attempt).toMatchObject({
      ordinal: 2,
      status: "open",
    });
    expect(screen.getByRole("button", { name: "제출" })).toBeEnabled();
  });

  it("누른 «넘어가기»를 다음 묶음에 보내지 않는다", async () => {
    const real = source();
    await real.start(TASK, { attempt: 1 });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { from, release } = held(real);
    await pickAndHang(from);
    click("다음 묶음");
    click("넘어가기");
    await real.save(TASK, { ...at(1, 1), advance: true });
    release();
    expect(await screen.findByRole("group", { name: /2번/ })).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /누른 것도 보내지 않았습니다/,
    );
    expect(from.save.mock.calls.map(([, input]) => input.advance)).toEqual([
      false,
    ]);
    expect((await real.view(TASK)).attempt!.step).toBe(1);
  });

  it("같은 묶음의 판만 앞섰으면 누른 것을 그대로 보낸다 — 화면의 답이 실려 간다", async () => {
    const real = source();
    await real.start(TASK, { attempt: 1 });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { from, release } = held(real);
    await pickAndHang(from);
    click("다음 묶음");
    click("넘어가기");
    await real.save(TASK, {
      ...at(1, 1),
      answers: { s1q1: "1" },
      advance: false,
    });
    release();
    expect(await screen.findByRole("group", { name: /2번/ })).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
    const { sets } = await real.view(TASK);
    expect(sets[0]!.bundles[0]!.questions[0]!.answer).toBe("4");
  });

  it("시간이 끝나 스스로 내는 제출은 묶음이 바뀌어도 그 차수에 낸다", async () => {
    vi.useFakeTimers({
      shouldAdvanceTime: true,
      now: new Date("2026-12-23T01:00:00.000Z"),
    });
    const real = source({ timeLimitMinutes: 10 }, () => new Date());
    await real.start(TASK, { attempt: 1 });
    await vi.advanceTimersByTimeAsync(9 * 60_000 + 57_000);
    const { from, release } = held(real);
    await pickAndHang(from);
    await real.save(TASK, { ...at(1, 1), advance: true });
    await vi.advanceTimersByTimeAsync(4_000);
    expect(screen.getByRole("timer")).toHaveTextContent("0:00");
    expect(from.submit).not.toHaveBeenCalled();
    release();
    await waitFor(async () =>
      expect((await real.view(TASK)).attempt!.status).toBe("submitted"),
    );
    expect(from.submit).toHaveBeenCalledTimes(1);
  });

  it("자동 저장이 거절돼 다른 묶음으로 바뀌면 까닭과 저장되지 않은 것을 알린다", async () => {
    const real = source();
    await real.start(TASK, { attempt: 1 });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { from, release } = held(real);
    await pickAndHang(from);
    await real.save(TASK, { ...at(1, 1), advance: true });
    release();
    expect(await screen.findByRole("group", { name: /2번/ })).toBeVisible();
    expect(await screen.findByRole("alert")).toHaveTextContent(
      `${RELOADED} 방금 고친 답은 저장되지 않았습니다.`,
    );
  });

  it("보내는 동안에는 단추를 다시 누를 수 없다", async () => {
    const real = source();
    await real.start(TASK, { attempt: 1 });
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const { from, release } = held(real);
    await pickAndHang(from);
    click("다음 묶음");
    click("넘어가기");
    expect(screen.getByRole("button", { name: "다음 묶음" })).toBeDisabled();
    release();
    expect(await screen.findByRole("group", { name: /2번/ })).toBeVisible();
    expect(screen.getByRole("button", { name: "제출" })).toBeEnabled();
  });

  it("«시작» — 다른 기기에서 이미 시작했으면 그 차수를 이어 풀고, 제출까지 했으면 결과를 보이고 알린다", async () => {
    const real = source();
    const one = open(real);
    await screen.findByRole("button", { name: "시작" });
    await real.start(TASK, { attempt: 1 });
    click("시작");
    expect(await screen.findByRole("group", { name: /1번/ })).toBeVisible();
    expect(screen.queryByRole("alert")).toBeNull();
    one.unmount();

    const other = source({ answerOnly: true });
    open(other);
    await screen.findByRole("button", { name: "시작" });
    await other.start(TASK, { attempt: 1 });
    await other.submit(TASK, at(1, 1));
    click("시작");
    expect(await screen.findByText("맞은 문항 0 / 4")).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent(
      `${RELOADED} 지금 화면을 확인해 주세요.`,
    );
  });

  it("«해설 보기» — 다른 기기에서 다음 차수를 열었으면 그 차수를 보이고 알린다", async () => {
    const real = source({ answerOnly: true, reviewBeforeRetry: false });
    await real.start(TASK, { attempt: 1 });
    await real.submit(TASK, at(1, 1));
    open(real);
    await screen.findByRole("button", { name: "해설 보기" });
    await real.start(TASK, { attempt: 2 });
    click("해설 보기");
    expect(await screen.findByText("2차")).toBeVisible();
    expect(screen.getByRole("alert")).toHaveTextContent(RELOADED);
    expect(screen.getByRole("button", { name: "제출" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "결과로" })).toBeNull();
  });

  it("«다시 풀기» — 그사이 선생님 판정으로 목표를 채웠으면 단추 대신 까닭이 선다", async () => {
    const real = source({ answerOnly: true, reviewBeforeRetry: false });
    await real.start(TASK, { attempt: 1 });
    await real.submit(TASK, at(1, 1));
    let judged = false;
    open({
      ...real,
      start: async () => {
        judged = true;
        throw new ReadingSourceError(
          "지금은 다시 풀 수 없습니다.",
          409,
          "BLOCKED",
        );
      },
      view: async (id) => {
        const view = await real.view(id);
        return judged
          ? { ...view, next: { allowed: false, reason: "passed" } }
          : view;
      },
    });
    fireEvent.click(await screen.findByRole("button", { name: "다시 풀기" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "지금은 다시 풀 수 없습니다.",
    );
    expect(screen.getByText(/목표를 채웠습니다/)).toBeVisible();
    expect(screen.queryByRole("button", { name: "다시 풀기" })).toBeNull();
  });

  it("다시 불러오지도 못하면 서버의 말을 그대로 둔다", async () => {
    const real = source({ answerOnly: true });
    let gone = false;
    open({
      ...real,
      view: async (id) => {
        if (gone)
          throw new ReadingSourceError("연결이 끊겼습니다.", 0, "NETWORK");
        return real.view(id);
      },
    });
    await screen.findByRole("button", { name: "시작" });
    await real.start(TASK, { attempt: 1 });
    await real.submit(TASK, at(1, 1));
    gone = true;
    click("시작");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "다른 화면에서 바뀌었습니다. 새로고침 후 다시 시도해 주세요.",
    );
  });
});
