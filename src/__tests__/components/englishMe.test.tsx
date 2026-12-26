/**
 * 학생 «내 학습»(원장님 2026-12-23 «내 영역별로 어떻게 되어 있고 · 잘했네 못했네 · 메타데이터별로» · 2026-12-24 «영어 듣기와 지문
 * 풀이») — 두 과목의 분석 · 잘하는 것 · 더 연습할 것 · 최근 기록. 자료는 `/dev/listening-home?scene=me` 와 같은 지어낸 것.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { EnglishMe } from "@/components/learn/english-me/EnglishMe";
import type { ListeningMeData } from "@/components/learn/english-me/ListeningMe";
import { meRoundTitle, studyTime } from "@/components/learn/english-me/meView";
import {
  analysisMetaFromRow,
  buildAnalysis,
  speedBand,
  type AnalysisItem,
  type AnalysisMeta,
} from "@/lib/english/listening/practice/analysis";
import {
  fixtureAnalysis,
  fixtureCalendar,
} from "@/app/dev/listening-home/fixture";
import { fixtureReadingMe } from "@/app/dev/listening-home/readingMe";
import { buildReadingAnalysis } from "@/lib/english/reading/studentAnalysis";
import type { PracticeAnalysisRound } from "@/contracts/listeningPracticeHttp.contract";

const meta = (over: Partial<AnalysisMeta> = {}): AnalysisMeta => ({
  type: "detail",
  ability: "detail",
  theme: "school",
  difficulty: "mid",
  wordsPerMinute: 140,
  format: "dialogue",
  explicitness: "explicit",
  numbers: 0,
  changesMind: false,
  image: null,
  negativeStem: false,
  functions: [],
  ...over,
});
const item = (ok: boolean, over: Partial<AnalysisMeta> = {}): AnalysisItem => ({
  done: true,
  firstTryCorrect: ok,
  dictationFirstScore: ok ? 90 : 60,
  elapsedMs: 60_000,
  meta: meta(over),
});

describe("내 학습 — 영역별 셈", () => {
  it("축마다 끝낸 문항 · 한 번에 맞힘 · 받아쓰기 평균을 센다", () => {
    const a = buildAnalysis([
      item(true),
      item(true),
      item(true),
      item(false, { format: "phone", numbers: 2 }),
      item(false, { format: "phone", numbers: 1 }),
      item(false, { format: "phone", changesMind: true }),
      { ...item(true), done: false },
      { ...item(true), meta: null },
    ]);
    expect(a).toMatchObject({ done: 7, firstTry: 4, rate: 57, unknown: 1 });
    const format = a.groups.find((g) => g.axis === "format")!;
    expect(
      format.rows.map((r) => [r.key, r.done, r.rate, r.dictation]),
    ).toEqual([
      ["dialogue", 3, 100, 90],
      ["phone", 3, 0, 60],
    ]);
    const feature = a.groups.find((g) => g.axis === "feature")!;
    expect(feature.multi).toBe(true);
    expect(feature.rows.map((r) => [r.key, r.done])).toEqual([
      ["numbers", 2],
      ["changesMind", 1],
    ]);
    expect(a.strengths.map((s) => s.key)).toContain("dialogue");
    expect(a.weaknesses[0]).toMatchObject({
      key: "phone",
      rate: 0,
      axisTitle: "말의 형식",
    });
    // 세 문항 아래(까다로운 점 «수»: 2문항)는 고르지 않는다
    expect(a.weaknesses.some((w) => w.key === "numbers")).toBe(false);
  });

  it("빠르기 칸 · 메타데이터 줄 읽기", () => {
    expect([
      speedBand(null),
      speedBand(110),
      speedBand(140),
      speedBand(170),
    ]).toEqual([null, "slow", "normal", "fast"]);
    expect(
      analysisMetaFromRow({
        type: "number",
        ability: "detail",
        theme: "leisure",
        difficulty: "mid",
        words_per_minute: 137,
        metadata: {
          script: {
            format: "phone",
            numbers: 3,
            changesMind: true,
            functions: ["제안하기"],
          },
          question: { image: null, path: { explicitness: "implied" } },
          answer: { negativeStem: false },
        },
      }),
    ).toMatchObject({
      format: "phone",
      numbers: 3,
      changesMind: true,
      explicitness: "implied",
      functions: ["제안하기"],
    });
  });

  it("끝낸 것이 없으면 비율 · 받아쓰기는 비우고 축도 없다", () => {
    expect(buildAnalysis([])).toMatchObject({
      done: 0,
      rate: null,
      dictation: null,
      groups: [],
      strengths: [],
    });
  });

  it("회차 이름 · 시간", () => {
    expect(meRoundTitle({ year: 2025, round: 1, kind: "mid" })).toBe(
      "2025 봄 · 변형 중",
    );
    expect(studyTime(40_000)).toBe("40초");
    expect(studyTime(12 * 60_000)).toBe("12분");
    expect(studyTime(65 * 60_000)).toBe("1시간 5분");
  });
});

const HREFS = { task: (id: string) => `/t/${id}`, weekly: "/w" };
const heard = async (): Promise<ListeningMeData> => ({
  analysis: fixtureAnalysis(),
  calendar: fixtureCalendar("2026-12", "2026-12-23", "busy"),
});
const read = () => fixtureReadingMe("2026-12-23");
const tab = (name: RegExp) =>
  within(screen.getByRole("group", { name: "과목" })).getByRole("button", {
    name,
  });

describe("내 학습 — 화면", () => {
  it("다른 쪽 401 뒤에 늦게 도착한 성공도 탭에 기록을 되살리지 않는다", async () => {
    const slow = Promise.withResolvers<Awaited<ReturnType<typeof read>>>();
    const listening = vi.fn(heard),
      reading = vi.fn(async () => read());
    render(<EnglishMe listening={listening} reading={reading} hrefs={HREFS} />);
    await screen.findByRole("region", { name: "잘하는 영역" });
    listening.mockRejectedValueOnce(
      Object.assign(new Error("로그인 확인"), { status: 401 }),
    );
    reading.mockReturnValueOnce(slow.promise);
    await act(async () => fireEvent.focus(window));
    await act(async () => slow.resolve(await read()));
    expect(screen.queryByText(/푼 문항 .*개/)).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("로그인");
  });
  it("분석이 503이어도 방금 도착한 과제 철회를 바로 반영하고 이전 기록에는 실패를 알린다", async () => {
    const reading = vi.fn(async () => read()),
      tasks = vi.fn(async () => (await read()).tasks);
    render(
      <EnglishMe
        listening={null}
        reading={reading}
        tasks={tasks}
        hrefs={HREFS}
      />,
    );
    await screen.findByRole("region", { name: "최근 과제" });
    await screen.findAllByText("결과 보기");
    reading.mockRejectedValueOnce(new Error("기록 조회 실패"));
    tasks.mockResolvedValueOnce([]);
    await act(async () => fireEvent.focus(window));
    expect(document.querySelector("a[href^='/t/']")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("기록 조회 실패");
  });
  it("과목 분석보다 먼저 돌아온 달력 401은 다른 과목도 비운다", async () => {
    const calendar = vi.fn(async () => (await heard()).calendar);
    const { rerender } = render(
      <EnglishMe
        listening={heard}
        reading={null}
        hrefs={HREFS}
        calendar={calendar}
      />,
    );
    await screen.findByRole("region", { name: "잘하는 영역" });
    calendar.mockRejectedValueOnce(
      Object.assign(new Error("로그인 확인"), { status: 401 }),
    );
    const other = vi.fn(async () => {
      throw new Error("503");
    });
    rerender(
      <EnglishMe
        listening={heard}
        reading={other}
        hrefs={HREFS}
        calendar={calendar}
      />,
    );
    await act(async () => fireEvent.focus(window));
    expect(screen.queryByRole("region", { name: "잘하는 영역" })).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("로그인");
  });
  it("듣기 401은 지문 탭에 남은 자료도 가린다", async () => {
    const listening = vi.fn(heard),
      reading = vi.fn(async () => read());
    render(<EnglishMe listening={listening} reading={reading} hrefs={HREFS} />);
    await screen.findByRole("region", { name: "잘하는 영역" });
    listening.mockRejectedValueOnce(
      Object.assign(new Error("로그인 확인"), { status: 401 }),
    );
    reading.mockRejectedValueOnce(new Error("503"));
    await act(async () => fireEvent.focus(window));
    expect(screen.queryByLabelText("모아 보기")).toBeNull();
    expect(screen.queryByRole("region", { name: "잘하는 영역" })).toBeNull();
    const other = screen.queryByRole("button", { name: /지문 풀이/ });
    if (other) fireEvent.click(other);
    expect(screen.queryByLabelText("모아 보기")).toBeNull();
    expect(screen.getByRole("alert")).toHaveTextContent("로그인");
  });
  it("401을 받으면 보던 기록을 내리고, 다음 연결 실패 뒤에도 다시 읽는다", async () => {
    const source = vi.fn(heard);
    render(<EnglishMe listening={source} reading={null} hrefs={HREFS} />);
    await screen.findByRole("region", { name: "잘하는 영역" });
    source.mockRejectedValueOnce(
      Object.assign(new Error("로그인 확인"), { status: 401 }),
    );
    await act(async () => {
      fireEvent.focus(window);
    });
    expect(screen.getByRole("alert")).toHaveTextContent("로그인 확인");
    expect(screen.queryByRole("region", { name: "잘하는 영역" })).toBeNull();
    source.mockRejectedValueOnce(new Error("연결 실패"));
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
    });
    expect(screen.getByRole("alert")).toHaveTextContent("연결 실패");
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
    });
    expect(source).toHaveBeenCalledTimes(4);
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("region", { name: "잘하는 영역" })).toBeVisible();
  });

  it.each([0, 401, 408, 429, 503, 409])(
    "첫 기록 실패 %i 뒤 복귀와 직접 다시 읽기",
    async (status) => {
      const cause = status
        ? Object.assign(new Error("실패"), { status })
        : new TypeError("연결 실패");
      const source = vi
        .fn(heard)
        .mockRejectedValueOnce(new Error("기록 조회 실패", { cause }));
      render(<EnglishMe listening={source} reading={null} hrefs={HREFS} />);
      await screen.findByRole("alert");
      await act(async () => {
        fireEvent.focus(window);
      });
      if (status === 409) {
        expect(source).toHaveBeenCalledTimes(1);
        fireEvent.click(screen.getByRole("button", { name: "다시 불러오기" }));
      }
      expect(source).toHaveBeenCalledTimes(2);
      expect(
        await screen.findByRole("region", { name: "잘하는 영역" }),
      ).toBeVisible();
      expect(screen.queryByRole("alert")).toBeNull();
    },
  );

  it("늦은 첫 기록이 창에 돌아온 뒤의 기록을 덮지 않는다", async () => {
    const old = Promise.withResolvers<ListeningMeData>();
    const source = vi.fn(heard).mockReturnValueOnce(old.promise);
    render(<EnglishMe listening={source} reading={null} hrefs={HREFS} />);
    await act(async () => {});
    fireEvent(window, new Event("focus"));
    await screen.findByRole("region", { name: "잘하는 영역" });
    await act(async () =>
      old.resolve({ analysis: buildAnalysis([]), calendar: null }),
    );
    expect(screen.getByRole("region", { name: "잘하는 영역" })).toBeVisible();
  });

  it("잘하는 영역 · 더 연습할 영역 · 영역별 카드 · 이번 달 과제", async () => {
    render(<EnglishMe listening={heard} reading={null} hrefs={HREFS} />);
    const good = await screen.findByRole("region", { name: "잘하는 영역" });
    expect(within(good).getAllByRole("listitem").length).toBeGreaterThan(0);
    expect(screen.getByRole("region", { name: "더 연습할 영역" })).toBeTruthy();
    for (const title of [
      "듣기 능력",
      "문제 유형",
      "말의 형식",
      "말의 빠르기",
      "답을 찾는 길",
      "까다로운 점",
    ])
      expect(screen.getByRole("region", { name: title })).toBeTruthy();
    expect(screen.getByLabelText("모아 보기")).toHaveTextContent("36문항");
    expect(
      screen.getByRole("region", { name: "이번 달 과제" }),
    ).toHaveTextContent(/일 다 함/);
    // 지문 과제가 꺼져 있으면 고를 과목이 없다
    expect(screen.queryByRole("group", { name: "과목" })).toBeNull();
  });

  it("회차가 쌓여도 다섯 줄만 · 모두 보기로 펼친다", async () => {
    const base = fixtureAnalysis();
    const rounds: PracticeAnalysisRound[] = Array.from(
      { length: 12 },
      (_, i) => ({
        ...base.rounds[0]!,
        setId: `set-${i}`,
        round: (i % 4) + 1,
        lastAt: `2026-12-${String(20 - i).padStart(2, "0")}T00:00:00Z`,
      }),
    );
    const listening = async () => ({
      analysis: { ...base, rounds },
      calendar: null,
    });
    render(<EnglishMe listening={listening} reading={null} hrefs={HREFS} />);
    const region = await screen.findByRole("region", { name: "최근 회차" });
    expect(within(region).getAllByRole("listitem")).toHaveLength(5);
    fireEvent.click(
      within(region).getByRole("button", { name: "모두 보기 (12회차)" }),
    );
    expect(within(region).getAllByRole("listitem")).toHaveLength(12);
  });

  it("푼 것이 없으면 안내 · 못 불러오면 다시 불러오기", async () => {
    const listening = vi
      .fn()
      .mockRejectedValueOnce(new Error("기록을 불러오지 못했습니다."))
      .mockResolvedValue({ analysis: buildAnalysis([]), calendar: null });
    render(<EnglishMe listening={listening} reading={null} hrefs={HREFS} />);
    fireEvent.click(
      await screen.findByRole("button", { name: "다시 불러오기" }),
    );
    expect(await screen.findByText(/아직 끝낸 문항이 없습니다/)).toBeTruthy();
    expect(screen.getByText("아직 푼 회차가 없습니다.")).toBeTruthy();
  });
});

// 원장님 2026-12-24 «내 학습에서도 영어 듣기와 지문 풀이 학습을 볼 수 있나? 지금 듣기만 있어 보이네»
describe("내 학습 — 지문 풀이", () => {
  it("두 과목이 맨 위에 나란히 서고, 누르면 그 과목의 기록이 선다", async () => {
    const onSide = vi.fn();
    render(
      <EnglishMe
        listening={heard}
        reading={read}
        hrefs={HREFS}
        onSide={onSide}
      />,
    );
    await screen.findByRole("region", { name: "잘하는 영역" });
    expect(tab(/영어 듣기/)).toHaveAttribute("aria-pressed", "true");
    expect(tab(/지문 풀이/)).toHaveTextContent(/한 번에 맞힘 \d+%/);
    expect(tab(/지문 풀이/)).toHaveTextContent("낸 과제 4개");

    fireEvent.click(tab(/지문 풀이/));
    expect(onSide).toHaveBeenCalledWith("reading");
    expect(tab(/지문 풀이/)).toHaveAttribute("aria-pressed", "true");
    expect(screen.queryByRole("region", { name: "최근 회차" })).toBeNull();
    for (const title of [
      "잘하는 유형",
      "더 연습할 유형",
      "문제 유형",
      "답하는 방법",
    ])
      expect(screen.getByRole("region", { name: title })).toBeTruthy();
    expect(screen.getByLabelText("모아 보기")).toHaveTextContent("4개");
    // 세지 않은 것은 세지 않았다고 적는다
    expect(
      screen.getByText(/정답이 아직 열리지 않은 과제 1개는 유형별에서/),
    ).toBeTruthy();
    expect(screen.getByText(/선생님 확인을 기다리는 문항 1개/)).toBeTruthy();
  });

  it("최근 과제는 낸 차례의 뒤에서부터 · 결과로 이어지고, 틀린 문항은 다시 풀기로 이어진다", async () => {
    const data = await read();
    const again = {
      ...data.tasks.find((task) => task.submittedOn === "2026-12-18")!,
      status: "open" as const,
      attempts: 2,
    };
    const reading = async () => ({
      ...data,
      tasks: data.tasks.map((task) =>
        task.taskId === again.taskId ? again : task,
      ),
    });
    render(<EnglishMe listening={null} reading={reading} hrefs={HREFS} />);
    const region = await screen.findByRole("region", { name: "최근 과제" });
    const rows = within(region).getAllByRole("listitem");
    // 아직 내지 않은 과제는 여기에 없다
    expect(rows).toHaveLength(4);
    expect(rows[0]).toHaveTextContent("80점");
    expect(rows[0]).toHaveTextContent("다시 푸는 중");
    expect(rows[0]).not.toHaveTextContent("번 풀어");
    expect(within(rows[0]!).getByRole("link")).toHaveTextContent("이어서 풀기");
    expect(within(rows[1]!).getByRole("link")).toHaveTextContent("결과 보기");
    expect(within(rows[0]!).getByRole("link")).toHaveAttribute(
      "href",
      `/t/${again.taskId}`,
    );
    const wrong = screen.getByRole("region", { name: "다시 풀 오답" });
    expect(wrong).toHaveTextContent("4 문항");
    expect(within(wrong).getByRole("link")).toHaveAttribute("href", "/w");
  });

  it("하나를 못 읽어도 다른 하나는 선다", async () => {
    render(
      <EnglishMe
        listening={heard}
        reading={async () => {
          throw new Error("지문 기록을 불러오지 못했습니다.");
        }}
        hrefs={HREFS}
      />,
    );
    await screen.findByRole("region", { name: "잘하는 영역" });
    expect(screen.queryByRole("alert")).toBeNull();
    fireEvent.click(tab(/지문 풀이/));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "지문 기록을 불러오지 못했습니다.",
    );
  });

  it("낸 과제가 없으면 안내만 — 오답 칸도 없다", async () => {
    const reading = async () => ({
      analysis: buildReadingAnalysis([], "2026-12-23"),
      tasks: [],
      wrongLeft: 0,
    });
    render(<EnglishMe listening={null} reading={reading} hrefs={HREFS} />);
    expect(
      await screen.findByText(/지문 과제를 풀면 문제 유형마다/),
    ).toBeTruthy();
    expect(screen.queryByRole("region", { name: "다시 풀 오답" })).toBeNull();
  });
});
