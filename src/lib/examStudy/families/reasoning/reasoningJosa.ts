import { mathFinal } from "@/lib/elementary/format";

// Restrict extra readings to unambiguous mathematical names and numbers.
// Do not infer the reading of an arbitrary expression from the last glyph.
function finalSound(formula: string) {
  const latex = formula.trim().replace(/\\[dt]frac/g, "\\frac");
  const direct = mathFinal(latex);
  if (direct !== null) return direct;
  // A list ends in the last number. In y = k/x the numerator k is
  // pronounced last ("엑스 분의 ..."), even with a symbolic denominator.
  const list = /^(?:-?\d+(?:\.\d+)?,\s*)+(-?\d+(?:\.\d+)?)$/.exec(latex);
  if (list) return mathFinal(list[1]);
  const inverse = /^(?:y=)?-?\\frac\{(-?\d+)\}\{x\}$/.exec(latex);
  if (inverse) return mathFinal(inverse[1]);
  const tuple =
    /^(?:\\left)?\(\s*-?\d+(?:\.\d+)?(?:\s*,\s*-?\d+(?:\.\d+)?)*\s*,\s*(-?\d+(?:\.\d+)?)\s*(?:\\right)?\)$/.exec(
      latex,
    );
  if (tuple) return mathFinal(tuple[1]);
  const names =
    /^(?:(?:\\triangle|\\angle|\\square)\s*)?(?:\\overline\{)?\\mathrm\{([A-Z]+)\}\}?$/.exec(
      latex,
    );
  const name = names?.[1] ?? (/^[A-Za-z]$/.test(latex) ? latex : null);
  if (!name) return null;
  const last = name.slice(-1).toUpperCase();
  if (last === "L" || last === "R") return 8; // 엘, 알
  if (last === "M") return 16; // 엠
  if (last === "N") return 4; // 엔
  return 0;
}

export function reasoningJosa(text: string) {
  // Consume each complete math span, including ones with no particle.
  // This prevents matching the prose between two adjacent formulas as math.
  return text.replace(
    /\$([^$\n]+)\$(?:(과|와)(?=의(?![가-힣]))|(으로|로)(?=(?:만|도|는|부터|서|써)(?![가-힣]))|(으로|로|을|를|이|가|은|는|과|와)(?![가-힣]))?/g,
    (
      whole,
      math: string,
      genitive?: string,
      compound?: string,
      simple?: string,
    ) => {
      const particle = genitive ?? compound ?? simple;
      if (!particle) return whole;
      const final = finalSound(math);
      if (final === null) return whole;
      const pair = ["을를", "이가", "은는", "과와"].find((p) =>
        p.includes(particle),
      );
      const result = pair
        ? pair[final ? 0 : 1]
        : final && final !== 8
          ? "으로"
          : "로";
      return `$${math}$${result}`;
    },
  );
}
