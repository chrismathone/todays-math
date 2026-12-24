/**
 * 학생 «내 학습» 영역별 분석(원장님 2026-12-23 «내 영역별로 어떻게 되어 있고 · 잘했네 못했네 · 메타데이터별로»).
 *
 * 끝낸 문항마다(회차 기록과 같은 원천 — `studentRecords` 의 문항 칸) 영어 문항 표(`english_item`, store `practice_set`)의
 * 메타데이터를 붙여 축마다 센다. 순수 함수 — DB 는 부르는 쪽(`service.ts`)이 읽는다.
 *
 * 🔴 학생에게 신호(반응 시간 · 취약 낱말)는 싣지 않는다 — 그것은 교사만 본다(`signals.md` · 원장님 2026-12-11).
 * 🔴 강점 · 연습할 것은 끝낸 문항이 `ANALYSIS_MIN_COUNT` 이상인 줄에서만 고른다(한두 문항으로 «잘한다»를 말하지 않는다).
 */
import type {
  PracticeAnalysisGroup,
  PracticeAnalysisPick,
  PracticeAnalysisRow,
  PracticeStudentAnalysis,
} from "@/contracts/listeningPracticeHttp.contract";
import {
  ENGLISH_ITEM_DIFFICULTY_LABELS,
  ENGLISH_ITEM_THEMES,
} from "@/contracts/englishItem.contract";
import { LISTENING_QUESTION_TYPE_LABELS } from "@/contracts/englishListeningMetadata.contract";

export const ANALYSIS_MIN_COUNT = 3;
const PICKS = 3;

/** 문항 한 줄의 메타데이터 — `english_item` 의 칸과 `metadata` JSON 에서 읽은 것 */
export interface AnalysisMeta {
  type: string | null;
  ability: string | null;
  theme: string | null;
  difficulty: string | null;
  wordsPerMinute: number | null;
  format: string | null;
  explicitness: string | null;
  numbers: number | null;
  changesMind: boolean | null;
  image: string | null;
  negativeStem: boolean | null;
  functions: string[];
}

export interface AnalysisItem {
  done: boolean;
  firstTryCorrect: boolean | null;
  dictationFirstScore: number | null;
  elapsedMs: number | null;
  meta: AnalysisMeta | null;
}

/** 듣기에서의 능력 이름 — 기출분석의 다섯 키를 듣기 말로 */
const ABILITY: Record<string, string> = {
  detail: "세부 정보 듣기",
  main_idea: "중심 내용 듣기",
  inference: "맥락 · 함축 추론",
  form: "말의 형식 · 어휘",
  production: "알맞은 응답 고르기",
};
const FORMAT: Record<string, string> = {
  dialogue: "두 사람의 대화",
  phone: "전화 대화",
  monologue: "한 사람의 말",
  announcement: "안내 방송",
  broadcast: "라디오 · 방송",
};
const EXPLICIT: Record<string, string> = {
  explicit: "답이 그대로 들림",
  implied: "미루어 알아야 함",
};

/** 분당 낱말 수 → 빠르기 칸 */
export function speedBand(wpm: number | null): string | null {
  if (wpm === null) return null;
  if (wpm < 125) return "slow";
  if (wpm <= 155) return "normal";
  return "fast";
}
const SPEED: Record<string, string> = {
  slow: "느림 · 분당 125낱말 아래",
  normal: "보통 · 125 ~ 155낱말",
  fast: "빠름 · 155낱말 넘음",
};

/** 까다로운 점 — 한 문항이 여럿에 든다 */
function features(meta: AnalysisMeta): string[] {
  const out: string[] = [];
  if ((meta.numbers ?? 0) > 0) out.push("numbers");
  if (meta.changesMind) out.push("changesMind");
  if (meta.image) out.push("image");
  if (meta.negativeStem) out.push("negative");
  return out;
}
const FEATURE: Record<string, string> = {
  numbers: "수 · 시각 · 금액이 나옴",
  changesMind: "말하다가 계획을 바꿈",
  image: "그림을 보고 고름",
  negative: "«않은 것»을 묻는 문항",
};

interface Axis {
  axis: string;
  title: string;
  multi: boolean;
  keys: (meta: AnalysisMeta) => (string | null)[];
  label: (key: string) => string;
  /** 줄의 차례 — 없으면 끝낸 수가 많은 차례 */
  order?: readonly string[];
  /** 보이는 줄 수 상한(말의 쓰임처럼 값이 많은 축) */
  limit?: number;
}

const AXES: readonly Axis[] = [
  {
    axis: "ability",
    title: "듣기 능력",
    multi: false,
    keys: (m) => [m.ability],
    label: (k) => ABILITY[k] ?? k,
    order: Object.keys(ABILITY),
  },
  {
    axis: "type",
    title: "문제 유형",
    multi: false,
    keys: (m) => [m.type],
    label: (k) =>
      (LISTENING_QUESTION_TYPE_LABELS as Record<string, string>)[k] ?? k,
  },
  {
    axis: "format",
    title: "말의 형식",
    multi: false,
    keys: (m) => [m.format],
    label: (k) => FORMAT[k] ?? k,
    order: Object.keys(FORMAT),
  },
  {
    axis: "speed",
    title: "말의 빠르기",
    multi: false,
    keys: (m) => [speedBand(m.wordsPerMinute)],
    label: (k) => SPEED[k] ?? k,
    order: ["slow", "normal", "fast"],
  },
  {
    axis: "answer",
    title: "답을 찾는 길",
    multi: false,
    keys: (m) => [m.explicitness],
    label: (k) => EXPLICIT[k] ?? k,
    order: ["explicit", "implied"],
  },
  {
    axis: "feature",
    title: "까다로운 점",
    multi: true,
    keys: features,
    label: (k) => FEATURE[k] ?? k,
    order: Object.keys(FEATURE),
  },
  {
    axis: "difficulty",
    title: "난이도",
    multi: false,
    keys: (m) => [m.difficulty],
    label: (k) =>
      (ENGLISH_ITEM_DIFFICULTY_LABELS as Record<string, string>)[k] ?? k,
    order: ["low", "mid", "high"],
  },
  {
    axis: "theme",
    title: "소재",
    multi: false,
    keys: (m) => [m.theme],
    label: (k) => (ENGLISH_ITEM_THEMES as Record<string, string>)[k] ?? k,
  },
  {
    axis: "function",
    title: "말의 쓰임",
    multi: true,
    keys: (m) => m.functions,
    label: (k) => k,
    limit: 10,
  },
];

const avg = (xs: readonly number[]) =>
  xs.length ? Math.round(xs.reduce((a, b) => a + b, 0) / xs.length) : null;
export const rateOf = (firstTry: number, done: number) =>
  done ? Math.round((firstTry / done) * 100) : null;

/** 잘하는 것 · 더 연습할 것 — 내 평균 위에서 높은 셋, 아래에서 낮은 셋. `ANALYSIS_MIN_COUNT` 문항 아래는 고르지 않는다 */
export function pickAreas<Row extends { done: number; rate: number | null }>(
  rows: readonly Row[],
  overall: number,
): { strengths: Row[]; weaknesses: Row[] } {
  const enough = rows.filter(
    (r) => r.done >= ANALYSIS_MIN_COUNT && r.rate !== null,
  );
  return {
    strengths: enough
      .filter((r) => r.rate! >= overall)
      .sort((a, b) => b.rate! - a.rate! || b.done - a.done)
      .slice(0, PICKS),
    weaknesses: enough
      .filter((r) => r.rate! < overall)
      .sort((a, b) => a.rate! - b.rate! || b.done - a.done)
      .slice(0, PICKS),
  };
}

function rowOf(key: string, label: string, items: readonly AnalysisItem[]) {
  const firstTry = items.filter((i) => i.firstTryCorrect).length;
  const row: PracticeAnalysisRow = {
    key,
    label,
    done: items.length,
    firstTry,
    rate: rateOf(firstTry, items.length),
    dictation: avg(
      items.flatMap((i) =>
        i.dictationFirstScore === null ? [] : [i.dictationFirstScore],
      ),
    ),
  };
  return row;
}

export function buildAnalysis(
  items: readonly AnalysisItem[],
  rounds: PracticeStudentAnalysis["rounds"] = [],
): PracticeStudentAnalysis {
  const done = items.filter((i) => i.done);
  const known = done.filter((i) => i.meta !== null);
  const groups: PracticeAnalysisGroup[] = AXES.map((axis) => {
    const buckets = new Map<string, AnalysisItem[]>();
    for (const item of known)
      for (const key of new Set(axis.keys(item.meta!)))
        if (key) buckets.set(key, [...(buckets.get(key) ?? []), item]);
    const rows = [...buckets].map(([key, list]) =>
      rowOf(key, axis.label(key), list),
    );
    rows.sort((a, b) => {
      if (axis.order) {
        const ia = axis.order.indexOf(a.key);
        const ib = axis.order.indexOf(b.key);
        if (ia !== ib) return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib);
      }
      return b.done - a.done || a.label.localeCompare(b.label, "ko");
    });
    return {
      axis: axis.axis,
      title: axis.title,
      multi: axis.multi,
      rows: axis.limit ? rows.slice(0, axis.limit) : rows,
    };
  }).filter((g) => g.rows.length > 0);

  const firstTry = done.filter((i) => i.firstTryCorrect).length;
  const rate = rateOf(firstTry, done.length);
  // 강점 · 연습할 것 — 난이도 · 소재 · 말의 쓰임은 «영역»이 아니라 고르지 않는다(보이기만)
  const pickable = groups
    .filter((g) => !["difficulty", "theme", "function"].includes(g.axis))
    .flatMap((g) =>
      g.rows.map((r): PracticeAnalysisPick => ({
        ...r,
        axis: g.axis,
        axisTitle: g.title,
      })),
    );

  return {
    done: done.length,
    firstTry,
    rate,
    dictation: avg(
      done.flatMap((i) =>
        i.dictationFirstScore === null ? [] : [i.dictationFirstScore],
      ),
    ),
    studyMs: items.reduce((n, i) => n + (i.elapsedMs ?? 0), 0),
    unknown: done.length - known.length,
    minCount: ANALYSIS_MIN_COUNT,
    ...pickAreas(pickable, rate ?? 0),
    groups,
    rounds,
  };
}

/** `english_item` 한 줄 → 분석 칸 */
export function analysisMetaFromRow(row: {
  type: string | null;
  ability: string | null;
  theme: string | null;
  difficulty: string | null;
  words_per_minute: number | null;
  metadata: unknown;
}): AnalysisMeta {
  const md = (row.metadata ?? {}) as {
    answer?: { negativeStem?: boolean };
    script?: {
      format?: string | null;
      numbers?: number | null;
      changesMind?: boolean | null;
      functions?: string[];
    };
    question?: {
      image?: string | null;
      path?: { explicitness?: string | null };
    };
  };
  return {
    type: row.type,
    ability: row.ability,
    theme: row.theme,
    difficulty: row.difficulty,
    wordsPerMinute: row.words_per_minute,
    format: md.script?.format ?? null,
    explicitness: md.question?.path?.explicitness ?? null,
    numbers: md.script?.numbers ?? null,
    changesMind: md.script?.changesMind ?? null,
    image: md.question?.image ?? null,
    negativeStem: md.answer?.negativeStem ?? null,
    functions: Array.isArray(md.script?.functions) ? md.script!.functions : [],
  };
}
