import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MathStudyTeacher } from "@/components/math-study/teacher/MathStudyTeacher";
import type { MathStudyTeacherSource } from "@/components/math-study/teacher/source";
import type {
  MathStudyClassOption,
  MathStudyHomework,
} from "@/contracts/mathStudyHomework.contract";
import { arcadeChapters } from "@/lib/math-arcade/pool";

/** 교사 «수학 학습실» 탭의 «과제» — 듣기 «과제» 탭과 같은 짜임(원장님 2026-12-23). */
const CLASS = "22222222-2222-4222-8222-222222222222";
const S1 = "33333333-3333-4333-8333-333333333331";
const S2 = "33333333-3333-4333-8333-333333333332";
const classes: MathStudyClassOption[] = [
  {
    id: CLASS,
    name: "중1 화목반",
    grade: "중1",
    students: [
      { id: S1, name: "김하나" },
      { id: S2, name: "이두리" },
    ],
  },
];
const middle1 = arcadeChapters().find((g) => g.grade === "중1")!.chapters;
const existing: MathStudyHomework = {
  id: "44444444-4444-4444-8444-444444444444",
  settings: {
    chapterKeys: [middle1[0]!.key],
    games: ["truth"],
    roundsPerGame: 2,
    weekdays: [1, 3, 5],
  },
  startDate: "2026-12-21",
  endDate: "2027-01-15",
  cancelledAt: null,
  createdAt: "2026-12-20T00:00:00Z",
  targets: [
    {
      studentId: S1,
      name: "김하나",
      classId: CLASS,
      className: "중1 화목반",
      revoked: false,
    },
  ],
};

function makeSource(over: Partial<MathStudyTeacherSource> = {}) {
  const source: MathStudyTeacherSource = {
    today: () => "2026-12-23",
    classes: vi.fn(async () => classes),
    homeworks: vi.fn(async () => [existing]),
    create: vi.fn(async (input) => ({
      ...existing,
      id: "55555555-5555-4555-8555-555555555555",
      settings: input.settings,
    })),
    cancel: vi.fn(async () => {}),
    ...over,
  };
  return source;
}

beforeEach(() => {
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
});

async function openForm(source = makeSource()) {
  render(<MathStudyTeacher source={source} check={<p>검사표 자리</p>} />);
  await screen.findByText("중1 화목반");
  fireEvent.click(screen.getByRole("button", { name: "새 과제" }));
  return source;
}

function fillForm() {
  fireEvent.click(screen.getByRole("button", { name: "대상 고르기" }));
  const picker = screen.getByRole("dialog", { hidden: true });
  fireEvent.click(
    within(picker).getByRole("button", { name: /중1 화목반/, hidden: true }),
  );
  fireEvent.click(
    within(picker).getByRole("button", { name: "적용", hidden: true }),
  );
  fireEvent.click(screen.getByRole("button", { name: "단원 고르기" }));
  const chapters = screen.getByRole("dialog", { hidden: true });
  fireEvent.click(
    within(chapters).getByRole("button", {
      name: `중1 ${middle1[1]!.title}`,
      hidden: true,
    }),
  );
  fireEvent.click(
    within(chapters).getByRole("button", {
      name: `중1 ${middle1[0]!.title}`,
      hidden: true,
    }),
  );
  fireEvent.click(
    within(chapters).getByRole("button", { name: "적용", hidden: true }),
  );
  const days = screen.getByRole("group", { name: "과제 요일" });
  fireEvent.click(within(days).getByRole("button", { name: "월" }));
  fireEvent.click(within(days).getByRole("button", { name: "수" }));
}

describe("교사 수학 학습실 — 과제", () => {
  it("하위 탭 «과제 · 검사표» — 검사표는 그대로 넘겨받은 것", async () => {
    render(
      <MathStudyTeacher source={makeSource()} check={<p>검사표 자리</p>} />,
    );
    expect(screen.getByRole("tab", { name: "과제" })).toHaveAttribute(
      "aria-selected",
      "true",
    );
    fireEvent.click(screen.getByRole("tab", { name: "검사표" }));
    expect(screen.getByText("검사표 자리")).toBeInTheDocument();
  });

  it("과제 목록 — 대상 · 단원 · 게임 · 기간 · 요일 · 상태와 «취소»", async () => {
    const source = makeSource();
    vi.spyOn(window, "confirm").mockReturnValue(true);
    render(<MathStudyTeacher source={source} check={null} />);
    const row = (await screen.findByText("중1 화목반")).closest("tr")!;
    expect(row).toHaveTextContent(middle1[0]!.title);
    expect(row).toHaveTextContent("참·거짓 가리기");
    expect(row).toHaveTextContent("12-21 ~ 01-15");
    expect(row).toHaveTextContent("월 · 수 · 금");
    expect(row).toHaveTextContent("하루 2판");
    expect(row).toHaveTextContent("진행 중");
    fireEvent.click(within(row).getByRole("button", { name: "과제 취소" }));
    await waitFor(() =>
      expect(source.cancel).toHaveBeenCalledWith(existing.id),
    );
  });

  it("새 과제의 기본 게임은 개념 게임 — 연산은 꺼져 있다", async () => {
    await openForm();
    const concept = screen.getByRole("group", { name: "개념" });
    expect(
      within(concept).getByRole("checkbox", { name: /참·거짓 가리기/ }),
    ).toBeChecked();
    expect(
      within(concept).getByRole("checkbox", { name: /초성 빈칸/ }),
    ).toBeChecked();
    expect(
      within(concept).getByRole("checkbox", { name: /복습판 뒤집기/ }),
    ).toBeChecked();
    const calc = screen.getByRole("group", { name: "연산" });
    for (const box of within(calc).getAllByRole("checkbox"))
      expect(box).not.toBeChecked();
  });

  it("«이렇게 나갑니다» — 날짜마다 그날의 단원이 차례대로 돈다", async () => {
    await openForm();
    fillForm();
    const side = screen.getByRole("region", { name: "이렇게 나갑니다" });
    const rows = within(side).getAllByRole("row");
    // 기본 기간은 다음 월요일(12-28)부터 · 고른 차례(둘째 단원 → 첫 단원)
    expect(rows[0]).toHaveTextContent("12-28");
    expect(rows[0]).toHaveTextContent(middle1[1]!.title);
    expect(rows[1]).toHaveTextContent("12-30");
    expect(rows[1]).toHaveTextContent(middle1[0]!.title);
    expect(rows[2]).toHaveTextContent(middle1[1]!.title);
    expect(side).toHaveTextContent("중1 화목반 2명");
  });

  it("출제 — 계약의 꼴 그대로 · 실패 뒤 다시 보내도 같은 requestId", async () => {
    const create = vi
      .fn<MathStudyTeacherSource["create"]>()
      .mockRejectedValueOnce(new Error("망 끊김"))
      .mockImplementation(async (input) => ({
        ...existing,
        settings: input.settings,
      }));
    await openForm(makeSource({ create }));
    fillForm();
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    await screen.findByRole("alert");
    fireEvent.click(screen.getByRole("button", { name: "출제하기" }));
    await waitFor(() => expect(create).toHaveBeenCalledTimes(2));
    const [first] = create.mock.calls[0]!;
    const [second] = create.mock.calls[1]!;
    expect(first).toEqual({
      requestId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      classIds: [CLASS],
      studentIds: [],
      settings: {
        chapterKeys: [middle1[1]!.key, middle1[0]!.key],
        games: ["truth", "chosung", "board"],
        roundsPerGame: 1,
        weekdays: [1, 3],
      },
      startDate: "2026-12-28",
      endDate: "2027-01-22",
    });
    expect(second.requestId).toBe(first.requestId);
    await screen.findByText("과제를 출제했습니다.");
  });

  it("대상 · 단원 · 요일을 고르기 전에는 출제할 수 없다", async () => {
    await openForm();
    expect(screen.getByRole("button", { name: "출제하기" })).toBeDisabled();
  });
});
