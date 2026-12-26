/**
 * 지문 엔진의 글 — 글감 짜기 · 쓰기 · 고쳐 쓰기 · 답을 안 보고 풀기 · 답을 보고 검수하기.
 * 🔴 기출 · 교재의 글은 넣지 않는다. 바꾸면 판을 올리고 까닭을 한 줄로 남긴다.
 *
 * p1 (2026-12-24) — 처음.
 * p2 (2026-12-24) — 네 편을 지어 보고: 고칠 때는 바뀐 칸만 낸다 · 푸는 이에게 표시의 이름과 번호를 잇는다 ·
 *   검수에 지면의 이름을 준다(장문은 토막이 섞여 번호가 바뀐다) · 서술형에는 «글 없이 짐작»을 묻지 않는다.
 * p3 (2026-12-24) — 첫 묶음을 다 읽고: 사람 이름을 배정한다(Mina 12편 · Nora 7편으로 쏠렸다) · 곳 이름의 Maple 을 피한다.
 *   설명문의 첫머리를 배정한다 · 읽기 학년의 바닥을 둔다(고1 가운데값 6.1 — 실제 고1 시험지는 9.0) · 글을 가려도 풀리던 목적 · 심경의
 *   오답을 고친다 · 해설을 줄인다.
 * p4 (2026-12-24) — 평가원 문항과 이름표 없이 섞어 채점시켜 보고: 뼈대 · 말씨 · 끝을 배정하고(`MANNERS`), 설명문의 사람 이름은
 *   일곱에 하나로 줄이고, 본문이 바로 반박하는 오답을 하나로 묶는다. 읽기 학년은 바닥과 함께 겨냥을 알린다.
 * p5 (2026-12-24) — 한 번 더 견주고: 넓은 데서 좁혀 가는 첫머리 · 사례의 결말로 맺지 않는 끝 · 심경의 처음 마음을 일찍 밝히기 ·
 *   «같은 소재의 다른 글이라면 정답이 될» 오답 · 보기 길이를 억지로 맞추지 않기.
 * p6 (2026-12-24) — 글을 가린 시험을 평가원과 한 시험지에 섞어 재고: 목적의 정답은 한 가지 일만 말하고 오답 둘은 같은 대상을 둔다.
 * p7 (2026-12-24) — 5묶음 38편을 다 읽고: 함축의 밑줄 두 칸 · 도표 글의 «imaginary» · 한국어 보기의 영어 이름 · 조건 영작의 조동사.
 * p8 (2026-12-24) — 3 ~ 5묶음의 목적 · 주제 보기를 평가원과 나란히 읽고: 편지의 용건을 배정하고(아홉 편이 모두 부탁이었다) 주제의
 *   오답도 정답만큼 구체적인 관계를 담는다.
 * p9 (2026-12-24) — 원장님이 물으신 것을 재 보고: 해설만 따로 보는 이를 둔다(검수를 지난 158문항 가운데 여덟의 해설에 글과 다른 말이
 *   있었다) · 도표의 종류를 배정한다(여섯이 모두 묶음 막대였다) · 쉬운 낱말 · 숙어는 익힐 말로 주지 않는다.
 * p10 (2026-12-25) — 중학교를 더한다(지시문의 «고등학생용» · 문장 길이 · 익힐 낱말 수를 학년에 맞춘다, 유형 둘: 답할 수 없는 질문 ·
 *   영영풀이). 고등학교의 지시문은 글자까지 그대로다.
 * p11 (2026-12-25) — 중1 한 묶음을 짓고: 기계가 돌려보낸 열한 번 가운데 여덟이 «쉬워 보이는 낱말(yard · empty)의 뜻이 glossary 에
 *   없다»였다. 중학교 지시문에만 한 줄.
 * p12 · p13 (2026-12-25) — 글 없이 짐작된다고 되돌아온 문항을 읽고: 어긋난 문장은 상식으로 틀렸다고 할 수 없는 작은 사실을 바꾸고, 답할 수
 *   없는 질문은 나머지 넷과 같은 갈래를 묻고, 요약문은 어느 짝을 넣어도 말이 되게 쓴다.
 * p14 (2026-12-25) — 평가원 36문항을 같은 검사에 넣으니 «짐작» 지적이 0건인데 우리 중학교 요지는 11문항 가운데 7이었다. 모두 두 글을
 *   묶은 칸이고 둘을 함께 말하는 보기가 정답뿐이었다. 요지 · 제목에도 «오답도 둘을 함께 말한다»를 넣고, 빈칸에는 누구나 아는 사실을
 *   비우지 말라고 이른다.
 * p15 (2026-12-25) — 중학교 심경의 정답이 «→ relieved»로 쏠려(36문항 가운데 13) 마음이 바뀌는 방향을 배정한다(`MOODS`).
 * p16 (2026-12-25) — 유형마다 정답을 모아서 세어 보고: 답할 수 없는 질문에서 색 · 이름을 묻는 보기 일곱 가운데 여섯이 정답이었다.
 * p17 (2026-12-25) — 한 물건의 두 가지 일을 말한 글에서 주제의 정답만 둘을 다 담아 글 없이 여덟 번에 여덟 번 맞았다(중1-5-25).
 *   견주는 말(two · different)이 정답에 몰린 주제는 기계가 돌려보낸다(`loneContrast`).
 * p18 (2026-12-25) — 주제 45문항 가운데 36이 정답과 첫말이 같은 오답이 없었다(benefits 는 정답에, effects · difficulties 는 오답에 몰렸다).
 *   오답 하나나 둘을 정답과 같은 첫말로 시작하게 하고 기계가 돌려보낸다(`loneHead`).
 * p19 (2026-12-25) — 중학교 요지 17문항 가운데 8이 정답이 가장 긴 보기였고 가장 짧은 적은 없었다(고1 은 12 가운데 1). 중학교 지시문에만 한 줄.
 * p20 (2026-12-25) — 고3 첫 원고 일곱을 평가원 설명문 24편과 같은 자로 재고: 길이가 192 대 158낱말, 기본 어휘 밖의 낱말이 1% 대 7%
 *   였다. 길이의 폭을 고치고, 목표 낱말을 쓰는 쪽의 버릇(1.15배)만큼 낮춰 알리고, 고2 · 고3 설명문에 낱말의 높이를 둔다.
 * p21 (2026-12-25) — 고2 학력평가 한 회를 재어 고2 의 기준을 올리고, 기본 어휘 밖의 말을 glossary 에 싣는 것을 미리 알린다.
 * p22 (2026-12-25) — 고2 · 고3 설명문에 기본 어휘 밖의 말을 후보로 직접 건넨다(비율만 높여 알려서는 그대로였다).
 * p23 (2026-12-25) — 고등 제목 30문항 가운데 12가 정답이 가장 짧은 보기였다(가장 긴 것은 2). 고등 지시문에만 한 줄.
 * p24 (2026-12-25) — 둘째 바퀴(7묶음부터): 아직 어느 글에도 안 나온 낱말 · 숙어를 글감을 짤 때와 쓸 때 알려 준다.
 * p25 (2026-12-25) — 도표 글은 익힐 낱말 둘이면 된다. 넷을 채우느라 첫 문장에 꾸미는 말이 붙었다(고2 묶음 7 의 도표 셋 가운데 둘).
 * p26 (2026-12-25) — 도표 글은 익힐 낱말이 없어도 된다. 둘로 낮춰도 중3 묶음 8 에서 되풀이됐다.
 * p27 (2026-12-25) — 검수자에게 해석은 바로잡은 문장으로 싣는다고 알린다. 모르고 돌려보내 해석에 괄호 메모가 붙었다(중2-8-31).
 * p28 (2026-12-25) — 고등 요지 23문항(묶음 7 ~ 9) 가운데 11이 정답이 가장 긴 보기였다. p19 의 줄을 고등에는 절반에만 붙인다.
 * p29 (2026-12-26) — 조건 영작의 낱말은 섞어 주고 인정 답이 많으면 조건을 좁힌다. 고등 함축 의미는 다섯 묶음에 걸쳐 정답 길이를 고루 배정한다.
 * p30 (2026-12-26) — 중학교 삽입 상은 양쪽의 뜻을 확인한다. 외국 돈 계산과 낱말 풀이 틀을 피하고 고2는 추상 명사를 겹치지 않는다.
 * 해 보고 버린 것 — 주제의 오답을 «정답과 같은 넓이의 형제»로만 쓰기. 글을 가린 시험이 그대로고(13문항 98% → 100%), 대충 읽은 학생을
 *   끄는 힘은 좁은 세부를 섞은 앞 판이 나았다(32 대 20). 주제가 잘 맞혀지는 까닭은 오답이 아니라 정답이 또렷한 주장인 데 있다.
 */
import { laterPoints } from "../item-engine/middlePoints";
import { HARD_GRAMMAR, type HardGrammar } from "./beyondGrammar";
import {
  CONDITION_KINDS,
  DISTRACTOR_KINDS,
  LIMIT_WRITING,
  markName,
  orderLabels,
  plainSheet,
  showUnit,
  type UnitDraft,
} from "./item";
import { HARD_GRAMMAR_MAX } from "./middle";
import { seeded, shuffled } from "./random";
import { freshIn } from "./rounds";
import {
  grammarExamples,
  highWordsFor,
  PASSAGE_FIELDS,
  READING_GRADES,
  WORD_HEIGHTS,
  type PassageTextType,
  type UnitSlot,
} from "./plan";
import {
  guessable,
  isMiddle,
  LEVEL_KO,
  LEVEL_STEPS,
  typeSpec,
  type PassageGrade,
  type PassageLevel,
} from "./types";
import { ENGLISH_ITEM_THEMES } from "@/contracts/englishItem.contract";

export const PASSAGE_PROMPT_VERSION = "p30";

const GRADE_NOTE: Record<PassageGrade, string> = {
  중1: "중학교 1학년 — 한 문장 평균 6 ~ 9낱말. 현재 · 과거 · 진행 시제와 can · will 로 쓰고 and · but · so · when · because 로 잇는다. 생각을 논하기보다 눈에 보이는 일 · 물건 · 사람 · 동물을 말한다. 뜻을 짐작해야 하는 빗댐과 추상 명사를 쓰지 않는다",
  중2: "중학교 2학년 — 한 문장 평균 8 ~ 11낱말. to부정사 · 동명사 · if · although · 비교급으로 문장을 잇는다. 구체적인 일에서 시작해 쉬운 생각 하나로 간다. 추상 명사를 주어로 세우지 않는다",
  중3: "중학교 3학년 — 한 문장 평균 10 ~ 14낱말. 관계대명사 · 현재완료 · 수동태 · 간접의문문을 자연스럽게 섞는다. 생각 하나를 까닭과 예로 끌고 가되 정보를 빽빽이 담지 않는다",
  고1: "고등학교 1학년(공통영어) — 설명문은 한 문장 평균 16 ~ 21낱말. 짧은 문장과 스물다섯 낱말이 넘는 문장을 섞고, 관계사 · 분사구문 · 접속사로 생각을 이어 한 문장에 담는다. 쉬운 말로 토막토막 끊지 않는다. 이야기 · 편지 · 대화는 이보다 짧아도 된다",
  고2: "고등학교 2학년 — 설명문은 한 문장 평균 18 ~ 23낱말. 긴 주어와 끼어든 절이 나온다",
  고3: "고등학교 3학년(수능) — 설명문은 한 문장 평균 20 ~ 25낱말. 정보가 촘촘하고 앞뒤 관계를 스스로 이어야 한다",
};
const LEVEL_NOTE: Record<PassageLevel, string> = {
  low: "하 — 근거가 한 문장에 드러난다. 정답은 본문의 말을 조금만 바꾼다. 오답은 본문과 분명히 다르다",
  mid: "중 — 근거 두 곳을 묶는다. 정답은 바꿔 말하고, 오답 둘 이상이 본문 낱말을 쓴다",
  high: "상 — 글 전체의 흐름을 잡아야 풀린다. 정답은 본문 낱말을 거의 쓰지 않고 바꿔 말하며, 오답 셋 이상이 본문 낱말을 빌리고 반쯤 맞는다. 글을 추상적으로 만들거나 어려운 낱말을 넣어 어렵게 하지 않는다",
};
const TEXT_NOTE: Record<PassageTextType, string> = {
  expository:
    "설명하거나 주장하는 글. 첫 문장부터 흔한 말(«In today's world», «Have you ever …»)로 시작하지 않는다. 뻔한 교훈이 아니라 읽을 값이 있는 생각 하나를 근거와 예로 끌고 간다",
  letter: "편지 · 이메일. 받는 이와 보낸 이의 이름은 지어낸다",
  narrative: "이야기. 사람 이름은 지어내고, 장면 · 소리 · 몸짓이 보이게 쓴다",
  notice:
    "안내문. 제목 한 줄, 소개 한두 문장, 그 아래 항목(Date · Place · Fee · Notes 같은 것)을 줄로 나눈다. 줄 앞에 «• » 를 쓴다",
  chart:
    "도표를 읽어 주는 글. 도표는 지어낸 학교 · 동아리 · 마을의 조사이고, 실제 기관이나 나라의 통계처럼 보이게 하지 않는다. 다만 글에서 imaginary · fictional 같은 말로 밝히지는 않는다",
  dialogue:
    "두 사람의 대화. «Name: …» 한 줄이 한 사람의 말. 여덟 줄에서 열두 줄",
};

/** 글감 하나 — 칸마다 서로 다른 이야기를 먼저 정한다. */
export interface Scenario {
  id: string;
  /** 무엇에 관한 글인가 — 우리말 한 줄 */
  situation: string;
  /** 글이 하려는 말 하나 */
  point: string;
  /** 어떻게 끌고 가나 */
  arc: string;
}
const where = (slot: UnitSlot) =>
  slot.field
    ? `분야 «${PASSAGE_FIELDS[slot.field][0]}»`
    : `소재 «${ENGLISH_ITEM_THEMES[slot.theme]}»`;
const asks = (slot: UnitSlot) =>
  slot.questions
    .map(({ type, level }) => `${typeSpec(type).ko} ${LEVEL_KO[level]}`)
    .join(" + ");
const NO_FAKE =
  "실존 인물 · 실제 연구 · 대학 · 기관 · 상표의 이름을 쓰지 않고, 있지도 않은 실험과 수치를 지어내지 않습니다(«Researchers found that 73% …» 금지). 널리 알려져 틀릴 일이 없는 사실과 누구나 겪는 일, 이름만 붙인 가상의 사람으로 씁니다.";

const SCENARIO_SYSTEM = [
  "당신은 한국 고등학생용 영어 독해 문항 은행을 짜는 사람입니다. 글을 쓰기 전에 칸마다 서로 다른 글감을 정합니다.",
  "",
  "- situation: 무엇에 관한 글인지 한 줄(한국어 25 ~ 60자). 물건 · 일 · 현상까지 또렷하게. 사람 이름은 적지 않습니다(글의 이름은 따로 정합니다).",
  "- point: 글이 하려는 말 하나(한국어 한 문장). 누구나 아는 교훈 말고, 읽고 나서 «그렇게 볼 수도 있구나» 할 생각.",
  "- arc: 무엇으로 시작해 어디로 가고 무엇으로 맺는지(한국어 80자 안쪽). 칸에 적힌 첫머리 · 뼈대 · 끝을 따릅니다. 모든 글을 «뜻밖의 현상 → 통념 반박 → 한마디»로 짜지 않습니다.",
  "- 칸의 분야 · 글의 종류 · 유형에 맞춥니다. 무관한 문장은 옆길로 샐 거리가, 글의 순서는 앞뒤가 정해지는 일이, 함축 의미는 빗댈 만한 그림이, 심경은 마음이 바뀌는 사건이 있어야 합니다.",
  "- 글 두 편인 칸은 같은 거리를 두고 생각이 갈리는 두 글(A 와 B)이고 point 에 두 생각을 다 적습니다.",
  "- 🔴 칸끼리, 그리고 «이미 쓴 글감»과 화제도 하려는 말도 겹치지 않습니다.",
  "- 🔴 시험과 교재에 되풀이해 나온 이야기는 버립니다: 마시멜로 실험 · 매몰 비용 · 선택의 역설 · 확증 편향 · 플라시보 · 방관자 효과 · 10,000시간 · 고정 마인드셋 · 삶은 개구리 · 악어새와 악어 · 벌의 춤 · 도도새 · 전자책과 종이책 · 소셜 미디어 중독.",
  `- ${NO_FAKE}`,
  '- JSON 배열 하나만 냅니다: [{"id":"…","situation":"…","point":"…","arc":"…"}]',
].join("\n");
/** 고등학생용 글을 중학생용으로 — 바꿀 말이 없으면(윗글을 고쳤으면) 바로 알린다 */
const forMiddle = (
  text: string,
  pairs: readonly (readonly [string, string])[],
) =>
  pairs.reduce((now, [from, to]) => {
    if (!now.includes(from)) throw new Error(`지시문에 없는 말: ${from}`);
    return now.replace(from, () => to);
  }, text);
const MIDDLE_SCENARIO_SYSTEM = forMiddle(SCENARIO_SYSTEM, [
  ["한국 고등학생용", "한국 중학생용"],
  [
    "누구나 아는 교훈 말고, 읽고 나서 «그렇게 볼 수도 있구나» 할 생각.",
    "중학생이 읽고 «아, 그렇구나» 할 새로운 사실이나 쉬운 생각. 누구나 아는 교훈(«정직해야 한다»)은 피합니다.",
  ],
  [
    "칸에 적힌 첫머리",
    "사건이나 사실 두세 가지면 됩니다 — 짧은 글에 담길 만큼만. 칸에 적힌 첫머리",
  ],
]);
export const scenarioSystem = (grade: PassageGrade) =>
  isMiddle(grade) ? MIDDLE_SCENARIO_SYSTEM : SCENARIO_SYSTEM;
/** 아직 어느 글에도 안 나온 말 — 글감이 먼저 정해지면 낱말이 안 어울려 또 빠진다(첫 바퀴에서 고2 의 셋에 하나가 빠졌다) */
const alive = (slot: UnitSlot) => {
  const { words } = freshIn(slot);
  return words.length ? ` · 되도록 살릴 말: ${words.join(", ")}` : "";
};
const seenBefore = (grade: PassageGrade, { id, situation, point }: Scenario) =>
  isMiddle(id.slice(0, 2) as PassageGrade) === isMiddle(grade)
    ? `- ${situation} / ${point}`
    : `- ${situation}`;
export const scenarioPrompt = (slots: UnitSlot[], used: Scenario[]) =>
  [
    `학년: ${GRADE_NOTE[slots[0].grade]}`,
    ...(isMiddle(slots[0].grade)
      ? [
          "한국 학생이 경험할 만한 일에서 고르세요. 외국 돈 단위나 제도에 관한 사전 지식이 없어도 풀 수 있어야 합니다.",
        ]
      : []),
    "",
    `[칸 ${slots.length}개]`,
    ...slots.map(
      (slot) =>
        `- ${slot.id} · ${asks(slot)} · ${TEXT_NOTE[slot.textType].split(".")[0]} · ${where(slot)}${slot.textCount === 2 ? " · 글 두 편" : ""}${slot.manner?.length ? ` · ${slot.manner.join(" / ")}` : ""}${alive(slot)}`,
    ),
    ...(slots.some((slot) => alive(slot))
      ? [
          "",
          "«되도록 살릴 말» 가운데 둘에서 넷이 억지 없이 들어갈 일을 글감으로 고릅니다. 다 담으려고 하지 않고, 서로 먼 말을 한 글에 끌어 붙이지 않습니다. 글감 자체가 좋은 것이 먼저입니다.",
        ]
      : []),
    "",
    "[이미 쓴 글감]",
    ...(used.length
      ? used.map((one) => seenBefore(slots[0].grade, one))
      : ["(없음)"]),
  ].join("\n");

/* ───────────── 쓰기 ───────────── */

/** 쓰는 이에게 보이는 조건 — «우리말 뜻»은 문항 엔진만 쓴다 */
const WRITTEN_CONDITIONS = Object.fromEntries(
  Object.entries(CONDITION_KINDS).filter(([kind]) => kind !== "meaning"),
);
const kinds = (of: Record<string, string>) =>
  Object.entries(of)
    .map(([key, ko]) => `${key}(${ko})`)
    .join(" · ");
const WRITER_SYSTEM = [
  "당신은 한국 고등학생용 영어 독해 문항을 쓰는 출제자입니다. 정해 준 글감으로 영어 글을 새로 쓰고 거기 딸린 문항을 만듭니다.",
  "",
  "[글]",
  "- 기출 · 교재 · 기사의 글을 옮기거나 바꿔 쓰지 않습니다. 모두 처음부터 새로 씁니다.",
  `- ${NO_FAKE}`,
  "- 원어민이 잡지에 실을 만한 자연스러운 미국식 영어. 문장의 길이와 시작을 바꿔 가며 씁니다. 글마다 빗댐과 경구를 넣지 않고, 논지가 바뀔 때마다 짧은 선언문을 끼우지 않습니다. «not just A but B» · «In conclusion» · «Ultimately» 를 버릇처럼 쓰지 않습니다.",
  "- 익힐 낱말의 후보에서 어울리는 것 다섯에서 여덟 개, 숙어 하나에서 셋, 익힐 문법 한두 번을 글에 녹입니다. 억지로 끼운 티가 나면 그 낱말은 버립니다.",
  "- 어려운 낱말은 뜻을 가르는 자리에 쓰지 않습니다. 뜻은 glossary 에 적습니다.",
  "- notes(글 밑 낱말 뜻, 셋까지)는 모르면 문항을 못 푸는 낱말에만 답니다 — 보기나 근거 문장에 나오거나 글이 거듭 말하는, 그 학년이 배우지 않은 낱말입니다. 배웠거나 앞뒤에서 짐작되는 낱말, 문항이 묻는 낱말은 달지 않습니다. 어법 · 어형 · 순서 · 문장 삽입 · 단어 배열 · 조건 영작만 있는 글은 []. notes 에 단 낱말도 glossary 에 적습니다.",
  "",
  "[글 속 표시]",
  "- 문항마다 필요한 자리를 `[[문항번호.표|보이는 꼴|원문]]` 으로 글에 심습니다. 글을 나누는 자리는 `[[문항번호.cut]]`.",
  "- 표시를 모두 «원문» 칸으로 되돌리면 흠 없는 원문이 되어야 합니다. 앞뒤 빈칸 · 구두점까지 맞춥니다. 구두점은 되도록 표시 밖에 둡니다(문장째 표시면 안에).",
  "- 표시 안에 표시를 넣거나 겹치지 않습니다. 칸 안에 | 와 [ ] 를 쓰지 않습니다.",
  "- 보기: `She [[1.3|have|has]] a plan.` · `It was [[2.b||a quiet kind of courage]].` · `They left. [[1.2||]] It rained.`",
  "",
  "[문항]",
  "- 발문은 정해져 있습니다. fill 에는 {X} 자리에 들어갈 말만 적습니다. {X} 가 없으면 null.",
  "- 정답은 하나뿐이고 글을 읽어야만 고를 수 있습니다. 어느 오답도 «이것도 맞다»고 우길 수 없어야 합니다.",
  "- 글 보기는 correct 하나와 distractors 넷으로 냅니다. 정답 자리에 넣는 것은 기계가 합니다. 다섯은 결과 문법 꼴이 같고 길이는 자연스럽게 다릅니다. 정답만 길거나 자세하면 안 됩니다. 🔴 글을 가리고 보기만 읽어도 다섯이 똑같이 그럴듯해야 합니다. 정답만 «한 번 뒤집은 생각»이고 오답은 뻔한 말이면 읽지 않고 고릅니다 — 오답에도 뒤집은 생각을 둘 이상 섞습니다.",
  "- 표시가 보기인 유형(어법 · 어휘 · 무관한 문장 · 문장 삽입 · 도표 · 지칭 · 어색한 말)은 정답이 준 번호의 표시에 오게 하고, distractors 에는 나머지 넷의 까닭을 n 으로 적습니다(text 는 null). 맞는 자리는 kind 를 fits 로.",
  `- kind: ${kinds(DISTRACTOR_KINDS)}. why 는 왜 답이 아닌지 한국어 한 문장.`,
  "- 내용 일치처럼 틀린 것을 고르는 문항의 distractors 는 글과 일치하는 문장이고 kind 는 fits 입니다. 글에 나온 차례로 적고, 정답은 준 번호째에 끼울 내용으로 씁니다.",
  "- evidence: 답의 근거인 원문 문장이나 구절을 글자 그대로(1 ~ 3개). 표시를 되돌린 원문에서 옮깁니다.",
  "- explanation: 학생이 읽는 한국어 해설, 두 문장에서 네 문장(250자 안쪽). 답을 가르는 말만 짚고 글을 다시 줄거리로 옮기지 않습니다. «한다» 말투. 글의 어느 말에서 답이 나오는지 말합니다. 🔴 번호 · 기호(① · (a) · 3번 · (A))를 쓰지 않고 말을 그대로 옮겨 가리킵니다. 만드는 사정을 적지 않습니다.",
  "- level: 1 ~ 5 가운데 준 값. levelReason: 어휘 · 구문 · 추론 단계 · 선지 함정 가운데 무엇이 그 난이도를 만드는지 한 문장. skills: 확인하는 지식 · 기술 1 ~ 4개(예: 대명사의 앞말 찾기).",
  `- 서술형은 open 을 채우고 distractors 는 빈 배열, correct 는 null. conditions 의 kind: ${kinds(WRITTEN_CONDITIONS)}. accepted: 답마다 더 받아 줄 꼴의 목록(축약 · 생략할 수 있는 that · 바꿔도 같은 차례). criteria: 채점 기준과 몫(더해서 100).`,
  "- 글 보기 · 빈칸 · 지칭 · 요약문 · 서술형이 아닌 칸은 null 입니다. refers 는 지칭 추론에만, summary 는 요약문에만.",
  "",
  "[함께 내는 것]",
  "- translation: 원문을 문장마다 {en, ko}. en 을 차례로 이으면 원문과 글자까지 같아야 합니다(안내문은 줄마다, 대화는 «Name: …» 한 줄마다). ko 는 자연스러운 우리말.",
  "- glossary: 익힐 낱말 · 숙어와 어려운 낱말의 뜻(이 글에서의 뜻, 원형으로 적는다). structures: 핵심 구문 한두 개와 뜻. keywords: 글을 찾을 때 쓸 영어 낱말 서너 개.",
  "- claims: 글이 «사실»로 말하는 것(과학 · 역사 · 관습)을 한국어로 하나씩. 의견과 가상의 이야기는 적지 않습니다. 없으면 빈 배열.",
  '- chart: 도표 글에서만. 막대면 {"version":"elem-1","kind":"groupedBarChart","title":"…","categories":[…],"series":[{"name":"…","values":[…]}],"yLabel":"(%)","yMax":80,"yStep":20,"valueLabels":true}, 꺾은선이면 kind 를 multiLineChart 로, 가로 막대면 "orient":"horizontal" 을 더한다. categories 3 ~ 6개, series 1 ~ 3개. 눈금은 열 칸까지이고 yMax 는 yStep 의 배수.',
  "",
  "[답 형식] JSON 하나만(설명 · 울타리 없이). 칸은 모두 있어야 하고 없는 값은 null 이나 [] 입니다:",
  '{"id":"…","texts":[{"label":null,"marked":"…"}],"chart":null,"notes":[{"word":"…","ko":"…"}],"translation":[{"en":"…","ko":"…"}],"glossary":[{"word":"…","ko":"…"}],"structures":[{"en":"…","ko":"…"}],"keywords":["…"],"claims":["…"],"questions":[{"q":1,"fill":null,"correct":"…","distractors":[{"n":null,"text":"…","kind":"narrow","why":"…"}],"refers":null,"summary":null,"open":null,"evidence":["…"],"explanation":"…","level":3,"levelReason":"…","skills":["…"]}]}',
  '서술형의 open: {"conditions":[{"kind":"words","text":"9낱말로 쓸 것"}],"answers":["…"],"accepted":[["…"]],"criteria":[{"what":"…","share":50}]}',
].join("\n");

const MIDDLE_WRITER_SYSTEM = forMiddle(WRITER_SYSTEM, [
  ["한국 고등학생용", "한국 중학생용"],
  [
    "원어민이 잡지에 실을 만한 자연스러운 미국식 영어.",
    "중학교 교과서나 청소년 책에 실을 만한 쉽고 자연스러운 미국식 영어. 쉬운 낱말로 쓰되 아기 말처럼 토막 내지 않습니다.",
  ],
  [
    "후보에서 어울리는 것 다섯에서 여덟 개, 숙어 하나에서 셋,",
    "후보에서 어울리는 것 넷에서 일곱 개, 숙어 하나나 둘,",
  ],
]);
export const writerSystem = (grade: PassageGrade) =>
  isMiddle(grade) ? MIDDLE_WRITER_SYSTEM : WRITER_SYSTEM;

/** 중학교 글에만 붙는 줄 — 쓰지 않을 문법과 낱말의 울타리 */
const LONG_GIST =
  "요지의 오답 하나는 정답만큼 길거나 정답보다 조금 깁니다 — 가장 긴 보기가 늘 정답이면 읽지 않고 고릅니다";
function middleLimits({ grade, questions }: UnitSlot): string[] {
  if (!isMiddle(grade)) return [];
  const later = laterPoints(grade);
  const { per100, kinds } = HARD_GRAMMAR_MAX[grade];
  const barred = (Object.keys(HARD_GRAMMAR) as HardGrammar[]).filter(
    (kind) => !kinds.includes(kind),
  );
  return [
    ...(barred.length
      ? [
          `아직 안 배운 문법(쓰지 않습니다, 기계가 셉니다): ${barred.map((kind) => HARD_GRAMMAR[kind]).join(" · ")}`,
        ]
      : []),
    ...(kinds.length && per100 < 3
      ? [
          `어려운 문법(${kinds.map((kind) => HARD_GRAMMAR[kind]).join(" · ")})은 100낱말에 ${Math.floor(per100)}번까지`,
        ]
      : []),
    ...(later.length &&
    questions.some(({ type }) => type === "grammar" || type === "word_form")
      ? [
          `어법 · 어형으로 묻지 않습니다(${grade}이 아직 안 배워 기계가 돌려보냅니다): ${later.join(" · ")}`,
        ]
      : []),
    ...(questions.some(({ type }) => type === "gist") ? [LONG_GIST] : []),
    "낱말: 초등학교 낱말과 익힐 낱말로 거의 다 씁니다. 그보다 어려운 말은 글의 소재에 꼭 필요한 것 두셋만 씁니다",
    "외국 돈 단위(quarter 동전, 센트 계산 등)나 낯선 제도를 알아야 풀리는 상황은 피합니다. glossary의 숙어는 본문에서 연이어 찾을 수 있는 꼴로 싣습니다. from A to B처럼 빈자리에 기호를 넣지 않습니다.",
    "glossary 는 익힐 낱말 · 숙어와 이 학년이 모를 말로 열둘에서 열여섯 개입니다. 초등학교 낱말이 아니면 쉬워 보여도(yard · empty · shape · stick) 넣고, 초등학교 낱말(water · market · soft)은 넣지 않습니다",
  ];
}

/** 고등 함축 의미는 한 묶음에 난이도마다 하나. 학년마다 길이 차례를 섞고 한 묶음 안에서도 셋을 달리한다. */
function implicationLength({ grade, batch, questions }: UnitSlot): string[] {
  const question = questions.find(({ type }) => type === "implication");
  if (!question) return [];
  const lap = batch - 1;
  const lengths = shuffled([1, 2, 3, 4, 5], seeded(Number(grade[1])));
  const offset = { low: 0, mid: 1, high: 2 }[question.level];
  const rank = lengths[(lap + offset) % 5];
  return [
    `함축 의미의 정답은 짧은 쪽부터 ${rank}번째가 되게 보기 다섯의 낱말 수를 맞춥니다. 길이는 한두 낱말씩만 차이 나게 하고, 뜻이 분명하고 자연스러운 표현을 우선합니다.`,
  ];
}

/** 고등학교 글에 붙는 줄 — 뜻을 실을 말, 그리고 고2 · 고3 설명문은 낱말이 얼마나 어려워야 하는가 */
function heightLines(slot: UnitSlot): string[] {
  if (isMiddle(slot.grade)) return [];
  // 고3 첫 원고 열넷이 모두 이것으로 한 번씩 되돌아왔다 — 쓰는 이는 semester 가 목록 밖인 줄 모른다
  const gloss =
    "교육과정 기본 어휘 3,000 밖의 말은 glossary 에 빠짐없이 — semester · inbox · afterward · accuracy · backward 처럼 쉬워 보이는 말도 목록 밖입니다. 망설여지면 싣습니다";
  return [
    gloss,
    ...(slot.grade === "고2"
      ? [
          "한 문장에 추상 명사를 겹쳐 쌓지 않습니다. 사람이 무엇을 하는지 주어와 동사로 보여 주세요. 쉬운 순서 문항은 특히 재료와 동작이 보이는 예를 들고, 문장을 늘릴 때는 절로 잇습니다.",
        ]
      : []),
    ...implicationLength(slot),
    ...(slot.questions.some(({ type }) => type === "title")
      ? [
          "제목의 오답 하나나 둘은 정답보다 짧습니다 — 가장 짧은 보기가 늘 정답이면 읽지 않고 고릅니다",
        ]
      : []),
    // 모두에 붙이면 가장 긴 보기가 답인 적이 없어진다(중학교 24문항 가운데 0) — 절반에만
    ...((slot.batch + slot.number) % 2 &&
    slot.questions.some(({ type }) => type === "gist")
      ? [LONG_GIST]
      : []),
    ...heightLine(slot),
  ];
}
/**
 * 비율만 높여 알려서는(겨냥 6% → 8%) 가운데값이 4% 그대로였다 — 익힐 낱말 14개가 거의 다 기본 어휘라 그쪽으로 끌렸다(12-25).
 * 그래서 목록 밖의 말을 후보로 직접 건넨다.
 */
function heightLine(slot: UnitSlot): string[] {
  const { grade, textType, textCount, words } = slot;
  const height = WORD_HEIGHTS[grade];
  if (!height || textType !== "expository") return [];
  const [low, aim, high] = height.map((share) => Math.round(share * 100));
  // 이름과 기능어를 뺀 낱말은 글의 절반쯤이다(평가원 설명문 158낱말에 여든다섯)
  const count = Math.round(
    ((words[0] + words[1]) / 2) * textCount * 0.53 * height[1],
  );
  return [
    `낱말의 높이: 이름과 기능어를 뺀 낱말 가운데 ${aim}% 안팎(이 길이면 ${count}번쯤)은 교육과정 기본 어휘 3,000 밖의 말입니다 — 실제 시험 글이 그렇습니다. 물건 이름이 아니라 생각 · 과정 · 관계를 가르는 동사 · 형용사 · 추상 명사에서, 이 글감에 꼭 맞는 정확한 말로 고르고 앞뒤에서 짐작되게 둡니다. 쉬운 말을 갈아 끼운 티를 내지 않습니다. 기계가 재고 ${low}% 아래나 ${high}% 위면 돌려보냅니다`,
    `높이를 올리는 낱말의 후보: ${highWordsFor(slot).join(", ")} (모두 목록 밖의 말입니다. 이 글감에 꼭 맞는 것으로 다섯 개쯤 골라 씁니다 — 어형은 바꿔도 됩니다. 맞지 않는 말을 끌어다 쓰지 않습니다. 모자라면 후보에 없는 목록 밖의 정확한 말로 채웁니다)`,
  ];
}
/** 후보 가운데 아직 안 나온 말을 먼저 고르게 한다(둘째 바퀴) */
function freshLines(slot: UnitSlot): string[] {
  const { words, phrases } = freshIn(slot);
  return words.length + phrases.length
    ? [
        `이 가운데 아직 어느 글에도 안 나온 말: ${words.join(", ")}${phrases.length ? ` / 숙어 ${phrases.join(" · ")}` : ""} — 글감에 어울리면 이쪽을 먼저 고릅니다. 이 글에서 뜻이 또렷이 서는 자리에 쓰고, 어울리지 않으면 버립니다`,
      ]
    : [];
}
/** 쓰는 쪽은 목표보다 길게 쓴다 — 중1 부터 고3 까지 669편이 대개 목표의 1.1 ~ 1.2배였다(12-25). 그만큼 낮춰 알린다 */
const OVERSHOOT = 1.15;

export function writerPrompt(slot: UnitSlot, scenario: Scenario): string {
  const [min, max] = slot.words;
  return [
    `학년: ${GRADE_NOTE[slot.grade]}`,
    `글의 종류: ${TEXT_NOTE[slot.textType]}`,
    `글감: ${scenario.situation}`,
    `하려는 말: ${scenario.point}`,
    `전개: ${scenario.arc}`,
    ...(slot.manner?.length
      ? [
          "글을 끌고 가는 법(유형이 요구하는 것과 부딪히면 유형이 먼저다):",
          ...slot.manner.map((line) => `  - ${line}`),
        ]
      : []),
    ...(slot.textType === "expository"
      ? [
          `읽기 학년(Flesch-Kincaid): ${READING_GRADES[slot.grade][1]} 안팎. ${isMiddle(slot.grade) ? `문장을 접속사로 이으면 오르고 짧게 끊으면 내립니다. 기계가 재고 ${READING_GRADES[slot.grade][0]} 아래나 ${READING_GRADES[slot.grade][2]} 위면 돌려보냅니다.` : `문장을 이어 길이를 늘리고, 두세 음절의 기본 낱말(result · decision · attention 같은 것)을 섞으면 오릅니다. 기계가 재고 ${READING_GRADES[slot.grade][0]} 아래면 돌려보냅니다.`}`,
        ]
      : []),
    ...middleLimits(slot),
    ...heightLines(slot),
    `길이: ${slot.textCount === 2 ? "두 글(label A · B) 저마다 " : ""}원문 ${min} ~ ${max}낱말(목표 ${Math.round((min + max) / 2 / OVERSHOOT)})`,
    `익힐 낱말의 후보: ${slot.targetWords.join(", ")}`,
    ...freshLines(slot),
    `익힐 숙어의 후보: ${slot.targetPhrases.join(" / ")}`,
    ...(slot.textType === "chart"
      ? [
          "도표 글은 수치를 읽는 담백한 글입니다. 익힐 낱말 · 숙어는 하나도 안 써도 됩니다(위의 «다섯에서 여덟»보다 이것이 먼저다). 도표의 소재 · 항목 · 견주는 말로 저절로 드는 것만 쓰고, 낱말을 넣으려고 첫 문장이나 수치 문장에 꾸미는 말(whose … · which … · to the shock of … · 괄호)을 덧붙이지 않습니다.",
        ]
      : []),
    `익힐 문법: ${slot.grammarTopic} — 보기: ${grammarExamples(slot.grammarTopic, slot.grade).join(" / ")}`,
    slot.named === false
      ? "사람 이름을 쓰지 않습니다. 사례가 필요하면 물건 · 현상 · «a shopper» 처럼 씁니다"
      : `사람이 나오면 이름은 이 가운데서만: ${slot.names.slice(0, 2).join(" · ")}(여) / ${slot.names.slice(2).join(" · ")}(남). 학교 · 동네 · 모임의 이름은 새로 짓고 Maple · Oak · Green · River 처럼 흔한 말은 쓰지 않습니다`,
    slot.grouping === "single"
      ? ""
      : `문항 ${slot.questions.length}개가 이 글 하나를 같이 봅니다. 표시가 서로 겹치지 않게 자리를 나누고, 한 문항이 다른 문항의 답을 알려 주지 않게 합니다.`,
    "",
    `id: ${slot.id}`,
    ...slot.questions.flatMap(({ q, type, level, answer }) => {
      const spec = typeSpec(type);
      const stem =
        slot.grouping === "single" ? spec.stem : (spec.inUnit ?? spec.stem);
      return [
        "",
        `■ 문항 ${q} — ${spec.ko} · ${LEVEL_NOTE[level]}`,
        `- 발문: ${stem.replace("{L}", "")}`,
        `- ${spec.note}`,
        ...(isMiddle(slot.grade) && type === "insertion" && level === "high"
          ? [
              "- 지시어 하나만 짝지어도 자리가 드러나면 상이 아닙니다. 순서말, 대명사, 같은 낱말의 반복 없이도 앞의 사실과 뒤의 결과를 잇는 한 단계가 필요하게 씁니다. 주변 문장에 정답만 가리키는 말도 두지 않습니다.",
              "- 다른 자리 한 곳 이상도 표현과 문법은 이어지되 앞의 사실이나 뒤 문장의 전제와 충돌해야 합니다. 다섯 곳에 직접 넣어 정답이 하나인지 확인하고, 가장 헷갈리는 자리의 앞뒤가 왜 어긋나는지 오답 해설에 밝힙니다.",
            ]
          : []),
        ...(spec.shape === "mark"
          ? type === "reference" &&
            slot.questions.some((o) => o.type === "order")
            ? ["- 다른 하나는 어느 표시여도 됩니다."]
            : [`- 정답: 표시 ${answer}`]
          : type === "detail"
            ? [`- 정답(어긋나는 문장)은 글에 나온 차례로 ${answer}번째 내용`]
            : type === "order"
              ? [
                  `- 정답 차례는 기계가 ${orderLabels(answer, slot.grouping !== "single").join("-")} 로 이름을 붙입니다. 쓰는 이는 바른 차례로만 씁니다. distractors 는 빈 배열.`,
                ]
              : []),
        `- level: ${LEVEL_STEPS[level].join(" 또는 ")}`,
        ...(type === "write_condition"
          ? [
              "- 쓸 낱말은 쉼표로 나누고 답의 차례와 다르게 섞습니다. 여러 낱말을 한 덩이로 줄 때도 덩이끼리 섞습니다.",
              `- ${LIMIT_WRITING} 모범 답까지 합쳐 12개 안에 들게 합니다.`,
            ]
          : []),
        ...(type === "grammar"
          ? [
              `- 틀린 표시는 익힐 문법(${slot.grammarTopic})이나 그와 이어진 것을 묻습니다.`,
            ]
          : []),
      ];
    }),
  ]
    .filter((text, i, all) => text || all[i - 1])
    .join("\n");
}

export const fixPrompt = (
  slot: UnitSlot,
  scenario: Scenario,
  previous: string,
  issues: string[],
) =>
  [
    writerPrompt(slot, scenario),
    "",
    "[앞서 낸 답]",
    previous,
    "",
    "[찾은 문제 — 모두 고칩니다]",
    ...issues.map((issue) => `- ${issue}`),
    "",
    '[고친 답] 바뀐 칸만 담은 JSON 하나를 냅니다: {"id":"…", 바뀐 칸…, "questions":[바뀐 문항만 통째로]}. 안 바뀐 칸과 문항은 적지 않습니다. 글(texts)을 고쳤으면 그 문장이 걸린 표시 · evidence · translation · glossary 도 같이 맞춰 냅니다(칸은 통째로).',
    "- 문제가 가리킨 곳만 고칩니다. 멀쩡한 문장을 새로 쓰지 않습니다.",
    "- 서술형에서 조건을 지킨 다른 답은 accepted 에 더합니다. 조건은 셋을 넘기지 않습니다. 조건 영작에서 답이 너무 많으면 기존 조건을 좁혀 모범 답과 인정 답을 다시 맞춥니다.",
    "- 검토자의 말이 틀렸다고 판단되면 그 오해가 다시 생기지 않게 글이나 보기를 또렷이 합니다.",
  ].join("\n");

/* ───────────── 답을 안 보고 풀기 ───────────── */

const sheets = (units: { slot: UnitSlot; draft: UnitDraft }[]) =>
  units.flatMap(({ slot, draft }) => [
    `■ ${slot.id}`,
    ...(draft.chart ? [`[도표] ${JSON.stringify(draft.chart)}`] : []),
    plainSheet(showUnit(slot, draft)),
    ...(draft.notes.length
      ? [`* ${draft.notes.map(({ word, ko }) => `${word}: ${ko}`).join("  ")}`]
      : []),
    "",
  ]);
export const solverPrompt = (units: { slot: UnitSlot; draft: UnitDraft }[]) =>
  [
    `당신은 영어 시험의 검토자입니다. 아래는 한국 ${units[0].slot.grade} 학생용 독해 문항이고 정답은 적혀 있지 않습니다. 파일이나 명령은 쓰지 말고 글만 읽고 답하세요.`,
    "문항마다(■ 이름은 unit, 문항 번호는 q):",
    "- answer: 고른 번호 1 ~ 5. 답이 없으면 0. 서술형은 0.",
    "- written: 서술형의 답. 빈칸이나 괄호가 여럿이면 글에 나온 차례로 하나씩. 객관식은 빈 배열.",
    "- reason: 근거 한 문장(한국어).",
    "- alsoRight: 다른 보기도 맞다고 이의를 낼 만하면 그 번호와 까닭, 없으면 빈 글. 어법 문항에서 틀린 곳이 둘이거나 없으면 여기에. 억지로 찾지 않습니다.",
    "- withoutText: 객관식만. 글을 가리고 발문과 보기만 본 학생 다섯 가운데 넷이 정답을 찍을 만하면 까닭, 아니면 빈 글. 서술형은 늘 빈 글.",
    "- awkward: 영어에 분명한 잘못(틀린 문법 · 원어민이 쓰지 않는 짝 · 앞뒤가 어긋나는 문장)이 있을 때만 그 말과 고친 말, 없으면 빈 글. 문항이 일부러 넣은 틀린 곳, 취향, 발문의 꼴에 대한 말은 적지 않습니다. 글에 대한 것은 첫 문항에만.",
    "",
    ...sheets(units),
  ].join("\n");
/** 글을 가리고 발문과 보기만 — 여기서도 정답을 고르면 보기가 답을 말하고 있는 것이다. */
export const blindPrompt = (units: { slot: UnitSlot; draft: UnitDraft }[]) =>
  [
    "아래는 영어 독해 문항의 발문과 보기입니다. 글은 일부러 가렸습니다. 보기만 보고 정답일 것 같은 번호를 하나씩 찍으세요(모르겠어도 하나를 고릅니다). 파일이나 명령은 쓰지 마세요.",
    "",
    ...units.flatMap(({ slot, draft }) =>
      showUnit(slot, draft).questions.flatMap(({ q, stem, box, choices }) =>
        guessable(typeOf(slot, q))
          ? [
              `■ ${slot.id} 문항 ${q}. ${stem}`,
              ...box,
              ...choices.map((choice, i) => `  ${i + 1}) ${choice}`),
              "",
            ]
          : [],
      ),
    ),
  ].join("\n");
const typeOf = (slot: UnitSlot, q: number) =>
  slot.questions.find((one) => one.q === q)!.type;

const text = { type: "string" };
const listOf = (properties: Record<string, object>) => ({
  type: "object",
  additionalProperties: false,
  required: ["items"],
  properties: {
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: Object.keys(properties),
        properties,
      },
    },
  },
});
export const SOLVER_SCHEMA = listOf({
  unit: text,
  q: { type: "integer" },
  answer: { type: "integer" },
  written: { type: "array", items: text },
  reason: text,
  alsoRight: text,
  withoutText: text,
  awkward: text,
});

export const BLIND_SCHEMA = listOf({
  unit: text,
  q: { type: "integer" },
  answer: { type: "integer" },
});

/* ───────────── 답을 보고 검수하기 ───────────── */

export const reviewPrompt = (units: { slot: UnitSlot; draft: UnitDraft }[]) =>
  [
    `당신은 영어 시험의 마지막 검수자입니다. 아래는 한국 ${units[0].slot.grade} 학생용 독해 문항과 정답 · 해설입니다. 학생에게 나가면 안 되는 것만 찾습니다. 파일이나 명령은 쓰지 말고 글만 읽고 답하세요.`,
    `기준 — ${GRADE_NOTE[units[0].slot.grade]}`,
    "보는 것:",
    ...(units.some(({ slot }) => isMiddle(slot.grade))
      ? [
          "- sense: 외국 돈 단위나 낯선 제도를 알아야 풀리거나, glossary에 본문에 없는 숙어 틀이 있다.",
          ...(units.some(({ slot }) =>
            slot.questions.some(
              ({ type, level }) => type === "insertion" && level === "high",
            ),
          )
            ? [
                "- level: 중학교 삽입 상은 각 자리에 넣어 본다. 지시어 하나나 낱말 반복만으로 답이 드러나거나, 표현상 가능하지만 내용으로 탈락하는 자리가 하나도 없으면 돌려보낸다. sense: 앞의 사실과 뒤의 전제를 함께 읽어도 두 자리가 맞으면 둘 다 적는다.",
              ]
            : []),
        ]
      : []),
    ...(units[0].slot.grade === "고2"
      ? ["- level: 한 문장에 추상 명사가 겹쳐 주체와 동작을 알아보기 어렵다."]
      : []),
    "- fact: 글이 사실로 말하는 것(claims 와 글 전체)이 틀렸거나 지어낸 연구 · 통계 · 실존 인물이 있다.",
    "- explanation: 해설이나 오답의 까닭이 글과 다르거나 틀린 문법 설명이다.",
    "- translation: 해석이나 낱말 뜻이 틀려 학생이 다르게 알게 된다. 의역은 잘못이 아니다. 문항이 일부러 틀리게 둔 곳(도표 · 어법 · 어휘)은 해석에 영어까지 바로잡은 문장으로 싣는 것이 맞다 — 글과 다르다고 적지 않고, 고쳤다는 표시를 달라고도 하지 않는다.",
    "- open: 서술형에서 조건을 다 지킨 다른 답이 있는데 인정 답에 없다. 그 답을 적는다.",
    "- english: 틀린 문법이나 원어민이 쓰지 않는 말.",
    "- level: 글이나 문항이 위 학년보다 뚜렷이 어렵거나 난이도(하 · 중 · 상)가 한 단계 넘게 어긋난다.",
    "- known: 유명한 시험 지문이나 널리 알려진 글을 옮긴 것으로 보인다.",
    "- sense: 글이 앞뒤가 안 맞거나 학생에게 알맞지 않다.",
    "찾은 것마다 unit · q(글에 대한 것이면 0) · kind · problem(무엇이 왜 틀렸나, 한국어) · fix(어떻게 고치나)를 적습니다. «더 좋게 할 수 있다»는 적지 않습니다. 없으면 빈 배열입니다.",
    "",
    ...units.flatMap(({ slot, draft }) => {
      const shown = showUnit(slot, draft);
      return [
        ...sheets([{ slot, draft }]),
        ...shown.questions.map(({ q, answer, answerText }) => {
          const { open, explanation, distractors } = draft.questions.find(
            (one) => one.q === q,
          )!;
          const { level } = slot.questions.find((one) => one.q === q)!;
          return [
            `[문항 ${q} · 난이도 ${LEVEL_KO[level]}] 정답: ${answer || ""} ${answerText}`,
            ...(open
              ? [`인정 답: ${JSON.stringify(open.accepted)}`]
              : distractors.map(
                  ({ n, text: choice, why }) =>
                    `- ${choice ?? `글 속 ${markName(slot, draft, q, n ?? 0)}`}: ${why}`,
                )),
            `해설: ${explanation}`,
          ].join("\n");
        }),
        `해석: ${draft.translation.map(({ en, ko }) => `${en} → ${ko}`).join("\n")}`,
        `낱말: ${draft.glossary.map(({ word, ko }) => `${word} ${ko}`).join(" · ")}`,
        `claims: ${draft.claims.join(" / ") || "없음"}`,
        "",
      ];
    }),
  ].join("\n");
/* ───────────── 해설만 보기 ───────────── */

/**
 * 정답 번호를 가리고 해설이 몇 번을 정답이라 말하는지 읽힌다 — 화면의 정답과는 코드가 견준다. 일부러 어긋나게 한 스물넷(남의 답을
 * 말하는 해설 · 뒤바뀐 까닭)을 모두 잡았다(2026-12-24).
 */
export const explainPrompt = (units: { slot: UnitSlot; draft: UnitDraft }[]) =>
  [
    "영어 독해 문항의 해설이 제대로 쓰였는지 봅니다. 정답 번호는 가렸습니다. 문항마다 하나씩 답하세요. 파일이나 명령은 쓰지 말고 글만 읽으세요.",
    "- says: 문항을 스스로 풀지 말고 «해설»이 정답이라고 말하는 보기의 번호(1 ~ 5). 해설이 어느 보기도 가리키지 않거나 보기와 맞지 않으면 0. 보기가 없는 서술형은 해설이 «모범 답»과 맞으면 1, 어긋나면 0.",
    "- whyWrong: «오답 까닭» 가운데 제 보기가 아니라 다른 보기를 말하는 것이 하나라도 있으면 true.",
    "- factWrong: 해설이나 오답 까닭에 글과 다른 말, 틀린 문법 설명, 글에 없는 인용이 있으면 true. 학생이 잘못 알게 되는 것만 봅니다. 드문 예외를 말하지 않은 것은 잘못이 아닙니다.",
    "- note: 0 이거나 true 가 있으면 어느 말이 무엇과 어긋나는지 한국어 한 문장. 없으면 빈 글.",
    "",
    ...units.flatMap(({ slot, draft }) => [
      ...sheets([{ slot, draft }]),
      ...showUnit(slot, draft).questions.map(({ q, answerText }) => {
        const { open, explanation, distractors } = draft.questions.find(
          (one) => one.q === q,
        )!;
        return [
          `[${slot.id} 문항 ${q}]${open ? ` 모범 답: ${answerText}` : ""}`,
          `해설: ${explanation}`,
          ...distractors.map(
            ({ n, text: choice, why }) =>
              `오답 까닭 — «${choice ?? `글 속 ${markName(slot, draft, q, n ?? 0)}`}»: ${why}`,
          ),
        ].join("\n");
      }),
      "",
    ]),
  ].join("\n");
export const EXPLAIN_SCHEMA = listOf({
  unit: text,
  q: { type: "integer" },
  says: { type: "integer" },
  whyWrong: { type: "boolean" },
  factWrong: { type: "boolean" },
  note: text,
});
/** `answer` 는 화면의 정답 번호, 서술형은 0 */
export function explainIssues(
  answer: number,
  read: { says: number; whyWrong: boolean; factWrong: boolean; note: string },
): string[] {
  const note = read.note.trim() ? ` — ${read.note.trim()}` : "";
  const issues: string[] = [];
  if (!answer && read.says !== 1)
    issues.push(`해설이 모범 답과 어긋납니다${note}`);
  if (answer && read.says !== answer)
    issues.push(
      `해설이 ${read.says ? `${read.says}번을 정답으로 말합니다` : "어느 보기도 정답으로 말하지 않습니다"}(정답은 ${answer}번)${note}`,
    );
  if (read.whyWrong) issues.push(`오답의 까닭이 다른 보기를 말합니다${note}`);
  if (read.factWrong)
    issues.push(`해설이나 오답의 까닭에 글과 다른 말이 있습니다${note}`);
  return issues;
}

export const REVIEW_KINDS = {
  fact: "사실",
  explanation: "해설",
  translation: "해석",
  open: "서술형의 다른 답",
  english: "영어",
  level: "난이도",
  known: "알려진 글",
  sense: "글의 뜻",
} as const;
export const REVIEW_SCHEMA = listOf({
  unit: text,
  q: { type: "integer" },
  kind: { type: "string", enum: Object.keys(REVIEW_KINDS) },
  problem: text,
  fix: text,
});
