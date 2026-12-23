/**
 * 은행 문항 하나 — 쓰는 이(구독 CLI)의 답을 원고 꼴로 옮기고, 기계로 잴 수 있는 것을 모두 잰다(2026-12-22).
 * 재는 것: 발문 꼴 · 화자 · 길이 · 보기 · 어휘 · 기출 24회차 · 변형 72세트 · 은행끼리의 겹침.
 */
import { z } from "zod";
import { vocabularyOf } from "../../../../src/lib/english/text/measure";
import {
  LISTENING_SCRIPT_WORDS,
  LISTENING_SPEECH_WPM,
} from "../../../../src/lib/english/listening/generate/levels";
import type { GradeKo, VariantLevel } from "./paths";
import {
  pictureId,
  pictureKey,
  type Asset,
  type Picture,
  pictureSchema,
} from "./bankAssets";
import {
  functionOf,
  stemsOf,
  type BankSlot,
  emotionInEnglish,
} from "./bankPlan";
import {
  sourceItemSchema,
  variantSourceSchema,
  type CastMember,
  type SourceItem,
  type VariantSource,
} from "./source";
import { englishTokens, ngrams, sentenceCount } from "./textMetrics";

const text = (max: number) => z.string().trim().min(1).max(max);
const lineSchema = z.object({
  s: z.enum(["M", "W"]),
  en: text(1000),
  ko: text(1000),
});
/** 쓰는 이가 내는 꼴. */
export const bankDraftSchema = z.object({
  id: z.string(),
  stem: text(1000),
  stemSpoken: z.string().trim().max(1000).nullish(),
  cast: z
    .array(
      z.object({
        s: z.enum(["M", "W"]),
        role: z.enum(["man", "woman", "boy", "girl"]),
        label: text(60),
      }),
    )
    .min(1)
    .max(2),
  lines: z.array(lineSchema).max(40).default([]),
  /** 짧은 대화 다섯(그림 상황 · 어색한 대화). */
  dialogues: z.array(z.array(lineSchema).min(2).max(4)).max(5).nullish(),
  choices: z.array(z.union([text(500), pictureSchema])).default([]),
  evidence: text(600),
  notes: z.array(text(300)).length(5),
  contrast: z.string().trim().max(600).nullish(),
});
export type BankDraft = z.infer<typeof bankDraftSchema>;

/** 날씨 그림은 정해 둔 것만 쓴다 — 같은 그림을 한 번만 그리면 된다. */
export const WEATHER_PICTURES: Record<string, { alt: string; draw: string }> =
  Object.fromEntries(
    (
      [
        ["맑음", "a bright sun in a clear blue sky"],
        ["흐림", "gray clouds covering the whole sky, no rain"],
        ["비", "a gray cloud with falling raindrops"],
        ["눈", "a gray cloud with falling snowflakes"],
        ["바람", "a tree bending in a strong wind with flying leaves"],
        ["안개", "a town road fading into thick white fog"],
        ["천둥 번개", "a dark cloud with a lightning bolt"],
        ["구름 조금", "a sun partly hidden behind a small white cloud"],
      ] as const
    ).map(([name, scene]) => [
      name,
      {
        alt: `날씨 그림 — ${name}`,
        draw: `${scene[0].toUpperCase()}${scene.slice(1)}.`,
      },
    ]),
  );
export const WEATHER_IDS: Record<string, string> = {
  맑음: "sunny",
  흐림: "cloudy",
  비: "rain",
  눈: "snow",
  바람: "wind",
  안개: "fog",
  "천둥 번개": "thunder",
  "구름 조금": "partly-cloudy",
};
const ORDINALS = [
  "첫째 대화",
  "둘째 대화",
  "셋째 대화",
  "넷째 대화",
  "다섯째 대화",
];
const NUMBER_CALLS = ["one", "two", "three", "four", "five"];

export interface BankItem {
  slot: BankSlot;
  item: SourceItem;
  cast: Record<string, CastMember>;
}

/** 쓰는 이의 답 → 원고의 문항. 자리 · 번호 · 정답은 배정표가 정한다. */
/** 존댓말로 맺은 낱말 — «합니다»의 «니다»는 앞 글자에 ㅂ 받침이 있다(«아니다 · 지니다 · 다니다»는 아니다). */
function politeEnding(text: string): string | null {
  const END = "(?=[\\s.,!?)]|$)";
  for (const m of text.matchAll(
    new RegExp(`[가-힣]*([가-힣])니[다까]${END}`, "g"),
  ))
    if ((m[1].charCodeAt(0) - 0xac00) % 28 === 17) return m[0];
  return (
    new RegExp(
      `[가-힣]*(?:[어아해예에워와려져여]요|세요|지요|죠|군요|네요)${END}`,
    ).exec(text)?.[0] ?? null
  );
}

/**
 * 해설의 말투 — 변형과 한 과제에 섞여 나오므로 «한다»로 맺고, 대본의 말은 «»로만 옮긴다(2026-12-22 원장님께 맡은 리드의 결정).
 */
export function explanationIssue(item: {
  evidence: string;
  distractorNotes: string[];
  imageContrast?: string | null;
}): string | null {
  const texts = [
    item.evidence,
    ...item.distractorNotes,
    ...(item.imageContrast ? [item.imageContrast] : []),
  ];
  for (const text of texts) {
    // 옮긴 말(«…») 안은 말투를 보지 않는다.
    const own = text.replace(/«[^»]*»/g, "«»");
    const polite = politeEnding(own);
    if (polite)
      return `해설(evidence · notes · contrast)은 «한다»로 맺으세요: «${polite}»`;
    if (/[“”‘’"]|(?:^|[\s(])'/.test(own))
      return "해설에서 대본의 말은 «»로만 옮기세요(다른 따옴표를 쓰지 않습니다).";
    const inParens = /\([^)]*[a-z]{2,}[^)]*\)/.exec(own);
    if (inParens)
      return `해설에서 영어를 괄호에 넣지 말고 문장 안에 «»로 옮기세요: ${inParens[0].slice(0, 60)}`;
  }
  return null;
}

export function toSourceItem(
  slot: BankSlot,
  draft: BankDraft,
  /** 그림 문항이 쓰는 자산 — 그림은 쓰는 이가 짓지 않고 자산표에서 온다. */
  asset?: Asset,
): BankItem {
  const { form, note } = functionOf(slot);
  const who = (s: "M" | "W" | "N") => `q${slot.number}_${s.toLowerCase()}`;
  const cast: Record<string, CastMember> = Object.fromEntries(
    draft.cast.map((c) => [
      who(c.s),
      { speaker: c.s, role: c.role, label: c.label },
    ]),
  );
  const paired = form === "scene" || form === "odd";
  if (paired)
    cast[who("N")] =
      slot.number % 2
        ? { speaker: "W", role: "woman", label: "번호 읽는 이" }
        : { speaker: "M", role: "man", label: "번호 읽는 이" };
  const line = (l: z.infer<typeof lineSchema>) => ({
    who: who(l.s),
    en: l.en,
    ko: l.ko,
  });
  const lines = paired
    ? (draft.dialogues ?? []).flatMap((dialogue, i) => [
        {
          who: who("N"),
          en: `Number ${NUMBER_CALLS[i]}.`,
          ko: `${i + 1}번.`,
        },
        ...dialogue.map(line),
      ])
    : draft.lines.map(line);
  const image = (
    id: string,
    picture: Picture,
    width: number,
    height: number,
  ) => ({
    key: pictureKey(id),
    width,
    height,
    alt: picture.alt,
    draw: picture.draw,
  });
  const drawn = form === "scene" || form === "scene_check";
  if ((drawn || form === "picture") && !asset)
    throw new Error(`${slot.id} 의 그림 자산이 없습니다.`);
  const choices = paired
    ? ORDINALS.map((label) => ({ kind: "text" as const, text: label }))
    : draft.choices.map((choice) => {
        if (form === "weather") {
          const name = typeof choice === "string" ? choice : choice.alt;
          const picture = WEATHER_PICTURES[name];
          if (!picture)
            throw new Error(
              `날씨 보기는 ${Object.keys(WEATHER_PICTURES).join(" · ")} 가운데 하나여야 합니다: «${name}»`,
            );
          return {
            kind: "image" as const,
            image: image(`weather-${WEATHER_IDS[name]}`, picture, 300, 300),
          };
        }
        if (form === "picture") {
          const alt = typeof choice === "string" ? choice : choice.alt;
          const at = asset!.pictures.findIndex((p) => p.alt === alt);
          if (at < 0)
            throw new Error(
              `그림 보기는 준 다섯의 이름 그대로여야 합니다: «${alt}»`,
            );
          return {
            kind: "image" as const,
            image: image(pictureId(asset!, at), asset!.pictures[at], 300, 300),
          };
        }
        if (typeof choice !== "string")
          throw new Error("보기는 글이어야 합니다.");
        return { kind: "text" as const, text: choice };
      });
  const pictured = drawn || form === "weather" || form === "picture";
  const item = sourceItemSchema.parse({
    number: slot.number,
    type: slot.type,
    function: note.split(/[.(]/)[0].trim().slice(0, 120),
    stemKo: draft.stem,
    ...(draft.stemSpoken && draft.stemSpoken !== draft.stem
      ? { stemSpokenKo: draft.stemSpoken }
      : {}),
    ...(drawn
      ? { stemImage: image(asset!.id, asset!.pictures[0], 640, 400) }
      : {}),
    choices,
    answer: slot.answer,
    lines,
    evidence: draft.evidence,
    distractorNotes: draft.notes,
    ...(pictured
      ? {
          imageContrast:
            draft.contrast ||
            (form === "weather"
              ? "날씨 그림 다섯 — 정해 둔 그림을 쓴다."
              : draft.evidence),
        }
      : {}),
  });
  return { slot, item, cast };
}

/* ───────────── 겹침 ───────────── */

/** 글 묶음의 4-gram 찾아보기 — 문항 하나하나와의 겹침과 전체와의 겹침을 같이 낸다. */
export class GramIndex {
  private readonly byGram = new Map<string, Set<string>>();
  add(id: string, lines: string[]) {
    for (const gram of ngrams(englishTokens(lines.join(" ")), 4)) {
      const ids = this.byGram.get(gram);
      if (ids) ids.add(id);
      else this.byGram.set(gram, new Set([id]));
    }
  }
  measure(lines: string[], skip: (id: string) => boolean = () => false) {
    const grams = ngrams(englishTokens(lines.join(" ")), 4);
    const counts = new Map<string, number>();
    let whole = 0;
    const shared: string[] = [];
    for (const gram of grams) {
      const ids = [...(this.byGram.get(gram) ?? [])].filter((id) => !skip(id));
      if (!ids.length) continue;
      whole++;
      shared.push(gram);
      for (const id of ids) counts.set(id, (counts.get(id) ?? 0) + 1);
    }
    const [id, count] = [...counts].sort((a, b) => b[1] - a[1])[0] ?? ["", 0];
    return {
      whole: grams.length ? whole / grams.length : 0,
      pair: grams.length ? count / grams.length : 0,
      pairId: id,
      shared: [...new Set(shared)],
    };
  }
}

export const BANK_LIMITS = {
  /** 기출 24회차 — 변형 도구의 문턱 그대로(전체 ≤ 15% · 한 문항 ≤ 10%). */
  originalWhole: 0.15,
  originalPair: 0.1,
  /** 변형 72세트 · 은행 안의 한 문항과. 변형끼리(다른 회차) 잰 값: 가운데 4% · 90% 자리 13% · 99% 자리 25%. */
  relativePair: 0.2,
  /** 문항 길이 — 그 학년 · 난이도 가운데 값(변형에서 잰 것)의 이 배 사이. */
  words: [0.65, 1.4] as [number, number],
  /** 교육과정 · NGSL 밖 낱말 몫. 짧은 글은 낱말 둘까지 봐준다. */
  beyondBasic: 0.12,
  beyondBasicWords: 2,
} as const;

export interface OverlapIndexes {
  original: GramIndex;
  variants: GramIndex;
  bank: GramIndex;
}

/** 실제 상표 · 실존 인물 — 자주 새는 것만. 나머지는 푸는 이와 사람이 본다. */
const REAL_NAMES =
  /\b(?:samsung|iphone|ipad|galaxy|google|youtube|instagram|tiktok|facebook|twitter|netflix|disney|marvel|pixar|nintendo|pok[eé]mon|lego|nike|adidas|starbucks|mcdonald'?s|coca-?cola|pepsi|kakao\w*|naver|amazon|airbnb|uber|spotify|zoom|bts|blackpink|harry potter|star wars|ikea|olive young|beatles|messi|ronaldo|einstein|edison|picasso|van gogh|mozart|beethoven|jane goodall|steve jobs|son heung-?min)\b/i;

const CIRCLED = /^[①②③④⑤]|^\d+[.)]\s/;

/** 값 보기의 차례를 재는 수. 못 읽으면 null. */
export function choiceValue(choice: string): number | null {
  const money = /^\$\s?([\d,]+(?:\.\d+)?)$/.exec(choice);
  if (money) return Number(money[1].replaceAll(",", ""));
  const time = /^(\d{1,2}):(\d{2}) ([ap])\.m\.$/.exec(choice);
  if (time)
    return (
      ((Number(time[1]) % 12) + (time[3] === "p" ? 12 : 0)) * 60 +
      Number(time[2])
    );
  const date = /^(\d{1,2})월 (\d{1,2})일$/.exec(choice);
  if (date) return Number(date[1]) * 40 + Number(date[2]);
  // 수 · 시간 · 거리 — 단위가 다르면 큰 자리로 갈라, 섞어 쓴 보기는 차례 검사에 걸리게 한다.
  const amount =
    /^(\d+(?:\.\d+)?) ?(명|개|권|장|마리|대|자루|병|분|km|m)$/.exec(choice);
  if (amount) return Number(amount[1]);
  const day = /^(?:(이번|다음) 주 )?([월화수목금토일])요일$/.exec(choice);
  return day
    ? "월화수목금토일".indexOf(day[2]) + (day[1] === "다음" ? 7 : 0)
    : null;
}

const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const subjectWord = (s: "M" | "W") => (s === "M" ? "남자" : "여자");

/** 이 칸의 발문 꼴 — 사람을 채우고 `{X}` 만 남긴다(«{S} 구입할» → «남자가 구입할» · «{S}의» → «남자의»). */
export const stemFormsFor = (slot: BankSlot): string[] => {
  const own = subjectWord(slot.subject);
  const other = subjectWord(slot.subject === "M" ? "W" : "M");
  return stemsOf(slot).map((template) =>
    template
      .replaceAll("{S} ", `${own}가 `)
      .replaceAll("{O} ", `${other}가 `)
      .replaceAll("{S}", own)
      .replaceAll("{O}", other),
  );
};

export function stemMatches(slot: BankSlot, stem: string): boolean {
  const table = functionOf(slot).form === "table" ? " \\(표: .+\\)" : "";
  return stemFormsFor(slot).some((form) => {
    const pattern = form
      .split("{X}")
      .map(escape)
      .join(".{1,60}?")
      // 영어 표현 뒤의 조사는 소리에 따라 «가 · 이» 다.
      .replace("”가 의미", "”(?:가|이) 의미");
    return new RegExp(`^${pattern}${table}$`).test(stem);
  });
}

/** 기계로 잰 문제 — 비면 통과. 문장은 쓰는 이에게 그대로 돌려준다. */
export const STYLE_WORDS =
  /\b(?:illustration|cartoon|watercolou?r|pastel|realistic|line art|flat design|cozy|cheerful atmosphere|warm lighting|in an? \w+ style)\b/i;
/** 해설에 새어 나온 만드는 사정 — 정답 자리 · 보기 차례 · 칸 조건. */
export const BACKSTAGE =
  /정답(?:을|은|이)? ?[^.]{0,12}(?:번|자리)에 (?:두|놓|맞추)|보기(?:를|에|는)? [^.]{0,20}(?:놓고|넣지 않|두어야)|정답 자리|칸 조건|출제 조건|목표 낱말/;

export function checkBankItem(
  { slot, item, cast }: BankItem,
  indexes: OverlapIndexes,
): string[] {
  const issues: string[] = [];
  const { form, monologue, length = 1 } = functionOf(slot);
  const lines = item.lines.map((line) => line.en);
  const joined = lines.join(" ");
  const speakers = new Set(
    item.lines
      .filter((line) => !line.who.endsWith("_n"))
      .map((line) => cast[line.who]?.speaker),
  );
  const paired = form === "scene" || form === "odd";

  if (!stemMatches(slot, item.stemKo))
    issues.push(
      `발문이 정해 준 꼴이 아닙니다: «${item.stemKo}» — 꼴: ${stemFormsFor(slot).join(" / ")}`,
    );
  if (monologue ? speakers.size !== 1 : speakers.size !== 2)
    issues.push(
      monologue
        ? "한 사람이 하는 말이어야 합니다."
        : "서로 다른 두 사람(M · W)의 대화여야 합니다.",
    );
  if (
    monologue &&
    stemsOf(slot)[0].includes("{S}") &&
    !speakers.has(slot.subject)
  )
    issues.push(`말하는 사람은 ${slot.subject} 여야 합니다.`);
  if (slot.fn === "reply") {
    const last = cast[item.lines.at(-1)?.who ?? ""]?.speaker;
    if (last === slot.subject)
      issues.push("대본은 상대의 말로 끝나야 합니다(응답은 보기에만).");
  }
  if (slot.fn === "intent") {
    const last = cast[item.lines.at(-1)?.who ?? ""]?.speaker;
    if (last !== slot.subject)
      issues.push(`마지막 말은 ${slot.subject} 의 말이어야 합니다.`);
  }
  if (slot.fn === "meaning") {
    const quoted = /[“"](.+?)[”"]/.exec(item.stemKo)?.[1] ?? "";
    const plain = (value: string) =>
      value.replace(/[^A-Za-z]/g, "").toLowerCase();
    if (!quoted || !plain(joined).includes(plain(quoted)))
      issues.push("발문의 영어 표현이 대본에 그대로 나와야 합니다.");
  }
  if (paired && item.lines.filter((l) => l.who.endsWith("_n")).length !== 5)
    issues.push("짧은 대화가 다섯이어야 합니다.");

  item.lines.forEach((line, i) => {
    if (/[가-힣]/.test(line.en) || /[[\]()*_…]|\.\.\./.test(line.en))
      issues.push(`${i + 1}번째 줄에 읽을 수 없는 글자가 있습니다: ${line.en}`);
    if (!/[가-힣]/.test(line.ko))
      issues.push(`${i + 1}번째 줄의 해석이 한국어가 아닙니다.`);
    if (/^(?:[MWBG]|Man|Woman|Boy|Girl)\s*:/.test(line.en))
      issues.push(`${i + 1}번째 줄에서 화자 이름표를 빼세요.`);
  });
  const real = REAL_NAMES.exec(
    `${joined} ${item.stemKo} ${item.choices.map((c) => (c.kind === "text" ? c.text : c.image.draw)).join(" ")}`,
  );
  if (real) issues.push(`실제 상표 · 인물 이름을 빼세요: ${real[0]}`);

  // 길이 · 어휘
  const words = englishTokens(joined).length;
  const target = LISTENING_SCRIPT_WORDS[slot.grade][slot.level] * length;
  const [low, high] = BANK_LIMITS.words;
  if (words < target * low || words > target * high)
    issues.push(
      `대본이 ${words}낱말입니다 — ${Math.ceil(target * low)} ~ ${Math.floor(target * high)}낱말로 맞추세요(목표 ${Math.round(target)}).`,
    );
  const vocabulary = vocabularyOf(lines);
  if (
    (vocabulary.beyondBasicShare ?? 0) > BANK_LIMITS.beyondBasic &&
    vocabulary.hardWords.length > BANK_LIMITS.beyondBasicWords
  )
    issues.push(
      `기본 어휘 밖 낱말이 많습니다 — 쉬운 말로 바꾸세요: ${vocabulary.hardWords.join(", ")}`,
    );

  // 보기
  const texts = item.choices.map((c) =>
    c.kind === "text" ? c.text : `${c.image.alt}/${c.image.draw}`,
  );
  if (new Set(texts.map((t) => t.replace(/\s/g, ""))).size !== 5)
    issues.push("보기가 서로 달라야 합니다.");
  if (texts.some((t) => CIRCLED.test(t)))
    issues.push("보기 앞에 번호를 붙이지 마세요.");
  const korean = texts.map((t) => /[가-힣]/.test(t));
  if (form === "en" && korean.some(Boolean))
    issues.push("보기는 모두 영어 문장이어야 합니다.");
  if (
    (form === "ko" || form === "scene_check") &&
    slot.fn !== "mismatch_table" &&
    !(slot.fn === "emotion" && emotionInEnglish(slot.grade)) &&
    korean.some((k) => !k)
  )
    issues.push("보기는 모두 한국어여야 합니다.");
  if (form === "pair" && texts.some((t) => !/^.+ — .+$/.test(t)))
    issues.push("관계 보기는 «○○ — ○○» 꼴이어야 합니다.");
  if (form === "value") {
    const values = texts.map(choiceValue);
    if (values.some((v) => v === null))
      issues.push(`값 보기의 꼴을 읽을 수 없습니다: ${texts.join(" / ")}`);
    else if (values.some((v, i) => i > 0 && v! <= values[i - 1]!))
      issues.push("값 보기는 작은 것(이른 것)부터 차례로 두세요.");
  }
  if (form === "value") {
    const units = texts.map((t) => t.replace(/[\d.,: ]/g, ""));
    if (
      /분|명|개|권|장|마리|대|자루|병|(?<![ap])m$/.test(units[0]) &&
      new Set(units).size > 1
    )
      issues.push("값 보기의 단위는 다섯이 같아야 합니다.");
  }
  if (form === "order") {
    const steps = texts.map((t) => t.split(" → "));
    const same = new Set(steps.map((s) => [...s].sort().join("|")));
    if (
      steps.some((s) => s.length !== 3 || new Set(s).size !== 3) ||
      same.size > 1
    )
      issues.push(
        "순서 보기는 같은 세 일의 차례만 바꾼 «A → B → C» 다섯이어야 합니다.",
      );
    if (korean.some((k) => !k)) issues.push("순서 보기는 한국어로 씁니다.");
  }
  if (form === "table") {
    const columns = texts.map((t) => t.split(" · ").length);
    if (new Set(columns).size !== 1 || columns[0] < 3)
      issues.push("표의 다섯 줄은 칸 수가 같아야 합니다(« · » 로 가른다).");
  }
  if (form === "ko" || form === "en") {
    const lengths = texts.map((t) => t.length);
    const own = lengths[slot.answer - 1];
    const next = Math.max(...lengths.filter((_, i) => i !== slot.answer - 1));
    if (own > 14 && own > next * 1.35)
      issues.push(
        "정답 보기만 눈에 띄게 깁니다 — 다른 보기와 길이를 맞추세요.",
      );
  }
  if (form === "en") {
    const plain = (value: string) =>
      value
        .toLowerCase()
        .replace(/[^a-z ]/g, "")
        .trim();
    if (plain(joined).includes(plain(texts[slot.answer - 1])))
      issues.push("정답 문장이 대본에 그대로 나옵니다.");
  }

  // 그림 설명 — 화풍은 모든 그림에 같은 문장 하나로 따로 붙인다.
  const draws = [
    item.stemImage?.draw,
    ...item.choices.map((c) => (c.kind === "image" ? c.image.draw : undefined)),
  ].filter((d): d is string => !!d);
  const styled = draws.map((d) => STYLE_WORDS.exec(d)?.[0]).find(Boolean);
  if (styled)
    issues.push(`그림 설명에서 화풍 · 분위기 말을 빼세요: «${styled}»`);

  // 해설은 학생이 읽는다 — 만드는 사정이 새면 안 된다.
  const backstage = [item.evidence, ...item.distractorNotes]
    .map((note) => BACKSTAGE.exec(note)?.[0])
    .find(Boolean);
  if (backstage)
    issues.push(
      `해설에 만드는 사정을 적지 마세요 — 대본의 근거만: «${backstage}»`,
    );

  const noteIssue = explanationIssue(item);
  if (noteIssue) issues.push(noteIssue);

  // 겹침 — 겹친 말을 알려 주어야 고칠 수 있다.
  const original = indexes.original.measure(lines);
  if (
    original.whole > BANK_LIMITS.originalWhole ||
    original.pair > BANK_LIMITS.originalPair
  )
    issues.push(
      `다른 시험 자료와 같은 네 낱말이 많습니다 — 이 말들을 다르게 쓰세요: ${original.shared.join(" / ")}`,
    );
  const own = (id: string) => id === slot.id;
  for (const index of [indexes.variants, indexes.bank]) {
    const near = index.measure(lines, own);
    if (near.pair > BANK_LIMITS.relativePair)
      issues.push(
        `앞서 만든 문항과 말이 겹칩니다 — 이 말들을 다르게 쓰세요: ${near.shared.slice(0, 12).join(" / ")}`,
      );
  }
  return issues;
}

/* ───────────── 세트로 모으기 ───────────── */

/** 말 빠르기(합성 `speed`)와 말 사이 쉼 — 같은 학년 · 난이도의 변형 네 회차 원고의 가운데 값. */
export const BANK_SPEECH: Record<
  GradeKo,
  Record<VariantLevel, [speed: number, pauseMs: number]>
> = {
  중1: { low: [0.75, 1100], mid: [0.79, 1050], high: [0.85, 850] },
  중2: { low: [0.8, 1100], mid: [0.8, 1050], high: [0.9, 850] },
  중3: { low: [0.85, 1100], mid: [0.85, 800], high: [0.95, 900] },
  고1: { low: [0.85, 1050], mid: [0.86, 850], high: [0.98, 800] },
  고2: { low: [0.85, 1100], mid: [0.86, 900], high: [0.95, 800] },
  고3: { low: [0.85, 1100], mid: [0.9, 1050], high: [0.98, 850] },
};

export function assembleSource(items: BankItem[]): VariantSource {
  const { grade, level } = items[0].slot;
  const [speechSpeed, turnPauseMs] = BANK_SPEECH[grade][level];
  return variantSourceSchema.parse({
    level,
    speechSpeed,
    turnPauseMs,
    cast: Object.assign({}, ...items.map((i) => i.cast)),
    items: [...items]
      .sort((a, b) => a.slot.number - b.slot.number)
      .map((i) => i.item),
  });
}

export const bankTargets = (grade: GradeKo, level: VariantLevel) => ({
  words: LISTENING_SCRIPT_WORDS[grade][level],
  wpm: LISTENING_SPEECH_WPM[grade][level],
});
export const averageSentenceWords = (lines: string[]) =>
  englishTokens(lines.join(" ")).length /
  Math.max(
    1,
    lines.reduce((n, line) => n + sentenceCount(line), 0),
  );

/** 그림 열쇠를 자산 이름으로 — 날씨는 정해 둔 글까지, 나머지는 `ids`(차례대로)로. */
export function withPictureIds(moved: BankItem, ids: string[]): BankItem {
  const { item } = moved;
  let at = 0;
  const image = <T extends { key: string; alt: string }>(value: T): T => {
    const weather = value.alt.replace(/^날씨 그림 — /, "");
    return WEATHER_PICTURES[weather]
      ? {
          ...value,
          ...WEATHER_PICTURES[weather],
          key: pictureKey(`weather-${WEATHER_IDS[weather]}`),
        }
      : { ...value, key: pictureKey(ids[at++]) };
  };
  return {
    ...moved,
    item: sourceItemSchema.parse({
      ...item,
      ...(item.stemImage ? { stemImage: image(item.stemImage) } : {}),
      choices: item.choices.map((choice) =>
        choice.kind === "image"
          ? { ...choice, image: image(choice.image) }
          : choice,
      ),
    }),
  };
}

/** 문항을 다른 칸으로 옮긴다 — 번호 · 인물 열쇠만 바뀌고 글은 그대로다. */
export function rehomeItem(moved: BankItem, slot: BankSlot): BankItem {
  const who = (key: string) => key.replace(/^q\d+_/, `q${slot.number}_`);
  const { item } = moved;
  return {
    slot,
    cast: Object.fromEntries(
      Object.entries(moved.cast).map(([key, value]) => [who(key), value]),
    ),
    item: sourceItemSchema.parse({
      ...item,
      number: slot.number,
      lines: item.lines.map((line) => ({ ...line, who: who(line.who) })),
    }),
  };
}
