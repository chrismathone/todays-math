/**
 * 듣기평가 연습 신호 — 계산의 문턱 · 무게. 🔴 규칙의 수는 여기 한 곳이다(보고서 signals.md §4 에 근거와 예).
 * 지표는 저장하지 않고 꾸러미에서 다시 계산하므로, 여기 수를 고치면 지난 판도 새 수로 다시 나온다.
 */

/**
 * 머뭇거림 — 받아쓰기에서 앞 키와의 간격이 이보다 길면(초과) 그 자리를 머뭇거림으로 센다.
 * 처음 값 1,500ms(브리프). 근거: 손으로 치는 학생의 평소 키 간격은 수백 ms 라 1.5초는 평소의 몇 배다 · 글쓰기 과정 연구의
 * 키 기록은 «쉼» 문턱을 대개 1 ~ 2초로 잡는다(문헌 대조는 하지 않았다 — 보고서 §4.1). 원장님 2026-12-11 «이 값으로 시작».
 * 실제 학생 기록이 쌓이면 키 간격 분포로 다시 볼 수 있다(바꾸면 이 한 줄).
 */
export const HESITATION_MS = 1_500;

/** 속도(맞은 글자/분)를 내려면 셀 글자가 이만큼은 있어야 한다 — 두세 글자로 낸 속도는 흔들린다 */
export const SPEED_MIN_LETTERS = 3;

/**
 * 취약 낱말 차례 — 한 번 나온 낱말(학생이 그 빈칸을 친 한 번)의 값 = Σ 무게 × 성분(각 0 ~ 1).
 *  - wrong: 틀린 글자 / 낱말 글자 수 — 소리를 글자로 못 옮긴 가장 곧은 증거라 가장 무겁다
 *  - hesitation: 그 낱말 앞 · 안의 머뭇거림 ms / (문턱 × 4) — 떠올리기 어려웠다
 *  - correction: 지움 / 글자 수 — 이 화면은 틀린 글자를 지울 때 Backspace 를 쓰므로 wrong 과 겹친다 → 가볍게
 *  - slowness: 1 − (그 낱말의 속도 / 그 학생 받아쓰기 속도의 중앙값) — 기기 · 자판 솜씨에 흔들려 학생 자신과만 견준다
 * 무게의 합은 1. 넘긴 빈칸(다 치지 못하고 문장을 넘김)은 wrong 을 1 로 본다(못 쓴 것 = 틀린 것 · 머뭇거림 · 속도는 증거가
 * 없어 0) — 0.4 이상. 원장님 2026-12-11 «이 무게로 시작». 🔴 교사만 본다 — 학생 화면에는 취약 낱말이 없다.
 */
export const WEAK_WORD_WEIGHTS = {
  wrong: 0.4,
  hesitation: 0.25,
  correction: 0.15,
  slowness: 0.2,
} as const;
/** 머뭇거림 성분이 1 이 되는 길이 = 문턱 × 이 값(1.5초 × 4 = 6초) */
export const WEAK_WORD_HESITATION_SATURATION = 4;
/**
 * 낱말의 차례 값 = 나온 번마다의 값의 합 / (나온 수 + 이 값). 한 번 크게 틀린 낱말보다 여러 번 틀린 낱말이 앞에 선다
 * (값 0 인 «가짜 한 번»을 더한 것 — 보고서 §4.3 의 예).
 */
export const WEAK_WORD_PRIOR = 1;
/** 응답에 싣는 취약 낱말 수 */
export const WEAK_WORD_LIMIT = 20;
/** 응답에 싣는 혼동(바른 글자 → 친 글자) 수 */
export const CONFUSION_LIMIT = 12;

/** 실전 — 안 고른 «다음»이 잠겨 있는 동안(음성 끝 + 이 값)의 남은 시간을 셀 때. 실전 `EXAM_ANSWER_WINDOW_MS` 와 같다 */
export { EXAM_ANSWER_WINDOW_MS as SIGNAL_EXAM_WINDOW_MS } from "../exam";

/**
 * 교사 읽기의 기간 상한(일) — 꾸러미를 다시 계산하므로 한 번에 읽는 양을 묶는다(보고서 §3.3).
 * 🔴 임시 값이다 — 원장님 2026-12-11 «기간 설정을 더 디테일하게 생각해 봐야»: 반 기간은 교사 화면 Wire 때 정한다. 바꾸면 이 세 줄.
 */
export const SIGNAL_STUDENT_PERIOD_DAYS = 92;
export const SIGNAL_CLASS_PERIOD_DAYS = 31;
/** 기간을 안 주면 오늘까지 이만큼(일) */
export const SIGNAL_DEFAULT_PERIOD_DAYS = 30;
