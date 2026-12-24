/**
 * 지문 엔진 — 문항 유형(2026-12-24 원장님 «이후에 지문 엔진이 될 수도 있잖아»). 설계는
 * `docs/planning/english-reading-bank-metadata-20261224.md`.
 *
 * 영역 · 능력 · 세부 유형 · 요구 사고 · 단원은 기출분석과 같은 열쇠다. 값의 목록을 베껴 적지 않고 그쪽 상수에서 읽는다 —
 * 시험지 분석에서 나온 약한 자리를 같은 열쇠로 문항에서 찾는다.
 */
import type {
  EnglishAbilityKey,
  EnglishQuestionTypeKey,
} from "@/lib/exam-analysis/english/constants";
import { ENGLISH_TOPICS } from "@/lib/exam-analysis/english/prompt-config";
import type {
  CHOICE_FORM_LABELS,
  OPTION_LANGUAGE_LABELS,
  SUBTYPE_LABELS,
  THINKING_LABELS,
} from "@/lib/exam-analysis/english/question-evidence";

export const MIDDLE_GRADES = ["중1", "중2", "중3"] as const;
export const HIGH_GRADES = ["고1", "고2", "고3"] as const;
export const PASSAGE_GRADES = [...MIDDLE_GRADES, ...HIGH_GRADES] as const;
export type PassageGrade = (typeof PASSAGE_GRADES)[number];
export type MiddleGrade = (typeof MIDDLE_GRADES)[number];
export type HighGrade = (typeof HIGH_GRADES)[number];
export const isMiddle = (grade: PassageGrade): grade is MiddleGrade =>
  (MIDDLE_GRADES as readonly string[]).includes(grade);
/** 같은 학교급에서 그 학년까지 — 그 학년이 앞. 고1 의 배정에 중학교 단원이 섞이지 않게 학교급을 넘지 않는다. */
const downFrom = (grade: PassageGrade): PassageGrade[] => {
  const school: readonly PassageGrade[] = isMiddle(grade)
    ? MIDDLE_GRADES
    : HIGH_GRADES;
  return school.slice(0, school.indexOf(grade) + 1).reverse();
};
export const PASSAGE_LEVELS = ["low", "mid", "high"] as const;
export type PassageLevel = (typeof PASSAGE_LEVELS)[number];
export const LEVEL_KO: Record<PassageLevel, string> = {
  low: "하",
  mid: "중",
  high: "상",
};
/** 기출분석의 난이도 1 ~ 5 — 하 · 중 · 상에 드는 값 */
export const LEVEL_STEPS: Record<PassageLevel, readonly number[]> = {
  low: [1, 2],
  mid: [3],
  high: [4, 5],
};

/**
 * 답하는 꼴. `ko` · `en` 보기 다섯을 글로 · `pair` 요약문의 (A)(B) 짝 · `mark` 글 속 표지 다섯이 보기다 ·
 * `order` 차례 다섯(기계가 만든다) · `open` 서술형.
 */
export type AnswerShape = "ko" | "en" | "pair" | "mark" | "order" | "open";

interface TypeSpec {
  ko: string;
  shape: AnswerShape;
  area: EnglishQuestionTypeKey;
  ability: EnglishAbilityKey;
  subtype: keyof typeof SUBTYPE_LABELS;
  thinking: keyof typeof THINKING_LABELS;
  /** 단원 — 기출분석 단원표의 [영역, 앞에서부터 찾을 항목]. `grammar` 는 그 글이 익힐 문법, null 은 단원표에 없는 영역 */
  topic: readonly [string, readonly string[]] | "grammar" | null;
  /** 발문. `{X}` 는 쓰는 이가 채우고 `{L}` 에는 글 속 이름 (A) 가 들어간다. `inUnit` 은 여러 문항이 글 하나를 같이 볼 때 */
  stem: string;
  inUnit?: string;
  /** 쓰는 이에게 주는 한 줄 */
  note: string;
}

const MAIN = ["독해", ["주제·요지"]] as const;
const DETAIL = ["독해", ["세부 정보 파악"]] as const;
const IMPLIED = ["독해", ["함축적 의미"]] as const;
const FEELING = [
  "독해",
  ["필자 의도·심정", "함축적 의미", "세부 정보 파악"],
] as const;
/** 단원표에 «글의 구조»가 없는 중학교에서는 «논리적 관계»(중2)나 «주제·요지»(중1) */
const FLOW = ["글의 구조", "논리적 관계", "주제·요지"] as const;
const WORDS = [
  "어휘",
  ["문맥상 적절한 어휘", "교육과정 기본 어휘 (공통영어)", "교육과정 기본 어휘"],
] as const;
const BEST = "가장 적절한 것은?";

export const PASSAGE_TYPES = {
  purpose: {
    ko: "목적",
    shape: "ko",
    area: "reading",
    ability: "main_idea",
    subtype: "purpose_mood",
    thinking: "understand",
    topic: MAIN,
    stem: `다음 글의 목적으로 ${BEST}`,
    note: "편지 · 이메일 · 알림. 용건은 배정한 것을 그대로 따르고 한 문장으로 또렷이 드러난다. 보기는 모두 «~하려고». 오답 둘이나 셋은 같은 일을 두고 알림 · 부탁 · 사과 · 문의 · 추천처럼 하는 말만 바꾸고, 하나나 둘은 같은 행사 · 장소에서 다른 사람이 편지를 쓸 만한 다른 용건이다. 다섯을 모두 같은 말로 시작하지 않고 길이도 맞추지 않는다(«일정을 문의하려고»처럼 짧은 것도 섞는다). 오답 넷 가운데 하나나 둘은 부탁 · 제안 · 권유다(정답이 부탁이면 다른 것을 부탁한다) — «문의 · 사과 · 감사»로만 채우면 부탁하는 보기가 정답으로 보인다. 정답만 사연이 있거나 자세하면 안 된다. 정답은 한 가지 일만 짧게 말한다 — «A 대신 B» · «A 하고 B»로 글의 단서를 다 담지 않는다. 글 속 세부를 오답 넷에 하나씩 나눠 담으면 그것을 다 설명하는 정답이 드러나므로, 오답 둘은 정답과 똑같은 대상을 두고 하는 말만 다르게 한다. 부탁의 까닭은 받는 이가 겪었거나 바로 알아들을 사정으로 대고 일반론을 펴지 않는다",
  },
  mood: {
    ko: "심경",
    shape: "en",
    area: "reading",
    ability: "inference",
    subtype: "purpose_mood",
    thinking: "infer",
    topic: FEELING,
    stem: `다음 글에 드러난 {X}의 심경 변화로 ${BEST}`,
    note: "한 사람이 겪은 짧은 이야기. 첫 두 문장 안에 인물이 놓인 처지와 처음 마음이 드러나고, 앞과 뒤의 마음이 뚜렷이 바뀐다. 긴 배경 문장 사이에 한 동작이나 혼잣말만 담은 짧은 문장을 섞는다. 앞에 나온 물건을 끝에서 되살리는 재치는 부리지 않는다. 마음을 나타내는 낱말을 글에 직접 쓰지 않고 몸짓 · 행동 · 장면으로 드러낸다. 보기는 «worried → relieved» 꼴 다섯. 바뀌는 계기는 대사나 눈앞의 일로 뚜렷하다. 오답 가운데 둘이나 셋은 앞이나 뒤 한쪽 마음이 이 글에서 그럴듯하다 — 정답의 낱말을 다시 쓰지 말고 가까운 다른 마음으로. 나머지는 다른 상황에 어울리는 짝이다. 정답이 나쁜 마음에서 좋은 마음으로 가면 오답 둘 이상도 같은 방향으로 간다. 짝 전체로는 모두 분명히 틀려야 한다. 정답의 앞말과 뒷말이 둘 다 다른 보기에 또 나오면 겹치는 짝만 찾아도 답이 보인다. {X} 는 인물 이름이나 «I»",
  },
  gist: {
    ko: "요지",
    shape: "ko",
    area: "reading",
    ability: "main_idea",
    subtype: "main_idea",
    thinking: "understand",
    topic: MAIN,
    stem: `다음 글의 요지로 ${BEST}`,
    inUnit: `윗글의 요지로 ${BEST}`,
    note: "글쓴이의 생각이 분명한 글. 보기는 한국어 문장 다섯(«~해야 한다» · «~한다»). 오답 하나는 글이 실제로 말하는 세부나 중간 결론(좁은 것), 하나나 둘은 같은 소재를 다룬 다른 글이라면 온전한 정답이 될 만한 것(목적 · 원인 · 관심 대상이 다르다), 글이 드러내 놓고 반박한 생각은 하나까지다. 글이 둘을 견주거나 두 글을 묶었으면 오답 둘이나 셋도 둘을 함께 말한다 — 둘이 맡은 일을 맞바꾼 것, 글에 없는 잣대로 갈린다는 것, 둘을 합치면 낫다는 것. 정답만 둘을 아우르면 글이 필요 없다. 다섯의 길이를 일부러 맞추지 않는다",
  },
  topic: {
    ko: "주제",
    shape: "en",
    area: "reading",
    ability: "main_idea",
    subtype: "main_idea",
    thinking: "understand",
    topic: MAIN,
    stem: `다음 글의 주제로 ${BEST}`,
    inUnit: `윗글의 주제로 ${BEST}`,
    note: "보기는 소문자로 시작하는 영어 명사구 다섯(6 ~ 9낱말). importance · effects · ways · difficulties 같은 명사를 머리로 세우고 how · why 로 시작하는 것은 둘까지. 오답 하나나 둘은 정답과 같은 첫말로 시작한다(정답이 benefits of 로 시작하면 benefits of 로 시작하는 오답이 있다) — effects · difficulties · dangers 가 오답에만 있으면 첫말만 보고 지운다. 오답 하나는 글이 실제로 말하는 세부나 중간 결론(좁은 것), 하나나 둘은 같은 소재를 다룬 다른 글이라면 온전한 정답이 될 만한 것(목적 · 원인 · 관심 대상이 다르다), 글이 드러내 놓고 반박한 생각은 하나까지다. 🔴 정답만 뜻밖의 관계를 담으면 글을 안 읽고도 고른다 — 오답 둘 이상도 «무엇이 무엇을 어떻게 한다»는 관계를 정답만큼 구체적으로 담고, 정답은 글의 역설을 멋 부려 옮기지 말고 담담한 말로 쓴다. 글이 둘을 견주면 오답도 둘을 함께 다룬다(정답만 둘을 아우르면 글이 필요 없다). 글이 한 물건의 두 가지 일이나 두 가지 까닭을 말할 때도 같다 — 오답 둘도 두 가지를 이어 말하되 하나가 글과 다르다. 다섯의 길이를 일부러 맞추지 않는다",
  },
  title: {
    ko: "제목",
    shape: "en",
    area: "reading",
    ability: "main_idea",
    subtype: "main_idea",
    thinking: "infer",
    topic: MAIN,
    stem: `다음 글의 제목으로 ${BEST}`,
    inUnit: `윗글의 제목으로 ${BEST}`,
    note: "보기는 영어 제목 다섯(4 ~ 11낱말, 첫 글자는 대문자). 물음 꼴 · 쌍점 꼴을 섞되 정답만 다른 꼴이면 안 된다. 오답 하나는 글이 실제로 말하는 세부나 중간 결론(좁은 것), 하나나 둘은 같은 소재를 다룬 다른 글이라면 온전한 정답이 될 만한 것(목적 · 원인 · 관심 대상이 다르다), 글이 드러내 놓고 반박한 생각은 하나까지다. 글이 둘을 견주거나 두 글을 묶었으면 오답 둘이나 셋도 둘을 함께 말한다 — 둘이 맡은 일을 맞바꾼 것, 글에 없는 잣대로 갈린다는 것, 둘을 합치면 낫다는 것. 정답만 둘을 아우르면 글이 필요 없다. 다섯의 길이를 일부러 맞추지 않는다",
  },
  implication: {
    ko: "함축 의미",
    shape: "en",
    area: "reading",
    ability: "inference",
    subtype: "inference",
    thinking: "infer",
    topic: IMPLIED,
    stem: `밑줄 친 {X}가 다음 글에서 의미하는 바로 ${BEST}`,
    inUnit: `윗글의 밑줄 친 {X}가 의미하는 바로 ${BEST}`,
    note: "빗대어 말한 구절 하나에 표시 u(두 칸이 글자까지 같다 — `[[1.u|구절|구절]]`). 구절은 글에서 새로 만든 비유이고, 글자 그대로 읽으면 뜻이 안 통하며, 글을 다 읽어야 뜻이 정해진다. 보기는 영어 구 다섯. {X} 는 밑줄 친 구절을 글자 그대로",
  },
  detail: {
    ko: "내용 일치",
    shape: "ko",
    area: "reading",
    ability: "detail",
    subtype: "detail",
    thinking: "understand",
    topic: ["독해", ["실용문", "세부 정보 파악"]],
    stem: "다음 {X}의 내용과 일치하지 않는 것은?",
    inUnit: "윗글에 관한 내용으로 적절하지 않은 것은?",
    note: "보기는 한국어 문장 다섯이고 글에 나온 차례다. 넷은 글과 일치하고 하나만 어긋난다(어긋난 곳은 하나). 어긋난 문장은 상식이나 이야기의 흐름으로는 틀렸다고 할 수 없는 작은 사실(차례 · 수 · 시각 · 누가 · 무엇에 쓰려고)을 바꾼 것이다 — 글의 결론이나 결말을 뒤집으면 읽지 않고도 고른다. 맞는 넷 가운데 하나나 둘은 읽지 않으면 틀려 보이는 것이다. 사람 이름은 글의 영어 그대로 적는다(«Olive는»). 안내문이면 {X} 는 «Riverside Bike Repair Day 안내문» 꼴",
  },
  unanswerable: {
    ko: "답할 수 없는 질문",
    shape: "en",
    area: "reading",
    ability: "detail",
    subtype: "detail",
    thinking: "understand",
    topic: DETAIL,
    stem: "다음 글을 읽고 답할 수 없는 질문은?",
    inUnit: "윗글을 읽고 답할 수 없는 질문은?",
    note: "보기는 영어 물음 다섯(5 ~ 10낱말)이고 글에 나온 차례다. correct 는 글에 답이 없는 물음 하나, distractors 넷은 답이 글에 또렷이 있는 물음이고 kind 는 fits — why 에는 글의 어느 말이 답인지 적는다. 답이 없는 물음도 글에 나온 사람 · 물건 · 일을 두고 묻고, 읽지 않으면 답이 있는 것처럼 보인다. 나머지 넷과 같은 갈래를 묻는다 — 그것만 «누가 처음 했나» · 나이 · 걸린 시간을 물으면 읽지 않고도 고른다. 수를 묻는다면 답이 있는 물음에도 수를 묻는 것을 둔다. 색 · 이름을 묻는 물음은 정답으로 쓰지 않는다 — 글에 없는 것을 찾기 쉬워 거기로만 쏠린다. 짐작하면 답할 수 있는 물음은 정답으로 쓰지 않는다. 의문사를 섞는다(Who · What · Where · Why · How). evidence 는 답이 있는 물음의 근거 문장 가운데 가장 헷갈리는 것",
  },
  chart: {
    ko: "도표",
    shape: "mark",
    area: "reading",
    ability: "detail",
    subtype: "chart",
    thinking: "understand",
    topic: DETAIL,
    stem: "다음 도표의 내용과 일치하지 않는 것은?",
    note: "첫 문장은 도표가 무엇인지 소개하고, 이어지는 다섯 문장이 저마다 표시 1 ~ 5(문장째)다. 하나만 도표와 어긋난다 — 어긋난 표시의 앞 칸에는 틀린 문장, 뒤 칸에는 바로잡은 문장. 나머지 넷은 두 칸이 같다. 크기 견주기 · 배수 · 차이 · 순위를 섞는다. 도표 안의 이름은 한 줄에 들게 짧게 쓰고 시각은 AM · PM 으로 적는다(글에는 a.m. · p.m.)",
  },
  grammar: {
    ko: "어법",
    shape: "mark",
    area: "grammar",
    ability: "form",
    subtype: "grammar_error",
    thinking: "apply",
    topic: "grammar",
    stem: "다음 글의 밑줄 친 부분 중, 어법상 틀린 것은?",
    inUnit: "윗글의 밑줄 친 부분 중, 어법상 틀린 것은?",
    note: "표시 1 ~ 5 는 한두 낱말. 하나만 틀린 꼴(앞 칸 틀린 꼴, 뒤 칸 바른 꼴), 넷은 두 칸이 같다. 다섯이 묻는 문법은 서로 다르고, 틀린 것은 문장 구조를 봐야 안다. 다른 쪽으로 읽으면 맞을 수 있는 것은 쓰지 않는다",
  },
  vocabulary: {
    ko: "어휘",
    shape: "mark",
    area: "vocabulary",
    ability: "form",
    subtype: "contextual_word",
    thinking: "infer",
    topic: WORDS,
    stem: "다음 글의 밑줄 친 부분 중, 문맥상 낱말의 쓰임이 적절하지 않은 것은?",
    inUnit: "윗글의 밑줄 친 부분 중, 문맥상 낱말의 쓰임이 적절하지 않은 것은?",
    note: "표시 1 ~ 5 는 낱말 하나. 하나만 글의 흐름과 반대되는 낱말(앞 칸 틀린 낱말, 뒤 칸 바른 낱말), 넷은 두 칸이 같다. 다섯 모두 앞뒤를 읽어야 맞는지 알 수 있는 낱말이다",
  },
  definition: {
    ko: "영영풀이",
    shape: "en",
    area: "vocabulary",
    ability: "form",
    subtype: "english_definition",
    thinking: "understand",
    topic: WORDS,
    stem: `다음 글의 밑줄 친 {X}의 영영풀이로 ${BEST}`,
    inUnit: `윗글의 밑줄 친 {X}의 영영풀이로 ${BEST}`,
    note: "글의 낱말 하나에 표시 u(두 칸이 글자까지 같다 — `[[1.u|낱말|낱말]]`). 익힐 낱말 가운데 뜻이 또렷한 명사 · 동사 · 형용사로 고른다. 보기는 영영사전 꼴의 쉬운 영어 풀이 다섯(5 ~ 12낱말, 소문자로 시작)이고 모두 같은 품사의 풀이다. 풀이에 그 낱말이나 같은 뿌리의 말을 쓰지 않는다. 오답 넷은 다른 낱말의 온전한 풀이이고, 하나나 둘은 그 낱말의 다른 뜻이거나 뜻이 가까운 낱말이다(글에서는 맞지 않는다). {X} 는 밑줄 친 낱말을 글자 그대로",
  },
  blank: {
    ko: "빈칸 추론",
    shape: "en",
    area: "reading",
    ability: "inference",
    subtype: "blank",
    thinking: "infer",
    topic: [
      "독해",
      ["빈칸 추론", "빈칸 추론 (단어·구)", "논리적 관계", "세부 정보 파악"],
    ],
    stem: `다음 빈칸에 들어갈 말로 ${BEST}`,
    inUnit: `윗글의{L} 빈칸에 들어갈 말로 ${BEST}`,
    note: "글의 핵심을 담은 자리에 표시 b(앞 칸은 비우고 뒤 칸에 정답 구절). 정답은 글의 다른 두 곳을 묶어야 나온다. 같은 말이 글의 다른 자리에 그대로 있으면 안 된다. 정답 보기는 뒤 칸의 구절 그대로라 correct 는 null. 오답 넷도 그 자리에 문법으로는 다 들어가고, 글을 읽지 않은 사람에게는 상식으로도 그럴듯하다. 누구나 아는 사실(딱지는 상처를 덮는다 · 우표는 낸 요금을 뜻한다)을 비우지 않고, 이 글에 나온 일을 읽어야 정해지는 말을 비운다",
  },
  irrelevant: {
    ko: "무관한 문장",
    shape: "mark",
    area: "reading",
    ability: "inference",
    subtype: "irrelevant",
    thinking: "infer",
    topic: ["독해", FLOW],
    stem: "다음 글에서 전체 흐름과 관계 없는 문장은?",
    note: "첫 한두 문장이 화제를 세우고, 이어지는 다섯 문장이 저마다 표시 1 ~ 5(문장째)다. 하나는 글의 낱말을 쓰지만 논지에서 벗어난 문장(앞 칸에 그 문장, 뒤 칸은 비움). 그 문장을 빼면 앞뒤가 매끄럽게 이어진다. 나머지 넷은 두 칸이 같다",
  },
  order: {
    ko: "글의 순서",
    shape: "order",
    area: "reading",
    ability: "inference",
    subtype: "sequence",
    thinking: "infer",
    topic: ["독해", ["글의 순서", ...FLOW]],
    stem: `주어진 글 다음에 이어질 글의 순서로 ${BEST}`,
    inUnit: `주어진 글 (A)에 이어질 내용을 순서에 맞게 배열한 것으로 ${BEST}`,
    note: "글을 바른 차례로 쓰고, 나눌 자리 세 곳에 [[q.cut]] 을 넣는다(네 토막 — 첫 토막이 주어진 글). (A)(B)(C) 이름은 기계가 붙인다. 토막마다 앞을 받는 말(대명사 · 이음말 · 다시 부르는 이름)이 있어 차례가 하나로만 정해진다",
  },
  insertion: {
    ko: "문장 삽입",
    shape: "mark",
    area: "reading",
    ability: "inference",
    subtype: "insertion",
    thinking: "infer",
    topic: ["독해", ["문장 삽입", ...FLOW]],
    stem: "글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?",
    inUnit: "윗글의 흐름으로 보아, 주어진 문장이 들어가기에 가장 적절한 곳은?",
    note: "문장과 문장 사이 다섯 곳에 표시 1 ~ 5. 정답 자리의 표시만 뒤 칸에 빼낸 문장을 적고(앞 칸은 비움), 나머지 넷은 두 칸을 모두 비운다. 빼낸 자리에는 틈(가리킬 것이 없는 대명사 · 뒤집힌 흐름)이 남는다",
  },
  summary: {
    ko: "요약문",
    shape: "pair",
    area: "reading",
    ability: "main_idea",
    subtype: "summary",
    thinking: "infer",
    topic: ["독해", ["요약문", "주제·요지"]],
    stem: `다음 글의 내용을 한 문장으로 요약하고자 한다. 빈칸 (A), (B)에 들어갈 말로 ${BEST}`,
    note: "summary 에 글 전체를 줄인 영어 한 문장을 적고 두 자리를 ___(A)___ · ___(B)___ 로 비운다. 보기는 «낱말 …… 낱말» 짝 다섯. 요약문은 글의 문장을 옮기지 않고 바꿔 말한다. 짝의 한쪽만 맞는 오답을 둘 이상 둔다. 🔴 어느 짝을 넣어도 말이 되는 문장으로 쓴다 — although · but · solved 같은 말이 빈칸의 뜻을 미리 정하거나, 한 보기만 문법 · 짝말에 맞으면 글을 읽지 않고도 고른다",
  },
  reference: {
    ko: "지칭 추론",
    shape: "mark",
    area: "reading",
    ability: "detail",
    subtype: "reference",
    thinking: "understand",
    topic: DETAIL,
    stem: "밑줄 친 부분 중, 가리키는 대상이 나머지 넷과 다른 것은?",
    note: "대명사나 가리키는 말 다섯에 표시 1 ~ 5(두 칸이 같다). refers 에 저마다 가리키는 것을 한국어로 적는다. 넷은 같은 대상(글자까지 같게), 하나만 다른 대상이다. 이야기면 성별이 같은 두 사람이 나와야 헷갈린다",
  },
  dialogue_blank: {
    ko: "대화·상황 표현",
    shape: "en",
    area: "communication",
    ability: "production",
    subtype: "dialogue",
    thinking: "apply",
    topic: null,
    stem: `다음 대화의 빈칸에 들어갈 말로 ${BEST}`,
    note: "두 사람의 대화. 한 줄이 한 사람의 말이고 «Name: …» 꼴로 줄을 바꾼다. 한 말 전체나 한 문장에 표시 b(앞 칸은 비움, 뒤 칸에 정답 문장). 뒤에 오는 말까지 읽어야 답이 정해진다. correct 는 null",
  },
  dialogue_odd: {
    ko: "대화·상황 표현",
    shape: "mark",
    area: "communication",
    ability: "production",
    subtype: "dialogue",
    thinking: "apply",
    topic: null,
    stem: "다음 대화의 밑줄 친 부분 중, 흐름상 어색한 것은?",
    note: "두 사람의 대화. 한 줄이 한 사람의 말이고 «Name: …» 꼴로 줄을 바꾼다. 문장 다섯에 표시 1 ~ 5. 하나만 앞뒤와 어긋나는 말(앞 칸 어색한 말, 뒤 칸 자연스러운 말)이고 넷은 두 칸이 같다",
  },
  write_condition: {
    ko: "조건 영작",
    shape: "open",
    area: "writing",
    ability: "production",
    subtype: "conditional_writing",
    thinking: "produce",
    topic: "grammar",
    stem: "윗글의{L} 밑줄 친 우리말을 <조건>에 맞게 영작하시오.",
    note: "글의 한 문장이나 절에 표시 k(앞 칸에 자연스러운 우리말, 뒤 칸에 영어). answers 는 뒤 칸 그대로 하나. 우리말에 «그것» · «이 점»처럼 무엇을 가리키는지 흐린 말을 쓰지 않는다. 조건은 셋이고 저마다 한 줄로 짧게: 쓸 낱말(답의 내용어를 거의 다 준다, 조동사와 부정어는 빠짐없이 준다, 필요하면 어형을 바꾼다) · 전체 낱말 수 · 익힐 문법. 조건을 지키면 답이 사실상 하나로 정해져야 한다",
  },
  word_form: {
    ko: "어형 바꾸기",
    shape: "open",
    area: "writing",
    ability: "form",
    subtype: "word_form",
    thinking: "apply",
    topic: "grammar",
    stem: "윗글의{L} 괄호 안에 주어진 낱말을 어법에 맞는 꼴로 고쳐 쓰시오.",
    note: "동사 · 형용사 셋에 표시 w1 · w2 · w3(앞 칸 «(build)» 꼴의 기본형, 뒤 칸 바른 꼴). 바른 꼴은 한두 낱말이고 하나로만 정해진다. answers 는 뒤 칸 차례대로 셋",
  },
  summary_writing: {
    ko: "요약문 완성",
    shape: "open",
    area: "writing",
    ability: "production",
    subtype: "summary_writing",
    thinking: "produce",
    topic: MAIN,
    stem: "두 글의 내용을 요약한 문장이다. 빈칸 (A), (B)에 들어갈 말을 <조건>에 맞게 쓰시오.",
    note: "summary 에 두 글을 견주어 줄인 영어 한두 문장을 적고 ___(A)___ · ___(B)___ 로 비운다. 답은 저마다 글에 나온 낱말 하나이거나 그 어형을 바꾼 것. 조건에 «글에서 찾아 한 낱말로» 와 첫 글자를 준다. answers 는 (A) (B) 차례로 둘",
  },
  word_order: {
    ko: "단어 배열",
    shape: "open",
    area: "writing",
    ability: "production",
    subtype: "sentence_order",
    thinking: "produce",
    topic: "grammar",
    stem: "윗글의{L} 빈칸에 들어갈 말을 <보기>의 낱말을 모두 한 번씩만 써서 바르게 배열하시오.",
    note: "7 ~ 12낱말의 구절에 표시 o(앞 칸은 비움, 뒤 칸에 바른 배열). 낱말을 섞는 것은 기계가 한다. 익힐 문법이 든 구절이고 다른 차례로는 말이 안 되어야 한다. answers 는 뒤 칸 그대로 하나",
  },
} as const satisfies Record<string, TypeSpec>;

export type PassageType = keyof typeof PASSAGE_TYPES;
export const typeSpec = (type: PassageType): TypeSpec => PASSAGE_TYPES[type];
export const isOpen = (type: PassageType) => typeSpec(type).shape === "open";
/**
 * 글을 가리고 보기만으로 찍히는지 볼 유형 — 보기가 글로 된 것. 영영풀이는 낱말의 뜻을 알면 글 없이도 풀리는 것이 맞다. 요약문은 빈칸이 든
 * 문장이 곧 글의 줄거리라 평가원 것도 찍힌다(약한 풀이자가 최근 다섯 문항에서 20/20, 우리 것은 21문항에서 38% — 2026-12-25).
 */
export const guessable = (type: PassageType) =>
  type !== "definition" && ["ko", "en"].includes(typeSpec(type).shape);

/** 고르는 꼴 · 선지 언어 — 기출분석과 같은 열쇠 */
export const choiceFormOf = (
  type: PassageType,
): keyof typeof CHOICE_FORM_LABELS | null => (isOpen(type) ? null : "single");
export const optionLanguageOf = (
  type: PassageType,
): keyof typeof OPTION_LANGUAGE_LABELS | null => {
  const { shape } = typeSpec(type);
  return shape === "ko"
    ? "korean"
    : shape === "en" || shape === "pair"
      ? "english"
      : null;
};

/** 그 학년까지 배운 단원에서 찾는다 — 그 학년 표에 있으면 그것, 없으면 아래 학년. */
export function topicOf(
  grade: PassageGrade,
  type: PassageType,
  grammarTopic: string,
): string | null {
  const { topic } = typeSpec(type);
  if (topic === null) return null;
  const [area, wanted] =
    topic === "grammar" ? (["문법", [grammarTopic]] as const) : topic;
  for (const name of wanted)
    for (const at of downFrom(grade))
      if (ENGLISH_TOPICS[at][area]?.includes(name))
        return `${at} 영어 > ${area} > ${name}`;
  throw new Error(`단원표에 없습니다: ${grade} ${area} ${wanted.join(" · ")}`);
}

/** 익힐 문법 — 그 학년까지의 문법 단원. 그 학년 것을 앞에 둔다. */
export const grammarTopics = (grade: PassageGrade): string[] =>
  downFrom(grade).flatMap((at) => ENGLISH_TOPICS[at]["문법"]);
