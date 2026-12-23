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
  /(?:삼각형|사각형|다각형|선분|반직선|직선|대각선|각\s*[A-Z]|(?<!\d)점\s*[A-Z]|원주각|두 현|접선|수선의 발|이등분선|꼭짓점|빗변|지름|현\s*\$|호\s*\$|(?<!\d)점\s*\$[A-Z]|∠|\\(?:triangle|angle|measuredangle|overline|overrightarrow|overleftrightarrow)\s*\{?\s*(?:\\mathrm\{)?[A-Z])/;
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
    .replace(/(?:[A-Z'′]{1,5}\s*(?:,|와|과|및|·)\s*)+$/, "")
    .trimEnd();
  // «1점 $AB$» 의 점은 배점이다 — 숫자에 붙은 «점»은 점 이름을 부르지 않는다.
  if (
    /(?:^|[^가-힣\d])(?:점|꼭짓점|교점|중점|접점|중심|원점|수선의 발)(?:을|를|인)?$/.test(
      before,
    )
  )
    return "point";
  if (/(?:^|[^가-힣])각$/.test(before)) return "angle";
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
  // Only explicitly named vertices can disambiguate an unmarked length
  // in an imported equality. Do not turn an arbitrary product XY into a bar.
  const declared = new Set<string>();
  if (!points) {
    const plain = source.replace(
      /\\(?:mathrm|mathit|overline|overleftrightarrow|overrightarrow|widehat|overset|frown)\b|[{}$]/g,
      "",
    );
    for (const m of plain.matchAll(
      /(?:삼각형|사각형|다각형|사다리꼴|평행사변형|마름모|선분|대각선|직선|중점|접점|교점|꼭짓점|(?:^|[^가-힣\d])점|\\(?:triangle|angle|square)\b|∠|△|□)\s*([A-Z]['′A-Z]{0,7})(?![a-zA-Z])/g,
    )) {
      for (const l of m[1]) declared.add(l);
    }
  }
  let at = 0;
  result.text = tokenizeMath(source)
    .map((part) => {
      const math = part.type !== "text";
      const delimiter = math ? (part.type === "display" ? "$$" : "$") : "";
      const base = at + delimiter.length;
      at += part.value.length + 2 * delimiter.length;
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
          // These are names of criteria. Only exempt an explicitly roman
          // abbreviation when it modifies the theorem, never a point or angle.
          if (
            math &&
            !inferred &&
            /^\\mathrm\{(?:SSS|SAS|ASA|RHS|RHA|AA)\}$/.test(token) &&
            /^\$\s*(?:닮음|합동)/.test(
              source.slice(base + offset + token.length),
            )
          )
            return token;
          const known =
            !!points && [...letters].every((c) => points.includes(c));
          const labelCount = letters.length;
          if (points && !known) {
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
          if (!points && !math && !inferred) return token;
          if (!points && marked === "arc") return token;
          if (wrapped && !marked) return token; // vector or leftwards orientation
          if (
            !points &&
            !marked &&
            !inferred &&
            !(
              labelCount === 2 &&
              math &&
              [...letters].every((l) => declared.has(l)) &&
              (/^\s*(?:[=:<>^+\-]|\\(?:cdot|times|perp|parallel|leq?|geq?)\b)/.test(
                part.value.slice(offset + token.length),
              ) ||
                /(?:[=:<>+\-]|\\(?:cdot|times|perp|parallel|leq?|geq?)\b)\s*$/.test(
                  part.value.slice(0, offset),
                ) ||
                /^\$?\s*(?:의 길이|의 중점|를 지름|을 지름)/.test(
                  source.slice(base + offset + token.length),
                ))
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
            (role === "point" && labelCount !== 1) ||
            (role === "angle" && labelCount !== 1 && labelCount !== 3) ||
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
          if (
            points &&
            labelCount > 1 &&
            new Set(
              name.match(/[A-Z]['′]*/g)?.map((p) => p.replaceAll("′", "'")),
            ).size !== labelCount
          )
            result.issues.push(`한 도형 안에서 점 이름이 겹칩니다 ${name}`);
          if (!points && (inferred || marked))
            for (const l of letters) declared.add(l);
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
