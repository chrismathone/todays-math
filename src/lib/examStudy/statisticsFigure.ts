import { placeLabel, typesetLabel } from "@/lib/figure/mathjaxLabel";
import { svgLabels, type SvgLabel } from "@/lib/figure/svgLabels";

type Spec = Record<string, unknown>;
type Point = [number, number];

// The authored vertical bar chart uses the elementary book grid. Legacy
// choice charts with an independent yStep, missing bars or guides keep
// their existing path.
const isBookBarChart = (spec: Spec) =>
  spec.version === "elem-1" &&
  spec.kind === "barChart" &&
  spec.gridStep !== undefined &&
  spec.yStep === undefined &&
  typeof spec.yLabel === "string" &&
  /^\([가-힣]+\)$/.test(spec.yLabel);

export function isStatisticsFigure(spec: Spec) {
  const elementary = spec.version === "elem-1";
  return (
    (spec.version === 2 && spec.kind === "boxPlot") ||
    isBookBarChart(spec) ||
    (elementary &&
      (spec.kind === "table" ||
        spec.kind === "histogram" ||
        spec.kind === "freqPolygon")) ||
    // Legacy measured-unit charts retain their existing verification path.
    ((elementary || spec.version === 2) &&
      spec.kind === "scatterPlot" &&
      spec.xLabel === "x" &&
      spec.yLabel === "y")
  );
}

// Strict elementary SVG rounds coordinates to hundredths. Recover the printed
// scale from the axes, not from a particular viewport or padding.
const near = (x: number, y: number) => Math.abs(x - y) < 0.025;
// Only accept the elementary renderer's attributes. An extra dx, transform,
// opacity or style can move or hide ink while leaving every count intact.
function hasAttributes(tag: string, required: string) {
  const keys = new Set(required.split(" "));
  const rest = tag.replace(/ ([a-z0-9-]+)="[^"<>]+"/g, (pair, name) =>
    keys.delete(name) ? "" : pair,
  );
  return !keys.size && !rest.trim();
}
const attr = (tag: string, key: string) =>
  new RegExp(" " + key + '="([^"]+)"').exec(tag)?.[1];
const num = (tag: string, key: string) => {
  const raw = attr(tag, key);
  return raw && /^\d+(?:\.\d+)?$/.test(raw) ? Number(raw) : NaN;
};
const point = (tag: string, x: string, y: string): Point => [
  num(tag, x),
  num(tag, y),
];
const at = ([x, y]: Point, a: number, b: number) => near(x, a) && near(y, b);

/** Native Korean labels use the same conservative Batang bounds as
 * scripts/figure/elementary.py (_label_w_max and _text_bboxes). Numeric
 * labels must have their actual MathJax metrics, never these estimates. */
export function statisticsLabelMetrics(l: SvgLabel) {
  if (l.typeset || !/[가-힣]/.test(l.text) || !/^[가-힣 ()]+$/.test(l.text))
    return l;
  const width =
    ([...l.text].reduce((n, c) => n + (/[가-힣]/.test(c) ? 13.24 : 8), 0) *
      l.fontSize) /
    13;
  return { ...l, width, ascent: l.fontSize * 0.56, descent: l.fontSize * 0.56 };
}

function withoutLabels(
  svg: string,
  labels: SvgLabel[],
  scatter: boolean,
  bookBars: boolean,
) {
  // data-label is a source annotation. Require the actual printed digit,
  // decimal or leaf (including □ and spaces), even if the annotation survived.
  let art = svg;
  for (const l of labels) {
    if (!l.typeset) continue;
    if (!/^[0-9□. ]{1,16}$/.test(l.text) && !(scatter && /^[xy]$/.test(l.text)))
      return false;
    const glyphs = typesetLabel(l.text, !bookBars);
    if (!glyphs) return false;
    const fragment = placeLabel(
      glyphs,
      l.text,
      l.x,
      l.y,
      l.fontSize,
      "#111111",
      undefined,
      {
        anchor: l.anchor,
        centerY: true,
        owner: { x: 0, y: 0 },
      },
    );
    if (!fragment || !art.includes(fragment)) return false;
    art = art.replace(fragment, "");
  }
  // Korean headers, units and legends stay in native SVG text. Compare
  // visible ink to the source too, not just the data-mj attribute.
  const native = [...art.matchAll(/<text\b([^>]*)>([^<]*)<\/text>/g)];
  return native.length === labels.filter((l) => !l.typeset).length &&
    native.every(
      ([, tag, text]) =>
        hasAttributes(
          tag,
          "x y fill font-size font-family font-weight text-anchor dominant-baseline data-mj",
        ) &&
        Number.isFinite(num(tag, "x")) &&
        Number.isFinite(num(tag, "y")) &&
        attr(tag, "font-family") === "Batang, serif" &&
        num(tag, "font-size") === 13 &&
        (bookBars ? [400] : [600, 700]).includes(num(tag, "font-weight")) &&
        ["start", "end", "middle"].includes(attr(tag, "text-anchor")!) &&
        /^[가-힣 ()]+$/.test(text) &&
        attr(tag, "data-mj") === text &&
        attr(tag, "dominant-baseline") === "middle" &&
        attr(tag, "fill") === "#111111",
    )
    ? art.replace(/<text\b[^>]*>[^<]*<\/text>/g, "")
    : false;
}

function readInk(svg: string, scatter: boolean, bookBars: boolean) {
  const labels = svgLabels(svg);
  if (!labels.length || labels.length > (bookBars ? 70 : 20)) return;
  const art = withoutLabels(svg, labels, scatter, bookBars);
  if (!art) return;
  const frame =
    /^<svg viewBox="0 0 ([\d.]+) ([\d.]+)" xmlns="http:\/\/www.w3.org\/2000\/svg">([\s\S]*)<\/svg>$/.exec(
      art,
    );
  if (!frame) return;
  const width = Number(frame[1]),
    height = Number(frame[2]);
  const bounds = labels.map(statisticsLabelMetrics);
  for (const l of bounds) {
    if (
      l.width === null ||
      l.ascent === null ||
      l.descent === null ||
      !(l.fontSize >= 12 && l.fontSize <= 14)
    )
      return;
    const x =
      l.x -
      (l.anchor === "middle" ? l.width / 2 : l.anchor === "end" ? l.width : 0);
    if (!(
      x >= 0 &&
      x + l.width <= width &&
      l.baseline - l.ascent >= 0 &&
      l.baseline + l.descent <= height
    ))
      return;
  }
  const tags: Record<string, string[]> = {
    line: [],
    rect: [],
    circle: [],
    polyline: [],
  };
  const attributes: Record<string, string> = {
    line: "x1 y1 x2 y2",
    rect: "x y width height rx fill",
    circle: "cx cy r fill",
    polyline: "points fill",
  };
  const rest = frame[3].replace(
    /<(line|rect|circle|polyline)\b([^>]*)\/>/g,
    (tag, kind, props) => {
      const dash =
        attr(tag, "stroke-dasharray") &&
        (kind === "line" || kind === "polyline");
      if (
        !hasAttributes(
          props,
          scatter && kind === "circle"
            ? attributes[kind]
            : attributes[kind] +
                " stroke stroke-width" +
                (dash ? " stroke-dasharray" : ""),
        )
      )
        return tag;
      tags[kind].push(tag);
      return "";
    },
  );
  if (rest.trim()) return;
  const lines = tags.line;
  const boxes = tags.rect;
  const dots = tags.circle;
  const curves = tags.polyline;
  if (
    [...lines, ...boxes, ...(scatter ? [] : dots), ...curves].some(
      (tag) =>
        !(num(tag, "stroke-width") > 0) ||
        attr(tag, "stroke") !==
          (num(tag, "stroke-width") === 0.7 ? "#c8d7e4" : "#111111"),
    )
  )
    return;
  return { width, height, labels: bounds, lines, boxes, dots, curves };
}
type Ink = NonNullable<ReturnType<typeof readInk>>;

function takeSegment(
  strokes: string[],
  a: number,
  b: number,
  c: number,
  d: number,
  weight: number,
) {
  const index = strokes.findIndex(
    (tag) =>
      num(tag, "stroke-width") === weight &&
      !attr(tag, "stroke-dasharray") &&
      at(point(tag, "x1", "y1"), a, b) &&
      at(point(tag, "x2", "y2"), c, d),
  );
  if (index < 0) return false;
  strokes.splice(index, 1);
  return true;
}

/** Recover the scale and the common zero from the actual grid, then check
 * each bare bar and its category against that scale. */
function bookBarMatches(
  { values, gridStep, tickLabels, yMax, yLabel }: Spec,
  { width, height, labels, lines, boxes, dots, curves }: Ink,
) {
  if (
    !Array.isArray(values) ||
    values.length < 2 ||
    values.length !== boxes.length ||
    dots.length ||
    curves.length ||
    typeof gridStep !== "number" ||
    gridStep <= 0 ||
    typeof yMax !== "number" ||
    !Array.isArray(tickLabels) ||
    tickLabels.length < 2 ||
    tickLabels[0] !== 0 ||
    tickLabels.at(-1) !== yMax ||
    !tickLabels.every(
      (tick, i) =>
        Number.isInteger(tick / gridStep) &&
        (i === 0 || tick > tickLabels[i - 1]),
    )
  )
    return false;
  const cells = yMax / gridStep;
  const [vertical, horizontal] = lines.filter(
    (tag) => num(tag, "stroke-width") === 1.3,
  );
  if (!vertical || !horizontal || lines.length !== cells + 2) return false;
  const [left, top] = point(vertical, "x1", "y1");
  const [right, bottom] = point(horizontal, "x2", "y2");
  const dy = (bottom - top - 4) / yMax;
  if (!(
    left > 0 &&
    right > left &&
    right < width &&
    top > 0 &&
    bottom < height &&
    dy > 0
  ))
    return false;
  const strokes = [...lines];
  if (
    !takeSegment(strokes, left, top, left, bottom, 1.3) ||
    !takeSegment(strokes, left, bottom, right, bottom, 1.3)
  )
    return false;
  const y = (value: number) => bottom - value * dy;
  for (let i = 1; i <= cells; i++) {
    if (
      !takeSegment(strokes, left, y(i * gridStep), right, y(i * gridStep), 0.45)
    )
      return false;
  }
  const captions = [...labels];
  function takeLabel(
    text: unknown,
    anchor: SvgLabel["anchor"],
    x: number,
    y: number,
    typeset: boolean,
  ) {
    const index = captions.findIndex(
      (label) =>
        label.text === text &&
        label.anchor === anchor &&
        label.typeset === typeset &&
        at([label.x, label.y], x, y),
    );
    if (index < 0) return false;
    captions.splice(index, 1);
    return true;
  }
  if (
    !takeLabel(yLabel, "start", 4, top - 12, false) ||
    !tickLabels.every((tick) =>
      takeLabel(String(tick), "end", left - 6, y(tick), true),
    )
  )
    return false;
  const slot = (right - left) / values.length;
  const barWidth = Math.min(slot * 0.55, 34);
  return (
    values.every((entry, i) => {
      const { value, label } = entry ?? {};
      const box = boxes[i];
      const x = left + (i + 0.5) * slot;
      if (
        !Number.isInteger(value / gridStep) ||
        !(value > 0 && value <= yMax) ||
        typeof label !== "string" ||
        attr(box, "fill") !== "#c5d6c2" ||
        num(box, "rx") !== 0 ||
        num(box, "stroke-width") !== 1.05 ||
        !at(point(box, "x", "y"), x - barWidth / 2, y(value)) ||
        !at(point(box, "width", "height"), barWidth, value * dy)
      )
        return false;
      const [first, ...rest] = label.split(" ");
      return (
        takeLabel(label, "middle", x, bottom + 14, false) ||
        (rest.length > 0 &&
          takeLabel(first, "middle", x, bottom + 14, false) &&
          takeLabel(rest.join(" "), "middle", x, bottom + 29, false))
      );
    }) &&
    !captions.length &&
    !strokes.length
  );
}

function tableMatches(
  { headers, rows, align }: Spec,
  { width, height, labels, lines, boxes, dots, curves }: Ink,
) {
  if (
    !Array.isArray(headers) ||
    !Array.isArray(rows) ||
    (align !== undefined && !Array.isArray(align)) ||
    dots.length ||
    curves.length ||
    boxes.length !== rows.length + 1 ||
    lines.length !== headers.length - 1 ||
    labels.length !== boxes.length * headers.length
  )
    return false;
  const x = num(boxes[0], "x"),
    y = num(boxes[0], "y");
  const w = num(boxes[0], "width"),
    h = num(boxes[0], "height");
  const bottom = y + h * boxes.length;
  const dividers = lines.map((l) => num(l, "x1"));
  const edges = [x, ...dividers, x + w];
  if (
    !(x > 0 && x + w < width && y > 0 && h > 0 && bottom < height) ||
    !lines.every(
      (l, i) =>
        num(l, "stroke-width") === 1 &&
        at(point(l, "x1", "y1"), dividers[i], y) &&
        at(point(l, "x2", "y2"), dividers[i], bottom) &&
        !attr(l, "stroke-dasharray"),
    )
  )
    return false;
  return [headers, ...rows].every((row, i) => {
    const box = boxes[i];
    if (
      !Array.isArray(row) ||
      row.length !== headers.length ||
      num(box, "stroke-width") !== 1.2 ||
      num(box, "rx") !== 0 ||
      !at(point(box, "x", "y"), x, y + i * h) ||
      !at(point(box, "width", "height"), w, h) ||
      attr(box, "fill") !== (i === 0 ? "#d7e0e8" : "#ffffff")
    )
      return false;
    return row.every((text, j) => {
      const left = edges[j],
        right = edges[j + 1];
      const start = i > 0 && align?.[j] === "left";
      const cx = start ? left + 5 : (left + right) / 2;
      const cy = y + (i + 0.5) * h;
      return (
        right > left &&
        labels.some(
          (l) =>
            l.text === text &&
            l.anchor === (start ? "start" : "middle") &&
            near(l.x, cx) &&
            near(l.y, cy) &&
            l.width! <= right - (start ? cx : left),
        )
      );
    });
  });
}

function chartMatches(
  spec: Spec,
  { width, height, labels, lines, boxes, dots, curves }: Ink,
) {
  const { classes, values, series2, yStep, yMax } = spec;
  const polygon = spec.kind === "freqPolygon";
  const second = series2 as { label: string; values: number[] } | undefined;
  if (
    !Array.isArray(classes) ||
    !Array.isArray(values) ||
    classes.length !== values.length + 1 ||
    ![4, 5].includes(values.length) ||
    yStep !== 2 ||
    yMax !== 12 ||
    (second &&
      (!polygon ||
        !Array.isArray(second.values) ||
        second.values.length !== values.length))
  )
    return false;
  const series = second ? [values, second.values] : [values];
  const n = values.length,
    padding = polygon ? 1 : 0;
  const ticks = yMax / yStep + 1;
  const axes = lines.filter((l) => num(l, "stroke-width") === 1.3);
  if (axes.length !== 2) return false;
  const [left, top] = point(axes[0], "x1", "y1");
  const [right, bottom] = point(axes[1], "x2", "y2");
  if (
    !(
      left > 0 &&
      right < width &&
      top > 0 &&
      bottom < height &&
      right > left &&
      bottom > top
    ) ||
    !axes.every((l, i) =>
      at(i ? point(l, "x1", "y1") : point(l, "x2", "y2"), left, bottom),
    )
  )
    return false;
  const dx = (right - left) / (n + 2 * padding),
    dy = (bottom - top) / yMax;
  const x = (i: number) => left + (i + padding) * dx;
  const y = (v: number) => bottom - v * dy;

  // Consume every axis, tick and half-class grid line, including the
  // renderer's top and right borders. Extra strokes must not replace gaps.
  const strokes = lines.filter((l) => num(l, "stroke-width") !== 1.5);
  function segment(a: number, b: number, c: number, d: number, weight: number) {
    const i = strokes.findIndex(
      (l) =>
        num(l, "stroke-width") === weight &&
        !attr(l, "stroke-dasharray") &&
        at(point(l, "x1", "y1"), a, b) &&
        at(point(l, "x2", "y2"), c, d),
    );
    if (i < 0) return false;
    strokes.splice(i, 1);
    return true;
  }
  if (
    !segment(left, top, left, bottom, 1.3) ||
    !segment(left, bottom, right, bottom, 1.3) ||
    !segment(left, top, right, top, 0.7) ||
    !segment(right, top, right, bottom, 0.7)
  )
    return false;
  for (let i = -padding; i <= n + padding; i += 0.5)
    if (!segment(x(i), top, x(i), bottom, 0.7)) return false;
  for (let v = 0; v <= yMax; v++)
    if (!segment(left, y(v), right, y(v), 0.7)) return false;
  const hasLabel = (
    text: unknown,
    anchor: SvgLabel["anchor"],
    a: number,
    b: number,
  ) =>
    labels.some(
      (l) =>
        l.text === text && l.anchor === anchor && near(l.x, a) && near(l.y, b),
    );
  if (
    labels.length !== ticks + classes.length + (second ? 4 : 2) ||
    !hasLabel(spec.yLabel, "end", left - 7, top - 20) ||
    !labels.some(
      (l) =>
        l.text === spec.xLabel &&
        l.anchor === "start" &&
        l.x > x(n) &&
        near(l.y, bottom + 14),
    )
  )
    return false;
  for (let v = 0; v <= yMax; v += yStep)
    if (
      !segment(left - 4, y(v), left, y(v), 0.9) ||
      !hasLabel(String(v), "end", left - 7, y(v))
    )
      return false;
  for (const [i, c] of classes.entries())
    if (
      !segment(x(i), bottom, x(i), bottom + 4, 0.9) ||
      !hasLabel(String(c), "middle", x(i), bottom + 14)
    )
      return false;
  const legend = lines.filter((l) => num(l, "stroke-width") === 1.5);
  if (strokes.length || legend.length !== (second ? 2 : 0)) return false;
  if (!polygon)
    return (
      !curves.length &&
      !dots.length &&
      boxes.length === n &&
      boxes.every(
        (box, i) =>
          num(box, "stroke-width") === 1.15 &&
          num(box, "rx") === 0 &&
          attr(box, "fill") === "#c5d4e8" &&
          at(point(box, "x", "y"), x(i), y(values[i])) &&
          at(point(box, "width", "height"), dx, values[i] * dy),
      )
    );

  const dash = (tag: string, k: number) =>
    attr(tag, "stroke-dasharray") === (k ? "5 3" : undefined);
  const dot = (a: number, b: number, k: number) => {
    const marker = dots.shift();
    return (
      marker &&
      at(point(marker, "cx", "cy"), a, b) &&
      num(marker, "stroke-width") === 1 &&
      num(marker, "r") === 2.6 &&
      attr(marker, "fill") === (k ? "#ffffff" : "#111111")
    );
  };
  if (boxes.length || curves.length !== series.length) return false;
  for (const [k, row] of series.entries()) {
    const pts = attr(curves[k], "points")?.split(" ");
    if (
      !pts ||
      pts.length !== n + 2 ||
      num(curves[k], "stroke-width") !== 1.6 ||
      !dash(curves[k], k) ||
      attr(curves[k], "fill") !== "none"
    )
      return false;
    for (const [i, v] of [0, ...row, 0].entries()) {
      const xy = pts[i].split(",").map(Number);
      const a = x(i - 0.5),
        b = y(v);
      if (
        xy.length !== 2 ||
        !near(xy[0], a) ||
        !near(xy[1], b) ||
        !dot(a, b, k)
      )
        return false;
    }
  }
  return (
    legend.every((l, k) => {
      const [a, b] = point(l, "x1", "y1");
      return (
        a > 0 &&
        b > bottom &&
        dash(l, k) &&
        at(point(l, "x2", "y2"), a + 16, b) &&
        dot(a + 8, b, k) &&
        hasLabel(k ? second?.label : spec.label, "start", a + 21, b)
      );
    }) && !dots.length
  );
}

function scatterMatches(
  spec: Spec,
  { width, height, labels, lines, boxes, dots, curves }: Ink,
) {
  const { points, xMin, xMax, xStep, yMin, yMax, yStep } = spec;
  if (
    !Array.isArray(points) ||
    points.length < 2 ||
    points.length !== dots.length ||
    boxes.length ||
    curves.length ||
    xMin !== 0 ||
    yMin !== 0 ||
    typeof xMax !== "number" ||
    typeof yMax !== "number" ||
    typeof xStep !== "number" ||
    typeof yStep !== "number" ||
    ![xMax, yMax, xStep, yStep].every((n) => Number.isInteger(n) && n > 0) ||
    xMax % xStep ||
    yMax % yStep ||
    spec.xLabel !== "x" ||
    spec.yLabel !== "y"
  )
    return false;

  const axes = lines.filter((tag) => num(tag, "stroke-width") === 1.3);
  if (axes.length !== 2) return false;
  const [left, top] = point(axes[0], "x1", "y1");
  const [right, bottom] = point(axes[1], "x2", "y2");
  if (!(
    left > 0 &&
    right > left &&
    right < width &&
    top > 0 &&
    bottom > top &&
    bottom < height
  ))
    return false;
  const px = (x: number) => left + (x / xMax) * (right - left);
  const py = (y: number) => bottom - (y / yMax) * (bottom - top);
  const strokes = [...lines];
  const segment = (
    a: number,
    b: number,
    c: number,
    d: number,
    weight: number,
  ) => takeSegment(strokes, a, b, c, d, weight);
  const hasLabel = (
    text: string,
    anchor: SvgLabel["anchor"],
    x: number,
    y: number,
  ) =>
    labels.some(
      (l) => l.text === text && l.anchor === anchor && at([l.x, l.y], x, y),
    );
  if (
    labels.length !== xMax / xStep + yMax / yStep + 4 ||
    !segment(left, top, left, bottom, 1.3) ||
    !segment(left, bottom, right, bottom, 1.3) ||
    !hasLabel("y", "end", left - 7, top - 20) ||
    !labels.some(
      (l) =>
        l.text === "x" &&
        l.anchor === "start" &&
        l.x > right &&
        near(l.y, bottom + 14),
    )
  )
    return false;
  for (let x = 0; x <= xMax; x += xStep) {
    const a = px(x);
    if (
      !segment(a, bottom, a, bottom + 4, 0.9) ||
      !hasLabel(String(x), "middle", a, bottom + 14) ||
      (x > 0 && x < xMax && !segment(a, top, a, bottom, 0.7))
    )
      return false;
  }
  for (let y = 0; y <= yMax; y += yStep) {
    const b = py(y);
    if (
      !segment(left - 4, b, left, b, 0.9) ||
      !hasLabel(String(y), "end", left - 7, b) ||
      (y > 0 && y < yMax && !segment(left, b, right, b, 0.7))
    )
      return false;
  }
  return (
    !strokes.length &&
    points.every((p, i) => {
      const dot = dots[i];
      return (
        Array.isArray(p) &&
        p.length === 2 &&
        p.every(Number.isFinite) &&
        p[0] >= 0 &&
        p[0] <= xMax &&
        p[1] >= 0 &&
        p[1] <= yMax &&
        attr(dot, "fill") === "#111111" &&
        num(dot, "r") === 2.6 &&
        at(point(dot, "cx", "cy"), px(p[0]), py(p[1]))
      );
    })
  );
}

function boxPlotMatches(
  spec: Spec,
  { width, height, labels, lines, boxes, dots, curves }: Ink,
) {
  const { axisMin, axisMax, axisStep, series2, xLabel } = spec;
  if (
    typeof axisMin !== "number" ||
    typeof axisMax !== "number" ||
    typeof axisStep !== "number" ||
    ![axisMin, axisMax, axisStep].every(Number.isInteger) ||
    axisMin < 0 ||
    axisMax <= axisMin ||
    axisStep <= 0 ||
    (axisMax - axisMin) % axisStep !== 0 ||
    spec.axisLabelStep !== undefined ||
    spec.xLabelPosition !== "below" ||
    typeof xLabel !== "string" ||
    !xLabel ||
    typeof series2 !== "object" ||
    series2 === null ||
    dots.length ||
    curves.length ||
    boxes.length !== 2
  )
    return false;

  const axes = lines.filter((tag) => num(tag, "stroke-width") === 1);
  if (axes.length !== 1) return false;
  const [left, baseline] = point(axes[0], "x1", "y1");
  const [right, endY] = point(axes[0], "x2", "y2");
  const intervals = (axisMax - axisMin) / axisStep;
  if (
    !(
      left > 0 &&
      right > left &&
      right < width &&
      baseline > 80 &&
      baseline + 32 < height
    ) ||
    !near(baseline, endY) ||
    labels.length !== intervals + 4
  )
    return false;

  const px = (value: number) =>
    left + ((value - axisMin) * (right - left)) / (axisMax - axisMin);
  const strokes = [...lines];
  const segment = (
    a: number,
    b: number,
    c: number,
    d: number,
    weight: number,
  ) => takeSegment(strokes, a, b, c, d, weight);
  const hasLabel = (
    text: string,
    anchor: SvgLabel["anchor"],
    x: number,
    y: number,
  ) =>
    labels.some(
      (label) =>
        label.text === text &&
        label.anchor === anchor &&
        at([label.x, label.y], x, y),
    );
  if (
    !segment(left, baseline, right, baseline, 1) ||
    !hasLabel(xLabel, "middle", (left + right) / 2, baseline + 32)
  )
    return false;
  for (let i = 0; i <= intervals; i++) {
    const value = axisMin + i * axisStep;
    const x = px(value);
    if (
      !segment(x, baseline, x, baseline + 4, 0.9) ||
      !hasLabel(String(value), "middle", x, baseline + 14)
    )
      return false;
  }

  // Box, cap and row heights from the elementary renderer's box-plot layout.
  const matched = [spec, series2 as Spec].every(({ values, label }, index) => {
    if (
      typeof label !== "string" ||
      !label ||
      !Array.isArray(values) ||
      values.length !== 5 ||
      !values.every(
        (value, i) =>
          typeof value === "number" &&
          Number.isFinite(value) &&
          value >= axisMin &&
          value <= axisMax &&
          (i === 0 || value > values[i - 1]),
      )
    )
      return false;
    const [minimum, q1, median, q3, maximum] = values.map(px);
    const y = baseline - (index === 0 ? 60 : 20);
    const box = boxes[index];
    return (
      hasLabel(label, "end", left - 8, y) &&
      at(point(box, "x", "y"), q1, y - 10) &&
      at(point(box, "width", "height"), q3 - q1, 20) &&
      num(box, "rx") === 0 &&
      num(box, "stroke-width") === 1.4 &&
      attr(box, "fill") === "#ffffff" &&
      segment(minimum, y, q1, y, 1.3) &&
      segment(q3, y, maximum, y, 1.3) &&
      segment(minimum, y - 6, minimum, y + 6, 1.3) &&
      segment(maximum, y - 6, maximum, y + 6, 1.3) &&
      segment(median, y - 10, median, y + 10, 1.4)
    );
  });
  return matched && strokes.length === 0;
}

/** The family solver already checked the exact source spec. Check the
 * independent stored drawing against those givens, including repeated cells
 * and the series legend. These figures have no v2 labels/points arrays. */
export function matchesStatisticsFigure(spec: Spec, svg: string) {
  if (!isStatisticsFigure(spec)) return false;
  const bookBars = isBookBarChart(spec);
  const ink = readInk(svg, spec.kind === "scatterPlot", bookBars);
  if (!ink) return false;
  if (bookBars) return bookBarMatches(spec, ink);
  if (spec.kind === "scatterPlot") return scatterMatches(spec, ink);
  if (spec.kind === "boxPlot") return boxPlotMatches(spec, ink);
  return spec.kind === "table"
    ? tableMatches(spec, ink)
    : chartMatches(spec, ink);
}
