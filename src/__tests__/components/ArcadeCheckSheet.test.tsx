import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  ArcadeCheckSheet,
  type ArcadeCheckSource,
} from "@/components/math-arcade/ArcadeCheckSheet";

const id = (n: number) => `00000000-0000-4000-8000-00000000000${n}`;
const source: ArcadeCheckSource = {
  sheet: vi.fn(async (classId, month) => ({
    today: `${month}-15`,
    month,
    classes: [
      { id: id(8), name: "중1 A" },
      { id: id(9), name: "중2 B" },
    ],
    classId: classId ?? id(8),
    students: [
      {
        id: id(1),
        name: "서연",
        days: [{ date: `${month}-03`, rounds: 2, right: 8, asked: 10 }],
      },
      { id: id(2), name: "민준", days: [] },
    ],
  })),
  student: vi.fn(async (studentId, _classId, month) => ({
    student: { id: studentId, name: "서연" },
    weak: [
      { scope: "중1::2. 정수와 유리수", kind: "b", label: "뺄셈", level: 2 },
    ],
    rounds: [
      {
        id: id(3),
        game: "drill",
        scope: "중1::2. 정수와 유리수",
        level: null,
        score: 8,
        total: 10,
        elapsedMs: null,
        playedAt: `${month}-03T03:00:00.000Z`,
        items: [{ kind: "b", label: "음수의 뺄셈", right: false }],
      },
      {
        id: id(4),
        game: "crush",
        scope: "중1",
        level: "easy",
        score: 1500,
        total: null,
        elapsedMs: null,
        playedAt: `${month}-02T03:00:00.000Z`,
        items: [],
      },
    ],
  })),
};

beforeEach(() => {
  vi.clearAllMocks();
  HTMLDialogElement.prototype.showModal = vi.fn();
  HTMLDialogElement.prototype.close = vi.fn();
});

describe("오락실 검사표", () => {
  it("한 날만 ○ 이고, 안 한 날은 빈 칸이다", async () => {
    render(<ArcadeCheckSheet source={source} />);
    const table = await screen.findByRole("table", { name: "검사표" });
    expect(
      within(table).getAllByRole("button", { name: /2판 80% 맞힘/ }),
    ).toHaveLength(1);
    expect(within(table).queryByText("X")).toBeNull();
    expect(within(table).getByText("8/10")).toBeInTheDocument();
  });

  it("칸을 누르면 그날 판만, 이름을 누르면 다시 볼 유형이 뜬다", async () => {
    render(<ArcadeCheckSheet source={source} />);
    fireEvent.click(await screen.findByRole("button", { name: /2판/ }));
    const day = await screen.findByRole("dialog", { name: /서연 · \d\d-03/ });
    expect(await within(day).findByText("유형 계산")).toBeInTheDocument();
    expect(within(day).queryByText("계산 블록 깨기")).toBeNull();
    expect(day).toHaveTextContent("틀린 것 음수의 뺄셈");
    fireEvent.click(screen.getByRole("button", { name: "서연" }));
    const weak = await screen.findByRole("dialog", { name: /다시 볼 유형/ });
    expect(await within(weak).findByText("뺄셈")).toBeInTheDocument();
    expect(weak).toHaveTextContent("중1 정수와 유리수");
  });

  it("반을 바꾸면 그 반을 다시 읽는다", async () => {
    render(<ArcadeCheckSheet source={source} />);
    await screen.findByRole("table", { name: "검사표" });
    fireEvent.click(screen.getByRole("button", { name: "반 바꾸기" }));
    fireEvent.click(
      screen.getByRole("button", { name: "중2 B", hidden: true }),
    );
    await screen.findByRole("table", { name: "검사표" });
    expect(source.sheet).toHaveBeenLastCalledWith(id(9), expect.any(String));
  });
});
