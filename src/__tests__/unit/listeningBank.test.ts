/** 듣기 문항 은행 — 배정표 · 묶음 자리 · 예산 · 문항 검사 · 풀이 판정(2026-12-22). 바깥 부름은 없다. */
import { describe, expect, it } from "vitest";
import path from "node:path";
import {
  BANK_ROOT,
  GRADES,
  LEVELS,
  levelDir,
  openAiKeyName,
  parseBankRef,
  parseRoundRef,
  refFromArgs,
  roundLabel,
  variantRoot,
} from "../../../scripts/listening-practice/variants/lib/paths";
import {
  BANK_FUNCTIONS,
  gradeSlots,
  nearScenarios,
  type BankSlot,
} from "../../../scripts/listening-practice/variants/lib/bankPlan";
import {
  GramIndex,
  WEATHER_PICTURES,
  assembleSource,
  bankDraftSchema,
  BACKSTAGE,
  checkBankItem,
  choiceValue,
  stemFormsFor,
  stemMatches,
  toSourceItem,
  type BankDraft,
} from "../../../scripts/listening-practice/variants/lib/bankItem";
import {
  blindSheet,
  draftText,
  solverPrompt,
  writerPrompt,
} from "../../../scripts/listening-practice/variants/lib/bankPrompt";
import {
  CliPool,
  isLimitText,
  jsonFrom,
  parseFreePercent,
} from "../../../scripts/listening-practice/variants/lib/cliPool";
import {
  afterSolve,
  needsNewScene,
  solverFlags,
  type SolverItem,
} from "../../../scripts/listening-practice/variants/bank-run";
import type { BankRecord } from "../../../scripts/listening-practice/variants/lib/bankStore";
import { soundDefects } from "../../../scripts/listening-practice/variants/bank-audio";
import { budgetGate } from "../../../scripts/listening-practice/variants/lib/budget";
import {
  bankSetKey,
  setKey,
  toBankSet,
} from "../../../scripts/listening-practice/variants/lib/build";

const count = <T>(values: T[]) =>
  values.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map<T, number>());

describe("묶음의 자리와 예산", () => {
  const ref = parseBankRef("중2", "1");
  it("은행은 제 폴더 · 제 열쇠 이름을 쓰고 변형과 섞이지 않는다", () => {
    expect(variantRoot(ref)).toBe(path.join(BANK_ROOT, "중2", "1"));
    expect(levelDir(ref, "mid").startsWith(BANK_ROOT)).toBe(true);
    expect(roundLabel(ref)).toBe("중2 은행 1");
    expect(openAiKeyName(ref)).toBe("OPENAI_API_KEY_PREV");
    const round = parseRoundRef("중2", "2025-1");
    expect(openAiKeyName(round)).toBe("OPENAI_API_KEY");
    expect(variantRoot(round)).toContain("listening-variants");
    expect(bankSetKey(ref, "mid")).not.toBe(`${setKey(round)}:mid`);
  });
  it("--round 와 --bank 는 하나만 · 모르는 묶음은 거절", () => {
    expect(refFromArgs(["--grade", "고1", "--bank", "5"])).toEqual({
      grade: "고1",
      bank: 5,
    });
    expect(refFromArgs(["--grade", "고1", "--round", "2025-1"])).toEqual(
      parseRoundRef("고1", "2025-1"),
    );
    expect(() =>
      refFromArgs(["--grade", "고1", "--bank", "1", "--round", "2025-1"]),
    ).toThrow("하나만");
    for (const bad of ["0", "6", "a", ""])
      expect(() => parseBankRef("고1", bad)).toThrow();
  });
  it("은행의 상한은 명령줄로 올릴 수 없고 덮기도 받지 않는다", () => {
    const gate = (planUsd: number, argv: string[]) =>
      budgetGate({
        ref,
        command: "시험",
        planUsd,
        yes: true,
        argv,
        spent: { roundUsd: 0, totalUsd: 0 },
        budget: { roundCapUsd: 1, totalCapUsd: 20 },
      });
    expect(() => gate(0.9, [])).not.toThrow();
    expect(() => gate(1.5, ["--round-cap", "9"])).toThrow("예산 문");
    expect(() => gate(0.9, ["--total-cap", "0.5"])).toThrow("예산 문");
    expect(() => gate(1.5, ["--over-cap-ok", "급함"])).toThrow("--over-cap-ok");
  });
});

describe("배정표", () => {
  it.each(GRADES)(
    "%s — 300칸 · 유형마다 30 이상 · 정답 넷씩 · 소재 고르게",
    (grade) => {
      const slots = gradeSlots(grade);
      expect(slots).toHaveLength(300);
      expect(new Set(slots.map((s) => s.id)).size).toBe(300);
      expect(gradeSlots(grade)).toEqual(slots);
      for (const [, n] of count(slots.map((s) => s.type)))
        expect(n).toBeGreaterThanOrEqual(30);
      const themes = [...count(slots.map((s) => s.theme)).values()];
      expect(themes).toHaveLength(16);
      expect(Math.max(...themes) - Math.min(...themes)).toBeLessThanOrEqual(5);
      for (const bundle of [1, 2, 3, 4, 5])
        for (const level of LEVELS) {
          const set = slots.filter(
            (s) => s.bundle === bundle && s.level === level,
          );
          expect(set.map((s) => s.number)).toEqual(
            Array.from({ length: 20 }, (_, i) => i + 1),
          );
          expect([...count(set.map((s) => s.answer)).values()]).toEqual([
            4, 4, 4, 4, 4,
          ]);
          for (const [type, n] of count(set.map((s) => s.type)))
            if (type !== "detail" && type !== "reply") expect(n).toBe(2);
        }
    },
  );
  it("지시서의 세부 · 응답 수", () => {
    const of = (grade: (typeof GRADES)[number], type: string) =>
      gradeSlots(grade).filter((s) => s.type === type).length;
    expect(GRADES.map((g) => [of(g, "detail"), of(g, "reply")])).toEqual([
      [80, 40],
      [30, 30],
      [75, 75],
      [60, 60],
      [45, 45],
      [60, 60],
    ]);
  });
  it("한 난이도가 늘 같은 기능만 받지 않는다", () => {
    for (const grade of GRADES)
      for (const level of LEVELS) {
        const visual = gradeSlots(grade).filter(
          (s) => s.type === "visual" && s.level === level,
        );
        expect(new Set(visual.map((s) => s.fn)).size).toBe(
          new Set(BANK_FUNCTIONS[grade].visual!.map((f) => f.key)).size,
        );
      }
  });
  it("닮은 상황을 찾는다", () => {
    const scene = (id: string, situation: string) => ({
      id,
      situation,
      relation: "친구",
      pivot: "때",
    });
    const used = [
      scene("가", "박물관 매표소에서 도자기 특별전 표를 사는 상황"),
    ];
    expect(
      nearScenarios(
        [
          scene("나", "박물관 매표소에서 도자기 특별전 표를 바꾸는 상황"),
          scene("다", "강가에서 새를 세는 조사 준비"),
        ],
        used,
      ).map((n) => [n.id, n.near]),
    ).toEqual([["나", "가"]]);
  });
});

/* ───────────── 문항 하나 ───────────── */
const slot = (over: Partial<BankSlot> = {}): BankSlot => ({
  id: "중2-1-mid-20",
  grade: "중2",
  bundle: 1,
  level: "mid",
  number: 20,
  type: "reply",
  fn: "reply",
  theme: "nature",
  answer: 3,
  subject: "W",
  ...over,
});
const draft = (over: Partial<BankDraft> = {}): BankDraft =>
  bankDraftSchema.parse({
    id: "중2-1-mid-20",
    stem: "대화를 듣고, 남자의 마지막 말에 이어질 여자의 말로 가장 적절한 것을 고르시오.",
    cast: [
      { s: "M", role: "boy", label: "반 친구" },
      { s: "W", role: "girl", label: "반 친구" },
    ],
    lines: [
      ["M", "Did you check the bird box we put on the old tree?"],
      [
        "W",
        "Yes, two small birds moved in last night. They brought dry grass.",
      ],
      ["M", "That was fast! Can we open the box and take a picture?"],
      ["W", "No, they may leave if we open it. We should stay far away."],
      ["M", "Then how can we see them without going near the tree?"],
    ].map(([s, en]) => ({ s, en, ko: "우리말 해석입니다." })),
    choices: [
      "I put the box on the roof.",
      "They like to eat dry grass.",
      "We can watch them from the window.",
      "You should clean the box first.",
      "I took the picture last week.",
    ],
    evidence: "가까이 가지 않고 보는 길을 물었다.",
    notes: ["아님", "아님", "정답", "아님", "아님"],
    ...over,
  });
const empty = () => ({
  original: new GramIndex(),
  variants: new GramIndex(),
  bank: new GramIndex(),
});
const check = (d: BankDraft, s = slot(), indexes = empty()) =>
  checkBankItem(toSourceItem(s, d), indexes);

describe("문항 검사", () => {
  it("바른 문항은 지난다", () => expect(check(draft())).toEqual([]));
  it("발문 꼴 — 사람을 채우고 {X} 만 남긴다", () => {
    const table = slot({
      grade: "중3",
      type: "visual",
      fn: "table",
      subject: "M",
    });
    expect(stemFormsFor(table)).toEqual([
      "다음 표를 보면서 대화를 듣고, 남자가 {X} 고르시오.",
    ]);
    const good =
      "다음 표를 보면서 대화를 듣고, 남자가 구입할 운동화를 고르시오. (표: 모델 · 색 · 가격)";
    expect(stemMatches(table, good)).toBe(true);
    expect(stemMatches(table, good.replace("남자", "여자"))).toBe(false);
    expect(stemMatches(table, good.replace(/ \(.*$/, ""))).toBe(false);
    const meaning = slot({
      grade: "고2",
      type: "inference",
      fn: "meaning",
      subject: "M",
    });
    expect(
      stemMatches(
        meaning,
        "대화를 듣고, 남자가 말한 “It was a close call.”의 의미로 가장 적절한 것을 고르시오.",
      ),
    ).toBe(true);
  });
  it("응답 문항은 상대의 말로 끝난다 · 정답 문장이 대본에 없다", () => {
    const lines = draft().lines;
    expect(check(draft({ lines: lines.slice(0, 4) })).join()).toContain(
      "상대의 말로 끝나야",
    );
    expect(
      check(
        draft({
          lines: lines.map((l, i) =>
            i === 1
              ? { ...l, en: `${l.en} We can watch them from the window.` }
              : l,
          ),
        }),
      ).join(),
    ).toContain("정답 문장이 대본에");
  });
  it("길이 · 한 사람 · 읽을 수 없는 글자 · 상표를 잡는다", () => {
    const lines = draft().lines;
    expect(check(draft({ lines: lines.slice(-2) })).join()).toContain(
      "낱말입니다",
    );
    expect(
      check(
        draft({ lines: lines.map((l) => ({ ...l, s: "M" as const })) }),
      ).join(),
    ).toContain("서로 다른 두 사람");
    const with0 = (en: string) =>
      check(draft({ lines: [{ ...lines[0], en }, ...lines.slice(1)] })).join();
    expect(with0("Did you check the bird box... on the old tree?")).toContain(
      "읽을 수 없는 글자",
    );
    expect(with0("Did you see the bird box on YouTube last night?")).toContain(
      "실제 상표",
    );
  });
  it("정답만 긴 보기를 잡는다", () => {
    const choices = [...draft().choices] as string[];
    choices[2] =
      "We can watch them quietly from the window of the science room upstairs.";
    expect(check(draft({ choices })).join()).toContain("눈에 띄게 깁니다");
  });
  it("값 보기 — 꼴을 읽고 차례를 본다", () => {
    expect(
      ["$12", "3:30 p.m.", "12:10 a.m.", "5월 2일", "화요일", "열둘"].map(
        choiceValue,
      ),
    ).toEqual([12, 930, 10, 202, 1, null]);
    const price = slot({ grade: "중3", type: "number", fn: "price" });
    const values = (choices: string[]) =>
      check(draft({ choices }), price).join();
    expect(values(["$10", "$12", "$14", "$16", "$18"])).not.toContain(
      "값 보기",
    );
    expect(values(["$10", "$14", "$12", "$16", "$18"])).toContain("차례로");
  });
  it("겹침 — 기출은 한 문항 10% · 앞서 만든 문항은 20% · 제 옛 판은 세지 않는다", () => {
    const lines = draft().lines.map((l) => l.en);
    const original = empty();
    original.original.add("기출", [lines[1]]);
    expect(check(draft(), slot(), original).join()).toContain("다른 시험 자료");
    const bank = empty();
    bank.bank.add("중2-1-mid-20", lines);
    expect(check(draft(), slot(), bank)).toEqual([]);
    bank.bank.add("중2-1-low-01", lines);
    expect(check(draft(), slot(), bank).join()).toContain("앞서 만든 문항");
  });
  it("해설에 만드는 사정이 새면 잡고, 근거는 그대로 둔다", () => {
    expect(
      BACKSTAGE.test(
        "보기를 이른 시각부터 놓고 정답을 5번에 두어야 해서 10:00은 넣지 않았다.",
      ),
    ).toBe(true);
    expect(BACKSTAGE.test("정답을 5번에 맞추려고 바꿨다.")).toBe(true);
    for (const fine of [
      "정답",
      "5번 버스에 두고 내린 가방을 찾으려고 전화했다.",
      "여자가 상자를 선반에 놓고 가라고 했다.",
      "정답은 여자가 말한 half an hour 로 갈린다.",
    ])
      expect(BACKSTAGE.test(fine)).toBe(false);
  });

  it("날씨 그림은 정해 둔 것만 · 그림 상황은 번호를 부른다", () => {
    const weather = slot({ type: "visual", fn: "weather" });
    const names = Object.keys(WEATHER_PICTURES).slice(0, 5);
    const made = toSourceItem(weather, draft({ choices: names }));
    expect(made.item.choices.every((c) => c.kind === "image")).toBe(true);
    expect(() =>
      toSourceItem(weather, draft({ choices: ["우박", ...names.slice(1)] })),
    ).toThrow("날씨 보기");
    const scene = slot({ type: "visual", fn: "scene" });
    const pair = draft().lines.slice(0, 2);
    const item = toSourceItem(
      scene,
      draft({
        lines: [],
        choices: [],
        dialogues: [pair, pair, pair, pair, pair],
        picture: { alt: "새집 그림", draw: "A bird box on an old tree." },
      }),
    );
    expect(item.item.lines).toHaveLength(15);
    expect(item.item.lines[3].en).toBe("Number two.");
    expect(item.item.stemImage?.key).toBe(
      "pending/bank-middle2-1/mid/q20-stem.png",
    );
    // 고쳐 쓰기에 주는 글은 쓰는 이가 낸 꼴로 돌아간다
    expect(JSON.parse(draftText(item)).dialogues).toHaveLength(5);
    expect(
      toSourceItem(scene, bankDraftSchema.parse(JSON.parse(draftText(item))))
        .item,
    ).toEqual(item.item);
  });
  it("스무 문항 → 변형 원고와 같은 꼴 → 은행 세트", () => {
    const items = Array.from({ length: 20 }, (_, i) =>
      toSourceItem(slot({ number: i + 1, id: `중2-1-mid-${i + 1}` }), draft()),
    );
    const source = assembleSource(items.reverse());
    expect(source.items.map((i) => i.number)[0]).toBe(1);
    expect(Object.keys(source.cast)).toHaveLength(40);
    const spans = source.items.map((item, i) => ({
      number: item.number,
      startMs: i * 1000,
      endMs: i * 1000 + 900,
      dialogueStartMs: i * 1000,
      dialogueEndMs: i * 1000 + 800,
      sentences: item.lines.map((_, l) => ({
        lineIndex: l,
        startMs: i * 1000 + l * 100,
        endMs: i * 1000 + l * 100 + 90,
      })),
    }));
    const set = toBankSet(source, spans, { grade: "중2", bank: 1 });
    expect(set).toMatchObject({ grade: "middle2", bank: 1, kind: "mid" });
    expect(new Set(set.items.map((i) => i.itemId)).size).toBe(20);
  });
});

describe("정답 없는 풀이", () => {
  const item = toSourceItem(slot(), draft());
  it("풀이지에 정답 · 근거 · 인물이 없다", () => {
    const sheet = blindSheet([item]);
    expect(sheet).toContain("③ We can watch them from the window.");
    for (const secret of [item.item.evidence, "정답", "반 친구"])
      expect(sheet).not.toContain(secret);
    expect(solverPrompt([item])).not.toContain(item.item.evidence);
  });
  const solved = (over: Partial<SolverItem> = {}): SolverItem => ({
    id: item.slot.id,
    answer: 3,
    reason: "창문에서 본다",
    alsoRight: "",
    noListening: " ",
    awkward: "",
    translation: "",
    ...over,
  });
  const record: BankRecord = {
    slot: slot(),
    scenario: { id: "x", situation: "가", relation: "나", pivot: "다" },
    draft: item,
    issues: [],
    state: "open",
    machineTries: 0,
    fixes: 0,
    replaced: 0,
    rounds: [],
    promptVersion: "b1",
  };
  it("답이 같고 표시가 없어야 지난다", () => {
    expect(solverFlags(solved(), 3)).toEqual([]);
    expect(afterSolve(record, solved(), "t").state).toBe("passed");
    for (const bad of [
      { answer: 2 },
      { answer: 0 },
      { alsoRight: "②도 됨" },
      { noListening: "하나만 다름" },
      { awkward: "grass dry" },
      { translation: "3번째 줄" },
    ]) {
      const next = afterSolve(record, solved(bad), "t");
      expect(next).toMatchObject({ state: "open", fixes: 1 });
      expect(next.issues).toHaveLength(1);
      expect(next.rounds[0].right).toBe(!("answer" in bad));
    }
  });
  it("두 번 고쳐도 안 되면 새 상황", () => {
    let next = record;
    const states = [1, 2, 3].map(() => {
      next = afterSolve(next, solved({ answer: 1 }), "t");
      return needsNewScene(next);
    });
    expect(states).toEqual([false, false, true]);
  });
  it("쓰는 이에게 주는 글에 다른 문항의 대본이 없다", () => {
    const prompt = writerPrompt([{ slot: slot(), scenario: record.scenario }], {
      reply: ["새집 — 첫 줄 «Did you check?»"],
    });
    expect(prompt).toContain("새집 — 첫 줄");
    expect(prompt).not.toContain("window");
  });
});

describe("구독 CLI", () => {
  it("동시 수는 여섯까지", () => {
    expect(() => new CliPool(7)).toThrow();
    expect(new CliPool(6).limit).toBe(6);
  });
  it("메모리 여유 · 한도 글 · JSON 을 읽는다", () => {
    expect(parseFreePercent("System-wide memory free percentage: 37%")).toBe(
      37,
    );
    expect(parseFreePercent("")).toBeNull();
    expect(isLimitText("You've hit your limit · resets 3pm")).toBe(true);
    expect(isLimitText("형식이 틀렸습니다")).toBe(false);
    expect(jsonFrom('답입니다\n```json\n[{"a":1}]\n```')).toEqual([{ a: 1 }]);
    expect(() => jsonFrom("없음")).toThrow();
  });
});

it("소리만으로 보는 흠 — 긴 멈춤 · 되풀이(너무 김) · 빠뜨림(너무 짧음)", () => {
  const clip = {
    narrator: false,
    chars: 30,
    seconds: 2.5,
    innerSilenceMs: 300,
    speed: 0.8,
    medianCps: 12,
  };
  expect(soundDefects(clip)).toEqual([]);
  expect(soundDefects({ ...clip, innerSilenceMs: 1200 })).toHaveLength(1);
  expect(soundDefects({ ...clip, innerSilenceMs: 1100 })).toEqual([]);
  expect(soundDefects({ ...clip, seconds: 5 })[0]).toContain("너무 김");
  expect(soundDefects({ ...clip, seconds: 1.2 })[0]).toContain("너무 짧음");
  // Astra 가 짚은 두 조각(2026-12-22) — 문장을 두 번 말한 0.61배 · 소리가 찌그러진 «Number two.» 0.38배.
  const at = (chars: number, ratio: number) => ({
    ...clip,
    chars,
    seconds: chars / (clip.medianCps * ratio),
  });
  expect(soundDefects(at(51, 0.61))[0]).toContain("너무 김");
  expect(soundDefects(at(42, 0.7))).toEqual([]);
  expect(soundDefects(at(11, 0.38))[0]).toContain("너무 김");
  expect(soundDefects(at(11, 0.69))).toEqual([]);
  expect(soundDefects(at(4, 0.3))).toEqual([]);
});
