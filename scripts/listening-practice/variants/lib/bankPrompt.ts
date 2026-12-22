/**
 * 은행의 글 — 상황 짜기 · 문항 쓰기 · 고쳐 쓰기 · 정답 없는 풀이(2026-12-22).
 * 🔴 기출 · 변형의 대본은 넣지 않는다. 기능 설명과 발문의 꼴만 준다. 바꾸면 판을 올리고 까닭을 한 줄로 남긴다.
 *
 * b1 (2026-12-22) — 처음.
 * b2 (2026-12-22) — 중2 시범 20문항을 읽고: 첫 풀이의 표시 11건이 «보기의 결이 다름» · «영어의 짝이 어색함»이었고,
 *   해설 하나에 제작 사정(«정답을 5번에 두어야 해서»)이 들어갔다. 세 가지를 쓰기 전에 짚게 한다.
 * b3 (2026-12-22) — 중2 첫 묶음 60문항을 읽고: 표현의 뜻 문항이 «그 표현을 알면 짐작한다»는 표시로 헛돌고(한 칸이 다섯 번),
 *   검토자가 준 말을 그대로 받아 학년보다 어려운 낱말이 들어오고, 하 · 상의 대본이 목표보다 20% 길었다.
 * b4 (2026-12-22) — 원장님 «유형별로 25개 난이도 별로 x3 · 서로 다른 문제 · 시험에 안 나와도 그 학년 수준에 맞춰서 전부 유형»: 상황을 짤 때
 *   같은 유형을 여섯 학년에 걸쳐 견주고(상황표 먼저), 학년 시험에 없던 유형을 알리고, 푸는 쪽이 수준도 본다.
 * b5 (2026-12-22) — 고3 첫 묶음에서 푸는 이가 스물에 열둘을 «더 낫게 고칠 수 있다»로 걸었다. 틀린 것만 적게 기준을 좁힘(답 · 겹치는 답의 기준은 그대로).
 * b6 (2026-12-22) — 견본 22문항을 읽은 리드: 해설은 «한다» · 따옴표는 «» 하나. 표현의 뜻 문항은 «하»에서 대본이 뜻을 받쳐 주는 것만, 한 학년에 같은 표현 한 번.
 */
import type { Asset } from "./bankAssets";
import { ENGLISH_ITEM_THEMES } from "../../../../src/contracts/englishItem.contract";
import { LISTENING_SCRIPT_WORDS } from "../../../../src/lib/english/listening/generate/levels";
import {
  NEW_TYPES,
  functionOf,
  type BankScenario,
  type BankSlot,
} from "./bankPlan";
import {
  BANK_LIMITS,
  WEATHER_PICTURES,
  stemFormsFor,
  type BankItem,
} from "./bankItem";
import { LEVEL_LABELS, type VariantLevel } from "./paths";

export const BANK_PROMPT_VERSION = "b6";

const GRADE_NOTE: Record<BankSlot["grade"], string> = {
  중1: "중학교 1학년(영어를 배운 지 4 ~ 5년) — 현재 · 과거 · 미래, can · should · want to 정도. 관계사 · 현재완료 · 수동태는 쓰지 않는다",
  중2: "중학교 2학년 — to 부정사 · 동명사 · 비교급 · when · because · if 까지. 긴 관계사절은 쓰지 않는다",
  중3: "중학교 3학년 — 현재완료 · 수동태 · 짧은 관계사절까지",
  고1: "고등학교 1학년 — 일상 대화와 안내에 나오는 문법은 모두. 어려운 낱말 대신 자연스러운 말",
  고2: "고등학교 2학년 — 길이가 늘고 생각 · 까닭을 이어 말한다. 설명 · 안내의 말투도 자연스럽다",
  고3: "고등학교 3학년 — 고2 보다 정보가 조금 더 촘촘하다. 수능 듣기처럼 또렷하고 자연스러운 말",
};
const LEVEL_NOTE: Record<VariantLevel, string> = {
  low: "하 — 문장이 짧고 쉽다. 정답 근거가 한 문장에 거의 그대로 나온다. 오답은 대본과 분명히 어긋난다",
  mid: "중 — 그 학년 교과서의 문장. 정답 근거를 다른 말로 한 번 바꿔 말한다. 오답 둘 이상은 대본에 나온 말을 쓴다",
  high: "상 — 문장이 길고 정보가 여럿 오간다. 중간에 계획이나 조건이 한 번 바뀐다. 두 문장 이상을 이어야 풀린다. 오답은 처음 말한 계획처럼 끝까지 들어야 지워진다",
};

const slotLine = (slot: BankSlot) =>
  `${slot.id} · ${slot.fn} · ${LEVEL_LABELS[slot.level]} · 소재 «${ENGLISH_ITEM_THEMES[slot.theme]}» · 답이 걸린 사람 ${slot.subject === "M" ? "남자" : "여자"}`;

const DAYS = [..."월화수목금토일"];
/** 월 ~ 일 차례의 다섯 보기에서 `answer` 번에 올 수 있는 요일. */
export const daysFor = (answer: number) =>
  DAYS.slice(answer - 1, answer + 2)
    .map((d) => `${d}요일`)
    .join(" · ");

/* ───────────── 상황 짜기 ───────────── */

export const SCENARIO_SYSTEM = [
  "당신은 한국 중고등학생용 영어 듣기 문항 은행을 짜는 사람입니다. 문항을 쓰기 전에 칸마다 서로 다른 문제를 정합니다.",
  "",
  "- situation: 장소와 상황 한 줄(한국어 25 ~ 60자). 무엇을 두고 하는 말인지 물건 · 일 · 행사까지 또렷하게.",
  "- relation: 두 사람의 관계(한 사람이 말하면 누가 누구에게).",
  "- pivot: 답에 이르는 길 한 줄(60자 안쪽). 무슨 단서를 이어 정답이 되고 무엇이 그럴듯한 오답인지.",
  "- key: 정답 한마디(예: 서점 / 속상함 / 수의사 — 반려견 주인 / 9:30 a.m. / 표 사기 → 간식 고르기 → 자리 찾기). 그림 상황 문항은 그림에 그릴 장면 한마디.",
  "- 칸의 학년 · 기능 · 소재 · 난이도에 맞춥니다. 소재가 낯설면(인문 · 역사 · 사회) 그 학년 학생이 겪을 만한 일로 풉니다: 박물관 견학, 토론 수업, 마을 투표, 심리 실험 동아리처럼.",
  "- 🔴 모두 서로 다른 문제여야 합니다. 칸끼리, 그리고 «이미 쓴 문제»(다른 학년 · 다른 난이도의 것도 있다)와 상황 · 묻는 것 · 답에 이르는 길이 달라야 합니다. 물건 · 이름 · 장소만 바꾼 것, 같은 문제를 쉽게(어렵게) 바꾼 것은 같은 문제입니다.",
  "- 장소 · 관계 · 감정 · 의도 · 직업은 정답이 되풀이될 수 있습니다. 되도록 안 쓴 정답을 고르고, 되풀이하면 상황과 단서를 전혀 다르게 합니다.",
  "- 흔한 것(생일 선물 · 잃어버린 물건 · 도서관 책 반납 · 버스 놓침 · 우산 · 숙제를 잊음)에 몰리지 않게 합니다.",
  "- 실제 상표 · 실존 인물 · 실제 학교 이름을 쓰지 않습니다. 기출 · 교재의 상황을 옮기지 않습니다.",
  '- JSON 배열 하나만 냅니다: [{"id":"…","situation":"…","relation":"…","pivot":"…","key":"…"}]',
].join("\n");

/** 상황표 한 줄 — 짜는 쪽과 겹침을 찾는 쪽이 같은 줄을 본다. */
export const tableLine = (s: BankScenario) =>
  `${s.situation} | ${s.pivot} | 정답 ${s.key}${s.asset ? ` | 그림 ${s.asset}` : ""}`;

const assetLines = (asset: Asset) =>
  asset.pictures.map((p) => `${p.alt} — ${p.draw}`).join(" / ");

/** 한 유형의 칸 여럿 — 학년 · 난이도가 섞여 있어도 된다. */
export function scenarioPrompt(
  slots: BankSlot[],
  sameType: BankScenario[],
  avoid: string[] = [],
  assets: Map<string, Asset> = new Map(),
): string {
  const functions = [
    ...new Map(slots.map((s) => [`${s.grade} ${s.fn}`, functionOf(s)])),
  ];
  const grades = [...new Set(slots.map((s) => s.grade))];
  return [
    "[학년]",
    ...grades.map((grade) => `- ${GRADE_NOTE[grade]}`),
    "",
    "[난이도]",
    ...Object.values(LEVEL_NOTE).map((note) => `- ${note}`),
    "",
    "[기능]",
    ...functions.map(([key, f]) => `- ${key}: ${f.stem} — ${f.note}`),
    "",
    `[칸 ${slots.length}개]`,
    ...slots.flatMap((slot) => {
      const asset = assets.get(slot.id);
      return [
        `- ${slotLine(slot)}`,
        // 요일 보기는 월 ~ 일 차례로 다섯을 놓는다 — 정답 자리에 올 수 없는 요일이면 원고가 막힌다.
        ...(slot.fn === "day"
          ? [`  답이 요일이면 ${daysFor(slot.answer)} 가운데 하나`]
          : []),
        ...(asset ? [`  쓸 그림(${asset.id}): ${assetLines(asset)}`] : []),
      ];
    }),
    ...(assets.size
      ? [
          "",
          "🔴 그림이 정해진 칸은 그 그림에 보이는 것으로만 문제를 짭니다. 같은 그림(이름이 같은 것)을 쓰는 다른 문제와는 대화의 내용 · 묻는 것 · 정답이 모두 달라야 합니다. 다섯 장 보기의 정답은 다섯 가운데 앞 문제와 다른 것으로 고릅니다. 장면 하나에 맞는 대화도 앞 문제와 다른 일을 두고 하는 말이어야 합니다.",
        ]
      : []),
    "",
    "[같은 유형에서 이미 쓴 문제 — 상황 · 묻는 것 · 답에 이르는 길이 모두 다르게]",
    ...(sameType.length
      ? sameType.map((s) => `- ${tableLine(s)}`)
      : ["(없음)"]),
    ...(avoid.length
      ? ["", "[방금 낸 것 가운데 겹친 것 — 전혀 다른 문제로]", ...avoid]
      : []),
  ].join("\n");
}

/* ───────────── 겹치는 줄 찾기(다른 모델) ───────────── */

export const dedupePrompt = (
  fresh: { id: string; line: string }[],
  known: { id: string; line: string }[],
) =>
  [
    "당신은 영어 듣기 문항 은행의 검토자입니다. 파일이나 명령은 쓰지 말고 글만 읽고 답하세요. 한 줄이 문제 하나입니다: 상황 | 답에 이르는 길 | 정답.",
    "[새 줄]의 하나하나를 다른 새 줄 · [이미 있는 줄]과 견주어 «같은 문제»인 짝을 모두 찾으세요.",
    "- 같은 문제: 물건 · 이름 · 장소만 바꾸면 한쪽이 다른 쪽이 되는 것. 사건의 얼개와 답에 이르는 길이 같다. 쉽게(어렵게) 바꾼 것도 같은 문제다.",
    "- 같은 문제가 아님: 소재나 정답만 같고 사건과 단서가 다른 것(둘 다 정답이 «서점»이어도 하나는 계산, 하나는 작가 사인회).",
    "- 문제 꼴 때문에 늘 같은 것은 까닭이 되지 않는다: 조건으로 후보를 지워 감 · 그림에서 한 곳만 다르게 말함 · 처음 계획이 바뀜 · 할인을 셈함 · 의견 둘이 맞섬 · 심정이 같음. 이런 얼개를 걷어 내고도 «누가 어디서 무슨 일로»와 결정적 단서가 둘 다 겹쳐야 같은 문제다.",
    "- 학생이 두 문제를 잇달아 풀 때 «아까 그 문제»라고 느낄지를 잣대로 삼습니다. 억지로 찾지 마세요.",
    "- a 는 새 줄의 이름, b 는 짝의 이름, why 는 무엇이 같은지 한 문장.",
    "",
    "[새 줄]",
    ...fresh.map((f) => `${f.id} | ${f.line}`),
    "",
    "[이미 있는 줄]",
    ...(known.length ? known.map((k) => `${k.id} | ${k.line}`) : ["(없음)"]),
  ].join("\n");
export const DEDUPE_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["pairs"],
  properties: {
    pairs: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["a", "b", "why"],
        properties: {
          a: { type: "string" },
          b: { type: "string" },
          why: { type: "string" },
        },
      },
    },
  },
} as const;

/* ───────────── 문항 쓰기 ───────────── */

export const WRITER_SYSTEM = [
  "당신은 한국 중고등학생용 영어 듣기 문항을 쓰는 출제자입니다. 칸마다 정해 준 기능 · 상황 · 정답 자리로 문항 하나씩을 새로 씁니다.",
  "",
  "[대본]",
  "- 기출 · 교재의 대본을 옮기거나 바꿔 쓰지 않습니다. 실제 상표 · 실존 인물 · 실제 학교 이름을 쓰지 않습니다.",
  "- 미국식 영어. 소리 내어 읽을 글만 씁니다 — 괄호 지문 · 화자 이름표 · 말줄임표 · 한글 없이.",
  "- lines 한 줄은 한 사람의 말 한 차례입니다. 짧은 문장 하나에서 셋. 두 사람은 M(남) · W(여)이고 번갈아 말합니다. 한 사람이 하는 말이면 문장마다 줄을 나눕니다.",
  "- 진짜 사람이 하는 말처럼 씁니다. 앞말을 받아 이어 가고, 물음마다 «Really?» · «That sounds great.» 를 붙이지 않습니다. 첫 줄과 끝맺음을 문항마다 다르게 합니다(«Hey, … you look …» · «Can I help you?» 를 되풀이하지 않는다).",
  "- 내기 전에 영어를 한 줄씩 소리 내어 읽어 봅니다. 그 일을 하는 사람이 실제로 쓰는 동사 · 짝인지(도자기는 bake 가 아니라 fire), 관사가 빠지지 않았는지, it · they 가 무엇을 가리키는지 봅니다. 우리말을 그대로 옮긴 말은 버립니다.",
  "- 이름은 꼭 필요할 때만 쓰고 문항마다 다르게 합니다. 한국 이름과 영어 이름을 섞습니다. 소리만 듣고 헷갈리는 이름 · 낯선 고유 이름은 쓰지 않습니다.",
  "- ko 는 그 줄만 자연스러운 우리말로 옮깁니다. 관계에 맞는 말투로 쓰고 대화 안에서 말투가 바뀌지 않습니다. 빠뜨리거나 보태지 않습니다.",
  "",
  "[문항]",
  "- stem 은 준 꼴 그대로 쓰고 {X} 만 채웁니다. {X} 가 상황의 답을 흘리지 않게 합니다.",
  "- stemSpoken 은 발문에 기호가 있어 읽는 꼴이 다를 때만 씁니다(표: 괄호 안을 뺀 글). 아니면 null.",
  "- 보기는 다섯. 정답은 준 번호 자리에 둡니다. 정답은 하나뿐이고, 대본을 끝까지 들은 사람만 고를 수 있어야 합니다. 듣지 않고 상식이나 보기의 모양만으로 고를 수 있으면 안 됩니다. 정답 보기만 길거나 자세하면 안 됩니다.",
  "- 보기 다섯은 결이 같아야 합니다. 정답만 구체적인 물건 · 인물을 짚거나, 정답만 밝은(어두운) 감정이거나, 정답만 다른 갈래(값 · 사람 · 날짜)이면 듣지 않고 고릅니다. 감정 보기에는 밝은 것과 어두운 것을 둘 이상씩 섞고, 응답 보기는 다섯 모두 앞말에 이어질 법하게 씁니다.",
  "- 오답도 그 상황에서 있을 법한 것입니다. 어느 하나도 «그것도 맞다»고 우길 수 없어야 합니다.",
  "- 셈 문항은 식을 먼저 세워 보고 대본의 수만으로 답이 하나로 나오는지 확인합니다.",
  "- evidence: 왜 그 답 하나인지(한국어, 대본의 어느 말). 학생이 읽는 해설입니다 — 정답 자리 · 보기 차례 · 칸 조건 같은 만드는 사정은 적지 않습니다. 해설(evidence · notes · contrast)은 모두 «한다» 말투로 맺고, 대본의 말을 옮길 때는 «»만 씁니다(“ ” · ' ' · 괄호에 넣은 영어 금지). notes: 보기 다섯마다 왜 아닌지(정답 자리는 «정답»).",
  "- cast: 말하는 사람마다 s · role(man 어른 남자 · woman 어른 여자 · boy 남학생 · girl 여학생) · label(한국어로 누구인지).",
  "",
  "[그림]",
  "- 그림은 칸마다 정해져 있습니다(«쓸 그림»). 그림 보기는 준 다섯의 이름(— 앞의 한국어)을 글자 그대로 choices 에 적고, 정답 그림이 정답 자리에 오게 차례를 바꿉니다. 그림에 없는 것을 있다고 하거나 그림을 고치지 않습니다.",
  `- 날씨 보기는 이 이름 가운데 다섯을 글로 적습니다: ${Object.keys(WEATHER_PICTURES).join(" · ")}. «흐림»과 «구름 조금»은 함께 쓰지 않습니다.`,
  "- 그림 상황 문항은 dialogues(짧은 대화 다섯, 대화마다 두 줄)를 씁니다. 오답 대화 넷이 그림에 우연히 맞지 않는지 하나씩 봅니다. 어색한 대화 문항도 dialogues 다섯입니다. 이 둘은 lines 와 choices 를 빈 배열로 둡니다.",
  "- 그림 문항은 contrast 에 정답 그림이 무엇으로 갈리는지 적습니다. 아니면 null.",
  "",
  "[답 형식] JSON 배열 하나만. 칸마다 하나:",
  '{"id":"칸 이름","stem":"발문","stemSpoken":null,"cast":[{"s":"M","role":"boy","label":"친구"},{"s":"W","role":"girl","label":"Mina"}],"lines":[{"s":"M","en":"…","ko":"…"}],"dialogues":null,"choices":["…","…","…","…","…"],"evidence":"…","notes":["…","…","…","…","…"],"contrast":null}',
].join("\n");

export interface WriteTask {
  slot: BankSlot;
  scenario: BankScenario;
  asset?: Asset;
}

export function writerPrompt(
  tasks: WriteTask[],
  written: Record<string, string[]>,
): string {
  const { grade, level } = tasks[0].slot;
  const base = LISTENING_SCRIPT_WORDS[grade][level];
  return [
    `학년: ${GRADE_NOTE[grade]}`,
    `난이도: ${LEVEL_NOTE[level]}`,
    "",
    `[칸 ${tasks.length}개]`,
    ...tasks.flatMap(({ slot, scenario, asset }) => {
      const f = functionOf(slot);
      const target = base * (f.length ?? 1);
      return [
        "",
        `■ ${slot.id}`,
        `- 발문의 꼴: ${stemFormsFor(slot).join(" 또는 ")}`,
        `- 기능: ${f.note}`,
        `- ${f.monologue ? `한 사람이 하는 말(말하는 사람 ${f.stem.includes("{S}") ? slot.subject : "M 또는 W"})` : f.form === "scene" || f.form === "odd" ? "짧은 대화 다섯" : "두 사람의 대화"} · 대본 전체 영어 ${Math.round(target)}낱말 안팎(${Math.ceil(target * BANK_LIMITS.words[0])} ~ ${Math.floor(target * BANK_LIMITS.words[1])} 밖이면 버린다. 목표보다 늘 길어지는 버릇이 있으니 한 마디 덜 쓴다)`,
        ...(NEW_TYPES[grade].includes(slot.type)
          ? [
              "- 이 학년 시험에는 없던 유형입니다. 발문 꼴만 다른 학년에서 빌렸고, 낱말 · 문장 길이 · 문법 · 소재는 위 학년의 기준을 그대로 지킵니다.",
            ]
          : []),
        ...(slot.fn === "meaning" && slot.level === "low"
          ? [
              "- 표현을 모르는 학생도 대본 안의 다른 말로 뜻을 알 수 있어야 합니다. 대본이 뜻을 또렷이 받쳐 주는 표현만 씁니다.",
            ]
          : []),
        `- 정답 자리: ${slot.answer}번`,
        `- 소재: ${ENGLISH_ITEM_THEMES[slot.theme]}`,
        `- 상황: ${scenario.situation} / ${scenario.relation} / 갈리는 점: ${scenario.pivot} / 정답: ${scenario.key}`,
        ...(asset ? [`- 쓸 그림: ${assetLines(asset)}`] : []),
        ...(written[slot.type]?.length
          ? [
              "- 같은 유형에서 이미 쓴 문항(첫 줄 · 말버릇 · 보기까지 다르게):",
              ...written[slot.type].slice(-25).map((line) => `  · ${line}`),
            ]
          : []),
      ];
    }),
  ].join("\n");
}

/** 원고의 문항을 쓰는 이가 내는 꼴로 되돌린 글 — 고쳐 쓰기에 앞 답으로 준다. */
export function draftText({ slot, item, cast }: BankItem): string {
  const { form } = functionOf(slot);
  const lines = item.lines.map((line) => ({
    s: line.who.endsWith("_n") ? "N" : cast[line.who].speaker,
    en: line.en,
    ko: line.ko,
  }));
  const paired = form === "scene" || form === "odd";
  const dialogues: (typeof lines)[] = [];
  for (const line of lines)
    if (line.s === "N") dialogues.push([]);
    else if (paired) dialogues.at(-1)?.push(line);
  return JSON.stringify({
    id: slot.id,
    stem: item.stemKo,
    stemSpoken: item.stemSpokenKo ?? null,
    cast: Object.entries(cast)
      .filter(([who]) => !who.endsWith("_n"))
      .map(([, c]) => ({ s: c.speaker, role: c.role, label: c.label })),
    lines: paired ? [] : lines,
    dialogues: paired ? dialogues : null,
    choices: paired
      ? []
      : item.choices.map((c) =>
          c.kind === "text" ? c.text : c.image.alt.replace("날씨 그림 — ", ""),
        ),
    evidence: item.evidence,
    notes: item.distractorNotes,
    contrast: item.imageContrast ?? null,
  });
}

export function fixPrompt(
  fixes: { task: WriteTask; previous: string; issues: string[] }[],
  written: Record<string, string[]>,
): string {
  return [
    writerPrompt(
      fixes.map((f) => f.task),
      written,
    ),
    "",
    "[앞서 낸 답과 찾은 문제 — 문제를 모두 고쳐 같은 꼴의 JSON 배열을 다시 냅니다. 문제가 없는 곳은 그대로 둡니다. 검토자가 준 고친 말은 보기일 뿐입니다 — 그 학년이 아는 쉬운 낱말로 고칩니다]",
    ...fixes.flatMap(({ task, previous, issues }) => [
      "",
      `■ ${task.slot.id}`,
      previous,
      ...issues.map((issue) => `- 문제: ${issue}`),
    ]),
  ].join("\n");
}

/* ───────────── 정답 없는 풀이 ───────────── */

const CIRCLED = ["①", "②", "③", "④", "⑤"];
/** 풀이지 — 정답 · 근거 · 인물 이름표 없이 대본(M · W)과 해석, 발문, 보기만. */
export function blindSheet(items: BankItem[]): string {
  return items
    .flatMap(({ slot, item, cast }) => [
      `■ ${slot.id}`,
      `발문: ${item.stemKo}`,
      ...(item.stemImage
        ? [`[그림] ${item.stemImage.alt} — ${item.stemImage.draw}`]
        : []),
      "대본:",
      ...item.lines.map(
        (line) => `- ${cast[line.who].speaker}: ${line.en}  〔${line.ko}〕`,
      ),
      "보기:",
      ...item.choices.map(
        (choice, i) =>
          `${CIRCLED[i]} ${choice.kind === "text" ? choice.text : `[그림] ${choice.image.alt} — ${choice.image.draw}`}`,
      ),
      "",
    ])
    .join("\n");
}

export const solverPrompt = (items: BankItem[]) =>
  [
    `당신은 영어 듣기 시험의 검토자입니다. 아래는 한국 ${items[0].slot.grade} 학생용 듣기 문항 ${items.length}개이고 정답은 적혀 있지 않습니다. 파일이나 명령은 쓰지 말고 글만 읽고 답하세요.`,
    `이 묶음의 기준 — 학년: ${GRADE_NOTE[items[0].slot.grade]} / 난이도: ${LEVEL_NOTE[items[0].slot.level]}`,
    "문항마다:",
    "- answer: 대본을 근거로 고른 답(1 ~ 5). 답이 없으면 0.",
    "- reason: 근거 한 문장(한국어).",
    "- alsoRight: 다른 보기도 맞다고 우길 수 있으면 그 번호와 까닭, 없으면 빈 글. 억지로 찾지 말고 실제로 이의가 들어올 만한 것만.",
    "- noListening: 답을 가리고 발문과 보기만 준 학생 다섯 가운데 넷이 정답을 찍을 문항일 때만 까닭을 적습니다(상식으로 정해지거나, 정답 하나만 갈래 · 길이 · 말투가 뚜렷이 다름). «눈에 띈다 · 짐작할 수도 있다 · 절충안이라 그럴듯하다» 정도면 빈 글입니다. 표현의 의미를 묻는 문항에서 «그 표현을 이미 알면 고른다»도 적지 않습니다.",
    "- awkward: 원어민이 하지 않을 영어(문법 잘못 · 어색한 짝 · 앞뒤가 안 이어지는 말)가 있으면 그 말과 고친 말, 없으면 빈 글. 틀린 문법, 원어민이 «그렇게는 말 안 한다»고 할 말만입니다 — «더 자연스럽게 · 더 분명하게 고칠 수 있다»는 적지 않습니다. 어색한 대화를 고르는 문항에서 정답인 대화의 어긋남은 적지 않습니다.",
    "- translation: 〔〕 안의 해석이 틀렸거나 말투가 대화 안에서 바뀌면 그 말, 없으면 빈 글. 의역은 잘못이 아닙니다 — 우리말에 자연스럽게 더한 호칭(누나 · 언니 · 선생님)과 앞뒤로 분명한 낱말의 풀이도 잘못이 아닙니다. 학생이 읽고 뜻을 다르게 알게 될 때만 적습니다. «해요»와 «합니다»가 섞인 것은 말투가 바뀐 것이 아닙니다(높임말과 반말이 섞인 것만).",
    "- level: 낱말 · 문법 · 상황이 위 학년보다 뚜렷이 어렵거나(배우지 않은 낱말이 뜻을 가르는 자리에 있음) 뚜렷이 쉬우면 그 말과 까닭, 맞으면 빈 글. 난이도는 한 단계 이상 어긋날 때만 적습니다.",
    "",
    blindSheet(items),
  ].join("\n");

const string = { type: "string" };
export const SOLVER_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "id",
          "answer",
          "reason",
          "alsoRight",
          "noListening",
          "awkward",
          "translation",
          "level",
        ],
        properties: {
          id: string,
          answer: { type: "integer" },
          reason: string,
          alsoRight: string,
          noListening: string,
          awkward: string,
          translation: string,
          level: string,
        },
      },
    },
  },
} as const;
