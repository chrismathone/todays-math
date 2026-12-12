import { tokenizeMath } from "./segments";

/**
 * Presentation, never an algebraic inference. In mixed or imported text only
 * act on explicit geometry. In an authored figure the declared point alphabet
 * also covers later references (including the solution and teacher marks).
 */
export type GeometryRole =
  "point" | "segment" | "line" | "ray" | "arc" | "angle" | "polygon";
export interface GeometryEdit {
  role: GeometryRole;
  before: string;
  after: string;
}
export interface GeometryReview {
  text: string;
  edits: GeometryEdit[];
  issues: string[];
}
const geometric =
  /(?:삼각형|사각형|다각형|선분|반직선|직선|대각선|원주각|두 현|접선|수선의 발|이등분선|꼭짓점|빗변|지름|현\s*\$|호\s*\$|점\s*\$[A-Z]|∠|\\(?:triangle|angle|measuredangle|overline|overrightarrow|overleftrightarrow)\s*\{?\s*(?:\\mathrm\{)?[A-Z])/;
const commandFor = {
  segment: "overline",
  line: "overleftrightarrow",
  ray: "overrightarrow",
} as const;
const atom = String.raw`(?:[A-Z]['′]*)+`;
const labelPattern = new RegExp(
  [
    // Protect existing decorations as a unit before considering bare labels.
    String.raw`\\(?:overline|overrightarrow|overleftarrow|overleftrightarrow|widehat|vec|bar|overset\s*\{\\frown\})\s*\{\s*(?:\\(?:mathrm|mathit)\s*\{\s*${atom}\s*\}|${atom})\s*\}`,
    String.raw`\\(?:mathrm|mathit)\s*\{\s*${atom}\s*\}`,
    String.raw`\\(?:text|textrm|operatorname|textnormal|mathsf|mathrm|mathbb|mathcal|mathfrak|mathbf|begin|end|color|label)\s*\{[^{}]*\}`,
    String.raw`\\[A-Za-z]+`,
    String.raw`(?<![\\a-zA-Z])(?:[∠△□])?${atom}(?![a-zA-Z])`,
  ].join("|"),
  "g",
);

function nounRole(context: string): GeometryRole | undefined {
  const before = context
    .slice(-120)
    .replace(
      /\\(?:mathrm|overline|overleftrightarrow|overrightarrow|widehat|overset|frown)\b|[{}$]/g,
      "",
    )
    .replace(/(?:[A-Z'′]{2,5}\s*(?:,|와|과|및|·)\s*)+$/, "")
    .trimEnd();
  if (/반직선$/.test(before)) return "ray";
  if (/직선$/.test(before)) return "line";
  if (/(?:^|[^가-힣])호$/.test(before)) return "arc";
  if (/(?:선분|빗변|밑변|대각선|변|현|지름|중선|모서리)$/.test(before))
    return "segment";
  if (/(?:\\(?:angle|measuredangle|sphericalangle)|∠)$/.test(before))
    return "angle";
  if (
    /(?:\\(?:triangle|square)|삼각형|사각형|다각형|사다리꼴|마름모|평행사변형|△|□)$/.test(
      before,
    )
  )
    return "polygon";
  return undefined;
}

export function geometryLabel(name: string, role: GeometryRole): string {
  const roman = `\\mathrm{${name}}`;
  if (role === "arc") return `\\overset{\\frown}{${roman}}`;
  if (role === "point" || role === "angle" || role === "polygon") return roman;
  return `\\${commandFor[role]}{${roman}}`;
}

/** Review a complete field, not an isolated token like AB (which could
 * instead denote a product, a two-digit number, a blood group or a code). */
export function reviewGeometryText(
  source: string,
  points?: string,
): GeometryReview {
  const result: GeometryReview = { text: source, edits: [], issues: [] };
  if (!/[A-Z]/.test(source) || (!points && !geometric.test(source)))
    return result;
  let at = 0;
  result.text = tokenizeMath(source)
    .map((part) => {
      const math = part.type !== "text";
      const delimiter = math ? (part.type === "display" ? "$$" : "$") : "";
      const base = at + delimiter.length;
      at += part.value.length + 2 * delimiter.length;
      if (!math && !points) return part.value;
      const value = part.value.replace(
        labelPattern,
        (token: string, offset: number) => {
          const wrapped =
            /^\\(overline|overrightarrow|overleftarrow|overleftrightarrow|widehat|vec|bar|overset)\b/.exec(
              token,
            )?.[1];
          if (
            token.startsWith("\\") &&
            !wrapped &&
            !/^\\(?:mathrm|mathit)\s*\{\s*[A-Z]['′A-Z]*\s*\}$/.test(token)
          )
            return token;
          const name = token.match(/[A-Z]['′A-Z]*/)?.[0];
          if (!name) return token;
          const letters = name.replace(/['′]/g, "");
          const before = source.slice(
            Math.max(0, base + offset - 120),
            base + offset,
          );
          const prefix = /^[∠△□]/.exec(token)?.[0];
          const inferred =
            prefix === "∠" ? "angle" : prefix ? "polygon" : nounRole(before);
          const known =
            !!points && [...letters].every((c) => points.includes(c));
          const labelCount = letters.length;
          if (points && !known) {
            if (token.startsWith("\\mathrm") && !inferred && !wrapped)
              return token;
            result.issues.push(`도형에 등록되지 않은 점 이름 ${name}`);
            return token;
          }
          const marked =
            wrapped === "overline" || wrapped === "bar"
              ? "segment"
              : wrapped === "overleftrightarrow"
                ? "line"
                : wrapped === "overrightarrow"
                  ? "ray"
                  : wrapped === "widehat" || wrapped === "overset"
                    ? "arc"
                    : undefined;
          if (wrapped && !marked) return token; // vector or leftwards orientation
          if (
            !points &&
            !marked &&
            !inferred &&
            !(
              labelCount === 2 &&
              /^(?:\s*[=:<>^+\-]|\s*\\(?:cdot|times|perp|parallel)\b)/.test(
                part.value.slice(offset + token.length),
              ) &&
              /(?:삼각형|사각형|선분|현\s|반지름)/.test(source)
            )
          )
            return token;
          if (marked && inferred && inferred !== marked) {
            if (points)
              result.issues.push(
                `선분·직선·반직선·호의 표시 확인 필요 ${token}`,
              );
            return token;
          }
          const role: GeometryRole =
            marked ??
            inferred ??
            (labelCount === 2
              ? "segment"
              : labelCount === 1
                ? "point"
                : "polygon");
          if (
            (["line", "ray", "segment"].includes(role) && labelCount !== 2) ||
            (role === "polygon" && labelCount < 3) ||
            (role === "arc" && labelCount < 2)
          ) {
            if (points) result.issues.push(`점 개수와 표기 불일치 ${token}`);
            return token;
          }
          if (
            !points &&
            /\\(?:mathit|mathbf|operatorname|text|mathrm)\{\s*$/.test(before)
          )
            return token;
          const modifier =
            prefix === "∠"
              ? "\\angle "
              : prefix === "△"
                ? "\\triangle "
                : prefix
                  ? "\\square "
                  : "";
          const tex = modifier + geometryLabel(name, role);
          const next = math ? tex : `$${tex}$`;
          if (next !== token)
            result.edits.push({ role, before: token, after: next });
          return next;
        },
      );
      return delimiter + value + delimiter;
    })
    .join("");
  return result;
}

/** Conservative final display repair for stored, imported or edited math.
 * Never makes the caller persist a rewrite. */
export function repairPrintedGeometry(text: string): string {
  return reviewGeometryText(text).text;
}
