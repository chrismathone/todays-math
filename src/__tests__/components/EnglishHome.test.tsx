/**
 * 영어 «오늘 수업» — 수학과 같은 화면에 과제를 세운다.
 *
 * 무엇을 잠그나
 * 1. 켜진 것만 묻는다(과제 · 자료). 꺼져 있으면 구역도 요청도 없다.
 * 2. 구역의 이름과 차례가 수학과 같다.
 * 3. 반을 고르면 과제마다 학생의 상태가 서고, 과제는 그 과제로 바로 연다.
 * 4. 한쪽 과제를 못 읽어도 다른 쪽은 서고, 못 읽은 것을 «없음»이라 하지 않는다.
 */
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type Mock,
} from "vitest";

import EnglishToday from "@/components/english/EnglishToday";
import type { TaskOpen } from "@/components/english/views";
import WorkroomHome from "@/components/unified/WorkroomHome";
import type {
  HomeClass,
  HomeEnglish,
  HomeWork,
  HomeWorkItem,
} from "@/contracts/home.contract";
import { addDays, weekOf } from "@/lib/home/day";

/** 2026-10-05(월) 14:00 KST */
const NOW = new Date("2026-10-05T05:00:00Z");
const TODAY = "2026-10-05";
const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
const names = ["가", "나", "다", "라"];
const students = names.map((name, index) => ({
  id: uuid(21 + index),
  name: `학생 ${name}`,
}));
const items = (states: HomeWorkItem["state"][]): HomeWorkItem[] =>
  states.map((state, index) => ({
    studentId: students[index]!.id,
    state,
    testId: null,
  }));
const work = (
  kind: "reading" | "listening",
  n: number,
  over: Partial<HomeWork> = {},
): HomeWork => ({
  kind,
  taskId: uuid(n),
  title: `과제 ${n}`,
  endDate: null,
  items: items(["open", "open", "open", "open"]),
  ...over,
});
const cls = (n: number, over: Partial<HomeClass>): HomeClass => ({
  classId: uuid(n),
  name: `${n}반`,
  grade: "중2",
  times: [],
  unit: null,
  students,
  works: [],
  ...over,
});
const answer = (day: string, over: Partial<HomeEnglish> = {}): HomeEnglish => ({
  today: TODAY,
  day,
  week: weekOf(day).map((date) => ({ day: date, count: 0, flags: 0 })),
  classes: [],
  pending: [],
  failed: [],
  ...over,
});
const exam = (n: number, over: object = {}) => ({
  id: uuid(n),
  school: "침산중학교",
  grade: "중3",
  title: "2학기 중간고사",
  examDate: "2026-10-14",
  types: [],
  materialCount: 0,
  setCount: 0,
  reviewedCount: 0,
  createdAt: "2026-10-01T00:00:00.000Z",
  updatedAt: "2026-10-01T00:00:00.000Z",
  ...over,
});

const fetchMock = vi.fn<(url: string) => Promise<Response>>();
const json = (data: unknown, status = 200) =>
  new Response(JSON.stringify({ data }), { status });
let days: Record<string, HomeEnglish>;
let exams: unknown[] | null;
let documents: unknown[];
const urls = () => fetchMock.mock.calls.map(([url]) => String(url));

type OpenTask = Mock<(open?: TaskOpen) => void>;
let onOpenReading: OpenTask;
let onOpenListening: OpenTask;
const spies = {
  onNew: vi.fn(),
  onGrade: vi.fn(),
  onOpenExam: vi.fn(),
  onOpenLibrary: vi.fn(),
  onImport: vi.fn(),
  onFiles: vi.fn(),
  onOpenDocument: vi.fn(),
};
const show = async (over: Partial<Parameters<typeof EnglishToday>[0]> = {}) => {
  const view = render(
    <EnglishToday
      libraryLabel="내 시험지"
      documents
      canOpenDocument={() => true}
      onOpenReading={onOpenReading}
      onOpenListening={onOpenListening}
      {...spies}
      {...over}
    />,
  );
  await act(async () => {});
  return view;
};
const region = (name: string | RegExp) =>
  within(screen.getByRole("region", { name }));

beforeEach(() => {
  vi.useFakeTimers({ now: NOW, toFake: ["Date"] });
  days = {};
  exams = [];
  documents = [];
  onOpenReading = vi.fn();
  onOpenListening = vi.fn();
  fetchMock.mockReset();
  fetchMock.mockImplementation(async (url) => {
    const { pathname, searchParams } = new URL(String(url), "http://test");
    const day = searchParams.get("day")!;
    if (pathname === "/api/english/home") return json(days[day] ?? answer(day));
    if (pathname === "/api/english/exams")
      return exams ? json(exams) : json(null, 503);
    if (pathname === "/api/library/documents") return json(documents);
    return json([]);
  });
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("[영어 홈] 오늘 수업", () => {
  it("구역의 이름과 차례가 수학과 같다", async () => {
    const outline = () =>
      screen.getAllByRole("heading").map((item) => item.textContent);
    days[TODAY] = answer(TODAY, {
      classes: [cls(1, { name: "가반", works: [work("reading", 11)] })],
      pending: [{ taskId: uuid(11), title: "과제 11", count: 1 }],
    });
    const english = await show();
    const mine = outline().filter((text) => !/과제/.test(text ?? ""));
    english.unmount();

    fetchMock.mockImplementation(async (url) =>
      String(url).startsWith("/api/home/lessons")
        ? json({
            ...answer(TODAY, { classes: [cls(1, { name: "가반" })] }),
            pending: undefined,
            failed: undefined,
            total: 1,
            unscheduled: 0,
            drafts: { today: 1, past: 0, pastDay: null },
          })
        : json([]),
    );
    render(
      <WorkroomHome
        data={{
          problems: [],
          total: 0,
          page: 1,
          pageSize: 12,
          grades: [],
          chapters: [],
        }}
        draft={{ id: "draft", title: "", problems: [], updatedAt: "" }}
        recent={[]}
        hydrated
        cloudStorage
        onNew={vi.fn()}
        onBank={vi.fn()}
        onImport={vi.fn()}
        onFiles={vi.fn()}
        onOpen={vi.fn()}
        onNavigate={vi.fn()}
      />,
    );
    await act(async () => {});
    expect(outline()).toEqual(mine);
    expect(mine).toEqual([
      "오늘 수업",
      "확인할 것",
      "10월 5일 월요일",
      "가반",
      "시험지 만들기",
      "내 자료에서 문제 추출",
      "이어하기",
    ]);
  });

  it("꺼진 과제와 자료는 묻지도 세우지도 않는다", async () => {
    await show({
      onOpenReading: undefined,
      onOpenListening: undefined,
      documents: false,
    });
    expect(urls()).toEqual(["/api/english/exams"]);
    expect(screen.queryByRole("group", { name: "날짜 고르기" })).toBeNull();
    expect(screen.queryByRole("region", { name: "이어하기" })).toBeNull();
    expect(screen.getByRole("region", { name: "시험지 만들기" })).toBeVisible();
  });

  it("권한과 주소를 다 읽기 전에는 아무것도 묻지 않는다", async () => {
    await show({ ready: false });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("반을 고르면 과제마다 학생의 상태가 서고, 그 과제를 바로 연다", async () => {
    days[TODAY] = answer(TODAY, {
      classes: [
        cls(1, {
          name: "읽기반",
          works: [
            work("reading", 11, {
              title: "3과 지문",
              endDate: "2026-10-09",
              items: items(["done", "pending", "partial", "open"]),
            }),
          ],
        }),
        cls(2, {
          name: "듣기반",
          works: [
            work("listening", 12, {
              title: "하루 5문항",
              endDate: TODAY,
              items: items(["done", "done", "open", "open"]),
            }),
          ],
        }),
      ],
    });
    await show();
    const reading = region("읽기반");
    expect(
      reading.getByText("제출 2/4명 · 판정 대기 1명 · 4일 남음"),
    ).toBeVisible();
    // 챙길 것이 앞에, 끝낸 학생이 뒤에
    expect(
      reading.getAllByRole("listitem").map((item) => item.textContent),
    ).toEqual([
      "학생 나판정 대기",
      "학생 라아직",
      "학생 다푸는 중",
      "학생 가끝냄",
    ]);
    fireEvent.click(
      reading.getByRole("button", { name: "지문 과제 3과 지문 열기" }),
    );
    expect(onOpenReading).toHaveBeenCalledWith({ taskId: uuid(11) });

    const list = within(screen.getByRole("list", { name: / 반$/ }));
    expect(list.getByRole("button", { name: /읽기반/ })).toHaveTextContent(
      "판정 1",
    );
    const other = list.getByRole("button", { name: /듣기반/ });
    expect(other).toHaveTextContent("2/4");
    fireEvent.click(other);
    const listening = region("듣기반");
    expect(listening.getByText("끝냄 2/4명 · 오늘 마감")).toBeVisible();
    fireEvent.click(
      listening.getByRole("button", { name: "듣기 과제 하루 5문항 열기" }),
    );
    expect(onOpenListening).toHaveBeenCalledWith({ taskId: uuid(12) });
  });

  it("지난 날의 듣기는 «아직»이 아니라 «안 함»이다", async () => {
    const past = addDays(TODAY, -3);
    days[past] = answer(past, {
      classes: [cls(1, { name: "가반", works: [work("listening", 12)] })],
    });
    await show();
    fireEvent.click(screen.getByRole("button", { name: "지난주" }));
    await act(async () => {});
    fireEvent.click(screen.getByRole("button", { name: /^10월 2일 금요일/ }));
    await act(async () => {});
    expect(region("가반").getAllByText("안 함")).toHaveLength(4);
  });

  it("과제를 새로 낸다 — 과제가 없는 날에도", async () => {
    await show();
    expect(screen.getByText("이날 할 과제가 없습니다.")).toBeVisible();
    fireEvent.click(screen.getByRole("button", { name: "지문 과제 내기" }));
    expect(onOpenReading).toHaveBeenCalledWith({ form: true });
    fireEvent.click(screen.getByRole("button", { name: "듣기 과제 내기" }));
    expect(onOpenListening).toHaveBeenCalledWith({ form: true });
  });

  it("한쪽만 못 읽었으면 읽은 과제는 두고, 하나도 없어도 «없음»이라 하지 않는다", async () => {
    days[TODAY] = answer(TODAY, {
      classes: [cls(1, { name: "가반", works: [work("reading", 11)] })],
      failed: ["listening"],
    });
    const { unmount } = await show();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "듣기 과제를 불러오지 못했습니다.",
    );
    expect(screen.getByRole("region", { name: "가반" })).toBeVisible();
    unmount();

    days[TODAY] = answer(TODAY, { failed: ["reading"] });
    await show();
    expect(screen.getByRole("alert")).toHaveTextContent("지문 과제");
    expect(screen.queryByText("이날 할 과제가 없습니다.")).toBeNull();
  });
});

describe("[영어 홈] 확인할 것 · 만들기 · 이어하기", () => {
  it("판정 대기 · 검토 전 세트 · 열나흘 안의 시험이 서고, 각각 제자리로 간다", async () => {
    days[TODAY] = answer(TODAY, {
      pending: [{ taskId: uuid(11), title: "3과 지문", count: 3 }],
    });
    exams = [
      exam(31, { setCount: 3, reviewedCount: 1 }),
      exam(32, { school: "먼학교", examDate: "2026-10-20" }),
      exam(33, { school: "지난학교", examDate: "2026-10-04" }),
      exam(34, { school: "날없는학교", examDate: null }),
    ];
    await show();
    const checks = region("확인할 것");
    expect(
      checks.getAllByRole("button").map((item) => item.textContent),
    ).toEqual([
      "지문 과제 판정 대기3과 지문3개",
      "검토 전 문제 세트검토한 뒤 학생에게 냅니다2개",
      "침산중학교 중3 · 2학기 중간고사10월 14일 수요일 시험9일 전",
    ]);
    const [pending, sets, soon] = checks.getAllByRole("button");
    fireEvent.click(pending!);
    expect(onOpenReading).toHaveBeenCalledWith({ taskId: uuid(11) });
    fireEvent.click(sets!);
    expect(spies.onOpenLibrary).toHaveBeenCalled();
    fireEvent.click(soon!);
    expect(spies.onOpenExam).toHaveBeenCalledWith(uuid(31));
  });

  it("판정할 과제가 여럿이면 과제 목록으로 간다", async () => {
    days[TODAY] = answer(TODAY, {
      pending: [
        { taskId: uuid(11), title: "3과", count: 3 },
        { taskId: uuid(12), title: "4과", count: 1 },
      ],
    });
    await show();
    const button = screen.getByRole("button", { name: /판정 대기/ });
    expect(button).toHaveTextContent("4개");
    fireEvent.click(button);
    expect(onOpenReading).toHaveBeenCalledWith(undefined);
  });

  it("할 일이 없으면 자리째 없고, 시험을 못 읽었으면 그렇다고 말한다", async () => {
    const { unmount } = await show();
    expect(screen.queryByText("확인할 것")).toBeNull();
    unmount();
    exams = null;
    await show();
    expect(screen.getByRole("alert")).toHaveTextContent(
      "학교별 시험 준비를 불러오지 못했습니다.",
    );
  });

  it("학년으로 새 시험지를 시작하고, 최근 자료를 연다", async () => {
    documents = [
      {
        id: "doc",
        kind: "englishExtraction",
        title: "영진고 고1",
        problemCount: 29,
        updatedAt: "2026-10-04T01:00:00.000Z",
      },
    ];
    await show();
    fireEvent.click(screen.getByRole("button", { name: "고1 문제 찾기" }));
    expect(spies.onGrade).toHaveBeenCalledWith("고1");
    fireEvent.click(screen.getByRole("button", { name: "새 시험지 만들기" }));
    expect(spies.onNew).toHaveBeenCalled();
    const row = region("이어하기").getByRole("button", { name: /영진고 고1/ });
    expect(row).toHaveTextContent("29문항 · 10월 4일");
    fireEvent.click(row);
    expect(spies.onOpenDocument).toHaveBeenCalledWith(
      expect.objectContaining({ id: "doc" }),
    );
    expect(urls()).toContain(
      "/api/library/documents?page=1&pageSize=6&mine=true&product=english",
    );
  });
});
