/** An elementary pointGrid uses actual SVG circles at cell centres.
 * It has no v2 point labels. Reconstruct the coordinate system from the
 * visible grid, so renderer padding or a uniform scale cannot affect grading. */
type Spec = Record<string, unknown>;
export function isDotGrid(spec: Spec) {
  return (
    spec.version === "elem-1" &&
    spec.kind === "pointGrid" &&
    Array.isArray(spec.dots) &&
    spec.dots.every((d) => d?.label === "")
  );
}

function value(tag: string, name: string) {
  const raw = new RegExp("\\s" + name + '="(-?\\d+(?:\\.\\d+)?)"').exec(tag);
  return raw ? Number(raw[1]) : NaN;
}
const equal = (a: number, b: number) => Math.abs(a - b) < 1e-4;

export function matchesDotGrid(spec: Spec, svg: string) {
  const { rows, cols, dots } = spec;
  if (
    !isDotGrid(spec) ||
    !Array.isArray(dots) ||
    !dots.length ||
    typeof rows !== "number" ||
    typeof cols !== "number" ||
    ![rows, cols].every((n) => Number.isInteger(n) && n >= 1 && n <= 10)
  )
    return false;
  // The trusted elementary renderer emits axis-aligned lines, circles and
  // empty text placeholders only. A transform or clipping changes the printed
  // problem even when the underlying circle coordinates remain unchanged.
  if (
    /\s(?:transform|opacity|clip-path|visibility|display|style)=|<(?!\/?svg\b|line\b|circle\b|text\b)/.test(
      svg,
    ) ||
    (svg.match(/<text\b[^>]*>/g) ?? []).some((t) => !t.endsWith("/>"))
  )
    return false;
  const bounds = /\bviewBox="0 0 ([\d.]+) ([\d.]+)"/.exec(svg);
  if (!bounds || !Number.isFinite(+bounds[1]) || !Number.isFinite(+bounds[2]))
    return false;
  const lines = (svg.match(/<line\b[^>]*>/g) ?? []).map((tag) => ({
    x: value(tag, "x1"),
    y: value(tag, "y1"),
    x2: value(tag, "x2"),
    y2: value(tag, "y2"),
    ink:
      value(tag, "stroke-width") > 0 &&
      /\sstroke="#[0-9a-f]{6}"/i.test(tag) &&
      !/stroke="#ffffff"/i.test(tag),
  }));
  const vertical = lines.filter((l) => l.x === l.x2).sort((p, q) => p.x - q.x);
  const horizontal = lines
    .filter((l) => l.y === l.y2)
    .sort((p, q) => p.y - q.y);
  if (
    lines.length !== rows + cols + 2 ||
    horizontal.length !== rows + 1 ||
    vertical.length !== cols + 1
  )
    return false;
  const left = vertical[0].x,
    right = vertical[cols].x,
    top = horizontal[0].y,
    bottom = horizontal[rows].y;
  const unit = (right - left) / cols;
  if (!(
    left > 0 &&
    top > 0 &&
    unit > 0 &&
    right < +bounds[1] &&
    bottom < +bounds[2]
  ))
    return false;
  if (
    !vertical.every(
      (l, i) =>
        l.ink && equal(l.x, left + i * unit) && l.y === top && l.y2 === bottom,
    ) ||
    !horizontal.every(
      (l, i) =>
        l.ink && equal(l.y, top + i * unit) && l.x === left && l.x2 === right,
    )
  )
    return false;
  const marks = svg.match(/<circle\b[^>]*>/g) ?? [];
  if (marks.length !== dots.length) return false;
  const cells = new Set(dots.map((d) => [d.c, d.r].join(",")));
  for (const mark of marks) {
    const cx = value(mark, "cx"),
      cy = value(mark, "cy"),
      r = value(mark, "r");
    const col = Math.floor((cx - left) / unit),
      row = Math.floor((cy - top) / unit);
    if (
      !(r >= unit * 0.05 && r <= unit * 0.35) ||
      !/\sfill="#[0-9a-f]{6}"/i.test(mark) ||
      /fill="#ffffff"/i.test(mark) ||
      col < 0 ||
      col >= cols ||
      row < 0 ||
      row >= rows ||
      !equal(cx, left + (col + 0.5) * unit) ||
      !equal(cy, top + (row + 0.5) * unit) ||
      !cells.delete([col + 0.5, row + 0.5].join(","))
    )
      return false;
  }
  return !cells.size;
}
