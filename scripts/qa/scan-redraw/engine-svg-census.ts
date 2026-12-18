/**
 * 엔진 SVG 전수 — 첫 묶음 검수(2026-12-17)가 짚은 **엔진 전체 결함 둘**을 문제은행의 `figure_svg` 전부에서 센다. 고치지 않는다.
 *
 *   npx tsx --env-file=<.env> scripts/qa/scan-redraw/engine-svg-census.ts      → 표(갈래별 수 · 본보기 코드 몇 개)
 *
 * ① 화살촉 밖으로 비어져 나온 선(HGE0206-A05 · J20409-A70) — 축선이 촉의 **끝점까지** 가고 선 끝이 평평(butt)해서,
 *    촉이 선 굵기보다 좁아지는 끝 근처에서 선의 두 모서리가 촉 밖으로 네모나게 나온다.
 *    잰다: 칠한 세모(촉)마다 그 축을 따라 들어온 선 끝을 찾아, 선 끝(모자 포함)이 놓인 자리에서 촉의 반폭보다
 *    선의 반폭이 얼마나 넓은지(«비어져 나온 폭», SVG 단위). 화살 표지(`<marker>`)는 따로 센다.
 * ② 조판 안 된 한글(J10507-A64) — 경로(글리프)로 바뀌지 않고 `<text>` 로 남은 한글. 지정 글꼴(Cambria Math …)에
 *    한글이 없어 대체 글꼴로 찍힌다. 자모만(ㄱ ㄴ …)인 라벨과 음절(가 ~ 힣)이 든 글을 갈라 센다.
 *
 * 못 잡는 것: 열린 꺾쇠(칠하지 않은 V) 화살 · 호(arc) 끝의 화살 방향(현의 방향으로 어림 — 어긋나면 안 센다) · 바깥 CSS.
 * 읽기만 한다(`SET TRANSACTION READ ONLY`). 출력에는 수와 문항 코드만 — DB 주소 · 값을 찍지 않는다.
 */
import { PrismaClient } from "@prisma/client";

type Pt = [number, number];
type Affine = [number, number, number, number, number, number]; // a b c d e f

const IDENTITY: Affine = [1, 0, 0, 1, 0, 0];
const mul = (m: Affine, n: Affine): Affine => [
  m[0] * n[0] + m[2] * n[1],
  m[1] * n[0] + m[3] * n[1],
  m[0] * n[2] + m[2] * n[3],
  m[1] * n[2] + m[3] * n[3],
  m[0] * n[4] + m[2] * n[5] + m[4],
  m[1] * n[4] + m[3] * n[5] + m[5],
];
const apply = (m: Affine, [x, y]: Pt): Pt => [
  m[0] * x + m[2] * y + m[4],
  m[1] * x + m[3] * y + m[5],
];

function parseTransform(value: string | undefined): Affine {
  let out = IDENTITY;
  if (!value) return out;
  for (const m of value.matchAll(
    /(matrix|translate|scale|rotate)\s*\(([^)]*)\)/g,
  )) {
    const v = m[2]!
      .split(/[\s,]+/)
      .filter(Boolean)
      .map(Number);
    let t: Affine = IDENTITY;
    if (m[1] === "matrix" && v.length === 6) t = v as Affine;
    else if (m[1] === "translate") t = [1, 0, 0, 1, v[0] ?? 0, v[1] ?? 0];
    else if (m[1] === "scale") t = [v[0] ?? 1, 0, 0, v[1] ?? v[0] ?? 1, 0, 0];
    else if (m[1] === "rotate") {
      const r = ((v[0] ?? 0) * Math.PI) / 180;
      const [cx, cy] = [v[1] ?? 0, v[2] ?? 0];
      const rot: Affine = [
        Math.cos(r),
        Math.sin(r),
        -Math.sin(r),
        Math.cos(r),
        0,
        0,
      ];
      t = mul(mul([1, 0, 0, 1, cx, cy], rot), [1, 0, 0, 1, -cx, -cy]);
    }
    out = mul(out, t);
  }
  return out;
}

function attrs(raw: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const m of raw.matchAll(/([\w:-]+)\s*=\s*"([^"]*)"/g))
    out[m[1]!] = m[2]!;
  // style="stroke-width:2;fill:none" 도 속성처럼 읽는다
  if (out.style)
    for (const part of out.style.split(";")) {
      const [k, v] = part.split(":").map((s) => s?.trim());
      if (k && v) out[k] = v;
    }
  return out;
}

interface Stroke {
  /** 끝점 · 그 끝으로 나가는 방향(단위) */
  end: Pt;
  dir: Pt;
  width: number;
  cap: string;
}
interface Triangle {
  pts: [Pt, Pt, Pt];
}

const none = (v: string | undefined) =>
  v === undefined || v === "none" || v === "transparent";
const white = (v: string | undefined) =>
  !!v && /^(#fff(fff)?|white|rgb\(255,\s*255,\s*255\))$/i.test(v);
const norm = ([x, y]: Pt): Pt => {
  const l = Math.hypot(x, y);
  return l ? [x / l, y / l] : [0, 0];
};

/** path d 의 하위 경로마다 첫 · 끝 점과 바깥을 향한 방향. 꼭짓점 셋으로 닫힌 하위 경로는 세모로도 돌려준다. */
function pathPieces(d: string): {
  ends: Array<{ end: Pt; dir: Pt }>;
  closedTriangles: Pt[][];
} {
  const tokens = d.match(/[a-zA-Z]|-?(?:\d*\.\d+|\d+\.?)(?:e[-+]?\d+)?/g) ?? [];
  const ends: Array<{ end: Pt; dir: Pt }> = [];
  const closedTriangles: Pt[][] = [];
  let i = 0;
  let cmd = "";
  let cur: Pt = [0, 0];
  let start: Pt = [0, 0];
  let sub: Pt[] = [];
  let firstDir: Pt | null = null;
  let lastDir: Pt | null = null;
  let straight = true;
  const num = () => Number(tokens[i++]);
  const flush = (closed: boolean) => {
    if (sub.length >= 2 && !closed && firstDir && lastDir) {
      ends.push({ end: sub[0]!, dir: [-firstDir[0], -firstDir[1]] });
      ends.push({ end: sub[sub.length - 1]!, dir: lastDir });
    }
    if (closed && straight) {
      const uniq = sub.filter(
        (p, k) =>
          k === 0 ||
          Math.hypot(p[0] - sub[k - 1]![0], p[1] - sub[k - 1]![1]) > 1e-6,
      );
      if (
        uniq.length > 1 &&
        Math.hypot(
          uniq[0]![0] - uniq.at(-1)![0],
          uniq[0]![1] - uniq.at(-1)![1],
        ) < 1e-6
      )
        uniq.pop();
      if (uniq.length === 3) closedTriangles.push(uniq);
    }
    sub = [];
    firstDir = null;
    lastDir = null;
    straight = true;
  };
  const seg = (to: Pt, tangentFrom: Pt) => {
    const dir = norm([to[0] - tangentFrom[0], to[1] - tangentFrom[1]]);
    if (!firstDir) firstDir = norm([to[0] - cur[0], to[1] - cur[1]]);
    lastDir = dir;
    sub.push(to);
    cur = to;
  };
  while (i < tokens.length) {
    if (/[a-zA-Z]/.test(tokens[i]!)) cmd = tokens[i++]!;
    const rel = cmd === cmd.toLowerCase();
    const C = cmd.toUpperCase();
    const at = (x: number, y: number): Pt =>
      rel ? [cur[0] + x, cur[1] + y] : [x, y];
    if (C === "M") {
      if (sub.length) flush(false);
      cur = at(num(), num());
      start = cur;
      sub = [cur];
      cmd = rel ? "l" : "L";
    } else if (C === "L") seg(at(num(), num()), cur);
    else if (C === "H") {
      const x = num();
      seg([rel ? cur[0] + x : x, cur[1]], cur);
    } else if (C === "V") {
      const y = num();
      seg([cur[0], rel ? cur[1] + y : y], cur);
    } else if (C === "C") {
      const c1 = at(num(), num());
      const c2 = at(num(), num());
      const to = at(num(), num());
      if (!firstDir) firstDir = norm([c1[0] - cur[0], c1[1] - cur[1]]);
      straight = false;
      seg(to, c2);
    } else if (C === "Q") {
      const c1 = at(num(), num());
      const to = at(num(), num());
      if (!firstDir) firstDir = norm([c1[0] - cur[0], c1[1] - cur[1]]);
      straight = false;
      seg(to, c1);
    } else if (C === "S" || C === "T") {
      const n = C === "S" ? 4 : 2;
      const v = Array.from({ length: n }, () => num());
      straight = false;
      seg(at(v[n - 2]!, v[n - 1]!), C === "S" ? at(v[0]!, v[1]!) : cur);
    } else if (C === "A") {
      i += 5;
      straight = false;
      seg(at(num(), num()), cur); // 현의 방향으로 어림
    } else if (C === "Z") {
      cur = start;
      sub.push(start);
      flush(true);
      cmd = "";
    } else i += 1; // 모르는 토큰은 건너뛴다
  }
  if (sub.length) flush(false);
  return { ends, closedTriangles };
}

const SKIP_CONTAINERS = new Set([
  "defs",
  "marker",
  "clipPath",
  "mask",
  "symbol",
  "title",
  "desc",
  "style",
]);

/** 칠한 세모와 선 끝을 모은다(변환을 따라 바깥 좌표로). MathJax 글리프 · 라벨 묶음 안은 건너뛴다. */
function collect(svg: string): { strokes: Stroke[]; triangles: Triangle[] } {
  const strokes: Stroke[] = [];
  const triangles: Triangle[] = [];
  const stack: Array<{
    tag: string;
    m: Affine;
    style: Record<string, string>;
    skip: boolean;
  }> = [{ tag: "#root", m: IDENTITY, style: {}, skip: false }];
  for (const t of svg.matchAll(/<(\/?)([a-zA-Z][\w:-]*)([^>]*?)(\/?)>/g)) {
    const [, closing, tag, raw, selfClose] = t;
    if (closing) {
      while (stack.length > 1) if (stack.pop()!.tag === tag) break;
      continue;
    }
    const parent = stack.at(-1)!;
    const a = attrs(raw!);
    const m = mul(parent.m, parseTransform(a.transform));
    const style = { ...parent.style };
    for (const k of [
      "stroke",
      "stroke-width",
      "stroke-linecap",
      "fill",
      "opacity",
      "display",
      "visibility",
    ])
      if (a[k] !== undefined) style[k] = a[k]!;
    const skip =
      parent.skip ||
      SKIP_CONTAINERS.has(tag!) ||
      "data-label" in a ||
      "data-mml-node" in a ||
      "data-c" in a ||
      style.display === "none" ||
      style.visibility === "hidden" ||
      style.opacity === "0";
    if (
      !selfClose &&
      ![
        "line",
        "polygon",
        "polyline",
        "path",
        "circle",
        "rect",
        "ellipse",
        "use",
        "image",
        "tspan",
        "text",
      ].includes(tag!)
    )
      stack.push({ tag: tag!, m, style, skip });
    else if (!selfClose && (tag === "text" || tag === "tspan"))
      stack.push({ tag: tag!, m, style, skip: true });
    if (skip) continue;
    const scale = Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) || 1;
    const width = Number(style["stroke-width"] ?? 1) * scale;
    const stroked = !none(style.stroke) && !white(style.stroke) && width > 0;
    const filled =
      style.fill === undefined ? true : !none(style.fill) && !white(style.fill);
    const cap = style["stroke-linecap"] ?? "butt";
    const pushEnds = (pts: Pt[]) => {
      if (!stroked || pts.length < 2) return;
      const p = pts.map((q) => apply(m, q));
      const first = norm([p[0]![0] - p[1]![0], p[0]![1] - p[1]![1]]);
      const last = norm([
        p.at(-1)![0] - p.at(-2)![0],
        p.at(-1)![1] - p.at(-2)![1],
      ]);
      strokes.push(
        { end: p[0]!, dir: first, width, cap },
        { end: p.at(-1)!, dir: last, width, cap },
      );
    };
    if (tag === "line")
      pushEnds([
        [+(a.x1 ?? 0), +(a.y1 ?? 0)],
        [+(a.x2 ?? 0), +(a.y2 ?? 0)],
      ]);
    else if (tag === "polyline" || tag === "polygon") {
      const nums = (a.points ?? "")
        .split(/[\s,]+/)
        .filter(Boolean)
        .map(Number);
      const pts: Pt[] = [];
      for (let k = 0; k + 1 < nums.length; k += 2)
        pts.push([nums[k]!, nums[k + 1]!]);
      if (tag === "polyline") pushEnds(pts);
      else {
        if (
          pts.length === 4 &&
          Math.hypot(pts[0]![0] - pts[3]![0], pts[0]![1] - pts[3]![1]) < 1e-6
        )
          pts.pop();
        if (pts.length === 3 && filled)
          triangles.push({ pts: pts.map((q) => apply(m, q)) as [Pt, Pt, Pt] });
      }
    } else if (tag === "path" && a.d) {
      const { ends, closedTriangles } = pathPieces(a.d);
      if (stroked)
        for (const e of ends) {
          const p = apply(m, e.end);
          const ahead = apply(m, [e.end[0] + e.dir[0], e.end[1] + e.dir[1]]);
          strokes.push({
            end: p,
            dir: norm([ahead[0] - p[0], ahead[1] - p[1]]),
            width,
            cap,
          });
        }
      if (filled)
        for (const tri of closedTriangles)
          triangles.push({ pts: tri.map((q) => apply(m, q)) as [Pt, Pt, Pt] });
    }
  }
  return { strokes, triangles };
}

export interface ArrowFinding {
  /** 화살촉 꼴(작고 뾰족한 이등변 칠한 세모) 수 — 축선이 촉에 닿았는지와 상관없이 */
  heads: number;
  /** 촉 수(칠한 세모 가운데 그 축으로 선이 들어온 것) */
  arrows: number;
  /** 비어져 나온 폭이 가장 큰 값(SVG 단위 · 0 이하면 촉 안) */
  worst: number;
  /** 비어져 나온 폭이 문턱을 넘은 촉 수 */
  over: number;
}

/** 화살촉 길이의 상한(SVG 단위) — 엔진 촉은 5 ~ 12 단위다(graph-1 8 · 초등 7). 이보다 크면 도형의 세모로 본다. */
export const ARROW_MAX_UNITS = 24;

/** 비어져 나온 폭 문턱(SVG 단위) — 선 반폭이 촉 반폭보다 이만큼 넓으면 센다. */
export const OVERSHOOT_UNITS = 0.25;

/**
 * 촉마다: 꼭짓점 하나(끝)와 맞은편 밑변의 가운데로 축을 잡는다(이등변에 가까운 세모만 — 화살촉 꼴).
 * 그 축을 따라 바깥으로 나가는 선 끝이 축 위 · 촉 안(끝 앞 선 굵기만큼까지)에 있으면 그 화살의 축선이다.
 * 끝에서 거리 t(선 끝 · 모자 포함)인 자리의 촉 반폭 = t · tan(반각). 선의 반폭이 그보다 넓으면 그만큼 비어져 나온다
 * (둥근 모자는 반원이라 t · sin(반각) 과 견준다).
 */
export function arrowOvershoots(
  svg: string,
  threshold = OVERSHOOT_UNITS,
): ArrowFinding {
  const { strokes, triangles } = collect(svg);
  let arrows = 0;
  let heads = 0;
  let worst = -Infinity;
  let over = 0;
  for (const { pts } of triangles) {
    // 끝 = 가장 짧은 변의 맞은편 꼭짓점
    const sides = [0, 1, 2].map((k) => {
      const p = pts[(k + 1) % 3]!;
      const q = pts[(k + 2) % 3]!;
      return Math.hypot(p[0] - q[0], p[1] - q[1]);
    });
    const k = sides.indexOf(Math.min(...sides));
    const tip = pts[k]!;
    const b1 = pts[(k + 1) % 3]!;
    const b2 = pts[(k + 2) % 3]!;
    const s1 = Math.hypot(tip[0] - b1[0], tip[1] - b1[1]);
    const s2 = Math.hypot(tip[0] - b2[0], tip[1] - b2[1]);
    if (Math.abs(s1 - s2) > 0.15 * Math.max(s1, s2)) continue; // 이등변이 아니면 화살촉이 아니다
    const base: Pt = [(b1[0] + b2[0]) / 2, (b1[1] + b2[1]) / 2];
    const length = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
    const half = sides[k]! / 2;
    // 화살촉 꼴만: 작고(끝 ~ 밑변 24 단위 이하) 뾰족하다(길이 ≥ 반폭 1.2배). 칠한 삼각형 도형 · 높이선은 여기서 빠진다
    if (
      length < 1 ||
      length > ARROW_MAX_UNITS ||
      half <= 0 ||
      length < half * 1.2
    )
      continue;
    heads += 1;
    const u = norm([tip[0] - base[0], tip[1] - base[1]]);
    const tan = half / length;
    const sin = half / Math.hypot(half, length);
    let found = -Infinity;
    for (const s of strokes) {
      if (s.dir[0] * u[0] + s.dir[1] * u[1] < 0.97) continue; // 축을 따라 끝 쪽으로 나가는 선만
      const rel: Pt = [tip[0] - s.end[0], tip[1] - s.end[1]];
      const t = rel[0] * u[0] + rel[1] * u[1]; // 끝에서 뒤로 잰 거리(음수면 끝을 지났다)
      const off = Math.abs(rel[0] * -u[1] + rel[1] * u[0]);
      if (off > Math.max(0.6, s.width / 2) || t < -s.width || t > length + 0.5)
        continue;
      const r = s.width / 2;
      const amount =
        s.cap === "round"
          ? r - Math.max(t, 0) * sin
          : r - Math.max(t - (s.cap === "square" ? r : 0), 0) * tan;
      found = Math.max(found, t < 0 ? Math.max(amount, r) : amount);
    }
    if (found === -Infinity) continue;
    arrows += 1;
    worst = Math.max(worst, found);
    if (found > threshold) over += 1;
  }
  return { heads, arrows, worst: arrows ? worst : 0, over };
}

/** `<marker>` 를 쓰는 화살 — 수만 센다(따로 눈으로 본다). */
export function markerUses(svg: string): number {
  return (svg.match(/marker-(?:end|start|mid)\s*=\s*"url\(/g) ?? []).length;
}

const HANGUL = /[\uAC00-\uD7A3\u3131-\u318E\u1100-\u11FF]/;
const SYLLABLE = /[\uAC00-\uD7A3]/;

export interface HangulFinding {
  /** 보이는 `<text>` 가운데 한글이 든 것 */
  texts: string[];
  /** 그 가운데 자모만(ㄱ ㄴ …)인 것 */
  jamoOnly: number;
  /** 그 `<text>` 들이 지정한 글꼴(대체 글꼴로 찍히는지 보려고) */
  fonts: string[];
}

/** 경로로 바뀌지 않은 한글 `<text>`(정의 · 숨김 안은 뺀다). */
export function hangulTexts(svg: string): HangulFinding {
  const body = svg.replace(
    /<(defs|title|desc|style|metadata)\b[\s\S]*?<\/\1>/g,
    "",
  );
  const texts: string[] = [];
  const fonts = new Set<string>();
  let jamoOnly = 0;
  for (const m of body.matchAll(/<text\b([^>]*)>([\s\S]*?)<\/text>/g)) {
    const a = attrs(m[1]!);
    if (none(a.fill) && a.fill !== undefined) continue;
    if (a.opacity === "0" || a.display === "none" || a.visibility === "hidden")
      continue;
    const text = m[2]!
      .replace(/<[^>]*>/g, "")
      .replace(/&[a-z#0-9]+;/gi, " ")
      .trim();
    if (!HANGUL.test(text)) continue;
    texts.push(text);
    if (!SYLLABLE.test(text)) jamoOnly += 1;
    fonts.add((a["font-family"] ?? "(없음)").replace(/\s+/g, " "));
  }
  return { texts, jamoOnly, fonts: [...fonts] };
}

// ── 운영 전수(읽기 전용) ───────────────────────────────────────────────────────

interface Row {
  id: string;
  code: string | null;
  source: string;
  grade: string;
  open: boolean;
  svg: string;
}

async function main() {
  const prisma = new PrismaClient();
  const started = Date.now();
  const groups = new Map<
    string,
    {
      n: number;
      open: number;
      heads: number;
      arrows: number;
      arrowOver: number;
      arrowOverOpen: number;
      marker: number;
      hangul: number;
      hangulOpen: number;
      jamoFig: number;
      syllableFig: number;
    }
  >();
  const examples = {
    arrow: [] as Array<[number, string]>,
    jamo: [] as string[],
    syllable: [] as string[],
    marker: [] as string[],
  };
  const fontTally = new Map<string, number>();
  /** 한글 <text> 의 지정 글꼴 갈래 — 그림 수(갈래별) · 본보기 */
  const fontClass = (f: string) =>
    /Cambria Math|HancomEQN/.test(f)
      ? "MathJax 라벨 글꼴"
      : /Batang/.test(f)
        ? "Batang"
        : f === "(없음)"
          ? "지정 없음"
          : "그 밖";
  const byFont = new Map<string, Map<string, number>>();
  const fontExamples = new Map<string, string[]>();
  const worstBuckets = { "0.25~0.5": 0, "0.5~1": 0, "1 이상": 0 };
  let total = 0;
  try {
    let after = "00000000-0000-0000-0000-000000000000";
    for (;;) {
      const rows = await prisma.$transaction(
        async (tx) => {
          await tx.$executeRawUnsafe("SET TRANSACTION READ ONLY");
          return tx.$queryRawUnsafe<Row[]>(
            `SELECT p.id::text AS id, p.problem_code AS code, p.source::text AS source, u.grade AS grade,
                  p.direct_use_allowed AS open, p.figure_svg AS svg
             FROM problem p JOIN unit u ON u.id = p.unit_id
            WHERE p.figure_svg IS NOT NULL AND p.figure_svg <> '' AND p.id > $1::uuid
            ORDER BY p.id LIMIT 400`,
            after,
          );
        },
        { timeout: 120000 },
      );
      if (!rows.length) break;
      after = rows.at(-1)!.id;
      for (const row of rows) {
        total += 1;
        const key = `${row.source} · ${row.grade}`;
        const g = groups.get(key) ?? {
          n: 0,
          open: 0,
          heads: 0,
          arrows: 0,
          arrowOver: 0,
          arrowOverOpen: 0,
          marker: 0,
          hangul: 0,
          hangulOpen: 0,
          jamoFig: 0,
          syllableFig: 0,
        };
        groups.set(key, g);
        g.n += 1;
        if (row.open) g.open += 1;
        const arrow = arrowOvershoots(row.svg);
        if (arrow.heads) g.heads += 1;
        if (arrow.arrows) g.arrows += 1;
        if (arrow.over) {
          g.arrowOver += 1;
          if (row.open) g.arrowOverOpen += 1;
          if (arrow.worst >= 1) worstBuckets["1 이상"] += 1;
          else if (arrow.worst >= 0.5) worstBuckets["0.5~1"] += 1;
          else worstBuckets["0.25~0.5"] += 1;
          examples.arrow.push([arrow.worst, row.code ?? row.id.slice(0, 8)]);
        }
        if (markerUses(row.svg)) {
          g.marker += 1;
          examples.marker.push(row.code ?? row.id.slice(0, 8));
        }
        const hangul = hangulTexts(row.svg);
        if (hangul.texts.length) {
          g.hangul += 1;
          if (row.open) g.hangulOpen += 1;
          const jamo = hangul.jamoOnly > 0;
          const syllable = hangul.texts.length > hangul.jamoOnly;
          if (jamo) {
            g.jamoFig += 1;
            if (examples.jamo.length < 8)
              examples.jamo.push(row.code ?? row.id.slice(0, 8));
          }
          if (syllable) {
            g.syllableFig += 1;
            if (examples.syllable.length < 8)
              examples.syllable.push(row.code ?? row.id.slice(0, 8));
          }
          for (const f of hangul.fonts)
            fontTally.set(f, (fontTally.get(f) ?? 0) + 1);
          for (const cls of new Set(hangul.fonts.map(fontClass))) {
            const m = byFont.get(cls) ?? new Map<string, number>();
            byFont.set(cls, m);
            m.set(key, (m.get(key) ?? 0) + 1);
            const ex = fontExamples.get(cls) ?? [];
            fontExamples.set(cls, ex);
            if (ex.length < 6) ex.push(row.code ?? row.id.slice(0, 8));
          }
        }
      }
    }
  } finally {
    await prisma.$disconnect();
  }
  console.log(`엔진 SVG ${total}행 · 읽기 전용 · ${Date.now() - started}ms\n`);
  console.log(
    "갈래(출처 · 학년) | 그림 | 출제 열림 | 촉 꼴 세모 | 축선이 촉에 든 그림 | 비어져 나옴 | (열림) | marker | 한글 <text> | (열림) | 자모 | 음절",
  );
  const sum = {
    n: 0,
    open: 0,
    heads: 0,
    arrows: 0,
    arrowOver: 0,
    arrowOverOpen: 0,
    marker: 0,
    hangul: 0,
    hangulOpen: 0,
    jamoFig: 0,
    syllableFig: 0,
  };
  for (const [key, g] of [...groups].sort((a, b) =>
    a[0].localeCompare(b[0], "ko"),
  )) {
    console.log(
      `${key} | ${g.n} | ${g.open} | ${g.heads} | ${g.arrows} | ${g.arrowOver} | ${g.arrowOverOpen} | ${g.marker} | ${g.hangul} | ${g.hangulOpen} | ${g.jamoFig} | ${g.syllableFig}`,
    );
    for (const k of Object.keys(sum) as Array<keyof typeof sum>) sum[k] += g[k];
  }
  console.log(
    `합계 | ${sum.n} | ${sum.open} | ${sum.heads} | ${sum.arrows} | ${sum.arrowOver} | ${sum.arrowOverOpen} | ${sum.marker} | ${sum.hangul} | ${sum.hangulOpen} | ${sum.jamoFig} | ${sum.syllableFig}`,
  );
  console.log(
    `\n비어져 나온 폭(그림마다 가장 큰 값): ${Object.entries(worstBuckets)
      .map(([k, v]) => `${k} ${v}`)
      .join(" · ")}`,
  );
  console.log(
    `본보기(폭 큰 차례): ${examples.arrow
      .sort((a, b) => b[0] - a[0])
      .slice(0, 8)
      .map(([w, c]) => `${c}(${w.toFixed(2)})`)
      .join(" · ")}`,
  );
  console.log(`marker 본보기: ${examples.marker.slice(0, 8).join(" · ")}`);
  console.log(
    `한글 <text> 글꼴: ${[...fontTally]
      .sort((a, b) => b[1] - a[1])
      .map(([f, n]) => `${f} ${n}`)
      .join(" · ")}`,
  );
  for (const [cls, m] of byFont)
    console.log(
      `한글 <text> · ${cls}: 그림 ${[...m.values()].reduce((a, b) => a + b, 0)} — ${[...m].map(([k, v]) => `${k} ${v}`).join(" · ")} · 본보기 ${fontExamples.get(cls)!.join(" · ")}`,
    );
  console.log(`자모 본보기: ${examples.jamo.join(" · ")}`);
  console.log(`음절 본보기: ${examples.syllable.join(" · ")}`);
}

if (
  process.argv[1] &&
  /scan-redraw[\\/]engine-svg-census\.ts$/.test(process.argv[1])
)
  main().catch((error) => {
    // 접속 오류 글에 주소가 실릴 수 있다 — 지운다
    const message = error instanceof Error ? error.message : String(error);
    console.error(
      message
        .replace(/postgres(?:ql)?:\/\/\S+/gi, "<DB>")
        .replace(/`[^`]*:\d+`/g, "<DB>"),
    );
    process.exitCode = 1;
  });
