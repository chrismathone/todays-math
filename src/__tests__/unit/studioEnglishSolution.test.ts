// @vitest-environment node
/**
 * 영어 «문제 추출» ③ 해설(2026-12-08 «영어도 전체 해설 생성») — 작업실 쪽 규칙.
 *  - 해설의 재료는 지금 조각을 다 읽은 문항 칸 + 붙은 머리 칸. 다 읽지 않았으면 만들지 않는다(수학 «내용이 있어야»).
 *  - 만든 읽은 글의 지문(`basis`)과 지금 글이 다르면 «다시 생성 필요» — 해설은 지우지 않는다.
 *  - «전체 해설 생성» 대상은 수학과 같다: 해설 없음 · 검수 완료 아님 · 내용 있음.
 *  - 받은 해설은 만드는 사이 글이 바뀌었거나 손으로 해설을 고쳤으면 버린다(덮지 않는다).
 *  - 고치기 칸: 오답 풀이 «② 까닭» · 어휘 «낱말 뜻» 줄마다 하나.
 */
import { afterEach, describe, expect, it, vi } from "vitest";

import type {
  EnglishExtractGroupFields,
  EnglishExtractQuestionFields,
  EnglishExtractSolution,
} from "@/contracts/englishExtract.contract";
import { studioEnglishPartsSignature } from "@/components/unified/studioEnglishExtract";
import {
  requestStudioEnglishSolution,
  studioEnglishDistractorsFromLines,
  studioEnglishHeadSolutionRequest,
  studioEnglishHeadSolutionState,
  studioEnglishHeadSolutionBasis,
  studioEnglishQuestionSolutionRequest,
  studioEnglishSaveHeadSolution,
  studioEnglishSolutionBasis,
  studioEnglishSolutionDraft,
  studioEnglishSolutionFromDraft,
  studioEnglishSolutionInput,
  studioEnglishSolutionNeedsImage,
  studioEnglishSolutionPatch,
  studioEnglishSolutionState,
  studioEnglishSolutionTargets,
  studioEnglishVocabularyFromLines,
} from "@/components/unified/studioEnglishSolution";
import type {
  StudioCrop,
  StudioEnglishPart,
} from "@/components/unified/studioHelpers";

const HEAD = '["source-a",1]#g34';
const question = (
  patch: Partial<EnglishExtractQuestionFields> = {},
): EnglishExtractQuestionFields => ({
  prompt: "빈칸에 들어갈 말로 가장 적절한 것은?",
  points: 2.7,
  given: "",
  passage: "The boy set up lights, and the cows were _____ at last.",
  notes: [],
  options: ["safe", "calm", "noisy", "wild", "lost"],
  optionHeader: null,
  figure: null,
  warnings: [],
  ...patch,
});
const group: EnglishExtractGroupFields = {
  instruction: "[3~4] 다음 글을 읽고, 물음에 답하시오.",
  passage: "Lions kept away from the farm.",
  notes: ["*torch 횃불"],
  warnings: [],
};
const own: StudioEnglishPart[] = [
  {
    key: "own-3",
    sourceId: "source-a",
    page: 1,
    rect: { x: 0.1, y: 0.4, width: 0.4, height: 0.2 },
    role: "own",
  },
];
const headParts: StudioEnglishPart[] = [
  {
    key: HEAD,
    sourceId: "source-a",
    page: 1,
    rect: { x: 0.1, y: 0.1, width: 0.4, height: 0.2 },
    role: "group",
    group: HEAD,
  },
];
const heads = (fields = group) => ({
  [HEAD]: { fields, parts: studioEnglishPartsSignature(headParts) },
});

function crop(
  patch: Partial<StudioCrop> = {},
  fields = question(),
): StudioCrop {
  return {
    id: "q3",
    sourceId: "source-a",
    sourceLabel: "견본.pdf",
    page: 1,
    rect: { x: 0.1, y: 0.2, width: 0.4, height: 0.3 },
    image: "",
    content: "",
    answer: "",
    solution: "",
    level: "secondary",
    grade: "고1",
    mode: "text",
    english: {
      key: '["source-a",1]#q3',
      label: "3",
      groupKeys: [HEAD],
      parts: [...headParts, ...own],
      read: { fields, parts: studioEnglishPartsSignature(own) },
    },
    ...patch,
  };
}
const made = (
  patch: Partial<EnglishExtractSolution> = {},
): EnglishExtractSolution => ({
  answer: "①",
  kind: "빈칸",
  translation: "소년이 불빛을 달았고, 소들은 마침내 안전해졌다.",
  explanation: "따라서 가장 적절한 것은 ①이다.",
  evidence: [],
  distractors: [{ mark: "②", reason: "고요함은 글의 결과가 아니다." }],
  vocabulary: [{ term: "at last", meaning: "마침내" }],
  warnings: [],
  ...patch,
});

afterEach(() => vi.unstubAllGlobals());

describe("해설의 재료 · 상태", () => {
  it("다 읽은 문항만 재료가 있다 — 문항 칸 + 붙은 머리 칸", () => {
    expect(studioEnglishSolutionInput(crop(), heads())).toEqual({
      question: question(),
      heads: [{ key: HEAD, fields: group }],
    });
    // 머리를 아직 안 읽었다
    expect(studioEnglishSolutionInput(crop(), {})).toBeNull();
    // 문항 칸이 없다
    expect(
      studioEnglishSolutionInput(
        crop({ english: { ...crop().english!, read: undefined } }),
        heads(),
      ),
    ).toBeNull();
  });

  it("지문은 보이는 글만 — 배점 · 모델 경고가 바뀌어도 «다시 생성 필요»가 아니다", () => {
    const input = studioEnglishSolutionInput(crop(), heads())!;
    const basis = studioEnglishSolutionBasis(input);
    const solved = crop({ englishSolution: { ...made(), basis } });
    expect(studioEnglishSolutionState(solved, heads())).toBe("done");
    const rescored = crop(
      { englishSolution: { ...made(), basis } },
      question({ points: 3, warnings: ["흐림"] }),
    );
    expect(studioEnglishSolutionState(rescored, heads())).toBe("done");
    // 발문을 고쳤다 · 머리 지문을 고쳤다 → 다시 생성 필요
    const edited = crop(
      { englishSolution: { ...made(), basis } },
      question({ prompt: "고친 발문" }),
    );
    expect(studioEnglishSolutionState(edited, heads())).toBe("stale");
    expect(
      studioEnglishSolutionState(
        solved,
        heads({ ...group, passage: "Changed." }),
      ),
    ).toBe("stale");
    expect(studioEnglishSolutionState(crop(), heads())).toBe("none");
  });

  it("머리 해석은 머리 글의 지문으로 가린다 — 발문 줄 · 지문 · 각주", () => {
    const basis = studioEnglishHeadSolutionBasis(group);
    const solution = {
      translation: "해석",
      vocabulary: [],
      warnings: [],
      basis,
    };
    expect(studioEnglishHeadSolutionState(solution, group)).toBe("done");
    expect(
      studioEnglishHeadSolutionState(solution, { ...group, warnings: ["x"] }),
    ).toBe("done");
    expect(
      studioEnglishHeadSolutionState(solution, { ...group, notes: [] }),
    ).toBe("stale");
    expect(studioEnglishHeadSolutionState(undefined, group)).toBe("none");
  });

  it("«전체 해설 생성» 대상 — 해설 없음 · 검수 완료 아님 · 다 읽음(수학과 같다)", () => {
    const basis = studioEnglishSolutionBasis(
      studioEnglishSolutionInput(crop(), heads())!,
    );
    const crops = [
      crop({ id: "a" }),
      crop({ id: "b", reviewed: true }),
      crop({ id: "c", englishSolution: { ...made(), basis } }),
      crop({ id: "d", english: { ...crop().english!, read: undefined } }),
      crop({ id: "e", english: undefined }),
    ];
    expect(
      studioEnglishSolutionTargets(crops, heads()).map((item) => item.id),
    ).toEqual(["a"]);
  });

  it("도표 문항만 그림을 보낸다 — 도표 설명이 있거나 잘라 둔 도형이 있을 때", () => {
    const input = studioEnglishSolutionInput(crop(), heads())!;
    expect(studioEnglishSolutionNeedsImage(crop(), input)).toBe(false);
    expect(
      studioEnglishSolutionNeedsImage(crop(), {
        ...input,
        question: question({ figure: "막대 도표" }),
      }),
    ).toBe(true);
    expect(
      studioEnglishSolutionNeedsImage(
        crop({ figures: [{ id: "f1" }] as StudioCrop["figures"] }),
        input,
      ),
    ).toBe(true);
  });
});

describe("요청 꼴", () => {
  it("문항 요청 — 읽은 칸 · 머리 칸 · 학년 · 원본 이름, 그림은 넘길 때만", () => {
    const input = studioEnglishSolutionInput(crop(), heads())!;
    expect(studioEnglishQuestionSolutionRequest(crop(), input)).toEqual({
      kind: "question",
      label: "3",
      grade: "고1",
      sourceName: "견본.pdf",
      question: question(),
      heads: [group],
    });
    expect(
      studioEnglishQuestionSolutionRequest(
        crop(),
        input,
        "data:image/png;base64,AA==",
      ),
    ).toMatchObject({ imageDataUrl: "data:image/png;base64,AA==" });
  });

  it("머리 요청 — 그 머리를 쓰는 읽은 문항을 같이(정답 차례로 옮기려면 풀어 봐야 한다)", () => {
    const four = crop({
      id: "q4",
      english: { ...crop().english!, label: "4" },
    });
    const other = crop({
      id: "q5",
      english: { ...crop().english!, label: "5", groupKeys: [] },
    });
    const request = studioEnglishHeadSolutionRequest(
      [crop(), four, other],
      HEAD,
      "[3~4]",
      group,
    );
    expect(request).toMatchObject({
      kind: "group",
      label: "[3~4]",
      grade: "고1",
      head: group,
    });
    expect(
      request.kind === "group" && request.questions.map((item) => item.label),
    ).toEqual(["3", "4"]);
  });

  it("다른 kind · 계약과 다른 답은 실패 — 서버 문구는 그대로", async () => {
    const fetch = vi.fn(async () =>
      Response.json({
        kind: "group",
        solution: { translation: "x", vocabulary: [], warnings: [] },
      }),
    );
    vi.stubGlobal("fetch", fetch);
    const input = studioEnglishSolutionInput(crop(), heads())!;
    await expect(
      requestStudioEnglishSolution(
        studioEnglishQuestionSolutionRequest(crop(), input),
        new AbortController().signal,
      ),
    ).rejects.toThrow("해설 결과를 확인하지 못했습니다.");
    expect(fetch).toHaveBeenCalledWith(
      "/api/english/extract/solution",
      expect.objectContaining({ method: "POST" }),
    );
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: "그림이 필요한 문항입니다." }, { status: 422 }),
      ),
    );
    await expect(
      requestStudioEnglishSolution(
        studioEnglishQuestionSolutionRequest(crop(), input),
        new AbortController().signal,
      ),
    ).rejects.toThrow("그림이 필요한 문항입니다.");
  });
});

describe("받은 해설 넣기", () => {
  const start = crop();
  const basis = studioEnglishSolutionBasis(
    studioEnglishSolutionInput(start, heads())!,
  );

  it("정답은 크롭의 정답 칸, 나머지는 `englishSolution`(만든 지문과 함께)", () => {
    const patch = studioEnglishSolutionPatch(start, basis, made(), () =>
      heads(),
    )(start);
    expect(patch).toEqual({
      answer: "①",
      englishSolution: { ...made(), answer: undefined, basis },
    });
    expect(patch!.englishSolution).not.toHaveProperty("answer");
  });

  it("만드는 사이 읽은 글이 바뀌었으면 버린다 — «다시 생성 필요»로 남는다", () => {
    const edited = crop({}, question({ prompt: "고친 발문" }));
    expect(
      studioEnglishSolutionPatch(start, basis, made(), () => heads())(edited),
    ).toBeNull();
    expect(
      studioEnglishSolutionPatch(start, basis, made(), () =>
        heads({ ...group, passage: "Changed." }),
      )(start),
    ).toBeNull();
  });

  it("만드는 사이 해설 · 정답을 손으로 고쳤으면 덮지 않는다", () => {
    expect(
      studioEnglishSolutionPatch(start, basis, made(), () => heads())({
        ...start,
        answer: "②",
      }),
    ).toBeNull();
    expect(
      studioEnglishSolutionPatch(start, basis, made(), () => heads())({
        ...start,
        englishSolution: { ...made(), basis },
      }),
    ).toBeNull();
  });

  it("머리 해석은 영어 작업의 `headSolutions[머리 열쇠]` 에", () => {
    const work = studioEnglishSaveHeadSolution(
      { pages: {}, removed: [], heads: {} },
      HEAD,
      { translation: "해석", vocabulary: [], warnings: [] },
      "b",
    );
    expect(work.headSolutions).toEqual({
      [HEAD]: { translation: "해석", vocabulary: [], warnings: [], basis: "b" },
    });
  });
});

describe("고치기 칸", () => {
  it("오답 풀이 «② 까닭» · «2 까닭» · «(3) 까닭» 줄마다 하나 — 번호는 원문자로", () => {
    expect(
      studioEnglishDistractorsFromLines(
        "② 글과 맞지 않는다.\n3 반대 내용이다.\n(4) 근거가 없다.\n\n번호 없는 줄",
      ),
    ).toEqual([
      { mark: "②", reason: "글과 맞지 않는다." },
      { mark: "③", reason: "반대 내용이다." },
      { mark: "④", reason: "근거가 없다." },
      { mark: "", reason: "번호 없는 줄" },
    ]);
  });

  it("어휘 «낱말 뜻» — 첫 한글 앞이 낱말", () => {
    expect(
      studioEnglishVocabularyFromLines(
        "take part in 참가하다\nfoothold 발판, 기반\nalone",
      ),
    ).toEqual([
      { term: "take part in", meaning: "참가하다" },
      { term: "foothold", meaning: "발판, 기반" },
      { term: "alone", meaning: "" },
    ]);
  });

  it("고친 칸 → 정답 · 해설. 유형 · 근거 · 경고는 만든 그대로, 지문은 넘긴 것으로", () => {
    const previous = {
      ...made({ evidence: ["The boy set up lights"], warnings: ["w"] }),
      basis: "old",
    };
    const draft = studioEnglishSolutionDraft("①", previous);
    expect(draft).toEqual({
      answer: "①",
      translation: previous.translation,
      explanation: previous.explanation,
      distractors: "② 고요함은 글의 결과가 아니다.",
      vocabulary: "at last 마침내",
    });
    const saved = studioEnglishSolutionFromDraft(
      { ...draft, answer: " ② ", explanation: "고친 해설." },
      previous,
      "new",
    );
    expect(saved.answer).toBe("②");
    expect(saved.englishSolution).toMatchObject({
      kind: "빈칸",
      evidence: ["The boy set up lights"],
      warnings: ["w"],
      explanation: "고친 해설.",
      basis: "new",
    });
  });
});
