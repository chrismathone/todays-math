/**
 * 듣기 문항 은행의 배정표 — 학년마다 900칸: 유형 열둘 × 하 · 중 · 상 × 25, 난이도마다 열다섯 묶음 × 20문항
 * (2026-12-22 원장님 «유형 하나당 … 서로 다른 문제 12유형» · «유형별로 25개 난이도 별로 x3»).
 * 그 학년 시험에 없는 유형(`NEW_TYPES`)은 가장 가까운 학년의 발문 꼴을 빌리고 낱말 · 길이 · 문법은 쓰는 학년을 따른다.
 *
 * 여기까지는 결정적이다(같은 입력이면 같은 표). 칸마다의 상황 한 줄은 `bank-plan.ts` 가 구독 CLI 로 채운다.
 * 발문의 꼴은 그 학년의 기출 · 변형에 실제로 나온 것만 적었다. 한 담화 두 문항 · 그림 속 글자가 답이 되는 문항
 * (안내문 빈칸)은 은행에 두지 않는다.
 */
import type { z } from "zod";
import type { listeningQuestionTypeSchema } from "../../../../src/contracts/englishListeningMetadata.contract";
import { ENGLISH_ITEM_THEMES } from "../../../../src/contracts/englishItem.contract";
import type { GradeKo, VariantLevel } from "./paths";
import written from "./bankWritten.json";

export type ListeningQuestionType = z.infer<typeof listeningQuestionTypeSchema>;
export type BankTheme = keyof typeof ENGLISH_ITEM_THEMES;
const THEMES = Object.keys(ENGLISH_ITEM_THEMES) as BankTheme[];

/**
 * 보기의 꼴: `ko` 한국어 글 · `en` 영어 문장 · `value` 같은 단위의 값(작은 것부터) · `pair` «○○ — ○○» 관계 ·
 * `table` 표의 다섯 줄 · `picture` 그림 다섯 · `weather` 날씨 그림 다섯(정해 둔 그림에서 고른다) ·
 * `order` 세 가지 일의 차례 «A → B → C» · `scene_check` 그림 한 장 + 그림에 보이는 것 다섯(하나만 대화와 다르다) · `scene` 그림 한 장 + 짧은 대화 다섯 · `odd` 짧은 대화 다섯(어색한 것).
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
  | "scene_check"
  | "order"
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
const SCENE_CHECK = fn(
  "scene_check",
  "대화를 듣고, 그림에서 대화의 내용과 일치하지 않는 것을 고르시오.",
  "scene_check",
  "두 사람이 사진이나 그림 하나를 두고 거기 보이는 것 다섯을 차례로 말한다. 넷은 그림과 같고 하나만 그림과 다르게 말한다(모양 · 무늬 · 개수 · 자리 · 하는 일 가운데 하나). 보기 다섯은 그림에서 짚는 것의 이름(«의자에 앉은 고양이»가 아니라 «고양이»)이고 대본에 나온 차례다",
);
/** 고르기 말고 — 같은 다섯 장으로 묻는 것을 바꾼다. */
const PICK_PICTURE = fn(
  "pick_picture",
  "대화를 듣고, {S} {X} 가장 적절한 것을 고르시오.",
  "picture",
  "다섯 장 가운데 하나를 찾는다. 사는 것이 아니다 — {X} 는 «만든 연으로» · «잃어버린 가방으로» · «빌려 간 의자로» 처럼. 대화에서 후보를 하나씩 지운다",
);
const SCENES = [SCENE, SCENE, SCENE, SCENE_CHECK, SCENE_CHECK, SCENE_CHECK];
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
const JOB = fn(
  "job",
  `대화를 듣고, {S}의 직업으로 ${best}`,
  "ko",
  "직업 이름을 말하지 않는다. 하는 일로만 드러난다. 보기는 직업 이름 다섯이고 오답은 같은 곳에서 일하거나 비슷한 물건을 쓰는 사람",
);
const MEANING = fn(
  "meaning",
  `대화를 듣고, {S}가 말한 “{X}”의 의미로 ${best}`,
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
const CHANGE = fn(
  "change",
  `대화를 듣고, {S} 받을 거스름돈으로 ${best}`,
  "value",
  "물건 값을 셈하고 낸 돈에서 뺀다. 보기는 «$6» 꼴. 오답은 낼 돈 · 할인 전 거스름돈",
);
/** 값 · 시각 말고도 갈리게 — 같은 유형의 스무 문항은 묻는 것이 서로 달라야 한다. 기출의 «고르시오» 꼴을 빌렸다. */
const COUNT = fn(
  "count",
  "대화를 듣고, {X} 수를 고르시오.",
  "value",
  "사람이나 물건의 수. {X} 는 «캠프에 참가할 사람의» · «더 주문할 의자의» 처럼. 더하고 빼는 일이 한두 번 있다. 보기는 «12명» 이나 «15개» 꼴(단위는 다섯이 같게)",
);
const DURATION = fn(
  "duration",
  "대화를 듣고, {X} 걸리는 시간을 고르시오.",
  "value",
  "걸리는 시간. {X} 는 «공원까지 가는 데» 처럼. 구간이나 단계의 시간을 더하거나 뺀다. 보기는 «40분» 꼴(한 시간을 넘어도 분으로)",
);
const DISTANCE = fn(
  "distance",
  "대화를 듣고, {X} 거리를 고르시오.",
  "value",
  "거리. {X} 는 «두 사람이 오늘 걸을» 처럼. 구간을 더하거나 왕복 · 돌아가는 길을 셈한다. 보기는 «6km» 꼴",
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

const SEQUENCE = fn(
  "sequence",
  `대화를 듣고, {S} 할 일의 순서로 ${best}`,
  "order",
  "할 일 셋이 대화에 나온 차례와 실제로 할 차례가 다르다(before · after · first · until 이나 사정 때문에 앞뒤가 바뀐다). 보기 다섯은 같은 세 일을 차례만 바꾼 «표 사기 → 간식 고르기 → 자리 찾기» 꼴이고, 정답의 차례와 대화에 나온 차례(오답)를 모두 넣는다. 세 일 사이의 앞뒤가 대본으로 모두 정해져야 한다(둘이 앞뒤 없이 남으면 안 된다). 상식으로 차례가 정해지는 일(문 열기 → 들어가기)은 쓰지 않는다. 이미 끝낸 일은 셋에 넣지 않는다",
);
/** 영어 형용사로 묻는 감정 — 중3 의 꼴. 고등도 이 꼴을 빌린다. */
const EMOTION_EN = EMOTION("«relieved» 같은 영어 형용사");
const EMOTION_KO = EMOTION("«걱정스러움» 같은 한국어 명사 꼴");
export const emotionInEnglish = (grade: GradeKo) =>
  grade !== "중1" && grade !== "중2";
const PHONE_PLAIN = PHONE(`대화를 듣고, {S} 전화를 건 목적으로 ${best}`);
const VISIT = fn(
  "visit",
  `대화를 듣고, {S} {X} 목적으로 ${best}`,
  "ko",
  "{X} 는 «외출을 하는» · «친구를 만나러 가는» 처럼. 보기는 모두 «~하려고». 짐작한 목적은 아니라고 나온다",
);

/** 그 학년 시험에 나오지 않는 유형. 꼴은 가장 가까운 학년에서 빌렸다. */
export const NEW_TYPES: Record<GradeKo, ListeningQuestionType[]> = {
  중1: ["purpose", "opinion", "relationship", "sequence"],
  중2: ["opinion", "sequence"],
  중3: ["opinion", "inference", "relationship", "location", "sequence"],
  고1: ["inference", "location", "emotion", "sequence"],
  고2: ["location", "emotion", "sequence"],
  고3: ["inference", "location", "emotion", "sequence"],
};

type ByType = Partial<Record<ListeningQuestionType, BankFunction[]>>;
/** 학년 · 유형마다의 기능 — 칸에 차례로 돌려 쓴다. 같은 것을 두 번 적으면 그만큼 자주 나온다. */
export const BANK_FUNCTIONS: Record<GradeKo, ByType> = {
  중1: {
    // 그림 한 장(상황)이 2/3 — 다섯 장짜리는 그림 수가 크게 늘어 둘만. 날씨 그림은 한 벌을 같이 쓴다.
    visual: [
      ...[...SCENES, WEATHER, REFER],
      ...[...SCENES, WEATHER, REFER],
      BUY_PICTURE(buy),
      PICK_PICTURE,
    ],
    inference: [
      INTENT(`대화를 듣고, {S} 한 마지막 말의 의도로 ${best}`),
      INTENT(`대화를 듣고, {S} 한 마지막 말의 의도로 ${best}`),
      JOB,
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
      PRICE(pay),
      CHANGE,
      DAY("대화를 듣고, 두 사람이 {X} 요일을 고르시오."),
      COUNT,
      DURATION,
      DISTANCE,
    ],
    emotion: [EMOTION_KO],
    gist: [
      fn(
        "gist_dialogue",
        `대화를 듣고, 무엇에 관한 내용인지 ${best}`,
        "ko",
        "두 사람이 한 가지를 두고 이야기한다. 보기는 짧은 한국어 명사구",
      ),
    ],
    location: [LOCATION],
    // 여기부터 이 학년 시험에 없는 유형.
    purpose: [PHONE_PLAIN, VISIT],
    opinion: [OPINION(`대화를 듣고, {S}의 의견으로 ${best}`)],
    relationship: [RELATION(`로 ${best}`)],
    sequence: [SEQUENCE],
    reply: [REPLY(lastWordLower)],
  },
  중2: {
    visual: [
      ...[...SCENES, WEATHER, WEATHER],
      ...[...SCENES, WEATHER, WEATHER],
      BUY_PICTURE(buy),
      PICK_PICTURE,
    ],
    emotion: [EMOTION_KO],
    location: [LOCATION],
    gist: [
      GIST_TALK(
        `다음을 듣고, {S} 하는 말의 내용으로 ${best}`,
        "«교실 청소 방법 안내» 같은 짧은 명사구",
      ),
    ],
    number: [
      CHANGE,
      TIME("대화를 듣고, 두 사람이 만날 시각을 고르시오."),
      PRICE(pay),
      DAY("대화를 듣고, 두 사람이 {X} 요일을 고르시오."),
      COUNT,
      DURATION,
      DISTANCE,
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
    opinion: [OPINION(`대화를 듣고, {S}의 의견으로 ${best}`)],
    sequence: [SEQUENCE],
    reply: [REPLY(lastWordLower)],
  },
  중3: {
    // 표는 그림이 없다(글로 싣는다).
    visual: [
      ...[TABLE, TABLE, TABLE, TABLE, ...SCENES],
      ...[TABLE, TABLE, TABLE, TABLE, ...SCENES],
      BUY_PICTURE(buyHigh),
      PICK_PICTURE,
    ],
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
      CHANGE,
      COUNT,
      DURATION,
      DISTANCE,
    ],
    emotion: [EMOTION_EN],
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
    opinion: [OPINION(`대화를 듣고, {S}의 의견으로 ${best}`)],
    inference: [
      INTENT(`대화를 듣고, {S}의 마지막 말의 의도로 ${best}`),
      MEANING,
    ],
    relationship: [RELATION(`로 ${best}`)],
    location: [LOCATION],
    sequence: [SEQUENCE],
    reply: [REPLY(lastWord), REPLY(lastWord), REPLY(lastWord), SITUATION, ODD],
  },
  고1: {
    // 표는 그림이 없다(글로 싣는다).
    visual: [
      ...[TABLE, TABLE, TABLE, TABLE, ...SCENES],
      ...[TABLE, TABLE, TABLE, TABLE, ...SCENES],
      BUY_PICTURE(buyHigh),
      PICK_PICTURE,
    ],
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
      DAY("대화를 듣고, 두 사람이 {X} 날짜를 고르시오."),
      CHANGE,
      COUNT,
      DURATION,
      DISTANCE,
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
    inference: [
      MEANING,
      INTENT(`대화를 듣고, {S}의 마지막 말의 의도로 ${best}`),
      JOB,
    ],
    location: [LOCATION],
    emotion: [EMOTION_EN],
    sequence: [SEQUENCE],
    reply: [REPLY(lastWord), REPLY(lastWord), REPLY(lastWord), SITUATION],
  },
  고2: {
    visual: [TABLE, TABLE, SCENE, SCENE_CHECK],
    gist: [GIST_TALK(talkGist, "한국어 명사구")],
    purpose: [purposeTalk],
    opinion: [
      OPINION(`대화를 듣고, {S}의 의견으로 ${best}`),
      OPINION(`대화를 듣고, {S}의 주장으로 ${best}`),
    ],
    relationship: [RELATION("를 가장 잘 나타낸 것을 고르시오.")],
    inference: [
      MEANING,
      INTENT(`대화를 듣고, {S}의 마지막 말의 의도로 ${best}`),
      JOB,
    ],
    number: [
      PRICE(pay),
      PRICE(pay),
      TIME("대화를 듣고, 두 사람이 만나기로 한 시각을 고르시오."),
      DAY("대화를 듣고, 두 사람이 {X} 날짜를 고르시오."),
      COUNT,
      DURATION,
      DISTANCE,
    ],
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
    location: [LOCATION],
    emotion: [EMOTION_EN],
    sequence: [SEQUENCE],
    reply: [REPLY(lastWord, 0.45), REPLY(lastWord), REPLY(lastWord), SITUATION],
  },
  고3: {
    visual: [TABLE, TABLE, SCENE, SCENE_CHECK],
    gist: [GIST_TALK(talkGist, "한국어 명사구")],
    purpose: [purposeTalk],
    opinion: [
      OPINION(`대화를 듣고, {S}의 의견으로 ${best}`),
      OPINION(`대화를 듣고, {S}의 주장으로 ${best}`),
    ],
    relationship: [RELATION("를 가장 잘 나타낸 것을 고르시오.")],
    number: [
      PRICE(pay),
      PRICE(pay),
      TIME("대화를 듣고, 두 사람이 만나기로 한 시각을 고르시오."),
      DAY("대화를 듣고, 두 사람이 {X} 날짜를 고르시오."),
      COUNT,
      DURATION,
      DISTANCE,
    ],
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
    inference: [
      MEANING,
      INTENT(`대화를 듣고, {S}의 마지막 말의 의도로 ${best}`),
      JOB,
    ],
    location: [LOCATION],
    emotion: [EMOTION_EN],
    sequence: [SEQUENCE],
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
  S: "sequence",
};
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
  /** 처음 배정표의 칸 — 그때 쓴 문항을 물려받는다. */
  from?: string;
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

/** 처음 배정표로 이미 쓴 360칸(학년마다 1묶음 60) — 칸 · 유형 · 기능 · 소재 · 정답 · 사람. 데이터로 얼려 둔다. */
const WRITTEN = written as [
  id: string,
  type: ListeningQuestionType,
  fn: string,
  theme: BankTheme,
  answer: number,
  subject: "M" | "W",
][];
export const BANK_TYPES = Object.values(T);
/** 유형 하나 · 난이도 하나에 드는 문항 수. */
export const PER_TYPE_LEVEL = 25;
/** 세 묶음(60문항)마다 유형이 고르게 찬다 — 유형마다 다섯(2 · 2 · 1). 중간에 멈춰도 유형이 고르게 남는다. */
export const GROUP = 3;
export const GROUPS = 5;
const BUNDLES = GROUP * GROUPS;
/** 묶음 안의 유형 차례 — 그림 · 요지가 앞, 응답은 뒤(고2 · 고3 은 앞뒤). 둘째 문항은 한 바퀴 돈 뒤에. */
const ORDER = [..."VGPOENDHLSI"].map((c) => T[c]);
/** 한 난이도의 300문항을 열다섯 묶음에 — 묶음마다 유형 하나에 하나나 둘, 합은 20. */
function bundleQuota(turn: number): Map<ListeningQuestionType, number[]> {
  const quota = new Map(
    BANK_TYPES.map((type) => [type, new Array<number>(BUNDLES).fill(1)]),
  );
  for (let group = 0; group < GROUPS; group++) {
    let at = turn + group;
    for (const type of BANK_TYPES)
      for (let extra = PER_TYPE_LEVEL / GROUPS - GROUP; extra > 0; extra--)
        quota.get(type)![group * GROUP + (at++ % GROUP)]++;
  }
  return quota;
}

/**
 * 한 학년의 900칸 — 유형 열둘 × 난이도 셋 × 25. 처음 배정표로 이미 쓴 60문항(`bankWritten.json`)은 정답 자리까지 그대로 앞 칸에 물려받고(`from`),
 * 나머지는 기능 · 소재가 가장 덜 쓰인 것으로 짓는다.
 */
export function gradeSlots(grade: GradeKo): BankSlot[] {
  const random = seeded(
    [...grade].reduce((n, c) => n * 131 + c.charCodeAt(0), 1440),
  );
  const first = WRITTEN.filter(([id]) => id.startsWith(grade));
  const fnCount = new Map<string, number>();
  const themeCount = new Map<BankTheme, number>(THEMES.map((t) => [t, 0]));
  const themeByType = new Map<string, number>();
  const add = <K>(map: Map<K, number>, key: K) =>
    map.set(key, (map.get(key) ?? 0) + 1);
  /** 칸이 되기 전 — `answer` 0 은 아직 안 정한 자리. */
  type Seed = Pick<BankSlot, "type" | "fn" | "theme" | "subject" | "answer"> & {
    from?: string;
  };
  const note = (seed: Seed, level: VariantLevel) => {
    add(fnCount, `${seed.type}/${seed.fn}`);
    add(fnCount, `${seed.type}/${seed.fn}/${level}`);
    add(themeCount, seed.theme);
    add(themeByType, `${seed.type}/${seed.theme}`);
  };
  const themeCost = (type: string, theme: BankTheme) =>
    themeCount.get(theme)! + 2 * (themeByType.get(`${type}/${theme}`) ?? 0);
  /** 기능의 몫 — 배정한 무게에 견주어 얼마나 썼나(학년 · 그 난이도). */
  const fnCost = (type: ListeningQuestionType, key: string, level: string) => {
    const list = BANK_FUNCTIONS[grade][type]!;
    const weight = list.filter((f) => f.key === key).length;
    return (
      ((fnCount.get(`${type}/${key}`) ?? 0) +
        (fnCount.get(`${type}/${key}/${level}`) ?? 0) +
        1) /
      weight
    );
  };

  // 1) 이미 쓴 것을 먼저 모두 센 뒤, 모자란 칸을 짓는다.
  const seeds = new Map<string, Seed[]>();
  for (const level of LEVEL_ORDER)
    for (const type of BANK_TYPES) {
      const written = first
        .filter(([id, own]) => own === type && id.split("-")[2] === level)
        .map(([id, , key, theme, answer, subject]) => ({
          type,
          fn: key,
          theme,
          subject,
          answer,
          from: id,
        }));
      if (written.length > PER_TYPE_LEVEL)
        throw new Error(
          `이미 쓴 문항이 새 칸을 넘습니다: ${grade} ${type} ${level} ${written.length}`,
        );
      written.forEach((seed) => note(seed, level));
      seeds.set(`${level}/${type}`, written);
    }

  for (const type of BANK_TYPES)
    for (let nth = 0; nth < PER_TYPE_LEVEL; nth++)
      for (const level of LEVEL_ORDER) {
        const list = seeds.get(`${level}/${type}`)!;
        if (nth < list.length) continue;
        const functions = [
          ...new Set(BANK_FUNCTIONS[grade][type]!.map((f) => f.key)),
        ];
        const key = functions.sort(
          (a, b) => fnCost(type, a, level) - fnCost(type, b, level),
        )[0];
        const theme =
          key === "weather"
            ? "nature"
            : shuffled(THEMES, random).sort(
                (a, b) => themeCost(type, a) - themeCost(type, b),
              )[0];
        const seed: Seed = {
          type,
          fn: key,
          theme,
          subject: random() < 0.5 ? "M" : "W",
          answer: 0,
        };
        note(seed, level);
        list.push(seed);
      }

  // 2) 묶음에 나누고 차례 · 정답 자리를 매긴다.
  const slots: BankSlot[] = [];
  const quotas = LEVEL_ORDER.map((_, turn) => bundleQuota(turn));
  for (let bundle = 1; bundle <= BUNDLES; bundle++)
    LEVEL_ORDER.forEach((level, turn) => {
      const rounds: Seed[][] = [[], []];
      const replies: Seed[] = [];
      for (const type of [...ORDER, T.R]) {
        const row = quotas[turn].get(type)!;
        const start = row.slice(0, bundle - 1).reduce((n, v) => n + v, 0);
        seeds
          .get(`${level}/${type}`)!
          .slice(start, start + row[bundle - 1])
          .forEach((seed, i) =>
            (type === T.R ? replies : rounds[i]).push(seed),
          );
      }
      const early = grade === "고2" || grade === "고3" ? 1 : 0;
      const set = [
        ...replies.slice(0, early),
        ...rounds.flat(),
        ...replies.slice(early),
      ];
      const answers = placeAnswers(
        set.map((seed) => seed.answer),
        random,
      );
      set.forEach((seed, position) => {
        const number = position + 1;
        slots.push({
          id: `${grade}-${bundle}-${level}-${String(number).padStart(2, "0")}`,
          grade,
          bundle,
          level,
          number,
          ...seed,
          answer: answers[position],
        });
      });
    });
  return slots;
}

/** 정답 자리 — 이미 정해진 것(0 이 아닌 것)은 두고 나머지를 채워 ①~⑤ 넷씩. 같은 번호가 셋 잇달지 않게. */
export function placeAnswers(fixed: number[], random: () => number): number[] {
  const rest = [1, 2, 3, 4, 5].flatMap((n) =>
    new Array<number>(
      Math.max(0, fixed.length / 5 - fixed.filter((a) => a === n).length),
    ).fill(n),
  );
  if (rest.length !== fixed.filter((a) => !a).length)
    throw new Error(`정답 자리를 고르게 둘 수 없습니다: ${fixed.join(",")}`);
  // 이미 쓴 문항의 자리는 못 옮기므로 셋 잇달음이 남을 수 있다 — 가장 적은 것을 쓴다.
  const runs = (order: number[]) =>
    order.filter((a, i) => i > 1 && a === order[i - 1] && a === order[i - 2])
      .length;
  let best: number[] | null = null;
  for (let attempt = 0; attempt < 500; attempt++) {
    const pool = shuffled(rest, random);
    const order = fixed.map((a) => a || pool.pop()!);
    if (!best || runs(order) < runs(best)) best = order;
    if (!runs(best)) break;
  }
  return best!;
}

/** 칸마다의 상황 — 구독 CLI 가 채운다. */
export interface BankScenario {
  id: string;
  /** 장소와 상황 한 줄(한국어). */
  situation: string;
  /** 인물 관계(한 사람이면 말하는 사람). */
  relation: string;
  /** 정답이 갈리는 점 — 답에 이르는 길. */
  pivot: string;
  /** 정답 한마디(«도자기 공방» · «속상함» · «9:30 a.m.») — 같은 정답이 몰리는지 센다. */
  key: string;
  /** 그림 문항이 쓰는 자산(`bankAssets.ts`). */
  asset?: string;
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
