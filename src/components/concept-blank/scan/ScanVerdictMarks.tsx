import { useId } from "react";
import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import s from "./scan.module.css";

type Grade = ScanSubmissionView["grades"][number];
type Spot = NonNullable<ScanSubmissionView["questionSpots"]>[number];
type Point = { x: number; y: number };

/**
 * 판정 자국 — 반지름 1 의 단위 도형, 쪽마다 둘씩(같은 답안을 다시 열면 같은 자국).
 * ○ 는 끝이 시작을 조금 지나 겹치고, △ 는 끝이 어긋난 세 획, × 는 방향이 다른 두 획.
 */
const SHAPES = {
  correct: [
    "M0.32 -0.95 C-0.3 -1.06 -0.98 -0.6 -1 0.06 C-1.02 0.7 -0.46 1.04 0.14 1 C0.78 0.96 1.06 0.44 1 -0.14 C0.94 -0.7 0.5 -1.02 -0.02 -0.99 C-0.2 -0.97 -0.34 -0.92 -0.46 -0.84",
    "M-0.2 -0.98 C-0.82 -0.86 -1.06 -0.26 -0.96 0.3 C-0.84 0.86 -0.24 1.06 0.32 0.96 C0.88 0.84 1.06 0.3 0.98 -0.22 C0.88 -0.78 0.36 -1.04 -0.16 -0.98 C-0.3 -0.96 -0.4 -0.9 -0.5 -0.82",
  ],
  partial: [
    "M-0.96 0.8 C-0.62 0.24 -0.3 -0.36 0.03 -0.94 M-0.02 -0.96 C0.32 -0.38 0.66 0.2 0.99 0.76 M1.04 0.8 C0.36 0.84 -0.34 0.82 -1.02 0.75",
    "M-1 0.74 C-0.66 0.18 -0.32 -0.4 0 -0.97 M0.04 -0.93 C0.38 -0.34 0.7 0.24 0.96 0.82 M1 0.78 C0.3 0.8 -0.38 0.84 -0.98 0.8",
  ],
  incorrect: [
    "M-0.86 -0.9 C-0.3 -0.32 0.3 0.3 0.9 0.92 M0.84 -0.92 C0.3 -0.36 -0.28 0.28 -0.9 0.86",
    "M-0.9 -0.82 C-0.36 -0.3 0.3 0.34 0.86 0.94 M0.9 -0.88 C0.32 -0.3 -0.3 0.32 -0.84 0.9",
  ],
  review: [
    "M-0.5 -0.42 C-0.5 -1.02 0.52 -1.06 0.52 -0.44 C0.52 -0.04 0.02 0.02 0.02 0.4 M0.02 0.8 L0.04 0.84",
    "M-0.48 -0.48 C-0.44 -1.04 0.56 -1 0.5 -0.4 C0.46 0 0 0.06 0.02 0.42 M0.03 0.8 L0.03 0.84",
  ],
} as const;

/** 반지름(mm) — 번호 위 큰 자국과 칸 곁 작은 자국 */
const SIZE = {
  number: { correct: 7.2, partial: 6.4, incorrect: 6, review: 5 },
  slot: { correct: 4.4, partial: 4, incorrect: 3.8, review: 3.4 },
} as const;
/** 색연필 심의 굵기(mm) — 기존 빨간 펜(0.7)보다 굵다 */
const LEAD = 0.95;

function hash(text: string) {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function Mark({
  label,
  at,
  size,
  seed,
  filter,
  onPhoto = true,
}: {
  label: Grade["label"];
  at: Point;
  size: number;
  seed: string;
  filter: string;
  /** 사진 위 자국만 `data-verdict` 를 단다(사진 끄기 시험이 그것을 센다). */
  onPhoto?: boolean;
}) {
  const h = hash(seed);
  const d = SHAPES[label][h % 2];
  const turn = ((h >>> 3) % 21) - 12; // -12° ~ 8°
  const grow = 0.94 + ((h >>> 9) % 13) / 100;
  const r = size * grow;
  // 화면 글 곁의 자국은 사진보다 작게 보이므로 심을 굵게 — 같은 획이 색연필로 읽히게.
  const lead = onPhoto ? LEAD : LEAD * 1.6;
  // 결(필터)은 mm 공간에서 — 크기를 키운 안쪽에 걸면 떨림도 같이 커진다.
  return (
    <g
      className={label === "review" ? s.pencilReview : s.pencil}
      filter={`url(#${filter})`}
      data-verdict={onPhoto ? label : undefined}
    >
      <g
        transform={`translate(${at.x.toFixed(2)} ${at.y.toFixed(2)}) rotate(${turn}) scale(${r.toFixed(3)})`}
      >
        <path d={d} strokeWidth={lead / r} />
        {/* 같은 획을 한 번 더 옅게 — 색연필의 결 */}
        <path
          d={d}
          strokeWidth={(lead * 0.55) / r}
          transform="translate(0.03 0.025)"
          opacity={0.45}
        />
      </g>
    </g>
  );
}

/** 색연필의 결 — 획을 mm 공간에서 조금 흔든다. */
function PencilGrain({ id }: { id: string }) {
  return (
    <defs>
      <filter id={id} x="-20%" y="-20%" width="140%" height="140%">
        <feTurbulence
          type="fractalNoise"
          baseFrequency="1.6"
          numOctaves="2"
          seed="7"
        />
        <feDisplacementMap in="SourceGraphic" scale="0.45" />
      </filter>
    </defs>
  );
}

/**
 * 글 사이의 ○·△·× — 사진 위 자국과 같은 획 · 같은 색연필(첨삭 카드의 문항 번호 · 개수 줄).
 * 원장님 2026-12-04 «채점을 색연필화하는건 반영안했나?» — 교사는 첨삭 탭에서 시작하는데 거기에는 글자 ○ 뿐이었다.
 * 장식이다(aria-hidden) — 판정의 낱말은 곁의 글이 말한다.
 */
export function PencilGlyph({
  label,
  seed,
  className,
}: {
  label: Grade["label"];
  seed: string;
  className?: string;
}) {
  const filter = `pencil-${useId().replace(/:/g, "")}`;
  // 사진의 번호 위 자국과 같은 mm 크기 — 상자 20mm 안에 그린다.
  return (
    <svg
      className={className}
      viewBox="-10 -10 20 20"
      aria-hidden="true"
      focusable="false"
      data-pencil={label}
    >
      <PencilGrain id={filter} />
      <Mark
        label={label}
        // △ 는 아래가 넓다 — 조금 올려 번호가 세모 안쪽에 앉게.
        at={{ x: 0, y: label === "partial" ? -1.4 : 0 }}
        size={SIZE.number[label]}
        seed={seed}
        filter={filter}
        onPhoto={false}
      />
    </svg>
  );
}

/**
 * 사진 위 ○·△·× — 교사가 빨간 색연필로 문항 번호에 채점하듯(원장님 2026-12-04 «실제 색연필처럼 … 문항위에다가»,
 * Codex 협의 E 가 안). 한 문항의 판정이 모두 같으면 번호에 하나, 섞이면 칸마다 작게.
 * 확인 필요는 회색 «?»(빠진 것처럼 보이지 않게 — 문 10). 번호 자리를 모르는 옛 지면은 첫 답 칸 곁에 쓴다.
 */
export function ScanVerdictMarks({
  grades,
  slots,
  spots,
}: {
  grades: readonly Grade[];
  /** 답 칸 네 귀(A4 mm) */
  slots: ReadonlyMap<string, Point[]>;
  spots: readonly Spot[];
}) {
  const filter = `pencil-${useId().replace(/:/g, "")}`;
  const besideSlot = (grade: Grade): Point | null => {
    const corner = slots.get(grade.slotIds[0])?.[0];
    return corner
      ? { x: Math.max(6, corner.x - 6), y: Math.max(6, corner.y - 1) }
      : null;
  };
  const byQuestion = new Map<string, Grade[]>();
  for (const grade of grades)
    byQuestion.set(grade.questionId, [
      ...(byQuestion.get(grade.questionId) ?? []),
      grade,
    ]);
  const marks: {
    key: string;
    label: Grade["label"];
    at: Point;
    size: number;
    note: boolean;
  }[] = [];
  for (const [questionId, group] of byQuestion) {
    const same = group.every((g) => g.label === group[0].label);
    const spot = spots.find((p) => p.questionId === questionId);
    if (same && spot) {
      const label = group[0].label;
      marks.push({
        key: questionId,
        label,
        at: { x: spot.x + spot.width / 2, y: spot.y + spot.height / 2 },
        size: SIZE.number[label],
        note: label === "review",
      });
      continue;
    }
    for (const grade of same ? group.slice(0, 1) : group) {
      const at = besideSlot(grade);
      if (at)
        marks.push({
          key: grade.targetId,
          label: grade.label,
          at,
          size: same ? SIZE.number[grade.label] * 0.8 : SIZE.slot[grade.label],
          note: false,
        });
    }
  }
  if (!marks.length) return null;
  return (
    <g data-verdict-marks="">
      <PencilGrain id={filter} />
      {marks.map((mark) => (
        <g key={mark.key}>
          <Mark
            label={mark.label}
            at={mark.at}
            size={mark.size}
            seed={mark.key}
            filter={filter}
          />
          {mark.note ? (
            <text
              className={s.pencilReviewNote}
              x={mark.at.x}
              y={mark.at.y + mark.size + 3.2}
              textAnchor="middle"
            >
              확인 필요
            </text>
          ) : null}
        </g>
      ))}
    </g>
  );
}
