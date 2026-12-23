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
import { readingDevTasks } from "@/app/dev/english-reading/fixture";
import {
  ENGLISH_READING_DEFAULT_RULES,
  englishReadingRulesSchema,
  type EnglishReadingRules,
} from "@/contracts/englishReading.contract";
import { freezeReadingSnapshot } from "@/lib/english/reading/freeze";
import { createLocalReadingSource } from "@/lib/english/reading/localSource";

import { readingSourceSet, uuid } from "../helpers/englishReadingFixture";

const TASK = uuid(1);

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

  it("받는 기간이 지난 미완료 차수 — 넘기기가 거절되면 중간 묶음에서도 «제출»로 마친다", async () => {
    let clock = new Date("2026-12-23T01:00:00.000Z");
    const from = source({}, () => clock);
    await from.start(TASK, { attempt: 1 });
    clock = new Date("2027-01-10T01:00:00.000Z");
    open(from);
    await screen.findByRole("group", { name: /1번/ });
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

  it("받는 기간이 지난 뒤 답을 고치면 저장이 거절된 까닭을 알리고 «제출»만 남긴다", async () => {
    let clock = new Date("2026-12-23T01:00:00.000Z");
    const from = source({}, () => clock);
    await from.start(TASK, { attempt: 1 });
    clock = new Date("2027-01-10T01:00:00.000Z");
    vi.useFakeTimers({ shouldAdvanceTime: true });
    open(from);
    const first = await screen.findByRole("group", { name: /1번/ });
    fireEvent.click(within(first).getByRole("radio", { name: /④/ }));
    await vi.advanceTimersByTimeAsync(2_000);
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "받는 기간이 지났습니다.",
    );
    expect(screen.getByRole("button", { name: "제출" })).toBeEnabled();
    expect(screen.queryByRole("button", { name: "다음 묶음" })).toBeNull();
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
