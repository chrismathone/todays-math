// @vitest-environment node
import { existsSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { TEXTBOOK_CHARACTERS } from "@/lib/textbook/characters";
import { conceptManuscriptWithFigure } from "../fixtures/textbookConceptFormats/2026-12/m1/withFigure";
import {
  assembleDialoguePersona,
  readDialoguePersonas,
} from "@/lib/textbook/scripts/personas/personas.node";
import { textbookLeakIndex } from "../../../scripts/qa/concept-blank/textbookLeak";
import { buildAuthoringBrief } from "../../../scripts/textbook-formats/brief";
import { checkSection } from "../../../scripts/textbook-formats/checkSection";
import { commitSection } from "../../../scripts/textbook-formats/commit";
import { readJson, writeJson } from "../../../scripts/textbook-formats/io";
import {
  convertDraftLines,
  parseDraftLines,
} from "../../../scripts/textbook-formats/lines";
import {
  buildManifest,
  findSection,
  type ManifestSection,
} from "../../../scripts/textbook-formats/manifest";
import {
  draftSchema,
  sectionSha256,
} from "../../../scripts/textbook-formats/schema";
import { buildStatus } from "../../../scripts/textbook-formats/status";
import {
  loadStoredManuscript,
  readVoiceFile,
  voicePath,
} from "../../../scripts/textbook-formats/store";
import {
  buildVoiceBrief,
  checkSectionVoice,
  personaStamp,
  voiceTargets,
} from "../../../scripts/textbook-formats/voiceBrief";

const lessonTitle = "수업";
const section = findSection("m1", "01-01");
const personas = readDialoguePersonas();
// 원장님이 승인한 견본(커밋 7734cdfba 의 중1 01-01 세 원고 · 말씨 20명)을 옮겨 둔 시험 고정 자료.
// 운영 data/ 는 정식 검산 고침(7dd45d099)처럼 다시 저장되면 지문 · 말씨가 바뀌므로 기대지 않는다.
const approvedRoot = fileURLToPath(
  new URL("../fixtures/textbookConceptFormats/2026-12", import.meta.url),
);
const example = () => loadStoredManuscript("m1", "01-01", approvedRoot);
const leak = textbookLeakIndex([
  {
    terms: [
      {
        sentence: "테스트전용문장을그대로옮겨쓰면걸린다",
        term: "테스트전용용어는그대로쓸수있다",
      },
    ],
  },
]);

function draft() {
  const covers = [
    ...section.concepts,
    ...section.misconceptions,
    ...section.written,
  ].map(({ id }) => id);
  const filler = {
    kind: "speech",
    role: "teacher",
    expression: "neutral",
    purpose: "explanation",
    lessonTitle,
    markdown: "$2$를 생각해 보자.",
    covers: [],
  } as const;
  return {
    dialogue: Array.from({ length: section.dialogue.min }, (_, i) => ({
      ...filler,
      turnId: i + 1,
      covers: i === 0 ? covers.slice() : [],
      ...(i === section.dialogue.min - 2 ? { purpose: "check-question" } : {}),
      ...(i === section.dialogue.min - 1
        ? { purpose: "check-answer", role: "student1" }
        : {}),
    })),
    lecture: ["student1", "student1", "teacher", "student2"].map((role, i) => ({
      kind: "say",
      role,
      expression: "neutral",
      lessonTitle,
      blockId: `l${i + 1}`,
      markdown: "$2$를 생각해 보자.",
      covers: i === 0 ? covers.slice() : [],
      ...(i === 2 ? { purpose: "check-question" } : {}),
    })),
    book: [
      {
        kind: "text",
        blockId: "b1",
        lessonTitle,
        markdown: "$2$를 생각해 보자.",
        covers: covers.slice(),
      },
    ],
  };
}

describe("교재 형식 집필 도구", () => {
  it("은행의 360 소단원과 학년별 개수를 보존한다", () => {
    const manifest = buildManifest();
    expect(manifest).toHaveLength(360);
    expect(
      manifest.reduce<Record<string, number>>((counts, { grade }) => {
        counts[grade] = (counts[grade] ?? 0) + 1;
        return counts;
      }, {}),
    ).toEqual({ e3: 56, e4: 62, e5: 56, e6: 56, m1: 52, m2: 56, m3: 22 });
    expect(section.concepts).toHaveLength(8);
    expect(section.written).toHaveLength(3);
    expect(section.dialogue.max).toBeGreaterThanOrEqual(36);
  });

  it("구조가 올바른 원고를 통과시킨다", () => {
    expect(checkSection(section, draft()).issues).toEqual([]);
  });

  it("기본 은행과 보강 원천을 함께 제공하면서 대사 범위는 그대로 둔다", () => {
    expect(section.pool.concepts.some(({ id }) => id === "m1-01-01-xc1")).toBe(
      true,
    );
    expect(
      section.pool.misconceptions.every(({ id }) =>
        id.startsWith("m1-01-01-xo"),
      ),
    ).toBe(true);
    expect(
      section.pool.written.every(({ id }) => id.startsWith("m1-01-01-xa")),
    ).toBe(true);
    expect(section.sourceDepth.base).toEqual({ C: 8, O: 3, examples: 5 });
    expect(section.dialogue).toEqual({ target: 32, min: 29, max: 36 });
    expect(
      buildManifest().every(
        ({ sourceDepth: { base, plus } }) =>
          base.C + plus.C >= 11 && base.O + plus.O >= 4,
      ),
    ).toBe(true);
  });

  it("보강 covers를 허용하고 기본 covers는 계속 요구한다", () => {
    const input = draft();
    input.book[0].covers.push("m1-01-01-xc1");
    expect(checkSection(section, input).issues).toEqual([]);
    input.book[0].covers[0] = "m1-01-01-xc999";
    expect(checkSection(section, input).issues.map(({ code }) => code)).toEqual(
      expect.arrayContaining(["unknown-cover", "missing-cover"]),
    );
  });

  it("은행 밖 정의 상자, 머리말, 판서 용어 및 굵은 말에만 신호를 낸다", () => {
    const input = draftSchema.parse(draft());
    input.book.push(
      {
        kind: "box",
        blockId: "box",
        lessonTitle,
        covers: [],
        lines: [
          "가상분수정리 : 새로운 규칙이다.",
          "가상결합수",
          "**밑이 분수인 거듭제곱**을 설명한다.",
        ],
      },
      {
        kind: "head",
        blockId: "head",
        lessonTitle,
        covers: [],
        n: 1,
        title: "가상수",
      },
    );
    input.dialogue[0] = {
      ...input.dialogue[0],
      kind: "board",
      markdown: "가상수칸\n\n소수 : 알려진 용어다.",
    };
    const say = input.lecture[0];
    if (say.kind !== "say") throw new Error("say가 필요합니다.");
    say.markdown += " **가상셈법**도 있어요.";
    const result = checkSection(section, input);
    expect(result.issues).toEqual([]);
    const terms = result.signals.filter(
      ({ code }) => code === "outside-bank-term",
    );
    expect(terms).toHaveLength(5);
    for (const term of [
      "가상분수정리",
      "가상결합수",
      "가상수",
      "가상수칸",
      "가상셈법",
    ]) {
      expect(terms).toContainEqual(
        expect.objectContaining({
          message: expect.stringContaining(`«${term}»`),
        }),
      );
    }
  });

  it("한 형식에서 개념 하나를 뺀 원고를 막는다", () => {
    const input = draft();
    input.book[0].covers.pop();
    expect(checkSection(section, input).issues).toContainEqual(
      expect.objectContaining({ code: "missing-cover", format: "book" }),
    );
  });

  it("허용 대사 수를 넘긴 원고를 막는다", () => {
    const input = draft();
    const first = input.dialogue[0];
    while (input.dialogue.length <= section.dialogue.max) {
      input.dialogue.unshift({ ...first, turnId: 100 + input.dialogue.length });
    }
    expect(checkSection(section, input).issues).toContainEqual(
      expect.objectContaining({ code: "dialogue-length" }),
    );
  });

  it("짝 없는 수식 표기와 KaTeX 오류를 막는다", () => {
    const input = draft();
    input.book[0].markdown = "$2$와 $\\unknowncommand{x}$을 쓰며 $3도 본다.";
    expect(checkSection(section, input).issues.map(({ code }) => code)).toEqual(
      expect.arrayContaining(["math-delimiter", "math-render"]),
    );
  });

  it("등장인물 이름을 본문에 쓰면 막는다", () => {
    const input = draft();
    input.book[0].markdown += " 민서가 설명한다.";
    expect(checkSection(section, input).issues).toContainEqual(
      expect.objectContaining({ code: "explicit-name" }),
    );
  });

  it("한 형식에만 있는 수식 속 수와 수식 밖 숫자를 검토 신호로 낸다", () => {
    const input = draft();
    input.book[0].markdown += " 439와 $413$을 쓴다.";
    const result = checkSection(section, input);
    expect(result.issues).toEqual([]);
    expect(result.signals).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "outside-number-difference",
          format: "book",
          message: expect.stringContaining("439"),
        }),
        expect.objectContaining({
          code: "math-number-difference",
          format: "book",
          message: expect.stringContaining("413"),
        }),
      ]),
    );
  });

  it("정규화 해시는 키 순서와 무관하고 글이나 차례가 바뀌면 바뀐다", () => {
    const input = draftSchema.parse(draft());
    expect(sectionSha256(input)).toBe(
      sectionSha256({
        book: input.book,
        dialogue: input.dialogue,
        lecture: input.lecture,
      }),
    );
    const changed = draft();
    changed.book[0].markdown += " 풀이를 검토한다.";
    expect(sectionSha256(draftSchema.parse(changed))).not.toBe(
      sectionSha256(input),
    );
    expect(
      sectionSha256({ ...input, dialogue: [...input.dialogue].reverse() }),
    ).not.toBe(sectionSha256(input));
  });

  describe("집필 보조 — 피할 수식 · ○× 항목 · 줄 원고", () => {
    const base = findSection("m1", "01-01");
    const [concept] = base.concepts;
    const [ox] = base.misconceptions;
    const [apply] = base.written;
    const synthetic: ManifestSection = {
      ...base,
      concepts: [
        {
          ...concept!,
          example: { prompt: "$12=2^2\\times3$ 인가?", answer: "$3$" },
        },
      ],
      misconceptions: [
        {
          ...ox!,
          id: "m1-01-01-o1",
          answer: true,
          statement: "$7$은 소수이다.",
        },
        {
          ...ox!,
          id: "m1-01-01-o2",
          answer: false,
          statement: "$1$은 소수이다.",
        },
      ],
      written: [
        {
          ...apply!,
          id: "m1-01-01-a1",
          prompt: "$15$와 $x$에서 $15 = 3\\times5$를 쓰는 까닭을 쓰시오.",
        },
        { ...apply!, id: "m1-01-01-a2", prompt: "$2^3$과 $15$를 견주시오." },
      ],
      pool: {
        concepts: [
          {
            ...base.pool.concepts[0]!,
            example: { prompt: "$7$의 약수는?", answer: "$1$, $7$" },
          },
        ],
        misconceptions: [
          {
            ...base.pool.misconceptions[0]!,
            answer: false,
            statement: "$9$는 소수이다.",
          },
        ],
        written: [
          {
            ...base.pool.written[0]!,
            id: "m1-01-01-xa1",
            prompt: "$2^3$의 값이 $8$인 까닭을 쓰시오.",
          },
        ],
      },
    };
    const spec = "## 블록 꼴\n규격\n## 집필 규칙\n규칙";
    const brief = () => buildAuthoringBrief(synthetic, spec, example().draft);
    const part = (text: string, from: string, to: string) =>
      text.slice(text.indexOf(from), text.indexOf(to, text.indexOf(from)));

    it("적용 문항의 수식을 «피할 수식»으로, 개념의 예 · ○× 진술의 수식을 «겹치면 좋지 않음»으로 한 번씩 보인다", () => {
      const text = brief();
      expect(text).toContain("## 겹치면 안 되는 수식");
      const avoid = part(
        text,
        "### 피할 수식(적용 문항)",
        "### 겹치면 좋지 않음",
      );
      expect(avoid.split("\n").filter((line) => line.startsWith("- "))).toEqual(
        [
          "- $15$ — m1-01-01-a1 · m1-01-01-a2",
          "- $15 = 3\\times5$ — m1-01-01-a1",
          "- $2^3$ — m1-01-01-a2 · m1-01-01-xa1",
          "- $8$ — m1-01-01-xa1",
        ],
      );
      const soft = part(text, "### 겹치면 좋지 않음", "## 블록 꼴");
      expect(soft.split("\n").filter((line) => line.startsWith("- "))).toEqual([
        `- $12=2^2\\times3$ — ${concept!.id}`,
        `- $3$ — ${concept!.id}`,
        `- $7$ — m1-01-01-o1 · ${base.pool.concepts[0]!.id}`,
        `- $1$ — m1-01-01-o2 · ${base.pool.concepts[0]!.id}`,
        `- $9$ — ${base.pool.misconceptions[0]!.id}`,
      ]);
    });

    it("수식이 없으면 «없음»으로 적는다", () => {
      const bare: ManifestSection = {
        ...synthetic,
        concepts: [{ ...concept!, example: undefined }],
        misconceptions: [],
        written: [{ ...apply!, prompt: "$x$와 $y$의 관계를 쓰시오." }],
        pool: { concepts: [], misconceptions: [], written: [] },
      };
      const text = buildAuthoringBrief(bare, spec, example().draft);
      expect(
        part(text, "### 피할 수식(적용 문항)", "### 겹치면 좋지 않음"),
      ).toContain("없음");
      expect(part(text, "### 겹치면 좋지 않음", "## 블록 꼴")).toContain(
        "없음",
      );
    });

    it("«오개념» 칸 대신 «○× 항목»으로 보이고 항목마다 은행의 참 · 거짓을 ○ · ×로 적는다", () => {
      const text = brief();
      expect(text).toContain("### ○× 항목");
      expect(text).toMatch(/"id": "m1-01-01-o1",\s*"○×": "○"/);
      expect(text).toMatch(/"id": "m1-01-01-o2",\s*"○×": "×"/);
      expect(text).toMatch(
        new RegExp(`"id": "${base.pool.misconceptions[0]!.id}",\\s*"○×": "×"`),
      );
      expect(text).not.toContain('"misconceptions"');
      expect(text).not.toMatch(/"answer": (true|false)/);
      expect(text).not.toContain("오개념 확인");
    });

    const lines = [
      "# 주석은 건너뛴다",
      "@section m1 01-01",
      "@figure f1 medium | 수직선 위 $|x|=2$ 인 두 점 $-2$, $2$ | 수직선 그림이다.",
      "@dialogue",
      "== 수업",
      "1 T q opening | c1 | 첫 문단¶둘째 문단",
      "2 S1 check-answer a | | 답이에요.",
      "3 B f1 | xo1 m1-01-01-a1 | **판서**↵둘째 줄",
      "@lecture",
      "== 수업",
      "l1 say T | c1 | 강의",
      "l2 say S2 q check-question | | 물음",
      "l3 math | | $1$¦$2$",
      "l4 steps | | 하나¦둘",
      "l5 board f1 | | 판서",
      "@book",
      "== 수업",
      "b1 head 1 | | 머리",
      "b2 text | c1 | 글",
      "b3 box | | 줄1¦줄2",
      "b4 example 예제 1 | o1 | 문제⇥풀이",
      "b5 sieve 30 | |",
      "b6 figure f1 | | 캡션",
      "b7 figure f1 | |",
      "@uncovered c2 | 까닭",
    ].join("\n");

    it("줄 원고를 draftSchema 원고로 바꾼다 — 짧은 id · 문단 표지 · 그림", () => {
      const { draft: converted, errors } = parseDraftLines(lines);
      expect(errors).toEqual([]);
      expect(draftSchema.parse(converted)).toEqual(converted);
      expect(Object.keys(converted!)).toEqual([
        "figures",
        "dialogue",
        "lecture",
        "book",
        "uncovered",
      ]);
      expect(converted!.figures).toEqual([
        {
          id: "f1",
          size: "medium",
          request: "수직선 위 $|x|=2$ 인 두 점 $-2$, $2$",
          alt: "수직선 그림이다.",
        },
      ]);
      expect(converted!.dialogue).toEqual([
        {
          turnId: 1,
          kind: "speech",
          role: "teacher",
          expression: "question",
          purpose: "opening",
          lessonTitle,
          covers: ["m1-01-01-c1"],
          markdown: "첫 문단\n\n둘째 문단",
        },
        {
          turnId: 2,
          kind: "speech",
          role: "student1",
          expression: "aha",
          purpose: "check-answer",
          lessonTitle,
          covers: [],
          markdown: "답이에요.",
        },
        {
          turnId: 3,
          kind: "board",
          role: "teacher",
          expression: "neutral",
          purpose: "explanation",
          lessonTitle,
          covers: ["m1-01-01-xo1", "m1-01-01-a1"],
          markdown: "**판서**\n둘째 줄",
          figure: "f1",
        },
      ]);
      expect(converted!.lecture).toEqual([
        {
          kind: "say",
          blockId: "l1",
          lessonTitle,
          covers: ["m1-01-01-c1"],
          role: "teacher",
          expression: "neutral",
          markdown: "강의",
        },
        {
          kind: "say",
          blockId: "l2",
          lessonTitle,
          covers: [],
          role: "student2",
          expression: "question",
          purpose: "check-question",
          markdown: "물음",
        },
        {
          kind: "math",
          blockId: "l3",
          lessonTitle,
          covers: [],
          lines: ["$1$", "$2$"],
        },
        {
          kind: "steps",
          blockId: "l4",
          lessonTitle,
          covers: [],
          items: ["하나", "둘"],
        },
        {
          kind: "board",
          blockId: "l5",
          lessonTitle,
          covers: [],
          markdown: "판서",
          figure: "f1",
        },
      ]);
      expect(converted!.book).toEqual([
        {
          kind: "head",
          blockId: "b1",
          lessonTitle,
          covers: [],
          n: 1,
          title: "머리",
        },
        {
          kind: "text",
          blockId: "b2",
          lessonTitle,
          covers: ["m1-01-01-c1"],
          markdown: "글",
        },
        {
          kind: "box",
          blockId: "b3",
          lessonTitle,
          covers: [],
          lines: ["줄1", "줄2"],
        },
        {
          kind: "example",
          blockId: "b4",
          lessonTitle,
          covers: ["m1-01-01-o1"],
          label: "예제 1",
          problem: "문제",
          solution: "풀이",
        },
        { kind: "sieve", blockId: "b5", lessonTitle, covers: [], n: 30 },
        {
          kind: "figure",
          blockId: "b6",
          lessonTitle,
          covers: [],
          ref: "f1",
          caption: "캡션",
        },
        { kind: "figure", blockId: "b7", lessonTitle, covers: [], ref: "f1" },
      ]);
      expect(converted!.uncovered).toEqual([
        { id: "m1-01-01-c2", reason: "까닭" },
      ]);
    });

    it("틀린 줄은 줄 번호와 까닭을 모두 내고, 원고 꼴 검사도 줄로 되짚는다", () => {
      const { draft: converted, errors } = parseDraftLines(
        [
          "@section m1 01-01",
          "@dialogue",
          "1 T | c1 | 묶음 제목이 없다",
          "== 수업",
          "2 X n | | 모르는 역할",
          "3 T n f1 | | 말 차례의 그림",
          "4 T n 끝없는 줄",
          "5 T n bogus | | 모르는 표지",
          "@book",
          "== 수업",
          "b1 example 예제 1 | | 풀이가 없다",
          "b2 text | |",
          "@cartoon",
        ].join("\n"),
      );
      expect(converted).toBeUndefined();
      const at = (line: number) =>
        errors
          .filter((error) => error.line === line)
          .map(({ message }) => message);
      expect(at(3).join()).toContain("==");
      expect(at(5).join()).toContain("X");
      expect(at(6).join()).toContain("f1");
      expect(at(7).join()).toContain("|");
      expect(at(8).join()).toContain("bogus");
      expect(at(11).join()).toContain("⇥");
      expect(at(12)).not.toEqual([]);
      expect(at(13).join()).toContain("@cartoon");
      expect(errors.every(({ line }) => line >= 0)).toBe(true);
      expect(
        parseDraftLines("@dialogue\n== 수업\n1 T n | c1 | 말").errors,
      ).toContainEqual(
        expect.objectContaining({
          line: 3,
          message: expect.stringContaining("@section"),
        }),
      );
    });

    it("명령줄은 틀린 줄이 있으면 쓰지 않고, 맞으면 원고를 쓴다", () => {
      const root = mkdtempSync(join(tmpdir(), "textbook-lines-"));
      try {
        const source = join(root, "draft.src.txt");
        const output = join(root, "draft.json");
        writeFileSync(source, "@section m1 01-01\n@dialogue\n1 T | | 말");
        expect(() => convertDraftLines(source, output)).toThrow(/줄 3/);
        expect(existsSync(output)).toBe(false);
        writeFileSync(source, lines);
        expect(convertDraftLines(source, output)).toContain("대화 3(판서 1)");
        expect(existsSync(output)).toBe(true);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    });
  });

  describe("그림 칸 — 도형 엔진 스펙을 세 형식이 같이 쓴다", () => {
    const spec = {
      version: "graph-1",
      xRange: [-3, 3],
      yRange: [-6, 6],
      curves: [{ coefficients: [2, 0], domain: [-3, 3] }],
    };
    type Figure = Record<string, unknown>;
    function withFigures(
      figures: Figure[] = [
        {
          id: "f1",
          size: "medium",
          request: "좌표평면에 $y=2x$의 그래프, $x$는 $-3$부터 $3$까지",
          alt: "원점을 지나는 직선 그래프",
        },
      ],
    ) {
      const input = draft() as ReturnType<typeof draft> & {
        figures?: Figure[];
      };
      input.figures = figures;
      Object.assign(input.dialogue[1], { kind: "board", figure: "f1" });
      input.lecture.unshift({
        kind: "board",
        blockId: "l9",
        lessonTitle,
        markdown: "$y=2x$",
        covers: [],
        figure: "f1",
      } as never);
      input.book.push({
        kind: "figure",
        blockId: "b2",
        lessonTitle,
        covers: [],
        ref: "f1",
        caption: "$y=2x$의 그래프",
      } as never);
      return input;
    }

    it("그림 칸을 받고, 스펙이 없으면 막지 않고 «그릴 차례» 신호를 낸다", () => {
      const result = checkSection(section, withFigures());
      expect(result.issues).toEqual([]);
      expect(result.signals).toContainEqual(
        expect.objectContaining({ code: "figure-pending", id: "f1" }),
      );
      const drawn = withFigures([
        { ...withFigures().figures![0]!, spec } as never,
      ]);
      expect(checkSection(section, drawn).signals).not.toContainEqual(
        expect.objectContaining({ code: "figure-pending" }),
      );
    });

    it("없는 그림 · 말 차례의 그림 · 겹친 이름을 막고 안 쓴 그림은 신호로 낸다", () => {
      const missing = withFigures();
      (missing.book.at(-1) as unknown as { ref: string }).ref = "f2";
      expect(checkSection(section, missing).issues).toContainEqual(
        expect.objectContaining({ code: "figure-ref", format: "book" }),
      );
      const speech = withFigures();
      Object.assign(speech.dialogue[0], { figure: "f1" });
      expect(checkSection(section, speech).issues).toContainEqual(
        expect.objectContaining({ code: "figure-place", format: "dialogue" }),
      );
      const figure = withFigures().figures![0]!;
      expect(
        checkSection(section, withFigures([figure, figure])).issues,
      ).toContainEqual(expect.objectContaining({ code: "figure-id" }));
      expect(
        checkSection(section, withFigures([figure, { ...figure, id: "f2" }]))
          .signals,
      ).toContainEqual(
        expect.objectContaining({ code: "figure-unused", id: "f2" }),
      );
    });

    it("그림 설명의 수는 «한 형식에만 있는 수» 신호에 넣지 않고 그림 제목은 글 검사를 받는다", () => {
      const signals = checkSection(section, withFigures()).signals;
      expect(
        signals.filter(({ code }) => code.endsWith("-difference")),
      ).not.toContainEqual(
        expect.objectContaining({ message: expect.stringContaining("-3") }),
      );
      const loud = withFigures();
      (loud.book.at(-1) as unknown as { caption: string }).caption =
        "그래프다!";
      expect(checkSection(section, loud).issues).toContainEqual(
        expect.objectContaining({
          code: "forbidden-character",
          format: "book",
        }),
      );
    });

    it("그림이 없는 원고의 해시는 그대로이고, 그림 · 스펙이 바뀌면 해시가 바뀐다", () => {
      const plain = draftSchema.parse(draft());
      expect(sectionSha256({ ...plain, figures: [] })).toBe(
        sectionSha256(plain),
      );
      const pending = draftSchema.parse(withFigures());
      const drawn = draftSchema.parse(
        withFigures([{ ...withFigures().figures![0]!, spec } as never]),
      );
      expect(sectionSha256(pending)).not.toBe(
        sectionSha256({ ...pending, figures: undefined }),
      );
      expect(sectionSha256(drawn)).not.toBe(sectionSha256(pending));
    });

    it("스펙 누락과 엔진 실패는 기존에 저장된 원고와 그림을 보존한다", async () => {
      const root = mkdtempSync(join(tmpdir(), "textbook-figure-"));
      try {
        const options = { root, personas, leak };
        const input = conceptManuscriptWithFigure();
        const figure = input.figures![0]!;
        expect(
          (
            await commitSection(
              section,
              { ...input, figures: [{ ...figure, spec: undefined }] },
              [],
              options,
            )
          ).issues,
        ).toContainEqual(
          expect.objectContaining({ code: "figure-pending", id: "f1" }),
        );
        expect(existsSync(join(root, "m1"))).toBe(false);
        expect(
          (await commitSection(section, input, [], options)).issues,
        ).toEqual([]);
        const file = join(root, "m1", "figures.json");
        const original = readJson(file);
        const failed = await commitSection(
          section,
          {
            ...input,
            figures: [{ ...figure, spec: { version: 2, extra: true } }],
          },
          [],
          options,
        );
        expect(failed.issues).toContainEqual(
          expect.objectContaining({
            code: "figure-render",
            id: "f1",
            message: expect.stringContaining("extra"),
          }),
        );
        expect(readJson(file)).toEqual(original);
        expect(loadStoredManuscript("m1", "01-01", root).draft).toEqual(input);
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    });

    it("실제 엔진 도형과 MathJax 라벨을 변환하여 저장하고 집계한다", async () => {
      const root = mkdtempSync(join(tmpdir(), "textbook-figure-"));
      try {
        const input = conceptManuscriptWithFigure();
        const sha = sectionSha256(input);
        const result = await commitSection(section, input, [], {
          root,
          personas,
          leak,
        });
        expect(result.issues).toEqual([]);
        expect(result.sectionSha256).toBe(sha);
        const file = join(root, "m1", "figures.json");
        const saved = readJson(file);
        const { id, size, alt, spec } = input.figures![0]!;
        expect(saved).toEqual({
          sections: {
            "01-01": {
              sectionSha256: sha,
              figures: [
                {
                  id,
                  size,
                  alt,
                  spec,
                  svg: expect.stringContaining('data-label="3"'),
                },
              ],
            },
          },
        });
        expect(JSON.stringify(saved)).toContain("var(--tb-figure-fill)");
        expect(JSON.stringify(saved)).toContain("var(--tb-figure-halo)");
        expect(JSON.stringify(saved)).toContain("currentColor");
        expect(JSON.stringify(saved)).not.toMatch(/#fff(?:fff)?/i);
        expect(buildStatus(root, personas)).toContain("그림 1/1");
        const stale = structuredClone(saved) as {
          sections: Record<string, { sectionSha256: string }>;
        };
        stale.sections["01-01"]!.sectionSha256 = "0".repeat(64);
        writeJson(file, stale);
        expect(buildStatus(root, personas)).toContain("그림 0/1");
        expect(
          (
            await commitSection(section, example().draft, [], {
              root,
              personas,
              leak,
            })
          ).issues,
        ).toEqual([]);
        expect(readJson(file)).toEqual({ sections: {} });
      } finally {
        rmSync(root, { recursive: true, force: true });
      }
    });
  });

  it("같은 원문 창 검사에서 용어는 허용하고 원문 겹침은 막는다", () => {
    const phrase = "테스트전용용어는그대로쓸수있다";
    const index = textbookLeakIndex([
      { terms: [{ term: phrase, sentence: `${phrase} 다른 문장도 덧붙인다` }] },
    ]);
    expect(index.firstHit(phrase)).toBeUndefined();
    const input = draft();
    input.book[0].markdown += " 테스트 전용 문장을 그대로 옮겨 쓰면 걸린다.";
    expect(checkSection(section, input, leak).issues).toContainEqual(
      expect.objectContaining({ code: "textbook-leak", format: "book" }),
    );
  });

  it("초등 집필 묶음에 은행 항목, 세 형식 견본, 집필 규칙을 함께 넣는다", () => {
    const elementary = findSection("e3", "1-1-1");
    const spec = "## 블록 꼴\n규격\n## 집필 규칙\n규칙";
    const brief = buildAuthoringBrief(elementary, spec, example().draft);
    expect(brief).toContain(spec);
    expect(brief).toContain("e3-1-1-1-c1");
    expect(brief).toContain("중1 01-01 세 형식 원고 견본");
    expect(brief).toContain("e3-1-1-1-xc1");
    expect(brief).toContain(
      "적용 문항의 문제와 답을 그대로 예제로 옮기지 않는다",
    );
    expect(brief).toContain(
      `${elementary.dialogue.min}~${elementary.dialogue.max}차례`,
    );
  });

  it("인물 프롬프트 원문을 바이트 그대로 앞에 두고 두 형식의 발화를 건넨다", () => {
    const id = "student-f1";
    const { prompt } = assembleDialoguePersona(personas, id);
    const manuscript = example();
    const brief = buildVoiceBrief(manuscript, "m1", "01-01", id, personas);
    expect(Buffer.from(brief).subarray(0, Buffer.byteLength(prompt))).toEqual(
      Buffer.from(prompt),
    );
    expect(brief.slice(prompt.length)).toContain('"lecture"');
    expect(
      voiceTargets(manuscript.draft, id).dialogue.map(({ role }) => role),
    ).toEqual(expect.arrayContaining(["student1", "student2"]));
  });

  it("동일한 버릇을 형식마다 따로 세고 강의 발화도 길이 위반을 잡는다", () => {
    const id = "teacher-f1";
    const content = draftSchema.parse(draft());
    const habits = "잘 봤어. $2$를 생각해 보자.";
    content.dialogue[0].markdown = habits;
    const say = content.lecture.find(
      (block) => block.kind === "say" && block.role === "teacher",
    );
    if (say?.kind !== "say") throw new Error("교사 say가 필요합니다.");
    say.markdown = habits;
    const manuscript = {
      draft: content,
      sectionSha256: sectionSha256(content),
    };
    const targets = voiceTargets(content, id);
    const { revision, promptSha256 } = personaStamp(personas, id);
    const voice = {
      characterId: id,
      revision,
      promptSha256,
      sectionSha256: manuscript.sectionSha256,
      dialogue: Object.fromEntries(
        targets.dialogue.map(({ id, markdown }) => [id, markdown]),
      ),
      lecture: Object.fromEntries(
        targets.lecture.map(({ id, markdown }) => [id, markdown]),
      ),
    };
    // 뼈대를 그대로 말씨로 썼으니 뼈대 복사 막힘만 난다(그 셈은 textbookVoiceUnchangedSkeleton.test.ts).
    expect(
      checkSectionVoice(manuscript, voice, personas).issues.filter(
        ({ code }) => code !== "unchanged-skeleton",
      ),
    ).toEqual([]);
    voice.lecture[say.blockId] +=
      " 이유가 정말 아주 많이 있으니까 자세하게 다 이야기해 보자.";
    expect(
      checkSectionVoice(manuscript, voice, personas).issues,
    ).toContainEqual(
      expect.objectContaining({
        code: "length",
        id: say.blockId,
        format: "lecture",
      }),
    );
  });

  it("승인된 첫 조각에서 대화 36차례와 20명의 대화 말씨를 읽고 검사한다", () => {
    const manuscript = example();
    expect(manuscript.draft.dialogue).toHaveLength(36);
    expect(checkSection(section, manuscript.draft).issues).toEqual([]);
    let count = 0;
    for (const { id } of TEXTBOOK_CHARACTERS) {
      const stored = readVoiceFile(join(approvedRoot, "m1"), id)!;
      const { characterId, revision, promptSha256 } = stored;
      const voice = stored.sections["01-01"];
      expect(voice.lecture).toEqual({});
      const result = checkSectionVoice(
        manuscript,
        { ...voice, characterId, revision, promptSha256 },
        personas,
      );
      expect(result.issues).toEqual([]);
      count += result.checkedLines;
    }
    expect(count).toBe(340);
  });

  it("손으로 고친 말씨를 다시 막고 뼈대 변경 시 기존 말씨와 검산을 무효화한다", async () => {
    const root = mkdtempSync(join(tmpdir(), "textbook-formats-"));
    try {
      const options = { root, personas, leak };
      const manuscript = example();
      const id = "teacher-f1";
      const original = readVoiceFile(join(approvedRoot, "m1"), id)!;
      const { characterId, revision, promptSha256 } = original;
      const voice = {
        characterId,
        revision,
        promptSha256,
        ...original.sections["01-01"],
      };
      expect(
        (await commitSection(section, manuscript.draft, [voice], options))
          .sectionSha256,
      ).toBe(manuscript.sectionSha256);
      const directory = join(root, "m1");
      writeJson(join(directory, "review.json"), [
        {
          sectionKey: section.sectionKey,
          sectionSha256: manuscript.sectionSha256,
          verdict: "합격",
          notes: "검산 완료",
        },
      ]);
      expect(buildStatus(root, personas)).toContain(
        "대화 말씨 1/20 · 강의 말씨 0/20 | 합격 · 검산 완료",
      );
      expect(buildStatus(root, personas)).toContain(
        "## 기본 은행 개념 2개 이하 소단원",
      );
      const file = readVoiceFile(directory, id)!;
      file.sections["01-01"].dialogue["1"] += "!";
      writeJson(voicePath(directory, id), file);
      expect(
        (await commitSection(section, manuscript.draft, [], options)).issues,
      ).toContainEqual(
        expect.objectContaining({
          code: "forbidden-character",
          format: "dialogue",
        }),
      );
      const changed = structuredClone(manuscript.draft);
      const block = changed.book.find(({ kind }) => kind === "text");
      if (block?.kind !== "text") throw new Error("본문 블록이 필요합니다.");
      block.markdown += " 기준은 약수의 수이다.";
      expect(
        (await commitSection(section, changed, [voice], options)).issues,
      ).toContainEqual(expect.objectContaining({ code: "voice-section-hash" }));
      expect(loadStoredManuscript("m1", "01-01", root).sectionSha256).toBe(
        manuscript.sectionSha256,
      );
      expect(
        (await commitSection(section, changed, [], options)).issues,
      ).toEqual([]);
      expect(readVoiceFile(directory, id)?.sections["01-01"]).toBeUndefined();
      expect(buildStatus(root, personas)).toContain(
        "대화 말씨 0/20 · 강의 말씨 0/20 | 재검산 필요",
      );
    } finally {
      rmSync(root, { recursive: true, force: true });
    }
  });
});
