import { describe, expect, it } from "vitest";
import type { StudioProblem } from "@/components/unified/types";
import type { StudioCrop } from "@/components/unified/studioHelpers";
import {
  dropOffset,
  isSourceOrdered,
  moveWorksheetItem,
  sortBySourceOrder,
  worksheetRowLabel,
} from "@/components/unified/worksheetOrder";

function crop(sourceId: string, sourceLabel: string, page: number): StudioCrop {
  return {
    id: `${sourceId}-${page}`,
    sourceId,
    sourceLabel,
    page,
    rect: { x: 0, y: 0, width: 1, height: 1 },
    image: "data:image/png;base64,AA==",
    content: "",
    answer: "",
    solution: "",
    level: "secondary",
    grade: "중2",
    mode: "image",
    added: true,
  };
}

function problem(
  id: string,
  options: {
    sourceId?: string;
    sourceLabel?: string;
    page?: number;
    number?: number;
    section?: string;
  } = {},
): StudioProblem {
  const studioCrop =
    options.page === undefined
      ? undefined
      : crop(
          options.sourceId ?? "source-a",
          options.sourceLabel ?? "[경신중] (원본).pdf",
          options.page,
        );
  return {
    id,
    content: "",
    answer: "",
    solution: "",
    grade: "중2",
    chapter: "",
    section: options.section ?? "",
    difficulty: "",
    problemCode: "",
    figureUrls: [],
    figureSvg: null,
    figureDims: [],
    figureSourceMm: [],
    ...(studioCrop ? { studioCrop } : {}),
    ...(options.number === undefined
      ? {}
      : {
          ocr: {
            number: options.number,
            blocks: [],
            choiceGroups: [],
            subQuestions: [],
            confidence: "high" as const,
            choicesLayout: "auto" as const,
            bodyMissing: false,
            choicesMissing: false,
          },
        }),
    ...(options.sourceLabel === undefined && options.page === undefined
      ? {}
      : {
          sourceLabel: `${options.sourceLabel ?? "[경신중] (원본).pdf"} · ${options.page}쪽`,
        }),
  };
}

describe("문제 순서 칸의 이름", () => {
  it("원본 쪽과 인쇄된 번호만 보여 준다", () => {
    const label = worksheetRowLabel(problem("a", { page: 3, number: 7 }));
    expect(label.text).toBe("3쪽 7번");
  });
  it("파일 이름은 글자로 두지 않고 title 에만 남긴다", () => {
    const label = worksheetRowLabel(
      problem("a", { sourceLabel: "[경신중][2][25-2-중간].pdf", page: 1 }),
    );
    expect(label.text).not.toContain(".pdf");
    expect(label.title).toContain("[경신중][2][25-2-중간].pdf");
  });
  it("문자 인식 전이라 번호를 모르면 쪽만 쓴다 — 번호를 지어내지 않는다", () => {
    const label = worksheetRowLabel(problem("a", { page: 12 }));
    expect(label.text).toBe("12쪽");
  });
  it("원본 쪽이 없는 문제은행 문항은 지금처럼 단원명을 쓴다", () => {
    const label = worksheetRowLabel(problem("a", { section: "일차방정식" }));
    expect(label.text).toBe("일차방정식");
  });
  it("아무 이름도 없으면 «가져온 문제»로 둔다", () => {
    expect(worksheetRowLabel(problem("a")).text).toBe("가져온 문제");
  });
});

describe("원본 차례로 되돌리기", () => {
  it("한 파일 안에서는 쪽·번호 차례로 세운다", () => {
    const list = [
      problem("c", { page: 2, number: 1 }),
      problem("a", { page: 1, number: 3 }),
      problem("b", { page: 1, number: 10 }),
    ];
    expect(sortBySourceOrder(list).map((p) => p.id)).toEqual(["a", "b", "c"]);
  });
  it("파일이 섞여 있으면 파일끼리 묶고 처음 나온 파일을 앞에 둔다", () => {
    const list = [
      problem("b1", { sourceId: "b", page: 2, number: 1 }),
      problem("a2", { sourceId: "a", page: 1, number: 2 }),
      problem("a1", { sourceId: "a", page: 1, number: 1 }),
      problem("b0", { sourceId: "b", page: 1, number: 9 }),
    ];
    expect(sortBySourceOrder(list).map((p) => p.id)).toEqual([
      "b0",
      "b1",
      "a1",
      "a2",
    ]);
  });
  it("원본 자리를 모르는 문항은 지금 자리를 지킨다", () => {
    const list = [
      problem("bank1", { section: "일차방정식" }),
      problem("s2", { page: 2, number: 1 }),
      problem("s1", { page: 1, number: 1 }),
      problem("bank2", { section: "부등식" }),
    ];
    expect(sortBySourceOrder(list).map((p) => p.id)).toEqual([
      "bank1",
      "s1",
      "s2",
      "bank2",
    ]);
  });
  it("번호를 모르는 문항은 같은 쪽 안에서 지금 차례를 지킨다", () => {
    const list = [
      problem("y", { page: 1 }),
      problem("x", { page: 1 }),
      problem("z", { page: 1, number: 4 }),
    ];
    expect(sortBySourceOrder(list).map((p) => p.id)).toEqual(["y", "x", "z"]);
  });
  it("두 번 눌러도 결과가 같다", () => {
    const list = [
      problem("c", { page: 3, number: 1 }),
      problem("a", { page: 1, number: 1 }),
      problem("b", { page: 2, number: 1 }),
    ];
    const once = sortBySourceOrder(list);
    expect(sortBySourceOrder(once)).toEqual(once);
  });
  it("이미 원본 차례이면 그렇다고 답한다", () => {
    const ordered = [
      problem("a", { page: 1, number: 1 }),
      problem("b", { page: 2, number: 1 }),
    ];
    expect(isSourceOrdered(ordered)).toBe(true);
    expect(isSourceOrdered([ordered[1], ordered[0]])).toBe(false);
  });
  it("빈 목록과 한 문항은 이미 원본 차례다", () => {
    expect(isSourceOrdered([])).toBe(true);
    expect(isSourceOrdered([problem("a", { page: 9, number: 2 })])).toBe(true);
  });
});

/*
 * 「문제 순서」의 옮기기 — ↑ ↓ 단추와 끌어 놓기가 같은 함수(`move(index, offset)`)를 부른다(원장님 2026-12-08
 * «문제 순서를 드래그드랍으로 이동 가능하게»). ±1 은 이웃과 맞바꾸기와 같고, 더 먼 칸은 사이 문항을 한 칸씩 민다.
 */
describe("moveWorksheetItem — 한 문항을 몇 칸 옮긴다", () => {
  const list = ["a", "b", "c", "d"];
  it("±1 은 이웃과 맞바꾸기와 같다", () => {
    expect(moveWorksheetItem(list, 1, 1)).toEqual(["a", "c", "b", "d"]);
    expect(moveWorksheetItem(list, 1, -1)).toEqual(["b", "a", "c", "d"]);
  });
  it("먼 칸은 사이 문항을 한 칸씩 민다 — 맞바꾸지 않는다", () => {
    expect(moveWorksheetItem(list, 0, 2)).toEqual(["b", "c", "a", "d"]);
    expect(moveWorksheetItem(list, 3, -3)).toEqual(["d", "a", "b", "c"]);
  });
  it("제자리 · 범위 밖이면 받은 목록을 그대로 돌려준다(바뀐 것이 없다)", () => {
    expect(moveWorksheetItem(list, 2, 0)).toBe(list);
    expect(moveWorksheetItem(list, 0, -1)).toBe(list);
    expect(moveWorksheetItem(list, 3, 1)).toBe(list);
    expect(moveWorksheetItem(list, 9, -1)).toBe(list);
  });
  it("받은 목록은 건드리지 않는다", () => {
    moveWorksheetItem(list, 0, 3);
    expect(list).toEqual(["a", "b", "c", "d"]);
  });
});

describe("dropOffset — 끌어 놓은 자리를 옮길 칸 수로", () => {
  it("아래 문항의 뒤에 놓으면 그 자리까지 내려간다", () => {
    // [a b c d] 에서 a 를 c 뒤로 → [b c a d] — a 는 두 칸 내려간다
    expect(dropOffset(0, 2, true)).toBe(2);
    expect(dropOffset(0, 2, false)).toBe(1);
  });
  it("위 문항의 앞에 놓으면 그 자리까지 올라간다", () => {
    expect(dropOffset(3, 0, false)).toBe(-3);
    expect(dropOffset(3, 0, true)).toBe(-2);
  });
  it("제 앞 · 제 뒤 틈에 놓으면 할 일이 없다", () => {
    expect(dropOffset(2, 2, false)).toBeNull();
    expect(dropOffset(2, 2, true)).toBeNull();
    expect(dropOffset(2, 1, true)).toBeNull();
    expect(dropOffset(2, 3, false)).toBeNull();
  });
  it("옮긴 결과가 놓은 자리와 같다", () => {
    const list = ["a", "b", "c", "d", "e"];
    for (let from = 0; from < list.length; from++)
      for (let target = 0; target < list.length; target++)
        for (const after of [false, true]) {
          const offset = dropOffset(from, target, after);
          if (offset === null) continue;
          const next = moveWorksheetItem(list, from, offset);
          const anchor = list[target];
          const moved = list[from];
          expect(next.indexOf(moved) - next.indexOf(anchor)).toBe(
            after ? 1 : -1,
          );
        }
  });
});
