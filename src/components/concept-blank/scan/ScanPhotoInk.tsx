import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import type { ScanNotePlace } from "@/contracts/conceptBlankScanMarkup.contract";
import {
  SCAN_SAY_BADGE_MM,
  scanSayWidth,
} from "@/lib/concept-blank/scan/penPlace";
import s from "./scan.module.css";
import { ScanVerdictMarks } from "./ScanVerdictMarks";

type Photo = ScanSubmissionView["photos"][number];
type Grade = ScanSubmissionView["grades"][number];
export type ScanPhotoMark = {
  slotId: string;
  number: number;
  draft: boolean;
  /** 빨간 글 — 답 칸 안 맨 아래 줄에 쓴다(원장님 2026-12-02 · 실제 사진 시안). */
  says?: readonly string[];
  /** 말마다 사진 위 자리(penPlace.ts) — 있으면 H1 «빨간 펜»: 글줄 물결 밑줄 · 줄 끝 번호 · 빈자리 글 */
  places?: readonly (ScanNotePlace | null | undefined)[];
};
export type ScanPhotoNotePlacement = { x: number; y: number; say: string };

const SAY_SIZE = 5.6; // mm — A4 사진 위 손글씨 한 줄(원장님 2026-12-02 «글자가 잘 안 보인다»)
const SAY_LEAD = 6;
const SAY_MIN = 5;

/** 손으로 그은 듯한 물결 — 반 파장 2.4mm · 높이 0.7mm, 기운 줄을 따라간다. */
export function wavyPath(x0: number, y0: number, x1: number, y1: number) {
  const length = Math.hypot(x1 - x0, y1 - y0);
  const steps = Math.max(2, Math.round(length / 2.4));
  const ux = (x1 - x0) / length;
  const uy = (y1 - y0) / length;
  let d = `M${x0.toFixed(2)} ${y0.toFixed(2)}`;
  for (let i = 1; i <= steps; i++) {
    const t = (i / steps) * length;
    const m = ((i - 0.5) / steps) * length;
    const amp = i % 2 ? 0.7 : -0.7;
    d += ` Q${(x0 + ux * m - uy * amp).toFixed(2)} ${(y0 + uy * m + ux * amp).toFixed(2)} ${(x0 + ux * t).toFixed(2)} ${(y0 + uy * t).toFixed(2)}`;
  }
  return d;
}

/** Gaegu 의 대략 폭으로 칸 폭 안에서 낱말 단위로 줄을 나눈다(낱말이 칸보다 길면 글자로 자른다). */
export function wrapScanSay(text: string, width: number) {
  const measure = (t: string) => scanSayWidth(t, SAY_SIZE);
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

/** 빈자리에 들어가게 글자를 줄이고, 그래도 길면 두 줄로 쓴다. */
function fitSay(text: string, width: number, max = SAY_SIZE) {
  for (let size = max; size >= SAY_MIN; size -= 0.2)
    if (scanSayWidth(text, size) <= width) return { size, lines: [text] };
  return {
    size: SAY_MIN,
    lines: wrapScanSay(text, (width * SAY_SIZE) / SAY_MIN).slice(0, 2),
  };
}

/** Flattened photos and verified future placements share the A4 millimetre coordinate system. */
export function ScanPhotoInk({
  photo,
  grades,
  marks,
  placements = [],
  spots = [],
  highlight = [],
}: {
  photo: Photo;
  grades: readonly Grade[];
  marks: readonly ScanPhotoMark[];
  placements?: readonly ScanPhotoNotePlacement[];
  /** 문항 번호 자리(A4 mm) — ○·△·× 를 번호에 쓴다 */
  spots?: NonNullable<ScanSubmissionView["questionSpots"]>;
  /** 첨삭 탭의 «사진에서 보기»가 가리키는 답 칸 */
  highlight?: readonly string[];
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
      {marks.map(({ slotId, number, draft, says = [], places = [] }) =>
        says.map((say, i) => {
          const place = places[i];
          if (!place) return null;
          const badge = i === 0 ? number : null;
          const fit = place.say
            ? fitSay(say, place.say.width - SCAN_SAY_BADGE_MM, place.say.size)
            : null;
          const angle = place.say
            ? (Math.atan(place.say.slope) * 180) / Math.PI
            : 0;
          return (
            <g key={`pen-${slotId}-${i}`} data-markup-pen="" data-draft={draft}>
              {/* 말을 먼저 — 밑줄과 번호가 그 위에 온다 */}
              {place.say && fit ? (
                <g
                  transform={`rotate(${angle.toFixed(2)} ${place.say.x} ${place.say.baseline})`}
                >
                  {/* 말 앞에도 같은 번호(H1) */}
                  <circle
                    className={s.redBadge}
                    cx={place.say.x + 2.7}
                    cy={
                      place.say.baseline -
                      (fit.lines.length - 1) * fit.size * 1.05 -
                      fit.size * 0.34
                    }
                    r="2.7"
                  />
                  <text
                    className={s.badgeText}
                    x={place.say.x + 2.7}
                    y={
                      place.say.baseline -
                      (fit.lines.length - 1) * fit.size * 1.05 -
                      fit.size * 0.34
                    }
                    dy=".35em"
                    textAnchor="middle"
                  >
                    {number}
                  </text>
                  {/* 옅은 흰 바탕 — 학생 획과 인쇄 줄이 빨간 글자를 가르지 않게 */}
                  {fit.lines.map((line, k) => (
                    <rect
                      key={`bg-${k}`}
                      className={s.sayBacking}
                      x={place.say!.x + SCAN_SAY_BADGE_MM - 0.8}
                      y={
                        place.say!.baseline -
                        (fit.lines.length - 1 - k) * fit.size * 1.05 -
                        fit.size * 0.86
                      }
                      width={scanSayWidth(line, fit.size) + 1.6}
                      height={fit.size * 1.06}
                      rx="1.2"
                    />
                  ))}
                  <text
                    className={s.placedMarkup}
                    style={{ fontSize: `${fit.size.toFixed(1)}px` }}
                  >
                    {fit.lines.map((line, k) => (
                      <tspan
                        key={k}
                        x={place.say!.x + SCAN_SAY_BADGE_MM}
                        y={
                          place.say!.baseline -
                          (fit.lines.length - 1 - k) * fit.size * 1.05
                        }
                      >
                        {line}
                      </tspan>
                    ))}
                  </text>
                </g>
              ) : null}
              {place.underline.map((u, k) => (
                <path
                  key={k}
                  className={s.redWave}
                  d={wavyPath(u.x0, u.y0, u.x1, u.y1)}
                />
              ))}
              <circle
                className={s.redBadge}
                cx={place.badge.x}
                cy={place.badge.y}
                r="2.9"
              />
              <text
                className={s.badgeText}
                x={place.badge.x}
                y={place.badge.y}
                dy=".35em"
                textAnchor="middle"
              >
                {badge ?? number}
              </text>
            </g>
          );
        }),
      )}
      {marks.map(({ slotId, number, draft, says = [], places = [] }) => {
        const points = slots.get(slotId);
        if (!points || !says.length || places.some(Boolean)) return null;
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
      {marks.map(({ slotId, number, draft, places = [] }) => {
        const points = slots.get(slotId);
        // 자리를 잰 칸은 칸 테두리 대신 글줄 밑줄과 줄 끝 번호로 짚는다.
        if (!points || places.some(Boolean)) return null;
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
      {highlight.map((slotId) => {
        const points = slots.get(slotId);
        return points ? (
          <polygon
            key={`look-${slotId}`}
            className={s.lookSlot}
            points={points.map((p) => `${p.x},${p.y}`).join(" ")}
          />
        ) : null;
      })}
      <ScanVerdictMarks
        grades={grades}
        slots={slots}
        spots={spots.filter((spot) => spot.page === photo.page)}
      />
    </svg>
  );
}
