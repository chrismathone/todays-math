/**
 * «확인 필요»의 까닭 — 원장님 2026-12-07 «채점에서 ? 인 경우, 왜 ? 인지 이유를 설명할 수 있게».
 * 운영의 «?» 3건이 모두 «읽은 답을 확인해야 합니다» 한 줄이었다 — 어느 칸이 왜 걸렸는지는 읽기 기록에만 있었다.
 */
import { describe, expect, it } from "vitest";
import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import { scanReviewWhy } from "@/components/concept-blank/scan/view";
import {
  SCAN_NO_MODEL_ROW_REASON,
  scanModelRowMissing,
} from "@/lib/concept-blank/scan/reviewCause";

const uuid = (n: number) =>
  `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;
type Grade = ScanSubmissionView["grades"][number];
type Read = ScanSubmissionView["readings"][number];
type Correction = ScanSubmissionView["corrections"][number];

/** 2쪽 10번 ○× (서지원 답안의 모양) — 앞에 1번 답 칸 하나 */
function sheet(
  readings: Read[],
  corrections: Correction[] = [],
): ScanSubmissionView {
  return {
    snapshot: {
      version: 1,
      sheetCode: null,
      pageCount: 2,
      pages: [
        {
          number: 1,
          form: "apply",
          questions: [{ id: "p1.q1", number: 1, prompt: "물음" }],
          slots: [
            {
              id: "p1.q1.answer",
              questionId: "p1.q1",
              kind: "answer",
              label: "최종 답 줄 전체",
            },
          ],
        },
        {
          number: 2,
          form: "ox",
          questions: [{ id: "p2.q10", number: 10, prompt: "물음" }],
          slots: [
            {
              id: "p2.q10.mark",
              questionId: "p2.q10",
              kind: "ox-mark",
              label: "○× 표시",
            },
            {
              id: "p2.q10.reason",
              questionId: "p2.q10",
              kind: "ox-reason",
              label: "까닭 줄 전체",
            },
          ],
        },
      ],
    },
    readings,
    corrections,
  } as unknown as ScanSubmissionView;
}
const read = (
  n: number,
  slotId: string,
  status: Read["status"],
  text: string,
  tags: Read["tags"] = null,
): Read => ({
  id: uuid(n),
  slotId,
  photoId: uuid(99),
  status,
  text,
  tags,
});
const grade = (patch: Partial<Grade>): Grade => ({
  id: uuid(50),
  targetId: "p2.q10.grade-ox",
  page: 2,
  questionId: "p2.q10",
  slotIds: ["p2.q10.mark", "p2.q10.reason"],
  unit: "문항",
  label: "review",
  reason: "읽은 답을 확인해야 합니다.",
  directlyEntered: false,
  origin: "rule",
  modelRowMissing: false,
  manualReview: false,
  sequence: 1,
  at: "2026-12-04T10:00:00.000Z",
  ...patch,
});

describe("why a verdict is «확인 필요»", () => {
  it("names the box whose writing the reader was unsure of, with what it read — not the box it read clearly", () => {
    const view = sheet([
      read(1, "p1.q1.answer", "read", "x=4"),
      read(2, "p2.q10.mark", "uncertain", "○"),
      read(3, "p2.q10.reason", "read", "3x+2-2=14-2"),
    ]);
    expect(scanReviewWhy(view, grade({}))).toEqual([
      "확인 번호 2 · ○× 표시 — 글씨를 확실히 읽지 못했습니다. 읽은 글 «○»",
    ]);
  });

  it("says the box could not be read at all, and clips a long uncertain reading", () => {
    const long =
      "양변에 같은 수를 곱하거나 나눌때 그 수가 0이 되면 성립이 되지 않는다 그래서 0은 빼야 한다";
    const view = sheet([
      read(1, "p1.q1.answer", "uncertain", long),
      read(2, "p2.q10.mark", "unreadable", ""),
      read(3, "p2.q10.reason", "read", "까닭"),
    ]);
    expect(scanReviewWhy(view, grade({}))).toEqual([
      "확인 번호 2 · ○× 표시 — 쓴 글을 읽지 못했습니다.",
    ]);
    const [line] = scanReviewWhy(
      view,
      grade({
        targetId: "p1.q1.grade-answer",
        page: 1,
        questionId: "p1.q1",
        slotIds: ["p1.q1.answer"],
      }),
    );
    expect(line).toBe(
      `확인 번호 1 · 최종 답 줄 전체 — 글씨를 확실히 읽지 못했습니다. 읽은 글 «${[...long].slice(0, 40).join("")}…»`,
    );
  });

  it("follows the latest direct entry: «확인하기 어려움» is named with who left it, typed text clears the doubt", () => {
    const readings = [
      read(1, "p1.q1.answer", "read", "x=4"),
      read(2, "p2.q10.mark", "uncertain", "○"),
      read(3, "p2.q10.reason", "read", "까닭"),
    ];
    const entry = (
      n: number,
      resolution: Correction["resolution"],
      text: string,
      by: Correction["by"],
    ): Correction => ({
      id: uuid(n),
      readId: uuid(2),
      slotId: "p2.q10.mark",
      resolution,
      text,
      directlyEntered: true,
      by,
      sequence: n,
      at: "2026-12-04T09:59:00.000Z",
    });
    expect(
      scanReviewWhy(
        sheet(readings, [entry(1, "review", "", "student")]),
        grade({}),
      ),
    ).toEqual([
      "확인 번호 2 · ○× 표시 — 학생이 «확인하기 어려움»으로 남겼습니다.",
    ]);
    expect(
      scanReviewWhy(
        sheet(readings, [
          entry(1, "review", "", "student"),
          entry(2, "text", "○", "teacher"),
        ]),
        grade({ reason: "까닭이 맞는지 교사가 봐야 합니다.", origin: "model" }),
      ),
    ).toEqual(["까닭이 맞는지 교사가 봐야 합니다."]);
  });

  it("explains a missing model verdict, keeps the model's and the teacher's own reasons, and is empty for other verdicts", () => {
    const clear = sheet([
      read(1, "p1.q1.answer", "read", "x=4"),
      read(2, "p2.q10.mark", "read", "○"),
      read(3, "p2.q10.reason", "read", "까닭"),
    ]);
    // 판정 응답 없음은 채점할 때 적은 값으로 가른다 — 판정 글이 그 문장과 같아도 모델이 돌려준 판정이면 그 글 그대로
    expect(
      scanReviewWhy(
        clear,
        grade({
          origin: "model",
          reason: "채점 응답을 확인해야 합니다.",
          modelRowMissing: true,
        }),
      ),
    ).toEqual(["자동 채점이 이 문항의 판정을 돌려주지 않았습니다."]);
    expect(
      scanReviewWhy(
        clear,
        grade({ origin: "model", reason: "채점 응답을 확인해야 합니다." }),
      ),
    ).toEqual(["채점 응답을 확인해야 합니다."]);
    expect(
      scanReviewWhy(
        clear,
        grade({ origin: "model", reason: "○와 까닭이 서로 어긋납니다." }),
      ),
    ).toEqual(["○와 까닭이 서로 어긋납니다."]);
    const doubtful = sheet([
      read(1, "p1.q1.answer", "read", "x=4"),
      read(2, "p2.q10.mark", "uncertain", "○"),
      read(3, "p2.q10.reason", "read", "까닭"),
    ]);
    expect(
      scanReviewWhy(
        doubtful,
        grade({
          origin: "teacher",
          reason: "종이를 다시 받아 보기로 했습니다.",
        }),
      ),
    ).toEqual(["종이를 다시 받아 보기로 했습니다."]);
    expect(
      scanReviewWhy(
        doubtful,
        grade({
          label: "partial",
          origin: "model",
          reason: "까닭이 빠졌습니다.",
        }),
      ),
    ).toEqual([]);
  });

  // 원장님 2026-12-07 «? 이유 저장도 진행해» — 읽는 모델이 그 칸에서 본 표지를 까닭 곁에 단다.
  it("adds what the reader saw on an unsure or unread box, and nothing for a clear mark or a teacher's «확인하기 어려움»", () => {
    const view = sheet([
      read(1, "p1.q1.answer", "read", "x=4", ["clear"]),
      read(2, "p2.q10.mark", "uncertain", "○", ["faint", "erased"]),
      read(3, "p2.q10.reason", "unreadable", "", ["red-overlap", "clear"]),
    ]);
    expect(scanReviewWhy(view, grade({}))).toEqual([
      "확인 번호 2 · ○× 표시 — 글씨를 확실히 읽지 못했습니다(흐림 · 지운 자국). 읽은 글 «○»",
      "확인 번호 3 · 까닭 줄 전체 — 쓴 글을 읽지 못했습니다(빨간 글씨와 겹침).",
    ]);
    const noted = sheet(
      [
        read(1, "p1.q1.answer", "read", "x=4"),
        read(2, "p2.q10.mark", "uncertain", "○", ["outside"]),
        read(3, "p2.q10.reason", "read", "까닭", ["blank"]),
      ],
      [
        {
          id: uuid(70),
          readId: uuid(2),
          slotId: "p2.q10.mark",
          resolution: "review",
          text: "",
          directlyEntered: true,
          by: "teacher",
          sequence: 1,
          at: "2026-12-04T09:59:00.000Z",
        },
      ],
    );
    expect(scanReviewWhy(noted, grade({}))).toEqual([
      "확인 번호 2 · ○× 표시 — 교사가 «확인하기 어려움»으로 남겼습니다.",
    ]);
  });

  // 교사가 확인해야 하는 문항(A 자유 서술 · 옛 뜻 · 예 지도)에 흐린 칸이 있으면 둘 다 — 칸의 까닭이 문항의 까닭을 가리지 않는다.
  it("keeps a teacher-check question's own reason alongside the unsure box", () => {
    const view = sheet([
      read(1, "p1.q1.answer", "read", "x=4"),
      read(2, "p2.q10.mark", "uncertain", "○", ["faint"]),
      read(3, "p2.q10.reason", "read", "까닭"),
    ]);
    expect(
      scanReviewWhy(
        view,
        grade({
          manualReview: true,
          reason: "자유 서술은 교사가 확인해야 합니다.",
        }),
      ),
    ).toEqual([
      "자유 서술은 교사가 확인해야 합니다.",
      "확인 번호 2 · ○× 표시 — 글씨를 확실히 읽지 못했습니다(흐림). 읽은 글 «○»",
    ]);
  });
  it("reads an old verdict as «unanswered» only when it is a model's «확인 필요» with the fixed reason — a stored flag always wins", () => {
    const old = { model_row_missing: null, reason: SCAN_NO_MODEL_ROW_REASON };
    expect(
      scanModelRowMissing({ ...old, origin: "model", label: "review" }),
    ).toBe(true);
    // 모델의 판정 글이 우연히 그 문장과 같아도 «확인 필요»가 아니면 응답 없음이 아니다(Codex 검토)
    for (const label of ["correct", "partial", "incorrect"] as const)
      expect(scanModelRowMissing({ ...old, origin: "model", label })).toBe(
        false,
      );
    expect(
      scanModelRowMissing({ ...old, origin: "rule", label: "review" }),
    ).toBe(false);
    expect(
      scanModelRowMissing({
        model_row_missing: false,
        reason: SCAN_NO_MODEL_ROW_REASON,
        origin: "model",
        label: "review",
      }),
    ).toBe(false);
    // 칸이 없는 응답(되돌린 서버)이면 화면도 같은 규칙으로 가른다
    const view = sheet([
      read(1, "p1.q1.answer", "read", "x=4"),
      read(2, "p2.q10.mark", "read", "○"),
      read(3, "p2.q10.reason", "read", "까닭"),
    ]);
    const legacy = (label: "review" | "correct") =>
      scanReviewWhy(view, {
        ...grade({ origin: "model", reason: SCAN_NO_MODEL_ROW_REASON }),
        label,
        modelRowMissing: undefined,
        manualReview: undefined,
      });
    expect(legacy("review")).toEqual([
      "자동 채점이 이 문항의 판정을 돌려주지 않았습니다.",
    ]);
    expect(legacy("correct")).toEqual([]);
  });
});
