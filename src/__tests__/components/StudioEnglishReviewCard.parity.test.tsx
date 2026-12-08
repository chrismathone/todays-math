/**
 * 오늘 영어 «문제 추출» ③ 카드 — 수학 카드(`StudioReviewPane` 의 `ReviewCard`)에 있는데 영어에 없던 것(2026-12-08 원장님 «수학의
 * 기능 중에 가져오지 않은 기능이 여전히 있는지 … 가져와서 사용할 수 있는 건 전부 가져와서»). 같은 부품 · 같은 꼴이다.
 *  ⑴ AI 경고 줄 — 도형 AI 가 영어 크롭에도 `aiWarnings` 를 쓴다. 읽기 경고와 같은 문장은 한 번.
 *  ⑵ 문제 유형 — 머리에 «객관식» · «유형 미확인», «내용 수정»에서 고친다(② 의 «문제 유형» 칸과 같은 값 `questionType`).
 *  ⑶ 문제 번호(이름) — «내용 수정»에서 머리의 번호 칸으로. 묶은 문항은 작업에(`onRename`), 손으로 그린 문항은 크롭에.
 *  ⑷ 고치는 동안에도 도형을 보고 눌러 고친다 — 고친 도형은 저장할 때 같이 들어간다(취소하면 버린다).
 */
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import StudioReviewPane from "@/components/unified/StudioReviewPane";
import type { StudioReviewEnglish } from "@/components/unified/StudioEnglishReviewCard";
import { studioEnglishPartsSignature } from "@/components/unified/studioEnglishExtract";
import type {
  StudioCrop,
  StudioEnglishPart,
  StudioFigure,
} from "@/components/unified/studioHelpers";
import type { EnglishExtractQuestionFields } from "@/contracts/englishExtract.contract";

afterEach(cleanup);

const svg =
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="40" height="60"/></svg>';
const raster = "data:image/png;base64,b3JpZ2luYWw=";
const part: StudioEnglishPart = {
  key: '["yj",1]#r1',
  sourceId: "yj",
  page: 1,
  rect: { x: 0.1, y: 0.1, width: 0.4, height: 0.3 },
  role: "own",
};
const fields = (
  patch: Partial<EnglishExtractQuestionFields> = {},
): EnglishExtractQuestionFields => ({
  prompt: "다음 도표의 내용과 일치하지 않는 것은?",
  points: 2.5,
  given: "",
  passage: "The graph shows weekly reading time.",
  notes: [],
  options: ["a", "b", "c", "d", "e"],
  optionHeader: null,
  figure: null,
  warnings: [],
  ...patch,
});
const figure: StudioFigure = {
  id: "figure-1",
  rect: { x: 0, y: 0, width: 1, height: 1 },
  image: `data:image/svg+xml,${encodeURIComponent(svg)}`,
  svg,
  originalImage: raster,
};

function englishCrop(patch: Partial<StudioCrop> = {}, key?: string) {
  return {
    id: "english-1",
    sourceId: "yj",
    sourceLabel: "영진고.pdf",
    page: 1,
    rect: part.rect,
    image: raster,
    content: "",
    answer: "",
    solution: "",
    level: "secondary",
    grade: "고1",
    mode: "image",
    english: {
      ...(key ? { key } : {}),
      label: "25",
      groupKeys: [],
      parts: [part],
      read: {
        fields: fields(),
        parts: studioEnglishPartsSignature([part]),
      },
    },
    ...patch,
  } satisfies StudioCrop;
}

function setup(
  crop: StudioCrop,
  {
    english = {},
    others = [],
  }: { english?: Partial<StudioReviewEnglish>; others?: StudioCrop[] } = {},
) {
  const onUpdate = vi.fn();
  const onEditFigure = vi.fn();
  const review: StudioReviewEnglish = {
    headLabel: () => "[1~2]",
    headUsers: () => [],
    onSaveHead: vi.fn(),
    figureAvailable: true,
    ...english,
  };
  const pane = (crop: StudioCrop) => (
    <StudioReviewPane
      crops={[crop]}
      allCrops={[crop, ...others]}
      activeId={crop.id}
      original={raster}
      page={1}
      jobs={[]}
      figureJobs={[]}
      available
      onSelect={vi.fn()}
      onUpdate={onUpdate}
      onRun={vi.fn()}
      onCancel={vi.fn()}
      onRetry={vi.fn()}
      onCrop={vi.fn()}
      onEditFigure={onEditFigure}
      onRetryPage={vi.fn()}
      onRenderFigure={vi.fn()}
      onCancelFigure={vi.fn()}
      english={review}
    />
  );
  const { rerender } = render(pane(crop));
  return {
    user: userEvent.setup(),
    onUpdate,
    onEditFigure,
    review,
    /** 부모가 크롭을 바꿔 다시 그린다(뒤에서 끝난 SVG 생성 같은) */
    update: (next: StudioCrop) => rerender(pane(next)),
  };
}
const card = () => screen.getByRole("article");

describe("⑴ AI 경고 줄 — 수학 카드와 같은 꼴", () => {
  it("도형 AI 의 경고를 카드에 · 읽기 경고와 같은 문장은 한 번 · 지운 꼴(원본 대조)은 안 보인다", () => {
    setup(
      englishCrop({
        aiWarnings: [
          "도형 축 눈금을 원본과 대조해 주세요.",
          "밑줄이 흐립니다.",
          "원본 대조 확인 필요 — 옛 초안",
        ],
        english: {
          label: "25",
          groupKeys: [],
          parts: [part],
          read: {
            fields: fields({ warnings: ["밑줄이 흐립니다."] }),
            parts: studioEnglishPartsSignature([part]),
          },
        },
      }),
    );
    expect(
      within(card()).getAllByText("도형 축 눈금을 원본과 대조해 주세요."),
    ).toHaveLength(1);
    expect(within(card()).getAllByText("밑줄이 흐립니다.")).toHaveLength(1);
    expect(within(card()).queryByText(/원본 대조 확인 필요/)).toBeNull();
  });

  it("고치는 동안에도 AI 경고는 남는다(수학 카드와 같다)", async () => {
    const { user } = setup(
      englishCrop({ aiWarnings: ["도형 축 눈금을 원본과 대조해 주세요."] }),
    );
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    expect(
      within(card()).getByText("도형 축 눈금을 원본과 대조해 주세요."),
    ).toBeInTheDocument();
  });
});

describe("⑵ 문제 유형 — 머리에 보이고 «내용 수정»에서 고친다", () => {
  it("유형이 없으면 «유형 미확인», 있으면 그 이름", () => {
    setup(englishCrop());
    expect(within(card()).getByText("유형 미확인")).toBeInTheDocument();
    cleanup();
    setup(englishCrop({ questionType: "multiple-choice" }));
    expect(within(card()).getByText("객관식")).toBeInTheDocument();
  });

  it("고쳐 저장하면 ② 의 «문제 유형»과 같은 값(questionType)이 바뀐다", async () => {
    const { user, onUpdate } = setup(englishCrop());
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    await user.selectOptions(
      screen.getByRole("combobox", { name: "문제 유형" }),
      "서술형",
    );
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0]![1]).toEqual({ questionType: "descriptive" });
  });

  it("아무것도 안 고치고 저장하면 크롭을 건드리지 않는다(판이 안 오른다)", async () => {
    const { user, onUpdate } = setup(
      englishCrop({ questionType: "multiple-choice" }),
    );
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onUpdate).not.toHaveBeenCalled();
  });
});

describe("⑶ 문제 번호 — 수학 카드의 번호 칸과 같은 자리", () => {
  it("손으로 그린 문항(«번호 없음»)은 번호를 적어 저장하면 크롭 이름이 된다", async () => {
    const { user, onUpdate } = setup(
      englishCrop({
        english: {
          label: "",
          groupKeys: [],
          parts: [part],
          read: {
            fields: fields(),
            parts: studioEnglishPartsSignature([part]),
          },
        },
      }),
    );
    expect(
      screen.getByRole("article", { name: "번호 없음 인식 결과" }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    const input = screen.getByRole("textbox", { name: "문제 번호" });
    expect(input).toHaveValue("");
    await user.type(input, "서술형3");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0]![1].english.label).toBe("서술형 3");
    // 읽은 칸은 그대로 간다
    expect(onUpdate.mock.calls[0]![1].english.read.fields.prompt).toBe(
      "다음 도표의 내용과 일치하지 않는 것은?",
    );
  });

  it("꼴이 틀리거나 같은 번호면 «저장»이 꺼지고 그 까닭을 말한다", async () => {
    const other = { ...englishCrop(), id: "english-2" };
    other.english = { ...other.english, label: "7" };
    const { user } = setup(englishCrop(), {
      others: [other],
      english: {
        renameReason: (_crop, raw) =>
          raw.trim() === "7" ? "같은 번호의 문제가 이미 있습니다." : null,
      },
    });
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    const input = screen.getByRole("textbox", { name: "문제 번호" });
    await user.clear(input);
    await user.type(input, "셋째");
    const save = screen.getByRole("button", { name: "저장" });
    expect(save).toBeDisabled();
    expect(save).toHaveAttribute(
      "title",
      "번호는 «3» 이나 «서술형 1» 처럼 적어 주세요.",
    );
    expect(input).toHaveAttribute("aria-invalid", "true");
    await user.clear(input);
    await user.type(input, "7");
    expect(save).toBeDisabled();
    expect(save).toHaveAttribute("title", "같은 번호의 문제가 이미 있습니다.");
    await user.clear(input);
    await user.type(input, "8");
    expect(save).toBeEnabled();
  });

  it("묶은 문항은 번호를 작업에 적는다(onRename) — 크롭 이름을 직접 바꾸지 않는다", async () => {
    const onRename = vi.fn();
    const { user, onUpdate } = setup(englishCrop({}, '["yj",1]#r1'), {
      english: { onRename, renameReason: () => null },
    });
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    const input = screen.getByRole("textbox", { name: "문제 번호" });
    expect(input).toHaveValue("25");
    await user.clear(input);
    await user.type(input, "026");
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onRename).toHaveBeenCalledWith(
      expect.objectContaining({ id: "english-1" }),
      "26",
    );
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("묶은 문항인데 번호를 적을 곳(onRename)이 없으면 번호 칸을 세우지 않는다", async () => {
    const { user } = setup(englishCrop({}, '["yj",1]#r1'));
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    expect(screen.queryByRole("textbox", { name: "문제 번호" })).toBeNull();
  });
});

describe("⑷ 고치는 동안에도 도형을 보고 고친다 — 수학 카드와 같은 부품", () => {
  it("«내용 수정» 중에도 도형이 보이고, 누르면 편집기가 고친 도형을 돌려받는다 — 저장하면 같이 들어간다", async () => {
    const crop = englishCrop({ figures: [figure] });
    const { user, onUpdate, onEditFigure } = setup(crop);
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    const preview = within(card()).getByRole("button", {
      name: /^그림 1 편집/,
    });
    await user.click(preview);
    expect(onEditFigure).toHaveBeenCalledTimes(1);
    const [target, opened, onApply] = onEditFigure.mock.calls[0]!;
    expect(target.id).toBe(crop.id);
    expect(opened).toBe(figure);
    expect(typeof onApply).toBe("function");
    const edited: StudioFigure = { ...figure, svg: svg.replace("40", "50") };
    onApply(edited);
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(onUpdate.mock.calls[0]![1]).toEqual({ figures: [edited] });
  });

  it("고치는 동안 뒤에서 끝난 다른 도형의 SVG 는 옛것으로 덮지 않는다 — 고친 도형만 바꿔 넣는다", async () => {
    const second: StudioFigure = { ...figure, id: "figure-2", svg: undefined };
    const crop = englishCrop({ figures: [figure, second] });
    const { user, onUpdate, onEditFigure, update } = setup(crop);
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    await user.click(
      within(card()).getByRole("button", { name: /^그림 1 편집/ }),
    );
    const edited: StudioFigure = { ...figure, svg: svg.replace("40", "50") };
    onEditFigure.mock.calls[0]![2](edited);
    const rendered: StudioFigure = { ...second, svg };
    update({ ...crop, figures: [figure, rendered] });
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onUpdate.mock.calls[0]![1]).toEqual({
      figures: [edited, rendered],
    });
  });

  it("도형을 고치지 않았으면 도형 칸을 보내지 않는다", async () => {
    const crop = englishCrop({ figures: [figure] });
    const { user, onUpdate, update } = setup(crop);
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    update({ ...crop, figures: [{ ...figure, svg: "<svg/>" }] });
    await user.selectOptions(
      screen.getByRole("combobox", { name: "문제 유형" }),
      "객관식",
    );
    await user.click(screen.getByRole("button", { name: "저장" }));
    expect(onUpdate.mock.calls[0]![1]).toEqual({
      questionType: "multiple-choice",
    });
  });

  it("취소하면 고친 도형을 버린다", async () => {
    const crop = englishCrop({ figures: [figure] });
    const { user, onUpdate, onEditFigure } = setup(crop);
    await user.click(screen.getByRole("button", { name: "내용 수정" }));
    await user.click(
      within(card()).getByRole("button", { name: /^그림 1 편집/ }),
    );
    onEditFigure.mock.calls[0]![2]({ ...figure, svg: "<svg/>" });
    await user.click(screen.getByRole("button", { name: "취소" }));
    expect(onUpdate).not.toHaveBeenCalled();
  });

  it("고치지 않을 때는 지금처럼 바로 편집기를 연다(돌려받는 함수 없음)", async () => {
    const crop = englishCrop({ figures: [figure] });
    const { user, onEditFigure } = setup(crop);
    await user.click(
      within(card()).getByRole("button", { name: /^그림 1 편집/ }),
    );
    const [target, opened, onApply] = onEditFigure.mock.calls[0]!;
    expect(target).toBe(crop);
    expect(opened).toBe(figure);
    expect(onApply).toBeUndefined();
  });
});
