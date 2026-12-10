// @vitest-environment node
/**
 * 전국 영어듣기능력평가 대본 PDF 글(`pdftotext -layout`)을 문항별 문장으로 읽기(D-166).
 * 🔴 아래 대화는 이 시험을 위해 지어 쓴 글이다 — 원본 대본을 저장소에 옮겨 싣지 않는다(10-06 정리 원칙).
 * 꼴(쪽 바닥 · 문항 머리 · 무대 지시 · 빈칸 답 줄 · 묶음 발문)만 원본 대본을 따랐다.
 */
import { describe, expect, it } from "vitest";
import { parseNationalListeningScript } from "@/lib/english/listening/nationalScript";

const FOOTER = "- 1 -   ⓒ저작권자는 어느 교육청 및 어느 기관입니다(중2).";
const text = `  2099학년도 제9회 어느 영어듣기능력평가 대본(중2)

시그널 IN
 ANN : 여러분 안녕하십니까? 지금부터 시험을 시작
       하겠습니다.
시그널 OUT
 ANN : 이제 시작하겠습니다.

${FOOTER}
1번 다음을 듣고, 내일 날씨로 가장 적절한 것을 고르시오.
M: Hello. Here is the weather for tomorrow. It will be cloudy in the
   morning, but it will clear up by evening.

2번 대화를 듣고, 두 사람이 만날 장소를 고르시오.
[Phone rings.]
W: Hi, Bram. Are you near the bakery?
M: Not yet. [Pause] Let's meet at the gate.

3번 대화를 듣고, 여자가 할 일로 가장 적절한 것을
    고르시오.

B: Mom, could you check my bag?
G: Sure, Mr. Lee asked me first, though.


${FOOTER.replace("1", "2")}
【4-5】대화를 듣고, 남자의 마지막 말에 이어질 여자의 말로 가장 적절한 것을
  고르시오.

4번
M: It's 3,500 won.
W: ________________________________________________

5번
W: I lost my cap.
M: Where did you last see it?
W: ________________________________________________

${FOOTER.replace("1", "3")}
【6-7】 다음을 듣고, 물음에 답하시오.
W: Good afternoon. Today I will talk about three old bridges. The first one
   is made of stone.

6번 여자가 하는 말의 주제로 가장 적절한 것을 고르시오.


7번 언급된 재료가 아닌 것을 고르시오.

8번 다음 상황 설명을 듣고, Dorian이 Selin에게 할 말로 가장 적절한 것을
    고르시오.
M: Dorian and Selin are in the same club. In this situation, what would Dorian
   most likely say to Selin?
Dorian: Selin, ______________________________________________

9번 다음 상황 설명을 듣고, Bram이 Selin에게 할 말로 가장 적절한 것을
    고르시오.
W: Bram lends Selin a map. In this situation, what would Bram most likely
   say to Selin?
Bram: Selin,

10번 다음 상황 설명을 듣고, Ms. Kwan이 Dorian에게 할 말로 가장 적절한 것을
    고르시오.
M: Ms. Kwan sees Dorian at the gate. In this situation, what would Ms.
   Kwan most likely say to Dorian?
Ms. Kwan: Dorian,

${FOOTER.replace("1", "4")}
시그널 IN
 ANN : 수고하셨습니다.
시그널 OUT
`;

describe("전국 듣기평가 대본 읽기", () => {
  const questions = parseNationalListeningScript(text);
  it("문항 번호마다 한국어 발문과 영어 문장을 가른다", () => {
    expect(questions.map((q) => q.number)).toEqual([
      1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
    ]);
    expect(questions[0]).toEqual({
      number: 1,
      promptKo: "다음을 듣고, 내일 날씨로 가장 적절한 것을 고르시오.",
      sentences: [
        { speaker: "M", en: "Hello." },
        { speaker: "M", en: "Here is the weather for tomorrow." },
        {
          speaker: "M",
          en: "It will be cloudy in the morning, but it will clear up by evening.",
        },
      ],
    });
  });
  it("무대 지시는 빼고, 줄을 넘긴 발문은 이어 붙인다", () => {
    expect(questions[1].sentences).toEqual([
      { speaker: "W", en: "Hi, Bram." },
      { speaker: "W", en: "Are you near the bakery?" },
      { speaker: "M", en: "Not yet." },
      { speaker: "M", en: "Let's meet at the gate." },
    ]);
    expect(questions[2].promptKo).toBe(
      "대화를 듣고, 여자가 할 일로 가장 적절한 것을 고르시오.",
    );
    expect(questions[2].sentences.map((s) => s.speaker)).toEqual(["B", "G"]);
  });
  it("묶음 발문은 묶인 문항마다 쓰고, 빈칸 답 줄은 소리가 없으니 뺀다", () => {
    const prompt =
      "대화를 듣고, 남자의 마지막 말에 이어질 여자의 말로 가장 적절한 것을 고르시오.";
    expect(questions[3]).toEqual({
      number: 4,
      promptKo: prompt,
      sentences: [{ speaker: "M", en: "It's 3,500 won." }],
    });
    expect(questions[4].promptKo).toBe(prompt);
    expect(questions[4].sentences).toHaveLength(2);
  });
  it("공유 지문 묶음은 묶인 문항마다 같은 문장을 쓰고 공유 범위를 적는다", () => {
    const shared = [
      { speaker: "W", en: "Good afternoon." },
      { speaker: "W", en: "Today I will talk about three old bridges." },
      { speaker: "W", en: "The first one is made of stone." },
    ];
    expect(questions[5]).toEqual({
      number: 6,
      promptKo: "여자가 하는 말의 주제로 가장 적절한 것을 고르시오.",
      sentences: shared,
      shared: { from: 6, to: 7 },
    });
    expect(questions[6]).toMatchObject({
      number: 7,
      sentences: shared,
      shared: { from: 6, to: 7 },
    });
    expect(questions[4]).not.toHaveProperty("shared");
  });
  it("이름이 붙은 빈칸 답 줄(«Dorian: Selin, ____»)도 뺀다", () => {
    expect(questions[7].sentences).toEqual([
      { speaker: "M", en: "Dorian and Selin are in the same club." },
      {
        speaker: "M",
        en: "In this situation, what would Dorian most likely say to Selin?",
      },
    ]);
  });
  it("밑줄이 선으로 그려져 글에 없는 답 줄(«이름: 이름,» · «호칭. 이름: 이름,»)도 소리가 없어 뺀다", () => {
    expect(questions[8].sentences).toEqual([
      { speaker: "W", en: "Bram lends Selin a map." },
      {
        speaker: "W",
        en: "In this situation, what would Bram most likely say to Selin?",
      },
    ]);
    expect(questions[9].sentences).toEqual([
      { speaker: "M", en: "Ms. Kwan sees Dorian at the gate." },
      {
        speaker: "M",
        en: "In this situation, what would Ms. Kwan most likely say to Dorian?",
      },
    ]);
    // 어느 문장에도 «대문자 낱말:» 이 남지 않는다.
    for (const question of questions)
      for (const sentence of question.sentences)
        expect(sentence.en).not.toMatch(/\b[A-Z][A-Za-z'-]*\s*:/);
  });
  it("화자 줄이 «M: 이름,» 에서 줄을 넘겨도 답 줄로 보지 않는다", () => {
    expect(
      parseNationalListeningScript(
        "1번 대화를 듣고 고르시오.\nM: Selin,\n   wait for me.\nW: Okay.\n",
      )[0].sentences,
    ).toEqual([
      { speaker: "M", en: "Selin, wait for me." },
      { speaker: "W", en: "Okay." },
    ]);
  });
  it("쪽 바닥 · 안내(ANN) · 신호 줄은 어느 문항에도 들어가지 않는다", () => {
    const all = JSON.stringify(questions);
    expect(all).not.toMatch(/저작권|ANN|시그널|수고하셨습니다/);
  });
  it("문항이 하나도 없으면 빈 목록이고, 번호가 거꾸로면 알린다", () => {
    expect(
      parseNationalListeningScript("시그널 IN\n ANN : 안녕하세요."),
    ).toEqual([]);
    expect(() =>
      parseNationalListeningScript(
        "2번 대화를 듣고 고르시오.\nM: Hi.\n1번 대화를 듣고 고르시오.\nW: Bye.\n",
      ),
    ).toThrow(/번호/);
  });
});
