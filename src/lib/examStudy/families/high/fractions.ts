/** 수식마다 따로 읽는다. 분수의 두 인수와 위·아래 첨자에서는 작은 분수를 유지한다. */
export function formatFractions(text: string): string {
  return text.replace(/\$([^$]+)\$/g, (span, math: string) =>
    math.includes("frac") ? `$${formatMath(math)}$` : span,
  );
}

// 반열린 구간도 양 끝 기호를 그대로 둔다.
const closing: Record<string, string[]> = {
  "(": [")", "]"],
  "[": ["]", ")"],
  "\\{": ["\\}"],
  "|": ["|"],
};

function formatMath(math: string): string {
  // 이미 크기가 정해진 양 끝은 명령과 기호를 한 토큰으로 읽어 건드리지 않는다.
  const tokens: string[] =
    math.match(
      /\\(?:left|right)\s*(?:\\[a-zA-Z]+|\\.|.)|\\[a-zA-Z]+|\\.|[\s\S]/g,
    ) ?? [];
  let at = 0;

  function smallArgument() {
    while (at < tokens.length && /^\s$/.test(tokens[at]!)) at++;
    if (tokens[at] === "{") {
      at++;
      group(true);
    } else if (at < tokens.length) {
      atom(true);
    }
  }

  function atom(small: boolean) {
    const token = tokens[at++]!;
    if (token === "^" || token === "_") {
      smallArgument();
    } else if (token === "\\frac" || token === "\\dfrac") {
      if (!small) tokens[at - 1] = "\\dfrac";
      smallArgument();
      smallArgument();
    }
  }

  function group(small: boolean) {
    const open: { index: number; tall: boolean }[] = [];
    while (at < tokens.length) {
      const token = tokens[at]!;
      if (token === "}") {
        at++;
        return;
      }
      if (token === "{") {
        at++;
        group(small);
        continue;
      }
      if (token === "\\dfrac" || (token === "\\frac" && !small)) {
        for (const pair of open) pair.tall = true;
      }
      const last = open.at(-1);
      if (last && closing[tokens[last.index]!]!.includes(token)) {
        open.pop();
        if (last.tall) {
          tokens[last.index] = "\\left" + tokens[last.index];
          tokens[at] = "\\right" + token;
        }
      } else if (Object.hasOwn(closing, token)) {
        // 집합 조건을 가르는 외톨이 막대는 절댓값의 시작으로 읽지 않는다.
        if (token === "|" && tokens.indexOf("|", at + 1) < 0) {
          at++;
          continue;
        }
        open.push({ index: at, tall: false });
      }
      atom(small);
    }
  }

  group(false);
  return tokens.join("");
}
