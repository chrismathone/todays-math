import { fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { StudentArcade } from "@/components/math-arcade/StudentArcade";
import { browserArcadeStore } from "@/lib/math-arcade/records";
import { JOURNEY_THEMES } from "@/lib/math-explorers/journeyThemes";
import type { ArcadePool } from "@/lib/math-arcade/types";
import type { MathStudyDay } from "@/contracts/mathStudyHomework.contract";

const router = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => router }));

const pool = (chapterTitle: string): ArcadePool => ({
  grade: "중1",
  chapterKey: "중1::1. 소인수분해",
  chapterTitle,
  truth: Array.from({ length: 4 }, (_, index) => ({
    id: String(index),
    label: "소수",
    statement: `2는 소수예요 ${index + 1}`,
    answer: true,
    why: "",
  })),
  cloze: [],
});
const chapters = [
  {
    grade: "중1",
    chapters: ["1. 소인수분해", "3. 방정식"].map((raw) => ({
      key: `중1::${raw}`,
      grade: "중1",
      title: raw.slice(3),
      raw,
    })),
  },
];
const HW = "11111111-1111-4111-8111-111111111111";
const homework = (over: Partial<MathStudyDay> = {}): MathStudyDay => ({
  homeworkId: HW,
  date: "2026-12-23",
  day: 3,
  days: 12,
  chapterKey: "중1::1. 소인수분해",
  chapterTitle: "소인수분해",
  grade: "중1",
  games: [
    { game: "truth", done: 0, need: 1 },
    { game: "board", done: 0, need: 1 },
  ],
  complete: false,
  ...over,
});
const view = (title = "소인수분해", day?: MathStudyDay) => (
  <StudentArcade
    studentId="s1"
    chapters={chapters}
    pool={pool(title)}
    boardCards={[]}
    theme={JOURNEY_THEMES.classic}
    guide={null}
    seed={1}
    homework={day}
  />
);
const saves: Record<string, unknown>[] = [];
beforeEach(() => {
  localStorage.clear();
  // jsdom 에는 모달 창의 열기 · 닫기가 없다
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
  router.push.mockClear();
  router.replace.mockClear();
  saves.length = 0;
  vi.stubGlobal("fetch", (url: string, init?: RequestInit) => {
    if (String(url).endsWith("/math-arcade/rounds"))
      saves.push(JSON.parse(String(init!.body)));
    return Promise.resolve(new Response(null, { status: 200 }));
  });
});
afterEach(() => vi.unstubAllGlobals());

describe("학생의 학습실 화면 — 자유 연습", () => {
  it("잠금이 없다 — 오늘 학습을 마치지 않아도 바로 시작할 수 있다", () => {
    render(view());
    expect(screen.queryByText(/오늘 학습을 마치면/)).toBeNull();
    expect(
      screen.getByRole("button", { name: "참·거짓 가리기 시작" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "계산 블록 깨기 시작" }),
    ).toBeInTheDocument();
  });

  it("«학습 홈»은 학생 홈으로 간다", () => {
    render(view());
    fireEvent.click(screen.getByRole("button", { name: /학습 홈/ }));
    expect(router.push).toHaveBeenCalledWith("/learn");
  });

  it("창에 돌아와 재료가 새로 와도 놀던 재료를 지킨다", () => {
    const { rerender } = render(view());
    rerender(view("바뀐 단원"));
    expect(screen.getAllByText(/소인수분해/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/바뀐 단원/)).toBeNull();
  });

  it("단원을 바꾸면 그 단원의 주소로 간다", () => {
    render(view());
    fireEvent.click(screen.getByRole("button", { name: "단원 바꾸기" }));
    expect(
      screen.getByRole("button", { name: "소인수분해", hidden: true }),
    ).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(
      screen.getByRole("button", { name: "방정식", hidden: true }),
    );
    expect(router.replace).toHaveBeenCalledWith(
      `/learn/arcade?${new URLSearchParams({ chapter: "중1::3. 방정식" })}`,
    );
  });

  it("자유 연습의 판은 과제 칸 없이 남는다", () => {
    render(view());
    fireEvent.click(
      screen.getByRole("button", { name: "참·거짓 가리기 시작" }),
    );
    playTruth();
    expect(saves).toHaveLength(1);
    expect(saves[0]).not.toHaveProperty("homework");
  });

  it("브라우저의 기록은 학생마다 따로다", () => {
    browserArcadeStore("s1")!.setItem("k", "1");
    expect(browserArcadeStore("s1")!.getItem("k")).toBe("1");
    expect(browserArcadeStore("s2")!.getItem("k")).toBeNull();
    expect(browserArcadeStore()!.getItem("k")).toBeNull();
  });
});

/** 준비를 건너뛰고 네 문장을 «아직 모르겠어요»로 넘겨 한 판을 끝낸다 */
function playTruth() {
  fireEvent.click(screen.getByRole("button", { name: "건너뛰기" }));
  for (let index = 0; index < 4; index++) {
    fireEvent.click(screen.getByRole("button", { name: "아직 모르겠어요" }));
    fireEvent.click(
      screen.getByRole("button", { name: /다음 문장|결과 보기/ }),
    );
  }
  expect(screen.getByRole("heading", { name: "한 판 끝" })).toBeVisible();
}

describe("학생의 학습실 화면 — 과제 모드", () => {
  it("과제 게임만 진행과 함께 보이고 단원을 바꿀 수 없다", () => {
    render(view("소인수분해", homework()));
    expect(screen.queryByRole("button", { name: "단원 바꾸기" })).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent("3일차 / 12일");
    const truth = screen
      .getByRole("button", { name: "참·거짓 가리기 시작" })
      .closest("li")!;
    expect(truth).toHaveTextContent("오늘 과제 0 / 1판");
    expect(
      screen.getByRole("button", { name: "복습판 뒤집기 시작" }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "계산 블록 깨기 시작" }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: "초성 빈칸 시작" })).toBeNull();
  });

  it("판을 마치면 과제 칸을 실어 보내고 진행이 오른다 — 다 하면 «오늘 과제 완료»", () => {
    render(
      view(
        "소인수분해",
        homework({ games: [{ game: "truth", done: 0, need: 1 }] }),
      ),
    );
    fireEvent.click(
      screen.getByRole("button", { name: "참·거짓 가리기 시작" }),
    );
    playTruth();
    expect(saves).toHaveLength(1);
    expect(saves[0]).toMatchObject({
      game: "truth",
      homework: { id: HW, date: "2026-12-23" },
    });
    fireEvent.click(screen.getByRole("button", { name: "학습실" }));
    expect(screen.getByRole("status")).toHaveTextContent("오늘 과제 완료");
    const truth = screen
      .getByRole("button", { name: "참·거짓 가리기 시작" })
      .closest("li")!;
    expect(truth).toHaveTextContent("완료");
    const done = screen.getByRole("status");
    fireEvent.click(within(done).getByRole("button", { name: "학습 홈으로" }));
    expect(router.push).toHaveBeenCalledWith("/learn");
  });
});
