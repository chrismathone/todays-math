/**
 * 오늘의 영어 듣기 — 대본 · 문항 생성 프롬프트. 바꾸면 판과 날짜를 올리고 까닭을 한 줄로 남긴다.
 *
 * l1 (2026-12-22) — 처음. 규칙은 검증기(`validate.ts`)가 다시 재는 것과 같은 것만 적는다(지문 생성 v1 의 교훈).
 *   정답 자리는 서버가 정해 준다 — 모델에 맡기면 한 번호에 몰린다. 시중 교재 · 기출의 글은 예시로도 싣지 않는다.
 *   운영 모델(Sonnet 5.5)로 네 번 · 12문항을 만들어 읽었다(중1 하 · 중3 상 · 고1 중 · 고3 상 — 열한 유형 모두 한 번 이상).
 *   네 번 다 첫 호출에 검증기를 지났고 정답은 열둘 다 맞았다. 한 번에 22 ~ 57초 · $0.03 ~ $0.08.
 *   남은 흠: 셈 문항 해설이 오답 값의 까닭을 틀리게 적었다(57 = 9×6+3 인데 «할인 적용») · 셈 문항의 근거가 수량 · 수수료
 *   문장을 빠뜨렸다 · 장소 문항의 오답이 대본과 멀다 · 자료 이름에 유형 이름이 들어갔다 · «Mrs. Kim» 을 «김 여사님»으로 옮겼다.
 * l2 (2026-12-22) — 위 다섯을 고친다. 셈 문항의 해설은 식으로 적게 하고 검증기가 그 식을 계산한다(`arithmetic.ts`).
 *   네 번 · 10문항(셈 5 · 장소 3 · 관계 2 — 중1 중 · 중3 중 · 고2 상 · 고1 상)을 만들어 읽었다. 정답은 열 다 맞고, 셈 해설의 식과
 *   근거도 다섯 다 맞았다. 장소의 오답은 대본과 이어지고 호칭 · 자료 이름도 고쳐졌다. 28 ~ 56초 · $0.04 ~ $0.08.
 *   남은 흠: 오답 까닭이 억지인 곳이 가끔 있다(«20분 일찍 도착한다고 본 값» · 편의점이 우체국이 아닌 까닭).
 */
import {
  LISTENING_DIFFICULTY_LABELS,
  type ListeningGenerateRequest,
  type ListeningGenerateType,
} from "@/contracts/englishListeningGenerate.contract";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";
import { listeningWordRange } from "./levels";

export const LISTENING_SCRIPT_PROMPT_VERSION = "l2";

/** 문항 하나의 자리 — 유형과 정답 번호를 서버가 먼저 정한다. */
export interface ListeningItemPlan {
  type: ListeningGenerateType;
  answer: number;
}
/** 고른 유형을 차례로 돌리고, 정답 번호는 1 ~ 5 를 섞어 고루 나눈다. */
export function planListeningItems(
  request: Pick<ListeningGenerateRequest, "count" | "types">,
  random: () => number = Math.random,
): ListeningItemPlan[] {
  let pool: number[] = [];
  return Array.from({ length: request.count }, (_, i) => {
    if (!pool.length) pool = [1, 2, 3, 4, 5];
    const [answer] = pool.splice(Math.floor(random() * pool.length), 1);
    return { type: request.types[i % request.types.length], answer };
  });
}

const DIFFICULTY_GUIDE: Record<ListeningGenerateRequest["difficulty"], string> =
  {
    low: "하 — 짧고 쉬운 문장. 정답 근거가 한 문장에 그대로 나오고, 오답은 대본과 분명히 어긋납니다",
    mid: "중 — 그 학년 교과서 수준의 문장. 정답 근거를 바꿔 말하고, 오답 둘 이상은 대본에 나온 말을 씁니다",
    high: "상 — 정보가 여럿 오가고 중간에 계획이나 조건이 바뀝니다. 두 문장 이상을 이어야 풀리고, 오답은 처음 말한 계획처럼 끝까지 들어야 지워집니다",
  };
const TYPE_GUIDE: Record<ListeningGenerateType, string> = {
  gist: "대화나 담화의 주제 · 요지를 묻습니다. 보기는 한국어 명사구나 짧은 문장이고, 오답은 일부만 다루거나 너무 넓습니다",
  purpose:
    "전화 · 방송 · 방문의 목적을 묻습니다. 보기는 한국어이고 모두 «~하려고» 꼴입니다. 목적은 첫 문장이 아니라 중간에 드러나게 합니다",
  opinion:
    "한 사람의 의견 · 주장을 묻습니다. 발문에 누구의 의견인지 밝히고, 보기는 한국어 문장입니다",
  detail:
    "할 일 · 부탁한 일 · 산 물건 · 언급되지 않은 것 · 일치하지 않는 것처럼 세부 사실을 묻습니다. 보기는 한국어입니다. «언급되지 않은 것»이면 나머지 넷은 대본에 분명히 나옵니다",
  inference:
    "대본에 바로 나오지 않는 것(대화 직후 할 일 · 말한 까닭)을 묻습니다. 보기는 한국어이고 정답은 근거 문장에서 하나로 정해집니다",
  number:
    "금액 · 시각 · 개수를 셈해서 답하게 합니다. 셈은 한두 단계이고, 보기는 같은 단위의 값을 작은 것부터 차례로 둡니다. 정답이 지정한 번호에 오도록 오답 값을 고릅니다. 해설은 정답의 식을 숫자와 기호로 씁니다(보기: 4 × 6 - 3 = 21). 오답 값은 그 값이 나오는 식을 먼저 계산해 보고, 맞는 식이 서고 식과 말이 같은 뜻일 때만 «24달러는 할인을 빠뜨린 값입니다(4 × 6 = 24)»처럼 식과 함께 씁니다. 식이 서지 않는 오답은 해설에서 말하지 않습니다. evidence 에는 정답의 식에 쓴 수(단가 · 개수 · 할인 · 추가 요금 · 시각)가 나오는 문장을 빠짐없이 넣습니다",
  relationship:
    "두 사람의 관계를 묻습니다. 관계 이름을 대본에서 말하지 않습니다. 보기는 한국어 «○○ — ○○» 꼴입니다",
  location:
    "대화가 이루어지는 곳을 묻습니다. 장소 이름을 대본에서 말하지 않습니다. 보기는 한국어 장소 이름이고, 오답 넷 가운데 셋 이상은 대본에 나온 물건이나 행동이 실제로 있을 만한 곳입니다(일부만 들으면 고를 만하되, 대본 전체와는 맞지 않아야 합니다). 해설에 그 오답이 왜 헷갈리고 무엇 때문에 아닌지 씁니다",
  emotion:
    "한 사람의 심정을 묻습니다. 심정을 나타내는 낱말을 대본에서 말하지 않습니다. 보기는 한국어 형용사입니다",
  sequence:
    "여러 일의 차례(가장 먼저 할 일 · 두 번째로 간 곳)를 묻습니다. 대본에서는 시간 차례와 다르게 말합니다. 보기는 한국어입니다",
  reply:
    "대화의 마지막 말에 이어질 응답을 묻습니다. 발문에 누구의 응답인지 밝히고, 대본은 상대의 말로 끝납니다. 보기는 모두 영어 문장이고, 정답 문장을 대본에 넣지 않습니다. 근거는 마지막 말입니다",
};

const ANSWER_FORMAT =
  '{"title":"자료 이름","items":[{"type":"detail","prompt":"발문","lines":[{"speaker":"M","text":"English sentence.","translation":"우리말 해석"}],"choices":["보기 1","보기 2","보기 3","보기 4","보기 5"],"answer":1,"explanation":"해설","evidence":["근거 문장(대본의 text 를 그대로 복사)"]}]}';

export function buildListeningSystemPrompt(): string {
  return [
    "당신은 한국 중고등학생용 영어 듣기 문항을 쓰는 출제자입니다. 대본 · 해석 · 문항 · 해설을 새로 씁니다.",
    "",
    "[규칙]",
    "- 기출 · 교재 · 방송의 대본이나 문항을 옮기거나 바꿔 쓰지 않습니다. 실제 인물 · 상표 · 학교 이름을 쓰지 않습니다.",
    "- 대본은 미국식 영어입니다. lines 한 줄에 한 문장만 씁니다(«Sure.» 같은 짧은 맞장구는 다음 문장과 한 줄에 써도 됩니다). 한 사람이 여러 문장을 말하면 같은 speaker 로 줄을 나눕니다.",
    "- speaker 는 M(남자) · W(여자) · B(남학생) · G(여학생)입니다. 대화는 서로 다른 두 사람, 담화는 한 사람입니다. 한 문항에 세 사람 이상 나오지 않습니다. 발문이 말하는 사람과 speaker 가 맞아야 합니다.",
    "- text 는 소리 내어 읽을 글만 씁니다. 화자 이름표 · 괄호 지문 · 효과음 · 말줄임표 · 한글을 넣지 않습니다.",
    "- translation 은 그 줄만 자연스러운 우리말로 옮깁니다. 호칭은 한국 학교에서 쓰는 말로 옮깁니다 — Mr. · Mrs. · Ms. Kim 은 교사면 «김 선생님», 학부모면 «○○ 어머님 · 아버님», 그 밖에는 «김 씨»입니다. «여사님»은 쓰지 않습니다.",
    "- title 은 대본의 소재를 담은 짧은 이름입니다(보기: 도서관과 소풍 준비). 유형 이름 · 학년 · 문항 수 · «모의고사»를 넣지 않습니다.",
    `- 보기는 다섯이고 서로 다릅니다. 보기 앞에 번호를 붙이지 않습니다. answer 는 1 ~ 5 의 숫자이고 문항마다 지정한 번호입니다. 정답은 하나뿐이어야 합니다.`,
    "- evidence 는 정답을 정하는 대본 문장 한 줄에서 세 줄입니다(셈 문항 — type 이 number — 은 식에 쓴 수가 나오는 줄 모두, 열 줄까지). lines 의 text 를 한 글자도 바꾸지 않고 복사합니다.",
    "- explanation 은 한국어로 정답의 근거와 오답이 틀린 까닭을 씁니다(셈 문항은 유형 안내를 따릅니다). 보기 번호 대신 보기의 내용으로 가리킵니다.",
    "- 문항끼리 대본의 소재가 겹치지 않게 합니다. 어휘와 문법은 그 학년이 배운 범위 안에서 고릅니다.",
    "- 답을 내기 전에 대본만 듣고 직접 풀어 보고, 정답이 둘이 되거나 없으면 고칩니다.",
    "",
    "[답 형식] JSON 객체 하나만 냅니다.",
    ANSWER_FORMAT,
  ].join("\n");
}

export function buildListeningUserPrompt(
  request: ListeningGenerateRequest,
  plan: readonly ListeningItemPlan[],
): string {
  const words = listeningWordRange(request.grade, request.difficulty);
  return [
    `학년: ${request.grade}`,
    `난이도: ${LISTENING_DIFFICULTY_LABELS[request.difficulty]} (${DIFFICULTY_GUIDE[request.difficulty]})`,
    `소재: ${request.topic || "학년에 맞는 일상 · 학교 · 생활 소재를 문항마다 다르게"}`,
    `대본 길이: 문항마다 영어 약 ${words.target}단어(${words.min} ~ ${words.max}단어 밖이면 버려집니다)`,
    "",
    `[문항] 정확히 ${plan.length}개, 이 차례로`,
    ...plan.map(
      (item, i) =>
        `${i + 1}. type "${item.type}" (${LISTENING_QUESTION_TYPE_LABELS[item.type]}) · 정답은 ${item.answer}번 자리`,
    ),
    "",
    "[유형 안내]",
    ...[...new Set(plan.map((item) => item.type))].map(
      (type) => `- ${type}: ${TYPE_GUIDE[type]}`,
    ),
  ].join("\n");
}

export function buildListeningRefinePrompt(
  request: ListeningGenerateRequest,
  plan: readonly ListeningItemPlan[],
  previous: string,
  issues: readonly string[],
): string {
  return [
    buildListeningUserPrompt(request, plan),
    "",
    "[앞서 낸 답]",
    previous,
    "",
    "[자동 검사가 찾은 문제]",
    ...issues.map((line) => `- ${line}`),
    "",
    "지적된 문항만 고치고 나머지 문항은 그대로 두십시오. 같은 모양의 JSON 객체 하나 전체를 다시 내십시오.",
  ].join("\n");
}
