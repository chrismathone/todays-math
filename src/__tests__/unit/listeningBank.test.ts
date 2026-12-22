/** 듣기 문항 은행 — 배정표 · 묶음 자리 · 예산 · 문항 검사 · 풀이 판정(2026-12-22). 바깥 부름은 없다. */
import { afterEach, describe, expect, it, vi } from "vitest";
import path from "node:path";
import {
  BANK_ROOT,
  GRADES,
  LEVELS,
  levelDir,
  FIRST_KEY_SWITCH,
  ELEVENLABS_ENV_FILE,
  OPENAI_ENV_FILE,
  openAiEnvFile,
  openAiKeyName,
  parseBankRef,
  parseRoundRef,
  refFromArgs,
  roundLabel,
  variantRoot,
} from "../../../scripts/listening-practice/variants/lib/paths";
import {
  BANK_FUNCTIONS,
  BANK_TYPES,
  GROUP,
  PER_TYPE_LEVEL,
  functionOf,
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
  daysFor,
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

import written from "../../../scripts/listening-practice/variants/lib/bankWritten.json";
import {
  assignAssets,
  type Asset,
  type AssetTable,
} from "../../../scripts/listening-practice/variants/lib/bankAssets";
import { linesToReplace } from "../../../scripts/listening-practice/variants/bank-dedupe";
import { rehomeItem } from "../../../scripts/listening-practice/variants/lib/bankItem";
import { BANK_BUNDLES } from "../../../scripts/listening-practice/variants/lib/paths";

import { dictationBlocks } from "../../../scripts/listening-practice/variants/lib/dictation";
import {
  buildSpeechRequests,
  uniqueSpeech,
} from "../../../scripts/listening-practice/variants/synthesize";
import {
  itemSpans,
  placeTimeline,
} from "../../../scripts/listening-practice/variants/lib/timeline";

import { speechPcm } from "../../../scripts/listening-practice/variants/lib/openai";

import { slurredWords } from "../../../scripts/listening-practice/variants/lib/dictation";
import { cutCandidates } from "../../../scripts/listening-practice/variants/lib/clipCuts";
import { leftVerdicts } from "../../../scripts/listening-practice/variants/lib/bankStore";
import {
  projectUsd,
  projectionVerdict,
} from "../../../scripts/listening-practice/variants/bank-voice";
import { explanationIssue } from "../../../scripts/listening-practice/variants/lib/bankItem";
import {
  askedPhrase,
  samePhrase,
} from "../../../scripts/listening-practice/variants/bank-run";

const count = <T>(values: T[]) =>
  values.reduce((m, v) => m.set(v, (m.get(v) ?? 0) + 1), new Map<T, number>());

describe("묶음의 자리와 예산", () => {
  const ref = parseBankRef("중2", "1");
  it("은행은 제 폴더 · 제 열쇠 이름을 쓰고 변형과 섞이지 않는다", () => {
    expect(variantRoot(ref)).toBe(path.join(BANK_ROOT, "중2", "1"));
    expect(levelDir(ref, "mid").startsWith(BANK_ROOT)).toBe(true);
    expect(roundLabel(ref)).toBe("중2 은행 1");
    expect(openAiKeyName(ref, false)).toBe("LISTENING_BANK_OPENAI_API_KEY");
    const round = parseRoundRef("중2", "2025-1");
    expect(openAiKeyName(round)).toBe("OPENAI_API_KEY");
    expect(variantRoot(round)).toContain("listening-variants");
    expect(bankSetKey(ref, "mid")).not.toBe(`${setKey(round)}:mid`);
  });
  it("요일 정답은 그 자리에 올 수 있는 요일만", () => {
    expect(daysFor(1)).toBe("월요일 · 화요일 · 수요일");
    expect(daysFor(5)).toBe("금요일 · 토요일 · 일요일");
  });
  it("첫 열쇠 스위치는 은행 합성의 열쇠만 바꾼다", () => {
    const round = parseRoundRef("중2", "2025-1");
    expect(openAiEnvFile(ref, false)).toMatch(/\.env\.development\.local$/);
    expect(openAiKeyName(ref, true)).toBe("OPENAI_API_KEY");
    expect(openAiEnvFile(ref, true)).toBe(OPENAI_ENV_FILE);
    // 변형 · ElevenLabs 의 길은 스위치와 무관하다.
    for (const first of [true, false]) {
      expect(openAiKeyName(round, first)).toBe("OPENAI_API_KEY");
      expect(openAiEnvFile(round, first)).toBe(OPENAI_ENV_FILE);
    }
    expect(ELEVENLABS_ENV_FILE).toMatch(/at-lec\/\.env\.local$/);
    expect(FIRST_KEY_SWITCH.startsWith(BANK_ROOT)).toBe(true);
    // 스위치는 상한을 건드리지 않는다 — 은행 $64 는 알림만, 첫 열쇠는 $75 에서 멈춘다.
    expect(projectionVerdict(63, false)).toBe("go");
    expect(projectionVerdict(66, false)).toBe("tell");
    expect(projectionVerdict(74, true)).toBe("go");
    expect(projectionVerdict(76, true)).toBe("stop");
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
    for (const bad of ["0", "16", "01", "a", ""])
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
  const plans = new Map(GRADES.map((grade) => [grade, gradeSlots(grade)]));
  it.each(GRADES)(
    "%s — 900칸 · 유형 × 난이도 25 · 세 묶음마다 다섯 · 정답 넷씩 · 소재 고르게",
    (grade) => {
      const slots = plans.get(grade)!;
      expect(slots).toHaveLength(900);
      expect(new Set(slots.map((s) => s.id)).size).toBe(900);
      expect(gradeSlots(grade)).toEqual(slots);
      const cells = count(slots.map((s) => `${s.type}/${s.level}`));
      expect(cells.size).toBe(12 * 3);
      expect(new Set(cells.values())).toEqual(new Set([PER_TYPE_LEVEL]));
      const groups = count(
        slots.map((s) => `${Math.ceil(s.bundle / GROUP)}/${s.type}/${s.level}`),
      );
      expect(groups.size).toBe(5 * 12 * 3);
      expect(new Set(groups.values())).toEqual(new Set([5]));
      const themes = [...count(slots.map((s) => s.theme)).values()];
      expect(themes).toHaveLength(16);
      expect(Math.max(...themes) - Math.min(...themes)).toBeLessThanOrEqual(2);
      for (const bundle of BANK_BUNDLES)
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
        }
    },
  );
  it("이미 쓴 60문항은 유형 · 기능 · 정답 자리 그대로 앞 칸으로", () => {
    for (const [grade, slots] of plans) {
      const from = slots.filter((s) => s.from);
      expect(new Set(from.map((s) => s.from)).size).toBe(60);
      const old = new Map(written.map((row) => [row[0], row]));
      for (const s of from) {
        expect(old.get(s.from!)).toEqual([
          s.from,
          s.type,
          s.fn,
          s.theme,
          s.answer,
          s.subject,
        ]);
        expect(s.from!.split("-")[2]).toBe(s.level);
        expect(s.from!.startsWith(grade)).toBe(true);
        expect(s.bundle).toBeLessThanOrEqual(2 * GROUP);
      }
    }
  });
  it("시험에 없던 유형 — 여섯 학년 모두 열두 유형의 꼴이 있다", () => {
    for (const grade of GRADES)
      expect(Object.keys(BANK_FUNCTIONS[grade]).sort()).toEqual(
        [...BANK_TYPES].sort(),
      );
  });
  it("그림 문항 — 다섯 장짜리는 셋에 하나를 넘지 않고, 자산은 같은 묶음 · 같은 학년과 난이도의 같은 물음에 겹치지 않는다", () => {
    const slots = [...plans.values()].flat();
    const visual = slots.filter((s) => s.type === "visual");
    expect(
      visual.filter((s) => functionOf(s).form === "picture").length / 450,
    ).toBeLessThan(1 / 3);
    const asset = (sort: Asset["sort"], n: number): Asset => ({
      id: `${sort === "scene" ? "scene" : "set"}-${String(n).padStart(3, "0")}`,
      kind: sort === "scene" ? "scene" : "set",
      sort,
      pictures: [{ alt: "가", draw: "A" }],
      ideas: ["가"],
    });
    const table: AssetTable = {
      assets: [
        ...Array.from({ length: 130 }, (_, i) => asset("scene", i + 1)),
        ...Array.from({ length: 12 }, (_, i) => asset("alike", i + 1)),
        ...Array.from({ length: 5 }, (_, i) => asset("mixed", i + 101)),
      ],
      use: {},
    };
    expect(assignAssets(slots, table)).toEqual({
      scene: 0,
      alike: 0,
      mixed: 0,
    });
    const users = new Map<string, BankSlot[]>();
    for (const s of slots)
      if (table.use[s.id])
        users.set(table.use[s.id], [...(users.get(table.use[s.id]) ?? []), s]);
    for (const used of users.values()) {
      expect(used.length).toBeLessThanOrEqual(4);
      const places = used.map((s) => `${s.grade}/${s.bundle}/${s.level}`);
      expect(new Set(places).size).toBe(used.length);
      const asks = used.map((s) => `${s.grade}/${s.level}/${s.fn}`);
      expect(new Set(asks).size).toBe(used.length);
    }
  });
  it("닮은 상황을 찾는다", () => {
    const scene = (id: string, situation: string) => ({
      id,
      situation,
      relation: "친구",
      pivot: "때",
      key: "표",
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

  it("내용 낱말 하나가 다르게 들린 자리 — 이름 · 짧은 말 · 끝만 다른 것은 뺀다", () => {
    expect(
      slurredWords(
        "I also need new running shoes.",
        "I also need new rhyme shoes",
      ),
    ).toEqual(["running"]);
    expect(slurredWords("Close the shop at ten.", "Close the at ten")).toEqual([
      "shop",
    ]);
    expect(slurredWords("She asked me, Jiho.", "She ask me gee hoe")).toEqual(
      [],
    );
    expect(
      slurredWords("Hi, Minjun. We'll go.", "Hi men June will go"),
    ).toEqual([]);
  });
  it("두 번 뒤에도 남은 조각 — 길이는 바꾸고, 낱말은 듣고 나서", () => {
    const line = {
      at: "",
      set: "중2 1 low",
      source: "",
      seconds: 1,
      usd: 1,
      clips: 3,
      flagged: [
        { clip: "q1-l0", why: [], retakes: 2, left: ["너무 김 ×0.30"] },
        { clip: "q2-l0", why: [], retakes: 2, left: ["다름: 가"] },
        { clip: "q3-l0", why: [], retakes: 1, left: ["낱말: «write»"] },
      ],
    };
    const acts = (same?: boolean) =>
      leftVerdicts(
        line,
        same === undefined
          ? []
          : [
              {
                set: "중2 1 low",
                clip: "q2-l0",
                kind: "남음",
                why: ["다름: 가"],
                script: "",
                heard: "",
                odd: "",
                same,
              },
            ],
      ).map((v) => `${v.clip} ${v.act}`);
    expect(acts()).toEqual(["q1-l0 바꿈", "q2-l0 듣기"]);
    expect(acts(true)).toEqual(["q1-l0 바꿈"]);
    expect(acts(false)).toEqual(["q1-l0 바꿈", "q2-l0 바꿈"]);
    // 묶음 하나에 $1 · 다시 녹음 몫 10% → 270묶음.
    expect(projectUsd(1.1, [line])).toEqual({
      left: 269,
      total: expect.closeTo(297, 5),
    });
  });
  it("되풀이한 말은 쉼의 앞 · 뒤를 후보로 자른다", () => {
    const say = (n: number) => new Array<number>(n).fill(5000);
    const hush = (n: number) => new Array<number>(n).fill(0);
    const pcm = new Int16Array([...say(12000), ...hush(24000), ...say(9600)]);
    const [head, tail] = cutCandidates(pcm);
    expect(head[0]).toBe(0);
    expect(head[1]).toBeGreaterThan(12000);
    expect(head[1]).toBeLessThan(36000);
    expect(tail[0]).toBeLessThan(36000);
    expect(tail[0]).toBeGreaterThan(12000);
    expect(tail[1]).toBe(pcm.length);
    expect(cutCandidates(new Int16Array(say(24000)))).toEqual([]);
  });
  it("해설은 «한다» · 따옴표는 «» 하나 · 영어를 괄호에 넣지 않는다", () => {
    const why = (evidence: string) =>
      explanationIssue({ evidence, distractorNotes: ["정답"] });
    expect(why("여자는 «I don't know, sorry.»라고 말한다.")).toBeNull();
    expect(
      why("«주세요»라는 부탁이 정답이다. 값은 72달러(6 × 12)이다."),
    ).toBeNull();
    expect(why("다섯이라고 말합니다. 그래서 정답이다.")).toMatch("한다");
    expect(why("가게 직원이 아니다. 학교에 다니다 그만두었다.")).toBeNull();
    expect(why("가게 직원이 아닙니다.")).toMatch("한다");
    expect(why("여자가 가자고 해요.")).toMatch("한다");
    expect(why("남자는 “Sure.”라고 말한다.")).toMatch("«»");
    expect(why("남자는 'Sure.'라고 말한다.")).toMatch("«»");
    expect(why("값을 묻는다(How much is it?).")).toMatch("괄호");
  });
  it("한 학년에 같은 표현을 두 번 묻지 않게 — 꼴만 다른 것도 같다", () => {
    expect(
      samePhrase("It was a piece of cake.", "That's a piece of cake!"),
    ).toBe(true);
    expect(samePhrase("I got cold feet.", "We're in the same boat.")).toBe(
      false,
    );
    expect(
      askedPhrase(
        "대화를 듣고, 남자가 말한 “Sleep on it.”의 의미로 가장 적절한 것을 고르시오.",
      ),
    ).toBe("Sleep on it.");
  });
  it("순서 보기는 같은 세 일의 차례만 바꾼 다섯 · 수 보기는 단위가 같다", () => {
    const order = (choices: string[]) =>
      check(
        draft({
          choices,
          stem: "대화를 듣고, 여자가 할 일의 순서로 가장 적절한 것을 고르시오.",
        }),
        slot({ type: "sequence", fn: "sequence" }),
      ).filter((i) => /순서 보기/.test(i));
    const good = [
      "표 사기 → 간식 고르기 → 자리 찾기",
      "표 사기 → 자리 찾기 → 간식 고르기",
      "간식 고르기 → 표 사기 → 자리 찾기",
      "간식 고르기 → 자리 찾기 → 표 사기",
      "자리 찾기 → 표 사기 → 간식 고르기",
    ];
    expect(order(good)).toEqual([]);
    expect(
      order([...good.slice(0, 4), "자리 찾기 → 표 사기 → 사진 찍기"]),
    ).toHaveLength(1);
    expect(["12명", "40분", "6km", "2.5km"].map(choiceValue)).toEqual([
      12, 40, 6, 2.5,
    ]);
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
    const nest: Asset = {
      id: "scene-001",
      kind: "scene",
      sort: "scene",
      pictures: [{ alt: "새집 그림", draw: "A bird box on an old tree." }],
      ideas: ["새를 보는 법"],
    };
    expect(() => toSourceItem(scene, draft())).toThrow("그림 자산");
    const item = toSourceItem(
      scene,
      draft({
        lines: [],
        choices: [],
        dialogues: [pair, pair, pair, pair, pair],
      }),
      nest,
    );
    expect(item.item.lines).toHaveLength(15);
    expect(item.item.lines[3].en).toBe("Number two.");
    expect(item.item.stemImage?.key).toBe("pending/bank-asset/scene-001.png");
    // 고쳐 쓰기에 주는 글은 쓰는 이가 낸 꼴로 돌아간다
    expect(JSON.parse(draftText(item)).dialogues).toHaveLength(5);
    expect(
      toSourceItem(
        scene,
        bankDraftSchema.parse(JSON.parse(draftText(item))),
        nest,
      ).item,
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

describe("그림 자산 · 칸 옮기기 · 겹치는 줄", () => {
  const five: Asset = {
    id: "set-004",
    kind: "set",
    sort: "alike",
    pictures: ["둥근", "네모난", "세모난", "긴", "납작한"].map((alt) => ({
      alt: `${alt} 연`,
      draw: "One kite with a long tail.",
    })),
    ideas: ["만든 연"],
  };
  const pick = slot({ type: "visual", fn: "pick_picture", answer: 1 });
  const choices = [3, 0, 1, 2, 4].map((i) => five.pictures[i].alt);
  it("다섯 장 보기는 자산의 이름으로 고르고 열쇠는 자산을 가리킨다", () => {
    const made = toSourceItem(pick, draft({ choices }), five);
    expect(
      made.item.choices.map((c) => (c.kind === "image" ? c.image.key : "")),
    ).toEqual(
      [4, 1, 2, 3, 5].map((n) => `pending/bank-asset/set-004-${n}.png`),
    );
    expect(() =>
      toSourceItem(
        pick,
        draft({ choices: ["별 연", ...choices.slice(1)] }),
        five,
      ),
    ).toThrow("그대로여야");
  });
  it("칸을 옮겨도 글은 그대로, 번호 · 인물 열쇠만 바뀐다", () => {
    const moved = rehomeItem(
      toSourceItem(slot(), draft()),
      slot({ id: "중2-2-mid-07", bundle: 2, number: 7 }),
    );
    expect(moved.item.number).toBe(7);
    expect(Object.keys(moved.cast).sort()).toEqual(["q7_m", "q7_w"]);
    expect(moved.item.lines.map((l) => l.en)).toEqual(
      draft().lines.map((l) => l.en),
    );
    expect(checkBankItem(moved, empty())).toEqual([]);
  });
  it("겹친 짝 — 원고를 안 쓴 쪽을, 변형과 겹치면 은행 쪽을 간다", () => {
    const known = new Set(["가", "나", "다", "라"]);
    const order = (id: string) => [...known].indexOf(id);
    const out = linesToReplace(
      [
        { a: "가", b: "나", why: "" },
        { a: "다", b: "v중2 2025-1 mid 3", why: "" },
        { a: "라", b: "라", why: "" },
        { a: "나", b: "라", why: "" },
      ],
      known,
      (id) => (id === "나" ? 1 : 0),
      order,
    );
    expect([...out.keys()].sort()).toEqual(["가", "다", "라"]);
  });
});

describe("은행 음원 — «N번» 을 따로", () => {
  const set = () => {
    const source = assembleSource(
      Array.from({ length: 20 }, (_, i) =>
        toSourceItem(
          slot({ number: i + 1, id: `중2-1-mid-${i + 1}` }),
          draft(),
        ),
      ),
    );
    const split = buildSpeechRequests(source, {}, "중2", {
      narratorCache: "/공용",
      narratorTakes: {},
    });
    return { source, split };
  };
  it("발문 조각에 번호가 없고 번호 조각은 스무 개, 안내 목소리만 공용 캐시", () => {
    const { split } = set();
    const of = (role: string) =>
      split.requests.filter((r) => r.clip.role === role);
    expect(of("number")).toHaveLength(20);
    expect(of("prompt")).toHaveLength(20);
    for (const r of of("prompt")) expect(r.request.input).not.toMatch(/번\./);
    for (const r of split.requests)
      expect(r.cacheDir).toBe(r.clip.narrator ? "/공용" : undefined);
    const timeline = placeTimeline(split.steps, () => 24_000);
    for (const span of itemSpans(timeline)) {
      const clip = (role: string) =>
        timeline.clips.find(
          (c) => c.itemNumber === span.number && c.role === role,
        )!;
      expect(span.startMs).toBe(clip("prompt").startSample / 24);
      expect(clip("number").endSample).toBeLessThan(clip("prompt").startSample);
    }
  });
  it("은행이 아니면 조각이 예전 그대로다", () => {
    const { source } = set();
    const old = buildSpeechRequests(source, {}, "중2");
    expect(old.requests.some((r) => r.clip.role === "number")).toBe(false);
    expect(old.requests.every((r) => r.cacheDir === undefined)).toBe(true);
    expect(
      old.requests.find((r) => r.clip.clipId === "q1-prompt")?.request.input,
    ).toMatch(/번\./);
  });
  it("같은 녹음은 한 번만 산다", () => {
    const { split } = set();
    const bought = uniqueSpeech(split.requests);
    expect(new Set(bought.map((r) => r.requestKey)).size).toBe(bought.length);
    // 스무 발문이 다 같은 견본이라 하나로 준다
    expect(bought.filter((r) => r.clip.role === "prompt")).toHaveLength(1);
  });
});

describe("받아쓰기와 대본의 견줌", () => {
  const kinds = (script: string, heard: string) =>
    dictationBlocks(script, heard).map((b) => b.kind);
  it("빠진 말 · 두 번 한 말 · 다른 말만 잡는다", () => {
    const line = "I'd like one in the front row. How about you?";
    expect(kinds(line, "I'd like one in the front row")).toEqual(["빠짐"]);
    expect(kinds("Is it open now?", "Is it open now is it open now")).toEqual([
      "더함",
    ]);
    expect(
      kinds("Please leave the blue box here.", "please turn that old key here"),
    ).toEqual(["다름"]);
  });
  it("이름 · 숫자 · 비슷한 소리의 표기 차이는 세지 않는다", () => {
    expect(kinds("Minjun's bag is here.", "men June's bag is here")).toEqual(
      [],
    );
    expect(kinds("It costs $20.", "it costs twenty dollars")).toEqual([]);
    expect(kinds("The kiln is hot.", "the kill is hot")).toEqual([]);
  });
});

describe("은행 열쇠의 기간 한도", () => {
  afterEach(() => vi.unstubAllGlobals());
  it("429 면 한 번만 부르고 멈춘다", async () => {
    const fetcher = vi.fn(async () => new Response("quota", { status: 429 }));
    vi.stubGlobal("fetch", fetcher);
    await expect(
      speechPcm(
        { model: "m", voice: "v", input: "Hi." },
        "/없는 자리/listening-bank/중2/12/_clip-cache",
        "열쇠",
      ),
    ).rejects.toThrow("429");
    expect(fetcher).toHaveBeenCalledTimes(1);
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
    level: "",
    ...over,
  });
  const record: BankRecord = {
    slot: slot(),
    scenario: {
      id: "x",
      situation: "가",
      relation: "나",
      pivot: "다",
      key: "라",
    },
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
      { level: "kiln 은 어렵다" },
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
    expect(() => new CliPool(11)).toThrow();
    expect(new CliPool(10).limit).toBe(10);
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
