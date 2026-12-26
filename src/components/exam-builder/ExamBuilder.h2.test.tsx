import "@testing-library/jest-dom/vitest";
import { reasoningScopeHref } from "@/lib/examStudy/reasoningScope";
import { useState, type ComponentProps } from "react";
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import {
  afterAll,
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { DIFFICULTY_LADDER } from "@/contracts/difficulty";
import { box, dropMark, pointer } from "@/__tests__/helpers/reorderPointer";
import {
  QUESTION_FORMAT_LABELS,
  type QuestionFormat,
  type QuestionRepresentation,
} from "@/contracts/questionFormats.contract";
import ExamBuilder from "./ExamBuilder";
import QuickConditions from "./QuickConditions";
import ScopeSequencePicker from "./ScopeSequencePicker";
import {
  emptyFormats,
  emptyLadder,
  type AppliedConditions,
} from "./conditionsPlan";
import type {
  ExamBuilderProps,
  ExamBuilderSource,
  ExamBuilderStep,
  ExamScope,
} from "./types";

/** Real client components, in-memory ports only; never reach the bank or DB. */
const blockedFetch = vi.fn<typeof fetch>(() => {
  throw new Error("H2 회귀 시험에서 외부 fetch를 호출할 수 없습니다.");
});
const scrollDescriptor = Object.getOwnPropertyDescriptor(
  HTMLElement.prototype,
  "scrollIntoView",
);
beforeAll(() => {
  Object.defineProperty(HTMLElement.prototype, "scrollIntoView", {
    configurable: true,
    value: vi.fn(),
  });
});
beforeEach(() => {
  // jsdom 에는 창을 여닫는 기능이 없다
  HTMLDialogElement.prototype.showModal = function () {
    this.setAttribute("open", "");
  };
  HTMLDialogElement.prototype.close = function () {
    this.removeAttribute("open");
  };
  blockedFetch.mockClear();
  vi.stubGlobal("fetch", blockedFetch);
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
});
afterEach(() => {
  try {
    cleanup();
    expect(blockedFetch).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
afterAll(() => {
  if (scrollDescriptor)
    Object.defineProperty(
      HTMLElement.prototype,
      "scrollIntoView",
      scrollDescriptor,
    );
  else Reflect.deleteProperty(HTMLElement.prototype, "scrollIntoView");
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => {
    resolve = done;
  });
  return { promise, resolve };
}

const number = (index: number) => String(index).padStart(2, "0");
const chapterA = "1-1 덧셈과 뺄셈";
const chapterB = "1-2 곱셈";
const chapterC = "2-1 분수";
const catalog: ExamScope[] = [
  ...Array.from({ length: 25 }, (_, index) => ({
    id: `a-${number(index + 1)}`,
    label: `A 차시 ${number(index + 1)}`,
    group: "초3",
    detail: chapterA,
    count: 30,
    countUnit: "갈래",
  })),
  ...Array.from({ length: 25 }, (_, index) => ({
    id: `b-${number(index + 1)}`,
    label: `B 차시 ${number(index + 1)}`,
    group: "초3",
    detail: chapterB,
    count: 30,
    countUnit: "갈래",
  })),
  ...Array.from({ length: 25 }, (_, index) => ({
    id: `c-${number(index + 1)}`,
    label: `C 차시 ${number(index + 1)}`,
    group: "초4",
    detail: chapterC,
    count: 30,
    countUnit: "갈래",
  })),
];

type Item = {
  id: string;
  questionId: string;
  scopeId: string;
  text: string;
  format: QuestionFormat;
  questionFormats: QuestionRepresentation[];
};
function question(
  index: number,
  scopeId = "a-01",
  format: QuestionFormat = "short_answer",
): Item {
  const id = `00000000-0000-4000-8000-${String(index).padStart(12, "0")}`;
  return {
    id,
    questionId: `row:${id}`,
    scopeId,
    text: `문항 ${number(index)}`,
    format,
    questionFormats: [
      {
        problemId: id,
        format,
        revision: "v1",
        state: "available",
        reasonCode: null,
      },
    ],
  };
}
function source(
  overrides: Partial<ExamBuilderSource<Item>> = {},
): ExamBuilderSource<Item> {
  return {
    requireScopeCounts: true,
    initialScopes: catalog,
    conditions: { ladder: DIFFICULTY_LADDER, recentDays: 14 },
    // Non-empty actual representation metadata exercises the math quota gate.
    questionFormats: {
      options: (item) => item.questionFormats,
      load: vi.fn(async (item) => item),
    },
    loadScopes: vi.fn(async () => catalog),
    list: vi.fn(async () => ({ items: [], total: 0 })),
    compose: vi.fn(async () => []),
    info: (item) => ({
      id: item.id,
      questionId: item.questionId,
      scopeId: item.scopeId,
      scopeLabel:
        catalog.find((scope) => scope.id === item.scopeId)?.label ??
        "저장 차시",
      difficulty: "기본",
      format: QUESTION_FORMAT_LABELS[item.format],
    }),
    prepareOutput: vi.fn(async (items) => items),
    ...overrides,
  };
}
function Harness({
  adapter,
  initial = [],
  initialStep,
  canOutput = true,
  maxQuestions = 100,
  onIntentIssueChange,
}: {
  adapter: ExamBuilderSource<Item>;
  initial?: Item[];
  initialStep?: ExamBuilderStep;
  canOutput?: boolean;
  maxQuestions?: number;
  onIntentIssueChange?: ExamBuilderProps<Item>["onIntentIssueChange"];
}) {
  const [items, setItems] = useState(initial);
  const [title, setTitle] = useState("H2 회귀 시험");
  return (
    <>
      <output aria-label="선택 문항 순서">
        {items.map((item) => item.text).join(",")}
      </output>
      <ExamBuilder
        source={adapter}
        questions={items}
        onQuestionsChange={setItems}
        title={title}
        onTitleChange={setTitle}
        initialStep={initialStep}
        canOutput={canOutput}
        onIntentIssueChange={onIntentIssueChange}
        difficulties={DIFFICULTY_LADDER}
        maxQuestions={maxQuestions}
        renderQuestion={(item) => <p>{item.text}</p>}
        renderOutput={() => (
          <section aria-label="출력 연결">출력 준비 완료</section>
        )}
      />
    </>
  );
}
const scopePicker = () =>
  within(screen.getByRole("region", { name: "범위 고르기" }));
const allocations = () =>
  within(screen.getByRole("region", { name: "출제 구성표" }));
const conditionCard = () =>
  within(screen.getByRole("region", { name: "구성 조건" }));
const changeNumber = (element: HTMLElement, value: string) =>
  fireEvent.change(element, { target: { value } });
const showReview = () =>
  fireEvent.click(screen.getByRole("button", { name: "2 문항 검토" }));

/**
 * Placement and the accessible explanation are product contracts, not CSS names.
 * 원장님 2026-12-26 — 이전 · 다음 단추는 스크롤되는 왼쪽 칸의 «밖»(바로 아래)에 고정하고, 까닭 상자는 넘어갈 수 없을 때만 보인다.
 */
function outputAdvice(): {
  explanation: null;
  next: HTMLElement;
  advice: HTMLElement;
};
function outputAdvice(reason: RegExp): {
  explanation: HTMLElement;
  next: HTMLElement;
  advice: HTMLElement;
};
function outputAdvice(reason?: RegExp) {
  const rail = screen.getByRole("complementary");
  const order = screen.getByRole("region", { name: "문항 순서표" });
  const advice = screen.getByRole("region", { name: "다음 단계 안내" });
  expect(order.parentElement).toBe(rail);
  expect(rail.lastElementChild).toBe(order);
  expect(rail.nextElementSibling).toBe(advice);
  expect(rail).not.toContainElement(advice);
  const explanations = [
    ...within(advice).queryAllByRole("status"),
    ...within(advice).queryAllByRole("alert"),
  ];
  const next = within(advice).getByRole("button", {
    name: "다음: 양식 구성·출력",
  });
  // 두 단추가 한 줄(같은 묶음)에 — 왼쪽 이전 · 오른쪽 다음
  expect(
    [...next.parentElement!.children].map((button) => button.textContent),
  ).toEqual(["이전: 범위 설정", "다음: 양식 구성·출력"]);
  if (!reason) {
    expect(explanations).toHaveLength(0);
    expect(advice).not.toHaveTextContent("이동할 수 있습니다");
    expect(next).not.toHaveAttribute("aria-describedby");
    return { explanation: null, next, advice };
  }
  expect(explanations).toHaveLength(1);
  const [explanation] = explanations;
  expect(explanation.nextElementSibling).toBe(next.parentElement);
  expect(
    screen.getAllByRole("button", { name: "다음: 양식 구성·출력" }),
  ).toHaveLength(1);
  expect(
    screen.getAllByRole("button", { name: "이전: 범위 설정" }),
  ).toHaveLength(1);
  const describedBy = next.getAttribute("aria-describedby")?.split(/\s+/) ?? [];
  expect(explanation.id).not.toBe("");
  expect(describedBy).toContain(explanation.id);
  expect(document.getElementById(explanation.id)).toBe(explanation);
  expect(explanation).toHaveTextContent(reason);
  expect(next).toHaveAccessibleDescription(reason);
  expect(next).toBeDisabled();
  expect(
    screen.getByRole("button", { name: "3 양식 구성·출력" }),
  ).toBeDisabled();
  return { explanation, next, advice };
}

describe("H2 범위 설정 두 카드", () => {
  it("범위를 고르기 전에는 예상과 부족을 표시하지 않고 요청만 표시한다", () => {
    render(<Harness adapter={source()} />);
    const summary = conditionCard().getByLabelText("문항 수 요약");
    expect(summary).toHaveTextContent(/요청\s*0\s*예상\s*–\s*부족\s*–/);
    fireEvent.click(conditionCard().getByRole("button", { name: "50" }));
    expect(summary).toHaveTextContent(/요청\s*50\s*예상\s*–\s*부족\s*–/);
    expect(within(summary).getByText("부족").parentElement).toHaveAttribute(
      "data-short",
      "false",
    );
  });

  it("조건 카드 바닥에 범위별 배정 안내와 최대 수 안내를 표시한다", () => {
    render(<Harness adapter={source()} maxQuestions={8} />);
    const conditions = conditionCard();
    const footer = within(
      conditions
        .getByRole("button", { name: "문항 검토로" })
        .closest("footer")!,
    );
    expect(
      footer.getByText("모자란 범위는 다른 범위에서 채우지 않습니다."),
    ).toBeVisible();
    expect(
      footer.getByText("고정이 아닌 행은 총 문항에 맞춰 다시 나눕니다."),
    ).toBeVisible();

    fireEvent.click(scopePicker().getByRole("button", { name: "초3" }));
    fireEvent.click(scopePicker().getByRole("button", { name: chapterA }));
    fireEvent.click(scopePicker().getByRole("checkbox", { name: /A 차시 01/ }));
    fireEvent.click(scopePicker().getByRole("checkbox", { name: /A 차시 02/ }));
    changeNumber(
      allocations().getByRole("spinbutton", { name: "A 차시 02 구성 수" }),
      "8",
    );
    expect(footer.getByText("최대 8문항으로 맞춰 주세요.")).toBeVisible();
    expect(
      footer.queryByText("고정이 아닌 행은 총 문항에 맞춰 다시 나눕니다."),
    ).toBeNull();
  });

  it.each([
    {
      initial: [question(1)],
      adapter: source(),
      note: "다시 구성하면 범위에 남은 문항은 그대로 두고 모자란 자리만 채웁니다.",
    },
    {
      initial: [],
      adapter: source({ conditions: undefined }),
      note: "최대 100문항",
    },
  ])(
    "조건 카드 바닥에 상황별로 $note 문구를 표시한다",
    ({ initial, adapter, note }) => {
      render(<Harness adapter={adapter} initial={initial} />);
      const caption = conditionCard().getByText(note, { selector: "small" });
      expect(caption.closest("footer")).toContainElement(
        conditionCard().getByLabelText("문항 수 요약"),
      );
    },
  );

  it("범위와 조건 카드 아래에 배정표를 두고, 요약과 검토는 조건 카드 바닥에 둔다", () => {
    render(<Harness adapter={source()} />);
    const tree = screen.getByRole("region", { name: "범위 고르기" });
    const conditions = screen.getByRole("region", { name: "구성 조건" });
    const allocation = screen.getByRole("region", { name: "출제 구성표" });
    expect(
      within(tree).getByRole("heading", { name: "범위 트리" }),
    ).toBeVisible();
    expect(tree.parentElement).toBe(conditions.parentElement);
    expect(tree.parentElement?.nextElementSibling).toBe(allocation);
    expect(
      within(allocation).getByRole("heading", { name: "차시별 배정표" }),
    ).toBeVisible();
    const review = within(conditions).getByRole("button", {
      name: "문항 검토로",
    });
    const footer = review.closest("footer");
    expect(footer).toContainElement(
      within(conditions).getByLabelText("문항 수 요약"),
    );
    expect(review).toBeDisabled();

    fireEvent.click(within(tree).getByRole("button", { name: "초3" }));
    fireEvent.click(within(tree).getByRole("button", { name: chapterA }));
    expect(
      within(tree)
        .getByRole("searchbox", { name: "차시 검색" })
        .closest("header"),
    ).not.toBeNull();
    const body = tree.querySelector<HTMLElement>("[data-scope-scroll]")!;
    body.scrollTop = 200;
    fireEvent.change(
      within(tree).getByRole("searchbox", { name: "차시 검색" }),
      { target: { value: "01" } },
    );
    expect(body.scrollTop).toBe(0);
    fireEvent.click(within(tree).getByRole("checkbox", { name: /A 차시 01/ }));
    fireEvent.click(within(conditions).getByRole("button", { name: "50" }));
    expect(footer).toHaveTextContent(/요청\s*50\s*예상\s*30\s*부족\s*20/);
    expect(review).toBeEnabled();
  });

  it("경계에 초점을 두고 폭을 조절하면 한계를 지키고 다시 열어도 기억한다", () => {
    const adapter = source();
    localStorage.clear();
    try {
      const first = render(<Harness adapter={adapter} />);
      const divider = screen.getByRole("separator", { name: /폭/ });
      divider.focus();
      expect(divider).toHaveFocus();
      expect(divider).toHaveAttribute("aria-orientation", "vertical");
      expect(divider).toHaveAttribute("aria-valuenow", "52");
      fireEvent.keyDown(divider, { key: "ArrowRight" });
      expect(divider).toHaveAttribute("aria-valuenow", "56");
      fireEvent.keyDown(divider, { key: "End" });
      fireEvent.keyDown(divider, { key: "ArrowRight" });
      expect(divider.getAttribute("aria-valuenow")).toBe(
        divider.getAttribute("aria-valuemax"),
      );
      fireEvent.keyDown(divider, { key: "Home" });
      fireEvent.keyDown(divider, { key: "ArrowLeft" });
      expect(divider.getAttribute("aria-valuenow")).toBe(
        divider.getAttribute("aria-valuemin"),
      );
      fireEvent.keyDown(divider, { key: "ArrowRight" });
      const savedWidth = divider.getAttribute("aria-valuenow");
      expect(Object.values(localStorage)).toContain(savedWidth);
      first.unmount();
      render(<Harness adapter={adapter} />);
      expect(screen.getByRole("separator", { name: /폭/ })).toHaveAttribute(
        "aria-valuenow",
        savedWidth,
      );
    } finally {
      localStorage.clear();
    }
  });

  it("하나의 형식 · 차례 접힘에서 지정한 0과 객관식 우선 차례를 요약한다", () => {
    render(<QuickHarness />);
    const summary = screen.getByText("형식 · 차례", { selector: "summary" });
    const disclosure = summary.closest("details");
    expect(disclosure).not.toHaveAttribute("open");
    fireEvent.click(summary);
    changeNumber(screen.getByRole("spinbutton", { name: "서술형" }), "0");
    const order = screen.getByRole("checkbox", { name: "객관식을 앞에" });
    fireEvent.click(order);
    expect(summary).toHaveTextContent("서술형 0");
    expect(summary).not.toHaveTextContent("객관식 먼저");
    fireEvent.click(order);
    fireEvent.click(summary);
    expect(disclosure).not.toHaveAttribute("open");
    expect(summary).toHaveTextContent("서술형 0 · 객관식 먼저");
    expect(summary).not.toHaveTextContent("단답형");
    expect(screen.queryByText("추가 선택", { selector: "summary" })).toBeNull();
  });
});

describe("H2 S2 범위 탐색과 복원", () => {
  it("처음에는 학년만 만들며 숨긴 단원·차시 DOM이나 검색도 만들지 않는다", () => {
    render(
      <ScopeSequencePicker
        scopes={catalog}
        selected={[]}
        onChange={vi.fn()}
        onRetry={vi.fn()}
      />,
    );
    const picker = scopePicker();
    expect(
      picker.getByRole("region", { name: "학년·과정 목록" }),
    ).toBeInTheDocument();
    expect(picker.queryByText(chapterA)).not.toBeInTheDocument();
    expect(picker.queryByText("A 차시 01")).not.toBeInTheDocument();
    expect(
      picker.queryByRole("region", { name: "단원 목록", hidden: true }),
    ).toBeNull();
    expect(
      picker.queryByRole("region", { name: "차시 목록", hidden: true }),
    ).toBeNull();
    expect(picker.queryAllByRole("checkbox", { hidden: true })).toHaveLength(0);
    expect(picker.queryByLabelText("차시 검색")).toBeNull();
  });

  it("상위 선택은 하위 검색·쪽만 초기화하고 다른 학년까지 담은 수·고정·순서를 유지한다", async () => {
    const adapter = source();
    render(<Harness adapter={adapter} />);
    fireEvent.click(await scopePicker().findByRole("button", { name: "초3" }));
    expect(scopePicker().getByRole("heading", { name: "단원" })).toHaveFocus();
    expect(scopePicker().queryByLabelText("차시 검색")).toBeNull();
    expect(scopePicker().queryByRole("button", { name: "초4" })).toBeNull();
    fireEvent.click(scopePicker().getByRole("button", { name: chapterA }));
    expect(scopePicker().getByRole("heading", { name: "차시" })).toHaveFocus();
    fireEvent.click(
      scopePicker().getByRole("checkbox", { name: /^A 차시 01 / }),
    );
    changeNumber(
      allocations().getByRole("spinbutton", { name: "A 차시 01 구성 수" }),
      "7",
    );

    changeNumber(
      scopePicker().getByRole("searchbox", { name: "차시 검색" }),
      "차시",
    );
    fireEvent.click(scopePicker().getByRole("button", { name: "다음 차시" }));
    expect(
      scopePicker().getByRole("checkbox", { name: /^A 차시 21 / }),
    ).toBeInTheDocument();
    fireEvent.click(scopePicker().getByRole("button", { name: "단원 변경" }));
    expect(scopePicker().getByRole("heading", { name: "단원" })).toHaveFocus();
    expect(scopePicker().queryByLabelText("차시 검색")).toBeNull();
    fireEvent.click(scopePicker().getByRole("button", { name: chapterB }));
    expect(
      scopePicker().getByRole("searchbox", { name: "차시 검색" }),
    ).toHaveValue("");
    expect(
      scopePicker().queryByRole("checkbox", { name: /^B 차시 21 / }),
    ).toBeNull();
    fireEvent.click(
      scopePicker().getByRole("checkbox", { name: /^B 차시 01 / }),
    );
    changeNumber(
      allocations().getByRole("spinbutton", { name: "B 차시 01 구성 수" }),
      "4",
    );

    changeNumber(
      scopePicker().getByRole("searchbox", { name: "차시 검색" }),
      "차시",
    );
    fireEvent.click(scopePicker().getByRole("button", { name: "다음 차시" }));
    expect(
      scopePicker().getByRole("checkbox", { name: /^B 차시 21 / }),
    ).toBeInTheDocument();
    fireEvent.click(
      scopePicker().getByRole("button", { name: "학년·과정 변경" }),
    );
    expect(
      scopePicker().getByRole("heading", { name: "학년·과정" }),
    ).toHaveFocus();
    fireEvent.click(scopePicker().getByRole("button", { name: "초4" }));
    expect(scopePicker().queryByLabelText("차시 검색")).toBeNull();
    fireEvent.click(scopePicker().getByRole("button", { name: chapterC }));
    expect(
      scopePicker().getByRole("searchbox", { name: "차시 검색" }),
    ).toHaveValue("");
    expect(
      scopePicker().queryByRole("checkbox", { name: /^C 차시 21 / }),
    ).toBeNull();
    fireEvent.click(
      scopePicker().getByRole("checkbox", { name: /^C 차시 01 / }),
    );

    expect(
      allocations()
        .getAllByRole("spinbutton", { name: /구성 수$/ })
        .map((input) => (input as HTMLInputElement).value),
    ).toEqual(["7", "4", "5"]);
    expect(
      allocations().getByRole("checkbox", { name: "A 차시 01 고정" }),
    ).toBeChecked();
    expect(
      allocations().getByRole("checkbox", { name: "B 차시 01 고정" }),
    ).toBeChecked();
    fireEvent.click(
      scopePicker().getByRole("button", { name: "학년·과정 변경" }),
    );
    fireEvent.click(scopePicker().getByRole("button", { name: "초3" }));
    fireEvent.click(scopePicker().getByRole("button", { name: chapterA }));
    expect(
      scopePicker().getByRole("checkbox", { name: /^A 차시 01 / }),
    ).toBeChecked();
    await waitFor(() => expect(adapter.loadScopes).toHaveBeenCalledTimes(1));
    expect(adapter.compose).not.toHaveBeenCalled();
    expect(adapter.list).not.toHaveBeenCalled();
    expect(adapter.prepareOutput).not.toHaveBeenCalled();
  });

  it("늦게 도착한 저장 범위의 경로를 복원하되 선택 변경을 통보하거나 이후 탐색을 빼앗지 않는다", () => {
    const onChange = vi.fn();
    const props = { selected: ["c-21"], onChange, onRetry: vi.fn() };
    const view = render(<ScopeSequencePicker {...props} scopes={[]} loading />);
    expect(scopePicker().queryByLabelText("차시 검색")).toBeNull();
    view.rerender(<ScopeSequencePicker {...props} scopes={catalog} />);
    expect(
      scopePicker().getByRole("heading", { name: "차시" }),
    ).toBeInTheDocument();
    expect(scopePicker().getByText("초4")).toBeInTheDocument();
    expect(scopePicker().getByText(chapterC)).toBeInTheDocument();
    fireEvent.click(scopePicker().getByRole("button", { name: "다음 차시" }));
    expect(
      scopePicker().getByRole("checkbox", { name: /^C 차시 21 / }),
    ).toBeChecked();
    expect(onChange).not.toHaveBeenCalled();
    fireEvent.click(
      scopePicker().getByRole("button", { name: "학년·과정 변경" }),
    );
    fireEvent.click(scopePicker().getByRole("button", { name: "초3" }));
    fireEvent.click(scopePicker().getByRole("button", { name: chapterB }));
    view.rerender(
      <ScopeSequencePicker
        {...props}
        scopes={[...catalog]}
        selected={["a-02"]}
      />,
    );
    expect(
      scopePicker().getByRole("checkbox", { name: /^B 차시 01 / }),
    ).toBeInTheDocument();
    expect(scopePicker().getByText(chapterB)).toBeInTheDocument();
    expect(onChange).not.toHaveBeenCalled();
  });

  it("단원 로더가 끝난 뒤 구 저장 문항의 배분을 한 번 복원하고 재조회 뒤 손수 고친 수를 유지한다", async () => {
    const gate = deferred<ExamScope[]>();
    let labelsReady = false;
    const base = source();
    const adapter = source({
      initialScopes: undefined,
      loadScopes: vi.fn(async () => {
        const rows = await gate.promise;
        labelsReady = true;
        return rows;
      }),
      info: (item) => ({
        ...base.info(item),
        scopeId: labelsReady ? item.scopeId : "",
      }),
    });
    const saved = [question(1), question(2), question(3, "b-01")];
    render(<Harness adapter={adapter} initial={saved} />);
    expect(
      allocations().queryByRole("spinbutton", { name: /구성 수$/ }),
    ).toBeNull();
    await act(async () => gate.resolve(catalog));
    expect(
      await allocations().findByRole("spinbutton", {
        name: "A 차시 01 구성 수",
      }),
    ).toHaveValue(2);
    expect(
      allocations().getByRole("spinbutton", { name: "B 차시 01 구성 수" }),
    ).toHaveValue(1);
    expect(
      scopePicker().getByRole("checkbox", { name: /^B 차시 01 / }),
    ).toBeChecked();
    changeNumber(
      allocations().getByRole("spinbutton", { name: "A 차시 01 구성 수" }),
      "4",
    );
    fireEvent.click(
      conditionCard().getByRole("checkbox", { name: "최근 14일 출제 빼기" }),
    );
    await waitFor(() => expect(adapter.loadScopes).toHaveBeenCalledTimes(2));
    expect(
      allocations().getByRole("spinbutton", { name: "A 차시 01 구성 수" }),
    ).toHaveValue(4);
    expect(
      allocations().getByRole("checkbox", { name: "A 차시 01 고정" }),
    ).toBeChecked();
    expect(screen.getByLabelText("선택 문항 순서")).toHaveTextContent(
      saved.map((item) => item.text).join(","),
    );
    expect(adapter.compose).not.toHaveBeenCalled();
    expect(adapter.prepareOutput).not.toHaveBeenCalled();
  });

  it("미확인과 빈 재고를 구분하고 확인된 재고가 올 때까지 선택을 열지 않는다", () => {
    const onChange = vi.fn();
    const scopes: ExamScope[] = [
      { id: "empty", label: "빈 차시", group: "초2", detail: "단원", count: 0 },
      { id: "unknown", label: "미확인 차시", group: "초3", detail: "단원" },
    ];
    const view = render(
      <ScopeSequencePicker
        scopes={scopes}
        selected={[]}
        onChange={onChange}
        onRetry={vi.fn()}
      />,
    );
    expect(
      scopePicker().getByRole("button", { name: "초2 · 출제 가능 문항 없음" }),
    ).toBeDisabled();
    expect(
      scopePicker().getByRole("button", {
        name: "초3 · 출제 가능 수 확인 필요",
      }),
    ).toBeDisabled();
    view.rerender(
      <ScopeSequencePicker
        scopes={[scopes[0], { ...scopes[1], count: 2 }]}
        selected={[]}
        onChange={onChange}
        onRetry={vi.fn()}
      />,
    );
    fireEvent.click(scopePicker().getByRole("button", { name: "초3" }));
    fireEvent.click(scopePicker().getByRole("button", { name: "단원" }));
    fireEvent.click(
      scopePicker().getByRole("checkbox", { name: /미확인 차시/ }),
    );
    expect(onChange).toHaveBeenLastCalledWith(["unknown"]);
  });
});

function QuickHarness({
  disabled = false,
  ladder = DIFFICULTY_LADDER,
}: Partial<
  Pick<ComponentProps<typeof QuickConditions>, "disabled" | "ladder">
>) {
  const [value, onChange] = useState<AppliedConditions>({
    total: null,
    ladder: emptyLadder(ladder),
    formats: emptyFormats(),
    recent: true,
    mcFirst: true,
  });
  return (
    <QuickConditions
      value={value}
      onChange={onChange}
      total={30}
      ladder={ladder}
      recentDays={14}
      disabled={disabled}
    />
  );
}
describe("H2 빠른 구성 조건", () => {
  it("100문항에 20·14·21갈래를 배정하면 부족한 45문항과 원인을 입력 옆에 알린다", async () => {
    const scopes = [20, 14, 21].map((count, i) => ({ ...catalog[i], count }));
    const adapter = source({
      reasoningHref: reasoningScopeHref,
      initialScopes: scopes,
      loadScopes: vi.fn(async () => scopes),
    });
    render(
      <Harness
        adapter={adapter}
        initial={scopes.map((s, i) => question(i + 1, s.id))}
      />,
    );
    await waitFor(() => expect(adapter.loadScopes).toHaveBeenCalled());
    fireEvent.click(conditionCard().getByRole("button", { name: "100" }));
    const status = conditionCard().getByText(
      "100문항 요청 · 55문항 배정 · 45문항 부족",
    ).parentElement;
    const link = conditionCard().getByRole("link", {
      name: /같은 차시의 서술형 추론 문제/,
    });
    expect(link).toHaveAttribute("target", "_blank");
    expect(link).toHaveAttribute("href", reasoningScopeHref(scopes));
    expect(status).toHaveTextContent(
      "최근 출제를 제외한 선택 범위의 문항류는 총 55갈래",
    );
    expect(status).toHaveTextContent("자동 생성하지 않습니다");
    expect(
      conditionCard().getByRole("spinbutton", { name: "총 문항 수" }),
    ).toHaveValue(100);
    expect(adapter.compose).not.toHaveBeenCalled();
    fireEvent.click(conditionCard().getByRole("button", { name: "25" }));
    expect(conditionCard().queryByText(/문항 부족/)).toBeNull();
  });
  it("여섯 난이도 단계와 직접 입력을 제공하고 지정 없음과 0을 구별한다", () => {
    render(<QuickHarness />);
    expect(screen.getByRole("spinbutton", { name: "총 문항 수" })).toHaveValue(
      null,
    );
    expect(screen.queryByRole("spinbutton", { name: "연산" })).toBeNull();
    fireEvent.click(
      screen.getByRole("button", { name: /직접 · 난이도별 수 펼치기/ }),
    );
    for (let index = 1; index <= 6; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: `${index}단계` }));
      expect(
        screen.getByRole("button", { name: `${index}단계` }),
      ).toHaveAttribute("aria-pressed", "true");
      const counts = DIFFICULTY_LADDER.map((tier) =>
        Number(
          (screen.getByRole("spinbutton", { name: tier }) as HTMLInputElement)
            .value,
        ),
      );
      expect(counts.reduce((sum, count) => sum + count, 0)).toBe(30);
    }
    changeNumber(screen.getByRole("spinbutton", { name: "연산" }), "1");
    expect(
      screen.getByRole("group", { name: /난이도 직접/ }),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByText(/^형식 · 차례/, { selector: "summary" }));
    const mc = screen.getByRole("spinbutton", { name: "객관식" });
    expect(mc).toHaveValue(null);
    changeNumber(mc, "0");
    expect(mc).toHaveValue(0);
    changeNumber(mc, "");
    expect(mc).toHaveValue(null);
    expect(
      screen.getByRole("checkbox", { name: "최근 14일 출제 빼기" }),
    ).toBeChecked();
  });

  it("영어 난이도는 쉽게·보통·어렵게 단추로 한 번에 정하고, 손으로 고치면 직접이 된다", () => {
    render(<QuickHarness ladder={["하", "중", "상"]} />);
    const counts = () =>
      ["하", "중", "상"].map((tier) =>
        Number(
          (screen.getByRole("spinbutton", { name: tier }) as HTMLInputElement)
            .value,
        ),
      );
    for (const [label, want] of [
      ["쉽게", [15, 12, 3]],
      ["보통", [9, 12, 9]],
      ["어렵게", [3, 12, 15]],
    ] as const) {
      fireEvent.click(screen.getByRole("button", { name: label }));
      expect(screen.getByRole("button", { name: label })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      expect(counts()).toEqual(want);
      expect(
        screen.getByRole("group", { name: new RegExp(`난이도 ${label}`) }),
      ).toBeInTheDocument();
    }
    changeNumber(screen.getByRole("spinbutton", { name: "상" }), "14");
    expect(
      screen.getByRole("group", { name: /난이도 직접/ }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "어렵게" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("영어 난이도(하·중·상)는 접지 않고 세 칸을 바로 보인다 — 비우면 지정 없음, 0은 내지 않음", () => {
    render(<QuickHarness ladder={["하", "중", "상"]} />);
    // 처음부터 난이도가 보인다(원장님 2026-12-26 «영어는 난이도 지정이 없나?») — 펼치는 단추가 따로 없다
    expect(
      screen.queryByRole("button", { name: /난이도별 수/ }),
    ).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /단계$/ })).toBeNull();
    const group = screen.getByRole("group", { name: /난이도 지정 없음/ });
    for (const tier of ["하", "중", "상"])
      expect(within(group).getByRole("spinbutton", { name: tier })).toHaveValue(
        null,
      );
    expect(
      within(group).getByText("‘–’는 지정 없음 · 0은 내지 않음"),
    ).toBeInTheDocument();
    // 0 도 정한 것이다 — «지정 없음»으로 읽지 않는다
    changeNumber(within(group).getByRole("spinbutton", { name: "상" }), "0");
    expect(screen.getByRole("group", { name: /난이도 직접/ })).toBe(group);
    expect(within(group).getByRole("spinbutton", { name: "상" })).toHaveValue(
      0,
    );
    changeNumber(within(group).getByRole("spinbutton", { name: "상" }), "");
    expect(screen.getByRole("group", { name: /난이도 지정 없음/ })).toBe(group);
  });

  describe("고른 난이도 단계는 문항 수를 따라간다 (원장님 2026-12-26)", () => {
    const english = ["하", "중", "상"];
    async function open(
      ladder: readonly string[],
      counts: readonly number[] = [30, 30],
    ) {
      const scopes = counts.map((count, i) => ({ ...catalog[i], count }));
      const adapter = source({
        conditions: { ladder, recentDays: 14 },
        initialScopes: scopes,
        loadScopes: vi.fn(async () => scopes),
      });
      render(
        <Harness
          adapter={adapter}
          initial={scopes.map((scope, i) => question(i + 1, scope.id))}
        />,
      );
      await waitFor(() => expect(adapter.loadScopes).toHaveBeenCalled());
    }
    const total = () =>
      conditionCard().getByRole("spinbutton", { name: "총 문항 수" });
    const tiers = (ladder: readonly string[]) =>
      ladder.map((tier) =>
        Number(
          (
            conditionCard().getByRole("spinbutton", {
              name: tier,
            }) as HTMLInputElement
          ).value,
        ),
      );
    const pressed = (name: string) =>
      expect(conditionCard().getByRole("button", { name })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
    const rows = (n: number) =>
      Array.from({ length: n }, (_, i) =>
        Number(
          (
            allocations().getByRole("spinbutton", {
              name: `${catalog[i].label} 구성 수`,
            }) as HTMLInputElement
          ).value,
        ),
      );
    const review = () =>
      conditionCard().getByRole("button", { name: "문항 검토로" });

    it("총 문항 수를 고쳐 치는 동안에도 고른 단계가 그대로고, 난이도와 범위가 새 수로 다시 나뉜다", async () => {
      await open(english);
      fireEvent.click(conditionCard().getByRole("button", { name: "25" }));
      fireEvent.click(conditionCard().getByRole("button", { name: "보통" }));
      expect(tiers(english)).toEqual([8, 10, 7]);
      // «2» 까지 쳤을 때는 쉽게 · 보통의 칸이 똑같다 — 칸만 보고 짐작하면 단계가 바뀐다
      changeNumber(total(), "2");
      pressed("보통");
      expect(tiers(english)).toEqual([1, 1, 0]);
      changeNumber(total(), "");
      pressed("보통");
      changeNumber(total(), "50");
      pressed("보통");
      expect(tiers(english)).toEqual([15, 20, 15]);
      expect(rows(2)).toEqual([25, 25]);
      expect(conditionCard().queryByText(/문항 부족/)).toBeNull();
      expect(review()).toBeEnabled();
    });

    it("수학의 여섯 단계도 따라가고, 범위의 수를 고쳐도 그 합에 맞춘다", async () => {
      await open(DIFFICULTY_LADDER);
      fireEvent.click(conditionCard().getByRole("button", { name: "25" }));
      fireEvent.click(conditionCard().getByRole("button", { name: "4단계" }));
      fireEvent.click(conditionCard().getByRole("button", { name: "50" }));
      pressed("4단계");
      fireEvent.click(
        conditionCard().getByRole("button", { name: /난이도별 수 펼치기/ }),
      );
      const sum = () => tiers(DIFFICULTY_LADDER).reduce((a, b) => a + b, 0);
      expect(sum()).toBe(50);
      expect(review()).toBeEnabled();
      changeNumber(total(), "");
      changeNumber(
        allocations().getByRole("spinbutton", {
          name: `${catalog[0].label} 구성 수`,
        }),
        "11",
      );
      pressed("4단계");
      expect(sum()).toBe(36);
      expect(review()).toBeEnabled();
    });

    it("범위에 문항이 모자라면 구성할 수 있는 수에 맞춘다", async () => {
      await open(english, [20, 14, 21]);
      fireEvent.click(conditionCard().getByRole("button", { name: "쉽게" }));
      fireEvent.click(conditionCard().getByRole("button", { name: "100" }));
      pressed("쉽게");
      expect(tiers(english)).toEqual([28, 22, 5]);
      expect(
        conditionCard().getByText("100문항 요청 · 55문항 배정 · 45문항 부족"),
      ).toBeVisible();
    });

    it("손으로 고친 난이도는 그대로 두고 어긋남을 알린다 — 범위는 새 수로 나눈다", async () => {
      await open(english);
      fireEvent.click(conditionCard().getByRole("button", { name: "25" }));
      fireEvent.click(conditionCard().getByRole("button", { name: "보통" }));
      changeNumber(
        conditionCard().getByRole("spinbutton", { name: "상" }),
        "6",
      );
      changeNumber(
        conditionCard().getByRole("spinbutton", { name: "하" }),
        "9",
      );
      fireEvent.click(conditionCard().getByRole("button", { name: "50" }));
      expect(tiers(english)).toEqual([9, 10, 6]);
      expect(
        conditionCard().getByRole("group", { name: /난이도 직접/ }),
      ).toBeInTheDocument();
      expect(rows(2)).toEqual([25, 25]);
      expect(conditionCard().queryByText(/문항 부족/)).toBeNull();
      expect(
        conditionCard().getAllByText(
          /난이도 합\(25\)이 총 문항\(50\)과 다릅니다/,
        ).length,
      ).toBeGreaterThan(0);
      expect(review()).toBeDisabled();
    });

    it("전체 조건 창을 열었다 적용해도 고른 단계가 이어진다", async () => {
      await open(english);
      changeNumber(total(), "2");
      fireEvent.click(conditionCard().getByRole("button", { name: "보통" }));
      fireEvent.click(
        conditionCard().getByRole("button", { name: /전체 조건/ }),
      );
      const dialog = within(
        await screen.findByRole("dialog", { name: "구성 조건" }),
      );
      expect(dialog.getByRole("button", { name: "보통" })).toHaveAttribute(
        "aria-pressed",
        "true",
      );
      fireEvent.click(dialog.getByRole("button", { name: "적용" }));
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
      pressed("보통");
      changeNumber(total(), "50");
      pressed("보통");
      expect(tiers(english)).toEqual([15, 20, 15]);
    });
  });

  it("작업 중에는 총수·난이도 단계·최근 제외 입력을 비활성화한다", () => {
    render(<QuickHarness disabled />);
    expect(
      screen.getByRole("spinbutton", { name: "총 문항 수" }),
    ).toBeDisabled();
    expect(
      screen.getByRole("checkbox", { name: "최근 14일 출제 빼기" }),
    ).toBeDisabled();
    for (let index = 1; index <= 6; index += 1)
      expect(
        screen.getByRole("button", { name: `${index}단계` }),
      ).toBeDisabled();
  });
});

describe("왼쪽 칸으로 모은 2단계 (원장님 2026-12-26)", () => {
  it("제목과 범위 요약이 왼쪽 칸 맨 위에 선다 — 제목 → 범위 요약 → 문제 통계 → 문항 순서", () => {
    render(
      <Harness
        adapter={source()}
        initial={[question(1), question(2)]}
        initialStep="review"
      />,
    );
    const rail = screen.getByRole("complementary");
    expect(
      [...rail.children].map((part) => part.getAttribute("aria-label")),
    ).toEqual(["제목과 범위", "담은 문항 통계", "문항 순서표"]);
    const head = within(rail).getByRole("region", { name: "제목과 범위" });
    const title = within(head).getByRole("textbox", { name: "제목" });
    const summary = head.querySelector("[data-exam-step-summary]")!;
    expect(summary).toHaveTextContent("1개 범위 · 2문항");
    expect(
      title.compareDocumentPosition(summary) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    // 단 위에는 남는 줄이 없다 — 오른쪽 문항이 그만큼 위로 올라간다
    const layout = rail.parentElement!;
    expect(layout).toHaveAttribute("data-review-layout");
    expect(layout.parentElement!.children).toHaveLength(1);
    fireEvent.click(
      within(head).getByRole("button", { name: "범위 설정 고치기" }),
    );
    expect(screen.getByRole("region", { name: "구성 조건" })).toBeVisible();
  });

  it("다 채운 구성은 띠를 세우지 않고 화면을 못 보는 사람에게만 알린다 · 모자라면 까닭을 보인다", async () => {
    const compose = vi
      .fn()
      .mockResolvedValueOnce([question(1), question(2)])
      .mockResolvedValueOnce({
        items: [],
        notes: ["난이도 «상»은 더 없습니다."],
      });
    render(<Harness adapter={source({ compose })} />);
    fireEvent.click(await scopePicker().findByRole("button", { name: "초3" }));
    fireEvent.click(scopePicker().getByRole("button", { name: chapterA }));
    fireEvent.click(
      scopePicker().getByRole("checkbox", { name: /^A 차시 01 / }),
    );
    const count = () =>
      allocations().getByRole("spinbutton", { name: "A 차시 01 구성 수" });
    changeNumber(count(), "2");
    fireEvent.click(screen.getByRole("button", { name: "문항 검토로" }));
    const quiet = await screen.findByText("2문항을 구성했습니다.");
    expect(quiet).toHaveAttribute("role", "status");
    expect(quiet).toHaveAttribute("data-quiet");
    fireEvent.click(screen.getByRole("button", { name: "이전: 범위 설정" }));
    changeNumber(count(), "4");
    fireEvent.click(screen.getByRole("button", { name: "문항 검토로" }));
    const short = await screen.findByText(
      /요청한 4문항 중 2문항을 구성했습니다/,
    );
    expect(short).not.toHaveAttribute("data-quiet");
    expect(short).toHaveTextContent("난이도 «상»은 더 없습니다.");
  });
});

describe("좁은 화면의 1단계 단추", () => {
  it("[문항 검토로]가 화면 아래 고정 줄로 내려오고 막힌 까닭이 그 바로 위에 선다", async () => {
    vi.stubGlobal(
      "ResizeObserver",
      class {
        constructor(private readonly callback: () => void) {}
        observe() {
          this.callback();
        }
        disconnect() {}
      },
    );
    const width = vi
      .spyOn(HTMLElement.prototype, "getBoundingClientRect")
      .mockReturnValue({ width: 390, height: 60, top: 0 } as DOMRect);
    try {
      render(<Harness adapter={source()} />);
      const dock = await screen.findByRole("region", {
        name: "다음 단계 안내",
      });
      expect(dock.parentElement).toHaveAttribute("data-builder-settings");
      expect(dock.parentElement!.lastElementChild).toBe(dock);
      const next = within(dock).getByRole("button", { name: "문항 검토로" });
      expect(
        screen.getAllByRole("button", { name: "문항 검토로" }),
      ).toHaveLength(1);
      expect(next).toBeDisabled();
      expect(next).toHaveAccessibleDescription(
        "출제할 범위를 한 개 이상 골라 주세요.",
      );
      expect(within(dock).getByRole("status")).toHaveTextContent(
        "출제할 범위를 한 개 이상 골라 주세요.",
      );
    } finally {
      width.mockRestore();
    }
  });
});

describe("H2 왼쪽 칸 아래에 고정한 단추 줄과 출력 차단 안내", () => {
  it("실제 출력 확인 중 이유와 버튼 설명을 연결하고 완료 전 출력기를 열지 않는다", async () => {
    const gate = deferred<Item[]>();
    const saved = [question(1), question(2)];
    const adapter = source({ prepareOutput: vi.fn(() => gate.promise) });
    render(<Harness adapter={adapter} initial={saved} initialStep="review" />);
    const { next } = outputAdvice();
    expect(next).toBeEnabled();
    fireEvent.click(next);
    expect(
      outputAdvice(/출력할 문항을 확인하는 중/).explanation,
    ).toHaveAttribute("role", "status");
    fireEvent.click(next);
    expect(adapter.prepareOutput).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("region", { name: "출력 연결" })).toBeNull();
    await act(async () => gate.resolve(saved));
    expect(
      await screen.findByRole("region", { name: "출력 연결" }),
    ).toBeInTheDocument();
  });

  it("마지막 문항을 빼면 0문항 이유가 같은 자리에 남고 출력 호출을 막는다", () => {
    const adapter = source();
    render(
      <Harness
        adapter={adapter}
        initial={[question(1)]}
        initialStep="review"
      />,
    );
    fireEvent.click(
      within(screen.getByRole("region", { name: "문항 검토" })).getByRole(
        "button",
        { name: "삭제" },
      ),
    );
    const { next, explanation } = outputAdvice(/담은 문항이 없습니다/);
    expect(explanation).toHaveAttribute("role", "status");
    fireEvent.click(next);
    expect(adapter.prepareOutput).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "출력 연결" })).toBeNull();
  });

  it("출력 권한이 없으면 권한 이유와 요청할 행동을 설명하고 출력 검증도 호출하지 않는다", () => {
    const adapter = source();
    render(
      <Harness
        adapter={adapter}
        initial={[question(1)]}
        initialStep="review"
        canOutput={false}
      />,
    );
    const { next, explanation } =
      outputAdvice(/양식 구성·출력 권한이 없습니다/);
    expect(explanation).toHaveAttribute("role", "status");
    expect(explanation).toHaveTextContent("원장님에게 출력 권한을 요청");
    fireEvent.click(next);
    expect(adapter.prepareOutput).not.toHaveBeenCalled();
  });

  it("실제 표현을 가진 문항의 총수가 지정과 다르면 막고 조건을 고치면 원문 그대로 출력한다", async () => {
    const saved = [question(1), question(2)];
    const adapter = source();
    const onIntentIssueChange = vi.fn();
    render(
      <Harness
        adapter={adapter}
        initial={saved}
        onIntentIssueChange={onIntentIssueChange}
      />,
    );
    changeNumber(
      conditionCard().getByRole("spinbutton", { name: "총 문항 수" }),
      "4",
    );
    showReview();
    const { next, explanation } = outputAdvice(/총 4문항 지정 · 현재 2문항/);
    expect(explanation).toHaveAttribute("role", "alert");
    fireEvent.click(next);
    expect(adapter.prepareOutput).not.toHaveBeenCalled();
    expect(onIntentIssueChange).toHaveBeenLastCalledWith(
      expect.stringContaining("총 4문항 지정 · 현재 2문항"),
    );
    fireEvent.click(screen.getByRole("button", { name: "이전: 범위 설정" }));
    changeNumber(
      conditionCard().getByRole("spinbutton", { name: "총 문항 수" }),
      "2",
    );
    showReview();
    expect(onIntentIssueChange).toHaveBeenLastCalledWith(null);
    expect(outputAdvice().next).toBeEnabled();
    fireEvent.click(outputAdvice().next);
    await screen.findByRole("region", { name: "출력 연결" });
    expect(adapter.prepareOutput).toHaveBeenCalledWith(
      saved,
      expect.any(AbortSignal),
    );
    expect(adapter.compose).not.toHaveBeenCalled();
  });

  it("부분 구성은 검토할 수 있지만 총수를 비웠어도 요청한 행의 합보다 적으면 출력을 막는다", async () => {
    const partial = [question(1), question(2), question(3)];
    const adapter = source({
      compose: vi.fn(async () => ({
        items: partial,
        notes: ["요청한 범위에서 3문항만 찾았습니다."],
      })),
    });
    render(<Harness adapter={adapter} />);
    fireEvent.click(await scopePicker().findByRole("button", { name: "초3" }));
    fireEvent.click(scopePicker().getByRole("button", { name: chapterA }));
    fireEvent.click(
      scopePicker().getByRole("checkbox", { name: /^A 차시 01 / }),
    );
    changeNumber(
      allocations().getByRole("spinbutton", { name: "A 차시 01 구성 수" }),
      "5",
    );
    expect(
      conditionCard().getByRole("spinbutton", { name: "총 문항 수" }),
    ).toHaveValue(null);
    fireEvent.click(screen.getByRole("button", { name: "문항 검토로" }));
    await screen.findByRole("region", { name: "다음 단계 안내" });
    const { next, explanation } = outputAdvice(/총 5문항 지정 · 현재 3문항/);
    expect(explanation).toHaveAttribute("role", "alert");
    expect(adapter.compose).toHaveBeenCalledWith(
      [{ scopeId: "a-01", count: 5 }],
      expect.any(AbortSignal),
      expect.objectContaining({ excludeRecent: true }),
    );
    expect(
      within(screen.getByRole("region", { name: "문항 검토" })).getAllByRole(
        "article",
      ),
    ).toHaveLength(3);
    fireEvent.click(next);
    expect(adapter.prepareOutput).not.toHaveBeenCalled();
    expect(screen.queryByRole("region", { name: "출력 연결" })).toBeNull();
  });

  it("총수가 같아도 형식별 지정 0을 포함한 불일치를 막고 null로 비우면 풀린다", () => {
    const saved = [question(1, "a-01", "multiple_choice"), question(2)];
    const adapter = source();
    const onIntentIssueChange = vi.fn();
    render(
      <Harness
        adapter={adapter}
        initial={saved}
        onIntentIssueChange={onIntentIssueChange}
      />,
    );
    changeNumber(
      conditionCard().getByRole("spinbutton", { name: "총 문항 수" }),
      "2",
    );
    fireEvent.click(
      conditionCard().getByText(/^형식 · 차례/, { selector: "summary" }),
    );
    changeNumber(
      conditionCard().getByRole("spinbutton", { name: "객관식" }),
      "0",
    );
    changeNumber(
      conditionCard().getByRole("spinbutton", { name: "단답형" }),
      "2",
    );
    changeNumber(
      conditionCard().getByRole("spinbutton", { name: "서술형" }),
      "0",
    );
    showReview();
    const { explanation, next } =
      outputAdvice(/객관식 0문항 지정 · 현재 1문항/);
    expect(explanation).toHaveAttribute("role", "alert");
    expect(explanation).toHaveTextContent("단답형 2문항 지정 · 현재 1문항");
    expect(explanation).not.toHaveTextContent(/총 2문항 지정/);
    expect(onIntentIssueChange).toHaveBeenLastCalledWith(
      expect.stringContaining("객관식 0문항 지정 · 현재 1문항"),
    );
    fireEvent.click(next);
    expect(adapter.prepareOutput).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "이전: 범위 설정" }));
    fireEvent.click(
      conditionCard().getByText(/^형식 · 차례/, { selector: "summary" }),
    );
    expect(
      conditionCard().getByRole("spinbutton", { name: "객관식" }),
    ).toHaveValue(0);
    changeNumber(
      conditionCard().getByRole("spinbutton", { name: "객관식" }),
      "",
    );
    changeNumber(
      conditionCard().getByRole("spinbutton", { name: "단답형" }),
      "",
    );
    showReview();
    expect(outputAdvice().next).toBeEnabled();
    expect(onIntentIssueChange).toHaveBeenLastCalledWith(null);
    expect(adapter.compose).not.toHaveBeenCalled();
  });
});

describe("H2 둘째 쪽의 전역 문항 번호와 순서", () => {
  const saved = Array.from({ length: 8 }, (_, index) =>
    question(index + 1, `a-${number(index + 1)}`),
  );
  function secondPage() {
    const order = screen.getByRole("region", { name: "문항 순서표" });
    fireEvent.click(
      within(
        within(order).getByRole("navigation", { name: "순서표 쪽 이동" }),
      ).getByRole("button", { name: "다음" }),
    );
    expect(
      within(order).getByRole("button", { name: /^7번 문항 본문으로 이동/ }),
    ).toHaveTextContent("07");
    expect(
      within(order).queryByRole("button", { name: /^1번 문항 본문으로 이동/ }),
    ).toBeNull();
    return order;
  }
  function assertPage(
    order: HTMLElement,
    firstScope: string,
    firstText: string,
    secondScope: string,
    secondText: string,
  ) {
    const rows = within(order).getAllByRole("row").slice(1);
    expect(rows).toHaveLength(2);
    expect(rows[0]).toHaveTextContent(firstScope);
    expect(rows[1]).toHaveTextContent(secondScope);
    const articles = within(
      screen.getByRole("region", { name: "문항 검토" }),
    ).getAllByRole("article");
    expect(articles).toHaveLength(2);
    expect(articles[0]).toHaveTextContent(firstText);
    expect(articles[1]).toHaveTextContent(secondText);
    // 카드 전체가 끄는 판(손잡이 없음) — 전역 번호를 쓴다
    expect(articles[0]).toHaveAttribute("data-reorder-index", "6");
    expect(articles[1]).toHaveAttribute("data-reorder-index", "7");
    expect(
      within(articles[0]).getByRole("button", { name: "7번 문항 위로" }),
    ).toBeInTheDocument();
    expect(
      within(articles[1]).getByRole("button", { name: "8번 문항 위로" }),
    ).toBeInTheDocument();
  }

  it.each([
    { key: "ArrowDown", texts: [1, 2, 3, 4, 5, 6, 8, 7], visible: [8, 7] },
    { key: "ArrowUp", texts: [1, 2, 3, 4, 5, 7, 6, 8], visible: [6, 8] },
  ])(
    "순서표 7번의 Alt+$key는 전체 배열의 그 자리만 옮기고 되돌릴 수 있다",
    ({ key, texts, visible }) => {
      render(
        <Harness adapter={source()} initial={saved} initialStep="review" />,
      );
      const order = secondPage();
      assertPage(order, "A 차시 07", "문항 07", "A 차시 08", "문항 08");
      fireEvent.keyDown(
        within(order).getByRole("button", { name: /^7번 문항 본문으로 이동/ }),
        { key, altKey: true },
      );
      expect(screen.getByLabelText("선택 문항 순서").textContent).toBe(
        texts.map((n) => `문항 ${number(n)}`).join(","),
      );
      assertPage(
        order,
        `A 차시 ${number(visible[0])}`,
        `문항 ${number(visible[0])}`,
        `A 차시 ${number(visible[1])}`,
        `문항 ${number(visible[1])}`,
      );
      fireEvent.click(screen.getByRole("button", { name: "↶ 되돌리기" }));
      expect(screen.getByLabelText("선택 문항 순서").textContent).toBe(
        saved.map((item) => item.text).join(","),
      );
      assertPage(order, "A 차시 07", "문항 07", "A 차시 08", "문항 08");
    },
  );

  it("본문 7번의 끌기 · Alt+↓ 도 전역 번호를 쓰고 끌다가 Escape 는 취소한다", () => {
    render(<Harness adapter={source()} initial={saved} initialStep="review" />);
    const order = secondPage();
    // 검토 목록 0~800 × 0~600, 보이는 문항(전역 7 · 8번)은 120px 마다 100px 높이
    const review = screen.getByRole("region", { name: "문항 검토" });
    const handle = review.querySelector<HTMLElement>(
      'article[data-reorder-index="6"]',
    )!;
    box(review, 0, 0, 800, 600);
    for (const article of within(review).getAllByRole("article")) {
      const index = Number(article.dataset.reorderIndex);
      box(article, 0, 100 + (index - 6) * 120, 800, 200 + (index - 6) * 120);
    }
    pointer("pointerDown", handle, 20, 120);
    pointer("pointerMove", handle, 20, 300); // 8번(220~320)의 아래쪽 반
    expect(dropMark()).toHaveAttribute("data-reorder-target", "7");
    fireEvent.keyDown(window, { key: "Escape" });
    pointer("pointerUp", handle, 20, 300);
    expect(screen.getByLabelText("선택 문항 순서").textContent).toBe(
      saved.map((item) => item.text).join(","),
    );
    fireEvent.keyDown(handle, { key: "ArrowDown", altKey: true });
    expect(screen.getByLabelText("선택 문항 순서").textContent).toBe(
      [1, 2, 3, 4, 5, 6, 8, 7].map((n) => `문항 ${number(n)}`).join(","),
    );
    assertPage(order, "A 차시 08", "문항 08", "A 차시 07", "문항 07");
  });
});
