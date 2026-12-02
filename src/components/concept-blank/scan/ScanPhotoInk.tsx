import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import s from "./scan.module.css";

type Photo = ScanSubmissionView["photos"][number];
type Grade = ScanSubmissionView["grades"][number];
export type ScanPhotoMark = {
  slotId: string;
  number: number;
  draft: boolean;
  /** 빨간 글 — 답 칸 안 맨 아래 줄에 쓴다(원장님 2026-12-02 · 실제 사진 시안). */
  says?: readonly string[];
};
export type ScanPhotoNotePlacement = { x: number; y: number; say: string };

const SAY_SIZE = 5; // mm — A4 사진 위 손글씨 한 줄
const SAY_LEAD = 5.6;

/** Gaegu 의 대략 폭으로 칸 폭 안에서 낱말 단위로 줄을 나눈다(낱말이 칸보다 길면 글자로 자른다). */
export function wrapScanSay(text: string, width: number) {
  const advance = (ch: string) =>
    /[\u1100-\u11ff\u3130-\u318f\uac00-\ud7a3\u3000-\u9fff]/u.test(ch)
      ? SAY_SIZE * 0.92
      : SAY_SIZE * 0.5;
  const measure = (t: string) => [...t].reduce((n, ch) => n + advance(ch), 0);
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/u)) {
    const next = line ? `${line} ${word}` : word;
    if (measure(next) <= width) {
      line = next;
      continue;
    }
    if (line) lines.push(line);
    line = "";
    for (const ch of word) {
      if (measure(line + ch) > width && line) {
        lines.push(line);
        line = "";
      }
      line += ch;
    }
  }
  if (line) lines.push(line);
  return lines;
}

const verdictPaths = {
  correct: "M-2.5 0 C-2.4-3.4 3-3.7 2.7 0 S-2.8 3.4-2.5 0 Z",
  partial: "M-2.8 2.2 L0-3.1 2.9 2.1 Z",
  incorrect: "M-2.5-2.4 L2.4 2.3 M2.4-2.5 L-2.5 2.5",
};

/** Flattened photos and verified future placements share the A4 millimetre coordinate system. */
export function ScanPhotoInk({
  photo,
  grades,
  marks,
  placements = [],
}: {
  photo: Photo;
  grades: readonly Grade[];
  marks: readonly ScanPhotoMark[];
  placements?: readonly ScanPhotoNotePlacement[];
}) {
  if (photo.registration.status !== "matched") return null;
  const slots = new Map(
    photo.registration.slots.map(({ slotId, points }) => [
      slotId,
      points.map(({ x, y }) => ({ x: x * 210, y: y * 297 })),
    ]),
  );
  return (
    <svg
      className={s.markupOverlay}
      viewBox="0 0 210 297"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {grades.map((grade) => {
        const anchor = slots.get(grade.slotIds[0])?.[0];
        if (!anchor || grade.label === "review") return null;
        return (
          <path
            key={grade.id}
            className={s.redPen}
            d={verdictPaths[grade.label]}
            transform={`translate(${Math.max(5, anchor.x - 5)} ${Math.max(5, anchor.y - 4)})`}
          />
        );
      })}
      {marks.map(({ slotId, number, draft, says = [] }) => {
        const points = slots.get(slotId);
        if (!points || !says.length) return null;
        const left = Math.min(...points.map((point) => point.x));
        const right = Math.max(...points.map((point) => point.x));
        const top = Math.min(...points.map((point) => point.y));
        const bottom = Math.max(...points.map((point) => point.y));
        const lines = says.flatMap((say, i) =>
          wrapScanSay(say, Math.max(40, right - left - 8)).map((text, j) => ({
            text,
            badge: j === 0 ? (i === 0 ? number : null) : null,
          })),
        );
        // 칸 안 맨 아래 줄부터 위로 쌓는다 — 학생은 위 줄부터 쓰고, 칸 밖은 다음 문항의 글이다(실제 사진 2026-12-02).
        const first = Math.max(
          top + SAY_SIZE,
          bottom - 1.6 - (lines.length - 1) * SAY_LEAD,
        );
        return (
          <g key={`say-${slotId}`} data-markup-say="" data-draft={draft}>
            {lines.map(({ text, badge }, index) => {
              const baseline = first + index * SAY_LEAD;
              return (
                <g key={index}>
                  {badge !== null ? (
                    <>
                      <circle
                        className={s.redBadge}
                        cx={left + 2.6}
                        cy={baseline - 1.6}
                        r="2.6"
                      />
                      <text
                        className={s.badgeText}
                        x={left + 2.6}
                        y={baseline - 1.6}
                        dy=".35em"
                        textAnchor="middle"
                      >
                        {badge}
                      </text>
                    </>
                  ) : null}
                  <text className={s.placedMarkup} x={left + 7} y={baseline}>
                    {text}
                  </text>
                </g>
              );
            })}
          </g>
        );
      })}
      {marks.map(({ slotId, number, draft }) => {
        const points = slots.get(slotId);
        if (!points) return null;
        const x = Math.min(
          205,
          Math.max(...points.map((point) => point.x)) + 4,
        );
        const y = Math.max(5, Math.min(...points.map((point) => point.y)));
        return (
          <g key={slotId} data-markup-badge="" data-draft={draft}>
            <polygon
              className={s.redPen}
              points={points.map((point) => `${point.x},${point.y}`).join(" ")}
            />
            <circle className={s.redBadge} cx={x} cy={y} r="3.5" />
            <text
              className={s.badgeText}
              x={x}
              y={y}
              dy=".35em"
              textAnchor="middle"
            >
              {number}
            </text>
          </g>
        );
      })}
      {placements.map(({ x, y, say }, index) => (
        <text key={index} className={s.placedMarkup} x={x} y={y}>
          {say}
        </text>
      ))}
    </svg>
  );
}
