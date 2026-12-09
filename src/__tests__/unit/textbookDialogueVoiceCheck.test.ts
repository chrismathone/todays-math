// @vitest-environment node
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEXTBOOK_CHARACTERS } from "@/lib/textbook/characters";
import {
  parseDialoguePersonas,
  readDialoguePersonas,
} from "@/lib/textbook/scripts/personas/personas.node";
import { checkDialogueVoices } from "@/lib/textbook/scripts/voiceCheck";
import skeleton from "../fixtures/textbookDialogueVoices/skeleton-m1-primes.json";
import teacher from "../fixtures/textbookDialogueVoices/teacher-voices.json";
import student from "../fixtures/textbookDialogueVoices/student-voices.json";

const sample = () => structuredClone({ skeleton, teacher, student });
type Sample = ReturnType<typeof sample>;
const check = (input: Sample, personas = readDialoguePersonas()) =>
  checkDialogueVoices(
    {
      skeleton: JSON.stringify(input.skeleton),
      teacher: JSON.stringify(input.teacher),
      student: JSON.stringify(input.student),
    },
    personas,
  );

const mutations: [string, (input: Sample) => void, string][] = [
  [
    "인물 하나 빠짐",
    ({ teacher }) => {
      delete (teacher.turns[0].voices as Record<string, string>)["teacher-f2"];
    },
    "missing-voice",
  ],
  [
    "대사 하나 빠짐",
    ({ student }) => {
      student.turns.pop();
    },
    "missing-turn",
  ],
  [
    "판서에 말씨",
    ({ teacher }) => {
      teacher.turns.push({
        index: 8,
        role: "teacher",
        voices: { ...teacher.turns[0].voices },
      });
    },
    "board-voice",
  ],
  [
    "같은 대사 두 번",
    ({ teacher }) => {
      teacher.turns.push(structuredClone(teacher.turns[1]));
    },
    "duplicate-turn",
  ],
  [
    "허락 안 된 말줄임표",
    ({ student }) => {
      student.turns[0].voices["student-f1"] =
        "음… " + student.turns[0].voices["student-f1"];
    },
    "ellipsis-limit",
  ],
  [
    "이름 직접",
    ({ teacher }) => {
      teacher.turns[1].voices["teacher-f1"] = teacher.turns[1].voices[
        "teacher-f1"
      ].replace("방금", "민서야, 방금");
    },
    "explicit-name",
  ],
  [
    "짝 없는 $",
    ({ teacher }) => {
      teacher.turns[0].voices["teacher-f1"] += " $";
    },
    "math-delimiter",
  ],
  [
    "느낌표",
    ({ teacher }) => {
      teacher.turns[0].voices["teacher-m1"] = teacher.turns[0].voices[
        "teacher-m1"
      ].replace("?", "!");
    },
    "forbidden-character",
  ],
  [
    "길이 1.5배",
    ({ teacher }) => {
      teacher.turns[0].voices["teacher-f2"] +=
        " 천천히 하나씩 떠올려 보면서 차분하게 생각해 보자. 서두를 필요 전혀 없어.";
    },
    "length",
  ],
  [
    "해체 선생님이 요",
    ({ teacher }) => {
      teacher.turns[0].voices["teacher-f1"] = teacher.turns[0].voices[
        "teacher-f1"
      ].replace(/보자\.$/, "봐요.");
    },
    "register",
  ],
  [
    "수식 바뀜",
    ({ teacher }) => {
      teacher.turns[0].voices["teacher-f1"] = teacher.turns[0].voices[
        "teacher-f1"
      ].replace("$10$", "$12$");
    },
    "math",
  ],
];

describe("견본 240줄", () => {
  it("막힘 없이 통과하고 두 번째 읽기 신호는 남긴다", () => {
    const result = check(sample());
    expect(result.checkedLines).toBe(240);
    expect(result.issues).toEqual([]);
    expect(result.signals.map(({ code }) => code)).toEqual(
      expect.arrayContaining(["length", "negation", "quantity"]),
    );
  });

  it.each(mutations)("흠을 잡는다 · %s", (_name, mutate, code) => {
    const input = sample();
    mutate(input);
    expect(check(input).issues).toEqual(
      expect.arrayContaining([expect.objectContaining({ code })]),
    );
  });

  it("SSOT의 하린 높임 편집은 막힘을 만들고 결과물 카드는 판정을 바꾸지 않는다", () => {
    const dir = new URL(
      "../../lib/textbook/scripts/personas/",
      import.meta.url,
    );
    const sources = Object.fromEntries(
      readdirSync(dir)
        .filter((name) => name.endsWith(".json"))
        .map((name) => [name, readFileSync(new URL(name, dir), "utf8")]),
    );
    const card = JSON.parse(sources["teacher-f3.json"]);
    card.register = "banmal";
    sources["teacher-f3.json"] = JSON.stringify(card);
    const changed = parseDialoguePersonas(sources);
    const clean = check(sample());
    const input = sample();
    input.teacher.cards[2].register = "해체";
    input.teacher.cards[2].habits = ["반례가"];
    input.student.cards.length = 0;
    expect(check(input)).toEqual(clean);
    const result = check(input, changed);
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          characterId: "teacher-f3",
          code: "register",
        }),
      ]),
    );
    expect(result).toEqual(check(sample(), changed));
  });

  it("중복 JSON 키와 자리 오기를 잡는다", () => {
    const input = sample();
    input.student.turns[0].role = "student2";
    expect(check(input).issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: "turn-role", index: 2 }),
      ]),
    );
    const result = checkDialogueVoices(
      {
        skeleton: JSON.stringify(skeleton),
        teacher: '{"turns":[],"turns":[]}',
        student: JSON.stringify(student),
      },
      readDialoguePersonas(),
    );
    expect(result.issues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          code: "input",
          message: expect.stringContaining("Duplicate JSON key"),
        }),
      ]),
    );
  });

  it("등록에 없는 인물 키를 모두 잡는다", () => {
    const input = sample();
    Object.defineProperty(input.teacher.turns[0].voices, "__proto__", {
      value: "그렇지.",
      enumerable: true,
    });
    expect(check(input).issues).toEqual([
      expect.objectContaining({ code: "voice-role", index: 1 }),
    ]);
  });
});

type Example = {
  role?: string;
  text: string;
  base?: string;
  lockedPhrases?: string[];
};
function focus(characterId: string, examples: Example[]) {
  const character = TEXTBOOK_CHARACTERS.find(({ id }) => id === characterId)!;
  const fixture = examples.map(
    (
      {
        role = character.role === "teacher" ? "teacher" : "student1",
        text,
        base = text,
        lockedPhrases,
      },
      i,
    ) => ({
      skeleton: {
        index: i + 1,
        role,
        kind: "speech",
        purpose: "explanation",
        expression: "neutral",
        lessonTitle: "시험 대화",
        markdown: base,
        lockedPhrases,
      },
      text,
    }),
  );
  const turns = fixture.map(
    ({ skeleton: { index, role, markdown }, text }) => ({
      index,
      role,
      voices: Object.fromEntries(
        TEXTBOOK_CHARACTERS.filter(
          ({ role: group }) => group === character.role,
        ).map(({ id }) => [id, id === characterId ? text : markdown]),
      ),
    }),
  );
  const result = checkDialogueVoices(
    {
      skeleton: JSON.stringify(fixture.map(({ skeleton }) => skeleton)),
      teacher: JSON.stringify({
        turns: character.role === "teacher" ? turns : [],
      }),
      student: JSON.stringify({
        turns: character.role === "student" ? turns : [],
      }),
    },
    readDialoguePersonas(),
  );
  // 이 도우미는 뼈대를 그대로 말씨로 써서 규칙 하나씩 잰다. 뼈대 복사 셈은
  // textbookVoiceUnchangedSkeleton.test.ts 가 따로 잰다.
  const copyCheck = (code: string) =>
    code === "unchanged-skeleton" || code === "ending-only";
  return {
    issues: result.issues
      .filter(
        (event) => !event.characterId || event.characterId === characterId,
      )
      .map(({ code }) => code)
      .filter((code) => !copyCheck(code)),
    signals: result.signals
      .filter((event) => event.characterId === characterId)
      .map(({ code }) => code)
      .filter((code) => !copyCheck(code)),
  };
}

describe("말씨 경계", () => {
  it.each([
    ["teacher-m1", "자, 자연수부터 보자.", []],
    ["teacher-m1", "자연수야. 자, 다음을 보자.", ["habit-position"]],
    ["teacher-m1", "여기서 자, 다음을 보자.", ["habit-position"]],
    ["teacher-m1", "자, 자, 자연수를 보자.", ["habit-position", "habit-limit"]],
    ["teacher-f2", "지금은 자연수야.", []],
    ["teacher-f2", "오, 자연수부터 보자.", ["forbidden-phrase"]],
    ["teacher-f2", "‘맞네.’라고 쓴 풀이야.", []],
    ["teacher-f2", '"맞네."라고 쓴 풀이야.', []],
    ["teacher-f2", "그렇게 봤지.", []],
    ["teacher-f2", "그렇게 봤지?", ["forbidden-ending"]],
    ["teacher-f2", "그렇게 봤네.", ["forbidden-ending"]],
    ["teacher-f2", "그렇게 봤네.다시 보자.", ["forbidden-ending"]],
    ["teacher-m2", "그렇게 나눈 근거는?", []],
    ["teacher-f3", "반례가 있네요. 같이 봐요.", []],
    ["teacher-f3", "답을 다시 보세요.", ["forbidden-ending"]],
    ["teacher-m4", "답을 다시 보세요. 같은 뜻이지요.", []],
    ["teacher-m4", "반례가 있네요?", ["forbidden-ending"]],
    ["teacher-m4", "반례가 있네요, 다시 보지요.", []],
    ["student-f3", "짝수인 소수는 $2$ 하나뿐이고요.", []],
    ["student-f3", "‘맞아?’라고 먼저 물었어요.", []],
    ["student-f3", "답은 $2$.", []],
    ["student-f3", "답은: $2$.", []],
    ["student-f3", "다시 봐.", ["register"]],
    ["student-f3", "그럼 다시 살펴볼까?", ["register"]],
    ["student-f3", "이 수는 소수야.", ["register"]],
    ["student-f3", "그 수를 다시 적어.정답은 이거예요.", ["register"]],
    ["student-f3", "다시 봤어요, 답은 맞아.", ["register"]],
    ["student-f3", "답을 구했습니다.", ["formal-register"]],
    ["student-f3", "답이 무엇입니까?", ["formal-register"]],
    ["teacher-f1", "‘맞아요?’라고 물었어.", []],
    ["teacher-f1", "먼저 생각해요, 그다음 풀어 봐.", []],
    ["student-m5", "음… 이 식부터 볼까요?", []],
    ["student-m5", "음… 답은… 맞아요.", ["ellipsis-limit"]],
    ["student-m5", "음... 답이 맞아요.", ["ellipsis-form"]],
    ["student-m5", "음⋯ 답이 맞아요.", ["ellipsis-form"]],
    ["student-m5", "혹시 답이 맞아요?", ["forbidden-phrase"]],
    ["student-m3", "답은 $1,2,\\ldots$예요.", []],
  ] satisfies [string, string, string[]][])("%s · %s", (id, text, codes) => {
    expect(focus(id, [{ text }]).issues).toEqual(codes);
  });

  it("수식·생략형·인용만 남은 끝은 높임 검토로 보낸다", () => {
    for (const text of ["답은 $2$.", "그렇게 나눈 근거는?", "‘그렇지.’"]) {
      const result = focus("student-f3", [{ text }]);
      expect(result.issues).toEqual([]);
      expect(result.signals).toContain("register");
    }
  });

  it("학생 버릇은 자리별로 막고 두 자리 합계는 신호로 낸다", () => {
    const turns = [
      { role: "student1", text: "조건을 보면 답이 나와요." },
      { role: "student1", text: "그러니까 답이 둘이에요." },
      { role: "student2", text: "조건을 보면 답이 둘이에요." },
    ];
    expect(focus("student-f3", turns)).toEqual({
      issues: [],
      signals: ["combined-habits"],
    });
    turns[2].role = "student1";
    expect(focus("student-f3", turns).issues).toEqual([
      "habit-limit",
      "habit-total",
    ]);
  });

  it("윤서의 단다와 란다를 같은 상한으로 센다", () => {
    expect(
      focus("teacher-f4", [
        { text: "그렇게 된단다." },
        { text: "이게 답이란다." },
      ]).issues,
    ).toEqual([]);
    expect(
      focus("teacher-f4", [
        { text: "그렇게 된단다." },
        { text: "이게 답이란다." },
        { text: "답을 구한단다." },
      ]).issues,
    ).toEqual(["ending-section-limit"]);
    expect(
      focus("teacher-f4", [{ text: "그렇게 된단다. 이게 답이란다." }]).issues,
    ).toEqual(["ending-turn-limit"]);
  });

  it.each([
    [
      "용어와 숫자를 보고 다시 생각해.",
      "**용어**와 숫자를 보고 다시 생각해.",
      "bold",
    ],
    [
      "용어와 숫자를 보고 *다시* 생각해.",
      "용어와 숫자를 보고 다시 생각해.",
      "markup",
    ],
    [
      "용어와 숫자를 보고 다시 생각해.**",
      "용어와 숫자를 보고 다시 생각해.",
      "markup",
    ],
    [
      "용어와 숫자를 보고 [[다시]] 생각해.",
      "용어와 숫자를 보고 다시 생각해.",
      "markup",
    ],
    [
      "{s2|이/가} 한 말을 다시 살펴봐.",
      "{s1|이/가} 한 말을 다시 살펴봐.",
      "name-slot",
    ],
    [
      "{s2} 다음 {s1} 순서대로 말을 해.",
      "{s1} 다음 {s2} 순서대로 말을 해.",
      "name-slot",
    ],
    [
      "자연수를 １２개씩 적어 봐.",
      "자연수를 12개씩 적어 봐.",
      "outside-number",
    ],
    ["정확히 +1.5개씩 적어 봐.", "정확히 -1.5개씩 적어 봐.", "outside-number"],
    ["$x$ 다음 $y$를 적어 봐.", "$y$ 다음 $x$를 적어 봐.", "math"],
    [
      "수식 $\\notACommand$를 쓰고 살펴봐.",
      "수식 $\\notACommand$를 쓰고 살펴봐.",
      "math-render",
    ],
    [
      "수식 $x$의 여집합을 적어 봐.",
      "수식 $x$의 교집합을 적어 봐.",
      "locked-phrase",
    ],
  ])("보존 규칙 · %s", (text, base, code) => {
    const lockedPhrases =
      code === "locked-phrase" ? ["$x$의 교집합"] : undefined;
    expect(
      focus("teacher-f1", [{ text, base, lockedPhrases }]).issues,
    ).toContain(code);
  });
});
