// @vitest-environment node
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import {
  TEXTBOOK_CHARACTERS,
  type TextbookCharacterId,
} from "@/lib/textbook/characters";
import { readDialoguePersonas } from "@/lib/textbook/scripts/personas/personas.node";
import {
  checkDialogueVoices,
  DIALOGUE_VOICE_CHECKER_VERSION,
  endingOnlyChange,
  sameAsSkeleton,
  UNCHANGED_SKELETON_RULE,
} from "@/lib/textbook/scripts/voiceCheck";
import {
  loadStoredManuscript,
  readVoiceFile,
} from "../../../scripts/textbook-formats/store";
import {
  buildVoiceBrief,
  checkSectionVoice,
  personaStamp,
} from "../../../scripts/textbook-formats/voiceBrief";
import badFixture from "../fixtures/textbookDialogueVoices/unchanged-skeleton-m3-02-01.json";

const personas = readDialoguePersonas();
// 되돌린 커밋 636585b09 의 중3 02-01 teacher-f2 · student-m1 대화 · 강의 말씨와 그때 뼈대.
const bad = badFixture as unknown as {
  samples: {
    characterId: string;
    format: string;
    skeleton: Line[];
    voices: Record<string, string>;
  }[];
};
// 원장님 확정 견본(커밋 7734cdfba 의 중1 01-01 원고와 20명 말씨)을 그대로 옮겨 둔 고정 자료.
const approvedRoot = fileURLToPath(
  new URL("../fixtures/textbookConceptFormats/2026-12", import.meta.url),
);
const approved = () => loadStoredManuscript("m1", "01-01", approvedRoot);

type Line = { id: string; role: string; markdown: string } & Record<
  string,
  unknown
>;
/** voiceBrief 가 한 형식을 검사기에 넘기는 꼴 그대로 한 인물의 말씨를 잰다. */
function checkOne(
  id: TextbookCharacterId,
  skeleton: Line[],
  voices: Record<string, string>,
) {
  const group = id.startsWith("teacher") ? "teacher" : "student";
  const turns = skeleton.flatMap(({ id: lineId, role }, i) =>
    Object.hasOwn(voices, lineId)
      ? [{ index: i + 1, role, voices: { [id]: voices[lineId] } }]
      : [],
  );
  const filled = JSON.stringify({ turns });
  const empty = JSON.stringify({ turns: [] });
  return checkDialogueVoices(
    {
      skeleton: JSON.stringify(
        skeleton.map((line, i) => ({
          role: line.role,
          expression: line.expression,
          purpose: line.purpose,
          lessonTitle: line.lessonTitle,
          markdown: line.markdown,
          index: i + 1,
          kind: "speech",
        })),
      ),
      teacher: group === "teacher" ? filled : empty,
      student: group === "student" ? filled : empty,
    },
    personas,
    { characterId: id },
  );
}
const codes = (list: { code: string }[], code: string) =>
  list.filter((entry) => entry.code === code);

describe("뼈대와 같은 줄 · 끝만 바꾼 줄 판별", () => {
  it("공백 · NFC 차이는 같은 줄로 본다", () => {
    const base = "$a^n$은 **거듭제곱**이야.";
    expect(sameAsSkeleton(base, ` $a^n$은   **거듭제곱**이야.\n`)).toBe(true);
    expect(sameAsSkeleton("가", "가")).toBe(true);
    expect(sameAsSkeleton(base, "$a^n$은 **거듭제곱**이지.")).toBe(false);
  });

  it("문장마다 마지막 어절만 다르면 끝만 바꿈이다", () => {
    const base = "방금 고른 $2$는 소수야. 왜 그럴까?";
    expect(endingOnlyChange(base, "방금 고른 $2$는 소수지. 왜 그럴까?")).toBe(
      true,
    );
    expect(
      endingOnlyChange(base, "방금 고른 $2$는 소수란다. 왜 그런지 볼까?"),
    ).toBe(false);
    expect(endingOnlyChange(base, "아까 고른 $2$는 소수야. 왜 그럴까?")).toBe(
      false,
    );
    expect(endingOnlyChange(base, base)).toBe(false);
  });

  it("수식 · 굵은 용어 · 이름 자리는 빼고 견준다", () => {
    expect(
      endingOnlyChange(
        "{s1|이/가} 말한 $a^3$이 **세제곱**이야.",
        "{s2|이/가} 말한 $b^2$이 **제곱**이지.",
      ),
    ).toBe(true);
  });
});

describe("견본은 통과한다", () => {
  it("확정 견본 20명 340줄에 뼈대 복사 막힘 · 신호가 없다", () => {
    const manuscript = approved();
    let lines = 0;
    for (const { id } of TEXTBOOK_CHARACTERS) {
      const stored = readVoiceFile(join(approvedRoot, "m1"), id)!;
      const { characterId, revision, promptSha256 } = stored;
      const result = checkSectionVoice(
        manuscript,
        { ...stored.sections["01-01"], characterId, revision, promptSha256 },
        personas,
      );
      expect(result.issues).toEqual([]);
      expect(
        result.signals.filter(({ code }) =>
          ["unchanged-skeleton", "ending-only"].includes(code),
        ),
      ).toEqual([]);
      lines += result.checkedLines;
    }
    expect(lines).toBe(340);
  });
});

describe("되돌린 Gemini 묶음은 막힌다", () => {
  it.each(
    bad.samples.map((sample) => [sample.characterId, sample.format, sample]),
  )("%s · %s", (_id, _format, sample) => {
    const result = checkOne(
      sample.characterId as TextbookCharacterId,
      sample.skeleton,
      sample.voices,
    );
    expect(result.checkerVersion).toBe(DIALOGUE_VOICE_CHECKER_VERSION);
    expect(codes(result.issues, "unchanged-skeleton")).toHaveLength(1);
    expect(codes(result.signals, "ending-only")).toHaveLength(1);
  });

  it("검사기 판을 올렸다", () => {
    expect(DIALOGUE_VOICE_CHECKER_VERSION).toBe(2);
  });
});

describe("문턱 경계", () => {
  // 견본의 teacher-f4(끝만 바꾼 줄 0) 대화 18줄에서 앞 n줄을 쓰고 그 가운데 k줄을 뼈대로 되돌린다.
  function mixed(n: number, same: number, ending = 0) {
    const id = "teacher-f4" as const;
    const manuscript = approved();
    const skeleton = manuscript.draft.dialogue
      .filter(({ kind, role }) => kind === "speech" && role === "teacher")
      .slice(0, n)
      .map(({ turnId, role, expression, purpose, lessonTitle, markdown }) => ({
        id: String(turnId),
        role,
        expression,
        purpose,
        lessonTitle,
        markdown,
      }));
    const stored = readVoiceFile(join(approvedRoot, "m1"), id)!.sections[
      "01-01"
    ].dialogue;
    const voices = Object.fromEntries(
      skeleton.map(({ id: lineId, markdown }, i) => [
        lineId,
        i < same
          ? markdown
          : i < same + ending
            ? markdown.replace(/([가-힣]+)([.?])$/u, "$1요$2")
            : stored[lineId],
      ]),
    );
    expect(personaStamp(personas, id).revision).toBeGreaterThan(0);
    return checkOne(id, skeleton, voices);
  }

  it("10줄 가운데 1줄(10%)은 아무것도 내지 않는다", () => {
    const result = mixed(10, 1);
    expect(codes(result.issues, "unchanged-skeleton")).toEqual([]);
    expect(codes(result.signals, "unchanged-skeleton")).toEqual([]);
  });

  it("10줄 가운데 2줄(20%)은 신호, 3줄(30%)은 막힘", () => {
    const two = mixed(10, 2);
    expect(codes(two.issues, "unchanged-skeleton")).toEqual([]);
    expect(codes(two.signals, "unchanged-skeleton")).toHaveLength(1);
    const three = mixed(10, 3);
    expect(codes(three.issues, "unchanged-skeleton")).toEqual([
      expect.objectContaining({
        characterId: "teacher-f4",
        message: expect.stringContaining("3/10줄 30%"),
      }),
    ]);
  });

  it("4줄 이하는 전부 같아도 막지 않고 신호만, 5줄부터 막는다", () => {
    expect(UNCHANGED_SKELETON_RULE.minLinesToBlock).toBe(5);
    const two = mixed(2, 1);
    expect(codes(two.issues, "unchanged-skeleton")).toEqual([]);
    expect(codes(two.signals, "unchanged-skeleton")).toHaveLength(1);
    const four = mixed(4, 4);
    expect(codes(four.issues, "unchanged-skeleton")).toEqual([]);
    const five = mixed(5, 2);
    expect(codes(five.issues, "unchanged-skeleton")).toHaveLength(1);
  });

  it("끝만 바꾼 줄은 막지 않고, 같은 줄과 합쳐 45%를 넘으면 신호", () => {
    const near = mixed(10, 1, 3);
    expect(codes(near.issues, "unchanged-skeleton")).toEqual([]);
    expect(codes(near.signals, "ending-only")).toEqual([]);
    const over = mixed(10, 1, 4);
    expect(codes(over.issues, "unchanged-skeleton")).toEqual([]);
    expect(codes(over.signals, "ending-only")).toEqual([
      expect.objectContaining({
        message: expect.stringContaining("5/10줄 50%"),
      }),
    ]);
  });
});

describe("지시문", () => {
  it("공통 규칙에 «인물마다 새로 쓴다»를 싣는다", () => {
    const brief = buildVoiceBrief(
      approved(),
      "m1",
      "01-01",
      "teacher-f1",
      personas,
    );
    expect(brief).toContain(
      "말씨는 인물마다 새로 쓴다. 뼈대 문장을 그대로 두거나 끝맺음만 바꾸지 않는다. 스크립트로 문장을 치환해 만들지 않는다.",
    );
  });
});
