/**
 * 영어 «문제 추출» ④ 양식 구성 · 출력(2026-12-08 원장님 «수학과 동일한 프로그래스»). 수학 ④ 의 `WorksheetEditor` 를
 * 영어 렌더러로 감싸 띄운다(`EnglishExamOutput` 본보기). 단계 띠는 수학 ④ 그대로, 지면에 영어 문항이 그려진다.
 */
import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import EnglishExtractOutput, {
  ENGLISH_EXTRACT_PRINT_DEFAULT,
} from "@/components/english/EnglishExtractOutput";
import SheetTagPicker from "@/components/unified/print/SheetTagPicker";
import { TEMPLATES } from "@/components/unified/print/settings";
import type { StudioProblem } from "@/components/unified/types";
import { accountSaveStatusText } from "@/components/unified/accountSaveStatus";
import {
  englishExtractFigureSample,
  englishExtractSample,
  withEnglishExtractSolutions,
} from "../fixtures/englishExtractSheet";
import { box, drag } from "../helpers/reorderPointer";

vi.mock("@/components/unified/print/useMeasuredPages", () => ({
  useMeasuredPages: (_template: unknown, problems: unknown[]) => ({
    pages: problems.length
      ? [
          {
            indices: problems.map((_, index) => index),
            scales: problems.map(() => 1),
          },
        ]
      : [],
    ready: true,
    layoutError: false,
    fontError: false,
    fontStyle: {},
    measureNode: null,
  }),
}));

beforeEach(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      disconnect() {}
    },
  );
  Element.prototype.scrollTo = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

function open(
  picked: StudioProblem[] = englishExtractSample(),
  extra: Partial<Parameters<typeof EnglishExtractOutput>[0]> = {},
) {
  const props = {
    picked,
    onReorder: vi.fn(),
    onRemove: vi.fn(),
    print: ENGLISH_EXTRACT_PRINT_DEFAULT,
    onTitleChange: vi.fn(),
    onOptionsChange: vi.fn(),
    onMetaChange: vi.fn(),
    cropCount: 29,
    onGoToStep: vi.fn(),
    ...extra,
  };
  const view = render(<EnglishExtractOutput {...props} />);
  const paper = view.container.querySelector<HTMLElement>(
    "[data-mathgen-document]",
  )!;
  return { ...props, ...view, paper };
}

describe("영어 ④ — 수학 ④ 그대로", () => {
  it("단계 띠는 수학 ④ 와 같다 — «2 문항 검토»는 영어판 작업실 ③ 으로", () => {
    const { onGoToStep } = open();
    const steps = within(
      screen.getByRole("navigation", { name: "제작 단계 이동" }),
    );
    expect(
      steps.getAllByRole("button").map((button) => button.textContent),
    ).toEqual(["1 범위 설정", "2 문항 검토 29", "3 양식 구성·출력 4"]);
    fireEvent.click(steps.getByRole("button", { name: /2 문항 검토/ }));
    expect(onGoToStep).toHaveBeenCalledWith("review");
    fireEvent.click(steps.getByRole("button", { name: "1 범위 설정" }));
    expect(onGoToStep).toHaveBeenLastCalledWith("upload");
    expect(
      screen.getByRole("heading", { level: 1, name: "시험지 만들기" }),
    ).toBeInTheDocument();
  });

  it("«시험 종류»는 여섯 양식의 문제지와 정답지 머리에 모두 찍힌다 — 없으면 생략한다", () => {
    for (const { value: template } of TEMPLATES)
      for (const tag of ["단원TEST", null] as const) {
        const { paper } = open(
          withEnglishExtractSolutions(englishExtractSample()),
          {
            print: {
              ...ENGLISH_EXTRACT_PRINT_DEFAULT,
              options: {
                ...ENGLISH_EXTRACT_PRINT_DEFAULT.options,
                template,
                showAnswers: true,
              },
            },
            builder: {
              headerTitle: "시험지 만들기",
              sheetTag: tag,
              settingsSlots: {
                metaTop: <SheetTagPicker value={tag} onChange={vi.fn()} />,
              },
            },
          },
        );
        const heads = [...paper.querySelectorAll("[data-print-header]")];
        const marks = [...paper.querySelectorAll("[data-exam-type]")];
        expect(heads.length).toBeGreaterThan(0);
        expect(marks.map((mark) => mark.textContent)).toEqual(
          tag ? heads.map(() => tag) : [],
        );
        const pick = within(screen.getByRole("group", { name: "시험 종류" }));
        expect(
          pick.getByRole("button", { name: tag ?? "없음" }),
        ).toHaveAttribute("aria-pressed", "true");
        cleanup();
      }
    // «문제 추출» ④ 에는 세우지 않는다 — 수학 ④ 와 같다
    open();
    expect(screen.queryByRole("group", { name: "시험 종류" })).toBeNull();
  });

  it("해설을 만든 문항이 있으면 수학과 같은 «정답 · 해설지 포함» · «빠른 정답만» 칸이 선다(2026-12-08 해설 생성)", () => {
    const { onOptionsChange } = open(
      withEnglishExtractSolutions(englishExtractSample()),
    );
    const include = screen.getByRole("checkbox", {
      name: /정답 · 해설지 포함/,
    });
    expect(include).not.toBeChecked();
    fireEvent.click(include);
    expect(onOptionsChange).toHaveBeenCalledWith({ showAnswers: true });
    cleanup();
    open(withEnglishExtractSolutions(englishExtractSample()), {
      print: {
        ...ENGLISH_EXTRACT_PRINT_DEFAULT,
        options: {
          ...ENGLISH_EXTRACT_PRINT_DEFAULT.options,
          showAnswers: true,
        },
      },
    });
    expect(
      screen.getByRole("checkbox", { name: /빠른 정답만/ }),
    ).toBeInTheDocument();
  });

  it("인쇄 · HWPX · PDF 는 수학과 같은 단추 — 해설이 없으면 정답 · 해설 칸이 없다 · 수학 초안 저장 · 문제은행 길은 없다", () => {
    open();
    for (const name of [/인쇄 \/ PDF 저장/, "HWPX 내보내기", "PDF 내려받기"])
      expect(screen.getByRole("button", { name })).toBeEnabled();
    expect(screen.queryByText("정답 · 해설")).toBeNull();
    expect(
      screen.queryByRole("checkbox", { name: /정답 · 해설지 포함/ }),
    ).toBeNull();
    expect(screen.queryByRole("button", { name: /작업 저장/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /문제 더 담기/ })).toBeNull();
    expect(
      screen.queryByRole("button", { name: /작업 파일 내보내기/ }),
    ).toBeNull();
  });

  it("지면에 영어 문항이 그려진다 — 머리 한 번 · `$15` 는 수식이 아니다 · 그림 모드는 <img>", () => {
    const { paper } = open();
    const text = paper.textContent ?? "";
    expect(text.split("[1~2] 다음 글을 읽고, 물음에 답하시오.")).toHaveLength(
      2,
    );
    expect(text.split("Lions kept away from the farm")).toHaveLength(2);
    expect(text).toContain("Each light cost about $15.");
    expect(paper.querySelector(".katex")).toBeNull();
    expect(
      paper.querySelectorAll("[data-english-extract-question]"),
    ).toHaveLength(3);
    const images = paper.querySelectorAll("img");
    expect(images).toHaveLength(1);
    expect(images[0]!.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
    // 밑줄은 <u> — HWPX 가 `closest("u")` 로 밑줄을 옮긴다
    expect(
      Array.from(paper.querySelectorAll("u")).map((u) => u.textContent),
    ).toEqual(["would", "NOT", "moving"]);
    // 주어진 문장 상자 — HWPX 는 계산된 테두리를 상자로 옮긴다
    const given = paper.querySelector<HTMLElement>(
      "[data-english-extract-given]",
    )!;
    expect(getComputedStyle(given).borderTopStyle).toBe("solid");
    expect(getComputedStyle(given).borderTopWidth).toBe("1px");
    // 문단은 <p> 하나씩 — HWPX 가 문단으로 옮긴다
    expect(
      Array.from(
        paper.querySelectorAll('[aria-label="지문"] p'),
        (p) => p.textContent,
      ),
    ).toEqual([
      "(A) The first paragraph begins here, and it ends here.",
      "(B) W: Hi.\nM: Hello.\nW: Did you bring the ( ① ) tickets?",
    ]);
  });

  it("«문제 배치» 에 «문제 이어 싣기» — 단 사이 구분선 오른쪽에 같은 줄 · 기본 켜짐 · 끄면 옵션으로 알린다", () => {
    const { onOptionsChange } = open(englishExtractSample(), {
      print: {
        ...ENGLISH_EXTRACT_PRINT_DEFAULT,
        options: { ...ENGLISH_EXTRACT_PRINT_DEFAULT.options, columns: 2 },
      },
    });
    const flow = screen.getByRole("checkbox", { name: "문제 이어 싣기" });
    const divider = screen.getByRole("checkbox", { name: "단 사이 구분선" });
    expect(flow).toBeChecked();
    expect(flow.closest("label")!.parentElement).toBe(
      divider.closest("label")!.parentElement,
    );
    fireEvent.click(flow);
    expect(onOptionsChange).toHaveBeenCalledWith({ englishFlow: false });
  });

  it("영어 글 모드 문항이 하나도 없는 지면(그림 모드만)에서는 «문제 이어 싣기» 가 없다", () => {
    const figureOnly = englishExtractSample().filter(
      (problem) => problem.englishExtract?.mode === "image",
    );
    expect(figureOnly.length).toBeGreaterThan(0);
    open(figureOnly);
    expect(
      screen.queryByRole("checkbox", { name: "문제 이어 싣기" }),
    ).toBeNull();
  });

  it("문제 순서 칸은 원본 자리 «1쪽 3번»으로, 빼기는 담은 목록의 그 문항을 돌려준다", () => {
    const picked = englishExtractSample();
    const { onRemove, onReorder } = open(picked);
    fireEvent.click(screen.getByRole("tab", { name: /문제 순서/ }));
    const order = within(screen.getByRole("tabpanel", { name: /문제 순서/ }));
    expect(
      order
        .getAllByRole("listitem")
        .map((item) => item.querySelector("strong")?.textContent),
    ).toEqual(["1쪽 3번", "1쪽 4번", "1쪽 5번", "2쪽 19번"]);
    fireEvent.click(order.getByRole("button", { name: "1번 문제 빼기" }));
    expect(onRemove).toHaveBeenCalledWith(picked[0]);
    // ↑ ↓ 단추는 걷었다 — 키보드는 줄 안 단추에서 Alt+↓
    fireEvent.keyDown(order.getByRole("button", { name: "2번 문제 빼기" }), {
      key: "ArrowDown",
      altKey: true,
    });
    expect(onReorder).toHaveBeenCalledWith([
      picked[0],
      picked[2],
      picked[1],
      picked[3],
    ]);
  });

  it("문제 순서는 끌어 옮길 수 있다 — 먼 자리는 사이 문항을 민다(맞바꾸지 않는다)", () => {
    const picked = englishExtractSample();
    const { onReorder } = open(picked);
    fireEvent.click(screen.getByRole("tab", { name: /문제 순서/ }));
    const order = within(screen.getByRole("tabpanel", { name: /문제 순서/ }));
    const rows = order.getAllByRole("listitem");
    // 목록 0~300 × 0~200, 행은 34px 마다 30px 높이 — 1번 행을 3번 행(68~98)의 아래쪽 반으로(손잡이 없이 행째)
    box(rows[0].parentElement!, 0, 0, 300, 200);
    rows.forEach((row, index) => box(row, 0, index * 34, 300, index * 34 + 30));
    expect(order.queryByRole("button", { name: /끌어서 옮기기/ })).toBeNull();
    drag(rows[0], [10, 15], [10, 90]);
    expect(onReorder).toHaveBeenLastCalledWith([
      picked[1],
      picked[2],
      picked[0],
      picked[3],
    ]);
  });

  it("도표 · 그림이 있는 문항을 글로 내면 도표가 빠진다고 알린다", () => {
    const picked = englishExtractSample();
    picked[0] = {
      ...picked[0]!,
      englishExtract: {
        ...picked[0]!.englishExtract!,
        question: {
          ...picked[0]!.englishExtract!.question!,
          figure: "a chart",
        },
      },
    };
    open(picked);
    expect(screen.getByLabelText("영어 출력 확인")).toHaveTextContent(
      "1번은 도표 · 그림이 있는 문항입니다. 글로 출력하면 도표가 지면에 나오지 않습니다.",
    );
  });

  it("도표를 «내부 도형»으로 잘라 둔 문항은 지면에 도형이 실려 알리지 않는다 — 도표가 지문 위에 그려진다", () => {
    const picked = [...englishExtractSample(), ...englishExtractFigureSample()];
    open(picked);
    expect(screen.queryByLabelText("영어 출력 확인")).toBeNull();
    const chart = document.querySelector<HTMLElement>(
      '[data-english-extract-question="25"]',
    )!;
    const image = chart.querySelector<HTMLImageElement>(
      "[data-english-extract-figures] img",
    )!;
    expect(image.getAttribute("src")).toMatch(/^data:image\/svg\+xml/);
    expect(
      image.compareDocumentPosition(
        chart.querySelector('[aria-label="지문"]')!,
      ) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });
});

/**
 * 계정 저장(2026-12-08 원장님 승인 «영어 작업도 계정에» · «좌우 동일한 구성») — ④ 의 «… 에 저장» · 저장 상태 줄이
 * 수학 ④ 와 같은 부품(`WorksheetEditor`) · 같은 글자 함수(`accountSaveStatusText` — 수학 셸도 이것을 부른다)로 선다.
 */
describe("영어 ④ 의 계정 저장 — 수학 ④ 와 같은 단추 · 상태 줄", () => {
  it("상태 줄의 글자는 수학과 한 함수 — 처음 · 저장됨 · 저장 중 · 실패", () => {
    expect(accountSaveStatusText("saved", false)).toBe("작업 준비 완료");
    expect(accountSaveStatusText("saved", true)).toBe("계정에 저장됨");
    expect(accountSaveStatusText("saving", true)).toBe("계정에 저장 중…");
    expect(accountSaveStatusText("error", true)).toBe(
      "계정 저장 실패 · 다시 저장해 주세요",
    );
  });

  it("«내 시험지에 저장» · «계정에 저장됨» — 수학 ④ 와 같고, 작업 파일 내보내기는 없다", () => {
    const onSave = vi.fn();
    open(undefined, {
      onSave,
      libraryLabel: "내 시험지",
      saveStatus: accountSaveStatusText("saved", true),
    });
    const save = screen.getByRole("button", { name: "내 시험지에 저장" });
    expect(save).toBeEnabled();
    fireEvent.click(save);
    expect(onSave).toHaveBeenCalledTimes(1);
    expect(screen.getByText("계정에 저장됨")).toHaveAttribute("role", "status");
    expect(
      screen.queryByText(
        "담은 문항은 이 화면에만 둡니다. 새로 고침하면 지워집니다.",
      ),
    ).toBeNull();
    expect(
      screen.queryByRole("button", { name: /작업 파일 내보내기/ }),
    ).toBeNull();
  });

  it("학원 계정은 «우리학원 시험지에 저장»", () => {
    open(undefined, {
      onSave: vi.fn(),
      libraryLabel: "우리학원 시험지",
      saveStatus: accountSaveStatusText("saving", true),
    });
    expect(
      screen.getByRole("button", { name: "우리학원 시험지에 저장" }),
    ).toBeEnabled();
    expect(screen.getByText("계정에 저장 중…")).toHaveAttribute(
      "role",
      "status",
    );
  });

  it("빈 ④ 의 «저장한 작업 불러오기»는 영어 내 시험지로 — 그 메뉴가 없으면 세우지 않는다", () => {
    const onRestore = vi.fn();
    const first = open([], {
      onSave: vi.fn(),
      onRestore,
      libraryLabel: "내 시험지",
    });
    fireEvent.click(
      screen.getByRole("button", { name: "저장한 작업 불러오기" }),
    );
    expect(onRestore).toHaveBeenCalledTimes(1);
    expect(
      screen.getByRole("button", { name: "내 시험지에 저장" }),
    ).toBeDisabled();
    first.unmount();
    open([], { onSave: vi.fn() });
    expect(
      screen.queryByRole("button", { name: "저장한 작업 불러오기" }),
    ).toBeNull();
  });
});

/**
 * «원본 편집»(2026-12-08 원장님 «수학에서 쓸 수 있는 기능은 다 가져온다») — 수학 ④ 의 문제 순서 줄 단추 그대로.
 * 누르면 셸이 영어판 작업실 ③ 의 그 문항 카드로 돌아간다. 영어 문항은 쪽 영역에서 묶여 나와, 지금 열린 작업에 없는
 * 문항(저장한 시험지만 연 경우)은 되살릴 원본이 없다 — 단추를 끄고 까닭을 `title` 로(`studioButtonReasons`).
 */
describe("영어 ④ «원본 편집» — 수학 ④ 처럼 그 문항의 ③ 카드로", () => {
  const orderPanel = () => {
    fireEvent.click(screen.getByRole("tab", { name: /문제 순서/ }));
    return within(screen.getByRole("tabpanel", { name: /문제 순서/ }));
  };

  it("작업에 있는 문항은 «원본 편집»이 켜져 있고, 누르면 담은 목록의 그 문항을 돌려준다", () => {
    const picked = englishExtractSample();
    const onEditSource = vi.fn();
    open(picked, { onEditSource, sourceInWork: () => true });
    const order = orderPanel();
    const edit = order.getByRole("button", { name: "2번 원본 편집" });
    expect(edit).toBeEnabled();
    expect(edit).not.toHaveAttribute("title");
    fireEvent.click(edit);
    expect(onEditSource).toHaveBeenCalledWith(picked[1]);
  });

  it("작업에 없는 문항은 꺼진 단추에 까닭을 — 작업을 불러오는 중이면 그 까닭을", () => {
    const picked = englishExtractSample();
    const onEditSource = vi.fn();
    open(picked, {
      onEditSource,
      sourceInWork: (problem) =>
        problem.id === "sample-3"
          ? true
          : problem.id === "sample-4"
            ? null
            : false,
    });
    const order = orderPanel();
    expect(order.getByRole("button", { name: "1번 원본 편집" })).toBeEnabled();
    const loading = order.getByRole("button", { name: "2번 원본 편집" });
    expect(loading).toBeDisabled();
    expect(loading).toHaveAttribute("title", "자료를 불러오는 중입니다.");
    const missing = order.getByRole("button", { name: "3번 원본 편집" });
    expect(missing).toBeDisabled();
    expect(missing).toHaveAttribute(
      "title",
      "이 문제를 추출한 작업이 열려 있지 않습니다.",
    );
    fireEvent.click(missing);
    expect(onEditSource).not.toHaveBeenCalled();
  });

  it("«원본 편집»을 넘기지 않으면(견본 화면) 단추가 없다", () => {
    open();
    expect(
      orderPanel().queryByRole("button", { name: /원본 편집/ }),
    ).toBeNull();
  });
});
