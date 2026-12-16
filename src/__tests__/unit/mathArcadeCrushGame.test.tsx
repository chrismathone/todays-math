import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { StrictMode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { CrushGame } from "@/components/math-arcade/CrushGame";
import { LEARNING_MOTION_KEY } from "@/components/math-srs/LearningMotion";
import {
  CRUSH_COLUMNS,
  CRUSH_DROP_MS,
  CRUSH_DURATION_MS,
  CRUSH_LIT_MS,
  CRUSH_REFILL_BELOW,
  CRUSH_ROWS,
  crushStart,
  type CrushBlock,
  type CrushState,
} from "@/lib/math-arcade/crush";

vi.mock("@/lib/math-arcade/crush", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/math-arcade/crush")>();
  return { ...actual, crushStart: vi.fn(actual.crushStart) };
});

const START = crushStart("초3", 1);
const BLOCKS: readonly CrushBlock[] = [
  {
    id: 1,
    color: "red",
    lit: false,
    item: { text: "1+1", answer: 2, kind: "test" },
  },
  {
    id: 2,
    color: "red",
    lit: false,
    item: { text: "9−2", answer: 7, kind: "test" },
  },
  {
    id: 3,
    color: "red",
    lit: false,
    item: { text: "3×4", answer: 12, kind: "test" },
  },
];

function fixture(
  columns: CrushState["columns"],
  options: Partial<CrushState> = {},
) {
  vi.mocked(crushStart).mockReturnValue({
    ...START,
    // 작은 판으로 화면 하나만 본다 — 새 줄 보충은 따로 켜서 본다.
    refillBelow: 0,
    columns: Array.from({ length: CRUSH_COLUMNS }, (_, i) => columns[i] ?? []),
    ...options,
  });
}

const board = () => screen.getByRole("list", { name: "계산 블록 판" });
const input = () => screen.getByRole("textbox", { name: "계산 답" });
const submit = () => screen.getByRole("button", { name: "입력" });
const bonus = (kind: "combo" | "many" | "chain") =>
  document.querySelector(`[data-crush-bonus="${kind}"]`);

beforeEach(() => vi.mocked(crushStart).mockReset());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  window.localStorage.removeItem(LEARNING_MOTION_KEY);
});

/** 꺼진 블록은 식을, 켜진 블록은 답을 보인다 — 식은 화면 읽기 글에 늘 남는다. */
function tileOf(text: string) {
  return screen
    .queryAllByRole("listitem")
    .find(
      (item) =>
        item.textContent?.startsWith(text + ",") ||
        item.textContent?.includes(`, ${text} 답 `),
    );
}

describe("계산 블록 깨기 화면", () => {
  it("24개 블록의 식과 켜짐 상태를 읽을 수 있고 처음에 답에 초점이 있다", () => {
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    expect(within(board()).getAllByRole("listitem")).toHaveLength(24);
    expect(within(board()).queryByRole("button")).toBeNull();
    expect(within(board()).getAllByRole("listitem")[0]).toHaveTextContent(
      /안 켜짐, 위에서 6줄/,
    );
    expect(input()).toHaveFocus();
    expect(input()).toHaveAttribute("inputmode", "numeric");
  });

  it("Enter로 전각 답을 넣으면 해당 블록이 켜지고 입력 자리를 비운다", async () => {
    fixture(BLOCKS.map((block) => [block]));
    const user = userEvent.setup();
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    await user.type(input(), "２{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("1+1 블록이 켜졌어요");
    expect(tileOf("1+1")).toHaveTextContent("빨강, 켜짐, 1+1 답 2");
    expect(within(tileOf("1+1")!).getByText("2")).toBeInTheDocument();
    expect(screen.getByText("9−2").closest("li")).toHaveTextContent(
      "빨강, 안 켜짐",
    );
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();
  });

  it("터지지 않아도 콤보 2부터 보너스 문구를 잠깐 보인다", () => {
    vi.useFakeTimers();
    fixture(BLOCKS.map((block) => [block]));
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    fireEvent.change(input(), { target: { value: "2" } });
    fireEvent.submit(input().closest("form")!);
    expect(bonus("combo")).toBeNull();
    fireEvent.change(input(), { target: { value: "7" } });
    fireEvent.submit(input().closest("form")!);
    expect(bonus("combo")).toHaveTextContent("콤보 2 +10");
    expect(bonus("combo")).toHaveAttribute("data-level", "2");
    expect(bonus("combo")).toHaveAttribute("data-tier", "1");
    expect(bonus("many")).toBeNull();
    act(() => vi.advanceTimersByTime(700));
    expect(bonus("combo")).toBeNull();
  });

  it("마지막 답에 묶음이 터지고 계기는 올라가며 판과 입력 요소를 유지한다", async () => {
    window.localStorage.setItem(LEARNING_MOTION_KEY, "reduce");
    fixture(BLOCKS.map((block, i) => [{ ...block, lit: i < 2 }]));
    const user = userEvent.setup();
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    const mountedBoard = board();
    const mountedInput = input();
    await user.type(mountedInput, "12");
    await user.click(submit());
    expect(screen.getByRole("status")).toHaveTextContent("블록 3개가 터졌어요");
    expect(within(board()).queryAllByRole("listitem")).toHaveLength(0);
    expect(screen.getByText("점수").nextElementSibling).toHaveTextContent("30");
    expect(screen.queryByText("연쇄 2")).toBeNull();
    expect(board()).toBe(mountedBoard);
    expect(input()).toBe(mountedInput);
    expect(mountedInput).toHaveFocus();
  });

  it("터져서 판이 모자라면 새 줄이 바로 내려왔다고 알린다", async () => {
    window.localStorage.setItem(LEARNING_MOTION_KEY, "reduce");
    fixture(
      BLOCKS.map((block, i) => [{ ...block, lit: i < 2 }]),
      { refillBelow: CRUSH_REFILL_BELOW },
    );
    const user = userEvent.setup();
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    await user.type(input(), "12{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(
      "블록 3개가 터졌어요 +30 · 새 줄이 내려왔어요",
    );
    // 0개 → 한 줄(6) → 아직 문턱(12) 아래라 한 줄 더.
    expect(within(board()).getAllByRole("listitem")).toHaveLength(12);
    expect(
      within(board())
        .getAllByRole("listitem")
        .every((item) => /안 켜짐/.test(item.textContent ?? "")),
    ).toBe(true);
  });

  it.each([false, true])(
    "연쇄를 순서대로 보여 주고 움직임 줄이기(%s)에서는 바로 적용한다",
    (reduce) => {
      vi.useFakeTimers();
      if (reduce) window.localStorage.setItem(LEARNING_MOTION_KEY, "reduce");
      const blue = (id: number): CrushBlock => ({
        ...BLOCKS[0]!,
        color: "blue",
        id,
        lit: true,
      });
      fixture([
        [{ ...BLOCKS[0]!, lit: true }, blue(4)],
        [BLOCKS[1]!, { ...BLOCKS[2]!, lit: true }, blue(5)],
        [blue(6)],
      ]);
      render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
      fireEvent.change(input(), { target: { value: "7" } });
      fireEvent.submit(input().closest("form")!);
      const score = screen.getByText("점수").nextElementSibling;
      if (!reduce) {
        expect(score).toHaveTextContent("30");
        expect(within(board()).getAllByRole("listitem")).toHaveLength(6);
        expect(bonus("chain")).toBeNull();
        expect(input()).toHaveAttribute("readonly");
        expect(input()).toHaveFocus();
        act(() => vi.advanceTimersByTime(420));
        expect(bonus("chain")).toBeVisible();
        expect(bonus("chain")).toHaveTextContent("연쇄 2 +30");
        expect(bonus("chain")).toHaveAttribute("data-level", "2");
        expect(bonus("chain")).toHaveAttribute("data-tier", "1");
        expect(within(board()).getAllByRole("listitem")).toHaveLength(3);
        expect(score).toHaveTextContent("90");
        act(() => vi.advanceTimersByTime(420));
      } else {
        expect(bonus("chain")).toHaveTextContent("연쇄 2 +30");
        act(() => vi.advanceTimersByTime(510));
      }
      expect(bonus("chain")).toBeNull();
      expect(within(board()).queryAllByRole("listitem")).toHaveLength(0);
      expect(input()).not.toHaveAttribute("readonly");
      expect(score).toHaveTextContent("90");
    },
  );

  it("넷을 한 번에 깨는 두 번째 단계에서 해당 정답의 세 덤을 같이 보인다", () => {
    vi.useFakeTimers();
    const tile = (
      id: number,
      color: CrushBlock["color"],
      lit = true,
    ): CrushBlock => ({
      id,
      color,
      lit,
      litAtMs: lit ? 0 : undefined,
      item: { text: `${id}+${id}`, answer: id * 2, kind: "test" },
    });
    fixture(
      [
        [tile(1, "red"), tile(2, "blue"), tile(3, "blue")],
        [
          tile(4, "red", false),
          tile(5, "red"),
          tile(6, "red"),
          tile(7, "blue"),
          tile(8, "blue"),
        ],
      ],
      { combo: 2 },
    );
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    fireEvent.change(input(), { target: { value: "8" } });
    fireEvent.submit(input().closest("form")!);
    expect(bonus("many")).toHaveTextContent("한번에 4개 +20");
    expect(bonus("many")).toHaveAttribute("data-level", "4");
    expect(bonus("many")).toHaveAttribute("data-tier", "1");
    expect(bonus("chain")).toBeNull();
    expect(bonus("combo")).toBeNull();
    act(() => vi.advanceTimersByTime(420));
    expect(bonus("many")).toHaveTextContent("한번에 4개 +20");
    expect(bonus("chain")).toHaveTextContent("연쇄 2 +80");
    expect(bonus("combo")).toHaveTextContent("콤보 3 +20");
  });

  // 원장님 2026-12-14 «색상 섞인 블록도 있어서 두세가지 색상을 같이 커버하는 블록도».
  it("섞인 블록은 색마다 조각을 그리고 «빨강 · 파랑 섞임»으로 읽힌다 · 두 묶음이 함께 터져도 블록은 한 번씩 센다", () => {
    vi.useFakeTimers();
    const one = (
      id: number,
      color: CrushBlock["color"],
      lit: boolean,
      also?: CrushBlock["also"],
    ): CrushBlock => ({
      id,
      color,
      ...(also ? { also } : {}),
      lit,
      ...(lit ? { litAtMs: 0 } : {}),
      item: { text: `${id}+${id}`, answer: id * 2, kind: "test" },
    });
    fixture([
      [one(1, "red", true)],
      [one(2, "red", true)],
      [one(3, "red", false, ["blue"])],
      [one(4, "blue", true)],
      [one(5, "blue", true)],
      [one(6, "purple", false, ["green", "teal"])],
    ]);
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    const tile = (text: string) => tileOf(text)!;
    expect(tile("3+3")).toHaveAttribute("data-mix", "2");
    expect(tile("3+3")).toHaveTextContent("빨강 · 파랑 섞임, 안 켜짐");
    expect(
      [...tile("3+3").querySelectorAll("[data-color]")].map((slice) =>
        slice.getAttribute("data-color"),
      ),
    ).toEqual(["red", "blue"]);
    expect(tile("6+6")).toHaveAttribute("data-mix", "3");
    expect(tile("6+6")).toHaveTextContent("보라 · 초록 · 청록 섞임");
    expect(tile("1+1")).not.toHaveAttribute("data-mix");
    expect(tile("1+1").querySelectorAll("[data-color]")).toHaveLength(0);

    fireEvent.change(input(), { target: { value: "6" } });
    fireEvent.submit(input().closest("form")!);
    expect(screen.getByRole("status")).toHaveTextContent(
      "블록 5개가 터졌어요 +120 · 한번에 +60",
    );
    expect(bonus("many")).toHaveTextContent("한번에 5개 +60");
    expect(bonus("many")).toHaveAttribute("data-level", "5");
    expect(bonus("many")).toHaveAttribute("data-tier", "2");
    // 섞인 블록에는 함께 터지는 묶음 색(빨강 — 먼저 찾은 묶음)이 차오르고, 한 색 블록에는 없다.
    expect(
      [...tile("3+3").querySelectorAll("[data-color]")].map((slice) =>
        slice.getAttribute("data-color"),
      ),
    ).toEqual(["red", "blue", "red"]);
    expect(tile("1+1").querySelectorAll("[data-color]")).toHaveLength(0);
    expect(
      within(board())
        .getAllByRole("listitem")
        .filter((item) => item.hasAttribute("data-bursting")),
    ).toHaveLength(5);
    expect(screen.getByText("점수").nextElementSibling).toHaveTextContent(
      "120",
    );
    // 섞인 블록이 든 단계는 차오름(260ms)만큼 길다 — 그동안 블록은 판에 남아 함께 터질 때를 기다린다.
    expect(board()).toHaveAttribute("data-filling", "true");
    act(() => vi.advanceTimersByTime(420));
    expect(
      within(board())
        .getAllByRole("listitem")
        .filter((item) => item.hasAttribute("data-bursting")),
    ).toHaveLength(5);
    act(() => vi.advanceTimersByTime(260));
    expect(within(board()).getAllByRole("listitem")).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(
      "블록 5개가 터졌어요 +120 · 한번에 +60",
    );
  });

  it("헛입력은 블록 하나를 떨어뜨리고 틀을 흔든다 · 연달아 틀려도 다시 흔든다", async () => {
    fixture(BLOCKS.map((block) => [block]));
    const user = userEvent.setup();
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    const cabinet = screen.getByRole("region", { name: "계산 블록 깨기" });
    expect(cabinet).not.toHaveAttribute("data-shake");
    await user.type(input(), "999{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent(
      "맞는 블록이 없어요 · 블록 하나가 내려왔어요",
    );
    expect(within(board()).getAllByRole("listitem")).toHaveLength(4);
    const first = cabinet.getAttribute("data-shake");
    expect(first).toBeTruthy();
    expect(screen.getByRole("timer")).toHaveTextContent("3:00");
    expect(input()).toHaveValue("");
    expect(input()).toHaveFocus();

    await user.type(input(), "998{Enter}");
    expect(within(board()).getAllByRole("listitem")).toHaveLength(5);
    expect(cabinet.getAttribute("data-shake")).toBeTruthy();
    expect(cabinet.getAttribute("data-shake")).not.toBe(first);

    await user.type(input(), "2{Enter}");
    expect(cabinet).not.toHaveAttribute("data-shake");
  });

  it("움직임 줄이기에서는 흔들지 않고 블록만 떨어뜨린다", async () => {
    window.localStorage.setItem(LEARNING_MOTION_KEY, "reduce");
    fixture(BLOCKS.map((block) => [block]));
    const user = userEvent.setup();
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    await user.type(input(), "999{Enter}");
    expect(within(board()).getAllByRole("listitem")).toHaveLength(4);
    expect(
      screen.getByRole("region", { name: "계산 블록 깨기" }),
    ).not.toHaveAttribute("data-shake");
  });

  it("켜진 블록은 사라지기 6초 전부터 흐려지다가 20초가 지나면 사라진다", () => {
    vi.useFakeTimers({
      toFake: ["setInterval", "clearInterval", "performance"],
    });
    fixture(
      BLOCKS.map((block) => [block]),
      { nextDropAtMs: CRUSH_DURATION_MS },
    );
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    fireEvent.change(input(), { target: { value: "2" } });
    fireEvent.submit(input().closest("form")!);
    const tile = () => tileOf("1+1");
    expect(tile()).toHaveTextContent("빨강, 켜짐");
    expect(tile()).not.toHaveAttribute("data-fading");
    act(() => vi.advanceTimersByTime(CRUSH_LIT_MS - 7_000));
    expect(tile()).not.toHaveAttribute("data-fading");
    act(() => vi.advanceTimersByTime(4_000));
    expect(tile()).toHaveAttribute("data-fading", "true");
    expect(Number(tile()!.style.getPropertyValue("--fade"))).toBeGreaterThan(0);
    act(() => vi.advanceTimersByTime(3_000 + 100));
    expect(tile()).toBeUndefined();
    expect(within(board()).getAllByRole("listitem")).toHaveLength(2);
  });

  it("사라진 자리로 내려온 켜진 블록이 3개로 이어지면 터졌다고 알린다", () => {
    vi.useFakeTimers({
      toFake: ["setInterval", "clearInterval", "performance"],
    });
    window.localStorage.setItem(LEARNING_MOTION_KEY, "reduce");
    const red = (id: number): CrushBlock => ({
      ...BLOCKS[0]!,
      id,
      lit: true,
      litAtMs: 5_000,
    });
    fixture(
      [
        [{ ...BLOCKS[1]!, color: "yellow", lit: true, litAtMs: 0 }, red(4)],
        [red(5), { ...BLOCKS[2]!, color: "green" }],
        [red(6)],
      ],
      { nextDropAtMs: CRUSH_DURATION_MS },
    );
    render(<CrushGame grade="초3" seed={1} onDone={vi.fn()} />);
    act(() => vi.advanceTimersByTime(CRUSH_LIT_MS + 100));
    expect(screen.getByRole("status")).toHaveTextContent("블록 3개가 터졌어요");
    expect(screen.getByText("점수").nextElementSibling).toHaveTextContent("30");
    expect(within(board()).getAllByRole("listitem")).toHaveLength(1);
  });

  it("음수가 있는 학년은 마이너스를 입력할 수 있다", async () => {
    fixture([
      [
        {
          id: 1,
          color: "blue",
          lit: false,
          item: { text: "1−3", answer: -2, kind: "test" },
        },
      ],
    ]);
    const user = userEvent.setup();
    render(<CrushGame grade="중1" seed={1} onDone={vi.fn()} />);
    expect(input()).toHaveAttribute("inputmode", "text");
    await user.type(input(), "-2{Enter}");
    expect(screen.getByRole("listitem")).toHaveTextContent("파랑, 켜짐");
  });

  it("자판이 시각 뷰포트만 줄일 때도 같은 판과 입력 칸으로 높이를 다시 잡는다", () => {
    const viewport = Object.assign(new EventTarget(), {
      height: window.innerHeight,
    });
    vi.stubGlobal("visualViewport", viewport);
    render(<CrushGame grade="초4" seed={1} onDone={vi.fn()} />);
    const cabinet = screen.getByRole("region", { name: "계산 블록 깨기" });
    const mountedBoard = board();
    const mountedInput = input();

    viewport.height = 500;
    viewport.dispatchEvent(new Event("resize"));
    expect(cabinet.style.getPropertyValue("--crush-viewport-height")).toBe(
      "500px",
    );
    expect(board()).toBe(mountedBoard);
    expect(input()).toBe(mountedInput);
    expect(mountedInput).toHaveFocus();

    viewport.height = window.innerHeight;
    viewport.dispatchEvent(new Event("resize"));
    expect(cabinet.style.getPropertyValue("--crush-viewport-height")).toBe("");
  });

  it("움직임 줄이기로도 낙하 시각과 놓인 블록은 같다", () => {
    vi.useFakeTimers({
      toFake: ["setInterval", "clearInterval", "performance"],
    });
    window.localStorage.setItem(LEARNING_MOTION_KEY, "reduce");
    fixture([]);
    render(<CrushGame grade="초5" seed={1} onDone={vi.fn()} />);
    expect(
      screen.getByRole("region", { name: "계산 블록 깨기" }),
    ).toHaveAttribute("data-reduced-motion", "true");
    act(() => vi.advanceTimersByTime(CRUSH_DROP_MS[0] - 100));
    expect(within(board()).queryByRole("listitem")).toBeNull();
    act(() => vi.advanceTimersByTime(100));
    expect(within(board()).getByRole("listitem")).toHaveTextContent(
      "위에서 9줄",
    );
  });

  it("3분이 지나면 입력을 닫고 최종 집계를 한 번 건넨다", () => {
    vi.useFakeTimers({
      toFake: [
        "setInterval",
        "clearInterval",
        "setTimeout",
        "clearTimeout",
        "performance",
      ],
    });
    fixture(
      BLOCKS.map((block) => [block]),
      { nextDropAtMs: CRUSH_DURATION_MS },
    );
    const onDone = vi.fn();
    render(
      <StrictMode>
        <CrushGame grade="초3" seed={1} onDone={onDone} />
      </StrictMode>,
    );
    fireEvent.change(input(), { target: { value: "999" } });
    fireEvent.click(submit());
    act(() => vi.advanceTimersByTime(CRUSH_DURATION_MS));
    expect(screen.getByRole("status")).toHaveTextContent("시간이 다 됐어요");
    expect(input()).toBeDisabled();
    expect(submit()).toBeDisabled();
    expect(onDone).not.toHaveBeenCalled();
    act(() => vi.advanceTimersByTime(650));
    expect(onDone).toHaveBeenCalledExactlyOnceWith({
      reason: "time",
      clearedBlocks: 0,
      clearedGroups: 0,
      largestGroup: 0,
      score: 0,
      maxChain: 0,
      level: 1,
      misses: 1,
    });
    act(() => vi.advanceTimersByTime(1000));
    expect(onDone).toHaveBeenCalledTimes(1);
  });

  it("열을 넘기면 시간 종료와 다른 까닭을 알린다", () => {
    vi.useFakeTimers({
      toFake: [
        "setInterval",
        "clearInterval",
        "setTimeout",
        "clearTimeout",
        "performance",
      ],
    });
    fixture(
      Array.from({ length: CRUSH_COLUMNS }, (_, column) =>
        Array.from({ length: CRUSH_ROWS }, (_, row) => ({
          ...BLOCKS[0]!,
          id: column * CRUSH_ROWS + row + 1,
        })),
      ),
    );
    const onDone = vi.fn();
    render(<CrushGame grade="초3" seed={1} onDone={onDone} />);
    act(() => vi.advanceTimersByTime(CRUSH_DROP_MS[0]));
    expect(screen.getByRole("status")).toHaveTextContent(
      "블록이 위까지 찼어요",
    );
    act(() => vi.advanceTimersByTime(650));
    expect(onDone).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ reason: "overflow" }),
    );
  });
});
