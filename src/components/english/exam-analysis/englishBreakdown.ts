import type { BarRow } from "@/components/exam-analysis/BasicAnalysis";
import {
  buildEnglishEvidenceBreakdown,
  isConfirmedSource,
  OPTION_LANGUAGE_LABELS,
  readEnglishQuestionAnalysis,
  SUBTYPE_LABELS,
  VERIFICATION_LABELS,
} from "@/lib/exam-analysis/english/question-evidence";
import { questionLevel } from "@/lib/exam-analysis/shared/difficulty";
import { formatPoints } from "@/lib/exam-analysis/shared/points";
import { normalizeAbilityDomain } from "@/lib/exam-analysis/shared/subject";
import type { AnalyzedQuestion } from "@/lib/exam-analysis/types";

/**
 * 영어 기본 분석에 더하는 절(계획 §6.4 — 학원 분석 글 · 분석 서비스 조사)의 값. 화면 부품은 수학 «기출분석»의 것
 * (`BarSection` · `PartTable`)이고 여기서는 영어 칸(`english_analysis` · `difficulty_reason`)을 그 꼴로 바꾼다.
 * 원천은 저장된 문항 그대로다 — 화면이 고칠 때 같이 바꾸는 목록이라 표의 교정과 어긋나지 않는다.
 */

/**
 * 저장된 영어 문항 → 화면이 읽는 꼴. en-v1.5.0 까지의 능력 넷(정확성 · 이해력 · 추론력 · 표현력)은 영어 다섯으로 읽는다
 * (공용 정규화 `normalizeAbilityDomain` — 옛 분석도 새 축에 선다). 빈 값은 지어내지 않는다.
 */
export function normalizeEnglishQuestion(
  q: AnalyzedQuestion,
): AnalyzedQuestion {
  const map = (raw: unknown) =>
    typeof raw === "string" && raw.trim()
      ? (normalizeAbilityDomain("ENGLISH", raw) ?? raw)
      : raw;
  return {
    ...q,
    ability_domain: map(q.ability_domain) as AnalyzedQuestion["ability_domain"],
    ...(q.ai_ability_domain != null && {
      ai_ability_domain: map(
        q.ai_ability_domain,
      ) as AnalyzedQuestion["ai_ability_domain"],
    }),
  };
}

const pointsText = (points: number, complete: boolean) =>
  complete ? `${formatPoints(points)}점` : `${formatPoints(points)}점 + 미확인`;

/**
 * 확인된 출처(시험지 명시 · 교사 확인)가 한 문항이라도 있는가 — 없으면 «출처별 출제 현황» 절 · 문항 표의 «출처» 칸을 그리지 않는다.
 * 🔴 AI 추정은 세지 않는다(원장님 2026-12-08 «교과서를 전부 넣지 않는 이상 다 이렇게 나올 거 같네»).
 */
export function hasConfirmedSource(qs: readonly AnalyzedQuestion[]): boolean {
  return qs.some((q) =>
    isConfirmedSource(readEnglishQuestionAnalysis(q.english_analysis).source),
  );
}

/** ② 출처별 출제 현황 — 문항 수 · 배점 · 확인 상태(시험지 명시 · 교사 확인 — AI 추정은 미확인에 든다) · 문항 번호 */
export function sourceRows(
  qs: readonly AnalyzedQuestion[],
  declaredPoints: number | null,
): BarRow[] {
  return buildEnglishEvidenceBreakdown([...qs], "source", declaredPoints)
    .groups.slice()
    .sort((a, z) => z.count - a.count || z.points - a.points)
    .map((g) => {
      const states = (["printed", "teacher_verified"] as const).flatMap((k) =>
        g.verifications[k]
          ? [`${VERIFICATION_LABELS[k]} ${g.verifications[k]}`]
          : [],
      );
      return {
        key: g.label,
        label: g.label,
        count: g.count,
        points: pointsText(g.points, g.pointsComplete),
        note: [
          ...(g.pointsPercent != null ? [`배점 ${g.pointsPercent}%`] : []),
          ...states,
          `${g.questions.join(", ")}번`,
        ].join(" · "),
      };
    });
}

/** ③ 세부 유형별 출제 현황 — 문항 수 · 배점 · 문항 번호 */
export function subtypeRows(
  qs: readonly AnalyzedQuestion[],
  declaredPoints: number | null,
): BarRow[] {
  return buildEnglishEvidenceBreakdown([...qs], "subtype", declaredPoints)
    .groups.slice()
    .sort((a, z) => z.count - a.count || z.points - a.points)
    .map((g) => ({
      key: g.label,
      label: g.label,
      count: g.count,
      points: pointsText(g.points, g.pointsComplete),
      note: [
        ...(g.pointsPercent != null ? [`배점 ${g.pointsPercent}%`] : []),
        `${g.questions.join(", ")}번`,
      ].join(" · "),
    }));
}

const subtypeOf = (q: AnalyzedQuestion) => {
  const key = readEnglishQuestionAnalysis(q.english_analysis).subtype;
  return key ? SUBTYPE_LABELS[key] : "미분류";
};

export type HardQuestion = {
  no: string;
  level: 4 | 5;
  subtype: string;
  reason: string;
};

/** ④ 어려운 문항 — 난이도 4 · 5(선생님이 고친 값 기준) · 번호 · 세부 유형 · 까닭(`difficulty_reason`) */
export function hardQuestions(qs: readonly AnalyzedQuestion[]): HardQuestion[] {
  return qs.flatMap((q) => {
    const level = questionLevel(q.difficulty);
    if (level !== 4 && level !== 5) return [];
    return [
      {
        no: String(q.question_number),
        level,
        subtype: subtypeOf(q),
        reason: q.difficulty_reason?.trim() || "–",
      },
    ];
  });
}

export type EssayRow = {
  no: string;
  subtype: string;
  conditions: string;
  points: string;
};

/** 서술형 목록 — 세부 유형 · 조건(`writing_conditions`) · 배점 */
export function essayRows(qs: readonly AnalyzedQuestion[]): EssayRow[] {
  return qs
    .filter((q) => q.question_format === "essay")
    .map((q) => {
      const a = readEnglishQuestionAnalysis(q.english_analysis);
      return {
        no: String(q.question_number),
        subtype: a.subtype ? SUBTYPE_LABELS[a.subtype] : "미분류",
        conditions: a.writing_conditions.join(" · ") || "조건 미기재",
        points:
          typeof q.points === "number" && Number.isFinite(q.points)
            ? `${formatPoints(q.points)}점`
            : "배점 미확인",
      };
    });
}

/**
 * 머리 근처 줄(계획 §6.5 — 네이버 블로그 33편): «복수 정답형 · 조합형 · 개수형 N문항 · N점» · «영어 선지 N문항 · 한글 선지 N문항».
 * 판정된 문항이 없으면 그 줄을 내지 않는다(«0문항»으로 지어내지 않는다).
 */
export function headLines(qs: readonly AnalyzedQuestion[]): string[] {
  const read = qs.map((q) => ({
    q,
    a: readEnglishQuestionAnalysis(q.english_analysis),
  }));
  const pts = (list: typeof read) =>
    formatPoints(
      list.reduce(
        (s, { q }) =>
          s +
          (typeof q.points === "number" && Number.isFinite(q.points)
            ? q.points
            : 0),
        0,
      ),
    );
  const forms = (
    [
      ["복수 정답형", ["choose_n", "choose_all"]],
      ["조합형", ["combination"]],
      ["개수형", ["count"]],
    ] as const
  ).flatMap(([label, keys]) => {
    const list = read.filter(({ a }) =>
      (keys as readonly string[]).includes(a.choice_form ?? ""),
    );
    return list.length ? [`${label} ${list.length}문항 · ${pts(list)}점`] : [];
  });
  const langs = (["english", "korean", "mixed"] as const).flatMap((k) => {
    const n = read.filter(({ a }) => a.option_language === k).length;
    return n ? [`${OPTION_LANGUAGE_LABELS[k]} ${n}문항`] : [];
  });
  return [
    ...(forms.length ? [forms.join(" / ")] : []),
    ...(langs.length ? [langs.join(" · ")] : []),
  ];
}
