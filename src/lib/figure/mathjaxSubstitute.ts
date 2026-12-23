/**
 * 엔진이 낸 SVG 의 `<text data-mj="…">` 자리를 **MathJax 조각**으로 바꿔 끼운다.
 *
 * ## 왜 두 단계인가
 *
 * 배치(어느 자리에 놓을지)는 파이썬 엔진이 한다 — 도형 전체를 보고 정해야 하는 일이다.
 * 조판(어떤 모양으로 그릴지)은 MathJax 가 한다 — 그쪽이 훨씬 잘한다.
 * 그 둘을 잇는 것이 이 파일이다:
 *
 *   ① `labelMetrics()` — 스펙 안의 라벨을 모두 찾아 MathJax 로 **재서** 엔진에 넘긴다.
 *      엔진은 그 치수로 자리를 잡는다. **재는 쪽과 그리는 쪽이 같은 값**을 쓴다.
 *   ② `substituteLabels()` — 엔진이 돌려준 `<text data-mj="원문">` 을 그 자리·크기로
 *      조판한 조각으로 바꾼다.
 *
 * ⚠️ 못 바꾼 라벨은 **그대로 남는다** — 엔진이 넣어 둔 `<text>` 가 보이므로 지면이
 *    비지 않는다. 다만 그 «못 바꿈»은 **두 부류**이고 섞으면 안 된다:
 *      · `kept`       — 한글·㎠·④ 처럼 TeX 글꼴에 글리프가 **없는** 글. 정상이다.
 *      · `unresolved` — 자리를 못 읽었거나 조각이 안전 검사에 걸렸다. **결함이다.**
 *    한 통에 담으면 한글이 많은 초등 지면에서 진짜 결함이 통계 뒤에 묻힌다.
 */
import { placeLabel, typesetLabel } from "./mathjaxLabel";

/** `<text …>` 를 통째로 잡는다. 엔진이 내는 형태만 상대한다(속성 순서가 고정이다). */
// 스스로 닫는 빈 `<text …/>`(표의 빈 칸)는 잡지 않는다 — 잡으면 다음 칸의 `</text>` 까지 삼킨다.
const TEXT_RE =
  /<text\b((?:[^"'>/]|"[^"]*"|'[^']*'|\/(?!>))*)>([\s\S]*?)<\/text>/g;

function attr(tag: string, name: string): string | null {
  const m = new RegExp(`\\b${name}="([^"]*)"`).exec(tag);
  return m ? m[1]! : null;
}

/** `&quot;` 처럼 이스케이프된 것을 원문으로 되돌린다. */
function unescapeXml(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

/** 스펙 어디에 있든 라벨 글을 모두 모은다 — 손 목록을 두지 않는다. */
export function collectLabels(
  spec: unknown,
  into = new Set<string>(),
): Set<string> {
  if (!spec || typeof spec !== "object") return into;
  for (const [key, value] of Object.entries(spec as Record<string, unknown>)) {
    if (typeof value === "string") {
      if (key === "label" || key === "text") into.add(value);
    } else if (value && typeof value === "object") {
      collectLabels(value, into);
    }
  }
  // `labels: { A: "A" }` 처럼 **값 자체가 글**인 형태도 있다.
  const labels = (spec as Record<string, unknown>).labels;
  if (labels && typeof labels === "object" && !Array.isArray(labels)) {
    for (const value of Object.values(labels as Record<string, unknown>)) {
      if (typeof value === "string") into.add(value);
    }
  }
  return into;
}

/**
 * 스펙의 라벨을 MathJax 로 재서 `label_metrics` 를 붙인 **새 스펙**을 낸다.
 * 원본은 건드리지 않는다.
 */
export function withLabelMetrics(spec: unknown, includeV2 = true): unknown {
  if (!spec || typeof spec !== "object") return spec;
  const record = spec as Record<string, unknown>;
  const kind = record.version === "elem-1" ? record.kind : undefined;
  const measuredTable =
    kind === "tableStack" ||
    (kind === "table" &&
      (record.hatchColumns !== undefined ||
        record.mutedColumns !== undefined ||
        record.cellLines !== undefined ||
        record.rowHeight !== undefined ||
        record.footer !== undefined ||
        // 교과서 꼴 표(보통 굵기) — 머리 «P(0≤Z≤z)» 를 날 글자 길이로 재면 폭을 넘는다(2026-12-23, 미래엔).
        record.textWeight !== undefined ||
        // 왼쪽 라벨 · 열 묶음 라벨도 수식이면 잰 치수로 자리를 잡는다(2026-12-09, 초3 2-5).
        record.rowStartLabels !== undefined ||
        record.columnBraces !== undefined));
  let labels: Set<string>;
  // Composite labels and labels inside narrow shapes require typeset dimensions.
  if (kind === "vesselRow") labels = collectVesselLabels(record);
  else if (kind === "balance") labels = collectBalanceLabels(record);
  else if (kind === "tapeRows") labels = collectTapeLabels(record);
  else if (kind === "segmentLine") labels = collectSegmentLabels(record);
  else if (kind === "numberLine" && record.lines !== undefined)
    labels = collectNumberLineLabels(record);
  else if (kind === "base10" && record.layout === "free")
    labels = collectBase10FreeLabels(record);
  else if (measuredTable)
    labels = collectTableLabels(
      kind === "tableStack" ? record.tables : [record],
    );
  else if (includeV2 && record.version === 2) labels = collectLabels(record);
  else if (includeV2 && isSolidLayout(record)) {
    // 엔진 13차(2026-12-19, b0045 J20706-A46): 입체 라벨은 날 글자 길이로 재 `\mathrm{O}^{\prime}`
    // 하나에 틀이 340 폭으로 부풀었다. **TeX 표기가 든 라벨만** 조판 폭을 넘긴다 —
    // 평범한 «O» · «5 cm» 는 넘기지 않아 예전 틀 그대로다(넘기면 높이 셈도 바뀐다).
    labels = collectSolidTexLabels(record);
    if (labels.size === 0) return spec;
  } else return spec;
  const metrics: Record<string, [number, number, number]> = {};
  for (const label of labels) {
    const laid =
      (measuredTable ? typesetLabel(label, true) : null) ?? typesetLabel(label);
    if (laid) metrics[label] = [laid.widthEm, laid.ascentEm, laid.descentEm];
  }
  if (Object.keys(metrics).length === 0) return spec;
  return { ...record, label_metrics: metrics };
}

/** 엔진이 `render_row`(elem_solids) 로 그리는 입체 요청문 — solidRow, 또는 `view` 를 단 한 입체. */
const SOLID_VIEW_KINDS = new Set([
  "cylinder",
  "cone",
  "sphere",
  "netCylinder",
  "netCone",
  "revolvePlan",
]);

function isSolidLayout(record: Record<string, unknown>): boolean {
  if (record.version !== "elem-1") return false;
  if (record.kind === "solidRow") return true;
  return (
    typeof record.kind === "string" &&
    SOLID_VIEW_KINDS.has(record.kind) &&
    record.view !== undefined
  );
}

/** TeX 표기(`\` `^` `_` `{` `}`)가 든 글 — 날 글자 수가 조판 폭과 크게 다르다. */
const TEX_MARKUP_RE = /[\\^_{}]/;

function collectSolidTexLabels(
  value: unknown,
  into = new Set<string>(),
  depth = 0,
): Set<string> {
  if (depth > 8 || !value || typeof value !== "object") return into;
  for (const item of Object.values(value as Record<string, unknown>)) {
    if (typeof item === "string") {
      if (item.length <= 200 && TEX_MARKUP_RE.test(item)) into.add(item);
    } else collectSolidTexLabels(item, into, depth + 1);
  }
  return into;
}

function collectBalanceLabels(spec: Record<string, unknown>): Set<string> {
  const labels = new Set<string>();
  for (const side of [spec.left, spec.right]) {
    if (Array.isArray(side)) collectLabels(side.slice(0, 8), labels);
  }
  return labels;
}

function boundedObjects(
  value: unknown,
  max: number,
): Record<string, unknown>[] {
  return Array.isArray(value)
    ? value.slice(0, max).filter((item) => item && typeof item === "object")
    : [];
}

function addTapeLabel(labels: Set<string>, value: unknown, depth = 2) {
  if (typeof value === "string" && value.length <= 200 && value.trim()) {
    labels.add(value);
  } else if (depth > 0 && Array.isArray(value)) {
    for (const part of value.slice(0, 4)) addTapeLabel(labels, part, depth - 1);
  }
}

function collectTapeLabels(spec: Record<string, unknown>): Set<string> {
  const labels = new Set<string>();
  for (const row of boundedObjects(spec.rows, 5)) {
    addTapeLabel(labels, row.label);
    addTapeLabel(labels, row.endLabel);
    // 칸 60개 · 칸 바깥 라벨 above/below — 엔진 2차(초6 1-1 막대 늘어놓기).
    for (const cell of boundedObjects(row.cells, 60)) {
      addTapeLabel(labels, cell.label);
      addTapeLabel(labels, cell.above);
      addTapeLabel(labels, cell.below);
    }
  }
  for (const brace of boundedObjects(spec.braces, 20))
    addTapeLabel(labels, brace.label);
  for (const note of boundedObjects(spec.notes, 12))
    addTapeLabel(labels, note.label);
  return labels;
}

function collectSegmentLabels(spec: Record<string, unknown>): Set<string> {
  const labels = new Set<string>();
  for (const field of ["startLabel", "endLabel", "braceLabel"])
    addTapeLabel(labels, spec[field]);
  for (const segment of boundedObjects(spec.segments, 10)) {
    addTapeLabel(labels, segment.above);
    addTapeLabel(labels, segment.below);
  }
  return labels;
}

/** 수직선 여러 줄(엔진 3차) — 왼쪽 식 · 활 라벨 · 괄호 라벨의 자리를 조판 치수로 잡는다. */
function collectNumberLineLabels(spec: Record<string, unknown>): Set<string> {
  const labels = new Set<string>();
  for (const line of boundedObjects(spec.lines, 4)) {
    addTapeLabel(labels, line.label);
    for (const arrow of boundedObjects(line.arrows, 8))
      addTapeLabel(labels, arrow.label);
    for (const brace of boundedObjects(line.braces, 4))
      addTapeLabel(labels, brace.label);
    // 엔진 5차 (B) — 점 위 라벨 · 눈금 아래 글 라벨.
    for (const point of boundedObjects(line.points, 40))
      addTapeLabel(labels, point.label);
    for (const tick of boundedObjects(line.tickLabels, 40))
      addTapeLabel(labels, tick.label);
  }
  return labels;
}

/** 수 모형 자유 배치(엔진 5차 C) — 무리의 위 · 아래 · 옆 라벨과 모형마다 붙는 라벨. */
function collectBase10FreeLabels(spec: Record<string, unknown>): Set<string> {
  const labels = new Set<string>();
  addTapeLabel(labels, spec.title);
  const lines = Array.isArray(spec.rows) ? spec.rows.slice(0, 4) : [];
  for (const line of lines)
    for (const group of boundedObjects(line, 8)) {
      addTapeLabel(labels, group.eachLabel);
      const label = group.label;
      if (label && typeof label === "object")
        addTapeLabel(labels, (label as Record<string, unknown>).text);
    }
  return labels;
}

function collectTableLabels(value: unknown): Set<string> {
  const labels = new Set<string>();
  const add = (cell: unknown) => {
    // Plain text already uses the shared glyph-width table.
    if (
      typeof cell === "string" &&
      cell.startsWith("$") &&
      cell.endsWith("$") &&
      cell.length <= 200
    )
      labels.add(cell);
  };
  const addRow = (row: unknown) => {
    if (Array.isArray(row)) row.slice(0, 20).forEach(add);
  };
  for (const table of boundedObjects(value, 2)) {
    add(table.columnTitle);
    addTapeLabel(labels, table.footer);
    addRow(table.headers);
    if (Array.isArray(table.rows)) table.rows.slice(0, 100).forEach(addRow);
    if (Array.isArray(table.rowEndLabels))
      table.rowEndLabels.slice(0, 100).forEach(add);
    if (Array.isArray(table.rowStartLabels))
      table.rowStartLabels.slice(0, 100).forEach(add);
    // 열 묶음 라벨은 글과 수식 조각(tapeRows 꼴)일 수 있다 — 문자열만 모으면 조각을 못 잰다.
    for (const brace of boundedObjects(table.columnBraces, 20))
      addTapeLabel(labels, brace.label);
    for (const cell of boundedObjects(table.cellLines, 200))
      addTapeLabel(labels, cell.lines);
  }
  return labels;
}

function collectVesselLabels(spec: Record<string, unknown>): Set<string> {
  const labels = new Set<string>();
  const add = (label: unknown) => {
    if (typeof label === "string" && label.length <= 200 && label.trim()) {
      labels.add(label);
    }
  };
  // Match the renderer's bounded layout before invoking MathJax.
  const items: unknown[] = Array.isArray(spec.items) ? spec.items : [];
  for (const item of items.slice(0, 5)) {
    if (!item || typeof item !== "object") continue;
    const { topLabel, labels: lines } = item as Record<string, unknown>;
    add(topLabel);
    if (!Array.isArray(lines)) continue;
    for (const line of lines.slice(0, 4)) {
      if (Array.isArray(line)) line.slice(0, 4).forEach(add);
      else add(line);
    }
  }
  if (Array.isArray(spec.symbols)) spec.symbols.slice(0, 4).forEach(add);
  return labels;
}

export interface SubstituteResult {
  svg: string;
  /** 조판으로 바꾼 라벨 수. */
  replaced: number;
  /**
   * **일부러** 엔진 `<text>` 로 남긴 라벨들 — 한글처럼 TeX 글꼴에 글리프가 없는 글.
   * 결함이 아니다. 초등 라벨의 27%가 여기다(실측).
   */
  kept: string[];
  /**
   * **뜻밖에** 못 바꾼 라벨들 — 자리(x·y·크기)를 못 읽었거나 조각이 안전 검사에
   * 걸렸다. 이건 결함이므로 시끄럽게 알린다. 「조판할 수 없는 글」과 한 통에 담으면
   * 한글이 많은 지면에서 진짜 결함이 **통계 뒤에 묻힌다.**
   */
  unresolved: string[];
}

/** 엔진 SVG 의 라벨을 MathJax 조각으로 바꾼다. */
export function substituteLabels(svg: string): SubstituteResult {
  const unresolved: string[] = [];
  const kept: string[] = [];
  let replaced = 0;
  const out = svg.replace(TEXT_RE, (whole, tag: string) => {
    const raw = attr(tag, "data-mj");
    if (raw === null) return whole;
    const label = unescapeXml(raw);
    const x = Number(attr(tag, "x"));
    const y = Number(attr(tag, "y"));
    const fs = Number(attr(tag, "font-size"));
    if (!Number.isFinite(x) || !Number.isFinite(y) || !Number.isFinite(fs)) {
      unresolved.push(label);
      return whole;
    }
    // 굵기·닻·세로 기준은 **엔진마다 다르다** — 중등은 middle/밑선/보통 굵기지만
    // 초등은 `text-anchor` 셋을 다 쓰고 `dominant-baseline="middle"` 에 `700` 이다.
    // 그 값을 여기서 읽어 그대로 옮긴다. 한쪽 엔진의 습관을 상수로 박으면 다른
    // 엔진의 라벨이 조용히 어긋난 자리에 앉는다.
    const weight = Number(attr(tag, "font-weight") ?? "400");
    const bold = Number.isFinite(weight) && weight >= 600;
    const laid = typesetLabel(label, bold) ?? typesetLabel(label, false);
    if (!laid) {
      // 조판할 수 없는 글(한글·㎠·④…). 엔진 `<text>` 가 그대로 나간다 — 정상이다.
      kept.push(label);
      return whole;
    }
    const color = attr(tag, "fill") ?? "#111111";
    const haloColor = attr(tag, "stroke");
    const haloWidth = Number(attr(tag, "stroke-width"));
    const halo =
      haloColor && Number.isFinite(haloWidth) && haloWidth > 0
        ? { color: haloColor, width: haloWidth }
        : undefined;
    const rawAnchor = attr(tag, "text-anchor");
    const anchor =
      rawAnchor === "start" || rawAnchor === "end" ? rawAnchor : "middle";
    // `middle` 과 `central` 둘 다 「세로 가운데」다 — 초등 엔진이 자리마다 다르게 쓴다
    // (`_cell_center_text` 는 central, 좌표평면 라벨은 middle). 한쪽만 보면 나머지
    // 라벨이 밑선 기준으로 앉아 **한 줄 아래로 내려간다.**
    const baseline = attr(tag, "dominant-baseline");
    // 「이 이름표의 임자 꼭짓점」 — 엔진이 적어 준다. 조판하면 `<text>` 가 통째로
    // 사라지므로 여기서 옮기지 않으면 그 정보가 없어지고, 판정기는 다시 임자를
    // **추측**하게 된다(`figure_scene` 의 점 라벨 주석 참조).
    const px = Number(attr(tag, "data-px"));
    const py = Number(attr(tag, "data-py"));
    const emphasis = attr(tag, "data-figure-emphasis");
    const piece = placeLabel(laid, label, x, y, fs, color, halo, {
      anchor,
      centerY: baseline === "middle" || baseline === "central",
      emphasis: emphasis === "1" || emphasis === "2" ? emphasis : undefined,
      muted: attr(tag, "data-figure-tone") === "muted",
      owner:
        Number.isFinite(px) && Number.isFinite(py)
          ? { x: px, y: py }
          : undefined,
    });
    if (piece === null) {
      unresolved.push(label);
      return whole;
    }
    replaced += 1;
    return piece;
  });
  return { svg: out, replaced, kept, unresolved };
}
