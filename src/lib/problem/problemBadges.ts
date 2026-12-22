import {
  provenanceBadges,
  type ProvenanceBadge,
  type ProvenanceInput,
} from "./provenance";

/**
 * 화면이 그리는 출처 · 그림 · 형식 배지 — `provenanceBadges` 에 고등 엔진 `[고]` 를 더한 것.
 *
 * 🔴 `provenance.ts` 에 갈래를 더하지 않은 까닭: 그 파일은 형식 판정 지문(`ACTUAL_FORMAT_VERSION`)에 통째로 들어간다.
 * 한 글자만 고쳐도 운영 문제은행 **전체 행**의 저장된 형식을 다시 채워야 한다. 고등 행은 `question_type` 이 늘 적혀 있어
 * 형식 판정은 이미 맞고, 모자란 것은 출처의 이름표 하나다. 다음에 형식 판정을 고칠 일이 생기면 그때 같이 옮긴다.
 *
 * 색은 원장님이 고르신 남색(2026-12-23, D-07). 값은 `globals.css` 의 `--src-high` 하나가 정한다.
 */
export const HIGH_ENGINE_FAMILY_PREFIX = "high:";

export type ProblemBadge = Omit<ProvenanceBadge, "kind"> & {
  kind: ProvenanceBadge["kind"] | "high_engine";
};

export const HIGH_ENGINE_BADGE: ProblemBadge = {
  axis: "origin",
  kind: "high_engine",
  text: "고",
  name: "고등 엔진 생성",
  className: "bg-src-high",
};

export function problemBadges(problem: ProvenanceInput): ProblemBadge[] {
  // 다른 출처(기출 · 교과서 · AI …)로 이미 정해진 문항은 표지가 붙어 있어도 바꾸지 않는다.
  const high =
    problem.source === "manual" &&
    (problem.familyKey ?? "").startsWith(HIGH_ENGINE_FAMILY_PREFIX);
  return provenanceBadges(problem).map((badge) =>
    high && badge.axis === "origin" ? HIGH_ENGINE_BADGE : badge,
  );
}
