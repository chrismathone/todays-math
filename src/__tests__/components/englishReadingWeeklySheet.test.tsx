/**
 * 지문 과제 — 한 학생의 «주간 오답» A4. 학생용에 정답 · 해설 · 전에 낸 답이 없는 것, 묶음의 차례와 새 장, 이어지는 문항 번호와 원래 자리,
 * 긴 묶음의 이어 싣기, 뽑을 문항이 없을 때를 본다. jsdom 은 크기를 모르므로 높이를 흉내 낸다 — 실제 넘침 · 글꼴 · PDF 쪽 수는
 * 브라우저로 잰다(`/dev/english-reading-result-sheet?scene=weekly-long`).
 *
 * 이번 주의 오답(지어낸 학생 · `weeklyDevRecords`): 묶음 1 어법 → 묶음 2 문장 삽입 → 묶음 3 독해. 지난주에는 하나를 다시 맞혔다.
 */
import { readFileSync } from "node:fs";

import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { createRef } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  weeklySheetWeek,
  type WeeklySheetScene,
} from "@/app/dev/english-reading-result-sheet/weeklyFixture";
import { ReadingTeacherDevClient } from "@/app/dev/english-reading-teacher/DevClient";
import { WeeklySheetDialog } from "@/components/english/reading-task/WeeklySheetDialog";
import { weeklySheet } from "@/components/english/reading-task/weeklySheetPapers";
import type { WeeklyWrongWeek } from "@/lib/english/reading/weekly/weeklyWrong";

import { installDialogShim } from "./EnglishStudio.harness";

/** 본문 높이와 블록 높이의 흉내 — `heightOf` 가 문항(글)마다의 높이를 정한다 */
function mockLayout(heightOf: (element: HTMLElement) => number = () => 100) {
  vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue([
    {},
  ] as unknown as DOMRectList);
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
    function (this: HTMLElement) {
      return {
        top: 0,
        height: this.matches("[data-english-body]") ? 900 : heightOf(this),
      } as DOMRect;
    },
  );
}

beforeEach(() => {
  installDialogShim();
  mockLayout();
  vi.spyOn(window, "print").mockImplementation(() => {});
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const strip = () => screen.getByRole("region", { name: "주간 오답 지면" });
const pagesIn = (root: Element) => [
  ...root.querySelectorAll<HTMLElement>("[data-print-page]"),
];
const numbersIn = (root: Element) =>
  [...root.querySelectorAll("[data-english-question]")].map((node) =>
    node.getAttribute("data-english-question"),
  );
const printButton = () => screen.getByRole("button", { name: /인쇄하기$/ });

async function open(
  scene: WeeklySheetScene = "weekly",
  week: WeeklyWrongWeek = weeklySheetWeek(scene),
) {
  const onClose = vi.fn();
  render(
    <WeeklySheetDialog
      name="김가온"
      week={week}
      returnFocus={createRef()}
      onClose={onClose}
    />,
  );
  await waitFor(() => expect(strip()).toHaveAttribute("aria-busy", "false"));
  return { onClose, week };
}
const choose = async (name: RegExp | string) => {
  fireEvent.click(screen.getByRole("button", { name }));
  await waitFor(() => expect(strip()).toHaveAttribute("aria-busy", "false"));
};

describe("장의 차례", () => {
  it("변형 묶음이 앞, 원 지문이 든 독해 묶음이 뒤이고 묶음마다 새 장이다", async () => {
    const { week } = await open();
    expect(week.steps.map((step) => step.kind)).toEqual([
      "변형",
      "변형",
      "독해",
    ]);
    const pages = pagesIn(strip());
    expect(pages).toHaveLength(3);
    expect(
      pages.map(
        (page) => /문제 묶음 \d · [\d~, ]+번/.exec(page.textContent!)![0],
      ),
    ).toEqual([
      "문제 묶음 1 · 1번",
      "문제 묶음 2 · 2번",
      "문제 묶음 3 · 3~5번",
    ]);
    // 원 지문은 독해 묶음의 장에만 있다
    expect(
      pages.map(
        (page) => page.querySelector("[data-english-passage]") !== null,
      ),
    ).toEqual([false, false, true]);
    const passage = week.steps.at(-1)!.passage!;
    expect(pages[0]!.textContent).not.toContain(passage);
    expect(pages[1]!.textContent).not.toContain(passage);
  });

  it("번호는 그 주의 처음부터 1번이고, 원래 자리(과제 · 세트 · 번호)를 함께 적는다", async () => {
    const { week } = await open();
    expect(numbersIn(strip())).toEqual(["1", "2", "3", "4", "5"]);
    const items = week.steps.flatMap((step) => step.items);
    items.forEach((item, index) => {
      const question = strip().querySelector(
        `[data-english-question="${index + 1}"]`,
      )!;
      expect(question).toHaveTextContent(
        `${item.taskTitle} · ${item.setTitle} · ${item.shown.number}번`,
      );
    });
  });

  it("머리에 학생 이름 · 기간 · «주간 오답»이 있고, 이름을 쓸 빈칸과 검토 상태는 없다", async () => {
    await open();
    for (const page of pagesIn(strip())) {
      expect(
        within(page).getByRole("heading", { level: 1, name: "주간 오답" }),
      ).toBeInTheDocument();
      expect(page).toHaveTextContent("12-21 ~ 12-27 · 남은 문항 5개");
      expect(page).toHaveTextContent(/이름 김가온/);
      expect(page).not.toHaveTextContent(/이름 _/);
      expect(page).not.toHaveTextContent(/검토 완료|초안|undefined|null/);
    }
  });

  it("독해 묶음뿐인 주는 걷고 나눠 주라고 하지 않는다 — 뒤 지문이 앞 문항의 답을 보여 주지 않는다", async () => {
    const week = weeklySheetWeek("weekly");
    const reading = week.steps.at(-1)!;
    await open("weekly", {
      ...week,
      steps: [reading, { ...reading, passage: "Another passage." }],
    });
    expect(strip()).toHaveTextContent("문제 묶음 2 · 4~6번");
    expect(screen.queryByText(/걷은 뒤/)).toBeNull();
    await choose("교사용");
    expect(strip()).not.toHaveTextContent("배부 순서");
  });

  it("묶음이 하나뿐인 주는 묶음 줄도 배부 문구도 없다", async () => {
    const week = weeklySheetWeek("weekly");
    await open("weekly", { ...week, steps: week.steps.slice(-1) });
    expect(numbersIn(strip())).toEqual(["1", "2", "3"]);
    expect(strip()).not.toHaveTextContent("문제 묶음");
    expect(screen.queryByText(/걷은 뒤/)).toBeNull();
  });
});

describe("학생용과 교사용", () => {
  it("🔴 학생용에는 정답 · 해설 · 근거 · 전에 낸 답이 없고, 답란과 보기는 있다", async () => {
    const { week } = await open();
    const items = week.steps.flatMap((step) => step.items);
    expect(strip().querySelector("[data-english-teacher-box]")).toBeNull();
    for (const { question } of items)
      expect(strip()).not.toHaveTextContent(question.explanation);
    expect(strip()).not.toHaveTextContent(/정답|해설|학생 답|근거/);
    // 이 학생이 전에 쓴 서술형 답
    expect(items.map((item) => item.answer)).toContain("비가 와서");
    expect(strip()).not.toHaveTextContent("비가 와서");
    expect(
      strip().querySelectorAll("[data-english-answer-blank]").length,
    ).toBeGreaterThan(0);
    expect(
      screen.getByText(
        "묶음 1을 풀고 걷은 뒤 묶음 2를 나눠 줍니다. 묶음 2를 걷은 뒤 묶음 3을 나눠 줍니다. 한꺼번에 주면 가른 효과가 없습니다.",
      ),
    ).toBeVisible();
  });

  it("교사용에는 문항마다 정답 · 학생이 낸 답 · 해설이 있고, 묶음과 번호는 학생용과 같다", async () => {
    const { week } = await open();
    const student = pagesIn(strip()).map(numbersIn);
    await choose("교사용");
    const pages = pagesIn(strip());
    expect(pages.map(numbersIn)).toEqual(student);
    // 원 지문은 교사용에서도 독해 묶음의 장에만
    expect(
      pages.map(
        (page) => page.querySelector("[data-english-passage]") !== null,
      ),
    ).toEqual([false, false, true]);
    const items = week.steps.flatMap((step) => step.items);
    const boxes = [
      ...strip().querySelectorAll<HTMLElement>("[data-english-teacher-box]"),
    ];
    expect(boxes).toHaveLength(items.length);
    boxes.forEach((box, index) =>
      expect(box).toHaveTextContent(items[index]!.question.explanation),
    );
    const boxOf = (type: string) =>
      boxes[items.findIndex((item) => item.question.type === type)]!;
    expect(boxOf("어법")).toHaveTextContent("정답④학생 답②");
    expect(boxOf("영영풀이")).toHaveTextContent(
      "정답discovered / discover학생 답답 없음",
    );
    expect(boxOf("서술형")).toHaveTextContent("학생 답비가 와서");
    expect(pages[0]).toHaveTextContent(
      "배부 순서묶음 1(1번) → 걷은 뒤 묶음 2(2번) → 걷은 뒤 묶음 3(3~5번)",
    );
    expect(pages[1]).not.toHaveTextContent("배부 순서");
    expect(strip().querySelector("[data-english-answer-blank]")).toBeNull();
  });
});

describe("남은 문항과 전부", () => {
  const lastWeek = () => weeklySheetWeek("weekly-solved");

  it("처음에는 남은 문항만, «전부»를 고르면 다시 맞힌 문항까지 — 번호는 다시 1번부터", async () => {
    const week = lastWeek();
    const all = week.steps.flatMap((step) => step.items);
    const left = all.filter((item) => !item.solvedLater);
    expect(left.length).toBeGreaterThan(0);
    expect(left.length).toBeLessThan(all.length);
    await open("weekly-solved", week);
    expect(numbersIn(strip())).toEqual(left.map((_, i) => String(i + 1)));
    await choose(/^전부/);
    expect(numbersIn(strip())).toEqual(all.map((_, i) => String(i + 1)));
    expect(strip()).toHaveTextContent(`오답 전부 ${all.length}개`);
  });

  it("모두 다시 맞힌 주는 인쇄가 막히고 까닭이 보이며, «전부»를 고르면 풀린다", async () => {
    const week = lastWeek();
    await open("weekly-solved", {
      ...week,
      solvedLater: week.count,
      steps: week.steps.map((step) => ({
        ...step,
        items: step.items.map((item) => ({ ...item, solvedLater: true })),
      })),
    });
    expect(pagesIn(strip())).toHaveLength(0);
    expect(printButton()).toBeDisabled();
    expect(
      screen.getByText(
        "남은 문항이 없습니다. «전부»를 고르면 다시 맞힌 문항까지 뽑습니다.",
      ),
    ).toBeVisible();
    await choose(/^전부/);
    expect(printButton()).toBeEnabled();
  });
});

describe("긴 묶음", () => {
  it("넘치면 다음 장으로 잇고, 문항은 빠지거나 두 장에 걸치지 않는다", async () => {
    mockLayout(() => 300);
    const week = weeklySheetWeek("weekly-long");
    const total = week.steps.flatMap((step) => step.items).length;
    expect(total).toBeGreaterThanOrEqual(20);
    await open("weekly-long", week);
    const pages = pagesIn(strip());
    expect(pages.length).toBeGreaterThan(week.steps.length);
    expect(numbersIn(strip())).toEqual(
      Array.from({ length: total }, (_, index) => String(index + 1)),
    );
    const next = pages.find((page) => !within(page).queryByRole("heading"))!;
    expect(next).toHaveTextContent(/문제 묶음 \d+ · p\. 2/);
    expect(next).toHaveTextContent("김가온 · 12-21 ~ 12-27");
  });

  it("머리가 큰 첫 장에만 안 드는 문항은 끊지 않고 다음 장에 — 빈 첫 장에는 그 말을 적는다", async () => {
    const long = '[data-english-type="어법"]';
    vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(
      function (this: HTMLElement) {
        const body = this.getAttribute("data-english-body");
        return {
          top: 0,
          // 첫 장의 본문 900 · 이어지는 장 1000 · 어법 문항 950
          height: body
            ? body === "1"
              ? 900
              : 1000
            : this.querySelector(long)
              ? 950
              : 100,
        } as DOMRect;
      },
    );
    await open();
    const [first, second] = pagesIn(strip());
    expect(first).toHaveTextContent("문항은 다음 쪽에서 시작합니다.");
    expect(first!.querySelector(long)).toBeNull();
    expect(second!.querySelector(long)).not.toBeNull();
    expect(strip().querySelector("[data-english-slice]")).toBeNull();
    expect(strip()).not.toHaveTextContent("(이어짐)");
  });

  it("한 장보다 긴 문항은 줄 사이에서 끊어 잇고 «(이어짐)»이라 적는다 — 글이 잘려 사라지지 않는다", async () => {
    mockLayout((element) =>
      element.querySelector('[data-english-type="어법"]') ? 1500 : 100,
    );
    // 글줄 열다섯 — 100px 마다 한 줄
    Range.prototype.getClientRects = () =>
      Array.from({ length: 15 }, (_, line) => ({
        top: line * 100 + 20,
        bottom: line * 100 + 80,
        height: 60,
      })) as unknown as DOMRectList;
    try {
      await open();
    } finally {
      delete (Range.prototype as Partial<Range>).getClientRects;
    }
    const long = pagesIn(strip()).filter((page) =>
      page.querySelector('[data-english-type="어법"]'),
    );
    expect(long).toHaveLength(2);
    expect(long[0]).not.toHaveTextContent("(이어짐)");
    expect(long[1]).toHaveTextContent("1번 (이어짐)");
    const windows = long.map((page) =>
      page.querySelector<HTMLElement>("[data-english-slice]")!,
    );
    // 앞 장은 800px 에서 끊고, 뒤 장은 바로 그 자리에서 잇는다
    expect(windows[0]!.style.height).toBe("800px");
    expect((windows[1]!.firstElementChild as HTMLElement).style.marginTop).toBe(
      "-800px",
    );
    expect(windows[1]!.style.height).toBe("");
  });
});

describe("인쇄", () => {
  const printed = () =>
    pagesIn(
      document.querySelector("[data-print-root]") ??
        document.createElement("i"),
    );

  it("[인쇄하기]는 보이던 장을 그대로 한 번에 찍고, 끝나면 뿌리만 걷는다", async () => {
    const { onClose } = await open();
    const shown = pagesIn(strip()).map((page) => page.textContent);
    expect(printButton()).toHaveAccessibleName("3장 인쇄하기");
    await act(async () => fireEvent.click(printButton()));
    await waitFor(() => expect(window.print).toHaveBeenCalledTimes(1));
    expect(printed().map((page) => page.textContent)).toEqual(shown);
    act(() => void window.dispatchEvent(new Event("afterprint")));
    expect(document.querySelector("[data-print-root]")).toBeNull();
    expect(onClose).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "닫기" }));
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it("양면이면 홀수 장으로 끝난 묶음 뒤에 빈 쪽을 넣는다 — 다음 묶음이 뒷면에 찍히지 않는다", async () => {
    await open();
    expect(strip().querySelectorAll("[data-blank-page]")).toHaveLength(0);
    fireEvent.click(screen.getByRole("checkbox", { name: /양면 인쇄/ }));
    // 묶음 셋이 한 장씩 — 마지막 묶음 뒤에는 넣지 않는다
    expect(
      [...strip().querySelectorAll("[data-print-page]")].map((page) =>
        page.closest("[data-blank-page]") ? "빈" : numbersIn(page).join(),
      ),
    ).toEqual(["1", "빈", "2", "빈", "3,4,5"]);
    expect(printButton()).toHaveAccessibleName("5쪽 인쇄하기");
    // 교사용은 나눠 주는 종이가 아니다
    await choose("교사용");
    expect(screen.queryByRole("checkbox", { name: /양면 인쇄/ })).toBeNull();
    expect(strip().querySelectorAll("[data-blank-page]")).toHaveLength(0);
  });

  it("재기 전에는 눌리지 않는다", () => {
    vi.spyOn(HTMLElement.prototype, "getClientRects").mockReturnValue(
      [] as unknown as DOMRectList,
    );
    render(
      <WeeklySheetDialog
        name="김가온"
        week={weeklySheetWeek("weekly")}
        returnFocus={createRef()}
        onClose={() => {}}
      />,
    );
    expect(strip()).toHaveAttribute("aria-busy", "true");
    expect(screen.getByRole("button", { name: "지면 준비 중" })).toBeDisabled();
  });
});

describe("지면의 규칙", () => {
  it("한글은 낱말에서 끊기고, 연한 회색 글자를 쓰지 않는다", async () => {
    await open();
    const css = readFileSync(
      "src/components/english/print/EnglishPrint.module.css",
      "utf8",
    ).replace(/\/\*[\s\S]*?\*\//g, "");
    expect(css).toMatch(/\.owned\s*\{[^}]*word-break:\s*keep-all/);
    for (const page of pagesIn(strip()))
      expect(page.className).toMatch(/owned/);
    const dark =
      /\.owned :is\(([^)]*)\)\s*\{[^}]*color:\s*#3a3a40/.exec(css)?.[1] ?? "";
    for (const name of ["slimHead", "passageLabel", "footer"])
      expect(dark).toContain(`.${name}`);
  });
});

describe("weeklySheet", () => {
  it("이름을 모르면 이름 줄을 빈칸으로 둔다", () => {
    const { papers } = weeklySheet({
      name: null,
      week: weeklySheetWeek("weekly"),
      view: "student",
      all: false,
    });
    expect(papers[0]!.paper.exam).toMatchObject({ name: null });
  });

  it("밑줄 표기가 깨진 문항은 이 종이의 번호로 알린다", () => {
    const week = weeklySheetWeek("weekly");
    // 어법은 제 세트에서 1번 — 이 종이에서는 2번이 되게 앞 두 묶음을 바꿔 둔다
    const [grammar, insertion, reading] = week.steps;
    const broken: WeeklyWrongWeek = {
      ...week,
      steps: [insertion!, grammar!, reading!].map((step) => ({
        ...step,
        items: step.items.map((item) =>
          item.question.type === "어법"
            ? {
                ...item,
                question: {
                  ...item.question,
                  prompt: item.question.prompt.replace("</u>", ""),
                },
              }
            : item,
        ),
      })),
    };
    const sheet = weeklySheet({
      name: "김가온",
      week: broken,
      view: "student",
      all: false,
    });
    expect(sheet.underline).toBe("2번: 시작 · 끝 표기가 맞지 않음");
  });
});

describe("은행 지문의 문항", () => {
  /** 독해 묶음을 은행 지문의 것으로 — 글에 밑줄 표시가 들어 있다 */
  const withBank = (only = false): WeeklyWrongWeek => {
    const week = weeklySheetWeek("weekly");
    const bank = {
      ...week.steps.at(-1)!,
      bank: true as const,
      passage: "The otter ①<u>sleeps</u> on its back.",
    };
    return {
      ...week,
      steps: only ? [bank] : [...week.steps.slice(0, -1), bank],
    };
  };

  it("종이에 싣지 않고 몇 개를 뺐는지 알린다 — 나머지의 번호는 1번부터 잇는다", async () => {
    await open("weekly", withBank());
    expect(numbersIn(strip())).toEqual(["1", "2"]);
    expect(strip()).not.toHaveTextContent("The otter");
    expect(
      screen.getByText(/은행 지문의 문항 3개는 종이에 싣지 않습니다/),
    ).toBeVisible();
    expect(printButton()).toBeEnabled();
  });

  it("은행 문항뿐인 주는 인쇄가 막히고, «남은 문항이 없다»고 하지 않는다", async () => {
    await open("weekly", withBank(true));
    expect(pagesIn(strip())).toHaveLength(0);
    expect(printButton()).toBeDisabled();
    expect(
      screen.getByText(/은행 지문의 문항 3개는 종이에 싣지 않습니다/),
    ).toBeVisible();
    expect(screen.queryByText(/남은 문항이 없습니다/)).toBeNull();
  });
});

describe("주간 오답 화면의 단추", () => {
  it("시연 화면에서 주마다 A4 단추가 서고, 오답이 없는 주는 막힌 채 까닭이 보인다", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => {
        throw new Error("시연 화면은 서버를 부르지 않습니다.");
      }),
    );
    render(<ReadingTeacherDevClient today="2026-12-23" />);
    fireEvent.click(
      await screen.findByRole("button", {
        name: "3주차 지문 — 개구리 · 도서관 열기",
      }),
    );
    fireEvent.click(
      await screen.findByRole("button", { name: "최마루 답 보기" }),
    );
    await screen.findByRole("button", { name: "판정 저장" });
    fireEvent.click(screen.getByRole("button", { name: "주간 오답" }));
    const button = await screen.findByRole("button", {
      name: "12-21 ~ 12-27 A4",
    });
    expect(screen.getAllByRole("button", { name: /A4$/ })).toHaveLength(4);
    const empty = screen.getByRole("button", { name: "12-14 ~ 12-20 A4" });
    expect(empty).toBeDisabled();
    expect(empty).toHaveAccessibleDescription("오답 없음");
    fireEvent.click(button);
    const dialog = await screen.findByRole("dialog", { name: "주간 오답 A4" });
    await waitFor(() => expect(strip()).toHaveAttribute("aria-busy", "false"));
    expect(within(dialog).getAllByText(/최마루/).length).toBeGreaterThan(0);
    vi.unstubAllGlobals();
  });
});
