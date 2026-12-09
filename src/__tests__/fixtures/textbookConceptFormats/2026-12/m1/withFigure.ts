import type { Draft } from "../../../../../../scripts/textbook-formats/schema";
import book from "./book.json";
import dialogue from "./dialogue.json";
import lecture from "./lecture.json";

export const primeArraySpec = {
  version: 2,
  canvas: { width: 240, height: 166 },
  points: {
    A: [60, 10],
    B: [180, 10],
    C: [180, 130],
    D: [60, 130],
    E: [100, 10],
    F: [100, 130],
    G: [140, 10],
    H: [140, 130],
    I: [60, 50],
    J: [180, 50],
    K: [60, 90],
    L: [180, 90],
  },
  segments: {
    AB: ["A", "B"],
    BC: ["B", "C"],
    CD: ["C", "D"],
    DA: ["D", "A"],
    EF: ["E", "F"],
    GH: ["G", "H"],
    IJ: ["I", "J"],
    KL: ["K", "L"],
  },
  dimensions: { top: { points: ["D", "C"], label: "3", side: "left" } },
  regions: {
    area: {
      boundary: [
        { seg: ["A", "B"] },
        { seg: ["B", "C"] },
        { seg: ["C", "D"] },
        { seg: ["D", "A"] },
      ],
      fill: "#e1edf7",
    },
  },
};

export function conceptManuscriptWithFigure(): Draft {
  const draft = structuredClone({
    dialogue: dialogue.sections["01-01"].turns,
    lecture: lecture.sections["01-01"].blocks,
    book: book.sections["01-01"].blocks,
  }) as Draft;
  draft.figures = [
    {
      id: "f1",
      size: "small",
      request: "$9=3\\times3$을 정사각형 칸으로 보여 준다.",
      alt: "한 줄에 세 칸씩 세 줄로 놓인 아홉 칸",
      spec: primeArraySpec,
    },
  ];
  const dialogueBoard = draft.dialogue.find(({ kind }) => kind === "board")!;
  dialogueBoard.figure = "f1";
  const lectureBoard = draft.lecture.find((block) => block.kind === "board");
  if (lectureBoard?.kind !== "board")
    throw new Error("강의 판서가 필요합니다.");
  lectureBoard.figure = "f1";
  draft.book.splice(7, 0, {
    kind: "figure",
    blockId: "b-figure",
    lessonTitle: "소수와 합성수",
    covers: [],
    ref: "f1",
    caption: "$9=3\\times3$을 나타낸 그림",
  });
  return draft;
}
