/**
 * 듣기 문항 은행의 배정표 — 학년마다 300칸(5묶음 × 하 · 중 · 상 × 20문항)의 유형 · 기능 · 소재 · 정답 자리(2026-12-22).
 *
 * 여기까지는 결정적이다(같은 입력이면 같은 표). 칸마다의 상황 한 줄은 `bank-plan.ts` 가 구독 CLI 로 채운다.
 * 발문의 꼴은 그 학년의 기출 · 변형에 실제로 나온 것만 적었다. 한 담화 두 문항 · 그림 속 글자가 답이 되는 문항
 * (안내문 빈칸)은 은행에 두지 않는다.
 */
import type { z } from "zod";
import type { listeningQuestionTypeSchema } from "../../../../src/contracts/englishListeningMetadata.contract";
import { ENGLISH_ITEM_THEMES } from "../../../../src/contracts/englishItem.contract";
import type { GradeKo, VariantLevel } from "./paths";

export type ListeningQuestionType = z.infer<typeof listeningQuestionTypeSchema>;
export type BankTheme = keyof typeof ENGLISH_ITEM_THEMES;
const THEMES = Object.keys(ENGLISH_ITEM_THEMES) as BankTheme[];

/**
 * 보기의 꼴: `ko` 한국어 글 · `en` 영어 문장 · `value` 같은 단위의 값(작은 것부터) · `pair` «○○ — ○○» 관계 ·
 * `table` 표의 다섯 줄 · `picture` 그림 다섯 · `weather` 날씨 그림 다섯(정해 둔 그림에서 고른다) ·
 * `scene` 그림 한 장 + 짧은 대화 다섯 · `odd` 짧은 대화 다섯(어색한 것).
 */
export type ChoiceForm =
  | "ko"
  | "en"
  | "value"
  | "pair"
  | "table"
  | "picture"
  | "weather"
  | "scene"
  | "odd";

export interface BankFunction {
  key: string;
  /** 발문. `{S}` 답이 걸린 사람(남자 · 여자) · `{O}` 상대 · `{X}` 칸마다 채우는 말. */
  stem: string;
  form: ChoiceForm;
  /** 한 사람이 하는 말인가. */
  monologue?: true;
  /** 상황 설명 · 짧은 응답처럼 길이가 다른 꼴의 배수(1 이 기본). */
  length?: number;
  /** 쓰는 이에게 주는 한 줄. */
  note: string;
}

const best = "가장 적절한 것을 고르시오.";
const fn = (
  key: string,
  stem: string,
  form: ChoiceForm,
  note: string,
  more: { monologue?: true; length?: number } = {},
): BankFunction => ({ key, stem, form, note, ...more });

const REFER = fn(
  "refer",
  `다음을 듣고, '{X}'가 가리키는 것으로 ${best}`,
  "picture",
  "사물이나 동물 하나를 설명하는 말. {X} 는 I · this · these 가운데 하나. 이름은 말하지 않는다. 첫 단서는 보기 둘 이상에 맞고, 마지막 단서까지 들어야 하나로 정해진다",
  { monologue: true },
);
const WEATHER = fn(
  "weather",
  `다음을 듣고, {X} 날씨로 ${best}`,
  "weather",
  "일기 예보. {X} 는 «대전의 내일» · «오늘 오후의» 처럼 곳이나 때. 다른 곳 · 다른 때의 날씨가 함께 나온다",
  { monologue: true },
);
const BUY_PICTURE = (stem: string) =>
  fn(
    "buy_picture",
    stem,
    "picture",
    "생김새가 두세 가지로 갈리는 물건 하나를 고른다. 그림 안의 글자 · 숫자로 갈리면 안 된다(모양 · 무늬 · 크기 · 위치로만). 대화에서 후보를 하나씩 지운다",
  );
const SCENE = fn(
  "scene",
  "다음 그림의 상황에 가장 적절한 대화를 고르시오.",
  "scene",
  "그림 한 장에 짧은 대화 다섯. 그림만 보고 상황이 또렷해야 한다. 오답 대화 둘은 같은 곳에서 할 만한 다른 말이다",
);
const TABLE = fn(
  "table",
  "다음 표를 보면서 대화를 듣고, {S} {X} 고르시오.",
  "table",
  "조건 둘 또는 셋으로 표의 다섯 줄을 하나로 좁힌다. {X} 는 «구입할 운동화를» 처럼. 보기는 표의 줄 «A · Black · ○ · $70» 꼴이고 발문 끝에 «(표: 모델 · 색 · 방수 · 가격)» 처럼 칸 이름을 적는다",
);
const EMOTION = (choices: string) =>
  fn(
    "emotion",
    `대화를 듣고, {S}의 심정으로 ${best}`,
    "ko",
    `심정을 나타내는 낱말을 말하지 않는다. 보기는 ${choices} 하나씩이고 정답과 뜻이 가까운 것을 함께 두지 않는다`,
  );
const LOCATION = fn(
  "location",
  "대화를 듣고, 두 사람이 대화하는 장소로 가장 적절한 곳을 고르시오.",
  "ko",
  "장소 이름을 말하지 않는다. 오답 가운데 셋은 대화에 나온 물건이나 행동 하나만 들으면 고를 만한 곳이다",
);
const INTENT = (stem: string) =>
  fn(
    "intent",
    stem,
    "ko",
    "마지막 말이 무엇을 하는 말인가(제안 · 거절 · 격려 · 충고 · 사과 · 감사 · 허락 · 요청 …). 보기는 두 글자 명사 다섯. 마지막 말 하나로 뜻이 정해져야 하고, 가까운 말(제안과 권유, 충고와 조언)을 함께 두지 않는다",
  );
const MEANING = fn(
  "meaning",
  `대화를 듣고, {S}의 “{X}”가 의미하는 바로 ${best}`,
  "ko",
  "흔히 쓰는 영어 표현 하나({X} 는 대본에 그대로 나오는 영어 문장)의 이 대화에서의 뜻. 글자 그대로의 뜻이 오답에 하나 들어간다",
);
const RELATION = (tail: string) =>
  fn(
    "relationship",
    `대화를 듣고, 두 사람의 관계${tail}`,
    "pair",
    "관계나 직업 이름을 말하지 않는다. 보기는 «수의사 — 반려동물 주인» 꼴(정답은 하는 일로만 드러난다). 오답은 같은 소재에서 만날 만한 사람들이다",
  );
const PHONE = (stem: string) =>
  fn(
    "phone",
    stem,
    "ko",
    "전화 대화. 보기는 모두 «~하려고». 목적은 첫 말이 아니라 중간에 드러난다",
  );
const PRICE = (stem: string) =>
  fn(
    "price",
    stem,
    "value",
    "단가 · 개수 · 할인이나 추가 요금으로 한두 단계 셈한다. 보기는 «$12» 꼴. 오답은 할인을 빠뜨리거나 하나를 덜 센 값",
  );
const TIME = (stem: string) =>
  fn(
    "time",
    stem,
    "value",
    "시각 둘이나 셋이 나오고 사정 때문에 바뀐다. 보기는 «3:30 p.m.» 꼴로 이른 것부터",
  );
const DAY = (stem: string) =>
  fn(
    "day",
    stem,
    "value",
    "날짜나 요일이 둘이나 셋 나오고 하나씩 안 되는 까닭이 나온다. 보기는 이른 것부터 «5월 12일» 이나 «화요일» 꼴",
  );
const AFTER = fn(
  "right_after",
  `대화를 듣고, {S} 대화 직후에 할 일로 ${best}`,
  "ko",
  "할 일이 셋쯤 나오고, 이미 했거나 나중에 할 것 · 상대가 할 것이 섞인다. 보기는 «~하기»",
);
const FAVOR = (stem = `대화를 듣고, {S} {O}에게 부탁한 일로 ${best}`) =>
  fn(
    "favor",
    stem,
    "ko",
    "부탁은 하나뿐이다. 스스로 할 일 · 이미 된 일이 오답이다. 보기는 «~하기»",
  );
const WHY = (stem: string) =>
  fn(
    "reason",
    stem,
    "ko",
    "먼저 짐작한 까닭이 아니라고 나오고 진짜 까닭이 뒤에 나온다. 보기는 «~해서» 나 «~하려고»",
  );
const UNMENTIONED = (stem: string, monologue?: true) =>
  fn(
    "unmentioned",
    stem,
    "ko",
    "보기 다섯은 «날짜» · «참가비» 같은 항목. 넷은 대본에 분명히 나오고 하나는 전혀 안 나온다. 보기의 차례는 대본의 차례",
    monologue ? { monologue } : {},
  );
const MISMATCH = (stem: string, monologue?: true) =>
  fn(
    "mismatch",
    stem,
    "ko",
    "보기는 내용을 옮긴 한국어 문장. 넷은 맞고 하나만 어긋난다(어긋난 곳은 하나). 보기의 차례는 대본의 차례",
    monologue ? { monologue } : {},
  );
const MISMATCH_TABLE = fn(
  "mismatch_table",
  "{X}에 관한 다음 내용을 듣고, 표에서 일치하지 않는 것을 고르시오. (표: 항목 · 내용)",
  "ko",
  "행사 안내. {X} 는 영어 행사 이름. 보기는 표의 줄 «장소 · school gym» 꼴 다섯이고 하나만 대본과 다르다. 보기의 차례는 대본의 차례",
  { monologue: true },
);
const REPLY = (stem: string, length?: number) =>
  fn(
    "reply",
    stem,
    "en",
    "대본은 상대({O})의 말로 끝난다. 정답은 그 말에 바로 이어지는 말이고, 오답은 대본의 낱말을 쓰지만 이어지지 않는다",
    length ? { length } : {},
  );
const ODD = fn(
  "odd",
  "다음을 듣고, 두 사람의 대화가 어색한 것을 고르시오.",
  "odd",
  "짧은 대화 다섯 가운데 하나만 물음과 답이 어긋난다. 나머지 넷은 다툴 것 없이 자연스럽다",
);
const SITUATION = fn(
  "situation",
  `다음 상황 설명을 듣고, {X} 할 말로 ${best}`,
  "en",
  "한 사람이 두 사람(영어 이름)의 상황을 설명하고 «In this situation, what would A most likely say to B?» 로 끝난다. {X} 는 «Amy가 Tom에게» 꼴",
  { monologue: true },
);
const GIST_TALK = (stem: string, ending: string) =>
  fn(
    "gist_talk",
    stem,
    "ko",
    `한 사람이 하는 말의 주제. 보기는 ${ending}. 오답은 일부만 다루거나 너무 넓다`,
    { monologue: true },
  );

const lastWord = `대화를 듣고, {O}의 마지막 말에 대한 {S}의 응답으로 ${best}`;
const lastWordLower = `대화를 듣고, {O}의 마지막 말에 이어질 {S}의 말로 ${best}`;
const buy = `대화를 듣고, {S} 구입할 {X} ${best}`;
const buyHigh = "대화를 듣고, {S} 구입할 {X} 고르시오.";
const pay = "대화를 듣고, {S} 지불할 금액을 고르시오.";
const talkGist = `다음을 듣고, {S} 하는 말의 주제로 ${best}`;
const purposeTalk = fn(
  "purpose_talk",
  `다음을 듣고, {S} 하는 말의 목적으로 ${best}`,
  "ko",
  "안내 방송 · 인사말 · 모집. 보기는 모두 «~하려고». 목적은 중간에 드러난다",
  { monologue: true },
);
const OPINION = (stem: string) =>
  fn(
    "opinion",
    stem,
    "ko",
    "두 사람의 생각이 다르고, 답이 걸린 사람의 생각을 묻는다. 보기는 «~해야 한다» 같은 한국어 문장이고 상대의 생각이 오답에 하나 들어간다",
  );
const CANNOT = `대화를 듣고, {S} {X} 이유를 고르시오.`;

type ByType = Partial<Record<ListeningQuestionType, BankFunction[]>>;
/** 학년 · 유형마다의 기능 — 칸에 차례로 돌려 쓴다. 같은 것을 두 번 적으면 그만큼 자주 나온다. */
export const BANK_FUNCTIONS: Record<GradeKo, ByType> = {
  중1: {
    visual: [REFER, BUY_PICTURE(buy), WEATHER],
    inference: [
      INTENT(`대화를 듣고, {S} 한 마지막 말의 의도로 ${best}`),
      INTENT(`대화를 듣고, {S} 한 마지막 말의 의도로 ${best}`),
      fn(
        "job",
        `대화를 듣고, {S}의 직업으로 ${best}`,
        "ko",
        "직업 이름을 말하지 않는다. 하는 일로만 드러난다. 보기는 직업 이름 다섯이고 오답은 같은 곳에서 일하거나 비슷한 물건을 쓰는 사람",
      ),
    ],
    detail: [
      AFTER,
      UNMENTIONED(
        `다음을 듣고, {S} {X}에 대해 언급하지 않은 것을 고르시오.`,
        true,
      ),
      FAVOR(),
      fn(
        "transport",
        `대화를 듣고, 두 사람이 함께 이동할 방법으로 ${best}`,
        "ko",
        "탈것 둘이나 셋이 나오고 하나씩 안 되는 까닭이 나온다. 보기는 «버스» 같은 이름",
      ),
      WHY(`대화를 듣고, {S} {X} 이유로 ${best}`),
      fn(
        "suggest",
        `대화를 듣고, {S} {O}에게 제안한 것으로 ${best}`,
        "ko",
        "제안은 하나뿐이다. 보기는 «~하기»",
      ),
      MISMATCH_TABLE,
      fn(
        "plan",
        `대화를 듣고, {S} {X}에 할 일로 ${best}`,
        "ko",
        "{X} 는 «주말» · «내일» 처럼 때. 다른 때의 일 · 상대의 일이 오답이다. 보기는 «~하기»",
      ),
      fn(
        "dream",
        `대화를 듣고, {S}의 장래 희망으로 ${best}`,
        "ko",
        "좋아하는 것과 되고 싶은 것이 다르게 나온다. 보기는 직업 이름",
      ),
    ],
    number: [
      TIME("대화를 듣고, 두 사람이 만날 시각을 고르시오."),
      TIME("대화를 듣고, 오늘 {X} 시작하는 시각을 고르시오."),
    ],
    emotion: [EMOTION("«걱정스러움» 같은 한국어 명사 꼴")],
    gist: [
      fn(
        "gist_dialogue",
        `대화를 듣고, 무엇에 관한 내용인지 ${best}`,
        "ko",
        "두 사람이 한 가지를 두고 이야기한다. 보기는 짧은 한국어 명사구",
      ),
    ],
    location: [LOCATION],
    reply: [REPLY(lastWordLower)],
  },
  중2: {
    visual: [WEATHER, BUY_PICTURE(buy), SCENE],
    emotion: [EMOTION("«걱정스러움» 같은 한국어 명사 꼴")],
    location: [LOCATION],
    gist: [
      GIST_TALK(
        `다음을 듣고, {S} 하는 말의 내용으로 ${best}`,
        "«교실 청소 방법 안내» 같은 짧은 명사구",
      ),
    ],
    number: [
      fn(
        "change",
        `대화를 듣고, {S} 받을 거스름돈으로 ${best}`,
        "value",
        "물건 값을 셈하고 낸 돈에서 뺀다. 보기는 «$6» 꼴. 오답은 낼 돈 · 할인 전 거스름돈",
      ),
      TIME("대화를 듣고, 두 사람이 만날 시각을 고르시오."),
    ],
    purpose: [
      PHONE(`대화를 듣고, {S} 전화를 건 목적으로 ${best}`),
      fn(
        "visit",
        `대화를 듣고, {S} {X} 목적으로 ${best}`,
        "ko",
        "{X} 는 «외출을 하는» · «친구를 만나러 가는» 처럼. 보기는 모두 «~하려고». 짐작한 목적은 아니라고 나온다",
      ),
    ],
    relationship: [RELATION(`로 ${best}`)],
    inference: [
      INTENT(`대화를 듣고, {S}의 마지막 말의 의도로 ${best}`),
      MEANING,
    ],
    detail: [
      fn(
        "past",
        `대화를 듣고, {S} {X}에 한 일로 ${best}`,
        "ko",
        "{X} 는 «지난 주말» · «어제» 처럼 때. 하려던 일 · 상대가 한 일이 오답이다. 보기는 «~하기»",
      ),
      AFTER,
      UNMENTIONED(
        "대화를 듣고, 두 사람이 {X}에 대해 언급하지 않은 것을 고르시오.",
      ),
      fn(
        "bring",
        `대화를 듣고, {S} 가져올 물건으로 ${best}`,
        "ko",
        "물건이 여럿 나오고 누가 무엇을 가져올지 정한다. 보기는 물건 이름",
      ),
      WHY(`대화를 듣고, {S} {X} 이유로 ${best}`),
      MISMATCH("대화를 듣고, {X}에 대한 내용과 일치하지 않는 것을 고르시오."),
      FAVOR(),
      UNMENTIONED(
        "다음을 듣고, {S} {X}에 대해 언급하지 않은 것을 고르시오.",
        true,
      ),
    ],
    reply: [REPLY(lastWordLower)],
  },
  중3: {
    visual: [TABLE, SCENE, BUY_PICTURE(buyHigh)],
    purpose: [
      PHONE(`대화를 듣고, {S} {O}에게 전화한 목적으로 ${best}`),
      fn(
        "broadcast",
        `다음을 듣고, 방송의 목적으로 ${best}`,
        "ko",
        "안내 방송. 보기는 모두 «~하려고». 인사말 뒤 중간에 목적이 드러난다",
        { monologue: true },
      ),
    ],
    number: [
      TIME("대화를 듣고, 두 사람이 만나기로 한 시각을 고르시오."),
      PRICE(pay),
      DAY("대화를 듣고, 두 사람이 {X} 날짜를 고르시오."),
      TIME("대화를 듣고, {S} 예약한 시각을 고르시오."),
    ],
    emotion: [EMOTION("«relieved» 같은 영어 형용사")],
    gist: [
      fn(
        "gist_thing",
        "다음을 듣고, 무엇에 관한 설명인지 고르시오.",
        "ko",
        "운동 · 기구 · 행사 · 직업 같은 것 하나를 설명한다. 이름을 말하지 않는다. 보기는 이름 다섯",
        { monologue: true },
      ),
    ],
    detail: [
      AFTER,
      UNMENTIONED("대화를 듣고, {X}에 관해 언급되지 않은 것을 고르시오."),
      fn(
        "past",
        `대화를 듣고, {S} {X}에 한 일로 ${best}`,
        "ko",
        "{X} 는 «지난 주말» · «어제» 처럼 때. 하려던 일 · 상대가 한 일이 오답이다. 보기는 «~하기»",
      ),
      FAVOR(),
      UNMENTIONED("다음을 듣고, {X}에 대해 언급되지 않은 것을 고르시오.", true),
    ],
    reply: [REPLY(lastWord), REPLY(lastWord), REPLY(lastWord), SITUATION, ODD],
  },
  고1: {
    visual: [TABLE, SCENE, BUY_PICTURE(buyHigh)],
    gist: [
      fn(
        "gist_dialogue",
        `대화를 듣고, 두 사람이 하는 말의 주제로 ${best}`,
        "ko",
        "두 사람이 한 가지를 두고 이야기한다. 보기는 한국어 명사구. 오답은 일부만 다루거나 너무 넓다",
      ),
      GIST_TALK(talkGist, "한국어 명사구"),
    ],
    purpose: [PHONE(`대화를 듣고, {S} {O}에게 전화한 목적으로 ${best}`)],
    opinion: [OPINION(`대화를 듣고, {S}의 의견으로 ${best}`)],
    number: [
      PRICE(pay),
      TIME("대화를 듣고, 두 사람이 만나기로 한 시각을 고르시오."),
    ],
    relationship: [RELATION(`로 ${best}`)],
    detail: [
      FAVOR(),
      WHY(`대화를 듣고, {S} {X} 이유로 ${best}`),
      UNMENTIONED(
        "{X}에 관한 다음 내용을 듣고, 언급되지 않은 것을 고르시오.",
        true,
      ),
      AFTER,
      MISMATCH(
        "다음을 듣고, {X}에 관한 내용과 일치하지 않는 것을 고르시오.",
        true,
      ),
      DAY("대화를 듣고, 두 사람이 {X} 요일을 고르시오."),
    ],
    reply: [REPLY(lastWord), REPLY(lastWord), REPLY(lastWord), SITUATION],
  },
  고2: {
    visual: [TABLE, SCENE],
    gist: [GIST_TALK(talkGist, "한국어 명사구")],
    purpose: [purposeTalk],
    opinion: [
      OPINION(`대화를 듣고, {S}의 의견으로 ${best}`),
      OPINION(`대화를 듣고, {S}의 주장으로 ${best}`),
    ],
    relationship: [RELATION("를 가장 잘 나타낸 것을 고르시오.")],
    inference: [MEANING],
    number: [PRICE(pay)],
    detail: [
      FAVOR(),
      WHY(CANNOT),
      UNMENTIONED("대화를 듣고, {X}에 관해 언급되지 않은 것을 고르시오."),
      MISMATCH(
        "{X}에 관한 다음 내용을 듣고, 일치하지 않는 것을 고르시오.",
        true,
      ),
      fn(
        "task",
        `대화를 듣고, {S} 할 일로 ${best}`,
        "ko",
        "맡을 일이 여럿 나오고 하나씩 임자가 정해진다. 보기는 «~하기»",
      ),
    ],
    reply: [REPLY(lastWord, 0.45), REPLY(lastWord), REPLY(lastWord), SITUATION],
  },
  고3: {
    visual: [TABLE, SCENE],
    gist: [GIST_TALK(talkGist, "한국어 명사구")],
    purpose: [purposeTalk],
    opinion: [
      OPINION(`대화를 듣고, {S}의 의견으로 ${best}`),
      OPINION(`대화를 듣고, {S}의 주장으로 ${best}`),
    ],
    relationship: [RELATION("를 가장 잘 나타낸 것을 고르시오.")],
    number: [PRICE(pay)],
    detail: [
      FAVOR(),
      WHY(CANNOT),
      UNMENTIONED("대화를 듣고, {X}에 관해 언급되지 않은 것을 고르시오."),
      MISMATCH(
        "{X}에 관한 다음 내용을 듣고, 일치하지 않는 것을 고르시오.",
        true,
      ),
      fn(
        "task",
        `대화를 듣고, {S} 할 일로 ${best}`,
        "ko",
        "맡을 일이 여럿 나오고 하나씩 임자가 정해진다. 보기는 «~하기»",
      ),
    ],
    reply: [REPLY(lastWord, 0.45), REPLY(lastWord), REPLY(lastWord), SITUATION],
  },
};

const T: Record<string, ListeningQuestionType> = {
  V: "visual",
  G: "gist",
  N: "number",
  E: "emotion",
  I: "inference",
  L: "location",
  P: "purpose",
  O: "opinion",
  H: "relationship",
  D: "detail",
  R: "reply",
};
/** 한 세트의 유형 차례 — 실제 시험의 흐름(그림 · 요지가 앞, 응답은 중 · 고1 이 뒤 · 고2 · 고3 이 앞뒤). */
const FLOW: Record<GradeKo, string | Record<VariantLevel, string>> = {
  중1: {
    low: "VVIDNEDGLDINEGLDDRRR",
    mid: "VVIDNEDGLDINEGLDDRRR",
    high: "VVIDNEDGLDINEGLDDDRR",
  },
  중2: "VVEDLPGNHIELPGDNHIRR",
  중3: "VDPNEVDDGRDGENDPRRRR",
  고1: "VGDDPONHDVDGPONHRRRR",
  고2: "RRGPOHIDNDDVGPOHINVR",
  고3: "RRGPOHVDDNDDVGPOHNRR",
};
export function setFlow(
  grade: GradeKo,
  level: VariantLevel,
): ListeningQuestionType[] {
  const flow = FLOW[grade];
  return [...(typeof flow === "string" ? flow : flow[level])].map((c) => T[c]);
}

export interface BankSlot {
  /** «중2-1-mid-03» — 문항 원고의 파일 이름이기도 하다. */
  id: string;
  grade: GradeKo;
  bundle: number;
  level: VariantLevel;
  number: number;
  type: ListeningQuestionType;
  fn: string;
  theme: BankTheme;
  answer: number;
  /** 답이 걸린 사람. */
  subject: "M" | "W";
}

/** 씨앗 있는 난수(mulberry32) — 배정표가 돌릴 때마다 바뀌지 않게. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const shuffled = <V>(values: readonly V[], random: () => number): V[] => {
  const out = [...values];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
};

export const functionOf = (slot: Pick<BankSlot, "grade" | "type" | "fn">) => {
  const found = BANK_FUNCTIONS[slot.grade][slot.type]?.find(
    (f) => f.key === slot.fn,
  );
  if (!found)
    throw new Error(`모르는 기능: ${slot.grade} ${slot.type} ${slot.fn}`);
  return found;
};
/** 같은 열쇠의 발문이 둘 이상일 수 있다(만날 시각 · 시작하는 시각). */
export const stemsOf = (slot: Pick<BankSlot, "grade" | "type" | "fn">) => [
  ...new Set(
    (BANK_FUNCTIONS[slot.grade][slot.type] ?? [])
      .filter((f) => f.key === slot.fn)
      .map((f) => f.stem),
  ),
];

const LEVEL_ORDER: VariantLevel[] = ["low", "mid", "high"];

/** 한 학년의 300칸. 유형 수 · 정답 자리(세트마다 ①~⑤ 넷씩) · 소재의 고른 몫을 여기서 정한다. */
export function gradeSlots(grade: GradeKo): BankSlot[] {
  const random = seeded(
    [...grade].reduce((n, c) => n * 131 + c.charCodeAt(0), 7),
  );
  const slots: BankSlot[] = [];
  const typeCount = new Map<string, number>();
  const themeCount = new Map<BankTheme, number>(THEMES.map((t) => [t, 0]));
  const themeByType = new Map<string, number>();
  for (let bundle = 1; bundle <= 5; bundle++)
    for (const level of LEVEL_ORDER) {
      const flow = setFlow(grade, level);
      const answers = answerOrder(random);
      flow.forEach((type, position) => {
        const functions = BANK_FUNCTIONS[grade][type]!;
        const nth = typeCount.get(type) ?? 0;
        typeCount.set(type, nth + 1);
        // 묶음만큼 밀어 돌린다 — 그러지 않으면 한 난이도가 늘 같은 기능만 받는다.
        const picked = functions[(nth + bundle - 1) % functions.length];
        // 소재 — 이 학년에서 가장 덜 쓴 것 가운데 이 유형이 덜 쓴 것. 날씨는 자연으로 묶는다.
        const theme =
          picked.key === "weather"
            ? "nature"
            : shuffled(THEMES, random).sort(
                (a, b) =>
                  themeCount.get(a)! +
                  2 * (themeByType.get(`${type}/${a}`) ?? 0) -
                  (themeCount.get(b)! +
                    2 * (themeByType.get(`${type}/${b}`) ?? 0)),
              )[0];
        themeCount.set(theme, themeCount.get(theme)! + 1);
        const key = `${type}/${theme}`;
        themeByType.set(key, (themeByType.get(key) ?? 0) + 1);
        const number = position + 1;
        slots.push({
          id: `${grade}-${bundle}-${level}-${String(number).padStart(2, "0")}`,
          grade,
          bundle,
          level,
          number,
          type,
          fn: picked.key,
          theme,
          answer: answers[position],
          subject: random() < 0.5 ? "M" : "W",
        });
      });
    }
  return slots;
}

/** ①~⑤ 넷씩 · 같은 번호가 셋 잇달지 않게. */
function answerOrder(random: () => number): number[] {
  for (;;) {
    const order = shuffled(
      Array.from({ length: 20 }, (_, i) => (i % 5) + 1),
      random,
    );
    if (
      order.every((a, i) => i < 2 || a !== order[i - 1] || a !== order[i - 2])
    )
      return order;
  }
}

/** 칸마다의 상황 — 구독 CLI 가 채운다. */
export interface BankScenario {
  id: string;
  /** 장소와 상황 한 줄(한국어). */
  situation: string;
  /** 인물 관계(한 사람이면 말하는 사람). */
  relation: string;
  /** 정답이 갈리는 점. */
  pivot: string;
}

/** 한국어 두 글자 조각의 겹침(자카드) — 같은 상황을 두 번 짠 것을 찾는다. */
export function bigramOverlap(a: string, b: string): number {
  const grams = (text: string) => {
    const bare = text.replace(/[^가-힣A-Za-z0-9]/g, "");
    return new Set(
      Array.from({ length: Math.max(0, bare.length - 1) }, (_, i) =>
        bare.slice(i, i + 2),
      ),
    );
  };
  const [x, y] = [grams(a), grams(b)];
  if (!x.size || !y.size) return 0;
  let shared = 0;
  for (const gram of x) if (y.has(gram)) shared++;
  return shared / (x.size + y.size - shared);
}
export const SCENARIO_OVERLAP_MAX = 0.4;

/** 앞에서 쓴 상황과 너무 닮은 것 — `[새 것, 앞의 것, 겹침]`. */
export function nearScenarios(
  fresh: BankScenario[],
  used: BankScenario[],
): { id: string; near: string; ratio: number }[] {
  const seen = [...used];
  const out: { id: string; near: string; ratio: number }[] = [];
  for (const scenario of fresh) {
    let worst: { near: string; ratio: number } | null = null;
    for (const other of seen) {
      const ratio = bigramOverlap(scenario.situation, other.situation);
      if (ratio > (worst?.ratio ?? 0)) worst = { near: other.id, ratio };
    }
    if (worst && worst.ratio > SCENARIO_OVERLAP_MAX)
      out.push({ id: scenario.id, ...worst });
    seen.push(scenario);
  }
  return out;
}
