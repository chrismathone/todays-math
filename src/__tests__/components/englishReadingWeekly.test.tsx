/**
 * 지문 과제 — 학생의 «주간 오답» 다시 풀기(`ReadingWeekly`)와 과제 목록의 들어가는 줄. 서버 없는 원천(제품의 순수 함수)에 붙여 본다.
 *
 * 시연 자료(`weeklyDevRecords`)의 이번 주: 변형 두 걸음(어법 · 문장 삽입)이 앞, 원 지문이 든 독해(주제 · 영영풀이 · 서술형)가 뒤다.
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  weeklyDevRecords,
  weeklyDevSource,
} from "@/app/dev/english-reading/weeklyFixture";
import { createHttpReadingSource } from "@/components/learn/english-reading/httpReadingSource";
import { ReadingTasks } from "@/components/learn/english-reading/ReadingTasks";
import { ReadingWeekly } from "@/components/learn/english-reading/ReadingWeekly";
import {
  ReadingSourceError,
  type ReadingWeeklySource,
} from "@/components/learn/english-reading/source";
import {
  englishReadingWeeklyAnswersSchema,
  englishReadingWeeklyViewSchema,
  type EnglishReadingWeeklyAnswers,
  type EnglishReadingWeeklyView,
} from "@/contracts/englishReadingWeekly.contract";
import { createLocalReadingSource } from "@/lib/english/reading/localSource";
import { createLocalWeeklySource } from "@/lib/english/reading/weekly/localSource";
import { studentGateFor } from "@/lib/studentRouteAccess";

import { uuid } from "../helpers/englishReadingFixture";

const TODAY = "2026-12-23";
const FROG = "Scientists discovered a new kind of frog";
const NETWORK = () =>
  new ReadingSourceError("연결이 끊겼습니다.", 0, "NETWORK");
const CONFLICT = () =>
  new ReadingSourceError("오답 묶음이 바뀌었습니다.", 409, "CONFLICT");

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

/** 보낸 채점을 적어 두는 원천 — 보낸 것은 계약으로 거른다 */
function recorded(source: ReadingWeeklySource = weeklyDevSource(TODAY)) {
  const sent: EnglishReadingWeeklyAnswers[] = [];
  return {
    sent,
    source: {
      weekly: () => source.weekly(),
      answerWeekly: (input) => {
        sent.push(englishReadingWeeklyAnswersSchema.parse(input));
        return source.answerWeekly(input);
      },
    } satisfies ReadingWeeklySource,
  };
}

const open = (source: ReadingWeeklySource) =>
  render(<ReadingWeekly source={source} listHref="/list" />);
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const click = (name: string | RegExp) => fireEvent.click(button(name));
const card = (name: RegExp) => screen.getByRole("group", { name });
const passage = () => screen.queryByRole("region", { name: "지문" });

/** 이번 주(첫 줄)를 연다 */
async function openWeek(name = "12월 21일 ~ 12월 27일 남은 문항 풀기") {
  fireEvent.click(await screen.findByRole("button", { name }));
}
/** 고르는 문항에서 번호를 고른다 */
const choose = (group: RegExp, order: number) =>
  fireEvent.click(within(card(group)).getAllByRole("radio")[order - 1]!);
const write = (group: RegExp, value: string) =>
  fireEvent.change(within(card(group)).getByRole("textbox"), {
    target: { value },
  });
/** 이 걸음을 채점하고 결과가 설 때까지 기다린다 */
async function grade(name = "채점") {
  click(name);
  await screen.findByRole("button", { name: /^(다음 묶음|마치기)$/ });
}

describe("주간 오답 — 네 주의 목록", () => {
  it("주마다 기간 · 오답 수 · 다시 맞힌 수가 서고, 남은 문항이 있는 주만 «남은 문항 풀기»가 있다", async () => {
    open(weeklyDevSource(TODAY));
    const rows = await screen.findAllByRole("listitem");
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent("12월 21일 ~ 12월 27일");
    expect(rows[0]).toHaveTextContent("이번 주");
    expect(rows[0]).toHaveTextContent("남은 문항 5개");
    expect(rows[0]).toHaveTextContent("오답 5개");
    expect(rows[1]).toHaveTextContent("오답 2개");
    expect(rows[1]).toHaveTextContent("다시 맞힌 문항 1개");
    expect(rows[1]).toHaveTextContent("남은 문항 1개");
    expect(rows[2]).toHaveTextContent("오답 없음");
    expect(within(rows[2]!).queryByRole("button")).toBeNull();
    expect(rows[3]).toHaveTextContent("모두 다시 맞힘");
    const names = (row: HTMLElement) =>
      within(row)
        .queryAllByRole("button")
        .map((item) => item.textContent);
    // 다시 맞힌 문항이 없으면 «전부»와 «남은»이 같은 것이라 하나만 둔다
    expect(names(rows[0]!)).toEqual(["남은 문항 풀기"]);
    expect(names(rows[1]!)).toEqual(["남은 문항 풀기", "전부 풀기"]);
    expect(names(rows[3]!)).toEqual(["전부 풀기"]);
    expect(screen.getByRole("link", { name: "과제 목록" })).toHaveAttribute(
      "href",
      "/list",
    );
    // 목록에는 문항이 없다
    expect(document.body.textContent).not.toContain(FROG);
  });

  it("못 읽으면 까닭과 과제 목록으로 가는 길이 선다", async () => {
    open({
      ...weeklyDevSource(TODAY),
      weekly: () => Promise.reject(NETWORK()),
    });
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "연결이 끊겼습니다.",
    );
    expect(screen.getByRole("link", { name: "과제 목록" })).toBeVisible();
  });
});

describe("주간 오답 — 한 화면에 한 걸음", () => {
  it("뒤 걸음의 원 지문은 앞 걸음을 모두 채점한 뒤에야 DOM 에 선다", async () => {
    open(weeklyDevSource(TODAY));
    await openWeek();
    expect(await screen.findByText("묶음 1 / 3")).toBeVisible();
    // 어법의 발문에도 원 지문의 문장이 있다 — 지문 상자와 뒤 걸음의 문항이 없는지로 본다
    expect(passage()).toBeNull();
    expect(screen.queryByRole("group", { name: /주제/ })).toBeNull();
    const seen: string[] = [];
    while (!passage()) {
      const [group] = screen.getAllByRole("group");
      seen.push(group!.getAttribute("aria-label")!);
      fireEvent.click(within(group!).getAllByRole("radio")[0]!);
      await grade();
      // 채점한 뒤에도 «다음 묶음»을 누르기 전에는 뒤 걸음이 없다
      expect(screen.queryByRole("group", { name: /주제/ })).toBeNull();
      expect(passage()).toBeNull();
      click("다음 묶음");
    }
    expect(seen).toHaveLength(2);
    expect(seen.join()).toMatch(/어법/);
    expect(seen.join()).toMatch(/문장 삽입/);
    expect(screen.getByText("묶음 3 / 3")).toBeVisible();
    expect(passage()).toHaveTextContent(FROG);
  });

  it("번호는 이번에 푸는 차례로 새로 매기고, 원래 자리(과제 · 세트 · 번호)를 같이 적는다", async () => {
    open(weeklyDevSource(TODAY));
    await openWeek();
    const first = (await screen.findAllByRole("group"))[0]!;
    expect(first).toHaveAccessibleName(/^1번 /);
    expect(first).toHaveTextContent(/3주차 지문 — 개구리 · 도서관 · .+ · 1번/);
  });

  it("채점하면 정오 · 정답 · 해설 · 전에 낸 답이 서고 답 칸이 없다 — 채점 전에는 없다", async () => {
    open(weeklyDevSource(TODAY));
    await openWeek("12월 14일 ~ 12월 20일 전부 풀기");
    // 빈칸 추론(전에 ④) · 해석 — 이 주의 변형은 빈칸뿐이다
    const cloze = await screen.findByRole("group", { name: /빈칸 추론/ });
    expect(cloze).not.toHaveTextContent("전에 낸 답");
    expect(document.body.textContent).not.toContain("want to stay 가 근거다");
    choose(/빈칸 추론/, 1);
    await grade();
    expect(card(/빈칸 추론/)).toHaveTextContent("정답 ①");
    expect(card(/빈칸 추론/)).toHaveTextContent("내 답 ①");
    expect(card(/빈칸 추론/)).toHaveTextContent("전에 낸 답 ④");
    expect(card(/빈칸 추론/)).toHaveTextContent("want to stay 가 근거다");
    expect(screen.queryByRole("radio")).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("맞은 문항 1 / 1");
  });

  it("기계가 못 가리는 답은 «모범 답과 견주어 보세요» — 선생님을 기다린다고 하지 않는다", async () => {
    open(weeklyDevSource(TODAY));
    await openWeek("12월 14일 ~ 12월 20일 남은 문항 풀기");
    await screen.findByRole("group", { name: /해석/ });
    write(/해석/, "방문자 수가 거의 두 배가 되었다.");
    await grade();
    const done = card(/해석/);
    expect(done).toHaveTextContent("모범 답과 견주어 보세요");
    expect(done).toHaveTextContent(
      "모범 답 그때부터 방문자 수가 거의 두 배가 되었다.",
    );
    expect(document.body.textContent).not.toMatch(/확인 중|선생님/);
    // 마지막 걸음 — 목록으로 돌아가면 아직 남은 문항이다
    click("마치기");
    const rows = await screen.findAllByRole("listitem");
    expect(rows[1]).toHaveTextContent("남은 문항 1개");
  });

  it("맞힌 문항은 목록의 «다시 맞힌 문항»에 바로 들고, 다시 열면 남은 문항만 나온다", async () => {
    open(weeklyDevSource(TODAY));
    await openWeek();
    const [group] = await screen.findAllByRole("group");
    const grammarFirst = /어법/.test(group!.getAttribute("aria-label")!);
    choose(grammarFirst ? /어법/ : /문장 삽입/, grammarFirst ? 4 : 2);
    await grade();
    click("주간 오답 목록");
    const rows = await screen.findAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("다시 맞힌 문항 1개");
    expect(rows[0]).toHaveTextContent("남은 문항 4개");
    await openWeek();
    expect(await screen.findByText("묶음 1 / 2")).toBeVisible();
    expect(
      screen.queryByRole("group", {
        name: grammarFirst ? /어법/ : /문장 삽입/,
      }),
    ).toBeNull();
  });

  it("비운 문항이 있으면 먼저 묻고, 빈 글로 보내 오답으로 채점한다", async () => {
    const { source, sent } = recorded();
    open(source);
    await openWeek("12월 14일 ~ 12월 20일 남은 문항 풀기");
    await screen.findByRole("group", { name: /해석/ });
    click("채점");
    expect(
      screen.getByText(/안 푼 문항 1개는 오답으로 채점합니다/),
    ).toBeVisible();
    expect(sent).toHaveLength(0);
    await grade("그대로 채점");
    expect(Object.values(sent[0]!.answers)).toEqual([""]);
    expect(card(/해석/)).toHaveTextContent("오답");
    expect(card(/해석/)).toHaveTextContent("내 답 없음");
  });

  it("목록에 다녀와도 쓰던 답이 남아 있다", async () => {
    open(weeklyDevSource(TODAY));
    await openWeek("12월 14일 ~ 12월 20일 남은 문항 풀기");
    await screen.findByRole("group", { name: /해석/ });
    write(/해석/, "쓰던 답");
    click("주간 오답 목록");
    await openWeek("12월 14일 ~ 12월 20일 남은 문항 풀기");
    expect(within(card(/해석/)).getByRole("textbox")).toHaveValue("쓰던 답");
  });
});

describe("주간 오답 — 응답을 잃거나 묶음이 바뀌면", () => {
  it("채점은 들어갔는데 응답을 잃었다 — 답은 그대로이고, 다시 누르면 같은 열쇠로 보내 처음 채점을 받는다", async () => {
    const real = weeklyDevSource(TODAY);
    const { source, sent } = recorded({
      weekly: () => real.weekly(),
      answerWeekly: async (input) => {
        const result = await real.answerWeekly(input);
        if (sent.length === 1) throw NETWORK();
        return result;
      },
    });
    open(source);
    await openWeek("12월 14일 ~ 12월 20일 전부 풀기");
    await screen.findByRole("group", { name: /빈칸 추론/ });
    choose(/빈칸 추론/, 1);
    click("채점");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "연결이 끊겼습니다.",
    );
    expect(within(card(/빈칸 추론/)).getAllByRole("radio")[0]).toBeChecked();
    await grade();
    expect(sent).toHaveLength(2);
    expect(sent[1]).toEqual(sent[0]);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(card(/빈칸 추론/)).toHaveTextContent("정답 ①");
  });

  it("응답을 잃은 뒤 답을 고쳤으면 새 열쇠다 — 옛 답의 채점이 새 답의 것으로 돌아오지 않는다", async () => {
    let calls = 0;
    const real = weeklyDevSource(TODAY);
    const { source, sent } = recorded({
      weekly: () => real.weekly(),
      answerWeekly: async (input) => {
        const result = await real.answerWeekly(input);
        calls += 1;
        if (calls === 1) throw NETWORK();
        return result;
      },
    });
    open(source);
    await openWeek("12월 14일 ~ 12월 20일 전부 풀기");
    await screen.findByRole("group", { name: /빈칸 추론/ });
    choose(/빈칸 추론/, 2);
    click("채점");
    await screen.findByRole("alert");
    choose(/빈칸 추론/, 1);
    await grade();
    expect(sent[1]!.requestId).not.toBe(sent[0]!.requestId);
    expect(card(/빈칸 추론/)).toHaveTextContent("내 답 ①");
  });

  it("보내는 동안 두 번 눌러도 한 번만 간다", async () => {
    const { source, sent } = recorded();
    open(source);
    await openWeek("12월 14일 ~ 12월 20일 전부 풀기");
    await screen.findByRole("group", { name: /빈칸 추론/ });
    choose(/빈칸 추론/, 1);
    const press = button("채점");
    fireEvent.click(press);
    fireEvent.click(press);
    await screen.findByRole("button", { name: "다음 묶음" });
    expect(sent).toHaveLength(1);
  });

  /** 독해 걸음(주제 · 영영풀이 · 서술형)까지 와서 답 셋을 쓴 화면 — `swap` 으로 서버의 기록을 바꾼다 */
  async function atReadingStep() {
    const records = weeklyDevRecords(new Date(`${TODAY}T03:00:00.000Z`));
    const make = (from: typeof records) =>
      createLocalWeeklySource({
        records: from,
        now: () => new Date(`${TODAY}T03:00:00.000Z`),
      });
    let current = make(records);
    const { source, sent } = recorded({
      weekly: () => current.weekly(),
      answerWeekly: (input) => current.answerWeekly(input),
    });
    open(source);
    await openWeek();
    await screen.findAllByRole("group");
    while (!passage()) {
      fireEvent.click(screen.getAllByRole("radio")[0]!);
      await grade();
      click("다음 묶음");
    }
    choose(/주제/, 2);
    write(/영영풀이/, "discover");
    write(/서술형/, "시냇물이 말라서");
    return {
      sent,
      /** 교사가 그 문항들을 정답으로 고쳤다 — 이번 주 오답에서 빠진다 */
      correct(...ids: string[]) {
        const [first, ...rest] = records;
        const attempt = first!.attempts[0]!;
        const verdicts = { ...attempt.grade!.verdicts };
        for (const id of ids)
          verdicts[id] = { verdict: "correct", by: "teacher" };
        current = make([
          {
            ...first!,
            attempts: [{ ...attempt, grade: { ...attempt.grade!, verdicts } }],
          },
          ...rest,
        ]);
      },
    };
  }

  it("409 — 다시 읽고 까닭을 알린다. 남은 문항에 쓴 답은 그대로이고, 채점한 앞 걸음으로 돌아가지 않는다", async () => {
    const at = await atReadingStep();
    at.correct("s1q4");
    click("채점");
    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("그사이 오답이 바뀌어 다시 불러왔습니다.");
    expect(alert).toHaveTextContent(
      "빠진 문항 1개에 쓴 답은 채점하지 않습니다",
    );
    expect(screen.queryByRole("group", { name: /영영풀이/ })).toBeNull();
    expect(passage()).not.toBeNull();
    expect(within(card(/주제/)).getAllByRole("radio")[1]).toBeChecked();
    expect(within(card(/서술형/)).getByRole("textbox")).toHaveValue(
      "시냇물이 말라서",
    );
    await grade();
    // 채점하지 않은 요청의 열쇠는 다시 쓰지 않는다
    const [before, after] = at.sent.slice(-2);
    expect(after!.requestId).not.toBe(before!.requestId);
    expect(Object.keys(after!.answers)).toHaveLength(2);
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("409 뒤에 더 풀 문항이 없으면 목록으로 돌아가 까닭을 알린다", async () => {
    const at = await atReadingStep();
    at.correct("s1q2", "s1q4", "s1q5");
    click("채점");
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "이 주에 더 풀 문항이 없습니다.",
    );
    expect(await screen.findAllByRole("listitem")).toHaveLength(4);
  });

  it("409 뒤의 다시 읽기도 실패하면 답을 그대로 두고 까닭만 알린다", async () => {
    let reads = 0;
    const real = weeklyDevSource(TODAY);
    open({
      weekly: () => (reads++ ? Promise.reject(NETWORK()) : real.weekly()),
      answerWeekly: () => Promise.reject(CONFLICT()),
    });
    await openWeek("12월 14일 ~ 12월 20일 남은 문항 풀기");
    await screen.findByRole("group", { name: /해석/ });
    write(/해석/, "쓰던 답");
    click("채점");
    await screen.findByRole("alert");
    await waitFor(() => expect(button("채점")).toBeEnabled());
    expect(within(card(/해석/)).getByRole("textbox")).toHaveValue("쓰던 답");
  });
});

describe("주간 오답 — 한 걸음이 30문항보다 크면", () => {
  /** 변형 한 걸음에 32문항, 그 뒤에 원 지문이 든 걸음 하나 */
  function bigWeek(): EnglishReadingWeeklyView {
    const question = (task: number, n: number, label: string) => ({
      id: `${uuid(task)}:s1q${n}`,
      taskTitle: `과제 ${task}`,
      setTitle: "세트",
      number: n,
      label,
      kind: "choice" as const,
      choices: 5,
      prompt: [{ text: `발문 ${task}-${n}`, underline: false, strong: false }],
      options: ["가", "나", "다", "라", "마"],
      solvedLater: false,
    });
    const variants = Array.from({ length: 32 }, (_, i) =>
      question(i < 30 ? 1 : 2, (i % 30) + 1, "어법"),
    );
    const empty = (from: string, to: string) => ({
      from,
      to,
      count: 0,
      solvedLater: 0,
      steps: [],
    });
    return englishReadingWeeklyViewSchema.parse({
      weeks: [
        {
          from: "2026-12-21",
          to: "2026-12-27",
          count: 33,
          solvedLater: 0,
          steps: [
            { step: 0, kind: "변형", passage: null, questions: variants },
            {
              step: 1,
              kind: "독해",
              passage: "원 지문의 글",
              questions: [question(3, 1, "주제")],
            },
          ],
        },
        empty("2026-12-14", "2026-12-20"),
        empty("2026-12-07", "2026-12-13"),
        empty("2026-11-30", "2026-12-06"),
      ],
    });
  }

  it("30개씩 끊어 채점하고, 끊은 뒤쪽까지 채점해야 원 지문이 선다", async () => {
    const view = bigWeek();
    const { source, sent } = recorded({
      weekly: async () => view,
      answerWeekly: async ({ answers }) => ({
        results: Object.entries(answers).map(([id, answer]) => ({
          id,
          answer,
          result: "wrong" as const,
          review: { answer: "2", explanation: "해설" },
          previous: null,
        })),
        view,
      }),
    });
    open(source);
    await openWeek();
    expect(await screen.findByText("묶음 1 / 3")).toBeVisible();
    expect(screen.getAllByRole("group")).toHaveLength(30);
    click("채점");
    await grade("그대로 채점");
    expect(Object.keys(sent[0]!.answers)).toHaveLength(30);
    expect(document.body.textContent).toContain("전에 낸 답 없음");

    click("다음 묶음");
    expect(screen.getByText("묶음 2 / 3")).toBeVisible();
    // 이미 채점한 30개는 틀렸어도 이번 차례에 다시 나오지 않는다 · 번호는 이어진다
    expect(
      screen.getAllByRole("group").map((g) => g.getAttribute("aria-label")),
    ).toEqual(["31번 어법", "32번 어법"]);
    expect(document.body.textContent).not.toContain("원 지문의 글");
    click("채점");
    await grade("그대로 채점");
    expect(document.body.textContent).not.toContain("원 지문의 글");
    click("다음 묶음");
    expect(passage()).toHaveTextContent("원 지문의 글");
    expect(new Set(sent.map((entry) => entry.requestId)).size).toBe(2);
  });
});

describe("주간 오답 — 학생 API 와 관문", () => {
  it("읽기와 채점이 약속한 주소로 가고, 거절은 서버의 말과 코드로 온다", async () => {
    const calls: [string, RequestInit | undefined][] = [];
    const local = weeklyDevSource(TODAY);
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init?: RequestInit) => {
        calls.push([url, init]);
        if (init?.method === "GET")
          return Response.json({ data: await local.weekly() });
        return Response.json(
          { error: { code: "CONFLICT", message: "바뀌었습니다." } },
          { status: 409 },
        );
      }),
    );
    const http = createHttpReadingSource();
    const view = await http.weekly();
    expect(view.weeks).toHaveLength(4);
    const input: EnglishReadingWeeklyAnswers = {
      requestId: uuid(7),
      week: "2026-12-21",
      answers: { [view.weeks[0]!.steps[0]!.questions[0]!.id]: "1" },
    };
    await expect(http.answerWeekly(input)).rejects.toMatchObject({
      status: 409,
      code: "CONFLICT",
      message: "바뀌었습니다.",
    });
    expect(calls.map(([url, init]) => [init?.method, url])).toEqual([
      ["GET", "/api/english/learn/reading/weekly"],
      ["POST", "/api/english/learn/reading/weekly/answers"],
    ]);
    expect(JSON.parse(String(calls[1]![1]!.body))).toEqual(input);
  });

  it("학생 관문이 화면 주소를 연다", () => {
    expect(
      studentGateFor(false, "GET", "/learn/english-reading/weekly"),
    ).toEqual({ kind: "allow" });
  });
});

describe("과제 목록의 «주간 오답» 한 줄", () => {
  const tasks = createLocalReadingSource({ tasks: [] });
  const list = (weekly: ReadingWeeklySource) =>
    render(
      <ReadingTasks
        source={tasks}
        weekly={{ source: weekly, href: "/w" }}
        taskHref={(id) => `/t/${id}`}
      />,
    );
  const line = () => screen.getByRole("region", { name: "주간 오답" });

  it("이번 주에 남은 수와 여는 단추가 선다", async () => {
    list(weeklyDevSource(TODAY));
    expect(
      await within(line()).findByText("이번 주 남은 문항 5개"),
    ).toBeVisible();
    expect(within(line()).getByRole("link", { name: "열기" })).toHaveAttribute(
      "href",
      "/w",
    );
  });

  it("이번 주에 오답이 없으면 수를 적지 않는다", async () => {
    const weekly = createLocalWeeklySource({
      records: [],
      now: () => new Date(`${TODAY}T03:00:00.000Z`),
    });
    const read = vi.spyOn(weekly, "weekly");
    list(weekly);
    await screen.findByText("받은 과제가 없습니다.");
    await waitFor(() => expect(read).toHaveResolved());
    expect(line()).not.toHaveTextContent(/\d+개/);
  });

  it("주간 오답을 못 읽어도(503) 과제 목록은 그대로다", async () => {
    list({
      ...weeklyDevSource(TODAY),
      weekly: () =>
        Promise.reject(new ReadingSourceError("준비 중", 503, "UNAVAILABLE")),
    });
    expect(
      await screen.findByText("받은 과제가 없습니다."),
    ).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      await within(line()).findByText("오답 수를 불러오지 못했습니다."),
    ).toBeVisible();
  });
});
