/**
 * 그림이 있는 문항의 «같은 문항» 열쇠에 넣는 그림의 내용(총괄 2026-12-24 — HC20201 벤 그림 문항이 막혔다).
 *
 * 발문이 «그림과 같이»뿐이고 수나 원소가 그림에만 있으면, 발문만 보는 열쇠(`more.ts` 의 exact · scaled · shape)는
 * 그림이 다른 문항도 같은 문항으로 막는다. 그래서 그림을 거꾸로 읽은 내용을 열쇠에 붙인다. 그림의 크기 · 자리 · 색처럼
 * 내용이 아닌 것은 넣지 않는다 — 인쇄되는 스펙을 그림의 검산(`readGraph`)과 같은 길로 읽는다.
 *
 * - 벤: 전체집합 · 집합 이름(모음) · 칸마다의 원소(모음) · 빗금 칸 · 두 원의 자리. 집합 이름을 맞바꾼 그림은 같다.
 * - 대응: 집합 이름(모음) · 집합마다의 원소(모음) · 화살표(원소 이름의 짝). 원소를 적은 차례는 지운다.
 * - 그 밖: 축의 수 · 점의 좌표 · 이름 · 도형의 길이(`readGraph` 가 읽는 것).
 *
 * 읽지 못하는 그림은 빈 글이다 — 지금처럼 발문만으로 견준다.
 */
import { readGraph } from "./graph";
import { isLine } from "./lineCheck";
import { isMapping, readMapping } from "./mapping";
import { isShape } from "./shapeCheck";
import { isVenn, readVenn } from "./venn";

const sorted = <T>(list: readonly T[]) => [...list].sort();
function perms(n: number): number[][] {
  if (n <= 1) return [[0].slice(0, n)];
  return perms(n - 1).flatMap((p) =>
    Array.from({ length: n }, (_, i) => [
      ...p.slice(0, i),
      n - 1,
      ...p.slice(i),
    ]),
  );
}

function vennKey(spec: unknown): string {
  const v = readVenn(spec).venn;
  // 집합 이름을 자리표(#0, #1, …)로 바꾼 꼴 가운데 가장 작은 것 — 이름을 맞바꾼 그림이 같아진다.
  const forms = perms(v.sets.length).map((p) => {
    const ph = new Map(v.sets.map((name, i) => [name, `#${p[i]}`]));
    const cell = (key: string) =>
      sorted(key ? key.split(",").map((n) => ph.get(n) ?? n) : []).join(",");
    return JSON.stringify({
      layout: v.layout,
      ...(v.layout === "inside" && { inner: ph.get(v.sets[1]!) }),
      cells: sorted(
        Object.entries(v.cells).map(
          ([k, items]) => `${cell(k)}=${sorted(items).join(",")}`,
        ),
      ),
      shaded: sorted(v.shaded.map(cell)),
    });
  });
  return JSON.stringify({
    venn: sorted(forms)[0],
    universe: v.universe,
    names: sorted(v.sets),
  });
}

function mappingKey(spec: unknown): string {
  const m = readMapping(spec).mapping;
  return JSON.stringify({
    map: m.sets.map((s) => sorted(s.items)),
    names: sorted(m.sets.map((s) => s.name)),
    arrows: sorted(
      m.arrows.map(
        ([k, i, j]) => `${k}:${m.sets[k]!.items[i]}>${m.sets[k + 1]!.items[j]}`,
      ),
    ),
  });
}

export function figureKey(figure: unknown): string {
  try {
    if (isVenn(figure)) return vennKey(figure);
    if (isMapping(figure)) return mappingKey(figure);
    const g = readGraph(figure);
    return JSON.stringify({
      x: g.x,
      y: g.y,
      marks: g.marks,
      hollow: g.hollow,
      names: sorted(g.names),
      sides: g.sides,
      points: g.points,
      ...(g.spans && { spans: g.spans }),
    });
  } catch {
    return "";
  }
}

/**
 * «같은 발문» 열쇠 — 견주는 글(`normalizeTaskText` 를 거친 발문 등) 뒤에, 그림이 있으면 그림의 내용을 붙인다.
 * 유형 안의 중복 검사(`family.ts`) · 공용 검사(`scripts/qa/high-items/courseChecks.ts`) · 내보내기의 겹침 셈 · 시험이 이 하나를
 * 쓴다. 그림이 없거나 읽지 못하는 문항은 글 그대로다(전과 같다).
 */
export function stemWithFigure(
  text: string,
  figure: unknown,
  choiceFigures?: readonly unknown[],
): string {
  const fig = figure ? figureKey(figure) : "";
  // 보기마다 그림인 문항은 보기 글(«[그림]»)이 같아도 보기 그림이 다르면 다른 문항이다(보기 차례째 본다).
  return (
    text +
    (fig && `§그림${fig}`) +
    (choiceFigures?.length
      ? `§보기그림${choiceFigures.map(choiceFigureKey).join("|")}`
      : "")
  );
}

type Pt = readonly [number, number];
type RawPlot = {
  axes?: false;
  curves?: { coefficients: number[]; domain: Pt }[];
  segments?: { from: Pt; to: Pt; dashed?: boolean; strokeWidth?: number }[];
  polygons?: { points: Pt[] }[];
  circles?: { center: Pt; radius: number }[];
  points?: { at: Pt; open?: boolean }[];
};
const r6 = (v: number) => Math.round(v * 1e6) / 1e6;
const pt = (p: Pt) => `${r6(p[0])},${r6(p[1])}`;

/**
 * 보기 그림 하나의 내용(`HighCase.choiceFigures`). 보기 그래프는 축의 수가 없어도 그래프 자체가 다르므로, `figureKey` 에
 * 그린 것 — 곡선(계수 · 그린 범위) · 선분(양 끝, 방향은 지운다) · 점선 · 도형 · 원 · 점(빈 점) — 을 자료 좌표로 더한다.
 * 지면의 크기 · 보이는 범위(`xRange` · `yRange`) · 이름표의 자리는 넣지 않는다. 좌표 그래프가 아닌 그림은 `figureKey` 그대로.
 * 읽지 못하면 빈 글이다.
 */
export function choiceFigureKey(figure: unknown): string {
  const base = figureKey(figure);
  if (
    !base ||
    isVenn(figure) ||
    isMapping(figure) ||
    isShape(figure) ||
    isLine(figure)
  )
    return base;
  const s = figure as RawPlot;
  const segment = (a: Pt, b: Pt) => sorted([pt(a), pt(b)]).join(">");
  const lines = (s.segments ?? []).filter((g) => g.strokeWidth === undefined);
  return JSON.stringify({
    base,
    axes: s.axes !== false,
    curves: sorted(
      (s.curves ?? []).map(
        (c) => `${c.coefficients.map(r6).join(",")}@${pt(c.domain)}`,
      ),
    ),
    lines: sorted(
      lines.filter((g) => !g.dashed).map((g) => segment(g.from, g.to)),
    ),
    dashed: sorted(
      lines.filter((g) => g.dashed).map((g) => segment(g.from, g.to)),
    ),
    polygons: sorted((s.polygons ?? []).map((p) => p.points.map(pt).join(" "))),
    circles: sorted(
      (s.circles ?? []).map((c) => `${pt(c.center)}r${r6(c.radius)}`),
    ),
    points: sorted(
      (s.points ?? []).map((p) => `${pt(p.at)}${p.open ? "o" : ""}`),
    ),
  });
}
