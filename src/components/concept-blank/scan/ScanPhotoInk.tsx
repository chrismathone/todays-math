import type { ScanSubmissionView } from "@/contracts/conceptBlankScanApi.contract";
import type { ScanNotePlace } from "@/contracts/conceptBlankScanMarkup.contract";
import {
  layoutScanPenSays,
  SCAN_SAY_BADGE_MM,
  SCAN_SAY_LEAD_MM,
  scanBadgeShape,
  scanSayWidth,
  scanUnderlineShape,
  wrapScanSay,
} from "@/lib/concept-blank/scan/sayLayout";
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
  // 자리를 잰 말들 — 한 쪽을 한 번에 놓아 밑줄 · 번호 · 앞선 말과 겹치지 않게 한다(sayLayout.ts).
  const pens = marks.flatMap(
    ({ slotId, number, draft, says = [], places = [] }) =>
      says.flatMap((say, i) => {
        const place = places[i];
        return place
          ? [
              {
                key: `pen-${slotId}-${i}`,
                slotId,
                number,
                draft,
                say,
                place,
              },
            ]
          : [];
      }),
  );
  const penSays = layoutScanPenSays(
    pens.map(({ slotId, say, place }) => {
      const points = slots.get(slotId);
      return {
        text: say,
        spot: place.say,
        boxBottom: points ? Math.max(...points.map((p) => p.y)) : undefined,
      };
    }),
    pens.flatMap(({ place }) => [
      ...place.underline.map(scanUnderlineShape),
      scanBadgeShape(place.badge),
    ]),
  );
  return (
    <svg
      className={s.markupOverlay}
      viewBox="0 0 210 297"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      {pens.map(({ key, number, draft, place }, index) => {
        const fit = penSays[index];
        const say = place.say;
        const angle = say ? (Math.atan(say.slope) * 180) / Math.PI : 0;
        return (
          <g key={key} data-markup-pen="" data-draft={draft}>
            {/* 말을 먼저 — 밑줄과 번호가 그 위에 온다. 말은 자리의 글자 밑선에서 아래로만 자란다. */}
            {say && fit ? (
              <g
                transform={`rotate(${angle.toFixed(2)} ${say.x} ${say.baseline})`}
                data-say-size={fit.size}
              >
                {/* 말 앞에도 같은 번호(H1) */}
                <circle
                  className={s.redBadge}
                  cx={say.x + 2.7}
                  cy={say.baseline - fit.size * 0.34}
                  r="2.7"
                />
                <text
                  className={s.badgeText}
                  x={say.x + 2.7}
                  y={say.baseline - fit.size * 0.34}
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
                    x={say.x + SCAN_SAY_BADGE_MM - 0.8}
                    y={say.baseline + k * SCAN_SAY_LEAD_MM - fit.size * 0.86}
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
                      x={say.x + SCAN_SAY_BADGE_MM}
                      y={say.baseline + k * SCAN_SAY_LEAD_MM}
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
              {number}
            </text>
          </g>
        );
      })}
      {marks.map(({ slotId, number, draft, says = [], places = [] }) => {
        const points = slots.get(slotId);
        if (!points || !says.length || places.some(Boolean)) return null;
        const left = Math.min(...points.map((point) => point.x));
        const right = Math.max(...points.map((point) => point.x));
        const top = Math.min(...points.map((point) => point.y));
        const bottom = Math.max(...points.map((point) => point.y));
        const lines = says.flatMap((say, i) =>
          wrapScanSay(say, Math.max(40, right - left - 8), SAY_SIZE).map(
            (text, j) => ({
              text,
              badge: j === 0 ? (i === 0 ? number : null) : null,
            }),
          ),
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
