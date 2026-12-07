/**
 * 기출분석 — 문항 단원(`topic`) 표기를 정본 한 벌로 맞춘다(결정적 · 순수 함수 · 화면과 서버 공용).
 *
 * 측정 보고서(`docs/planning/tracks/reports/mathlab-claude-bench-20261204.md` §3): mathlab 지시문에 단원표가 둘 있어
 * Claude 는 «수학 단원 분류표»의 대단원(«문자와 식»)을, Gemini 는 «[필수] 소단원 분류 목록»의 머리(«문자의 사용과 식»)를
 * 가운데 칸에 썼다. 처치 1 은 지시문 끝의 표기 규칙 문단(`EXAM_NOTATION_RULES`), 처치 2 가 이 함수다 — 저장된 분석
 * (Gemini 시절)과 새 분석(Claude)의 단원 이름이 한 벌이어야 학교 경향 집계가 갈리지 않는다.
 *
 * 하는 일(이것만 — 뜻을 짐작해 바꾸지 않는다):
 * 1. «UNKNOWN»(대소문자 · 칸 어디든) · «모름»은 `"UNKNOWN"` 한 꼴로. 선생님이 나중에 고른다.
 * 2. 칸 나눔은 « > » 한 꼴로, 칸 안의 겹친 빈칸은 하나로.
 * 3. 과목 칸: 학년을 적은 괄호를 뗀다(«기하(고2)» → «기하»). «(상)» 같은 다른 괄호는 그대로 둔다.
 *    «중1수학» → «중1 수학», 로마 숫자 «Ⅰ · Ⅱ» → «I · II»(지시문 예시의 꼴), «확률과통계» → «확률과 통계».
 * 4. 가운데 칸: 소단원(마지막 칸)이 교육과정 자료(`data/curriculum`)의 소단원 이름과 글자 그대로 같고, 그 학년에서
 *    하나로 정해지면 그 소단원이 속한 «소단원 분류 목록»의 머리 이름으로 바꾼다. 못 정하면 그대로 둔다.
 */

import { HIGH_SCHOOL_CURRICULUM } from "./data/curriculum/highSchoolCurriculum";
import { MIDDLE_SCHOOL_CURRICULUM } from "./data/curriculum/middleSchoolCurriculum";

export const UNKNOWN_TOPIC = "UNKNOWN";

/**
 * 측정에서 단원 일치를 78.6% → 89.5% 로 올린 문단 — 지시문 끝에 붙인다(측정 원형
 * `scripts/qa/mathlab-claude-bench/mathlab-copy.patch` 의 글자 그대로).
 */
export const EXAM_NOTATION_RULES = `\n\n## 표기 규칙 (반드시 지킬 것)\n1. topic 은 «과목(학년) > 가운데 > 소단원» 꼴이다. 가운데 칸에는 «[필수] 소단원 분류 목록»에서 그 소단원이 속한 줄의 머리 이름(콜론 앞)을 글자 그대로 쓴다. «수학 단원 분류표»의 대단원 이름은 topic 에 쓰지 않는다(그 표는 범위 참고용이다). 과목(학년) 칸은 예시와 같은 표기를 쓴다.\n2. question_number 는 시험지에 인쇄된 머리말과 번호를 그대로 쓴다. «서답형»을 «서술형»으로 바꾸거나, 인쇄된 번호를 새로 매기지 않는다(예: 인쇄가 [단답형 1] 다음 [서술형 2]이면 "단답형1", "서술형2").`;

const GRADE_PAREN = /\s*[(（]\s*(?:중|고)\s*[1-3]\s*(?:학년)?\s*[)）]\s*$/;

/** 학년 → 그 학년 교육과정에서 «소단원 이름 → 머리 이름». 한 학년 안에서 같은 소단원이 둘이면 그 이름은 뺀다. */
const UNIT_BY_TOPIC: ReadonlyMap<string, ReadonlyMap<string, string>> = (() => {
  const byGrade = new Map<string, Map<string, string | null>>();
  for (const curriculum of [
    ...MIDDLE_SCHOOL_CURRICULUM,
    ...HIGH_SCHOOL_CURRICULUM,
  ]) {
    const map =
      byGrade.get(curriculum.grade) ?? new Map<string, string | null>();
    byGrade.set(curriculum.grade, map);
    for (const unit of curriculum.units)
      for (const topic of unit.topics) {
        const name = topic.keywords[0];
        if (!name) continue;
        map.set(
          name,
          map.has(name) && map.get(name) !== unit.name ? null : unit.name,
        );
      }
  }
  return new Map(
    [...byGrade].map(([grade, map]) => [
      grade,
      new Map([...map].filter((e): e is [string, string] => e[1] !== null)),
    ]),
  );
})();

const squash = (s: string) => s.normalize("NFC").replace(/\s+/g, " ").trim();

function canonicalSubject(cell: string): string {
  let s = squash(cell).replace(GRADE_PAREN, "");
  const school = s.match(/^(중|고)\s*([1-3])\s*(?:학년)?\s*수학$/);
  if (school) s = `${school[1]}${school[2]} 수학`;
  s = s.replace(/Ⅱ/g, "II").replace(/Ⅰ/g, "I");
  if (s.replace(/\s/g, "") === "확률과통계") s = "확률과 통계";
  return s;
}

/** «중1» · «고2» — 시험지 학년 칸(«중1», «고2 수학» …)에서 앞 두 글자 */
function gradeKey(grade: string | null | undefined): string | null {
  const m = String(grade ?? "").match(/^(중|고)\s*([1-3])/);
  return m ? `${m[1]}${m[2]}` : null;
}

export function canonicalTopic(
  topic: unknown,
  context: { grade?: string | null } = {},
): string | null {
  if (typeof topic !== "string") return null;
  const parts = topic
    .split(/\s*>\s*/)
    .map(squash)
    .filter(Boolean);
  if (parts.length === 0) return null;
  if (parts.some((p) => p.toUpperCase() === UNKNOWN_TOPIC || p === "모름"))
    return UNKNOWN_TOPIC;
  if (parts.length >= 2) parts[0] = canonicalSubject(parts[0]!);
  if (parts.length >= 3) {
    const grade = gradeKey(context.grade) ?? gradeKey(parts[0]);
    const head = grade
      ? UNIT_BY_TOPIC.get(grade)?.get(parts[parts.length - 1]!)
      : undefined;
    if (head) parts[parts.length - 2] = head;
  }
  return parts.join(" > ");
}
