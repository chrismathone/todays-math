// @vitest-environment node
/** 듣기 대본 · 문항 만들기 — 프롬프트 · 검증기 · 한 번 고쳐 쓰기. 모델은 부르지 않는다(전송을 넣어 준다). */
import { describe, expect, it, vi } from "vitest";
import {
  listeningGenerateRequestSchema,
  listeningGenerateTypeSchema,
  listeningScriptDraftSchema,
  type ListeningGenerateRequest,
} from "@/contracts/englishListeningGenerate.contract";
import { listeningDraftGroupInputSchema } from "@/contracts/englishListeningHttp.contract";
import { AiConfigError } from "@/lib/ai/errors";
import {
  ENGLISH_REFINE_BUDGET_MS,
  EnglishDraftRejectedError,
} from "@/lib/english/generate";
import {
  LISTENING_SCRIPT_WORDS,
  listeningWordRange,
} from "@/lib/english/listening/generate/levels";
import {
  buildListeningSystemPrompt,
  buildListeningUserPrompt,
  planListeningItems,
  type ListeningItemPlan,
} from "@/lib/english/listening/generate/prompt";
import { generateListeningScript } from "@/lib/english/listening/generate/script";
import { listeningGroupFromItem } from "@/lib/english/listening/generate/toGroup";
import { validateListeningScript } from "@/lib/english/listening/generate/validate";

const request: ListeningGenerateRequest = {
  grade: "중1",
  difficulty: "mid",
  count: 1,
  types: ["detail"],
};
const plan: ListeningItemPlan[] = [{ type: "detail", answer: 2 }];
/** 우리가 새로 쓴 짧은 대화(45단어) — 중1 «중»은 24 ~ 82단어 */
const line = (speaker: string, text: string, translation: string) => ({
  speaker,
  text,
  translation,
});
const item = (patch: Record<string, unknown> = {}) => ({
  type: "detail",
  prompt: "대화를 듣고, 여자가 가져올 물건으로 가장 적절한 것을 고르시오.",
  lines: [
    line("M", "Are you ready for the picnic tomorrow?", "내일 소풍 준비됐니?"),
    line("W", "Almost, but I still need a blanket.", "거의, 담요가 필요해."),
    line("M", "Don't worry, I have a big one.", "걱정 마, 큰 게 있어."),
    line("M", "Can you bring some orange juice?", "오렌지 주스 가져올래?"),
    line("W", "Sure, I'll buy two bottles tonight.", "응, 오늘 밤 두 병 살게."),
    line("M", "Great, see you at the park gate.", "좋아, 공원 문에서 봐."),
  ],
  choices: ["담요", "오렌지 주스", "샌드위치", "카메라", "모자"],
  answer: 2,
  explanation: "여자는 오렌지 주스를 사 오겠다고 했습니다.",
  evidence: ["Can you bring some orange juice?"],
  ...patch,
});
const script = (...items: unknown[]) => ({ title: "소풍 준비", items });
const check = (value: unknown, plans = plan) =>
  validateListeningScript(value, request, plans);
const issuesOf = (value: unknown, plans = plan) => {
  const verdict = check(value, plans);
  return verdict.ok ? [] : verdict.issues.map((issue) => issue.message);
};

describe("요청 계약", () => {
  it("그림 유형 · 겹친 유형 · 유형보다 적은 문항 수를 받지 않는다", () => {
    const ok = (patch: object) =>
      listeningGenerateRequestSchema.safeParse({ ...request, ...patch })
        .success;
    expect(ok({})).toBe(true);
    expect(ok({ types: ["visual"] })).toBe(false);
    expect(ok({ types: ["unknown"] })).toBe(false);
    expect(ok({ count: 2, types: ["detail", "detail"] })).toBe(false);
    expect(ok({ count: 1, types: ["detail", "gist"] })).toBe(false);
    expect(ok({ count: 11 })).toBe(false);
    expect(ok({ types: [] })).toBe(false);
  });
});

describe("문항 계획과 프롬프트", () => {
  it("유형은 차례로 돌고 정답 번호는 다섯 문항마다 하나씩 다 나온다", () => {
    const planned = planListeningItems({ count: 10, types: ["gist", "reply"] });
    expect(planned.map(({ type }) => type)).toEqual(
      Array.from({ length: 10 }, (_, i) => (i % 2 ? "reply" : "gist")),
    );
    for (const part of [planned.slice(0, 5), planned.slice(5)])
      expect(part.map(({ answer }) => answer).sort()).toEqual([1, 2, 3, 4, 5]);
  });
  it("검증기가 재는 길이 · 유형 · 정답 자리를 그대로 적는다", () => {
    const prompt = buildListeningUserPrompt(request, plan);
    const { target, min, max } = listeningWordRange("중1", "mid");
    expect(target).toBe(LISTENING_SCRIPT_WORDS.중1.mid);
    expect(prompt).toContain(`약 ${target}단어(${min} ~ ${max}단어`);
    expect(prompt).toContain('type "detail" (세부 내용) · 정답은 2번 자리');
    for (const type of listeningGenerateTypeSchema.options)
      expect(
        buildListeningUserPrompt(request, [{ type, answer: 1 }]),
      ).toContain(`- ${type}: `);
    expect(buildListeningSystemPrompt()).toContain('"evidence"');
  });
});

describe("검증기", () => {
  it("맞는 답을 받아 문장마다 id 를 주고 근거를 문장 id 로 바꾼다", () => {
    const verdict = check(script(item()));
    if (!verdict.ok) throw new Error(JSON.stringify(verdict.issues));
    const [built] = listeningScriptDraftSchema.parse(verdict.draft).items;
    expect(new Set(built.lines.map(({ id }) => id)).size).toBe(6);
    expect(built.evidenceLineIds).toEqual([built.lines[3].id]);
  });
  it("모델이 흔히 내는 꼴 차이는 받아 준다", () => {
    const verdict = check(
      script(
        item({
          answer: "②",
          choices: [
            "① 담요",
            "2. 오렌지 주스",
            "3) 샌드위치",
            "카메라",
            "모자",
          ],
          lines: item().lines.map((one) => ({
            ...one,
            speaker: one.speaker === "M" ? "Man" : "woman",
          })),
          evidence: "Can you bring some orange juice? Sure, I'll buy two",
        }),
      ),
    );
    if (!verdict.ok) throw new Error(JSON.stringify(verdict.issues));
    const [built] = verdict.draft.items;
    expect(built.choices.slice(0, 3)).toEqual([
      "담요",
      "오렌지 주스",
      "샌드위치",
    ]);
    expect(built.answer).toBe(2);
    // 두 문장에 걸친 인용은 두 문장 다 근거다
    expect(built.evidenceLineIds).toEqual([
      built.lines[3].id,
      built.lines[4].id,
    ]);
  });
  const lines = item().lines;
  const withLine = (patch: object) =>
    item({ lines: [{ ...lines[0], ...patch }, ...lines.slice(1)] });
  it.each([
    ["정답 번호", item({ answer: 6 }), /정답\(answer\)/],
    ["정답 글자", item({ answer: "담요" }), /정답\(answer\)/],
    ["보기 수", item({ choices: ["담요", "모자"] }), /보기가 5개/],
    [
      "겹친 보기",
      item({ choices: ["담요", "오렌지 주스", "담요 ", "카메라", "모자"] }),
      /1번과 3번이 같습니다/,
    ],
    ["없는 근거", item({ evidence: ["I like rain."] }), /대본에 없습니다/],
    ["빈 근거", item({ evidence: [] }), /근거\(evidence\)가 없습니다/],
    ["모르는 화자", withLine({ speaker: "Narrator" }), /speaker/],
    ["안내 화자", withLine({ speaker: "N" }), /speaker/],
    ["셋째 사람", withLine({ speaker: "B" }), /셋 이상/],
    ["대본의 한글", withLine({ text: "Hi, 민수!" }), /한글/],
    ["괄호 지문", withLine({ text: "[laughs] Are you ready?" }), /괄호 지문/],
    ["이름표", withLine({ text: "M: Are you ready?" }), /이름표/],
    ["한 줄에 셋", withLine({ text: "Hi. Hello. Hey." }), /문장이 셋/],
    ["해석 없음", withLine({ translation: "" }), /translation/],
    [
      "짧은 대본",
      item({ lines: lines.slice(0, 1), evidence: [lines[0].text] }),
      /단어입니다/,
    ],
    ["다른 유형", item({ type: "gist" }), /유형이 "detail"/],
    ["영어 발문", item({ prompt: "What will she bring?" }), /발문/],
    ["해설 없음", item({ explanation: "" }), /해설/],
  ])("%s 을(를) 막는다", (_name, broken, message) => {
    expect(issuesOf(script(broken)).join("\n")).toMatch(message);
  });
  it("호칭과 오전 · 오후의 점은 문장 끝으로 세지 않는다", () => {
    const text = "Mr. Han opens the door at 9 a.m. on Monday.";
    expect(issuesOf(script(withLine({ text })))).toEqual([]);
  });
  it("문항 수 · 같은 대본을 막는다", () => {
    expect(issuesOf(script(item(), item())).join()).toMatch(
      /1개여야 하는데 2개/,
    );
    expect(issuesOf(script(item(), item()), [...plan, ...plan]).join()).toMatch(
      /다른 문항과 대본이 같습니다/,
    );
  });
  it("응답 유형은 두 사람 · 영어 보기이고, 정답 문장이 대본에 나오면 안 된다", () => {
    const reply = [{ type: "reply" as const, answer: 2 }];
    const choices = [
      "It was very cold.",
      "I'll wait for you there.",
      "No, she is my sister.",
      "At the bus stop.",
      "Two dollars each.",
    ];
    const good = item({ type: "reply", choices, evidence: [lines[5].text] });
    expect(issuesOf(script(good), reply)).toEqual([]);
    expect(
      issuesOf(script({ ...good, choices: item().choices }), reply).join(),
    ).toMatch(/모두 영어/);
    const leaked = choices.with(1, "I have a big one");
    expect(
      issuesOf(script({ ...good, choices: leaked }), reply).join(),
    ).toMatch(/대본에 그대로/);
    const alone = lines.map((one) => ({ ...one, speaker: "M" }));
    expect(issuesOf(script({ ...good, lines: alone }), reply).join()).toMatch(
      /두 사람/,
    );
  });
  it("객체가 아닌 답도 던지지 않고 거절한다", () => {
    for (const value of [null, [], "글", { items: [null] }])
      expect(check(value).ok).toBe(false);
  });
});

describe("만들기", () => {
  // random 0 이면 정답 번호는 1 — 정답을 그 자리에 둔다
  const good = JSON.stringify(
    script(
      item({
        answer: 1,
        choices: ["오렌지 주스", "담요", "빵", "카메라", "모자"],
      }),
    ),
  );
  const bad = JSON.stringify(script(item({ evidence: ["I like rain."] })));
  const random = () => 0;
  const answering = (...answers: string[]) => {
    const transport = vi.fn(
      async (_input: { system: string; prompt: string }) => answers.shift()!,
    );
    return transport;
  };
  it("한 번에 통과하면 한 번만 부른다", async () => {
    const transport = answering(good);
    const draft = await generateListeningScript(request, { transport, random });
    expect(draft.items).toHaveLength(1);
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("거절되면 사유와 앞 답을 되먹여 한 번 고쳐 쓴다", async () => {
    const transport = answering(bad, good);
    await generateListeningScript(request, { transport, random });
    const { prompt } = transport.mock.calls[1][0];
    expect(prompt).toContain("[자동 검사가 찾은 문제]");
    expect(prompt).toContain(
      "- 1번 문항: 근거 «I like rain.» 가 대본에 없습니다",
    );
    expect(prompt).toContain('"I like rain."');
  });
  it("고쳐 쓴 것도 거절되면 문항별 사유로 던진다 — 세 번 부르지 않는다", async () => {
    const transport = answering(bad, bad);
    const failure = await generateListeningScript(request, {
      transport,
      random,
    }).catch((cause: unknown) => cause);
    expect(failure).toBeInstanceOf(EnglishDraftRejectedError);
    expect((failure as EnglishDraftRejectedError).issues[0].question).toBe(0);
    expect(transport).toHaveBeenCalledTimes(2);
  });
  it("첫 호출이 오래 걸렸으면 고쳐 쓰지 않는다", async () => {
    const transport = answering(bad, good);
    const times = [0, ENGLISH_REFINE_BUDGET_MS + 1];
    await expect(
      generateListeningScript(request, {
        transport,
        random,
        now: () => times.shift()!,
      }),
    ).rejects.toBeInstanceOf(EnglishDraftRejectedError);
    expect(transport).toHaveBeenCalledTimes(1);
  });
  it("개발에서 전송이 없으면 과금 API 로 내려가지 않는다", async () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("ENGLISH_DEV_AI", "");
    await expect(generateListeningScript(request)).rejects.toBeInstanceOf(
      AiConfigError,
    );
    vi.unstubAllEnvs();
  });
});

describe("초안 → 저장할 묶음", () => {
  const verdict = check(script(item()));
  if (!verdict.ok) throw new Error("픽스처가 틀렸습니다.");
  const [draftItem] = verdict.draft.items;
  it("저장 계약에 맞고, 정답 · 근거 문장 · 유형이 이어진다", () => {
    const group = listeningDraftGroupInputSchema.parse(
      listeningGroupFromItem(draftItem, { level: "중1", model: "시험 모델" }),
    );
    const [question] = group.questions;
    expect(
      question.choices.find(({ id }) => id === question.answerChoiceId)?.text,
    ).toBe("오렌지 주스");
    expect(question.evidenceLineIds).toEqual(draftItem.evidenceLineIds);
    expect(question.metadata?.questionType).toBe("detail");
    expect(group.transcript.text.split("\n")[0]).toBe(
      "M: Are you ready for the picnic tomorrow?",
    );
    expect(group.audio).toBeNull();
    expect(group.transcript.lines?.every(({ time }) => time === null)).toBe(
      true,
    );
  });
  it("발문을 읽히면 안내 줄이 앞에 서고, 학생에게 보일 대본 글에는 들어가지 않는다", () => {
    const group = listeningGroupFromItem(draftItem, {
      level: "중1",
      model: "시험 모델",
      announce: true,
    });
    expect(group.transcript.lines?.[0]).toMatchObject({
      speaker: "N",
      text: draftItem.prompt,
    });
    expect(group.transcript.text).not.toContain(draftItem.prompt);
  });
});
