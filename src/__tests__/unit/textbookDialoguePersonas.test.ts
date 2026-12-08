// @vitest-environment node
import { createHash } from "node:crypto";
import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { TEXTBOOK_CHARACTERS } from "@/lib/textbook/characters";
import {
  assembleDialoguePersona,
  parseDialoguePersonas,
  readDialoguePersonas,
} from "@/lib/textbook/scripts/personas/personas.node";
import skeleton from "../fixtures/textbookDialogueVoices/skeleton-m1-primes.json";
import teacher from "../fixtures/textbookDialogueVoices/teacher-voices.json";
import student from "../fixtures/textbookDialogueVoices/student-voices.json";

const directory = new URL(
  "../../lib/textbook/scripts/personas/",
  import.meta.url,
);
const readSources = () =>
  Object.fromEntries(
    readdirSync(directory)
      .filter((file) => file.endsWith(".json"))
      .map((file) => [file, readFileSync(new URL(file, directory), "utf8")]),
  );

describe("개념 대화 인물 카드", () => {
  it("인물 목록에서 20명의 이름과 역할을 읽고 고정 예시를 두 개씩 붙인다", () => {
    const { cards } = readDialoguePersonas();
    expect(cards.size).toBe(20);
    for (const { id, role, name } of TEXTBOOK_CHARACTERS) {
      expect(cards.get(id)?.character).toMatchObject({ id, role, name });
      expect(cards.get(id)?.voiceGuidance.examples).toHaveLength(2);
    }
  });

  it("고정 예시 40개가 승인 견본의 해당 대사와 한 글자씩 일치한다", () => {
    for (const [id, card] of readDialoguePersonas().cards) {
      const { turns } = card.character.role === "teacher" ? teacher : student;
      for (const { sectionKey, turnId, purpose, skeleton: base, voiced } of card
        .voiceGuidance.examples) {
        expect(sectionKey).toBe("m1-primes");
        expect(
          skeleton.find(({ index }) => String(index) === turnId),
        ).toMatchObject({ purpose, markdown: base });
        const example = turns.find(({ index }) => String(index) === turnId)!;
        expect((example.voices as Record<string, string>)[id]).toBe(voiced);
      }
    }
  });

  it("중복 키, 누락·추가 파일, 바뀐 ID, 잘못된 역할과 옛 필드를 거절한다", () => {
    const sources = readSources();
    const file = "teacher-f1.json";
    const card = JSON.parse(sources[file]);
    const { [file]: omitted, ...remaining } = sources;
    expect(omitted).toBeDefined();
    expect(() => parseDialoguePersonas(remaining)).toThrow(/teacher-f1/);
    expect(() =>
      parseDialoguePersonas({ ...sources, "guest.json": "{}" }),
    ).toThrow(/guest/);
    expect(() =>
      parseDialoguePersonas({ ...sources, [file]: '{"id":0,"id":1}' }),
    ).toThrow(/Duplicate JSON key/);

    const { name, ...moves } = card.voiceGuidance.moves;
    const changes = [
      { id: "student-f1" },
      { role: "student" },
      { look: "옛 초상화 설명" },
      { never: [] },
      {
        voiceGuidance: {
          ...card.voiceGuidance,
          moves: { ...moves, summarize: name },
        },
      },
      {
        endings: {
          ...card.endings,
          limits: [{ suffixes: ["단다"], maxPerTurn: 1, maxPerSection: 2 }],
        },
      },
    ];
    for (const change of changes) {
      expect(() =>
        parseDialoguePersonas({
          ...sources,
          [file]: JSON.stringify({ ...card, ...change }),
        }),
      ).toThrow(/teacher-f1/);
    }
  });

  it("정해진 순서와 NFC·UTF-8·LF 바이트로 조립하고 카드 내용이 바뀌면 다시 해시한다", () => {
    const id = "teacher-f4";
    const file = `${id}.json`;
    const sources = readSources();
    const assemble = () =>
      assembleDialoguePersona(parseDialoguePersonas(sources), id);
    const original = assemble();
    expect(assemble()).toEqual(original);
    expect(original.promptSha256).toBe(
      createHash("sha256")
        .update(Buffer.from(original.prompt, "utf8"))
        .digest("hex"),
    );
    expect(original.promptSha256).toBe(
      "dc83e286b451974ed4c1abeda031b0d032b59dc09e07bf920b25e0d72988a136",
    );
    expect(original.prompt).toBe(original.prompt.normalize("NFC"));
    expect(original.prompt).toMatch(/[^\n]\n$/);
    expect(original.prompt).not.toContain("\r");
    const order = [
      "공통 규칙",
      id,
      "말씨 요약",
      "명명",
      "종결",
      "학년 메모",
      "고정 예시",
    ];
    let at = -1;
    for (const phrase of order) {
      const next = original.prompt.indexOf(phrase, at + 1);
      expect(next).toBeGreaterThan(at);
      at = next;
    }
    expect(original.cardMarkdown).toContain("윤서 선생님");
    expect(original.prompt).toContain(original.cardMarkdown);
    expect(original.prompt).toContain(
      "두 어미를 합쳐 대사당 한 번, 소단원당 두 번",
    );
    sources[file] = sources[file].normalize("NFD").replaceAll("\n", "\r\n");
    expect(assemble()).toEqual(original);
    const card = JSON.parse(sources[file]);
    card.voiceGuidance.summary += "봄";
    sources[file] = JSON.stringify(card);
    expect(assemble().promptSha256).not.toBe(original.promptSha256);
  });
});
